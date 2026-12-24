"""
Upload session state tracking.
"""

from __future__ import annotations

import asyncio
from typing import TYPE_CHECKING, Optional

if TYPE_CHECKING:
    from tcp_server import TcpDataServer


class UploadSession:
    """Manages a file upload session."""

    def __init__(self, upload_id: str, game_name: str, total_size: int):
        self.id = upload_id
        self.game_name = game_name
        self.total_size = total_size
        self.transferred = 0
        self.current_file: Optional[str] = None
        self.status = "active"
        self.install_path: Optional[str] = None
        self.executable: Optional[str] = None
        self.tcp_server: Optional[TcpDataServer] = None
        # Background TCP receive task; held so it isn't garbage-collected.
        self.tcp_task: Optional[asyncio.Task] = None

    def cancel_tcp_task(self) -> None:
        """Cancel the background TCP receive task, if it is still running."""
        task = self.tcp_task
        self.tcp_task = None
        if task is not None and not task.done():
            task.cancel()

    def progress(self) -> float:
        if self.total_size == 0:
            return 100.0
        return (self.transferred / self.total_size) * 100
