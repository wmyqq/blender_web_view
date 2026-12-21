#!/usr/bin/env node
/** Serial, fresh-process CPU / protocol / filesystem measurements. No browser or network. */
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtemp,readFile,rm,stat,statfs,writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {performance} from 'node:perf_hooks';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {REVISION} from 'three';
import {createCommandState} from '../../../server/modules/sync-01/command-state.mjs';
import {openCheckpointStore} from '../../../server/modules/sync-02/checkpoint-store.mjs';
import {createSceneSync} from '../../../src/modules/sync-04/scene-sync.mjs';
import {createGeometryAdapter} from '../../../src/modules/view-03/geometry-adapter.mjs';

const entry=fileURLToPath(import.meta.url);
const repository = fileURLToPath(new URL('../../../',import.meta.url));
const warmupTriangles=1000;
const requestedDirtyVertices=64;
const elapsed = start => performance.now()-start;

function meshFixture(triangles) {
  const cells=Math.ceil(triangles/2);
  const columns=Math.ceil(Math.sqrt(cells));
  const stride=columns+1;
  const rows=Math.ceil(cells/columns);
  // Cover the exact final partial row without adding a whole unused row.
  const vertices=rows*stride+(cells-(rows-1)*columns)+1;
  const positions=new Float32Array(vertices*3);
  for (let i=0; i < vertices; ++i) {
    positions[i*3]=(i%stride)*.125;
    positions[i*3+1]=Math.floor(i/stride)*.125;
    positions[i*3+2]=(i%5)*.01;
  }
  const indices=new Uint32Array(triangles*3);
  for (let cell=0; cell < cells; ++cell) {
    const a=Math.floor(cell/columns)*stride + cell%columns;
    const b=a+1, c=a+stride, d=c+1, start=cell*6;
    indices[start]=a; indices[start+1]=b; indices[start+2]=c;
    if (start+5 < indices.length) {
      indices[start+3]=b; indices[start+4]=d; indices[start+5]=c;
    }
  }
  return {meshId:'qa-mesh',kind:'evaluated',topologyRev:1,layoutRev:1,positionRev:0,positions,triangles:indices};
}

function positionsAt(mesh,start,vertices) {
  return mesh.positions.slice(start*3,(start+vertices)*3);
}

function patch(mesh,adapter,dirty,start,sample) {
  dirty[2]=sample%2 ? .34 : .03;
  const before=performance.now();
  adapter.updatePositions({meshId:mesh.meshId,topologyRev:mesh.topologyRev,layoutRev:mesh.layoutRev,
    positionRev:sample,ranges:[{start,positions:dirty}]});
  return elapsed(before);
}

function warmup() {
  const mesh=meshFixture(warmupTriangles);
  const adapter=createGeometryAdapter();
  adapter.replace(mesh);
  const positions=positionsAt(mesh,10,requestedDirtyVertices);
  for (let i=1; i<=3; ++i) patch(mesh,adapter,positions,10,i);
  adapter.dispose();
  globalThis.gc?.();
}

function transportFixture(mesh) {
  const meta={session:'qa-04',generation:1};
  let writes=0;
  const commands=createCommandState({...meta,rev:0,topologyRev:()=>mesh.topologyRev,
    commit:()=>{ ++writes; return {accepted:true}; },preview:()=>({})});
  const scene=createSceneSync({session:meta.session,
    validateResource:(data,descriptor)=>{
      if (descriptor.id === 'position-span')
        assert.ok(data instanceof Float32Array && data.length === descriptor.scalars);
      else assert.equal(data,descriptor.rev);
      return data;
    },
    buildScene:({manifest,resources})=>({rev:manifest.rev,positionSpan:resources.get('position-span')})});
  const {connection}=scene.connect({...meta,rev:0});
  assert.equal(scene.stage(connection,{...meta,kind:'snapshot',rev:0,resources:[]}).status,'swapped');
  return {
    async confirm(sample,dirty,rttMs) {
      const command={v:2,kind:'command',...meta,id:`edit-${sample}`,baseRev:sample-1,phase:'commit',
        op:'mesh.translate',target:{mesh:mesh.meshId,topologyRev:mesh.topologyRev},args:{z:dirty[2]}};
      assert.equal(scene.rememberCommit(connection,command),true);
      const roundtrip=performance.now();
      if (rttMs) await delay(rttMs/2);
      const backend=performance.now();
      const receipt=await commands.dispatch(command);
      const backendConfirmMs=elapsed(backend);
      if (rttMs) await delay(rttMs/2);
      const simulatedConfirmMs=elapsed(roundtrip);
      assert.equal(receipt.kind,'ack');
      assert.equal(receipt.rev,sample);
      assert.equal(scene.confirmReceipt(connection,receipt),true);
      const start=performance.now();
      assert.equal(scene.stage(connection,{...meta,kind:'patch',fromRev:sample-1,rev:sample,resources:[
        {id:'position-span',scalars:dirty.length},{id:'revision',rev:sample},
      ]}).status,'awaiting-resources');
      assert.equal(scene.receive(connection,{...meta,rev:sample,id:'revision',value:sample}).status,'awaiting-resources');
      assert.equal(scene.getActive().rev,sample-1);
      assert.equal(scene.receive(connection,{...meta,rev:sample,id:'position-span',value:dirty.slice()}).status,'swapped');
      const sceneAssemblyMs=elapsed(start);
      assert.equal(scene.getActive().rev,sample);
      assert.equal(writes,sample);
      return {backendConfirmMs,simulatedConfirmMs,sceneAssemblyMs};
    },
  };
}

async function checkpoint(mesh,checkpointDir) {
  const directory=await mkdtemp(path.join(checkpointDir,'blender-link-qa04-'));
  try {
    const store=await openCheckpointStore({directory});
    // File size follows the case, but these are synthetic mesh bytes, not a
    // save through a Blender worker or a valid native Blender document.
    const bytes=array=>new Uint8Array(array.buffer,array.byteOffset,array.byteLength);
    const payload=[bytes(mesh.positions),bytes(mesh.triangles)];
    const start=performance.now();
    const receipt=await store.publish({expectedRevision:null,
      writeBlend:stage=>writeFile(stage,payload)});
    const checkpointSaveMs=elapsed(start);
    assert.equal(receipt.revision,0);
    assert.equal(receipt.size,mesh.positions.byteLength+mesh.triangles.byteLength);
    return {checkpointSaveMs,checkpointBytes:receipt.size};
  } finally {
    await rm(directory,{recursive:true,force:true});
  }
}

async function runTrial({triangles,rttMs,trial,samples,checkpointDir}) {
  warmup();
  const rssStartBytes=process.memoryUsage().rss;
  const mesh=meshFixture(triangles);
  const adapter=createGeometryAdapter();
  const start=performance.now();
  const initial=adapter.replace(mesh);
  const initialGeometryMs=elapsed(start);
  try {
    const vertices=mesh.positions.length/3;
    const dirtyVertices=Math.min(vertices,requestedDirtyVertices);
    const at=Math.floor((vertices-dirtyVertices)/2);
    const dirty=positionsAt(mesh,at,dirtyVertices);
    const adapterDirtyMs=[], backendConfirmMs=[], simulatedConfirmMs=[], sceneAssemblyMs=[];
    const transport=transportFixture(mesh);
    for (let sample=1; sample <= samples; ++sample) {
      adapterDirtyMs.push(patch(mesh,adapter,dirty,at,sample));
      // There is no renderer in Node. Simulate the successful GPU upload
      // consuming the dirty span so this fixture doesn't accumulate an
      // unbounded queue of spans, but don't include this in time.
      initial.geometry.getAttribute('position').clearUpdateRanges();
      const timing=await transport.confirm(sample,dirty,rttMs);
      backendConfirmMs.push(timing.backendConfirmMs);
      simulatedConfirmMs.push(timing.simulatedConfirmMs);
      sceneAssemblyMs.push(timing.sceneAssemblyMs);
    }
    assert.equal(adapter.getState().geometry,initial.geometry);
    const observedTriangles=initial.geometry.getIndex().count/3;
    assert.equal(observedTriangles,triangles);
    const saved=await checkpoint(mesh,checkpointDir);
    const memory=process.memoryUsage();
    return {triangles,observedTriangles,rttMs,trial,vertices,dirtyVertices,initialGeometryMs,adapterDirtyMs,backendConfirmMs,
      simulatedConfirmMs,sceneAssemblyMs,...saved,memory:{rssStartBytes,rssEndBytes:memory.rss,
        rssPeakBytes:process.resourceUsage().maxRSS*1024,heapUsedBytes:memory.heapUsed,
        externalBytes:memory.external,arrayBuffersBytes:memory.arrayBuffers},droppedFrames:null};
  } finally {
    adapter.dispose();
  }
}

function distribution(values) {
  const sorted=values.slice().sort((a,b)=>a-b);
  const percentile=p=>sorted[Math.ceil(p*sorted.length)-1];
  return {n:sorted.length,p50:percentile(.50),p95:percentile(.95),p99:percentile(.99)};
}

function summarize(trials,config) {
  return config.triangles.flatMap(triangles=>config.rtts.map(rttMs=>{
    const group=trials.filter(x=>x.triangles === triangles && x.rttMs === rttMs);
    return {triangles,rttMs,trials:group.length,metrics:{
      ...Object.fromEntries(['initialGeometryMs','adapterDirtyMs','backendConfirmMs','simulatedConfirmMs',
        'sceneAssemblyMs','checkpointSaveMs'].map(key=>[key,distribution(group.flatMap(x=>x[key]))])),
      rssPeakBytes:distribution(group.map(x=>x.memory.rssPeakBytes)),
    },droppedFrames:null};
  }));
}

function int(text,min,max,label) {
  if (!/^\d+$/.test(text) || !Number.isSafeInteger(Number(text)) || Number(text)<min || Number(text)>max)
    throw new TypeError(`${label} must be an integer from ${min} to ${max}`);
  return Number(text);
}

function list(text,min,max,label) {
  const items=text.split(',').map(part=>int(part,min,max,label));
  if (items.length>3 || new Set(items).size !== items.length)
    throw new TypeError(`Use at most three distinct values for ${label}`);
  return items;
}

async function memoryLimit() {
  if (process.platform !== 'linux') return null;
  for (const file of ['/sys/fs/cgroup/memory.max','/sys/fs/cgroup/memory/memory.limit_in_bytes']) {
    try {
      const raw=(await readFile(file,'utf8')).trim();
      if (raw === 'max') return null;
      const limit=Number(raw);
      if (Number.isSafeInteger(limit) && limit > 0) return limit;
    } catch { /* no readable cgroup memory controller */ }
  }
  return null;
}

async function filesystem(directory) {
  if (process.platform !== 'linux') return {checkpointFilesystem:null,checkpointFilesystemMagic:null};
  const magic=`0x${(await statfs(directory,{bigint:true})).type.toString(16)}`;
  const known={'0x1021994':'tmpfs','0x794c7630':'overlay','0xef53':'ext family',
    '0x9123683e':'btrfs','0x58465342':'xfs'};
  return {checkpointFilesystem:known[magic] ?? null,checkpointFilesystemMagic:magic};
}

async function main() {
  const {values}=parseArgs({options:{
    triangles:{type:'string',default:'10000,100000,1000000'},
    rtts:{type:'string',default:'0,50,150'},
    trials:{type:'string',default:'3'},
    samples:{type:'string',default:'12'},
    out:{type:'string'},
    'checkpoint-dir':{type:'string'},
    help:{type:'boolean',short:'h'},
  }});
  if (values.help) {
    process.stdout.write('Usage: node qa/modules/qa-04/bench.mjs [--triangles 10000,100000,1000000] '+
      '[--rtts 0,50,150] [--trials 3] [--samples 12] [--checkpoint-dir existing-dir] [--out new-file.json]\n');
    return;
  }
  const checkpointDir=path.resolve(values['checkpoint-dir'] ?? os.tmpdir());
  if (!(await stat(checkpointDir)).isDirectory()) throw new TypeError('Checkpoint path is not a directory');
  const config={triangles:list(values.triangles,1,1_000_000,'triangles'),rtts:list(values.rtts,0,300,'RTT'),
    trials:int(values.trials,1,8,'trials'),samples:int(values.samples,1,32,'samples'),warmupTriangles,
    requestedDirtyVertices,objects:1,trialIsolation:'fresh-child-process',rttSimulation:'two local timer delays',
    checkpointLocation:values['checkpoint-dir']===undefined ? 'system-temp' : 'explicit-dir',
    checkpointPayload:'synthetic indexed mesh bytes, not a Blender file',percentiles:'nearest rank'};
  const trials=[];
  for (const triangles of config.triangles) {
    for (const rttMs of config.rtts) {
      for (let trial=1; trial<=config.trials; ++trial) {
        const args={triangles,rttMs,trial,samples:config.samples,checkpointDir};
        const child=spawnSync(process.execPath,['--expose-gc',entry,'--internal-trial',JSON.stringify(args)],
          {encoding:'utf8',timeout:120_000,maxBuffer:1024*1024,killSignal:'SIGKILL'});
        if (child.error || child.status !== 0)
          throw new Error(`Trial failed: ${triangles} triangles / ${rttMs} ms / #${trial}: ${child.stderr || child.error || child.signal}`);
        trials.push(JSON.parse(child.stdout));
      }
    }
  }
  let sourceCommit=null;
  try {
    sourceCommit=execFileSync('git',['rev-parse','HEAD'],{cwd:repository,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();
  } catch { /* allow exported source archives */ }
  const lock=JSON.parse(await readFile(path.join(repository,'package-lock.json'),'utf8'));
  const environment={node:process.version,platform:process.platform,release:os.release(),arch:process.arch,
    cpu:os.cpus()[0]?.model ?? null,logicalCpus:os.cpus().length,availableParallelism:os.availableParallelism(),
    memoryBytes:os.totalmem(),memoryLimitBytes:await memoryLimit(),...await filesystem(checkpointDir),
    threeRevision:REVISION,threeLockVersion:lock.packages['node_modules/three'].version,sourceCommit};
  const report={schemaVersion:1,environment,config,trials,summary:summarize(trials,config)};
  const json=JSON.stringify(report,null,2)+'\n';
  if (values.out) await writeFile(values.out,json,{flag:'wx'});
  process.stdout.write(json);
}

if (process.argv[2] === '--internal-trial') {
  const args=JSON.parse(process.argv[3]);
  // The child can be launched independently, so enforce the same ceilings.
  for (const [key,min,max] of [['triangles',1,1_000_000],['rttMs',0,300],['trial',1,8],['samples',1,32]])
    int(String(args[key]),min,max,key);
  process.stdout.write(JSON.stringify(await runTrial(args)));
} else {
  await main();
}
