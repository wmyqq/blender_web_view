import {mountQuadNavigation} from './modules/ui-29/quad-view.mjs'
import {createReferenceImageLayer} from './modules/ref-02/reference-image-layer.mjs'
import {createReferenceImagePicker} from './modules/ref-03/reference-image-pick.mjs'
import {mountCubePlacement} from './modules/ui-cube-placement/cube-placement.mjs'
import {viewportGrid,viewportGridAxis} from './viewport-grid.js'
import {createObjectOriginOverlay} from './viewport-object-origins.js'
import {createModalAxisGuide} from './modal-axis-guide.mjs'
import {createSolidMaterialSurface} from './modules/mat-05/solid-material-surface.mjs'
import {wantsSolidMaterialPreview} from './modules/mat-05/solid-material-layout.mjs'
import {acceptsDisplayedColor,contextDepthSurfaces,mountContextSurface,wantsContextColors} from './modules/mat-12/context-surface.mjs'
import {moveCornerVertex,nativeCornerSurface} from './native-corner-normals.mjs'
import {edgeWireGroups,EDGE_WIRE_MARKER_COLORS,EDGE_WEIGHT_MARKER_COLORS,nativeEdgeMarkerGroups} from './edge-wire-groups.mjs'
import {createNativeEdgeMarkerOverlay,faceEdgeMarkerFlags} from './native-edge-marker-overlay.js'
import {createFaceNormalOverlay,FACE_NORMAL_LENGTH_DEFAULT} from './native-face-normal-overlay.js'
import {createVertexNormalOverlay} from './native-vertex-normal-overlay.js'
import {createSplitNormalOverlay} from './native-split-normal-overlay.js'
import {createEdgeMeasureOverlay,edgeMeasureEntries} from './native-edge-measure-overlay.js'
import {createFaceAreaOverlay,faceAreaEntries} from './native-face-area-overlay.js'
import {createEdgeAngleOverlay,edgeAngleEntries,edgeMeasureOffsets} from './native-edge-angle-overlay.js'
import {createFaceAngleOverlay,faceAngleEntries} from './native-face-angle-overlay.js'
import {createElementIndexOverlay,elementIndexEntries} from './native-element-index-overlay.js'
import {liveEdgeLengthEntries} from './native-live-edge-length.js'
import {nativeFaceCenterPositions,nativeFaceCenterVisible,bindNativeFaceDotShader} from './native-face-centers.js'
import {nativeVertexCreaseStrengths,bindNativeVertexCrease} from './native-vertex-crease-overlay.js'
import {certifiedGMarkerPositions,certifiedGFaceDotPositions} from './native-g-draft-markers.js'
import {cycleTransformAxis,localAxisDirection} from './mesh-transform-axis.mjs'
import {nearestLoopSurface,nearestLoopHit} from './loop-depth-pick.mjs'
import {cageDepthAt,pickDepthReason} from './edit-pick-depth.mjs'
import {proportionalViewStamp,sameProportionalViewStamp,proportionalRadiusCircle} from './modules/mesh-23/proportional-view-guard.mjs'
import {createCirclePicker,createCircleVisibility} from './modules/circle-select/circle-select.mjs'
import {selectionStrokeMode,COMBINE_MODES} from './modules/ui-selection-tool-group/selection-mode.mjs'
import {createCircleGesture} from './modules/circle-select/circle-gesture.mjs'
import {createLassoGesture,lassoMode} from './modules/lasso-select/lasso-gesture.mjs'
import {createScreenSelectionProjection} from './modules/lasso-select/projected-selection.mjs'
import {createKnifeViewport} from './modules/mesh-21/knife-viewport.mjs'
import {fitProjectedExtents,preserveOrthoFrameScale,worldBoundsCorners} from './view-frame-all.mjs'
import {extrusionDrag} from './extrude-pointer.mjs'
import {duplicateDrag} from './duplicate-placement.mjs'
import {exportViewPose} from './view-pose-export.mjs'
import {captureProjectionView,createProjectionViewObserver} from './modules/uv-15/project-from-view.mjs'
import {numpadPanDelta} from './view-numpad-pan.mjs'
import {numpadRolledUp} from './view-numpad-roll.mjs'
import {numpadOppositeView} from './view-numpad-opposite.mjs'
import {axesAlignedToActive} from './view-active-axis.mjs'
import {bevelPointer} from './bevel-pointer.mjs'
import {insetPointer,insetScale} from './inset-pointer.mjs'
import {planeHandle,signedPlaneAngle} from './axis-rotate.js'
import {pointerTransform,axisScaleProjection} from './pointer-transform.js'
import {cursorPlacement,visibleObjectHit} from './object-pick.js'
import {pickBox} from './select.js'
import {objectBoxRaster} from './object-box-select.mjs'
import {moveBoxCorner,boxGestureRect} from './box-gesture.mjs'
import {createObjectCirclePicker} from './object-circle-select.mjs'
import {createObjectLassoProjection} from './object-lasso-select.mjs'
import {buildEdgePickIndex,edgePickCandidates} from './edge-pick-index.mjs'
import {cutFractions,buildEdgeRingIndex,edgeRingFromIndex,slideFraction,typedSlidePercent} from './loopcut.js'
import {bevelWheelSteps} from './bevel-wheel.mjs'
import {axesFromNative,presetAxes,shortSideRatio,fullSpan,verticalFov,orthographicRange,gizmoProjection,cameraFrame,blenderCameraMatrices,filmPan,filmZoom,filmScissor} from './view-camera.js'
import * as T from 'three'
import {createMaterialTextureViews} from './modules/mat-20-core/material-texture-views.mjs'
import {createShapeKeyCage} from './modules/key-03-ui/shape-key-cage.mjs'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {TransformControls} from 'three/addons/controls/TransformControls.js'
const box=new T.Box3(), tmp=new T.Vector3()
const convert = p=>new T.Vector3(p[0],p[2],-p[1])
const blender = v=>[v.x,-v.z,v.y]
const convertMatrix=new T.Matrix4().makeRotationX(-Math.PI/2)
const undoMatrix=convertMatrix.clone().invert()
const seg=new T.Line3()
export function viewport(host, handlers){
  const scene=new T.Scene()
  scene.background=new T.Color('#303030')
  const orthographic=new T.OrthographicCamera(-4,4,4,-4,.01,200000), perspective=new T.PerspectiveCamera(36,1,.01,200000)
  let quadNavigation=null
  let camera=perspective,localPose=null,sceneView=null,film={zoom:1,x:0,y:0},filmDrag=null
  const authoredCamera=new T.Camera();authoredCamera.matrixAutoUpdate=false
  camera.position.set(5,4,5)
  const renderer=new T.WebGLRenderer({antialias:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  renderer.domElement.tabIndex=0
  renderer.domElement.setAttribute('aria-label','交互式 3D 建模视口')
  host.appendChild(renderer.domElement)
  const cameraBorder=document.createElement('div')
  cameraBorder.className='scene-camera-border';cameraBorder.hidden=true
  cameraBorder.setAttribute('aria-hidden','true');host.appendChild(cameraBorder)
  const marquee=document.createElement('div')
  marquee.className='selection-rect';marquee.hidden=true;marquee.setAttribute('aria-hidden','true')
  host.appendChild(marquee)
  const cursorMarker=document.createElement('div')
  cursorMarker.className='project-cursor-marker';cursorMarker.hidden=true
  cursorMarker.setAttribute('aria-hidden','true');host.appendChild(cursorMarker)
  const objectOrigins=createObjectOriginOverlay(host)
  const edgeMeasurements=createEdgeMeasureOverlay(host)
  const faceMeasurements=createFaceAreaOverlay(host)
  const edgeAngles=createEdgeAngleOverlay(host)
  const faceAngles=createFaceAngleOverlay(host)
  const elementIndices=createElementIndexOverlay(host)
  const proportionalCircle=document.createElement('div')
  proportionalCircle.className='proportional-radius-guide'
  proportionalCircle.hidden=true;proportionalCircle.setAttribute('aria-hidden','true')
  Object.assign(proportionalCircle.style,{position:'absolute',pointerEvents:'none',border:'1px solid rgba(235,235,235,.85)',
    borderRadius:'50%',boxSizing:'border-box',zIndex:'4',transform:'translate(-50%,-50%)'})
  host.appendChild(proportionalCircle)
  // Visual-only projected normal handle. Canvas owns picking and pointer
  // capture, as for the other edit tools; the SVG can never intercept a ray.
  const extrudeHandle=document.createElementNS('http://www.w3.org/2000/svg','svg')
  extrudeHandle.classList.add('extrude-tool-handle');extrudeHandle.style.display='none'
  extrudeHandle.setAttribute('aria-hidden','true')
  Object.assign(extrudeHandle.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'4'})
  const extrudeGuide=document.createElementNS(extrudeHandle.namespaceURI,'line')
  const extrudeCircle=document.createElementNS(extrudeHandle.namespaceURI,'circle')
  const extrudePlus=document.createElementNS(extrudeHandle.namespaceURI,'path')
  for(const el of [extrudeGuide,extrudeCircle,extrudePlus]){
    el.setAttribute('stroke','#e9ce68');el.setAttribute('stroke-width','2');el.setAttribute('stroke-linecap','round')
  }
  extrudeCircle.setAttribute('r','14');extrudeCircle.setAttribute('fill','#343434')
  extrudePlus.setAttribute('fill','none')
  extrudeHandle.append(extrudeGuide,extrudeCircle,extrudePlus);host.appendChild(extrudeHandle)
  const insetHandle=document.createElementNS('http://www.w3.org/2000/svg','svg')
  insetHandle.classList.add('inset-tool-handle');insetHandle.style.display='none'
  insetHandle.setAttribute('aria-hidden','true')
  Object.assign(insetHandle.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'4'})
  const insetCircle=document.createElementNS(insetHandle.namespaceURI,'circle')
  const insetArrows=document.createElementNS(insetHandle.namespaceURI,'path')
  for(const el of [insetCircle,insetArrows]){
    el.setAttribute('stroke','#e9ce68');el.setAttribute('stroke-width','2')
    el.setAttribute('stroke-linecap','round');el.setAttribute('stroke-linejoin','round');el.setAttribute('fill','none')
  }
  insetCircle.setAttribute('r','56')
  insetHandle.append(insetCircle,insetArrows);host.appendChild(insetHandle)
  let proportionalViewContext=null
  function currentProportionalView(){
    return sceneView?null:proportionalViewStamp(camera,renderer.domElement.getBoundingClientRect())
  }
  function beginProportionalViewGuard(){
    proportionalViewContext=currentProportionalView()
    return !!proportionalViewContext
  }
  function clearProportionalViewGuard(){
    proportionalViewContext=null;proportionalCircle.hidden=true
  }
  function invalidateProportionalView(reason='viewport-changed'){
    if(!proportionalViewContext)return false
    clearProportionalViewGuard()
    handlers.proportionalCancel?.(reason)
    return true
  }
  function checkProportionalViewGuard(){
    if(!proportionalViewContext)return false
    if(sameProportionalViewStamp(proportionalViewContext,currentProportionalView()))return true
    invalidateProportionalView();return false
  }
  function paintProportionalCircle(){
    const metric=grab?.proportional?.weights&&proportionalViewContext?
      proportionalRadiusCircle(camera,renderer.domElement.getBoundingClientRect(),grab.pivot,grab.proportional.radius):null
    proportionalCircle.hidden=!metric
    if(metric)Object.assign(proportionalCircle.style,{left:metric.x+'px',top:metric.y+'px',
      width:2*metric.radius+'px',height:2*metric.radius+'px'})
  }
  let cursorPoint=null
  function paintCursor(){
    if(!cursorPoint||sceneView){cursorMarker.hidden=true;return}
    const width=host.clientWidth,height=host.clientHeight
    const p=screen(cursorPoint,{width,height})
    cursorMarker.hidden=!p.toArray().every(Number.isFinite)||p.z < -1||p.z > 1||p.x < 0||p.y < 0||p.x>width||p.y>height
    if(!cursorMarker.hidden){cursorMarker.style.left=p.x+'px';cursorMarker.style.top=p.y+'px'}
  }
  let editLinearPointer=null
  let modalClick=null, boxDrag=null,boxSpaceHeld=false,xray=false,facePoints=null,grab=null,lastMouse=null,triPicker=[],visibleEdges=[],hidden={v:new Set(),e:new Set(),f:new Set()}
  const g=new T.Group(), meshGroup=new T.Group()
  g.matrixAutoUpdate=false
  g.add(meshGroup);scene.add(g)
  const shapeKeyCage=createShapeKeyCage({parent:g,convert,camera:()=>camera,canvas:renderer.domElement})
  let shapeKeyPointer=null
  const anchor=new T.Object3D()
  // g carries C * nativeWorld * C^-1 and the vertex positions are C*p.
  // Orient the helper's local basis by C itself: X is Blender X, Y is
  // Blender Y (-Three Z), Z is Blender Z (Three Y). Translation remains
  // stored in the parent's converted coordinates and uses blender(delta).
  anchor.quaternion.setFromRotationMatrix(convertMatrix)
  g.add(anchor)
  // Object Move, Rotate and Scale use the world basis, independent of the object's
  // own rotation/nonuniform scale. A scene-root anchor avoids inherited TRS.
  const objectToolAnchor=new T.Object3D()
  objectToolAnchor.quaternion.setFromRotationMatrix(convertMatrix)
  scene.add(objectToolAnchor)
  const surroundings=new T.Group();scene.add(surroundings)
  const contextColorSurfaces=new Map()
  const textureViews=createMaterialTextureViews({T,captureScope:handlers.materialTextureScope,loadAsset:handlers.loadMaterialTexture,report:handlers.materialTextureStatus,frame:()=>frame()})
  let lens=50, clipStart=.01, clipEnd=1000, longSpan=5, viewKey='iso', gizmoKey=''
  const orbit=new OrbitControls(camera,renderer.domElement)
  orbit.mouseButtons={LEFT:null,MIDDLE:T.MOUSE.ROTATE,RIGHT:T.MOUSE.PAN}
  orbit.enableDamping=false
  // Keep the model point under the wheel fixed in both viewport projections.
  orbit.zoomToCursor=true
  const tx=new TransformControls(camera,renderer.domElement)
  tx.setMode('translate');tx.setSize(.72);tx.setSpace('local')
  const transformHelper=tx.getHelper()
  // The free trackball rotation has no corresponding native operation yet.
  // Remove its visual and picker together; the three axis rings and E remain.
  const unsupportedRings=[],viewRings=[]
  transformHelper.traverse(o=>{
    if(o.name==='XYZE')unsupportedRings.push(o)
    if(o.name==='E'&&o.geometry?.type==='TorusGeometry')viewRings.push({o,group:o.parent})
    const ring=o.geometry?.parameters
    if(o.geometry?.type!=='TorusGeometry'||ring.tube!==.0075)return
    // Three ships half-circle visuals but full-torus pickers. Use full
    // axis rings at the exact same radius so every pickable arc is visible.
    if(['X','Y','Z'].includes(o.name)&&ring.radius===.5&&ring.arc===Math.PI){
      const full=new T.TorusGeometry(.5,.0075,4,64)
      if(o.name==='X')full.rotateY(Math.PI/2)
      if(o.name==='Y')full.rotateX(Math.PI/2)
      o.geometry.dispose();o.geometry=full
    }
    if(o.name==='E'&&ring.radius===.75){o.material.color.setHex(0xe5e5e5);o.material.opacity=.8}
  })
  for(const o of unsupportedRings){o.removeFromParent();o.geometry?.dispose()}
  function configureRotateViewRing(visible){
    for(const {o,group} of viewRings){
      if(visible&&o.parent!==group)group.add(o)
      if(!visible&&o.parent===group)o.removeFromParent()
    }
  }
  // Identify the scale gizmo and its picker by the central BoxGeometry
  // (Move uses an octahedron). Keep their axis handles paired. Uniform
  // scaling remains available independently of the native alignment map.
  const scaleGroups=[],scaleAxisHandles=[]
  transformHelper.traverse(group=>{
    if(group.children.some(o=>o.name==='XYZ'&&o.geometry?.type==='BoxGeometry'))scaleGroups.push(group)
  })
  for(const group of scaleGroups){
    for(const o of [...group.children]){
      if(['XY','XZ','YZ'].includes(o.name)){o.removeFromParent();o.geometry?.dispose()}
      else if(['X','Y','Z'].includes(o.name))scaleAxisHandles.push({o,group})
      else if(o.name==='XYZ'&&o.geometry.parameters.width===.1){
        // Match the existing central picker box and make the uniform
        // handle white and sufficiently wide for a nonzero grab radius.
        o.geometry.dispose();o.geometry=new T.BoxGeometry(.2,.2,.2)
        o.material=o.material.clone();o.material.opacity=.8
      }
    }
  }
  function configureObjectScaleAxes(axes){
    for(const {o,group} of scaleAxisHandles){
      const allowed=Number.isInteger(axes?.[o.name])
      if(allowed&&o.parent!==group)group.add(o)
      if(!allowed&&o.parent===group)o.removeFromParent()
    }
  }
  scene.add(transformHelper)
  const axisGuide=createModalAxisGuide(T,scene)
  const grids=new T.Group();scene.add(grids)
  const floor=viewportGrid();floor.position.y=-.002
  const frontGrid=viewportGrid();frontGrid.rotation.x=Math.PI/2
  const sideGrid=viewportGrid();sideGrid.rotation.z=Math.PI/2
  const axesOnGrid=[viewportGridAxis(0,0xb45858),viewportGridAxis(2,0x608c54),viewportGridAxis(1,0x6689bf)]
  grids.add(floor,frontGrid,sideGrid,...axesOnGrid)
  function gridView(key){
    floor.visible=!['front','back','side','left'].includes(key)
    frontGrid.visible=['front','back'].includes(key);sideGrid.visible=['side','left'].includes(key)
    axesOnGrid[0].visible=!sideGrid.visible
    axesOnGrid[1].visible=!frontGrid.visible
    axesOnGrid[2].visible=frontGrid.visible||sideGrid.visible
  }
  gridView('iso')
  scene.add(new T.HemisphereLight(0xe0edff,0x657789,2))
  const key=new T.DirectionalLight(0xffffff,1.6);key.position.set(5,8,6);scene.add(key)
  const rc=new T.Raycaster()
  const ndc = new T.Vector2()
  let mesh=null, meshBase=null, sel=[], activeElement=null, mode='v', wire=true, shading='SOLID', mirror=true, tool='select', selectBoxTool=false, selectCircleTool=false, selectLassoTool=false, moving=false, busy=false
  let span=5, geometry, solid, lines, points, selected, evaluated, solved, display='edit', loopLine=null, loopIndex=null, loopRoute=null, loopSlide=null, navGesture=null, rightModalUntil=0, dragStart, scheduled=0, pointer=null
  let faceOrientation=false,materialType='SINGLE',previewing=false,solidMaterial=null,solvedMaterial
  let nativeEdgeOverlay=true,nativeEdgeCrease=true,nativeEdgeBevelWeight=true,nativeEdgeSharp=true,nativeEdgeSeam=true,nativeMarkerLayer=null,vertexCreaseStrengths=null
  let faceCenterOn=false,faceNormalsOn=false,faceNormalLength=FACE_NORMAL_LENGTH_DEFAULT,faceNormalLayer=null,faceNormalLayerLength=null
  let vertexNormalsOn=false,vertexNormalLayer=null,vertexNormalLayerLength=null
  let splitNormalsOn=false,splitNormalLayer=null,splitNormalLayerLength=null
  let edgeMeasureOn=false,faceAreaOn=false,edgeAngleOn=false,faceAngleOn=false,elementIndexOn=false,edgeMeasureSpace='LOCAL'
  let forbiddenObjectPicks=new Set()
  let operandWire='',activeOutline=null,solvedOutline=null,objectSelection={selected:[],active:null}
  const floatAttr = arr=>new T.Float32BufferAttribute(arr,3)
  const geo=arr=>new T.BufferGeometry().setAttribute('position',floatAttr(arr))
  // Blender 4.3 factory theme and overlay shader: normal/selected/active edit
  // elements are separate states; active comes only from the existing pick history.
  const editColors={base:new T.Color(0x000000),vertex:new T.Color(0xff7a00),vertexEdge:new T.Color(0xff9900),edge:new T.Color(0xffd800),
    face:new T.Color(0xffb700),faceDot:new T.Color(0xff8a00),active:new T.Color(0xffffff),crease:new T.Color(0xcc0099)}
  const editActiveFace=editColors.face.clone().lerp(editColors.active,.5)
  function selectionGeometry(positions,elementIds,copies,color,activeColor=editColors.active){
    const result=geo(positions),colors=new Float32Array(elementIds.length*copies*3)
    let offset=0
    for(const id of elementIds){
      const tint=id===activeElement?activeColor:color
      for(let i=0;i<copies;i++){colors[offset++]=tint.r;colors[offset++]=tint.g;colors[offset++]=tint.b}
    }
    return result.setAttribute('color',floatAttr(colors))
  }
  function paintObjectOrigins(){
    if(display!=='object'||sceneView||previewing){objectOrigins.update([]);return}
    const active=objectSelection.active,selectedNames=new Set(objectSelection.selected)
    const viewport={width:host.clientWidth,height:host.clientHeight},entries=[]
    const add=(name,matrix)=>{
      if(!name||name!==active&&!selectedNames.has(name))return
      // World-matrix translation is the native object origin, not its mesh center.
      const p=screen(new T.Vector3().setFromMatrixPosition(matrix),viewport)
      if(!p.toArray().every(Number.isFinite)||p.z < -1||p.z > 1||p.x < 0||p.y < 0||p.x > viewport.width||p.y > viewport.height)return
      entries.push({name,x:p.x,y:p.y,active:name===active})
    }
    if(mesh?.matrix&&!mesh.objectHidden)add(mesh.name,g.matrixWorld)
    if(surroundings.visible)for(const item of surroundings.children){
      if(item.userData.operandSolid&&(item.visible||item.userData.name===operandWire))
        add(item.userData.name,item.matrixWorld)
      else if(item.userData.readonlyName&&item.visible)add(item.userData.readonlyName,item.matrixWorld)
    }
    objectOrigins.update(entries)
  }
  function renderScene(){
    if(quadNavigation){
      quadNavigation.render(renderer,scene,
        (paneCamera,key)=>{gridView(key==='user'?'iso':key);referenceImages.prepare(paneCamera,{enabled:true,selected:objectSelection.selected,active:objectSelection.active})},
        ()=>{gridView(viewKey);referenceImages.prepare(camera,{enabled:true,selected:objectSelection.selected,active:objectSelection.active})})
      return
    }
    circle?.check();lasso?.check()
    if(proportionalViewContext)checkProportionalViewGuard()
    // A geometry draft cannot reuse the original native polygon normals.
    // Keep the toggle, temporarily suppress the overlay, and redraw on restore.
    const nativeSourceOverlayVisible=display==='edit'&&!sceneView&&!previewing&&mesh===meshBase&&!grab&&!moving&&!dragStart&&!busy
    if(faceNormalLayer)faceNormalLayer.visible=faceNormalsOn&&nativeSourceOverlayVisible
    if(vertexNormalLayer)vertexNormalLayer.visible=vertexNormalsOn&&nativeSourceOverlayVisible
    if(splitNormalLayer)splitNormalLayer.visible=splitNormalsOn&&nativeSourceOverlayVisible
    if(!sceneView){
      referenceImages.prepare(camera,{enabled:!localPose,selected:objectSelection.selected,active:objectSelection.active})
      renderer.render(scene,camera)
      const lengthVisible=edgeMeasureOn&&nativeSourceOverlayVisible
      const angleVisible=edgeAngleOn&&nativeSourceOverlayVisible
      const indexVisible=elementIndexOn&&nativeSourceOverlayVisible
      const offsets=edgeMeasureOffsets(lengthVisible,angleVisible,indexVisible&&mode==='e')
      const liveLengthVisible=edgeMeasureOn&&display==='edit'&&!previewing&&mesh===meshBase&&
        grab&&!grab.objectScope&&!grab.proportional&&!moving&&!dragStart&&!busy&&mode==='v'&&sel.length>0&&
        grab.ids.size===sel.length&&sel.every(id=>grab.ids.has(id))&&
        !(grab.axis&&grab.digits&&!Number.isFinite(Number(grab.digits)))&&
        !(grab.axis&&grab.space==='LOCAL'&&!localAxisDirection(g.matrixWorld,worldAxes[grab.axis]))
      const position=points?.geometry?.attributes?.position
      const drawn=i=>position&&i>=0&&i<position.count?blender(new T.Vector3(position.getX(i),position.getY(i),position.getZ(i))):null
      edgeMeasurements.update(lengthVisible?
        edgeMeasureEntries(T,mesh,mode,sel,edgeMeasureSpace,g.matrixWorld,camera,host.clientWidth,host.clientHeight,convert)
          .map(entry=>({...entry,y:entry.y+offsets.length})):liveLengthVisible?
        liveEdgeLengthEntries(T,mesh,mode,sel,edgeMeasureSpace,blender(grab.delta),drawn,g.matrixWorld,camera,host.clientWidth,host.clientHeight,convert):[])
      edgeAngles.update(angleVisible?
        edgeAngleEntries(T,mesh,mode,sel,edgeMeasureSpace,g.matrixWorld,camera,host.clientWidth,host.clientHeight,convert)
          .map(entry=>({...entry,y:entry.y+offsets.angle})):[])
      faceMeasurements.update(faceAreaOn&&nativeSourceOverlayVisible?
        faceAreaEntries(T,mesh,mode,sel,edgeMeasureSpace,g.matrixWorld,camera,host.clientWidth,host.clientHeight,convert):[])
      faceAngles.update(faceAngleOn&&nativeSourceOverlayVisible?
        faceAngleEntries(T,mesh,mode,sel,edgeMeasureSpace,g.matrixWorld,camera,host.clientWidth,host.clientHeight,convert):[])
      elementIndices.update(indexVisible?
        elementIndexEntries(T,mesh,mode,sel,g.matrixWorld,camera,host.clientWidth,host.clientHeight,convert)
          .map(entry=>({...entry,y:entry.y+offsets.index})):[])
      paintObjectOrigins();paintCursor();paintProportionalCircle();paintExtrudeHandle();paintInsetHandle();return
    }
    edgeMeasurements.update([]);faceMeasurements.update([]);edgeAngles.update([]);faceAngles.update([]);elementIndices.update([])
    extrudeHandle.style.display='none';insetHandle.style.display='none'
    cursorMarker.hidden=true;objectOrigins.update([])
    const w=host.clientWidth||1,h=host.clientHeight||1, r=cameraFrame(w,h,sceneView.aspect,film),clip=filmScissor(r,w,h)
    Object.assign(cameraBorder.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'})
    const oldGrid=grids.visible,oldContext=surroundings.visible
    // Scene camera preview uses scene geometry, not edit aids or the authored camera icon itself.
    grids.visible=false
    const aids=surroundings.children.filter(o=>!o.isMesh&&!o.userData.operandOutline&&o.visible)
    aids.forEach(o=>o.visible=false)
    try{
      renderer.setClearColor(0x1b1b1b,1);renderer.clear()
      renderer.setViewport(r.x,h-r.y-r.h,r.w,r.h);renderer.setScissor(clip.x,clip.y,clip.w,clip.h);renderer.setScissorTest(true)
      referenceImages.prepare(authoredCamera,{enabled:false})
      renderer.render(scene,authoredCamera)
    } finally {
      renderer.setScissorTest(false);renderer.setViewport(0,0,w,h)
      grids.visible=oldGrid;surroundings.visible=oldContext;aids.forEach(o=>o.visible=true)
    }
  }
  const projectionViewObserver=createProjectionViewObserver(handlers.projectionViewChanged)
  const frame=()=>{if(!scheduled) scheduled=requestAnimationFrame(()=>{scheduled=0;renderScene();projectionViewObserver.render(captureCurrentProjectionView())})}
  const referenceImages=createReferenceImageLayer({scene,loadImage:handlers.loadReferenceImage,onChange:frame})
  const referencePicker=createReferenceImagePicker()
  let referencePickEntries=[],referencePickEnabled=false
  function setReferenceImages(entries,revision,document,managementEnabled=false){
    referencePickEntries=Array.isArray(entries)?entries:[]
    referencePickEnabled=managementEnabled===true
    referenceImages.sync(entries,{revision,document})
    frame()
  }
  function showSceneCamera(data){
    if(!data){
      endFilmDrag();sceneView=null;cameraBorder.hidden=true;host.classList.remove('show-film');orbit.enabled=!moving;choose();gizmo();frame();return true
    }
    const mats=blenderCameraMatrices(data)
    if(!mats)return false
    invalidateProportionalView('camera-change')
    if(grab)endGrab(false)
    cancelTransformDrag()
    knife.cancel('切换相机视图，Knife 切割已取消。')
    clearBox();resetLoop();tx.detach();orbit.enabled=false
    if(!sceneView||sceneView.name!==data.name)film={zoom:1,x:0,y:0}
    sceneView=data;host.classList.add('show-film')
    authoredCamera.isOrthographicCamera=data.type==='ORTHO'
    authoredCamera.isPerspectiveCamera=data.type==='PERSP'
    authoredCamera.matrix.copy(mats.world);authoredCamera.matrixWorldNeedsUpdate=true
    authoredCamera.projectionMatrix.copy(mats.projection)
    authoredCamera.projectionMatrixInverse.copy(mats.projection).invert()
    authoredCamera.updateMatrixWorld(true)
    cameraBorder.hidden=false;choose();gizmo();frame();return true
  }
  function filmAction(action, anchor){
    if(!sceneView)return
    if(action==='reset')film={zoom:1,x:0,y:0}
    else film=filmZoom(film,action,anchor)
    frame()
  }
  function endFilmDrag(){
    if(filmDrag&&canvas.hasPointerCapture(filmDrag.id))canvas.releasePointerCapture(filmDrag.id)
    filmDrag=null;host.classList.remove('moving-film')
  }
  function enterQuadView(){
    if(quadNavigation||sceneView||localPose||camera!==perspective||display!=='object'||shading!=='SOLID'||tool!=='select'||busy||previewing||
       grab||moving||dragStart||boxDrag||circle.isActive()||lasso.isActive()||knife.isActive()||shapeKeyCage.active()||host.clientWidth<360||host.clientHeight<240)return false
    const back=camera.position.clone().sub(orbit.target)
    if(back.lengthSq()===0)return false
    const pose={target:orbit.target.toArray(),back:back.normalize().toArray(),up:camera.up.toArray(),span:apparentSpan(),lens,clipStart,clipEnd}
    const navigation=mountQuadNavigation({host,pose,onRender:frame,onExit:()=>exitQuadView(true)})
    if(!navigation)return false
    quadNavigation=navigation;orbit.enabled=false
    handlers.quadChanged?.(true);frame();return true
  }
  function exitQuadView(adopt=true){
    if(!quadNavigation)return false
    const current=quadNavigation;quadNavigation=null
    const state=current.close()
    orbit.enabled=!moving
    if(adopt&&state?.userChanged&&camera===perspective&&!sceneView){
      const user=state.panes.user
      orbit.target.fromArray(user.target)
      viewKey='iso';gridView(viewKey)
      applyPose(perspective,new T.Vector3(...user.back),new T.Vector3(...user.up),user.span)
      handlers.orbitStarted?.('persp','iso')
    }
    handlers.quadChanged?.(false);frame();return true
  }
  function sizeRatio(){return shortSideRatio(Math.max(1,host.clientWidth),Math.max(1,host.clientHeight))}
  function apparentSpan(){return camera.isPerspectiveCamera?fullSpan(lens,camera.position.distanceTo(orbit.target)):longSpan/orthographic.zoom}
  function frustum(){
    const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight)
    span=longSpan*shortSideRatio(w,h)
    orthographic.left=-span*w/h/2;orthographic.right=span*w/h/2;orthographic.top=span/2;orthographic.bottom=-span/2
    orthographic.updateProjectionMatrix();perspective.aspect=w/h;perspective.fov=verticalFov(lens,w,h)
    perspective.near=clipStart;perspective.far=clipEnd;perspective.updateProjectionMatrix()
  }
  let aspectWidth=0,aspectHeight=0
  function aspect(){
    const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight)
    if(w===aspectWidth&&h===aspectHeight)return
    aspectWidth=w;aspectHeight=h
    circle?.finish('scope-changed');lasso?.cancel()
    knife.cancel('视口尺寸已变化，Knife 切割已取消。')
    invalidateProportionalView('viewport-resize')
    if(grab)endGrab(false)
    cancelTransformDrag()
    if(handlers.linearActive?.())handlers.linearPointer?.('cancel')
    frustum();renderer.setSize(Math.max(1,host.clientWidth),Math.max(1,host.clientHeight),false);frame()
  }
  function applyPose(next,back,up,scale){
    circle?.finish('scope-changed');lasso?.cancel()
    invalidateProportionalView('camera-change')
    let distance=scale/fullSpan(lens,1)
    if(next===orthographic){
      const ortho=orthographicRange(clipEnd,distance)
      distance=ortho.eye;next.near=ortho.near;next.far=ortho.far
      longSpan=scale;next.zoom=1
    }
    camera=next;orbit.object=next;tx.camera=next
    camera.position.copy(orbit.target).addScaledVector(back,distance);camera.up.copy(up)
    frustum();orbit.update();gizmo();frame()
  }
  function translated(i,d){
    const src=mesh.vertices[i], moved=blender(convert(src).add(d))
    for(const mod of mesh.modifierInfo||[]){
      const m=mod.mirror
      if(!m||!mod.showViewport||!m.clipping||m.mirrorObject)continue
      const old=src
      m.axes.forEach((on,k)=>{
        if(on&&(Math.abs(old[k])<=m.mergeDistance||old[k]*moved[k]<0))moved[k]=0
      })
    }
    return convert(moved)
  }
  function vertices(ids,delta=null,affected=null){
    return ids.flatMap(i=>{
      const v=convert(mesh.vertices[i])
      if (delta&&affected.has(i)) v.add(delta)
      return v.toArray()
    })
  }
  function clear(){
    textureViews.clear('active')
    solvedMaterial?.dispose();solvedMaterial=undefined
    for(const o of [...meshGroup.children]){
      meshGroup.remove(o);o.geometry.dispose()
      for(const material of [].concat(o.material))material.dispose()
    }
    solidMaterial=null;nativeMarkerLayer=null;faceNormalLayer=null;faceNormalLayerLength=null;vertexNormalLayer=null;vertexNormalLayerLength=null;splitNormalLayer=null;splitNormalLayerLength=null
    geometry=solid=lines=points=facePoints=selected=evaluated=solved=activeOutline=solvedOutline=loopLine=null;loopIndex=null;loopRoute=null;loopSlide=null
  }
  function bindFaceOrientation(material){
    const toggle={value:0}
    material.userData.faceOrientation=toggle
    material.customProgramCacheKey=()=>'link_face_orientation_v2'
    material.onBeforeCompile=shader=>{
      shader.uniforms.linkFaceOrientation=toggle
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
        '#include <common>\nuniform float linkFaceOrientation;')
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
        // Blender 4.3.2 facing overlay uses theme blue/red with alpha 179/255,
        // composited over the existing SDR surface in linear RGB before display encoding.
        'if (linkFaceOrientation > 0.5) outgoingLight = mix(clamp(outgoingLight,0.0,1.0), gl_FrontFacing ? vec3(0.0,0.0,1.0) : vec3(1.0,0.0,0.0), 179.0/255.0);\n#include <opaque_fragment>')
    }
  }
  function selectionOutline(source){
    const outline=new T.LineSegments(new T.EdgesGeometry(source,12),
      new T.LineBasicMaterial({color:0xff9831,depthTest:true,depthWrite:false,transparent:true}))
    outline.visible=false;outline.renderOrder=4
    return outline
  }
  function surfaceGeometry(data,triangles=data.tri,triangleIds=null){
    const native=data.triNormals&&nativeCornerSurface(data.vertices,data.tri,data.triNormals,
      triangleIds??data.tri.map((_,id)=>id))
    const out=geo(native?native.positions:data.vertices.flatMap(p=>convert(p).toArray()))
    out.setIndex(native?native.indices:triangles.flatMap(t=>t.slice(0,3)))
    if(native){
      out.setAttribute('normal',floatAttr(native.normals))
      out.userData.cornerVertexCopies=native.copies
    }else out.computeVertexNormals()
    return out
  }
  function draw(){
    clear()
    if(!mesh?.vertices) {choose();frame();return}
    const editMask=display==='edit'&&!sceneView
    const triangleIds=[]
    triPicker=mesh.tri.filter((t,i)=>{
      if(editMask&&hidden.f.has(t[3]))return false
      triangleIds?.push(i)
      return true
    })
    // Native-style marked edge rings are available in all edit selection domains.
    const nativeEdges=nativeEdgeOverlay&&editMask
    const markerPlan=nativeEdges?nativeEdgeMarkerGroups(mesh.edges,hidden,mesh.sharpEdges,mesh.seamEdges,mesh.edgeCreases,mesh.edgeBevelWeights,{crease:nativeEdgeCrease,bevel:nativeEdgeBevelWeight,sharp:nativeEdgeSharp,seam:nativeEdgeSeam}):null
    const visualHidden=markerPlan?{...hidden,e:new Set([...hidden.e,...markerPlan.markedIds])}:hidden
    const wire=nativeEdges?edgeWireGroups(mesh.edges,true,visualHidden):
      edgeWireGroups(mesh.edges,editMask,hidden,mesh.sharpEdges,mesh.seamEdges,mesh.edgeCreases,mesh.edgeBevelWeights)
    // A single position buffer serves every line style and all live moves.
    visibleEdges=wire.edges
    geometry=surfaceGeometry(mesh,triPicker,triangleIds)
    solid=new T.Mesh(geometry,new T.MeshStandardMaterial({color:0xa1a1a1,roughness:.89,metalness:.04,
      side:T.DoubleSide,flatShading:!geometry.userData.cornerVertexCopies,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2}))
    bindFaceOrientation(solid.material)
    solid.userData.name=mesh.name
    activeOutline=selectionOutline(geometry)
    const wireGeometry=geo(vertices(visibleEdges.flat()))
      .setAttribute('color',floatAttr(new Float32Array(visibleEdges.length*6)))
    const wireMaterials=wire.groups.map(({start,count,kind,opacity},i)=>{
      if(wire.groups.length>1)wireGeometry.addGroup(start,count,i)
      const markerColor=EDGE_WIRE_MARKER_COLORS[kind]??EDGE_WEIGHT_MARKER_COLORS[kind]
      const material=new T.LineBasicMaterial({color:markerColor??0x202020,opacity:opacity??1,transparent:opacity!==undefined&&opacity<1,depthWrite:opacity===undefined||opacity===1})
      material.userData.markerColor=markerColor
      if(kind===0)material.userData.endpointRange={start,count}
      return material
    })
    lines=new T.LineSegments(wireGeometry,wireMaterials.length>1?wireMaterials:
      wireMaterials[0]??new T.LineBasicMaterial({color:0x202020}))
    points=new T.Points(geo(vertices(mesh.vertices.map((_,i)=>i))),new T.PointsMaterial({color:0x000000,size:6,sizeAttenuation:false}))
    // Native 4.3.2 vertex pass uses an independent all-ones vert_mask.
    // The edge Creases toggle (and legacy edge diagnostic) must not mask
    // the separate original point-crease attribute.
    vertexCreaseStrengths=editMask?nativeVertexCreaseStrengths(mesh.vertexCreases,mesh.vertices.length):null
    if(vertexCreaseStrengths)bindNativeVertexCrease(T,points.geometry,points.material,vertexCreaseStrengths,
      mesh.vertices.map((_,i)=>i),true,editColors.crease)
    const nativeCenters=editMask?nativeFaceCenterPositions(mesh,meshBase):null
    const faceCenters=mesh.faces.flatMap((_,i)=>nativeCenters?.[i]?convert(nativeCenters[i]).toArray():[0,0,0])
    facePoints=new T.Points(geo(faceCenters).setAttribute('color',floatAttr(new Float32Array(faceCenters.length))),
      new T.PointsMaterial({color:0xffffff,vertexColors:true,size:3,sizeAttenuation:false,transparent:true,depthTest:true,depthWrite:false}))
    bindNativeFaceDotShader(facePoints.material)
    facePoints.renderOrder=4
    points.geometry.setIndex(mesh.vertices.map((_,i)=>i).filter(i=>!hidden.v.has(i)))
    facePoints.geometry.setIndex(nativeCenters?nativeCenters.flatMap((p,i)=>p?[i]:[]):[])
    meshGroup.add(solid,lines,points,facePoints,activeOutline)
    textureViews.register(solid,mesh,triPicker,triangleIds,'active',mesh.name,'ORIGINAL')
    if(markerPlan?.groups.length){
      nativeMarkerLayer=createNativeEdgeMarkerOverlay(T,markerPlan,id=>convert(mesh.vertices[id]))
      meshGroup.add(...nativeMarkerLayer.lines)
    }
    if(mesh.evaluated){
      const ev=mesh.evaluated
      evaluated=new T.LineSegments(geo(ev.edges.flatMap(e=>e.flatMap(i=>convert(ev.vertices[i]).toArray()))),
        new T.LineBasicMaterial({color:0x45b8af,transparent:true,opacity:.48,depthWrite:false}))
      evaluated.renderOrder=1;meshGroup.add(evaluated)
      if(ev.tri){
        const solvedGeo=surfaceGeometry(ev)
        solved=new T.Mesh(solvedGeo,new T.MeshStandardMaterial({color:0xb4b4b4,roughness:.89,
          side:T.DoubleSide,flatShading:!solvedGeo.userData.cornerVertexCopies,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2}))
        bindFaceOrientation(solved.material)
        solved.userData.name=mesh.name
        solvedOutline=selectionOutline(solvedGeo)
        meshGroup.add(solved,solvedOutline)
        textureViews.register(solved,ev,ev.tri,ev.tri.map((_,i)=>i),'active',mesh.name,'EVALUATED')
      }
    }
    choose()
  }
  function idsOfSelection(){
    if(!mesh?.vertices) return []
    return mode==='v'?sel:[...new Set(sel.flatMap(i=>(mode==='e'?mesh.edges:mesh.faces)[i]||[]))]
  }
  function styleSelection(outline,name,visible){
    if(!outline)return
    outline.visible=visible&&objectSelection.selected.includes(name)
    if(outline.visible)outline.material.color.setHex(name===objectSelection.active?0xffc867:0xef792e)
  }
  function choose(){
    const objectVisual=display!=='edit'&&!sceneView
    const wireframe=shading==='WIREFRAME'&&!sceneView
    const edit=display==='edit'&&!sceneView,through=edit&&xray
    const orientationOn=faceOrientation&&!wireframe&&!sceneView
    const textureMode=shading==='MATERIAL'&&!quadNavigation&&!wireframe&&!orientationOn&&!through&&!sceneView&&!previewing&&!busy&&mesh===meshBase
    textureViews.setMode(textureMode)
    const contextColor=shading==='SOLID'&&wantsContextColors({materialType,wireframe,orientationOn,through,sceneView,previewing})
    const wireColor=name=>objectSelection.selected.includes(name)
      ? (objectSelection.active===name?0xffc867:0xef792e):0x929b9f
    for(const o of surroundings.children){
      if(o.userData.readonlyName){
        const n=o.userData.readonlyName
        const isPicked=objectVisual&&objectSelection.selected.includes(n)
        o.material.color.setHex(isPicked?(n===objectSelection.active?0xffc867:0xef792e):0x191919)
      }
      if(o.userData.operandOutline){
        const n=o.userData.operandName
        o.visible=n===operandWire||wireframe
        o.material.color.setHex(n===operandWire?0x58d4f4:wireColor(n))
        o.material.depthTest=!wireframe
      }
      if(o.userData.operandSolid){
        o.visible=o.userData.name!==operandWire
        const cached=contextColorSurfaces.get(o), useColor=contextColor&&o.visible&&surroundings.visible
        if(cached?.surface===undefined&&cached&&useColor)cached.surface=mountContextSurface(T,o,cached.entry)
        if(cached?.surface)cached.surface.apply(useColor,!wireframe)
        else o.material.visible=!wireframe
        textureViews.apply(o,textureMode&&o.visible&&surroundings.visible,!wireframe&&o.visible&&surroundings.visible)
      }
      if(o.userData.selectionName)styleSelection(o,o.userData.selectionName,objectVisual&&!wireframe&&o.userData.selectionName!==operandWire)
    }
    tx.detach()
    if(selected){meshGroup.remove(selected);selected.geometry.dispose();selected.material.dispose();selected=null}
    if(!geometry){textureViews.status();frame();return}
    meshGroup.visible=!mesh.objectHidden
    const useSolved=!!solved&&mirror&&!edit
    if(solved)solved.visible=useSolved
    styleSelection(activeOutline,mesh.name,objectVisual&&!wireframe&&!useSolved)
    styleSelection(solvedOutline,mesh.name,objectVisual&&!wireframe&&useSolved)
    solid.visible=!useSolved
    solid.material.userData.faceOrientation.value=Number(orientationOn)
    if(solved)solved.material.userData.faceOrientation.value=Number(orientationOn)
    if(solved){
      const useSolvedColor=useSolved&&contextColor&&!mesh.objectHidden
      if(useSolvedColor&&solvedMaterial===undefined)solvedMaterial=mountContextSurface(T,solved,mesh.evaluated)
      if(solvedMaterial)solvedMaterial.apply(useSolvedColor,!wireframe)
      else solved.material.visible=!wireframe
      textureViews.apply(solved,textureMode&&useSolved,!wireframe&&useSolved&&!mesh.objectHidden)
    }
    lines.visible=!useSolved&&(wireframe||wire||edit&&(mode==='e'||tool==='loop'))
    const wireColorHex=wireframe?(edit?0xa9adb0:wireColor(mesh.name)):(edit?0x000000:0x202020)
    const nativeMarkerVisible=edit&&nativeEdgeOverlay&&lines.visible
    const nativeVertexMarkers=!!nativeMarkerLayer&&nativeMarkerVisible&&mode==='v'
    if(faceNormalLayer&&faceNormalLayerLength!==faceNormalLength){
      meshGroup.remove(faceNormalLayer);faceNormalLayer.geometry.dispose();faceNormalLayer.material.dispose()
      faceNormalLayer=null
    }
    if(edit&&faceNormalsOn&&mesh===meshBase&&!faceNormalLayer){
      faceNormalLayer=createFaceNormalOverlay(T,mesh,g.matrixWorld,faceNormalLength,convert)
      faceNormalLayerLength=faceNormalLength
      if(faceNormalLayer)meshGroup.add(faceNormalLayer)
    }
    if(faceNormalLayer)faceNormalLayer.material.depthTest=!through&&!wireframe
    if(vertexNormalLayer&&vertexNormalLayerLength!==faceNormalLength){
      meshGroup.remove(vertexNormalLayer);vertexNormalLayer.geometry.dispose();vertexNormalLayer.material.dispose()
      vertexNormalLayer=null
    }
    if(edit&&vertexNormalsOn&&mesh===meshBase&&!vertexNormalLayer){
      vertexNormalLayer=createVertexNormalOverlay(T,mesh,g.matrixWorld,faceNormalLength,convert)
      vertexNormalLayerLength=faceNormalLength
      if(vertexNormalLayer)meshGroup.add(vertexNormalLayer)
    }
    if(vertexNormalLayer)vertexNormalLayer.material.depthTest=!through&&!wireframe
    if(splitNormalLayer&&splitNormalLayerLength!==faceNormalLength){
      meshGroup.remove(splitNormalLayer);splitNormalLayer.geometry.dispose();splitNormalLayer.material.dispose()
      splitNormalLayer=null
    }
    if(edit&&splitNormalsOn&&mesh===meshBase&&!splitNormalLayer){
      splitNormalLayer=createSplitNormalOverlay(T,mesh,g.matrixWorld,faceNormalLength,convert)
      splitNormalLayerLength=faceNormalLength
      if(splitNormalLayer)meshGroup.add(splitNormalLayer)
    }
    if(splitNormalLayer)splitNormalLayer.material.depthTest=!through&&!wireframe
    const pointStartNormals=edit&&mode==='v'&&(!!vertexNormalLayer&&vertexNormalsOn||!!splitNormalLayer&&splitNormalsOn)
    const pointsAfterNormals=nativeVertexMarkers||pointStartNormals
    nativeMarkerLayer?.update({domain:mode,selected:sel,active:activeElement,baseColor:new T.Color(wireColorHex),
      selectedColor:editColors.edge,activeColor:editColors.active,vertexSelectedColor:editColors.vertexEdge,
      faceFlags:nativeMarkerLayer&&mode==='f'?faceEdgeMarkerFlags(mesh.faces,sel,activeElement,hidden.f):null,
      visible:nativeMarkerVisible,depthTest:!through&&!wireframe})
    const wireMaterials=Array.isArray(lines.material)?lines.material:[lines.material]
    // Native vertex-select wires interpolate the actual endpoint state.
    // Marker groups retain their existing seam/sharp colors separately.
    const vertexWires=edit&&mode==='v'
    const selectedVertices=vertexWires?new Set(sel):null
    for(const material of wireMaterials){
      const range=material.userData.endpointRange
      const useEndpoints=vertexWires&&!!range
      if(material.vertexColors!==useEndpoints){
        material.vertexColors=useEndpoints
        material.needsUpdate=true
      }
      if(useEndpoints){
        const colors=lines.geometry.attributes.color
        for(let i=range.start;i<range.start+range.count;i++){
          const vertex=visibleEdges[Math.floor(i/2)][i%2]
          const tint=selectedVertices.has(vertex)?editColors.vertexEdge:editColors.base
          colors.setXYZ(i,tint.r,tint.g,tint.b)
        }
        colors.needsUpdate=true
        material.color.setHex(0xffffff)
      }else material.color.setHex(edit?(material.userData.markerColor??wireColorHex):wireColorHex)
    }
    points.visible=edit&&mode==='v'
    // Native overlay draws vertices after edit edges. Three's transparent
    // marker pass must not cover the existing point markers at endpoints.
    if(points.material.transparent!==pointsAfterNormals){
      points.material.transparent=pointsAfterNormals;points.material.needsUpdate=true
    }
    points.renderOrder=pointStartNormals?3.75:nativeVertexMarkers?3:0
    const wantsMaterial=shading==='SOLID'&&wantsSolidMaterialPreview({materialType,wireframe,orientationOn,through,
      sceneView,previewing,useSolved,hiddenObject:mesh.objectHidden})
    if(wantsMaterial&&!solidMaterial){
      solidMaterial=createSolidMaterialSurface(T,solid,triPicker,mesh.faces.length,mesh.materialColors)
      if(solidMaterial.visual)meshGroup.add(solidMaterial.visual)
    }
    if(solidMaterial)solidMaterial.apply(wantsMaterial,!wireframe)
    else solid.material.visible=!wireframe
    textureViews.apply(solid,textureMode&&!useSolved,!wireframe&&!useSolved&&!mesh.objectHidden)
    textureViews.status()
    facePoints.material.depthTest=!through&&!wireframe
    facePoints.visible=nativeFaceCenterVisible({edit,mode,xray:through,wireframe,setting:faceCenterOn,hasCenters:facePoints.geometry.index.count>0})
    if(facePoints.visible){
      const faces=new Set(sel),colors=facePoints.geometry.attributes.color
      for(let i=0;i<mesh.faces.length;i++){
        const tint=i===activeElement?editColors.active:faces.has(i)?editColors.faceDot:editColors.base
        colors.setXYZ(i,tint.r,tint.g,tint.b)
      }
      colors.needsUpdate=true
    }
    if(solid.material.transparent!==through){solid.material.transparent=through;solid.material.needsUpdate=true}
    solid.material.opacity=through?.23:1
    solid.material.depthWrite=!through
    points.material.depthTest=!through&&!wireframe
    for(const material of wireMaterials)material.depthTest=!through&&!wireframe
    if(evaluated){
      evaluated.visible=mirror&&(edit?!(hidden.v.size||hidden.e.size||hidden.f.size):wire||wireframe)
      evaluated.material.color.setHex(wireframe?(useSolved?wireColor(mesh.name):0x75c0b7):0x45b8af)
      evaluated.material.opacity=wireframe&&useSolved?1:.48
      evaluated.material.depthTest=!wireframe
    }
    const ids=edit?idsOfSelection():[]
    if(ids.length){
      if(mode==='v'){
        selected=new T.Points(selectionGeometry(vertices(ids),ids,1,editColors.vertex),
          new T.PointsMaterial({color:0xffffff,vertexColors:true,size:6,sizeAttenuation:false,depthTest:!through&&!wireframe,depthWrite:false,transparent:pointsAfterNormals}))
        selected.userData.gMarker={mode:'v',elementIds:ids.slice(),vertexIds:ids.slice()}
        if(vertexCreaseStrengths)bindNativeVertexCrease(T,selected.geometry,selected.material,vertexCreaseStrengths,
          ids,false,editColors.crease)
      }else if(mode==='e'){
        const innerIds=nativeMarkerLayer?sel.filter(id=>!nativeMarkerLayer.markedIds.has(id)):sel
        const innerVertices=innerIds.flatMap(i=>mesh.edges[i]||[])
        selected=new T.LineSegments(selectionGeometry(vertices(innerVertices),innerIds,2,editColors.edge),
          new T.LineBasicMaterial({color:0xffffff,vertexColors:true,depthTest:!through&&!wireframe,depthWrite:false,transparent:wireMaterials.some(m=>m.transparent)}))
        selected.userData.gMarker={mode:'e',elementIds:innerIds.slice(),vertexIds:innerVertices}
      }else{
        const active=new Set(sel)
        const tris=mesh.tri.filter(t=>active.has(t[3]))
        selected=new T.Mesh(selectionGeometry(vertices(tris.flatMap(t=>t.slice(0,3))),tris.map(t=>t[3]),3,editColors.face,editActiveFace),
          new T.MeshBasicMaterial({color:0xffffff,vertexColors:true,opacity:wireframe?.12:.2,transparent:true,side:T.DoubleSide,depthWrite:false}))
        selected.userData.gMarker={mode:'f',elementIds:tris.map(t=>t[3]),vertexIds:tris.flatMap(t=>t.slice(0,3))}
      }
      selected.renderOrder=pointsAfterNormals?4:3;meshGroup.add(selected)
      anchor.position.set(0,0,0);for(const i of ids) anchor.position.add(convert(mesh.vertices[i]))
      anchor.position.multiplyScalar(1/ids.length);g.updateMatrixWorld(true)
      if(!busy&&mesh.editable&&tool==='move'){
        tx.setMode('translate');tx.setSize(.72);tx.attach(anchor)
      }else if(!busy&&mesh.editable&&['rotate','scale'].includes(tool)&&!grab){
        const scope=handlers.editLinearToolScope?.()
        if(scope&&Math.abs(g.matrixWorld.determinant())>1e-10){
          // This anchor is the unique selected-vertex world median, or
          // the actual scene cursor. It is never the object's origin.
          if(scope.worldPivot)objectToolAnchor.position.copy(convert(scope.worldPivot))
          else{
            objectToolAnchor.position.set(0,0,0)
            for(const id of new Set(ids))objectToolAnchor.position.add(convert(mesh.vertices[id]).applyMatrix4(g.matrixWorld))
            objectToolAnchor.position.multiplyScalar(1/new Set(ids).size)
          }
          const r=canvas.getBoundingClientRect(),p=screen(objectToolAnchor.position,r)
          if(p.toArray().every(Number.isFinite)&&p.z>=-1&&p.z<=1&&p.x>=0&&p.x<=r.width&&p.y>=0&&p.y<=r.height){
            objectToolAnchor.quaternion.setFromRotationMatrix(convertMatrix);objectToolAnchor.scale.set(1,1,1)
            if(tool==='rotate'){
              // Existing keyboard R handles unconstrained view/local axes.
              configureRotateViewRing(false)
            }else{
              // Unlike an object TRS, mesh_linear scales actual vertices
              // through the inverse world matrix. All three WORLD axes
              // are permitted even on an arbitrarily rotated object.
              configureObjectScaleAxes({X:0,Y:1,Z:2})
            }
            tx.setMode(tool);tx.setSize(.72);objectToolAnchor.updateMatrixWorld(true);tx.attach(objectToolAnchor)
          }
        }
      }
    }else if(objectVisual&&!grab&&!busy&&
      (tool==='move'&&handlers.objectToolMoveScope?.()||tool==='rotate'&&handlers.objectToolRotateScope?.()||tool==='scale'&&handlers.objectToolScaleScope?.())){
      g.updateMatrixWorld(true)
      objectToolAnchor.position.setFromMatrixPosition(g.matrixWorld)
      objectToolAnchor.quaternion.setFromRotationMatrix(convertMatrix)
      objectToolAnchor.scale.set(1,1,1)
      if(tool==='scale')configureObjectScaleAxes(mesh.objectScaleAxes)
      if(tool==='rotate')configureRotateViewRing(true)
      tx.setMode(tool==='move'?'translate':tool);tx.setSize(.72)
      objectToolAnchor.updateMatrixWorld(true)
      tx.attach(objectToolAnchor)
    }
    frame()
  }
  function clearContext(){
    textureViews.clear('context')
    for(const cached of contextColorSurfaces.values())cached.surface?.dispose()
    contextColorSurfaces.clear()
    for(const x of [...surroundings.children]){surroundings.remove(x);x.geometry.dispose();x.material.dispose()}
  }
  function setContext(entries){
    clearContext()
    for(const d of entries){
      if(d.referenceViewportImage===true)continue
      let item
      if(d.kind==='MESH'){
        const geometry=surfaceGeometry(d)
        item=new T.Mesh(geometry,new T.MeshStandardMaterial({color:0x888888,roughness:.91,side:T.DoubleSide,
          flatShading:!geometry.userData.cornerVertexCopies}))
        item.userData.name=d.name;item.userData.operandSolid=true
        textureViews.register(item,d,d.tri,d.tri.map((_,i)=>i),'context',d.name,d.surfaceSource)
        if(acceptsDisplayedColor(d))contextColorSurfaces.set(item,{entry:d})
        const pickOutline=selectionOutline(geometry)
        pickOutline.userData.selectionName=d.name
        pickOutline.matrixAutoUpdate=false
        pickOutline.matrix.copy(convertMatrix).multiply(new T.Matrix4().set(...d.matrix)).multiply(undoMatrix)
        surroundings.add(pickOutline)
        const outline=new T.LineSegments(geo(d.edges.flatMap(e=>e.flatMap(i=>convert(d.vertices[i]).toArray()))),
          new T.LineBasicMaterial({color:0x58d4f4,transparent:true,opacity:.85,depthWrite:false}))
        outline.userData={operandOutline:true,operandName:d.name}
        outline.matrixAutoUpdate=false
        outline.matrix.copy(convertMatrix).multiply(new T.Matrix4().set(...d.matrix)).multiply(undoMatrix)
        outline.visible=false;outline.renderOrder=2
        surroundings.add(outline)
      }else{
        const cam=[[0,0,0],[-.6,-.4,-1],[0,0,0],[.6,-.4,-1],[0,0,0],[.6,.4,-1],[0,0,0],[-.6,.4,-1],
          [-.6,-.4,-1],[.6,-.4,-1],[.6,-.4,-1],[.6,.4,-1],[.6,.4,-1],[-.6,.4,-1],[-.6,.4,-1],[-.6,-.4,-1]]
        const light=[]
        for(let i=0;i<24;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12;light.push([.3*Math.cos(a),.3*Math.sin(a),0],[.3*Math.cos(b),.3*Math.sin(b),0])}
        const list=d.kind==='CAMERA'?cam:d.kind==='LIGHT'?light:[[-.2,0,0],[.2,0,0],[0,-.2,0],[0,.2,0],[0,0,-.2],[0,0,.2]]
        item=new T.LineSegments(geo(list.flatMap(p=>convert(p).toArray())),new T.LineBasicMaterial({color:0x191919}))
        item.userData.readonlyName=d.name
      }
      item.matrixAutoUpdate=false
      item.matrix.copy(convertMatrix).multiply(new T.Matrix4().set(...d.matrix)).multiply(undoMatrix)
      surroundings.add(item)
    }
    surroundings.updateMatrixWorld(true)
  }
  function gizmo(){
    const axes=gizmoProjection(sceneView?new T.Quaternion().setFromRotationMatrix(authoredCamera.matrixWorld):camera.quaternion)
    const key=JSON.stringify(axes)
    if(key!==gizmoKey){gizmoKey=key;handlers.gizmo?.(axes)}
  }
  function nativeView(v,view='iso'){
    if(!v?.rotation||!v?.target||v.distance<=0||!['ORTHO','PERSP'].includes(v.projection))return false
    viewKey=['front','back','left','side','top','bottom'].includes(view)?view:'iso';gridView(viewKey)
    lens=Math.max(1,v.lens||50)
    clipStart=Math.max(.000001,v.clipStart||.01)
    clipEnd=Math.max(clipStart+.001,v.clipEnd||1000)
    orbit.target.copy(convert(v.target))
    const {back,up}=axesFromNative(v.rotation)
    applyPose(v.projection==='ORTHO'?orthographic:perspective,back,up,fullSpan(lens,v.distance))
    return true
  }
  const insetOverlay=new T.Group()
  g.add(insetOverlay)
  function clearInsetPreview(){
    for(const o of [...insetOverlay.children]){
      insetOverlay.remove(o);o.geometry.dispose();o.material.dispose()
    }
  }
  function insetPreview(result,showOccluded=false,spokeColor=0x8dccd8){
    clearInsetPreview()
    if(result&&result.object===meshBase?.name){
      if(result.triangles?.length){
        const positions=result.triangles.flatMap(tri=>tri.flatMap(p=>convert(p).toArray()))
        const fill=new T.Mesh(geo(positions),new T.MeshBasicMaterial({
          color:0x37f1db,opacity:.27,transparent:true,depthTest:true,depthWrite:false,
          side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
        }))
        fill.renderOrder=7;fill.raycast=()=>{};insetOverlay.add(fill)
      }
      for(const [segments,color] of [[result.spokes,spokeColor],[result.inner,0x38f2dd]]){
        const coords=segments.flatMap(edge=>edge.flatMap(p=>convert(p).toArray()))
        // A multi-segment bevel sits inside the unmodified source mesh.
        // Show the occluded preview as dashed geometry, never as a pick target.
        if(showOccluded&&segments===result.inner){
          const hiddenGuide=new T.LineSegments(geo(coords),new T.LineDashedMaterial({
            color,depthTest:false,depthWrite:false,transparent:true,toneMapped:false,
            opacity:.66,dashSize:.055,gapSize:.04
          }))
          hiddenGuide.computeLineDistances()
          hiddenGuide.renderOrder=8;hiddenGuide.raycast=()=>{};insetOverlay.add(hiddenGuide)
        }
        const o=new T.LineSegments(geo(coords),new T.LineBasicMaterial({
          color,depthTest:true,depthWrite:false,transparent:true,toneMapped:false
        }))
        o.renderOrder=9;o.raycast=()=>{};insetOverlay.add(o)
      }
    }
    frame()
  }
  const duplicateGhost=new T.Group()
  scene.add(duplicateGhost)
  function duplicatePreview(plan){
    for(const child of [...duplicateGhost.children]){
      duplicateGhost.remove(child);child.geometry.dispose();child.material.dispose()
    }
    if(plan){
      const color=0x71e9e4
      if(plan.segments?.length){
        const positions=plan.segments.flatMap(e=>[e[0],e[2],-e[1],e[3],e[5],-e[4]])
        const lines=new T.LineSegments(geo(positions),new T.LineBasicMaterial({color,depthTest:false,depthWrite:false}))
        lines.renderOrder=12;lines.raycast=()=>{};duplicateGhost.add(lines)
      }
      if(plan.points?.length){
        const points=new T.Points(geo(plan.points.flatMap(p=>convert(p).toArray())),
          new T.PointsMaterial({color,size:7,sizeAttenuation:false,depthTest:false,depthWrite:false}))
        points.renderOrder=12;points.raycast=()=>{};duplicateGhost.add(points)
      }
    }
    frame()
  }
  const weldOverlay=new T.Group()
  g.add(weldOverlay)
  function weldPreview(result,removed=false){
    for(const child of [...weldOverlay.children]){
      weldOverlay.remove(child);child.geometry.dispose();child.material.dispose()
    }
    if(result&&result.object===meshBase?.name){
      const points=[],lines=[],resultLines=[]
      if(removed){
        if(result.removedTriangles.length){
          const tris=result.removedTriangles.flatMap(tri=>tri.flatMap(p=>convert(p).toArray()))
          const surface=new T.Mesh(geo(tris),new T.MeshBasicMaterial({
            color:0xff826e,opacity:.26,transparent:true,depthTest:true,depthWrite:false,side:T.DoubleSide,
            polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,toneMapped:false
          }))
          surface.renderOrder=9;surface.raycast=()=>{};weldOverlay.add(surface)
        }
        for(const [from,to] of result.removedEdges)lines.push(...convert(from).toArray(),...convert(to).toArray())
        for(const at of result.removedPoints)points.push(...convert(at).toArray())
      }else for(const [from,to] of result.moves){
        lines.push(...convert(from).toArray(),...convert(to).toArray())
        points.push(...convert(to).toArray())
      }
      if(!removed)for(const [from,to] of result.resultEdges??[]){
        resultLines.push(...convert(from).toArray(),...convert(to).toArray())
      }
      const color=removed?0xff826e:0x6eefff
      if(resultLines.length){
        const outline=new T.LineSegments(geo(resultLines),new T.LineBasicMaterial({
          color,depthTest:false,depthWrite:false,toneMapped:false
        }))
        outline.renderOrder=10;outline.raycast=()=>{};weldOverlay.add(outline)
      }
      const line=new T.LineSegments(geo(lines),new T.LineBasicMaterial({
        color,depthTest:false,depthWrite:false,transparent:true,opacity:resultLines.length ? .38 : 1,toneMapped:false
      }))
      const dots=new T.Points(geo(points),new T.PointsMaterial({
        color,depthTest:false,depthWrite:false,size:8,sizeAttenuation:false,toneMapped:false
      }))
      line.renderOrder=10;dots.renderOrder=11
      line.raycast=()=>{};dots.raycast=()=>{}
      weldOverlay.add(line,dots)
    }
    frame()
  }
  function setMesh(next,fit=false,entries=[]){
    shapeKeyCage.clear();shapeKeyPointer=null
    if(boxDrag?.persistent){clearBox();handlers.cancelBox?.()}
    cancelTransformDrag()
    circle?.finish('scope-changed');lasso?.cancel()
    knife.cancel('原始网格已刷新，Knife 切割已取消。')
    indexedRing=null;loopProjection=null
    clearInsetPreview();weldPreview(null);if(handlers.proportionalActive?.())handlers.proportionalCancel?.();grab=null;axisGuide.hide();meshBase=mesh=next;hidden={v:new Set(next?.hidden?.v||[]),e:new Set(next?.hidden?.e||[]),f:new Set(next?.hidden?.f||[])};setContext(entries)
    g.matrix.identity()
    if(mesh?.matrix)g.matrix.copy(convertMatrix).multiply(new T.Matrix4().set(...mesh.matrix)).multiply(undoMatrix)
    g.updateMatrixWorld(true);draw()
    if(fit) view('iso',true)
  }
  function linearPreview(changes){
    if(!meshBase?.vertices)return
    if(!changes){if(mesh!==meshBase){mesh=meshBase;draw()}return}
    const positions=meshBase.vertices.slice()
    for(const [index,p] of changes)if(index>=0&&index<positions.length)positions[index]=p
    mesh={...meshBase,vertices:positions,triNormals:null,evaluated:null}
    draw()
  }
  function setState(next){const displayChanged=next.display!==display;const leftLoop=tool==='loop'&&next.tool!=='loop';
    const nextNativeEdgeOverlay=next.nativeEdgeOverlay!==false
    const nextNativeEdgeCrease=next.nativeEdgeCrease!==false
    const nextNativeEdgeBevelWeight=next.nativeEdgeBevelWeight!==false
    const nextNativeEdgeSharp=next.nativeEdgeSharp!==false,nextNativeEdgeSeam=next.nativeEdgeSeam!==false
    const markerStyleChanged=nextNativeEdgeOverlay!==nativeEdgeOverlay||nextNativeEdgeCrease!==nativeEdgeCrease||nextNativeEdgeBevelWeight!==nativeEdgeBevelWeight||nextNativeEdgeSharp!==nativeEdgeSharp||nextNativeEdgeSeam!==nativeEdgeSeam
    if(dragStart&&(next.busy||next.previewing||next.mode!==mode||next.display!==display||next.tool!==tool||
      next.sel.length!==dragStart.selection.length||!next.sel.every((v,i)=>v===dragStart.selection[i])||
      dragStart.objectScope&&(next.objectSelection?.active!==mesh?.name||next.objectSelection?.selected?.length!==1||
      next.objectSelection.selected[0]!==mesh?.name)))cancelTransformDrag()
    if(grab&&(next.busy||next.mode!==mode||next.display!==display||next.tool!==tool||
    grab.objectScope&&(next.previewing||next.objectSelection?.active!==mesh?.name||next.objectSelection?.selected?.length!==1||
    next.objectSelection.selected[0]!==mesh?.name)))endGrab(false);mode=next.mode;sel=next.sel;activeElement=Number.isInteger(next.activeElement)&&sel.includes(next.activeElement)?next.activeElement:null;tool=next.tool;selectBoxTool=!!next.selectBoxTool;selectCircleTool=!!next.selectCircleTool;selectLassoTool=!!next.selectLassoTool;if(!selectCircleTool&&!circle.isActive())paintCircleIndicator(null);wire=next.wire;nativeEdgeOverlay=nextNativeEdgeOverlay;nativeEdgeCrease=nextNativeEdgeCrease;nativeEdgeBevelWeight=nextNativeEdgeBevelWeight;nativeEdgeSharp=nextNativeEdgeSharp;nativeEdgeSeam=nextNativeEdgeSeam;shading=next.shading||'SOLID';materialType=next.materialType;previewing=!!next.previewing;faceOrientation=!!next.faceOrientation;faceCenterOn=!!next.faceCenterOn;faceNormalsOn=!!next.faceNormalsOn;vertexNormalsOn=!!next.vertexNormalsOn;splitNormalsOn=!!next.splitNormalsOn;edgeMeasureOn=!!next.edgeMeasureOn;faceAreaOn=!!next.faceAreaOn;edgeAngleOn=!!next.edgeAngleOn;faceAngleOn=!!next.faceAngleOn;elementIndexOn=!!next.elementIndexOn;edgeMeasureSpace=next.edgeMeasureSpace??'LOCAL';faceNormalLength=next.faceNormalLength??FACE_NORMAL_LENGTH_DEFAULT;mirror=next.mirror;objectSelection=next.objectSelection;forbiddenObjectPicks=next.forbiddenObjectPicks??new Set();busy=next.busy;display=next.display;xray=next.xray;operandWire=next.operandWire||'';cursorPoint=next.cursor?convert(next.cursor):null;grids.visible=next.grid;host.dataset.tool=tool;if(leftLoop)resetLoop();if(tool!=='box')clearBox();if(!moving){if(displayChanged||markerStyleChanged)draw();else choose()}}
  function project(type){
    const next=type==='ortho'?orthographic:perspective
    if(next===camera)return
    const back=camera.position.clone().sub(orbit.target).normalize(), up=camera.up.clone()
    gridView(next===perspective?'iso':viewKey)
    applyPose(next,back,up,apparentSpan())
  }
  function stepPan(code){
    if(sceneView||grab||moving||boxDrag||tool==='loop')return false
    const rect=canvas.getBoundingClientRect()
    const delta=numpadPanDelta(camera,orbit.target,code,rect.width,rect.height)
    if(!delta)return false
    camera.position.add(delta);orbit.target.add(delta)
    orbit.update();camera.updateMatrixWorld();frame()
    return true
  }
  function stepRoll(code){
    if(sceneView||grab||moving||boxDrag||tool==='loop')return false
    const up=numpadRolledUp(camera.quaternion,code)
    if(!up)return false
    viewKey='iso'
    camera.up.copy(up)
    orbit.update();camera.updateMatrixWorld();gizmo();frame()
    handlers.orbitStarted?.(camera.isOrthographicCamera?'ortho':'persp')
    return true
  }
  function stepOpposite(){
    if(sceneView||grab||moving||boxDrag||tool==='loop')return false
    const next=numpadOppositeView(viewKey,camera.quaternion)
    if(!next)return false
    viewKey=next.key;gridView(camera.isOrthographicCamera?viewKey:'iso')
    applyPose(camera,next.back,next.up,apparentSpan())
    handlers.orbitStarted?.(camera.isOrthographicCamera?'ortho':'persp',viewKey)
    return true
  }
  function alignActiveView(key){
    if(sceneView||grab||moving||boxDrag||tool==='loop'||display!=='object')return false
    const axes=axesAlignedToActive(mesh?.matrix,key)
    if(!axes)return false
    viewKey='iso';gridView(viewKey)
    applyPose(camera,axes.back,axes.up,apparentSpan())
    handlers.orbitStarted?.(camera.isOrthographicCamera?'ortho':'persp')
    return true
  }
  function stepOrbit(code,auto=true){
    const angle=Math.PI/12
    const sph=new T.Spherical().setFromVector3(camera.position.clone().sub(orbit.target))
    if(code==='Numpad4')sph.theta-=angle
    if(code==='Numpad6')sph.theta+=angle
    if(code==='Numpad8')sph.phi-=angle
    if(code==='Numpad2')sph.phi+=angle
    const scale=apparentSpan()
    sph.radius=1
    const back=new T.Vector3().setFromSpherical(sph.makeSafe())
    const up=Math.abs(back.y)>.9999?camera.up.clone():new T.Vector3(0,1,0)
    viewKey='iso';gridView(viewKey)
    applyPose(auto?perspective:camera,back,up,scale)
    handlers.orbitStarted?.(camera.isOrthographicCamera?'ortho':'persp')
  }
  function focus(all=false){
    if(!mesh?.vertices?.length)return
    const back=camera.position.clone().sub(orbit.target).normalize(),up=camera.up.clone()
    const currentlySelected=!all&&display==='edit'?idsOfSelection():[]
    const ids=currentlySelected.length?currentlySelected:mesh.vertices.map((_,i)=>i)
    box.makeEmpty()
    for(const i of ids)box.expandByPoint(convert(mesh.vertices[i]).applyMatrix4(g.matrixWorld))
    const extent=box.getSize(tmp).length()
    box.getCenter(orbit.target)
    applyPose(camera,back,up,Math.max(1.25,extent*1.3)/sizeRatio())
  }
  // Idle edit tools select elements until a valid handle exists.
  // Framing is view-only; an active native preview/drag remains protected.
  const canFrameActiveTool=()=>tool==='select'||['move','rotate','scale','extrude','inset','bevel'].includes(tool)&&display==='edit'&&!busy&&!handlers.linearActive?.()
  function frameMeshes(selection=null){
    if(sceneView||moving||grab||!canFrameActiveTool())return {blocked:'先结束相机取景或当前工具，再框入可见网格'}
    const ranges=[],ALL=new T.Box3()
    const includes=name=>!selection||selection.has(name)
    function addRange(range,matrix) {
      const corners=worldBoundsCorners(range,matrix)
      if(!corners.length)return
      ranges.push(corners)
      for(const corner of corners)ALL.expandByPoint(corner)
    }
    function fromGeometry(item){
      const geo=item?.geometry
      if(!geo?.attributes.position?.count)return
      if(!geo.boundingBox)geo.computeBoundingBox()
      item.updateWorldMatrix(true,false)
      addRange(geo.boundingBox,item.matrixWorld)
    }
    if(mesh?.vertices?.length&&!mesh.objectHidden&&includes(mesh.name)){
      if(solved?.visible)fromGeometry(solved)
      else if(display==='edit'&&hidden.v.size){
        const bounds=new T.Box3()
        g.updateWorldMatrix(true,false)
        mesh.vertices.forEach((v,i)=>{if(!hidden.v.has(i))bounds.expandByPoint(convert(v).applyMatrix4(g.matrixWorld))})
        addRange(bounds)
      }else fromGeometry(solid)
    }
    if(!localPose){
      for(const item of surroundings.children){
        if(!includes(item.userData.name??item.userData.operandName))continue
        if(item.visible&&(item.userData.operandSolid||
            item.userData.operandOutline&&item.userData.operandName===operandWire))fromGeometry(item)
      }
    }
    if(!ranges.length)return {blocked:selection?'未选中可见网格 · 未改变视角':'当前没有可见的网格可框入'}
    const center=ALL.getCenter(new T.Vector3())
    camera.updateMatrixWorld()
    const inv=camera.quaternion.clone().invert(), dims=renderer.getSize(new T.Vector2())
    const points=ranges.flatMap(corners=>corners.map(corner=>corner.clone().sub(center).applyQuaternion(inv).toArray()))
    const fit=fitProjectedExtents(points,{aspect:dims.x/dims.y,tanHalfY:Math.tan(perspective.fov*Math.PI/360),near:clipStart})
    if(!fit)return {blocked:'网格边界无效，未改变视角'}
    const ortho=camera.isOrthographicCamera
    if(points.some(p=>ortho?Math.abs(p[2])>=clipEnd/2:fit.distance-p[2]>=clipEnd))
      return {blocked:'网格超出当前视口裁剪范围，未改变视角'}
    const back=new T.Vector3(0,0,1).applyQuaternion(camera.quaternion)
    const up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion)
    orbit.target.copy(center)
    applyPose(camera,back,up,ortho?fit.orthoHeight/sizeRatio():fullSpan(lens,fit.distance))
    return {center:blender(center),count:ranges.length}
  }
  const frameAll=()=>frameMeshes()
  function frameSelected({allowObjectFallback=false}={}){
    if(sceneView||moving||grab||!canFrameActiveTool())return {blocked:'先结束相机取景或当前工具，再框入选区'}
    if(display==='edit'){
      const ids=idsOfSelection().filter(i=>!hidden.v.has(i))
      if(!ids.length){
        if(allowObjectFallback){focus(true);return null}
        return {blocked:'未选中网格元素 · 未改变视角'}
      }
      const bounds=new T.Box3()
      g.updateWorldMatrix(true,false)
      for(const i of ids)bounds.expandByPoint(convert(mesh.vertices[i]).applyMatrix4(g.matrixWorld))
      const center=bounds.getCenter(new T.Vector3())
      const recenter=preserveOrthoFrameScale(bounds.getSize(new T.Vector3()).toArray(),camera.isOrthographicCamera)
      if(recenter){
        camera.position.add(center.clone().sub(orbit.target))
        orbit.target.copy(center)
        orbit.update();camera.updateMatrixWorld();frame()
      }else focus()
      return {center:blender(center),count:ids.length,elements:true,recenter}
    }
    // Blender viewselected_exec uses visible selected bases in Object Mode.
    // This viewport currently frames displayed mesh geometry only.
    return frameMeshes(new Set(objectSelection.selected))
  }
  function localView(enabled){
    if(enabled){
      if(localPose||sceneView||!mesh?.vertices?.length||mesh.objectHidden||moving||grab)return false
      localPose={camera,position:camera.position.clone(),quaternion:camera.quaternion.clone(),up:camera.up.clone(),
        target:orbit.target.clone(),zoom:camera.zoom,lens,clipStart,clipEnd,longSpan,viewKey}
      surroundings.visible=false
      focus(true)
      return true
    }
    if(!localPose)return false
    const pose=localPose
    localPose=null;surroundings.visible=true
    camera=pose.camera;orbit.object=camera;tx.camera=camera
    lens=pose.lens;clipStart=pose.clipStart;clipEnd=pose.clipEnd;longSpan=pose.longSpan;viewKey=pose.viewKey
    camera.position.copy(pose.position);camera.up.copy(pose.up);camera.zoom=pose.zoom;orbit.target.copy(pose.target)
    gridView(viewKey);frustum();orbit.update();camera.quaternion.copy(pose.quaternion);camera.updateMatrixWorld()
    gizmo();choose()
    return true
  }
  function view(kind,fit=false){
    viewKey=kind;gridView(kind)
    let scale=apparentSpan()
    if(fit){
      box.makeEmpty()
      if(mesh?.vertices) for(const p of mesh.vertices)box.expandByPoint(convert(p).applyMatrix4(g.matrixWorld))
      if(box.isEmpty()){orbit.target.set(0,0,0);scale=5}
      else{const size=box.getSize(tmp);scale=Math.max(2.4,size.length()*1.30)/sizeRatio();box.getCenter(orbit.target)}
    }
    const {back,up}=presetAxes(kind)
    applyPose(kind==='iso'?perspective:orthographic,back,up,scale)
  }
  function moveSurfacePoint(id,v){
    textureViews.invalidate(solid)
    moveCornerVertex(geometry.attributes.position,geometry.userData.cornerVertexCopies,id,v.x,v.y,v.z)
    solidMaterial?.move(id,v.x,v.y,v.z)
  }
  function refreshMovedSurface(){
    // Native normals belong to the last saved positions. Use geometric
    // triangle normals during the gesture, then redraw on cancel/native save.
    if(!solid.material.flatShading){
      solid.material.flatShading=true
      solid.material.needsUpdate=true
    }
    geometry.attributes.position.needsUpdate=true
    solidMaterial?.positionsChanged()
    points.geometry.attributes.position.needsUpdate=true
  }
  orbit.addEventListener('change',()=>{if(proportionalViewContext)checkProportionalViewGuard();if(knife.isActive())knife.check();lasso?.check();gizmo();frame()})
  // The viewport renders on demand. Native axis hover changes the gizmo
  // highlight AND the drag plane; without a render that plane can remain
  // stale after an axis or camera switch.
  tx.addEventListener('change',()=>frame())
  tx.addEventListener('dragging-changed',({value})=>{moving=value;orbit.enabled=!value;frame()})
  tx.addEventListener('mouseDown',()=>{
    if(tx.object===objectToolAnchor&&display==='object'){
      const kind=tool,axis=tx.axis
      const scope=kind==='scale'?handlers.objectToolScaleScope?.():kind==='rotate'?handlers.objectToolRotateScope?.():handlers.objectToolMoveScope?.()
      const supported=kind==='scale'?['XYZ',...[...'XYZ'].filter(a=>Number.isInteger(mesh.objectScaleAxes?.[a]))]:
        kind==='rotate'?['X','Y','Z','E']:['X','Y','Z','XY','XZ','YZ','XYZ']
      if(!scope||!supported.includes(axis))return
      dragStart={objectScope:scope,kind,axis,position:objectToolAnchor.position.clone(),baseMatrix:g.matrix.clone(),
        selection:[...sel],mode,mesh,delta:[0,0,0],valid:true,angle:0,
        viewBack:kind==='rotate'?tx.eye.clone().normalize():null,start:kind!=='move'?{...lastMouse}:null,
        viewStamp:kind!=='move'?currentProportionalView():null,
        factor:1,scaleAxes:kind==='scale'?{...mesh.objectScaleAxes}:null,initialScale:kind==='scale'?[...mesh.scale]:null}
      return
    }
    if(tx.object===anchor)dragStart={position:anchor.position.clone(),selection:[...sel],mode,mesh}
  })
  function cancelTransformDrag(){
    if(!dragStart)return false
    const session=dragStart
    dragStart=null
    if(session.objectScope){g.matrix.copy(session.baseMatrix);g.updateMatrixWorld(true);axisGuide.hide()}
    // Three's public reset and pointerUp restore/terminate the modal
    // gesture. With the session retired, mouseUp cannot commit a delta.
    if(tx.dragging&&tx.object)tx.reset()
    tx.pointerUp(null)
    draw()
    if(session.kind==='rotate')handlers.objectRotateCanceled?.()
    else if(session.kind==='scale')handlers.objectScaleCanceled?.()
    else handlers.grabCanceled?.()
    return true
  }
  function previewObjectToolRotate(session){
    if(!sameProportionalViewStamp(session.viewStamp,currentProportionalView())){cancelTransformDrag();return}
    const axis=session.axis,direction=axis==='E'?session.viewBack:worldAxes[axis.toLowerCase()]
    const r=canvas.getBoundingClientRect(),pivot=session.position
    const handle=point=>{
      const ray=rayAt(point,r)
      return planeHandle(ray.origin.toArray(),ray.direction.toArray(),pivot.toArray(),direction.toArray())
    }
    let angle=signedPlaneAngle(direction.toArray(),handle(session.start),handle(lastMouse))
    // An edge-on world ring has no useful ray-plane intersection. Use
    // Three's constrained tangent drag angle only in that orientation.
    if(angle===null&&axis!=='E'&&Math.abs(direction.dot(session.viewBack))<.15)
      angle=T.MathUtils.radToDeg(tx.rotationAngle)
    session.valid=Number.isFinite(angle)&&Math.abs(angle)<=36000
    session.angle=session.valid?angle:0
    // The control's anchor is only a picker. Keep the rings in the world
    // basis while previewing the same world rotation Blender will execute.
    objectToolAnchor.quaternion.setFromRotationMatrix(convertMatrix)
    objectToolAnchor.updateMatrixWorld(true)
    g.matrix.copy(session.baseMatrix)
    if(session.valid)g.matrix.premultiply(new T.Matrix4().makeRotationAxis(direction,T.MathUtils.degToRad(angle)))
    g.matrix.setPosition(pivot);g.updateMatrixWorld(true)
    if(session.valid&&axis!=='E')guideConstraint({axis:axis.toLowerCase(),space:'GLOBAL',pivot})
    else axisGuide.hide()
    handlers.objectToolRotatePreview?.(axis,session.angle,session.valid)
    frame()
  }
  function previewObjectToolScale(session){
    if(!sameProportionalViewStamp(session.viewStamp,currentProportionalView())){cancelTransformDrag();return}
    const axis=session.axis==='XYZ'?null:session.axis,localIndex=axis?session.scaleAxes[axis]:null
    const aligned=!axis||Number.isInteger(localIndex)&&localIndex>=0&&localIndex<3
    const r=canvas.getBoundingClientRect(),p=screen(session.position,r),pivot=[p.x,p.y]
    const local=point=>[point.x-r.left,point.y-r.top]
    const pointer=local(lastMouse)
    let factor
    if(aligned&&axis){
      const q=screen(session.position.clone().add(worldAxes[axis.toLowerCase()]),r)
      factor=axisScaleProjection(pivot,[q.x-p.x,q.y-p.y],local(session.start),pointer)
    }else if(aligned){
      // A press at the exact center establishes its radial reference on
      // the first move out of the dead zone, just as keyboard S does.
      if(Math.hypot(local(session.start)[0]-p.x,local(session.start)[1]-p.y)<8&&
          Math.hypot(pointer[0]-p.x,pointer[1]-p.y)>=8)session.start={...lastMouse}
      factor=pointerTransform('scale',pivot,local(session.start),pointer)
    }
    session.valid=aligned&&Number.isFinite(factor)&&factor>=.0001&&factor<=1000&&session.initialScale.length===3&&
      session.initialScale.every((v,i)=>{const n=v*(!axis||i===localIndex?factor:1);return Number.isFinite(n)&&n>=1e-5&&n<=10000})
    session.factor=session.valid?factor:1
    const f=session.factor
    // The anchor only handles input; neither its TRS nor a rounded UI
    // field becomes the committed native factor. Keep the gizmo fixed.
    objectToolAnchor.scale.set(1,1,1)
    objectToolAnchor.updateMatrixWorld(true)
    g.matrix.copy(session.baseMatrix)
    if(session.valid)g.matrix.premultiply(new T.Matrix4().makeScale(!axis||axis==='X'?f:1,!axis||axis==='Z'?f:1,!axis||axis==='Y'?f:1))
    g.matrix.setPosition(session.position);g.updateMatrixWorld(true)
    if(session.valid&&axis)guideConstraint({axis:axis.toLowerCase(),space:'GLOBAL',pivot:session.position})
    else axisGuide.hide()
    handlers.objectToolScalePreview?.(session.axis,f,session.valid)
    frame()
  }
  tx.addEventListener('objectChange',()=>{
    if(!dragStart||!geometry)return
    if(dragStart.objectScope){
      const session=dragStart
      if(session.kind==='rotate'){previewObjectToolRotate(session);return}
      if(session.kind==='scale'){previewObjectToolScale(session);return}
      // TransformControls constrains the scene-root anchor in Blender's
      // basis. Remove only the inactive channels of that explicit gizmo
      // constraint (including floating-point residue after conversion).
      const delta=blender(objectToolAnchor.position.clone().sub(session.position))
        .map((v,i)=>session.axis.includes('XYZ'[i])?v:0)
      const target=session.position.clone().add(convert(delta))
      session.valid=delta.every(v=>Number.isFinite(v)&&Math.abs(v)<=10000)&&
        blender(target).every(v=>Number.isFinite(v)&&Math.abs(v)<=10000)
      session.delta=delta
      g.matrix.copy(session.baseMatrix)
      if(session.valid)g.matrix.setPosition(target)
      g.updateMatrixWorld(true)
      if(session.valid&&session.axis.length===1)
        guideConstraint({axis:session.axis.toLowerCase(),space:'GLOBAL',pivot:session.position})
      else axisGuide.hide()
      handlers.objectToolMovePreview?.(session.axis==='XYZ'?null:session.axis,delta,session.valid)
      frame();return
    }
    const d=anchor.position.clone().sub(dragStart.position)
    const affected=new Set(idsOfSelection())
    for(const i of affected){
      const v=translated(i,d)
      moveSurfacePoint(i,v)
      points.geometry.attributes.position.setXYZ(i,v.x,v.y,v.z)
    }
    refreshMovedSurface()
    const l=lines.geometry.attributes.position
    visibleEdges.forEach((e,k)=>e.forEach((id,j)=>{if(affected.has(id)){const v=translated(id,d);l.setXYZ(k*2+j,v.x,v.y,v.z)}}))
    l.needsUpdate=true
    nativeMarkerLayer?.move(affected,id=>translated(id,d))
    if(selected)selected.visible=false
    if(evaluated)evaluated.visible=false
    frame()
  })
  tx.addEventListener('mouseUp',()=>{
    if(!dragStart)return
    const session=dragStart
    dragStart=null
    if(session.objectScope){
      g.matrix.copy(session.baseMatrix);g.updateMatrixWorld(true);axisGuide.hide();draw()
      if(session.kind==='rotate'){
        if(session.valid&&session.mesh===mesh&&display==='object'&&tool==='rotate'&&
          sameProportionalViewStamp(session.viewStamp,currentProportionalView())&&Math.abs(session.angle%360)>1e-7)
          handlers.objectRotateCommit?.(session.objectScope,{axis:session.axis==='E'?'VIEW':session.axis,
            angle:session.angle,view:session.axis==='E'?blender(session.viewBack):null})
        else handlers.objectRotateCanceled?.()
        return
      }
      if(session.kind==='scale'){
        if(session.valid&&session.mesh===mesh&&display==='object'&&tool==='scale'&&
          sameProportionalViewStamp(session.viewStamp,currentProportionalView())&&Math.abs(session.factor-1)>1e-7)
          handlers.objectScaleCommit?.(session.objectScope,{axis:session.axis==='XYZ'?'UNIFORM':session.axis,factor:session.factor})
        else handlers.objectScaleCanceled?.()
        return
      }
      if(session.valid&&session.mesh===mesh&&display==='object'&&tool==='move'&&
         session.delta.some(v=>Math.abs(v)>1e-7))
        handlers.objectGrabCommit?.(session.objectScope,session.delta,session.axis.length===1?session.axis:null)
      else handlers.grabCanceled?.()
      return
    }
    const d=anchor.position.clone().sub(session.position)
    draw()
    if(session.mesh===mesh&&session.mode===mode&&display==='edit'&&tool==='move'&&
       session.selection.length===sel.length&&session.selection.every((v,i)=>v===sel[i])&&
       d.lengthSq()>1e-12) handlers.move(blender(d))
  })
  const screen=(w,r)=>{const p=w.clone().project(camera);return new T.Vector3((p.x+1)*r.width/2,(1-p.y)*r.height/2,p.z)}
  function insetProjection(bevel=false){
    const ids=idsOfSelection(),r=canvas.getBoundingClientRect()
    if(bevel?(mode!=='e'||sel.length!==1||ids.length!==2):(mode!=='f'||sel.length<1||sel.length>32||!ids.length))return null
    if(!mesh?.vertices||r.width<=0||r.height<=0)return null
    const world=new T.Vector3()
    for(const id of ids)world.add(convert(mesh.vertices[id]))
    g.updateWorldMatrix(true,false);camera.updateMatrixWorld()
    world.multiplyScalar(1/ids.length).applyMatrix4(g.matrixWorld)
    const projected=screen(world,r)
    if(!projected.toArray().every(Number.isFinite)||Math.abs(projected.z)>1)return null
    const center=[projected.x,projected.y]
    const right=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion)
    const q=screen(world.clone().add(right),r)
    return {center,worldPerPixel:1/Math.abs(q.x-projected.x),objectScale:mesh.matrix?insetScale(mesh.matrix):1,r}
  }
  function insetBasis(bevel=false){
    if(!lastMouse||bevel&&(!canvas.matches(':hover')||lastMouse.kind!=='mouse'))return null
    const p=insetProjection(bevel)
    if(!p)return null
    const start=[lastMouse.x-p.r.left,lastMouse.y-p.r.top]
    if(start[0]<0||start[1]<0||start[0]>p.r.width||start[1]>p.r.height||
        !bevel&&Math.hypot(start[0]-p.center[0],start[1]-p.center[1])<4)return null
    return (bevel?bevelPointer:insetPointer)({...p,start})
  }
  // Read-only admission for the narrow single-face native inset contract.
  // No new offset or topology is generated here: preview_inset is authoritative.
  function insetHandleBasis(){
    if(display!=='edit'||tool!=='inset'||sceneView||busy||grab||moving||handlers.linearActive?.())return null
    const scope=handlers.insetToolScope?.(),face=scope&&mesh?.faces?.[sel[0]]
    if(!face||face.length<3||face.length>128)return null
    const v=face.map(i=>convert(mesh.vertices[i])),a=v[0],normal=new T.Vector3()
    for(let i=1;i+1<v.length;i++)normal.add(new T.Vector3().crossVectors(v[i].clone().sub(a),v[i+1].clone().sub(a)))
    const extent=Math.max(...v.map(p=>p.distanceTo(a))),tol=Math.max(1e-7,extent*2e-6)
    if(normal.lengthSq()<1e-16||!Number.isFinite(extent))return null
    normal.normalize()
    if(v.some(p=>Math.abs(p.clone().sub(a).dot(normal))>tol))return null
    for(let i=0;i<v.length;i++){
      const j=(i+1)%v.length,edge=v[j].clone().sub(v[i])
      if(edge.length()<=tol)return null
      const inward=new T.Vector3().crossVectors(normal,edge.normalize())
      if(v.some((p,k)=>k!==i&&k!==j&&p.clone().sub(v[i]).dot(inward)<=tol))return null
      if(hidden.e.size&&mesh.edges.some((e,k)=>hidden.e.has(k)&&e.includes(face[i])&&e.includes(face[j])))return null
    }
    const p=insetProjection(false),radius=56
    if(!p||!Number.isFinite(p.worldPerPixel)||p.worldPerPixel<=0||!Number.isFinite(p.objectScale)||p.objectScale<=0)return null
    const [x,y]=p.center,margin=radius+10
    if(x<margin||x>p.r.width-margin||y<margin||y>p.r.height-margin)return null
    // Avoid a ring over an edge-on or off-clip face: the radius mapping
    // still exists mathematically but the user cannot judge the result.
    const projected=v.map(q=>screen(q.clone().applyMatrix4(g.matrixWorld),p.r))
    if(projected.some(q=>!q.toArray().every(Number.isFinite)||Math.abs(q.z)>1))return null
    const area=Math.abs(projected.reduce((sum,q,i)=>{const t=projected[(i+1)%projected.length];return sum+q.x*t.y-q.y*t.x},0))*.5
    if(area<32)return null
    return {...p,radius,scope}
  }
  // Read-only scope admission for the existing native single-edge bevel.
  // Native edgeFaceCounts/nonManifoldEdges have already certified closure
  // and contiguous winding. Check the bounded convex component before
  // presenting an actionable handle; all width-dependent checks and every
  // new vertex/edge/face remain exclusively the native preview/commit.
  function bevelHandleBasis(){
    if(display!=='edit'||tool!=='bevel'||sceneView||busy||grab||moving||handlers.linearActive?.())return null
    const scope=handlers.bevelToolScope?.(),edge=scope&&mesh?.edges?.[sel[0]]
    if(!edge||edge.length!==2)return null
    const verts=mesh.vertices.map(convert),faces=mesh.faces,normals=[],owners=new Map()
    const a=verts[edge[0]],b=verts[edge[1]],extent=Math.max(...verts.map(v=>v.distanceTo(a)))
    const tol=Math.max(1e-7,extent*2e-6),tolerance=tol*4
    if(!Number.isFinite(extent)||a.distanceTo(b)<=tol)return null
    const key=(i,j)=>i<j?i+':'+j:j+':'+i
    const used=new Set()
    for(let fi=0;fi<faces.length;fi++){
      const ids=faces[fi]
      if(ids.length<3||new Set(ids).size!==ids.length)return null
      const v=ids.map(i=>verts[i]),p=v[0],n=new T.Vector3()
      for(let i=1;i+1<v.length;i++)n.add(new T.Vector3().crossVectors(v[i].clone().sub(p),v[i+1].clone().sub(p)))
      if(n.lengthSq()<=tol**4*4)return null
      n.normalize();normals.push(n)
      if(v.some(q=>Math.abs(q.clone().sub(p).dot(n))>tolerance)||
          verts.some(q=>q.clone().sub(p).dot(n)>tolerance))return null
      for(let i=0;i<v.length;i++){
        used.add(ids[i])
        const j=(i+1)%v.length,d=v[j].clone().sub(v[i])
        if(d.length()<=tol)return null
        const inward=new T.Vector3().crossVectors(n,d.normalize())
        if(v.some((q,k)=>k!==i&&k!==j&&q.clone().sub(v[i]).dot(inward)<=tol))return null
        const e=key(ids[i],ids[j]),group=owners.get(e)||[]
        group.push(fi);owners.set(e,group)
      }
    }
    if(used.size!==verts.length||owners.size!==mesh.edges.length||[...owners.values()].some(v=>v.length!==2))return null
    // Native bevel rejects separate closed islands even if both are convex.
    const links=faces.map(()=>[])
    for(const [i,j] of owners.values()){links[i].push(j);links[j].push(i)}
    const seen=new Set([0]),stack=[0]
    while(stack.length)for(const i of links[stack.pop()])if(!seen.has(i)){seen.add(i);stack.push(i)}
    if(seen.size!==faces.length)return null
    const incident=owners.get(key(...edge))
    if(!incident)return null
    const dot=normals[incident[0]].dot(normals[incident[1]])
    if(dot<=-.9999||dot>=.9999)return null
    const p=insetProjection(true),radius=56
    if(!p||!Number.isFinite(p.worldPerPixel)||p.worldPerPixel<=0||!Number.isFinite(p.objectScale)||p.objectScale<=0)return null
    const [x,y]=p.center,margin=radius+10
    if(x<margin||x>p.r.width-margin||y<margin||y>p.r.height-margin)return null
    const ends=[a,b].map(q=>screen(q.clone().applyMatrix4(g.matrixWorld),p.r))
    if(ends.some(q=>!q.toArray().every(Number.isFinite)||Math.abs(q.z)>1)||
       Math.hypot(ends[1].x-ends[0].x,ends[1].y-ends[0].y)<4)return null
    return {...p,radius,scope}
  }
  function paintInsetHandle(){
    const bevel=tool==='bevel',p=bevel?bevelHandleBasis():insetHandleBasis()
    insetHandle.classList.toggle('inset-tool-handle',!bevel);insetHandle.classList.toggle('bevel-tool-handle',bevel)
    insetHandle.style.display=p?'block':'none'
    if(!p)return
    const [x,y]=p.center,r=p.radius
    insetHandle.setAttribute('viewBox',`0 0 ${p.r.width} ${p.r.height}`)
    insetCircle.setAttribute('cx',String(x));insetCircle.setAttribute('cy',String(y))
    insetCircle.setAttribute('r',String(r))
    insetArrows.setAttribute('d',bevel?
      `M${x-5} ${y-r+8}l5-6 5 6M${x-5} ${y+r-8}l5 6 5-6M${x-r+8} ${y-5}l-6 5 6 5M${x+r-8} ${y-5}l6 5-6 5`:
      `M${x-5} ${y-r+2}l5 6 5-6M${x-5} ${y+r-2}l5-6 5 6M${x-r+2} ${y-5}l6 5-6 5M${x+r-2} ${y-5}l-6 5 6 5`)
  }
  function linearPointerBasis(worldPivot=null,space='GLOBAL'){
    const ids=idsOfSelection()
    if(!ids.length||!mesh?.vertices)return null
    const r=renderer.domElement.getBoundingClientRect(), world=new T.Vector3()
    g.updateWorldMatrix(true,false)
    camera.updateMatrixWorld()
    if(worldPivot)world.copy(convert(worldPivot))
    else{
      for(const id of ids)world.add(convert(mesh.vertices[id]))
      world.multiplyScalar(1/ids.length).applyMatrix4(g.matrixWorld)
    }
    const p=screen(world,r)
    if(!p.toArray().every(Number.isFinite)||p.z < -1||p.z > 1||p.x<0||p.x>r.width||p.y<0||p.y>r.height)return null
    const pivot=[p.x,p.y]
    // Project a short world-space segment at the selected pivot. Looking down an
    // orthographic constraint axis yields a zero-length screen vector.
    const depth=-world.clone().applyMatrix4(camera.matrixWorldInverse).z
    const span=camera.isPerspectiveCamera?fullSpan(lens,depth):apparentSpan()
    const useAxes=Object.entries(worldAxes).map(([axis,d])=>
      [axis,space==='LOCAL'?localAxisDirection(g.matrixWorld,d):d])
    const axes=Object.fromEntries(useAxes.map(([axis,d])=>{
      if(!d)return [axis.toUpperCase(),null]
      const q=screen(world.clone().addScaledVector(d,span*.05),r)
      const delta=[q.x-p.x,q.y-p.y]
      return [axis.toUpperCase(),Math.hypot(...delta)>=2&&delta.every(Number.isFinite)?delta:null]
    }))
    const start=lastMouse?[lastMouse.x-r.left,lastMouse.y-r.top]:null
    const frozen=camera.clone(), center=world.toArray()
    const caster=new T.Raycaster(), ndc=new T.Vector2()
    const radius=Math.max(1e-8,span*.0001)
    const rayHandle=(point,n)=>{
      ndc.set(2*point[0]/r.width-1,1-2*point[1]/r.height)
      caster.setFromCamera(ndc,frozen)
      return planeHandle(caster.ray.origin.toArray(),caster.ray.direction.toArray(),center,n)
    }
    const rotations=Object.fromEntries(useAxes.map(([axis,d])=>{
      if(!d)return [axis.toUpperCase(),null]
      const n=d.toArray()
      const gesture=(from,to)=>{
        if(Math.min(Math.hypot(from[0]-p.x,from[1]-p.y),Math.hypot(to[0]-p.x,to[1]-p.y))<8)return null
        return signedPlaneAngle(n,rayHandle(from,n),rayHandle(to,n),radius)
      }
      return [axis.toUpperCase(),rayHandle(pivot,n)?gesture:null]
    }))
    return {pivot,axes,rotations,start:start&&start[0]>=0&&start[0]<=r.width&&start[1]>=0&&start[1]<=r.height&&
      Math.hypot(start[0]-p.x,start[1]-p.y)>=8?start:null}
  }
  function duplicatePlacementBasis(objectMode=false){
    if(lastMouse?.kind!=='mouse'||!canvas.matches(':hover')||sceneView||display!==(objectMode?'object':'edit')||moving||!mesh||mesh.objectHidden)return null
    const ids=objectMode?[]:idsOfSelection()
    if(!objectMode&&!ids.length)return null
    const r=canvas.getBoundingClientRect(),anchor=[lastMouse.x-r.left,lastMouse.y-r.top]
    if(!r.width||!r.height||anchor.some((x,i)=>x<0||x>(i?r.height:r.width)))return null
    g.updateWorldMatrix(true,false)
    camera.updateMatrixWorld()
    const pivot=new T.Vector3()
    if(objectMode)pivot.setFromMatrixPosition(g.matrixWorld)
    else{
      for(const id of ids)pivot.add(convert(mesh.vertices[id]))
      pivot.multiplyScalar(1/ids.length).applyMatrix4(g.matrixWorld)
    }
    const frozen=camera.clone()
    const plane=new T.Plane().setFromNormalAndCoplanarPoint(frozen.getWorldDirection(new T.Vector3()),pivot)
    const ray=new T.Raycaster(),ndc=new T.Vector2(),hit=new T.Vector3()
    const rayOnPlane=([x,y])=>{
      ndc.set(2*x/r.width-1,1-2*y/r.height)
      ray.setFromCamera(ndc,frozen)
      return ray.ray.intersectPlane(plane,hit)?blender(hit):null
    }
    const project=v=>{
      const clip=new T.Vector4(v.x,v.y,v.z,1).applyMatrix4(frozen.matrixWorldInverse).applyMatrix4(frozen.projectionMatrix)
      return clip.toArray().every(Number.isFinite)&&clip.w>0&&Math.abs(clip.z)<clip.w?
        {xy:[(1+clip.x/clip.w)*r.width/2,(1-clip.y/clip.w)*r.height/2],w:clip.w}:null
    }
    const origin=project(pivot)
    if(!origin)return null
    const probeDistance=Math.max(.01,apparentSpan()*.15)
    const axisTips=Object.fromEntries(Object.entries(worldAxes).map(([axis,n])=>
      [axis.toUpperCase(),project(pivot.clone().addScaledVector(n,probeDistance))]))
    const drag=duplicateDrag({anchor,rayOnPlane,origin,axisTips,probeDistance})
    return drag?{anchor,drag}:null
  }
  function extrusionProjection(strict=false){
    if(sceneView||mode!=='f'||sel.length!==1||moving)return null
    const face=mesh?.faces?.[sel[0]]
    if(!face||face.length<3||face.some(i=>!mesh.vertices[i]))return null
    const r=canvas.getBoundingClientRect()
    const verts=face.map(i=>convert(mesh.vertices[i]))
    const a=verts[0],n=new T.Vector3(), crossed=new T.Vector3()
    const center=verts.reduce((sum,v)=>sum.add(v),new T.Vector3()).multiplyScalar(1/verts.length)
    for(let i=1;i+1<verts.length;i++){
      crossed.crossVectors(verts[i].clone().sub(a),verts[i+1].clone().sub(a))
      n.add(crossed)
    }
    g.updateWorldMatrix(true,false)
    camera.updateMatrixWorld()
    if(n.lengthSq()<1e-16||g.matrixWorld.determinant()<=1e-12)return null
    if(strict){
      // Keep the new handle limited to a nondegenerate planar face. Its
      // geometric normal agrees with the backend face normal in this scope.
      const unit=n.clone().normalize(),extent=Math.max(...verts.map(v=>v.distanceTo(a)))
      if(!Number.isFinite(extent)||verts.some((v,i)=>v.distanceTo(verts[(i+1)%verts.length])<=1e-7||
          Math.abs(v.clone().sub(a).dot(unit))>Math.max(1e-7,extent*2e-6)))return null
    }
    n.applyNormalMatrix(new T.Matrix3().getNormalMatrix(g.matrixWorld))
    center.applyMatrix4(g.matrixWorld)
    const clipPoint=v=>{
      const clip=new T.Vector4(v.x,v.y,v.z,1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix)
      if(!clip.toArray().every(Number.isFinite)||clip.w<=0||Math.abs(clip.z)>=clip.w)return null
      return {xy:[(1+clip.x/clip.w)*r.width/2,(1-clip.y/clip.w)*r.height/2],w:clip.w}
    }
    const distance=Math.max(.01,apparentSpan()*.15)
    return {origin:clipPoint(center),tip:clipPoint(center.clone().addScaledVector(n,distance)),distance,r}
  }
  function extrusionBasis(){
    if(lastMouse?.kind!=='mouse'||!canvas.matches(':hover'))return null
    const p=extrusionProjection()
    if(!p)return null
    const anchor=[lastMouse.x-p.r.left,lastMouse.y-p.r.top]
    if(anchor.some((x,i)=>x<0||x>(i?p.r.height:p.r.width)))return null
    return extrusionDrag(p.origin,p.tip,anchor,p.distance)
  }
  function extrudeHandleBasis(){
    if(display!=='edit'||tool!=='extrude'||sceneView||busy||grab||moving||handlers.linearActive?.())return null
    const scope=handlers.extrudeToolScope?.(),p=scope&&extrusionProjection(true)
    if(!p?.origin||!p.tip)return null
    const [x,y]=p.origin.xy,dx=p.tip.xy[0]-x,dy=p.tip.xy[1]-y,length=Math.hypot(dx,dy)
    // A view along the normal cannot produce a signed normal distance.
    // Don't put an actionable handle on a degenerate projection.
    if(!Number.isFinite(length)||length<4)return null
    const handle=[x+dx/length*64,y+dy/length*64]
    const inside=([px,py],margin)=>px>=margin&&py>=margin&&px<=p.r.width-margin&&py<=p.r.height-margin
    if(!inside(p.origin.xy,0)||!inside(handle,15))return null
    return {...p,scope,handle}
  }
  function paintExtrudeHandle(){
    const p=extrudeHandleBasis()
    extrudeHandle.style.display=p?'block':'none'
    if(!p)return
    const [x,y]=p.origin.xy,[hx,hy]=p.handle
    extrudeHandle.setAttribute('viewBox',`0 0 ${p.r.width} ${p.r.height}`)
    for(const [key,value] of Object.entries({x1:x,y1:y,x2:hx,y2:hy}))extrudeGuide.setAttribute(key,String(value))
    extrudeCircle.setAttribute('cx',String(hx));extrudeCircle.setAttribute('cy',String(hy))
    extrudePlus.setAttribute('d',`M${hx-6} ${hy}h12M${hx} ${hy-6}v12`)
  }
  function vertexSlideBasis(start,tips){
    if(lastMouse?.kind!=='mouse'||sceneView||!mesh?.vertices?.[start]||!tips.length)return null
    const r=canvas.getBoundingClientRect(),anchor=[lastMouse.x-r.left,lastMouse.y-r.top]
    if(anchor.some((n,i)=>n<0||n>(i?r.height:r.width)))return null
    g.updateWorldMatrix(true,false)
    camera.updateMatrixWorld()
    const projectVertex=id=>{
      if(!mesh.vertices[id])return null
      const world=convert(mesh.vertices[id]).applyMatrix4(g.matrixWorld)
      const pc=new T.Vector4(world.x,world.y,world.z,1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix)
      if(!pc.toArray().every(Number.isFinite)||pc.w<=0||Math.abs(pc.z)>pc.w)return null
      return {id,w:pc.w,xy:[(1+pc.x/pc.w)*r.width/2,(1-pc.y/pc.w)*r.height/2]}
    }
    const origin=projectVertex(start)
    if(!origin||origin.xy.some((n,i)=>n<0||n>(i?r.height:r.width)))return null
    const rails=tips.map(projectVertex).filter(x=>x&&Math.hypot(x.xy[0]-origin.xy[0],x.xy[1]-origin.xy[1])>=4)
    return rails.length?{origin,anchor,rails}:null
  }
  function localPoint(e){
    const r=canvas.getBoundingClientRect()
    return [e.clientX-r.left,e.clientY-r.top]
  }
  let loopCount=1,loopWheel=bevelWheelSteps(),indexedRing=null,loopProjection=null
  function projectLoopPoints(r){
    const cached=loopProjection
    if(cached?.points===mesh.vertices&&cached.width===r.width&&cached.height===r.height&&
       cached.camera.equals(camera.matrixWorldInverse)&&cached.lens.equals(camera.projectionMatrix)&&cached.object.equals(g.matrixWorld))
      return cached.screen
    const screenPoints=mesh.vertices.map(p=>screen(convert(p).applyMatrix4(g.matrixWorld),r))
    loopProjection={points:mesh.vertices,width:r.width,height:r.height,camera:camera.matrixWorldInverse.clone(),
      lens:camera.projectionMatrix.clone(),object:g.matrixWorld.clone(),screen:screenPoints,
      edgeBins:mesh.edges.length>=256?buildEdgePickIndex(screenPoints,mesh.edges,r.width,r.height):null}
    return screenPoints
  }
  function drawRing(factor=.5){
    if(loopLine){meshGroup.remove(loopLine);loopLine.geometry.dispose();loopLine.material.dispose();loopLine=null}
    if(loopRoute){
      const ps=cutFractions(loopCount,factor).flatMap(t=>loopRoute.segments.flatMap(seg=>seg.flatMap(i=>{
        const [a,b]=loopRoute.byEdge.get(i)
        return convert(mesh.vertices[a]).lerp(convert(mesh.vertices[b]),t).toArray()
      })))
      loopLine=new T.LineSegments(geo(ps),new T.LineBasicMaterial({color:0xf5f14d,depthWrite:false}))
      loopLine.renderOrder=4;meshGroup.add(loopLine)
    }
    frame()
  }
  function ringPreview(index,force=false){
    if(!force&&index===loopIndex)return
    loopIndex=index
    if(index!==null&&!indexedRing)indexedRing=buildEdgeRingIndex(mesh)
    loopRoute=index===null?null:edgeRingFromIndex(indexedRing,index,loopCount)
    drawRing()
  }
  function resetLoop(){
    loopSlide=null;loopRoute=null;loopIndex=null;loopWheel=bevelWheelSteps()
    if(loopCount!==1){loopCount=1;handlers.cutCount?.(1)}
    drawRing()
  }
  function changeLoopCuts(value,absolute=false){
    if(tool!=='loop'||sceneView||busy||moving||display!=='edit')return false
    if(loopSlide)return true
    const next=Math.max(1,Math.min(4,absolute?value:loopCount+value))
    if(next!==loopCount){
      loopCount=next
      handlers.cutCount?.(loopCount)
      ringPreview(loopIndex,true)
    }
    return true
  }
  function rayAt(mouse,r){
    const v=new T.Vector2(2*(mouse.x-r.left)/r.width-1,1-2*(mouse.y-r.top)/r.height)
    const ray=new T.Raycaster()
    camera.updateMatrixWorld()
    ray.setFromCamera(v,camera)
    return ray.ray
  }
  const worldAxes={x:new T.Vector3(1,0,0),y:new T.Vector3(0,0,-1),z:new T.Vector3(0,1,0)}
  function beginGrab(proportional=null){
    if(proportional&&!checkProportionalViewGuard())return false
    if(busy||moving||display!=='edit'||!mesh?.editable||mesh.objectHidden||!geometry||Math.abs(g.matrixWorld.determinant())<1e-10)return false
    const ids=idsOfSelection()
    if(!ids.length)return false
    const r=renderer.domElement.getBoundingClientRect()
    const p=lastMouse&&lastMouse.x>=r.left&&lastMouse.x<=r.right&&lastMouse.y>=r.top&&lastMouse.y<=r.bottom
      ?lastMouse:{x:r.left+r.width/2,y:r.top+r.height/2}
    const pivot=new T.Vector3()
    for(const id of ids)pivot.add(convert(mesh.vertices[id]))
    pivot.multiplyScalar(1/ids.length).applyMatrix4(g.matrixWorld)
    const plane=new T.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new T.Vector3()),pivot)
    grab={ids:new Set(ids),p0:{...p},pointer:{...p},pivot,plane,axis:null,space:'GLOBAL',digits:'',shift:false,delta:new T.Vector3(),proportional,affected:new Set()}
    ctxGrab()
    return true
  }
  // Object G/R/S share the existing pointer/modal loop without deforming the
  // mesh. Restore the temporary group matrix before committing to Blender.
  function beginObjectGrab(scope,kind='move'){
    if(!scope||grab||sceneView||busy||moving||display!=='object'||previewing||
       !mesh?.editable||mesh.objectHidden||!geometry||!['move','rotate','scale'].includes(kind)||
       (kind==='scale'?mesh.objectScaleBlock:kind==='rotate'?mesh.objectRotateBlock:mesh.objectGrabBlock)!==null||
       objectSelection.active!==mesh.name||objectSelection.selected.length!==1||
       objectSelection.selected[0]!==mesh.name)return false
    const r=canvas.getBoundingClientRect()
    if(!r.width||!r.height)return false
    const p=lastMouse&&lastMouse.x>=r.left&&lastMouse.x<=r.right&&lastMouse.y>=r.top&&lastMouse.y<=r.bottom
      ?lastMouse:{x:r.left+r.width/2,y:r.top+r.height/2}
    g.updateMatrixWorld(true)
    const pivot=new T.Vector3().setFromMatrixPosition(g.matrixWorld)
    const plane=new T.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new T.Vector3()),pivot)
    tx.detach()
    grab={objectScope:scope,objectKind:kind,baseMatrix:g.matrix.clone(),p0:{...p},pointer:{...p},pivot,plane,
      axis:null,space:'GLOBAL',digits:'',shift:false,delta:new T.Vector3(),valid:true,
      angle:0,viewBack:camera.getWorldDirection(new T.Vector3()).negate().normalize(),
      factor:1,scaleAxes:{...mesh.objectScaleAxes},initialScale:[...(mesh.scale||[])]}
    ctxGrab()
    return true
  }
  function objectRotatePreview(job,r){
    const direction=job.axis?worldAxes[job.axis]:job.viewBack
    let angle
    if(job.digits!=='')angle=Number(job.digits)
    else{
      const p=screen(job.pivot,r),cx=r.left+p.x,cy=r.top+p.y
      const radius=point=>Math.hypot(point.x-cx,point.y-cy)
      if(radius(job.p0)<8&&radius(job.pointer)>=8)job.p0={...job.pointer}
      if(radius(job.p0)>=8&&radius(job.pointer)>=8){
        const handle=point=>{
          const ray=rayAt(point,r)
          return planeHandle(ray.origin.toArray(),ray.direction.toArray(),job.pivot.toArray(),direction.toArray())
        }
        angle=signedPlaneAngle(direction.toArray(),handle(job.p0),handle(job.pointer))
        if(angle!==null&&job.shift)angle*=.1
      }
    }
    job.valid=Number.isFinite(angle)&&Math.abs(angle)<=36000
    job.angle=job.valid?angle:0
    g.matrix.copy(job.baseMatrix)
    if(job.valid)g.matrix.premultiply(new T.Matrix4().makeRotationAxis(direction,job.angle*Math.PI/180))
    g.matrix.setPosition(job.pivot)
    g.updateMatrixWorld(true)
    handlers.objectRotatePreview?.(job.axis,job.angle,job.valid)
    frame()
  }
  function objectScalePreview(job,r){
    const axis=job.axis?.toUpperCase(),localIndex=axis?job.scaleAxes[axis]:null
    const aligned=!axis||Number.isInteger(localIndex)&&localIndex>=0&&localIndex<3
    const p=screen(job.pivot,r),pivot=[p.x,p.y]
    const local=point=>[point.x-r.left,point.y-r.top]
    let factor
    if(job.digits!=='')factor=Number(job.digits)
    else if(aligned){
      const start=local(job.p0),pointer=local(job.pointer)
      if(axis){
        const q=screen(job.pivot.clone().add(worldAxes[job.axis]),r)
        const projected=[q.x-p.x,q.y-p.y],length=Math.hypot(...projected)
        if(length>=2){
          const along=v=>((v[0]-p.x)*projected[0]+(v[1]-p.y)*projected[1])/length
          if(Math.abs(along(start))<8&&Math.abs(along(pointer))>=8)job.p0={...job.pointer}
          factor=axisScaleProjection(pivot,projected,local(job.p0),pointer)
        }
      }else{
        if(Math.hypot(start[0]-p.x,start[1]-p.y)<8&&Math.hypot(pointer[0]-p.x,pointer[1]-p.y)>=8)job.p0={...job.pointer}
        factor=pointerTransform('scale',pivot,local(job.p0),pointer)
      }
      if(Number.isFinite(factor)&&job.shift)factor=1+(factor-1)*.1
    }
    const inRange=Number.isFinite(factor)&&factor>=.0001&&factor<=1000&&job.initialScale.length===3&&
      job.initialScale.every((v,i)=>{const n=v*(!axis||i===localIndex?factor:1);return Number.isFinite(n)&&n>=1e-5&&n<=10000})
    job.valid=aligned&&inRange
    job.factor=job.valid?factor:1
    const f=job.factor
    g.matrix.copy(job.baseMatrix)
    // Three uses Blender X -> X, Y -> -Z, Z -> Y. World-axis
    // scaling is a diagonal product only on the permitted TRS scopes.
    if(job.valid)g.matrix.premultiply(new T.Matrix4().makeScale(!axis||axis==='X'?f:1,!axis||axis==='Z'?f:1,!axis||axis==='Y'?f:1))
    g.matrix.setPosition(job.pivot);g.updateMatrixWorld(true)
    handlers.objectScalePreview?.(axis,f,job.valid,!aligned?'世界轴与局部轴不对齐；请解除轴约束，避免剪切误差':
      '移动鼠标离开原点或输入正倍数（0.0001–1000）；不支持零/负缩放')
    frame()
  }
  function guideConstraint(job){
    const basis=job.axis?worldAxes[job.axis]:null
    const direction=basis&&job.space==='LOCAL'?localAxisDirection(g.matrixWorld,basis):basis
    const scaleAllowed=job.objectKind!=='scale'||!job.axis||Number.isInteger(job.scaleAxes[job.axis.toUpperCase()])
    if(!direction||!scaleAllowed){axisGuide.hide();return}
    const extent=Math.min(1e7,Math.max(1,20*apparentSpan(),2*clipEnd,4*camera.position.distanceTo(job.pivot)))
    axisGuide.show(job.axis,job.pivot,direction,extent)
  }
  function ctxGrab(){
    if(!grab||grab.proportional&&!checkProportionalViewGuard()){
      if(axisGuide.hide())frame()
      return
    }
    const r=renderer.domElement.getBoundingClientRect(), g1=grab
    guideConstraint(g1)
    if(g1.objectKind==='rotate'){objectRotatePreview(g1,r);return}
    if(g1.objectKind==='scale'){objectScalePreview(g1,r);return}
    const w=new T.Vector3()
    const basis=g1.axis?worldAxes[g1.axis]:null
    const axis=basis&&g1.space==='LOCAL'?localAxisDirection(g.matrixWorld,basis):basis
    const unavailable=!!basis&&!axis
    const precision=g1.shift?.1:1
    if(axis){
      const a=screen(g1.pivot,r),b=screen(g1.pivot.clone().add(axis),r)
      const dx=b.x-a.x,dy=b.y-a.y,n=dx*dx+dy*dy
      const val=g1.digits?(Number.isFinite(Number(g1.digits))?Number(g1.digits):0):
        n<.01?0:((g1.pointer.x-g1.p0.x)*dx+(g1.pointer.y-g1.p0.y)*dy)/n*precision
      w.copy(axis).multiplyScalar(Math.max(-10000,Math.min(10000,val)))
    }else if(!unavailable){
      const a=rayAt(g1.p0,r).intersectPlane(g1.plane,new T.Vector3())
      const b=rayAt(g1.pointer,r).intersectPlane(g1.plane,new T.Vector3())
      if(a&&b)w.copy(b).sub(a).multiplyScalar(precision)
    }
    if(g1.objectScope){
      const delta=blender(w)
      const position=blender(g1.pivot.clone().add(w))
      g1.valid=!unavailable&&delta.every(v=>Number.isFinite(v)&&Math.abs(v)<=10000)&&
        position.every(v=>Number.isFinite(v)&&Math.abs(v)<=10000)
      g1.delta.copy(g1.valid?w:new T.Vector3())
      g.matrix.copy(g1.baseMatrix)
      g.matrix.setPosition(g1.pivot.clone().add(g1.delta))
      g.updateMatrixWorld(true)
      handlers.objectGrabPreview?.(g1.axis,delta,g1.valid);frame()
      return
    }
    const base=g.worldToLocal(g1.pivot.clone())
    const d=g.worldToLocal(g1.pivot.clone().add(w)).sub(base)
    g1.delta.copy(d)
    const weights=g1.proportional?.weights
    const previous=g1.affected
    const affected=g1.proportional?(weights?new Set(weights.flatMap((weight,id)=>weight>0?[id]:[])):new Set()):g1.ids
    const dirty=g1.proportional?new Set([...previous,...affected]):g1.ids
    const moved=id=>translated(id,g1.proportional?d.clone().multiplyScalar(weights?.[id]??0):d)
    for(const id of dirty){
      const p=moved(id)
      moveSurfacePoint(id,p)
      points.geometry.attributes.position.setXYZ(id,p.x,p.y,p.z)
    }
    refreshMovedSurface()
    visibleEdges.forEach(([a,b],i)=>[a,b].forEach((id,j)=>{
      if(dirty.has(id)){const p=moved(id);lines.geometry.attributes.position.setXYZ(i*2+j,p.x,p.y,p.z)}
    }))
    lines.geometry.attributes.position.needsUpdate=true
    nativeMarkerLayer?.move(dirty,moved)
    if(selected){
      // Preserve the actual native-colored point/edge selection overlay
      // during certified ordinary G motion. Other drafts retain the
      // existing hidden stale-overlay behavior.
      const source=points?.geometry?.attributes?.position,target=selected.geometry.attributes.position
      const ordinary=display==='edit'&&!sceneView&&!previewing&&mesh===meshBase&&!g1.proportional&&!busy&&
        !moving&&!dragStart&&!unavailable&&!(g1.axis&&g1.digits&&!Number.isFinite(Number(g1.digits)))
      const readDrawn=i=>source&&i>=0&&i<source.count?blender(new T.Vector3(source.getX(i),source.getY(i),source.getZ(i))):null
      const markerPositions=ordinary?certifiedGMarkerPositions(mesh,mode,sel,g1.ids,selected.userData.gMarker,
        nativeMarkerLayer?.markedIds,blender(d),readDrawn):null
      selected.visible=!!markerPositions&&markerPositions.length===target.count
      if(selected.visible){
        for(let i=0;i<markerPositions.length;i++){
          const p=convert(markerPositions[i]);target.setXYZ(i,p.x,p.y,p.z)
        }
        target.needsUpdate=true
        if(target.count)selected.geometry.computeBoundingSphere()
      }
      if(mode==='f'&&facePoints){
        // Use the same verified current G centers for forced Xray and the
        // explicitly enabled, depth-tested solid Face Center overlay.
        const wanted=nativeFaceCenterVisible({edit:display==='edit'&&!sceneView,mode,xray,
          wireframe:shading==='WIREFRAME',setting:faceCenterOn,hasCenters:facePoints.geometry.index.count>0})
        const dots=ordinary&&markerPositions&&wanted?
          certifiedGFaceDotPositions(mesh,sel,g1.ids,blender(d),readDrawn):null
        const targetDots=facePoints.geometry.attributes.position
        facePoints.visible=!!dots&&dots.length===targetDots.count
        if(facePoints.visible){
          for(let i=0;i<dots.length;i++)if(dots[i]){
            const p=convert(dots[i]);targetDots.setXYZ(i,p.x,p.y,p.z)
          }
          targetDots.needsUpdate=true;facePoints.geometry.computeBoundingSphere()
        }
      }
    }
    if(evaluated)evaluated.visible=false
    g1.affected=affected
    if(g1.proportional)handlers.proportionalDelta?.(blender(w))
    handlers.grabPreview?.(g1.axis,blender(w),g1.space,unavailable);frame()
  }
  function endGrab(commit){
    if(!grab)return
    if(commit&&grab.axis&&grab.digits&&!Number.isFinite(Number(grab.digits)))return
    if(grab.proportional&&commit&&(!checkProportionalViewGuard()||!handlers.proportionalReady?.()))return
    const d=grab.delta.clone(),proportional=grab.proportional
    // Local UI provenance only; ordinary G can retain a witnessed direct
    // click history after the unchanged native move request succeeds.
    const gOrigin=!proportional&&!grab.objectScope&&mesh===meshBase&&['v','e','f'].includes(mode)?
      {kind:'EDIT_G',mesh,mode,ids:sel.slice(),vertices:[...grab.ids]}:null
    if(grab.objectScope){
      if(commit&&!grab.valid)return
      const session=grab
      grab=null;axisGuide.hide()
      g.matrix.copy(session.baseMatrix);g.updateMatrixWorld(true);draw()
      if(session.objectKind==='rotate'){
        if(commit&&session.angle%360!==0)handlers.objectRotateCommit?.(session.objectScope,{
          axis:session.axis?.toUpperCase()??'VIEW',angle:session.angle,
          view:session.axis?null:blender(session.viewBack)})
        else handlers.objectRotateCanceled?.()
      }else if(session.objectKind==='scale'){
        if(commit&&session.factor!==1)handlers.objectScaleCommit?.(session.objectScope,{
          axis:session.axis?.toUpperCase()??'UNIFORM',factor:session.factor})
        else handlers.objectScaleCanceled?.()
      }else if(commit&&d.lengthSq()>1e-14)handlers.objectGrabCommit?.(session.objectScope,blender(d),session.axis?.toUpperCase()??null)
      else handlers.grabCanceled?.()
      return
    }
    grab=null;axisGuide.hide();proportionalCircle.hidden=true;draw()
    if(proportional){
      if(commit&&d.lengthSq()>1e-14)handlers.proportionalCommit?.()
      else handlers.proportionalCancel?.()
      return
    }
    if(commit&&d.lengthSq()>1e-14)handlers.move(blender(d),gOrigin)
    else handlers.grabCanceled?.()
  }
  function setProportionalWeights(weights,radius){
    if(!grab?.proportional||!checkProportionalViewGuard())return false
    grab.proportional={weights,radius};ctxGrab();return true
  }
  function cancelProportionalGrab(){
    clearProportionalViewGuard()
    if(grab?.proportional){grab=null;axisGuide.hide();draw();return true}
    return false
  }
  function grabKey(e){
    if(!grab)return false
    if(e.ctrlKey||e.altKey||e.metaKey)return true
    const k=e.key.toLowerCase()
    if(k==='escape'){endGrab(false);return true}
    if(k==='enter'){endGrab(true);return true}
    if(['x','y','z'].includes(k)&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
      const constraint=grab.objectScope?{axis:grab.axis===k?null:k,space:'GLOBAL'}:cycleTransformAxis(grab.axis,grab.space,k)
      Object.assign(grab,constraint,{digits:''});ctxGrab();return true
    }
    if(grab.axis||grab.objectKind==='rotate'||grab.objectKind==='scale'){
      if(/^[0-9.-]$/.test(k)&&grab.digits.length<15&&/^-?\d*\.?\d*$/.test(grab.digits+k)){grab.digits+=k;ctxGrab()}
      if(k==='backspace'){grab.digits=grab.digits.slice(0,-1);ctxGrab()}
    }
    return true
  }
  function beginSlide(e,r){
    if(!loopRoute)return
    const point=i=>screen(convert(mesh.vertices[i]).applyMatrix4(g.matrixWorld),r)
    const projected=[...loopRoute.byEdge.values()].map(pair=>pair.map(point))
    let [a,b]=loopRoute.byEdge.get(loopRoute.index).map(point)
    if(a.distanceToSquared(b)<9){
      projected.sort((x,y)=>y[0].distanceToSquared(y[1])-x[0].distanceToSquared(x[1]))
      ;[a,b]=projected[0]
    }
    loopSlide={origin:{x:e.clientX,y:e.clientY},a,b,factor:.5,digits:"",pointerFactor:.5}
    handlers.slide?.(.5)
  }
  function moveSlide(e){
    if(!loopSlide)return
    const t=slideFraction(loopSlide.origin,{x:e.clientX,y:e.clientY},loopSlide.a,loopSlide.b,e.shiftKey)
    loopSlide.pointerFactor=t
    if(loopSlide.digits||Math.abs(loopSlide.factor-t)<.0005)return
    loopSlide.factor=t
    drawRing(t);handlers.slide?.(t)
  }
  function loopSlideNumberKey(e){
    if(tool!=='loop'||!loopSlide||sceneView||busy||moving||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return false
    if(!/^[0-9]$/.test(e.key)&&e.key!=='Backspace')return false
    const d=loopSlide.digits
    loopSlide.digits=e.key==='Backspace'?d.slice(0,-1):d.length>=6?d:d+e.key
    const n=loopSlide.digits?typedSlidePercent(loopSlide.digits):loopSlide.pointerFactor
    if(n!==null){loopSlide.factor=n;drawRing(n)}
    handlers.slide?.(loopSlide.factor,loopSlide.digits,n===null)
    return true
  }
  function finishLoop(center){
    if(!center&&loopSlide?.digits&&typedSlidePercent(loopSlide.digits)===null){
      handlers.slide?.(loopSlide.factor,loopSlide.digits,true)
      return
    }
    const save=loopRoute&&loopSlide?{i:loopRoute.index,anchor:loopRoute.anchor,factor:center?.5:loopSlide.factor}:null
    resetLoop()
    if(save)handlers.cut?.(save)
    else handlers.cancelCut?.()
  }
  function confirmLoop(){
    if(tool!=='loop'||sceneView||busy||moving||display!=='edit'||!mesh?.editable||!loopRoute)return false
    if(loopSlide){finishLoop(false);return true}
    if(loopCount===1){
      if(!lastMouse)return false
      const r=canvas.getBoundingClientRect()
      if(lastMouse.x<r.left||lastMouse.x>r.right||lastMouse.y<r.top||lastMouse.y>r.bottom)return false
      beginSlide({clientX:lastMouse.x,clientY:lastMouse.y},r)
    }else{
      const save={i:loopRoute.index,anchor:loopRoute.anchor,factor:.5,cuts:loopCount}
      resetLoop();handlers.cut?.(save)
    }
    return true
  }
  const edgePickPoint=new T.Vector3()
  function hits(e,preview=false,readOnly=false){
    if(sceneView)return
    if(busy||moving||(!preview&&!readOnly&&e.button!==0))return
    if(readOnly&&(preview||tool!=='select'||display!=='edit'||xray||!['v','e','f'].includes(mode)))return null
    if(tool==='loop'&&loopSlide){if(preview)moveSlide(e);else{moveSlide(e);finishLoop(false)};return}
    const r=renderer.domElement.getBoundingClientRect()
    const x=e.clientX-r.left,y=e.clientY-r.top
    if(readOnly&&(!Number.isFinite(x)||!Number.isFinite(y)||!(r.width>0&&r.height>0)||
       x<0||x>=r.width||y<0||y>=r.height))return null
    ndc.set(x/r.width*2-1,1-y/r.height*2)
    camera.updateMatrixWorld()
    rc.setFromCamera(ndc,camera)
    if(display!=='edit'){
      if(preview)return
      const candidates=localPose?[]:surroundings.children.filter(o=>o.isMesh&&o.visible)
      if(solid&&!mesh?.objectHidden)candidates.push(solved?.visible?solved:solid)
      const objectHits=rc.intersectObjects(candidates,false)
      const picked=referencePickEnabled?referencePicker.pick({layer:referenceImages,references:referencePickEntries,raycaster:rc,camera,objectHits,ignoredNames:forbiddenObjectPicks,enabled:!localPose&&!sceneView}):visibleObjectHit(objectHits,camera,forbiddenObjectPicks)
      handlers.object?.(picked,e.shiftKey?'viewport-xor':'replace')
      return
    }
    if(!mesh?.vertices||mesh.objectHidden)return
    if(tool==='place'&&!preview){
      const hitPlane=rc.ray.intersectPlane(new T.Plane().setFromNormalAndCoplanarPoint(
        camera.getWorldDirection(new T.Vector3()),orbit.target),new T.Vector3())
      if(hitPlane&&Math.abs(g.matrixWorld.determinant())>1e-10) handlers.add(blender(g.worldToLocal(hitPlane)))
      return
    }
    const loopPicking=tool==='loop',pickMode=loopPicking?'e':mode
    const faceHits=pickMode==='f'&&!preview&&!xray?rc.intersectObject(solid,false):[]
    const hit=faceHits[0]
    const occluders=!xray?contextDepthSurfaces(surroundings):[]
    if(pickMode==='f'&&!preview&&!xray){
      const depthAt=cageDepthAt(camera,null,r.width,r.height,occluders)
      const canPick=hit&&pickDepthReason(screen(hit.point,r),{depthAt,slack:2e-7})==='visible'
      if(readOnly){
        if(!canPick)return null
        const seed=triPicker[hit.faceIndex]?.[3],front=screen(hit.point,r).z
        if(!Number.isSafeInteger(seed)||hidden.f.has(seed)||!mesh.faces[seed]||
          mesh.faces[seed].some(v=>hidden.v.has(v)))return null
        // Two triangle hits in the same original face (e.g. its diagonal) are
        // one candidate. Distinct faces at the same visible depth are an
        // ambiguous native GPU hit; don't choose an arbitrary one.
        const overlapping=faceHits.some(h=>Math.abs(screen(h.point,r).z-front)<=2e-7&&triPicker[h.faceIndex]?.[3]!==seed)
        return overlapping?null:seed
      }
      handlers.select(canPick?triPicker[hit.faceIndex]?.[3]??null:null,e.shiftKey||e.ctrlKey||e.metaKey)
      return
    }
    const depthPoint=!xray&&loopPicking?nearestLoopSurface(rc,solid):null
    // Keep the cached cage test; only consult external surfaces for a viable anchor.
    const anchorDepth=loopPicking&&occluders.length?cageDepthAt(camera,null,r.width,r.height,occluders):null
    const candidateDepth=!xray&&!loopPicking&&pickMode!=='f'?cageDepthAt(camera,solid,r.width,r.height,occluders):null
    const world=loopPicking?null:mesh.vertices.map(p=>convert(p).applyMatrix4(g.matrixWorld))
    const project=loopPicking?projectLoopPoints(r):world.map(w=>screen(w,r))
    const hitZ=depthPoint?screen(depthPoint,r).z:Infinity
    const slack=(apparentSpan()*sizeRatio())*.10/(camera.far-camera.near)
    const finger=e.pointerType==='touch'
    const max=pickMode==='v'?(finger?20:11):(finger?18:9)
    let best=null, bd=max,visibleCandidates=0
    const near=(p,i)=>{
      if(hidden[pickMode]?.has(i))return
      if(!candidateDepth&&(p.z>Math.min(1,hitZ+slack)||p.z< -1))return
      const d=Math.hypot(p.x-x,p.y-y)
      if(loopPicking&&d>max)return
      const rank=d<bd-0.25||(Math.abs(d-bd)<=.25&&best&&p.z<best.z)
      // Linked Pick reuses the original click candidate/depth logic, but
      // refuses ambiguity: count ALL visible candidates in the click radius,
      // not only candidates better than the current nearest hit. This avoids
      // pretending the Web nearest heuristic implements Blender GPU cycling.
      if(readOnly){
        if(!candidateDepth||!Number.isFinite(d)||d>max||p.x<0||p.x>=r.width||p.y<0||p.y>=r.height)return
        if(pickMode==='e'&&mesh.edges[i]?.some(id=>hidden.v.has(id)))return
      }else if(!rank)return
      if(anchorDepth&&pickDepthReason(p,{depthAt:anchorDepth,slack:2e-7})!=='visible')return
      if(candidateDepth){
        const reason=pickDepthReason(p,{depthAt:candidateDepth,slack:2e-7})
        if(reason!=='visible')return
      }
      if(readOnly){visibleCandidates++;if(!rank)return}
      bd=d;best={i,z:p.z}
    }
    if(pickMode==='v') project.forEach(near)
    else if(pickMode==='f')mesh.faces.forEach((ids,i)=>{
      const w=new T.Vector3()
      for(const id of ids)w.add(world[id])
      near(screen(w.multiplyScalar(1/ids.length),r),i)
    })
    else {
      const testEdge=(edge,i)=>{
        const [a,b]=edge,pa=project[a],pb=project[b],dx=pb.x-pa.x,dy=pb.y-pa.y
        const u=T.MathUtils.clamp(((x-pa.x)*dx+(y-pa.y)*dy)/(dx*dx+dy*dy||1),0,1)
        near(seg.set(pa,pb).at(u,edgePickPoint),i)
      }
      const candidates=loopPicking?edgePickCandidates(loopProjection?.edgeBins,x,y,max):null
      if(candidates)for(const i of candidates)testEdge(mesh.edges[i],i)
      else mesh.edges.forEach(testEdge)
    }
    if(readOnly)return visibleCandidates===1&&best?best.i:null
    if(tool==='loop'){
      ringPreview(best?.i??null)
      if(!preview&&loopRoute&&best){
        if(loopCount===1)beginSlide(e,r)
        else{
          const save={i:loopRoute.index,anchor:loopRoute.anchor,factor:.5,cuts:loopCount}
          resetLoop();handlers.cut?.(save)
        }
      }
    }else if(!preview){
      if(mode==='e'&&tool==='select'&&e.altKey&&!e.metaKey){
        if(best)handlers.edgeSelect?.(best.i,e.ctrlKey?'ring':'loop',e.shiftKey)
      }else handlers.select(best?.i??null,e.shiftKey||e.ctrlKey||e.metaKey)
    }
  }
  // Pointer location comes from actual canvas events. No synthetic mouse
  // dispatch, no fallback to the last chosen point or the viewport center.
  let linkedPointer=null
  function rememberLinkedPointer(e){
    linkedPointer=e.pointerType==='mouse'&&!e.buttons&&Number.isFinite(e.clientX)&&Number.isFinite(e.clientY)?
      {x:e.clientX,y:e.clientY}:null
  }
  function clearLinkedPointer(){linkedPointer=null}
  function hoveredLinkedElement(source,rawSource,sourceMode){
    if(mesh!==meshBase||mesh!==source&&mesh!==rawSource||mode!==sourceMode||!['v','e','f'].includes(mode)||
      mode==='f'&&(!Array.isArray(mesh?.seamEdges)||!mesh.faces?.length)||
      !mesh?.editable||mesh.objectHidden||!mesh.edges?.length||mesh.modifierInfo?.length||mesh.evaluated||
      !solid||display!=='edit'||tool!=='select'||shading!=='SOLID'||xray||previewing||sceneView||localPose||
      moving||busy||grab||boxDrag||navGesture||pointer||modalClick||cursorClick||lassoPointer||
      circle.isActive()||knife.isActive()||handlers.linearActive?.()||handlers.proportionalActive?.()||
      !linkedPointer||canvas.ownerDocument?.activeElement!==canvas||canvas.ownerDocument?.hasFocus?.()===false||!canvas.matches(':hover'))return null
    const {x,y}=linkedPointer,r=canvas.getBoundingClientRect()
    if(x<r.left||x>=r.left+r.width||y<r.top||y>=r.top+r.height||
      canvas.ownerDocument?.elementFromPoint?.(x,y)!==canvas)return null
    // Update only matrices/raycast caches, never selection/tool/archive state.
    g.updateWorldMatrix(true,true)
    for(const o of contextDepthSurfaces(surroundings))o.updateWorldMatrix(true,false)
    const id=hits({clientX:x,clientY:y,pointerType:'mouse'},false,true)
    return Number.isSafeInteger(id)?id:null
  }
  function rectFor(e){
    const r=renderer.domElement.getBoundingClientRect(), ex=e.clientX-r.left,ey=e.clientY-r.top
    boxDrag=moveBoxCorner(boxDrag,ex,ey,boxSpaceHeld)
    return boxGestureRect(boxDrag,r.width,r.height)
  }
  function snapshotBox(e){
    if(!boxDrag)return
    const r=rectFor(e)
    if(boxDrag.persistent&&!boxDrag.swept){
      boxDrag.swept=Math.hypot(boxDrag.endX-boxDrag.originX,boxDrag.endY-boxDrag.originY)>=5
      if(!boxDrag.swept)return
    }
    marquee.hidden=false
    marquee.style.left=r.l+'px';marquee.style.top=r.t+'px'
    marquee.style.width=(r.r-r.l)+'px';marquee.style.height=(r.b-r.t)+'px'
    marquee.dataset.subtract=boxDrag.subtract?'yes':'no'
  }
  function clearBox(){
    boxDrag=null;boxSpaceHeld=false;marquee.hidden=true
  }
  function objectBoxViewKey(){
    camera.updateMatrixWorld(true)
    const rect=renderer.domElement.getBoundingClientRect()
    return JSON.stringify([camera.matrixWorld.elements,camera.projectionMatrix.elements,rect.width,rect.height,rect.left,rect.top])
  }
  function endBox(e){
    const rect=rectFor(e),start=boxDrag
    clearBox()
    if(start.persistent){
      if(start.viewKey!==objectBoxViewKey()||start.display!==display||start.mesh!==meshBase||
         start.mode!==mode||start.xray!==xray||start.selection.length!==sel.length||
         !start.selection.every((v,i)=>v===sel[i])||!selectBoxTool||busy||moving||sceneView){
        handlers.cancelBox?.();return
      }
      // A simple click is not a tiny rectangle. Reuse the exact ordinary
      // click picker, with its original modifier and depth semantics.
      if(!start.swept&&Math.hypot(start.endX-start.originX,start.endY-start.originY)<5){
        if(handlers.finishPersistentBoxClick?.(start.objectScope)){hits(e);pointer=null}
        return
      }
    }
    if(display==='object'){
      const scope=handlers.objectBoxScope?.()
      if(!scope||scope!==start.objectScope||start.viewKey!==objectBoxViewKey()||
         rect.r-rect.l<2||rect.b-rect.t<2||busy||moving||sceneView){handlers.cancelBox?.();return}
      const allowed=new Set(scope.names)
      const candidates=surroundings.children.filter(o=>o.isMesh&&o.visible&&allowed.has(o.userData.name))
      if(solid?.visible&&allowed.has(solid.userData.name))candidates.push(solid)
      if(candidates.length!==allowed.size||new Set(candidates.map(o=>o.userData.name)).size!==allowed.size){
        handlers.cancelBox?.();return
      }
      let hits=null
      try{hits=objectBoxRaster(T,renderer,camera,candidates,rect,renderer.domElement.getBoundingClientRect())}catch(_error){/* fail closed */}
      if(!hits){handlers.cancelBox?.();return}
      handlers.objectBoxApply?.(scope,hits,start.persistent?start.subtract:start.button===1||e.shiftKey,start.operation)
      return
    }
    if(!mesh?.vertices||mesh.objectHidden||rect.r-rect.l<2||rect.b-rect.t<2){handlers.cancelBox?.();return}
    const r=renderer.domElement.getBoundingClientRect()
    camera.updateMatrixWorld()
    if(COMBINE_MODES.includes(start.operation)){
      // For new X-Ray modes use the full projected point/face-center domain,
      // including points outside the rectangle but still on screen.
      if(!xray||!['v','f'].includes(mode)||!handlers.persistentSelectionCombine?.()){handlers.cancelBox?.();return}
      g.updateWorldMatrix(true,false)
      const projection=createScreenSelectionProjection({mesh,camera,matrixWorld:g.matrixWorld,width:r.width,height:r.height,mode,xray:true})
      if(!projection){handlers.cancelBox?.();return}
      const rows=projection.rowsInBounds([rect.l,rect.t,rect.r,rect.b])
      const ids=[...rows].filter(row=>row.p.x>=rect.l&&row.p.x<=rect.r&&row.p.y>=rect.t&&row.p.y<=rect.b).map(row=>row.id)
      handlers.box?.(ids,false,start.operation,projection.projectedIds());return
    }
    const points=mesh.vertices.map(coord=>screen(convert(coord).applyMatrix4(g.matrixWorld),r))
    const already=new Set(sel)
    const ids=pickBox(mesh,points,rect,mode,xray,(apparentSpan()*sizeRatio())*.005/(camera.far-camera.near),
      id=>start.operation==='SET'||(start.subtract?already.has(id):!already.has(id)))
    handlers.box?.(ids,start.subtract,start.operation)
  }
  const canvas=renderer.domElement
  const cubePlacement=mountCubePlacement({canvas,host,
    enabled:()=>((display==='object'&&['cube-add','sphere-add','cylinder-add','cone-add','ico-add'].includes(tool))||(display==='edit'&&['cube-add','sphere-add','ico-add','cylinder-add','cone-add'].includes(tool)))&&!busy&&!moving&&!sceneView,
    scope:()=>handlers.cubePlacementScope?.(),
    view:()=>{
      // OrbitControls Spherical.makeSafe introduces a 1e-6 radian pole nudge.
      if(!camera.isOrthographicCamera)return null
      const placement=handlers.cubePlacementScope?.()
      if(placement?.frontFixed){
        // Blender front (-Y camera) maps to Three +Z camera, +X right, +Y up.
        // Verify the real camera, not just the UI's cardinal label.
        camera.updateMatrixWorld(true)
        const m=camera.matrixWorld.elements
        if(viewKey!=='front'||camera.getWorldDirection(new T.Vector3()).distanceTo(new T.Vector3(0,0,-1))>1e-5||
          new T.Vector3(m[0],m[1],m[2]).distanceTo(new T.Vector3(1,0,0))>1e-5||
          new T.Vector3(m[4],m[5],m[6]).distanceTo(new T.Vector3(0,1,0))>1e-5)return null
      }else if(placement?.backFixed){
        // Native back eye +Y, screen -X right and +Z up.
        camera.updateMatrixWorld(true)
        const m=camera.matrixWorld.elements
        if(viewKey!=='back'||camera.getWorldDirection(new T.Vector3()).distanceTo(new T.Vector3(0,0,1))>1e-5||
          new T.Vector3(m[0],m[1],m[2]).distanceTo(new T.Vector3(-1,0,0))>1e-5||
          new T.Vector3(m[4],m[5],m[6]).distanceTo(new T.Vector3(0,1,0))>1e-5)return null
      }else if(placement?.bottomFixed){
        // Native bottom eye -Z, screen +X right and -Y up.
        camera.updateMatrixWorld(true)
        const m=camera.matrixWorld.elements
        if(viewKey!=='bottom'||camera.getWorldDirection(new T.Vector3()).distanceTo(new T.Vector3(0,1,0))>1e-5||
          new T.Vector3(m[0],m[1],m[2]).distanceTo(new T.Vector3(1,0,0))>1e-5||
          new T.Vector3(m[4],m[5],m[6]).distanceTo(new T.Vector3(0,0,1))>1e-5)return null
      }else if(placement?.leftFixed){
        // Native left eye -X, screen -Y right and +Z up.
        camera.updateMatrixWorld(true)
        const m=camera.matrixWorld.elements
        if(viewKey!=='left'||camera.getWorldDirection(new T.Vector3()).distanceTo(new T.Vector3(1,0,0))>1e-5||
          new T.Vector3(m[0],m[1],m[2]).distanceTo(new T.Vector3(0,0,1))>1e-5||
          new T.Vector3(m[4],m[5],m[6]).distanceTo(new T.Vector3(0,1,0))>1e-5)return null
      }else if(placement?.rightFixed){
        // Native right view eye +X, screen +Y right and +Z up.
        camera.updateMatrixWorld(true)
        const m=camera.matrixWorld.elements
        if(viewKey!=='side'||camera.getWorldDirection(new T.Vector3()).distanceTo(new T.Vector3(-1,0,0))>1e-5||
          new T.Vector3(m[0],m[1],m[2]).distanceTo(new T.Vector3(0,0,-1))>1e-5||
          new T.Vector3(m[4],m[5],m[6]).distanceTo(new T.Vector3(0,1,0))>1e-5)return null
      }else if(viewKey!=='top'||camera.getWorldDirection(new T.Vector3()).distanceTo(new T.Vector3(0,-1,0))>1e-5)return null
      return currentProportionalView()
    },
    worldAt:(e,plane,placementView='top')=>{
      const r=canvas.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>=r.right||e.clientY<r.top||e.clientY>=r.bottom)return null
      const surface=['side','left'].includes(placementView)?new T.Plane(new T.Vector3(1,0,0),-plane):['front','back'].includes(placementView)?new T.Plane(new T.Vector3(0,0,1),plane):new T.Plane(new T.Vector3(0,1,0),-plane)
      const hit=rayAt({x:e.clientX,y:e.clientY},r).intersectPlane(surface,new T.Vector3())
      if(!hit)return null
      const p=blender(hit);return ['side','left'].includes(placementView)?[plane,p[1],p[2]]:['front','back'].includes(placementView)?[p[0],plane,p[2]]:[p[0],p[1],plane]
    },
    project:p=>{
      const q=screen(convert(p),canvas.getBoundingClientRect())
      return q.toArray().every(Number.isFinite)&&q.z>=-1&&q.z<=1?q:null
    },
    preview:spec=>handlers.cubePlacementPreview?.(spec),commit:(s,spec)=>handlers.commitCubePlacement?.(s,spec),
    cancel:(s,reason)=>handlers.cancelCubePlacement?.(s,reason)})
  // Blender's Gesture Box MOVE toggles on Space press/release. A browser
  // hold is represented explicitly so repeated keydown events cannot toggle
  // the rectangle back and forth, nor scroll the page while dragging.
  function boxSpaceDown(e){
    if(tool!=='box'||e.code!=='Space'||e.target!==canvas)return
    e.preventDefault();e.stopImmediatePropagation();boxSpaceHeld=true
  }
  function boxSpaceUp(e){
    if(e.code!=='Space'||(!boxSpaceHeld&&tool!=='box'))return
    e.preventDefault();e.stopImmediatePropagation();boxSpaceHeld=false
  }
  function boxSpaceBlur(){boxSpaceHeld=false}
  function quadViewKey(e){
    if(e.target!==canvas||e.defaultPrevented||e.isComposing||e.repeat||e.keyCode===229||
       e.code!=='KeyQ'||!e.ctrlKey||!e.altKey||e.shiftKey||e.metaKey)return
    if(handlers.toggleQuadView?.()){e.preventDefault();e.stopImmediatePropagation()}
  }
  canvas.addEventListener('keydown',quadViewKey,true)
  canvas.addEventListener('keydown',boxSpaceDown,true)
  canvas.addEventListener('keyup',boxSpaceUp,true)
  canvas.addEventListener('blur',boxSpaceBlur)
  const circleGuide=document.createElement('div')
  circleGuide.className='circle-select-indicator';circleGuide.hidden=true;circleGuide.setAttribute('aria-hidden','true')
  Object.assign(circleGuide.style,{position:'absolute',pointerEvents:'none',border:'1px solid #f1f1f1',
    borderRadius:'50%',boxSizing:'border-box',zIndex:'5',transform:'translate(-50%,-50%)'})
  host.appendChild(circleGuide)
  const circle=createCircleGesture({
    getScope(){
      const source=handlers.circleScope?.()
      if(!source||sceneView||previewing||moving||busy||grab||mesh!==meshBase)return null
      const view=proportionalViewStamp(camera,canvas.getBoundingClientRect())
      return view?{...source,viewKey:JSON.stringify(view)}:null
    },
    makePicker(scope){
      const r=canvas.getBoundingClientRect()
      if(scope.mode==='object'&&display==='object')return createObjectCirclePicker(scope.origins,camera,r.width,r.height)
      if(!mesh||!solid||!geometry||display!=='edit'||mesh.modifierInfo?.length)return null
      g.updateWorldMatrix(true,false);camera.updateMatrixWorld()
      const occluders=contextDepthSurfaces(surroundings)
      for(const o of occluders)o.updateWorldMatrix(true,false)
      const visibility=scope.xray?null:createCircleVisibility({camera,solid,occluders,triPicker,
        width:r.width,height:r.height,nearestSurface:nearestLoopSurface,nearestFace:nearestLoopHit})
      return createCirclePicker({mesh,camera,matrixWorld:g.matrixWorld,width:r.width,height:r.height,mode:scope.mode,xray:scope.xray,visibility})
    },
    getSelection:()=>handlers.circleSelection(),
    onSelection:result=>handlers.circleApply?.(result),
    onIndicator:paintCircleIndicator,
    onFinish:reason=>handlers.circleFinish?.(reason),
    onBudgetExceeded:message=>handlers.circleBudget?.(message),
    onPersistentRadius:value=>handlers.circleToolRadiusChanged?.(value),
  })
  function paintCircleIndicator(point){
    circleGuide.hidden=!point
    if(point)Object.assign(circleGuide.style,{left:point.x+'px',top:point.y+'px',width:point.radius*2+'px',
      height:point.radius*2+'px',borderColor:point.subtract?'#f4aeaa':'#f1f1f1'})
  }
  function paintIdleCircle(event){
    if(circle.isActive())return
    const options=selectCircleTool&&handlers.persistentCircleOptions?.(),p=localCirclePoint(event)
    paintCircleIndicator(options&&p&&event.pointerType==='mouse'&&!event.buttons?{...p,radius:options.radius,subtract:selectionStrokeMode(event,options.mode)==='SUB'}:null)
  }
  function beginCircleSelect(options={}){
    const r=canvas.getBoundingClientRect()
    const p=lastMouse&&lastMouse.x>=r.left&&lastMouse.x<r.right&&lastMouse.y>=r.top&&lastMouse.y<r.bottom?
      {x:lastMouse.x-r.left,y:lastMouse.y-r.top}:{x:r.width/2,y:r.height/2}
    return circle.start(options.center??p,options)
  }
  function localCirclePoint(event){
    const r=canvas.getBoundingClientRect(),x=event.clientX-r.left,y=event.clientY-r.top
    return x>=0&&x<r.width&&y>=0&&y<r.height?{x,y}:null
  }
  const lassoGuide=document.createElementNS('http://www.w3.org/2000/svg','svg')
  lassoGuide.setAttribute('class','lasso-select-indicator');lassoGuide.setAttribute('aria-hidden','true')
  Object.assign(lassoGuide.style,{position:'absolute',inset:'0',width:'100%',height:'100%',overflow:'hidden',
    pointerEvents:'none',zIndex:'5',display:'none'})
  const lassoFill=document.createElementNS(lassoGuide.namespaceURI,'polygon')
  lassoFill.setAttribute('fill','rgba(220,220,220,.12)')
  const lassoLine=document.createElementNS(lassoGuide.namespaceURI,'polyline')
  lassoLine.setAttribute('fill','none');lassoLine.setAttribute('stroke-width','1.5')
  lassoLine.setAttribute('stroke-linejoin','round');lassoLine.setAttribute('stroke-dasharray','4 3')
  lassoGuide.append(lassoFill,lassoLine);host.appendChild(lassoGuide)
  // Consume the initiating pointer through release even after cancellation,
  // preventing late native click/orbit/context-menu fall-through.
  let lassoPointer=null,lassoRightUntil=0
  const lasso=createLassoGesture({
    getScope(){
      const source=handlers.lassoScope?.()
      if(!source||sceneView||previewing||moving||busy||grab||boxDrag||navGesture||
        circle.isActive()||knife.isActive()||mesh!==meshBase||document.activeElement!==canvas||
        handlers.linearActive?.()||handlers.proportionalActive?.())return null
      const view=proportionalViewStamp(camera,canvas.getBoundingClientRect())
      return view?{...source,viewKey:JSON.stringify(view)}:null
    },
    makeProjection(scope){
      const r=canvas.getBoundingClientRect()
      if(scope.mode==='object'&&display==='object')return createObjectLassoProjection(scope.origins,camera,r.width,r.height)
      if(!mesh||!solid||!geometry||display!=='edit'||mesh.modifierInfo?.length)return null
      if(r.width>8192||r.height>8192)return null
      g.updateWorldMatrix(true,false);camera.updateMatrixWorld()
      const occluders=contextDepthSurfaces(surroundings)
      for(const o of occluders)o.updateWorldMatrix(true,false)
      const visibility=scope.xray?null:createCircleVisibility({camera,solid,occluders,triPicker,
        width:r.width,height:r.height,nearestSurface:nearestLoopSurface,nearestFace:nearestLoopHit})
      return createScreenSelectionProjection({mesh,camera,matrixWorld:g.matrixWorld,width:r.width,height:r.height,mode:scope.mode,xray:scope.xray,visibility})
    },
    getSelection:()=>handlers.lassoSelection(),
    onPath(path,action){
      lassoGuide.style.display=path?'block':'none'
      if(path){const points=path.map(p=>p.x+','+p.y).join(' ')
        lassoFill.setAttribute('points',points);lassoLine.setAttribute('points',points)
        lassoLine.setAttribute('stroke',action==='SUB'?'#ffb1a8':'#f5f5f5')}
    },
    onResult:(result,detail)=>handlers.lassoApply?.(result,detail),
    onFinish:reason=>handlers.lassoFinish?.(reason)
  })
  function releaseLassoPointer(){
    if(!lassoPointer)return
    const {id,button}=lassoPointer;lassoPointer=null
    if(button===2)lassoRightUntil=performance.now()+900
    if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
  }
  function beginLassoPointer(e,entry){
    const configured=entry==='persistent'?handlers.persistentSelectionMode?.('lasso'):undefined
    const allowCombine=entry==='persistent'&&!!handlers.persistentSelectionCombine?.()
    const action=lassoMode(e,entry,display==='object',configured,allowCombine)
    if(!action)return false
    e.preventDefault();e.stopImmediatePropagation();pointer=null;canvas.focus({preventScroll:true})
    lassoPointer={id:e.pointerId,button:e.button,entry,x:e.clientX,y:e.clientY,dragged:false}
    if(e.button===2)lassoRightUntil=performance.now()+900
    try{canvas.setPointerCapture(e.pointerId)}catch{
      lassoPointer=null;handlers.lassoFinish?.({reason:'capture',message:'无法捕获套索指针，未改变选区。'});return true
    }
    if(!lasso.start(e,entry,localCirclePoint(e),configured,allowCombine))
      handlers.lassoFinish?.({reason:'unsupported',message:display==='object'?'当前对象或视角不支持原点套索，未改变选区。':'当前网格或视角不支持套索，未改变选区。实心模式仅 Ctrl+右键加选／Ctrl+Shift+右键减选。'})
    return true
  }
  const knife=createKnifeViewport({group:g,frame,readView(){
    if(!mesh||mesh!==meshBase||mesh.objectHidden||!mesh.editable||mesh.knifeBlock!==null||
        display!=='edit'||shading!=='SOLID'||xray||previewing||sceneView||grab||moving||busy||localPose||
        !solid||(tool!=='select'&&tool!=='knife'))return null
    g.updateWorldMatrix(true,false);camera.updateMatrixWorld()
    const context=contextDepthSurfaces(surroundings)
    for(const o of context)o.updateWorldMatrix(true,false)
    return {mesh,camera,sourceTriangles:triPicker,context,rect:canvas.getBoundingClientRect()}
  },feedback:handlers.knifeFeedback,canceled:handlers.knifeCanceled,commit:handlers.knifeCommit})
  let cursorClick=null
  function placeCursorAt(e){
    const r=canvas.getBoundingClientRect()
    if(e.clientX<r.left||e.clientY<r.top||e.clientX>=r.right||e.clientY>=r.bottom)return
    const ray=rayAt({x:e.clientX,y:e.clientY},r)
    const raycaster=new T.Raycaster(ray.origin,ray.direction)
    const candidates=localPose?[]:surroundings.children.filter(o=>o.isMesh&&o.visible)
    if(solid&&!mesh?.objectHidden)candidates.push(solved?.visible?solved:solid)
    const hit=cursorPlacement(ray,raycaster.intersectObjects(candidates,false),camera,cursorPoint)
    if(hit)handlers.placeCursor?.(blender(hit.point),hit.name)
    else handlers.placeCursor?.(null,null)
  }
  // Capture current mouse coordinates before a modal listener can consume
  // events; the read-only query independently refuses all live gestures.
  canvas.addEventListener('pointerenter',rememberLinkedPointer,true)
  canvas.addEventListener('pointermove',rememberLinkedPointer,true)
  canvas.addEventListener('pointerup',rememberLinkedPointer,true)
  canvas.addEventListener('pointerdown',clearLinkedPointer,true)
  canvas.addEventListener('pointerleave',clearLinkedPointer,true)
  canvas.addEventListener('pointercancel',clearLinkedPointer,true)
  function cancelObjectGrab(){if(grab?.objectScope)endGrab(false)}
  canvas.addEventListener('blur',cancelObjectGrab)
  canvas.addEventListener('blur',cancelTransformDrag)
  canvas.addEventListener('blur',clearLinkedPointer,true)
  function interruptObjectBox(){
    if(display==='object'&&tool==='box'||boxDrag?.persistent){clearBox();handlers.cancelBox?.()}
  }
  canvas.addEventListener('blur',interruptObjectBox)
  const linkedWindow=canvas.ownerDocument?.defaultView
  linkedWindow?.addEventListener('blur',interruptObjectBox)
  linkedWindow?.addEventListener('resize',interruptObjectBox)
  linkedWindow?.addEventListener('blur',clearLinkedPointer)
  linkedWindow?.addEventListener('blur',cancelObjectGrab)
  linkedWindow?.addEventListener('blur',cancelTransformDrag)
  linkedWindow?.addEventListener('resize',clearLinkedPointer)
  function releaseEditLinearPointer(){
    if(!editLinearPointer)return false
    const id=editLinearPointer.id;editLinearPointer=null;pointer=null
    if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
    return true
  }
  function cancelEditLinearPointer(){
    if(releaseEditLinearPointer()&&handlers.linearActive?.())handlers.linearPointer?.('cancel')
  }
  canvas.addEventListener('blur',cancelEditLinearPointer)
  linkedWindow?.addEventListener('blur',cancelEditLinearPointer)
  const downCapture=e=>{
    if(shapeKeyCage.active()&&e.button===0){
      shapeKeyPointer={id:e.pointerId,x:e.clientX,y:e.clientY};e.preventDefault();e.stopImmediatePropagation()
      canvas.focus({preventScroll:true});return
    }
    modalClick=null
    if(lassoPointer){
      e.preventDefault();e.stopImmediatePropagation();lasso.cancel();return
    }
    lassoRightUntil=0
    if(circle.isActive()){
      modalClick=e.pointerId;pointer=null;e.preventDefault();e.stopImmediatePropagation();canvas.focus({preventScroll:true})
      if(e.button===2)rightModalUntil=performance.now()+900
      circle.down(e,localCirclePoint(e))
      return
    }
    if(proportionalViewContext&&!checkProportionalViewGuard()){modalClick=e.pointerId;e.preventDefault();e.stopImmediatePropagation();pointer=null;return}
    if(knife.isActive()&&e.button===1)knife.cancel('开始调整视角，Knife 切割已取消。')
    if(knife.isActive()){
      modalClick=e.pointerId;pointer=null;canvas.focus({preventScroll:true});e.preventDefault();e.stopImmediatePropagation()
      if(e.button===2){rightModalUntil=performance.now()+900;knife.cancel()}
      if(e.button===0&&e.pointerType==='mouse'&&!e.ctrlKey&&!e.shiftKey&&!e.metaKey&&!e.altKey)knife.click(localPoint(e))
      return
    }
    if(handlers.proportionalActive?.()&&(!grab||!handlers.proportionalReady?.())){
      modalClick=e.pointerId;pointer=null;canvas.focus({preventScroll:true});e.preventDefault();e.stopImmediatePropagation()
      if(e.button===2)handlers.proportionalCancel?.()
      return
    }
    if(handlers.linearActive?.()){
      modalClick=e.pointerId;pointer=null;canvas.focus({preventScroll:true});e.preventDefault();e.stopImmediatePropagation()
      if(e.button===2){rightModalUntil=performance.now()+900;handlers.linearPointer?.('cancel')}
      else if(e.button===0)handlers.linearPointer?.('confirm',localPoint(e),e.shiftKey)
      return
    }
    if(sceneView){
      canvas.focus({preventScroll:true});e.preventDefault();e.stopImmediatePropagation()
      if(e.button===0||e.button===1){filmDrag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);host.classList.add('moving-film')}
      return
    }
    if(grab){
      e.preventDefault();e.stopImmediatePropagation()
      if(e.button===2){rightModalUntil=performance.now()+900;endGrab(false)}
      if(e.button===0){grab.pointer={x:e.clientX,y:e.clientY};ctxGrab();endGrab(true)}
      return
    }
    if(tool==='select'&&selectCircleTool&&e.button===0&&e.pointerType==='mouse'&&
        !e.altKey&&!e.metaKey&&!(e.ctrlKey&&e.shiftKey)){
      const point=localCirclePoint(e)
      modalClick=e.pointerId;pointer=null;e.preventDefault();e.stopImmediatePropagation();canvas.focus({preventScroll:true})
      if(point&&handlers.beginPersistentCircle?.(point))circle.down(e,point)
      return
    }
    const persistentBox=tool==='select'&&selectBoxTool&&e.button===0&&e.pointerType==='mouse'&&
      !e.altKey&&!e.metaKey&&(!(e.ctrlKey&&e.shiftKey)||handlers.persistentSelectionCombine?.())&&!busy&&!moving&&handlers.beginPersistentBox?.()
    if((tool==='box'||persistentBox)&&[0,1,2].includes(e.button)){
      e.preventDefault();e.stopImmediatePropagation();canvas.focus({preventScroll:true});pointer=null
      if(e.button===2){rightModalUntil=performance.now()+900;clearBox();handlers.cancelBox?.();return}
      if(!busy){
        const r=canvas.getBoundingClientRect()
        const objectScope=display==='object'?handlers.objectBoxScope?.():null
        if(display==='object'&&!objectScope){handlers.cancelBox?.();return}
        const x=e.clientX-r.left,y=e.clientY-r.top
        const operation=persistentBox?selectionStrokeMode(e,handlers.persistentSelectionMode?.('box'),!!handlers.persistentSelectionCombine?.()):null
        if(persistentBox&&!operation){handlers.cancelBox?.();return}
        boxDrag={id:e.pointerId,x,y,endX:x,endY:y,originX:x,originY:y,button:e.button,
          subtract:persistentBox?operation==='SUB':e.button===1||(display==='object'?e.shiftKey:e.ctrlKey),
          persistent:!!persistentBox,operation,swept:false,display,mesh:meshBase,mode,xray,selection:[...sel],
          objectScope,viewKey:objectScope||persistentBox?objectBoxViewKey():null}
        canvas.setPointerCapture(e.pointerId);snapshotBox(e)
      }
      return
    }
    if(e.button===2&&tool==='loop'){
      e.preventDefault();e.stopImmediatePropagation()
      rightModalUntil=performance.now()+900
      pointer=null
      finishLoop(true)
      return
    }
    if(['inset','bevel'].includes(tool)&&e.button===0&&e.pointerType==='mouse'&&!e.ctrlKey&&!e.shiftKey&&!e.metaKey&&!e.altKey){
      const bevel=tool==='bevel',p=bevel?bevelHandleBasis():insetHandleBasis(),anchor=localPoint(e)
      if(p&&Math.abs(Math.hypot(anchor[0]-p.center[0],anchor[1]-p.center[1])-p.radius)<=10){
        e.preventDefault();e.stopImmediatePropagation();pointer=null
        canvas.focus({preventScroll:true})
        const drag=(bevel?bevelPointer:insetPointer)({...p,start:anchor})
        if(drag&&(bevel?handlers.startBevelTool?.(p.scope,drag):handlers.startInsetTool?.(p.scope,drag))){
          editLinearPointer={id:e.pointerId,view:currentProportionalView()}
          canvas.setPointerCapture(e.pointerId)
        }else modalClick=e.pointerId
        return
      }
    }
    if(tool==='extrude'&&e.button===0&&e.pointerType==='mouse'&&!e.ctrlKey&&!e.shiftKey&&!e.metaKey&&!e.altKey){
      const p=extrudeHandleBasis(),anchor=localPoint(e)
      if(p&&Math.hypot(anchor[0]-p.handle[0],anchor[1]-p.handle[1])<=14){
        e.preventDefault();e.stopImmediatePropagation();pointer=null
        canvas.focus({preventScroll:true})
        const drag=extrusionDrag(p.origin,p.tip,anchor,p.distance)
        if(drag&&handlers.startExtrudeTool?.(p.scope,drag)){
          editLinearPointer={id:e.pointerId,view:currentProportionalView()}
          canvas.setPointerCapture(e.pointerId)
        }else modalClick=e.pointerId
        return
      }
    }
    if(e.button===0&&['move','rotate','scale'].includes(tool)&&tx.object&&tx.enabled&&!tx.dragging&&!busy){
      lastMouse={x:e.clientX,y:e.clientY,kind:e.pointerType}
      const r=canvas.getBoundingClientRect()
      if(r.width>0&&r.height>0){
        // Refresh the Three picker, establish the actual pressed axis, then
        // refresh its native plane before TransformControls' own pointerDown.
        // This also covers a press arriving before the next animation frame.
        const helper=tx.getHelper()
        helper.updateMatrixWorld(true)
        tx.pointerHover({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height,button:0})
        helper.updateMatrixWorld(true)
        if(display==='edit'&&['rotate','scale'].includes(tool)&&tx.object===objectToolAnchor&&tx.axis){
          e.preventDefault();e.stopImmediatePropagation();pointer=null
          canvas.focus({preventScroll:true})
          const scope=handlers.editLinearToolScope?.(),axis=tx.axis
          const basis=scope&&linearPointerBasis(scope.worldPivot,'GLOBAL')
          if(scope&&e.pointerType==='mouse'&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey&&
              handlers.startEditLinearTool?.(scope,axis,basis,localPoint(e))){
            editLinearPointer={id:e.pointerId,view:currentProportionalView()}
            canvas.setPointerCapture(e.pointerId)
          }else modalClick=e.pointerId
          return
        }
      }
    }
    if(tool==='select'&&selectLassoTool&&handlers.persistentLassoAvailable?.()&&beginLassoPointer(e,'persistent'))return
    if(['object','edit'].includes(display)&&tool==='select'&&beginLassoPointer(e,'shortcut'))return
    if(['object','edit'].includes(display)&&tool==='lasso'){
      if(!beginLassoPointer(e,'tool')){
        e.preventDefault();e.stopImmediatePropagation();pointer=null
        if(e.button===2)lassoRightUntil=performance.now()+900
        modalClick=e.pointerId;handlers.lassoFinish?.({reason:'cancel',message:display==='object'?'物体套索已取消。':'穿透套索仅支持左键替换，已取消。'})
      }
      return
    }
    if(e.button===2&&e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&tool==='select'&&!busy&&!moving&&handlers.canPlaceCursor?.()){
      e.preventDefault();e.stopImmediatePropagation();canvas.focus({preventScroll:true})
      pointer=null;rightModalUntil=performance.now()+900
      cursorClick={id:e.pointerId,x:e.clientX,y:e.clientY,blocked:false}
      canvas.setPointerCapture(e.pointerId)
      return
    }
    if(e.button===1&&!e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&tool!=='loop'&&!moving)
      navGesture={x:e.clientX,y:e.clientY,id:e.pointerId,started:false}
  }
  const moveCapture=e=>{
    if(editLinearPointer){
      e.stopImmediatePropagation()
      if(editLinearPointer.id===e.pointerId){
        lastMouse={x:e.clientX,y:e.clientY,kind:e.pointerType}
        if(!sameProportionalViewStamp(editLinearPointer.view,currentProportionalView()))cancelEditLinearPointer()
        else handlers.linearPointer?.('move',localPoint(e),e.shiftKey)
      }
      return
    }
    if(lassoPointer){
      e.stopImmediatePropagation()
      if(lassoPointer.id===e.pointerId){
        lastMouse={x:e.clientX,y:e.clientY,kind:e.pointerType}
        if(lassoPointer.entry==='persistent'&&!lassoPointer.dragged){
          lassoPointer.dragged=Math.hypot(e.clientX-lassoPointer.x,e.clientY-lassoPointer.y)>=5
          if(!lassoPointer.dragged)return
        }
        lasso.move(e,localCirclePoint(e))
      }
      return
    }
    if(circle.isActive()){
      e.stopImmediatePropagation()
      const point=localCirclePoint(e)
      if(point)circle.move(e,point);else circle.leave()
      if(!circle.isActive())paintIdleCircle(e)
      lastMouse={x:e.clientX,y:e.clientY,kind:e.pointerType}
      return
    }
    if(sceneView){
      if(filmDrag?.id===e.pointerId){
        film=filmPan(film,e.clientX-filmDrag.x,e.clientY-filmDrag.y,host.clientWidth||1,host.clientHeight||1)
        filmDrag.x=e.clientX;filmDrag.y=e.clientY;frame()
      }
      e.stopImmediatePropagation();return
    }
    lastMouse={x:e.clientX,y:e.clientY,kind:e.pointerType}
    if(selectCircleTool)paintIdleCircle(e)
    if(proportionalViewContext&&!checkProportionalViewGuard()){e.stopImmediatePropagation();return}
    if(knife.isActive()){
      if(e.pointerType==='mouse'&&!e.buttons)knife.move(localPoint(e))
      e.stopImmediatePropagation();return
    }
    if(cursorClick?.id===e.pointerId){
      if(Math.hypot(e.clientX-cursorClick.x,e.clientY-cursorClick.y)>=5)cursorClick.blocked=true
      e.stopImmediatePropagation();return
    }
    if(handlers.linearActive?.()){e.stopImmediatePropagation();if(e.pointerType==='mouse')handlers.linearPointer?.('move',localPoint(e),e.shiftKey);return}
    if(handlers.proportionalActive?.()&&(!grab||!handlers.proportionalReady?.())){e.stopImmediatePropagation();return}
    if(grab){e.stopImmediatePropagation();grab.pointer=lastMouse;grab.shift=e.shiftKey;ctxGrab();return}
    if(boxDrag?.id===e.pointerId){e.stopImmediatePropagation();snapshotBox(e);return}
    if(navGesture?.id!==e.pointerId||navGesture.started||!(e.buttons&4))return
    if(Math.hypot(e.clientX-navGesture.x,e.clientY-navGesture.y)<2)return
    navGesture.started=true
    if(camera.isOrthographicCamera)project('persp')
    viewKey='iso';gridView(viewKey)
    handlers.orbitStarted?.(camera.isOrthographicCamera?'ortho':'persp')
  }
  const down=e=>{canvas.focus({preventScroll:true});pointer={x:e.clientX,y:e.clientY,active:!tx.axis&&e.button===0}}
  const up=e=>{
    if(navGesture?.id===e.pointerId)navGesture=null
    if(pointer?.active&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)<5)hits(e)
    pointer=null
  }
  canvas.addEventListener('wheel',e=>{
    if(lassoPointer){e.preventDefault();e.stopImmediatePropagation();lasso.cancel();return}
    if(circle.isActive()){e.preventDefault();e.stopImmediatePropagation();circle.wheel(e);return}
    knife.cancel('调整视口缩放，Knife 切割已取消。')
    if(handlers.linearActive?.()){e.preventDefault();e.stopImmediatePropagation();handlers.linearWheel?.(e);return}
    if(handlers.proportionalActive?.()){e.preventDefault();e.stopImmediatePropagation();if(checkProportionalViewGuard())handlers.proportionalWheel?.(e);return}
    // G's drag origin and preview use the current projection until confirm.
    if(grab){e.preventDefault();e.stopImmediatePropagation();return}
    if(tool==='loop'&&!sceneView){
      e.preventDefault();e.stopImmediatePropagation()
      if(!loopSlide&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&Math.abs(e.deltaY)>=Math.abs(e.deltaX))
        changeLoopCuts(loopWheel(e.deltaY,e.deltaMode))
      return
    }
    if(!sceneView)return
    e.preventDefault();e.stopImmediatePropagation()
    const r=canvas.getBoundingClientRect()
    const scale=e.deltaMode===1?16:e.deltaMode===2?r.height:1
    filmAction(Math.exp(Math.max(-250,Math.min(250,-e.deltaY*scale))*.0015),
      [(e.clientX-r.left)/Math.max(1,r.width),(e.clientY-r.top)/Math.max(1,r.height)])
  },{capture:true,passive:false})
  canvas.addEventListener('pointerdown',downCapture,true)
  canvas.addEventListener('pointermove',moveCapture,true)
  canvas.addEventListener('pointerup',e=>{
    if(shapeKeyPointer?.id===e.pointerId){
      const p=shapeKeyPointer;shapeKeyPointer=null;e.preventDefault();e.stopImmediatePropagation()
      if(e.button===0&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<=5)shapeKeyCage.pick(e.clientX,e.clientY)
      return
    }
    if(editLinearPointer?.id===e.pointerId){
      e.preventDefault();e.stopImmediatePropagation()
      if(e.button===0&&sameProportionalViewStamp(editLinearPointer.view,currentProportionalView())){
        releaseEditLinearPointer();handlers.linearPointer?.('confirm',localPoint(e),e.shiftKey)
      }else cancelEditLinearPointer()
      return
    }
    if(lassoPointer){
      e.stopImmediatePropagation();e.preventDefault()
      if(lassoPointer.id===e.pointerId){
        const p=lassoPointer
        if(p.entry==='persistent'&&!p.dragged){
          const click=Math.hypot(e.clientX-p.x,e.clientY-p.y)<5&&selectLassoTool&&lasso.acceptClick(e)
          lasso.cancel();releaseLassoPointer()
          if(click)hits(e)
        }else{lasso.release(e,localCirclePoint(e));lasso.cancel();releaseLassoPointer()}
      }
      return
    }
    if(circle.isActive()){circle.up(e);if(!circle.isActive())paintIdleCircle(e);modalClick=null;pointer=null;e.stopImmediatePropagation();return}
    if(cursorClick?.id===e.pointerId){
      const cy=cursorClick;cursorClick=null;e.stopImmediatePropagation()
      if(e.button===2&&!cy.blocked&&Math.hypot(e.clientX-cy.x,e.clientY-cy.y)<5&&tool==='select'&&!sceneView&&!grab&&!busy&&!moving&&handlers.canPlaceCursor?.())placeCursorAt(e)
      return
    }
    if(modalClick===e.pointerId){modalClick=null;e.stopImmediatePropagation();return}if(sceneView){endFilmDrag();e.stopImmediatePropagation();return}if(boxDrag?.id===e.pointerId){e.stopImmediatePropagation();endBox(e)}},true)
  canvas.addEventListener('contextmenu',e=>{
    if(shapeKeyCage.active()){e.preventDefault();e.stopImmediatePropagation();return}
    if(lassoPointer||performance.now()<lassoRightUntil){e.preventDefault();e.stopImmediatePropagation();return}
    if(circle.isActive()){e.preventDefault();return}
    if(tool==='loop'||tool==='box'||performance.now()<rightModalUntil){e.preventDefault();return}
    if(e.button===2&&!e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&
       tool==='select'&&!busy&&!moving&&!sceneView){
      // Preserve existing edit-local coordinates; Object uses the trusted
      // canvas event and client coordinates, never a new right-click pick.
      const opened=display==='edit'?handlers.contextMenu?.(localPoint(e)):
        display==='object'?handlers.objectContextMenu?.(e):false
      if(opened){e.preventDefault();e.stopImmediatePropagation()}
    }
  },true)
  canvas.addEventListener('pointerdown',down)
  canvas.addEventListener('pointerup',up)
  canvas.addEventListener('pointercancel',()=>{cancelEditLinearPointer();cancelTransformDrag();lasso.cancel();releaseLassoPointer();circle.leave();knife.cancel();modalClick=null;cursorClick=null;if(handlers.linearActive?.())handlers.linearPointer?.('cancel');endFilmDrag();navGesture=null;pointer=null;if(grab)endGrab(false);if(boxDrag){clearBox();handlers.cancelBox?.()}if(tool==='loop'){resetLoop();handlers.cancelCut?.()}})
  canvas.addEventListener('pointermove',e=>{if(tool==='loop'&&!e.buttons) hits(e,true)})
  canvas.addEventListener('lostpointercapture',e=>{if(editLinearPointer?.id===e.pointerId)cancelEditLinearPointer();if(lassoPointer?.id===e.pointerId){lasso.cancel();releaseLassoPointer()}if(cursorClick?.id===e.pointerId)cursorClick=null
    if(boxDrag?.id===e.pointerId&&(boxDrag.objectScope||boxDrag.persistent)){clearBox();handlers.cancelBox?.()}})
  canvas.addEventListener('blur',()=>{lasso.cancel();releaseLassoPointer();if(!circle.isActive())paintCircleIndicator(null)})
  canvas.addEventListener('pointerleave',()=>{lasso.cancel();circle.leave();paintCircleIndicator(null);knife.leave();if(tool==='loop'&&!loopSlide)ringPreview(null)})
  const size=new ResizeObserver(aspect);size.observe(host);aspect();view('iso',true)
  function captureCurrentProjectionView(){
    if(quadNavigation||sceneView||moving||grab||host.clientWidth!==aspectWidth||host.clientHeight!==aspectHeight)return null
    return captureProjectionView(camera,aspectWidth,aspectHeight)
  }
  function currentNativePose(){
    if(sceneView)return null
    camera.updateMatrixWorld()
    return exportViewPose(camera.quaternion.toArray(),orbit.target.toArray(),apparentSpan(),
      lens,clipStart,clipEnd,camera.isOrthographicCamera)
  }
  return {setReferenceImages,setMesh,setState,setShapeKeyCage:(data,index,onPick)=>{shapeKeyPointer=null;shapeKeyCage.set(data,index,onPick);frame()},enterQuadView,exitQuadView,isQuadView:()=>!!quadNavigation,clearCubePlacement:cubePlacement.clear,hoveredLinkedElement,isLassoSelecting:()=>lasso.isActive()||!!lassoPointer,checkLassoSelect:lasso.check,cancelLassoSelect:lasso.cancel,releaseLassoPointer,beginCircleSelect,isCircleSelecting:circle.isActive,checkCircleSelect:circle.check,finishCircleSelect:circle.finish,circleSelectKey:circle.key,beginKnife:knife.begin,clearKnife:knife.clean,confirmKnife:knife.confirm,vertexSlideBasis,duplicatePlacementBasis,extrusionBasis,currentNativePose,currentProjectionView:()=>projectionViewObserver.read(captureCurrentProjectionView()),changeLoopCuts,confirmLoop,loopSlideNumberKey,linearPreview,insetPreview,weldPreview,duplicatePreview,insetBasis,linearPointerBasis,viewAxis:()=>blender(camera.getWorldDirection(new T.Vector3()).negate()),view,project,nativeView,stepPan,stepRoll,stepOpposite,alignActiveView,stepOrbit,focus,frameAll,frameSelected,localView,beginGrab,beginObjectGrab,cancelTransformDrag,releaseEditLinearPointer,beginProportionalViewGuard,checkProportionalViewGuard,clearProportionalViewGuard,setProportionalWeights,cancelProportionalGrab,hasProportionalGrab:()=>!!grab?.proportional,grabKey,hasGrab:()=>!!grab,showSceneCamera,filmAction,close(){exitQuadView(false);referenceImages.dispose();cubePlacement.close();canvas.removeEventListener('keydown',quadViewKey,true);canvas.removeEventListener('keydown',boxSpaceDown,true);canvas.removeEventListener('keyup',boxSpaceUp,true);canvas.removeEventListener('blur',boxSpaceBlur);canvas.removeEventListener('blur',interruptObjectBox);linkedWindow?.removeEventListener('blur',interruptObjectBox);linkedWindow?.removeEventListener('resize',interruptObjectBox);linkedWindow?.removeEventListener('blur',clearLinkedPointer);linkedWindow?.removeEventListener('blur',cancelObjectGrab);linkedWindow?.removeEventListener('blur',cancelTransformDrag);linkedWindow?.removeEventListener('blur',cancelEditLinearPointer);releaseEditLinearPointer();linkedWindow?.removeEventListener('resize',clearLinkedPointer);lasso.cancel();releaseLassoPointer();lassoGuide.remove();circle.finish();circleGuide.remove();knife.close();size.disconnect();orbit.dispose();configureObjectScaleAxes({X:0,Y:1,Z:2});configureRotateViewRing(true);tx.dispose();axisGuide.dispose();clear();clearInsetPreview();weldPreview(null);duplicatePreview(null);clearContext();shapeKeyCage.clear();renderer.dispose();renderer.domElement.remove();marquee.remove();cameraBorder.remove();cursorMarker.remove();objectOrigins.close();edgeMeasurements.close();faceMeasurements.close();edgeAngles.close();faceAngles.close();elementIndices.close();proportionalCircle.remove();extrudeHandle.remove();insetHandle.remove();cancelAnimationFrame(scheduled)}}
}
