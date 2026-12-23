# Native Vertex Bevel (independent backend candidate)

Single original trivalent convex vertex, one compact visible closed convex mesh; validated native Blender 4.3.2. Not edge bevel. Fixed actual native bpy EDIT EXEC with affect VERTICES, offset type OFFSET in local units, profile .5, material -1 (adjacent native material), segments 1–2, other parameters fixed. No preview endpoint. Block unsupported source before write, strict post native topology/geometry/attribute guards with archive rollback. No hand-written geometry generation.

Snapshot mesh.vertexBevelBlock is null or source-level reason. Exact request POST /api/edit {op:"vertex_bevel",object,revision,data:{mode:"v",ids:[singleOriginalId],offset,segments:1|2}}. Positive offset strictly > scale-aware precision threshold and <=1/4 shortest incident edge. Native revalidates independently. Receipt vertexBevel {vertex,offset,segments,vertices,edges,faces}; all arrays sorted unique original-after-write IDs, counts respectively 3/3/1 or 7/9/3. New cap edge list is complete face-edge union; vertex selection remains v. Old IDs may renumber; snapshot coordinate transport rounds 7 decimals. Original preserved data compared in Blender before save, exact native archive oracle separately verified.

Run portable independent HTTP/native oracle from repo:
    BLENDER_BIN=/usr/bin/blender node --test test/modules/mesh-26/vertex-bevel-http.test.mjs

Actual native synthetic authored cube 1 and 2 segments plus plain cube (including no original generic active property), independent source native oracle. True download reopen exact positions, mesh IDs, face material, dual UV/pin/select, colors, generic properties/roles, original material users, selection, independent object. Strict shared/linked/actual Mesh override/hidden/custom-normal/nonconvex/nonmanifold/open/invalid raw/etc prechecks. True post-native schema refusal for explicit false hide layer; native write failure POSIX and exact archive rollback; malformed params, stale revision, wrong origin, preview. 3 undo/redo steps exact bytes.

Optional direct diagnostic native-product.py takes synthetic authored research .blend path after --, never writes source.

Only isolated candidate. No full regression or formal release claims.
