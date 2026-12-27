"""Independent screenshot classification of exact synthetic guide colors."""
import sys,json
from PIL import Image
import numpy as np
a=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(int)
colors={'frontL':(255,32,48),'frontR':(230,46,233),'sideL':(32,255,48),'sideR':(32,229,255),'backL':(48,80,255),'backR':(255,238,32)}
rects=json.loads(sys.argv[2])
out={}
for key,r in rects.items():
    x,y,w,h=[round(r[k]) for k in ('x','y','w','h')]
    # Eliminate labels and gizmos, preserving guide marker regions.
    x0,x1=x+int(.08*w),x+int(.92*w);y0,y1=y+int(.08*h),y+int(.92*h)
    pixels=a[y0:y1,x0:x1]
    result={}
    for name,c in colors.items():
        ys,xs=np.where(np.max(np.abs(pixels-np.array(c)),axis=2)<=8)
        result[name]={'n':len(xs),'x':float(xs.mean()+x0) if len(xs) else None,'y':float(ys.mean()+y0) if len(xs) else None}
    out[key]=result
print(json.dumps(out))
