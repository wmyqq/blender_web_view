import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// All records here are synthetic verifier controls, never replay evidence.
// The PNG is a valid RGBA8 1x1 asset. The header-only .blend stubs test
// artifact identity checks, not native compatibility (see native-readback).
const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c63909453fe0f000208015a7c3052800000000049454e44ae426082','hex');
const hash = input => createHash('sha256').update(input).digest('hex');
const bytes = Buffer.from('BLENDER deterministic QA-03 comparator control, not a scene');
const differentBytes = Buffer.concat([bytes,Buffer.from(', other bytes')]);
const persisted = hash(bytes);
const python = process.env.PYTHON_BIN || 'python3';
const verifier = fileURLToPath(new URL('./verify.py',import.meta.url));
const scratch = await fs.mkdtemp(path.join(os.tmpdir(),'qa03-evidence-controls-'));
const commit = 'a'.repeat(40);
const same = {
  session:'test-session-a', document:'test-document-a', revision:0,
  vertices:9, edges:12, faces:4, mirror:false,
  sceneSha256:hash('pre-edit fixture'), meshSha256:hash('base-cage'),
};
const loop = {
  ...same, revision:1, vertices:12, edges:17, faces:6,
  sceneSha256:persisted, meshSha256:hash('loop-cage'),
};
const mirrored = {...loop,revision:2,mirror:true,sceneSha256:hash('mirror fixture')};
const undo = {...loop,revision:3};
const steps = [
  ['focus',{...same,viewportFocused:true,mode:'OBJECT'}],
  ['edit-mode',{...same,mode:'EDIT'}],
  ['select-vertex',{...same,mode:'EDIT',selectedVertices:[2]}],
  ['loop-preview-cancel',{...same,loopPreviewVisible:true}],
  ['cancel-loop',{...same,loopPreviewVisible:false}],
  ['loop-preview-commit',{...same,loopPreviewVisible:true}],
  ['commit-loop',loop],['add-mirror',mirrored],['undo-mirror',undo],
  ['download',{...undo,downloadPath:'test-download.blend'}],
  ['reopen',{...loop,revision:0,session:'test-session-b',document:'test-document-b',
    freshSession:true,sourceSha256:persisted}],
];
const source = {
  schemaVersion:1,planId:'qa-03-modeling-v1',scope:'full',
  metadata:{
    captureKind:'synthetic',testedCommit:commit,mainCommit:commit,ui03Integrated:true,
    browser:'synthetic QA control, no browser',fixture:'synthetic control only',
    viewport:[1,1],devicePixelRatio:1,
  },
  steps:steps.map(([id,observed])=>({id,status:'pass',observed,screenshot:id+'.png'})),
};

const step = (doc,id) => doc.steps.find(item=>item.id===id);
const passed = [];
async function control(name,mutate,expected,check=()=>{}) {
  const document = structuredClone(source);
  mutate(document);
  const filepath = path.join(scratch,name+'.json');
  await fs.writeFile(filepath,JSON.stringify(document)+'\n');
  const checkRun = spawnSync(python,['-I',verifier,filepath],{encoding:'utf8',timeout:10000,maxBuffer:1024*1024});
  assert.ifError(checkRun.error);
  const payload = JSON.parse(checkRun.stdout);
  assert.equal(payload.fullPassed,false,`${name} must not grant acceptance`);
  assert.equal(payload.status,expected,`${name}: ${JSON.stringify(payload)}`);
  assert.equal(checkRun.status,expected==='FAIL'?1:2,checkRun.stderr);
  check(payload);
  passed.push(name);
}

function reason(id,pattern) {
  return report => {
    assert.equal(step(report,id)?.status,'fail');
    assert.match(step(report,id)?.reason ?? '',pattern);
  };
}

try {
  for (const step of source.steps) await fs.writeFile(path.join(scratch,step.screenshot),png);
  await fs.writeFile(path.join(scratch,'test-download.blend'),bytes);
  await fs.writeFile(path.join(scratch,'different-download.blend'),differentBytes);

  await control('synthetic-complete-is-blocked', ()=>{}, 'BLOCKED', result => {
    assert.deepEqual(result.counts,{pass:11,fail:0,blocked:0});
  });
  await control('unmerged-exploratory-does-not-pass', document => {
    document.scope='exploratory';
    document.metadata.ui03Integrated=false;
  },'EXPLORATORY',result=>assert.equal(result.counts.pass,11));
  await control('topic-commit-does-not-pass',document=>{
    document.metadata.captureKind='browser';
    document.metadata.testedCommit='b'.repeat(40);
  },'BLOCKED',result=>assert.equal(result.counts.pass,11));
  await control('missing-evidence-step-is-blocked',document => {
    document.steps=document.steps.filter(entry=>entry.id!=='cancel-loop');
  },'BLOCKED',result => {
    assert.equal(step(result,'cancel-loop')?.status,'blocked');
    assert.equal(step(result,'commit-loop')?.status,'blocked');
  });
  await control('failed-step-requires-reason',document => {
    step(document,'cancel-loop').status='fail';
  },'INVALID',result=>assert.match(result.issues.join(' '),/needs a reason/));
  await control('cancel-must-not-write',document => {
    step(document,'cancel-loop').observed.sceneSha256=hash('changed despite same revision');
  },'FAIL',reason('cancel-loop',/Unexpected change to: sceneSha256/));
  await control('checkpoint-digest-is-required',document => {
    delete step(document,'cancel-loop').observed.sceneSha256;
  },'FAIL',reason('cancel-loop',/Missing checkpoint fields: sceneSha256/));
  await control('screenshot-is-required',document => {
    delete step(document,'focus').screenshot;
  },'FAIL',reason('focus',/Missing \.png artifact/));
  await control('screenshot-must-match-physical-viewport',document => {
    document.metadata.devicePixelRatio=2;
  },'FAIL',reason('focus',/does not match physical viewport/));
  await control('screenshot-cannot-be-reused',document => {
    // Exercise the real-full screenshot gate, but keep the dependency blocked.
    document.metadata.captureKind='browser';
    document.metadata.ui03Integrated=false;
    step(document,'edit-mode').screenshot=step(document,'focus').screenshot;
  },'FAIL',reason('edit-mode',/screenshots?|PNG/i));
  await control('navigation-is-not-in-place-editing',document=>{
    step(document,'edit-mode').observed.document='different-document';
  },'FAIL',reason('edit-mode',/navigated or reloaded/));
  await control('download-must-match-confirmed-bytes',document=>{
    step(document,'download').observed.downloadPath='different-download.blend';
  },'FAIL',reason('download',/do not match the reported confirmed scene/));
  await control('reopen-must-identify-its-source',document=>{
    delete step(document,'reopen').observed.sourceSha256;
  },'FAIL',reason('reopen',/source bytes do not match/));
  await control('valid-browser-import-remains-synthetic',document=>{
    Object.assign(step(document,'reopen').observed,{
      reopenMethod:'browser-import',beforeImportRevision:0,revision:1,
    });
  },'BLOCKED',result=>assert.equal(result.counts.pass,11));
  console.log(JSON.stringify({status:'PASS',scope:'synthetic verifier controls only',
    controls:passed, realUiAcceptance:false},null,2));
} finally {
  await fs.rm(scratch,{recursive:true,force:true});
}
