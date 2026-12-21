#!/usr/bin/env python3
"""Deterministic semantic comparison of captured Blender scene JSON, schema v1."""
import argparse
import json
import math
import sys

SCHEMA_VERSION = 1
DEFAULT_TOLERANCE = 1e-6


class InvalidScene(ValueError):
    def __init__(self, field, message):
        super().__init__(message)
        self.field = field


def need(ok, field, message):
    if not ok:
        raise InvalidScene(field, message)


def keys(value, required, field, optional=()):
    need(isinstance(value, dict), field, "Expected an object")
    missing = set(required) - value.keys()
    unknown = value.keys() - (set(required) | set(optional))
    if missing or unknown:
        parts = []
        if missing:
            parts.append("Missing fields: " + ", ".join(sorted(missing)))
        if unknown:
            parts.append("Unknown fields: " + ", ".join(sorted(unknown)))
        raise InvalidScene(field, "; ".join(parts))


def label(value, field, *, nullable=False, empty=False):
    if nullable and value is None:
        return
    need(isinstance(value, str) and (empty or value), field, "Expected a string")


def number(value):
    if type(value) not in (int, float):
        return False
    try:
        return math.isfinite(value)
    except OverflowError:
        return False


def array(value, field, size=None):
    need(isinstance(value, list) and (size is None or len(value) == size), field,
         "Expected an array" if size is None else f"Expected an array with {size} elements")


def floats(value, field, size):
    array(value, field, size)
    need(all(number(x) for x in value), field, "Expected finite numeric elements")


def index(value, vertices, field):
    need(type(value) is int and 0 <= value < vertices, field, "Vertex index is out of range")


def by_name(base, name):
    return f"{base}[{json.dumps(name, ensure_ascii=False)}]"


def cycle(face):
    start = face.index(min(face))
    return tuple(face[start:] + face[:start])


def face_key(face):
    forward = cycle(face)
    backward = cycle(face[::-1])
    return min(forward, backward)


def vertex_loop_path(field, indexes):
    return f"{field}[{','.join(str(i) for i in indexes)}]"


COMMON_MOD = {
    "show_viewport": "bool", "show_render": "bool",
    "show_in_editmode": "bool", "show_on_cage": "bool",
}
MIRROR_MOD = {
    "use_axis": "bool3", "use_bisect_axis": "bool3", "use_bisect_flip_axis": "bool3",
    "use_clip": "bool", "use_mirror_merge": "bool", "merge_threshold": "number",
    "bisect_threshold": "number", "mirror_object": "ref",
    "use_mirror_u": "bool", "use_mirror_v": "bool", "mirror_offset_u": "number",
    "mirror_offset_v": "number", "offset_u": "number", "offset_v": "number",
    "use_mirror_vertex_groups": "bool", "use_mirror_udim": "bool",
}
BOOLEAN_MOD = {
    "operation": "string", "solver": "string", "operand_type": "string",
    "material_mode": "string", "collection_objects": "refs",
    "object": "ref", "collection": "ref", "use_self": "bool",
    "use_hole_tolerant": "bool", "double_threshold": "number",
}
MODIFIERS = {
    "MIRROR": MIRROR_MOD,
    "BOOLEAN": BOOLEAN_MOD,
}


def setting(value, kind, field):
    if kind == "bool":
        need(type(value) is bool, field, "Expected a boolean")
    elif kind == "bool3":
        array(value, field, 3)
        need(all(type(x) is bool for x in value), field, "Expected a boolean vector")
    elif kind == "number":
        need(number(value), field, "Expected a finite number")
    elif kind in ("string", "ref"):
        label(value, field, nullable=kind == "ref")
    elif kind == "refs":
        array(value, field)
        for i, item in enumerate(value):
            label(item, f"{field}[{i}]")
        need(value == sorted(set(value)), field, "Expected sorted unique reference keys")


def mesh_check(mesh, field):
    keys(mesh, ("key", "vertices", "edges", "faces", "uvLayers", "faceMaterials", "materials"), field)
    label(mesh["key"], f"{field}.key")
    for name in ("vertices", "edges", "faces", "uvLayers", "materials"):
        array(mesh[name], f"{field}.{name}")
    nvertices = len(mesh["vertices"])
    for i, vertex in enumerate(mesh["vertices"]):
        floats(vertex, f"{field}.vertices[{i}]", 3)
    edges = set()
    for i, edge in enumerate(mesh["edges"]):
        where = f"{field}.edges[{i}]"
        array(edge, where, 2)
        for v in edge:
            index(v, nvertices, where)
        need(edge[0] != edge[1], where, "An edge must connect distinct vertices")
        normalized = tuple(sorted(edge))
        need(normalized not in edges, where, "Duplicate edge")
        edges.add(normalized)
    faces = {}
    for i, face in enumerate(mesh["faces"]):
        where = f"{field}.faces[{i}]"
        array(face, where)
        for v in face:
            index(v, nvertices, where)
        need(len(face) >= 3 and len(set(face)) == len(face), where, "Expected a face with distinct corners")
        fingerprint = face_key(face)
        need(fingerprint not in faces, where, "Duplicate faces cannot be matched unambiguously")
        faces[fingerprint] = i
    array(mesh["faceMaterials"], f"{field}.faceMaterials", len(faces))
    for i, slot in enumerate(mesh["materials"]):
        label(slot, f"{field}.materials[{i}]", nullable=True)
    for i, slot in enumerate(mesh["faceMaterials"]):
        need(type(slot) is int and 0 <= slot < max(1, len(mesh["materials"])),
             f"{field}.faceMaterials[{i}]", "Material slot is out of range")

    layers = {}
    for i, layer in enumerate(mesh["uvLayers"]):
        where = f"{field}.uvLayers[{i}]"
        keys(layer, ("name", "active", "activeRender", "faces"), where)
        label(layer["name"], f"{where}.name")
        need(layer["name"] not in layers, where, "Duplicate UV layer name")
        for flag in ("active", "activeRender"):
            need(type(layer[flag]) is bool, f"{where}.{flag}", "Expected a boolean")
        array(layer["faces"], f"{where}.faces", len(faces))
        for j, corners in enumerate(layer["faces"]):
            uvpath = f"{where}.faces[{j}]"
            array(corners, uvpath, len(mesh["faces"][j]))
            for k, pair in enumerate(corners):
                floats(pair, f"{uvpath}[{k}]", 2)
        layers[layer["name"]] = layer
    for flag in ("active", "activeRender"):
        need(sum(layer[flag] for layer in layers.values()) <= 1, f"{field}.uvLayers",
             f"Multiple {flag} UV layers")
    return edges, faces, layers


def modifiers_check(modifiers, field, unsupported):
    array(modifiers, field)
    names = set()
    for i, mod in enumerate(modifiers):
        where = f"{field}[{i}]"
        keys(mod, ("name", "type", "settings"), where)
        label(mod["name"], f"{where}.name")
        label(mod["type"], f"{where}.type")
        need(mod["name"] not in names, where, "Duplicate modifier name")
        names.add(mod["name"])
        need(isinstance(mod["settings"], dict), f"{where}.settings", "Expected an object")
        if mod["type"] not in MODIFIERS:
            unsupported.append((where, f"Unsupported modifier type: {mod['type']}"))
            continue
        supported = COMMON_MOD | MODIFIERS[mod["type"]]
        keys(mod["settings"], (), f"{where}.settings", supported)
        for name, datatype in supported.items():
            if name not in mod["settings"]:
                unsupported.append((f"{where}.settings.{name}", "Modifier setting was not captured"))
            else:
                setting(mod["settings"][name], datatype, f"{where}.settings.{name}")


def normalize(document):
    keys(document, ("schemaVersion", "objects", "unsupported"), "scene", ("meta",))
    need(type(document["schemaVersion"]) is int and document["schemaVersion"] == SCHEMA_VERSION,
         "schemaVersion", "Unsupported schema version")
    array(document["objects"], "objects")
    array(document["unsupported"], "unsupported")
    unsupported = []
    for i, entry in enumerate(document["unsupported"]):
        where = f"unsupported[{i}]"
        keys(entry, ("path", "reason"), where)
        label(entry["path"], f"{where}.path")
        label(entry["reason"], f"{where}.reason")
        unsupported.append((entry["path"], entry["reason"]))
    if "meta" in document:
        meta = document["meta"]
        keys(meta, ("blenderVersion", "blenderBuildHash", "scene", "frame", "viewLayer"), "meta")
        for name in ("blenderVersion", "blenderBuildHash", "scene", "viewLayer"):
            label(meta[name], f"meta.{name}")
        need(number(meta["frame"]), "meta.frame", "Expected a finite frame")

    objects = {}
    data_blocks = {}
    fields = ("key", "name", "type", "parentKey", "parentType", "parentBone", "matrixWorld",
              "matrixLocal", "matrixParentInverse", "mesh", "modifiers")
    for i, obj in enumerate(document["objects"]):
        where = f"objects[{i}]"
        keys(obj, fields, where)
        label(obj["key"], f"{where}.key")
        where = by_name("objects", obj["key"])
        need(obj["key"] not in objects, where, "Duplicate object key")
        for name in ("name", "type", "parentType"):
            label(obj[name], f"{where}.{name}")
        label(obj["parentKey"], f"{where}.parentKey", nullable=True)
        label(obj["parentBone"], f"{where}.parentBone", empty=True)
        for name in ("matrixWorld", "matrixLocal", "matrixParentInverse"):
            floats(obj[name], f"{where}.{name}", 16)
        if obj["type"] == "MESH":
            mesh_data = obj["mesh"]
            mesh = mesh_check(mesh_data, f"{where}.mesh")
            previous = data_blocks.setdefault(mesh_data["key"],mesh_data)
            need(previous == mesh_data, f"{where}.mesh.key", "One mesh key has inconsistent data")
        else:
            need(obj["mesh"] is None, f"{where}.mesh", "Only mesh objects can carry mesh data")
            mesh = None
            if obj["type"] != "EMPTY":
                unsupported.append((where, f"Object data for {obj['type']} is not compared"))
        modifiers_check(obj["modifiers"], f"{where}.modifiers", unsupported)
        objects[obj["key"]] = (obj, mesh)
    settled = set()
    for key, (obj, _) in sorted(objects.items()):
        where = by_name("objects",key)
        parent = obj["parentKey"]
        if parent is not None and parent not in objects:
            unsupported.append((f"{where}.parentKey", "Parent is outside captured scene"))
        if parent is not None and obj["parentType"] not in ("OBJECT","BONE"):
            unsupported.append((f"{where}.parentType", "This parent mode is not compared"))
        for mod in obj["modifiers"]:
            settings = mod["settings"]
            refs = []
            if mod["type"] == "MIRROR":
                refs.append(settings.get("mirror_object"))
            elif mod["type"] == "BOOLEAN":
                refs.append(settings.get("object"))
                refs.extend(settings.get("collection_objects",[]))
            if any(ref is not None and ref not in objects for ref in refs):
                unsupported.append((by_name(f"{where}.modifiers",mod["name"]), "Modifier references an object outside the scene"))
        seen, cursor = set(), key
        while cursor in objects and cursor not in settled:
            need(cursor not in seen, where, "Parent hierarchy contains a cycle")
            seen.add(cursor)
            cursor = objects[cursor][0]["parentKey"]
        settled.update(seen)
    return objects, sorted(set(unsupported))


def scalar_equal(left, right, tol):
    return abs(left-right) <= tol if number(left) and number(right) else type(left) is type(right) and left == right


def sequence_equal(left, right, tol):
    return len(left) == len(right) and all(scalar_equal(a,b,tol) for a,b in zip(left,right))


class Report:
    def __init__(self,tolerance,max_differences):
        self.tolerance = tolerance
        self.max_differences = max_differences
        self.differences = []
        self.issues = []
        self.difference_count = 0

    def add(self,kind,obj,field,left,right):
        self.difference_count += 1
        if len(self.differences) < self.max_differences:
            self.differences.append(dict(kind=kind,object=obj,path=field,left=left,right=right))

    def compare(self,kind,obj,field,left,right,*,numeric=False):
        equal = (sequence_equal(left,right,self.tolerance)
                 if numeric and isinstance(left,list) and isinstance(right,list)
                 else scalar_equal(left,right,self.tolerance) if numeric else left == right)
        if not equal:
            self.add(kind,obj,field,left,right)

    def finish(self,status):
        return dict(schemaVersion=SCHEMA_VERSION,status=status,tolerance=self.tolerance,
                    differenceCount=self.difference_count,differences=self.differences,issues=self.issues)


def diff_mesh(report,obj,field,left,right):
    mesh_a,(edges_a,faces_a,layers_a)=left
    mesh_b,(edges_b,faces_b,layers_b)=right
    report.compare("mesh_link",obj,f"{field}.key",mesh_a["key"],mesh_b["key"])
    report.compare("material",obj,f"{field}.materials",mesh_a["materials"],mesh_b["materials"])
    vertices_a,vertices_b=mesh_a["vertices"],mesh_b["vertices"]
    report.compare("vertex",obj,f"{field}.vertexCount",len(vertices_a),len(vertices_b))
    for i,(a,b) in enumerate(zip(vertices_a,vertices_b)):
        report.compare("vertex",obj,f"{field}.vertices[{i}]",a,b,numeric=True)
    for edge in sorted(edges_a ^ edges_b):
        report.add("edge",obj,vertex_loop_path(f"{field}.edges",edge),
                   list(edge) if edge in edges_a else None,list(edge) if edge in edges_b else None)

    report.compare("uv_layer",obj,f"{field}.uvLayerOrder",list(layers_a),list(layers_b))
    common_layers=sorted(layers_a.keys() & layers_b.keys())
    for name in common_layers:
        for flag in ("active", "activeRender"):
            report.compare("uv_layer",obj,f"{by_name(field+'.uvLayers',name)}.{flag}",
                           layers_a[name][flag],layers_b[name][flag])
    for fingerprint in sorted(faces_a.keys() | faces_b.keys()):
        facepath=vertex_loop_path(f"{field}.faces",fingerprint)
        i,j=faces_a.get(fingerprint),faces_b.get(fingerprint)
        if i is None or j is None:
            report.add("face_connectivity",obj,facepath,
                       list(fingerprint) if i is not None else None,list(fingerprint) if j is not None else None)
            continue
        face_a,face_b=mesh_a["faces"][i],mesh_b["faces"][j]
        report.compare("face_winding",obj,facepath,list(cycle(face_a)),list(cycle(face_b)))
        report.compare("material",obj,f"{facepath}.material",mesh_a["faceMaterials"][i],mesh_b["faceMaterials"][j])
        for layer in common_layers:
            a=dict(zip(face_a,layers_a[layer]["faces"][i]))
            b=dict(zip(face_b,layers_b[layer]["faces"][j]))
            uvpath=by_name(f"{facepath}.uv",layer)
            for vertex in fingerprint:
                report.compare("uv",obj,f"{uvpath}.corner[{vertex}]",a[vertex],b[vertex],numeric=True)


def diff_modifiers(report,obj,field,left,right):
    stack=lambda mods:[(m["name"],m["type"]) for m in mods]
    report.compare("modifier_stack",obj,field,stack(left),stack(right))
    union_a={(m["name"],m["type"]):m["settings"] for m in left}
    union_b={(m["name"],m["type"]):m["settings"] for m in right}
    for key in sorted(union_a.keys() & union_b.keys()):
        a,b=union_a[key],union_b[key]
        for name in sorted(a.keys() | b.keys()):
            where=f"{by_name(field,key[0])}.settings.{name}"
            if name not in a or name not in b:
                report.add("modifier_setting",obj,where,a.get(name,{"missing":True}),b.get(name,{"missing":True}))
            else:
                report.compare("modifier_setting",obj,where,a[name],b[name],numeric=True)


def compare_scenes(left,right,*,tolerance=DEFAULT_TOLERANCE,max_differences=100):
    """Compare raw captured JSON values. Structural invalid/unsupported inputs fail closed."""
    if not number(tolerance) or tolerance < 0 or type(max_differences) is not int or max_differences < 1:
        raise ValueError("Expected a finite nonnegative tolerance and positive difference limit")
    report=Report(tolerance,max_differences)
    sides={}
    status=None
    for side,document in (("left",left),("right",right)):
        try:
            sides[side],issues=normalize(document)
        except InvalidScene as error:
            report.issues.append(dict(side=side,path=error.field,message=str(error)))
            status="invalid"
        else:
            report.issues.extend(dict(side=side,path=field,message=message) for field,message in issues)
            if issues and status is None:
                status="unsupported"
    if status:
        return report.finish(status)
    a,b=sides["left"],sides["right"]
    for key in sorted(a.keys() | b.keys()):
        field=by_name("objects",key)
        if key not in a or key not in b:
            report.add("object",key,field,a[key][0]["type"] if key in a else None,
                       b[key][0]["type"] if key in b else None)
            continue
        left_obj,mesh_a=a[key]
        right_obj,mesh_b=b[key]
        for name in ("name","type"):
            report.compare("object",key,f"{field}.{name}",left_obj[name],right_obj[name])
        for name in ("parentKey","parentType","parentBone"):
            report.compare("parent",key,f"{field}.{name}",left_obj[name],right_obj[name])
        for name in ("matrixWorld","matrixLocal","matrixParentInverse"):
            report.compare("matrix",key,f"{field}.{name}",left_obj[name],right_obj[name],numeric=True)
        diff_modifiers(report,key,f"{field}.modifiers",left_obj["modifiers"],right_obj["modifiers"])
        if mesh_a is not None and mesh_b is not None:
            diff_mesh(report,key,f"{field}.mesh",(left_obj["mesh"],mesh_a),(right_obj["mesh"],mesh_b))
    return report.finish("different" if report.difference_count else "equal")


def unique_keys(pairs):
    result={}
    for key,value in pairs:
        if key in result:
            raise ValueError(f"Duplicate JSON key {key!r}")
        result[key]=value
    return result


def reject_constant(token):
    raise ValueError(f"Non-finite JSON value {token}")


def main(argv=None):
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("left")
    parser.add_argument("right")
    parser.add_argument("--tolerance",type=float,default=DEFAULT_TOLERANCE)
    parser.add_argument("--max-differences",type=int,default=100)
    args=parser.parse_args(argv)
    if not number(args.tolerance) or args.tolerance < 0 or args.max_differences < 1:
        parser.error("Tolerance must be finite and nonnegative, max differences must be positive")
    documents=[]
    io_issues=[]
    for side in ("left","right"):
        try:
            with open(getattr(args,side),encoding="utf-8") as file:
                documents.append(json.load(file,object_pairs_hook=unique_keys,parse_constant=reject_constant))
        except (OSError,ValueError,RecursionError) as error:
            io_issues.append(dict(side=side,path="scene",message=str(error)))
    if io_issues:
        invalid=Report(args.tolerance,args.max_differences)
        invalid.issues=io_issues
        result=invalid.finish("invalid")
    else:
        result=compare_scenes(*documents,tolerance=args.tolerance,max_differences=args.max_differences)
    print(json.dumps(result,ensure_ascii=False,allow_nan=False,indent=2))
    return {"equal":0,"different":1,"invalid":2,"unsupported":2}[result["status"]]


if __name__ == "__main__":
    sys.exit(main())
