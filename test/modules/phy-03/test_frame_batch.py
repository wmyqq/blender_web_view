"""Behavioral tests for scheduler boundaries; native adapter checked separately."""
from contextlib import contextmanager
import importlib.util
from pathlib import Path
import sys
from threading import Event, Thread
import unittest


def load_scheduler():
    path = Path(__file__).resolve().parents[3] / "server/modules/phy-03/frame_batch.py"
    spec = importlib.util.spec_from_file_location("phy03_core_under_test", path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    sys.dont_write_bytecode = True
    spec.loader.exec_module(module)
    return module


core = load_scheduler()
DEFAULT = {"source_id": "body-snapshot", "document_revision": 12, "parameter_identity": "gravity:A", "source_start": 3}


def identity(frame, multiplier=1):
    return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 2, -3, frame * multiplier, 1]


class Recorder:
    def __init__(self, *, multiplier=1, before_capture=None, after_exit=None, matrix_output=None):
        self.calls = []
        self.generated = {}
        self.multiplier = multiplier
        self.before_capture = before_capture
        self.after_exit = after_exit
        self.matrix_output = matrix_output

    @contextmanager
    def open(self):
        self.calls.append("open")
        try:
            yield self
        finally:
            self.calls.append("exit")
            if self.after_exit:
                self.after_exit()

    def capture(self, frame):
        self.calls.append(frame)
        if self.before_capture:
            self.before_capture(frame)
        row = self.matrix_output(frame) if self.matrix_output else {"Falling": identity(frame, self.multiplier)}
        self.generated[frame] = row
        return row


class FrameBatchTests(unittest.TestCase):
    def active(self, **options):
        scheduler = core.FrameBatchScheduler(**options)
        return scheduler, scheduler.activate(**DEFAULT)

    def test_sparse_outputs_do_not_skip_native_frames_and_reverse_subset_hits_completed_cache(self):
        s, token = self.active()
        live = Recorder()
        result = s.run(token, [8, 5], live.open)
        self.assertEqual(live.calls, ["open", 3, 4, 5, 6, 7, 8, "exit"])
        self.assertEqual(list(result), [8, 5])
        self.assertEqual(result, {8: {"Falling": identity(8)}, 5: {"Falling": identity(5)}})
        replay = Recorder(multiplier=100)
        self.assertEqual(s.run(token, [8], replay.open), {8: {"Falling": identity(8)}})
        reverse = s.run(token, [5, 8], replay.open)
        self.assertEqual(list(reverse), [5, 8])
        self.assertEqual(reverse, result)
        self.assertEqual(replay.calls, [])

    def test_reactivation_of_same_identity_rotates_token_but_reuses_completed_cache(self):
        s, old = self.active()
        initial = Recorder()
        s.run(old, [4], initial.open)
        new = s.activate(**DEFAULT)
        self.assertNotEqual(old, new)
        unused = Recorder(multiplier=9)
        with self.assertRaises(core.FrameBatchObsolete):
            s.run(old, [4], unused.open)
        self.assertEqual(s.run(new, [4], unused.open), {4: {"Falling": identity(4)}})
        self.assertEqual(unused.calls, [])

    def test_unrequested_frames_are_not_published_and_max_batch_eviction_replays(self):
        s, token = self.active(max_cached_batches=1)
        first = Recorder()
        self.assertEqual(s.run(token, [5], first.open), {5: {"Falling": identity(5)}})
        unseen = Recorder(multiplier=2)
        self.assertEqual(s.run(token, [4], unseen.open), {4: {"Falling": identity(4, 2)}})
        self.assertEqual(unseen.calls, ["open", 3, 4, "exit"])
        evicted = Recorder(multiplier=3)
        self.assertEqual(s.run(token, [5], evicted.open), {5: {"Falling": identity(5, 3)}})
        self.assertEqual(evicted.calls, ["open", 3, 4, 5, "exit"])

    def test_separate_completed_sessions_do_not_stitch_one_joint_response(self):
        s, token = self.active()
        first, second = Recorder(multiplier=2), Recorder(multiplier=3)
        s.run(token, [4], first.open)
        s.run(token, [6], second.open)
        both = Recorder(multiplier=7)
        result = s.run(token, [6, 4], both.open)
        self.assertEqual(result, {6: {"Falling": identity(6, 7)}, 4: {"Falling": identity(4, 7)}})
        self.assertEqual(both.calls, ["open", 3, 4, 5, 6, "exit"])

    def test_results_are_detached_both_from_adapter_and_from_caller_mutations(self):
        s, token = self.active()
        live = Recorder()
        first = s.run(token, [4], live.open)
        live.generated[4]["Falling"][14] = 1000
        first[4]["Falling"][13] = 2000
        replay = Recorder()
        cached = s.run(token, [4], replay.open)
        self.assertEqual(cached, {4: {"Falling": identity(4)}})
        cached[4]["Falling"][12] = 3000
        self.assertEqual(s.run(token, [4], replay.open), {4: {"Falling": identity(4)}})
        self.assertEqual(replay.calls, [])

    def test_document_revision_parameter_or_source_change_invalidates_cached_values(self):
        for change in (
            {"document_revision": 13},
            {"parameter_identity": "gravity:B"},
            {"source_id": "other-snapshot"},
            {"source_start": 4},
        ):
            with self.subTest(change=change):
                s, old = self.active()
                first = Recorder()
                self.assertEqual(s.run(old, [6], first.open), {6: {"Falling": identity(6)}})
                new = s.activate(**{**DEFAULT, **change})
                self.assertNotEqual(old, new)
                stale = Recorder()
                with self.assertRaises(core.FrameBatchObsolete):
                    s.run(old, [6], stale.open)
                self.assertEqual(stale.calls, [])
                self.assertFalse(s.cancel(old))
                current = Recorder(multiplier=2)
                self.assertEqual(s.run(new, [6], current.open), {6: {"Falling": identity(6, 2)}})
                self.assertEqual(current.calls, ["open", *range(change.get("source_start", 3), 7), "exit"])

    def test_middle_cancel_never_publishes_tentative_frames_and_future_activation_replays(self):
        s, old = self.active()

        def stop(frame):
            if frame == 5:
                self.assertTrue(s.cancel(old))

        live = Recorder(before_capture=stop)
        with self.assertRaises(core.FrameBatchObsolete):
            s.run(old, [3, 5, 8], live.open)
        self.assertEqual(live.calls, ["open", 3, 4, 5, "exit"])
        self.assertFalse(s.cancel(old))
        def cannot_open():
            self.fail("An obsolete request must not open a native session")
        with self.assertRaises(core.FrameBatchObsolete):
            s.run(old, [3], cannot_open)
        now = s.activate(**DEFAULT)
        fresh = Recorder(multiplier=2)
        self.assertEqual(s.run(now, [3], fresh.open), {3: {"Falling": identity(3, 2)}})
        self.assertEqual(fresh.calls, ["open", 3, "exit"])

    def test_control_thread_can_cancel_a_running_capture_without_waiting_for_publish(self):
        s, token = self.active()
        ready, proceed, cancelled = Event(), Event(), Event()
        results, cancellation = [], []

        def hold(frame):
            if frame == 4:
                ready.set()
                if not proceed.wait(5):
                    raise AssertionError("Test failed to release a pending native capture")

        live = Recorder(before_capture=hold)

        def run():
            try:
                results.append(s.run(token, [6], live.open))
            except Exception as error:
                results.append(error)

        def stop():
            cancellation.append(s.cancel(token))
            cancelled.set()

        worker = Thread(target=run, daemon=True)
        worker.start()
        try:
            self.assertTrue(ready.wait(3))
            controller = Thread(target=stop, daemon=True)
            controller.start()
            self.assertTrue(cancelled.wait(3), "Cancel must not wait for the unfinished frame")
            next_token = s.activate(**{**DEFAULT, "document_revision": 13})
            blocked = Recorder()
            with self.assertRaises(core.FrameBatchBusy):
                s.run(next_token, [4], blocked.open)
            self.assertEqual(blocked.calls, [])
        finally:
            proceed.set()
            worker.join(5)
        self.assertEqual(cancellation, [True])
        self.assertEqual(len(results), 1)
        self.assertIsInstance(results[0], core.FrameBatchObsolete)
        self.assertEqual(live.calls, ["open", 3, 4, "exit"])
        fresh = Recorder(multiplier=2)
        self.assertEqual(s.run(next_token, [4], fresh.open), {4: {"Falling": identity(4, 2)}})
        self.assertEqual(fresh.calls, ["open", 3, 4, "exit"])

    def test_replacement_during_capture_or_close_cannot_publish_older_generation(self):
        for use_close in (False, True):
            with self.subTest(use_close=use_close):
                s, old = self.active()
                replaced = []

                def supersede():
                    replaced.append(s.activate(**{**DEFAULT, "document_revision": 42}))

                def during_capture(frame):
                    if frame == 4:
                        supersede()

                live = Recorder(
                    before_capture=None if use_close else during_capture,
                    after_exit=supersede if use_close else None,
                )
                with self.assertRaises(core.FrameBatchObsolete):
                    s.run(old, [3, 6], live.open)
                self.assertEqual(len(replaced), 1)
                expected = ["open", 3, 4, 5, 6, "exit"] if use_close else ["open", 3, 4, "exit"]
                self.assertEqual(live.calls, expected)
                current = Recorder(multiplier=7)
                self.assertEqual(s.run(replaced[0], [3, 6], current.open), {
                    3: {"Falling": identity(3, 7)}, 6: {"Falling": identity(6, 7)},
                })
                self.assertEqual(current.calls, ["open", 3, 4, 5, 6, "exit"])

    def test_native_close_failure_never_exposes_its_failed_batch(self):
        s, token = self.active()
        stable = Recorder()
        s.run(token, [3], stable.open)

        def close_failed():
            raise RuntimeError("test native cleanup failure")

        failed = Recorder(after_exit=close_failed)
        with self.assertRaisesRegex(RuntimeError, "test native cleanup failure"):
            s.run(token, [6], failed.open)
        self.assertEqual(failed.calls, ["open", 3, 4, 5, 6, "exit"])
        retry = Recorder(multiplier=9)
        self.assertEqual(s.run(token, [3], retry.open), {3: {"Falling": identity(3)}})
        self.assertEqual(retry.calls, [])
        self.assertEqual(s.run(token, [6], retry.open), {6: {"Falling": identity(6, 9)}})
        self.assertEqual(retry.calls, ["open", 3, 4, 5, 6, "exit"])

    def test_context_cannot_suppress_a_bad_intermediate_frame_or_publish_partial_capture(self):
        s, token = self.active()
        broken = Recorder(matrix_output=lambda frame: {"Falling": [0]} if frame == 4 else {"Falling": identity(frame)})

        @contextmanager
        def suppresses_errors():
            with broken.open() as session:
                try:
                    yield session
                except ValueError:
                    pass

        with self.assertRaises(ValueError):
            s.run(token, [3, 5], suppresses_errors)
        self.assertEqual(broken.calls, ["open", 3, 4, "exit"])
        fresh = Recorder(multiplier=5)
        self.assertEqual(s.run(token, [3], fresh.open), {3: {"Falling": identity(3, 5)}})
        self.assertEqual(fresh.calls, ["open", 3, "exit"])

    def test_invalid_frame_requests_and_step_budget_do_not_open_the_session(self):
        s, token = self.active(max_steps=5)
        for invalid in ([], [2], [3, 3], [4.5], [True], ["3"], [8], {"frame": 4}):
            with self.subTest(invalid=invalid):
                candidate = Recorder()
                with self.assertRaises(ValueError):
                    s.run(token, invalid, candidate.open)
                self.assertEqual(candidate.calls, [])
        accepted = Recorder()
        self.assertEqual(s.run(token, (7,), accepted.open), {7: {"Falling": identity(7)}})
        self.assertEqual(accepted.calls, ["open", 3, 4, 5, 6, 7, "exit"])

    def test_malformed_matrices_and_result_budget_are_rejected(self):
        bad = ([], {"object": [0] * 15}, {"object": [float("nan")] * 16},
               {"object": [float("inf")] * 16}, {"object": [True] * 16},
               {"object": ["0"] * 16})
        for value in bad:
            with self.subTest(value=value):
                s, token = self.active()
                recorder = Recorder(matrix_output=lambda frame: value)
                with self.assertRaises(ValueError):
                    s.run(token, [3], recorder.open)
                self.assertEqual(recorder.calls, ["open", 3, "exit"])
                retry = Recorder()
                self.assertEqual(s.run(token, [3], retry.open), {3: {"Falling": identity(3)}})
                self.assertEqual(retry.calls, ["open", 3, "exit"])

        bounded, token = self.active(max_result_bytes=1)
        candidate = Recorder()
        with self.assertRaises(ValueError):
            bounded.run(token, [3], candidate.open)
        self.assertEqual(candidate.calls, ["open", 3, "exit"])


if __name__ == "__main__":
    unittest.main(testRunner=unittest.TextTestRunner(stream=sys.stdout, verbosity=2))
