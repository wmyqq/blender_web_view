import assert from 'node:assert/strict';
import {test} from 'node:test';
import {validateBrowserReport, validateNodeReport} from './report.mjs';

// Synthetic validator-only fixture: these numbers are not measurements.
function fixture() {
  const config = {triangles: [10000,100000,1000000], rtts: [0,50,150], trials: 3, samples: 2,
    objects: 1, warmupTriangles: 1000, requestedDirtyVertices: 64, trialIsolation: 'fresh-child-process',
    rttSimulation: 'two local timer delays', checkpointPayload: 'synthetic indexed mesh bytes, not a Blender file',
    percentiles: 'nearest rank', checkpointLocation: 'explicit-dir'};
  const environment = {node: 'test-node', platform: 'synthetic', release: 'synthetic', arch: 'synthetic',
    threeRevision: 'test-revision', threeLockVersion: 'test-version', cpu: null, logicalCpus: 1, availableParallelism: 1,
    memoryBytes: 1, memoryLimitBytes: null, sourceCommit: null,
    checkpointFilesystem: 'overlay', checkpointFilesystemMagic: '0x794c7630'};
  const trials = [], summary = [];
  for (const triangles of config.triangles) for (const rttMs of config.rtts) {
    for (let trial = 1; trial <= 3; trial++) trials.push({
      triangles, rttMs, trial, observedTriangles: triangles, vertices: triangles + 2, dirtyVertices: 64,
      adapterDirtyMs: [trial, trial + 3], backendConfirmMs: [trial, trial + 3],
      simulatedConfirmMs: [trial + rttMs, trial + 3 + rttMs], sceneAssemblyMs: [trial, trial + 3],
      initialGeometryMs: trial, checkpointSaveMs: trial, checkpointBytes: 12 * (triangles + triangles + 2),
      memory: {rssStartBytes: 10, rssEndBytes: 13, rssPeakBytes: 13 + trial,
        heapUsedBytes: 4, externalBytes: 3, arrayBuffersBytes: 2},
      droppedFrames: null,
    });
    summary.push({
      triangles, rttMs, trials: 3, droppedFrames: null, metrics: {
        adapterDirtyMs: {n: 6, p50: 3, p95: 6, p99: 6},
        backendConfirmMs: {n: 6, p50: 3, p95: 6, p99: 6},
        simulatedConfirmMs: {n: 6, p50: 3 + rttMs, p95: 6 + rttMs, p99: 6 + rttMs},
        sceneAssemblyMs: {n: 6, p50: 3, p95: 6, p99: 6},
        initialGeometryMs: {n: 3, p50: 2, p95: 3, p99: 3},
        checkpointSaveMs: {n: 3, p50: 2, p95: 3, p99: 3},
        rssPeakBytes: {n: 3, p50: 15, p95: 16, p99: 16},
      },
    });
  }
  return {schemaVersion: 1, environment, config, trials, summary};
}

test('complete synthetic control validates only isolated coverage', () => {
  const result = validateNodeReport(fixture());
  assert.equal(result.status, 'verified-isolated-matrix');
  assert.equal(result.cells, 9);
  assert.equal(result.trials, 27);
  assert.equal(result.fullProductionMatrix, false);
  assert.ok(result.notMeasured.includes('presented frames / compositor or display drops'));
});

test('validator rejects missing rows and duplicate rows that hide a gap', () => {
  const missing = fixture();
  missing.trials.pop();
  assert.throws(() => validateNodeReport(missing), /Incomplete/);
  const duplicate = fixture();
  duplicate.trials[1] = duplicate.trials[0];
  assert.throws(() => validateNodeReport(duplicate), /Duplicate/);
});

test('validator rejects a wrong measured triangle count despite correct matrix labels', () => {
  const report = fixture();
  report.trials[0].observedTriangles = 9999;
  assert.throws(() => validateNodeReport(report), /Geometry-count/);
});

test('validator rejects missing operation samples and hand-entered summary', () => {
  const short = fixture();
  short.trials[0].adapterDirtyMs.pop();
  assert.throws(() => validateNodeReport(short), /incomplete adapterDirtyMs/);
  const summary = fixture();
  summary.summary[0].metrics.backendConfirmMs.p95--;
  assert.throws(() => validateNodeReport(summary), /Wrong summary/);
});

test('validator refuses to fill unavailable rendered frames with a numeric zero', () => {
  const report = fixture();
  report.trials[0].droppedFrames = 0;
  assert.throws(() => validateNodeReport(report), /must not report a rendered frame count/);
});

test('validator rejects missing environment and misleading RTT / checkpoint mode labels', () => {
  const noPlatform = fixture();
  delete noPlatform.environment.platform;
  assert.throws(() => validateNodeReport(noPlatform), /environment/);
  const mislabeled = fixture();
  mislabeled.config.rttSimulation = 'real remote TCP';
  assert.throws(() => validateNodeReport(mislabeled), /scope metadata/);
  const wrongCheckpoint = fixture();
  wrongCheckpoint.trials[0].checkpointBytes--;
  assert.throws(() => validateNodeReport(wrongCheckpoint), /checkpoint file size/);
});

function browserFixture() {
  const plan = {triangleCounts: [10000,100000,1000000], repeats: 3, warmupFrames: 2,
    width: 640, height: 360, pixelRatio: 1, maxDirtyVertices: 64, sampleIntervals: 3, idleSampleIntervals: 5};
  const cases = [];
  for (const triangleCount of plan.triangleCounts) for (let repetition = 1; repetition <= plan.repeats; repetition++) {
    for (const phase of ['baseline-render-only','dirty-position-plus-render']) cases.push({
      triangleCount, repetition, phase, sampleIntervals: 3, vertexCount: triangleCount + 1,
      dirtyVertices: phase === 'baseline-render-only' ? 0 : 64, submittedTriangles: triangleCount,
      drawCalls: 1, requestAnimationFrameMs: {p50: 17, p95: 35, max: 35}, estimatedMissedRefreshIntervals: 1,
      updateJsMs: {p50: 2, p95: 3, max: 4}, renderSubmitJsMs: {p50: 2, p95: 3, max: 4},
      intervalSamplesMs: [16, 17, 35],
    });
  }
  return {schema: 'qa04-browser-v1', status: 'measured', profile: 'full', browserVersion: 'Synthetic test fixture',
    environment: {browser: 'test', platform: 'synthetic', threeRevision: '181', webgl: 'test',
      renderer: 'synthetic', renderingClass: 'software', visibility: 'visible', softwareRequested: true,
      unmaskedRendererAvailable: true}, plan, cases,
    idleCadence: {sampleIntervals: 5, periodMs: 17, requestAnimationFrameMs: {p50: 17, p95: 18, max: 18}}};
}

test('frame probe validates independently without claiming displayed FPS or production coverage', () => {
  const result = validateBrowserReport(browserFixture());
  assert.equal(result.status, 'verified-browser-probe');
  assert.equal(result.rows, 18);
  assert.equal(result.renderingClass, 'software');
  assert.equal(result.fullProductionMatrix, false);
});

test('unavailable browser evidence stays unavailable; smoke cannot fill the frame matrix', () => {
  const unavailable = validateBrowserReport({schema: 'qa04-browser-v1', status: 'unavailable', reason: 'No WebGL2'});
  assert.equal(unavailable.status, 'unavailable');
  assert.equal(unavailable.reason, 'No WebGL2');
  assert.throws(() => validateBrowserReport({...browserFixture(), profile: 'smoke'}), /Incomplete browser matrix/);
});

test('browser verifier rejects partial, miscounted and inconsistent frame samples', () => {
  const partial = browserFixture();
  partial.cases[0].intervalSamplesMs.pop();
  assert.throws(() => validateBrowserReport(partial), /Incomplete browser timing/);
  const wrongDraw = browserFixture();
  wrongDraw.cases[0].submittedTriangles--;
  assert.throws(() => validateBrowserReport(wrongDraw), /Browser draw count/);
  const incorrect = browserFixture();
  incorrect.cases[0].requestAnimationFrameMs.p95--;
  assert.throws(() => validateBrowserReport(incorrect), /Wrong browser rAF summary/);
});
