import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {promisify} from 'node:util';
import {openCheckpointStore} from '../../../server/modules/sync-02/checkpoint-store.mjs';

const fixtureURLs = [
  new URL('../../../qa/core-01/closed-by-mirror-start.blend', import.meta.url),
  new URL('../../../qa/inset-grid-fixture.blend', import.meta.url)
];
const moduleURL = new URL('../../../server/modules/sync-02/checkpoint-store.mjs', import.meta.url);
const execute = promisify(execFile);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const failure = message => Object.assign(new Error(message), {code:'EIO'});

async function fixture(t) {
  const temp = await fs.mkdtemp(join(tmpdir(),'blend-sync-02-test-'));
  t.after(() => fs.rm(temp,{recursive:true,force:true}));
  const directory = join(temp,'checkpoints');
  await fs.mkdir(directory);
  const source = [join(temp,'source-a.blend'),join(temp,'source-b.blend')];
  const bytes = await Promise.all(fixtureURLs.map(url => fs.readFile(url)));
  assert.notDeepEqual(bytes[0],bytes[1]);
  await Promise.all(source.map((path,i) => fs.writeFile(path,bytes[i],{flag:'wx'})));
  return {
    directory, manifest:join(directory,'confirmed.json'), source, bytes,
    open:(options={}) => openCheckpointStore({directory,...options}),
    writer:i => path => fs.copyFile(source[i],path),
    async originalsUnchanged() {
      for (let i=0;i<source.length;i++) assert.deepEqual(await fs.readFile(source[i]),bytes[i]);
    }
  };
}

async function confirmedIs(store, revision, bytes) {
  const confirmed = await store.getConfirmed();
  assert.equal(confirmed.revision,revision);
  assert.equal(confirmed.size,bytes.length);
  assert.equal(confirmed.sha256,digest(bytes));
  assert.deepEqual(await fs.readFile(confirmed.path),bytes);
  return confirmed;
}

async function seed(f) {
  const store=await f.open();
  const committed=await store.publish({expectedRevision:null,writeBlend:f.writer(0)});
  assert.deepEqual(committed,await confirmedIs(store,0,f.bytes[0]));
  return {store, committed, manifest:await fs.readFile(f.manifest)};
}

async function remainsAtFirst(f, store, manifest) {
  const before=await confirmedIs(store,0,f.bytes[0]);
  const restarted=await f.open();
  assert.deepEqual(await confirmedIs(restarted,0,f.bytes[0]),before);
  assert.deepEqual(await fs.readFile(f.manifest),manifest);
  await f.originalsUnchanged();
}

test('publishes two complete snapshots without overwriting input or the first checkpoint',async t=>{
  const f=await fixture(t);
  let checked=0;
  const checkedStore=await f.open({validateBlend:async staged=>{
    assert.deepEqual(await fs.readFile(staged),f.bytes[checked++]);
  }});
  assert.equal(await checkedStore.getConfirmed(),null);
  const first=await checkedStore.publish({expectedRevision:null,writeBlend:f.writer(0)});
  assert.deepEqual(first,await confirmedIs(checkedStore,0,f.bytes[0]));
  assert.notEqual(first.path,f.source[0]);
  let staleWriterCalls=0;
  await assert.rejects(checkedStore.publish({expectedRevision:null,writeBlend:async()=>{staleWriterCalls++}}),{code:'REV_CONFLICT'});
  assert.equal(staleWriterCalls,0);
  const second=await checkedStore.publish({expectedRevision:0,writeBlend:f.writer(1)});
  assert.deepEqual(second,await confirmedIs(checkedStore,1,f.bytes[1]));
  assert.notEqual(second.path,first.path);
  assert.notStrictEqual(await checkedStore.getConfirmed(),second);
  const restarted=await f.open();
  await confirmedIs(restarted,1,f.bytes[1]);
  assert.deepEqual(await fs.readFile(first.path),f.bytes[0]);
  assert.equal(checked,2);
  await f.originalsUnchanged();
});

test('a partial staged save failure does not replace the last confirmed download',async t=>{
  const f=await fixture(t);
  const {store,manifest}=await seed(f);
  let staged;
  await assert.rejects(store.publish({expectedRevision:0,writeBlend:async path=>{
    staged=path;
    await fs.writeFile(path,f.bytes[1].subarray(0,31));
    throw failure('partial save');
  }}));
  assert.ok(staged && resolve(staged)!==resolve(f.source[1]));
  await remainsAtFirst(f,store,manifest);
  await store.publish({expectedRevision:0,writeBlend:f.writer(1)});
  await confirmedIs(store,1,f.bytes[1]);
});

test('a native validation failure leaves the manifest and confirmed bytes unchanged',async t=>{
  const f=await fixture(t);
  const {manifest}=await seed(f);
  let checked=0;
  const store=await f.open({validateBlend:async staged=>{
    if ((await fs.readFile(staged)).equals(f.bytes[1])) {
      checked++;
      throw failure('fixture rejected by native-readback adapter');
    }
  }});
  await assert.rejects(store.publish({expectedRevision:0,writeBlend:f.writer(1)}));
  assert.equal(checked,1);
  await remainsAtFirst(f,store,manifest);
});

test('an injected checkpoint installation error preserves the previous manifest and download',async t=>{
  const f=await fixture(t);
  const {manifest}=await seed(f);
  let failures=0;
  const store=await f.open({fs:{...fs,link:async()=>{
    failures++;
    throw failure('checkpoint installation failed');
  }}});
  await assert.rejects(store.publish({expectedRevision:0,writeBlend:f.writer(1)}));
  assert.equal(failures,1);
  await remainsAtFirst(f,store,manifest);
});

test('a manifest rename failure leaves on-disk and in-memory confirmed state byte-identical',async t=>{
  const f=await fixture(t);
  const {manifest}=await seed(f);
  let failures=0;
  const store=await f.open({fs:{...fs,rename:async(from,to)=>{
    if (resolve(to)===resolve(f.manifest)) {
      failures++;
      throw failure('manifest publication failed');
    }
    await fs.rename(from,to);
  }}});
  await assert.rejects(store.publish({expectedRevision:0,writeBlend:f.writer(1)}));
  assert.equal(failures,1);
  await remainsAtFirst(f,store,manifest);
  const restarted=await f.open();
  await restarted.publish({expectedRevision:0,writeBlend:f.writer(1)});
  await confirmedIs(restarted,1,f.bytes[1]);
});

test('restart after process exit before manifest replacement never adopts the staged revision',async t=>{
  const f=await fixture(t);
  const {manifest}=await seed(f);
  const crashAtPublication=`
    import * as fs from 'node:fs/promises';
    import {resolve} from 'node:path';
    const [url,directory,manifest,source]=process.argv.slice(1);
    const {openCheckpointStore}=await import(url);
    let installed;
    const store=await openCheckpointStore({directory,fs:{...fs,
      async link(from,to) {
        await fs.link(from,to);
        installed=to;
      },
      async rename(from,to) {
        if (resolve(to)===resolve(manifest)) {
          if (!installed || !(await fs.readFile(installed)).equals(await fs.readFile(source))) {
            process.exit(73);
          }
          process.exit(71);
        }
        await fs.rename(from,to);
      }
    }});
    await store.publish({expectedRevision:0,writeBlend:stage=>fs.copyFile(source,stage)});
    process.exit(72);
  `;
  await assert.rejects(execute(process.execPath,[
    '--input-type=module','-e',crashAtPublication,moduleURL.href,f.directory,f.manifest,f.source[1]
  ]),{code:71});
  const restarted=await f.open();
  await remainsAtFirst(f,restarted,manifest);
  await restarted.publish({expectedRevision:0,writeBlend:f.writer(1)});
  await confirmedIs(restarted,1,f.bytes[1]);
});

test('manifest rename followed by directory sync failure is uncertain, not a rolled back commit',async t=>{
  const f=await fixture(t);
  await seed(f);
  let renamed=false, faults=0;
  const store=await f.open({fs:{...fs,
    async rename(from,to) {
      await fs.rename(from,to);
      if (resolve(to)===resolve(f.manifest)) renamed=true;
    },
    async open(path,...args) {
      const handle=await fs.open(path,...args);
      if (resolve(path)!==resolve(f.directory)) return handle;
      return new Proxy(handle,{get(target,key) {
        if (key==='sync') return async()=>{
          if (renamed) {
            faults++;
            throw failure('directory sync after manifest replacement failed');
          }
          return target.sync();
        };
        const value=Reflect.get(target,key,target);
        return typeof value==='function'?value.bind(target):value;
      }});
    }
  }});
  await assert.rejects(store.publish({expectedRevision:0,writeBlend:f.writer(1)}),{code:'PUBLISH_UNCERTAIN'});
  assert.ok(renamed);
  assert.equal(faults,1);
  await assert.rejects(async()=>store.getConfirmed());
  const reopened=await f.open();
  await confirmedIs(reopened,1,f.bytes[1]);
  await f.originalsUnchanged();
});

test('opening detects changed contents even when the confirmed file length is unchanged',async t=>{
  const f=await fixture(t);
  const {committed,manifest}=await seed(f);
  const changed=Buffer.from(f.bytes[0]);
  changed[changed.length-1]^=1;
  await fs.writeFile(committed.path,changed);
  assert.equal((await fs.stat(committed.path)).size,committed.size);
  await assert.rejects(f.open());
  assert.deepEqual(await fs.readFile(f.manifest),manifest);
  await f.originalsUnchanged();
});
