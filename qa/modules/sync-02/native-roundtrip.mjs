import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openCheckpointStore} from '../../../server/modules/sync-02/checkpoint-store.mjs';

const executable = process.env.BLENDER_BIN || 'blender';
const fixture = fileURLToPath(new URL('./native-fixture.py', import.meta.url));
const script = fileURLToPath(import.meta.url);
const env = {...process.env};
delete env.DISPLAY;
delete env.WAYLAND_DISPLAY;

function native(op, ...args) {
  return execFileSync(executable, [
    '--factory-startup', '-b', '-Y', '--python-exit-code', '17', '-t', '2',
    '--python', fixture, '--', op, ...args.map(String),
  ], {env, timeout: 30000, stdio: ['ignore', 'pipe', 'pipe']}).toString();
}

function readNative(filename) {
  const prefix = 'SYNC02_NATIVE ';
  const line = native('read', filename).split(/\r?\n/).find(l => l.startsWith(prefix));
  assert.ok(line, 'Blender emitted the native mesh fingerprint');
  return JSON.parse(line.slice(prefix.length));
}

const digest = bytes => createHash('sha256').update(bytes).digest('hex');

function expectedNative(marker) {
  return {marker, locX: marker + 0.25, vertexZ: marker + 0.125, topology: [8, 12, 6]};
}

async function inspect(store) {
  const receipt = await store.getConfirmed();
  assert.ok(receipt, 'store resolves its confirmed checkpoint');
  const bytes = await fs.readFile(receipt.path);
  assert.equal(bytes.length, receipt.size);
  assert.equal(digest(bytes), receipt.sha256);
  return {
    revision: receipt.revision, size: bytes.length, sha256: receipt.sha256,
    native: readNative(receipt.path),
  };
}

if (process.argv[2] === '--reopen') {
  const store = await openCheckpointStore({directory: process.argv[3]});
  console.log(JSON.stringify(await inspect(store)));
} else {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'sync02-native-'));
  try {
    env.XDG_CACHE_HOME = path.join(root, 'cache');
    await fs.mkdir(env.XDG_CACHE_HOME);
    const directory = path.join(root, 'checkpoints');
    const manifest = path.join(directory, 'confirmed.json');
    const source = path.join(root, 'protected-input.blend');
    native('seed', source);
    const sourceBytes = await fs.readFile(source);
    let injectManifestFailure = false;
    let renameFailureCount = 0;
    const validatedMarkers = [];
    let injectUncertain = false;
    let renamedForUncertainFault = false;
    const store = await openCheckpointStore({
      directory,
      validateBlend(staged) {
        const shape = readNative(staged);
        assert.deepEqual(shape, expectedNative(shape.marker));
        validatedMarkers.push(shape.marker);
      },
      fs: {...fs, async rename(from, to) {
        if (injectManifestFailure && path.resolve(to) === manifest) {
          renameFailureCount++;
          throw Object.assign(new Error('Injected confirmed manifest rename failure'), {code: 'EIO'});
        }
        await fs.rename(from, to);
        if (injectUncertain && path.resolve(to) === manifest) renamedForUncertainFault = true;
      }, async open(filename, ...args) {
        const file = await fs.open(filename, ...args);
        if (renamedForUncertainFault && path.resolve(filename) === directory) {
          return {
            async sync() { throw Object.assign(new Error('Injected post-rename directory sync failure'), {code: 'EIO'}); },
            close: () => file.close(),
          };
        }
        return file;
      }},
    });

    const restart = () => JSON.parse(execFileSync(process.execPath, [
      script, '--reopen', directory,
    ], {env, timeout: 45000}).toString());
    const verifyUnchanged = async (expected, manifestBytes) => {
      assert.deepEqual(await fs.readFile(manifest), manifestBytes);
      assert.deepEqual(await inspect(store), expected);
      assert.deepEqual(restart(), expected, 'fresh Node process resolves the same confirmed .blend');
      assert.deepEqual(await fs.readFile(source), sourceBytes);
    };

    assert.equal(await store.getConfirmed(), null);
    const seed = await store.publish({
      expectedRevision: null,
      writeBlend: staged => { native('write', source, staged, 0); },
    });
    const committed = await store.publish({
      expectedRevision: seed.revision,
      writeBlend: staged => { native('write', seed.path, staged, 1); },
    });
    const latest = await inspect(store);
    assert.equal(latest.revision, 1);
    assert.deepEqual(latest.native, expectedNative(1));
    assert.notEqual(latest.sha256, seed.sha256);
    const manifestBytes = await fs.readFile(manifest);
    await verifyUnchanged(latest, manifestBytes);

    assert.deepEqual(validatedMarkers, [0, 1]);
    let nativeSaveFailed = false;
    await assert.rejects(store.publish({
      expectedRevision: latest.revision,
      writeBlend() {
        try { native('save-failure', committed.path, 2); }
        catch (error) { nativeSaveFailed = error.status === 17; throw error; }
        assert.fail('Blender unexpectedly saved through a file as directory');
      },
    }));
    assert.ok(nativeSaveFailed, 'Blender itself rejected the invalid save destination');
    assert.deepEqual(validatedMarkers, [0, 1]);
    await verifyUnchanged(latest, manifestBytes);

    injectManifestFailure = true;
    await assert.rejects(store.publish({
      expectedRevision: latest.revision,
      writeBlend: staged => { native('write', committed.path, staged, 2); },
    }));
    assert.equal(renameFailureCount, 1, 'failure reached manifest publication, after native save');
    assert.deepEqual(validatedMarkers, [0, 1, 2], 'candidate was a readable native .blend');
    injectManifestFailure = false;
    await verifyUnchanged(latest, manifestBytes);

    const retried = await store.publish({
      expectedRevision: latest.revision,
      writeBlend: staged => { native('write', committed.path, staged, 2); },
    });
    assert.equal(retried.revision, 2);
    const reopened = restart();
    assert.equal(reopened.sha256, retried.sha256);
    assert.deepEqual(reopened.native, expectedNative(2));
    assert.deepEqual(await fs.readFile(source), sourceBytes);

    injectUncertain = true;
    await assert.rejects(store.publish({
      expectedRevision: retried.revision,
      writeBlend: staged => { native('write', retried.path, staged, 3); },
    }), {code: 'PUBLISH_UNCERTAIN'});
    assert.ok(renamedForUncertainFault);
    assert.throws(() => store.getConfirmed(), {code: 'PUBLISH_UNCERTAIN'});
    let wroteWhileFenced = false;
    await assert.rejects(store.publish({
      expectedRevision: retried.revision,
      writeBlend() { wroteWhileFenced = true; },
    }), {code: 'PUBLISH_UNCERTAIN'});
    assert.equal(wroteWhileFenced, false);
    const reconciled = restart();
    assert.equal(reconciled.revision, 3);
    assert.deepEqual(reconciled.native, expectedNative(3));
    assert.deepEqual(await fs.readFile(source), sourceBytes);

    const version = execFileSync(executable, ['--version'], {env, timeout: 30000}).toString().split(/\r?\n/)[0];
    console.log(JSON.stringify({
      blender: version, status: 'PASS', confirmedRevisions: [0, 1, 2],
      revision1Sha256: latest.sha256, revision2Sha256: retried.sha256,
      saveFault: 'native Blender process exit 17',
      manifestFault: 'confirmed.json rename EIO after native validation',
      uncertainFault: 'post-rename directory sync EIO; fenced, reopen observed R3',
      reopen: 'new Node process + new Blender process',
      sourceBytesPreserved: true,
    }, null, 2));
  } finally {
    await fs.rm(root, {recursive: true, force: true});
  }
}
