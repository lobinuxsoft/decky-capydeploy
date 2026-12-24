"""Upload, binary transfer, and artwork handlers."""

from __future__ import annotations

import asyncio
import base64
import binascii
import json
import os
import random
import time
from typing import TYPE_CHECKING

import decky  # type: ignore

from artwork import download_artwork, apply_from_data, set_shortcut_icon_path
from steam_utils import expand_path
from tcp_server import TcpDataServer
from upload import UploadSession

from .validation import (
    MAX_PATH_LEN, InvalidInput, get_bool, get_dict, get_int, get_list, get_str,
)

if TYPE_CHECKING:
    from ws_server import WebSocketServer

CHUNK_SIZE = 1024 * 1024  # 1MB

# Background shortcuts.vdf icon updates; held so they aren't garbage-collected.
_icon_tasks: set[asyncio.Task] = set()


def _validate_safe_path(file_path: str) -> None:
    """Validate that a relative path does not escape its base directory.

    Raises ValueError on absolute paths, parent traversal (..), empty paths,
    paths that point at the base directory itself (".", "a/..") or NUL bytes.
    """
    if not isinstance(file_path, str):
        raise ValueError("path must be a string")
    if not file_path:
        raise ValueError("empty path")
    if "\x00" in file_path:
        raise ValueError("path contains a NUL byte")

    if os.path.isabs(file_path):
        raise ValueError(f"absolute path not allowed: {file_path}")

    normalized = os.path.normpath(file_path)

    if normalized == ".." or normalized.startswith(".." + os.sep):
        raise ValueError(f"parent directory traversal not allowed: {file_path}")

    # "." would make the base directory itself the target: a cancelled
    # upload named "." would then delete every installed game.
    if normalized == ".":
        raise ValueError(f"path points at the base directory: {file_path}")


async def handle_init_upload(
    server: WebSocketServer, websocket, msg_id: str, payload: dict
) -> None:
    """Initialize an upload session."""
    config = get_dict(payload, "config")
    game_name = get_str(config, "gameName", "Unknown", max_len=MAX_PATH_LEN)
    executable = get_str(config, "executable", max_len=MAX_PATH_LEN)
    total_size = get_int(payload, "totalSize", 0, min_value=0)
    get_list(payload, "files")  # validated; per-file entries aren't needed here

    try:
        _validate_safe_path(game_name)
    except ValueError as e:
        await server.send_error(websocket, msg_id, 400, f"invalid game name: {e}")
        return

    upload_id = f"upload-{int(time.time())}-{random.randint(1000, 9999)}"
    session = UploadSession(upload_id, game_name, total_size)
    expanded = expand_path(server.plugin.install_path)
    session.install_path = os.path.join(expanded, game_name)
    session.executable = executable
    server.uploads[upload_id] = session

    os.makedirs(session.install_path, exist_ok=True)

    decky.logger.info(f"Upload started: {game_name} ({total_size} bytes) -> {session.install_path}")
    await server.plugin.notify_frontend("operation_event", {
        "type": "install",
        "status": "start",
        "gameName": game_name,
        "progress": 0,
    })

    # Start TCP data channel *before* sending the response so the Hub
    # receives tcpPort/tcpToken in the InitUploadResponse itself.
    tcp = TcpDataServer()
    session.tcp_server = tcp
    tcp_port = None
    tcp_token = None
    try:
        tcp_port, tcp_token = await tcp.start()
    except Exception as e:
        decky.logger.warning(f"Failed to start TCP data channel: {e}")
        session.tcp_server = None

    resp_payload = {
        "uploadId": upload_id,
        "chunkSize": CHUNK_SIZE,
    }
    if tcp_port is not None and tcp_token is not None:
        resp_payload["tcpPort"] = tcp_port
        resp_payload["tcpToken"] = tcp_token

    await server.send(websocket, msg_id, "upload_init_response", resp_payload)

    if tcp_port is not None and tcp_token is not None:
        # Spawn background task to receive files via TCP.
        async def _tcp_receive():
            try:
                last_pct = 0.0
                last_time = time.monotonic()

                def _progress_cb(total_bytes: int, current_file: str):
                    nonlocal last_pct, last_time
                    session.transferred = total_bytes
                    session.current_file = current_file
                    pct = session.progress()
                    now = time.monotonic()
                    # Throttle progress: >= 2% change or >= 500ms.
                    if pct >= 100.0 or (pct - last_pct) >= 2.0 or (now - last_time) >= 0.5:
                        last_pct = pct
                        last_time = now
                        asyncio.get_event_loop().call_soon_threadsafe(
                            lambda: asyncio.ensure_future(
                                server.plugin.notify_frontend("upload_progress", {
                                    "uploadId": upload_id,
                                    "transferredBytes": total_bytes,
                                    "totalBytes": session.total_size,
                                    "currentFile": current_file,
                                    "percentage": pct,
                                })
                            )
                        )

                total = await tcp.accept_and_receive(
                    session.install_path, _progress_cb
                )
                decky.logger.info(
                    f"TCP data channel complete for {upload_id}: {total} bytes"
                )
            except Exception as e:
                decky.logger.warning(
                    f"TCP data channel failed for {upload_id}: {e}"
                )

        task = asyncio.create_task(_tcp_receive())
        session.tcp_task = task

        def _forget_task(t: asyncio.Task) -> None:
            if session.tcp_task is t:
                session.tcp_task = None

        task.add_done_callback(_forget_task)


async def _write_chunk(
    server: WebSocketServer, websocket, msg_id: str,
    upload_id: str, file_path: str, offset: int, chunk_data: bytes
) -> None:
    """Write a chunk to disk and emit progress. Shared by JSON and binary paths."""
    session = server.uploads.get(upload_id)
    if not session:
        await server.send_error(websocket, msg_id, 404, "Upload not found")
        return

    try:
        _validate_safe_path(file_path)
    except ValueError as e:
        await server.send_error(websocket, msg_id, 400, f"invalid file path: {e}")
        return

    full_path = os.path.join(session.install_path, file_path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)

    with open(full_path, "ab" if offset > 0 else "wb") as f:
        f.seek(offset)
        f.write(chunk_data)

    session.transferred += len(chunk_data)
    session.current_file = file_path

    progress = session.progress()
    await server.plugin.notify_frontend("upload_progress", {
        "uploadId": upload_id,
        "transferredBytes": session.transferred,
        "totalBytes": session.total_size,
        "currentFile": file_path,
        "percentage": progress,
    })

    await server.send(websocket, msg_id, "upload_chunk_response", {
        "uploadId": upload_id,
        "bytesWritten": len(chunk_data),
        "totalWritten": session.transferred,
    })


async def handle_upload_chunk(
    server: WebSocketServer, websocket, msg_id: str, payload: dict
) -> None:
    """Handle a chunk upload (JSON path)."""
    upload_id = get_str(payload, "uploadId", max_len=128)
    file_path = get_str(payload, "filePath", max_len=MAX_PATH_LEN)
    offset = get_int(payload, "offset", 0, min_value=0)
    encoded = get_str(payload, "data", max_len=64 * 1024 * 1024)

    try:
        data = base64.b64decode(encoded, validate=True)
    except (binascii.Error, ValueError):
        raise InvalidInput("data must be valid base64")

    await _write_chunk(server, websocket, msg_id, upload_id, file_path, offset, data)


async def handle_binary(server: WebSocketServer, websocket, data: bytes) -> None:
    """Handle binary messages. Format: [4 bytes: header len][header JSON][binary data]

    Routes based on header 'type' field:
    - "artwork_image" -> apply artwork bytes to Steam grid directory
    - default (no type / has uploadId) -> upload chunk flow
    """
    if len(data) < 4:
        decky.logger.error("Binary message too short")
        return

    header_len = (data[0] << 24) | (data[1] << 16) | (data[2] << 8) | data[3]
    if len(data) < 4 + header_len:
        decky.logger.error("Binary message header incomplete")
        return

    try:
        header = json.loads(data[4:4 + header_len].decode('utf-8'))
    except Exception as e:
        decky.logger.error(f"Invalid binary header: {e}")
        return

    if not isinstance(header, dict):
        decky.logger.error("Invalid binary header: not an object")
        return
    msg_id = header.get("id", "")
    if not isinstance(msg_id, str):
        decky.logger.error("Invalid binary header: id must be a string")
        return

    try:
        await _route_binary(server, websocket, msg_id, header, data[4 + header_len:])
    except InvalidInput as e:
        decky.logger.warning(f"Rejected binary message id={msg_id}: {e}")
        await server.send_error(websocket, msg_id, 400, str(e))
    except Exception as e:
        decky.logger.error(f"Error handling binary message id={msg_id}: {e}")
        await server.send_error(websocket, msg_id, 500, f"internal error: {e}")


async def _route_binary(
    server: WebSocketServer, websocket, msg_id: str, header: dict, binary_data: bytes
) -> None:
    msg_type = get_str(header, "type", max_len=64)

    if msg_type == "artwork_image":
        await _handle_binary_artwork(server, websocket, header, binary_data)
        return

    # Default: upload chunk flow
    upload_id = get_str(header, "uploadId", max_len=128)
    file_path = get_str(header, "filePath", max_len=MAX_PATH_LEN)
    offset = get_int(header, "offset", 0, min_value=0)

    decky.logger.info(f"Binary chunk: {upload_id}/{file_path} offset={offset} size={len(binary_data)}")
    await _write_chunk(server, websocket, msg_id, upload_id, file_path, offset, binary_data)


async def _handle_binary_artwork(
    server: WebSocketServer, websocket, header: dict, data: bytes
) -> None:
    """Handle artwork_image binary message.

    When appId=0 (pre-CompleteUpload phase): store artwork as pending
    base64 so handle_complete_upload can include it in create_shortcut.
    When appId>0: write directly to Steam grid directory.
    """
    msg_id = get_str(header, "id", max_len=256)
    app_id = get_int(header, "appId", 0, min_value=0, max_value=0xFFFFFFFF)
    artwork_type = get_str(header, "artworkType", max_len=32)
    content_type = get_str(header, "contentType", max_len=128)

    decky.logger.info(
        f"Artwork image: appId={app_id} type={artwork_type} "
        f"contentType={content_type} size={len(data)}"
    )

    if app_id == 0:
        # Pre-CompleteUpload: store as pending for the frontend flow
        fmt = "png"
        if "jpeg" in content_type or "jpg" in content_type:
            fmt = "jpg"

        b64 = base64.b64encode(data).decode("ascii")
        server._pending_artwork[artwork_type] = {"data": b64, "format": fmt}
        decky.logger.info(f"Stored pending artwork: {artwork_type} ({len(data)} bytes)")
        await server.send(websocket, msg_id, "artwork_image_response", {
            "success": True,
            "artworkType": artwork_type,
        })
        return

    try:
        # Write to filesystem (fallback for Steam restart)
        dest_path = apply_from_data(app_id, artwork_type, data, content_type)

        if artwork_type == "icon":
            # No SetCustomArtworkForApp slot for icons: 4 overwrites the
            # landscape (#271). Point shortcuts.vdf at the file instead; it may
            # retry for a while, so don't hold the response for it.
            task = asyncio.create_task(set_shortcut_icon_path(app_id, dest_path))
            _icon_tasks.add(task)
            task.add_done_callback(_icon_tasks.discard)
            await server.send(websocket, msg_id, "artwork_image_response", {
                "success": True,
                "artworkType": artwork_type,
            })
            return

        # Notify frontend to apply via SteamClient API (instant, no restart)
        fmt = "png"
        if "jpeg" in content_type or "jpg" in content_type:
            fmt = "jpg"

        b64 = base64.b64encode(data).decode("ascii")
        await server.plugin.notify_frontend("update_artwork", {
            "appId": app_id,
            "artworkType": artwork_type,
            "data": b64,
            "format": fmt,
        })

        await server.send(websocket, msg_id, "artwork_image_response", {
            "success": True,
            "artworkType": artwork_type,
        })
    except Exception as e:
        decky.logger.error(f"Failed to apply artwork: {e}")
        await server.send(websocket, msg_id, "artwork_image_response", {
            "success": False,
            "artworkType": artwork_type,
            "error": str(e),
        })


async def handle_complete_upload(
    server: WebSocketServer, websocket, msg_id: str, payload: dict
) -> None:
    """Complete an upload and create shortcut."""
    upload_id = get_str(payload, "uploadId", max_len=128)
    create_shortcut = get_bool(payload, "createShortcut", False)
    shortcut_config = get_dict(payload, "shortcut")
    shortcut_name = get_str(shortcut_config, "name", max_len=MAX_PATH_LEN)
    raw_artwork = get_dict(shortcut_config, "artwork")
    for art_key in ("grid", "hero", "logo", "banner", "icon"):
        get_str(raw_artwork, art_key, max_len=MAX_PATH_LEN)

    session = server.uploads.get(upload_id)
    if not session:
        await server.send_error(websocket, msg_id, 404, "Upload not found")
        return

    # Wait for TCP data channel to finish receiving before proceeding.
    if session.tcp_server:
        done = await session.tcp_server.wait_done(timeout=60.0)
        if not done:
            decky.logger.warning(f"TCP data channel timed out for {upload_id}, forcing stop")
        await session.tcp_server.stop()
        session.tcp_server = None

    session.status = "complete"
    decky.logger.info(f"Upload complete: {session.game_name}")

    result = {
        "success": True,
        "path": session.install_path,
    }

    if create_shortcut and shortcut_config:
        # Agent calculates all paths — Hub only provides the executable filename
        exe_name = os.path.basename(session.executable.replace("\\", "/"))
        exe_path = os.path.join(session.install_path, exe_name)

        if os.path.exists(exe_path):
            os.chmod(exe_path, 0o755)

        quoted_start_dir = f'"{session.install_path}"'
        shortcut_name = shortcut_name or session.game_name

        artwork_b64 = {}
        if raw_artwork:
            artwork_b64 = await download_artwork(raw_artwork)

        # Merge pending local artwork (received via binary WS before CompleteUpload)
        if server._pending_artwork:
            decky.logger.info(
                f"Merging {len(server._pending_artwork)} pending local artwork(s)"
            )
            for art_type, art_data in server._pending_artwork.items():
                artwork_b64[art_type] = art_data
            server._pending_artwork.clear()

        # Pass icon URL directly (backend will download it after shortcut creation)
        icon_url = raw_artwork.get("icon", "")

        await server.plugin.notify_frontend("create_shortcut", {
            "name": shortcut_name,
            "exe": exe_path,
            "startDir": quoted_start_dir,
            "artwork": artwork_b64,
            "iconUrl": icon_url,
        })

        tracked = server.plugin.settings.getSetting("tracked_shortcuts", [])
        tracked.append({
            "name": shortcut_name,
            "exe": exe_path,
            "startDir": session.install_path,
            "appId": 0,
            "gameName": session.game_name,
            "installedAt": time.time(),
        })
        server.plugin.settings.setSetting("tracked_shortcuts", tracked)

    await server.plugin.notify_frontend("operation_event", {
        "type": "install",
        "status": "complete",
        "gameName": session.game_name,
        "progress": 100,
    })

    del server.uploads[upload_id]

    await server.send(websocket, msg_id, "operation_result", result)


async def handle_cancel_upload(
    server: WebSocketServer, websocket, msg_id: str, payload: dict
) -> None:
    """Cancel an active upload."""
    import shutil

    upload_id = get_str(payload, "uploadId", max_len=128)
    session = server.uploads.get(upload_id)

    if session:
        game_name = session.game_name
        # Stop TCP data channel if active.
        if session.tcp_server:
            await session.tcp_server.stop()
            session.tcp_server = None
        session.cancel_tcp_task()

        session.status = "cancelled"
        if session.install_path and os.path.exists(session.install_path):
            try:
                shutil.rmtree(session.install_path)
            except Exception as e:
                decky.logger.error(f"Failed to cleanup cancelled upload: {e}")
        del server.uploads[upload_id]
        decky.logger.info(f"Upload cancelled: {game_name}")

        # Notify Decky frontend so the UI updates.
        await server.plugin.notify_frontend("operation_event", {
            "type": "install",
            "status": "error",
            "gameName": game_name,
            "message": "Cancelled by Hub",
            "progress": 0,
        })

    await server.send(websocket, msg_id, "operation_result", {"success": True})


async def cleanup_orphaned_uploads(server: WebSocketServer) -> None:
    """Cleanup incomplete uploads when client disconnects unexpectedly."""
    import shutil

    orphaned = [
        uid for uid, session in server.uploads.items()
        if session.status == "active"
    ]

    for upload_id in orphaned:
        session = server.uploads.get(upload_id)
        if session:
            decky.logger.warning(f"Cleaning orphaned upload: {session.game_name}")
            session.cancel_tcp_task()
            # Remove partially uploaded files
            if session.install_path and os.path.exists(session.install_path):
                try:
                    shutil.rmtree(session.install_path)
                    decky.logger.info(f"Removed orphaned folder: {session.install_path}")
                except Exception as e:
                    decky.logger.error(f"Failed to cleanup orphaned upload: {e}")
            del server.uploads[upload_id]

    if orphaned:
        decky.logger.info(f"Cleaned up {len(orphaned)} orphaned upload(s)")
