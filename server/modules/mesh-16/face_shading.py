"""Write the native smooth flag only on the supplied visible faces."""

def set_face_shading(faces, smooth):
    if type(smooth) is not bool:
        raise ValueError("无效的面着色模式")
    faces = tuple(faces)
    if not faces or any(f.hide or any(v.hide for v in f.verts)
                       or any(e.hide for e in f.edges) for f in faces):
        raise ValueError("面着色仅支持完全可见的选中面")
    changed = [f for f in faces if f.smooth != smooth]
    for face in changed:
        face.smooth = smooth
    return len(changed)
