"""Type checks for data received from the Hub.

Every Hub message is untrusted JSON. These helpers read one field, check its
type, and raise InvalidInput (a ValueError) when it is wrong, so the handler
answers with a 400 error instead of failing on an AttributeError or TypeError
deep inside its logic. A missing field still falls back to the default the
handler used before, so well-formed messages behave exactly as they did.
"""

from __future__ import annotations

from typing import Any

# Generous caps: real values are far smaller. They only stop absurd input.
MAX_STR_LEN = 4096
MAX_PATH_LEN = 4096


class InvalidInput(ValueError):
    """A field from the Hub is missing, malformed or out of range."""


_MISSING = object()


def _raw(payload: Any, key: str, default: Any) -> Any:
    if not isinstance(payload, dict):
        raise InvalidInput("payload must be an object")
    value = payload.get(key, _MISSING)
    if value is _MISSING or value is None:
        return default
    return value


def get_str(
    payload: Any, key: str, default: str = "", max_len: int = MAX_STR_LEN
) -> str:
    value = _raw(payload, key, default)
    if not isinstance(value, str):
        raise InvalidInput(f"{key} must be a string")
    if len(value) > max_len:
        raise InvalidInput(f"{key} is too long")
    if "\x00" in value:
        raise InvalidInput(f"{key} contains a NUL byte")
    return value


def get_int(
    payload: Any,
    key: str,
    default: int = 0,
    min_value: int | None = None,
    max_value: int | None = None,
) -> int:
    value = _raw(payload, key, default)
    # bool is a subclass of int; true/false is never a valid number here.
    if isinstance(value, bool) or not isinstance(value, int):
        raise InvalidInput(f"{key} must be an integer")
    if min_value is not None and value < min_value:
        raise InvalidInput(f"{key} must be >= {min_value}")
    if max_value is not None and value > max_value:
        raise InvalidInput(f"{key} must be <= {max_value}")
    return value


def get_bool(payload: Any, key: str, default: bool = False) -> bool:
    value = _raw(payload, key, default)
    if not isinstance(value, bool):
        raise InvalidInput(f"{key} must be a boolean")
    return value


def get_dict(payload: Any, key: str) -> dict:
    value = _raw(payload, key, {})
    if not isinstance(value, dict):
        raise InvalidInput(f"{key} must be an object")
    return value


def get_list(payload: Any, key: str) -> list:
    value = _raw(payload, key, [])
    if not isinstance(value, list):
        raise InvalidInput(f"{key} must be an array")
    return value
