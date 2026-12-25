"""Independent authored fixture geometry and expected pure classifications.

No Blender or product imports; source-only data. Native stock diagnostics are
not required to refuse, finish, or match an approximate model. The fallback
diagnostic predicts a branch witness from pinned official source, not a
measured native status/branch trace.
"""
TETRA=((2,0,0),(6,0,0),(2,4,0),(2,0,4))
TF=((0,2,1),(0,1,3),(1,2,3),(2,0,3))
PYRAMID=((8,8,4),(32,8,4),(32,32,4),(8,32,4),(20,20,13))
PF=((0,2,1),(0,3,2),(0,1,4),(1,2,4),(2,3,4),(3,0,4))
POS={'tetra':(3.,1.,1.),'pyramid':(20.,20.,6.25),'pyramid-reversed':(20.,20.,6.25)}
DIAG={
 'no-faces':'tetrahedron or five-vertex',
 'open-triangle':'Unsupported exact Volume shell cardinality',
 'open-tetra':'Unsupported exact Volume shell cardinality',
 'flat':'Flat, nonconvex or intersecting',
 'degenerate':'Degenerate original Volume triangle',
 'mixed-winding':'Inconsistent Volume face winding',
 'nonmanifold':'Unsupported exact Volume shell cardinality',
 'selfcrossed':'Inconsistent global Volume support orientation',
 'nonsquare':'strictly convex square base',
 'nondyadic-tetra':'mathematical center is not exact binary32',
 'reference-nondyadic':'mathematical reference is not exact binary32',
 'moment-precision':'moment product is not exact binary32',
 'fma-disagreement':'final multiply-add rounding disagreement',
 'source-order':'source-order center differs from mathematical center',
 'overflow-fallback':'Native mesh coordinate out of bounds',
 'centered':'Geometry already centered; no change',
 'frustum':'tetrahedron or five-vertex',
}
PIVOTS={'median':'MEDIAN_POINT','bounds':'BOUNDING_BOX_CENTER'}
ORIGIN=(10.,-5.,2.)
FALLBACK_SCALE=2.**40


def reverse(faces):return tuple((a,c,b)for a,b,c in faces)


def shape(case):
    if case=='tetra':return TETRA,(),TF
    if case=='pyramid':return PYRAMID,(),PF
    if case=='pyramid-reversed':return PYRAMID,(),reverse(PF)
    if case=='no-faces':return ((2,0,0),(8,0,0),(2,6,0)),((0,1),),()
    if case=='open-triangle':return ((2,0,0),(8,0,0),(2,6,0),(20,12,8),(23,15,10)),((3,4),),((0,1,2),)
    if case=='open-tetra':return TETRA,(),TF[:-1]
    if case=='flat':return ((0,0,0),(2,0,0),(2,2,0),(0,2,0)),(),TF
    if case=='degenerate':return ((0,0,0),(2,0,0),(4,0,0),(0,0,2)),(),TF
    if case=='mixed-winding':return PYRAMID,(),(reverse(PF[:1])[0],*PF[1:])
    if case=='nonmanifold':return PYRAMID,(),(*PF[:5],(0,1,3))
    if case=='selfcrossed':return (PYRAMID[0],PYRAMID[2],PYRAMID[1],*PYRAMID[3:]),(),PF
    if case=='nonsquare':return ((8,8,4),(32,8,4),(32,24,4),(8,24,4),(20,16,13)),(),PF
    if case=='nondyadic-tetra':return (*TETRA[:3],(2+2.**-22,0,4)),(),TF
    if case=='reference-nondyadic':return (*PYRAMID[:4],(20,20,5)),(),PF
    if case=='moment-precision':return ((-4,96,-97),(-46,-22,62),(21,-90,93),(-35,-92,-22)),(),TF
    if case=='fma-disagreement':return ((32,-110,-45),(80,-110,-45),(80,-62,-45),(32,-62,-45),(56,-86,135)),(),PF
    if case=='source-order':return ((70,-6,-28),(76,-6,-28),(76,0,-28),(70,0,-28),(73,-3,71)),(),PF
    if case=='overflow-fallback':return tuple(tuple(float(x)*FALLBACK_SCALE for x in p)for p in PYRAMID),(),PF
    if case=='centered':return tuple(tuple(x-c for x,c in zip(p,POS['tetra']))for p in TETRA),(),TF
    if case=='frustum':
        vs=((4,4,0),(8,4,0),(8,8,0),(4,8,0),(5,5,3),(7,5,3),(7,7,3),(5,7,3))
        faces=[]
        for a,b,c,d in ((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)):
            faces.extend(((a,b,c),(a,c,d)))
        return vs,(),tuple(faces)
    raise AssertionError(case)


def origin(case):return (0.,0.,0.)if case=='overflow-fallback'else ORIGIN


def expected_edges(explicit,faces):
    return tuple(sorted({tuple(sorted(e))for e in explicit}|{tuple(sorted((f[i],f[(i+1)%len(f)])))for f in faces for i in range(len(f))}))


def diagnostic_predictions(case):
    # Independent source/math hypotheses only, never guard/native authority.
    if case=='overflow-fallback':return {'sourceFallbackReference':[20*FALLBACK_SCALE,20*FALLBACK_SCALE,6*FALLBACK_SCALE],
                                         'geometricVolumeCenter':[20*FALLBACK_SCALE,20*FALLBACK_SCALE,6.25*FALLBACK_SCALE],
                                         'branchInstrumentation':False}
    if case=='no-faces':return {'sourceNullCenter':[0.,0.,0.],'helperReturnExpected':False}
    if case=='open-triangle':return {'faceCornerReference':[4.,2.,0.],'zeroSignedTotalAnalytic':True}
    if case=='flat':return {'zeroSignedTotalAnalytic':True,'faceCornerReference':[1.,1.,0.]}
    if case=='degenerate':return {'zeroSignedTotalAnalytic':True}
    if case=='centered':return {'trueVolumeCenter':[0.,0.,0.]}
    if case=='nondyadic-tetra':return {'trueVolumeCenterFraction':['50331649/16777216','1','1']}
    if case=='frustum':return {'trueVolumeCenterFraction':['6','6','33/28']}
    return {}
