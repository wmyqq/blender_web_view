import io
import json
import os
from pathlib import Path
import subprocess
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / 'server' / 'modules' / 'core-09'))
from worker_reply import emit_reply, reply_frame, ReplyEncodingError, worker_nonce

NONCE = "01fedcba9876543201fedcba98765432"
HEADER = b"\n\x1e@@BLENDER_WEB@@" + NONCE.encode("ascii") + b":"


class RecordingStream:
    def __init__(self, quantum=None):
        self.quantum = quantum
        self.writes = []
        self.flushes = 0

    def write(self, block):
        chunk = bytes(block if self.quantum is None else block[:self.quantum])
        self.writes.append(chunk)
        return len(chunk)

    def flush(self):
        self.flushes += 1


class ReplyTests(unittest.TestCase):
    def test_roundtrip_encoding(self):
        reply = {"id": 7, "ok": True, "payload": {"你好": "é🦴\x1e\x1f\r\n"}}
        actual = reply_frame(reply, NONCE)
        self.assertTrue(actual.startswith(HEADER))
        self.assertTrue(actual.endswith(b"\x1f\n"))
        size, body = actual[len(HEADER):-2].split(b":", 1)
        self.assertEqual(int(size), len(body))
        self.assertEqual(body.count(b"\n"), 0)
        self.assertNotIn(b"\x1e", body)
        self.assertNotIn(b"\x1f", body)
        self.assertEqual(json.loads(body.decode("ascii")), reply)

    def test_one_binary_write_then_flush(self):
        stream = RecordingStream()
        emit_reply({"ready": True}, NONCE, stream=stream)
        self.assertEqual(stream.writes, [HEADER + b'14:{"ready":true}\x1f\n'])
        self.assertEqual(stream.flushes, 1)

    def test_short_write_completed(self):
        stream = RecordingStream(quantum=11)
        reply = {"id": 123, "ok": False, "error": "rejected"}
        emit_reply(reply, NONCE, stream=stream)
        self.assertGreater(len(stream.writes), 1)
        self.assertEqual(b"".join(stream.writes), reply_frame(reply, NONCE))
        self.assertEqual(stream.flushes, 1)

    def test_reject_bad_data_before_any_io(self):
        for reply, nonce in [({"weight": float("nan")}, NONCE), ({"cycle": object()}, NONCE),
                             ({"ready": True}, NONCE.upper()), ({}, NONCE[:31]), ({}, None)]:
            with self.subTest(reply=reply, nonce=nonce):
                stream = io.BytesIO()
                with self.assertRaises(ReplyEncodingError):
                    emit_reply(reply, nonce, stream=stream)
                self.assertEqual(stream.getvalue(), b"")
        self.assertEqual(reply_frame({}, NONCE, max_bytes=2), HEADER + b"2:{}\x1f\n")
        with self.assertRaises(ReplyEncodingError):
            reply_frame({}, NONCE, max_bytes=1)

    def test_nonce_environment(self):
        with patch.dict(os.environ, {"MODELER_RPC_NONCE": NONCE}, clear=True):
            self.assertEqual(worker_nonce(), NONCE)
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(ReplyEncodingError):
                worker_nonce()

    def test_write_failure_not_retried_as_new_frame(self):
        stream = RecordingStream(quantum=0)
        with self.assertRaises(OSError):
            emit_reply({}, NONCE, stream=stream)
        self.assertEqual(len(stream.writes), 1)
        self.assertEqual(stream.flushes, 0)

    def test_linux_pipe_with_adjacent_native_like_logs_and_large_payload(self):
        child_script = '''
import os
from worker_reply import emit_reply, worker_nonce
nonce = worker_nonce()
os.write(1, b'[native] no newline')
emit_reply({"ready": True}, nonce)
os.write(1, b'[native] log with CRLF\\r\\n[another] no newline')
emit_reply({"id": 1, "ok": True, "payload": "x" * 100000}, nonce)
os.write(1, b'[native] trailing')
'''
        reply = {"id": 1, "ok": True, "payload": "x" * 100000}
        expected = (b"[native] no newline" + reply_frame({"ready": True}, NONCE)
                    + b"[native] log with CRLF\r\n[another] no newline"
                    + reply_frame(reply, NONCE) + b"[native] trailing")
        for flags in ([], ["-u"]):
            with self.subTest(flags=flags):
                p = subprocess.run(
                    [sys.executable, *flags, "-B", "-c", child_script],
                    cwd=Path(__file__).resolve().parents[3] / 'server' / 'modules' / 'core-09',
                    env={**os.environ, "MODELER_RPC_NONCE": NONCE},
                    capture_output=True, check=True, timeout=5,
                )
                self.assertEqual(p.stdout, expected)


if __name__ == "__main__":
    unittest.main(verbosity=2)
