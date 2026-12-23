"""Draft only: binary worker→Node reply framing for one Blender process."""
import json
import os
import re
import sys

NONCE_ENV = "MODELER_RPC_NONCE"
MAX_PAYLOAD_BYTES = 64 * 1024 * 1024
_START = b"\n\x1e@@BLENDER_WEB@@"
_END = b"\x1f\n"


class ReplyEncodingError(ValueError):
    """No reply bytes were written; caller may emit a small fallback reply."""


def _nonce_bytes(nonce):
    if not isinstance(nonce, str) or re.fullmatch(r"[0-9a-f]{32}", nonce) is None:
        raise ReplyEncodingError("worker reply nonce must be 32 lowercase hexadecimal characters")
    return nonce.encode("ascii")


def worker_nonce():
    """Read the required per-worker framing nonce from the launch environment."""
    nonce = os.environ.get(NONCE_ENV)
    _nonce_bytes(nonce)
    return nonce


def reply_frame(reply, nonce, *, max_bytes=MAX_PAYLOAD_BYTES):
    """Encode precisely one frame. Embedded application text is escaped JSON."""
    prefix_nonce = _nonce_bytes(nonce)
    try:
        payload = json.dumps(
            reply, ensure_ascii=True, allow_nan=False, separators=(",", ":")
        ).encode("ascii")
    except (TypeError, ValueError, OverflowError, RecursionError) as exc:
        raise ReplyEncodingError("worker reply is not valid JSON") from exc
    size = len(payload)
    if not 1 <= size <= max_bytes:
        raise ReplyEncodingError("worker reply exceeds protocol size limit")
    return b"".join((_START, prefix_nonce, b":", str(size).encode("ascii"), b":", payload, _END))


def emit_reply(reply, nonce, *, stream=None, max_bytes=MAX_PAYLOAD_BYTES):
    """Emit using stdout's binary stream; never perform a second frame on I/O failure."""
    frame = reply_frame(reply, nonce, max_bytes=max_bytes)
    output = sys.stdout.buffer if stream is None else stream
    remaining = memoryview(frame)
    while remaining:
        written = output.write(remaining)
        if written is None or not 0 < written <= len(remaining):
            raise OSError("could not complete worker reply write")
        remaining = remaining[written:]
    output.flush()
