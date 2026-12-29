import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const root=process.cwd();

test('MESH-111 native extrude manifold probe',{timeout:120000},async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'blender-link-mesh111-'));
  try{
    const probe=path.join(root,'server/modules/mesh-111/native_extrude_manifold.py');
    const out=execFileSync(process.env.BLENDER_BIN||'blender',['-b','--factory-startup','--python-exit-code','13','--python',probe,'--',dir],{cwd:root,encoding:'utf8',timeout:90000,maxBuffer:2*1024*1024});
    assert.match(out,/MESH111_NATIVE_PASS/);
    const result=JSON.parse(await fs.readFile(path.join(dir,'native-extrude-manifold.json'),'utf8'));
    assert.match(result.blender,/^4\.3\.2$/);
    assert.equal(result.operator,'bpy.ops.mesh.extrude_manifold');
    assert.equal(result.poll,true);
    assert.deepEqual(result.operatorResult,['FINISHED']);
    assert.equal(result.operatorError,null);
    assert.equal(result.geometryChanged,true);
    assert.equal(result.sourceUnchanged,true);
    assert.equal(result.invalid.zeroWrite,true);
    assert.equal(result.cancelled.zeroWrite,true);
    assert.equal(result.budgetWithinLimit,true);
    assert.equal(result.pass,true);
  }finally{await fs.rm(dir,{recursive:true,force:true});}
});
