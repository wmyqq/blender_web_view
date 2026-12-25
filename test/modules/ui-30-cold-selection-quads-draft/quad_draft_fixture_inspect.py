"""Independent future readonly actual fixture reopen and exact worker bits()
native public triangle projection. No stock selection, edit or save."""
import ast,bpy,sys,os,struct
from pathlib import Path
HERE=Path(__file__).resolve().parent
MODULE=HERE.parents[2]/'server/modules/ui-30-cold-selection-quads-draft'
sys.path[:0]=[str(HERE),str(MODULE)]
import cold_selection_quads_native as leaf
from quad_draft_fixture_spec import CASES
from quad_draft_fixture_common import BUILD,SOURCE_SHA,WORKER_SHA,need,H,eq,read,dump,private_file,authored
def worker_bits(path):
    need(H(path)==WORKER_SHA,'exact original worker source pin')
    tree=ast.parse(Path(path).read_text())
    body=[n for n in tree.body if (isinstance(n,ast.FunctionDef)and n.name in ('require','sizes','bits'))or
                                 (isinstance(n,ast.Assign)and any(isinstance(t,ast.Name)and t.id=='LIMIT'for t in n.targets))]
    need(len(body)==4,'original worker bits source closure')
    ns={};exec(compile(ast.Module(body=body,type_ignores=[]),str(path),'exec'),ns)
    return ns['bits']
def v32(x):return struct.unpack('<f',bytes.fromhex(x[1]))[0]
def main():
    case,job_path,expected,author_hash,worker_path=sys.argv[sys.argv.index('--')+1:]
    job=Path(job_path).resolve();source=job/'source.blend';archive=job/'fixture.blend';proof=job/'author-proof.json';out=job/'independent-proof.json'
    need(os.environ.get('UI30_QUAD_FIXTURE_READ_SLOT_GRANTED')=='1'and os.environ.get('UI30_QUAD_FIXTURE_APPROVED_CASE')==case and
         os.environ.get('UI30_QUAD_FIXTURE_APPROVED_INSPECT_SHA256')==H(Path(__file__))and case in CASES,'exact fixture readonly grant')
    need(not out.exists()and Path(bpy.data.filepath).resolve()==archive and bpy.app.background and tuple(bpy.app.version)==(5,3,1)and
         bpy.app.build_hash==BUILD,'wrong independent fixture runtime/path')
    private_file(archive);private_file(source);need(H(source)==SOURCE_SHA and H(archive)==expected and H(proof)==author_hash,'exact test fixture pins')
    prior=read(proof);need(prior['case']==case and prior['fixtureSha256']==expected and prior['sourceSha256']==SOURCE_SHA and
         prior['stockDispatch']==0 and prior['sourceWritten']is False,'fixture author proof')
    req={'seed':{'selectedIds':['A'],'activeId':'A'}}
    before=authored(leaf.capture(leaf.scope(),req),case,prior['before'])
    need(eq(before,prior['afterSave']),'independent saved fixture raw differs')
    public={};bits=worker_bits(Path(worker_path))
    for ob in bpy.context.view_layer.objects:
        data=bits(ob.data,ob.matrix_world)
        raw=before['raw']['meshes'][ob.data.name_full]
        verts=before['raw']['objects'][ob.name_full]['worldVerts']
        # Actual native worker function is independently called above;
        # verification copies only the measured triangle rows, never derives.
        need(eq(data['vertices'],[[round(v32(x),7)for x in v]for v in verts])and eq(data['edges'],raw['edges'])and eq(data['faces'],raw['faces'])and
             eq(data['tri'],[[*t['vertices'],t['polygonIndex']]for t in raw['triangles']])and
             eq(data['hidden'],{'v':[],'e':[],'f':[]}),'actual public worker bits differs from independent raw native rows')
        public[ob.name_full]=data
    after=leaf.capture(leaf.scope(),req)
    need(eq(before,after)and H(archive)==expected and H(source)==SOURCE_SHA,'readonly public triangulation witness changed source')
    dump(out,{'case':case,'sourceSha256':SOURCE_SHA,'fixtureSha256':expected,'workerSourceSha256':WORKER_SHA,'runtime':[5,3,1],'build':BUILD.decode(),
              'testFixtureOnly':True,'sourceWritten':False,'stockDispatch':0,'before':before,'after':after,'actualPublicBits':public})
if __name__=='__main__':main()
