import {
  Mesh,MeshNormalMaterial,OrthographicCamera,REVISION,Scene,WebGLRenderer
} from 'three';
import {createGeometryAdapter} from '../../../src/modules/view-03/geometry-adapter.mjs';

const query=new URLSearchParams(location.search);
const smoke=query.get('profile')==='smoke';
const softwareRequested=query.get('software')==='1';
const plan={
  triangleCounts:smoke?[10000]:[10000,100000,1000000],
  repeats:smoke?1:3,
  warmupFrames:smoke?2:4,
  sampleIntervals:smoke?4:20,
  idleSampleIntervals:smoke?6:24,
  maxDirtyVertices:128,
  width:640,height:360,pixelRatio:1
};
const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const round=n=>Number(n.toFixed(3));
function timing(samples) {
  const sorted=[...samples].sort((a,b)=>a-b);
  const at=q=>sorted[Math.max(0,Math.ceil(sorted.length*q)-1)];
  return {p50:round(at(.5)),p95:round(at(.95)),max:round(sorted.at(-1))};
}
function intervals(timestamps) {return timestamps.slice(1).map((time,i)=>time-timestamps[i]);}
function estimateMisses(samples,period) {
  return samples.reduce((count,ms)=>count+Math.max(0,Math.round(ms/period)-1),0);
}
function environment(gl) {
  const debug=gl.getExtension('WEBGL_debug_renderer_info');
  const unmasked=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null;
  const software=/swiftshader|llvmpipe|lavapipe|software|softpipe/i.test(unmasked??'');
  return {
    browser:navigator.userAgent,platform:navigator.platform,
    logicalProcessors:navigator.hardwareConcurrency??null,
    threeRevision:REVISION,webgl:gl.getParameter(gl.VERSION),
    renderer:unmasked??gl.getParameter(gl.RENDERER),
    unmaskedRendererAvailable:Boolean(unmasked),softwareRequested,
    renderingClass:software?'software':'unknown-not-certified-native',
    visibility:document.visibilityState
  };
}

// Fixed, non-overlapping quads on a minimal indexed grid. Triangles beyond the exact
// requested count are not created or drawn. All geometry fits the fixed camera.
function grid(triangleCount) {
  const cells=triangleCount/2, cols=Math.ceil(Math.sqrt(cells*16/9)), rows=Math.ceil(cells/cols);
  const stride=cols+1;
  const positions=new Float32Array(stride*(rows+1)*3);
  let at=0;
  for(let y=0;y<=rows;y++) for(let x=0;x<=cols;x++) {
    positions[at++]=x/cols*1.8-.9;
    positions[at++]=y/rows*1.8-.9;
    positions[at++]=0;
  }
  const triangles=new Uint32Array(triangleCount*3);
  for(let c=0;c<cells;c++) {
    const a=Math.floor(c/cols)*stride+c%cols;
    const b=a+1,d=a+stride,e=d+1;
    triangles.set([a,b,d,d,b,e],c*6);
  }
  return {positions,triangles};
}

async function benchmark() {
  const canvas=document.getElementById('view');
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
  if (!gl) return {status:'unavailable',reason:'No WebGL2 context',browser:navigator.userAgent};
  if (document.visibilityState!=='visible')
    return {status:'unavailable',reason:'Browser tab is not visible; requestAnimationFrame is not comparable',environment:environment(gl)};
  const env=environment(gl);
  const calibration=[];
  for (let i=0;i<=plan.idleSampleIntervals;i++) calibration.push(await nextFrame());
  const idle=intervals(calibration),period=[...idle].sort((a,b)=>a-b)[Math.ceil(idle.length/2)-1];
  if (!(period>0))
    return {status:'unavailable',reason:'Invalid idle requestAnimationFrame cadence',environment:env};
  const renderer=new WebGLRenderer({canvas,context:gl});
  renderer.setPixelRatio(plan.pixelRatio);
  renderer.setSize(plan.width,plan.height,false);
  const scene=new Scene(),camera=new OrthographicCamera(-1,1,1,-1,.1,10);
  camera.position.z=2;
  const material=new MeshNormalMaterial(),report=[];
  try {
    for (const triangleCount of plan.triangleCounts) {
      const layout=grid(triangleCount);
      const mesh=new Mesh(undefined,material);
      const adapter=createGeometryAdapter({target:mesh});
      let state=adapter.replace({kind:'evaluated',meshId:'qa-mesh',topologyRev:1,layoutRev:1,positionRev:0,...layout});
      scene.add(mesh);
      const vertexCount=layout.positions.length/3;
      const dirtyVertices=Math.min(plan.maxDirtyVertices,vertexCount);
      const dirtyStart=Math.floor((vertexCount-dirtyVertices)/2);
      const rangeA=layout.positions.slice(dirtyStart*3,(dirtyStart+dirtyVertices)*3);
      const rangeB=rangeA.slice();
      for(let i=2;i<rangeA.length;i+=3) {rangeA[i]=.02;rangeB[i]=-.02;}
      let dirtyStep=0;
      function submit(phase) {
        if (gl.isContextLost()) throw new Error('WebGL2 context was lost during the run');
        const before=performance.now();
        if(phase==='dirty-position-plus-render') {
          const {meshId,topologyRev,layoutRev,positionRev}=state;
          state=adapter.updatePositions({meshId,topologyRev,layoutRev,positionRev:positionRev+1,
            ranges:[{start:dirtyStart,positions:dirtyStep++%2===0?rangeA:rangeB}]});
        }
        const beforeRender=performance.now();
        renderer.render(scene,camera);
        const after=performance.now();
        if (renderer.info.render.triangles!==triangleCount)
          throw new Error(`Expected ${triangleCount} triangles, renderer submitted ${renderer.info.render.triangles}`);
        return [beforeRender-before,after-beforeRender];
      }
      try {
        for(let repetition=1;repetition<=plan.repeats;repetition++) {
          const order=['baseline-render-only','dirty-position-plus-render'];
          if (repetition%2===0) order.reverse();
          for (const phase of order) {
            for(let i=0;i<plan.warmupFrames;i++) {await nextFrame();submit(phase);}
            const frames=[],updates=[],renders=[];
            // Each interval spans the preceding callback's submission, so
            // use one extra rAF timestamp for the last measured submission.
            for(let i=0;i<plan.sampleIntervals;i++) {
              frames.push(await nextFrame());
              const [updateCpu,renderCpu]=submit(phase);
              updates.push(updateCpu);renders.push(renderCpu);
            }
            frames.push(await nextFrame());
            const samples=intervals(frames);
            if (document.visibilityState!=='visible' || samples.some(ms=>!(ms>0)))
              throw new Error('Visibility or rAF timestamps changed during measurement');
            report.push({
              triangleCount,repetition,phase,sampleIntervals:samples.length,
              vertexCount,dirtyVertices:phase==='dirty-position-plus-render'?dirtyVertices:0,
              submittedTriangles:renderer.info.render.triangles,drawCalls:renderer.info.render.calls,
              requestAnimationFrameMs:timing(samples),
              estimatedMissedRefreshIntervals:estimateMisses(samples,period),
              updateJsMs:timing(updates),renderSubmitJsMs:timing(renders),
              intervalSamplesMs:samples.map(round)
            });
          }
        }
      } finally {
        adapter.dispose();
        mesh.geometry.dispose(); // The initial borrowed Three geometry now belongs to the caller again.
        scene.remove(mesh);
      }
    }
  } finally {
    material.dispose();
    renderer.dispose();
  }
  return {status:'measured',environment:env,plan,
    idleCadence:{sampleIntervals:idle.length,periodMs:round(period),requestAnimationFrameMs:timing(idle)},
    cases:report,
    limitations:[
      'Synthetic local viewport. No Blender, network, user model, native UI or presentation trace.',
      'rAF gaps estimate skipped opportunities relative to measured idle cadence, not compositor drops or displayed FPS.',
      'JS times include synchronous CPU work and renderer submission only, not GPU completion.',
      'Dirty workload uses VIEW-03 fallback normal and bounds recalculation; baseline only renders static buffers.'
    ]};
}

let report;
try {report=await benchmark();}
catch(error) {report={status:'unavailable',reason:String(error?.message??error)};}
const result={schema:'qa04-browser-v1',profile:smoke?'smoke':'full',...report};
document.getElementById('result').textContent=JSON.stringify(result,null,2);
if (query.get('runner')==='1') await fetch('/qa04-result',{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(result)
});
