import bpy,sys,math,json
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[3]/'server/modules/ui-edge-measure'))
from native_edge_measure import format_edge_length,f32,length_mode,read_edge_measurement
fmt=bpy.utils.units.to_string
def one(v,system,unit,separate=False,scale=1,grid=1):
    return format_edge_length(v,system,unit,scale,separate,grid,fmt)
# Native source adaptive branch is also the oracle for identical preferred
# units when the physical value naturally selects that same unit.
cases=[('METRIC','KILOMETERS',1500),('METRIC','METERS',2),('METRIC','CENTIMETERS',.024),
 ('METRIC','MILLIMETERS',.005),('METRIC','MICROMETERS',5e-6),
 ('IMPERIAL','MILES',1609.344),('IMPERIAL','FEET',.6096),('IMPERIAL','INCHES',.0508),('IMPERIAL','THOU',.0000508)]
rows=[]
for system,unit,v in cases:
    expected=fmt(system,'LENGTH',f32(v),precision=3,split_unit=False,compatible_unit=False)
    actual=one(v,system,unit)
    assert actual==expected,(system,unit,v,actual,expected)
    rows.append(dict(system=system,unit=unit,value=v,fixed=actual,actualNativeAdaptive=expected))
assert one(3,'METRIC','METERS',scale=.125)=='0.375 m'
assert one(6,'METRIC','METERS',scale=.125)=='0.75 m'
assert one(1.234567,'NONE','METERS',scale=.125,grid=f32(.1))=='1.2346'
assert one(1.234567,'NONE','METERS',scale=.125,grid=f32(.01))=='1.23457'
assert one(1.234567,'NONE','METERS',grid=1)=='1.235'
assert one(2,'METRIC','METERS',separate=True) is None
assert one(5e-9,'METRIC','NANOMETERS') is None
assert one(5e-12,'METRIC','PICOMETERS') is None
for system in ('METRIC','IMPERIAL'):
 for separate in (False,True):
    v=.734
    expected=fmt(system,'LENGTH',f32(f32(v)*f32(.125)),precision=3,split_unit=separate,compatible_unit=False)
    assert one(v,system,'ADAPTIVE',separate=separate,scale=.125)==expected
print('NATIVE_FORMAT_CHECK '+json.dumps(rows,ensure_ascii=False))
