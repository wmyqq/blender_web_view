import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const args = process.argv.slice(2);
assert.equal(args.length,2,'usage: native-readback.mjs TRUSTED_SAVE.blend TRUSTED_REOPEN.blend');
const inputs = await Promise.all(args.map(filename => fs.realpath(filename)));
assert.ok(inputs.every(filename => path.extname(filename).toLowerCase() === '.blend'));
assert.notEqual(inputs[0],inputs[1],'save and reopen must be independent artifact files');
const original = await Promise.all(inputs.map(async filename => ({
  bytes:await fs.readFile(filename), stat:await fs.stat(filename,{bigint:true}),
})));
assert.notDeepEqual([original[0].stat.dev,original[0].stat.ino],[original[1].stat.dev,original[1].stat.ino],
  'save and reopen artifacts cannot be hardlinks to the same file');
const blender = process.env.BLENDER_BIN || 'blender';
const python = process.env.PYTHON_BIN || 'python3';
const capture = fileURLToPath(new URL('../qa-02/capture_scene.py', import.meta.url));
const compare = fileURLToPath(new URL('../qa-02/scene_diff.py', import.meta.url));
const scratch = await fs.mkdtemp(path.join(os.tmpdir(),'qa03-native-readback-'));
const env = {...process.env, XDG_CACHE_HOME:path.join(scratch,'cache')};
delete env.DISPLAY;
delete env.WAYLAND_DISPLAY;

try {
  await fs.mkdir(env.XDG_CACHE_HOME);
  const dto = [];
  for (const [i,input] of inputs.entries()) {
    dto.push(path.join(scratch,`capture-${i}.json`));
    execFileSync(blender,['--background','--factory-startup','--disable-autoexec','--python-exit-code','1','-t','2',
      input,'--python',capture,'--','--output',dto[i]],{
      env, encoding:'utf8', timeout:35000, maxBuffer:4*1024*1024,
    });
  }
  const snapshots = await Promise.all(dto.map(async filename => JSON.parse(await fs.readFile(filename,'utf8'))));
  assert.equal(snapshots[0].meta.blenderVersion,snapshots[1].meta.blenderVersion);
  assert.equal(snapshots[0].meta.blenderBuildHash,snapshots[1].meta.blenderBuildHash);
  const comparison = spawnSync(python,['-I',compare,...dto],{env,encoding:'utf8',timeout:12000,maxBuffer:1024*1024});
  assert.ifError(comparison.error);
  const diff = JSON.parse(comparison.stdout);
  for (const [i,input] of inputs.entries()) {
    assert.deepEqual(await fs.readFile(input),original[i].bytes,'input .blend contents preserved');
    const stat = await fs.stat(input,{bigint:true});
    for (const key of ['ino','dev','mode','size','mtimeNs','ctimeNs'])
      assert.equal(stat[key],original[i].stat[key],`input ${key} preserved`);
  }
  console.log(JSON.stringify({
    status:diff.status, scope:'native semantic readback only, not proof of UI actions',
    blenderVersion:snapshots[0].meta.blenderVersion, blenderBuildHash:snapshots[0].meta.blenderBuildHash,
    scene:snapshots[0].meta.scene, sameFileBytes:original[0].bytes.equals(original[1].bytes),
    inputFilesPreserved:true, objectCounts:snapshots.map(s=>s.objects.filter(o=>o.mesh).map(o=>({
      name:o.name, vertices:o.mesh.vertices.length, edges:o.mesh.edges.length,
      faces:o.mesh.faces.length, modifiers:o.modifiers.map(m=>m.type),
    }))), differences:diff.differences, differenceCount:diff.differenceCount, issues:diff.issues,
  },null,2));
  assert.equal(comparison.status,0,'native semantic readback must be supported and equal');
  assert.equal(diff.status,'equal');
  assert.equal(diff.differenceCount,0);
} finally {
  await fs.rm(scratch,{recursive:true,force:true});
}
