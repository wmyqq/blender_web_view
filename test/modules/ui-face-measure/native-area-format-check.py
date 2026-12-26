import bpy,sys,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/"server/modules/ui-edge-measure"))
from native_edge_measure import f32
from native_face_area import format_face_area,AREA_UNITS,read_face_measurement
fmt=bpy.utils.units.to_string
cases=[('METRIC','KILOMETERS',1.5e6),('METRIC','METERS',2),('METRIC','CENTIMETERS',.0004),
       ('METRIC','MILLIMETERS',.000005),
       ('IMPERIAL','MILES',AREA_UNITS['IMPERIAL']['MILES'][0]*2),
       ('IMPERIAL','FEET',AREA_UNITS['IMPERIAL']['FEET'][0]*2),
       ('IMPERIAL','INCHES',AREA_UNITS['IMPERIAL']['INCHES'][0]*4)]
rows=[]
for system,unit,a in cases:
    expected=fmt(system,'AREA',f32(a),precision=3,split_unit=False,compatible_unit=False)
    actual=format_face_area(a,system,unit,1,1,fmt)
    assert actual==expected,(system,unit,a,actual,expected)
    rows.append(dict(system=system,unit=unit,area=a,fixed=actual,actualNativeAdaptive=expected))
for system in ('METRIC','IMPERIAL'):
    for separate in (False,True):
        expected=fmt(system,'AREA',f32(f32(f32(.734)*f32(.125))*f32(.125)),precision=3,split_unit=separate,compatible_unit=False)
        assert format_face_area(.734,system,'ADAPTIVE',.125,1,fmt)==expected
assert format_face_area(8,'METRIC','METERS',.125,1,fmt)=='0.125 m²'
assert format_face_area(1.234567,'NONE','ADAPTIVE',.125,f32(.1),fmt)=='1.2346'
assert format_face_area(1.234567,'NONE','ADAPTIVE',.125,f32(.01),fmt)=='1.23457'
assert format_face_area(2,'METRIC','NANOMETERS',1,1,fmt) is None
# Native area is not split even if scene length split preference is true.
u=bpy.context.scene.unit_settings;u.system='METRIC';u.length_unit='METERS';u.scale_length=.125
bpy.ops.mesh.primitive_cube_add()
ob=bpy.context.object
u.use_separate=False;a=read_face_measurement(ob.data,ob.matrix_world,u,1,fmt)
u.use_separate=True;b=read_face_measurement(ob.data,ob.matrix_world,u,1,fmt)
assert a['faces']==b['faces'] and not a['block'] and not b['block']
print('NATIVE_AREA_FORMAT_CHECK '+json.dumps(rows,ensure_ascii=False))
