"""Pure synchronous scheduler for isolated forward-only physics evaluators.

The caller pins an immutable source and parameter set behind a context-managed
private session. This module does not load .blend files, call bpy, or mutate a
live scene. Rigid-body matrices use the backend's column-major world order.
"""
from collections import OrderedDict
import json
import math
from threading import Lock


class FrameBatchObsolete(RuntimeError):
    """This request belongs to a cancelled or inactive generation."""


class FrameBatchBusy(RuntimeError):
    """The preceding isolated evaluator has not exited yet."""


def _positive_integer(value, label):
    if type(value) is not int or value < 1:
        raise ValueError(f"{label} must be a positive integer")
    return value


def _identity(value, label):
    if type(value) is not str or not 1 <= len(value) <= 1024:
        raise ValueError(f"{label} must be a nonempty identity string of at most 1024 characters")
    return value


def _frame(value):
    if type(value) is not int or not -(2**31) <= value < 2**31:
        raise ValueError("Frames must be signed 32-bit integers")
    return value


def _wire_size(value):
    # JSON-encoded ASCII length is a consistent logical result budget; it
    # is not process memory, wire framing, or a cache serialization format.
    return len(json.dumps(value, ensure_ascii=True, separators=(",", ":")))


def _capture_snapshot(sample, budget):
    if type(sample) is not dict:
        raise ValueError("Evaluator must return an object-to-matrix dictionary")
    if 2 > budget:
        raise ValueError("Evaluated frame data exceeds max_result_bytes")
    snapshot = {}
    size = 2  # braces around the frame's object dictionary
    for key, values in sample.items():
        if type(key) is not str or not key or len(key) > budget:
            raise ValueError("Evaluator object key must be a nonempty string within the result budget")
        if type(values) not in (list, tuple) or len(values) != 16:
            raise ValueError("Evaluator matrix must have exactly 16 column-major entries")
        matrix = []
        for value in values:
            if type(value) not in (int, float):
                raise ValueError("Evaluator matrices must contain finite numbers")
            try:
                component = float(value)
            except OverflowError:
                raise ValueError("Evaluator matrices must contain finite numbers") from None
            if not math.isfinite(component):
                raise ValueError("Evaluator matrices must contain finite numbers")
            matrix.append(component)
        size += bool(snapshot) + _wire_size(key) + 1 + _wire_size(matrix)
        if size > budget:
            raise ValueError("Evaluated frame data exceeds max_result_bytes")
        snapshot[key] = tuple(matrix)
    return snapshot, size


def _reply(frames, captured):
    return {frame: {key: list(matrix) for key, matrix in captured[frame].items()}
            for frame in frames}


class FrameBatchScheduler:
    """At most one private evaluation at once; activate/cancel may race safely.

    Expensive evaluator callbacks and session exit never hold the control lock.
    Cancellation is cooperative between calls; it cannot interrupt a native
    evaluator mid-frame or while entering/exiting a private session.
    """

    def __init__(self, *, max_steps=2048, max_cached_batches=4,
                 max_result_bytes=16 * 1024 * 1024):
        self._max_steps = _positive_integer(max_steps, "max_steps")
        self._max_cached_batches = _positive_integer(max_cached_batches, "max_cached_batches")
        self._max_result_bytes = _positive_integer(max_result_bytes, "max_result_bytes")
        self._lock = Lock()
        self._generation = 0
        self._active = None
        self._identity = None
        self._running = False
        self._cache = OrderedDict()
        self._cache_bytes = 0

    def activate(self, *, source_id, document_revision, parameter_identity, source_start):
        """Activate a source and return a generation, invalidating earlier runs.

        Source ID must identify the pinned snapshot and evaluation environment.
        Changed identity invalidates all old cached data, including same-path
        revision/parameter changes; reactivating the same identity may replay
        already completed results. The caller must never relabel a mutable
        source as the same immutable identity.
        """
        if type(document_revision) is not int or document_revision < 0:
            raise ValueError("document_revision must be a nonnegative integer")
        identity = (_identity(source_id, "source_id"), document_revision,
                    _identity(parameter_identity, "parameter_identity"), _frame(source_start))
        with self._lock:
            if identity != self._identity:
                self._cache.clear()
                self._cache_bytes = 0
                self._identity = identity
            self._generation += 1
            self._active = self._generation
            return self._active

    def cancel(self, generation):
        """Obsolete this active generation; never invalidate a newer request."""
        with self._lock:
            if type(generation) is not int or generation != self._active:
                return False
            self._active = None
            return True

    def _require_live(self, generation):
        if type(generation) is not int or generation != self._active:
            raise FrameBatchObsolete("Frame batch generation is no longer active")

    def _check_live(self, generation):
        with self._lock:
            self._require_live(generation)

    def _cache_result(self, key, captured, size):
        self._cache[key] = (captured, size)
        self._cache_bytes += size
        while (len(self._cache) > self._max_cached_batches
               or self._cache_bytes > self._max_result_bytes):
            _, (_, evicted_size) = self._cache.popitem(last=False)
            self._cache_bytes -= evicted_size

    def run(self, generation, frames, open_session):
        """Return requested frames in request order, or raise without publishing.

        A cache hit uses one already complete batch that covers all requested
        frames. No mixing captures from different sessions. On a cache miss,
        call open_session() once and evaluate every frame from source_start
        through max(frames), even for sparse/backward requests. Only requested
        samples are retained; request and response never alias the cache.
        """
        if type(frames) not in (list, tuple) or not 1 <= len(frames) <= self._max_steps:
            raise ValueError("frames must be a nonempty list or tuple within max_steps")
        frames = tuple(_frame(frame) for frame in frames)
        key = frozenset(frames)
        if len(key) != len(frames):
            raise ValueError("Requested frames must be distinct")
        if not callable(open_session):
            raise ValueError("open_session must provide a private evaluator context manager")
        last = max(frames)
        with self._lock:
            self._require_live(generation)
            start = self._identity[3]
            if min(frames) < start or last - start + 1 > self._max_steps:
                raise ValueError("Frame range precedes source_start or exceeds max_steps")
            for cached_key in reversed(self._cache):
                if key <= cached_key:
                    captured, _ = self._cache[cached_key]
                    self._cache.move_to_end(cached_key)
                    return _reply(frames, captured)
            if self._running:
                raise FrameBatchBusy("An isolated frame evaluator is still running")
            self._running = True

        captured = {}
        size = 2  # braces around the frame dictionary (including separators below)
        suppressed = None
        try:
            self._check_live(generation)
            with open_session() as session:
                try:
                    for frame in range(start, last + 1):
                        self._check_live(generation)
                        sample = session.capture(frame)
                        self._check_live(generation)
                        if frame in key:
                            overhead = bool(captured) + _wire_size(str(frame)) + 1
                            snapshot, sample_size = _capture_snapshot(
                                sample, self._max_result_bytes - size - overhead)
                            captured[frame] = snapshot
                            size += overhead + sample_size
                        else:
                            # Intermediate frames are not retained; still verify
                            # the evaluator contract and per-frame size bound.
                            _capture_snapshot(sample, self._max_result_bytes)
                except BaseException as error:
                    suppressed = error
                    raise
            if suppressed is not None:
                # A misbehaving session context cannot swallow failed capture
                # or cancellation, then make partial results publishable.
                raise suppressed
            reply = _reply(frames, captured)
            with self._lock:
                self._require_live(generation)
                self._cache_result(key, captured, size)
            return reply
        except FrameBatchObsolete:
            raise
        except Exception:
            # Cancellation can race with an evaluator or session-close error.
            # Report obsolescence rather than a stale native failure.
            self._check_live(generation)
            raise
        finally:
            with self._lock:
                self._running = False
