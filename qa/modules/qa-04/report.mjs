import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

export const triangleLevels = Object.freeze([10_000, 100_000, 1_000_000]);
export const rttLevels = Object.freeze([0, 50, 150]);
const arrays = Object.freeze(['adapterDirtyMs', 'backendConfirmMs', 'simulatedConfirmMs', 'sceneAssemblyMs']);
const measuredOnce = Object.freeze(['initialGeometryMs', 'checkpointSaveMs']);
const fullLiveGaps = Object.freeze([
  'pointer-to-visible-frame feedback',
  'authoritative ACK over a measured network RTT',
  'native Blender checkpoint save',
  'presented frames / compositor or display drops',
  'host system total memory including other processes and GPU',
]);

const positiveInt = n => Number.isSafeInteger(n) && n > 0;
const positiveOrZeroInt = n => Number.isSafeInteger(n) && n >= 0;
const time = n => Number.isFinite(n) && n >= 0;
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const nonempty = x => typeof x === 'string' && x.trim().length > 0;
const label = (triangles, rttMs) => `${triangles}/${rttMs}`;

function requireThat(ok, message) {
  if (!ok) throw new TypeError(message);
}

function exactLevels(values, expected) {
  return Array.isArray(values) && values.length === expected.length &&
    expected.every(level => values.includes(level));
}

function percentile(sorted, fraction) {
  return sorted[Math.ceil(sorted.length * fraction) - 1];
}
function measure(samples) {
  const sorted = [...samples].sort((x, y) => x - y);
  return {n: sorted.length, p50: percentile(sorted, 0.50), p95: percentile(sorted, 0.95),
    p99: percentile(sorted, 0.99)};
}

function equalMeasure(actual, expected) {
  return object(actual) && actual.n === expected.n &&
    ['p50', 'p95', 'p99'].every(key => actual[key] === expected[key]);
}

export function validateNodeReport(report) {
  requireThat(object(report) && report.schemaVersion === 1, 'Unsupported or missing Node report schema');
  const {environment, config, trials, summary} = report;
  requireThat(object(environment) &&
    ['node', 'platform', 'release', 'arch', 'threeRevision', 'threeLockVersion'].every(k => nonempty(environment[k])) &&
    (nonempty(environment.cpu) || environment.cpu === null) &&
    positiveInt(environment.logicalCpus) && positiveInt(environment.availableParallelism) &&
    positiveInt(environment.memoryBytes) && (positiveInt(environment.memoryLimitBytes) || environment.memoryLimitBytes === null) &&
    (nonempty(environment.checkpointFilesystem) || environment.checkpointFilesystem === null) &&
    (environment.checkpointFilesystemMagic === null || /^0x[0-9a-f]+$/.test(environment.checkpointFilesystemMagic)) &&
    (environment.sourceCommit === null || /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/.test(environment.sourceCommit)),
    'Missing or incomplete environment metadata');
  requireThat(object(config) && exactLevels(config.triangles, triangleLevels) &&
    exactLevels(config.rtts, rttLevels), 'Incomplete 10k/100k/1m × 0/50/150 matrix configuration');
  requireThat(positiveInt(config.trials) && config.trials >= 3 && positiveInt(config.samples),
    'The validated matrix requires at least 3 trials per cell and exact positive sample counts');
  requireThat(config.objects === 1 && positiveInt(config.warmupTriangles) &&
    positiveInt(config.requestedDirtyVertices) &&
    config.trialIsolation === 'fresh-child-process' && config.rttSimulation === 'two local timer delays' &&
    config.checkpointPayload === 'synthetic indexed mesh bytes, not a Blender file' &&
    ['system-temp','explicit-dir'].includes(config.checkpointLocation) &&
    config.percentiles === 'nearest rank', 'Missing or incompatible benchmark scope metadata');
  const grouped = new Map();
  for (const triangles of triangleLevels) for (const rttMs of rttLevels)
    grouped.set(label(triangles, rttMs), []);
  requireThat(Array.isArray(trials) && trials.length === grouped.size * config.trials,
    'Incomplete or duplicate matrix trial rows');
  requireThat(Array.isArray(summary) && summary.length === grouped.size, 'Incomplete matrix summary');
  for (const trial of trials) {
    requireThat(object(trial), 'Invalid trial record');
    const key = label(trial.triangles, trial.rttMs);
    const list = grouped.get(key);
    requireThat(triangleLevels.includes(trial.triangles) && rttLevels.includes(trial.rttMs) && list,
      `Unexpected matrix cell ${key}`);
    requireThat(positiveInt(trial.trial) && trial.trial <= config.trials &&
      !list.some(previous => previous.trial === trial.trial), `Duplicate or invalid trial ID for ${key}`);
    const context = `cell ${key} trial ${trial.trial}`;
    requireThat(positiveInt(trial.vertices) && trial.observedTriangles === trial.triangles &&
      trial.dirtyVertices === Math.min(trial.vertices, config.requestedDirtyVertices),
      `Geometry-count positive control failed for ${context}`);
    for (const metric of arrays) {
      const samples = trial[metric];
      requireThat(Array.isArray(samples) && samples.length === config.samples && samples.every(time),
        `Missing, invalid, or incomplete ${metric} in ${context}`);
    }
    for (const metric of measuredOnce)
      requireThat(time(trial[metric]), `Missing or invalid ${metric} in ${context}`);
    requireThat(trial.backendConfirmMs.every((value, i) => value <= trial.simulatedConfirmMs[i]),
      `In-process confirmation is outside simulated round-trip for ${context}`);
    requireThat(positiveInt(trial.checkpointBytes) && trial.checkpointBytes === 12 * (trial.vertices + trial.triangles),
      `Wrong synthetic checkpoint file size for ${context}`);
    const m = trial.memory;
    requireThat(object(m) && positiveInt(m.rssStartBytes) && positiveInt(m.rssEndBytes) &&
      positiveInt(m.rssPeakBytes) && m.rssPeakBytes >= Math.max(m.rssStartBytes, m.rssEndBytes) &&
      positiveInt(m.heapUsedBytes) && positiveOrZeroInt(m.externalBytes) && positiveOrZeroInt(m.arrayBuffersBytes),
    `Invalid or mislabeled per-process memory in ${context}`);
    requireThat(trial.droppedFrames === null, `Node trial must not report a rendered frame count in ${context}`);
    list.push(trial);
  }

  const summaries = new Set();
  for (const row of summary) {
    requireThat(object(row), 'Invalid summary record');
    const key = label(row.triangles, row.rttMs);
    const list = grouped.get(key);
    requireThat(triangleLevels.includes(row.triangles) && rttLevels.includes(row.rttMs) && list &&
      list.length === config.trials && !summaries.has(key), `Missing or duplicate summary cell ${key}`);
    summaries.add(key);
    requireThat(row.trials === list.length && object(row.metrics) && row.droppedFrames === null,
      `Invalid summary cell ${key}`);
    for (const metric of arrays) {
      const expected = measure(list.flatMap(trial => trial[metric]));
      requireThat(equalMeasure(row.metrics[metric], expected), `Wrong summary for ${key} ${metric}`);
    }
    for (const metric of measuredOnce) {
      const expected = measure(list.map(trial => trial[metric]));
      requireThat(equalMeasure(row.metrics[metric], expected), `Wrong summary for ${key} ${metric}`);
    }
    const rss = measure(list.map(trial => trial.memory.rssPeakBytes));
    requireThat(equalMeasure(row.metrics.rssPeakBytes, rss), `Wrong process RSS summary for ${key}`);
  }
  return {
    status: 'verified-isolated-matrix',
    cells: grouped.size,
    trials: trials.length,
    storage: {location: config.checkpointLocation, filesystem: environment.checkpointFilesystem,
      filesystemMagic: environment.checkpointFilesystemMagic},
    measured: [
      'Node / Three adapter CPU timing, not visible feedback',
      'in-process SYNC-01 command confirmation',
      'in-process SYNC-04 scene assembly',
      'local file I/O using a real checkpoint store with synthetic bytes',
      'process RSS and JS heap / external / ArrayBuffer usage',
    ],
    emulated: ['RTT-delayed confirmation (0 means no added artificial wait)'],
    notMeasured: fullLiveGaps,
    fullProductionMatrix: false,
  };
}

const browserPhases = ['baseline-render-only', 'dirty-position-plus-render'];
function browserDistribution(actual, positive = false) {
  return object(actual) && time(actual.p50) && time(actual.p95) && time(actual.max) &&
    (!positive || actual.p50 > 0) && actual.p50 <= actual.p95 && actual.p95 <= actual.max;
}

export function validateBrowserReport(report) {
  requireThat(object(report) && report.schema === 'qa04-browser-v1', 'Unsupported browser report schema');
  if (report.status === 'unavailable') {
    requireThat(nonempty(report.reason) && (report.cases === undefined ||
      (Array.isArray(report.cases) && report.cases.length === 0)), 'Unavailable browser report needs a reason, not timings');
    return {status: 'unavailable', reason: report.reason, fullProductionMatrix: false};
  }
  requireThat(report.status === 'measured' && report.profile === 'full',
    'Incomplete browser matrix: unavailable or smoke profile is not full coverage');
  const {environment: env, plan, idleCadence, cases} = report;
  requireThat(object(env) && ['browser','platform','threeRevision','webgl','renderer'].every(key => nonempty(env[key])) &&
    nonempty(report.browserVersion) && env.visibility === 'visible' &&
    ['software','unknown-not-certified-native'].includes(env.renderingClass) &&
    typeof env.softwareRequested === 'boolean' && typeof env.unmaskedRendererAvailable === 'boolean',
    'Missing or invalid browser environment');
  requireThat(object(plan) && exactLevels(plan.triangleCounts, triangleLevels) && positiveInt(plan.repeats) &&
    plan.repeats >= 3 && ['sampleIntervals','idleSampleIntervals','warmupFrames','maxDirtyVertices','width','height']
      .every(key => positiveInt(plan[key])) && time(plan.pixelRatio) && plan.pixelRatio > 0,
    'Incomplete browser matrix configuration');
  requireThat(object(idleCadence) && idleCadence.sampleIntervals === plan.idleSampleIntervals &&
    browserDistribution(idleCadence.requestAnimationFrameMs, true) &&
    idleCadence.periodMs === idleCadence.requestAnimationFrameMs.p50,
    'Missing actual idle rAF calibration');
  requireThat(Array.isArray(cases) && cases.length === triangleLevels.length * browserPhases.length * plan.repeats,
    'Incomplete browser measurement rows');
  const seen = new Set();
  for (const row of cases) {
    requireThat(object(row) && triangleLevels.includes(row.triangleCount) && browserPhases.includes(row.phase) &&
      positiveInt(row.repetition) && row.repetition <= plan.repeats, 'Unexpected browser matrix cell');
    const key = `${row.triangleCount}/${row.phase}/${row.repetition}`;
    requireThat(!seen.has(key), `Duplicate browser cell ${key}`);
    seen.add(key);
    requireThat(positiveInt(row.vertexCount) && row.submittedTriangles === row.triangleCount &&
      positiveInt(row.drawCalls) && row.dirtyVertices === (row.phase === browserPhases[0]
        ? 0 : Math.min(row.vertexCount, plan.maxDirtyVertices)), `Browser draw count or dirty-range control failed for ${key}`);
    requireThat(row.sampleIntervals === plan.sampleIntervals && Array.isArray(row.intervalSamplesMs) &&
      row.intervalSamplesMs.length === plan.sampleIntervals && row.intervalSamplesMs.every(ms => time(ms) && ms > 0) &&
      browserDistribution(row.requestAnimationFrameMs, true) && browserDistribution(row.updateJsMs) &&
      browserDistribution(row.renderSubmitJsMs) && positiveOrZeroInt(row.estimatedMissedRefreshIntervals),
      `Incomplete browser timing samples for ${key}`);
    const stats = measure(row.intervalSamplesMs);
    requireThat(row.requestAnimationFrameMs.p50 === stats.p50 && row.requestAnimationFrameMs.p95 === stats.p95 &&
      row.requestAnimationFrameMs.max === Math.max(...row.intervalSamplesMs), `Wrong browser rAF summary for ${key}`);
  }
  return {
    status: 'verified-browser-probe',
    rows: cases.length,
    browser: report.browserVersion,
    renderer: env.renderer,
    renderingClass: env.renderingClass,
    viewport: {width: plan.width, height: plan.height, pixelRatio: plan.pixelRatio},
    measured: ['headless WebGL2 draw submission and browser requestAnimationFrame intervals'],
    estimates: ['missed refresh opportunities relative to idle rAF, not display drops'],
    notMeasured: fullLiveGaps,
    fullProductionMatrix: false,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const args = process.argv.slice(2);
    const productionRequested = args.includes('--require-production');
    const browserRequested = args.includes('--browser');
    const inputs = args.filter(a => a !== '--require-production' && a !== '--browser');
    requireThat(inputs.length === 1,
      'Usage: node qa/modules/qa-04/report.mjs [--browser] REPORT.json [--require-production]');
    const report = JSON.parse(await readFile(inputs[0], 'utf8'));
    const status = browserRequested ? validateBrowserReport(report) : validateNodeReport(report);
    console.log(JSON.stringify(status, null, 2));
    if (status.status === 'unavailable') process.exitCode = 1;
    if (productionRequested && !status.fullProductionMatrix) {
      console.error('Production acceptance incomplete: this artifact only covers an isolated probe.');
      process.exitCode = 1;
    }
  } catch (error) {
    console.error('QA-04 invalid result:', error.message);
    process.exitCode = 1;
  }
}
