import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createAutoSmoothAngleWorkflow} from '../../../server/modules/core-22-auto-smooth-angle/auto-smooth-angle-workflow.mjs'
import {autoSmoothAngleOp,autoSmoothAngleKind} from '../../../src/modules/core-22-auto-smooth-angle/auto-smooth-angle-contract.mjs'
import {autoSmoothAngleWitness,autoSmoothVersion,autoSmoothBuildHash} from '../../../src/modules/core-21-auto-smooth/auto-smooth-contract.mjs'
import {float32Bits} from '../../../src/modules/snap-keep-offset/keep-offset-contract.mjs'
import {fixture,fixtureState} from '../core-21-auto-smooth/synthetic-ui-fixture.mjs'
const s=await readFile(new URL('../../../server/index.mjs',import.meta.url),'utf8')
const worker=await readFile(new URL('../../../server/worker.py',import.meta.url),'utf8')
const native=await readFile(new URL('../../../server/modules/core-22-stock-angle/stock_angle_workflow.py',import.meta.url),'utf8')
const old=['collapse','deleteLoop','subdivideWire','extrudeVertex','materialPreserve','keepOffset','individualSnap','activeSnap','geometryOrigin','autoSmooth']
const route=p=>s.slice(s.indexOf("  if(p==='"+p+"'"),s.indexOf("\n  if(p===",s.indexOf("  if(p==='"+p+"'")+1))
test('CORE22 independent gate, local authority, all eleven peer retirements and prejournal raw+public validation',()=>{
 assert.match(s,/objectAutoSmoothAngleEnabled=objectAutoSmoothEnabled&&autoSmoothAngleFeatureEnabled\(process.env\)/)
 const common=s.split('\n').filter(line=>old.every(x=>line.includes(x+'Proof.invalidate();')))
 assert.ok(common.length>=44)
 for(const l of common)assert.equal(l.split('autoSmoothAngleProof.invalidate();').length,2)
 assert.match(s,/if\(client===worker\)autoSmoothAngleProof.invalidate\(\)/)
 assert.match(s,/autoSmoothAngleProof.invalidate\(\);\s*const ready=wait/)
 assert.match(s,/autoSmoothProof.observeObject\(name\);observeAngleFocus\(name\)/)
 assert.match(s,/account:angleAccount,workspace:angleWorkspace,revision:info.revision,entry:info.entries\[info.cursor\],\s*object:angleFocus.object,generation:worker,focusGeneration:angleFocus.generation/)
 const op=s.slice(s.indexOf('async function op(raw)'),s.indexOf('function enqueue(job)'))
 assert.match(op,/if\(raw\?\.op!==autoSmoothAngleOp\)autoSmoothAngleProof.invalidate\(\)/)
 assert.match(op,/angleConsumed=autoSmoothAngleProof.consume\(autoSmoothAngleContext\(autoSmoothAngleWorker\),raw\)/)
 assert.match(op,/workerData=angleConsumed.worker/)
 assert.match(op,/w!==autoSmoothAngleWorker\|\|client!==w\|\|!healthy\(w\)/)
 assert.match(op,/autoSmoothAngleProof.verify\(r,\{\.\.\.shape\(r\),revision:info.revision\+1\},angleConsumed,info.revision\)/)
 assert.ok(op.indexOf('autoSmoothAngleProof.verify(')<op.indexOf('return await commit(vid,r'))
 assert.match(op,/await restoreWorker\(w,old\);\s*await discardOutput\(w,output\)/)
 const pre=route('/api/preflight-object-auto-smooth-angle')
 assert.match(pre,/req.headers.origin[^\n]*x-modeler-token/)
 for(const x of [...old,'autoSmoothAngle'])assert.ok(pre.includes(x+'Proof.invalidate()'))
 assert.match(pre,/parseAutoSmoothAnglePreflight\(raw\)/)
 assert.match(pre,/rpc\(w,\{op:'preflight_object_auto_smooth_angle',object:data.object,data:data.selection\}\)/)
 assert.match(pre,/rpc\(w,\{op:'read',object:data.object\}\)/)
 assert.match(pre,/autoSmoothAngleProof.issue\(autoSmoothAngleContext\(w\),data,native,shape\(snapshot\)\)/)
 assert.doesNotMatch(pre,/output:|commit\(|save\(/)
 const cancel=route('/api/cancel-object-auto-smooth-angle')
 assert.match(cancel,/autoSmoothAngleProof.cancel\(autoSmoothAngleContext\(\),data\)/)
 assert.doesNotMatch(cancel,/\.invalidate\(|rpc\(|commit\(/)
})
test('CORE22 native workflow saves only after guarded setter and revalidates same source after save',()=>{
 assert.match(worker,/if op == 'preflight_object_auto_smooth_angle':\s+require\('output' not in p/)
 assert.match(worker,/if op=='object_auto_smooth_angle':[\s\S]*?return auto_smooth_angle_commit\(bpy,ob,p.get\('object'\),data,os.environ,snapshot,save,p\['output'\]/)
 assert.match(worker,/base\["objectAutoSmoothAngleStock"\]=auto_smooth_angle_meta/)
 assert.doesNotMatch(worker.slice(worker.indexOf('# Evaluate small modeling modifiers only'),worker.indexOf('# Certified official stock-only branch')),/'NODES'|"NODES"/)
 assert.equal(native.split('angle.commit_native(').length,2)
 assert.equal(native.split('angle.verify_change(').length,3)
 assert.equal(native.split('verify_snapshot(result,plan,after)').length,4)
 assert.ok(native.indexOf('angle.commit_native(')<native.indexOf('save(output)'))
 assert.ok(native.indexOf('save(output)')<native.lastIndexOf('angle.verify_change('))
 assert.doesNotMatch(native,/bpy.ops|shade_auto_smooth|Input_1.value=|TEST_CORE22_/)
})
function docs(){
 const before=fixtureState(fixture(10,4),true),after=fixtureState(fixture(30,4),true)
 before.revision=5
 const schema={angle:{type:'FLOAT',subtype:'ANGLE',unit:'ROTATION',isArray:false,readonly:false,mode:'VALUE',attributeName:'',
 hardMinBits:float32Bits(0),hardMaxBits:float32Bits(Math.fround(Math.PI)),softMinBits:float32Bits(0),softMaxBits:float32Bits(Math.fround(Math.PI))},
 ignore:{type:'BOOLEAN',isArray:false,readonly:false,mode:'VALUE',attributeName:''}}
 const metadata={block:null,inputSchema:schema,protectedDigest:'1'.repeat(64)}
 for(const v of [before,after]){delete v.objectAutoSmooth;v.objectAutoSmoothAngleEnabled=true;v.mesh.objectAutoSmoothAngleStock=structuredClone(metadata)}
 const selection={mode:'OBJECT',selected:['A'],angleDegrees:30},req={object:'A',revision:5,sequence:1,selection}
 const p={kind:autoSmoothAngleKind,object:'A',...selection,...autoSmoothAngleWitness(30),nativeVersion:[...autoSmoothVersion],buildHash:autoSmoothBuildHash,
  stockBefore:before.mesh.objectAutoSmoothStock,context:before.objectAutoSmoothContext,inputSchema:schema,protectedDigest:metadata.protectedDigest}
 after.objectAutoSmoothAngle={...structuredClone(p),stockAfter:structuredClone(after.mesh.objectAutoSmoothStock),actualProtectedDigest:p.protectedDigest,inputSchemaAfter:schema}
 const raw=structuredClone(after)
 delete raw.revision;delete raw.objectAutoSmoothEnabled;delete raw.objectAutoSmoothAngleEnabled
 const c={account:'local',workspace:'one',entry:'entry',revision:5,object:'A',generation:{},focusGeneration:{}}
 const edit=proof=>({op:autoSmoothAngleOp,object:'A',revision:5,data:{...selection,sequence:req.sequence,proof,confirm:true}})
 return {before,after,raw,p,req,c,edit}
}
test('workflow binds actual prior display, captures local immutable proof and refuses correlated result tampering before journal',()=>{
 const d=docs(),w=createAutoSmoothAngleWorkflow({enabled:true})
 assert.equal(createAutoSmoothAngleWorkflow().issue(d.c,d.req,d.p,d.before),null)
 assert.equal(w.issue(d.c,d.req,d.p,d.after),null)
 const first=w.issue(d.c,d.req,d.p,d.before);assert.ok(first)
 const second=w.issue(d.c,{...d.req,sequence:2},d.p,d.before);assert.ok(second)
 const old={object:'A',revision:5,sequence:1,proof:first.proof}
 assert.equal(w.cancel(d.c,old),false)
 const confirmed=d.edit(second.proof);confirmed.data.sequence=2
 const consumed=w.consume(d.c,confirmed);assert.ok(consumed)
 assert.equal(w.consume(d.c,confirmed),null)
 assert.ok(w.verify(d.raw,d.after,consumed,5))
 const r=structuredClone(d.raw),a=structuredClone(d.after)
 for(const v of [r,a]){v.mesh.vertices[0][0]+=0.5;v.mesh.evaluated.vertices[0][0]+=0.5}
 assert.equal(w.verify(r,a,consumed,5),false)
 const fresh=w.issue(d.c,d.req,d.p,d.before);assert.ok(fresh)
 assert.equal(w.consume({...d.c,focusGeneration:{}},d.edit(fresh.proof)),null)
 assert.equal(w.consume(d.c,d.edit(fresh.proof)),null)
 const latest=w.issue(d.c,d.req,d.p,d.before);assert.ok(latest);w.invalidate()
 assert.equal(w.consume(d.c,d.edit(latest.proof)),null)
})
