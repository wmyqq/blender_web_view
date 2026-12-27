"""Fixture-only rendered orthographic silhouette proof (not benchmarking).
Requires screenshot from verify-browser.mjs and fixed native asymmetric cube.
Excludes colored axes and selection border; checks opaque face interior sizes
against Blender fixture native lengths and actual viewport frustum.
"""
import json, pathlib, sys
import numpy as np
from PIL import Image
out=pathlib.Path(sys.argv[1])
e=json.loads((out/'browser-result.json').read_text())
a=np.asarray(Image.open(out/'initial-canvas.png').convert('RGB')).astype(int)
result=[]
# The same native-lit material has predictable solid face colors in the
# existing renderer. This isolates object pixels, not a synthetic diagram.
for name,col,dim in [('top',[148,153,160],(1.3,2.6)),('front',[122,127,133],(1.3,3.9)),('side',[117,122,129],(2.6,3.9))]:
 p=e['initial'][name];r=p['rect'];x,y,w,h=(r[k] for k in ('x','y','w','h'))
 m=a[y:y+h,x:x+w];yy,xx=np.where(np.max(abs(m-col),axis=2)<2)
 assert len(xx)>100,name
 bounds=(int(xx.min()),int(yy.min()),int(xx.max()),int(yy.max()))
 observed=(bounds[2]-bounds[0]+1,bounds[3]-bounds[1]+1)
 expected=tuple(d*max(w,h)/p['span'] for d in dim)
 assert max(abs(a-b) for a,b in zip(observed,expected))<=4, (name, observed,expected)
 result.append(dict(pane=name,observed=observed,expected=expected,pixels=int(len(xx))))
(out/'pixel-result.json').write_text(json.dumps(result,indent=2)+'\n')
print('UI29_PIXEL_PASS',json.dumps(result))
