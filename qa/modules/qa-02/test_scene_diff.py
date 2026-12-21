from copy import deepcopy
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from scene_diff import compare_scenes


IDENTITY = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]
VISIBILITY = dict(show_viewport=True,show_render=True,show_in_editmode=False,show_on_cage=False)


def scene():
    def object_record(key,kind,parent=None):
        return dict(key=key,name=key,type=kind,parentKey=parent,parentType="OBJECT",parentBone="",
                    matrixWorld=IDENTITY[:],matrixLocal=IDENTITY[:],matrixParentInverse=IDENTITY[:],
                    modifiers=[],mesh=None)
    parent = object_record("Anchor","EMPTY")
    mesh = object_record("Mesh","MESH","Anchor")
    mesh["mesh"] = dict(key="MeshData",
        vertices=[[0,0,0],[1,0,0],[0,1,0],[1,-1,0]],
        edges=[[0,1],[1,2],[2,0],[0,3],[1,3]],
        faces=[[0,1,2],[1,0,3]],
        uvLayers=[dict(name="UV",active=True,activeRender=True,
                       faces=[[[0,0],[1,0],[0,1]],[[2,0],[3,0],[2,-1]]])],
        faceMaterials=[0,1],materials=["Steel","Rubber"])
    mesh["modifiers"] = [
        dict(name="Mirror",type="MIRROR",settings=dict(
            **VISIBILITY,use_axis=[True,False,False],use_bisect_axis=[False]*3,use_bisect_flip_axis=[False]*3,
            use_clip=False,use_mirror_vertex_groups=True,use_mirror_merge=True,use_mirror_u=False,
            use_mirror_v=False,use_mirror_udim=False,mirror_offset_u=0,mirror_offset_v=0,
            offset_u=0,offset_v=0,merge_threshold=.001,bisect_threshold=.001,mirror_object="Anchor")),
        dict(name="Boolean",type="BOOLEAN",settings=dict(
            **VISIBILITY,operation="DIFFERENCE",solver="EXACT",operand_type="OBJECT",object=None,
            collection=None,collection_objects=[],material_mode="INDEX",double_threshold=.00005,
            use_self=False,use_hole_tolerant=False)),
    ]
    return dict(schemaVersion=1,objects=[parent,mesh],unsupported=[],
                meta=dict(blenderVersion="5.3.1",blenderBuildHash="fixture",scene="Scene",frame=1,viewLayer="ViewLayer"))


class SemanticDiffTests(unittest.TestCase):
    def test_object_edge_face_order_and_face_start_do_not_change_semantics(self):
        left=scene()
        right=deepcopy(left)
        mesh=right["objects"][1]["mesh"]
        mesh["edges"]=[e[::-1] for e in mesh["edges"][::-1]]
        mesh["faces"]=[f[1:]+f[:1] for f in mesh["faces"][::-1]]
        mesh["faceMaterials"].reverse()
        layer=mesh["uvLayers"][0]
        layer["faces"]=[f[1:]+f[:1] for f in layer["faces"][::-1]]
        right["objects"].reverse()
        right["meta"]["blenderBuildHash"]="independently-generated"
        self.assertEqual(compare_scenes(left,right)["status"],"equal")

    def test_tolerance_and_point_identity_are_explicit(self):
        left=scene()
        right=deepcopy(left)
        right["objects"][1]["mesh"]["vertices"][1][0]+=.0000005
        self.assertEqual(compare_scenes(left,right)["status"],"equal")
        report=compare_scenes(left,right,tolerance=1e-8)
        self.assertEqual(report["differenceCount"],1)
        self.assertEqual(report["differences"][0]["path"],'objects["Mesh"].mesh.vertices[1]')
        mesh=right["objects"][1]["mesh"]
        mesh["vertices"][0],mesh["vertices"][1]=mesh["vertices"][1],mesh["vertices"][0]
        self.assertEqual(compare_scenes(left,right)["status"],"different")

    def test_connectivity_and_face_winding_observed_without_changing_coupled_uv(self):
        left=scene()
        right=deepcopy(left)
        mesh=right["objects"][1]["mesh"]
        mesh["edges"][3]=[2,3]
        mesh["faces"][0].reverse()
        mesh["uvLayers"][0]["faces"][0].reverse()
        findings=compare_scenes(left,right)["differences"]
        self.assertEqual([x["kind"] for x in findings],["edge","edge","face_winding"])
        mesh["faces"][1]=[0,2,3]
        findings=compare_scenes(left,right)["differences"]
        self.assertEqual(sum(x["kind"]=="face_connectivity" for x in findings),2)

    def test_uv_seam_and_active_flags(self):
        left=scene()
        right=deepcopy(left)
        layer=right["objects"][1]["mesh"]["uvLayers"][0]
        layer["activeRender"]=False
        layer["faces"][1][0][0]=2.5
        findings=compare_scenes(left,right)["differences"]
        self.assertEqual([x["kind"] for x in findings],["uv_layer","uv"])
        self.assertEqual(findings[1]["path"],'objects["Mesh"].mesh.faces[0,1,3].uv["UV"].corner[1]')

    def test_ordered_modifiers_parent_affine_matrices_and_materials(self):
        left=scene()
        right=deepcopy(left)
        obj=right["objects"][1]
        obj["parentKey"]=None
        obj["matrixWorld"][12]=.25
        obj["matrixParentInverse"][5]=-1
        obj["modifiers"].reverse()
        obj["modifiers"][1]["settings"]["use_clip"]=True
        obj["modifiers"][1]["settings"]["mirror_object"]=None
        obj["mesh"]["faceMaterials"][0]=1
        findings=compare_scenes(left,right)["differences"]
        for kind,count in {"parent":1,"matrix":2,"modifier_stack":1,"modifier_setting":2,"material":1}.items():
            self.assertEqual(sum(x["kind"]==kind for x in findings),count)
        self.assertEqual(len(findings),7)
        capped=compare_scenes(left,right,max_differences=1)
        self.assertEqual(capped["differenceCount"],len(findings))
        self.assertEqual(len(capped["differences"]),1)

    def test_bad_and_unmodeled_inputs_do_not_pass_equal(self):
        controls=[
            (lambda s:s["objects"][1]["mesh"]["edges"].append([0,7]),"invalid"),
            (lambda s:s["objects"][1]["mesh"].update(unknown=[]),"invalid"),
            (lambda s:s["objects"][1]["modifiers"][0]["settings"].update(unknown=False),"invalid"),
            (lambda s:s["objects"][1]["modifiers"][0]["settings"].pop("use_clip"),"unsupported"),
            (lambda s:s["objects"][1]["modifiers"][0].update(type="NODES",settings={}),"unsupported"),
            (lambda s:s["objects"][1].update(parentKey="Outside"),"unsupported"),
            (lambda s:s["objects"][0].update(parentKey="Mesh"),"invalid"),
            (lambda s:s["unsupported"].append({"path":"scene.fixture","reason":"Not supported"}),"unsupported"),
        ]
        for edit,status in controls:
            with self.subTest(status=status,edit=edit):
                broken=scene()
                edit(broken)
                report=compare_scenes(broken,broken)
                self.assertEqual(report["status"],status)
                self.assertGreaterEqual(len(report["issues"]),2)

    def test_cli_exit_codes_and_deterministic_json(self):
        script=Path(__file__).with_name("scene_diff.py")
        with tempfile.TemporaryDirectory() as name:
            a,b=Path(name)/"a.json",Path(name)/"b.json"
            left=scene()
            right=deepcopy(left)
            a.write_text(json.dumps(left),encoding="utf-8")
            b.write_text(json.dumps(right),encoding="utf-8")
            cmd=[sys.executable,str(script),str(a),str(b)]

            def run(expected, code):
                result=subprocess.run(cmd,capture_output=True,text=True,check=False)
                self.assertEqual(result.returncode,code,result.stderr)
                self.assertEqual(json.loads(result.stdout)["status"],expected)
                return result.stdout

            run("equal",0)
            right["objects"][1]["mesh"]["vertices"][1][2]=.125
            b.write_text(json.dumps(right),encoding="utf-8")
            self.assertEqual(run("different",1),run("different",1))
            b.write_text('{"schemaVersion":1,"schemaVersion":1}',encoding="utf-8")
            run("invalid",2)
            right["unsupported"]=[{"path":"fixture","reason":"Outside scope"}]
            b.write_text(json.dumps(right),encoding="utf-8")
            run("unsupported",2)


if __name__ == "__main__":
    unittest.main()
