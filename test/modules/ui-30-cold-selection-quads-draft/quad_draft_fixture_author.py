"""Future isolated fixture generation ONLY. One new test archive save, no stock
selection or product. Do not invoke absent explicit parent native slot."""
import bpy,os,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
MODULE=HERE.parents[2]/'server/modules/ui-30-cold-selection-quads-draft'
sys.path[:0]=[str(HERE),str(MODULE)]
import cold_selection_quads_native as leaf
from quad_draft_fixture_spec import shape,CASES
from quad_draft_fixture_common import SOURCE_SHA,PRIOR_SHA,BUILD,need,H,eq,read,dump,private_file,strip_quad_fields,authored

def main():
    case,job_path,old_receipt=sys.argv[sys.argv.index('--')+1:]
    job=Path(job_path).resolve();source=job/'source.blend';target=job/'fixture.blend';proof=job/'author-proof.json'
    need(os.environ.get('UI30_QUAD_FIXTURE_SLOT_GRANTED')=='1'and os.environ.get('UI30_QUAD_FIXTURE_APPROVED_CASE')==case and
         os.environ.get('UI30_QUAD_FIXTURE_APPROVED_AUTHOR_SHA256')==H(Path(__file__)) and case in CASES,'exact fixture author authorization')
    need(not target.exists()and not proof.exists()and Path(bpy.data.filepath).resolve()==source and bpy.app.background and
         tuple(bpy.app.version)==(5,3,1)and bpy.app.build_hash==BUILD,'wrong fixed fixture runtime/path')
    private_file(source);need(H(source)==SOURCE_SHA and H(Path(old_receipt))==PRIOR_SHA,'fixed original archival evidence')
    before=leaf.capture(leaf.scope(),{'seed':{'selectedIds':['A'],'activeId':'A'}})
    need(eq(strip_quad_fields(before),read(old_receipt)['before']),'new leaf original raw differs from actual old source')
    spec=shape(case)
    for name,(verts,faces,counts)in spec.items():
        ob=bpy.context.view_layer.objects.get(name);need(ob is not None and ob.type=='MESH','fixture object absent')
        old=ob.data;original_name=old.name_full
        need(old.users==1 and len(old.materials)==1 and old.materials[0]is not None,'fixture source mesh/material not ordinary exclusive')
        mat=old.materials[0]
        new=bpy.data.meshes.new('UI30QuadFixtureTemp_'+name)
        new.from_pydata(verts,[],faces);new.materials.append(mat)
        uv=new.uv_layers.new(name='ProofUV')
        for i,x in enumerate(uv.uv):x.vector=((i%4)/4.,(i//4)/8.)
        attr=new.attributes.new(name='ProofScalar',type='FLOAT',domain='POINT')
        for i,x in enumerate(attr.data):x.value=i/8.
        new.update()
        ob.data=new;need(old.users==0,'old mesh still owned')
        bpy.data.meshes.remove(old);new.name=original_name
        need(new.name_full==original_name,'fixture mesh semantic identity differs')
    bpy.context.view_layer.update()
    changed=authored(leaf.capture(leaf.scope(),{'seed':{'selectedIds':['A'],'activeId':'A'}}),case,before)
    need(H(source)==SOURCE_SHA,'source archive changed before fixture save')
    bpy.context.preferences.filepaths.save_version=0
    need(bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)=={'FINISHED'}and target.is_file(),'new test archive save')
    after=authored(leaf.capture(leaf.scope(),{'seed':{'selectedIds':['A'],'activeId':'A'}}),case,before)
    need(eq(changed,after)and H(source)==SOURCE_SHA,'new test archive save changed observed protected/geometry state')
    dump(proof,{'case':case,'sourceSha256':SOURCE_SHA,'fixtureSha256':H(target),'runtime':[5,3,1],'build':BUILD.decode(),
                'stockDispatch':0,'testFixtureOnly':True,'sourceWritten':False,'before':before,'authored':changed,'afterSave':after})
if __name__=='__main__':main()
