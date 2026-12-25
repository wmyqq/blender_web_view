"""Explicit test fixture authoring spec. No bpy and no computed triangle list."""
CUBE=((0.,0.,0.),(2.,0.,0.),(2.,2.,0.),(0.,2.,0.),(0.,0.,2.),(2.,0.,2.),(2.,2.,2.),(0.,2.,2.))
FACES=((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7))
MIX=(FACES[0],(4,5,6),(4,6,7),*FACES[2:])
CASES=('cube','mixed')
def shape(case):
    if case=='cube':return {n:(CUBE,FACES,(8,12,6,24,12))for n in ('A','B','C')}
    if case=='mixed':return {'A':(CUBE,MIX,(8,13,7,26,12)),'C':(CUBE,FACES,(8,12,6,24,12))}
    raise ValueError('fixed case only')
