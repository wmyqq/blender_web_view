<script setup>
import {captureNativeSelectScope,createNativeObjectSelectionController,nativeSelectRows} from './modules/ui-30-object-select/native-select-ui.mjs'
import {createNativeObjectSelectHttp} from './modules/ui-30-object-select/native-select-http.mjs'
import {currentNativeQuadAppBinding,subscribeCurrentNativeQuadAppBinding} from './modules/ui-30-object-select/native-select-quad-app-binding.mjs'
import {createNativeQuadAppGate,createNativeSelectAppControllerRouter} from './modules/ui-30-object-select/native-select-quad-app-gate.mjs'
import {createProportionalSession,proportionalScope,nextProportionalRadius,proportionalWheelSteps} from './modules/mesh-23/proportional-session.mjs' 
import ImportImageNotice from './modules/core-07/ImportImageNotice.vue'
import {importImageWarning} from './modules/core-07/import-diagnostics.mjs'
import {getKeyboardContext} from './modules/ui-03/keyboard-context.mjs'
import {routeShortcut} from './modules/ui-03/shortcut-router.mjs'
import GridFillDialog from './modules/mesh-25/GridFillDialog.vue'
import VertexBevelDialog from './modules/mesh-26/VertexBevelDialog.vue'
import IndividualInsetDialog from './modules/mesh-28/IndividualInsetDialog.vue'
import {individualInsetEligibility,sameIndividualInsetScope,individualInsetDefaults,individualInsetCommand,validIndividualInsetReceipt} from './modules/mesh-28/individual-inset-ui.mjs'
import CheckerSelectionDialog from './modules/mesh-30/CheckerSelectionDialog.vue'
import {checkerEligibility,checkerDefaults,sameCheckerScope,checkerRequest,validCheckerReply} from './modules/mesh-30/checker-selection.mjs'
import ShrinkFattenDialog from './modules/mesh-31/ShrinkFattenDialog.vue'
import {shrinkFattenEligibility,sameShrinkFattenScope,shrinkFattenDefaults,shrinkFattenCommand,validShrinkFattenReceipt} from './modules/mesh-31/shrink-fatten-ui.mjs'
import BisectDialog from './modules/mesh-32/BisectDialog.vue'
import {bisectEligibility,sameBisectScope,bisectDefaults,bisectCommand,validBisectReceipt} from './modules/mesh-32/bisect-ui.mjs'
import ToSphereDialog from './modules/mesh-33/ToSphereDialog.vue'
import {sphereScope,sameSphereScope,sphereDefaults,sphereCommand,validSphereReceipt} from './modules/mesh-33/to-sphere.mjs'
import {planarizeFacesEligibility,planarizeFacesCommand,validPlanarizeFacesReceipt} from './modules/mesh-36/planarize-faces-ui.mjs'
import SplitNonplanarDialog from './modules/mesh-37/SplitNonplanarDialog.vue'
import {splitNonplanarEligibility,sameSplitNonplanarScope,splitNonplanarDefaults,splitNonplanarCommand,validSplitNonplanarReceipt} from './modules/mesh-37/split-nonplanar-ui.mjs'
import DegenerateDissolveDialog from './modules/mesh-39/DegenerateDissolveDialog.vue'
import {degenerateDissolveEligibility,sameDegenerateDissolveScope,degenerateDissolveDefaults,degenerateDissolveCommand,validDegenerateDissolveReceipt} from './modules/mesh-39/degenerate-dissolve-ui.mjs'
import SolidifyFacesDialog from './modules/mesh-40/SolidifyFacesDialog.vue'
import {solidifyFacesEligibility,sameSolidifyFacesScope,solidifyFacesDefaults,solidifyFacesCommand,validSolidifyFacesReceipt} from './modules/mesh-40/solidify-faces.mjs'
import OutsetDialog from './modules/mesh-42/OutsetDialog.vue'
import {outsetEligibility,sameOutsetScope,outsetDefaults,outsetCommand,validOutsetReceipt} from './modules/mesh-42/outset-ui.mjs'
import IndividualExtrudeDialog from './modules/mesh-27/IndividualExtrudeDialog.vue'
import ExtrudeNormalsDialog from './modules/mesh-35/ExtrudeNormalsDialog.vue'
import {extrudeNormalsEligibility,sameExtrudeNormalsScope,extrudeNormalsDefaults,extrudeNormalsCommand,validExtrudeNormalsReceipt} from './modules/mesh-35/extrude-normals-ui.mjs'
import DeleteLooseDialog from './modules/mesh-38/DeleteLooseDialog.vue'
import {deleteLooseEligibility,sameDeleteLooseScope,deleteLooseDefaults,deleteLooseCommand,validDeleteLooseReceipt} from './modules/mesh-38/delete-loose-ui.mjs'
import SpinWireDialog from './modules/mesh-41/SpinWireDialog.vue'
import {spinWireEligibility,sameSpinWireScope,spinWireDefaults,spinWireCommand,validSpinWireReceipt} from './modules/mesh-41/spin-wire-ui.mjs'
import {collapseEligibility,validCollapseReceipt,sameCollapseScope} from './modules/mesh-43/collapse-ui.mjs'
import {deleteLoopEligibility,sameDeleteLoopScope,validDeleteLoopReceipt} from './modules/mesh-44/delete-loop-ui.mjs'
import {createDeleteLoopController} from './modules/mesh-44/delete-loop-controller.mjs'
import {captureWireScope,sameWireBase,wireEligibility,sameWireScope,validWireReceipt,wireOverlay} from './modules/mesh-45-46/wire-proof-ui.mjs'
import {createWireProofController} from './modules/mesh-45-46/wire-proof-controller.mjs'
import {createCollapseController} from './modules/mesh-43/collapse-controller.mjs'
import {individualExtrudeEligibility,sameIndividualExtrudeScope,individualExtrudeDefaults,individualExtrudeCommand,validIndividualExtrudeReceipt} from './modules/mesh-27/individual-extrude-ui.mjs'
import {vertexBevelEligibility,sameVertexBevelScope,vertexBevelDefaults,vertexBevelCommand,validVertexBevelReceipt} from './modules/mesh-26/vertex-bevel-ui.mjs'
import {gridFillEligibility,sameGridScope,gridFillDefaults,gridFillCommand,validGridFillReceipt} from './modules/mesh-25/grid-fill-ui.mjs'
import ModifierAddMenu from './modules/ui-07/ModifierAddMenu.vue'
import ModifierControlLayout from './modules/ui-07/ModifierControlLayout.vue'
import {missingModifierPanel} from './modules/ui-07/modifier-control-layout.mjs'
import {dispatchModifierIntent} from './modules/ui-07/modifier-add-menu.mjs'
import {captureKnifeScope,knifeCommand,validKnifeReceipt,knifeContextBlock} from './modules/mesh-21/knife-write.mjs'
import {knifePathCommand,validKnifePathReceipt} from './modules/mesh-22/knife-path-write.mjs'
import {knifeFoldedCommand,validKnifeFoldedReceipt} from './modules/mesh-24/folded-write.mjs'
import SubdivisionPanel from './modules/mod-07/SubdivisionPanel.vue'
import PlanarDecimatePanel from './modules/mod-12/PlanarDecimatePanel.vue'
import EdgeSplitPanel from './modules/mod-11/EdgeSplitPanel.vue'
import WeldPanel from './modules/mod-10/WeldPanel.vue'
import TriangulatePanel from './modules/mod-08/TriangulatePanel.vue'
import VertexGroupsPanel from './modules/mesh-20/VertexGroupsPanel.vue'
import {readMaterialSlots} from './modules/mat-01/material-slots-ui.mjs'
import {materialSlotActivationEligibility,materialSlotActivationCommand} from './modules/mat-02/material-slot-activation.mjs'
import {materialAssignEligibility,materialAssignCommand} from './modules/mat-03/material-slot-assign.mjs'
import MaterialCreateDialog from './modules/mat-06/MaterialCreateDialog.vue'
import {DEFAULT_MATERIAL_CREATE_HEX,materialCreateEligibility,materialCreateCommand,sameMaterialCreateScope} from './modules/mat-06/material-slot-create.mjs'
import MaterialColorDialog from './modules/mat-07/MaterialColorDialog.vue'
import {materialColorEditEligibility,materialColorEditCommand,sameMaterialColorEditScope} from './modules/mat-07/material-slot-color.mjs'
import {materialSlotSelectionEligibility,materialSlotSelectionUrl,createMaterialSlotSelectionReader} from './modules/mat-08/material-slot-selection.mjs'
import MaterialAttachDialog from './modules/mat-09/MaterialAttachDialog.vue'
import {materialReuseEligibility,sameMaterialReuseScope,materialReuseRequestContext,readMaterialReuseCatalog,materialReuseCommand,validMaterialReuseQuery} from './modules/mat-09/material-slot-attach.mjs'
import MaterialSlotRenameDialog from './modules/mat-11/MaterialSlotRenameDialog.vue'
import {materialRenameEligibility,materialRenameCommand,sameMaterialRenameScope,matchesMaterialRenameReceipt} from './modules/mat-11/material-slot-rename.mjs'
import MaterialSlotRemoveDialog from './modules/mat-10/MaterialSlotRemoveDialog.vue'
import {materialRemoveEligibility,materialRemoveCommand,sameMaterialRemoveScope,matchesMaterialRemoveReceipt} from './modules/mat-10/material-slot-remove.mjs'
import {materialMoveEligibility,materialMoveCommand,matchesMaterialMoveReceipt} from './modules/mat-14/material-slot-move.mjs'
import MaterialSlotLinkModeDialog from './modules/mat-15/MaterialSlotLinkModeDialog.vue'
import {materialLinkModeEligibility,materialLinkModeConfirmationCurrent,materialLinkModeCommand,matchesMaterialLinkModeReceipt} from './modules/mat-15/material-slot-link-mode.mjs'
import {materialEmptyAddEligibility,materialEmptyAddCommand,matchesMaterialEmptyAddReceipt} from './modules/mat-16/material-slot-empty-add.mjs'
import MaterialCreateBindDialog from './modules/mat-18/MaterialCreateBindDialog.vue'
import {materialCreateBindEligibility,sameMaterialCreateBindScope,materialCreateBindCommand,matchesMaterialCreateBindReceipt} from './modules/mat-18/material-slot-create-bind.mjs'
import MaterialBindDialog from './modules/mat-17/MaterialBindDialog.vue'
import {materialBindEligibility,sameMaterialBindScope,materialBindRequestContext,readMaterialBindCatalog,materialBindCommand,matchesMaterialBindReceipt} from './modules/mat-17/material-slot-bind.mjs'
import MaterialSlotsPanel from './modules/mat-01/MaterialSlotsPanel.vue'
import UvViewer from './modules/uv-01/UvViewer.vue'
import UvResetDialog from './modules/uv-09/UvResetDialog.vue'
import {uvResetEligibility,sameUvResetScope,uvResetCommand} from './modules/uv-09/uv-reset.mjs'
import UvPinDialog from './modules/uv-08/UvPinDialog.vue'
import {uvPinEligibility,sameUvPinScope,captureUvPinSession,uvPinCommand} from './modules/uv-08/uv-pin.mjs'
import UvRenameDialog from './modules/uv-07/UvRenameDialog.vue'
import {uvRenameEligibility,sameUvRenameScope,uvRenameCommand,shouldFollowUvRename} from './modules/uv-07/uv-rename.mjs'
import UvAverageScaleDialog from './modules/uv-06/UvAverageScaleDialog.vue'
import {uvAverageScaleEligibility,sameUvAverageScaleScope,uvAverageScaleCommand} from './modules/uv-06/uv-average-scale.mjs'
import UvPackDialog from './modules/uv-05/UvPackDialog.vue'
import {uvPackEligibility,sameUvPackScope,parseUvPackMargin,uvPackCommand,UV_PACK_OPTIONS} from './modules/uv-05/uv-pack.mjs'
import UvActivateDialog from './modules/uv-04/UvActivateDialog.vue'
import {uvActivateEligibility,sameUvActivateScope,uvActivateCommand,shouldFollowUvWrite} from './modules/uv-04/uv-activate.mjs'
import UvCreateDialog from './modules/uv-03/UvCreateDialog.vue'
import {uvCreateEligibility,sameUvCreateScope,uvCreateCommand,preserveUvPickHistory} from './modules/uv-03/uv-create.mjs'
import UvUnwrapDialog from './modules/uv-02/UvUnwrapDialog.vue'
import {uvUnwrapEligibility,sameUnwrapScope,unwrapCommand} from './modules/uv-02/uv-unwrap.mjs'
import {readUvGeometry,visibleFaceHighlight,acceptUvReply} from './modules/uv-01/uv-view.mjs'
import ModifierStackPanel from './modules/mod-16/ModifierStackPanel.vue'
import ArrayPanel from './modules/mod-06/ArrayPanel.vue'
import BevelPanel from './modules/mod-05/BevelPanel.vue'
import MirrorNumberField from './modules/ui-02/NumberField.vue'
import {mirrorDistanceDragMax} from './modules/mod-03/mirror-distance.mjs'
import {cycleTransformAxis} from './mesh-transform-axis.mjs'
import {version as appRelease} from '../package.json'
import {blenderReference,blenderSourceLink,runtimeSummary,runtimeBuildSummary} from './release-meta.mjs'
import {duplicateTypedOffset} from './duplicate-placement.mjs'
import {computed,nextTick,onMounted,onUnmounted,ref,watch,shallowRef,toRaw} from 'vue'
import {viewport} from './viewport.js'
import ViewportMenuBranch from './ViewportMenuBranch.vue'
import {viewportSelectTree} from './viewport-select-menu.mjs'
import {nativeDimensions,printLength,dimensionDraftValues,dimensionDraftToNative} from './native-length.mjs'
import {itemSelectionCenter} from './item-selection-center.mjs'
import {orientationAvailable} from './face-orientation.mjs'
import {pickMeshElement,switchMeshSelection} from './mesh-selection-domains.mjs'
import {shortestPathScope,shortestPathRequest,validateShortestPathReceipt} from './modules/mesh-29/shortest-path-selection.mjs'
import {loopRegion} from './modules/mesh-06/loop-region.mjs'
import {regionBoundary} from './modules/mesh-05/region-boundary.mjs'
import {selectionStatus} from './modules/core-05/selection-status.mjs'
import {invertMeshSelection} from './invert-selection.mjs'
import {similarEdgeFaceCounts} from './edge-by-face-count.mjs'
import {similarEdgeDirections} from './edge-by-direction.mjs'
import {similarEdgeLengths} from './edge-by-length.mjs'
import {similarFaceMaterials} from './face-by-material.mjs'
import {similarFaceNormals} from './face-by-normal.mjs'
import {similarFaceMetric} from './face-by-area.mjs'
import {facesBySides} from './face-by-sides.mjs'
import {linkedSelection,linkedPickSelection} from './linked-select.mjs'
import {expandBoundaryLoops} from './boundary-loop.mjs'
import {chooseSlideRail} from './slide-rail.mjs'
import {menuResults,stepMenuSelection} from './menu-search.mjs'
import {applyEdgeSelection,edgeSelection} from './edge-selection.mjs'
import {bevelWheelSteps} from './bevel-wheel.mjs'
import {localViewTarget,inLocalView} from './local-view.mjs'
import {placeShadePie,shadeSlots,shadeArrow,shadeSize} from './shade-pie.mjs'
import {pieSize,snapPieLayout,snapSlots} from './snap-pie.mjs'
import {nativeObjectSnapSlots,captureNativeObjectSnap,sameNativeObjectSnap,nativeObjectSnapAction} from './modules/ui-native-object-snap/native-object-snap.mjs'
import {axisScaleProjection,pointerTransform} from './pointer-transform.js'
import {gizmoEndpoints} from './view-camera.js'
import Icon from './Icon.vue'
import {blendDownloadName} from './blend-filename.mjs'
import {blendSaveKey,blendOpenKey} from './blend-save-key.mjs'
import Timeline from './Timeline.vue'
import {frameQueue,latestQueue} from './frame-queue.js'
import {activeSelected,emptySelection,pickObject,invertVisibleObjects,setObjectSelectionAll} from './object-selection.js'
import ReadOnlyObject from './ReadOnlyObject.vue'
import MeshWriteNotice from './modules/core-11/MeshWriteNotice.vue'
import {meshWriteNotice,showLegacySharedMeshHint} from './modules/core-11/mesh-write-notice.mjs'
import {canSelectObject,isVisibleSupportedObject,outlinerRange,rowKey,visibleObjectRows} from './outliner-range.js'
import {booleanReturnTarget} from './boolean-return.mjs'
import {derivePanels,findWorkspace} from './native-layout.js'
import AreaDock from './modules/ui-01/AreaDock.vue'
import ObjectAddMenu from './modules/ui-05/ObjectAddMenu.vue'
import ObjectContextMenu from './modules/ui-object-context/ObjectContextMenu.vue'
import {captureObjectContext,sameObjectContext,objectContextAllowed,objectContextOriginAllowed,objectContextSnapAllowed,canOpenObjectContext,objectContextSnapRows} from './modules/ui-object-context/object-context.mjs'
import {captureObjectShadeScope,sameObjectShadeScope,objectShadeAllowed,objectShadeCommand,validObjectShadeReceipt} from './modules/core-16/object-shading-ui.mjs'
import {captureKeepOffsetScope,sameKeepOffsetScope,keepOffsetPreflightCommand,acceptKeepOffsetPreflight,keepOffsetCancelCommand,createKeepOffsetAuthority} from './modules/snap-keep-offset/keep-offset-ui.mjs'
import {captureIndividualSnapScope,sameIndividualSnapScope,individualSnapPreflightCommand,acceptIndividualSnapPreflight,individualSnapCancelCommand,createIndividualSnapAuthority} from './modules/snap-individual/individual-snap-ui.mjs'
import {captureActiveSnapScope,sameActiveSnapScope,activeSnapPreflightCommand,acceptActiveSnapPreflight,activeSnapCancelCommand,createActiveSnapAuthority} from './modules/snap-to-active/active-snap-ui.mjs'
import ObjectStockAngleDialog from './modules/core-22-auto-smooth-angle/ObjectStockAngleDialog.vue'
import {captureStockAngleScope,captureStockAngleIntent,stockAnglePreflightCommand,acceptStockAnglePreflight,stockAngleCancelCommand,stockAngleCancelApproved,createStockAngleAuthority} from './modules/core-22-auto-smooth-angle/auto-smooth-angle-ui.mjs'
import ObjectAutoSmoothDialog from './modules/core-21-auto-smooth/ObjectAutoSmoothDialog.vue'
import ObjectAutoSmoothReadback from './modules/core-21-auto-smooth/ObjectAutoSmoothReadback.vue'
import {autoSmoothDefaultAngle,captureAutoSmoothScope,sameAutoSmoothScope,captureAutoSmoothIntent,autoSmoothPreflightCommand,acceptAutoSmoothPreflight,autoSmoothCancelCommand,autoSmoothCancelApproved,createAutoSmoothAuthority,captureAutoSmoothReadback,autoSmoothViewportMesh} from './modules/core-21-auto-smooth/auto-smooth-ui.mjs'
import GeometryOriginDialog from './modules/geometry-origin/GeometryOriginDialog.vue'
import OriginToGeometryDialog from './modules/core-23-origin-to-geometry/OriginToGeometryDialog.vue'
import {captureOriginToGeometryScope,sameOriginToGeometryScope,originToGeometryPreflightCommand,acceptOriginToGeometryPreflight,originToGeometryCancelCommand,createOriginToGeometryAuthority} from './modules/core-23-origin-to-geometry/origin-to-geometry-ui.mjs'
import OriginToSurfaceDialog from './modules/core-24-origin-to-surface/OriginToSurfaceDialog.vue'
import OriginToVolumeDialog from './modules/core-25-origin-to-volume/OriginToVolumeDialog.vue'
import {createOriginToVolumeUiDraft} from './modules/core-25-origin-to-volume/origin-to-volume-ui-draft.mjs'
import {originToVolumeUiAdapter} from './modules/core-25-origin-to-volume/origin-to-volume-contract.mjs'
import {volumeOpenSelector,observeVolumePortals,volumeScopeFingerprint,sameVolumeEntryScope,createVolumeRmbBridge} from './modules/core-25-origin-to-volume/volume-portal-guard.mjs'
import {captureOriginToSurfaceScope,sameOriginToSurfaceScope,originToSurfacePreflightCommand,acceptOriginToSurfacePreflight,originToSurfaceCancelCommand,createOriginToSurfaceAuthority} from './modules/core-24-origin-to-surface/origin-to-surface-ui.mjs'
import {captureGeometryOriginScope,sameGeometryOriginScope,geometryOriginPreflightCommand,acceptGeometryOriginPreflight,geometryOriginCancelCommand,createGeometryOriginAuthority} from './modules/geometry-origin/geometry-origin-ui.mjs'
import ViewNavigationPie from './modules/ui-view-pie/ViewNavigationPie.vue'
import {canOpenViewPie,viewPieActions} from './modules/ui-view-pie/view-pie.mjs'
import TransformPivotPie from './modules/ui-pivot-pie/TransformPivotPie.vue'
import {canOpenPivotPie,pivotActions} from './modules/ui-pivot-pie/pivot-pie.mjs'
import {canOpenModePie,modePieActions} from './modules/ui-mode-pie/mode-pie.mjs'
import MergePointerMenu from './modules/ui-merge-menu/MergePointerMenu.vue'
import EdgePointerMenu from './modules/ui-edge-menu/EdgePointerMenu.vue'
import {edgeMenuAllowed,canOpenEdgeMenu} from './modules/ui-edge-menu/edge-menu.mjs'
import SimilarPointerMenu from './modules/ui-similar-menu/SimilarPointerMenu.vue'
import {similarAllowed,canOpenSimilarMenu} from './modules/ui-similar-menu/similar-menu.mjs'
import VertexPointerMenu from './modules/ui-vertex-menu/VertexPointerMenu.vue'
import {vertexMenuAllowed,canOpenVertexMenu} from './modules/ui-vertex-menu/vertex-menu.mjs'
import FacePointerMenu from './modules/ui-face-menu/FacePointerMenu.vue'
import {faceMenuAllowed,canOpenFaceMenu} from './modules/ui-face-menu/face-menu.mjs'
import DeletePointerMenu from './modules/ui-delete-menu/DeletePointerMenu.vue'
import {captureDeleteScope,sameDeleteScope,deleteAllowed,canOpenDeleteMenu} from './modules/ui-delete-menu/delete-menu.mjs'
import {captureMergeScope,sameMergeScope,mergeAllowed,canOpenMergeMenu} from './modules/ui-merge-menu/merge-menu.mjs'
import {canOpenMeshAdd} from './modules/ui-05/add-menu.mjs'
import ObjectDeleteDialog from './modules/core-object-delete/ObjectDeleteDialog.vue'
import {captureObjectDeleteScope,sameObjectDeleteScope,objectDeletePreflightCommand,validObjectDeletePreflight,confirmedObjectDeleteCommand,validObjectDeleteConfirmedReceipt,objectDeletePreserveCancelCommand} from './modules/core-object-delete/object-delete-ui.mjs'
import {DropdownMenuRoot,DropdownMenuTrigger,DropdownMenuPortal,DropdownMenuContent,DropdownMenuItem,DropdownMenuLabel,
  MenubarRoot,MenubarMenu,MenubarTrigger,MenubarPortal,MenubarContent,MenubarItem,MenubarSeparator,MenubarSub,MenubarSubTrigger,MenubarSubContent,MenubarLabel,
  TabsRoot,TabsList,TabsTrigger,TabsContent,
  DialogRoot,DialogTrigger,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose,
  CollapsibleRoot,CollapsibleTrigger,CollapsibleContent} from 'reka-ui'
const filePicker=ref(null),host=ref(null), state=shallowRef(null), busy=ref(false), status=ref('正在连接 Blender…'), err=ref('')
const objectDeleteOpen=ref(false)
const edgeMenuRequest=shallowRef(null)
const faceMenuRequest=shallowRef(null)
const vertexMenuRequest=shallowRef(null)
const objectContextRequest=shallowRef(null)
const objectKeepOffsetOwner=shallowRef(null)
const objectIndividualSnapOwner=shallowRef(null)
const objectActiveSnapOwner=shallowRef(null)
const geometryOriginOwner=shallowRef(null)
const originToGeometryOwner=shallowRef(null)
const originToSurfaceOwner=shallowRef(null)
const originToVolumeOwner=shallowRef(null)
const nativeObjectSnapMode=ref(false),nativeObjectSnapOpen=ref(false),nativeObjectSnapOwner=shallowRef(null)
const autoSmoothOwner=shallowRef(null)
const stockAngleOwner=shallowRef(null)
const subdivideWireState=shallowRef(Object.freeze({phase:'idle',stage:''})),extrudeVertexState=shallowRef(Object.freeze({phase:'idle',stage:''}))
const extrudeVertexDraft=shallowRef(null)
const wirePreviewOwner=computed(()=>subdivideWireState.value.phase!=='idle'?'subdivide-wire':
  extrudeVertexDraft.value||extrudeVertexState.value.phase!=='idle'?'extrude-vertex':null)
const importNotice=ref(''), vertexGroupDocumentEpoch=ref(0)
const online=ref(false), mode=ref('v'), tool=ref('select'), sel=ref([]), multi=ref(false)
const xray=ref(false),wire=ref(true), mirror=ref(true), camera=ref('iso'), axis=ref('Z'), amount=ref(.5)
const coord=ref([0,0,0]), name=ref(''), menu=ref(false), objectSelection=shallowRef(emptySelection())
const activeName=computed(()=>objectSelection.value.active)
const pickedName=computed(()=>activeSelected(objectSelection.value)||'')
const objectPicked=computed(()=>objectSelection.value.selected.length===1&&pickedName.value===name.value&&!!name.value)
const activeUnselected=computed(()=>!!activeName.value&&!pickedName.value&&objectSelection.value.selected.length>0)
const readOnlyObject=computed(()=>state.value?.objects?.find(o=>o.name===pickedName.value&&o.inspection)||null)
const modelLocked=computed(()=>objectSelection.value.selected.length>1||activeUnselected.value||!!readOnlyObject.value)
const localTarget=ref(null),localBrowserPose=shallowRef(null)
const workspace=ref('layout'), propTab=ref('object'), query=ref(''), display=ref('object'),
  pos=ref([0,0,0]), rot=ref(null), scale=ref([1,1,1]), operand=ref(''), boolOp=ref('DIFFERENCE'),
  projection=ref('persp'), shading=ref('SOLID'),shadeMenu=ref(false), grid=ref(true), referenceSpace=ref('Layout'), mirrorId=ref(''), mirrorDetails=ref(false)
const mirrorDefaults=()=>({axes:[true,false,false],bisect:[false,false,false],flip:[false,false,false],clipping:true,merge:true,mergeDistance:.001,bisectDistance:.001})
const mirrorDraft=ref(mirrorDefaults())
const mirrorOptions=computed(()=>mesh.value?.modifierInfo?.filter(m=>m.kind==='MIRROR')||[])
// Panel preferences are local to the open document; they are not saved in the .blend.
const workspacePanelState=new Map()
const workspaceViewportState=new Map()
const defaultPropertyTab=key=>key==='model'?'tool':key==='inspect'?'mods':'object'
const workspaces=[['layout','布局'],['model','建模'],['inspect','检查']]
const primitives=[['plane','平面'],['cube','立方体'],['circle','圆轮廓'],['uv_sphere','UV 球体'],['ico_sphere','棱角球'],
  ['cylinder','圆柱体'],['cone','圆锥体'],['torus','圆环体'],['grid','网格平面'],['monkey','猴头（Suzanne）'],['empty','空网格']]
const menubarValue=ref(''),addDialog=ref(false),addDraft=ref(null)
const primitiveLabels={size:'尺寸',vertices:'顶点数',radius:'半径',depth:'深度',radius1:'底部半径',radius2:'顶部半径',end_fill_type:'封口方式',fill_type:'填充方式',segments:'经向段数',ring_count:'纬向环数',subdivisions:'细分级数',major_segments:'主环段数',minor_segments:'截面段数',major_radius:'主环半径',minor_radius:'截面半径',x_subdivisions:'X 向细分',y_subdivisions:'Y 向细分'}
const integerProps=new Set(['vertices','segments','ring_count','subdivisions','major_segments','minor_segments','x_subdivisions','y_subdivisions'])
const fillOptions=[['NGON','N 边形'],['TRIFAN','三角扇'],['NOTHING','无']]
const inCamera=ref(false)
const framePreview=shallowRef(null),pendingFrame=ref(null)
const previewing=computed(()=>framePreview.value!==null||pendingFrame.value!==null)
const shownFrame=computed(()=>framePreview.value ? framePreview.value.timeline.frame+framePreview.value.timeline.subframe : null)
const frameCamera=computed(()=>{
  const doc=framePreview.value||state.value
  const layout=findWorkspace(doc?.layout||[],referenceSpace.value)
  return layout?.view?.localCamera||doc?.sceneCamera
})
const addOptionEntries=computed(()=>Object.entries(addDraft.value?.params||{}).filter(([k])=>k!=='uv'))
const addName=computed(()=>primitives.find(([kind])=>kind===addDraft.value?.kind)?.[1]||'几何体')
const contextTabs=[['tool','wrench','工具'],['object','logo','对象'],['mesh','grid','网格数据'],['mods','stack','修改器'],['material','material','材质']]
const nativeNames={VIEW_3D:'3D 视口',OUTLINER:'大纲视图',PROPERTIES:'属性编辑器',DOPESHEET_EDITOR:'动画摄影表',
  TIMELINE:'时间轴',IMAGE_EDITOR:'图像编辑器',TEXT_EDITOR:'文本编辑器',NODE_EDITOR:'节点编辑器'}
const gizmo=shallowRef({}), slip=ref(null), slipDigits=ref(""), slipInvalid=ref(false), loopCount=ref(1), numericTransform=shallowRef(null), numericStage=ref('')
watch(tool,t=>{if(t!=='loop'){slip.value=null;slipDigits.value="";slipInvalid.value=false;loopCount.value=1}})
const layouts=computed(()=>state.value?.layout||[])
const nativeLayout=computed(()=>findWorkspace(layouts.value,referenceSpace.value))
const activeLayout=computed(()=>findWorkspace(layouts.value,workspace.value==='model'?'Modeling':'Layout'))
const panels=computed(()=>derivePanels(activeLayout.value))
const dock=ref(null),maxViewport=ref(false)
const paneKey=computed(()=>JSON.stringify([workspace.value,activeLayout.value?.screen,panels.value]))
function canChangeDock(){return !busy.value&&!numericTransform.value&&!insetActive.value&&
  !extrudeGesture.value&&!slideVertexGesture.value&&!duplicatePlacement.value&&
  tool.value!=='loop'&&tool.value!=='box'&&!vp?.hasGrab()}
function resetPanels(){return dock.value?.reset()}
function mergeTimelinePanel(){return !previewing.value&&dock.value?.mergeTimeline()}
const collapsedCollections=shallowRef(new Set()),outlinerAnchor=ref(null)
const outliner=computed(()=>{
  const q=query.value.trim().toLowerCase(), map=new Map()
  for(const item of state.value?.objects||[]){
    if(q&&!item.name.toLowerCase().includes(q))continue
    for(const c of new Set(item.collections?.length?item.collections:['场景对象'])){
      if(!map.has(c))map.set(c,[])
      map.get(c).push(item)
    }
  }
  return [...map.entries()].sort(([a],[b])=>a.localeCompare(b))
})
const forbiddenObjectPicks=computed(()=>new Set((state.value?.objects||[]).filter(o=>!canSelectObject(o)).map(o=>o.name)))
const visibleRows=computed(()=>visibleObjectRows(outliner.value,collapsedCollections.value))
function setCollectionOpen(group,open){
  const closed=new Set(collapsedCollections.value)
  if(open)closed.delete(group);else closed.add(group)
  collapsedCollections.value=closed
}
const operands=computed(()=>(state.value?.objects||[]).filter(o=>o.kind==='MESH'&&o.name!==name.value))
const boolInspect=shallowRef(null),boolInspectState=ref(''),showCutter=ref(true),quickBoolDisplay=shallowRef(null)
const joinDialog=ref(false),joinDraft=shallowRef(null),joinResult=shallowRef(null),joinStage=ref('')
const operandWire=computed(()=>{
  if(joinDialog.value&&joinResult.value)return joinResult.value.source
  if(!showCutter.value)return ''
  if(propTab.value==='mods')return operand.value
  const q=quickBoolDisplay.value
  return q?.object===name.value&&webBool.value?.operand===q.operand?q.operand:''
})
const boundsLabels={DISJOINT:'不重叠',TOUCHING:'接触或重叠体积接近零',SAME_BOUNDS:'相同',
  CUTTER_BOUNDS_INSIDE:'切割体包围盒在目标内',TARGET_BOUNDS_INSIDE:'目标包围盒在切割体内',OVERLAP:'部分重叠',NO_BOUNDS:'至少一个网格为空'}
const checks=[['boundary','开口边'],['nonManifold','其他非流形边'],['inconsistent','绕序冲突边'],
  ['isolated','孤立点'],['degenerate','退化面']]
const webBool=computed(()=>mesh.value?.modifierInfo?.find(m=>m.kind==='BOOLEAN'&&m.name==='Web Boolean'))
const cutterRoute=shallowRef(null)
watch(()=>objectSelection.value.active,active=>{
  if(cutterRoute.value&&active!==cutterRoute.value.cutter)cutterRoute.value=null
},{flush:'sync'})
const cutterReturnTarget=computed(()=>booleanReturnTarget(cutterRoute.value,state.value?.objects,objectSelection.value))
const canReturnFromCutter=computed(()=>!!cutterReturnTarget.value&&online.value&&!busy.value&&display.value==='object'&&
  !previewing.value&&!inCamera.value&&!localTarget.value&&!numericTransform.value)
async function returnFromCutter(){
  if(!canReturnFromCutter.value||vp?.hasGrab())return
  const owner=cutterReturnTarget.value
  await openObject(owner)
  if(name.value===owner&&objectSelection.value.active===owner){
    propTab.value='mods'
    host.value?.querySelector('canvas')?.focus({preventScroll:true})
  }
}
const savedCutter=computed(()=>operands.value.find(o=>o.name===webBool.value?.operand))
const canOpenSavedCutter=computed(()=>{
  const o=savedCutter.value
  return writable.value&&display.value==='object'&&!localTarget.value&&!numericTransform.value&&
    !!o?.editable&&!o.viewportGloballyHidden&&(canSelectObject(o)||o.viewportHidden===true)
})
async function openSavedCutter(){
  if(!canOpenSavedCutter.value||vp?.hasGrab())return
  const target=savedCutter.value.name,owner=name.value
  if(savedCutter.value.viewportHidden&&!(await edit('visibility',{target,hidden:false,requireSelectable:true})))return
  await openObject(target)
  if(name.value===target&&objectSelection.value.active===target){
    cutterRoute.value={owner,cutter:target}
    propTab.value='object'
    host.value?.querySelector('canvas')?.focus()
  }
}
const canChangeBooleanVisibility=computed(()=>writable.value&&display.value==='object'&&!numericTransform.value&&
  !localTarget.value&&webBool.value?.solver==='EXACT'&&webBool.value?.operation==='DIFFERENCE'&&!!webBool.value?.operand)
function changeBooleanVisibility(channel){
  if(!canChangeBooleanVisibility.value||!webBool.value)return
  const enabled=channel==='viewport'?!webBool.value.showViewport:!webBool.value.showRender
  if(channel==='viewport')mirror.value=true
  return edit('boolean_visibility',{modifier:webBool.value.name,channel,enabled})
}
const mirrorTogglable=computed(()=>mirrorOptions.value.length===1?mirrorOptions.value[0]:null)
const canChangeMirrorVisibility=computed(()=>writable.value&&display.value==='object'&&!numericTransform.value&&
  !localTarget.value&&!!mirrorTogglable.value&&!mirrorTogglable.value.mirror?.mirrorObject)
function changeMirrorVisibility(channel){
  if(!canChangeMirrorVisibility.value)return
  const mod=mirrorTogglable.value
  const enabled=channel==='viewport'?!mod.showViewport:!mod.showRender
  if(channel==='viewport')mirror.value=true
  return edit('mirror_visibility',{modifier:mod.name,channel,enabled})
}
const boolApplied=computed(()=>webBool.value?.operand===operand.value&&webBool.value?.operation===boolOp.value)
const boolCounts=computed(()=>{const m=mesh.value?.evaluated;return m?[m.vertices.length,m.edges.length,m.faces.length]:null})
const modes=[['v','点','1'],['e','边','2'],['f','面','3']]
// Blender 4.3.2 VIEW3D_MT_view_viewpoint groups: Camera; Top/Bottom; Front/Back; Right/Left.
const axisViewGroups=[
  [['top','顶视',['Top View','俯视'],'Num7'],['bottom','底视',['Bottom View','仰视'],'Ctrl Num7']],
  [['front','前视',['Front View','正视'],'Num1'],['back','后视',['Back View','Rear View'],'Ctrl Num1']],
  [['side','右视',['Right View','侧视'],'Num3'],['left','左视',['Left View'],'Ctrl Num3']],
]
const mesh=computed(()=>state.value?.mesh)
const solidifyId=ref(''), solidifyDraft=ref(null), solidifyThickness=ref(null), solidifyOffset=ref(null)
const solidifyOptions=computed(()=>mesh.value?.modifierInfo?.filter(m=>m.kind==='SOLIDIFY')??[])
const selectedSolidify=computed(()=>solidifyOptions.value.find(m=>m.name===solidifyId.value)??solidifyOptions.value[0])
const canSolidify=computed(()=>writable.value&&display.value==='object'&&!numericTransform.value&&!localTarget.value)
const solidifyContext=computed(()=>JSON.stringify([name.value,state.value?.revision,selectedSolidify.value?.name]))
watch([solidifyContext,selectedSolidify],()=>{
  const m=selectedSolidify.value
  solidifyDraft.value=m?{...m.solidify,showViewport:m.showViewport}:null
},{immediate:true})
watch(name,()=>{solidifyId.value=''})
const solidifyPatch=computed(()=>{
  const m=selectedSolidify.value,d=solidifyDraft.value
  if(!m||!d)return {}
  const old={...m.solidify,showViewport:m.showViewport}
  return Object.fromEntries(Object.entries(d).filter(([k,v])=>typeof v==='boolean'?v!==old[k]:
    Math.abs(v-old[k])>1e-7*Math.max(Math.abs(v),Math.abs(old[k]))))
})
async function addSolidify(){
  if(!canSolidify.value||solidifyOptions.value.length>=3||vp?.hasGrab())return
  const prior=new Set(solidifyOptions.value.map(m=>m.name))
  if(await edit('solidify',{method:'add'})){
    solidifyId.value=solidifyOptions.value.find(m=>!prior.has(m.name))?.name??''
    mirror.value=true
  }
}
const validSolidifyDraft=computed(()=>solidifyThickness.value?.draftValid!==false&&solidifyOffset.value?.draftValid!==false)
function saveSolidify(){
  if(!validSolidifyDraft.value||!canSolidify.value||!selectedSolidify.value||vp?.hasGrab()||!Object.keys(solidifyPatch.value).length)return
  mirror.value=true
  return edit('solidify',{method:'update',modifier:selectedSolidify.value.name,settings:solidifyPatch.value})
}
const bevelModifiers=computed(()=>mesh.value?.modifierInfo?.filter(m=>m.kind==='BEVEL')??[])
function writeBevel(modifier,settings){
  if(!canSolidify.value||vp?.hasGrab())return
  mirror.value=true
  return edit('bevel_modifier',modifier?{method:'update',modifier,settings}:{method:'add'})
}
const arrayModifiers=computed(()=>mesh.value?.modifierInfo?.filter(m=>m.kind==='ARRAY')??[])
function writeArray(modifier,settings){
  if(!canSolidify.value||vp?.hasGrab())return
  mirror.value=true
  return edit('array_modifier',modifier?{method:'update',modifier,settings}:{method:'add'})
}
const planarDecimateModifiers=computed(()=>mesh.value?.modifierInfo?.filter(m=>m.kind==='DECIMATE'&&m.planarDecimate)??[])
function writePlanarDecimate(modifier,settings){
  if(!canSolidify.value||vp?.hasGrab())return
  return edit('planar_decimate_modifier',modifier?{method:'update',modifier,settings}:{method:'add'})
}
const edgeSplitModifiers=computed(()=>mesh.value?.modifierInfo?.filter(m=>m.kind==='EDGE_SPLIT')??[])
function writeEdgeSplit(modifier,settings){
  if(!canSolidify.value||vp?.hasGrab())return
  return edit('edge_split_modifier',modifier?{method:'update',modifier,settings}:{method:'add'})
}
const weldModifiers=computed(()=>mesh.value?.modifierInfo?.filter(m=>m.kind==='WELD')??[])
function writeWeldModifier(modifier,settings){
  if(!canSolidify.value||vp?.hasGrab())return
  return edit('weld_modifier',modifier?{method:'update',modifier,settings}:{method:'add'})
}
const triangulateModifiers=computed(()=>mesh.value?.modifierInfo?.filter(m=>m.kind==='TRIANGULATE')??[])
function writeTriangulate(modifier,settings){
  if(!canSolidify.value)return
  return edit('triangulate_modifier',modifier?{method:'update',modifier,settings}:{method:'add'})
}
const subdivisionModifiers=computed(()=>mesh.value?.modifierInfo?.filter(m=>m.kind==='SUBSURF')??[])
function writeSubdivision(modifier,settings){
  if(!canSolidify.value||vp?.hasGrab())return
  mirror.value=true
  return edit('subdivision_modifier',modifier?{method:'update',modifier,settings}:{method:'add'})
}
function modifierAddLiveState(){
  return {object:name.value,epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,
    enabled:canSolidify.value&&!modelLocked.value&&!mesh.value?.objectHidden&&!vp?.hasGrab()&&
      propTab.value==='mods'&&tool.value==='select'&&!insetActive.value&&!extrudeActive.value&&!slideVertexActive.value&&
      !duplicateElementsActive.value&&!duplicatePlacement.value&&!regionPending.value&&!meshContextOpen.value&&!opSearchOpen.value,
    stack:mesh.value?.modifierInfo,faceCount:mesh.value?.count?.[2]}
}
const modifierAddState=computed(()=>modifierAddLiveState())
const modifierMoreOpen=ref(false)
watch([name,vertexGroupDocumentEpoch],()=>{modifierMoreOpen.value=false},{flush:'sync'})
function revealModifierControls(kind){
  if(missingModifierPanel(mesh.value?.modifierInfo,kind))modifierMoreOpen.value=true
}
function acceptModifierAdd(intent){
  if(globalThis.document?.querySelector('[role="alertdialog"][data-state="open"],[role="dialog"][data-state="open"],[role="menu"][data-state="open"]'))return
  return dispatchModifierIntent(intent,modifierAddLiveState,{
    ARRAY:()=>writeArray(),BEVEL:()=>writeBevel(),DECIMATE:()=>writePlanarDecimate(),EDGE_SPLIT:()=>writeEdgeSplit(),
    MIRROR:()=>edit('mirror',{enabled:true}),SOLIDIFY:addSolidify,SUBSURF:()=>writeSubdivision(),
    TRIANGULATE:()=>writeTriangulate(),WELD:()=>writeWeldModifier()
  })
}
function moveModifierStack(payload){
  if(!canSolidify.value||vp?.hasGrab()||mesh.value?.modifierStackOrderBlock!==null)return
  mirror.value=true
  return edit('modifier_stack_move',payload)
}
const canVertexGroup=computed(()=>writable.value&&!mesh.value?.objectHidden&&!numericTransform.value&&
  !localTarget.value&&tool.value==='select'&&!insetActive.value&&!slideVertexActive.value&&!duplicateElementsActive.value)
const vertexGroupEditing=computed(()=>canVertexGroup.value&&display.value==='edit'&&mode.value==='v')
function writeVertexGroup(payload){
  if(!canVertexGroup.value||vp?.hasGrab()||mesh.value?.vertexGroupInfo?.block!==null)return
  if(payload.method!=='create'){
    if(!vertexGroupEditing.value||!Array.isArray(payload.ids))return
    const hidden=new Set(mesh.value.hidden?.v??[])
    const visible=[...new Set(sel.value.filter(id=>!hidden.has(id)))].sort((a,b)=>a-b)
    if(payload.ids.length!==visible.length||!payload.ids.every((id,index)=>id===visible[index]))return
  }
  mirror.value=true
  return edit('vertex_group',payload)
}
function selectVertexGroup(groupName){
  if(!vertexGroupEditing.value||vp?.hasGrab()||mesh.value?.vertexGroupInfo?.block!==null)return false
  const group=mesh.value.vertexGroupInfo.groups.find(g=>g.name===groupName)
  if(!group)return false
  const hidden=new Set(mesh.value.hidden?.v??[])
  sel.value=group.members.map(row=>row[0]).filter(id=>Number.isInteger(id)&&id>=0&&id<mesh.value.vertices.length&&!hidden.has(id))
  status.value='顶点组：'+sel.value.length+' 个可见顶点 · 未写入存档'
  return true
}
const statusMeshCounts=computed(()=>selectionStatus(mesh.value,mode.value,sel.value,{
  editing:display.value==='edit'&&objectPicked.value,previewing:previewing.value,
}))
const writable=computed(()=>!!mesh.value?.editable&&!mesh.value?.tooLarge&&online.value&&!busy.value&&!inCamera.value&&!previewing.value&&objectPicked.value)
const canWriteObjectTransform=computed(()=>writable.value||!!mesh.value?.sharedObjectTransform&&!mesh.value?.tooLarge&&
  display.value==='object'&&online.value&&!busy.value&&!inCamera.value&&!previewing.value&&objectPicked.value&&!modelLocked.value)
const edgeSelectReady=computed(()=>writable.value&&display.value==='edit'&&mode.value==='e'&&tool.value==='select'&&
  !mesh.value?.objectHidden&&!numericTransform.value&&!insetDialog.value&&!weldDialog.value&&!deleteDialog.value&&!dissolveDialog.value&&!snapDialog.value&&
  !insetGesture.value&&!cursorDialog.value)
const edgeSelectionSeed=computed(()=>edgeSelectReady.value&&sel.value.length===1?sel.value[0]:null)
const labels={v:'点',e:'边',f:'面'}
let vp, auth, ticker
const faceOrientation=ref(false),solidColorType=ref('SINGLE'),solidColorOpen=ref(false)
const canShowFaceOrientation=computed(()=>objectPicked.value&&!mesh.value?.objectHidden&&!!mesh.value?.tri?.length&&
  orientationAvailable(mesh.value?.matrix,{shading:shading.value,camera:inCamera.value,timeline:previewing.value,xray:display.value==='edit'&&xray.value}))
function toggleFaceOrientation(){if(canShowFaceOrientation.value)faceOrientation.value=!faceOrientation.value}
function syncViewport(){vp?.setState({mode:mode.value,sel:sel.value,tool:tool.value,wire:wire.value,shading:shading.value,materialType:solidColorType.value,previewing:previewing.value,faceOrientation:faceOrientation.value&&canShowFaceOrientation.value,mirror:mirror.value,cursor:!numericTransform.value&&!previewing.value?cursorWorld.value:null,objectSelection:previewing.value?emptySelection():objectSelection.value,busy:busy.value||objectDeleteOpen.value||!!numericTransform.value,display:previewing.value?'object':display.value,grid:grid.value,xray:xray.value,operandWire:operandWire.value,forbiddenObjectPicks:forbiddenObjectPicks.value})}
watch([mode,sel,tool,wire,shading,solidColorType,objectPicked,faceOrientation,canShowFaceOrientation,mirror,busy,objectDeleteOpen,display,grid,xray,operandWire,previewing,objectSelection,()=>!!numericTransform.value],syncViewport,{flush:'post'})
function setMode(m){
  if(numericTransform.value||mode.value===m)return
  const ids=display.value==='edit'?switchMeshSelection(mesh.value,mode.value,m,sel.value):[]
  mode.value=m
  sel.value=ids
  if(tool.value==='place')tool.value='select'
}
// Bulk selection and domain changes do not invent a click history.
const meshPickHistory=shallowRef([])
const activeMeshElement=computed(()=>meshPickHistory.value.at(-1)??null)
const vertexPickOrder=computed(()=>mode.value==='v'&&meshPickHistory.value.length===sel.value.length?meshPickHistory.value:null)
watch([sel,mode,display],()=>{meshPickHistory.value=[]},{flush:'sync'})
function choose(id,extend){
  if(display.value!=='edit')return
  const next=pickMeshElement(mesh.value,mode.value,sel.value,meshPickHistory.value,id,extend||multi.value)
  if(!next)return
  sel.value=next.selected
  meshPickHistory.value=next.history
}
function chooseEdges(seed,kind,extend=false){
  if(!edgeSelectReady.value||seed===null||vp?.hasGrab())return
  const result=edgeSelection(mesh.value,seed,kind)
  if(!result.length)return
  sel.value=applyEdgeSelection(sel.value,result,extend)
  err.value=''
  status.value=(kind==='ring'?'边环':'边循环')+'：'+result.length+' 条边'+(extend?' · 共选 '+sel.value.length+' 条':'')
}
const canSelectLinked=computed(()=>edgeSelectReady.value&&sel.value.length>0||
  (writable.value&&display.value==='edit'&&mode.value!=='e'&&tool.value==='select'&&
   !mesh.value?.objectHidden&&!numericTransform.value&&sel.value.length>0))
function selectLinkedMesh(){
  if(!canSelectLinked.value||insetActive.value||slideVertexActive.value||vp?.hasGrab())return false
  const ids=linkedSelection(mesh.value,mode.value,sel.value)
  if(!ids.length)return false
  sel.value=ids
  status.value='相连选择：'+ids.length+' '+labels[mode.value]+' · 未写入存档'
  return true
}
// Native L/Shift+L are cursor-pick add/subtract, not the Ctrl+L seed route.
// This first Web subset intentionally refuses faces, X-Ray, overlapping hits
// and modifier cages rather than pretending the native GPU picker is identical.
function selectHoveredLinked(e){
  const canvas=host.value?.querySelector('canvas')
  if(!canvas||e.target!==canvas||canvas.ownerDocument?.activeElement!==canvas||e.code!=='KeyL'||
     e.defaultPrevented||e.isComposing||e.keyCode===229||e.repeat||e.ctrlKey||e.metaKey||e.altKey||
     !canTopologyPreview.value||!mesh.value||mesh.value.objectHidden||localTarget.value||
     pointerMenuConflict('linked')||modePieModalPresent()||vp?.hasGrab())return false
  if(!['v','e'].includes(mode.value)||xray.value||shading.value!=='SOLID'||mesh.value.modifierInfo?.length||mesh.value.evaluated){
    status.value='悬停相连选择仅支持实心点/边、原网格（无修改器）；面接缝、X-Ray 与重叠拾取未接入'
    return true
  }
  const source=mesh.value,seed=vp?.hoveredLinkedElement?.(source,toRaw(source),mode.value)
  if(!Number.isSafeInteger(seed)){
    status.value='请悬停一个明确可见的点或边；未改变选区（重叠拾取不支持）'
    return true
  }
  const result=linkedPickSelection(source,mode.value,seed,sel.value,meshPickHistory.value,e.shiftKey===true)
  if(!result){status.value='当前点或边没有可遍历的可见连通分量；未改变选区';return true}
  if(result.selected.length!==sel.value.length||result.selected.some((id,i)=>id!==sel.value[i])){
    sel.value=result.selected
    meshPickHistory.value=result.history
  }
  status.value=(e.shiftKey?'取消相连选择：':'增加相连选择：')+result.component.length+' '+labels[mode.value]+' · 未写入存档'
  return true
}
const canSelectNonManifold=computed(()=>edgeSelectReady.value&&Array.isArray(mesh.value?.nonManifoldEdges))
function selectNonManifoldEdges(){
  if(!canSelectNonManifold.value||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||vp?.hasGrab())return false
  const edges=mesh.value.nonManifoldEdges
  sel.value=applyEdgeSelection(sel.value,edges,true)
  status.value='非流形边：'+edges.length+' 条 · 共选 '+sel.value.length+' 条 · 未写入存档'
  return true
}
const canSelectLoose=computed(()=>writable.value&&display.value==='edit'&&tool.value==='select'&&
  !mesh.value?.objectHidden&&!numericTransform.value&&Array.isArray(mesh.value?.looseGeometry?.[mode.value]))
function selectLooseGeometry(){
  if(!canSelectLoose.value||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||vp?.hasGrab())return false
  const ids=mesh.value.looseGeometry[mode.value]
  sel.value=[...ids]
  status.value='松散几何：'+ids.length+' '+labels[mode.value]+' · 已替换选区 · 未写入存档'
  return true
}
const bySidesDialog=ref(false), sideCount=ref(4), sideCompare=ref('EQUAL'), sideExtend=ref(true)
const canSelectBySides=computed(()=>writable.value&&display.value==='edit'&&mode.value==='f'&&tool.value==='select'&&
  !mesh.value?.objectHidden&&!numericTransform.value)
const sideMatches=computed(()=>bySidesDialog.value&&canSelectBySides.value?facesBySides(mesh.value,sideCount.value,sideCompare.value):null)
function openBySides(){
  if(!canSelectBySides.value||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||vp?.hasGrab())return false
  sideCount.value=4;sideCompare.value='EQUAL';sideExtend.value=true
  bySidesDialog.value=true
  return true
}
function applyBySides(){
  const ids=sideMatches.value
  if(!ids)return
  sel.value=sideExtend.value?[...new Set([...sel.value,...ids])]:ids
  status.value='按边数选面：'+ids.length+' 面 · 共选 '+sel.value.length+' 面 · 未写入存档'
  bySidesDialog.value=false
}
const areaDialog=ref(false), areaThreshold=ref(0.01), faceMetric=ref('AREA')
const metricLabel=computed(()=>faceMetric.value==='NORMAL'?'法线方向':faceMetric.value==='PERIMETER'?'周长':'面积')
const metricUnit=computed(()=>faceMetric.value==='NORMAL'?'度':faceMetric.value==='PERIMETER'?'Blender 单位':'Blender 单位²')
const canSelectArea=computed(()=>canSelectBySides.value&&sel.value.length>0&&Array.isArray(mesh.value?.matrix))
const areaMatches=computed(()=>areaDialog.value&&canSelectArea.value?
  (faceMetric.value==='NORMAL'?similarFaceNormals(mesh.value,sel.value,areaThreshold.value):
   similarFaceMetric(mesh.value,sel.value,areaThreshold.value,faceMetric.value)):null)
function openSimilarFaceMetric(metric){
  if(!canSelectArea.value||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||vp?.hasGrab())return false
  faceMetric.value=metric;areaThreshold.value=metric==='NORMAL'?1.8:0.01;areaDialog.value=true;return true
}
function applySimilarArea(){
  const ids=areaMatches.value
  if(!ids)return
  sel.value=[...new Set([...sel.value,...ids])]
  status.value='相似'+metricLabel.value+'：'+ids.length+' 面 · 共选 '+sel.value.length+' 面 · 未写入存档'
  areaDialog.value=false
}
const canSelectEdgeLength=computed(()=>edgeSelectReady.value&&sel.value.length>0&&Array.isArray(mesh.value?.matrix))
const edgeLengthDialog=ref(false), edgeLengthTolerance=ref(0.01)
const edgeLengthMatches=computed(()=>edgeLengthDialog.value&&canSelectEdgeLength.value?
  similarEdgeLengths(mesh.value,sel.value,edgeLengthTolerance.value):null)
function openSimilarEdgeLength(){
  if(!canSelectEdgeLength.value||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||vp?.hasGrab())return false
  edgeLengthTolerance.value=0.01;edgeLengthDialog.value=true;return true
}
function applySimilarEdgeLength(){
  const ids=edgeLengthMatches.value
  if(!ids)return
  sel.value=[...new Set([...sel.value,...ids])]
  status.value='相似边长：'+ids.length+' 条 · 共选 '+sel.value.length+' 条 · 未写入存档'
  edgeLengthDialog.value=false
}
const edgeDirectionDialog=ref(false), edgeDirectionDegrees=ref(1.8)
const edgeDirectionMatches=computed(()=>edgeDirectionDialog.value&&canSelectEdgeLength.value?
  similarEdgeDirections(mesh.value,sel.value,edgeDirectionDegrees.value):null)
function openSimilarEdgeDirection(){
  if(!canSelectEdgeLength.value||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||vp?.hasGrab())return false
  edgeDirectionDegrees.value=1.8;edgeDirectionDialog.value=true;return true
}
function applySimilarEdgeDirection(){
  const ids=edgeDirectionMatches.value
  if(!ids)return
  sel.value=[...new Set([...sel.value,...ids])]
  status.value='相似边方向：'+ids.length+' 条 · 共选 '+sel.value.length+' 条 · 未写入存档'
  edgeDirectionDialog.value=false
}
const canSelectEdgeFaceCount=computed(()=>edgeSelectReady.value&&sel.value.length>0&&Array.isArray(mesh.value?.edgeFaceCounts))
const edgeFaceCountDialog=ref(false), edgeFaceCountCompare=ref('EQUAL')
const edgeFaceCountMatches=computed(()=>edgeFaceCountDialog.value&&canSelectEdgeFaceCount.value?
  similarEdgeFaceCounts(mesh.value.edgeFaceCounts,sel.value,edgeFaceCountCompare.value):null)
function openSimilarEdgeFaceCount(){
  if(!canSelectEdgeFaceCount.value||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||vp?.hasGrab())return false
  edgeFaceCountCompare.value='EQUAL';edgeFaceCountDialog.value=true;return true
}
function applySimilarEdgeFaceCount(){
  const ids=edgeFaceCountMatches.value
  if(!ids)return
  sel.value=[...new Set([...sel.value,...ids])]
  status.value='相邻面数量：匹配 '+ids.length+' 条 · 共选 '+sel.value.length+' 条 · 未写入存档'
  edgeFaceCountDialog.value=false
}
const canSelectMaterial=computed(()=>canSelectBySides.value&&sel.value.length>0&&Array.isArray(mesh.value?.faceMaterialKeys))
function selectBySimilarMaterial(){
  if(!canSelectMaterial.value||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||vp?.hasGrab())return false
  const ids=similarFaceMaterials(mesh.value,sel.value)
  if(!ids?.length){status.value='所选可见面没有可匹配的材质 · 选区未更改';return true}
  sel.value=[...new Set([...sel.value,...ids])]
  status.value='相同材质：'+ids.length+' 面 · 共选 '+sel.value.length+' 面 · 未写入存档'
  return true
}
const canSelectBoundary=computed(()=>edgeSelectReady.value&&sel.value.length>0)
function selectBoundaryLoops(){
  if(!canSelectBoundary.value||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||vp?.hasGrab())return false
  const edges=expandBoundaryLoops(mesh.value,sel.value)
  if(!edges?.length){
    status.value='选区含非边界、断开或隐藏的边 · 原选择没有改变'
    return false
  }
  sel.value=edges
  status.value='闭合边界环：'+edges.length+' 条边 · 未写入存档'
  return true
}
const canConvertFaceRegion=computed(()=>canInvertMeshSelection.value&&mode.value==='f'&&sel.value.length>0&&
  !regionPending.value&&!insetActive.value&&!slideVertexActive.value&&!duplicateElementsActive.value)
function selectFaceRegionBoundary(){
  if(!canConvertFaceRegion.value||vp?.hasGrab())return false
  const boundary=regionBoundary(mesh.value,sel.value)
  mode.value='e'
  sel.value=boundary
  err.value=''
  status.value='面选区转边界边：'+boundary.length+' 条边 · 未写入存档'
  return true
}
const canSelectLoopRegion=computed(()=>canInvertMeshSelection.value&&mode.value==='e'&&sel.value.length>0&&
  !regionPending.value&&!insetActive.value&&!slideVertexActive.value&&!duplicateElementsActive.value)
function selectLoopRegion(larger=false){
  if(!canSelectLoopRegion.value||vp?.hasGrab())return false
  const edges=loopRegion(mesh.value,sel.value,larger)
  sel.value=edges
  err.value=''
  status.value=(larger?'边界环选择较大区域':'边界环选内部区域')+'：'+edges.length+' 条边 · 未写入存档'
  return true
}
function selectAll(){
  if(display.value==='object')return selectObjects(true)
  if(!canInvertMeshSelection.value||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||vp?.hasGrab()||!mesh.value?.vertices)return false
  const key=({v:'vertices',e:'edges',f:'faces'})[mode.value]
  const hidden=new Set(mesh.value.hidden?.[mode.value]||[])
  sel.value=mesh.value[key].map((_,i)=>i).filter(i=>!hidden.has(i))
  return true
}
const canInvertMeshSelection=computed(()=>writable.value&&display.value==='edit'&&tool.value==='select'&&!mesh.value?.objectHidden&&!numericTransform.value)
function invertCurrentMeshSelection(){
  if(!canInvertMeshSelection.value||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||vp?.hasGrab())return false
  const ids=invertMeshSelection(mesh.value,mode.value,sel.value)
  if(!ids)return false
  sel.value=ids
  status.value='反选：'+ids.length+' '+labels[mode.value]+' · 未写入存档'
  return true
}
const regionPending=ref(false),sharpAdjustment=shallowRef(null),sharpDialog=ref(false),sharpAngleDraft=ref(30)
const mirrorAdjustment=shallowRef(null),mirrorDialog=ref(false),mirrorAxesDraft=ref([]),mirrorExtendDraft=ref(false)
const mirrorAxes=['X','Y','Z']
let regionEpoch=0
watch([sel,mode,display,tool,name,workspace,previewing,inCamera,()=>state.value?.revision],()=>{
  regionEpoch++
  sharpAdjustment.value=null
  sharpDialog.value=false
  mirrorAdjustment.value=null
  mirrorDialog.value=false
},{flush:'sync'})
const canSelectRegion=computed(()=>canInvertMeshSelection.value&&sel.value.length>0&&!regionPending.value)
const canSelectSharp=computed(()=>canInvertMeshSelection.value&&mode.value==='e'&&!regionPending.value)
const validSharpAngle=computed(()=>typeof sharpAngleDraft.value==='number'&&Number.isFinite(sharpAngleDraft.value)&&
  sharpAngleDraft.value>=0.01&&sharpAngleDraft.value<=180)
function showSharpAdjustment(){
  if(!sharpAdjustment.value||!canSelectSharp.value||vp?.hasGrab())return false
  sharpAngleDraft.value=sharpAdjustment.value.angle
  sharpDialog.value=true
  return true
}
function adjustSharp(){
  const original=sharpAdjustment.value
  if(!original||!validSharpAngle.value||!canSelectSharp.value)return
  if(selectRegion('SHARP',original.base,sharpAngleDraft.value))sharpDialog.value=false
}
const canAdjustMirror=computed(()=>!!mirrorAdjustment.value&&canInvertMeshSelection.value&&!regionPending.value)
function showMirrorAdjustment(){
  if(!canAdjustMirror.value||vp?.hasGrab())return false
  mirrorAxesDraft.value=[...mirrorAdjustment.value.axes]
  mirrorExtendDraft.value=mirrorAdjustment.value.extend
  mirrorDialog.value=true
  return true
}
function adjustMirror(){
  const original=mirrorAdjustment.value
  if(!canAdjustMirror.value||!mirrorAxesDraft.value.length)return
  if(selectRegion('MIRROR',original.base,30,{axes:mirrorAxes.filter(axis=>mirrorAxesDraft.value.includes(axis)),extend:mirrorExtendDraft.value}))mirrorDialog.value=false
}
function selectRegion(kind,base=sel.value,angle=30,mirror={axes:['X'],extend:false}){
  const allowed=kind==='SHARP'?canSelectSharp.value:kind==='MIRROR'?canInvertMeshSelection.value&&base.length>0&&!regionPending.value:canSelectRegion.value
  if(!allowed||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||vp?.hasGrab())return false
  const epoch=regionEpoch, revision=state.value.revision, object=name.value, activeMode=mode.value
  const seeds=[...base]
  const selection={mode:activeMode,kind,ids:seeds,...(kind==='SHARP'?{angle}:kind==='MIRROR'?mirror:{})}
  const label=kind==='SHARP'?'选择锐边（'+angle+'°）':kind==='MORE'?'扩大选区':kind==='MIRROR'?'选择镜像元素（局部 '+mirror.axes.join('/')+(mirror.extend?' · 保留原选':'')+'）':'缩小选区'
  regionPending.value=true
  void api('/api/select-region',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
    body:JSON.stringify({revision,object,selection})}).then(result=>{
    if(regionEpoch!==epoch||result.revision!==revision||result.object!==object||result.mode!==activeMode||result.kind!==kind||
       !canInvertMeshSelection.value||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||vp?.hasGrab())return
    if(!Array.isArray(result.ids)||result.ids.some(id=>!Number.isSafeInteger(id)))return
    sel.value=result.ids
    if(kind==='SHARP')sharpAdjustment.value={base:seeds,angle}
    if(kind==='MIRROR')mirrorAdjustment.value={base:seeds,...mirror}
    err.value=''
    status.value=label+'：'+result.ids.length+' '+labels[activeMode]+' · 未写入存档'
  }).catch(e=>{if(epoch===regionEpoch)err.value=label+'失败：'+e.message})
    .finally(()=>{regionPending.value=false})
  return true
}
const inversionObjects=computed(()=>(state.value?.objects||[]).filter(o=>canSelectObject(o)&&o.selectableInView===true).map(o=>o.name))
const canInvertObjectSelection=computed(()=>display.value==='object'&&online.value&&!busy.value&&!previewing.value&&!inCamera.value&&
  !localTarget.value&&tool.value==='select'&&!numericTransform.value&&inversionObjects.value.length>0)
function invertCurrentObjectSelection(){
  if(!canInvertObjectSelection.value||duplicatePlacement.value||vp?.hasGrab())return false
  void applyObjectSelection(invertVisibleObjects(objectSelection.value,inversionObjects.value))
  return true
}
function selectObjects(select){
  if(!canInvertObjectSelection.value||duplicatePlacement.value||vp?.hasGrab())return false
  void applyObjectSelection(setObjectSelectionAll(objectSelection.value,inversionObjects.value,select))
  return true
}
function deselectAll(){
  if(display.value==='object')return selectObjects(false)
  if(!canInvertMeshSelection.value||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||vp?.hasGrab())return false
  sel.value=[]
  status.value='已清空网格选择 · 未写入存档'
  return true
}
async function api(path,options){
  const r=await fetch(path,{cache:'no-store',signal:AbortSignal.timeout(32000),...options})
  const result=await r.json()
  if(!r.ok)throw Object.assign(new Error(result.error||'连接失败'),{code:r.status})
  return result
}
const uvOpen=ref(false),uvMap=ref(null),uvGeometry=shallowRef(null),uvLoading=ref(false),uvError=ref(null)
let uvViewIntent=0
const uvVisible=computed(()=>uvOpen.value&&!previewing.value&&!inCamera.value&&!localTarget.value)
const canOpenUv=computed(()=>online.value&&objectPicked.value&&!!mesh.value&&!busy.value&&!previewing.value&&
  !inCamera.value&&!localTarget.value&&!numericTransform.value&&tool.value==='select')
const uvInfo=computed(()=>objectPicked.value&&mesh.value?.uvInfo?
  mesh.value.uvInfo:{maps:[],active:null,block:'请选择一个网格对象'})
const uvRoleInfo=computed(()=>({render:uvInfo.value.maps.includes(mesh.value?.uvRoleInfo?.render)?mesh.value.uvRoleInfo.render:null,clone:uvInfo.value.maps.includes(mesh.value?.uvRoleInfo?.clone)?mesh.value.uvRoleInfo.clone:null}))
const uvScope=computed(()=>JSON.stringify([vertexGroupDocumentEpoch.value,name.value]))
let lastUvScope='',uvRequest=0
const uvViewKey=computed(()=>JSON.stringify([uvScope.value,uvMap.value]))
const uvSelectedFaces=computed(()=>visibleFaceHighlight({display:display.value,mode:mode.value,
  ids:sel.value,faces:mesh.value?.faces,hiddenIds:mesh.value?.hidden?.f??[]}))
function openUv(){
  if(!canOpenUv.value||vp?.hasGrab())return false
  if(!uvOpen.value){uvViewIntent++;uvOpen.value=true}
  return true
}
function closeUv(){
  if(uvOpen.value){uvViewIntent++;uvOpen.value=false}
  nextTick(()=>host.value?.querySelector('canvas')?.focus({preventScroll:true}))
}
function toggleUv(){if(uvOpen.value){closeUv();return true}return openUv()}
function chooseUvMap(map){if(uvInfo.value.maps.includes(map)&&map!==uvMap.value){uvViewIntent++;uvMap.value=map}}
watch([uvScope,uvInfo],([scope,info])=>{
  const maps=info?.maps??[]
  if(scope!==lastUvScope||!maps.includes(uvMap.value)){
    lastUvScope=scope;uvMap.value=maps.includes(info.active)?info.active:(maps[0]??null)
  }
},{immediate:true})
const uvRequestKey=computed(()=>uvVisible.value&&online.value&&objectPicked.value&&
  !uvInfo.value.block&&uvMap.value&&uvInfo.value.maps.includes(uvMap.value)&&Number.isSafeInteger(state.value?.revision)?
    JSON.stringify([vertexGroupDocumentEpoch.value,name.value,state.value.revision,uvMap.value]):null)
watch(uvRequestKey,async(key,_,onCleanup)=>{
  const request=++uvRequest
  uvGeometry.value=null;uvError.value=null;uvLoading.value=false
  if(!key)return
  const [epoch,object,revision,map]=JSON.parse(key)
  const captured={epoch,revision,object,uvMap:map,request}
  const ctrl=new AbortController()
  onCleanup(()=>ctrl.abort())
  uvLoading.value=true
  try{
    const params=new URLSearchParams({object,revision:String(revision),map,pins:'1'})
    const result=await api('/api/uv?'+params,{headers:{'X-Modeler-Token':auth},
      signal:AbortSignal.any([ctrl.signal,AbortSignal.timeout(15000)])})
    if(ctrl.signal.aborted||key!==uvRequestKey.value||request!==uvRequest)return
    if(!acceptUvReply(captured,{epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,
        object:name.value,uvMap:uvMap.value,request:uvRequest},result))throw Error('UV 响应版本不匹配')
    const geometry=readUvGeometry(result,mesh.value?.faces,mesh.value?.hidden?.f??null,mesh.value?.count?.[2])
    if(!geometry)throw Error('UV 数据与原始网格不匹配')
    uvGeometry.value=geometry
  }catch(e){if(!ctrl.signal.aborted&&request===uvRequest&&key===uvRequestKey.value)uvError.value=e.message}
  finally{if(request===uvRequest)uvLoading.value=false}
},{flush:'pre'})
watch([propTab,name,operand,()=>state.value?.revision],([tab,target,cutter,revision],_,onCleanup)=>{
  boolInspect.value=null;boolInspectState.value=''
  if(tab!=='mods'||!target||!cutter)return
  boolInspectState.value='正在检查原始网格…'
  const ctrl=new AbortController()
  const timer=setTimeout(async()=>{
    try{
      const result=await api('/api/boolean-diagnostics?object='+encodeURIComponent(target)+'&operand='+encodeURIComponent(cutter),
        {signal:AbortSignal.any([ctrl.signal,AbortSignal.timeout(5000)])})
      if(ctrl.signal.aborted)return
      if(result.revision===revision){boolInspect.value=result;boolInspectState.value=''}
      else boolInspectState.value='存档版本已变化，请重新读取后检查'
    }catch(e){if(!ctrl.signal.aborted)boolInspectState.value='检查失败：'+e.message}
  },120)
  onCleanup(()=>{clearTimeout(timer);ctrl.abort()})
})
const scrub=frameQueue(()=>state.value?.revision,job=>api('/api/preview-frame',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(result,error)=>{
  if(result){
    framePreview.value=result
    pendingFrame.value=null
    syncViewport()
    vp?.setMesh(autoSmoothViewportMesh(result),false,result.context||[])
    if(inCamera.value&&!vp?.showSceneCamera(frameCamera.value))leaveSceneCamera()
    status.value='Blender 帧预览 · 只读'
  }else{
    pendingFrame.value=null
    status.value=error.message
  }
})
function previewFrame(frame){
  if(localTarget.value){status.value='先退出局部视图，再预览帧';return}
  if(numericTransform.value||!state.value||!online.value||busy.value||!Number.isFinite(frame)||Math.abs(frame)>1048574)return
  sel.value=[];tool.value='select';addDialog.value=false
  pendingFrame.value=frame;syncViewport()
  scrub.submit(frame,name.value||null)
}
function restoreProjectFrame(){
  const hadPreview=previewing.value
  scrub.invalidate()
  framePreview.value=null;pendingFrame.value=null
  if(hadPreview&&state.value){
    syncViewport();vp?.setMesh(autoSmoothViewportMesh(state.value),false,state.value.context||[])
    if(inCamera.value&&!vp?.showSceneCamera(frameCamera.value))leaveSceneCamera()
    status.value='已返回存档帧'
  }
}
function accept(value,fit,selected=[]){
  if(localTarget.value&&(fit||value.mesh?.name!==localTarget.value||value.mesh?.objectHidden))exitLocalView()
  resetNumericPreview()
  numericTransform.value=null
  restoreProjectFrame()
  if(tool.value==='loop'||tool.value==='box'){tool.value='select';slip.value=null}
  const next=value.mesh?.name??''
  const candidates=new Set((value.objects||[]).filter(isVisibleSupportedObject).map(o=>o.name))
  if(!state.value||fit){
    collapsedCollections.value=new Set();outlinerAnchor.value=null
    const stored=value.objectSelection||pickObject(emptySelection(),next)
    objectSelection.value={active:candidates.has(stored.active)?stored.active:null,selected:stored.selected.filter(n=>candidates.has(n))}
  }else{
    const previous=objectSelection.value
    const edge=value.selectionRename
    const remap=n=>edge&&n===edge.from?edge.to:n
    const active=remap(previous.active)
    objectSelection.value={active:candidates.has(active)?active:null,
      selected:[...new Set(previous.selected.map(remap).filter(n=>candidates.has(n)))]}
    outlinerAnchor.value=remap(outlinerAnchor.value)
  }
  state.value=value;name.value=next
  sel.value=[];syncViewport();vp?.setMesh(autoSmoothViewportMesh(value),fit,value.context||[])
  sel.value=selected;syncViewport();online.value=true
  pos.value=(value.mesh?.position||[0,0,0]).map(x=>+x.toFixed(5))
  rot.value=value.mesh?.rotation?.map(x=>+x.toFixed(3))||null
  scale.value=(value.mesh?.scale||[1,1,1]).map(x=>+x.toFixed(5))
  const current=value.mesh?.modifierInfo?.find(m=>m.kind==='BOOLEAN'&&m.name==='Web Boolean')
  operand.value=current?.operand || value.objects?.find(o=>o.kind==='MESH'&&o.name!==name.value)?.name || ''
  boolOp.value=current?.operation||'DIFFERENCE'
  const nativeMirror=value.mesh?.modifierInfo?.filter(m=>m.kind==='MIRROR')||[]
  readMirror(nativeMirror.some(m=>m.name===mirrorId.value)?mirrorId.value:nativeMirror[0]?.name,value.mesh)
  if(fit){leaveSceneCamera();camera.value='iso';projection.value='persp'}
  else if(inCamera.value&&(!frameCamera.value?.projection||!vp?.showSceneCamera(frameCamera.value))){leaveSceneCamera()}
}
async function refresh(object=name.value,fit=!state.value){
  const result=await api('/api/state?object='+encodeURIComponent(object))
  const previousAuth=auth
  auth=result.token
  // Auth is a plain service token, not a reactive ref. Notify only the
  // optional quad lifecycle explicitly before publishing replacement state.
  if(previousAuth!==auth)nativeSelectQuadAuthEpoch.value++
  const first=!state.value
  accept(result,fit)
  if(first)restoreNative()
}
async function applyObjectSelection(selected,anchor=null){
  if(objectDeleteOpen.value||numericTransform.value||localTarget.value&&(selected.active!==localTarget.value||selected.selected.length!==1))return
  if(selected===objectSelection.value)return
  const object=state.value?.objects?.find(o=>o.name===selected.active)
  if(object?.kind==='MESH'&&selected.active!==name.value){
    busy.value=true;err.value=''
    try{await refresh(selected.active,false)}
    catch(e){err.value=e.message;return}
    finally{busy.value=false}
  }
  objectSelection.value=selected;outlinerAnchor.value=anchor;sel.value=[]
  if(display.value==='edit'&&!objectPicked.value)setDisplay('object')
  status.value=selected.selected.length
    ?'已选 '+selected.selected.length+' 个对象 · 活跃 '+selected.active+(activeUnselected.value?'（未选中）':'')
    :'已取消对象选择'
}
function openObject(target,gesture='replace'){
  if(objectDeleteOpen.value||busy.value||!online.value||previewing.value||inCamera.value||!inLocalView(localTarget.value,target))return
  const o=state.value?.objects?.find(o=>o.name===target)
  if(target!==null&&!canSelectObject(o))return
  if(display.value==='edit'&&(target===null||gesture!=='replace'))return
  return applyObjectSelection(pickObject(objectSelection.value,target,gesture))
}
function outlinerPick(group,target,event){
  if(busy.value||!online.value||previewing.value||inCamera.value||!inLocalView(localTarget.value,target))return
  if(localTarget.value&&(event.shiftKey||event.ctrlKey||event.metaKey))return
  const extend=event.ctrlKey||event.metaKey
  const key=rowKey(group,target)
  if(!visibleRows.value.some(r=>r.key===key))return
  if(display.value==='edit'&&(event.shiftKey||extend))return
  if(!event.shiftKey)return applyObjectSelection(pickObject(objectSelection.value,target,extend?'extend':'replace'),key)
  const result=outlinerRange(objectSelection.value,visibleRows.value,outlinerAnchor.value,key,extend)
  return applyObjectSelection(result.state,result.anchorKey)
}
async function importFile(event){
  const file=event.target.files[0];event.target.value=''
  if(!file||!online.value||busy.value)return
  if(!/\.blend$/i.test(file.name)||file.size>64*1024*1024){err.value='请选择不超过 64 MiB 的 .blend 文件';return}
  exitLocalView()
  busy.value=true;err.value='';status.value='Blender 正在打开文件…'
  try{
    const {importDiagnostics,...r}=await api('/api/import',{method:'POST',headers:{'Content-Type':'application/octet-stream',
      'X-Modeler-Token':auth,'X-Modeler-Revision':String(state.value.revision)},body:file})
    workspacePanelState.clear();workspaceViewportState.clear();query.value='';propTab.value=defaultPropertyTab(workspace.value)
    viewportRegionOverrides.value={};pivotOverride.value=null;quickBoolDisplay.value=null;cutterRoute.value=null;vertexGroupDocumentEpoch.value++;accept(r,true);status.value='已打开为工作副本 · '+file.name;restoreNative();dock.value?.resetDocument()
    importNotice.value=importImageWarning(importDiagnostics)
  }catch(e){err.value=e.message;status.value='打开失败';if(e.code===409)try{await refresh()}catch{}}
  finally{busy.value=false}
}
const materialPending=ref(null)
function materialSlotLiveState(){
  return {info:objectPicked.value?mesh.value?.materialSlotInfo:null,activateBlock:mesh.value?.materialSlotActivateBlock,
    object:name.value,epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,display:display.value,domain:mode.value,
    editEnabled:writable.value,
    interactionBlocked:insetActive.value||extrudeActive.value||slideVertexActive.value||duplicateElementsActive.value||weldDialog.value||deleteDialog.value||regionPending.value||meshContextOpen.value||opSearchOpen.value,
    enabled:objectPicked.value&&!modelLocked.value&&online.value&&!busy.value&&!previewing.value&&!inCamera.value&&!localTarget.value&&!numericTransform.value&&!duplicatePlacement.value&&!vp?.hasGrab()&&tool.value==='select'&&materialPending.value===null,
    disabledReason:'当前状态不可设置活动材质槽'}
}
const materialActivation=computed(()=>materialSlotActivationEligibility(materialSlotLiveState(),readMaterialSlots))
async function writeMaterialSlot(intent){
  if(intent?.geometryMode==="edit"&&globalThis.document?.querySelector('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"]'))return
  const request=materialSlotActivationCommand(intent,materialSlotLiveState(),readMaterialSlots)
  if(!request)return
  materialPending.value=request.data.index
  try{await edit(request.op,request.data,request.object)}finally{materialPending.value=null}
}

const materialSlotFacesPending=shallowRef(null)
function materialSlotFaceLiveState(recheckModal=false){
  const modal=recheckModal&&globalThis.document?.querySelector('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]')
  return {info:objectPicked.value?mesh.value?.materialSlotInfo:null,
    selectBlock:mesh.value?.materialSlotSelectionBlock,object:name.value,
    epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,display:display.value,mode:mode.value,
    faces:mesh.value?.faces,edges:mesh.value?.edges,vertexCount:mesh.value?.vertices?.length,
    hidden:mesh.value?.hidden,selectedIds:sel.value,history:meshPickHistory.value,
    enabled:propTab.value==='material'&&canTopologyPreview.value&&!mesh.value?.objectHidden&&
      !localTarget.value&&!insetActive.value&&!slideVertexActive.value&&!duplicateElementsActive.value&&
      !duplicatePlacement.value&&!regionPending.value&&!materialAssignPending.value&&materialPending.value===null&&
      !vp?.hasGrab()&&!modal,
    disabledReason:'当前状态不可按材质槽选面。'}
}
const materialSlotFaceSelection=computed(()=>display.value==='edit'?
  materialSlotSelectionEligibility(materialSlotFaceLiveState(),readMaterialSlots):null)
const materialSlotFacesReader=createMaterialSlotSelectionReader({
  getState:()=>materialSlotFaceLiveState(true),readMaterialSlots,
  read:(scope,signal)=>api(materialSlotSelectionUrl(scope),{headers:{'X-Modeler-Token':auth},
    signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])}),
  onPending:value=>{materialSlotFacesPending.value=value},
  onResult:result=>{
    if(result.changed){
      sel.value=result.selected
      // The sync sel watcher clears the old click history. Restore only
      // surviving actual direct picks returned by the validated reader.
      meshPickHistory.value=result.history
    }
    err.value=''
    status.value='材质槽 #'+result.index+' · 匹配 '+result.matched+' 面 · '+
      (result.changed?(result.action==='SELECT'?'新增 ':'移除 ')+result.changed+' 面':'选区未改变')+
      ' · 共选 '+result.selected.length+' 面 · 未写入存档'
  },
  onError:message=>{err.value=message},
})
function readMaterialSlotFaces(intent){void materialSlotFacesReader.run(intent)}
function cancelMaterialSlotReadFromViewport(){
  if(materialSlotFacesPending.value)materialSlotFacesReader.invalidate()
}
const materialAssignPending=ref(false)
function materialAssignLiveState(){
  return {info:objectPicked.value?mesh.value?.materialSlotInfo:null,assignBlock:mesh.value?.materialSlotAssignBlock,
    object:name.value,epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,display:display.value,mode:mode.value,
    faces:mesh.value?.faces,edges:mesh.value?.edges,hidden:mesh.value?.hidden,selectedIds:[...sel.value],
    enabled:canTopologyPreview.value&&!modelLocked.value&&!localTarget.value&&!insetActive.value&&!materialAssignPending.value&&materialPending.value===null&&!duplicatePlacement.value&&!vp?.hasGrab(),
    disabledReason:'当前状态不可分配面材质'}
}
const materialAssignment=computed(()=>display.value==='edit'?materialAssignEligibility(materialAssignLiveState(),readMaterialSlots):null)
async function assignMaterialSlot(intent){
  const request=materialAssignCommand(intent,materialAssignLiveState(),readMaterialSlots)
  if(!request)return
  materialAssignPending.value=true
  try{await edit(request.op,request.data,request.object)}finally{materialAssignPending.value=false}
}
const materialCreateOpen=ref(false),materialCreateSession=shallowRef(null),materialCreateStale=ref(false)
const materialCreateNameDraft=ref(''),materialCreateHex=ref(DEFAULT_MATERIAL_CREATE_HEX)
function materialCreateLiveState(){
  return {info:objectPicked.value?mesh.value?.materialSlotInfo:null,createBlock:mesh.value?.materialSlotCreateBlock,
    object:name.value,epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,display:display.value,faceCount:mesh.value?.count?.[2],
    enabled:writable.value&&!modelLocked.value&&!localTarget.value&&!numericTransform.value&&!insetActive.value&&!duplicatePlacement.value&&!vp?.hasGrab()&&tool.value==='select',
    disabledReason:'当前状态不可新建材质'}
}
const materialCreateEligible=computed(()=>materialCreateEligibility(materialCreateLiveState(),readMaterialSlots))
watch(materialCreateEligible,eligible=>{
  if(materialCreateOpen.value&&!sameMaterialCreateScope(materialCreateSession.value,eligible.scope))materialCreateStale.value=true
},{flush:'sync'})
function openMaterialCreate(){
  const eligible=materialCreateEligibility(materialCreateLiveState(),readMaterialSlots)
  if(!eligible.scope||globalThis.document?.querySelector('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"]'))return
  materialCreateNameDraft.value='';materialCreateHex.value=DEFAULT_MATERIAL_CREATE_HEX
  materialCreateSession.value=eligible.scope;materialCreateStale.value=false;materialCreateOpen.value=true
}
async function confirmMaterialCreate(){
  if(!materialCreateOpen.value)return
  const request=materialCreateCommand({scope:materialCreateSession.value,name:materialCreateNameDraft.value,hex:materialCreateHex.value},materialCreateLiveState(),readMaterialSlots,materialCreateStale.value)
  if(!request)return
  materialCreateOpen.value=false
  await edit(request.op,request.data,request.object)
}
const materialColorOpen=ref(false),materialColorSession=shallowRef(null),materialColorStale=ref(false),materialColorHex=ref('')
function materialColorLiveState(){
  return {info:objectPicked.value?mesh.value?.materialSlotInfo:null,colorBlock:mesh.value?.materialSlotColorBlock,
    object:name.value,epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,display:display.value,
    enabled:writable.value&&!modelLocked.value&&!localTarget.value&&!numericTransform.value&&!insetActive.value&&!duplicatePlacement.value&&!vp?.hasGrab()&&tool.value==='select',
    disabledReason:'当前状态不可修改纯色材质'}
}
const materialColorEligible=computed(()=>materialColorEditEligibility(materialColorLiveState(),readMaterialSlots))
watch(materialColorEligible,eligible=>{
  if(materialColorOpen.value&&!sameMaterialColorEditScope(materialColorSession.value,eligible.scope))materialColorStale.value=true
},{flush:'sync'})
function openMaterialColor(){
  const eligible=materialColorEditEligibility(materialColorLiveState(),readMaterialSlots)
  if(!eligible.scope||globalThis.document?.querySelector('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"]'))return
  materialColorHex.value=eligible.scope.initialHex
  materialColorSession.value=eligible.scope;materialColorStale.value=false;materialColorOpen.value=true
}
async function confirmMaterialColor(){
  if(!materialColorOpen.value)return
  const request=materialColorEditCommand({scope:materialColorSession.value,hex:materialColorHex.value},materialColorLiveState(),readMaterialSlots,materialColorStale.value)
  if(!request)return
  materialColorOpen.value=false
  await edit(request.op,request.data,request.object)
}
const materialAttachOpen=ref(false),materialAttachSession=shallowRef(null),materialAttachStale=ref(false)
const materialAttachQuery=ref(''),materialAttachSelected=ref(null),materialAttachCatalog=shallowRef(null)
const materialAttachRequest=ref(0),materialAttachLoading=ref(false),materialAttachError=ref(null)
let materialAttachTimer=null,materialAttachAbort=null
function materialAttachLiveState(){
  return {info:objectPicked.value?mesh.value?.materialSlotInfo:null,reuseBlock:mesh.value?.materialSlotAttachBlock,
    object:name.value,epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,display:display.value,faceCount:mesh.value?.count?.[2],
    enabled:writable.value&&!modelLocked.value&&!localTarget.value&&!numericTransform.value&&!insetActive.value&&!duplicatePlacement.value&&!vp?.hasGrab()&&tool.value==='select',
    disabledReason:'当前状态不可追加已有材质',catalogRequest:materialAttachRequest.value,query:materialAttachQuery.value}
}
const materialAttachEligible=computed(()=>materialReuseEligibility(materialAttachLiveState(),readMaterialSlots))
function invalidateMaterialAttachCatalog(){
  materialAttachRequest.value++
  if(materialAttachTimer!==null)clearTimeout(materialAttachTimer)
  materialAttachTimer=null
  materialAttachAbort?.abort();materialAttachAbort=null
  materialAttachCatalog.value=null;materialAttachSelected.value=null;materialAttachLoading.value=false;materialAttachError.value=null
}
function materialAttachRequestCurrent(captured){
  if(!materialAttachOpen.value||materialAttachStale.value)return null
  const live=materialReuseEligibility(materialAttachLiveState(),readMaterialSlots).scope
  if(!sameMaterialReuseScope(materialAttachSession.value,live))return null
  const now=materialReuseRequestContext(live,materialAttachRequest.value,materialAttachQuery.value)
  if(!now||now.request!==captured.request||now.q!==captured.q||now.object!==captured.object||now.revision!==captured.revision||now.epoch!==captured.epoch)return null
  return now
}
function scheduleMaterialAttachCatalog(delay=180){
  invalidateMaterialAttachCatalog()
  if(!materialAttachOpen.value||materialAttachStale.value||!validMaterialReuseQuery(materialAttachQuery.value))return
  const live=materialReuseEligibility(materialAttachLiveState(),readMaterialSlots).scope
  if(!sameMaterialReuseScope(materialAttachSession.value,live))return
  const captured=materialReuseRequestContext(live,materialAttachRequest.value,materialAttachQuery.value)
  if(!captured)return
  materialAttachLoading.value=true
  materialAttachTimer=setTimeout(async()=>{
    materialAttachTimer=null
    if(!materialAttachRequestCurrent(captured))return
    const controller=new AbortController();materialAttachAbort=controller
    try{
      const qp=new URLSearchParams({object:captured.object,revision:String(captured.revision),q:captured.q})
      const result=await api('/api/material-library?'+qp,{headers:{'X-Modeler-Token':auth},signal:AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])})
      const now=materialAttachRequestCurrent(captured)
      if(!now)return
      const checked=readMaterialReuseCatalog(result,captured,now)
      materialAttachCatalog.value=checked.catalog;materialAttachError.value=checked.reason
    }catch(e){
      if(!materialAttachRequestCurrent(captured)||controller.signal.aborted)return
      materialAttachError.value=e.message
      if(e.code===409)materialAttachStale.value=true
    }finally{
      if(materialAttachAbort===controller){materialAttachAbort=null;materialAttachLoading.value=false}
    }
  },delay)
}
watch(materialAttachEligible,eligible=>{
  if(materialAttachOpen.value&&!sameMaterialReuseScope(materialAttachSession.value,eligible.scope)){
    materialAttachStale.value=true;invalidateMaterialAttachCatalog()
  }
},{flush:'sync'})
watch(materialAttachQuery,()=>{if(materialAttachOpen.value)scheduleMaterialAttachCatalog()},{flush:'sync'})
watch(materialAttachOpen,open=>{if(!open)invalidateMaterialAttachCatalog()},{flush:'sync'})
function openMaterialAttach(){
  const eligible=materialReuseEligibility(materialAttachLiveState(),readMaterialSlots)
  if(!eligible.scope||globalThis.document?.querySelector('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"]'))return
  materialAttachQuery.value='';materialAttachSession.value=eligible.scope;materialAttachStale.value=false;materialAttachOpen.value=true
  scheduleMaterialAttachCatalog(0)
}
async function confirmMaterialAttach(){
  if(!materialAttachOpen.value||materialAttachLoading.value)return
  const request=materialReuseCommand({scope:materialAttachSession.value,name:materialAttachSelected.value,catalog:materialAttachCatalog.value},materialAttachLiveState(),readMaterialSlots,materialAttachStale.value)
  if(!request)return
  materialAttachOpen.value=false
  await edit(request.op,request.data,request.object)
}

const materialRemoveOpen=ref(false),materialRemoveSession=shallowRef(null),materialRemoveStale=ref(false)
let materialRemoveTrigger=null
function materialRemoveLiveState(){
  return {info:objectPicked.value?mesh.value?.materialSlotInfo:null,removeBlock:mesh.value?.materialSlotRemoveBlock,
    object:name.value,epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,display:display.value,
    faceCount:mesh.value?.count?.[2],workspace:workspace.value,
    enabled:propTab.value==='material'&&writable.value&&!modelLocked.value&&!mesh.value?.objectHidden&&
      !localTarget.value&&!numericTransform.value&&!insetActive.value&&!duplicatePlacement.value&&!vp?.hasGrab()&&
      materialPending.value===null&&tool.value==='select',
    disabledReason:'当前对象不满足移除活动槽的条件。'}
}
const materialRemoveEligible=computed(()=>materialRemoveEligibility(materialRemoveLiveState(),readMaterialSlots))
function openMaterialRemove(intent){
  const eligible=materialRemoveEligibility(materialRemoveLiveState(),readMaterialSlots)
  if(!sameMaterialRemoveScope(intent?.scope,eligible.scope)||
    globalThis.document?.querySelector('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"]'))return
  materialRemoveTrigger=intent.trigger
  materialRemoveSession.value=eligible.scope;materialRemoveStale.value=false;materialRemoveOpen.value=true
}
function returnMaterialRemoveFocus(event){
  event.preventDefault()
  const target=materialRemoveTrigger?.isConnected&&!materialRemoveTrigger.disabled?
    materialRemoveTrigger:host.value?.querySelector('canvas')
  materialRemoveTrigger=null
  target?.focus({preventScroll:true})
}
async function confirmMaterialRemove(captured){
  if(!materialRemoveOpen.value||!sameMaterialRemoveScope(captured,materialRemoveSession.value))return
  const request=materialRemoveCommand(captured,materialRemoveLiveState(),readMaterialSlots,materialRemoveStale.value)
  if(!request)return
  materialRemoveOpen.value=false
  if(await edit(request.op,request.data,request.object)){
    if(!matchesMaterialRemoveReceipt(state.value,captured,readMaterialSlots)){
      err.value='已收到存档响应，但移除回执不一致。请检查当前材质槽，不要重复提交。'
      status.value='材质槽移除结果需核验'
    }
  }
}

const materialRenameOpen=ref(false),materialRenameSession=shallowRef(null),materialRenameStale=ref(false)
const materialRenameDraft=ref('')
let materialRenameTrigger=null
function materialRenameLiveState(){
  return {info:objectPicked.value?mesh.value?.materialSlotInfo:null,renameBlock:mesh.value?.materialSlotRenameBlock,
    object:name.value,epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,display:display.value,
    faceCount:mesh.value?.count?.[2],workspace:workspace.value,
    enabled:propTab.value==='material'&&writable.value&&!modelLocked.value&&!mesh.value?.objectHidden&&
      !localTarget.value&&!numericTransform.value&&!insetActive.value&&!duplicatePlacement.value&&!vp?.hasGrab()&&
      materialPending.value===null&&tool.value==='select',
    disabledReason:'当前对象不满足重命名材质的条件。'}
}
const materialRenameEligible=computed(()=>materialRenameEligibility(materialRenameLiveState(),readMaterialSlots))
function openMaterialRename(intent){
  const eligible=materialRenameEligibility(materialRenameLiveState(),readMaterialSlots)
  if(!sameMaterialRenameScope(intent?.scope,eligible.scope)||
    globalThis.document?.querySelector('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"]'))return
  materialRenameTrigger=intent.trigger
  materialRenameSession.value=eligible.scope;materialRenameDraft.value=eligible.scope.fromName
  materialRenameStale.value=false;materialRenameOpen.value=true
}
function returnMaterialRenameFocus(event){
  event.preventDefault()
  const target=materialRenameTrigger?.isConnected&&!materialRenameTrigger.disabled?
    materialRenameTrigger:host.value?.querySelector('canvas')
  materialRenameTrigger=null;target?.focus({preventScroll:true})
}
async function confirmMaterialRename(draft){
  if(!materialRenameOpen.value||!sameMaterialRenameScope(draft?.scope,materialRenameSession.value)||
    draft.newName!==materialRenameDraft.value)return
  const request=materialRenameCommand(draft,materialRenameLiveState(),readMaterialSlots,materialRenameStale.value)
  if(!request)return
  materialRenameOpen.value=false
  if(await edit(request.op,request.data,request.object)){
    if(!matchesMaterialRenameReceipt(state.value,draft.scope,request.data.newName,readMaterialSlots)){
      err.value='已收到存档响应，但重命名回执不一致。请检查当前材质名称，不要重复提交。'
      status.value='材质重命名结果需核验'
    }
  }
}
const materialMovePending=shallowRef(null)
function materialMoveLiveState(){
  return {info:objectPicked.value?mesh.value?.materialSlotInfo:null,moveBlock:mesh.value?.materialSlotMoveBlock,
    object:name.value,epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,display:display.value,
    faceCount:mesh.value?.count?.[2],workspace:workspace.value,
    enabled:propTab.value==='material'&&writable.value&&!modelLocked.value&&!mesh.value?.objectHidden&&
      !localTarget.value&&!numericTransform.value&&!insetActive.value&&!extrudeActive.value&&!slideVertexActive.value&&
      !duplicatePlacement.value&&!duplicateElementsActive.value&&!regionPending.value&&!meshContextOpen.value&&
      !opSearchOpen.value&&pendingFrame.value===null&&!vp?.hasGrab()&&materialPending.value===null&&
      materialMovePending.value===null&&tool.value==='select',
    disabledReason:'当前对象不满足重排材质槽的条件。'}
}
const materialMoveControls=computed(()=>{
  const live=materialMoveLiveState()
  // Old/malformed snapshots advertise no capability, not fake disabled tools.
  if(live.moveBlock!==null&&(typeof live.moveBlock!=='string'||!live.moveBlock.trim()))return null
  return materialMoveEligibility(live)
})
async function moveMaterialSlot(intent){
  if(globalThis.document?.querySelector('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]'))return
  const request=materialMoveCommand(intent,materialMoveLiveState())
  if(!request)return
  materialMovePending.value=Object.freeze({index:request.data.index,direction:request.data.direction})
  try{
    if(await edit(request.op,request.data,request.object)&&!matchesMaterialMoveReceipt(state.value,intent)){
      err.value='已收到存档响应，但材质槽重排结果不一致。请检查当前槽顺序，不要重复提交。'
      status.value='材质槽重排结果需核验'
    }
  }finally{materialMovePending.value=null}
}

const materialLinkModeOpen=ref(false),materialLinkModeSession=shallowRef(null)
const materialLinkModeStale=ref(false),materialLinkModePending=ref(false)
let materialLinkModeTrigger=null
function materialLinkModeLiveState(){
  return {info:objectPicked.value?mesh.value?.materialSlotInfo:null,linkBlock:mesh.value?.materialSlotLinkModeBlock,
    object:name.value,epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,display:display.value,
    faceCount:mesh.value?.count?.[2],workspace:workspace.value,
    enabled:propTab.value==='material'&&writable.value&&!modelLocked.value&&!mesh.value?.objectHidden&&
      !localTarget.value&&!numericTransform.value&&!insetActive.value&&!extrudeActive.value&&!slideVertexActive.value&&
      !duplicatePlacement.value&&!duplicateElementsActive.value&&!regionPending.value&&!meshContextOpen.value&&
      !opSearchOpen.value&&pendingFrame.value===null&&!vp?.hasGrab()&&materialPending.value===null&&
      materialMovePending.value===null&&!materialLinkModePending.value&&tool.value==='select',
    disabledReason:'当前对象不满足更改材质槽链接的条件。'}
}
const materialLinkModeEligible=computed(()=>materialLinkModeEligibility(materialLinkModeLiveState()))
const materialLinkModeControls=computed(()=>{
  const block=mesh.value?.materialSlotLinkModeBlock
  return block===null||typeof block==='string'&&block.trim()?materialLinkModeEligible.value:null
})
function openMaterialLinkMode(gesture){
  if(materialLinkModeOpen.value||globalThis.document?.querySelector('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]'))return
  const eligible=materialLinkModeEligibility(materialLinkModeLiveState())
  if(!materialLinkModeConfirmationCurrent(gesture?.intent,eligible))return
  materialLinkModeTrigger=gesture.trigger
  // New identity per opening, even if the same object/revision/option returns.
  materialLinkModeSession.value=Object.freeze({scope:eligible.scope,link:gesture.intent.link})
  materialLinkModeStale.value=false
  materialLinkModeOpen.value=true
}
function returnMaterialLinkModeFocus(event){
  event.preventDefault()
  const target=materialLinkModeTrigger?.isConnected&&!materialLinkModeTrigger.disabled?
    materialLinkModeTrigger:host.value?.querySelector('canvas')
  materialLinkModeTrigger=null
  target?.focus({preventScroll:true})
}
async function confirmMaterialLinkMode(captured){
  if(!materialLinkModeOpen.value||captured!==materialLinkModeSession.value)return
  const request=materialLinkModeCommand(captured,materialLinkModeLiveState(),materialLinkModeStale.value)
  if(!request)return
  materialLinkModeOpen.value=false
  materialLinkModePending.value=true
  try{
    if(await edit(request.op,request.data,request.object)&&!matchesMaterialLinkModeReceipt(state.value,captured)){
      err.value='已收到存档响应，但材质槽链接回执不一致。请核对当前槽，不要重复提交。'
      status.value='材质槽链接结果需核验'
    }
  }finally{materialLinkModePending.value=false}
}

const materialEmptyAddPending=ref(false)
function materialEmptyAddLiveState(){
  return {info:objectPicked.value?mesh.value?.materialSlotInfo:null,emptyAddBlock:mesh.value?.materialSlotEmptyAddBlock,
    object:name.value,epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,display:display.value,
    faceCount:mesh.value?.count?.[2],workspace:workspace.value,
    enabled:propTab.value==='material'&&writable.value&&!modelLocked.value&&!mesh.value?.objectHidden&&
      !localTarget.value&&!numericTransform.value&&!insetActive.value&&!extrudeActive.value&&!slideVertexActive.value&&
      !duplicatePlacement.value&&!duplicateElementsActive.value&&!regionPending.value&&!meshContextOpen.value&&
      !opSearchOpen.value&&pendingFrame.value===null&&!vp?.hasGrab()&&materialPending.value===null&&
      materialMovePending.value===null&&!materialLinkModePending.value&&!materialEmptyAddPending.value&&tool.value==='select',
    disabledReason:'当前对象不满足添加空材质槽的条件。'}
}
const materialEmptyAddControls=computed(()=>{
  const live=materialEmptyAddLiveState()
  return live.emptyAddBlock===null||typeof live.emptyAddBlock==='string'&&live.emptyAddBlock.trim()
    ? materialEmptyAddEligibility(live):null
})
async function addEmptyMaterialSlot(captured){
  if(globalThis.document?.querySelector('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]'))return
  const request=materialEmptyAddCommand(captured,materialEmptyAddLiveState())
  if(!request)return
  materialEmptyAddPending.value=true
  try{
    if(await edit(request.op,request.data,request.object)){
      if(matchesMaterialEmptyAddReceipt(state.value,captured)){
        const r=state.value.materialSlotEmptyAdd
        status.value='新增空材质槽 #'+r.index+' · '+r.link+'；未创建材质'
      }else{
        err.value='已收到存档响应，但空槽回执不一致。请检查当前材质槽，不要重复提交。'
        status.value='新增空材质槽结果需核验'
      }
    }
  }finally{materialEmptyAddPending.value=false}
}

const desc={origin_to_volume:'原点到质心（体积）',origin_to_surface:'原点到质心（表面）',origin_to_geometry:'原点到几何体',object_auto_smooth_angle:'修改 Smooth by Angle 角度',object_auto_smooth:'自动平滑着色',geometry_to_origin:'几何体到原点',objects_to_active:'选中对象到活动项',objects_to_cursor_individual:'选中对象到游标（逐对象）',objects_to_cursor_keep_offset:'选中对象到游标（保留偏移）',object_shading:'设置对象着色',subdivide_wire:'细分独立裸边',extrude_vertex_wire:'挤出独立顶点',delete_edge_loop:'删除边循环',collapse_wire:'塌陷独立线链',delete_mesh_object:'删除单个网格对象',delete_mesh_object_preserve_material:'删除对象并保留材质（Fake User）',outset_faces:'外插邻面',spin_wire:'旋绕',solidify_faces:'面实体化',dissolve_degenerate:'退化溶解',delete_loose:'删除松散元素',split_nonplanar_faces:'拆分非平面',planarize_faces:'面平面化',extrude_along_normals:'沿法线挤出',to_sphere:'球形化',bisect_mesh:'平分网格',shrink_fatten:'法向缩放',inset_individual_faces:'内插各个面',extrude_individual_faces:'挤出各个面',vertex_bevel:'顶点倒角',grid_fill:'网格填充',material_slot_create_bind:'在活动空槽新建材质',proportional_move:'比例移动顶点',knife_folded_path:'有限折面切割',knife_path:'多面共面直线切割',knife_segment:'单面切割',material_slot_bind:'绑定已有材质到活动空槽',material_slot_add_empty:'添加空材质槽',material_slot_link_mode:'更改活动材质槽链接',material_slot_move:'重排活动材质槽',material_slot_rename:'重命名活动材质',material_slot_remove:'移除未使用的活动材质槽',material_slot_attach:'追加已有材质',material_slot_color:'修改纯色材质',material_slot_create:'新建纯色材质',material_slot_assign:'分配面材质',material_slot_activate:'设置活动材质槽',edge_bevel_weight:'设置边倒角权重',vertex_group:'编辑顶点组',uv_reset:'重置所选面 UV',uv_pin:'设置 UV 固定点',uv_rename:'重命名 UV 图层',uv_average:'统一活动 UV 岛比例',uv_pack:'打包整个活动 UV 图层',uv_activate:'设置活动编辑 UV 图层',uv_create:'新建 UV 图层',uv_unwrap:'展开所选面 UV',edge_seam:'设置 UV 接缝',edge_sharp:'设置锐边标记',face_shading:'设置面着色',edge_crease:'设置边折痕',smooth_vertices:'平滑顶点',poke_faces:'面中心细分',rotate_edge:'旋转选中边',planar_decimate_modifier:'平面简化修改器',edge_split_modifier:'拆边修改器',weld_modifier:'焊接修改器',cube:'创建立方体',empty:'创建空网格',add:'添加顶点',make:'建边／面',move:'移动',mesh_linear:'网格旋转／缩放',cursor_place:'放置 3D 游标',viewport_pose:'保存 Blender 视角',selection_to_cursor:'选区吸附到游标',item_center:'设置选区中心坐标',objects_to_cursor:'物体组吸附到游标',delete:'删除',extrude:'挤出',duplicate_elements:'复制网格选区',split_faces:'原地拆分选面',bridge_rims:'桥接边界环',fill_rim:'填充开口为面',triangulate_faces:'三角化选面',join_tri_pair:'三角对转四边面',inset_face:'面内插',bevel_edge:'边倒角',weld_distance:'按距离合并',merge_target:'合并到目标',vertex_slide:'顶点滑移',dissolve_edge:'溶解边',connect_vertex_path:'连接顶点路径',dissolve_vertices:'溶解顶点',limited_dissolve:'有限溶解',symmetrize:'对称化',normals:'重算法线',mirror:'更新镜像',undo:'撤销',redo:'重做',history:'恢复存档',object_transform:'对象变换',object_dimensions:'调整对象尺寸',primitive:'添加几何体',adjust_primitive:'调整几何体',boolean:'布尔',boolean_pair_difference:'快速差集修改器',boolean_pair_operation:'快速布尔修改器',boolean_bake:'应用原生布尔至网格',boolean_visibility:'布尔显示开关',mirror_visibility:'镜像显示开关',solidify:'实体化修改器',bevel_modifier:'倒角修改器',mirror_bake:'应用原生镜像至网格',loopcut:'环切',object_hide_selected:'隐藏所选对象',object_reveal_hidden:'显示隐藏对象',object_hide_unselected:'隐藏未选网格',mesh_visibility:'更新网格可见性',separate_islands:'分离所选部件',join_meshes:'合并为活动对象',duplicate_mesh:'独立复制对象',duplicate_linked_mesh:'创建共享网格副本',make_single_user_mesh:'解除选中对象的网格共享',rename_mesh:'重命名对象',apply_mesh_transform:'应用对象变换',origin_to_cursor:'设置原点到 3D 游标',visibility:'切换对象可见性',render_visibility:'切换对象渲染可见性',modifier_stack_move:'调整修改器栈顺序',mirror_reorder:'移动所选镜像',reorder_pair:'调整镜像与布尔顺序'}
async function edit(op,data={},objectName=name.value,knifeSource=null){
  if(objectDeleteOpen.value){status.value='请先确认或取消对象删除；未写入存档';return false}
  if(objectKeepOffsetOwner.value&&op!=='objects_to_cursor_keep_offset'){status.value='请等待或取消保留偏移预检；未写入存档';return false}
  if(objectIndividualSnapOwner.value&&op!=='objects_to_cursor_individual'){status.value='请等待或取消逐对象吸附预检；未写入存档';return false}
  if(stockAngleOwner.value&&op!=='object_auto_smooth_angle'){status.value='请先应用或取消修改器角度；未写入存档';return false}
  if(autoSmoothOwner.value&&op!=='object_auto_smooth'){status.value='请先确认或取消自动平滑着色；未写入存档';return false}
  if(geometryOriginOwner.value&&op!=='geometry_to_origin'){status.value='请先确认或取消几何体到原点；未写入存档';return false}
  if(originToGeometryOwner.value&&op!=='origin_to_geometry'){status.value='请先确认或取消原点到几何体；未写入存档';return false}
  if(originToSurfaceOwner.value&&op!=='origin_to_surface'){status.value='请先确认或取消原点到质心（表面）；未写入存档';return false}
  if(originToVolumeOwner.value&&op!=='origin_to_volume'){status.value='请先确认或取消原点到质心（体积）；未写入存档';return false}
  if(objectActiveSnapOwner.value&&op!=='objects_to_active'){status.value='请等待或取消吸附到活动项预检；未写入存档';return false}
  if(localTarget.value&&(!inLocalView(localTarget.value,objectName)||
      ['cube','empty','rename_mesh','duplicate_mesh','duplicate_linked_mesh','make_single_user_mesh','separate_islands','join_meshes','visibility','render_visibility','boolean','boolean_bake','mirror_bake','boolean_pair_difference','boolean_pair_operation','viewport_pose'].includes(op)||
      ['primitive','adjust_primitive'].includes(op)&&data.geometryMode!=='edit')){
    status.value='先退出局部视图，再执行这个操作';return
  }
  if(numericTransform.value){status.value='请先确认或取消当前变换';return}
  if(previewing.value){status.value='先返回存档帧，再编辑';return}
  if(inCamera.value){status.value='先按 Num0 退出只读相机取景，再编辑';return}
  if(!online.value||busy.value||!state.value)return
  if(readOnlyObject.value&&!['cursor_place','viewport_pose','objects_to_cursor','undo','redo','history'].includes(op)){status.value='当前对象只读，未修改项目';return}
  if(modelLocked.value&&!['cursor_place','viewport_pose','objects_to_cursor','objects_to_cursor_keep_offset','objects_to_cursor_individual','objects_to_active','join_meshes','boolean_pair_difference','boolean_pair_operation','object_hide_selected','object_reveal_hidden','object_hide_unselected','visibility','render_visibility','undo','redo','history'].includes(op)){status.value='建模写入仅支持单个已选中的活跃网格';return}
  if(!objectPicked.value&&!['cursor_place','viewport_pose','objects_to_cursor','objects_to_cursor_keep_offset','objects_to_cursor_individual','objects_to_active','join_meshes','boolean_pair_difference','boolean_pair_operation','cube','empty','primitive','object_hide_selected','object_reveal_hidden','object_hide_unselected','visibility','render_visibility','undo','redo','history'].includes(op)){status.value='请先选中一个网格';return}
  if(op==='delete_mesh_object'||op==='delete_mesh_object_preserve_material'){
    const confirmed=knifeSource&&confirmedObjectDeleteCommand(knifeSource.scope,objectDeleteLiveState(),
      knifeSource.proof,knifeSource.sequence,op==='delete_mesh_object_preserve_material'?knifeSource.choice:true)
    if(!knifeSource||knifeSource.receiptGeneration!==objectDeleteReceiptGeneration||
       confirmed?.op!==op||JSON.stringify(confirmed?.data)!==JSON.stringify(data)||
       objectName!==knifeSource.scope.object){status.value='对象删除确认已失效；未写入存档';return false}
  }
  if(op==='objects_to_cursor_keep_offset'&&!(objectKeepOffsetOwner.value?.authority===knifeSource&&
      knifeSource?.kind==='OBJECT_KEEP_OFFSET'&&knifeSource.checkRequest?.(op,data,objectName))){
    status.value='保留偏移的原生预检已失效；未写入存档';return false
  }
  if(op==='objects_to_cursor_individual'&&!(objectIndividualSnapOwner.value?.authority===knifeSource&&
      knifeSource?.kind==='OBJECT_INDIVIDUAL_SNAP'&&knifeSource.checkRequest?.(op,data,objectName))){
    status.value='逐对象吸附的原生预检已失效；未写入存档';return false
  }
  if(op==='objects_to_active'&&!(objectActiveSnapOwner.value?.authority===knifeSource&&
      knifeSource?.kind==='OBJECT_ACTIVE_SNAP'&&knifeSource.checkRequest?.(op,data,objectName))){
    status.value='吸附到活动项的原生预检已失效；未写入存档';return false
  }
  if(op==='object_auto_smooth_angle'&&!(stockAngleOwner.value?.stage==='commit'&&
      stockAngleOwner.value.authority===knifeSource&&knifeSource?.kind==='OBJECT_AUTO_SMOOTH_ANGLE'&&
      knifeSource.checkRequest?.(op,data,objectName))){
    status.value='已有 Smooth by Angle 的确认或原生核验已失效；未写入存档';return false
  }
  if(op==='object_auto_smooth'&&!(autoSmoothOwner.value?.stage==='commit'&&
      autoSmoothOwner.value.authority===knifeSource&&knifeSource?.kind==='OBJECT_AUTO_SMOOTH'&&
      knifeSource.checkRequest?.(op,data,objectName))){
    status.value='自动平滑着色的明确确认或原生预检已失效；未写入存档';return false
  }
  if(op==='geometry_to_origin'&&!(geometryOriginOwner.value?.stage==='commit'&&
      geometryOriginOwner.value.authority===knifeSource&&knifeSource?.kind==='GEOMETRY_ORIGIN_MOVE'&&
      knifeSource.checkRequest?.(op,data,objectName))){
    status.value='几何体到原点的明确确认或原生预检已失效；未写入存档';return false
  }
  if(op==='origin_to_geometry'&&!(originToGeometryOwner.value?.stage==='commit'&&
      originToGeometryOwner.value.authority===knifeSource&&knifeSource?.kind==='ORIGIN_GEOMETRY_MOVE'&&
      knifeSource.checkRequest?.(op,data,objectName))){
    status.value='原点到几何体的明确确认或原生预检已失效；未写入存档';return false
  }
  if(op==='origin_to_surface'&&!(originToSurfaceOwner.value?.stage==='commit'&&
      originToSurfaceOwner.value.authority===knifeSource&&knifeSource?.kind==='ORIGIN_SURFACE_MOVE'&&
      knifeSource.checkRequest?.(op,data,objectName))){
    status.value='原点到质心（表面）的明确确认或原生预检已失效；未写入存档';return false
  }
  if(op==='origin_to_volume'&&!(originToVolumeOwner.value?.stage==='commit'&&originToVolumeOwner.value.authority===knifeSource&&knifeSource?.kind==='ORIGIN_VOLUME_MOVE'&&knifeSource.checkRequest?.(op,data,objectName))){
    status.value='原点到质心（体积）的明确确认或原生预检已失效；未写入存档';return false
  }
  if(op==='object_shading'&&!(knifeSource?.kind==='OBJECT_SHADING'&&knifeSource.checkRequest?.(op,data,objectName))){
    status.value='对象着色范围已失效；未写入存档';return false
  }
  const editLabel=op==='normals'&&data.method==='FLIP'?'翻转所选面法线':op==='uv_pin'?(data.pin?'固定所选面 UV':'取消固定所选面 UV'):desc[op]
  busy.value=true;err.value='';status.value=editLabel+'…'
  const stamp=performance.now()
  try{
    const r=await api('/api/edit',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
      body:JSON.stringify({op,revision:state.value.revision,object:objectName||null,data})})
    if(op==='objects_to_cursor_keep_offset'){
      if(!knifeSource?.checkReceipt?.(r)||!knifeSource.finish?.()){
        err.value='Blender 返回的保留偏移回执或当前范围无法确认，请同步核对存档，不要重复提交。'
        status.value='保留偏移结果需核验';return false
      }
    }
    if(op==='objects_to_cursor_individual'){
      if(!knifeSource?.checkReceipt?.(r)||!knifeSource.finish?.()){
        err.value='Blender 返回的逐对象吸附回执或当前范围无法确认，请同步核对存档，不要重复提交。'
        status.value='逐对象吸附结果需核验';return false
      }
    }
    if(op==='objects_to_active'){
      if(!knifeSource?.checkReceipt?.(r)||!knifeSource.finish?.()){
        err.value='Blender 返回的吸附到活动项回执或当前范围无法确认，请同步核对存档，不要重复提交。'
        status.value='吸附到活动项结果需核验';return false
      }
    }
    if(op==='object_auto_smooth_angle'){
      if(!knifeSource?.checkReceipt?.(r)||!knifeSource.finish?.()){
        err.value='Blender 返回的 Angle 回执或原始网格/实际法线无法核验，请同步核对存档，不要重复提交。'
        status.value='修改 Angle 结果需核验';return false
      }
    }
    if(op==='object_auto_smooth'){
      if(!knifeSource?.checkReceipt?.(r)||!knifeSource.finish?.()){
        err.value='Blender 返回的自动平滑原生回执、修改器或实际法线无法确认，请同步核对存档，不要重复提交。'
        status.value='自动平滑着色结果需核验';return false
      }
    }
    if(op==='geometry_to_origin'){
      if(!knifeSource?.checkReceipt?.(r)||!knifeSource.finish?.()){
        err.value='Blender 返回的几何体到原点回执或当前范围无法确认，请同步核对存档，不要重复提交。'
        status.value='几何体到原点结果需核验';return false
      }
    }
    if(op==='origin_to_geometry'){
      if(!knifeSource?.checkReceipt?.(r)||!knifeSource.finish?.()){
        err.value='Blender 返回的原点到几何体回执或当前范围无法确认，请同步核对存档，不要重复提交。'
        status.value='原点到几何体结果需核验';return false
      }
    }
    if(op==='origin_to_surface'){
      if(!knifeSource?.checkReceipt?.(r)||!knifeSource.finish?.()){
        err.value='Blender 返回的原点到质心（表面）回执或当前范围无法确认，请同步核对存档，不要重复提交。'
        status.value='原点到质心（表面）结果需核验';return false
      }
    }
    if(op==='origin_to_volume'&&(!knifeSource?.checkReceipt?.(r)||!knifeSource.finish?.())){
      err.value='Blender 返回的原点到体积质心回执或当前范围无法确认，请同步核对存档，不要重复提交。'
      status.value='原点到质心（体积）结果需核验';return false
    }
    if(op==='object_shading'&&!knifeSource?.checkReceipt?.(r)){
      err.value='Blender 返回的对象着色回执或当前范围无法确认，请核对存档，不要重复提交。'
      status.value='对象着色结果需核验';return false
    }
    if(op==='inset_individual_faces'){
      if(!knifeSource||individualInsetReceiptGeneration!==knifeSource.receiptGeneration||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!=='f'||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validIndividualInsetReceipt(r,knifeSource,data)){
        err.value='Blender 返回的各个面内插回执或编辑范围无法确认，请核对当前存档，不要重复提交。'
        status.value='各个面内插结果需核验'
        return false
      }
    }
    if(op==='shrink_fatten'){
      if(!knifeSource||shrinkFattenReceiptGeneration!==knifeSource.receiptGeneration||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!==knifeSource.mode||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validShrinkFattenReceipt(r,knifeSource,data)){
        err.value='Blender 返回的法向缩放回执或编辑范围无法确认，请核对当前存档，不要重复提交。'
        status.value='法向缩放结果需核验'
        return false
      }
    }
    if(op==='bisect_mesh'){
      if(!knifeSource||bisectGeneration!==knifeSource.generation||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!=='f'||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validBisectReceipt(r,knifeSource,data)){
        err.value='原生平分回执或编辑范围不一致，请核对当前存档，不要重复提交。'
        status.value='平分结果需核验';return false
      }
      mode.value='e'
    }
    if(op==='to_sphere'){
      if(!knifeSource||sphereReceiptEpoch!==knifeSource.receiptEpoch||mesh.value!==knifeSource.mesh||
        vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
        state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
        display.value!=='edit'||mode.value!=='v'||sel.value.length!==knifeSource.ids.length||
        !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validSphereReceipt(r,knifeSource,data)){
        err.value='Blender 球形化回执或范围无法确认，请核对当前存档，不要重复提交。'
        status.value='球形化结果需核验'
        return false
      }
    }
    if(op==='extrude_along_normals'){
      if(!knifeSource||extrudeNormalsReceiptGeneration!==knifeSource.receiptGeneration||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!=='f'||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validExtrudeNormalsReceipt(r,knifeSource,data)){
        err.value='Blender 返回的沿法线挤出回执或编辑范围无法确认，请核对当前存档，不要重复提交。'
        status.value='沿法线挤出结果需核验'
        return false
      }
    }
    if(op==='planarize_faces'){
      if(!knifeSource||planarizeFacesReceiptGeneration!==knifeSource.receiptGeneration||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!=='f'||sel.value.length!==1||sel.value[0]!==0||
          !validPlanarizeFacesReceipt(r,knifeSource,data)){
        err.value='Blender 返回的面平面化回执或编辑范围无法确认，请核对当前存档，不要重复提交。'
        status.value='面平面化结果需核验'
        return false
      }
    }
    if(op==='split_nonplanar_faces'){
      if(!knifeSource||splitNonplanarReceiptGeneration!==knifeSource.receiptGeneration||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!=='f'||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validSplitNonplanarReceipt(r,knifeSource,data)){
        err.value='Blender 返回的非平面拆分回执或编辑范围无法确认，请核对当前存档，不要重复提交。'
        status.value='非平面拆分结果需核验'
        return false
      }
    }
    if(op==='delete_loose'){
      if(!knifeSource||deleteLooseReceiptGeneration!==knifeSource.receiptGeneration||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!==knifeSource.mode||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validDeleteLooseReceipt(r,knifeSource,data)){
        err.value='Blender 返回的删除松散回执或编辑范围无法确认，请核对存档，不要重复提交。'
        status.value='删除松散结果需核验';return false
      }
    }
    if(op==='dissolve_degenerate'){
      if(!knifeSource||degenerateDissolveReceiptGeneration!==knifeSource.receiptGeneration||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!==knifeSource.mode||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validDegenerateDissolveReceipt(r,knifeSource,data)){
        err.value='Blender 返回的退化溶解回执或编辑范围无法确认，请核对当前存档，不要重复提交。'
        status.value='退化溶解结果需核验'
        return false
      }
    }
    if(op==='solidify_faces'){
      if(!knifeSource||solidifyFacesEpoch!==knifeSource.receiptEpoch||mesh.value!==knifeSource.mesh||
        vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
        state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
        display.value!=='edit'||mode.value!=='f'||sel.value.length!==knifeSource.ids.length||
        !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validSolidifyFacesReceipt(r,knifeSource,data)){
        err.value='Blender 面实体化回执或范围无法确认，请核对当前存档，不要重复提交。'
        status.value='面实体化结果需核验';return false
      }
    }
    if(op==='collapse_wire'){
      const source=knifeSource?.scope
      if(!source||collapseGeneration.value!==source.generation||mesh.value!==source.mesh||
          vertexGroupDocumentEpoch.value!==source.epoch||name.value!==source.object||
          state.value?.revision!==source.revision||workspace.value!==source.workspace||
          display.value!=='edit'||mode.value!=='v'||sel.value.length!==source.ids.length||
          !sel.value.every((id,i)=>id===source.ids[i])||
          !validCollapseReceipt(r,source,knifeSource.preview,knifeSource.sequence)){
        err.value='原生塌陷回执或编辑范围无法确认，请核对当前存档，不要重复提交。'
        status.value='塌陷结果需核验';return false
      }
    }
    if(op==='delete_edge_loop'){
      const source=knifeSource?.scope
      if(!source||deleteLoopGeneration.value!==source.generation||mesh.value!==source.mesh||
          vertexGroupDocumentEpoch.value!==source.epoch||name.value!==source.object||
          state.value?.revision!==source.revision||workspace.value!==source.workspace||
          display.value!=='edit'||mode.value!=='e'||sel.value.length!==source.ids.length||
          !sel.value.every((id,i)=>id===source.ids[i])||
          !validDeleteLoopReceipt(r,source,knifeSource.preview,knifeSource.sequence)){
        err.value='原生删除边循环回执或编辑范围无法确认，请核对当前存档，不要重复提交。'
        status.value='删除边循环结果需核验';return false
      }
    }
    if(op==='subdivide_wire'){
      const source=knifeSource?.scope
      if(!source||subdivideWireGeneration.value!==source.generation||mesh.value!==source.mesh||
          vertexGroupDocumentEpoch.value!==source.epoch||name.value!==source.object||
          state.value?.revision!==source.revision||workspace.value!==source.workspace||
          display.value!=='edit'||mode.value!=='e'||sel.value.length!==source.ids.length||
          !sel.value.every((id,i)=>id===source.ids[i])||
          !validWireReceipt(r,source,knifeSource.preview,knifeSource.sequence)){
        err.value='原生细分独立裸边回执或编辑范围无法确认，请核对当前存档，不要重复提交。'
        status.value='细分独立裸边结果需核验';return false
      }
    }
    if(op==='extrude_vertex_wire'){
      const source=knifeSource?.scope
      if(!source||extrudeVertexGeneration.value!==source.generation||mesh.value!==source.mesh||
          vertexGroupDocumentEpoch.value!==source.epoch||name.value!==source.object||
          state.value?.revision!==source.revision||workspace.value!==source.workspace||
          display.value!=='edit'||mode.value!=='v'||sel.value.length!==source.ids.length||
          !sel.value.every((id,i)=>id===source.ids[i])||
          !validWireReceipt(r,source,knifeSource.preview,knifeSource.sequence)){
        err.value='原生挤出独立顶点回执或编辑范围无法确认，请核对当前存档，不要重复提交。'
        status.value='挤出独立顶点结果需核验';return false
      }
    }
    if(op==='spin_wire'){
      if(!knifeSource||spinWireReceiptGeneration!==knifeSource.receiptGeneration||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!==knifeSource.mode||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validSpinWireReceipt(r,knifeSource,data)){
        err.value='Blender 返回的旋绕回执或编辑范围无法确认，请核对当前存档，不要重复提交。'
        status.value='旋绕结果需核验'
        return false
      }
    }
    if(op==='outset_faces'){
      if(!knifeSource||outsetGeneration!==knifeSource.generation||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!=='f'||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validOutsetReceipt(r,knifeSource,data)){
        err.value='原生外插回执或编辑范围不一致，请核对当前存档，不要重复提交。'
        status.value='外插结果需核验';return false
      }
    }
    if(op==='extrude_individual_faces'){
      if(!knifeSource||individualExtrudeReceiptGeneration!==knifeSource.receiptGeneration||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!=='f'||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validIndividualExtrudeReceipt(r,knifeSource,data)){
        err.value='Blender 返回的各个面挤出回执或编辑范围无法确认，请核对当前存档，不要重复提交。'
        status.value='各个面挤出结果需核验'
        return false
      }
    }
    if(op==='vertex_bevel'){
      if(!knifeSource||vertexBevelReceiptGeneration!==knifeSource.receiptGeneration||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!=='v'||sel.value.length!==1||sel.value[0]!==knifeSource.vertex||
          !validVertexBevelReceipt(r,knifeSource,data)){
        err.value='Blender 返回的顶点倒角回执或编辑范围无法确认，请核对当前存档，不要重复提交。'
        status.value='顶点倒角结果需核验'
        return false
      }
    }
    if(op==='grid_fill'){
      if(!knifeSource||vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!=='e'||!validGridFillReceipt(r,knifeSource,data)){
        err.value='Blender 返回的网格填充回执或编辑范围无法确认，请核对当前存档，不要重复提交。'
        status.value='网格填充结果需核验'
        return false
      }
      mode.value='f'
    }
    if(op==='knife_segment'||op==='knife_path'||op==='knife_folded_path'){
      const valid=op==='knife_folded_path'?validKnifeFoldedReceipt(r,knifeSource,data):op==='knife_path'?validKnifePathReceipt(r,knifeSource,data):validKnifeReceipt(r,knifeSource,data)
      if(!valid){
        err.value='Blender 返回的切边回执不一致，请检查当前存档，不要重复提交。'
        status.value='Knife 切割结果需核验'
        return false
      }
      mode.value='e'
    }
    if(op==='delete_mesh_object'||op==='delete_mesh_object_preserve_material'){
      if(!knifeSource||knifeSource.receiptGeneration!==objectDeleteReceiptGeneration||
         !sameObjectDeleteScope(knifeSource.scope,captureObjectDeleteScope(objectDeleteLiveState(true)))||
         !validObjectDeleteConfirmedReceipt(r,knifeSource.scope,knifeSource.proof,knifeSource.sequence)){
        err.value='已收到对象删除响应，但存档回执或范围无法核验；请同步并核对历史，不要重复提交。'
        status.value='对象删除结果需核验'
        return false
      }
    }
    const preserveMeshSelection=['cursor_place','viewport_pose','render_visibility','vertex_group','proportional_move','planarize_faces','to_sphere','shrink_fatten','material_slot_create_bind','material_slot_bind','material_slot_add_empty','material_slot_link_mode','material_slot_move','material_slot_rename','material_slot_remove','material_slot_attach','material_slot_color','material_slot_create','material_slot_assign','material_slot_activate','uv_reset','uv_pin','uv_rename','uv_average','uv_pack','uv_activate','uv_create','uv_unwrap'].includes(op)||
      op==='visibility'&&data.target!==name.value
    const uvSelectionContext=()=>({epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,
      object:name.value,mode:mode.value,display:display.value,ids:[...sel.value],history:[...meshPickHistory.value]})
    const uvPickBefore=(['proportional_move','planarize_faces','to_sphere','shrink_fatten','material_slot_create_bind','material_slot_bind','material_slot_add_empty','material_slot_link_mode','material_slot_move','material_slot_rename','material_slot_remove','material_slot_attach','material_slot_color','material_slot_create','material_slot_assign','material_slot_activate','uv_reset','uv_pin','uv_rename','uv_average','uv_pack','uv_activate','uv_create','uv_unwrap'].includes(op))&&objectName===name.value&&r.mesh?.name===name.value?
      uvSelectionContext():null
    if(op==='loopcut'){mode.value='e';tool.value='select'}
    accept(r,['cube','empty','primitive'].includes(op)&&data.geometryMode!=='edit',preserveMeshSelection?[...sel.value]:r.selected??[])
    if(uvPickBefore)meshPickHistory.value=preserveUvPickHistory(uvPickBefore,uvSelectionContext(),mesh.value)
    if(op==='delete_mesh_object'||op==='delete_mesh_object_preserve_material'){
      objectSelection.value=emptySelection();outlinerAnchor.value=null;sel.value=[]
      cutterRoute.value=null;quickBoolDisplay.value=null;tool.value='select';syncViewport()
    }
    if(['undo','redo','history'].includes(op)){cutterRoute.value=null;importNotice.value=''}
    if(op==='object_reveal_hidden'&&Array.isArray(r.revealedSelection)){
      const selected=[...new Set([...objectSelection.value.selected,...r.revealedSelection])]
      const restored=r.revealedSelection.includes(r.objectSelection?.active)&&r.mesh?.name===r.objectSelection.active?r.objectSelection.active:null
      objectSelection.value={active:objectSelection.value.active??restored,selected}
      syncViewport()
    }
    if(op==='visibility'&&display.value==='edit'&&!objectPicked.value)setDisplay('object')
    if(['duplicate_mesh','duplicate_linked_mesh'].includes(op)){
      const next=r.objectSelection?.active
      if(next&&r.mesh?.name===next){
        objectSelection.value={selected:[next],active:next}
        outlinerAnchor.value=next;syncViewport()
      }
    }
    status.value=editLabel+'完成 · '+Math.round(performance.now()-stamp)+' ms'
    return true
  }catch(e){
    err.value=e.message;status.value='未提交'
    if(e.code===409||e.code===403){try{await refresh()}catch{}}
    if(!e.code||e.code===503){online.value=false;status.value='正在重新连接…'}
  }finally{busy.value=false}
}
function add(at){if(writable.value){mode.value='v';return edit('add',{at})}}
function shift(delta){if(writable.value&&sel.value.length)return edit('move',{mode:mode.value,ids:sel.value,delta})}
function step(op){
  const d=[0,0,0];d['XYZ'.indexOf(axis.value)]=Number(amount.value)
  if(op==='move')shift(d)
  else edit(op,{mode:mode.value,ids:sel.value,delta:d})
}
const hideObjectTargets=computed(()=>{
  const chosen=objectSelection.value.selected
  if(chosen.length<1||chosen.length>64)return []
  return chosen.every(n=>state.value?.objects?.some(o=>o.name===n&&o.kind==='MESH'&&
    o.editable&&o.selectableInView===true&&canSelectObject(o)))?chosen:[]
})
const canHideObjects=computed(()=>display.value==='object'&&online.value&&!busy.value&&!previewing.value&&
  !inCamera.value&&!localTarget.value&&!numericTransform.value&&tool.value==='select'&&hideObjectTargets.value.length>0)
function hideSelectedObjects(){
  if(!canHideObjects.value||duplicatePlacement.value||vp?.hasGrab())return false
  void edit('object_hide_selected',{targets:[...hideObjectTargets.value]})
  return true
}
const canHideUnselectedObjects=computed(()=>canHideObjects.value&&
  (state.value?.objects||[]).some(o=>o.kind==='MESH'&&o.editable&&!o.hidden&&!hideObjectTargets.value.includes(o.name)))
function hideUnselectedObjects(){
  if(!canHideUnselectedObjects.value||duplicatePlacement.value||vp?.hasGrab())return false
  const keep=[...hideObjectTargets.value]
  void edit('object_hide_unselected',{keep,active:keep.includes(activeName.value)?activeName.value:null})
  return true
}
const canRevealObjects=computed(()=>display.value==='object'&&online.value&&!busy.value&&!previewing.value&&
  !readOnlyObject.value&&!inCamera.value&&!localTarget.value&&!numericTransform.value&&tool.value==='select'&&
  (state.value?.objects||[]).some(o=>o.kind==='MESH'&&o.editable&&o.viewportHidden&&!o.viewportGloballyHidden))
function revealHiddenObjects(){
  if(!canRevealObjects.value||duplicatePlacement.value||vp?.hasGrab())return false
  void edit('object_reveal_hidden',{})
  return true
}
const hiddenElementCount=computed(()=>(['v','e','f']).reduce((n,k)=>n+(mesh.value?.hidden?.[k]?.length||0),0))
const canHideMesh=computed(()=>canTopologyPreview.value&&!!sel.value.length)
const canRevealMesh=computed(()=>canTopologyPreview.value&&hiddenElementCount.value>0)
function meshVisibility(action){
  if(!(action==='REVEAL'?canRevealMesh.value:canHideMesh.value))return false
  edit('mesh_visibility',{mode:mode.value,ids:[...sel.value],action})
  return true
}
function selectedOp(op){edit(op,{mode:mode.value,ids:sel.value})}
function leaveSceneCamera(){if(inCamera.value){inCamera.value=false;vp?.showSceneCamera(null)}}
function toggleSceneCamera(){
  if(localTarget.value){status.value='先退出局部视图，再进入场景相机';return}
  if(numericTransform.value)return
  if(inCamera.value){leaveSceneCamera();status.value='已返回原视口';return}
  const c=frameCamera.value
  if(!c?.projection){status.value=c?'此相机类型暂不能预览：'+c.type:'场景未指定相机';return}
  tool.value='select'
  if(vp?.showSceneCamera(c)){inCamera.value=true;status.value='只读取景 · '+c.name+' · 再按 Num0 返回'}
}
function setCam(view,fit=false){if(numericTransform.value)return;leaveSceneCamera();vp?.view(view,fit);camera.value=view;projection.value=view==='iso'?'persp':'ortho'}
function restoreNative(){
  exitLocalView()
  solidColorType.value='SINGLE'
  shading.value=nativeLayout.value?.view?.shading==='WIREFRAME'?'WIREFRAME':'SOLID'
  if(nativeLayout.value?.view){
    leaveSceneCamera();
    if(nativeLayout.value.view.projection==='CAMERA'){vp?.nativeView({...nativeLayout.value.view,projection:'PERSP'});camera.value='iso';projection.value='persp';toggleSceneCamera();return}
    if(!vp?.nativeView(nativeLayout.value.view))return
    camera.value='iso';projection.value=nativeLayout.value.view.projection==='ORTHO'?'ortho':'persp'
  }
}
const viewSaveOpen=ref(false),viewSaveDraft=shallowRef(null)
const canSaveView=computed(()=>!localTarget.value&&online.value&&!busy.value&&!previewing.value&&!inCamera.value&&
  !numericTransform.value&&tool.value==='select'&&!!activeLayout.value?.view&&
  activeLayout.value?.areas.filter(a=>a.kind==='VIEW_3D').length===1)
function openViewSave(){
  if(!canSaveView.value||vp?.hasGrab()||insetActive.value)return
  const d=vp?.currentNativePose(),w=activeLayout.value
  if(!d)return
  viewSaveDraft.value={revision:state.value.revision,workspace:w.name,screen:w.screen,...d}
  viewSaveOpen.value=true
}
async function applyViewSave(){
  const d=viewSaveDraft.value
  if(!viewSaveOpen.value||!d||!canSaveView.value||d.revision!==state.value?.revision||
      d.workspace!==activeLayout.value?.name||d.screen!==activeLayout.value?.screen)return
  viewSaveOpen.value=false
  if(await edit('viewport_pose',d))referenceSpace.value=d.workspace
}
const shadePlacement=shallowRef(null)
const shadeStyle=computed(()=>shadePlacement.value?{left:shadePlacement.value.x+'px',top:shadePlacement.value.y+'px',
  width:shadeSize.width+'px',height:shadeSize.height+'px'}:undefined)
let shadeTrigger=null
function openShadeMenu(trigger){
  if(inCamera.value||previewing.value||busy.value||vp?.hasGrab()||numericTransform.value||tool.value==='box'||tool.value==='loop')return false
  shadeTrigger=trigger
  const rect=host.value?.getBoundingClientRect()
  shadePlacement.value=placeShadePie(rect,trigger?.matches('canvas')?snapPointer:null)
  shadeMenu.value=true
  return true
}
function shadeMenuKeys(e){
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.isComposing||!e.key.startsWith('Arrow'))return
  e.preventDefault();e.stopPropagation()
  const next=shadeArrow(e.key)
  if(next&&!e.repeat)setShading(next)
}
function returnShadeFocus(e){
  e.preventDefault()
  const target=shadeTrigger?.isConnected&&!shadeTrigger.disabled?shadeTrigger:host.value?.querySelector('canvas')
  target?.focus({preventScroll:true})
  shadeTrigger=null
}
function setShading(value){
  if(!['SOLID','WIREFRAME'].includes(value)||inCamera.value)return
  shadeMenu.value=false
  shading.value=value
  status.value='着色：'+(value==='WIREFRAME'?'线框':'实心')+' · 未写入存档'
}
const solidColorReason=computed(()=>{
  if(inCamera.value||previewing.value)return '预览和相机视图保持原着色。'
  if(faceOrientation.value&&canShowFaceOrientation.value)return '面朝向检查优先，不显示材质颜色。'
  if(display.value==='edit'&&xray.value)return '穿透选择优先，不显示材质颜色。'
  if(display.value!=='edit'&&mirror.value&&mesh.value?.evaluated?.tri&&!mesh.value.evaluated.materialColors)
    return '当前评估网格的颜色不可核验或已超出容量，保持灰色。'
  return '使用对应网格的视口材质 RGB；无法核验或超出容量的网格保持灰色。不显示着色器或贴图。'
})
const canOpenSolidColorSettings=computed(()=>shading.value==='SOLID'&&!busy.value&&
  !inCamera.value&&!previewing.value&&!numericTransform.value&&tool.value!=='box'&&tool.value!=='loop')
function setSolidColorOpen(open){
  if(open&&(!canOpenSolidColorSettings.value||vp?.hasGrab()))return
  solidColorOpen.value=open
}
function setSolidColorType(e){
  const value=e.target.value
  if(!solidColorOpen.value||!canOpenSolidColorSettings.value||!['SINGLE','MATERIAL'].includes(value))return
  solidColorType.value=value
  status.value='实心颜色：'+(value==='MATERIAL'?'材质显示色':'单色')+' · 未写入存档'
}
const localEligible=computed(()=>localViewTarget({
  selected:objectSelection.value.selected,active:activeSelected(objectSelection.value),
  objects:state.value?.objects,previewing:previewing.value,inCamera:inCamera.value,
  busy:busy.value||!online.value,modal:!!numericTransform.value||tool.value!=='select'
}))
function exitLocalView(){
  if(!localTarget.value)return false
  const pose=localBrowserPose.value
  localTarget.value=null;localBrowserPose.value=null
  if(vp?.localView(false)&&pose){camera.value=pose.camera;projection.value=pose.projection}
  return true
}
function toggleLocalView(){
  if(busy.value||numericTransform.value||tool.value!=='select'||vp?.hasGrab())return false
  if(exitLocalView()){
    status.value='已退出局部视图 · 未写入存档';return true
  }
  const target=localEligible.value
  if(!target||!objectPicked.value||!vp?.localView(true))return false
  localBrowserPose.value={camera:camera.value,projection:projection.value}
  localTarget.value=target;status.value='局部视图 · 仅显示 '+target+' · 未写入存档'
  return true
}
const canFrameViewport=computed(()=>online.value&&!busy.value&&!inCamera.value&&!previewing.value&&
  !numericTransform.value&&!insetActive.value&&tool.value==='select')
function frameAllMeshes(){
  if(!canFrameViewport.value)return false
  const result=vp?.frameAll()
  if(!result)return false
  if(result.blocked){status.value=result.blocked;return true}
  const center=result.center.map(x=>Math.abs(x)<.0005?0:Number(x.toFixed(3))).join(' / ')
  status.value=(localTarget.value?'已框入局部网格':'已框入可见网格')+' · '+result.count+' 件 · 中心 '+center+' · 未写入存档'
  return true
}
function frameSelectedMeshes(allowObjectFallback=false){
  if(!canFrameViewport.value)return false
  const result=vp?.frameSelected({allowObjectFallback:allowObjectFallback===true})
  if(result?.blocked)status.value=result.blocked
  else if(result){
    const center=result.center.map(x=>Math.abs(x)<.0005?0:Number(x.toFixed(3))).join(' / ')
    if(result.elements){
      status.value=(result.recenter?'已居中选区（正交缩放不变）':'已框入网格选区')+' · '+result.count+' 个顶点 · 中心 '+center+' · 未写入存档'
    }else status.value='已框入所选网格 · '+result.count+' 件 · 中心 '+center+' · 未写入存档'
  }
  return true
}
function toggleProjection(){if(numericTransform.value)return;leaveSceneCamera();projection.value=projection.value==='persp'?'ortho':'persp';vp?.project(projection.value)}
const viewPieMenu=ref(null),viewPieRequest=shallowRef(null)
const viewPieContext=computed(()=>online.value&&!busy.value&&!!state.value&&!previewing.value&&
  !numericTransform.value&&['select','move','place'].includes(tool.value)?
  JSON.stringify([vertexGroupDocumentEpoch.value,state.value.revision,workspace.value,name.value,display.value,
    mode.value,sel.value,objectSelection.value,tool.value,inCamera.value,camera.value,projection.value,localTarget.value]):null)
function viewPieAllowed(){
  return viewPieActions.filter(id=>id==='camera'?inCamera.value||!!frameCamera.value?.projection&&!localTarget.value:
    id==='frame'?canFrameViewport.value&&(display.value==='edit'?sel.value.length>0:objectSelection.value.selected.length>0):true)
}
function cancelViewPie(intent){if(viewPieRequest.value===intent)viewPieRequest.value=null}
watch(viewPieContext,key=>{
  const intent=viewPieRequest.value
  if(intent&&intent.kind!=='mode'&&intent.key!==key){viewPieRequest.value=null;viewPieMenu.value?.close({restoreFocus:false})}
},{flush:'sync'})
function openViewPie(e){
  const canvas=host.value?.querySelector('canvas'),key=viewPieContext.value
  if(!key||!vp||vp.hasGrab()||viewPieRequest.value||pointerMenuConflict('view')||pointerAddModalPresent()||!canOpenViewPie(e,canvas)||!viewPieMenu.value)return false
  const intent=Object.freeze({key})
  if(!viewPieMenu.value.openAt({viewport:canvas,clientX:snapPointer?.x,clientY:snapPointer?.y,request:intent,allowed:viewPieAllowed()}))return false
  viewPieRequest.value=intent
  return true
}
function acceptViewPie(id,intent){
  if(!intent||viewPieRequest.value!==intent)return false
  if(intent.kind==='mode')return acceptModePie(id,intent)
  viewPieRequest.value=null
  if(intent.key!==viewPieContext.value||!vp||vp.hasGrab()||pointerMenuConflict('view')||pointerAddModalPresent()||!viewPieAllowed().includes(id))return false
  if(id==='camera')toggleSceneCamera()
  else if(id==='frame')frameSelectedMeshes()
  else setCam(id)
  return true
}
// Default Blender Ctrl+Tab invokes a mode pie for a mesh, but directly
// toggles Object/Pose for a non-edit armature. Never emulate that special
// path: this frontend only exposes existing single editable mesh modes.
const modePieContext=computed(()=>writable.value&&!modelLocked.value&&!mesh.value?.objectHidden&&
  mesh.value?.name===name.value&&state.value?.objects?.some(o=>o.name===name.value&&o.kind==='MESH')?
  viewPieContext.value:null)
watch([modePieContext,mesh],([key,currentMesh])=>{
  const intent=viewPieRequest.value
  if(intent?.kind==='mode'&&(intent.key!==key||intent.mesh!==currentMesh)){
    viewPieRequest.value=null;viewPieMenu.value?.close({restoreFocus:false})
  }
},{flush:'sync'})
// Header click fallback bypasses keyboard routing; guard live modal refs even
// before a Reka portal has mounted. This is read-only mode UI, not an edit.
function modePieModalPresent(excludeCollapse=false,owner='view',reactiveOnly=false,excludeDeleteLoop=false){
  return (!excludeCollapse&&collapseOpen.value)||(!excludeDeleteLoop&&deleteLoopBusy.value)||pointerMenuConflict(owner)||(!reactiveOnly&&pointerAddModalPresent(excludeCollapse,owner==='edge',owner==='face',excludeDeleteLoop,owner==='vertex',owner))||pendingFrame.value!==null||
    areaDialog.value||edgeLengthDialog.value||edgeDirectionDialog.value||edgeFaceCountDialog.value||
    addDialog.value||regionPending.value||modelingMenu.value||meshContextOpen.value||dimensionDialog.value||itemCenterDialog.value||bySidesDialog.value||
    uvUnwrapOpen.value||uvCreateOpen.value||uvActivateOpen.value||uvPackOpen.value||uvAverageOpen.value||uvRenameOpen.value||uvPinOpen.value||uvResetOpen.value||
    materialCreateOpen.value||materialColorOpen.value||materialAttachOpen.value||materialCreateBindOpen.value||materialBindOpen.value||materialRemoveOpen.value||materialRenameOpen.value||materialLinkModeOpen.value||
    duplicatePlacement.value||extrudeGesture.value||insetGesture.value||slideVertexGesture.value||proportionalSession.value||knifeScope.value||
    insetActive.value||extrudeActive.value||slideVertexActive.value||duplicateElementsActive.value||
    bisectOpen.value||stackPairOpen.value||namedBlendOpen.value||opSearchOpen.value||viewSaveOpen.value||slideVertexOpen.value||separateDialog.value||joinDialog.value||
    duplicateDialog.value||renameDialog.value||applyTransformDialog.value||originDialog.value||singleUserDialog.value||normalsDialog.value||splitDialog.value||bridgeDialog.value||fillDialog.value||
    gridFillOpen.value||vertexBevelOpen.value||individualExtrudeOpen.value||individualInsetOpen.value||checkerOpen.value||shrinkFattenOpen.value||triangulateDialog.value||triPairDialog.value||
    bakeBooleanDialog.value||bakeMirrorDialog.value||extrudeDialog.value||duplicateElementsDialog.value||shadeMenu.value||solidColorOpen.value||sphereOpen.value||
    extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value||
    edgeCreaseOpen.value||dissolveVerticesOpen.value||symmetrizeOpen.value||limitedDissolveOpen.value||sharpDialog.value||mirrorDialog.value||snapDialog.value||insetDialog.value||cursorDialog.value||weldDialog.value||dissolveDialog.value||deleteDialog.value||boolPreviewDialog.value||
    vp?.isLassoSelecting?.()||vp?.isCircleSelecting?.()
}
function launchModePie(canvas,point){
  const key=modePieContext.value
  if(!canvas||!key||!vp||vp.hasGrab()||viewPieRequest.value||modePieModalPresent()||!viewPieMenu.value)return false
  const intent=Object.freeze({kind:'mode',key,mesh:mesh.value})
  if(!viewPieMenu.value.openAt({viewport:canvas,clientX:point?.x,clientY:point?.y,
      request:intent,variant:'mode',current:display.value,allowed:modePieActions}))return false
  viewPieRequest.value=intent
  return true
}
function openModePie(e){
  const canvas=host.value?.querySelector('canvas')
  return canOpenModePie(e,canvas)&&launchModePie(canvas,snapPointer)
}
function openModePieFromButton(e){
  // Chrome or the OS may reserve Ctrl+Tab; the adjacent button provides
  // an explicit pointer route without replacing the original mode dropdown.
  const canvas=host.value?.querySelector('canvas'),rect=canvas?.getBoundingClientRect()
  if(!rect||!e?.currentTarget)return false
  const button=e.currentTarget.getBoundingClientRect()
  const x=e.detail>0&&Number.isFinite(e.clientX)?e.clientX:(button.left+button.right)/2
  const y=e.detail>0&&Number.isFinite(e.clientY)?e.clientY:(button.top+button.bottom)/2
  const point={x:Math.max(rect.left,Math.min(rect.right,x)),y:Math.max(rect.top,Math.min(rect.bottom,y))}
  return launchModePie(canvas,point)
}
function acceptModePie(id,intent){
  if(!intent||intent.kind!=='mode'||viewPieRequest.value!==intent)return false
  viewPieRequest.value=null
  if(intent.key!==modePieContext.value||intent.mesh!==mesh.value||!vp||vp.hasGrab()||modePieModalPresent()||!modePieActions.includes(id))return false
  // Mode menu is an explicit set, not a toggle. Choosing the current mode
  // must not clear its current selection or disturb archive state.
  if(id!==display.value)setDisplay(id)
  return true
}
// Blender 4.3.2 toggles SpaceView3D.show_region_ui and
// show_region_toolbar; this overlay never changes the native saved flags.
const viewportRegionOverrides=shallowRef({})
const viewportRegionKey=computed(()=>[activeLayout.value?.name||workspace.value,activeLayout.value?.screen||''].join(':'))
const viewportRegions=computed(()=>{
  const native=activeLayout.value?.view?.regions,override=viewportRegionOverrides.value[viewportRegionKey.value]
  const raw=Number(native?.sidebarWidth)
  return {sidebar:override?.sidebar??native?.sidebar??false,toolbar:override?.toolbar??native?.toolbar??true,
    width:raw>=120?Math.min(260,Math.max(164,Math.round(raw))):212}
})
const showViewportSidebar=computed(()=>viewportRegions.value.sidebar&&!inCamera.value&&!previewing.value)
const canToggleViewportRegions=computed(()=>online.value&&!busy.value&&!inCamera.value&&!previewing.value&&
  !numericTransform.value&&!insetActive.value&&!extrudeActive.value&&!duplicatePlacement.value&&
  !slideVertexActive.value&&tool.value==='select'&&!vp?.hasGrab())
function toggleViewportRegion(key){
  if(!canToggleViewportRegions.value||!['toolbar','sidebar'].includes(key)||
     (key==='toolbar'&&display.value!=='edit'))return false
  const now=!viewportRegions.value[key],id=viewportRegionKey.value
  viewportRegionOverrides.value={...viewportRegionOverrides.value,[id]:{
    ...viewportRegionOverrides.value[id],[key]:now
  }}
  status.value=(key==='sidebar'?'视口侧栏':'视口工具栏')+(now?'已显示':'已隐藏')+' · 未写入存档'
  return true
}
const objectLocks=computed(()=>mesh.value?.transformLocks||{})
const axisLocked=(channel,i)=>!!objectLocks.value[channel]?.[i]
const transformDraftValid=computed(()=>{
  const valid=arr=>Array.isArray(arr)&&arr.length===3&&arr.every(x=>x!==''&&x!==null&&Number.isFinite(Number(x))&&Math.abs(Number(x))<=10000)
  return valid(pos.value)&&valid(scale.value)&&scale.value.every(x=>Math.abs(Number(x))>=.0001)&&
    (rot.value===null||valid(rot.value))
})
const sidebarTransforms=computed(()=>{
  if(display.value!=='object'||!objectPicked.value||readOnlyObject.value)return []
  return [{key:'position',label:'位置',values:pos.value,step:.1},
    {key:'rotation',label:'欧拉旋转（度）',values:rot.value,step:1},
    {key:'scale',label:'缩放',values:scale.value,step:.1}]
})
const itemDimensions=computed(()=>display.value==='object'&&objectPicked.value&&!readOnlyObject.value?
  nativeDimensions(mesh.value?.dimensions):null)
const dimensionDialog=ref(false),dimensionDraft=shallowRef(null),dimensionValues=ref([])
const dimensionsEditBlock=computed(()=>typeof mesh.value?.dimensionsEditBlock==='string'?mesh.value.dimensionsEditBlock:'')
const canSetDimensions=computed(()=>showViewportSidebar.value&&display.value==='object'&&writable.value&&itemDimensions.value?.raw.every(x=>x>1e-6)&&
  mesh.value?.dimensionsEditBlock===null&&!localTarget.value)
const dimensionPayload=computed(()=>{
  const d=dimensionDraft.value
  if(!dimensionDialog.value||!d||!canSetDimensions.value||d.object!==name.value||d.revision!==state.value?.revision||
     dimensionValues.value.length!==3)return null
  const values=dimensionValues.value
  if(values.some(v=>v===''||v===null||!Number.isFinite(Number(v))||Number(v)<=0))return null
  const raw=dimensionDraftToNative(d.raw,d.original,values,d.factor)
  if(raw.some(v=>v<=1e-6||v>10000))return null
  if(raw.every((v,i)=>Math.abs(v-d.raw[i])<=Math.max(1e-7,1e-7*d.raw[i])))return null
  return {object:d.object,size:raw}
})
function openDimensions(){
  if(!canSetDimensions.value)return false
  const v=itemDimensions.value,meta=mesh.value.dimensions
  const f=nativeDimensions({...meta,raw:[1,1,1]})?.values?.[0]
  if(!Number.isFinite(f)||f<=0)return false
  const original=dimensionDraftValues(v.values)
  dimensionValues.value=[...original]
  dimensionDraft.value={object:name.value,revision:state.value.revision,unit:v.unit,factor:f,
    raw:[...v.raw],original,locked:[...(mesh.value.transformLocks?.scale||[])]}
  dimensionDialog.value=true
  return true
}
function applyDimensions(){
  const d=dimensionPayload.value
  if(!d)return
  dimensionDialog.value=false
  return edit('object_dimensions',{size:d.size},d.object)
}
watch([name,()=>state.value?.revision],()=>{dimensionDialog.value=false})
const itemCenterSpace=ref('LOCAL')
const itemCenter=computed(()=>display.value==='edit'&&objectPicked.value&&mesh.value?
  itemSelectionCenter(mesh.value,mode.value,sel.value):null)
const itemCenterCoords=computed(()=>itemCenterSpace.value==='WORLD'?itemCenter.value?.world:itemCenter.value?.local)
const itemCenterDialog=ref(false),itemCenterDraft=shallowRef(null),itemCenterFields=ref([])
const itemCenterResult=shallowRef(null),itemCenterStatus=ref('')
const canMoveItemCenter=computed(()=>showViewportSidebar.value&&canTopologyPreview.value&&!!itemCenterCoords.value?.length)
const itemCenterParams=computed(()=>{
  const d=itemCenterDraft.value
  if(!itemCenterDialog.value||!d||!canMoveItemCenter.value||d.revision!==state.value?.revision||
     d.object!==name.value||d.mode!==mode.value||d.ids.length!==sel.value.length||
     d.ids.some((id,i)=>id!==sel.value[i])||d.space!==itemCenterSpace.value)return null
  return {object:d.object,center:{space:d.space,mode:d.mode,ids:d.ids,
    target:itemCenterFields.value.map((x,i)=>Number(x)===d.initial[i]?d.raw[i]:Number(x))}}
})
const itemCenterQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-item-center',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(result,error)=>{
  if(!itemCenterParams.value)return
  itemCenterResult.value=result?.object===itemCenterParams.value.object?result:null
  itemCenterStatus.value=result?'预览就绪 · 未写入存档':error?.message||'无法预览选区位移'
})
watch(itemCenterResult,r=>vp?.weldPreview(r),{flush:'post'})
watch(itemCenterParams,params=>{
  itemCenterQueue.invalidate();itemCenterResult.value=null
  if(!params){if(itemCenterDialog.value)itemCenterDialog.value=false;return}
  const fields=itemCenterFields.value,d=itemCenterDraft.value
  if(fields.some(x=>x===''||x===null||!Number.isFinite(Number(x))||Math.abs(Number(x))>10000)){
    itemCenterStatus.value='请输入 ±10000 以内的 Blender 坐标';return
  }
  if(fields.every((x,i)=>Number(x)===d.initial[i])){
    itemCenterStatus.value='修改坐标以预览统一平移';return
  }
  itemCenterStatus.value='正在验证每个顶点的位移…'
  itemCenterQueue.submit(params)
},{flush:'sync'})
function openItemCenter(){
  if(!canMoveItemCenter.value)return false
  const raw=[...itemCenterCoords.value],initial=raw.map(v=>Math.round(v*100000)/100000)
  itemCenterFields.value=[...initial]
  itemCenterDraft.value={object:name.value,revision:state.value.revision,mode:mode.value,ids:[...sel.value],
    space:itemCenterSpace.value,initial,raw}
  itemCenterDialog.value=true
  return true
}
function applyItemCenter(){
  const p=itemCenterParams.value
  if(!p||!itemCenterResult.value)return
  itemCenterDialog.value=false
  return edit('item_center',p.center,p.object)
}
function ws(key){
  if(workspace.value===key||!canChangeDock())return
  maxViewport.value=false
  resetNumericPreview()
  numericTransform.value=null
  restoreProjectFrame()
  exitLocalView()
  leaveSceneCamera()
  const pose=vp?.currentNativePose()
  if(pose)workspaceViewportState.set(workspace.value,{pose,view:camera.value,shading:shading.value,materialType:solidColorType.value})
  workspacePanelState.set(workspace.value,{query:query.value,propTab:propTab.value})
  workspace.value=key
  referenceSpace.value=activeLayout.value?.name||'Layout'
  const saved=workspaceViewportState.get(key)
  if(saved&&vp?.nativeView(saved.pose,saved.view)){
    camera.value=saved.view
    projection.value=saved.pose.projection==='ORTHO'?'ortho':'persp'
    shading.value=saved.shading
    solidColorType.value=saved.materialType??'SINGLE'
  }else restoreNative()
  display.value=key==='model'&&objectPicked.value?'edit':'object'
  const panel=workspacePanelState.get(key)
  query.value=panel?.query??''
  propTab.value=panel?.propTab??defaultPropertyTab(key)
  sel.value=[];tool.value='select'
}
function setDisplay(value){if(numericTransform.value)return;if(previewing.value||value==='edit'&&!objectPicked.value)return;leaveSceneCamera();display.value=value;sel.value=[];tool.value='select';propTab.value=value==='edit'?'tool':'object'}
function boxTool(){
  if(!writable.value||display.value!=='edit')return
  tool.value=tool.value==='box'?'select':'box'
  if(tool.value==='box')status.value='框选：左键拖选，中键或 Ctrl 左键拖减，Esc 取消'
}
function boxSelection(ids,subtract){
  if(!writable.value||tool.value!=='box')return
  const filtered=new Set(ids)
  sel.value=subtract?sel.value.filter(i=>!filtered.has(i)):[...new Set([...sel.value,...ids])]
  status.value='已选择 '+sel.value.length+' '+labels[mode.value]+(xray.value?' · 穿透':'')
  tool.value='select'
}
function cancelBox(){tool.value='select';status.value='框选已取消'}
// Loop picking uses a temporary edge hit-test in viewport.js. Keep the user's
// domain, selection and pick history untouched until a native cut is accepted.
const loopSession=shallowRef(null)
const loopContext=computed(()=>display.value==='edit'&&writable.value&&!modelLocked.value&&
  !mesh.value?.objectHidden&&!numericTransform.value&&pendingFrame.value===null?
  JSON.stringify([vertexGroupDocumentEpoch.value,state.value?.revision,name.value,workspace.value,
    mode.value,sel.value,meshPickHistory.value,localTarget.value]):null)
function clearLoopFeedback(){
  slip.value=null;slipDigits.value='';slipInvalid.value=false;loopCount.value=1
}
function releaseCut(session){
  loopSession.value=null
  if(tool.value==='loop')tool.value=session?.key===loopContext.value&&session?.mesh===mesh.value?session.tool:'select'
  clearLoopFeedback()
}
watch([loopContext,tool,mesh],([key,currentTool,currentMesh])=>{
  const session=loopSession.value
  if(session&&(session.key!==key||currentTool!=='loop'||session.mesh!==currentMesh)){
    // Never restore an old object's tool or selection over a changed scope.
    releaseCut(session)
    status.value='环切范围已变化，未写入网格'
  }
},{flush:'sync'})
function quickCut(){
  if(tool.value==='loop')return cancelCut()
  const key=loopContext.value
  if(!key||!['select','move','place'].includes(tool.value)||vp?.hasGrab()||
      globalThis.document?.querySelector('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]'))return false
  loopSession.value=Object.freeze({key,tool:tool.value,mesh:mesh.value})
  tool.value='loop'
  status.value='悬停四边面环起始边，滚轮设置 1–4 刀，右键取消'
  host.value?.querySelector('canvas')?.focus({preventScroll:true})
  return true
}
function cutAt({i,factor,anchor,cuts=1}){
  const session=loopSession.value
  if(!session||tool.value!=='loop')return false
  if(session.key!==loopContext.value||session.mesh!==mesh.value){cancelCut();return false}
  // Restore the prior tool before submitting, so a rejected/failed request
  // leaves UI state intact. Only edit()'s success path selects the new edges.
  releaseCut(session)
  return edit('loopcut',{mode:'e',ids:[i],factor,anchor,cuts})
}
function cancelCut(){
  const session=loopSession.value
  if(!session||tool.value!=='loop')return false
  releaseCut(session)
  status.value='环切已取消，网格未改动'
  return true
}
function loopBlur(){if(loopSession.value)cancelCut()}
function slideCut(factor,digits='',invalid=false){
  slip.value=factor;slipDigits.value=digits;slipInvalid.value=invalid
  status.value=invalid?'百分比须在 1–99 · 未写入存档':
    '滑移 '+Math.round(factor*100)+'% · 左键或 Enter 确认，右键居中'
}
function configureLastAdd(){
  if(numericTransform.value||!state.value?.lastAdd||busy.value)return
  err.value='';addDraft.value=JSON.parse(JSON.stringify(state.value.lastAdd));addDialog.value=true
}
async function applyAdd(){
  const d=addDraft.value
  if(!d||!state.value?.lastAdd||d.name!==state.value.lastAdd.name)return
  const okay=await edit('adjust_primitive',{kind:d.kind,params:d.params,at:d.at.map(Number),rotation:d.rotation.map(Number),geometryMode:d.geometryMode||'object',selectMode:mode.value},d.name)
  if(okay)addDialog.value=false
}
function shape(kind){
  if(kind==='empty'){if(display.value!=='edit')edit('empty');return}
  if(display.value==='edit'&&!writable.value){err.value='请选择可编辑网格后再添加几何体';return}
  edit('primitive',{kind,geometryMode:display.value,selectMode:mode.value})
}
function transform(){
  if(!canWriteObjectTransform.value||!transformDraftValid.value)return
  edit('object_transform',{position:pos.value.map(Number),rotation:rot.value?.map(Number)??null,scale:scale.value.map(Number)})
}
function readMirror(id,source=mesh.value){
  const m=source?.modifierInfo?.find(m=>m.kind==='MIRROR'&&m.name===id)
  mirrorId.value=m?.name||''
  mirrorDraft.value=m?JSON.parse(JSON.stringify(m.mirror)):mirrorDefaults()
}
const mirrorMergeField=ref(null),mirrorBisectField=ref(null)
const mirrorDistanceContext=computed(()=>JSON.stringify([name.value,mirrorId.value,state.value?.revision]))
const mirrorDistanceValid=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=100
const mirrorDraftValid=computed(()=>mirrorDraft.value.axes.some(Boolean)&&
  mirrorDistanceValid(mirrorDraft.value.mergeDistance)&&mirrorDistanceValid(mirrorDraft.value.bisectDistance)&&
  mirrorMergeField.value?.draftValid!==false&&mirrorBisectField.value?.draftValid!==false)
function commitMirror(){
  if(!writable.value||!mirrorDraftValid.value)return
  const d=mirrorDraft.value
  edit('mirror',{method:'configure',modifier:mirrorId.value||null,axes:d.axes,bisect:d.bisect,flip:d.flip,
    clipping:d.clipping,merge:d.merge,mergeDistance:Number(d.mergeDistance),bisectDistance:Number(d.bisectDistance)})
}
const stackPairOpen=ref(false),stackPairPreview=shallowRef(null),stackPairStatus=ref('')
let stackPairGeneration=0
const canSwapStackPair=computed(()=>{
  const mods=mesh.value?.modifierInfo||[]
  return writable.value&&display.value==='object'&&!numericTransform.value&&!previewing.value&&!inCamera.value&&!localTarget.value&&
    mods.length===2&&mods.some(m=>m.kind==='MIRROR')&&mods.some(m=>m.kind==='BOOLEAN'&&m.solver==='EXACT'&&m.operation==='DIFFERENCE')
})
watch(stackPairOpen,open=>{
  if(open)return
  stackPairGeneration++
  if(stackPairPreview.value&&state.value){
    vp?.setMesh(autoSmoothViewportMesh(state.value),false,state.value.context||[]);syncViewport()
  }
  stackPairPreview.value=null
})
watch(()=>state.value?.revision,()=>{if(stackPairOpen.value)stackPairOpen.value=false})
async function openStackPair(){
  if(!canSwapStackPair.value||stackPairOpen.value||vp?.hasGrab())return
  const revision=state.value.revision, object=name.value, order=mesh.value.modifierInfo.map(m=>m.name)
  const g=++stackPairGeneration
  stackPairStatus.value='正在计算新顺序…';stackPairOpen.value=true
  try{
    const result=await api('/api/preview-reorder-pair',{
      method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
      body:JSON.stringify({revision,object,order})
    })
    if(g!==stackPairGeneration||!stackPairOpen.value||state.value.revision!==revision||name.value!==object)return
    if(result?.object!==object||result?.revision!==revision)return
    stackPairPreview.value=result
    vp?.setMesh({...state.value.mesh,...result.mesh,triNormals:result.mesh.triNormals??null,sharpEdges:result.mesh.sharpEdges??[],seamEdges:result.mesh.seamEdges??[],count:result.after,evaluated:null,materialColors:null},false,
        (state.value.context||[]).filter(o=>o.name!==result.operand))
    syncViewport()
    stackPairStatus.value='预览就绪 · 未写入存档'
  }catch(error){
    if(g===stackPairGeneration&&stackPairOpen.value)stackPairStatus.value=error.message
  }
}
function applyStackPair(){
  const plan=stackPairPreview.value
  if(!stackPairOpen.value||!plan||!canSwapStackPair.value||plan.revision!==state.value?.revision||plan.object!==name.value)return
  stackPairOpen.value=false
  return edit('reorder_pair',{order:plan.order},plan.object)
}

const boolPreviewDialog=ref(false),boolPreviewDraft=shallowRef(null),boolPreviewResult=shallowRef(null),boolPreviewStage=ref('')
const boolReadOnlyOkay=computed(()=>writable.value&&display.value==='object'&&!!operand.value)
const boolPreviewMatching=computed(()=>{
  const d=boolPreviewDraft.value
  if(!d||d.revision!==state.value?.revision||d.object!==name.value)return false
  if(d.pair){const pair=quickBoolPair.value;return !!pair&&d.object===pair.object&&d.operand===pair.source}
  return boolReadOnlyOkay.value&&d.operand===operand.value&&d.operation===boolOp.value
})
const boolPreviewQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-boolean',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(result,error)=>{
  if(!boolPreviewDialog.value||!boolPreviewMatching.value)return
  const d=boolPreviewDraft.value
  boolPreviewResult.value=(result?.object===d.object&&result.operand===d.operand&&result.operation===d.operation)?result:null
  if(boolPreviewResult.value){
    vp?.setMesh({...state.value.mesh,...result.mesh,triNormals:result.mesh.triNormals??null,sharpEdges:result.mesh.sharpEdges??[],seamEdges:result.mesh.seamEdges??[],count:result.count,evaluated:null,materialColors:null},false,
        (state.value.context||[]).filter(o=>o.name!==d.operand))
    syncViewport()
  }
  boolPreviewStage.value=boolPreviewResult.value?'预览就绪 · 未写入存档':error?.message||'无法预览布尔'
})
watch([boolPreviewDialog,boolPreviewMatching,boolPreviewDraft],()=>{
  boolPreviewQueue.invalidate()
  const didReplace=!!boolPreviewResult.value
  boolPreviewResult.value=null
  if(didReplace&&state.value){
    vp?.setMesh(autoSmoothViewportMesh(state.value),false,state.value.context||[])
    syncViewport()
  }
  if(!boolPreviewDialog.value)return
  if(!boolPreviewMatching.value){boolPreviewDialog.value=false;return}
  boolPreviewStage.value='正在用 Blender EXACT 求值…'
  const {object,operand,operation,pair}=boolPreviewDraft.value
  boolPreviewQueue.submit({object,operand,operation,...(pair?{selected:[object,operand]}:{})})
},{flush:'sync'})
function openBoolPreview(){
  if(!boolReadOnlyOkay.value||boolPreviewDialog.value)return
  boolPreviewDraft.value={revision:state.value.revision,object:name.value,operand:operand.value,operation:boolOp.value}
  boolPreviewDialog.value=true
}
async function publishBoolPreview(){
  if(!boolPreviewDialog.value||!boolPreviewMatching.value||!boolPreviewResult.value)return
  const d=boolPreviewDraft.value
  const plan=boolPreviewResult.value
  boolPreviewDialog.value=false
  if(!d.pair&&plan.mirrorInput){
    mirror.value=true;propTab.value='mods'
    return edit('boolean',{method:'configure_mirror_preview',operand:d.operand,operation:d.operation,mirrorInput:plan.mirrorInput},d.object)
  }
  if(!d.pair)return boolean('configure')
  if(await edit('boolean_pair_operation',{operand:d.operand,selected:[d.object,d.operand],operation:d.operation},d.object)){
    quickBoolDisplay.value={object:d.object,operand:d.operand}
    showCutter.value=true;mirror.value=true
    syncViewport()
  }
}
function boolean(method){if(method==='configure'){setDisplay('object');propTab.value='mods';mirror.value=true} edit('boolean',{method,operand:operand.value,operation:boolOp.value})}
const bakeBooleanDialog=ref(false),bakeBooleanDraft=shallowRef(null),bakeBooleanResult=shallowRef(null),bakeBooleanStage=ref('')
const canBakeBoolean=computed(()=>writable.value&&display.value==='object'&&!localTarget.value&&boolApplied.value&&
  mesh.value?.modifierInfo?.length===1&&webBool.value?.solver==='EXACT'&&webBool.value?.showViewport&&!vp?.hasGrab())
const bakeBooleanParams=computed(()=>{
  const d=bakeBooleanDraft.value
  if(!d||!bakeBooleanDialog.value||!canBakeBoolean.value||d.revision!==state.value?.revision||d.object!==name.value||
      d.bake.operand!==webBool.value.operand||d.bake.operation!==webBool.value.operation)return null
  return {object:d.object,bake:d.bake}
})
const bakeBooleanQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-bake-boolean',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(r,error)=>{
  const current=bakeBooleanParams.value
  if(!current)return
  bakeBooleanResult.value=r?.object===current.object&&r.operand===current.bake.operand&&
    r.operation===current.bake.operation&&r.modifier===current.bake.modifier?r:null
  bakeBooleanStage.value=bakeBooleanResult.value?'预览就绪 · 未写入存档':error?.message||'无法应用当前修改器'
})
watch(bakeBooleanParams,params=>{
  bakeBooleanQueue.invalidate();bakeBooleanResult.value=null
  if(!params){if(bakeBooleanDialog.value)bakeBooleanDialog.value=false;return}
  bakeBooleanStage.value='正在核对 Blender 求值网格…'
  bakeBooleanQueue.submit(params)
},{flush:'sync'})
function openBakeBoolean(){
  if(!canBakeBoolean.value||bakeBooleanDialog.value||boolPreviewDialog.value)return false
  const {name:modifier,operation,operand}=webBool.value
  bakeBooleanDraft.value={object:name.value,revision:state.value.revision,bake:{modifier,operation,operand}}
  bakeBooleanDialog.value=true
  return true
}
function applyBakeBoolean(){
  const params=bakeBooleanParams.value
  if(!params||!bakeBooleanResult.value)return
  bakeBooleanDialog.value=false
  return edit('boolean_bake',params.bake,params.object)
}
const bakeMirrorDialog=ref(false),bakeMirrorDraft=shallowRef(null),bakeMirrorResult=shallowRef(null),bakeMirrorStage=ref('')
const mirrorStack=computed(()=>mesh.value?.modifierInfo??[])
const mirrorToBake=computed(()=>mirrorStack.value.find(m=>m.kind==='MIRROR'&&m.name===mirrorId.value))
const currentMirrorIndex=computed(()=>mirrorStack.value.indexOf(mirrorToBake.value))
const canMoveSelectedMirror=computed(()=>writable.value&&display.value==='object'&&!localTarget.value&&
  !vp?.hasGrab()&&currentMirrorIndex.value>=0&&mirrorStack.value.length===2&&
  mirrorStack.value.some(m=>m.kind==='ARRAY'))
function moveSelectedMirror(direction){
  if(!canMoveSelectedMirror.value)return
  const next=currentMirrorIndex.value+(direction==='UP'?-1:1)
  if(next<0||next>=mirrorStack.value.length)return
  return edit('mirror_reorder',{modifier:mirrorId.value,order:mirrorStack.value.map(m=>m.name),direction})
}
const mirrorStackCanBake=computed(()=>{
  const [first,second]=mirrorStack.value
  return !!first&&first===mirrorToBake.value&&(mirrorStack.value.length===1||
    mirrorStack.value.length===2&&second.kind==='ARRAY')
})
const canBakeMirror=computed(()=>writable.value&&display.value==='object'&&!localTarget.value&&
  mirrorStackCanBake.value&&
  !mirrorToBake.value.mirror?.mirrorObject&&!vp?.hasGrab())
const bakeMirrorParams=computed(()=>{
  const d=bakeMirrorDraft.value
  if(!d||!bakeMirrorDialog.value||!canBakeMirror.value||d.revision!==state.value?.revision||d.object!==name.value||
      d.bake.modifier!==mirrorToBake.value.name)return null
  return {object:d.object,bake:d.bake}
})
const bakeMirrorQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-bake-mirror',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(r,error)=>{
  const current=bakeMirrorParams.value
  if(!current)return
  bakeMirrorResult.value=r?.object===current.object&&r.modifier===current.bake.modifier?r:null
  bakeMirrorStage.value=bakeMirrorResult.value?'预览就绪 · 未写入存档':error?.message||'无法应用当前镜像'
})
watch(bakeMirrorParams,params=>{
  bakeMirrorQueue.invalidate();bakeMirrorResult.value=null
  if(!params){if(bakeMirrorDialog.value)bakeMirrorDialog.value=false;return}
  bakeMirrorStage.value='正在核对 Blender 镜像求值…'
  bakeMirrorQueue.submit(params)
},{flush:'sync'})
function openBakeMirror(){
  if(!canBakeMirror.value||bakeMirrorDialog.value||bakeBooleanDialog.value)return false
  bakeMirrorDraft.value={object:name.value,revision:state.value.revision,bake:{modifier:mirrorToBake.value.name}}
  bakeMirrorDialog.value=true
  return true
}
function applyBakeMirror(){
  const params=bakeMirrorParams.value
  if(!params||!bakeMirrorResult.value)return
  bakeMirrorDialog.value=false
  return edit('mirror_bake',params.bake,params.object)
}
const mirrorBakeAxes=computed(()=>bakeMirrorResult.value?.settings.axes.map((active,i)=>active?'XYZ'[i]:null).filter(Boolean).join(' / '))
const mirrorBakePlanes=computed(()=>bakeMirrorResult.value?.onPlane
  .map((count,i)=>count==null?null:'XYZ'[i]+': '+count+' 点').filter(Boolean).join(' · '))
function downloadBlend(){document.querySelector('a.download')?.click()}
const namedBlendOpen=ref(false),namedBlendDraft=ref(''),namedBlendRev=ref(null)
const namedBlendHistory=ref(false),namedBlendSlot=ref(null)
const namedBlendSlotOK=computed(()=>!namedBlendHistory.value||Number.isInteger(namedBlendSlot.value)&&namedBlendSlot.value>=0&&namedBlendSlot.value<(state.value?.history?.length||0))
const namedBlendSafe=computed(()=>blendDownloadName(namedBlendDraft.value))
const namedBlendIsCurrent=computed(()=>online.value&&!busy.value&&namedBlendRev.value===state.value?.revision)
function openNamedBlend(history=false){
  if(!online.value||busy.value||!state.value||history&&!state.value.history?.length)return
  namedBlendHistory.value=history
  namedBlendSlot.value=history?state.value.cursor:null
  namedBlendRev.value=state.value.revision
  namedBlendDraft.value=history?'历史存档':'model-r'+state.value.revision
  namedBlendOpen.value=true
}
function downloadNamedBlend(){
  if(!namedBlendOpen.value||!namedBlendSafe.value||!namedBlendIsCurrent.value||!namedBlendSlotOK.value)return
  const link=document.createElement('a')
  const params=new URLSearchParams({name:namedBlendSafe.value,rev:String(namedBlendRev.value)})
  if(namedBlendHistory.value)params.set('slot',String(namedBlendSlot.value))
  link.href='/api/download?'+params
  link.download=namedBlendSafe.value
  document.body.append(link);link.click();link.remove()
  namedBlendOpen.value=false
  status.value='已请求下载 '+namedBlendSafe.value+' · 未修改项目'
}

function eye(o){return edit('visibility',{target:o.name,hidden:!o.viewportHidden})}
function renderEye(o){return edit('render_visibility',{target:o.name,hidden:!o.renderHidden})}
function gizmoPlace(e){
  const point=gizmo.value[e.id]
  return point?{left:point[0]+'px',top:point[1]+'px',zIndex:point[2],'--axis-color':e.c}:null
}
function objectKind(k){return ({MESH:'logo',CAMERA:'camera',LIGHT:'light',EMPTY:'select'})[k]||'face'}
function areaName(a){return nativeNames[a.ui]||nativeNames[a.kind]||a.ui}
function setTool(t){if(numericTransform.value)return;tool.value=tool.value===t?'select':t;if(t==='place'){mode.value='v';sel.value=[]}}
const pivotOverride=ref(null)
const cursorWorld=computed(()=>{
  const p=state.value?.transformPivot?.cursorWorld
  return Array.isArray(p)&&p.length===3&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<=10000)?p:null
})
const cursorDialog=ref(false),cursorDraft=ref(['','',''])
let cursorDraftRevision=null
const cursorValid=computed(()=>cursorDraft.value.every(x=>String(x).trim()!==''&&Number.isFinite(Number(x))&&Math.abs(Number(x))<=10000))
const cursorChanged=computed(()=>cursorValid.value&&!!cursorWorld.value&&
  cursorDraft.value.reduce((sum,x,i)=>sum+(Math.fround(Number(x))-cursorWorld.value[i])**2,0)>1e-12)
const canPlaceCursor=computed(()=>!!cursorWorld.value&&online.value&&!busy.value&&!numericTransform.value&&!previewing.value&&!inCamera.value)
function editCursorDialog(){
  if(!canPlaceCursor.value)return
  cursorDraft.value=cursorWorld.value.map(x=>String(x))
  cursorDraftRevision=state.value.revision
  cursorDialog.value=true
}
async function commitCursor(){
  if(!cursorChanged.value||!canPlaceCursor.value)return
  if(state.value.revision!==cursorDraftRevision){cursorDialog.value=false;status.value='场景已变化，请重新打开游标坐标';return}
  const pending=edit('cursor_place',{position:cursorDraft.value.map(Number)})
  cursorDialog.value=false
  await pending
}
const insetDialog=ref(false),insetThickness=ref('0.25'),bevelSegments=ref('1'),insetDraft=shallowRef(null)
let insetTrigger=null, insetTyped=null, bevelWheel=null
const insetGesture=shallowRef(null),insetActive=computed(()=>insetDialog.value||!!insetGesture.value)
const canTopologyPreview=computed(()=>writable.value&&!modelLocked.value&&!numericTransform.value&&
  display.value==='edit'&&tool.value==='select'&&!vp?.hasGrab())
function uvFollowContext(){
  return {intent:uvViewIntent,epoch:vertexGroupDocumentEpoch.value,object:name.value,revision:state.value?.revision,
    viewerOpen:uvOpen.value,viewedMap:uvMap.value,active:uvInfo.value.active,maps:uvInfo.value.maps}
}
const uvResetOpen=ref(false),uvResetSession=shallowRef(null),uvResetStale=ref(false)
const uvResetState=computed(()=>({
  display:display.value,mode:mode.value,
  enabled:canTopologyPreview.value&&!insetActive.value&&!localTarget.value&&!inCamera.value,
  epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,object:name.value,intent:uvViewIntent,
  resetBlock:mesh.value&&Object.hasOwn(mesh.value,'uvResetBlock')?mesh.value.uvResetBlock:'尚未取得重置 UV 权限',
  uvInfo:uvInfo.value,viewerOpen:uvVisible.value,viewedMap:uvMap.value,
  faces:mesh.value?.faces,ids:sel.value,hidden:mesh.value?.hidden
}))
const uvResetEligible=computed(()=>uvResetEligibility(uvResetState.value))
const canUvReset=computed(()=>!!uvResetEligible.value.scope)
watch(uvResetEligible,eligible=>{
  if(uvResetOpen.value&&!sameUvResetScope(uvResetSession.value,eligible.scope))uvResetStale.value=true
},{flush:'sync'})
function openUvReset(){
  if(vp?.hasGrab())return false
  const eligible=uvResetEligible.value
  if(!eligible.scope){status.value=eligible.reason??'当前无法重置 UV';return false}
  uvResetSession.value=eligible.scope;uvResetStale.value=false;uvResetOpen.value=true
  return true
}
function confirmUvReset(){
  if(!uvResetOpen.value||uvResetStale.value||vp?.hasGrab())return
  const command=uvResetCommand(uvResetSession.value,uvResetState.value,uvResetStale.value)
  if(!command){uvResetStale.value=true;return}
  uvResetOpen.value=false
  return edit(command.op,command.data,command.object)
}
const uvPinOpen=ref(false),uvPinSession=shallowRef(null),uvPinStale=ref(false)
const uvPinState=computed(()=>({
  display:display.value,mode:mode.value,
  enabled:canTopologyPreview.value&&!insetActive.value&&!localTarget.value&&!inCamera.value,
  epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,object:name.value,intent:uvViewIntent,
  pinBlock:mesh.value&&Object.hasOwn(mesh.value,'uvPinBlock')?mesh.value.uvPinBlock:'尚未取得设置 UV 固定点权限',
  uvInfo:uvInfo.value,viewerOpen:uvVisible.value,viewedMap:uvMap.value,
  faces:mesh.value?.faces,ids:sel.value,hidden:mesh.value?.hidden
}))
const uvPinEligible=computed(()=>uvPinEligibility(uvPinState.value))
const canUvPin=computed(()=>!!uvPinEligible.value.scope)
watch(uvPinEligible,eligible=>{
  if(uvPinOpen.value&&!sameUvPinScope(uvPinSession.value?.scope,eligible.scope))uvPinStale.value=true
},{flush:'sync'})
function openUvPin(pin){
  if(vp?.hasGrab())return false
  const capture=captureUvPinSession(uvPinState.value,pin)
  if(!capture){status.value=uvPinEligible.value.reason??'当前无法设置 UV 固定点';return false}
  uvPinSession.value=capture;uvPinStale.value=false;uvPinOpen.value=true
  return true
}
function confirmUvPin(){
  if(!uvPinOpen.value||uvPinStale.value||vp?.hasGrab())return
  const command=uvPinCommand(uvPinSession.value,uvPinState.value,uvPinStale.value)
  if(!command){uvPinStale.value=true;return}
  uvPinOpen.value=false
  return edit(command.op,command.data,command.object)
}
const uvRenameOpen=ref(false),uvRenameSession=shallowRef(null),uvRenameDraft=ref(''),uvRenameStale=ref(false)
const uvRenameState=computed(()=>({
  enabled:writable.value&&!modelLocked.value&&!numericTransform.value&&!insetActive.value&&!localTarget.value&&!inCamera.value&&tool.value==='select',
  epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,object:name.value,intent:uvViewIntent,
  renameBlock:mesh.value&&Object.hasOwn(mesh.value,'uvRenameBlock')?mesh.value.uvRenameBlock:'尚未取得重命名 UV 图层权限',
  maps:uvInfo.value.maps,active:uvInfo.value.active,
  render:mesh.value?.uvRoleInfo?.render,clone:mesh.value?.uvRoleInfo?.clone,
  viewerOpen:uvVisible.value,viewedMap:uvMap.value
}))
const uvRenameEligible=computed(()=>uvRenameEligibility(uvRenameState.value))
const canUvRename=computed(()=>!!uvRenameEligible.value.scope)
watch(uvRenameEligible,eligible=>{
  if(uvRenameOpen.value&&!sameUvRenameScope(uvRenameSession.value,eligible.scope))uvRenameStale.value=true
},{flush:'sync'})
function openUvRename(){
  if(vp?.hasGrab())return false
  const eligible=uvRenameEligible.value
  if(!eligible.scope){status.value=eligible.reason??'当前无法重命名 UV 图层';return false}
  uvRenameSession.value=eligible.scope;uvRenameDraft.value=eligible.scope.uvMap
  uvRenameStale.value=false;uvRenameOpen.value=true
  return true
}
function uvRenameAfterContext(){
  return {intent:uvViewIntent,epoch:vertexGroupDocumentEpoch.value,object:name.value,revision:state.value?.revision,
    viewerOpen:uvVisible.value,viewedMap:uvMap.value,active:uvInfo.value.active,maps:uvInfo.value.maps,
    render:mesh.value?.uvRoleInfo?.render,clone:mesh.value?.uvRoleInfo?.clone}
}
async function confirmUvRename(){
  if(!uvRenameOpen.value||uvRenameStale.value||vp?.hasGrab())return
  const before=uvRenameSession.value
  const command=uvRenameCommand({scope:before,newName:uvRenameDraft.value,invalidated:uvRenameStale.value},uvRenameState.value)
  if(!command){uvRenameStale.value=true;return}
  uvRenameOpen.value=false
  if(await edit(command.op,command.data,command.object)&&shouldFollowUvRename(before,uvRenameAfterContext(),command.data.uvMap,command.data.newName))uvMap.value=command.data.newName
}
const uvAverageOpen=ref(false),uvAverageSession=shallowRef(null),uvAverageStale=ref(false)
const uvAverageState=computed(()=>({
  enabled:writable.value&&!modelLocked.value&&!numericTransform.value&&!insetActive.value&&!localTarget.value&&tool.value==='select',
  epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,object:name.value,
  averageBlock:mesh.value&&Object.hasOwn(mesh.value,'uvAverageBlock')?mesh.value.uvAverageBlock:'尚未取得统一活动 UV 岛比例权限',
  maps:mesh.value?.uvInfo?.maps,active:mesh.value?.uvInfo?.active,
  viewerOpen:uvOpen.value,viewedMap:uvMap.value,
  faceCount:mesh.value?.faces?.length,loopCount:Array.isArray(mesh.value?.faces)?mesh.value.faces.reduce((n,f)=>n+f.length,0):0,
  hidden:mesh.value?.hidden
}))
const uvAverageEligible=computed(()=>uvAverageScaleEligibility(uvAverageState.value))
const canUvAverage=computed(()=>!!uvAverageEligible.value.scope)
watch(uvAverageEligible,eligible=>{
  if(uvAverageOpen.value&&!sameUvAverageScaleScope(uvAverageSession.value,eligible.scope))uvAverageStale.value=true
},{flush:'sync'})
function openUvAverage(){
  if(vp?.hasGrab())return false
  const eligible=uvAverageEligible.value
  if(!eligible.scope){status.value=eligible.reason??'当前无法统一活动 UV 岛比例';return false}
  uvAverageSession.value=eligible.scope;uvAverageStale.value=false;uvAverageOpen.value=true
  return true
}
function confirmUvAverage(){
  if(!uvAverageOpen.value||uvAverageStale.value||vp?.hasGrab())return
  const command=uvAverageScaleCommand({scope:uvAverageSession.value,invalidated:uvAverageStale.value},uvAverageState.value)
  if(!command){uvAverageStale.value=true;return}
  uvAverageOpen.value=false
  return edit(command.op,command.data,command.object)
}
const uvPackOptions=UV_PACK_OPTIONS
const uvPackOpen=ref(false),uvPackSession=shallowRef(null),uvPackMarginText=ref('0.01'),uvPackStale=ref(false)
const uvPackState=computed(()=>({
  enabled:writable.value&&!modelLocked.value&&!numericTransform.value&&!insetActive.value&&!localTarget.value&&tool.value==='select',
  epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,object:name.value,
  packBlock:mesh.value&&Object.hasOwn(mesh.value,'uvPackBlock')?mesh.value.uvPackBlock:'尚未取得打包活动 UV 权限',
  maps:mesh.value?.uvInfo?.maps,active:mesh.value?.uvInfo?.active,
  viewerOpen:uvOpen.value,viewedMap:uvMap.value,
  faceCount:mesh.value?.faces?.length,loopCount:Array.isArray(mesh.value?.faces)?mesh.value.faces.reduce((n,f)=>n+f.length,0):0,
  hidden:mesh.value?.hidden
}))
const uvPackEligible=computed(()=>uvPackEligibility(uvPackState.value))
const canUvPack=computed(()=>!!uvPackEligible.value.scope)
watch(uvPackEligible,eligible=>{
  if(uvPackOpen.value&&!sameUvPackScope(uvPackSession.value,eligible.scope))uvPackStale.value=true
},{flush:'sync'})
function openUvPack(){
  if(vp?.hasGrab())return false
  const eligible=uvPackEligible.value
  if(!eligible.scope){status.value=eligible.reason??'当前无法打包活动 UV';return false}
  uvPackSession.value=eligible.scope
  uvPackMarginText.value=String(uvPackOptions.defaultMargin);uvPackStale.value=false;uvPackOpen.value=true
  return true
}
function confirmUvPack(){
  if(!uvPackOpen.value||uvPackStale.value||vp?.hasGrab())return
  const margin=parseUvPackMargin(uvPackMarginText.value,uvPackOptions).margin
  const command=uvPackCommand({scope:uvPackSession.value,margin,invalidated:uvPackStale.value},uvPackState.value,uvPackOptions)
  if(!command){uvPackStale.value=true;return}
  uvPackOpen.value=false
  return edit(command.op,command.data,command.object)
}
const uvActivateOpen=ref(false),uvActivateSession=shallowRef(null),uvActivateTarget=ref(null),uvActivateStale=ref(false)
const uvActivateState=computed(()=>({
  enabled:writable.value&&!modelLocked.value&&!numericTransform.value&&!insetActive.value&&!localTarget.value&&tool.value==='select',
  epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,object:name.value,
  activateBlock:mesh.value&&Object.hasOwn(mesh.value,'uvActivateBlock')?mesh.value.uvActivateBlock:'尚未取得切换活动 UV 图层权限',
  maps:mesh.value?.uvInfo?.maps,active:mesh.value?.uvInfo?.active,
  viewerOpen:uvOpen.value,viewedMap:uvMap.value
}))
const uvActivateChooseEligible=computed(()=>uvActivateEligibility(uvActivateState.value,'CHOOSE'))
const uvActivateViewerEligible=computed(()=>uvActivateEligibility(uvActivateState.value,'VIEWER'))
const canUvActivateChoose=computed(()=>!!uvActivateChooseEligible.value.scope)
const canUvActivateViewer=computed(()=>!!uvActivateViewerEligible.value.scope)
const activeUvActivateEligibility=computed(()=>uvActivateSession.value?.entry==='VIEWER'?uvActivateViewerEligible.value:uvActivateChooseEligible.value)
watch(activeUvActivateEligibility,eligible=>{
  if(uvActivateOpen.value&&!sameUvActivateScope(uvActivateSession.value,eligible.scope))uvActivateStale.value=true
},{flush:'sync'})
function openUvActivate(entry='CHOOSE'){
  if(vp?.hasGrab())return false
  const eligible=entry==='VIEWER'?uvActivateViewerEligible.value:uvActivateChooseEligible.value
  if(!eligible.scope){status.value=eligible.reason??'当前无法设置活动 UV';return false}
  uvActivateSession.value=eligible.scope
  uvActivateTarget.value=eligible.scope.target
  uvActivateStale.value=false;uvActivateOpen.value=true
  return true
}
async function confirmUvActivate(){
  if(!uvActivateOpen.value||uvActivateStale.value||vp?.hasGrab())return
  const capture=uvActivateSession.value
  const command=uvActivateCommand({scope:capture,target:uvActivateTarget.value,invalidated:uvActivateStale.value},uvActivateState.value)
  if(!command){uvActivateStale.value=true;return}
  const before=uvFollowContext()
  uvActivateOpen.value=false
  if(await edit(command.op,command.data,command.object)&&shouldFollowUvWrite(before,uvFollowContext(),command.data.uvMap))uvMap.value=command.data.uvMap
}
const uvCreateOpen=ref(false),uvCreateSession=shallowRef(null),uvCreateDraftName=ref(''),uvCreateMethod=ref('EMPTY'),uvCreateStale=ref(false)
const uvCreateState=computed(()=>({
  enabled:writable.value&&!modelLocked.value&&!numericTransform.value&&!insetActive.value&&!localTarget.value&&tool.value==='select',
  epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,object:name.value,
  createBlock:mesh.value&&Object.hasOwn(mesh.value,'uvCreateBlock')?mesh.value.uvCreateBlock:'尚未取得新建 UV 图层权限',
  maps:mesh.value?.uvInfo?.maps,active:mesh.value?.uvInfo?.active
}))
const uvCreateEligible=computed(()=>uvCreateEligibility(uvCreateState.value))
const canUvCreate=computed(()=>!!uvCreateEligible.value.scope)
watch(uvCreateEligible,eligible=>{
  if(uvCreateOpen.value&&!sameUvCreateScope(uvCreateSession.value,eligible.scope))uvCreateStale.value=true
},{flush:'sync'})
function openUvCreate(){
  if(vp?.hasGrab())return false
  const eligible=uvCreateEligible.value
  if(!eligible.scope){status.value=eligible.reason??'当前无法新建 UV 图层';return false}
  uvCreateSession.value=eligible.scope
  uvCreateDraftName.value='';uvCreateMethod.value='EMPTY';uvCreateStale.value=false;uvCreateOpen.value=true
  return true
}
async function confirmUvCreate(){
  if(!uvCreateOpen.value||uvCreateStale.value||vp?.hasGrab())return
  const capture=uvCreateSession.value
  const command=uvCreateCommand({scope:capture,name:uvCreateDraftName.value,method:uvCreateMethod.value,invalidated:uvCreateStale.value},uvCreateState.value)
  if(!command){uvCreateStale.value=true;return}
  const before=uvFollowContext()
  uvCreateOpen.value=false
  if(await edit(command.op,command.data,command.object)&&shouldFollowUvWrite(before,uvFollowContext(),command.data.name))uvMap.value=command.data.name
}
const uvUnwrapOpen=ref(false),uvUnwrapSession=shallowRef(null),uvUnwrapMethod=ref('ANGLE_BASED'),uvUnwrapStale=ref(false)
const uvUnwrapState=computed(()=>({
  display:display.value,mode:mode.value,
  enabled:canTopologyPreview.value&&!insetActive.value&&!localTarget.value,
  epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,object:name.value,
  unwrapBlock:mesh.value&&Object.hasOwn(mesh.value,'uvUnwrapBlock')?mesh.value.uvUnwrapBlock:'尚未取得 UV 展开权限',
  uvInfo:mesh.value?.uvInfo,viewerOpen:uvOpen.value,viewedMap:uvMap.value,
  faces:mesh.value?.faces,ids:sel.value,hidden:mesh.value?.hidden
}))
const uvUnwrapEligible=computed(()=>uvUnwrapEligibility(uvUnwrapState.value))
const canUvUnwrap=computed(()=>!!uvUnwrapEligible.value.scope)
watch(uvUnwrapEligible,eligible=>{
  if(uvUnwrapOpen.value&&!sameUnwrapScope(uvUnwrapSession.value,eligible.scope))uvUnwrapStale.value=true
},{flush:'sync'})
function openUvUnwrap(){
  if(vp?.hasGrab())return false
  const eligible=uvUnwrapEligible.value
  if(!eligible.scope){status.value=eligible.reason??'当前无法展开 UV';return false}
  uvUnwrapSession.value=eligible.scope
  uvUnwrapMethod.value='ANGLE_BASED';uvUnwrapStale.value=false;uvUnwrapOpen.value=true
  return true
}
function confirmUvUnwrap(){
  if(!uvUnwrapOpen.value||uvUnwrapStale.value||vp?.hasGrab())return
  const command=unwrapCommand({scope:uvUnwrapSession.value,method:uvUnwrapMethod.value,invalidated:uvUnwrapStale.value},uvUnwrapState.value)
  if(!command){uvUnwrapStale.value=true;return}
  uvUnwrapOpen.value=false
  return edit(command.op,command.data,command.object)
}
const canInset=computed(()=>canTopologyPreview.value&&mode.value==='f'&&sel.value.length>=1&&sel.value.length<=32)
const canBevel=computed(()=>canTopologyPreview.value&&mode.value==='e'&&sel.value.length===1)
const bevelDraft=computed(()=>insetDraft.value?.op==='bevel_edge')
const validSegments=computed(()=>!bevelDraft.value||(String(bevelSegments.value).trim()!==''&&
  Number.isInteger(Number(bevelSegments.value))&&Number(bevelSegments.value)>=1&&Number(bevelSegments.value)<=4))
const validInset=computed(()=>String(insetThickness.value).trim()!==''&&Number.isFinite(Number(insetThickness.value))&&
  Number(insetThickness.value)>=1e-5&&Number(insetThickness.value)<=1000&&validSegments.value)
const insetStage=ref(''),insetApproved=ref(false)
const matchingInset=computed(()=>{
  const d=insetDraft.value
  return !!d&&(bevelDraft.value?canBevel.value:canInset.value)&&name.value===d.object&&state.value?.revision===d.revision&&sel.value.length===d.ids.length&&sel.value.every((id,i)=>id===d.ids[i])
})
const insetQueue=latestQueue(()=>state.value?.revision,job=>api(job.bevel?'/api/preview-bevel':'/api/preview-inset',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(result,error)=>{
  if(!insetActive.value||!matchingInset.value||!validInset.value)return
  insetApproved.value=!!result&&result.object===insetDraft.value.object
  vp?.insetPreview(insetApproved.value?result:null,bevelDraft.value&&Number(bevelSegments.value)>1)
  insetStage.value=insetApproved.value
    ? (result.modifiersOmitted?'原网格预览 · 修改器确认后更新 · 未写入':'预览就绪 · 未写入存档')
    : error?.message||'无法预览当前选择'
})
watch([insetActive,insetThickness,bevelSegments,matchingInset],()=>{
  insetQueue.invalidate()
  insetApproved.value=false
  vp?.insetPreview(null)
  if(!insetActive.value)return
  if(!matchingInset.value){cancelInset('场景或选择已变化，未写入存档');return}
  if(!validSegments.value){insetStage.value='段数必须为 1–4 的整数';return}
  if(!validInset.value){
    const bevel=bevelDraft.value
    insetStage.value=insetGesture.value&&Number(insetThickness.value)===0
      ? (bevel?'远离所选边的中点，或直接输入偏移量':'向选面中心移动鼠标，或直接输入厚度')
      : (bevel?'请输入有效的正偏移量':'请输入有效的正厚度')
    return
  }
  insetStage.value='正在计算预览…'
  const d=insetDraft.value,n=Number(insetThickness.value)
  insetQueue.submit({object:d.object,...(bevelDraft.value
    ? {bevel:{mode:'e',ids:d.ids,width:n,segments:Number(bevelSegments.value)}}
    : {inset:{mode:'f',ids:d.ids,thickness:n}})})
},{flush:'sync'})
const insetTitle=computed(()=>bevelDraft.value?'单边倒角':(insetDraft.value?.ids.length??0)>1?'相邻面区域内插':'单面内插')
function cancelInset(message=bevelDraft.value?'倒角已取消，未写入存档':'内插已取消，未写入存档'){
  insetDialog.value=false;insetGesture.value=null;insetTyped=null;bevelWheel=null;status.value=message
}
function insetBlur(){if(insetGesture.value)cancelInset();if(slideVertexGesture.value)cancelVertexSlide();if(extrudeGesture.value)cancelExtrude();if(duplicatePlacement.value)cancelDuplicatePlacement()}
function cancelTopologyOnResize(){insetBlur()}
function insetOuterPointer(e){
  if((!insetGesture.value&&!slideVertexGesture.value&&!extrudeGesture.value&&!duplicatePlacement.value)||e.target===host.value?.querySelector('canvas'))return
  e.preventDefault();e.stopImmediatePropagation()
  if(duplicatePlacement.value)cancelDuplicatePlacement();else if(extrudeGesture.value)cancelExtrude();else if(slideVertexGesture.value)cancelVertexSlide();else cancelInset()
}
function insetPointerEvent(action,point){
  if(!insetGesture.value)return false
  if(action==='cancel'){cancelInset();return true}
  if(point&&insetTyped===null){
    const thickness=insetGesture.value(point)
    if(thickness!==null)insetThickness.value=String(Math.min(1000,thickness).toFixed(5))
  }
  if(action==='confirm')applyInset()
  return true
}
function insetWheel(e){
  if(!insetGesture.value||!bevelDraft.value||!bevelWheel||e.ctrlKey||e.metaKey||
     Math.abs(e.deltaX)>Math.abs(e.deltaY))return
  const step=bevelWheel(e.deltaY,e.deltaMode)
  if(step)bevelSegments.value=String(Math.max(1,Math.min(4,Number(bevelSegments.value)+step)))
}
function insetKey(e){
  if(e.code==='Escape'){cancelInset();return}
  if(e.code==='Enter'||e.code==='NumpadEnter'){if(!e.repeat)applyInset();return}
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(e.key==='Backspace')insetTyped=insetTyped?.slice(0,-1)||null
  else if(/^[0-9.]$/.test(e.key)&&((insetTyped||'').length<14)&&/^\d*\.?\d*$/.test((insetTyped||'')+e.key))
    insetTyped=(insetTyped||'')+e.key
  else return
  insetThickness.value=insetTyped||'0'
}
function openInset(trigger,preferPointer=false,op='inset_face'){
  if(!(op==='bevel_edge'?canBevel.value:canInset.value)||individualInsetOpen.value||checkerOpen.value||shrinkFattenOpen.value||bisectOpen.value||sphereOpen.value||extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value||insetActive.value||vp?.hasGrab()||cursorDialog.value||snapDialog.value)return false
  insetTrigger=trigger
  insetTyped=null
  const basis=preferPointer?vp?.insetBasis(op==='bevel_edge'):null
  bevelSegments.value='1'
  insetThickness.value=basis?'0':'0.25'
  insetDraft.value={object:name.value,revision:state.value.revision,ids:[...sel.value],op}
  if(basis){
    bevelWheel=op==='bevel_edge'?bevelWheelSteps():null
    insetGesture.value=basis
  }else insetDialog.value=true
  return true
}
function applyInset(){
  const draft=insetDraft.value
  if(!insetActive.value||!draft||!validInset.value||!insetApproved.value)return
  if(!matchingInset.value||vp?.hasGrab()){
    cancelInset('场景或选择已变化，未写入存档')
    return
  }
  const thickness=Number(insetThickness.value),segments=Number(bevelSegments.value)
  insetDialog.value=false;insetGesture.value=null;insetTyped=null;bevelWheel=null
  return draft.op==='bevel_edge'
    ? edit('bevel_edge',{mode:'e',ids:draft.ids,width:thickness,segments},draft.object)
    : edit('inset_face',{mode:'f',ids:draft.ids,thickness},draft.object)
}
function returnInsetFocus(e){
  e.preventDefault()
  if(insetTrigger?.isConnected&&!insetTrigger.disabled)insetTrigger.focus()
  else host.value?.querySelector('canvas')?.focus()
}
const weldDialog=ref(false),weldSettings=ref(false),weldDistance=ref('0.001'),weldDraft=shallowRef(null)
const weldResult=shallowRef(null),weldStage=ref(''),weldKind=ref('DISTANCE')
const weldLabel=computed(()=>({DISTANCE:'按距离合并',CENTER:'合并到中心',CURSOR:'合并到 3D 游标',FIRST:'合并到首选点',LAST:'合并到末选点'})[weldKind.value])
const weldScope=computed(()=>captureMergeScope({
  enabled:canTopologyPreview.value&&mode.value==='v',mesh:mesh.value,object:name.value,
  revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value,
  localTarget:localTarget.value,objectSelection:objectSelection.value,ids:sel.value,manual:vertexPickOrder.value
}))
const canWeld=computed(()=>!!weldScope.value)
const orderMerge=kind=>kind==='FIRST'||kind==='LAST'
const weldMatching=computed(()=>sameMergeScope(weldDraft.value,weldScope.value)&&
  mergeAllowed(weldScope.value).includes(weldKind.value))
const weldValid=computed(()=>weldKind.value!=='DISTANCE'||String(weldDistance.value).trim()!==''&&Number.isFinite(Number(weldDistance.value))&&
  Number(weldDistance.value)>=1e-6&&Number(weldDistance.value)<=10)
const weldActive=computed(()=>weldDialog.value&&weldSettings.value)
const weldQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-weld',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(result,error)=>{
  if(!weldActive.value||!weldMatching.value||!weldValid.value)return
  weldResult.value=result?.object===weldDraft.value.object?result:null
  vp?.weldPreview(weldResult.value)
  weldStage.value=weldResult.value?'预览就绪 · 未写入存档':error?.message||'无法预览合并'
})
watch([weldActive,weldDistance,weldMatching,weldKind],()=>{
  weldQueue.invalidate();weldResult.value=null;vp?.weldPreview(null)
  if(!weldActive.value)return
  if(!weldMatching.value){weldDialog.value=false;status.value='场景或选择已变化，未写入合并';return}
  if(!weldValid.value){weldStage.value='请输入 0.000001–10 的有效距离';return}
  const d=weldDraft.value
  weldStage.value='正在计算合并预览…'
  weldQueue.submit({object:d.object,weld:weldPayload(d)})
},{flush:'sync'})
function weldPayload(d){
  return {mode:'v',ids:d.ids,kind:weldKind.value,...(weldKind.value==='DISTANCE'?{distance:Number(weldDistance.value)}:{}),
    ...(orderMerge(weldKind.value)?{order:d.order}:{})}
}
function chooseWeldKind(kind){
  if(!weldDialog.value||!sameMergeScope(weldDraft.value,weldScope.value)||!mergeAllowed(weldDraft.value).includes(kind))return
  weldKind.value=kind
  weldSettings.value=true
}
function openWeld(direct=false,kind='DISTANCE'){
  const scope=weldScope.value
  if(!scope||wirePreviewOwner.value||deleteLoopBusy.value||weldDialog.value||insetActive.value||cursorDialog.value||snapDialog.value||
     !mergeAllowed(scope).includes(kind))return false
  weldDistance.value='0.001';weldKind.value=kind
  weldDraft.value=scope
  weldSettings.value=direct
  weldDialog.value=true
  return true
}
function applyWeld(){
  if(!weldActive.value||!weldMatching.value||!weldValid.value||!weldResult.value)return
  const d=weldDraft.value
  const data=weldPayload(d),op=weldKind.value==='DISTANCE'?'weld_distance':'merge_target'
  weldDialog.value=false
  return edit(op,data,d.object)
}
const slideVertexOpen=ref(false),slideVertexDraft=shallowRef(null),slideVertexResult=shallowRef(null),
  slideVertexStage=ref(''),slideVertexTip=ref(null),slideVertexRatio=ref('0.5')
const slideVertexGesture=shallowRef(null),slideVertexChoice=shallowRef(null),slideVertexActive=computed(()=>slideVertexOpen.value||!!slideVertexGesture.value)
const slideVertexRails=computed(()=>{
  if(!canTopologyPreview.value||mode.value!=='v'||sel.value.length!==1)return []
  const m=mesh.value,start=sel.value[0],vHidden=new Set(m.hidden?.v||[]),eHidden=new Set(m.hidden?.e||[])
  if(vHidden.has(start))return []
  return m.edges.flatMap(([a,b],i)=>eHidden.has(i)||a!==start&&b!==start?[]:[a===start?b:a])
    .filter(id=>!vHidden.has(id))
})
const canSlideVertex=computed(()=>slideVertexRails.value.length>0)
const slideVertexMatching=computed(()=>{
  const d=slideVertexDraft.value
  return !!d&&canSlideVertex.value&&name.value===d.object&&state.value?.revision===d.revision&&sel.value[0]===d.start
})
const slideVertexEndpoint=computed(()=>slideVertexGesture.value?slideVertexChoice.value?.id:slideVertexTip.value)
const slideVertexFactor=computed(()=>slideVertexGesture.value?slideVertexChoice.value?.factor:
  String(slideVertexRatio.value).trim()===''?NaN:Number(slideVertexRatio.value))
const slideVertexValid=computed(()=>slideVertexRails.value.includes(slideVertexEndpoint.value)&&
  Number.isFinite(slideVertexFactor.value)&&slideVertexFactor.value>=.00001&&slideVertexFactor.value<=.99)
const slideVertexQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-vertex-slide',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(r,error)=>{
  if(!slideVertexActive.value||!slideVertexMatching.value||!slideVertexValid.value)return
  slideVertexResult.value=r?.object===slideVertexDraft.value.object?r:null
  vp?.weldPreview(slideVertexResult.value?{object:r.object,moves:[[r.from,r.to]]}:null)
  vp?.insetPreview(slideVertexResult.value?{object:r.object,spokes:[[r.from,r.tip]],inner:[]}:null)
  slideVertexStage.value=slideVertexResult.value?'预览就绪 · 未写入存档':error?.message||'无法预览滑移'
})
watch([slideVertexActive,slideVertexMatching,slideVertexEndpoint,slideVertexFactor],(_,previous)=>{
  slideVertexQueue.invalidate()
  const had=!!slideVertexResult.value
  slideVertexResult.value=null
  if(had)vp?.weldPreview(null)
  if(!slideVertexActive.value){if(had||previous?.[0])vp?.insetPreview(null);return}
  if(!slideVertexMatching.value){cancelVertexSlide('场景或选择变化，未写入');return}
  if(!slideVertexValid.value){vp?.insetPreview(null);slideVertexStage.value=slideVertexGesture.value?'把鼠标移向要滑入的边，再等待原生预览。':'选择相邻点，输入 0.00001–0.99 的比例。';return}
  const d=slideVertexDraft.value
  if(slideVertexGesture.value){
    // Keep a rail guide visible while the authoritative Blender preview is pending.
    vp?.insetPreview({object:d.object,inner:[],spokes:[[mesh.value.vertices[d.start],mesh.value.vertices[slideVertexEndpoint.value]]]},false,0xd3a860)
  }else vp?.insetPreview(null)
  slideVertexStage.value='正在计算原边上的滑移…'
  slideVertexQueue.submit({object:d.object,slide:{mode:'v',ids:[d.start],tip:slideVertexEndpoint.value,factor:slideVertexFactor.value}})
},{flush:'sync'})
function openSlideVertex(preferPointer=false){
  if(!canSlideVertex.value||slideVertexActive.value||insetActive.value||weldDialog.value||deleteDialog.value||
      dissolveDialog.value||opSearchOpen.value||snapDialog.value||cursorDialog.value)return false
  slideVertexDraft.value={object:name.value,revision:state.value.revision,start:sel.value[0]}
  slideVertexTip.value=slideVertexRails.value[0]
  slideVertexRatio.value='0.5'
  const basis=preferPointer===true?vp?.vertexSlideBasis(sel.value[0],slideVertexRails.value):null
  if(basis)slideVertexGesture.value=basis
  else slideVertexOpen.value=true
  return true
}
function applySlideVertex(){
  if(!slideVertexActive.value||!slideVertexMatching.value||!slideVertexValid.value||!slideVertexResult.value)return
  const d=slideVertexDraft.value
  const data={mode:'v',ids:[d.start],tip:slideVertexEndpoint.value,factor:slideVertexFactor.value}
  slideVertexOpen.value=false;slideVertexGesture.value=null;slideVertexChoice.value=null
  return edit('vertex_slide',data,d.object)
}
function cancelVertexSlide(message='顶点滑移已取消，未写入存档'){
  slideVertexOpen.value=false;slideVertexGesture.value=null;slideVertexChoice.value=null
  status.value=message
}
function slideVertexPointer(action,point){
  if(!slideVertexGesture.value)return false
  if(action==='cancel'){cancelVertexSlide();return true}
  if(point){
    const g=slideVertexGesture.value
    const choice=chooseSlideRail(g.origin,g.anchor,point,g.rails,slideVertexChoice.value?.id)
    const next=choice?{id:choice.id,factor:Math.round(choice.factor*10000)/10000}:null
    if(next?.id!==slideVertexChoice.value?.id||next?.factor!==slideVertexChoice.value?.factor)slideVertexChoice.value=next
  }
  if(action==='confirm')applySlideVertex()
  return true
}
const joinPair=computed(()=>{
  if(!online.value||busy.value||inCamera.value||previewing.value||numericTransform.value||display.value!=='object')return null
  const chosen=objectSelection.value.selected
  const object=activeSelected(objectSelection.value)
  if(chosen.length!==2||!object)return null
  const source=chosen.find(n=>n!==object)
  const candidates=(state.value?.objects||[]).filter(x=>chosen.includes(x.name)&&x.kind==='MESH'&&canSelectObject(x))
  return candidates.length===2&&source?{object,source}:null
})
const quickBoolPair=computed(()=>{
  const pair=joinPair.value
  return pair&&!localTarget.value&&tool.value==='select'&&pair.object===name.value&&mesh.value?.editable&&
    !mesh.value?.tooLarge&&!mesh.value?.objectHidden&&!mesh.value?.modifiers?.length?pair:null
})
function openQuickDifference(operation='DIFFERENCE'){
  const pair=quickBoolPair.value
  if(!pair||boolPreviewDialog.value||joinDialog.value||vp?.hasGrab())return false
  boolPreviewDraft.value={revision:state.value.revision,object:pair.object,operand:pair.source,operation:quickBoolModes.some(([id])=>id===operation)?operation:'DIFFERENCE',pair:true}
  boolPreviewDialog.value=true
  return true
}
const quickBoolModes=[['DIFFERENCE','差集'],['UNION','并集'],['INTERSECT','交集']]
function changeQuickBoolean(operation){
  const d=boolPreviewDraft.value
  if(!d?.pair||d.operation===operation||!quickBoolModes.some(([id])=>id===operation))return
  boolPreviewDraft.value={...d,operation}
}
async function swapQuickBooleanRoles(){
  const d=boolPreviewDraft.value
  if(!d?.pair||!boolPreviewDialog.value||!boolPreviewMatching.value||busy.value)return
  boolPreviewDialog.value=false
  await applyObjectSelection({selected:[d.object,d.operand],active:d.operand})
  if(state.value?.revision===d.revision&&quickBoolPair.value?.object===d.operand&&quickBoolPair.value?.source===d.object){
    await nextTick()
    openQuickDifference(d.operation)
  }else if(state.value?.revision===d.revision&&activeSelected(objectSelection.value)===d.operand){
    status.value='已切换活动对象；新目标不支持快速布尔，未写入'
  }
}
const joinMatching=computed(()=>{
  const d=joinDraft.value,pair=joinPair.value
  return !!(d&&pair&&d.object===pair.object&&d.source===pair.source&&d.revision===state.value?.revision)
})
const joinQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-join',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(r,error)=>{
  if(!joinDialog.value||!joinMatching.value)return
  joinResult.value=r?.object===joinDraft.value.object&&r?.source===joinDraft.value.source?r:null
  joinStage.value=joinResult.value?'预览就绪 · 未写入存档':error?.message||'无法合并当前对象'
})
watch([joinDialog,joinMatching],()=>{
  joinQueue.invalidate();joinResult.value=null
  if(!joinDialog.value)return
  if(!joinMatching.value){joinDialog.value=false;return}
  const d=joinDraft.value
  joinStage.value='正在核对两件网格及其引用…'
  joinQueue.submit({object:d.object,join:{source:d.source}})
},{flush:'sync'})
function openJoin(){
  if(!joinPair.value||joinDialog.value||boolPreviewDialog.value||insetActive.value||weldDialog.value||separateDialog.value||
     cursorDialog.value||snapDialog.value)return false
  joinDraft.value={...joinPair.value,revision:state.value.revision}
  joinDialog.value=true
  return true
}
function applyJoin(){
  if(!joinDialog.value||!joinMatching.value||!joinResult.value)return
  const d=joinDraft.value
  joinDialog.value=false
  return edit('join_meshes',{source:d.source},d.object)
}
const triPairDialog=ref(false),triPairDraft=shallowRef(null),triPairResult=shallowRef(null),triPairStage=ref('')
const canJoinTriPair=computed(()=>canTopologyPreview.value&&mode.value==='f'&&sel.value.length===2)
const triPairParams=computed(()=>{
  const d=triPairDraft.value
  if(!triPairDialog.value||!d||!canJoinTriPair.value||d.object!==name.value||d.revision!==state.value?.revision||
      d.ids.length!==sel.value.length||!sel.value.every((id,i)=>id===d.ids[i]))return null
  return {object:d.object,triPair:{mode:'f',ids:d.ids}}
})
const triPairQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-join-tri-pair',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(r,error)=>{
  const current=triPairParams.value
  if(!current)return
  triPairResult.value=r?.object===current.object?r:null
  triPairStage.value=triPairResult.value?'预览就绪 · 未写入存档':error?.message||'无法合并所选三角对'
})
watch(triPairParams,params=>{
  triPairQueue.invalidate();triPairResult.value=null
  if(!params){if(triPairDialog.value)triPairDialog.value=false;return}
  triPairStage.value='正在检查要移除的共享边…'
  triPairQueue.submit(params)
},{flush:'sync'})
function openJoinTriPair(){
  if(!canJoinTriPair.value||triPairDialog.value||weldDialog.value||deleteDialog.value||vp?.hasGrab())return false
  triPairDraft.value={object:name.value,revision:state.value.revision,ids:[...sel.value]}
  triPairDialog.value=true
  return true
}
function applyJoinTriPair(){
  const params=triPairParams.value
  if(!params||!triPairResult.value)return
  triPairDialog.value=false
  return edit('join_tri_pair',params.triPair,params.object)
}
watch(triPairResult,r=>vp?.weldPreview(r,true),{flush:'post'})
const triangulateDialog=ref(false),triangulateDraft=shallowRef(null),triangulateResult=shallowRef(null),triangulateStage=ref('')
const canTriangulateFaces=computed(()=>canTopologyPreview.value&&mode.value==='f'&&sel.value.length>=1&&sel.value.length<=1024)
const triangulateParams=computed(()=>{
  const d=triangulateDraft.value
  if(!triangulateDialog.value||!d||!canTriangulateFaces.value||d.object!==name.value||d.revision!==state.value?.revision||
      d.ids.length!==sel.value.length||!sel.value.every((id,i)=>id===d.ids[i]))return null
  return {object:d.object,triangulate:{mode:'f',ids:d.ids}}
})
const triangulateQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-triangulate-faces',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(r,error)=>{
  const current=triangulateParams.value
  if(!current)return
  triangulateResult.value=r?.object===current.object?r:null
  triangulateStage.value=triangulateResult.value?'预览就绪 · 未写入存档':error?.message||'无法三角化所选面'
})
watch(triangulateParams,params=>{
  triangulateQueue.invalidate();triangulateResult.value=null
  if(!params){if(triangulateDialog.value)triangulateDialog.value=false;return}
  triangulateStage.value='正在用 Blender 计算真实对角边…'
  triangulateQueue.submit(params)
},{flush:'sync'})
function openTriangulateFaces(){
  if(!canTriangulateFaces.value||triangulateDialog.value||weldDialog.value||deleteDialog.value||vp?.hasGrab())return false
  triangulateDraft.value={object:name.value,revision:state.value.revision,ids:[...sel.value]}
  triangulateDialog.value=true
  return true
}
function applyTriangulateFaces(){
  const params=triangulateParams.value
  if(!params||!triangulateResult.value)return
  triangulateDialog.value=false
  return edit('triangulate_faces',params.triangulate,params.object)
}
watch(triangulateResult,r=>vp?.insetPreview(r,true),{flush:'post'})
const knifeScope=shallowRef(null)
const proportionalSession=shallowRef(null)
const gridFillOpen=ref(false),gridFillSession=shallowRef(null),gridFillDraft=shallowRef(null)
function gridFillLiveState(){
  return {enabled:canTopologyPreview.value&&!localTarget.value&&!insetActive.value&&!extrudeActive.value&&!slideVertexActive.value&&
    !duplicateElementsActive.value&&!duplicatePlacement.value&&!regionPending.value&&!meshContextOpen.value&&
    !knifeScope.value&&!proportionalSession.value&&!vp?.isCircleSelecting()&&!vp?.isLassoSelecting?.()&&
    !vertexBevelOpen.value&&!individualExtrudeOpen.value&&!individualInsetOpen.value&&!checkerOpen.value&&!shrinkFattenOpen.value&&!bisectOpen.value&&!sphereOpen.value&&!extrudeNormalsOpen.value&&!splitNonplanarOpen.value&&!deleteLooseOpen.value&&!degenerateDissolveOpen.value&&!solidifyFacesOpen.value&&!spinWireOpen.value&&!outsetOpen.value,
    mode:mode.value,ids:sel.value,mesh:mesh.value,object:name.value,revision:state.value?.revision,
    epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value}
}
const gridFillEligible=computed(()=>gridFillEligibility(gridFillLiveState()))
function openGridFill(){
  if(gridFillOpen.value||vertexBevelOpen.value||individualExtrudeOpen.value||individualInsetOpen.value||checkerOpen.value||shrinkFattenOpen.value||bisectOpen.value||sphereOpen.value||extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value||globalThis.document?.querySelector('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]'))return false
  const scope=gridFillEligibility(gridFillLiveState()).scope
  if(!scope)return false
  gridFillSession.value=scope;gridFillDraft.value=gridFillDefaults(scope);gridFillOpen.value=true
  return true
}
function closeGridFill(){if(gridFillOpen.value)gridFillOpen.value=false}
function applyGridFill(captured){
  if(!gridFillOpen.value||captured?.scope!==gridFillSession.value||captured?.draft!==gridFillDraft.value)return
  const request=gridFillCommand(captured.scope,gridFillLiveState(),captured.draft)
  if(!request)return
  gridFillOpen.value=false
  return edit(request.op,request.data,request.object,captured.scope)
}
const vertexBevelOpen=ref(false),vertexBevelSession=shallowRef(null),vertexBevelDraft=shallowRef(null)
let vertexBevelReceiptGeneration=0
function vertexBevelLiveState(){
  return {enabled:canTopologyPreview.value&&tool.value==='select'&&!localTarget.value&&!insetActive.value&&
    !extrudeActive.value&&!slideVertexActive.value&&!duplicateElementsActive.value&&!duplicatePlacement.value&&
    !regionPending.value&&!knifeScope.value&&!proportionalSession.value&&!gridFillOpen.value&&!individualExtrudeOpen.value&&!individualInsetOpen.value&&!checkerOpen.value&&!shrinkFattenOpen.value&&!bisectOpen.value&&!sphereOpen.value&&!extrudeNormalsOpen.value&&!splitNonplanarOpen.value&&!deleteLooseOpen.value&&!degenerateDissolveOpen.value&&!solidifyFacesOpen.value&&!spinWireOpen.value&&!outsetOpen.value&&
    pendingFrame.value===null&&!vp?.isCircleSelecting?.()&&!vp?.isLassoSelecting?.()&&
    !(vertexBevelOpen.value&&(meshContextOpen.value||modelingMenu.value||opSearchOpen.value)),
    mode:mode.value,ids:sel.value,mesh:mesh.value,object:name.value,revision:state.value?.revision,
    epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value}
}
const vertexBevelEligible=computed(()=>vertexBevelEligibility(vertexBevelLiveState()))
function openVertexBevel(){
  if(vertexBevelOpen.value||individualExtrudeOpen.value||individualInsetOpen.value||checkerOpen.value||shrinkFattenOpen.value||bisectOpen.value||sphereOpen.value||extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value||meshContextOpen.value||modelingMenu.value||opSearchOpen.value||knifeModalPresent())return false
  const scope=vertexBevelEligibility(vertexBevelLiveState()).scope
  if(!scope)return false
  vertexBevelSession.value=scope;vertexBevelDraft.value=vertexBevelDefaults(scope);vertexBevelOpen.value=true
  return true
}
function closeVertexBevel(){if(vertexBevelOpen.value)vertexBevelOpen.value=false}
function applyVertexBevel(captured){
  if(!vertexBevelOpen.value||captured?.scope!==vertexBevelSession.value||captured?.draft!==vertexBevelDraft.value)return
  const request=vertexBevelCommand(captured.scope,vertexBevelLiveState(),captured.draft)
  if(!request)return
  vertexBevelOpen.value=false
  return edit(request.op,request.data,request.object,{...captured.scope,receiptGeneration:vertexBevelReceiptGeneration})
}
const individualExtrudeOpen=ref(false),individualExtrudeSession=shallowRef(null),individualExtrudeDraft=shallowRef(null)
let individualExtrudeReceiptGeneration=0
function individualExtrudeLiveState(){
  return {enabled:canTopologyPreview.value&&tool.value==='select'&&!localTarget.value&&!insetActive.value&&
    !extrudeActive.value&&!slideVertexActive.value&&!duplicateElementsActive.value&&!duplicatePlacement.value&&
    !regionPending.value&&!knifeScope.value&&!proportionalSession.value&&!gridFillOpen.value&&!vertexBevelOpen.value&&!individualInsetOpen.value&&!checkerOpen.value&&!shrinkFattenOpen.value&&!bisectOpen.value&&!sphereOpen.value&&!extrudeNormalsOpen.value&&!splitNonplanarOpen.value&&!deleteLooseOpen.value&&!degenerateDissolveOpen.value&&!solidifyFacesOpen.value&&!spinWireOpen.value&&!outsetOpen.value&&
    pendingFrame.value===null&&!vp?.isCircleSelecting?.()&&!vp?.isLassoSelecting?.()&&
    !(individualExtrudeOpen.value&&(meshContextOpen.value||modelingMenu.value||opSearchOpen.value)),
    mode:mode.value,ids:sel.value,mesh:mesh.value,object:name.value,revision:state.value?.revision,
    epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value}
}
const individualExtrudeEligible=computed(()=>individualExtrudeEligibility(individualExtrudeLiveState()))
function openIndividualExtrude(){
  if(individualExtrudeOpen.value||individualInsetOpen.value||checkerOpen.value||shrinkFattenOpen.value||bisectOpen.value||sphereOpen.value||extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value||meshContextOpen.value||modelingMenu.value||opSearchOpen.value||knifeModalPresent())return false
  const scope=individualExtrudeEligibility(individualExtrudeLiveState()).scope
  if(!scope)return false
  individualExtrudeSession.value=scope;individualExtrudeDraft.value=individualExtrudeDefaults(scope);individualExtrudeOpen.value=true
  return true
}
function closeIndividualExtrude(){if(individualExtrudeOpen.value)individualExtrudeOpen.value=false}
function applyIndividualExtrude(captured){
  if(!individualExtrudeOpen.value||captured?.scope!==individualExtrudeSession.value||captured?.draft!==individualExtrudeDraft.value)return
  const request=individualExtrudeCommand(captured.scope,individualExtrudeLiveState(),captured.draft)
  if(!request)return
  individualExtrudeOpen.value=false
  return edit(request.op,request.data,request.object,{...captured.scope,receiptGeneration:individualExtrudeReceiptGeneration})
}
const individualInsetOpen=ref(false),individualInsetSession=shallowRef(null),individualInsetDraft=shallowRef(null)
let individualInsetReceiptGeneration=0
function individualInsetLiveState(){
  return {enabled:canTopologyPreview.value&&tool.value==='select'&&!localTarget.value&&!insetActive.value&&
    !extrudeActive.value&&!slideVertexActive.value&&!duplicateElementsActive.value&&!duplicatePlacement.value&&
    !regionPending.value&&!knifeScope.value&&!proportionalSession.value&&!gridFillOpen.value&&!vertexBevelOpen.value&&!individualExtrudeOpen.value&&!checkerOpen.value&&!shrinkFattenOpen.value&&!bisectOpen.value&&!sphereOpen.value&&!extrudeNormalsOpen.value&&!splitNonplanarOpen.value&&!deleteLooseOpen.value&&!degenerateDissolveOpen.value&&!solidifyFacesOpen.value&&!spinWireOpen.value&&!outsetOpen.value&&
    pendingFrame.value===null&&!vp?.isCircleSelecting?.()&&!vp?.isLassoSelecting?.()&&
    !(individualInsetOpen.value&&(meshContextOpen.value||modelingMenu.value||opSearchOpen.value)),
    mode:mode.value,ids:sel.value,mesh:mesh.value,object:name.value,revision:state.value?.revision,
    epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value}
}
const individualInsetEligible=computed(()=>individualInsetEligibility(individualInsetLiveState()))
function openIndividualInset(){
  if(individualInsetOpen.value||meshContextOpen.value||modelingMenu.value||opSearchOpen.value||knifeModalPresent())return false
  const scope=individualInsetEligibility(individualInsetLiveState()).scope
  if(!scope)return false
  individualInsetSession.value=scope;individualInsetDraft.value=individualInsetDefaults(scope);individualInsetOpen.value=true
  return true
}
function closeIndividualInset(){if(individualInsetOpen.value)individualInsetOpen.value=false}
function applyIndividualInset(captured){
  if(!individualInsetOpen.value||captured?.scope!==individualInsetSession.value||captured?.draft!==individualInsetDraft.value)return
  const request=individualInsetCommand(captured.scope,individualInsetLiveState(),captured.draft)
  if(!request)return
  individualInsetOpen.value=false
  return edit(request.op,request.data,request.object,{...captured.scope,receiptGeneration:individualInsetReceiptGeneration})
}
const checkerOpen=ref(false),checkerSession=shallowRef(null),checkerDraft=shallowRef(null),checkerPending=ref(false)
let checkerEpoch=0
function checkerLiveState(){
  return {enabled:canTopologyPreview.value&&!previewing.value&&!inCamera.value&&!localTarget.value&&
    !insetActive.value&&!extrudeActive.value&&!slideVertexActive.value&&!duplicateElementsActive.value&&!duplicatePlacement.value&&
    (!regionPending.value||checkerPending.value)&&!knifeScope.value&&!proportionalSession.value&&
    !gridFillOpen.value&&!vertexBevelOpen.value&&!individualExtrudeOpen.value&&!individualInsetOpen.value&&!shrinkFattenOpen.value&&!bisectOpen.value&&!sphereOpen.value&&!extrudeNormalsOpen.value&&!splitNonplanarOpen.value&&!deleteLooseOpen.value&&!degenerateDissolveOpen.value&&!solidifyFacesOpen.value&&!spinWireOpen.value&&!outsetOpen.value&&pendingFrame.value===null&&
    !vp?.isCircleSelecting?.()&&!vp?.isLassoSelecting?.()&&
    !((checkerOpen.value||checkerPending.value)&&(meshContextOpen.value||modelingMenu.value||opSearchOpen.value)),
    mode:mode.value,ids:sel.value,mesh:mesh.value,object:name.value,revision:state.value?.revision,
    epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value,active:activeMeshElement.value}
}
const checkerEligible=computed(()=>checkerEligibility(checkerLiveState()))
function closeCheckerSelection(){
  checkerOpen.value=false
  checkerSession.value=null
  checkerDraft.value=null
}
function interruptCheckerSelection(){checkerEpoch++;closeCheckerSelection()}
function openCheckerSelection(){
  if(checkerOpen.value||regionPending.value||meshContextOpen.value||modelingMenu.value||opSearchOpen.value||knifeModalPresent()||vp?.hasGrab())return false
  const scope=checkerEligibility(checkerLiveState()).scope
  if(!scope)return false
  checkerSession.value=scope
  checkerDraft.value=checkerDefaults()
  checkerOpen.value=true
  return true
}
async function applyCheckerSelection(captured){
  if(!checkerOpen.value||checkerPending.value||captured?.scope!==checkerSession.value||captured?.draft!==checkerDraft.value||vp?.hasGrab())return
  const request=checkerRequest(captured.scope,checkerEligibility(checkerLiveState()).scope,captured.draft)
  if(!request)return
  const scope=captured.scope,epoch=checkerEpoch
  const history=[...meshPickHistory.value]
  const current=()=>epoch===checkerEpoch&&sameCheckerScope(scope,checkerEligibility(checkerLiveState()).scope)&&
    !knifeModalPresent()&&!vp?.hasGrab()
  closeCheckerSelection()
  checkerPending.value=true
  regionPending.value=true
  try{
    const reply=await api('/api/select-checker',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
      body:JSON.stringify(request)})
    if(!current())return
    if(!validCheckerReply(reply,request)){err.value='间隔取消选择：无法验证 Blender 选区回执';return}
    sel.value=reply.ids
    meshPickHistory.value=reply.active===null?[]:history.filter(i=>reply.ids.includes(i))
    err.value=''
    status.value='间隔取消选择：'+reply.ids.length+' '+labels[scope.mode]+' · 未写入存档'
  }catch(error){if(current())err.value='间隔取消选择失败：'+error.message}
  finally{regionPending.value=false;checkerPending.value=false}
}
const shrinkFattenOpen=ref(false),shrinkFattenSession=shallowRef(null),shrinkFattenDraft=shallowRef(null)
let shrinkFattenReceiptGeneration=0
function shrinkFattenLiveState(){
  return {enabled:canTopologyPreview.value&&!localTarget.value&&!previewing.value&&!inCamera.value&&
    !insetActive.value&&!extrudeActive.value&&!slideVertexActive.value&&!duplicateElementsActive.value&&
    !duplicatePlacement.value&&!regionPending.value&&!knifeScope.value&&!proportionalSession.value&&
    !gridFillOpen.value&&!vertexBevelOpen.value&&!individualExtrudeOpen.value&&!individualInsetOpen.value&&!checkerOpen.value&&!bisectOpen.value&&!sphereOpen.value&&!extrudeNormalsOpen.value&&!splitNonplanarOpen.value&&!deleteLooseOpen.value&&!degenerateDissolveOpen.value&&!solidifyFacesOpen.value&&!spinWireOpen.value&&!outsetOpen.value&&pendingFrame.value===null&&
    !vp?.isCircleSelecting?.()&&!vp?.isLassoSelecting?.()&&
    !(shrinkFattenOpen.value&&(meshContextOpen.value||modelingMenu.value||opSearchOpen.value)),
    mode:mode.value,ids:sel.value,mesh:mesh.value,object:name.value,revision:state.value?.revision,
    epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value}
}
const shrinkFattenEligible=computed(()=>shrinkFattenEligibility(shrinkFattenLiveState()))
function openShrinkFatten(){
  if(shrinkFattenOpen.value||meshContextOpen.value||modelingMenu.value||opSearchOpen.value||knifeModalPresent())return false
  const scope=shrinkFattenEligibility(shrinkFattenLiveState()).scope
  if(!scope)return false
  shrinkFattenSession.value=scope;shrinkFattenDraft.value=shrinkFattenDefaults(scope);shrinkFattenOpen.value=true
  return true
}
function closeShrinkFatten(){if(shrinkFattenOpen.value)shrinkFattenOpen.value=false}
function interruptShrinkFatten(){shrinkFattenReceiptGeneration++;closeShrinkFatten()}
function applyShrinkFatten(captured){
  if(!shrinkFattenOpen.value||captured?.scope!==shrinkFattenSession.value||captured?.draft!==shrinkFattenDraft.value)return
  const request=shrinkFattenCommand(captured.scope,shrinkFattenLiveState(),captured.draft)
  if(!request)return
  shrinkFattenOpen.value=false
  return edit(request.op,request.data,request.object,{...captured.scope,receiptGeneration:shrinkFattenReceiptGeneration})
}
const bisectOpen=ref(false),bisectSession=shallowRef(null),bisectDraft=shallowRef(null)
let bisectGeneration=0
function bisectLiveState(){
 return {enabled:canTopologyPreview.value&&!localTarget.value&&!insetActive.value&&!extrudeActive.value&&
    !slideVertexActive.value&&!duplicateElementsActive.value&&!duplicatePlacement.value&&!regionPending.value&&
    !knifeScope.value&&!proportionalSession.value&&!gridFillOpen.value&&!vertexBevelOpen.value&&!individualExtrudeOpen.value&&!individualInsetOpen.value&&!checkerOpen.value&&!shrinkFattenOpen.value&&!sphereOpen.value&&!extrudeNormalsOpen.value&&!splitNonplanarOpen.value&&!deleteLooseOpen.value&&!degenerateDissolveOpen.value&&!solidifyFacesOpen.value&&!spinWireOpen.value&&!outsetOpen.value&&
    pendingFrame.value===null&&!vp?.isCircleSelecting?.()&&!vp?.isLassoSelecting?.()&&
    !(bisectOpen.value&&(meshContextOpen.value||modelingMenu.value||opSearchOpen.value)),
    mesh:mesh.value,object:name.value,mode:mode.value,ids:sel.value,revision:state.value?.revision,
    epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value}
}
const bisectEligible=computed(()=>bisectEligibility(bisectLiveState()))
function openBisect(){
 if(bisectOpen.value||meshContextOpen.value||modelingMenu.value||opSearchOpen.value||knifeModalPresent())return false
 const scope=bisectEligibility(bisectLiveState());if(!scope)return false
 bisectSession.value=scope;bisectDraft.value=bisectDefaults(scope);bisectOpen.value=true;return true
}
function closeBisect(){bisectOpen.value=false}
function interruptBisect(){bisectGeneration++;closeBisect()}
function applyBisect(captured){
 if(!bisectOpen.value||sphereOpen.value||extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value||captured?.scope!==bisectSession.value||captured?.draft!==bisectDraft.value)return
 const request=bisectCommand(captured.scope,bisectLiveState(),captured.draft);if(!request)return
 bisectOpen.value=false
 return edit(request.op,request.data,request.object,{...captured.scope,generation:bisectGeneration})
}
const sphereOpen=ref(false),sphereSession=shallowRef(null),sphereDraft=shallowRef(null)
let sphereReceiptEpoch=0
function sphereLive(){
  return {enabled:canTopologyPreview.value&&!localTarget.value&&!proportionalOn.value&&!insetActive.value&&!extrudeActive.value&&
    !slideVertexActive.value&&!duplicateElementsActive.value&&!duplicatePlacement.value&&!regionPending.value&&
    !knifeScope.value&&!proportionalSession.value&&!gridFillOpen.value&&!vertexBevelOpen.value&&!individualExtrudeOpen.value&&!individualInsetOpen.value&&!checkerOpen.value&&!shrinkFattenOpen.value&&!bisectOpen.value&&!extrudeNormalsOpen.value&&!splitNonplanarOpen.value&&!deleteLooseOpen.value&&!degenerateDissolveOpen.value&&!solidifyFacesOpen.value&&!spinWireOpen.value&&!outsetOpen.value&&
    pendingFrame.value===null&&!vp?.isCircleSelecting?.()&&!vp?.isLassoSelecting?.()&&
    !(sphereOpen.value&&(meshContextOpen.value||modelingMenu.value||opSearchOpen.value)),
    mesh:mesh.value,object:name.value,revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,
    workspace:workspace.value,mode:mode.value,ids:sel.value,pivot:pivotMode.value,cursor:cursorWorld.value}
}
const sphereEligible=computed(()=>sphereScope(sphereLive()))
function openSphere(){
  if(sphereOpen.value||meshContextOpen.value||modelingMenu.value||opSearchOpen.value||knifeModalPresent()||vp?.hasGrab())return false
  const scope=sphereScope(sphereLive())
  if(!scope)return false
  sphereSession.value=scope;sphereDraft.value=sphereDefaults();sphereOpen.value=true
  return true
}
function closeSphere(){sphereOpen.value=false}
function interruptSphere(){sphereReceiptEpoch++;closeSphere()}
function applySphere(captured){
  if(!sphereOpen.value||captured?.scope!==sphereSession.value||captured?.draft!==sphereDraft.value)return
  const command=sphereCommand(captured.scope,sphereLive(),captured.draft)
  if(!command)return
  closeSphere()
  return edit(command.op,command.data,command.object,{...captured.scope,receiptEpoch:sphereReceiptEpoch})
}
const extrudeNormalsOpen=ref(false),extrudeNormalsSession=shallowRef(null),extrudeNormalsDraft=shallowRef(null)
let extrudeNormalsReceiptGeneration=0
function extrudeNormalsLiveState(){
  return {enabled:canTopologyPreview.value&&tool.value==='select'&&!localTarget.value&&!insetActive.value&&
    !extrudeActive.value&&!slideVertexActive.value&&!duplicateElementsActive.value&&!duplicatePlacement.value&&
    !regionPending.value&&!knifeScope.value&&!proportionalSession.value&&!gridFillOpen.value&&!vertexBevelOpen.value&&!individualExtrudeOpen.value&&!individualInsetOpen.value&&!checkerOpen.value&&!shrinkFattenOpen.value&&!bisectOpen.value&&!sphereOpen.value&&!splitNonplanarOpen.value&&!deleteLooseOpen.value&&!degenerateDissolveOpen.value&&!solidifyFacesOpen.value&&!spinWireOpen.value&&!outsetOpen.value&&
    pendingFrame.value===null&&!vp?.isCircleSelecting?.()&&!vp?.isLassoSelecting?.()&&
    !(extrudeNormalsOpen.value&&(meshContextOpen.value||modelingMenu.value||opSearchOpen.value)),
    mode:mode.value,ids:sel.value,mesh:mesh.value,object:name.value,revision:state.value?.revision,
    epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value}
}
const extrudeNormalsEligible=computed(()=>extrudeNormalsEligibility(extrudeNormalsLiveState()))
function openExtrudeNormals(){
  if(extrudeNormalsOpen.value||individualExtrudeOpen.value||meshContextOpen.value||modelingMenu.value||opSearchOpen.value||knifeModalPresent())return false
  const scope=extrudeNormalsEligibility(extrudeNormalsLiveState()).scope
  if(!scope)return false
  extrudeNormalsSession.value=scope;extrudeNormalsDraft.value=extrudeNormalsDefaults(scope);extrudeNormalsOpen.value=true
  return true
}
function closeExtrudeNormals(){if(extrudeNormalsOpen.value)extrudeNormalsOpen.value=false}
function interruptExtrudeNormals(){extrudeNormalsReceiptGeneration++;closeExtrudeNormals()}
function applyExtrudeNormals(captured){
  if(!extrudeNormalsOpen.value||captured?.scope!==extrudeNormalsSession.value||captured?.draft!==extrudeNormalsDraft.value)return
  const request=extrudeNormalsCommand(captured.scope,extrudeNormalsLiveState(),captured.draft)
  if(!request)return
  extrudeNormalsOpen.value=false
  return edit(request.op,request.data,request.object,{...captured.scope,receiptGeneration:extrudeNormalsReceiptGeneration})
}
let planarizeFacesReceiptGeneration=0
function planarizeFacesLiveState(){
  return {enabled:canTopologyPreview.value&&!previewing.value&&!inCamera.value&&!localTarget.value&&
    !insetActive.value&&!extrudeActive.value&&!slideVertexActive.value&&!duplicateElementsActive.value&&
    !duplicatePlacement.value&&!regionPending.value&&!knifeScope.value&&!proportionalSession.value&&
    !gridFillOpen.value&&!vertexBevelOpen.value&&!individualExtrudeOpen.value&&!individualInsetOpen.value&&!checkerOpen.value&&!shrinkFattenOpen.value&&
    !bisectOpen.value&&!sphereOpen.value&&!extrudeNormalsOpen.value&&!splitNonplanarOpen.value&&!deleteLooseOpen.value&&!degenerateDissolveOpen.value&&!solidifyFacesOpen.value&&!spinWireOpen.value&&!outsetOpen.value&&pendingFrame.value===null&&
    !vp?.isCircleSelecting?.()&&!vp?.isLassoSelecting?.()&&!vp?.hasGrab?.(),
    mode:mode.value,ids:sel.value,mesh:mesh.value,object:name.value,revision:state.value?.revision,
    epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value}
}
const planarizeFacesEligible=computed(()=>planarizeFacesEligibility(planarizeFacesLiveState()))
function makeFacesPlanar(){
  if(busy.value||meshContextOpen.value||modelingMenu.value||opSearchOpen.value||knifeModalPresent()||vp?.hasGrab?.())return false
  const r=planarizeFacesCommand(planarizeFacesLiveState())
  if(!r)return false
  return edit(r.op,r.data,r.object,{...r.scope,receiptGeneration:planarizeFacesReceiptGeneration})
}
const splitNonplanarOpen=ref(false),splitNonplanarSession=shallowRef(null),splitNonplanarDraft=shallowRef(null)
let splitNonplanarReceiptGeneration=0
function splitNonplanarLiveState(){
  return {enabled:canTopologyPreview.value&&tool.value==='select'&&!localTarget.value&&!insetActive.value&&
    !extrudeActive.value&&!slideVertexActive.value&&!duplicateElementsActive.value&&!duplicatePlacement.value&&
    !regionPending.value&&!knifeScope.value&&!proportionalSession.value&&!gridFillOpen.value&&!vertexBevelOpen.value&&!individualExtrudeOpen.value&&!individualInsetOpen.value&&!checkerOpen.value&&!shrinkFattenOpen.value&&!bisectOpen.value&&!sphereOpen.value&&!extrudeNormalsOpen.value&&!deleteLooseOpen.value&&!degenerateDissolveOpen.value&&!solidifyFacesOpen.value&&!spinWireOpen.value&&!outsetOpen.value&&
    pendingFrame.value===null&&!vp?.isCircleSelecting?.()&&!vp?.isLassoSelecting?.()&&
    !(splitNonplanarOpen.value&&(meshContextOpen.value||modelingMenu.value||opSearchOpen.value)),
    mode:mode.value,ids:sel.value,mesh:mesh.value,object:name.value,revision:state.value?.revision,
    epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value}
}
const splitNonplanarEligible=computed(()=>splitNonplanarEligibility(splitNonplanarLiveState()))
function openSplitNonplanar(){
  if(splitNonplanarOpen.value||meshContextOpen.value||modelingMenu.value||opSearchOpen.value||knifeModalPresent())return false
  const scope=splitNonplanarEligibility(splitNonplanarLiveState()).scope
  if(!scope)return false
  splitNonplanarSession.value=scope;splitNonplanarDraft.value=splitNonplanarDefaults(scope);splitNonplanarOpen.value=true
  return true
}
function closeSplitNonplanar(){if(splitNonplanarOpen.value)splitNonplanarOpen.value=false}
function interruptSplitNonplanar(){splitNonplanarReceiptGeneration++;closeSplitNonplanar()}
function applySplitNonplanar(captured){
  if(!splitNonplanarOpen.value||captured?.scope!==splitNonplanarSession.value||captured?.draft!==splitNonplanarDraft.value)return
  const request=splitNonplanarCommand(captured.scope,splitNonplanarLiveState(),captured.draft)
  if(!request)return
  splitNonplanarOpen.value=false
  return edit(request.op,request.data,request.object,{...captured.scope,receiptGeneration:splitNonplanarReceiptGeneration})
}
const deleteLooseOpen=ref(false),deleteLooseSession=shallowRef(null),deleteLooseDraft=shallowRef(null)
let deleteLooseReceiptGeneration=0
function deleteLooseLiveState(){
  return {enabled:canTopologyPreview.value&&tool.value==='select'&&!localTarget.value&&!insetActive.value&&
    !extrudeActive.value&&!slideVertexActive.value&&!duplicateElementsActive.value&&!duplicatePlacement.value&&
    !regionPending.value&&!knifeScope.value&&!proportionalSession.value&&!gridFillOpen.value&&!vertexBevelOpen.value&&!individualExtrudeOpen.value&&!individualInsetOpen.value&&!checkerOpen.value&&!shrinkFattenOpen.value&&!bisectOpen.value&&!sphereOpen.value&&!extrudeNormalsOpen.value&&!splitNonplanarOpen.value&&!degenerateDissolveOpen.value&&!solidifyFacesOpen.value&&!spinWireOpen.value&&!outsetOpen.value&&
    pendingFrame.value===null&&!vp?.isCircleSelecting?.()&&!vp?.isLassoSelecting?.()&&
    !(deleteLooseOpen.value&&(meshContextOpen.value||modelingMenu.value||opSearchOpen.value)),
    mode:mode.value,ids:sel.value,mesh:mesh.value,object:name.value,revision:state.value?.revision,
    epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value}
}
const deleteLooseEligible=computed(()=>deleteLooseEligibility(deleteLooseLiveState()))
function openDeleteLoose(){
  if(deleteLooseOpen.value||meshContextOpen.value||modelingMenu.value||opSearchOpen.value||knifeModalPresent())return false
  const scope=deleteLooseEligibility(deleteLooseLiveState()).scope
  if(!scope)return false
  deleteLooseSession.value=scope;deleteLooseDraft.value=deleteLooseDefaults();deleteLooseOpen.value=true
  return true
}
function closeDeleteLoose(){if(deleteLooseOpen.value)deleteLooseOpen.value=false}
function interruptDeleteLoose(){deleteLooseReceiptGeneration++;closeDeleteLoose()}
function applyDeleteLoose(captured){
  if(!deleteLooseOpen.value||captured?.scope!==deleteLooseSession.value||captured?.draft!==deleteLooseDraft.value)return
  const request=deleteLooseCommand(captured.scope,deleteLooseLiveState(),captured.draft)
  if(!request)return
  deleteLooseOpen.value=false
  return edit(request.op,request.data,request.object,{...captured.scope,receiptGeneration:deleteLooseReceiptGeneration})
}
const degenerateDissolveOpen=ref(false),degenerateDissolveSession=shallowRef(null),degenerateDissolveDraft=shallowRef(null)
let degenerateDissolveReceiptGeneration=0
function degenerateDissolveLiveState(){
  return {enabled:canTopologyPreview.value&&!localTarget.value&&!previewing.value&&!inCamera.value&&
    !insetActive.value&&!extrudeActive.value&&!slideVertexActive.value&&!duplicateElementsActive.value&&
    !duplicatePlacement.value&&!regionPending.value&&!knifeScope.value&&!proportionalSession.value&&
    !gridFillOpen.value&&!vertexBevelOpen.value&&!individualExtrudeOpen.value&&!individualInsetOpen.value&&!checkerOpen.value&&!shrinkFattenOpen.value&&
    !bisectOpen.value&&!sphereOpen.value&&!extrudeNormalsOpen.value&&!splitNonplanarOpen.value&&!deleteLooseOpen.value&&!solidifyFacesOpen.value&&!spinWireOpen.value&&!outsetOpen.value&&pendingFrame.value===null&&
    !vp?.isCircleSelecting?.()&&!vp?.isLassoSelecting?.()&&!vp?.hasGrab?.()&&
    !(degenerateDissolveOpen.value&&(meshContextOpen.value||modelingMenu.value||opSearchOpen.value)),
    mode:mode.value,ids:sel.value,mesh:mesh.value,object:name.value,revision:state.value?.revision,
    epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value}
}
const degenerateDissolveEligible=computed(()=>degenerateDissolveEligibility(degenerateDissolveLiveState()))
function openDegenerateDissolve(){
  if(degenerateDissolveOpen.value||meshContextOpen.value||modelingMenu.value||opSearchOpen.value||knifeModalPresent())return false
  const scope=degenerateDissolveEligibility(degenerateDissolveLiveState()).scope
  if(!scope)return false
  degenerateDissolveSession.value=scope;degenerateDissolveDraft.value=degenerateDissolveDefaults(scope);degenerateDissolveOpen.value=true
  return true
}
function closeDegenerateDissolve(){if(degenerateDissolveOpen.value)degenerateDissolveOpen.value=false}
function interruptDegenerateDissolve(){degenerateDissolveReceiptGeneration++;closeDegenerateDissolve()}
function applyDegenerateDissolve(captured){
  if(!degenerateDissolveOpen.value||captured?.scope!==degenerateDissolveSession.value||captured?.draft!==degenerateDissolveDraft.value)return
  const request=degenerateDissolveCommand(captured.scope,degenerateDissolveLiveState(),captured.draft)
  if(!request)return
  degenerateDissolveOpen.value=false
  return edit(request.op,request.data,request.object,{...captured.scope,receiptGeneration:degenerateDissolveReceiptGeneration})
}
const solidifyFacesOpen=ref(false),solidifyFacesSession=shallowRef(null),solidifyFacesDraft=shallowRef(null)
let solidifyFacesEpoch=0
function solidifyFacesLive(){
 return {enabled:canTopologyPreview.value&&!localTarget.value&&!insetActive.value&&!extrudeActive.value&&
   !slideVertexActive.value&&!duplicateElementsActive.value&&!duplicatePlacement.value&&!regionPending.value&&
   !knifeScope.value&&!proportionalSession.value&&!gridFillOpen.value&&!vertexBevelOpen.value&&!individualExtrudeOpen.value&&!individualInsetOpen.value&&!checkerOpen.value&&!shrinkFattenOpen.value&&!bisectOpen.value&&!sphereOpen.value&&!extrudeNormalsOpen.value&&!splitNonplanarOpen.value&&!deleteLooseOpen.value&&!degenerateDissolveOpen.value&&!spinWireOpen.value&&!outsetOpen.value&&
   pendingFrame.value===null&&!vp?.isCircleSelecting?.()&&!vp?.isLassoSelecting?.()&&
   !(solidifyFacesOpen.value&&(meshContextOpen.value||modelingMenu.value||opSearchOpen.value)),
   mesh:mesh.value,object:name.value,revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,
   workspace:workspace.value,mode:mode.value,ids:sel.value}
}
const solidifyFacesEligible=computed(()=>solidifyFacesEligibility(solidifyFacesLive()))
function openSolidifyFaces(){
 if(solidifyFacesOpen.value||meshContextOpen.value||modelingMenu.value||opSearchOpen.value||knifeModalPresent()||vp?.hasGrab())return false
 const scope=solidifyFacesEligibility(solidifyFacesLive()).scope
 if(!scope)return false
 solidifyFacesSession.value=scope;solidifyFacesDraft.value=solidifyFacesDefaults(scope);solidifyFacesOpen.value=true
 return true
}
function closeSolidifyFaces(){solidifyFacesOpen.value=false}
function interruptSolidifyFaces(){solidifyFacesEpoch++;closeSolidifyFaces()}
function applySolidifyFaces(captured){
 if(!solidifyFacesOpen.value||captured?.scope!==solidifyFacesSession.value||captured?.draft!==solidifyFacesDraft.value)return
 const command=solidifyFacesCommand(captured.scope,solidifyFacesLive(),captured.draft)
 if(!command)return
 closeSolidifyFaces()
 return edit(command.op,command.data,command.object,{...captured.scope,receiptEpoch:solidifyFacesEpoch})
}
const spinWireOpen=ref(false),spinWireSession=shallowRef(null),spinWireDraft=shallowRef(null)
let spinWireReceiptGeneration=0
function spinWireLiveState(){
  return {enabled:canTopologyPreview.value&&tool.value==='select'&&!localTarget.value&&!insetActive.value&&
    !extrudeActive.value&&!slideVertexActive.value&&!duplicateElementsActive.value&&!duplicatePlacement.value&&
    !regionPending.value&&!knifeScope.value&&!proportionalSession.value&&!gridFillOpen.value&&!vertexBevelOpen.value&&!individualExtrudeOpen.value&&!individualInsetOpen.value&&!checkerOpen.value&&!shrinkFattenOpen.value&&!bisectOpen.value&&!sphereOpen.value&&!extrudeNormalsOpen.value&&!splitNonplanarOpen.value&&!deleteLooseOpen.value&&!degenerateDissolveOpen.value&&!solidifyFacesOpen.value&&!outsetOpen.value&&
    pendingFrame.value===null&&!vp?.isCircleSelecting?.()&&!vp?.isLassoSelecting?.()&&
    !(spinWireOpen.value&&(meshContextOpen.value||modelingMenu.value||opSearchOpen.value)),
    mode:mode.value,ids:sel.value,mesh:mesh.value,object:name.value,revision:state.value?.revision,
    epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value}
}
const spinWireEligible=computed(()=>spinWireEligibility(spinWireLiveState()))
function openSpinWire(){
  if(spinWireOpen.value||individualExtrudeOpen.value||meshContextOpen.value||modelingMenu.value||opSearchOpen.value||knifeModalPresent())return false
  const scope=spinWireEligibility(spinWireLiveState()).scope
  if(!scope)return false
  spinWireSession.value=scope;spinWireDraft.value=spinWireDefaults(scope);spinWireOpen.value=true
  return true
}
function closeSpinWire(){if(spinWireOpen.value)spinWireOpen.value=false}
function interruptSpinWire(){spinWireReceiptGeneration++;closeSpinWire()}
function applySpinWire(captured){
  if(!spinWireOpen.value||captured?.scope!==spinWireSession.value||captured?.draft!==spinWireDraft.value)return
  const request=spinWireCommand(captured.scope,spinWireLiveState(),captured.draft)
  if(!request)return
  spinWireOpen.value=false
  return edit(request.op,request.data,request.object,{...captured.scope,receiptGeneration:spinWireReceiptGeneration})
}
const outsetOpen=ref(false),outsetSession=shallowRef(null),outsetDraft=shallowRef(null)
let outsetGeneration=0
function outsetLiveState(){
 return {enabled:canTopologyPreview.value&&tool.value==='select'&&!localTarget.value&&!insetActive.value&&!extrudeActive.value&&
    !slideVertexActive.value&&!duplicateElementsActive.value&&!duplicatePlacement.value&&!regionPending.value&&
    !knifeScope.value&&!proportionalSession.value&&!gridFillOpen.value&&!vertexBevelOpen.value&&!individualExtrudeOpen.value&&!individualInsetOpen.value&&!checkerOpen.value&&!shrinkFattenOpen.value&&
    !bisectOpen.value&&!sphereOpen.value&&!extrudeNormalsOpen.value&&!splitNonplanarOpen.value&&!deleteLooseOpen.value&&
    !degenerateDissolveOpen.value&&!solidifyFacesOpen.value&&!spinWireOpen.value&&pendingFrame.value===null&&!vp?.isCircleSelecting?.()&&!vp?.isLassoSelecting?.()&&!vp?.hasGrab?.()&&
    !(outsetOpen.value&&(meshContextOpen.value||modelingMenu.value||opSearchOpen.value)),
    mesh:mesh.value,object:name.value,mode:mode.value,ids:sel.value,revision:state.value?.revision,
    epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value}
}
const outsetEligible=computed(()=>outsetEligibility(outsetLiveState()))
function openOutset(){
 if(outsetOpen.value||meshContextOpen.value||modelingMenu.value||opSearchOpen.value||knifeModalPresent())return false
 const scope=outsetEligibility(outsetLiveState());if(!scope)return false
 outsetSession.value=scope;outsetDraft.value=outsetDefaults(scope);outsetOpen.value=true;return true
}
function closeOutset(){outsetOpen.value=false}
function interruptOutset(){outsetGeneration++;closeOutset()}
function applyOutset(captured){
 if(!outsetOpen.value||captured?.scope!==outsetSession.value||captured?.draft!==outsetDraft.value)return
 const request=outsetCommand(captured.scope,outsetLiveState(),captured.draft);if(!request)return
 outsetOpen.value=false
 return edit(request.op,request.data,request.object,{...captured.scope,generation:outsetGeneration})
}
const fillDialog=ref(false),fillDraft=shallowRef(null),fillResult=shallowRef(null),fillStage=ref('')
const canFillRim=computed(()=>canTopologyPreview.value&&mode.value==='e'&&sel.value.length>=3&&sel.value.length<=128)
const fillParams=computed(()=>{
  const d=fillDraft.value
  if(!fillDialog.value||!d||!canFillRim.value||d.object!==name.value||d.revision!==state.value?.revision||
      d.ids.length!==sel.value.length||!sel.value.every((id,i)=>id===d.ids[i]))return null
  return {object:d.object,fill:{mode:'e',ids:d.ids}}
})
const fillQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-fill-rim',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(r,error)=>{
  const current=fillParams.value
  if(!current)return
  fillResult.value=r?.object===current.object?r:null
  fillStage.value=fillResult.value?'预览就绪 · 未写入存档':error?.message||'无法填充当前开口'
})
watch(fillParams,params=>{
  fillQueue.invalidate();fillResult.value=null
  if(!params){if(fillDialog.value)fillDialog.value=false;return}
  fillStage.value='正在用 Blender 计算补面和真实可见区域…'
  fillQueue.submit(params)
},{flush:'sync'})
function openFillRim(){
  if(!canFillRim.value||fillDialog.value||weldDialog.value||deleteDialog.value||vp?.hasGrab())return false
  fillDraft.value={object:name.value,revision:state.value.revision,ids:[...sel.value]}
  fillDialog.value=true
  return true
}
function applyFillRim(){
  const params=fillParams.value
  if(!params||!fillResult.value)return
  fillDialog.value=false
  return edit('fill_rim',params.fill,params.object)
}
watch(fillResult,r=>vp?.insetPreview(r,true),{flush:'post'})
const bridgeDialog=ref(false),bridgeDraft=shallowRef(null),bridgeResult=shallowRef(null),bridgeStage=ref('')
const canBridgeRims=computed(()=>canTopologyPreview.value&&mode.value==='e'&&sel.value.length>=6&&sel.value.length<=128)
const bridgeParams=computed(()=>{
  const d=bridgeDraft.value
  if(!bridgeDialog.value||!d||!canBridgeRims.value||d.object!==name.value||d.revision!==state.value?.revision||
      d.ids.length!==sel.value.length||!sel.value.every((id,i)=>id===d.ids[i]))return null
  return {object:d.object,bridge:{mode:'e',ids:d.ids}}
})
const bridgeQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-bridge-rims',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(r,error)=>{
  const current=bridgeParams.value
  if(!current)return
  bridgeResult.value=r?.object===current.object?r:null
  bridgeStage.value=bridgeResult.value?'预览就绪 · 未写入存档':error?.message||'无法桥接当前选择'
})
watch(bridgeParams,params=>{
  bridgeQueue.invalidate();bridgeResult.value=null
  if(!params){if(bridgeDialog.value)bridgeDialog.value=false;return}
  bridgeStage.value='正在计算两条环之间的连接面…'
  bridgeQueue.submit(params)
},{flush:'sync'})
function openBridgeRims(){
  if(!canBridgeRims.value||bridgeDialog.value||weldDialog.value||deleteDialog.value||vp?.hasGrab())return false
  bridgeDraft.value={object:name.value,revision:state.value.revision,ids:[...sel.value]}
  bridgeDialog.value=true
  return true
}
function applyBridgeRims(){
  const params=bridgeParams.value
  if(!params||!bridgeResult.value)return
  bridgeDialog.value=false
  return edit('bridge_rims',params.bridge,params.object)
}
watch(bridgeResult,r=>vp?.insetPreview(r,true),{flush:'post'})
const splitDialog=ref(false),splitDraft=shallowRef(null),splitResult=shallowRef(null),splitStage=ref('')
const canSplitFaces=computed(()=>canTopologyPreview.value&&mode.value==='f'&&sel.value.length>=1&&sel.value.length<=2000)
const splitParams=computed(()=>{
  const d=splitDraft.value
  if(!splitDialog.value||!d||!canSplitFaces.value||d.object!==name.value||d.revision!==state.value?.revision||
      d.ids.length!==sel.value.length||!sel.value.every((id,i)=>id===d.ids[i]))return null
  return {object:d.object,split:{mode:'f',ids:d.ids}}
})
const splitQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-split-faces',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(r,error)=>{
  const current=splitParams.value
  if(!current)return
  splitResult.value=r?.object===current.object?r:null
  splitStage.value=splitResult.value?'预览就绪 · 未写入存档':error?.message||'无法原地拆分当前选择'
})
watch(splitParams,params=>{
  splitQueue.invalidate();splitResult.value=null
  if(!params){if(splitDialog.value)splitDialog.value=false;return}
  splitStage.value='正在计算选面与未选面的共用边…'
  splitQueue.submit(params)
},{flush:'sync'})
function openSplitFaces(){
  if(!canSplitFaces.value||splitDialog.value||weldDialog.value||deleteDialog.value||vp?.hasGrab())return false
  splitDraft.value={object:name.value,revision:state.value.revision,ids:[...sel.value]}
  splitDialog.value=true
  return true
}
function applySplitFaces(){
  const params=splitParams.value
  if(!params||!splitResult.value)return
  splitDialog.value=false
  return edit('split_faces',params.split,params.object)
}
watch(splitResult,r=>vp?.insetPreview(r,true),{flush:'post'})
const normalsDialog=ref(false),normalsDraft=shallowRef(null),normalsResult=shallowRef(null),normalsStage=ref('')
const canFlipNormals=computed(()=>canTopologyPreview.value&&mode.value==='f'&&sel.value.length>=1&&sel.value.length<=2000)
const canRecalcNormals=computed(()=>canTopologyPreview.value&&mode.value==='f'&&sel.value.length>=4&&sel.value.length<=2000)
const normalsParams=computed(()=>{
  const d=normalsDraft.value
  if(!normalsDialog.value||!d||!(d.flip?canFlipNormals.value:canRecalcNormals.value)||d.object!==name.value||d.revision!==state.value?.revision||
      d.ids.length!==sel.value.length||!sel.value.every((id,i)=>id===d.ids[i]))return null
  return {object:d.object,normals:{mode:'f',ids:d.ids,method:d.flip?'FLIP':'OUTSIDE'}}
})
const normalsQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-normals',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(r,error)=>{
  const current=normalsParams.value
  if(!current)return
  normalsResult.value=r?.object===current.object?r:null
  normalsStage.value=normalsResult.value?'预览就绪 · 未写入存档':error?.message||'无法重算当前选择的法线'
})
watch(normalsParams,params=>{
  normalsQueue.invalidate();normalsResult.value=null
  if(!params){if(normalsDialog.value)normalsDialog.value=false;return}
  normalsStage.value='正在核对所选面的绕向…'
  normalsQueue.submit(params)
},{flush:'sync'})
function openRecalcNormals(flip=false){
  if(!(flip===true?canFlipNormals.value:canRecalcNormals.value)||normalsDialog.value||weldDialog.value||deleteDialog.value||vp?.hasGrab())return false
  normalsDraft.value={object:name.value,revision:state.value.revision,ids:[...sel.value],flip:flip===true}
  normalsDialog.value=true
  return true
}
function applyRecalcNormals(){
  const params=normalsParams.value
  if(!params||!normalsResult.value)return
  normalsDialog.value=false
  return edit('normals',params.normals,params.object)
}
const duplicatePlacement=shallowRef(null)
const duplicateDialog=ref(false),duplicateDraft=shallowRef(null),duplicateResult=shallowRef(null),duplicateStage=ref('')
const duplicateName=ref(''),duplicateOffsets=ref([1,0,0]),duplicateLinked=ref(false)
let confirmObjectDuplicateWhenReady=null
const canDuplicate=computed(()=>writable.value&&display.value==='object'&&!numericTransform.value&&
  objectSelection.value.selected.length===1&&activeSelected(objectSelection.value)===name.value&&!mesh.value?.objectHidden)
const duplicateParams=computed(()=>{
  const d=duplicateDraft.value
  if((!duplicateDialog.value&&duplicatePlacement.value?.kind!=='object')||!d||!canDuplicate.value||name.value!==d.object||state.value?.revision!==d.revision)return null
  return {object:d.object,duplicate:{name:duplicateName.value,offset:duplicateOffsets.value.map(Number),linked:duplicateLinked.value}}
})
const duplicateQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-duplicate',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(r,error)=>{
  if(!duplicateParams.value)return
  duplicateResult.value=r?.object===duplicateParams.value.object&&r.linked===duplicateParams.value.duplicate.linked?r:null
  duplicateStage.value=duplicateResult.value?'预览就绪 · 未写入存档':error?.message||'无法复制当前对象'
  if(duplicateResult.value&&confirmObjectDuplicateWhenReady===duplicateParams.value)applyDuplicate()
  else confirmObjectDuplicateWhenReady=null
})
watch(duplicateResult,r=>vp?.duplicatePreview(r),{flush:'post'})
watch(duplicateParams,params=>{
  duplicateQueue.invalidate();duplicateResult.value=null;confirmObjectDuplicateWhenReady=null
  if(!params){
    if(duplicateDialog.value)duplicateDialog.value=false
    if(duplicatePlacement.value?.kind==='object')duplicatePlacement.value=null
    return
  }
  if(duplicateOffsets.value.some(x=>x===''||!Number.isFinite(Number(x))||Math.abs(Number(x))>10000)){
    duplicateStage.value='请填写 ±10000 以内的世界偏移';return
  }
  duplicateStage.value='正在计算副本位置…'
  duplicateQueue.submit(params)
},{flush:'sync'})
function openDuplicate(linked=false,preferPointer=false){
  if(!canDuplicate.value||localTarget.value||duplicateDialog.value||duplicatePlacement.value||joinDialog.value||
     boolPreviewDialog.value||cursorDialog.value||snapDialog.value||viewSaveOpen.value||vp?.hasGrab())return false
  const basis=preferPointer?vp?.duplicatePlacementBasis(true):null
  duplicateName.value='';duplicateOffsets.value=basis?[0,0,0]:[1,0,0];duplicateLinked.value=linked===true
  duplicateDraft.value={object:name.value,revision:state.value.revision}
  if(basis){
    placementPoint=basis.anchor;placementPrecision=false
    duplicatePlacement.value={...basis,kind:'object',axis:null,typed:null}
  }else duplicateDialog.value=true
  return true
}
function applyDuplicate(){
  if(!duplicateResult.value||!duplicateParams.value)return
  const d=duplicateResult.value,{object,duplicate}=duplicateParams.value
  duplicateDialog.value=false
  if(duplicatePlacement.value?.kind==='object')duplicatePlacement.value=null
  confirmObjectDuplicateWhenReady=null
  return edit(duplicate.linked?'duplicate_linked_mesh':'duplicate_mesh',{...duplicate,name:d.name},object)
}
const applyTransformDialog=ref(false),applyTransformDraft=shallowRef(null),applyTransformResult=shallowRef(null)
const applyTransformKind=ref('ROTATION_SCALE'),applyTransformStage=ref('')
const canApplyTransform=computed(()=>canDuplicate.value&&!localTarget.value)
const applyTransformParams=computed(()=>{
  const d=applyTransformDraft.value
  if(!applyTransformDialog.value||!d||!canApplyTransform.value||d.object!==name.value||d.revision!==state.value?.revision)return null
  return {object:d.object,transform:{kind:applyTransformKind.value}}
})
const applyTransformQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-apply-transform',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(r,error)=>{
  const current=applyTransformParams.value
  if(!current)return
  applyTransformResult.value=r?.object===current.object&&r.kind===current.transform.kind?r:null
  applyTransformStage.value=applyTransformResult.value?'预览就绪 · 未写入存档':error?.message||'无法应用当前变换'
})
watch(applyTransformParams,params=>{
  applyTransformQueue.invalidate();applyTransformResult.value=null
  if(!params){if(applyTransformDialog.value)applyTransformDialog.value=false;return}
  applyTransformStage.value='正在读取 Blender 变换…'
  applyTransformQueue.submit(params)
},{flush:'sync'})
function openApplyTransform(){
  if(!canApplyTransform.value||applyTransformDialog.value||duplicateDialog.value||renameDialog.value||
     joinDialog.value||boolPreviewDialog.value||cursorDialog.value||snapDialog.value||viewSaveOpen.value||
     opSearchOpen.value||shadeMenu.value||vp?.hasGrab())return false
  applyTransformKind.value='ROTATION_SCALE'
  applyTransformDraft.value={object:name.value,revision:state.value.revision}
  applyTransformDialog.value=true
  return true
}
function commitApplyTransform(){
  const params=applyTransformParams.value
  if(!params||!applyTransformResult.value)return
  applyTransformDialog.value=false
  return edit('apply_mesh_transform',params.transform,params.object)
}
const transformTriplet=values=>values.map(v=>String(Number(v.toFixed(3)))).join(' / ')
const originDialog=ref(false),originDraft=shallowRef(null),originResult=shallowRef(null),originStage=ref('')
const originParams=computed(()=>{
  const d=originDraft.value
  if(!originDialog.value||!d||!canApplyTransform.value||d.object!==name.value||d.revision!==state.value?.revision)return null
  return {object:d.object}
})
const originQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-origin-to-cursor',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(r,error)=>{
  const current=originParams.value
  if(!current)return
  originResult.value=r?.object===current.object?r:null
  originStage.value=originResult.value?'预览就绪 · 未写入存档':error?.message||'无法设置当前对象的原点'
})
watch(originParams,params=>{
  originQueue.invalidate();originResult.value=null
  if(!params){if(originDialog.value)originDialog.value=false;return}
  originStage.value='正在读取 Blender 原点…'
  originQueue.submit(params)
},{flush:'sync'})
function openOriginToCursor(){
  if(!canApplyTransform.value||originDialog.value||applyTransformDialog.value||duplicateDialog.value||
      renameDialog.value||joinDialog.value||boolPreviewDialog.value||cursorDialog.value||snapDialog.value||
      viewSaveOpen.value||opSearchOpen.value||shadeMenu.value||vp?.hasGrab())return false
  originDraft.value={object:name.value,revision:state.value.revision}
  originDialog.value=true
  return true
}
function commitOriginToCursor(){
  const params=originParams.value
  if(!params||!originResult.value)return
  originDialog.value=false
  return edit('origin_to_cursor',{},params.object)
}
const canMakeSingleUser=computed(()=>!!mesh.value?.sharedObjectTransform&&
  canWriteObjectTransform.value&&display.value==='object'&&!localTarget.value&&!numericTransform.value)
const meshReadonlyNotice=computed(()=>meshWriteNotice({mesh:mesh.value,objectPicked:objectPicked.value,
  pickedName:pickedName.value,readOnlyObject:readOnlyObject.value,previewing:previewing.value,inCamera:inCamera.value,
  display:display.value,canMakeSingleUser:canMakeSingleUser.value,canWriteObjectTransform:canWriteObjectTransform.value}))
const singleUserDialog=ref(false),singleUserDraft=shallowRef(null),singleUserResult=shallowRef(null),singleUserStage=ref('')
const singleUserParams=computed(()=>{
  const d=singleUserDraft.value
  if(!singleUserDialog.value||!d||!canMakeSingleUser.value||d.object!==name.value||d.revision!==state.value?.revision)return null
  return {object:d.object}
})
const singleUserQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-single-user-mesh',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(r,error)=>{
  const current=singleUserParams.value
  if(!current)return
  singleUserResult.value=r?.object===current.object?r:null
  singleUserStage.value=singleUserResult.value?'预览就绪 · 未写入存档':error?.message||'无法解除当前对象的网格共享'
})
watch(singleUserParams,params=>{
  singleUserQueue.invalidate();singleUserResult.value=null
  if(!params){if(singleUserDialog.value)singleUserDialog.value=false;return}
  singleUserStage.value='正在检查共享网格…'
  singleUserQueue.submit(params)
},{flush:'sync'})
function openSingleUserMesh(){
  if(!canMakeSingleUser.value||singleUserDialog.value||originDialog.value||applyTransformDialog.value||duplicateDialog.value||
      renameDialog.value||joinDialog.value||boolPreviewDialog.value||cursorDialog.value||snapDialog.value||
      viewSaveOpen.value||opSearchOpen.value||shadeMenu.value||vp?.hasGrab())return false
  singleUserDraft.value={object:name.value,revision:state.value.revision}
  singleUserDialog.value=true
  return true
}
function commitSingleUserMesh(){
  const params=singleUserParams.value
  if(!params||!singleUserResult.value)return
  singleUserDialog.value=false
  return edit('make_single_user_mesh',{},params.object)
}
const renameDialog=ref(false),renameDraft=shallowRef(null),renameText=ref('')
const canRename=computed(()=>online.value&&!busy.value&&!previewing.value&&!inCamera.value&&!numericTransform.value&&
  display.value==='object'&&objectPicked.value&&objectSelection.value.selected.length===1&&
  activeSelected(objectSelection.value)===name.value&&!mesh.value?.objectHidden)
const renameMatching=computed(()=>renameDialog.value&&canRename.value&&
  renameDraft.value?.revision===state.value?.revision&&renameDraft.value?.object===name.value)
watch(renameMatching,matched=>{if(!matched&&renameDialog.value)renameDialog.value=false},{flush:'sync'})
const renameValidation=computed(()=>{
  const raw=renameText.value
  const next=raw.trim()
  if(!next)return '请输入新名称'
  if(next===renameDraft.value?.object)return '名称没有变化'
  if(/[\x00-\x1f\x7f]/.test(raw)||new TextEncoder().encode(raw).length>63)return '名称不能包含控制字符，最多 63 字节'
  if(state.value?.objects?.some(o=>o.name===next))return '对象名称已经被占用'
  return ''
})
function openRename(){
  if(!canRename.value||renameDialog.value||duplicateDialog.value||joinDialog.value||boolPreviewDialog.value||
     cursorDialog.value||snapDialog.value||viewSaveOpen.value||vp?.hasGrab())return false
  renameDraft.value={object:name.value,revision:state.value.revision}
  renameText.value=name.value
  renameDialog.value=true
  return true
}
function applyRename(){
  if(!renameMatching.value||renameValidation.value)return
  const object=renameDraft.value.object,next=renameText.value.trim()
  renameDialog.value=false
  return edit('rename_mesh',{name:next},object)
}
const duplicateElementsDialog=ref(false),duplicateElementsDraft=shallowRef(null)
const elementOffsets=ref([1,0,0]),elementDuplicateResult=shallowRef(null),elementDuplicateStatus=ref('')
const duplicateElementsActive=computed(()=>duplicateElementsDialog.value||!!duplicatePlacement.value&&duplicatePlacement.value.kind!=='object')
let placementPoint=null,placementPrecision=false,confirmDuplicateWhenReady=null
const placementOffsets=computed(()=>duplicatePlacement.value?.kind==='object'?duplicateOffsets.value:elementOffsets.value)
const placementStatus=computed(()=>duplicatePlacement.value?.kind==='object'?duplicateStage.value:elementDuplicateStatus.value)
const placementHint=computed(()=>{
  const p=duplicatePlacement.value
  if(!p)return ''
  if(p.typed!==null)return (p.axis||'')+' 输入 '+p.typed
  return p.axis?'沿世界 '+p.axis+' 轴':'沿视平面移动'
})
const canDuplicateElements=computed(()=>canTopologyPreview.value&&sel.value.length>0)
const duplicateElementsParams=computed(()=>{
  const d=duplicateElementsDraft.value
  if(!duplicateElementsActive.value||!d||!canDuplicateElements.value||name.value!==d.object||
     state.value?.revision!==d.revision||mode.value!==d.mode||
     d.ids.length!==sel.value.length||d.ids.some((id,i)=>id!==sel.value[i]))return null
  return {object:d.object,duplicate:{mode:d.mode,ids:d.ids,offset:elementOffsets.value.map(Number)}}
})
const duplicateElementsQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-duplicate-elements',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(r,error)=>{
  if(!duplicateElementsParams.value)return
  elementDuplicateResult.value=r?.object===duplicateElementsParams.value.object?r:null
  elementDuplicateStatus.value=r
    ? (r.modifiersOmitted?'原网格预览 · 修改器确认后更新 · 未写入':'预览就绪 · 未写入存档')
    : error?.message||'无法复制当前选区'
  if(r&&confirmDuplicateWhenReady===duplicateElementsParams.value)applyDuplicateElements()
  else confirmDuplicateWhenReady=null
})
watch(elementDuplicateResult,r=>vp?.duplicatePreview(r),{flush:'post'})
watch(duplicateElementsParams,params=>{
  duplicateElementsQueue.invalidate();elementDuplicateResult.value=null
  confirmDuplicateWhenReady=null
  if(!params){duplicateElementsDialog.value=false;if(duplicatePlacement.value?.kind!=='object')duplicatePlacement.value=null;return}
  if(elementOffsets.value.some(x=>x===''||!Number.isFinite(Number(x))||Math.abs(Number(x))>10000)){
    elementDuplicateStatus.value=duplicatePlacement.value?'位移不可用；切换轴或输入数值':'请填写 ±10000 以内的世界偏移';return
  }
  elementDuplicateStatus.value='正在预览同一网格内的副本…'
  duplicateElementsQueue.submit(params)
},{flush:'sync'})
function openDuplicateElements(preferPointer=false){
  if(!canDuplicateElements.value||duplicateElementsActive.value||extrudeActive.value||insetActive.value||
     duplicateDialog.value||snapDialog.value||cursorDialog.value||opSearchOpen.value||viewSaveOpen.value)return false
  const basis=preferPointer?vp?.duplicatePlacementBasis():null
  elementOffsets.value=basis?[0,0,0]:[1,0,0]
  duplicateElementsDraft.value={object:name.value,mode:mode.value,ids:[...sel.value],revision:state.value.revision}
  if(basis){
    placementPoint=basis.anchor;placementPrecision=false
    duplicatePlacement.value={...basis,axis:null,typed:null}
  }else duplicateElementsDialog.value=true
  return true
}
function cancelDuplicatePlacement(){
  duplicatePlacement.value=null
  confirmDuplicateWhenReady=null
  confirmObjectDuplicateWhenReady=null
  status.value='已取消整次复制 · 未写入存档'
}
function updateDuplicateOffset(){
  const p=duplicatePlacement.value
  if(!p)return
  const raw=p.typed!==null?duplicateTypedOffset(p.axis,p.typed):p.drag(placementPoint,p.axis,placementPrecision)
  const offset=raw?raw.map(x=>Math.round(x*100000)/100000):['','','']
  const offsets=p.kind==='object'?duplicateOffsets:elementOffsets
  if(offset.some((x,i)=>x!==offsets.value[i]))offsets.value=offset
}
function confirmDuplicatePlacement(){
  if(duplicatePlacement.value?.kind==='object'){
    if(!duplicateParams.value||duplicateOffsets.value.some(x=>x===''))return
    if(duplicateResult.value)applyDuplicate()
    else confirmObjectDuplicateWhenReady=duplicateParams.value
    return
  }
  if(!duplicatePlacement.value||!duplicateElementsParams.value||elementOffsets.value.some(x=>x===''))return
  if(elementDuplicateResult.value)applyDuplicateElements()
  else confirmDuplicateWhenReady=duplicateElementsParams.value
}
function duplicatePlacementPointer(action,point,precision=false){
  if(!duplicatePlacement.value)return false
  if(action==='cancel'){cancelDuplicatePlacement();return true}
  if(point){
    placementPoint=point;placementPrecision=precision;updateDuplicateOffset()
  }
  if(action==='confirm')confirmDuplicatePlacement()
  return true
}
function duplicatePlacementKey(e){
  if(e.code==='Escape'){cancelDuplicatePlacement();return}
  if(e.code==='Enter'||e.code==='NumpadEnter'){if(!e.repeat)confirmDuplicatePlacement();return}
  if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return
  const p=duplicatePlacement.value,key=e.key.toUpperCase()
  if(['X','Y','Z'].includes(key)&&!e.repeat){
    duplicatePlacement.value={...p,axis:p.axis===key?null:key,typed:null};updateDuplicateOffset();return
  }
  if(!p.axis)return
  const before=p.typed??''
  let typed
  if(e.code==='Backspace')typed=before.slice(0,-1)||null
  else if(/^[0-9.-]$/.test(e.key)&&before.length<14&&/^-?\d*\.?\d*$/.test(before+e.key))typed=before+e.key
  else return
  duplicatePlacement.value={...p,typed};updateDuplicateOffset()
}
function applyDuplicateElements(){
  if(!elementDuplicateResult.value||!duplicateElementsParams.value)return
  const {object,duplicate}=duplicateElementsParams.value
  duplicateElementsDialog.value=false;duplicatePlacement.value=null;confirmDuplicateWhenReady=null
  return edit('duplicate_elements',duplicate,object)
}
const extrudeDialog=ref(false),extrudeDraft=shallowRef(null),extrudeDistance=ref(.5)
const extrudeDirection=ref('NORMAL'),extrudeResult=shallowRef(null),extrudeStage=ref('')
const extrudeGesture=shallowRef(null),extrudeActive=computed(()=>extrudeDialog.value||!!extrudeGesture.value)
let extrudeTyped=null
const canExtrude=computed(()=>canTopologyPreview.value&&['e','f'].includes(mode.value)&&sel.value.length>0)
const extrudeMatching=computed(()=>{
  const d=extrudeDraft.value
  return !!d&&canExtrude.value&&name.value===d.object&&mode.value===d.mode&&
    state.value?.revision===d.revision&&sel.value.length===d.ids.length&&d.ids.every((id,i)=>sel.value[i]===id)
})
const extrudeQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-extrude',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(r,error)=>{
  if(!extrudeActive.value||!extrudeMatching.value)return
  extrudeResult.value=r?.object===extrudeDraft.value.object?r:null
  vp?.insetPreview(extrudeResult.value)
  extrudeStage.value=extrudeResult.value
    ? (r.modifiersOmitted?'原网格预览 · 修改器确认后更新 · 未写入':'预览就绪 · 未写入存档')
    : error?.message||'无法预览当前挤出'
})
watch([extrudeActive,extrudeMatching,extrudeDistance,extrudeDirection],(_,previous)=>{
  extrudeQueue.invalidate();extrudeResult.value=null
  if(!extrudeActive.value){if(previous?.[0])vp?.insetPreview(null);return}
  if(!extrudeMatching.value){closeExtrude();return}
  vp?.insetPreview(null)
  const d=extrudeDraft.value,distance=Number(extrudeDistance.value)
  if(extrudeDistance.value===''||!Number.isFinite(distance)||Math.abs(distance)>1000||Math.abs(distance)<1e-6){
    extrudeStage.value=extrudeGesture.value
      ? (distance===0?'移动鼠标或键入非零世界距离':'当前指针超出挤出范围或投影不可用')
      : '请输入非零距离，范围 ±1000';return
  }
  extrudeStage.value='正在预览挤出后的拓扑…'
  extrudeQueue.submit({object:d.object,extrude:{mode:d.mode,ids:d.ids,direction:extrudeDirection.value,distance}})
},{flush:'sync'})
function openExtrude(preferPointer=false){
  if(wirePreviewOwner.value||!canExtrude.value||extrudeActive.value||individualExtrudeOpen.value||individualInsetOpen.value||checkerOpen.value||shrinkFattenOpen.value||bisectOpen.value||sphereOpen.value||extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value||insetActive.value||cursorDialog.value||snapDialog.value||
     weldDialog.value||deleteDialog.value||dissolveDialog.value||separateDialog.value||slideVertexOpen.value)return false
  extrudeDraft.value={object:name.value,mode:mode.value,ids:[...sel.value],revision:state.value.revision}
  extrudeDirection.value=mode.value==='f'?'NORMAL':'Z'
  extrudeTyped=null
  const drag=preferPointer===true&&mode.value==='f'?vp?.extrusionBasis():null
  extrudeDistance.value=drag?0:.5
  if(drag)extrudeGesture.value=drag
  else extrudeDialog.value=true
  return true
}
function closeExtrude(){
  extrudeGesture.value=null;extrudeDialog.value=false;extrudeTyped=null
}
function cancelExtrude(){
  closeExtrude()
  status.value='挤出已取消，未写入存档'
}
function extrudePointerEvent(action,point,precision=false){
  if(!extrudeGesture.value)return false
  if(action==='cancel'){cancelExtrude();return true}
  if(point&&extrudeTyped===null){
    const distance=extrudeGesture.value(point,precision)
    extrudeDistance.value=distance===null?NaN:Math.round(distance*10000)/10000
  }
  if(action==='confirm')applyExtrude()
  return true
}
function extrudeKey(e){
  if(e.code==='Escape'){cancelExtrude();return}
  if(e.code==='Enter'||e.code==='NumpadEnter'){if(!e.repeat)applyExtrude();return}
  if(e.ctrlKey||e.metaKey||e.altKey)return
  const old=extrudeTyped??''
  if(e.code==='Backspace'){if(extrudeTyped===null)return;extrudeTyped=old.slice(0,-1)||null}
  else if(e.key==='-'||e.code==='NumpadSubtract')extrudeTyped=old.startsWith('-')?old.slice(1):'-'+old
  else if(/^[0-9.]$/.test(e.key)&&old.length<14&&/^-?\d*\.?\d*$/.test(old+e.key))extrudeTyped=old+e.key
  else return
  extrudeDistance.value=Number(extrudeTyped||0)
}
function applyExtrude(){
  if(!extrudeActive.value||!extrudeMatching.value||!extrudeResult.value)return
  const d=extrudeDraft.value,data={mode:d.mode,ids:d.ids,direction:extrudeDirection.value,distance:Number(extrudeDistance.value)}
  closeExtrude()
  return edit('extrude',data,d.object)
}

const separateDialog=ref(false),separateDraft=shallowRef(null),separateResult=shallowRef(null),separateName=ref(''),separateStage=ref('')
const canSeparate=computed(()=>canTopologyPreview.value&&mode.value==='v'&&sel.value.length>0&&sel.value.length<(mesh.value?.vertices?.length||0))
const separateMatching=computed(()=>{
  const d=separateDraft.value
  return !!d&&canSeparate.value&&d.object===name.value&&d.revision===state.value?.revision&&
    d.ids.length===sel.value.length&&d.ids.every((id,i)=>id===sel.value[i])
})
const separateQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-separate',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(r,error)=>{
  if(!separateDialog.value||!separateMatching.value)return
  separateResult.value=r?.object===separateDraft.value.object?r:null
  separateStage.value=separateResult.value?'预览就绪 · 未写入存档':error?.message||'无法分离当前选择'
  if(separateResult.value){
    const selected=new Set(r.selected)
    const inner=mesh.value.edges.filter(([a,b])=>selected.has(a)&&selected.has(b))
      .map(([a,b])=>[mesh.value.vertices[a],mesh.value.vertices[b]])
    vp?.insetPreview({object:r.object,inner,spokes:[]})
  }else vp?.insetPreview(null)
})
watch([separateDialog,separateMatching,separateName],(_,before)=>{
  separateQueue.invalidate();separateResult.value=null
  if(!separateDialog.value){if(before?.[0])vp?.insetPreview(null);return}
  if(!separateMatching.value){separateDialog.value=false;return}
  vp?.insetPreview(null)
  const d=separateDraft.value
  separateStage.value='正在检查是否是完整部件…'
  separateQueue.submit({object:d.object,separate:{mode:'v',ids:d.ids,name:separateName.value}})
},{flush:'sync'})
function openSeparate(){
  if(!canSeparate.value||separateDialog.value||insetActive.value||slideVertexActive.value||cursorDialog.value||snapDialog.value||
     deleteDialog.value||dissolveDialog.value||weldDialog.value)return false
  separateDraft.value={object:name.value,revision:state.value.revision,ids:[...sel.value]}
  separateName.value=''
  separateDialog.value=true
  return true
}
function applySeparate(){
  if(!separateDialog.value||!separateMatching.value||!separateResult.value)return
  const d=separateDraft.value,n=separateName.value
  separateDialog.value=false
  return edit('separate_islands',{mode:'v',ids:d.ids,name:n},d.object)
}
const edgeCreaseOpen=ref(false),edgeCreaseValue=ref(1),edgeCreaseDraft=shallowRef(null)
const canEdgeCrease=computed(()=>canTopologyPreview.value&&mode.value==='e'&&sel.value.length>0&&sel.value.length<=2000)
const edgeCreaseValid=computed(()=>typeof edgeCreaseValue.value==='number'&&Number.isFinite(edgeCreaseValue.value)&&edgeCreaseValue.value>=0&&edgeCreaseValue.value<=1)
const edgeCreaseMatching=computed(()=>{
  const d=edgeCreaseDraft.value
  return !!d&&canEdgeCrease.value&&d.revision===state.value?.revision&&d.object===name.value&&
    d.ids.length===sel.value.length&&d.ids.every((i,n)=>i===sel.value[n])
})
const bevelWeightDialog=computed(()=>edgeCreaseDraft.value?.op==='edge_bevel_weight')
function openEdgeCrease(){return openEdgeAttribute('edge_crease')}
function openEdgeBevelWeight(){return openEdgeAttribute('edge_bevel_weight')}
function openEdgeAttribute(op){
  if(!canEdgeCrease.value||edgeCreaseOpen.value||vp?.hasGrab())return false
  edgeCreaseDraft.value={object:name.value,revision:state.value.revision,ids:[...sel.value],op}
  edgeCreaseValue.value=1
  edgeCreaseOpen.value=true
  return true
}
function applyEdgeCrease(){
  if(!edgeCreaseOpen.value||!edgeCreaseMatching.value||!edgeCreaseValid.value)return
  const d=edgeCreaseDraft.value
  edgeCreaseOpen.value=false
  return edit(d.op,{mode:'e',ids:d.ids,value:edgeCreaseValue.value},d.object)
}
const canEdgeSharp=computed(()=>canTopologyPreview.value&&mode.value==='e'&&sel.value.length>0&&sel.value.length<=2000)
function runEdgeSeam(seam){
  if(!canEdgeSharp.value||vp?.hasGrab())return false
  void edit('edge_seam',{mode:'e',ids:[...sel.value],seam})
  return true
}
function runEdgeSharp(sharp){
  if(!canEdgeSharp.value||vp?.hasGrab())return false
  void edit('edge_sharp',{mode:'e',ids:[...sel.value],sharp})
  return true
}
const canFaceShading=computed(()=>canTopologyPreview.value&&mode.value==='f'&&sel.value.length>0&&sel.value.length<=2000)
function runFaceShading(smooth){
  if(!canFaceShading.value||vp?.hasGrab())return false
  void edit('face_shading',{mode:'f',ids:[...sel.value],smooth})
  return true
}
const canSmoothVertices=computed(()=>canTopologyPreview.value&&mode.value==='v'&&sel.value.length>0&&sel.value.length<=2000)
function runSmoothVertices(){
  if(!canSmoothVertices.value||vp?.hasGrab())return false
  void edit('smooth_vertices',{mode:'v',ids:[...sel.value]})
  return true
}
const canPokeFaces=computed(()=>canTopologyPreview.value&&mode.value==='f'&&sel.value.length>0&&sel.value.length<=2000)
function runPokeFaces(){
  if(!canPokeFaces.value||vp?.hasGrab())return false
  void edit('poke_faces',{mode:'f',ids:[...sel.value]})
  return true
}
const canRotateSelectedEdge=computed(()=>canTopologyPreview.value&&mode.value==='e'&&sel.value.length===1)
function runRotateSelectedEdge(ccw){
  if(!canRotateSelectedEdge.value||vp?.hasGrab())return false
  void edit('rotate_edge',{mode:'e',ids:[...sel.value],ccw})
  return true
}
const canConnectVertexPath=computed(()=>canTopologyPreview.value&&mode.value==='v'&&sel.value.length===2)
function runConnectVertexPath(){
  if(!canConnectVertexPath.value||vp?.hasGrab())return false
  void edit('connect_vertex_path',{mode:'v',ids:[...sel.value]})
  return true
}

const dissolveVerticesOpen=ref(false), dissolveVerticesDraft=shallowRef(null)
const canDissolveVertices=computed(()=>canTopologyPreview.value&&mode.value==='v'&&sel.value.length>0)
function openDissolveVertices(fromDelete=false){
  if(!canDissolveVertices.value||vp?.hasGrab())return false
  dissolveVerticesDraft.value={object:name.value,revision:state.value.revision,ids:[...sel.value]}
  if(fromDelete)deleteDialog.value=false
  dissolveVerticesOpen.value=true
  return true
}
function applyDissolveVertices(){
  const d=dissolveVerticesDraft.value
  if(!d||!canDissolveVertices.value||d.object!==name.value||d.revision!==state.value.revision||
     d.ids.length!==sel.value.length||!sel.value.every((id,i)=>id===d.ids[i])){
    dissolveVerticesOpen.value=false
    status.value='场景或选择已变化，未溶解'
    return
  }
  dissolveVerticesOpen.value=false
  return edit('dissolve_vertices',{mode:'v',ids:d.ids},d.object)
}
const symmetrizeOpen=ref(false), symmetrizeDraft=shallowRef(null)
const symmetrizeDirection=ref('-X'), symmetrizeDistance=ref('0.0001')
const symmetrizeDirections=['-X','+X','-Y','+Y','-Z','+Z']
const canSymmetrize=computed(()=>canTopologyPreview.value&&mode.value==='f'&&sel.value.length>0&&sel.value.length<=2000)
const symmetrizeValid=computed(()=>symmetrizeDirections.includes(symmetrizeDirection.value)&&
  String(symmetrizeDistance.value).trim()!==''&&Number.isFinite(Number(symmetrizeDistance.value))&&
  Number(symmetrizeDistance.value)>=0&&Number(symmetrizeDistance.value)<=1)
function openSymmetrize(){
  if(!canSymmetrize.value||vp?.hasGrab())return false
  symmetrizeDraft.value={object:name.value,revision:state.value.revision,ids:[...sel.value]}
  symmetrizeDirection.value='-X'
  symmetrizeDistance.value='0.0001'
  symmetrizeOpen.value=true
  return true
}
function applySymmetrize(){
  const d=symmetrizeDraft.value
  if(!symmetrizeValid.value)return
  symmetrizeOpen.value=false
  if(!d||!canSymmetrize.value||d.object!==name.value||d.revision!==state.value.revision||
     d.ids.length!==sel.value.length||!sel.value.every((id,i)=>id===d.ids[i])){
    status.value='场景或选择已变化，未对称化'
    return
  }
  return edit('symmetrize',{mode:'f',ids:d.ids,direction:symmetrizeDirection.value,distance:Number(symmetrizeDistance.value)},d.object)
}
const limitedDissolveOpen=ref(false), limitedDissolveAngle=ref(5), limitedDissolveDraft=shallowRef(null)
const canLimitedDissolve=computed(()=>canTopologyPreview.value&&mode.value==='f'&&sel.value.length>1)
const validLimitedAngle=computed(()=>typeof limitedDissolveAngle.value==='number'&&Number.isFinite(limitedDissolveAngle.value)&&limitedDissolveAngle.value>=0&&limitedDissolveAngle.value<=180)
const limitedDissolveResult=shallowRef(null), limitedDissolveStage=ref('')
const limitedDissolveMatching=computed(()=>{
  const d=limitedDissolveDraft.value
  return !!d&&canLimitedDissolve.value&&d.object===name.value&&d.revision===state.value?.revision&&
      d.ids.length===sel.value.length&&d.ids.every((id,i)=>id===sel.value[i])
})
const limitedDissolveQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-limited-dissolve',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(result,error)=>{
  if(!limitedDissolveOpen.value||!limitedDissolveMatching.value||!validLimitedAngle.value)return
  const ready=result?.object===limitedDissolveDraft.value.object&&result.angle===limitedDissolveAngle.value
  limitedDissolveResult.value=ready?result:null
  vp?.insetPreview(ready?{object:result.object,spokes:result.removed,inner:[]}:null,false,0xef916c)
  limitedDissolveStage.value=ready?'预览就绪 · 未写入存档':error?.message||'无法预览有限溶解'
})
watch([limitedDissolveOpen, limitedDissolveMatching, limitedDissolveAngle],([open])=>{
  limitedDissolveQueue.invalidate()
  limitedDissolveResult.value=null
  if(!open){if(!insetActive.value)vp?.insetPreview(null);return}
  vp?.insetPreview(null)
  if(!limitedDissolveMatching.value){
    limitedDissolveOpen.value=false
    status.value='场景或选择已变化，未溶解'
    return
  }
  if(!validLimitedAngle.value){
    limitedDissolveStage.value='请输入 0 至 180 度之间的角度'
    return
  }
  const d=limitedDissolveDraft.value
  limitedDissolveStage.value='正在计算原生预览…'
  limitedDissolveQueue.submit({object:d.object,dissolve:{mode:'f',ids:d.ids,angle:limitedDissolveAngle.value}})
},{flush:'sync'})
function openLimitedDissolve(){
  if(!canLimitedDissolve.value||limitedDissolveOpen.value||insetActive.value||vp?.hasGrab())return false
  limitedDissolveDraft.value={object:name.value,revision:state.value.revision,ids:[...sel.value]}
  limitedDissolveOpen.value=true
  return true
}
function applyLimitedDissolve(){
  const d=limitedDissolveDraft.value
  if(!limitedDissolveOpen.value||!limitedDissolveMatching.value||!validLimitedAngle.value||
     !limitedDissolveResult.value||limitedDissolveResult.value.angle!==limitedDissolveAngle.value)return
  limitedDissolveOpen.value=false
  return edit('limited_dissolve',{mode:'f',ids:d.ids,angle:limitedDissolveAngle.value},d.object)
}
const dissolveDialog=ref(false),dissolveStage=ref(''),dissolveDraft=shallowRef(null),dissolveResult=shallowRef(null)
const dissolveMatching=computed(()=>{
  const d=dissolveDraft.value
  return !!d&&canBevel.value&&d.revision===state.value?.revision&&d.object===name.value&&d.id===sel.value[0]
})
const dissolveQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-dissolve',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(result,error)=>{
  if(!dissolveDialog.value||!dissolveMatching.value)return
  dissolveResult.value=result?.object===dissolveDraft.value.object?result:null
  if(dissolveResult.value)vp?.insetPreview({object:result.object,spokes:result.removed,inner:result.boundary},false,0xef916c)
  dissolveStage.value=dissolveResult.value?'预览就绪 · 未写入存档':error?.message||'无法预览溶解边'
})
watch([dissolveDialog,dissolveMatching],()=>{
  dissolveQueue.invalidate()
  dissolveResult.value=null
  if(!dissolveDialog.value){if(!insetActive.value)vp?.insetPreview(null);return}
  if(!dissolveMatching.value){dissolveDialog.value=false;status.value='场景或选择已变化，未溶解边';return}
  const d=dissolveDraft.value
  dissolveStage.value='正在检查原边和四周面…'
  dissolveQueue.submit({object:d.object,dissolve:{mode:'e',ids:[d.id]}})
},{flush:'sync'})
function openDissolve(){
  if(!canBevel.value||dissolveDialog.value||weldDialog.value||insetActive.value||cursorDialog.value||snapDialog.value)return false
  dissolveDraft.value={object:name.value,revision:state.value.revision,id:sel.value[0]}
  dissolveDialog.value=true
  return true
}
function applyDissolve(){
  if(!dissolveDialog.value||!dissolveMatching.value||!dissolveResult.value)return
  const d=dissolveDraft.value
  dissolveDialog.value=false
  return edit('dissolve_edge',{mode:'e',ids:[d.id]},d.object)
}
const deleteDialog=ref(false),deleteKind=ref(''),deleteDraft=shallowRef(null),deleteResult=shallowRef(null),deleteStage=ref('')
const deleteChoices={
  v:[['vertices','顶点']],
  e:[['edges','边'],['only_edges_faces','仅边和面']],
  f:[['faces','面'],['only_faces','仅面（保留边）']]
}
const canDelete=computed(()=>canTopologyPreview.value&&!mesh.value?.objectHidden&&sel.value.length>0)
const deleteScope=computed(()=>captureDeleteScope({enabled:canDelete.value,mesh:mesh.value,object:name.value,
  revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value,localTarget:localTarget.value,
  objectSelection:objectSelection.value,mode:mode.value,ids:sel.value}))
const deleteMatching=computed(()=>sameDeleteScope(deleteDraft.value,deleteScope.value))
const deleteQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-delete',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(result,error)=>{
  if(!deleteDialog.value||!deleteMatching.value)return
  deleteResult.value=result?.object===deleteDraft.value.object&&result.kind===deleteKind.value?result:null
  vp?.weldPreview(deleteResult.value,true)
  deleteStage.value=deleteResult.value?'预览就绪 · 未写入存档':error?.message||'无法预览删除'
})
watch([deleteDialog,deleteKind,deleteMatching],()=>{
  deleteQueue.invalidate()
  deleteResult.value=null
  if(!weldActive.value)vp?.weldPreview(null,true)
  if(!deleteDialog.value)return
  if(!deleteMatching.value){deleteDialog.value=false;status.value='场景或选择已变化，未删除';return}
  if(!deleteKind.value)return
  const d=deleteDraft.value
  deleteStage.value='正在计算删除范围…'
  deleteQueue.submit({object:d.object,delete:{mode:d.mode,ids:d.ids,kind:deleteKind.value}})
},{flush:'sync'})
function openDelete(){return openDeletePreview()}
function openDeletePreview(kind=''){
  const scope=deleteScope.value
  if(!scope||wirePreviewOwner.value||deleteLoopBusy.value||deleteDialog.value||dissolveDialog.value||cursorDialog.value||snapDialog.value||weldDialog.value||insetActive.value||vp?.hasGrab()||
      kind&&!deleteChoices[scope.mode]?.some(([key])=>key===kind))return false
  deleteDraft.value=scope
  deleteKind.value=kind
  deleteDialog.value=true
  return true
}
function openDeleteDissolve(){
  if(!deleteMatching.value||!canBevel.value)return
  deleteDialog.value=false
  openDissolve()
}
function applyDelete(){
  if(!deleteDialog.value||!deleteMatching.value||!deleteResult.value||deleteResult.value.kind!==deleteKind.value)return
  const d=deleteDraft.value,k=deleteKind.value
  deleteDialog.value=false
  return edit('delete',{mode:d.mode,ids:d.ids,kind:k},d.object)
}
const snapDialog=ref(false),snapDraft=shallowRef(null),snapPlacement=shallowRef(null)
let snapPointer=null
const rememberSnapPointer=e=>{if(e.target.matches('canvas'))snapPointer={x:e.clientX,y:e.clientY}}
const clearSnapPointer=()=>{snapPointer=null}
const dismissSnapOnResize=()=>{if(snapDialog.value)snapDialog.value=false;if(shadeMenu.value)shadeMenu.value=false}
const snapStyle=computed(()=>snapPlacement.value?{left:snapPlacement.value.x+'px',top:snapPlacement.value.y+'px',
  width:pieSize.width+'px',height:pieSize.height+'px'}:null)
const originAvailable=computed(()=>cursorWorld.value?.some(x=>x!==0)??false)
function openSnap(){
  if(!canPlaceCursor.value||cursorDialog.value||tool.value!=='select')return false
  const selection=display.value==='edit'
    ? objectPicked.value&&!readOnlyObject.value&&sel.value.length
      ? {target:'EDIT_SELECTION',object:name.value,mode:mode.value,ids:[...sel.value]} : null
    : objectSelection.value.selected.length
      ? {target:'OBJECT_SELECTION',objects:[...objectSelection.value.selected]} : null
  snapDraft.value={revision:state.value.revision,selection,display:display.value,active:display.value==='object'?pickedName.value:null}
  snapPlacement.value=host.value?snapPieLayout(host.value.getBoundingClientRect(),snapPointer):null
  snapDialog.value=true
  return true
}
async function snapCursor(toSelection){
  const draft=snapDraft.value
  if(!draft||!canPlaceCursor.value)return
  if(draft.revision!==state.value.revision){
    snapDialog.value=false;status.value='场景已变化，请重新打开吸附菜单';return
  }
  const command=toSelection?draft.selection:originAvailable.value?{target:'ORIGIN'}:null
  if(!command)return
  const pending=edit('cursor_place',command)
  snapDialog.value=false
  if(await pending)status.value=toSelection?'3D 游标已吸附到选中':'3D 游标已吸附到世界原点'
}
const canSnapGroup=computed(()=>snapDraft.value?.selection?.target==='OBJECT_SELECTION'&&
  snapDraft.value.selection.objects.every(n=>state.value?.objects?.some(o=>o.name===n&&o.kind==='MESH'&&canSelectObject(o))))
async function snapObjectsToCursor(){
  const draft=snapDraft.value
  if(!canPlaceCursor.value||!canSnapGroup.value||display.value!=='object')return
  const targets=draft.selection.objects
  const now=objectSelection.value.selected
  if(draft.revision!==state.value.revision||now.length!==targets.length||targets.some(n=>!now.includes(n))){
    snapDialog.value=false;status.value='选择或场景已变化，请重新打开吸附菜单';return
  }
  const pending=edit('objects_to_cursor',{objects:targets})
  snapDialog.value=false
  if(await pending)status.value=targets.length+' 个选中对象已整体移动到 3D 游标'
}
async function snapSelectionToCursor(){
  const draft=snapDraft.value
  const selection=draft?.selection
  if(!writable.value||!canPlaceCursor.value||display.value!=='edit'||selection?.target!=='EDIT_SELECTION')return
  if(draft.revision!==state.value.revision||selection.object!==name.value||selection.mode!==mode.value||
      selection.ids.length!==sel.value.length||selection.ids.some((id,i)=>id!==sel.value[i])){
    snapDialog.value=false;status.value='选择或场景已变化，请重新打开吸附菜单';return
  }
  const pending=edit('selection_to_cursor',{mode:selection.mode,ids:selection.ids},selection.object)
  snapDialog.value=false
  if(await pending)status.value='选区已整体移动到 3D 游标'
}
const snapImplemented=new Set(['cursor-selection','cursor-origin','selection-cursor-offset','cursor-active'])
const activeSnapTarget=computed(()=>{
  const draft=snapDraft.value
  return draft?.display==='object'&&draft.active&&draft.selection?.objects?.includes(draft.active)
    &&state.value?.objects?.some(o=>o.name===draft.active&&canSelectObject(o))?draft.active:null
})
async function snapCursorToActive(){
  const draft=snapDraft.value
  const active=activeSnapTarget.value
  if(!active||!canPlaceCursor.value||display.value!=='object')return
  const objects=draft.selection.objects
  const current=objectSelection.value.selected
  if(draft.revision!==state.value.revision||active!==pickedName.value||
      current.length!==objects.length||objects.some(n=>!current.includes(n))){
    snapDialog.value=false;status.value='选择或场景已变化，请重新打开吸附菜单';return
  }
  const pending=edit('cursor_place',{target:'OBJECT_ACTIVE',active,objects})
  snapDialog.value=false
  if(await pending)status.value='3D 游标已吸附到活动对象 '+active
}
function availableSnap(id){
  if(!canPlaceCursor.value||!snapImplemented.has(id))return false
  if(id==='cursor-selection')return !!snapDraft.value?.selection
  if(id==='cursor-origin')return originAvailable.value
  if(id==='cursor-active')return !!activeSnapTarget.value
  return snapDraft.value?.display==='edit'?!!snapDraft.value.selection&&writable.value:canSnapGroup.value
}
function chooseSnap(id){
  if(!availableSnap(id))return
  if(id==='cursor-selection')return snapCursor(true)
  if(id==='cursor-origin')return snapCursor(false)
  if(id==='cursor-active')return snapCursorToActive()
  if(id==='selection-cursor-offset')return snapDraft.value.display==='edit'?snapSelectionToCursor():snapObjectsToCursor()
}
async function placeCursorFromView(position,surface){
  if(!canPlaceCursor.value||cursorDialog.value||snapDialog.value)return
  if(!position||position.some(x=>!Number.isFinite(x)||Math.abs(x)>10000)){
    status.value='此处无法定位 3D 游标';return
  }
  if(position.reduce((sum,x,i)=>sum+(Math.fround(x)-cursorWorld.value[i])**2,0)<=1e-12)return
  if(await edit('cursor_place',{position})){
    status.value=surface?'3D 游标已落在 '+surface+' 表面':'3D 游标已放在原游标深度的视平面'
  }
}
const nativePivot=computed(()=>state.value?.transformPivot?.mode||'MEDIAN_POINT')
const pivotMode=computed(()=>cursorWorld.value&&(pivotOverride.value??nativePivot.value)==='CURSOR'?'CURSOR':'MEDIAN_POINT')
function setPivotMode(value){
  if(numericTransform.value||busy.value||previewing.value||display.value!=='edit'||
     !pivotActions.includes(value)||value==='CURSOR'&&!cursorWorld.value)return false
  pivotOverride.value=value
  status.value=pivotMode.value==='CURSOR'?'R/S 枢轴：场景的 3D 游标（未改存档）':'R/S 枢轴：选中顶点中心（未改存档）'
  return true
}
function choosePivot(event){if(!setPivotMode(event.target.value))event.target.value=pivotMode.value}
function startNumericTransform(kind){
  if(proportionalOn.value){status.value='此版本比例编辑仅支持 G；关闭 O 后可使用普通 R/S';return false}
  if(!writable.value||display.value!=='edit'||!sel.value.length||numericTransform.value)return false
  tool.value='select'
  const worldPivot=pivotMode.value==='CURSOR'?[...cursorWorld.value]:null
  const pointer=vp?.linearPointerBasis(worldPivot)
  numericTransform.value={kind,axis:null,space:'GLOBAL',text:'',typed:false,mouse:null,pivot:pointer?.pivot,axes:pointer?.axes,rotations:pointer?.rotations,start:pointer?.start,
    pivotMode:pivotMode.value,worldPivot,
    revision:state.value.revision,object:name.value,mode:mode.value,ids:[...sel.value],view:vp?.viewAxis()||[0,0,1]}
  return true
}
const linearQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-linear',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(result,error)=>{
  if(!numericTransform.value)return
  if(result&&result.object===numericTransform.value.object){
    vp?.linearPreview(result.vertices)
    numericStage.value=result.modifiersOmitted?'已预览编辑网格 · 修改器确认后更新':'已预览 · 未写入'
  }else{
    vp?.linearPreview(null)
    numericStage.value=error?.message||'预览已失效'
  }
})
function scaleDirection(job){
  return job?.kind==='scale'&&job.axis?job.axes?.[job.axis]||null:null
}
function rotationGesture(job){
  return job?.kind==='rotate'&&job.axis?job.rotations?.[job.axis]||null:null
}
function linearPointerLabel(job){
  if(job.typed)return '数值输入'
  if(job.axis&&job.kind==='rotate')return rotationGesture(job)?'绕枢轴移动鼠标或输入数值':'当前视角接近旋转平面，请输入数值'
  if(job.axis&&!scaleDirection(job))return '当前视角沿轴，请输入数值'
  if(!job.pivot)return '数值输入'
  return job.axis?'沿轴移动鼠标或输入数值':'移动鼠标或输入数值'
}
const linearGuide=computed(()=>{
  const job=numericTransform.value,axis=scaleDirection(job)
  if(!axis||!job.pivot)return null
  const span=10000/Math.hypot(...axis)
  const [x,y]=job.pivot, dx=axis[0]*span, dy=axis[1]*span
  return {x1:x-dx,y1:y-dy,x2:x+dx,y2:y+dy}
})
function numericPayload(job){
  if(!job)return null
  if(job.text==='-'||job.text==='.'||job.text==='-.')return null
  const value=job.text?Number(job.text):job.mouse??(job.kind==='rotate'?0:1)
  const limit=job.kind==='rotate'?36000:1000
  if(!Number.isFinite(value)||Math.abs(value)>limit)return null
  return {kind:job.kind,axis:job.axis||(job.kind==='rotate'?job.view:'ALL'),value,space:job.space,mode:job.mode,ids:job.ids,pivot:job.pivotMode}
}
function neutralTransform({kind,value}){return kind==='rotate'?value%360===0:value===1}
function resetNumericPreview(){
  linearQueue.invalidate()
  vp?.linearPreview(null)
  numericStage.value=''
}
function requestNumericPreview(){
  const job=numericTransform.value,transform=numericPayload(job)
  if(!transform||neutralTransform(transform)){resetNumericPreview();return}
  numericStage.value='计算预览…'
  linearQueue.submit({object:job.object,transform})
}
function cancelNumericTransform(){
  resetNumericPreview()
  numericTransform.value=null
  status.value='已取消变换'
}
function confirmNumericTransform(){
  const job=numericTransform.value
  if(!job)return
  const transform=numericPayload(job)
  if(!transform){status.value='请输入范围内的数值再确认';return}
  linearQueue.invalidate()
  numericStage.value=''
  numericTransform.value=null
  if(state.value?.revision!==job.revision||name.value!==job.object||!writable.value||display.value!=='edit'){
    resetNumericPreview();status.value='场景已变化，请重新选择';return
  }
  if(neutralTransform(transform)){resetNumericPreview();status.value='变换未改变几何';return}
  edit('mesh_linear',transform,job.object).then(ok=>{if(!ok)resetNumericPreview()})
}
function linearPointer(action,point){
  const j=numericTransform.value
  if(!j)return false
  if(action==='cancel'){cancelNumericTransform();return true}
  const direction=scaleDirection(j), rotate=rotationGesture(j)
  if(point&&!j.typed&&(!j.axis||direction||rotate)&&j.pivot){
    if(!j.start){
      const good=rotate?rotate(point,point)!==null:direction?axisScaleProjection(j.pivot,direction,point,point)!==null:
        Math.hypot(point[0]-j.pivot[0],point[1]-j.pivot[1])>=8
      if(good)numericTransform.value={...j,start:point}
    }else{
      const value=rotate?rotate(j.start,point):direction?axisScaleProjection(j.pivot,direction,j.start,point):pointerTransform(j.kind,j.pivot,j.start,point)
      if(value!==null){
        const limit=j.kind==='scale'?1000:360
        const next=Number(Math.max(-limit,Math.min(value,limit)).toFixed(j.kind==='scale'?3:2))
        if(next!==j.mouse){numericTransform.value={...j,mouse:next};if(action==='move')requestNumericPreview()}
      }
    }
  }
  if(action==='confirm')confirmNumericTransform()
  return true
}
function numericTransformKey(e){
  const j=numericTransform.value
  if(!j)return false
  if(e.code==='Escape')cancelNumericTransform()
  else if(e.code==='Enter'||e.code==='NumpadEnter')confirmNumericTransform()
  else if(!e.ctrlKey&&!e.altKey&&!e.metaKey){
    const k=e.key.toUpperCase()
    if(['X','Y','Z'].includes(k)){
      if(e.repeat)return true
      const {axis:next,space}=cycleTransformAxis(j.axis,j.space,k)
      const pointer=vp?.linearPointerBasis(j.worldPivot,space)
      const direction=next&&j.kind==='scale'?pointer?.axes?.[next]:null
      const start=pointer?.start
      const rotate=next&&j.kind==='rotate'?pointer?.rotations?.[next]:null
      const ok=!next||(start&&((direction&&axisScaleProjection(j.pivot,direction,start,start)!==null)||
        (rotate&&rotate(start,start)!==null)))
      numericTransform.value={...j,axis:next,space,axes:pointer?.axes,rotations:pointer?.rotations,mouse:null,start:ok?start:null}
    }else if(k==='BACKSPACE')numericTransform.value={...j,typed:true,mouse:null,text:j.text.slice(0,-1)}
    else if(/^[.0-9-]$/.test(k)&&j.text.length<14&&/^-?\d*\.?\d*$/.test(j.text+k))numericTransform.value={...j,typed:true,mouse:null,text:j.text+k}
    if(j!==numericTransform.value)requestNumericPreview()
  }
  return true
}
const canMaximizeView=computed(()=>tool.value==='select'&&!busy.value&&!previewing.value&&!numericTransform.value&&!insetActive.value)
function toggleMaxViewport(){
  if(!canMaximizeView.value||!canChangeDock())return false
  maxViewport.value=!maxViewport.value
  nextTick(()=>host.value?.querySelector('canvas')?.focus({preventScroll:true}))
  return true
}
const opSearchOpen=ref(false),opSearchQuery=ref(''),opSearchIndex=ref(0),opSearchInput=ref(null)
let executingSearch=false
const shortestPathEligible=computed(()=>shortestPathScope({
  enabled:canTopologyPreview.value&&!mesh.value?.objectHidden&&!localTarget.value&&
    !insetActive.value&&!extrudeActive.value&&!slideVertexActive.value&&!duplicateElementsActive.value&&
    !duplicatePlacement.value&&!gridFillOpen.value&&!vertexBevelOpen.value&&!individualExtrudeOpen.value&&!individualInsetOpen.value&&!checkerOpen.value&&!shrinkFattenOpen.value&&!bisectOpen.value&&!sphereOpen.value&&!extrudeNormalsOpen.value&&!splitNonplanarOpen.value&&!deleteLooseOpen.value&&!degenerateDissolveOpen.value&&!solidifyFacesOpen.value&&!spinWireOpen.value&&!outsetOpen.value&&
    !knifeScope.value&&!proportionalSession.value,
  mesh:mesh.value,object:name.value,mode:mode.value,ids:sel.value,revision:state.value?.revision
}))
let shortestPathEpoch=0
function shortestPathInputReady(){
  return !meshContextOpen.value&&!modelingMenu.value&&!opSearchOpen.value&&!knifeModalPresent()&&
    !vp?.hasGrab()&&!vp?.isCircleSelecting()&&!vp?.isLassoSelecting()
}
function selectShortestPath(){
  const scope=shortestPathEligible.value
  if(!scope||regionPending.value||!shortestPathInputReady())return false
  const epoch=shortestPathEpoch,selectionEpoch=regionEpoch
  const stillCurrent=()=>shortestPathEpoch===epoch&&regionEpoch===selectionEpoch&&
    shortestPathEligible.value===scope&&shortestPathInputReady()
  regionPending.value=true
  void api('/api/select-region',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
    body:JSON.stringify(shortestPathRequest(scope))}).then(receipt=>{
    if(!stillCurrent())return
    if(!validateShortestPathReceipt(receipt,scope)){
      err.value='最短路径回执与原始网格不符，已保留原选区。'
      return
    }
    sel.value=receipt.ids
    err.value=''
    status.value=(receipt.toggledOff?'相邻种子已按 Blender 原生行为取消选中':
      '原生最短路径：'+receipt.vertices.length+' 点 / '+receipt.edges.length+' 边')+' · 未写入存档'
  }).catch(e=>{if(stillCurrent())err.value='最短路径选择失败：'+e.message})
    .finally(()=>{regionPending.value=false})
  return true
}
// MESH44: native closed-box inverse ringcut only.
const deleteLoopGeneration=ref(0),deleteLoopState=shallowRef(Object.freeze({phase:'idle',stage:''}))
const deleteLoopBusy=computed(()=>deleteLoopState.value.phase!=='idle')
const deleteLoopOpen=computed(()=>['pending','ready','error'].includes(deleteLoopState.value.phase))
function deleteLoopLiveState(){
  return {enabled:state.value?.deleteEdgeLoopEnabled===true&&canTopologyPreview.value&&
      !mesh.value?.objectHidden&&!localTarget.value&&pendingFrame.value===null,
    mesh:mesh.value,object:name.value,revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,
    workspace:workspace.value,generation:deleteLoopGeneration.value,mode:mode.value,ids:sel.value}
}
const deleteLoopEligible=computed(()=>deleteLoopEligibility(deleteLoopLiveState()))
const deleteLoopMenuAvailable=computed(()=>deleteLoopState.value.phase==='idle'&&!!deleteLoopEligible.value)
function deleteLoopBlocked(){return collapseState.value.phase!=='idle'||pointerMenuConflict('delete-loop')||modePieModalPresent(false,'delete-loop',false,true)||vp?.hasGrab()}
const deleteLoopController=createDeleteLoopController({
  getLive:deleteLoopLiveState,blocked:deleteLoopBlocked,
  preview:cmd=>collapsePost('/api/preview-edge-loop',cmd),
  cancel:cmd=>collapsePost('/api/cancel-edge-loop',cmd),
  commit:(cmd,receipt)=>edit(cmd.op,cmd.data,cmd.object,receipt),
  onState:next=>{
    const previous=deleteLoopState.value
    deleteLoopState.value=next
    if(next.phase==='ready')vp?.weldPreview({object:next.preview.object,moves:[],resultEdges:next.preview.edges.map(e=>e.map(i=>next.preview.vertices[i]))})
    else if(previous.phase==='ready')vp?.weldPreview(null)
  },
  onCommitError:()=>{err.value='删除边循环提交状态无法确认，请核对当前存档，不要重复提交。';status.value='删除边循环结果需核验'}
})
function openDeleteLoop(){return deleteLoopController.open()}
function closeDeleteLoop(){return deleteLoopController.cancel()}
function interruptDeleteLoop(){deleteLoopGeneration.value++;deleteLoopController.observe()}
function setDeleteLoopDialog(open){if(!open)closeDeleteLoop()}
function applyDeleteLoop(captured){return deleteLoopController.apply(captured,true)}
const deleteLoopCanApply=computed(()=>deleteLoopState.value.phase==='ready'&&sameDeleteLoopScope(deleteLoopState.value.scope,deleteLoopEligible.value))


// M45/M46: certified isolated-wire native preview controllers. Server capability
// remains opt-in; a numeric vertex draft cannot send geometry before Preview.
const subdivideWireGeneration=ref(0),extrudeVertexGeneration=ref(0),extrudeVertexAxis=ref('X'),extrudeVertexDistance=ref('1')
function wireEditLive(kind){
  const extrude=kind==='extrude'
  return {enabled:state.value?.[extrude?'extrudeVertexEnabled':'subdivideWireEnabled']===true&&canTopologyPreview.value&&
    !mesh.value?.objectHidden&&!localTarget.value&&pendingFrame.value===null,
    mesh:mesh.value,object:name.value,revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value,
    generation:extrude?extrudeVertexGeneration.value:subdivideWireGeneration.value,mode:mode.value,ids:sel.value,
    ...(extrude?{axis:extrudeVertexAxis.value,distance:extrudeVertexDistance.value}:{})}
}
const subdivideWireEligible=computed(()=>wireEligibility('subdivide',wireEditLive('subdivide')))
const extrudeVertexBase=computed(()=>captureWireScope('extrude',wireEditLive('extrude')))
const extrudeVertexEligible=computed(()=>wireEligibility('extrude',wireEditLive('extrude')))
const subdivideWireMenuAvailable=computed(()=>!wirePreviewOwner.value&&!!subdivideWireEligible.value)
const extrudeVertexMenuAvailable=computed(()=>!wirePreviewOwner.value&&!!extrudeVertexBase.value)
function wireEditBlocked(owner,reactiveOnly=false){
  return collapseState.value.phase!=='idle'||deleteLoopBusy.value||modePieModalPresent(false,owner,reactiveOnly)||vp?.hasGrab()
}
function wireController(kind,label,owner,route,target){
  return createWireProofController({kind,label,getLive:()=>wireEditLive(kind),blocked:()=>wireEditBlocked(owner),
    preview:cmd=>collapsePost('/api/preview-'+route,cmd),cancel:cmd=>collapsePost('/api/cancel-'+route,cmd),
    commit:(cmd,receipt)=>edit(cmd.op,cmd.data,cmd.object,receipt),
    onState:next=>{
      const previous=target.value
      target.value=next
      if(next.phase==='ready')vp?.weldPreview(wireOverlay(next.preview))
      else if(previous.phase==='ready')vp?.weldPreview(null)
      if(kind==='extrude'&&next.phase==='idle'&&previous.phase!=='idle')extrudeVertexDraft.value=null
    },
    onCommitError:()=>{err.value=label+'提交状态无法确认，请核对当前存档，不要重复提交。';status.value=label+'结果需核验'}
  })
}
const subdivideWireController=wireController('subdivide','细分独立裸边','subdivide-wire','subdivide-wire',subdivideWireState)
const extrudeVertexController=wireController('extrude','挤出独立顶点','extrude-vertex','extrude-vertex',extrudeVertexState)
const subdivideWireOpen=computed(()=>['pending','ready','error'].includes(subdivideWireState.value.phase))
const extrudeVertexOpen=computed(()=>!!extrudeVertexDraft.value&&!['retiring','committing'].includes(extrudeVertexState.value.phase))
const subdivideWireCanApply=computed(()=>subdivideWireState.value.phase==='ready'&&sameWireScope(subdivideWireState.value.scope,subdivideWireEligible.value))
const extrudeVertexCanPreview=computed(()=>extrudeVertexState.value.phase==='idle'&&sameWireBase(extrudeVertexDraft.value,extrudeVertexBase.value)&&!!extrudeVertexEligible.value)
const extrudeVertexCanApply=computed(()=>extrudeVertexState.value.phase==='ready'&&sameWireScope(extrudeVertexState.value.scope,extrudeVertexEligible.value))
function openSubdivideWire(){return subdivideWireController.open()}
function closeSubdivideWire(){return subdivideWireController.cancel()}
function setSubdivideWireDialog(open){if(!open)closeSubdivideWire()}
function applySubdivideWire(captured){return subdivideWireController.apply(captured,true)}
function openExtrudeVertex(){
  if(!extrudeVertexMenuAvailable.value||wireEditBlocked('extrude-vertex'))return false
  extrudeVertexAxis.value='X';extrudeVertexDistance.value='1'
  extrudeVertexDraft.value=extrudeVertexBase.value
  return true
}
function previewExtrudeVertex(){return extrudeVertexCanPreview.value&&extrudeVertexController.open()}
function closeExtrudeVertex(){
  if(extrudeVertexState.value.phase==='committing')return false
  const active=!!extrudeVertexDraft.value
  extrudeVertexDraft.value=null
  return extrudeVertexController.cancel()||active
}
function setExtrudeVertexDialog(open){if(!open)closeExtrudeVertex()}
function applyExtrudeVertex(captured){return extrudeVertexController.apply(captured,true)}
function interruptSubdivideWire(){subdivideWireGeneration.value++;subdivideWireController.observe()}
function interruptExtrudeVertex(){
  extrudeVertexGeneration.value++
  if(extrudeVertexDraft.value&&!sameWireBase(extrudeVertexDraft.value,extrudeVertexBase.value)&&extrudeVertexState.value.phase!=='committing')closeExtrudeVertex()
  else extrudeVertexController.observe()
}
function interruptWirePreviews(){interruptSubdivideWire();interruptExtrudeVertex()}

const opCatalog=computed(()=>{
  const rows=[]
  function add(id,label,aliases,path,enabled,run,shortcut='',help=''){
    rows.push({id,label,aliases,path,enabled,run,shortcut,help})
  }
  const editMesh=canTopologyPreview.value
  add('uv-view','查看 UV',['UV Editor','UV Viewer','UV 图层'],'UV',canOpenUv.value,openUv,'','只读查看原始 UV 图层，3D 面选高亮；不写入存档。')
  add('uv-reset','重置所选面 UV…',['Reset UV','UV Reset'],'UV',canUvReset.value,openUvReset,'','以每个面默认原生UV覆盖明确所选面，可能重叠；不重新展开、打包，不移动真固定点。')
  add('uv-pin','固定所选面 UV…',['Pin UV','Pin UV Corners'],'UV',canUvPin.value,()=>openUvPin(true),'','仅设置明确3D选面的全部活动UV角点固定标记，不移动UV。')
  add('uv-unpin','取消固定所选面 UV…',['Unpin UV','Clear UV Pins'],'UV',canUvPin.value,()=>openUvPin(false),'','仅清除明确3D选面的活动UV角点固定标记，不改变未选面。')
  add('uv-rename','重命名 UV 图层…',['Rename UV Map','Rename UV Layer','UV 重命名'],'UV',canUvRename.value,openUvRename,'','显式重命名当前查看图层；查看器关闭时重命名活动编辑图层。不改变UV坐标或任何角色身份。')
  add('uv-average','统一活动 UV 岛比例…',['Average Islands Scale','Average UV Islands Scale','平均岛屿比例'],'UV',canUvAverage.value,openUvAverage,'','整张原生活动UV依据原始网格3D面积统一相对密度，仅均匀缩放，不自动打包。')
  add('uv-pack','打包整个活动 UV 图层…',['Pack Islands','UV Pack','打包UV'],'UV',canUvPack.value,openUvPack,'','整张现有活动 UV 包围盒打包到 0–1，不创建或重新展开。')
  add('uv-activate','设置活动编辑 UV 图层…',['Activate UV Map','Set Active UV Map'],'UV',canUvActivateChoose.value,()=>openUvActivate('CHOOSE'),'','显式切换原生活动编辑地图，不改变渲染／克隆及UV坐标。')
  add('uv-create','新建 UV 图层…',['New UV Map','Add UV Map','Create UV Layer'],'UV',canUvCreate.value,openUvCreate,'','显式新建空白图层或复制原生活动图层坐标，并将新图层设为活动。')
  add('uv-unwrap','展开所选面…',['Unwrap','UV Unwrap','UV 展开'],'UV',canUvUnwrap.value,openUvUnwrap,'','原生展开已有活动 UV 图层的明确所选面；保留固定点和其他区域。')
  add('to-sphere','球形化',['To Sphere','球体化'],'网格 › 变换',!!sphereEligible.value,openSphere,'Shift+Alt+S',
    '全部选中 3–64 顶点的凸平面或闭合凸壳，使用当前中点／游标枢轴。')
  add('loop','环切',['Loop Cut','Ctrl+R'],'网格 › 边',editMesh,quickCut,'Ctrl+R')
  add('edge-bevel-weight','边倒角权重…',['Edge Bevel Weight','Bevel Weight','设置边倒角权重'],'网格 › 边',canEdgeCrease.value,openEdgeBevelWeight,'','Edge Bevel Weight：设置绝对边权重，供权重限制的倒角修改器使用，不直接倒角。')
  add('edge-crease','边折痕…',['Edge Crease','设置边折痕'],'网格 › 边',canEdgeCrease.value,openEdgeCrease)
  add('mark-seam','标记接缝',['Mark Seam','标记 UV 接缝'],'网格 › 边',canEdgeSharp.value,()=>runEdgeSeam(true),'','Mark Seam：只标记接缝，不重新展开，也不拆分现有 UV。')
  add('clear-seam','清除接缝',['Clear Seam','清除 UV 接缝'],'网格 › 边',canEdgeSharp.value,()=>runEdgeSeam(false),'','Clear Seam：只清除接缝标记，不重新展开，也不拼接现有 UV。')
  add('mark-sharp','标记锐边',['Mark Sharp','设置锐边'],'网格 › 边',canEdgeSharp.value,()=>runEdgeSharp(true))
  add('clear-sharp','清除锐边',['Clear Sharp','取消锐边'],'网格 › 边',canEdgeSharp.value,()=>runEdgeSharp(false))
  add('shade-smooth-faces','平滑着色',['Shade Smooth','Smooth Faces','面平滑着色'],'网格 › 面',canFaceShading.value,()=>runFaceShading(true))
  add('shade-flat-faces','平直着色',['Shade Flat','Flat Faces','面平直着色'],'网格 › 面',canFaceShading.value,()=>runFaceShading(false))
  if(display.value==='object'&&(state.value?.objectShadeEnabled===true||state.value?.objectAutoSmoothEnabled===true)){
    const shade=state.value?.objectShadeEnabled===true?captureObjectShadeScope(objectShadeLiveState(false,true)):null
    if(state.value?.objectShadeEnabled===true)add('shade-smooth-object','对象平滑着色（保留锐边）',['Shade Smooth','Object Shade Smooth'],'物体',objectShadeAllowed(shade,true),()=>runObjectShading(true),'','整个原始网格的面着色，保留已有锐边；不是编辑模式选面操作。')
    if(state.value?.objectAutoSmoothEnabled===true){
      const autoSmooth=captureAutoSmoothScope(autoSmoothLiveState(false,true))
      add('shade-auto-smooth-object','自动平滑着色…',['Shade Auto Smooth','Object Shade Auto Smooth'],'物体',!!autoSmooth,()=>openAutoSmooth(autoSmooth?.key),'','原生首次添加 Smooth by Angle 修改器，明确角度和原生预检后确认；不是编辑模式选面着色。')
    }
    if(state.value?.objectShadeEnabled===true)add('shade-flat-object','对象平直着色（保留锐边）',['Shade Flat','Object Shade Flat'],'物体',objectShadeAllowed(shade,false),()=>runObjectShading(false),'','整个原始网格的面着色，保留已有锐边；不是编辑模式选面操作。')
  }
  add('smooth-vertices','平滑顶点',['Smooth Vertices','顶点平滑'],'网格 › 顶点',canSmoothVertices.value,runSmoothVertices)
  add('poke-faces','面中心细分',['Poke Faces','Weighted Median'],'网格 › 面',canPokeFaces.value,runPokeFaces)
  add('rotate-edge-cw','顺时针旋转边',['Rotate Edge CW','Edge Rotate Clockwise'],'网格 › 边',canRotateSelectedEdge.value,()=>runRotateSelectedEdge(false))
  add('rotate-edge-ccw','逆时针旋转边',['Rotate Edge CCW','Edge Rotate Counterclockwise'],'网格 › 边',canRotateSelectedEdge.value,()=>runRotateSelectedEdge(true))
  add('connect-vertex-path','连接顶点路径',['Connect Vertex Path'],'顶点',canConnectVertexPath.value,runConnectVertexPath,'J')
  add('dissolve-vertices','溶解顶点',['Dissolve Vertices'],'网格 › 删除',canDissolveVertices.value,()=>openDissolveVertices())
  add('symmetrize','对称化',['Symmetrize'],'网格 › 面',canSymmetrize.value,openSymmetrize)
  add('limited-dissolve','有限溶解',['Limited Dissolve'],'网格 › 删除',canLimitedDissolve.value,openLimitedDissolve)
  add('vertex-bevel','顶点倒角…',['Bevel Vertices','Vertex Bevel','Ctrl+Shift+B'],'网格 › 顶点',!!vertexBevelEligible.value.scope,openVertexBevel,'Ctrl+Shift+B','原生凸三价角点倒角，限1或2段；无预览，明确确认才写入。')
  add('bevel','边倒角',['Bevel','Ctrl+B'],'网格 › 边',canBevel.value,
    ()=>openInset(host.value.querySelector('canvas'),false,'bevel_edge'),'Ctrl+B')
  add('extrude-vertex-wire','挤出独立顶点…',['Extrude Vertices','Extrude Only Vertices','Vertex Extrude'],'网格 › 顶点',extrudeVertexMenuAvailable.value,openExtrudeVertex,'E','仅一个孤立点或开放裸线端点，明确本地轴向距离；原生预览，确认才写入。')
  add('subdivide-wire','细分独立裸边…',['Subdivide','Subdivide Edges'],'网格 › 边',subdivideWireMenuAvailable.value,openSubdivideWire,'','仅独立单裸边，固定一次等分、零平滑；原生预览，确认才写入。')
  add('extrude','挤出选中边／面',['Extrude Region','Extrude Edges','Extrude'],'网格 › 挤出',canExtrude.value,openExtrude,'E')
  add('shrink-fatten','法向缩放…',['Shrink/Fatten','Shrink Fatten','收缩／膨胀','法向移动'],'网格 › 变换',!!shrinkFattenEligible.value.scope,openShrinkFatten,'Alt+S','全选一个凸闭壳，按原生法线正值膨胀或负值收缩；确认才写入。')
  add('bisect','平分网格…',['Bisect','平分'],'网格',!!bisectEligible.value,openBisect,'','全选凸平面闭壳，局部轴切面，原生操作。')
  add('extrude-normals','沿法线挤出…',['Extrude Faces Along Normals','Extrude Along Normals'],'网格 › 挤出',!!extrudeNormalsEligible.value.scope,openExtrudeNormals,'','原生区域挤出并沿相邻选面法线位移，首版闭合长方体两个相邻面。')
  add('split-nonplanar','拆分非平面…',['Split Non-Planar Faces','Split Nonplanar Faces','连接非平面面顶点'],'网格 › 面',!!splitNonplanarEligible.value.scope,openSplitNonplanar,'','Native Blender 原生按角度拆分独立凸四边面；不移动顶点。')
  add('solidify-faces','面实体化',['Solidify Faces','Edit Mesh Solidify'],'网格 › 面',!!solidifyFacesEligible.value.scope,openSolidifyFaces,'',
    solidifyFacesEligible.value.reason||'沿反法线加厚完整凸平面面组，新增闭壳；不是修改器。')
  add('planarize-faces','面平面化',['Make Planar Faces','Flatten Faces','Planarize Faces'],'网格 › 面',!!planarizeFacesEligible.value.scope,makeFacesPlanar,'','单个独立翘曲四边面，真实 Blender 平面化，一步写入，不改变拓扑。')
  add('delete-loose','删除松散元素…',['Delete Loose','Loose','清理松散'],'网格 › 清理',!!deleteLooseEligible.value.scope,openDeleteLoose,'','仅清理选区中孤立点、松散边；孤立面必须明确启用。')
  add('degenerate-dissolve','退化溶解…',['Degenerate Dissolve','Dissolve Degenerate','退化边溶解'],'网格 › 清理',!!degenerateDissolveEligible.value.scope,openDegenerateDissolve,'','单独凸平面四边面的短边退化，净减一个点一条边，确认才写入。')
  add('spin-wire','旋绕…',['Spin','旋转成面'],'网格 › 边',!!spinWireEligible.value.scope,openSpinWire,'','原生 Blender 旋绕完整开放线链；无预览，新表面需另行UV展开。')
  add('outset','外插邻面…',['Outset','Inset Outset','外插'],'网格 › 面',!!outsetEligible.value,openOutset,'','原生 Outset：只对完整3×3直角共面网格的中心面，从邻面分出四条带。')
  add('individual-extrude','挤出各个面…',['Extrude Individual Faces','Individual Faces','独立面挤出'],'网格 › 面',!!individualExtrudeEligible.value.scope,openIndividualExtrude,'','沿各自法线原生独立挤出2–16个分离开放四边面，无预览，确认才写入。')
  add('inset','面内插',['Inset Faces'],'网格 › 面',canInset.value,
    ()=>openInset(host.value.querySelector('canvas')),'I')
  add('individual-inset','内插各个面…',['Inset Individual Faces','Individual Inset','独立面内插'],'网格 › 面',!!individualInsetEligible.value.scope,openIndividualInset,'','原生独立内插 2–16 个分离开放四边面，或共面凸条带的一对相邻面；保留原有边界，深度为 0，确认才写入。')
  add('rename','重命名对象',['Rename Object','Rename'],'编辑 › 对象',canRename.value,openRename,'F2')
  add('join-tri-pair','三角对转四边面',['Tris to Quads','Join Triangles','Alt+J'],'编辑 › 面',canJoinTriPair.value,openJoinTriPair,'Alt+J')
  add('triangulate-faces','三角化选面',['Triangulate Faces','Triangulate','Ctrl+T'],'编辑 › 面',canTriangulateFaces.value,openTriangulateFaces,'Ctrl+T')
  add('grid-fill','网格填充…',['Grid Fill','网格四边面填充'],'网格 › 面',!!gridFillEligible.value.scope,openGridFill,'','原生闭合偶数凸环填充；无预览，明确确认才写入。')
  add('fill-rim','填充开口为面',['Fill Boundary','Cap Hole','Fill Hole'],'编辑 › 网格',canFillRim.value,openFillRim)
  add('bridge-rims','桥接边界环',['Bridge Edge Loops','Bridge Rims'],'编辑 › 网格',canBridgeRims.value,openBridgeRims)
  add('split-faces','原地拆分选面',['Split Faces','Split Selection','Split Mesh'],'编辑 › 网格',canSplitFaces.value,openSplitFaces,'Y')
  add('duplicate-elements','复制网格选区',['Duplicate Mesh Selection','Duplicate Geometry','Duplicate'],'编辑 › 网格',canDuplicateElements.value,openDuplicateElements,'Shift+D')
  add('duplicate','独立复制对象',['Duplicate Objects','Duplicate'],'编辑 › 对象',canDuplicate.value&&!localTarget.value,()=>openDuplicate(),'Shift+D')
  add('duplicate-linked','创建共享网格副本',['Duplicate Linked','Linked Duplicate'],'编辑 › 对象',canDuplicate.value&&!localTarget.value,()=>openDuplicate(true),'Alt+D')
  add('apply-transform','应用对象变换',['Apply Transform','Apply Rotation','Apply Scale'],'编辑 › 对象',canApplyTransform.value,openApplyTransform,'Ctrl+A')
  add('make-single-user','解除选中对象的网格共享',['Make Single User','Single User Mesh'],'物体 › 网格数据',canMakeSingleUser.value,openSingleUserMesh)
  add('face-orientation','面朝向检查',['Face Orientation','Face Orientation Overlay'],'视图 › 覆盖',canShowFaceOrientation.value,toggleFaceOrientation)
  add('normals-flip','翻转所选面法线',['Flip Normals','Flip Face Normals'],'网格 › 法线',canFlipNormals.value,()=>openRecalcNormals(true))
  add('normals-outside','重算所选壳外侧法线',['Recalculate Outside','Recalculate Normals'],'网格 › 法线',canRecalcNormals.value,openRecalcNormals,'Shift+N')
  add('origin-to-cursor','原点到 3D 游标',['Origin to 3D Cursor','Set Origin'],'物体 › 设置原点',canApplyTransform.value,openOriginToCursor)
  if(display.value==='object'&&state.value?.geometryOriginEnabled===true){
    const geometry=captureGeometryOriginScope(geometryOriginLiveState(false,false,null,opSearchOpen.value?'search':null))
    add('geometry-to-origin','几何体到原点…',['Geometry to Origin'],'物体 › 设置原点',!!geometry,()=>launchGeometryOriginEntry('search'),'','仅使用已核验的原生预检、确认和单次提交；对象变换保持不变。')
  }
  add('join','合并为活动对象',['Join Objects','Join'],'编辑 › 对象',!!joinPair.value,openJoin,'Ctrl+J')
  if(display.value==='object'&&state.value?.originToGeometryEnabled===true){
    const origin=captureOriginToGeometryScope(originToGeometryLiveState(false,false,null,opSearchOpen.value?'search':null))
    add('origin-to-geometry','原点到几何体…',['Origin to Geometry'],'物体 › 设置原点',!!origin,()=>launchOriginToGeometryEntry('search'),'','原生预检及明确确认；世界几何位置保持不变。')
  }
  if(display.value==='object'&&state.value?.originToSurfaceEnabled===true){
    const origin=captureOriginToSurfaceScope(originToSurfaceLiveState(false,false,null,opSearchOpen.value?'search':null))
    add('origin-to-surface','原点到质心（表面）…',['Origin to Center of Mass (Surface)'],'物体 › 设置原点',!!origin,()=>launchOriginToSurfaceEntry('search'),'','原生表面积加权质心，非体积质心；预检只读，明确确认后补偿原始全部顶点。')
  }
  if(display.value==='object'&&state.value?.originToVolumeEnabled===true){
    const volume=originToVolumeDraft.capture(originToVolumeLiveState(false,false,null,opSearchOpen.value?'search':null))
    add('origin-to-volume','原点到质心（体积）…',['Origin to Center of Mass (Volume)'],'物体 › 设置原点',!!volume,event=>launchOriginToVolumeEntry('search',event),'','原生封闭体积质心；预检只读，明确确认后写入。')
  }
  add('separate','分离所选部件',['Separate Selection','Separate'],'网格 › 分离',canSeparate.value,openSeparate,'P')
  add('select-similar-area','按相似面积选面',['Select Similar Area','Face Area'],'选择 › 选择相似',canSelectArea.value,()=>openSimilarFaceMetric('AREA'))
  add('select-similar-edge-length','按相似边长选边',['Select Similar Edge Length','Edge Length'],'选择 › 选择相似',canSelectEdgeLength.value,openSimilarEdgeLength)
  add('select-similar-edge-direction','按相似方向选边',['Select Similar Edge Direction','Edge Direction'],'选择 › 选择相似',canSelectEdgeLength.value,openSimilarEdgeDirection)
  add('select-similar-edge-face-count','按相邻面数量选边',['Select Similar Edge Face Count','Amount of Faces Around an Edge'],'选择 › 选择相似',canSelectEdgeFaceCount.value,openSimilarEdgeFaceCount)
  add('select-similar-material','按相同材质选面',['Select Similar Material','Face Material'],'选择 › 选择相似',canSelectMaterial.value,selectBySimilarMaterial)
  add('select-similar-normal','按相似法线方向选面',['Select Similar Normal','Face Normals'],'选择 › 选择相似',canSelectArea.value,()=>openSimilarFaceMetric('NORMAL'))
  add('select-similar-perimeter','按相似周长选面',['Select Similar Perimeter','Face Perimeter'],'选择 › 选择相似',canSelectArea.value,()=>openSimilarFaceMetric('PERIMETER'))
  add('select-faces-by-sides','按边数选面',['Select Faces by Sides','Select by Face Sides'],'选择 › 按特征全选',canSelectBySides.value,openBySides)
  add('select-loose','选择松散几何',['Select Loose Geometry','Select Loose'],'选择 › 按特征全选',canSelectLoose.value,selectLooseGeometry)
  add('select-non-manifold','选择非流形边',['Select Non-Manifold','Non Manifold'],'选择 › 按特征全选',canSelectNonManifold.value,selectNonManifoldEdges)
  add('select-boundary','扩展到闭合边界环',['Select Boundary Loops','Expand Boundary'],'选择 › 边界',canSelectBoundary.value,selectBoundaryLoops)
  add('select-loop-region','边界环选内部区域',['Loop to Region','Select Loop Inner-Region'],'选择 › 选择循环',canSelectLoopRegion.value,()=>selectLoopRegion())
  add('select-loop-region-larger','边界环选择较大区域',['Select Bigger Loop Region'],'选择 › 选择循环',canSelectLoopRegion.value,()=>selectLoopRegion(true))
  add('select-face-region-boundary','面选区转边界边',['Region to Loop','Select Boundary Loop'],'选择 › 选择循环',canConvertFaceRegion.value,selectFaceRegionBoundary)
  add('invert-object-selection','反选可选对象',['Invert Object Selection','Select Inverse'],'选择 › 反选',canInvertObjectSelection.value,invertCurrentObjectSelection,'Ctrl+I')
  add('invert-mesh-selection','反选网格元素',['Invert Selection','Select Inverse'],'选择 › 反选',canInvertMeshSelection.value,invertCurrentMeshSelection,'Ctrl+I')
  if(display.value==='edit'){
    add('select-all-mesh','全选网格元素',['Select All Mesh Elements'],'选择',canInvertMeshSelection.value,selectAll,'A')
    add('select-none-mesh','取消全选网格元素',['Deselect All Mesh Elements','Select None'],'选择',canInvertMeshSelection.value,deselectAll,'Alt+A')
    add('select-box-mesh','框选',['Box Select'],'选择',canInvertMeshSelection.value,boxTool,'B')
    add('select-circle-mesh','刷选',['Circle Select'],'选择',canCircleSelect(),startCircleSelect,'C','单原始网格点／边／面；仅可见或X-ray；不写存档')
    add('select-lasso-mesh','套索选取（穿透替换）',['Lasso Select','套索'],'选择',canLassoTool(),startLassoTool,'Ctrl+右键','Ctrl+右键加选，Ctrl+Shift+右键减选；实心不支持替换，穿透模式可用左键套索替换；未写入存档')
    add('select-shortest-path','选择最短路径',['Select Shortest Path','Shortest Path'],'选择 › 相连',!!shortestPathEligible.value&&!regionPending.value,selectShortestPath,'','恰好选择两个可见点或边；按原始网格局部距离计算，不写存档。')
    add('select-edge-loop','边循环',['Edge Loops'],'选择 › 选择循环',edgeSelectionSeed.value!==null,()=>chooseEdges(edgeSelectionSeed.value,'loop',true))
    add('select-edge-ring','边环',['Edge Rings'],'选择 › 选择循环',edgeSelectionSeed.value!==null,()=>chooseEdges(edgeSelectionSeed.value,'ring',true))
    add('select-mirror-mesh','选择镜像元素',['Select Mirror','Mirror Selection'],'选择',canSelectRegion.value,()=>selectRegion('MIRROR'))
    add('select-nth-mesh','间隔取消选择',['Checker Deselect','Select Nth','棋盘取消选择'],'选择',!!checkerEligible.value.scope,
      openCheckerSelection,'',checkerEligible.value.reason||'从活动元素开始交替取消／保留；只改选区，不写入存档。')
    add('select-sharp-mesh','选择锐边（30°）',['Select Sharp Edges','Sharp Edges'],'选择',canSelectSharp.value,()=>selectRegion('SHARP'))
    add('select-more','扩大选区',['Select More','Grow Selection'],'选择 › 扩大／缩小',canSelectRegion.value,()=>selectRegion('MORE'),'Ctrl+Num+')
    add('select-less','缩小选区',['Select Less','Shrink Selection'],'选择 › 扩大／缩小',canSelectRegion.value,()=>selectRegion('LESS'),'Ctrl+Num−')
  }
  add('select-linked','选择相连元素',['Select Linked','Linked Selection'],'选择 › 相连',canSelectLinked.value,selectLinkedMesh,'Ctrl+L')
  if(display.value==='object')add('hide-objects','隐藏所选对象',['Hide Selected','Hide Objects'],'物体 › 显示／隐藏',canHideObjects.value,hideSelectedObjects,'H')
  if(display.value==='object')add('reveal-objects','显示隐藏对象',['Reveal Objects','Show Hidden Objects'],'物体 › 显示／隐藏',canRevealObjects.value,revealHiddenObjects,'Alt+H')
  if(display.value==='object')add('hide-unselected-objects','隐藏未选网格',['Hide Unselected Objects'],'物体 › 显示／隐藏',canHideUnselectedObjects.value,hideUnselectedObjects,'Shift+H')
  add('hide-mesh','隐藏所选元素',['Hide Selected'],'网格 › 可见性',canHideMesh.value,()=>meshVisibility('HIDE'),'H')
  add('reveal-mesh','显示隐藏元素',['Reveal Hidden'],'网格 › 可见性',canRevealMesh.value,()=>meshVisibility('REVEAL'),'Alt+H')
  add('delete','删除',['Delete','Remove'],'网格 › 编辑',canDelete.value,openDelete,'X')
  if(state.value?.objectDeleteEnabled===true){
    const retain=state.value?.materialPreserveEnabled===true&&mesh.value?.materialSlotInfo?.slots?.length===1
    if(retain)add('delete-object-preserve-material','删除对象并保留材质（Fake User）',['Delete Object Preserve Material','Delete Object','Fake User'],'物体',canObjectDeleteFromSearch.value,openObjectDelete,'X / Delete','仅原生预检通过的本地独占材质；明确确认设置 Fake User 后才删除整个对象。')
    else add('delete-object','删除对象…',['Delete Object','Object Delete'],'物体',canObjectDeleteFromSearch.value,openObjectDelete,'X / Delete','确认删除整个独立本地无材质槽网格对象，原生预检通过后才可写入。')
  }
  add('delete-edge-loop','删除边循环…',['Delete Edge Loops','Edge Loops 删除'],'网格 › 删除',deleteLoopMenuAvailable.value,openDeleteLoop,'','原生删除完整三层矩形闭壳的中部四边循环；先预览，再确认。')
  add('dissolve','溶解边',['Dissolve Edges'],'网格 › 边',canBevel.value,openDissolve)
  add('slide','顶点滑移',['Vertex Slide','Slide Vertices'],'网格 › 点',canSlideVertex.value,openSlideVertex,'Shift+V')
  add('weld','按距离合并',['Merge by Distance','Weld'],'网格 › 点',canWeld.value,()=>openWeld(true),'','M 打开合并方式菜单；此项直接进入距离预览。')
  add('ring','选边环',['Select Edge Ring'],'选择 › 边',edgeSelectionSeed.value!==null,
    ()=>chooseEdges(edgeSelectionSeed.value,'ring'),'Ctrl+Alt+左键')
  add('loopselect','选边循环',['Select Edge Loop'],'选择 › 边',edgeSelectionSeed.value!==null,
    ()=>chooseEdges(edgeSelectionSeed.value,'loop'),'Alt+左键')
  add('maximize',maxViewport.value?'恢复分栏':'最大化 3D 视口',['Maximize Area','Toggle Maximize Area','Ctrl+Space'],'视图',canMaximizeView.value,toggleMaxViewport,'Ctrl+Space')
  add('local-view',localTarget.value?'退出局部视图':'切换局部视图',['Local View','Toggle Local View'],'视图',!!localTarget.value||!!localEligible.value,toggleLocalView,'Num/')
  add('frame-all','框入可见网格',['Frame All','Frame Visible Meshes','Home'],'视图',canFrameViewport.value,frameAllMeshes,'Home')
  add('focus','框入选中',['Frame Selected','Focus','聚焦对象'],'视图',canFrameViewport.value,frameSelectedMeshes,'Num.')
  for(const [key,label,aliases,shortcut] of axisViewGroups.flat())
    add(key,label,aliases,'视图 › 视角',!numericTransform.value,()=>setCam(key),shortcut)
  add('pair-difference','快速布尔（两个所选网格）',['快速差集','布尔差集','Quick Boolean','Quick Boolean Difference','Boolean Difference Selected'],'物体 › 布尔',!!quickBoolPair.value,()=>openQuickDifference())
  add('bake-boolean','应用布尔至原网格',['Apply Boolean','Bake Boolean Modifier'],'属性 › 修改器',canBakeBoolean.value,()=>{propTab.value='mods';openBakeBoolean()})
  add('bool','只读布尔预览',['Boolean','Exact Boolean'],'属性 › 修改器',boolReadOnlyOkay.value,
    ()=>{propTab.value='mods';revealModifierControls('BOOLEAN');openBoolPreview()})
  add('bake-mirror','应用镜像至原网格',['Apply Mirror','Bake Mirror Modifier'],'属性 › 修改器',canBakeMirror.value,()=>{propTab.value='mods';mirrorDetails.value=true;openBakeMirror()})
  add('mirror','镜像参数',['Mirror','Mirror Modifier'],'属性 › 修改器',writable.value,
    ()=>{setDisplay('object');propTab.value='mods';mirrorDetails.value=true;revealModifierControls('MIRROR')})
  for(const [key,label] of primitives){
    const allowed=online.value&&!busy.value&&!previewing.value&&!modelLocked.value&&
      (display.value==='object'||(key!=='empty'&&writable.value))
    add('add-'+key,key==='empty'?'新建空网格':'添加'+label,[label,'Add '+key.replaceAll('_',' '),...(key==='monkey'?['猴头','Suzanne','Monkey']:[])],'添加',allowed,()=>shape(key))
  }
  return rows
})
// Blender 4.3.2 VIEW3D_MT_editor_menus: Mesh, Vertex, Edge, Face, UV.
// Show only mapped operations and keep the F3 catalog as the single action registry.
const modelingMenu=ref('')
const modelingGroups=[
  ['mesh','网格',['shrink-fatten','to-sphere','bisect','duplicate-elements','split-faces','separate','normals-outside','normals-flip','hide-mesh','reveal-mesh','degenerate-dissolve','delete']],
  ['vertex','顶点',['connect-vertex-path','vertex-bevel','slide','weld']],
  ['edge','边',['extrude','spin-wire','bevel','bridge-rims','loop','dissolve','select-boundary']],
  ['face','面',['extrude','extrude-normals','individual-extrude','inset','outset','individual-inset','split-nonplanar','solidify-faces','triangulate-faces','planarize-faces','join-tri-pair','fill-rim','grid-fill']]
]
const viewportSelectMenu=computed(()=>viewportSelectTree(opCatalog.value))
let returnViewportFocus=false
function restoreViewportFocusOnClose(event){
  if(!returnViewportFocus)return
  returnViewportFocus=false
  event.preventDefault()
  nextTick(()=>host.value?.querySelector('canvas')?.focus({preventScroll:true}))
}
function runViewportSelection(id){
  const find=()=>opCatalog.value.find(x=>x.id===id&&x.enabled)
  if(!find()||display.value!=='edit')return
  returnViewportFocus=true
  modelingMenu.value=''
  nextTick(()=>{
    if(display.value!=='edit')return
    host.value?.querySelector('canvas')?.focus({preventScroll:true})
    find()?.run()
  })
}
const viewportMenus=computed(()=>{
  const catalog=new Map(opCatalog.value.map(x=>[x.id,x]))
  return modelingGroups.map(([id,label,ids])=>({id,label,items:ids.flatMap(k=>{
    const item=catalog.get(k)
    if(!item)return []
    // Do not advertise the edge action as enabled from the Face menu or vice versa.
    const compatible=k!=='extrude'||mode.value===(id==='edge'?'e':'f')
    return [{...item,enabled:item.enabled&&compatible}]
  })}))
})
watch(display,m=>{if(m!=='edit')modelingMenu.value=''})
function launchViewportOperation(group,id){
  const find=()=>viewportMenus.value.find(m=>m.id===group)?.items.find(x=>x.id===id&&x.enabled)
  if(!find()||display.value!=='edit')return
  modelingMenu.value=''
  nextTick(()=>{
    if(display.value!=='edit')return
    host.value?.querySelector('canvas')?.focus({preventScroll:true})
    find()?.run()
  })
}
// In Blender VIEW3D_MT_edit_mesh_context_menu the current selection domain
// decides the visible column. Like the native menu, opening it is not a pick.
const meshContextOpen=ref(false),meshContextPoint=shallowRef(null)
const meshContextGroups={
  v:['spin-wire','slide','vertex-bevel','weld','separate','hide-mesh','reveal-mesh','delete'],
  e:['spin-wire','extrude','bevel','bridge-rims','loop','dissolve','select-boundary','hide-mesh','reveal-mesh','delete'],
  f:['extrude','extrude-normals','individual-extrude','inset','individual-inset','split-nonplanar','solidify-faces','triangulate-faces','join-tri-pair','split-faces','normals-outside','normals-flip','hide-mesh','reveal-mesh','delete']
}
const extrudeContextOnly=ref(false)
const meshContextItems=computed(()=>(extrudeContextOnly.value?['extrude','extrude-normals','individual-extrude']:meshContextGroups[mode.value]).flatMap(key=>{
  const item=opCatalog.value.find(x=>x.id===key)
  return item?[item]:[]
}))
const meshContextTitle=computed(()=>extrudeContextOnly.value?'挤出 · Extrude':({v:'顶点',e:'边',f:'面'})[mode.value]+' · 选中 '+sel.value.length)
const meshContextStyle=computed(()=>({left:(meshContextPoint.value?.[0]||0)+'px',top:(meshContextPoint.value?.[1]||0)+'px'}))
function openMeshContext(point,extrudeOnly=false){
  if(objectDeleteOpen.value||wirePreviewOwner.value||deleteLoopBusy.value||!writable.value||display.value!=='edit'||tool.value!=='select'||inCamera.value||previewing.value||
      numericTransform.value||insetActive.value||individualInsetOpen.value||checkerOpen.value||shrinkFattenOpen.value||bisectOpen.value||sphereOpen.value||extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value||extrudeActive.value||duplicateElementsActive.value||
      slideVertexActive.value||shadeMenu.value||snapDialog.value||modelingMenu.value||opSearchOpen.value||
      !Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))return false
  extrudeContextOnly.value=extrudeOnly
  meshContextPoint.value=point
  meshContextOpen.value=true
  return true
}
function contextReturnFocus(e){
  e.preventDefault()
  host.value?.querySelector('canvas')?.focus({preventScroll:true})
}
function launchMeshContext(id){
  if(!meshContextOpen.value)return
  meshContextOpen.value=false
  nextTick(()=>{
    if(display.value!=='edit'||!writable.value||inCamera.value||previewing.value)return
    const op=meshContextItems.value.find(x=>x.id===id&&x.enabled)
    if(op){
      host.value?.querySelector('canvas')?.focus({preventScroll:true})
      op.run()
    }
  })
}
watch([display,mode,camera,previewing,inCamera],()=>{meshContextOpen.value=false})
const opSearchResults=computed(()=>menuResults(opCatalog.value,opSearchQuery.value))
const activeOp=computed(()=>opSearchResults.value[opSearchIndex.value])
watch(opSearchQuery,()=>{opSearchIndex.value=0},{flush:'sync'})
watch(opSearchResults,rows=>{if(opSearchIndex.value>=rows.length)opSearchIndex.value=0})
watch(activeOp,row=>{
  if(opSearchOpen.value&&row)document.getElementById('os-'+row.id)?.scrollIntoView({block:'nearest'})
},{flush:'post'})

function openOperatorSearch(){
  if(objectDeleteOpen.value||wirePreviewOwner.value||deleteLoopBusy.value||individualInsetOpen.value||checkerOpen.value||shrinkFattenOpen.value||bisectOpen.value||sphereOpen.value||extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value||busy.value||!online.value||previewing.value||inCamera.value||numericTransform.value||insetActive.value||
      edgeCreaseOpen.value||dissolveVerticesOpen.value||symmetrizeOpen.value||limitedDissolveOpen.value||weldDialog.value||deleteDialog.value||dissolveDialog.value||boolPreviewDialog.value||snapDialog.value||cursorDialog.value||
      addDialog.value||vp?.hasGrab()||tool.value!=='select')return false
  opSearchQuery.value='';opSearchIndex.value=0;opSearchOpen.value=true
  return true
}
function launchOperator(id,event=null){
  const item=opCatalog.value.find(row=>row.id===id&&row.enabled)
  if(!opSearchOpen.value||!item||busy.value)return
  if(id==='geometry-to-origin')return launchGeometryOriginEntry('search')
  if(id==='origin-to-geometry')return launchOriginToGeometryEntry('search')
  if(id==='origin-to-surface')return launchOriginToSurfaceEntry('search')
  if(id==='origin-to-volume')return launchOriginToVolumeEntry('search',event)
  executingSearch=true
  opSearchOpen.value=false
  nextTick(()=>{
    try{
      host.value?.querySelector('canvas')?.focus({preventScroll:true})
      const fresh=opCatalog.value.find(row=>row.id===id&&row.enabled)
      if(fresh&&!busy.value)fresh.run()
    }finally{executingSearch=false}
  })
}
function searchMenuKeys(e){
  if(e.isComposing)return
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault()
    opSearchIndex.value=stepMenuSelection(opSearchIndex.value,opSearchResults.value.length,e.key==='ArrowDown'?1:-1)
  }else if(e.key==='Enter'){
    e.preventDefault()
    if(activeOp.value)launchOperator(activeOp.value.id,e)
  }
}
const loopOwnedKeys=[{owner:'modal',modal:'loop',key:'r',ctrlKey:true,repeat:true,action:'hold-loop'}]
const pointerAddMenu=ref(null),pointerAddRequest=shallowRef(null)
const allowPointerAdd=computed(()=>['object','edit'].includes(display.value)&&online.value&&!busy.value&&
  !!state.value&&!previewing.value&&!inCamera.value&&!localTarget.value&&!modelLocked.value&&pendingFrame.value===null&&
  !numericTransform.value&&['select','move','place'].includes(tool.value)&&
  (display.value==='object'||writable.value&&!mesh.value?.objectHidden))
const pointerAddContext=computed(()=>allowPointerAdd.value?JSON.stringify([
  vertexGroupDocumentEpoch.value,state.value.revision,name.value,workspace.value,display.value,mode.value,tool.value,sel.value
]):null)
function cancelPointerAdd(intent){
  if(pointerAddRequest.value===intent)pointerAddRequest.value=null
}
watch(pointerAddContext,key=>{
  const intent=pointerAddRequest.value
  if(intent&&intent.key!==key){
    pointerAddRequest.value=null
    pointerAddMenu.value?.close({restoreFocus:false})
  }
},{flush:'sync'})
function pointerAddModalPresent(excludeCollapse=false,excludeEdge=false,excludeFace=false,excludeDeleteLoop=false,excludeVertex=false,wireOwner=null){
  const dialog='[role="dialog"][data-state="open"]'+(excludeCollapse?':not(.collapse-wire-dialog)':'')+(excludeDeleteLoop?':not(.delete-edge-loop-dialog)':'')+(wireOwner==='subdivide-wire'?':not(.subdivide-wire-dialog)':wireOwner==='extrude-vertex'?':not(.extrude-vertex-dialog)':'')
  const menu='[role="menu"][data-state="open"]'+(excludeEdge?':not(.edge-pointer-popup)':'')+(excludeFace?':not(.face-pointer-popup)':'')+(excludeVertex?':not(.vertex-pointer-popup)':'')+(wireOwner==='object-context'?':not(.object-context-popup)':'')
  return !!globalThis.document?.querySelector(dialog+',[role="alertdialog"][data-state="open"],'+menu)
}
// Shared pointer menus never dispatch across another live intent. Evaluate at
// call time, after the later setup refs are initialized (avoid watcher TDZ).
function pointerMenuConflict(owner){
  return objectDeleteOpen.value||!!objectKeepOffsetOwner.value||!!objectIndividualSnapOwner.value||!!objectActiveSnapOwner.value||!!geometryOriginOwner.value||!!originToGeometryOwner.value||!!originToSurfaceOwner.value||!!originToVolumeOwner.value||!!autoSmoothOwner.value||!!stockAngleOwner.value||owner!=='object-context'&&objectContextRequest.value||!!wirePreviewOwner.value&&owner!==wirePreviewOwner.value||owner!=='delete-loop'&&deleteLoopBusy.value||owner!=='vertex'&&vertexMenuRequest.value||owner!=='edge'&&edgeMenuRequest.value||owner!=='face'&&faceMenuRequest.value||owner!=='add'&&(pointerAddRequest.value||pointerAddMenu.value?.isOpen())||
    owner!=='view'&&viewPieRequest.value||owner!=='pivot'&&pivotPieRequest.value||
    owner!=='merge'&&mergeMenuRequest.value||owner!=='delete'&&deleteMenuRequest.value||owner!=='similar'&&similarMenuRequest.value
}
function openPointerAdd(e){
  const canvas=host.value?.querySelector('canvas'),key=pointerAddContext.value
  if(!canvas||canvas.ownerDocument?.activeElement!==canvas||pointerMenuConflict('add')||pointerAddModalPresent()||
      !canOpenMeshAdd(e,{mode:display.value,viewport:canvas,blocked:!key||!!vp?.hasGrab()})||
      pointerAddRequest.value||!pointerAddMenu.value)return false
  const intent=Object.freeze({key,mode:display.value})
  // Pointer coordinates position the menu only; shape() keeps native 3D cursor placement.
  if(!pointerAddMenu.value.openAt({viewport:canvas,clientX:snapPointer?.x,clientY:snapPointer?.y,mode:intent.mode,request:intent}))return false
  pointerAddRequest.value=intent
  menubarValue.value=''
  return true
}
function acceptPointerAdd(kind,intent){
  if(!intent||pointerAddRequest.value!==intent)return false
  pointerAddRequest.value=null
  if(intent.key!==pointerAddContext.value||intent.mode!==display.value||pointerMenuConflict('add')||pointerAddModalPresent()||
      vp?.hasGrab()||kind==='empty'&&intent.mode==='edit'||!primitives.some(([key])=>key===kind))return false
  shape(kind)
  return true
}

// MESH43: the native API advertises a gated capability. Only whole,
 // independently selected open loose-wire paths may reach its native preview.
const collapseGeneration=ref(0),collapseState=shallowRef(Object.freeze({phase:'idle',stage:''}))
const collapseOpen=computed(()=>['pending','ready','error'].includes(collapseState.value.phase))
function collapseLiveState(){
  return {enabled:state.value?.collapseWireEnabled===true&&canTopologyPreview.value&&
      !mesh.value?.objectHidden&&!localTarget.value&&pendingFrame.value===null,
    mesh:mesh.value,object:name.value,revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,
    workspace:workspace.value,generation:collapseGeneration.value,mode:mode.value,ids:sel.value}
}
const collapseEligible=computed(()=>collapseEligibility(collapseLiveState()))
const collapseMenuAvailable=computed(()=>collapseState.value.phase==='idle'&&!!collapseEligible.value)
function collapseBlocked(){return pointerMenuConflict('collapse')||modePieModalPresent(true)||vp?.hasGrab()}
function collapsePost(route,body){return api(route,{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
  body:JSON.stringify(body)})}
const collapseController=createCollapseController({
  getLive:collapseLiveState,blocked:collapseBlocked,
  preview:cmd=>collapsePost('/api/preview-collapse',cmd),
  cancel:cmd=>collapsePost('/api/cancel-collapse',cmd),
  commit:(cmd,receipt)=>edit(cmd.op,cmd.data,cmd.object,receipt),
  onState:next=>{
    const previous=collapseState.value
    collapseState.value=next
    if(next.phase==='ready')vp?.weldPreview(next.preview)
    else if(previous.phase==='ready')vp?.weldPreview(null)
  },
  onCommitError:()=>{err.value='塌陷提交状态无法确认，请核对当前存档，不要重复提交。';status.value='塌陷结果需核验'}
})
function openCollapse(){return collapseController.open()}
function closeCollapse(){return collapseController.cancel()}
function interruptCollapse(){collapseGeneration.value++;collapseController.observe()}
function setCollapseDialog(open){if(!open)closeCollapse()}
function applyCollapse(captured){return collapseController.apply(captured,true)}
const collapseCanApply=computed(()=>collapseState.value.phase==='ready'&&sameCollapseScope(collapseState.value.scope,collapseEligible.value))


function mergePointerAllowed(scope){
  return mergeAllowed(scope,{collapse:collapseMenuAvailable.value})
}
// M owns a native-style pointer menu. Choosing a row only enters the
// existing read-only weld preview; Apply remains the sole archive write.
const mergeMenu=ref(null),mergeMenuRequest=shallowRef(null)
const mergePopupBlocked=computed(()=>!weldScope.value||collapseOpen.value||deleteLoopBusy.value||weldDialog.value||regionPending.value||
  pendingFrame.value!==null||insetActive.value||extrudeActive.value||slideVertexActive.value||duplicateElementsActive.value||
  duplicatePlacement.value||knifeScope.value||proportionalSession.value||meshContextOpen.value||modelingMenu.value||opSearchOpen.value||
  gridFillOpen.value||vertexBevelOpen.value||individualExtrudeOpen.value||individualInsetOpen.value||checkerOpen.value||
  shrinkFattenOpen.value||bisectOpen.value||sphereOpen.value||extrudeNormalsOpen.value||splitNonplanarOpen.value||
  deleteLooseOpen.value||degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value||
  pointerAddRequest.value||viewPieRequest.value||cursorDialog.value||snapDialog.value||deleteDialog.value||dissolveDialog.value)
function cancelMergeMenu(intent){
  if(mergeMenuRequest.value===intent)mergeMenuRequest.value=null
}
watch([weldScope,mergePopupBlocked,collapseMenuAvailable],([scope,blocked])=>{
  const intent=mergeMenuRequest.value
  if(intent&&(blocked||!sameMergeScope(intent.scope,scope)||intent.allowed.join(',')!==mergePointerAllowed(scope).join(','))){
    mergeMenuRequest.value=null;mergeMenu.value?.close({restoreFocus:false})
  }
},{flush:'sync'})
function openMergeMenu(e){
  const canvas=host.value?.querySelector('canvas'),scope=weldScope.value
  if(!scope||mergePopupBlocked.value||mergeMenuRequest.value||!mergeMenu.value||pointerMenuConflict('merge')||pointerAddModalPresent()||
     vp?.hasGrab()||vp?.isCircleSelecting?.()||vp?.isLassoSelecting?.()||!canOpenMergeMenu(e,canvas))return false
  const intent=Object.freeze({scope,allowed:mergePointerAllowed(scope)})
  if(!mergeMenu.value.openAt({viewport:canvas,clientX:snapPointer?.x,clientY:snapPointer?.y,request:intent,
    allowed:intent.allowed,collapseEnabled:intent.allowed.includes('COLLAPSE')}))return false
  mergeMenuRequest.value=intent
  return true
}
async function acceptMergeMenu(kind,intent){
  if(!intent||mergeMenuRequest.value!==intent)return false
  // The menu's role=menu DOM node is removed before checking other popups.
  await nextTick()
  if(mergeMenuRequest.value!==intent)return false
  mergeMenuRequest.value=null
  if(mergePopupBlocked.value||!sameMergeScope(intent.scope,weldScope.value)||
     !intent.allowed.includes(kind)||!mergePointerAllowed(weldScope.value).includes(kind)||pointerMenuConflict('merge')||pointerAddModalPresent()||
     vp?.hasGrab()||vp?.isCircleSelecting?.()||vp?.isLassoSelecting?.())return false
  return kind==='COLLAPSE'?openCollapse():openWeld(true,kind)
}

// X/Delete opens the native-shaped menu without selecting/converting elements.
const deleteMenu=ref(null),deleteMenuRequest=shallowRef(null)
const deleteMenuAllowed=computed(()=>deleteAllowed(deleteScope.value,{dissolveVertices:canDissolveVertices.value,
  dissolveEdges:canBevel.value,limitedDissolve:canLimitedDissolve.value,edgeLoops:deleteLoopMenuAvailable.value}))
function cancelDeleteMenu(intent){if(deleteMenuRequest.value===intent)deleteMenuRequest.value=null}
watch([deleteScope,deleteMenuAllowed],([scope,allowed])=>{
  const intent=deleteMenuRequest.value
  if(intent&&(!sameDeleteScope(intent.scope,scope)||intent.allowed.join(',')!==allowed.join(','))){
    deleteMenuRequest.value=null;deleteMenu.value?.close({restoreFocus:false})
  }
},{flush:'sync'})
function deleteMenuModalPresent(){
  // Reuse the broad call-time mode fallback guard (includes unmounted Reka
  // dialogs/gestures), and check every peer pointer request, including view.
  return pointerMenuConflict('delete')||modePieModalPresent()||vp?.hasGrab()
}
function openDeleteMenu(e){
  const canvas=host.value?.querySelector('canvas'),scope=deleteScope.value
  if(!canOpenDeleteMenu(e,canvas)||deleteMenuRequest.value||deleteMenuModalPresent())return false
  // Object-mode X/Delete is a different Blender operator, not mesh.delete.
  if(display.value==='object'){
    if(busy.value||previewing.value)return false
    if(state.value?.objectDeleteEnabled===true){
      if(!openObjectDelete())status.value='请选择可删除的单个本地网格；未修改项目'
    }else status.value='物体删除已停用或当前后端不支持；未修改项目'
    return true
  }
  if(!scope||!deleteMenuAllowed.value.length||!deleteMenu.value)return false
  const intent=Object.freeze({scope,allowed:[...deleteMenuAllowed.value]})
  if(!deleteMenu.value.openAt({viewport:canvas,clientX:snapPointer?.x,clientY:snapPointer?.y,request:intent,allowed:intent.allowed}))return false
  deleteMenuRequest.value=intent
  return true
}
async function acceptDeleteMenu(kind,intent){
  if(!intent||deleteMenuRequest.value!==intent)return false
  // The menu's role=menu DOM node needs to be removed before the modal check.
  await nextTick()
  if(deleteMenuRequest.value!==intent)return false
  deleteMenuRequest.value=null
  if(deleteMenuModalPresent()||!sameDeleteScope(intent.scope,deleteScope.value)||
     !intent.allowed.includes(kind)||!deleteMenuAllowed.value.includes(kind))return false
  if(kind==='dissolve-vertices')return openDissolveVertices()
  if(kind==='dissolve-edges')return openDissolve()
  if(kind==='limited-dissolve')return openLimitedDissolve()
  if(kind==='edge-loops')return openDeleteLoop()
  return openDeletePreview(kind)
}

// Shift+G is contextual Select Similar; existing Web selectors are read-only.
// The current selection is not transformed or recomputed until choosing a row.
const similarMenu=ref(null),similarMenuRequest=shallowRef(null)
const similarScope=computed(()=>captureDeleteScope({enabled:canTopologyPreview.value&&!mesh.value?.objectHidden,
  mesh:mesh.value,object:name.value,revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,
  workspace:workspace.value,localTarget:localTarget.value,objectSelection:objectSelection.value,mode:mode.value,ids:sel.value}))
const similarMenuAllowed=computed(()=>similarAllowed(similarScope.value,{edgeMetric:canSelectEdgeLength.value,
  edgeFaceCount:canSelectEdgeFaceCount.value,faceMetric:canSelectArea.value,faceMaterial:canSelectMaterial.value}))
function cancelSimilarMenu(intent){if(similarMenuRequest.value===intent)similarMenuRequest.value=null}
watch([similarScope,similarMenuAllowed],([scope,allowed])=>{
  const intent=similarMenuRequest.value
  if(intent&&(!sameDeleteScope(intent.scope,scope)||intent.allowed.join(',')!==allowed.join(','))){
    similarMenuRequest.value=null;similarMenu.value?.close({restoreFocus:false})
  }
},{flush:'sync'})
function similarMenuModalPresent(){
  return pointerMenuConflict('similar')||modePieModalPresent()||vp?.hasGrab()
}
function openSimilarMenu(e){
  const canvas=host.value?.querySelector('canvas'),scope=similarScope.value
  if(!scope||!canOpenSimilarMenu(e,canvas)||similarMenuRequest.value||similarMenuModalPresent()||!similarMenu.value)return false
  const intent=Object.freeze({scope,allowed:[...similarMenuAllowed.value]})
  if(!similarMenu.value.openAt({viewport:canvas,clientX:snapPointer?.x,clientY:snapPointer?.y,
    request:intent,mode:scope.mode,allowed:intent.allowed}))return false
  similarMenuRequest.value=intent
  return true
}
async function acceptSimilarMenu(kind,intent){
  if(!intent||similarMenuRequest.value!==intent)return false
  await nextTick()
  if(similarMenuRequest.value!==intent)return false
  similarMenuRequest.value=null
  if(similarMenuModalPresent()||!sameDeleteScope(intent.scope,similarScope.value)||
     !intent.allowed.includes(kind)||!similarMenuAllowed.value.includes(kind))return false
  if(kind==='EDGE_LENGTH')return openSimilarEdgeLength()
  if(kind==='EDGE_DIR')return openSimilarEdgeDirection()
  if(kind==='EDGE_FACES')return openSimilarEdgeFaceCount()
  if(kind==='FACE_MATERIAL')return selectBySimilarMaterial()
  if(kind==='FACE_AREA')return openSimilarFaceMetric('AREA')
  if(kind==='FACE_PERIMETER')return openSimilarFaceMetric('PERIMETER')
  if(kind==='FACE_NORMAL')return openSimilarFaceMetric('NORMAL')
  return false
}

watch([shortestPathEligible,vertexGroupDocumentEpoch,meshContextOpen,modelingMenu,opSearchOpen],()=>{
  shortestPathEpoch++
},{flush:'sync'})
onUnmounted(()=>{shortestPathEpoch++})

function knifeLiveState(){
  const contextBlock=knifeContextBlock(state.value,name.value,operandWire.value)
  return {object:name.value,epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,mesh:mesh.value,contextBlock,
    enabled:!contextBlock&&writable.value&&display.value==='edit'&&(tool.value==='select'||tool.value==='knife')&&
      !modelLocked.value&&!mesh.value?.objectHidden&&shading.value==='SOLID'&&!xray.value&&
      !previewing.value&&!inCamera.value&&!localTarget.value&&pendingFrame.value===null&&!vp?.hasGrab()&&
      !insetActive.value&&!extrudeActive.value&&!slideVertexActive.value&&!duplicatePlacement.value&&
      !duplicateElementsActive.value&&!numericTransform.value&&!meshContextOpen.value&&!opSearchOpen.value&&
      !regionPending.value}
}
const knifeCanStart=computed(()=>!!captureKnifeScope(knifeLiveState())&&!knifeScope.value&&tool.value==='select')
function knifeModalPresent(){
  return individualInsetOpen.value||checkerOpen.value||shrinkFattenOpen.value||bisectOpen.value||sphereOpen.value||extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value||!!globalThis.document?.querySelector('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]')
}
function startKnife(){
  if(!vp||knifeScope.value||tool.value!=='select'||knifeModalPresent())return
  const live=knifeLiveState(),captured=captureKnifeScope(live)
  if(!captured){
    status.value=live.mesh?.knifeBlock||live.contextBlock||'单面切割需在可写原始网格的编辑模式和实心视口启动；关闭 X-Ray。'
    return
  }
  const reason=vp.beginKnife()
  if(reason){status.value=reason;return}
  tool.value='knife';knifeScope.value=captured
  host.value?.querySelector('canvas')?.focus({preventScroll:true})
}
function stopKnife(reason='已取消 Knife 切割，未写入存档。'){
  if(!knifeScope.value)return
  knifeScope.value=null;vp?.clearKnife()
  if(tool.value==='knife')tool.value='select'
  status.value=reason
}
function knifeOutside(event){
  if(knifeScope.value&&event.target!==host.value?.querySelector('canvas'))stopKnife()
}
function knifeBlur(){if(knifeScope.value)stopKnife()}
async function writeKnife(payload){
  const scope=knifeScope.value
  const request=!knifeModalPresent()&&(Array.isArray(payload?.faces)
    ?(payload.points?.length>2?knifeFoldedCommand(scope,knifeLiveState(),payload):knifePathCommand(scope,knifeLiveState(),payload))
    :knifeCommand(scope,knifeLiveState(),payload))
  stopKnife(request?'正在写入原生切边…':'原始网格或编辑状态已变化，未写入切边。')
  if(request)await edit(request.op,request.data,request.object,scope)
}

function keyboard(e){
  if(stockAngleOwner.value){
    if(e.code==='Escape'&&!e.defaultPrevented&&!e.isComposing&&e.keyCode!==229){e.preventDefault();interruptStockAngle()}
    return
  }
  if(autoSmoothOwner.value){
    if(e.code==='Escape'&&!e.defaultPrevented&&!e.isComposing&&e.keyCode!==229){e.preventDefault();interruptAutoSmooth()}
    return
  }
  if(geometryOriginOwner.value){
    if(e.code==='Escape'&&!e.defaultPrevented&&!e.isComposing&&e.keyCode!==229){e.preventDefault();interruptGeometryOrigin()}
    return
  }
  if(originToGeometryOwner.value){
    if(e.code==='Escape'&&!e.defaultPrevented&&!e.isComposing&&e.keyCode!==229){e.preventDefault();interruptOriginToGeometry()}
    return
  }
  if(originToSurfaceOwner.value){
    if(e.code==='Escape'&&!e.defaultPrevented&&!e.isComposing&&e.keyCode!==229){e.preventDefault();interruptOriginToSurface()}
    return
  }
  if(originToVolumeOwner.value){
    if(e.code==='Escape'&&!e.defaultPrevented&&!e.isComposing&&e.keyCode!==229){e.preventDefault();interruptOriginToVolume()}
    return
  }
  if(collapseOpen.value||deleteLoopBusy.value||wirePreviewOwner.value)return
  if(objectKeepOffsetOwner.value){
    if(e.code==='Escape'&&!e.defaultPrevented&&!e.isComposing&&e.keyCode!==229&&
      objectKeepOffsetOwner.value.stage==='preflight'){e.preventDefault();interruptKeepOffset()}
    return
  }
  if(objectIndividualSnapOwner.value){
    if(e.code==='Escape'&&!e.defaultPrevented&&!e.isComposing&&e.keyCode!==229&&
      objectIndividualSnapOwner.value.stage==='preflight'){e.preventDefault();interruptIndividualSnap()}
    return
  }
  if(objectActiveSnapOwner.value){
    if(e.code==='Escape'&&!e.defaultPrevented&&!e.isComposing&&e.keyCode!==229&&
      objectActiveSnapOwner.value.stage==='preflight'){e.preventDefault();interruptActiveSnap()}
    return
  }
  if(e.defaultPrevented||e.isComposing||e.keyCode===229||objectDeleteOpen.value||pointerAddMenu.value?.isOpen()||viewPieRequest.value||pivotPieRequest.value||mergeMenuRequest.value||deleteMenuRequest.value||similarMenuRequest.value||edgeMenuRequest.value||faceMenuRequest.value||vertexMenuRequest.value||objectContextRequest.value)return
  const keyContext=getKeyboardContext(e)
  if(keyContext.region==='uv-plane')return
  if(['text','control','popup'].includes(keyContext.focus))return
  if(globalThis.document?.querySelector('.native-object-snap-pie[data-state="open"]'))return
  if(outsetOpen.value||globalThis.document?.querySelector('.outset-dialog[data-state="open"]'))return
  if(degenerateDissolveOpen.value||globalThis.document?.querySelector('.degenerate-dissolve-dialog[data-state="open"]'))return
  // These edit shortcuts belong to the focused main 3D canvas, not to every
  // canvas or the window. Apply before modal routing so another region's number
  // keystrokes cannot leak into a staged transform either.
  // Camera keypad and Local View belong to the same focused region.
  if(['KeyF','KeyG','Digit1','Digit2','Digit3','Tab'].includes(e.code)||
      /^(?:Numpad[0-9]|NumpadDecimal|NumpadDivide)$/.test(e.code)){
    const canvas=host.value?.querySelector('canvas')
    if(!canvas||e.target!==canvas||canvas.ownerDocument?.activeElement!==canvas||
        globalThis.document?.querySelector('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]'))return
  }
  // A freshly mounted Reka dialog owns keyboard input even before focus moves.
  if(shrinkFattenOpen.value||globalThis.document?.querySelector('.shrink-fatten-dialog[data-state="open"]'))return
  if(vp?.isLassoSelecting()||tool.value==='lasso'){
    if(e.target===host.value?.querySelector('canvas')){
      if(e.code==='Escape'){e.preventDefault();cancelLassoTool()}
      else if(e.code==='Tab')cancelLassoTool()
      else e.preventDefault()
    }
    return
  }
  if(vp?.isCircleSelecting()){if(e.target.matches('canvas')){e.preventDefault();vp.circleSelectKey(e)}return}
  if(proportionalSession.value){
    if(proportionalSession.value.phase!=='COMMITTING'&&!vp?.checkProportionalViewGuard()){if(e.target.matches('canvas'))e.preventDefault();return}
    if(e.code==='Escape'){e.preventDefault();proportionalController.cancel('escape');return}
    if(e.code==='PageUp'||e.code==='PageDown'){e.preventDefault();changeProportionalRadius(nextProportionalRadius(proportionalRadius.value,e.code==='PageUp'?1:-1));return}
    if(proportionalSession.value.phase==='READY'&&vp?.grabKey(e)){e.preventDefault();return}
    if(e.code==='Enter'||e.code==='NumpadEnter'||e.target.matches('canvas'))e.preventDefault()
    return
  }
  if(knifeScope.value){
    if(e.code==='Tab'){stopKnife();return}
    if(!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&e.target===host.value?.querySelector('canvas')){
      if(e.code==='Escape'){e.preventDefault();stopKnife();return}
      if(e.code==='Enter'||e.code==='NumpadEnter'){e.preventDefault();if(!e.repeat)vp?.confirmKnife();return}
    }
    return
  }
  if(areaDialog.value||edgeLengthDialog.value||edgeDirectionDialog.value||edgeFaceCountDialog.value||modelingMenu.value||meshContextOpen.value||dimensionDialog.value||itemCenterDialog.value||bySidesDialog.value||uvUnwrapOpen.value||uvCreateOpen.value||uvActivateOpen.value||uvPackOpen.value||uvAverageOpen.value||uvRenameOpen.value||uvPinOpen.value||uvResetOpen.value||materialCreateOpen.value||materialColorOpen.value||materialAttachOpen.value||materialCreateBindOpen.value||materialBindOpen.value||materialRemoveOpen.value||materialRenameOpen.value||materialLinkModeOpen.value)return
  if(duplicatePlacement.value){e.preventDefault();duplicatePlacementKey(e);return}
  if(extrudeGesture.value){e.preventDefault();extrudeKey(e);return}
  if(insetGesture.value){e.preventDefault();insetKey(e);return}
  if(slideVertexGesture.value){
    e.preventDefault()
    if(e.code==='Escape')cancelVertexSlide()
    if((e.code==='Enter'||e.code==='NumpadEnter')&&!e.repeat)applySlideVertex()
    return
  }
  if(bisectOpen.value||stackPairOpen.value||namedBlendOpen.value||opSearchOpen.value||viewSaveOpen.value||slideVertexOpen.value||separateDialog.value||joinDialog.value||duplicateDialog.value||renameDialog.value||applyTransformDialog.value||originDialog.value||singleUserDialog.value||normalsDialog.value||splitDialog.value||bridgeDialog.value||fillDialog.value||gridFillOpen.value||vertexBevelOpen.value||individualExtrudeOpen.value||individualInsetOpen.value||checkerOpen.value||shrinkFattenOpen.value||triangulateDialog.value||triPairDialog.value||bakeBooleanDialog.value||bakeMirrorDialog.value||extrudeDialog.value||duplicateElementsDialog.value||shadeMenu.value||solidColorOpen.value||sphereOpen.value||extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value)return
  if(e.code==='F3'&&!e.shiftKey&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&
      !e.target.closest('input,select,textarea,[role="dialog"]')&&openOperatorSearch()){
    e.preventDefault();return
  }
  if(edgeCreaseOpen.value||dissolveVerticesOpen.value||symmetrizeOpen.value||limitedDissolveOpen.value||sharpDialog.value||mirrorDialog.value||snapDialog.value||insetDialog.value||cursorDialog.value||weldDialog.value||dissolveDialog.value||deleteDialog.value||boolPreviewDialog.value)return
  if(numericTransform.value&&!e.target.closest('input,select,textarea,[role="menu"],[role="dialog"]')){if(numericTransformKey(e))e.preventDefault();return}
  const keypadPan=e.target.matches('canvas')&&e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey&&
    ['Numpad2','Numpad4','Numpad6','Numpad8'].includes(e.code)
  const keypadRoll=e.target.matches('canvas')&&e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&
    ['Numpad4','Numpad6'].includes(e.code)
  if(e.repeat&&e.target.matches('canvas')&&['KeyS','KeyO'].includes(e.code)&&e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();return}
  // Activated native selection consumes recognized repeats without another stock request.
  if(e.repeat&&nativeSelectKeyboardRoute(e))return
  if(e.target.closest('input,select,textarea,[role="menu"],[role="dialog"]')||e.repeat&&!(keypadPan||keypadRoll))return
  if(e.code==='KeyK'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&
    e.target===host.value?.querySelector('canvas')&&display.value==='edit'&&mesh.value?.knifeBlock!==undefined){
    e.preventDefault();startKnife();return
  }
  const k=e.key.toLowerCase()
  const wantsOpen=e.target.matches('canvas')&&blendOpenKey(e)
  if(wantsOpen){
    e.preventDefault()
    if(!online.value||busy.value||previewing.value||inCamera.value||vp?.hasGrab()||tool.value==='loop'||tool.value==='box'){
      status.value='请先结束当前操作并回到存档帧，再打开 .blend'
      return
    }
    filePicker.value?.click()
    return
  }
  const nativeFileKey=e.target.matches('canvas')?blendSaveKey(e):null
  if(nativeFileKey){
    e.preventDefault()
    if(!online.value||busy.value||previewing.value||inCamera.value||vp?.hasGrab()||tool.value==='loop'||tool.value==='box'){
      status.value='请先结束当前操作并回到存档帧，再下载 .blend'
      return
    }
    if(nativeFileKey==='named')openNamedBlend()
    else downloadBlend()
    return
  }
  if(tool.value==='loop'&&e.target.matches('canvas')){
    // A second Ctrl+R is owned by the existing cut, not the browser.
    if(routeShortcut(e,{...keyContext,modal:'loop'},loopOwnedKeys).preventDefault){e.preventDefault();return}
    // Keep the whole gesture modal: unrelated edit/workspace shortcuts must
    // never replace a live cut or cause an unrelated native write.
    if(!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey){
      if(e.code==='Escape'){e.preventDefault();cancelCut();return}
      if(vp?.loopSlideNumberKey(e)){e.preventDefault();return}
      if(e.code==='Enter'||e.code==='NumpadEnter'){
        e.preventDefault()
        if(!vp?.confirmLoop())status.value='先悬停在可环切的四边面起始边，未写入存档'
        return
      }
      const amount={PageUp:1,PageDown:-1,NumpadAdd:1,NumpadSubtract:-1}[e.code]
      if(amount&&vp?.changeLoopCuts(amount)){e.preventDefault();return}
      if(/^[1-4]$/.test(k)&&vp?.changeLoopCuts(Number(k),true)){e.preventDefault();return}
    }
    // Leave browser focus and reserved shortcuts alone, but don't run
    // further Blender Link shortcut dispatch while the ring is staged.
    return
  }
  if(vp?.grabKey(e)){e.preventDefault();return}
  if(e.code==='Period'){
    if(openPivotPie(e))e.preventDefault()
    return
  }
  if(e.code==='Backquote'){
    if(openViewPie(e))e.preventDefault()
    return
  }
  if(e.code==='Space'&&e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey&&
      e.target.matches('canvas')&&toggleMaxViewport()){
    e.preventDefault();return
  }
  if(e.code==='Home'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.target.matches('canvas')&&frameAllMeshes()){e.preventDefault();return}
  if(e.code==='NumpadDivide'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.target.matches('canvas')&&toggleLocalView()){e.preventDefault();return}
  if(e.code==='Numpad0'&&!e.altKey&&!e.metaKey&&!e.ctrlKey){e.preventDefault();toggleSceneCamera();return}
  if(inCamera.value&&e.code==='Escape'){e.preventDefault();leaveSceneCamera();return}
  if(inCamera.value&&!(e.code.startsWith('Numpad')&&!['Numpad2','Numpad4','Numpad6','Numpad8','NumpadDecimal'].includes(e.code)))return
  if(keypadPan||keypadRoll){
    if(!previewing.value&&!busy.value&&tool.value!=='box'&&
       (keypadPan?vp?.stepPan(e.code):vp?.stepRoll(e.code)))e.preventDefault()
    return
  }

  if(e.code==='KeyB'&&e.ctrlKey&&e.shiftKey&&!e.altKey&&!e.metaKey&&e.target===host.value?.querySelector('canvas')&&display.value==='edit'&&mode.value==='v'){
    e.preventDefault()
    if(!openVertexBevel())status.value=vertexBevelEligible.value.reason??'当前无法开始顶点倒角'
    return
  }
  if(k==='b'&&e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&e.target.matches('canvas')&&openInset(e.target,true,'bevel_edge')){e.preventDefault();return}
  if(e.code==='KeyE'&&e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey){
    if(openEdgeMenu(e))e.preventDefault()
    return
  }
  if(e.code==='KeyF'&&e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey){
    if(openFaceMenu(e))e.preventDefault()
    return
  }
  if(e.code==='KeyV'&&e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey){
    if(openVertexMenu(e))e.preventDefault()
    return
  }
  if(e.code==='KeyG'&&e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
    if(openSimilarMenu(e))e.preventDefault()
    return
  }
  if(['KeyX','Delete'].includes(e.code)&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey){
    if(openDeleteMenu(e))e.preventDefault()
    return
  }
  if((e.code==='NumpadAdd'||e.code==='NumpadSubtract')&&e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey&&
     e.target.matches('canvas')&&display.value==='edit'){
    e.preventDefault()
    selectRegion(e.code==='NumpadAdd'?'MORE':'LESS')
    return
  }
  if(e.code==='KeyL'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
    if(selectHoveredLinked(e))e.preventDefault()
    return
  }
  if(k==='l'&&e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey&&e.target.matches('canvas')&&selectLinkedMesh()){
    e.preventDefault();return
  }
  if(k==='h'&&display.value==='object'&&e.shiftKey&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&e.target.matches('canvas')&&hideUnselectedObjects()){e.preventDefault();return}
  if(k==='h'&&display.value==='object'&&e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.target.matches('canvas')&&revealHiddenObjects()){e.preventDefault();return}
  if(k==='h'&&display.value==='object'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&e.target.matches('canvas')&&hideSelectedObjects()){e.preventDefault();return}
  if(k==='h'&&!e.ctrlKey&&!e.metaKey&&!(e.altKey&&e.shiftKey)&&e.target.matches('canvas')&&
     meshVisibility(e.altKey?'REVEAL':e.shiftKey?'ISOLATE':'HIDE')){e.preventDefault();return}
  if(e.code==='KeyE'&&e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.target===host.value?.querySelector('canvas')&&display.value==='edit'&&mode.value==='f'){
    const rect=e.target.getBoundingClientRect()
    if(openMeshContext([snapPointer?snapPointer.x-rect.left:rect.width/2,snapPointer?snapPointer.y-rect.top:rect.height/2],true)){e.preventDefault();return}
  }
  if((k==='n'||k==='t')&&!e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.target.matches('canvas')&&
     toggleViewportRegion(k==='n'?'sidebar':'toolbar')){e.preventDefault();return}
  if(e.code==='KeyN'&&e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.target.matches('canvas')&&openRecalcNormals()){e.preventDefault();return}
  if(k==='f2'&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey&&e.target.matches('canvas')&&openRename()){e.preventDefault();return}
  if(e.code==='KeyD'&&e.altKey&&!e.ctrlKey&&!e.shiftKey&&!e.metaKey&&e.target.matches('canvas')&&openDuplicate(true,true)){e.preventDefault();return}
  if(k==='j'&&e.altKey&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&e.target.matches('canvas')&&openJoinTriPair()){e.preventDefault();return}
  if(k==='t'&&e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey&&e.target.matches('canvas')&&openTriangulateFaces()){e.preventDefault();return}
  if(k==='y'&&!e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.target.matches('canvas')&&openSplitFaces()){e.preventDefault();return}
  if(k==='d'&&e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.target.matches('canvas')&&(display.value==='edit'?openDuplicateElements(true):openDuplicate(false,true))){e.preventDefault();return}
  if(e.code==='KeyA'&&e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey&&e.target.matches('canvas')&&openApplyTransform()){e.preventDefault();return}
  if(k==='j'&&e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey&&e.target.matches('canvas')&&openJoin()){e.preventDefault();return}
  if(k==='p'&&!e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.target.matches('canvas')&&openSeparate()){e.preventDefault();return}
  if(k==='v'&&e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.target.matches('canvas')&&openSlideVertex(true)){e.preventDefault();return}
  if(e.code==='KeyM'){
    if(openMergeMenu(e))e.preventDefault()
    return
  }
  if(k==='i'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&e.target.matches('canvas')&&openInset(e.target,true)){e.preventDefault();return}
  if(e.code==='KeyS'&&e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&
      e.target===host.value?.querySelector('canvas')&&display.value==='edit'&&mesh.value?.shrinkFattenBlock!==undefined){
    e.preventDefault()
    if(!openShrinkFatten())status.value=shrinkFattenEligible.value.reason??'请先结束当前操作'
    return
  }
  if(e.shiftKey&&k==='s'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.target.matches('canvas')){
    const nativeSnap=routeNativeObjectSnapShortcut(e)
    if(nativeSnap!==null){if(nativeSnap)e.preventDefault();return}
  }
  if(e.shiftKey&&k==='s'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.target.matches('canvas')&&openSnap()){e.preventDefault();return}
  if((k==='r'||k==='s')&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&e.target.matches('canvas')&&startNumericTransform(k==='r'?'rotate':'scale')){e.preventDefault();return}
  if(e.code==='F9'&&sharpAdjustment.value){e.preventDefault();showSharpAdjustment();return}
  if(e.code==='F9'&&mirrorAdjustment.value){e.preventDefault();showMirrorAdjustment();return}
  if(e.code==='F9'&&state.value?.lastAdd){e.preventDefault();configureLastAdd();return}
  if(e.shiftKey&&k==='a'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
    if(openPointerAdd(e))e.preventDefault()
    return
  }
  if(e.code==='KeyO'&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.target.matches('canvas')&&display.value==='edit'){
    e.preventDefault()
    if(e.altKey){if(!busy.value&&!vp?.hasGrab())proportionalConnected.value=!proportionalConnected.value}
    else toggleProportional()
    return
  }
  if(e.code==='KeyG'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&display.value==='edit'&&
      writable.value&&!modelLocked.value&&!mesh.value?.objectHidden&&tool.value!=='loop'&&tool.value!=='box'){
    if(startProportionalGrab()||vp?.beginGrab()){e.preventDefault();return}
  }
  if(e.code==='Numpad9'&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey&&e.target.matches('canvas')){
    if(!inCamera.value&&!previewing.value&&!busy.value&&tool.value!=='box'&&vp?.stepOpposite())e.preventDefault()
    return
  }
  if(e.code.startsWith('Numpad')&&!e.altKey&&!e.metaKey){
    const preset={Numpad1:e.ctrlKey?'back':'front',Numpad3:e.ctrlKey?'left':'side',Numpad7:e.ctrlKey?'bottom':'top'}
    if(preset[e.code]){
      if(e.shiftKey){
        if(!e.target.matches('canvas'))return
        e.preventDefault()
        if(previewing.value||inCamera.value||busy.value||tool.value==='box'||tool.value==='loop')return
        if(display.value!=='object'||!objectPicked.value||!vp?.alignActiveView(preset[e.code])){
          status.value='局部轴对齐需要物体模式下单选普通网格（无反射或剪切）';return
        }
        status.value='已对齐 '+name.value+' 局部轴 · 未写入存档'
        return
      }
      e.preventDefault();setCam(preset[e.code]);return
    }
    if(e.code==='Numpad5'){e.preventDefault();toggleProjection();return}
    if(e.code==='NumpadDecimal'){e.preventDefault();frameSelectedMeshes();return}
    if(['Numpad2','Numpad4','Numpad6','Numpad8'].includes(e.code)&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();vp?.stepOrbit(e.code);return}
  }
  if(e.code==='Tab'){
    if(e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey){
      if(openModePie(e))e.preventDefault()
      return
    }
    if(!e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!busy.value&&!previewing.value&&
        tool.value!=='box'&&(display.value==='edit'||objectPicked.value)){
      e.preventDefault();setDisplay(display.value==='edit'?'object':'edit')
    }
    return
  }
  if(k==='z'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.target.matches('canvas')&&openShadeMenu(e.target)){e.preventDefault();return}
  if(e.altKey&&k==='z'&&e.target.matches('canvas')){e.preventDefault();xray.value=!xray.value;return}
  if(e.code==='KeyC'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&e.target.matches('canvas')&&display.value==='edit'){e.preventDefault();if(!startCircleSelect())status.value='刷选 C 仅支持普通单网格编辑、实心视图、无修改器';return}
  if(k==='b'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.target.matches('canvas')){e.preventDefault();boxTool();return}
  if(e.code==='KeyR'&&e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey&&
      e.target===host.value?.querySelector('canvas')&&e.target.ownerDocument?.activeElement===e.target){
    // Do not reload the web app from its viewport, but never auto-enter edit mode.
    e.preventDefault()
    if(!quickCut())status.value='环切需要可写的编辑模式网格'
    return
  }
  if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();edit(e.shiftKey?'redo':'undo');return}
  // Explicit UI30 native Object mode owns only A / Alt+A / Ctrl+I.
  // If qualified scope is unavailable, consume the focused native stroke
  // without invoking the distinct legacy local selection helper.
  if(nativeSelectKeyboardRoute(e))return
  if(e.ctrlKey&&!e.altKey&&!e.shiftKey&&!e.metaKey&&e.code==='KeyI'&&e.target.matches('canvas')&&(display.value==='edit'?invertCurrentMeshSelection():invertCurrentObjectSelection())){e.preventDefault();return}
  if(e.code==='KeyA'&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&e.target.matches('canvas')&&(e.altKey?deselectAll():selectAll())){e.preventDefault();return}
  if(e.code==='KeyS'&&e.shiftKey&&e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.repeat&&e.target.matches('canvas')&&display.value==='edit'){
    e.preventDefault();if(!openSphere())status.value='球形化需要选中完整可写凸形。';return
  }
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(['Digit1','Digit2','Digit3'].includes(e.code)){
    // Multi-domain/expand selection is not yet supported: never silently
    // translate a modified stroke into a different single-domain selection.
    if(!e.shiftKey&&display.value==='edit'&&!busy.value&&!previewing.value&&objectPicked.value&&tool.value!=='box'){
      e.preventDefault();setMode(modes[Number(e.code.at(-1))-1][0])
    }
    return
  }
  if(e.code==='KeyE'&&mode.value==='v'&&display.value==='edit'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&!e.repeat){
    const canvas=host.value?.querySelector('canvas')
    if(canvas&&e.target===canvas&&canvas.ownerDocument?.activeElement===canvas&&openExtrudeVertex())e.preventDefault()
    return
  }
  if(k==='e'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&e.target.matches('canvas')&&openExtrude(true)){e.preventDefault();return}
  if(k==='j'&&!e.shiftKey&&!e.repeat&&e.target.matches('canvas')&&runConnectVertexPath()){e.preventDefault();return}
  if(e.code==='KeyF'&&!e.shiftKey&&display.value==='edit'&&writable.value&&!modelLocked.value&&
      !mesh.value?.objectHidden&&tool.value!=='box'&&mode.value==='v'&&sel.value.length>=2){
    e.preventDefault();selectedOp('make');return
  }
  if(k==='escape'){if(tool.value==='loop')cancelCut();else if(tool.value==='box')cancelBox();else{sel.value=[];tool.value='select'}}
}
const materialCreateBindOpen=ref(false),materialCreateBindSession=shallowRef(null)
const materialCreateBindStale=ref(false),materialCreateBindPending=ref(false)
const materialCreateBindName=ref(''),materialCreateBindHex=ref(DEFAULT_MATERIAL_CREATE_HEX)
let materialCreateBindTrigger=null
function materialCreateBindLiveState(){
  return {info:objectPicked.value?mesh.value?.materialSlotInfo:null,createBindBlock:mesh.value?.materialSlotCreateBindBlock,
    object:name.value,epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,display:display.value,
    faceCount:mesh.value?.count?.[2],workspace:workspace.value,
    enabled:propTab.value==='material'&&writable.value&&!modelLocked.value&&!mesh.value?.objectHidden&&
      !localTarget.value&&!numericTransform.value&&!insetActive.value&&!extrudeActive.value&&!slideVertexActive.value&&
      !duplicatePlacement.value&&!duplicateElementsActive.value&&!regionPending.value&&!meshContextOpen.value&&
      !opSearchOpen.value&&!weldDialog.value&&!deleteDialog.value&&pendingFrame.value===null&&!vp?.hasGrab()&&
      materialPending.value===null&&!materialAssignPending.value&&!materialSlotFacesPending.value&&
      materialMovePending.value===null&&!materialLinkModePending.value&&!materialEmptyAddPending.value&&
      !materialAttachOpen.value&&!materialCreateOpen.value&&!materialBindOpen.value&&!materialBindPending.value&&
      !materialCreateBindPending.value&&!proportionalSession.value&&!knifeScope.value&&tool.value==='select',
    disabledReason:'当前对象不满足在活动空槽新建材质的条件。'}
}
const materialCreateBindEligible=computed(()=>materialCreateBindEligibility(materialCreateBindLiveState(),readMaterialSlots))
const materialCreateBindControls=computed(()=>{
  const block=mesh.value?.materialSlotCreateBindBlock
  return block===null||typeof block==='string'&&block.trim()?materialCreateBindEligible.value:null
})
function watchMaterialCreateBindScope(){
  watch(materialCreateBindEligible,eligible=>{
    if(materialCreateBindOpen.value&&!sameMaterialCreateBindScope(materialCreateBindSession.value,eligible.scope))
      materialCreateBindStale.value=true
  },{flush:'sync'})
}
function openMaterialCreateBind(gesture){
  if(materialCreateBindOpen.value||globalThis.document?.querySelector('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]'))return
  const eligible=materialCreateBindEligibility(materialCreateBindLiveState(),readMaterialSlots)
  if(!sameMaterialCreateBindScope(gesture?.scope,eligible.scope))return
  materialCreateBindTrigger=gesture.trigger
  materialCreateBindName.value='';materialCreateBindHex.value=DEFAULT_MATERIAL_CREATE_HEX
  materialCreateBindSession.value=eligible.scope;materialCreateBindStale.value=false;materialCreateBindOpen.value=true
}
function returnMaterialCreateBindFocus(event){
  event.preventDefault()
  const target=materialCreateBindTrigger?.isConnected&&!materialCreateBindTrigger.disabled?
    materialCreateBindTrigger:host.value?.querySelector('canvas')
  materialCreateBindTrigger=null
  target?.focus({preventScroll:true})
}
async function confirmMaterialCreateBind(captured){
  if(!materialCreateBindOpen.value||captured!==materialCreateBindSession.value)return
  const materialName=materialCreateBindName.value,hex=materialCreateBindHex.value
  const request=materialCreateBindCommand({scope:captured,name:materialName,hex},
    materialCreateBindLiveState(),readMaterialSlots,materialCreateBindStale.value)
  if(!request)return
  materialCreateBindOpen.value=false
  materialCreateBindPending.value=true
  try{
    if(await edit(request.op,request.data,request.object)&&captured.epoch===vertexGroupDocumentEpoch.value&&
      captured.object===name.value){
      if(matchesMaterialCreateBindReceipt(state.value,captured,materialName,hex,readMaterialSlots)){
        status.value='已新建 '+materialName+' 并填入材质槽 #'+captured.index+' · 未更改面索引'
      }else{
        err.value='已收到存档响应，但新建并绑定材质回执不一致。请核对活动槽，不要重复提交。'
        status.value='空槽新建材质结果需核验'
      }
    }
  }finally{materialCreateBindPending.value=false}
}

const materialBindOpen=ref(false),materialBindSession=shallowRef(null),materialBindStale=ref(false),materialBindPending=ref(false)
const materialBindQuery=ref(''),materialBindSelected=ref(null),materialBindCatalog=shallowRef(null)
const materialBindRequest=ref(0),materialBindLoading=ref(false),materialBindError=ref(null)
let materialBindTimer=null,materialBindAbort=null,materialBindTrigger=null
function materialBindLiveState(){
  return {info:objectPicked.value?mesh.value?.materialSlotInfo:null,bindBlock:mesh.value?.materialSlotBindBlock,
    object:name.value,epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,display:display.value,
    faceCount:mesh.value?.count?.[2],workspace:workspace.value,
    enabled:propTab.value==='material'&&writable.value&&!modelLocked.value&&!mesh.value?.objectHidden&&
      !localTarget.value&&!numericTransform.value&&!insetActive.value&&!extrudeActive.value&&!slideVertexActive.value&&
      !duplicatePlacement.value&&!duplicateElementsActive.value&&!regionPending.value&&!meshContextOpen.value&&
      !opSearchOpen.value&&!weldDialog.value&&!deleteDialog.value&&pendingFrame.value===null&&!vp?.hasGrab()&&
      materialPending.value===null&&!materialAssignPending.value&&!materialSlotFacesPending.value&&
      materialMovePending.value===null&&!materialLinkModePending.value&&!materialEmptyAddPending.value&&
      !materialBindPending.value&&tool.value==='select',
    disabledReason:'当前对象不满足绑定已有材质的条件。'}
}
const materialBindEligible=computed(()=>materialBindEligibility(materialBindLiveState(),readMaterialSlots))
const materialBindControls=computed(()=>{
  const block=mesh.value?.materialSlotBindBlock
  return block===null||typeof block==='string'&&block.trim()?materialBindEligible.value:null
})
function invalidateMaterialBindCatalog(){
  materialBindRequest.value++
  if(materialBindTimer!==null)clearTimeout(materialBindTimer)
  materialBindTimer=null
  materialBindAbort?.abort();materialBindAbort=null
  materialBindCatalog.value=null;materialBindSelected.value=null;materialBindLoading.value=false;materialBindError.value=null
}
function materialBindRequestCurrent(captured){
  if(!materialBindOpen.value||materialBindStale.value)return null
  const live=materialBindEligibility(materialBindLiveState(),readMaterialSlots).scope
  if(!sameMaterialBindScope(materialBindSession.value,live))return null
  const now=materialBindRequestContext(live,materialBindRequest.value,materialBindQuery.value)
  if(!now||now.request!==captured.request||now.q!==captured.q||now.index!==captured.index||
    now.object!==captured.object||now.revision!==captured.revision||now.epoch!==captured.epoch)return null
  return now
}
function scheduleMaterialBindCatalog(delay=180){
  invalidateMaterialBindCatalog()
  if(!materialBindOpen.value||materialBindStale.value)return
  const live=materialBindEligibility(materialBindLiveState(),readMaterialSlots).scope
  if(!sameMaterialBindScope(materialBindSession.value,live))return
  const captured=materialBindRequestContext(live,materialBindRequest.value,materialBindQuery.value)
  if(!captured)return
  materialBindLoading.value=true
  materialBindTimer=setTimeout(async()=>{
    materialBindTimer=null
    if(!materialBindRequestCurrent(captured)){
      if(materialBindRequest.value===captured.request)materialBindLoading.value=false
      return
    }
    const controller=new AbortController();materialBindAbort=controller
    try{
      const qp=new URLSearchParams({object:captured.object,revision:String(captured.revision),q:captured.q})
      const result=await api('/api/material-library-bind?'+qp,{headers:{'X-Modeler-Token':auth},
        signal:AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])})
      const now=materialBindRequestCurrent(captured)
      if(!now||controller.signal.aborted)return
      const checked=readMaterialBindCatalog(result,captured,now)
      materialBindCatalog.value=checked.catalog;materialBindError.value=checked.reason
    }catch(e){
      if(!materialBindRequestCurrent(captured)||controller.signal.aborted)return
      materialBindError.value=e.message
      if(e.code===409)materialBindStale.value=true
    }finally{
      if(materialBindAbort===controller){materialBindAbort=null;materialBindLoading.value=false}
    }
  },delay)
}
watch(materialBindEligible,eligible=>{
  if(materialBindOpen.value&&!materialBindStale.value&&!sameMaterialBindScope(materialBindSession.value,eligible.scope)){
    materialBindStale.value=true;invalidateMaterialBindCatalog()
  }
},{flush:'sync'})
watch(materialBindQuery,()=>{if(materialBindOpen.value)scheduleMaterialBindCatalog()},{flush:'sync'})
watch(materialBindOpen,open=>{if(!open)invalidateMaterialBindCatalog()},{flush:'sync'})
function openMaterialBind(gesture){
  if(materialBindOpen.value||globalThis.document?.querySelector('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]'))return
  const eligible=materialBindEligibility(materialBindLiveState(),readMaterialSlots)
  if(!sameMaterialBindScope(gesture?.scope,eligible.scope))return
  materialBindTrigger=gesture.trigger
  materialBindQuery.value='';materialBindSession.value=eligible.scope;materialBindStale.value=false;materialBindOpen.value=true
  scheduleMaterialBindCatalog(0)
}
function returnMaterialBindFocus(event){
  event.preventDefault()
  const target=materialBindTrigger?.isConnected&&!materialBindTrigger.disabled?
    materialBindTrigger:host.value?.querySelector('canvas')
  materialBindTrigger=null
  target?.focus({preventScroll:true})
}
async function confirmMaterialBind(captured){
  if(!materialBindOpen.value||materialBindLoading.value||captured!==materialBindSession.value)return
  const materialName=materialBindSelected.value
  const live={...materialBindLiveState(),catalogRequest:materialBindRequest.value,query:materialBindQuery.value}
  const request=materialBindCommand({scope:captured,name:materialName,catalog:materialBindCatalog.value},
    live,readMaterialSlots,materialBindStale.value)
  if(!request)return
  materialBindOpen.value=false
  materialBindPending.value=true
  try{
    if(await edit(request.op,request.data,request.object)&&captured.epoch===vertexGroupDocumentEpoch.value&&
      captured.object===name.value){
      if(matchesMaterialBindReceipt(state.value,captured,materialName,readMaterialSlots)){
        status.value='已绑定 '+materialName+' 到材质槽 #'+captured.index+' · 未更改面索引'
      }else{
        err.value='已收到存档响应，但绑定材质回执不一致。请核对活动槽，不要重复提交。'
        status.value='材质槽绑定结果需核验'
      }
    }
  }finally{materialBindPending.value=false}
}

const proportionalOn=ref(false),proportionalConnected=ref(false),proportionalRadius=ref(1)
function proportionalLive(){
  return {enabled:writable.value&&!modelLocked.value&&!localTarget.value&&!numericTransform.value&&!insetActive.value&&
    !extrudeActive.value&&!slideVertexActive.value&&!duplicateElementsActive.value&&!regionPending.value&&
    !knifeScope.value&&pendingFrame.value===null&&!meshContextOpen.value&&tool.value==='select',
    proportionalMoveBlock:mesh.value?.proportionalMoveBlock,display:display.value,mode:mode.value,
    epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,object:name.value,
    ids:[...sel.value],vertexCount:mesh.value?.vertices?.length,
    viewKey:[workspace.value,camera.value,projection.value,maxViewport.value].join(':')}
}
const proportionalAvailability=computed(()=>proportionalScope(proportionalLive()))
const proportionalReason=computed(()=>typeof mesh.value?.proportionalMoveBlock==='string'?mesh.value.proportionalMoveBlock:
  !proportionalAvailability.value?'比例 G 仅支持单个可写原始网格的顶点选择。':'Smooth 原生权重预览（近似几何），确认后由 Blender 真正移动。')
const proportionalController=createProportionalSession({getLive:proportionalLive,
  read:body=>api('/api/proportional-preview',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
    body:JSON.stringify(body),signal:AbortSignal.timeout(15000)}),
  onState:job=>{
    proportionalSession.value=job
    if(!job){vp?.clearProportionalViewGuard();return}
    if(job.phase!=='COMMITTING'&&!vp?.checkProportionalViewGuard()){proportionalController.cancel('viewport-changed');return}
    if(job.phase==='READY'){
      if(vp?.hasProportionalGrab())vp.setProportionalWeights(job.weights,job.settings.radius)
      else if(!vp?.beginGrab({weights:job.weights,radius:job.settings.radius})){
        proportionalController.cancel('视口已变化，未开始比例移动');return
      }
      status.value='比例 G · Smooth · 已取得原生权重，预览未写入'
    }else if(job.phase==='WAITING'){
      vp?.setProportionalWeights(null,job.settings.radius)
      status.value='读取 Blender 原生比例权重… · Esc 取消'
    }else if(job.phase==='ERROR'){
      vp?.setProportionalWeights(null,job.settings.radius)
      status.value=job.error+' · Esc取消'
    }
  },
  onCancel:reason=>{vp?.cancelProportionalGrab();status.value=reason==='scope-changed'?'场景或选择已变化，比例移动已取消':['viewport-changed','viewport-resize','camera-change'].includes(reason)?'视口已变化，比例移动已取消，未写入':'比例移动已取消，未写入'},
  commit:async ({object,revision,data})=>{
    if(state.value?.revision!==revision||name.value!==object)return false
    const ok=await edit('proportional_move',data,object)
    if(ok&&state.value?.revision===revision+1&&name.value===object){
      const movedCount=state.value?.proportionalMove?.movedCount
      if(!Number.isSafeInteger(movedCount)||movedCount<1||movedCount>mesh.value?.vertices?.length){
        err.value='已接收存档响应，但比例移动回执不一致，请核对项目，不要重试。'
        status.value='比例移动结果需核验'
      }
    }
    return ok
  },
})
watch(proportionalAvailability,()=>proportionalController.sync(),{flush:'sync'})
function toggleProportional(){
  if(proportionalSession.value||busy.value||display.value!=='edit'||vp?.hasGrab())return
  proportionalOn.value=!proportionalOn.value
  status.value=proportionalOn.value?'比例移动已启用 · Smooth · G':'比例移动已关闭 · 普通 G'
}
function changeProportionalRadius(next){
  if(!Number.isFinite(next)||next<.001||next>100)return false
  if(proportionalSession.value&&!proportionalController.radius(next))return false
  proportionalRadius.value=next;return true
}
function proportionalWheel(e){
  const step=proportionalWheelSteps(e)
  if(step)changeProportionalRadius(nextProportionalRadius(proportionalRadius.value,step))
}
function startProportionalGrab(){
  if(proportionalOn.value&&!proportionalSession.value&&(!vp?.beginProportionalViewGuard())){
    status.value='当前视口不能开始比例移动';return true
  }
  const result=proportionalController.start({on:proportionalOn.value,radius:proportionalRadius.value,
    connectedOnly:proportionalConnected.value,falloff:'SMOOTH'})
  if(result==='blocked'){vp?.clearProportionalViewGuard();status.value=proportionalReason.value+' · 可关闭 O 使用普通 G'}
  return result!=='plain'
}
function proportionalOutside(e){if(proportionalSession.value&&e.target!==host.value?.querySelector('canvas'))proportionalController.cancel('outside')}
function proportionalBlur(){proportionalController.cancel('blur')}
function proportionalWindowResize(){proportionalController.cancel('viewport-resize')}

function circleSelectionState(){
  if(!writable.value||modelLocked.value||display.value!=='edit'||!['v','e','f'].includes(mode.value)||
    !['select','circle'].includes(tool.value)||shading.value!=='SOLID'||inCamera.value||previewing.value||localTarget.value||
    numericTransform.value||insetActive.value||extrudeActive.value||duplicateElementsActive.value||slideVertexActive.value||
    regionPending.value||knifeScope.value||proportionalSession.value||gridFillOpen.value||vertexBevelOpen.value||individualExtrudeOpen.value||individualInsetOpen.value||checkerOpen.value||shrinkFattenOpen.value||bisectOpen.value||sphereOpen.value||extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value||meshContextOpen.value||opSearchOpen.value||
    mesh.value?.objectHidden||mesh.value?.modifierInfo?.length||vp?.hasGrab()||
    ![mesh.value?.vertices?.length,mesh.value?.edges?.length,mesh.value?.faces?.length].every(n=>Number.isSafeInteger(n)&&n<=8000)||
    !Number.isSafeInteger(mesh.value?.tri?.length)||mesh.value.tri.length>12000)return null
  return {epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,object:name.value,mode:mode.value,xray:xray.value}
}
function canCircleSelect(){return tool.value==='select'&&!!circleSelectionState()}
function startCircleSelect(){
  if(!canCircleSelect())return false
  tool.value='circle'
  if(!vp?.beginCircleSelect()){tool.value='select';status.value='当前网格或视角不能开始刷选 C';return false}
  status.value='刷选 C：左键加，Shift 左键或中键减，滚轮调半径，Esc/右键/Enter结束 · 未写入存档'
  return true
}
function acceptCircleSelection(result){
  if(tool.value!=='circle'||!circleSelectionState())return
  const count=mode.value==='v'?mesh.value.vertices.length:mode.value==='e'?mesh.value.edges.length:mesh.value.faces.length
  if(!Array.isArray(result?.selected)||!Array.isArray(result?.history)||new Set(result.selected).size!==result.selected.length||
    !result.selected.every(id=>Number.isSafeInteger(id)&&id>=0&&id<count))return
  const selected=new Set(result.selected),history=meshPickHistory.value.filter(id=>selected.has(id))
  if(history.length!==result.history.length||!history.every((id,i)=>id===result.history[i]))return
  sel.value=result.selected;meshPickHistory.value=history
  status.value='圈选 · 已选 '+sel.value.length+' '+labels[mode.value]+' · 未写入存档'
}
function finishCircleSelection(reason){
  if(tool.value==='circle')tool.value='select'
  status.value=(reason==='scope-changed'?'视口、对象或编辑状态已变化，刷选已结束':'刷选已结束')+' · 原选区保留 · 未写入存档'
}
function circleOutside(e){
  if(vp?.isCircleSelecting()&&e.target!==host.value?.querySelector('canvas'))vp.finishCircleSelect()
}
function circleBlur(){vp?.finishCircleSelect()}
watch([state,display,mode,tool,shading,xray,busy,localTarget,workspace,objectSelection,gridFillOpen,vertexBevelOpen,individualExtrudeOpen,individualInsetOpen,checkerOpen,shrinkFattenOpen,bisectOpen,sphereOpen,extrudeNormalsOpen,splitNonplanarOpen,deleteLooseOpen,degenerateDissolveOpen,solidifyFacesOpen,spinWireOpen,outsetOpen],()=>{vp?.checkCircleSelect()},{flush:'sync'})

onMounted(async()=>{
  try{vp=viewport(host.value,{select:choose,edgeSelect:chooseEdges,add,move:shift,object:openObject,cut:cutAt,cancelCut,cutCount:n=>{loopCount.value=n},grabPreview:(axis,d,space,unavailable)=>{status.value=unavailable?'局部轴不可用：对象矩阵存在剪切或不可逆 · Esc 取消':'移动'+(axis?' '+(space==='LOCAL'?'局部 ':'世界 ')+axis.toUpperCase():'')+' · '+d.map(v=>v.toFixed(3)).join(' / ')+' · Enter 确认，Esc 取消'},
    lassoScope:()=>!knifeModalPresent()?lassoSelectionState():null,
    lassoSelection:()=>({selected:sel.value,history:meshPickHistory.value}),
    lassoApply:acceptLassoSelection,lassoFinish:finishLassoSelection,
    circleScope:()=>tool.value==='circle'?circleSelectionState():null,circleSelection:()=>({selected:sel.value,history:meshPickHistory.value}),
    circleApply:acceptCircleSelection,circleFinish:finishCircleSelection,circleBudget:message=>{status.value=message},
    proportionalActive:()=>!!proportionalSession.value,
    proportionalReady:()=>proportionalSession.value?.phase==='READY',
    proportionalWheel,proportionalCancel:reason=>proportionalController.cancel(reason||'escape'),
    proportionalDelta:d=>proportionalController.move(d),proportionalCommit:()=>void proportionalController.confirm(),
    knifeFeedback:text=>{status.value=text},knifeCanceled:stopKnife,knifeCommit:writeKnife,contextMenu:openMeshContext,objectContextMenu:openObjectContext,placeCursor:placeCursorFromView,canPlaceCursor:()=>canPlaceCursor.value&&!cursorDialog.value&&!snapDialog.value&&!insetActive.value,linearPointer:(a,p,shift)=>duplicatePlacement.value?duplicatePlacementPointer(a,p,shift):extrudeGesture.value?extrudePointerEvent(a,p,shift):slideVertexGesture.value?slideVertexPointer(a,p):insetGesture.value?insetPointerEvent(a,p):linearPointer(a,p),linearActive:()=>!!numericTransform.value||!!insetGesture.value||!!slideVertexGesture.value||!!extrudeGesture.value||!!duplicatePlacement.value,linearWheel:insetWheel,grabCanceled:()=>{status.value='移动已取消或距离为零'},box:boxSelection,cancelBox,slide:slideCut,orbitStarted:(p,key='iso')=>{camera.value=key;projection.value=p},gizmo:a=>{gizmo.value=a}})}catch(e){err.value='无法启动 WebGL 2：'+e.message}
  try{await refresh();status.value='Blender 已连接'}catch(e){err.value=e.message}
  window.addEventListener('keydown',keyboard)
  window.addEventListener('blur',objectDeleteInterrupt);window.addEventListener('resize',objectDeleteInterrupt)
  window.addEventListener('blur',insetBlur)
  window.addEventListener('blur',loopBlur)
  window.addEventListener('blur',knifeBlur)
  window.addEventListener('blur',lassoBlur)
  window.addEventListener('resize',lassoBlur)
  window.addEventListener('pointerdown',lassoOutside,true)
  window.addEventListener('blur',circleBlur)
  window.addEventListener('pointerdown',circleOutside,true)
  window.addEventListener('blur',proportionalBlur)
  window.addEventListener('resize',proportionalWindowResize)
  window.addEventListener('pointerdown',proportionalOutside,true)
  window.addEventListener('pointerdown',knifeOutside,true)
  window.addEventListener('resize',cancelTopologyOnResize)
  window.addEventListener('resize',closeGridFill)
  window.addEventListener('blur',closeGridFill)
  window.addEventListener('resize',closeVertexBevel)
  window.addEventListener('blur',closeVertexBevel)
  window.addEventListener('resize',interruptShrinkFatten)
  window.addEventListener('blur',interruptShrinkFatten)
  window.addEventListener('resize',interruptBisect)
  window.addEventListener('blur',interruptBisect)
  window.addEventListener('resize',interruptSphere)
  window.addEventListener('blur',interruptSphere)
  window.addEventListener('resize',interruptExtrudeNormals)
  window.addEventListener('blur',interruptExtrudeNormals)
  window.addEventListener('resize',interruptSplitNonplanar)
  window.addEventListener('blur',interruptSplitNonplanar)
  window.addEventListener('resize',interruptDeleteLoose)
  window.addEventListener('blur',interruptDeleteLoose)
  window.addEventListener('resize',interruptDegenerateDissolve)
  window.addEventListener('blur',interruptDegenerateDissolve)
  window.addEventListener('resize',interruptSolidifyFaces)
  window.addEventListener('blur',interruptSolidifyFaces)
  window.addEventListener('resize',interruptSpinWire)
  window.addEventListener('blur',interruptSpinWire)
  window.addEventListener('resize',interruptOutset)
  window.addEventListener('blur',interruptOutset)
  window.addEventListener('resize',closeIndividualExtrude)
  window.addEventListener('blur',closeIndividualExtrude)
  window.addEventListener('resize',closeIndividualInset)
  window.addEventListener('blur',closeIndividualInset)
  window.addEventListener('resize',interruptCheckerSelection)
  window.addEventListener('blur',interruptCheckerSelection)
  window.addEventListener('pointerdown',insetOuterPointer,true)
  window.addEventListener('resize',dismissSnapOnResize)
  ticker=setInterval(async()=>{
    if(busy.value||document.hidden)return
    try{
      const r=await api('/api/version')
      if(!busy.value&&(!online.value||r.revision!==state.value?.revision)){
        busy.value=true
        try{await refresh();err.value='';status.value='已同步 Blender'}finally{busy.value=false}
      }
    }catch{online.value=false;status.value='连接中断，等待恢复'}
  },2200)
})
watch([mesh,()=>state.value?.revision,vertexGroupDocumentEpoch,workspace,display,mode,shading,xray,tool,
    previewing,inCamera,localTarget,busy,objectSelection,operandWire],()=>{
  if(knifeScope.value)stopKnife('编辑范围或视图已变化，单面切割已取消。')
},{flush:'sync'})
watchMaterialCreateBindScope()
watch(gridFillEligible,value=>{if(gridFillOpen.value&&!sameGridScope(gridFillSession.value,value.scope))closeGridFill()},{flush:'sync'})
watch(vertexBevelEligible,value=>{if(vertexBevelOpen.value&&!sameVertexBevelScope(vertexBevelSession.value,value.scope))closeVertexBevel()},{flush:'sync'})
watch(()=>[vertexGroupDocumentEpoch.value,name.value,state.value?.revision,workspace.value,display.value,mode.value,mesh.value,[...sel.value],sphereOpen.value,extrudeNormalsOpen.value,splitNonplanarOpen.value,deleteLooseOpen.value,degenerateDissolveOpen.value,solidifyFacesOpen.value,spinWireOpen.value,outsetOpen.value],
  ()=>{vertexBevelReceiptGeneration++},{flush:'sync'})
watch(shrinkFattenEligible,value=>{if(shrinkFattenOpen.value&&!sameShrinkFattenScope(shrinkFattenSession.value,value.scope))closeShrinkFatten()},{flush:'sync'})
watch(()=>[vertexGroupDocumentEpoch.value,name.value,state.value?.revision,workspace.value,display.value,mode.value,mesh.value,[...sel.value],
    previewing.value,inCamera.value,localTarget.value,tool.value,pendingFrame.value,individualInsetOpen.value,checkerOpen.value,bisectOpen.value,sphereOpen.value,extrudeNormalsOpen.value,splitNonplanarOpen.value,deleteLooseOpen.value,degenerateDissolveOpen.value,solidifyFacesOpen.value,spinWireOpen.value,outsetOpen.value],
  ()=>{shrinkFattenReceiptGeneration++},{flush:'sync'})
watch(bisectEligible,value=>{if(bisectOpen.value&&!sameBisectScope(bisectSession.value,value))closeBisect()},{flush:'sync'})
watch(()=>[vertexGroupDocumentEpoch.value,name.value,state.value?.revision,workspace.value,display.value,mode.value,mesh.value,[...sel.value],
    previewing.value,inCamera.value,localTarget.value,tool.value,pendingFrame.value,individualInsetOpen.value,checkerOpen.value,shrinkFattenOpen.value,sphereOpen.value,extrudeNormalsOpen.value,splitNonplanarOpen.value,deleteLooseOpen.value,degenerateDissolveOpen.value,solidifyFacesOpen.value,spinWireOpen.value,outsetOpen.value],
  ()=>{bisectGeneration++},{flush:'sync'})
watch(sphereEligible,value=>{if(sphereOpen.value&&!sameSphereScope(sphereSession.value,value))closeSphere()},{flush:'sync'})
watch(()=>[vertexGroupDocumentEpoch.value,name.value,state.value?.revision,workspace.value,display.value,mode.value,mesh.value,[...sel.value],
    pivotMode.value,cursorWorld.value,previewing.value,inCamera.value,localTarget.value,tool.value,pendingFrame.value,proportionalOn.value,
    objectSelection.value,objectPicked.value,modelLocked.value,
    individualInsetOpen.value,checkerOpen.value,shrinkFattenOpen.value,bisectOpen.value,gridFillOpen.value,vertexBevelOpen.value,individualExtrudeOpen.value,extrudeNormalsOpen.value,splitNonplanarOpen.value,deleteLooseOpen.value,degenerateDissolveOpen.value,solidifyFacesOpen.value,spinWireOpen.value,outsetOpen.value],
  ()=>{sphereReceiptEpoch++},{flush:'sync'})
onUnmounted(()=>{sphereReceiptEpoch++})
watch(()=>[vertexGroupDocumentEpoch.value,name.value,state.value?.revision,workspace.value,display.value,mode.value,mesh.value,[...sel.value],
    previewing.value,inCamera.value,localTarget.value,tool.value,pendingFrame.value,objectSelection.value,objectPicked.value,modelLocked.value,
    regionPending.value,numericTransform.value,insetActive.value,extrudeActive.value,slideVertexActive.value,duplicateElementsActive.value,
    duplicatePlacement.value,knifeScope.value,proportionalSession.value,meshContextOpen.value,modelingMenu.value,opSearchOpen.value,
    gridFillOpen.value,vertexBevelOpen.value,individualExtrudeOpen.value,individualInsetOpen.value,checkerOpen.value,shrinkFattenOpen.value,
    bisectOpen.value,sphereOpen.value,extrudeNormalsOpen.value,splitNonplanarOpen.value,deleteLooseOpen.value,degenerateDissolveOpen.value,solidifyFacesOpen.value,spinWireOpen.value,outsetOpen.value],()=>{planarizeFacesReceiptGeneration++},{flush:'sync'})
onUnmounted(()=>{planarizeFacesReceiptGeneration++})
watch(splitNonplanarEligible,value=>{if(splitNonplanarOpen.value&&!sameSplitNonplanarScope(splitNonplanarSession.value,value.scope))closeSplitNonplanar()},{flush:'sync'})
watch(()=>[vertexGroupDocumentEpoch.value,name.value,state.value?.revision,workspace.value,display.value,mode.value,mesh.value,[...sel.value],
    previewing.value,inCamera.value,localTarget.value,tool.value,pendingFrame.value,objectSelection.value,objectPicked.value,modelLocked.value,
    regionPending.value,numericTransform.value,insetActive.value,extrudeActive.value,slideVertexActive.value,duplicateElementsActive.value,
    duplicatePlacement.value,knifeScope.value,proportionalSession.value,meshContextOpen.value,modelingMenu.value,opSearchOpen.value,
    gridFillOpen.value,vertexBevelOpen.value,individualExtrudeOpen.value,individualInsetOpen.value,checkerOpen.value,shrinkFattenOpen.value,
    bisectOpen.value,sphereOpen.value,extrudeNormalsOpen.value,deleteLooseOpen.value,degenerateDissolveOpen.value,solidifyFacesOpen.value,spinWireOpen.value,outsetOpen.value],
  ()=>{splitNonplanarReceiptGeneration++},{flush:'sync'})
onUnmounted(()=>{splitNonplanarReceiptGeneration++})

watch(deleteLooseEligible,value=>{if(deleteLooseOpen.value&&!sameDeleteLooseScope(deleteLooseSession.value,value.scope))closeDeleteLoose()},{flush:'sync'})
watch(()=>[vertexGroupDocumentEpoch.value,name.value,state.value?.revision,workspace.value,display.value,mode.value,mesh.value,[...sel.value],
    previewing.value,inCamera.value,localTarget.value,tool.value,pendingFrame.value,objectSelection.value,objectPicked.value,modelLocked.value,
    regionPending.value,numericTransform.value,insetActive.value,extrudeActive.value,slideVertexActive.value,duplicateElementsActive.value,
    duplicatePlacement.value,knifeScope.value,proportionalSession.value,meshContextOpen.value,modelingMenu.value,opSearchOpen.value,
    gridFillOpen.value,vertexBevelOpen.value,individualExtrudeOpen.value,individualInsetOpen.value,checkerOpen.value,shrinkFattenOpen.value,
    bisectOpen.value,sphereOpen.value,extrudeNormalsOpen.value,splitNonplanarOpen.value,degenerateDissolveOpen.value,solidifyFacesOpen.value,spinWireOpen.value,outsetOpen.value],
  ()=>{deleteLooseReceiptGeneration++},{flush:'sync'})
onUnmounted(()=>{deleteLooseReceiptGeneration++})
watch(degenerateDissolveEligible,value=>{if(degenerateDissolveOpen.value&&!sameDegenerateDissolveScope(degenerateDissolveSession.value,value.scope))closeDegenerateDissolve()},{flush:'sync'})
watch(()=>[vertexGroupDocumentEpoch.value,name.value,state.value?.revision,workspace.value,display.value,mode.value,mesh.value,[...sel.value],
   previewing.value,inCamera.value,localTarget.value,tool.value,pendingFrame.value,objectSelection.value,objectPicked.value,modelLocked.value,
   regionPending.value,numericTransform.value,insetActive.value,extrudeActive.value,slideVertexActive.value,duplicateElementsActive.value,
   duplicatePlacement.value,knifeScope.value,proportionalSession.value,meshContextOpen.value,modelingMenu.value,opSearchOpen.value,
   gridFillOpen.value,vertexBevelOpen.value,individualExtrudeOpen.value,individualInsetOpen.value,checkerOpen.value,shrinkFattenOpen.value,
   bisectOpen.value,sphereOpen.value,extrudeNormalsOpen.value,splitNonplanarOpen.value,deleteLooseOpen.value,solidifyFacesOpen.value,spinWireOpen.value,outsetOpen.value],
 ()=>{degenerateDissolveReceiptGeneration++},{flush:'sync'})
onUnmounted(()=>{degenerateDissolveReceiptGeneration++})
watch(solidifyFacesEligible,value=>{if(solidifyFacesOpen.value&&!sameSolidifyFacesScope(solidifyFacesSession.value,value.scope))closeSolidifyFaces()},{flush:'sync'})
watch(()=>[vertexGroupDocumentEpoch.value,name.value,state.value?.revision,workspace.value,display.value,mode.value,mesh.value,[...sel.value],
    previewing.value,inCamera.value,localTarget.value,tool.value,pendingFrame.value,objectSelection.value,objectPicked.value,modelLocked.value,
    regionPending.value,numericTransform.value,insetActive.value,extrudeActive.value,slideVertexActive.value,duplicateElementsActive.value,
    duplicatePlacement.value,knifeScope.value,proportionalSession.value,meshContextOpen.value,modelingMenu.value,opSearchOpen.value,
    gridFillOpen.value,vertexBevelOpen.value,individualExtrudeOpen.value,individualInsetOpen.value,checkerOpen.value,shrinkFattenOpen.value,
    bisectOpen.value,sphereOpen.value,extrudeNormalsOpen.value,splitNonplanarOpen.value,deleteLooseOpen.value,degenerateDissolveOpen.value,spinWireOpen.value,outsetOpen.value],
  ()=>{solidifyFacesEpoch++},{flush:'sync'})
onUnmounted(()=>{solidifyFacesEpoch++})
watch(outsetEligible,value=>{if(outsetOpen.value&&!sameOutsetScope(outsetSession.value,value))closeOutset()},{flush:'sync'})
watch(()=>[vertexGroupDocumentEpoch.value,name.value,state.value?.revision,workspace.value,display.value,mode.value,mesh.value,[...sel.value],
   previewing.value,inCamera.value,localTarget.value,tool.value,pendingFrame.value,objectSelection.value,objectPicked.value,modelLocked.value,
   regionPending.value,numericTransform.value,insetActive.value,extrudeActive.value,slideVertexActive.value,duplicateElementsActive.value,
   duplicatePlacement.value,knifeScope.value,proportionalSession.value,meshContextOpen.value,modelingMenu.value,opSearchOpen.value,
   gridFillOpen.value,vertexBevelOpen.value,individualExtrudeOpen.value,individualInsetOpen.value,checkerOpen.value,shrinkFattenOpen.value,
   bisectOpen.value,sphereOpen.value,extrudeNormalsOpen.value,splitNonplanarOpen.value,deleteLooseOpen.value,degenerateDissolveOpen.value,
   solidifyFacesOpen.value,spinWireOpen.value],
 ()=>{outsetGeneration++},{flush:'sync'})
onUnmounted(()=>{outsetGeneration++})
watch(individualExtrudeEligible,value=>{if(individualExtrudeOpen.value&&!sameIndividualExtrudeScope(individualExtrudeSession.value,value.scope))closeIndividualExtrude()},{flush:'sync'})
watch(checkerEligible,value=>{if(checkerOpen.value&&!sameCheckerScope(checkerSession.value,value.scope))closeCheckerSelection()},{flush:'sync'})
watch([sel,meshPickHistory,mode,display,tool,name,workspace,previewing,inCamera,localTarget,busy,online,pendingFrame,
  meshContextOpen,modelingMenu,opSearchOpen,vertexGroupDocumentEpoch,mesh,canTopologyPreview,
  insetActive,extrudeActive,slideVertexActive,duplicateElementsActive,duplicatePlacement,knifeScope,proportionalSession,
  gridFillOpen,vertexBevelOpen,individualExtrudeOpen,individualInsetOpen,shrinkFattenOpen,bisectOpen,sphereOpen,extrudeNormalsOpen,splitNonplanarOpen,deleteLooseOpen,degenerateDissolveOpen,solidifyFacesOpen,spinWireOpen,outsetOpen,()=>state.value?.revision],()=>{checkerEpoch++},{flush:'sync'})
onUnmounted(()=>{checkerEpoch++})
watch(()=>[vertexGroupDocumentEpoch.value,name.value,state.value?.revision,workspace.value,display.value,mode.value,mesh.value,[...sel.value],sphereOpen.value,extrudeNormalsOpen.value,splitNonplanarOpen.value,deleteLooseOpen.value,degenerateDissolveOpen.value,solidifyFacesOpen.value,spinWireOpen.value,outsetOpen.value],
  ()=>{individualExtrudeReceiptGeneration++},{flush:'sync'})
watch(individualInsetEligible,value=>{if(individualInsetOpen.value&&!sameIndividualInsetScope(individualInsetSession.value,value.scope))closeIndividualInset()},{flush:'sync'})
watch(()=>[vertexGroupDocumentEpoch.value,name.value,state.value?.revision,workspace.value,display.value,mode.value,mesh.value,[...sel.value],
    previewing.value,inCamera.value,localTarget.value,objectSelection.value,pendingFrame.value,tool.value,checkerOpen.value,shrinkFattenOpen.value,bisectOpen.value,sphereOpen.value,extrudeNormalsOpen.value,splitNonplanarOpen.value,deleteLooseOpen.value,degenerateDissolveOpen.value,solidifyFacesOpen.value,spinWireOpen.value,outsetOpen.value],
  ()=>{individualInsetReceiptGeneration++},{flush:'sync'})
watch(extrudeNormalsEligible,value=>{if(extrudeNormalsOpen.value&&!sameExtrudeNormalsScope(extrudeNormalsSession.value,value.scope))closeExtrudeNormals()},{flush:'sync'})
watch(()=>[vertexGroupDocumentEpoch.value,name.value,state.value?.revision,workspace.value,display.value,mode.value,mesh.value,[...sel.value],
    previewing.value,inCamera.value,localTarget.value,tool.value,pendingFrame.value,individualInsetOpen.value,checkerOpen.value,shrinkFattenOpen.value,bisectOpen.value,sphereOpen.value,splitNonplanarOpen.value,deleteLooseOpen.value,degenerateDissolveOpen.value,solidifyFacesOpen.value,spinWireOpen.value,outsetOpen.value],
  ()=>{extrudeNormalsReceiptGeneration++},{flush:'sync'})
watch(spinWireEligible,value=>{if(spinWireOpen.value&&!sameSpinWireScope(spinWireSession.value,value.scope))closeSpinWire()},{flush:'sync'})
watch(()=>[vertexGroupDocumentEpoch.value,name.value,state.value?.revision,workspace.value,display.value,mode.value,mesh.value,[...sel.value],
    previewing.value,inCamera.value,localTarget.value,tool.value,pendingFrame.value,objectSelection.value,objectPicked.value,modelLocked.value,
    regionPending.value,numericTransform.value,insetActive.value,extrudeActive.value,slideVertexActive.value,duplicateElementsActive.value,
    duplicatePlacement.value,knifeScope.value,proportionalSession.value,meshContextOpen.value,modelingMenu.value,opSearchOpen.value,
    gridFillOpen.value,vertexBevelOpen.value,individualExtrudeOpen.value,individualInsetOpen.value,checkerOpen.value,shrinkFattenOpen.value,
    bisectOpen.value,sphereOpen.value,extrudeNormalsOpen.value,splitNonplanarOpen.value,deleteLooseOpen.value,degenerateDissolveOpen.value,solidifyFacesOpen.value,outsetOpen.value],
  ()=>{spinWireReceiptGeneration++},{flush:'sync'})
onUnmounted(()=>{spinWireReceiptGeneration++})
watch([materialSlotFaceSelection,workspace,propTab,objectSelection],()=>materialSlotFacesReader.invalidate(),{flush:'sync'})
watch(materialLinkModeEligible,eligible=>{
  if(materialLinkModeOpen.value&&!materialLinkModeConfirmationCurrent(materialLinkModeSession.value,eligible))
    materialLinkModeStale.value=true
},{flush:'sync'})
watch(materialRenameEligible,eligible=>{
  if(materialRenameOpen.value&&!sameMaterialRenameScope(materialRenameSession.value,eligible.scope))
    materialRenameStale.value=true
},{flush:'sync'})
watch(materialRemoveEligible,eligible=>{
  if(materialRemoveOpen.value&&!sameMaterialRemoveScope(materialRemoveSession.value,eligible.scope))
    materialRemoveStale.value=true
},{flush:'sync'})
onUnmounted(()=>{invalidateMaterialBindCatalog();invalidateMaterialAttachCatalog();vp?.cancelLassoSelect();window.removeEventListener('blur',lassoBlur);window.removeEventListener('resize',lassoBlur);window.removeEventListener('pointerdown',lassoOutside,true);vp?.finishCircleSelect();window.removeEventListener('blur',circleBlur);window.removeEventListener('pointerdown',circleOutside,true);proportionalController.cancel();window.removeEventListener('blur',proportionalBlur);window.removeEventListener('resize',proportionalWindowResize);window.removeEventListener('pointerdown',proportionalOutside,true);materialSlotFacesReader.invalidate();insetQueue.invalidate();extrudeQueue.invalidate();duplicateElementsQueue.invalidate();splitQueue.invalidate();bridgeQueue.invalidate();fillQueue.invalidate();triangulateQueue.invalidate();triPairQueue.invalidate();clearInterval(ticker);window.removeEventListener('keydown',keyboard);window.removeEventListener('blur',insetBlur);window.removeEventListener('blur',loopBlur);window.removeEventListener('blur',knifeBlur);window.removeEventListener('pointerdown',knifeOutside,true);window.removeEventListener('resize',cancelTopologyOnResize);window.removeEventListener('resize',closeGridFill);window.removeEventListener('blur',closeGridFill);window.removeEventListener('resize',closeVertexBevel);window.removeEventListener('blur',closeVertexBevel);window.removeEventListener('resize',interruptShrinkFatten);window.removeEventListener('blur',interruptShrinkFatten);window.removeEventListener('resize',interruptBisect);window.removeEventListener('blur',interruptBisect);window.removeEventListener('resize',interruptSphere);window.removeEventListener('blur',interruptSphere);window.removeEventListener('resize',interruptExtrudeNormals);window.removeEventListener('blur',interruptExtrudeNormals);window.removeEventListener('resize',interruptSplitNonplanar);window.removeEventListener('blur',interruptSplitNonplanar);window.removeEventListener('resize',interruptDeleteLoose);window.removeEventListener('blur',interruptDeleteLoose);window.removeEventListener('resize',interruptDegenerateDissolve);window.removeEventListener('blur',interruptDegenerateDissolve);window.removeEventListener('resize',interruptSolidifyFaces);window.removeEventListener('blur',interruptSolidifyFaces);window.removeEventListener('resize',interruptSpinWire);window.removeEventListener('blur',interruptSpinWire);window.removeEventListener('resize',interruptOutset);window.removeEventListener('blur',interruptOutset);window.removeEventListener('resize',closeIndividualExtrude);window.removeEventListener('blur',closeIndividualExtrude);window.removeEventListener('resize',closeIndividualInset);window.removeEventListener('blur',closeIndividualInset);window.removeEventListener('resize',interruptCheckerSelection);window.removeEventListener('blur',interruptCheckerSelection);window.removeEventListener('pointerdown',insetOuterPointer,true);window.removeEventListener('resize',dismissSnapOnResize);vp?.close()})
// The native period pie is an edit-mode shortcut to the existing browser R/S
// controls only. Neither opening nor choosing persists a Blender tool setting.
const pivotPieMenu=ref(null),pivotPieRequest=shallowRef(null)
const pivotPieContext=computed(()=>{
  if(!state.value||!writable.value||display.value!=='edit'||modelLocked.value||
     !online.value||busy.value||previewing.value||inCamera.value||localTarget.value||
     pendingFrame.value!==null||tool.value!=='select'||regionPending.value||
     insetActive.value||extrudeActive.value||slideVertexActive.value||duplicateElementsActive.value||
     numericTransform.value||duplicatePlacement.value||proportionalSession.value||knifeScope.value||
     addDialog.value||menubarValue.value||pointerAddRequest.value||viewPieRequest.value||mergeMenuRequest.value||
     modelingMenu.value||meshContextOpen.value||dimensionDialog.value||itemCenterDialog.value||bySidesDialog.value||
     uvUnwrapOpen.value||uvCreateOpen.value||uvActivateOpen.value||uvPackOpen.value||uvAverageOpen.value||
     uvRenameOpen.value||uvPinOpen.value||uvResetOpen.value||materialCreateOpen.value||materialColorOpen.value||
     materialAttachOpen.value||materialCreateBindOpen.value||materialBindOpen.value||materialRemoveOpen.value||
     materialRenameOpen.value||materialLinkModeOpen.value||bisectOpen.value||stackPairOpen.value||namedBlendOpen.value||
     opSearchOpen.value||viewSaveOpen.value||slideVertexOpen.value||separateDialog.value||joinDialog.value||
     duplicateDialog.value||renameDialog.value||applyTransformDialog.value||originDialog.value||singleUserDialog.value||
     normalsDialog.value||splitDialog.value||bridgeDialog.value||fillDialog.value||gridFillOpen.value||
     vertexBevelOpen.value||individualExtrudeOpen.value||individualInsetOpen.value||checkerOpen.value||
     shrinkFattenOpen.value||triangulateDialog.value||triPairDialog.value||bakeBooleanDialog.value||
     bakeMirrorDialog.value||extrudeDialog.value||duplicateElementsDialog.value||shadeMenu.value||solidColorOpen.value||
     sphereOpen.value||extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||
     degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value||
     edgeCreaseOpen.value||dissolveVerticesOpen.value||symmetrizeOpen.value||limitedDissolveOpen.value||
     sharpDialog.value||mirrorDialog.value||snapDialog.value||insetDialog.value||cursorDialog.value||
     weldDialog.value||dissolveDialog.value||deleteDialog.value||boolPreviewDialog.value)return null
  return JSON.stringify([vertexGroupDocumentEpoch.value,state.value.revision,workspace.value,name.value,display.value,
    mode.value,sel.value,objectSelection.value,objectPicked.value,tool.value,camera.value,projection.value,
    pivotOverride.value,nativePivot.value,cursorWorld.value])
})
function pivotPieAllowed(){return pivotActions.filter(id=>id==='MEDIAN_POINT'||!!cursorWorld.value)}
function cancelPivotPie(intent){if(pivotPieRequest.value===intent)pivotPieRequest.value=null}
watch(pivotPieContext,key=>{
  const intent=pivotPieRequest.value
  if(intent&&intent.key!==key){pivotPieRequest.value=null;pivotPieMenu.value?.close({restoreFocus:false})}
},{flush:'sync'})
function openPivotPie(e){
  const canvas=host.value?.querySelector('canvas'),key=pivotPieContext.value
  if(!key||!vp||vp.hasGrab()||vp.isCircleSelecting()||vp.isLassoSelecting()||
     pivotPieRequest.value||pointerMenuConflict('pivot')||pointerAddModalPresent()||!canOpenPivotPie(e,canvas)||!pivotPieMenu.value)return false
  const intent=Object.freeze({key})
  if(!pivotPieMenu.value.openAt({viewport:canvas,clientX:snapPointer?.x,clientY:snapPointer?.y,request:intent,
    allowed:pivotPieAllowed(),current:pivotMode.value}))return false
  pivotPieRequest.value=intent
  return true
}
function acceptPivotPie(id,intent){
  if(!intent||pivotPieRequest.value!==intent)return false
  pivotPieRequest.value=null
  if(intent.key!==pivotPieContext.value||!vp||vp.hasGrab()||vp.isCircleSelecting()||vp.isLassoSelecting()||
     pointerMenuConflict('pivot')||pointerAddModalPresent()||!pivotPieAllowed().includes(id))return false
  return setPivotMode(id)
}


// UI20: native Vertex menu, existing proven operations only. Browser paste
// keeps priority outside the genuinely focused, eligible vertex editor.
const vertexMenu=ref(null),vertexMenuButton=shallowRef(null)
const vertexMenuScope=computed(()=>captureDeleteScope({enabled:canTopologyPreview.value&&mode.value==='v'&&
  !mesh.value?.objectHidden&&!localTarget.value&&pendingFrame.value===null,mesh:mesh.value,object:name.value,
  revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value,localTarget:localTarget.value,
  objectSelection:objectSelection.value,mode:mode.value,ids:sel.value}))
const vertexMenuActions=computed(()=>vertexMenuAllowed(vertexMenuScope.value,{bevel:!!vertexBevelEligible.value.scope,
  connect:canConnectVertexPath.value,slide:canSlideVertex.value,smooth:canSmoothVertices.value,extrude:extrudeVertexMenuAvailable.value}))
function vertexMenuModalPresent(){return modePieModalPresent(false,'vertex')||vp?.hasGrab()}
function cancelVertexMenu(intent){if(vertexMenuRequest.value===intent)vertexMenuRequest.value=null}
// Connectivity diagnostics are computed lazily only while opening/using the
// Vertex menu, not on every ordinary edit-mode selection when it is closed.
watch([vertexMenuScope,vertexBevelEligible,canConnectVertexPath,canSlideVertex,canSmoothVertices,extrudeVertexMenuAvailable,vertexMenuModalPresent,camera,projection],()=>{
  const intent=vertexMenuRequest.value
  if(intent&&(vertexMenuModalPresent()||camera.value!==intent.view||projection.value!==intent.projection||
     !sameDeleteScope(intent.scope,vertexMenuScope.value)||intent.allowed.join(',')!==vertexMenuActions.value.join(','))){
    vertexMenuRequest.value=null;vertexMenu.value?.close({restoreFocus:false})
  }
},{flush:'sync'})
function launchVertexMenu(canvas,point){
  const scope=vertexMenuScope.value
  if(!canvas||!scope||vertexMenuRequest.value||vertexMenuModalPresent()||!vertexMenu.value)return false
  const intent=Object.freeze({scope,canvas,view:camera.value,projection:projection.value,allowed:Object.freeze([...vertexMenuActions.value])})
  if(!vertexMenu.value.openAt({viewport:canvas,clientX:point?.x,clientY:point?.y,request:intent,mode:'v',allowed:intent.allowed}))return false
  vertexMenuRequest.value=intent
  return true
}
function openVertexMenu(e){
  const canvas=host.value?.querySelector('canvas')
  return canOpenVertexMenu(e,canvas)&&launchVertexMenu(canvas,snapPointer)
}
// Keep DOM-only guards at actual call time, avoiding a stale disabled cache.
const vertexMenuButtonDisabled=computed(()=>!vertexMenuScope.value||!!vertexMenuRequest.value||modePieModalPresent(false,'vertex',true))
function openVertexMenuFromButton(e){
  const canvas=host.value?.querySelector('canvas'),rect=canvas?.getBoundingClientRect(),button=e?.currentTarget
  if(!rect||!button||button!==vertexMenuButton.value||button.disabled||vertexMenuButtonDisabled.value)return false
  const bounds=button.getBoundingClientRect()
  const x=e.detail>0&&Number.isFinite(e.clientX)?e.clientX:(bounds.left+bounds.right)/2
  const y=e.detail>0&&Number.isFinite(e.clientY)?e.clientY:(bounds.top+bounds.bottom)/2
  return launchVertexMenu(canvas,{x:Math.max(rect.left,Math.min(rect.right,x)),y:Math.max(rect.top,Math.min(rect.bottom,y))})
}
async function acceptVertexMenu(kind,intent){
  if(!intent||vertexMenuRequest.value!==intent)return false
  await nextTick()
  if(vertexMenuRequest.value!==intent)return false
  vertexMenuRequest.value=null
  if(vertexMenuModalPresent()||intent.canvas!==host.value?.querySelector('canvas')||intent.canvas.ownerDocument?.activeElement!==intent.canvas||
      intent.view!==camera.value||intent.projection!==projection.value||!sameDeleteScope(intent.scope,vertexMenuScope.value)||
      !intent.allowed.includes(kind)||!vertexMenuActions.value.includes(kind))return false
  if(kind==='EXTRUDE')return openExtrudeVertex()
  if(kind==='BEVEL')return openVertexBevel()
  if(kind==='NEW_EDGE_FACE'){selectedOp('make');return true}
  if(kind==='CONNECT_PATH')return runConnectVertexPath()
  if(kind==='SLIDE')return openSlideVertex()
  if(kind==='SMOOTH')return runSmoothVertices()
  return false
}

// UI18: native Edge menu, deliberately scoped to a current explicit Edge selection.
const edgeMenu=ref(null),edgeMenuButton=shallowRef(null)
const edgeMenuScope=computed(()=>captureDeleteScope({enabled:canTopologyPreview.value&&mode.value==='e'&&
  !mesh.value?.objectHidden&&!localTarget.value&&pendingFrame.value===null,mesh:mesh.value,object:name.value,
  revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value,localTarget:localTarget.value,
  objectSelection:objectSelection.value,mode:mode.value,ids:sel.value}))
const edgeMenuActions=computed(()=>edgeMenuAllowed(edgeMenuScope.value,{extrude:canExtrude.value,bevel:canBevel.value,
  bridge:canBridgeRims.value,rotate:canRotateSelectedEdge.value,loop:!!loopContext.value,attribute:canEdgeCrease.value,flags:canEdgeSharp.value,subdivide:subdivideWireMenuAvailable.value}))
function edgeMenuModalPresent(){return modePieModalPresent(false,'edge')||vp?.hasGrab()}
function cancelEdgeMenu(intent){if(edgeMenuRequest.value===intent)edgeMenuRequest.value=null}
watch([edgeMenuScope,edgeMenuActions,edgeMenuModalPresent,camera,projection],([scope,allowed,blocked,view,proj])=>{
  const intent=edgeMenuRequest.value
  if(intent&&(blocked||view!==intent.view||proj!==intent.projection||!sameDeleteScope(intent.scope,scope)||intent.allowed.join(',')!==allowed.join(','))){
    edgeMenuRequest.value=null;edgeMenu.value?.close({restoreFocus:false})
  }
},{flush:'sync'})
function launchEdgeMenu(canvas,point){
  const scope=edgeMenuScope.value
  if(!canvas||!scope||edgeMenuRequest.value||edgeMenuModalPresent()||!edgeMenu.value)return false
  const intent=Object.freeze({scope,canvas,view:camera.value,projection:projection.value,allowed:Object.freeze([...edgeMenuActions.value])})
  if(!edgeMenu.value.openAt({viewport:canvas,clientX:point?.x,clientY:point?.y,
      request:intent,mode:'e',allowed:intent.allowed}))return false
  edgeMenuRequest.value=intent
  return true
}
function openEdgeMenu(e){
  const canvas=host.value?.querySelector('canvas')
  return canOpenEdgeMenu(e,canvas)&&launchEdgeMenu(canvas,snapPointer)
}
// DOM-only portals are checked afresh by launch/accept, not cached in a computed button state.
const edgeMenuButtonDisabled=computed(()=>!edgeMenuScope.value||!!edgeMenuRequest.value||modePieModalPresent(false,'edge',true))
function openEdgeMenuFromButton(e){
  const canvas=host.value?.querySelector('canvas'),rect=canvas?.getBoundingClientRect(),button=e?.currentTarget
  if(!rect||!button||button!==edgeMenuButton.value||button.disabled||edgeMenuButtonDisabled.value)return false
  const bounds=button.getBoundingClientRect()
  const x=e.detail>0&&Number.isFinite(e.clientX)?e.clientX:(bounds.left+bounds.right)/2
  const y=e.detail>0&&Number.isFinite(e.clientY)?e.clientY:(bounds.top+bounds.bottom)/2
  return launchEdgeMenu(canvas,{x:Math.max(rect.left,Math.min(rect.right,x)),y:Math.max(rect.top,Math.min(rect.bottom,y))})
}
async function acceptEdgeMenu(kind,intent){
  if(!intent||edgeMenuRequest.value!==intent)return false
  await nextTick()
  if(edgeMenuRequest.value!==intent)return false
  edgeMenuRequest.value=null
  if(edgeMenuModalPresent()||intent.canvas!==host.value?.querySelector('canvas')||intent.canvas.ownerDocument?.activeElement!==intent.canvas||
      intent.view!==camera.value||intent.projection!==projection.value||!sameDeleteScope(intent.scope,edgeMenuScope.value)||
      !intent.allowed.includes(kind)||!edgeMenuActions.value.includes(kind))return false
  if(kind==='SUBDIVIDE')return openSubdivideWire()
  if(kind==='EXTRUDE')return openExtrude()
  if(kind==='BEVEL')return openInset(host.value?.querySelector('canvas'),false,'bevel_edge')
  if(kind==='BRIDGE')return openBridgeRims()
  if(kind==='ROTATE_CW'||kind==='ROTATE_CCW')return runRotateSelectedEdge(kind==='ROTATE_CCW')
  if(kind==='LOOP_CUT')return quickCut()
  if(kind==='BEVEL_WEIGHT')return openEdgeBevelWeight()
  if(kind==='CREASE')return openEdgeCrease()
  if(kind==='MARK_SEAM'||kind==='CLEAR_SEAM')return runEdgeSeam(kind==='MARK_SEAM')
  if(kind==='MARK_SHARP'||kind==='CLEAR_SHARP')return runEdgeSharp(kind==='MARK_SHARP')
  return false
}

// UI19: exact native Face menu order, existing validated routes only.
// Ctrl+F may belong to the browser; face-domain header fallback shares the scope.
const faceMenu=ref(null),faceMenuButton=shallowRef(null)
const faceMenuScope=computed(()=>captureDeleteScope({enabled:canTopologyPreview.value&&mode.value==='f'&&
  !mesh.value?.objectHidden&&!localTarget.value&&pendingFrame.value===null,mesh:mesh.value,object:name.value,
  revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value,localTarget:localTarget.value,
  objectSelection:objectSelection.value,mode:mode.value,ids:sel.value}))
const faceMenuActions=computed(()=>faceMenuAllowed(faceMenuScope.value,{extrude:canExtrude.value,
  extrudeNormals:!!extrudeNormalsEligible.value.scope,individualExtrude:!!individualExtrudeEligible.value.scope,
  inset:canInset.value,poke:canPokeFaces.value,triangulate:canTriangulateFaces.value,triPair:canJoinTriPair.value,
  solidify:!!solidifyFacesEligible.value.scope,shade:canFaceShading.value}))
function faceMenuModalPresent(){return modePieModalPresent(false,'face')||vp?.hasGrab()}
function cancelFaceMenu(intent){if(faceMenuRequest.value===intent)faceMenuRequest.value=null}
watch([faceMenuScope,faceMenuActions,faceMenuModalPresent,camera,projection],([scope,allowed,blocked,view,proj])=>{
  const intent=faceMenuRequest.value
  if(intent&&(blocked||view!==intent.view||proj!==intent.projection||!sameDeleteScope(intent.scope,scope)||intent.allowed.join(',')!==allowed.join(','))){
    faceMenuRequest.value=null;faceMenu.value?.close({restoreFocus:false})
  }
},{flush:'sync'})
function launchFaceMenu(canvas,point){
  const scope=faceMenuScope.value
  if(!canvas||!scope||faceMenuRequest.value||faceMenuModalPresent()||!faceMenu.value)return false
  const intent=Object.freeze({scope,canvas,view:camera.value,projection:projection.value,allowed:Object.freeze([...faceMenuActions.value])})
  if(!faceMenu.value.openAt({viewport:canvas,clientX:point?.x,clientY:point?.y,request:intent,mode:'f',allowed:intent.allowed}))return false
  faceMenuRequest.value=intent
  return true
}
function openFaceMenu(e){
  const canvas=host.value?.querySelector('canvas')
  return canOpenFaceMenu(e,canvas)&&launchFaceMenu(canvas,snapPointer)
}
const faceMenuButtonDisabled=computed(()=>!faceMenuScope.value||!!faceMenuRequest.value||modePieModalPresent(false,'face',true))
function openFaceMenuFromButton(e){
  const canvas=host.value?.querySelector('canvas'),rect=canvas?.getBoundingClientRect(),button=e?.currentTarget
  if(!rect||!button||button!==faceMenuButton.value||button.disabled||faceMenuButtonDisabled.value)return false
  const bounds=button.getBoundingClientRect()
  const x=e.detail>0&&Number.isFinite(e.clientX)?e.clientX:(bounds.left+bounds.right)/2
  const y=e.detail>0&&Number.isFinite(e.clientY)?e.clientY:(bounds.top+bounds.bottom)/2
  return launchFaceMenu(canvas,{x:Math.max(rect.left,Math.min(rect.right,x)),y:Math.max(rect.top,Math.min(rect.bottom,y))})
}
async function acceptFaceMenu(kind,intent){
  if(!intent||faceMenuRequest.value!==intent)return false
  await nextTick()
  if(faceMenuRequest.value!==intent)return false
  faceMenuRequest.value=null
  if(faceMenuModalPresent()||intent.canvas!==host.value?.querySelector('canvas')||intent.canvas.ownerDocument?.activeElement!==intent.canvas||
      intent.view!==camera.value||intent.projection!==projection.value||!sameDeleteScope(intent.scope,faceMenuScope.value)||
      !intent.allowed.includes(kind)||!faceMenuActions.value.includes(kind))return false
  if(kind==='EXTRUDE')return openExtrude()
  if(kind==='EXTRUDE_NORMALS')return openExtrudeNormals()
  if(kind==='EXTRUDE_INDIVIDUAL')return openIndividualExtrude()
  if(kind==='INSET')return openInset(host.value?.querySelector('canvas'),false)
  if(kind==='POKE')return runPokeFaces()
  if(kind==='TRIANGULATE')return openTriangulateFaces()
  if(kind==='TRIS_TO_QUADS')return openJoinTriPair()
  if(kind==='SOLIDIFY')return openSolidifyFaces()
  if(kind==='SHADE_SMOOTH'||kind==='SHADE_FLAT')return runFaceShading(kind==='SHADE_SMOOTH')
  return false
}

// CORE13 explicit object-delete confirmation; CORE14 material preserve uses a separate proof and explicit policy.
// Material-preserve capability is withheld when either kill switch is active.
// Separate from mesh-element X menu.
const objectDeleteSession=shallowRef(null),objectDeleteProof=shallowRef(null),objectDeleteStage=ref('')
const objectDeleteGeneration=ref(0),objectDeleteSequence=ref(0)
let objectDeleteReceiptGeneration=0
function objectDeleteCompeting(allowSearch=false,allowObjectContext=false,allowKeepOffset=false,allowIndividualSnap=false,allowActiveSnap=false,allowGeometryOrigin=false,allowAutoSmooth=false,allowStockAngle=false,allowOriginToGeometry=false,allowOriginToSurface=false,allowOriginToVolume=false){
  return (!allowOriginToVolume&&originToVolumeOwner.value)||(!allowOriginToSurface&&originToSurfaceOwner.value)||(!allowOriginToGeometry&&originToGeometryOwner.value)||(!allowStockAngle&&stockAngleOwner.value)||(!allowAutoSmooth&&autoSmoothOwner.value)||(!allowGeometryOrigin&&geometryOriginOwner.value)||(!allowKeepOffset&&objectKeepOffsetOwner.value)||(!allowIndividualSnap&&objectIndividualSnapOwner.value)||(!allowActiveSnap&&objectActiveSnapOwner.value)||collapseOpen.value||deleteLoopBusy.value||!!wirePreviewOwner.value||(!allowObjectContext&&objectContextRequest.value)||pointerAddRequest.value||pointerAddMenu.value?.isOpen()||viewPieRequest.value||pivotPieRequest.value||mergeMenuRequest.value||
    deleteMenuRequest.value||similarMenuRequest.value||edgeMenuRequest.value||faceMenuRequest.value||vertexMenuRequest.value||areaDialog.value||edgeLengthDialog.value||edgeDirectionDialog.value||edgeFaceCountDialog.value||
    addDialog.value||regionPending.value||modelingMenu.value||meshContextOpen.value||dimensionDialog.value||itemCenterDialog.value||bySidesDialog.value||
    uvUnwrapOpen.value||uvCreateOpen.value||uvActivateOpen.value||uvPackOpen.value||uvAverageOpen.value||uvRenameOpen.value||uvPinOpen.value||uvResetOpen.value||
    materialCreateOpen.value||materialColorOpen.value||materialAttachOpen.value||materialCreateBindOpen.value||materialBindOpen.value||materialRemoveOpen.value||materialRenameOpen.value||materialLinkModeOpen.value||
    duplicatePlacement.value||extrudeGesture.value||insetGesture.value||slideVertexGesture.value||proportionalSession.value||knifeScope.value||
    insetActive.value||extrudeActive.value||slideVertexActive.value||duplicateElementsActive.value||
    bisectOpen.value||stackPairOpen.value||namedBlendOpen.value||(!allowSearch&&opSearchOpen.value)||viewSaveOpen.value||slideVertexOpen.value||separateDialog.value||joinDialog.value||
    duplicateDialog.value||renameDialog.value||applyTransformDialog.value||originDialog.value||singleUserDialog.value||normalsDialog.value||splitDialog.value||bridgeDialog.value||fillDialog.value||
    gridFillOpen.value||vertexBevelOpen.value||individualExtrudeOpen.value||individualInsetOpen.value||checkerOpen.value||shrinkFattenOpen.value||triangulateDialog.value||triPairDialog.value||
    bakeBooleanDialog.value||bakeMirrorDialog.value||extrudeDialog.value||duplicateElementsDialog.value||shadeMenu.value||solidColorOpen.value||sphereOpen.value||
    extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value||
    edgeCreaseOpen.value||dissolveVerticesOpen.value||symmetrizeOpen.value||limitedDissolveOpen.value||sharpDialog.value||mirrorDialog.value||snapDialog.value||insetDialog.value||cursorDialog.value||weldDialog.value||dissolveDialog.value||deleteDialog.value||boolPreviewDialog.value||
    vp?.hasGrab()||vp?.isLassoSelecting?.()||vp?.isCircleSelecting?.()
}
function objectDeleteLiveState(allowBusy=false,allowSearch=false,allowObjectContext=false){
  return {enabled:state.value?.objectDeleteEnabled===true&&online.value&&(allowBusy||!busy.value)&&
    objectPicked.value&&!modelLocked.value&&!readOnlyObject.value&&!previewing.value&&pendingFrame.value===null&&
    !inCamera.value&&!localTarget.value&&!numericTransform.value&&tool.value==='select'&&!objectDeleteCompeting(allowSearch,allowObjectContext),
    materialPreserveEnabled:state.value?.materialPreserveEnabled===true,
    state:state.value,object:name.value,display:display.value,selection:objectSelection.value,mesh:mesh.value,
    workspace:workspace.value,epoch:vertexGroupDocumentEpoch.value,generation:objectDeleteGeneration.value,camera:camera.value,projection:projection.value}
}
const objectDeleteScope=computed(()=>captureObjectDeleteScope(objectDeleteLiveState()))
const canObjectDeleteFromSearch=computed(()=>!!captureObjectDeleteScope(objectDeleteLiveState(false,true)))
function cancelObjectDeletePreserveProof(scope,proof,sequence){
  const request=objectDeletePreserveCancelCommand(scope,proof,sequence)
  if(!request)return
  // Matching token/sequence only. A delayed cancel cannot retire a newer
  // native proof, nor does cancellation ever call an edit endpoint.
  void api('/api/cancel-material-preserve-delete',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
    body:JSON.stringify(request)}).catch(()=>{})
}
function closeObjectDelete(){
  if(!objectDeleteOpen.value&&!objectDeleteSession.value)return false
  const scope=objectDeleteSession.value,proof=objectDeleteProof.value,sequence=objectDeleteSequence.value
  objectDeleteOpen.value=false;objectDeleteSession.value=null;objectDeleteProof.value=null
  objectDeleteGeneration.value++
  status.value='已取消对象删除；未写入存档'
  if(scope?.material)cancelObjectDeletePreserveProof(scope,proof,sequence)
  return true
}
function returnObjectDeleteFocus(e){
  e.preventDefault()
  if(!pointerAddModalPresent())host.value?.querySelector('canvas')?.focus({preventScroll:true})
}
watch(objectDeleteScope,fresh=>{
  if(objectDeleteSession.value&&!sameObjectDeleteScope(objectDeleteSession.value,fresh))closeObjectDelete()
},{flush:'sync'})
watch(()=>[state.value,name.value,display.value,workspace.value,vertexGroupDocumentEpoch.value,objectSelection.value,mesh.value,
    tool.value,pendingFrame.value,previewing.value,inCamera.value,localTarget.value,numericTransform.value,
    camera.value,projection.value,objectDeleteCompeting(),objectDeleteGeneration.value],()=>{
  objectDeleteReceiptGeneration++
  if(objectDeleteOpen.value&&objectDeleteSession.value&&
     !sameObjectDeleteScope(objectDeleteSession.value,captureObjectDeleteScope(objectDeleteLiveState())))closeObjectDelete()
},{flush:'sync'})
async function checkObjectDelete(scope,sequence){
  const request=objectDeletePreflightCommand(scope,objectDeleteLiveState(),sequence)
  if(!request)return
  try{
    const result=await api(scope.material?'/api/preflight-material-preserve-delete':'/api/preflight-object-delete',
      {method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(request)})
    if(!objectDeleteOpen.value||objectDeleteSession.value!==scope||objectDeleteSequence.value!==sequence||
       !sameObjectDeleteScope(scope,objectDeleteScope.value)){
      if(scope.material)cancelObjectDeletePreserveProof(scope,result,sequence)
      return
    }
    if(!validObjectDeletePreflight(result,scope,sequence)){objectDeleteStage.value='原生预检回执不一致；不可删除';return}
    objectDeleteProof.value=scope.material?Object.freeze({...result,material:Object.freeze({...result.material})}):Object.freeze(result)
    objectDeleteStage.value=scope.material?
      '原生预检通过。只有明确选择“删除对象并保留材质（Fake User）”才写入；取消不修改项目。':
      '原生预检通过。确认后才删除并写入存档；取消不修改项目。'
  }catch(error){
    if(objectDeleteOpen.value&&objectDeleteSession.value===scope&&objectDeleteSequence.value===sequence){
      objectDeleteProof.value=null;objectDeleteStage.value=error?.message||'原生预检未通过；不可删除'
    }
  }
}
function openObjectDelete(){
  if(!objectDeleteScope.value||objectDeleteOpen.value||pointerAddModalPresent())return false
  objectDeleteGeneration.value++
  const scope=objectDeleteScope.value
  if(!scope)return false
  objectDeleteSession.value=scope;objectDeleteProof.value=null;objectDeleteOpen.value=true
  objectDeleteStage.value='正在核验原生对象和依赖关系…'
  const sequence=++objectDeleteSequence.value
  void checkObjectDelete(scope,sequence)
  return true
}
function launchObjectDeleteFromMenu(){
  menubarValue.value=''
  nextTick(()=>{host.value?.querySelector('canvas')?.focus({preventScroll:true});openObjectDelete()})
}
async function confirmObjectDelete(captured){
  const {scope,proof,sequence,choice}=captured??{}
  if(!objectDeleteOpen.value||objectDeleteSession.value!==scope||objectDeleteProof.value!==proof||objectDeleteSequence.value!==sequence)return false
  const consent=scope?.material?choice:true
  const request=confirmedObjectDeleteCommand(scope,objectDeleteLiveState(),proof,sequence,consent)
  if(!request)return false
  const receiptGeneration=objectDeleteReceiptGeneration
  objectDeleteSession.value=null;objectDeleteProof.value=null;objectDeleteOpen.value=false
  return edit(request.op,request.data,request.object,{scope,proof,sequence,receiptGeneration,choice:consent})
}
function objectDeleteInterrupt(){if(objectDeleteOpen.value)closeObjectDelete();else objectDeleteReceiptGeneration++}
onUnmounted(()=>{objectDeleteInterrupt();window.removeEventListener('blur',objectDeleteInterrupt);window.removeEventListener('resize',objectDeleteInterrupt)})

// Lasso is a one-shot browser-only selection. No mesh command is dispatched.
watch(()=>[vertexGroupDocumentEpoch.value,name.value,state.value?.revision,workspace.value,display.value,mode.value,
    mesh.value,[...sel.value],objectSelection.value,objectPicked.value,modelLocked.value,previewing.value,
    inCamera.value,localTarget.value,tool.value,pendingFrame.value,numericTransform.value,online.value,
    collapseBlocked()],interruptCollapse,{flush:'sync'})
watch(busy,()=>collapseController.observe(),{flush:'sync'})
watch(()=>[vertexGroupDocumentEpoch.value,name.value,state.value?.revision,workspace.value,display.value,mode.value,
    mesh.value,[...sel.value],objectSelection.value,objectPicked.value,modelLocked.value,previewing.value,
    inCamera.value,localTarget.value,tool.value,pendingFrame.value,numericTransform.value,online.value,
    state.value?.deleteEdgeLoopEnabled,deleteLoopBlocked()],interruptDeleteLoop,{flush:'sync'})
watch(busy,()=>deleteLoopController.observe(),{flush:'sync'})
const wireScopeWatch=[vertexGroupDocumentEpoch,name,()=>state.value?.revision,workspace,display,mode,mesh,()=>JSON.stringify(sel.value),
  objectSelection,objectPicked,modelLocked,previewing,inCamera,localTarget,tool,pendingFrame,numericTransform,online,camera,projection]
// Keep the actual edit-context identity separate from reactive modal ownership.
// An own pending/configuring owner changes the peer's blocker and can trigger
// nested synchronous Vue updates. A falsy/equivalent blocker is not an ABA
// edit-context transition. Publish the last value before invoking interruption
// so recursively invalidated dependencies cannot cancel their own owner.
function watchWireScope(capability,interrupt){
  let previous=null
  watch([...wireScopeWatch,()=>state.value?.[capability]===true],current=>{
    const before=previous;previous=[...current]
    if(before&&current.some((value,i)=>!Object.is(value,before[i])))interrupt()
  },{flush:'sync',immediate:true})
}
function watchWirePeer(owner,interrupt){
  let previous=null
  watch(()=>!!wireEditBlocked(owner,true),blocked=>{
    const before=previous;previous=blocked
    if(before===false&&blocked)interrupt()
  },{flush:'sync',immediate:true})
}
watchWireScope('subdivideWireEnabled',interruptSubdivideWire)
watchWireScope('extrudeVertexEnabled',interruptExtrudeVertex)
watchWirePeer('subdivide-wire',interruptSubdivideWire)
watchWirePeer('extrude-vertex',interruptExtrudeVertex)
watch([extrudeVertexAxis,extrudeVertexDistance],()=>{if(extrudeVertexState.value.phase!=='idle')interruptExtrudeVertex()},{flush:'sync'})
watch(busy,()=>{subdivideWireController.observe();extrudeVertexController.observe()},{flush:'sync'})
onMounted(()=>{
  window.addEventListener('blur',interruptWirePreviews)
  window.addEventListener('resize',interruptWirePreviews)
  window.addEventListener('blur',interruptDeleteLoop)
  window.addEventListener('resize',interruptDeleteLoop)
  window.addEventListener('blur',interruptCollapse)
  window.addEventListener('resize',interruptCollapse)
})
onUnmounted(()=>{
  window.removeEventListener('blur',interruptWirePreviews)
  window.removeEventListener('resize',interruptWirePreviews)
  interruptWirePreviews();closeSubdivideWire();closeExtrudeVertex()
  window.removeEventListener('blur',interruptDeleteLoop)
  window.removeEventListener('resize',interruptDeleteLoop)
  deleteLoopGeneration.value++;closeDeleteLoop()
  window.removeEventListener('blur',interruptCollapse)
  window.removeEventListener('resize',interruptCollapse)
  collapseGeneration.value++;closeCollapse()
})

function lassoSelectionState({menu=false}={}){
  if(!writable.value||modelLocked.value||display.value!=='edit'||!['v','e','f'].includes(mode.value)||
    !['select','lasso'].includes(tool.value)||shading.value!=='SOLID'||inCamera.value||previewing.value||localTarget.value||
    numericTransform.value||insetActive.value||extrudeActive.value||duplicateElementsActive.value||slideVertexActive.value||
    duplicatePlacement.value||regionPending.value||knifeScope.value||proportionalSession.value||gridFillOpen.value||vertexBevelOpen.value||individualExtrudeOpen.value||individualInsetOpen.value||checkerOpen.value||shrinkFattenOpen.value||bisectOpen.value||sphereOpen.value||extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value||
    meshContextOpen.value||(!menu&&(opSearchOpen.value||modelingMenu.value))||pendingFrame.value!==null||
    shadeMenu.value||snapDialog.value||cursorDialog.value||mesh.value?.objectHidden||mesh.value?.modifierInfo?.length||
    vp?.hasGrab()||vp?.isCircleSelecting()||(tool.value==='lasso'&&!xray.value)||
    ![mesh.value?.vertices?.length,mesh.value?.edges?.length,mesh.value?.faces?.length].every(n=>Number.isSafeInteger(n)&&n<=8000)||
    !Number.isSafeInteger(mesh.value?.tri?.length)||mesh.value.tri.length>12000)return null
  return {epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,object:name.value,mode:mode.value,
    xray:xray.value,workspace:workspace.value,tool:tool.value}
}
function canLassoTool(){return xray.value&&tool.value==='select'&&!!lassoSelectionState({menu:true})}
function startLassoTool(){
  if(!canLassoTool())return false
  tool.value='lasso'
  host.value?.querySelector('canvas')?.focus({preventScroll:true})
  status.value='穿透套索替换：左键拖出简单闭合路径，松开确认，Esc 取消 · 未写入存档'
  return true
}
function acceptLassoSelection(result,detail){
  if(!lassoSelectionState()||knifeModalPresent())return
  const count=mode.value==='v'?mesh.value.vertices.length:mode.value==='e'?mesh.value.edges.length:mesh.value.faces.length
  const hidden=new Set(mesh.value.hidden?.[mode.value]||[])
  if(!Array.isArray(result?.selected)||!Array.isArray(result?.history)||new Set(result.selected).size!==result.selected.length||
    !result.selected.every(id=>Number.isSafeInteger(id)&&id>=0&&id<count&&!hidden.has(id)))return
  const selected=new Set(result.selected),history=meshPickHistory.value.filter(id=>selected.has(id))
  if(history.length!==result.history.length||!history.every((id,i)=>id===result.history[i]))return
  sel.value=result.selected;meshPickHistory.value=history
  status.value='套索 · 已选 '+sel.value.length+' '+labels[mode.value]+' · 未写入存档'
}
function finishLassoSelection({reason,message}={}){
  if(tool.value==='lasso')tool.value='select'
  if(reason==='finished')status.value+=' · '+(message||'')
  else status.value=message||'套索已取消，未改变选区。'
}
function cancelLassoTool(){
  if(!vp?.cancelLassoSelect()&&tool.value==='lasso')finishLassoSelection()
}
function lassoOutside(e){
  if(e.target!==host.value?.querySelector('canvas')&&(vp?.isLassoSelecting()||tool.value==='lasso'))cancelLassoTool()
}
function lassoBlur(){cancelLassoTool();vp?.releaseLassoPointer?.()}
watch(()=>[lassoSelectionState(),[...sel.value],[...meshPickHistory.value]],()=>{
  vp?.checkLassoSelect()
  if(tool.value==='lasso'&&!lassoSelectionState())cancelLassoTool()
},{flush:'sync'})


// UI21: source-aligned Object context menu. Plain RMB retains existing
// selection; all enabled rows route to the original preview/confirm paths.
// CORE16 object shading uses native capability/counters; edit face shading
// remains separate. Scope generation makes a late receipt after ABA unsafe.
let objectShadeGeneration=0
function objectShadeLiveState(allowBusy=false,allowSearch=false,allowContext=false){
  return {enabled:state.value?.objectShadeEnabled===true&&online.value&&(allowBusy||!busy.value)&&
    objectPicked.value&&!modelLocked.value&&!readOnlyObject.value&&!previewing.value&&pendingFrame.value===null&&
    !inCamera.value&&!localTarget.value&&!numericTransform.value&&tool.value==='select'&&!objectDeleteOpen.value&&
    !objectDeleteCompeting(allowSearch,allowContext),
    state:state.value,mesh:mesh.value,object:name.value,selection:objectSelection.value,display:display.value,
    epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value,camera:camera.value,projection:projection.value,
    generation:objectShadeGeneration}
}
watch(()=>[state.value,mesh.value,name.value,objectSelection.value,display.value,vertexGroupDocumentEpoch.value,
    workspace.value,camera.value,projection.value,tool.value,online.value,modelLocked.value,readOnlyObject.value,
    previewing.value,pendingFrame.value,inCamera.value,localTarget.value,numericTransform.value,objectDeleteOpen.value,
    objectDeleteCompeting()],()=>{objectShadeGeneration++},{flush:'sync'})
function runObjectShading(smooth){
  const canvas=host.value?.querySelector('canvas')
  if(!canvas||canvas.ownerDocument?.activeElement!==canvas||pointerAddModalPresent()||typeof smooth!=='boolean')return false
  const scope=captureObjectShadeScope(objectShadeLiveState())
  const request=objectShadeCommand(scope,objectShadeLiveState(),smooth)
  if(!request)return false
  // The internal authority binds the exact current scope and request before
  // edit() sends, and the same generation plus exact actual receipt before accept().
  const authority=Object.freeze({kind:'OBJECT_SHADING',
    checkRequest:(op,data,objectName)=>{
      const fresh=objectShadeCommand(scope,objectShadeLiveState(),smooth)
      return !!fresh&&fresh.op===op&&fresh.object===objectName&&JSON.stringify(fresh.data)===JSON.stringify(data)
    },
    checkReceipt:reply=>sameObjectShadeScope(scope,captureObjectShadeScope(objectShadeLiveState(true)))&&
      validObjectShadeReceipt(reply,scope,smooth)})
  return edit(request.op,request.data,request.object,authority)
}

// CORE17 explicit native group preflight. Default-off capability; not legacy
// Shift+S. The pending owner blocks all peer menu/write actions before any RPC.
let keepOffsetGeneration=0,keepOffsetSequence=0
function objectKeepOffsetLiveState(allowBusy=false,allowContext=false,owner=null){
  const canvas=host.value?.querySelector('canvas')
  return {enabled:state.value?.objectKeepOffsetEnabled===true&&online.value&&(allowBusy||!busy.value)&&
    (owner?objectKeepOffsetOwner.value===owner:!objectKeepOffsetOwner.value)&&
    !readOnlyObject.value&&!previewing.value&&pendingFrame.value===null&&!inCamera.value&&
    !localTarget.value&&!numericTransform.value&&tool.value==='select'&&!objectDeleteOpen.value&&!menubarValue.value&&
    !objectDeleteCompeting(false,allowContext,!!owner)&&
    !!canvas&&(allowContext||canvas.ownerDocument?.activeElement===canvas),
    state:state.value,mesh:mesh.value,object:name.value,selection:objectSelection.value,display:display.value,tool:tool.value,
    epoch:vertexGroupDocumentEpoch.value,generation:keepOffsetGeneration,workspace:workspace.value,camera:camera.value,
    projection:projection.value,canvas}
}
function cancelKeepOffsetProof(request){
  if(!request)return
  void api('/api/cancel-objects-to-cursor-keep-offset',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
    body:JSON.stringify(request)}).catch(()=>{})
}
function closeKeepOffsetOwner(owner){
  if(objectKeepOffsetOwner.value!==owner)return false
  objectKeepOffsetOwner.value=null
  globalThis.window?.removeEventListener('blur',owner.interrupt)
  globalThis.window?.removeEventListener('resize',owner.interrupt)
  globalThis.document?.removeEventListener?.('focusin',owner.outside,true)
  globalThis.document?.removeEventListener?.('pointerdown',owner.outside,true)
  if(owner.stage==='preflight')busy.value=false
  return true
}
function interruptKeepOffset(owner=objectKeepOffsetOwner.value){
  if(!owner||!closeKeepOffsetOwner(owner))return false
  keepOffsetGeneration++
  if(owner.stage==='preflight'){
    cancelKeepOffsetProof(owner.authority?.cancel()??keepOffsetCancelCommand(owner.reply,owner.scope,owner.sequence))
    status.value='保留偏移预检已取消；未写入存档'
  }else{
    // Exact token may still be pending if the write has not consumed it.
    // Retiring it never rolls back a committed archive.
    cancelKeepOffsetProof(owner.authority?.cancel())
    status.value='保留偏移已提交；结果需核验，请勿重复提交'
  }
  return true
}
// Explicit state/ref observations invalidate pending intent forever on ABA.
// Do not scan native metadata continuously while inactive. The call-time
// helper also detects nested shallow-ref mutations before request/receipt.
watch(()=>objectKeepOffsetOwner.value?[state.value,mesh.value,objectSelection.value,name.value,display.value,tool.value,
    vertexGroupDocumentEpoch.value,workspace.value,camera.value,projection.value,online.value,previewing.value,
    pendingFrame.value,inCamera.value,localTarget.value,numericTransform.value,readOnlyObject.value,objectDeleteOpen.value,
    objectDeleteCompeting(false,false,true),menubarValue.value,host.value]:null,(_now,old)=>{
  if(old&&objectKeepOffsetOwner.value)interruptKeepOffset()
},{flush:'sync'})
onUnmounted(()=>interruptKeepOffset())
async function runKeepOffset(expectedKey){
  if(!expectedKey||objectKeepOffsetOwner.value||pointerAddModalPresent())return false
  const current=captureKeepOffsetScope(objectKeepOffsetLiveState())
  if(!current||current.key!==expectedKey)return false
  keepOffsetGeneration++
  const scope=captureKeepOffsetScope(objectKeepOffsetLiveState()),sequence=++keepOffsetSequence
  const request=keepOffsetPreflightCommand(scope,objectKeepOffsetLiveState(),sequence)
  if(!request)return false
  const owner={scope,sequence,stage:'preflight',reply:null,authority:null}
  owner.interrupt=()=>interruptKeepOffset(owner)
  owner.outside=e=>{if(e.target!==scope.canvas)interruptKeepOffset(owner)}
  objectKeepOffsetOwner.value=owner;busy.value=true
  globalThis.window?.addEventListener('blur',owner.interrupt)
  globalThis.window?.addEventListener('resize',owner.interrupt)
  globalThis.document?.addEventListener?.('focusin',owner.outside,true)
  globalThis.document?.addEventListener?.('pointerdown',owner.outside,true)
  status.value='正在核验保留偏移的原生选区…';err.value=''
  const liveNow=allowBusy=>objectKeepOffsetLiveState(allowBusy,false,owner)
  try{
    const reply=await api('/api/preflight-objects-to-cursor-keep-offset',{method:'POST',
      headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(request)})
    if(objectKeepOffsetOwner.value!==owner){cancelKeepOffsetProof(keepOffsetCancelCommand(reply,scope,sequence));return false}
    owner.reply=reply
    if(!acceptKeepOffsetPreflight(reply,scope,liveNow(true),sequence)||pointerAddModalPresent()){
      closeKeepOffsetOwner(owner)
      cancelKeepOffsetProof(keepOffsetCancelCommand(reply,scope,sequence))
      status.value='保留偏移预检已过期或未通过；未写入存档';return false
    }
    // Hand busy ownership directly to edit synchronously, no await or
    // alternate menu can dispatch in between. All actual writes require
    // this same current owner and the one-use authority's request check.
    busy.value=false
    const authority=createKeepOffsetAuthority({reply,scope,sequence,liveNow})
    if(!authority){closeKeepOffsetOwner(owner);cancelKeepOffsetProof(keepOffsetCancelCommand(reply,scope,sequence));return false}
    owner.authority=Object.freeze({...authority,finish:()=>closeKeepOffsetOwner(owner)})
    owner.stage='commit'
    const command=owner.authority.command
    return await edit(command.op,command.data,command.object,owner.authority)
  }catch(error){
    if(objectKeepOffsetOwner.value===owner){err.value=error?.message||'原生预检未通过';status.value='保留偏移未提交'}
    return false
  }finally{
    if(closeKeepOffsetOwner(owner)){
      cancelKeepOffsetProof(owner.authority?.cancel()??keepOffsetCancelCommand(owner.reply,scope,sequence))
    }
  }
}

// CORE18 explicit native individual preflight. Default-off capability; not legacy
// Shift+S. The pending owner blocks all peer menu/write actions before any RPC.
let individualSnapGeneration=0,individualSnapSequence=0
function objectIndividualSnapLiveState(allowBusy=false,allowContext=false,owner=null){
  const canvas=host.value?.querySelector('canvas')
  return {enabled:state.value?.objectIndividualSnapEnabled===true&&online.value&&(allowBusy||!busy.value)&&
    (owner?objectIndividualSnapOwner.value===owner:!objectIndividualSnapOwner.value)&&
    !readOnlyObject.value&&!previewing.value&&pendingFrame.value===null&&!inCamera.value&&
    !localTarget.value&&!numericTransform.value&&tool.value==='select'&&!objectDeleteOpen.value&&!menubarValue.value&&
    !objectDeleteCompeting(false,allowContext,false,!!owner)&&
    !!canvas&&(allowContext||canvas.ownerDocument?.activeElement===canvas),
    state:state.value,mesh:mesh.value,object:name.value,selection:objectSelection.value,display:display.value,tool:tool.value,
    epoch:vertexGroupDocumentEpoch.value,generation:individualSnapGeneration,workspace:workspace.value,camera:camera.value,
    projection:projection.value,canvas}
}
function cancelIndividualSnapProof(request){
  if(!request)return
  void api('/api/cancel-objects-to-cursor-individual',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
    body:JSON.stringify(request)}).catch(()=>{})
}
function closeIndividualSnapOwner(owner){
  if(objectIndividualSnapOwner.value!==owner)return false
  objectIndividualSnapOwner.value=null
  globalThis.window?.removeEventListener('blur',owner.interrupt)
  globalThis.window?.removeEventListener('resize',owner.interrupt)
  globalThis.document?.removeEventListener?.('focusin',owner.outside,true)
  globalThis.document?.removeEventListener?.('pointerdown',owner.outside,true)
  if(owner.stage==='preflight')busy.value=false
  return true
}
function interruptIndividualSnap(owner=objectIndividualSnapOwner.value){
  if(!owner||!closeIndividualSnapOwner(owner))return false
  individualSnapGeneration++
  if(owner.stage==='preflight'){
    cancelIndividualSnapProof(owner.authority?.cancel()??individualSnapCancelCommand(owner.reply,owner.scope,owner.sequence))
    status.value='逐对象吸附预检已取消；未写入存档'
  }else{
    // Exact token may still be pending if the write has not consumed it.
    // Retiring it never rolls back a committed archive.
    cancelIndividualSnapProof(owner.authority?.cancel())
    status.value='逐对象吸附已提交；结果需核验，请勿重复提交'
  }
  return true
}
// Explicit state/ref observations invalidate pending intent forever on ABA.
// Do not scan native metadata continuously while inactive. The call-time
// helper also detects nested shallow-ref mutations before request/receipt.
watch(()=>objectIndividualSnapOwner.value?[state.value,mesh.value,objectSelection.value,name.value,display.value,tool.value,
    vertexGroupDocumentEpoch.value,workspace.value,camera.value,projection.value,online.value,previewing.value,
    pendingFrame.value,inCamera.value,localTarget.value,numericTransform.value,readOnlyObject.value,objectDeleteOpen.value,
    objectDeleteCompeting(false,false,false,true),menubarValue.value,host.value]:null,(_now,old)=>{
  if(old&&objectIndividualSnapOwner.value)interruptIndividualSnap()
},{flush:'sync'})
onUnmounted(()=>interruptIndividualSnap())
async function runIndividualSnap(expectedKey){
  if(!expectedKey||objectIndividualSnapOwner.value||pointerAddModalPresent())return false
  const current=captureIndividualSnapScope(objectIndividualSnapLiveState())
  if(!current||current.key!==expectedKey)return false
  individualSnapGeneration++
  const scope=captureIndividualSnapScope(objectIndividualSnapLiveState()),sequence=++individualSnapSequence
  const request=individualSnapPreflightCommand(scope,objectIndividualSnapLiveState(),sequence)
  if(!request)return false
  const owner={scope,sequence,stage:'preflight',reply:null,authority:null}
  owner.interrupt=()=>interruptIndividualSnap(owner)
  owner.outside=e=>{if(e.target!==scope.canvas)interruptIndividualSnap(owner)}
  objectIndividualSnapOwner.value=owner;busy.value=true
  globalThis.window?.addEventListener('blur',owner.interrupt)
  globalThis.window?.addEventListener('resize',owner.interrupt)
  globalThis.document?.addEventListener?.('focusin',owner.outside,true)
  globalThis.document?.addEventListener?.('pointerdown',owner.outside,true)
  status.value='正在核验逐对象吸附的原生选区…';err.value=''
  const liveNow=allowBusy=>objectIndividualSnapLiveState(allowBusy,false,owner)
  try{
    const reply=await api('/api/preflight-objects-to-cursor-individual',{method:'POST',
      headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(request)})
    if(objectIndividualSnapOwner.value!==owner){cancelIndividualSnapProof(individualSnapCancelCommand(reply,scope,sequence));return false}
    owner.reply=reply
    if(!acceptIndividualSnapPreflight(reply,scope,liveNow(true),sequence)||pointerAddModalPresent()){
      closeIndividualSnapOwner(owner)
      cancelIndividualSnapProof(individualSnapCancelCommand(reply,scope,sequence))
      status.value='逐对象吸附预检已过期或未通过；未写入存档';return false
    }
    // Hand busy ownership directly to edit synchronously, no await or
    // alternate menu can dispatch in between. All actual writes require
    // this same current owner and the one-use authority's request check.
    busy.value=false
    const authority=createIndividualSnapAuthority({reply,scope,sequence,liveNow})
    if(!authority){closeIndividualSnapOwner(owner);cancelIndividualSnapProof(individualSnapCancelCommand(reply,scope,sequence));return false}
    owner.authority=Object.freeze({...authority,finish:()=>closeIndividualSnapOwner(owner)})
    owner.stage='commit'
    const command=owner.authority.command
    return await edit(command.op,command.data,command.object,owner.authority)
  }catch(error){
    if(objectIndividualSnapOwner.value===owner){err.value=error?.message||'原生预检未通过';status.value='逐对象吸附未提交'}
    return false
  }finally{
    if(closeIndividualSnapOwner(owner)){
      cancelIndividualSnapProof(owner.authority?.cancel()??individualSnapCancelCommand(owner.reply,scope,sequence))
    }
  }
}

// CORE19 explicit native selected-active preflight. Default-off capability; not legacy
// Shift+S. The pending owner blocks all peer menu/write actions before any RPC.
let activeSnapGeneration=0,activeSnapSequence=0
function objectActiveSnapLiveState(allowBusy=false,allowContext=false,owner=null){
  const canvas=host.value?.querySelector('canvas')
  return {enabled:state.value?.objectActiveSnapEnabled===true&&online.value&&(allowBusy||!busy.value)&&
    (owner?objectActiveSnapOwner.value===owner:!objectActiveSnapOwner.value)&&
    !readOnlyObject.value&&!previewing.value&&pendingFrame.value===null&&!inCamera.value&&
    !localTarget.value&&!numericTransform.value&&tool.value==='select'&&!objectDeleteOpen.value&&!menubarValue.value&&
    !objectDeleteCompeting(false,allowContext,false,false,!!owner)&&
    !!canvas&&(allowContext||canvas.ownerDocument?.activeElement===canvas),
    state:state.value,mesh:mesh.value,object:name.value,selection:objectSelection.value,display:display.value,tool:tool.value,
    epoch:vertexGroupDocumentEpoch.value,generation:activeSnapGeneration,workspace:workspace.value,camera:camera.value,
    projection:projection.value,canvas}
}
function cancelActiveSnapProof(request){
  if(!request)return
  void api('/api/cancel-objects-to-active',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
    body:JSON.stringify(request)}).catch(()=>{})
}
function closeActiveSnapOwner(owner){
  if(objectActiveSnapOwner.value!==owner)return false
  objectActiveSnapOwner.value=null
  globalThis.window?.removeEventListener('blur',owner.interrupt)
  globalThis.window?.removeEventListener('resize',owner.interrupt)
  globalThis.document?.removeEventListener?.('focusin',owner.outside,true)
  globalThis.document?.removeEventListener?.('pointerdown',owner.outside,true)
  if(owner.stage==='preflight')busy.value=false
  return true
}
function interruptActiveSnap(owner=objectActiveSnapOwner.value){
  if(!owner||!closeActiveSnapOwner(owner))return false
  activeSnapGeneration++
  if(owner.stage==='preflight'){
    cancelActiveSnapProof(owner.authority?.cancel()??activeSnapCancelCommand(owner.reply,owner.scope,owner.sequence))
    status.value='吸附到活动项预检已取消；未写入存档'
  }else{
    // Exact token may still be pending if the write has not consumed it.
    // Retiring it never rolls back a committed archive.
    cancelActiveSnapProof(owner.authority?.cancel())
    status.value='吸附到活动项已提交；结果需核验，请勿重复提交'
  }
  return true
}
// Explicit state/ref observations invalidate pending intent forever on ABA.
// Do not scan native metadata continuously while inactive. The call-time
// helper also detects nested shallow-ref mutations before request/receipt.
watch(()=>objectActiveSnapOwner.value?[state.value,mesh.value,objectSelection.value,name.value,display.value,tool.value,
    vertexGroupDocumentEpoch.value,workspace.value,camera.value,projection.value,online.value,previewing.value,
    pendingFrame.value,inCamera.value,localTarget.value,numericTransform.value,readOnlyObject.value,objectDeleteOpen.value,
    objectDeleteCompeting(false,false,false,false,true),menubarValue.value,host.value]:null,(_now,old)=>{
  if(old&&objectActiveSnapOwner.value)interruptActiveSnap()
},{flush:'sync'})
onUnmounted(()=>interruptActiveSnap())
async function runActiveSnap(expectedKey){
  if(!expectedKey||objectActiveSnapOwner.value||pointerAddModalPresent())return false
  const current=captureActiveSnapScope(objectActiveSnapLiveState())
  if(!current||current.key!==expectedKey)return false
  activeSnapGeneration++
  const scope=captureActiveSnapScope(objectActiveSnapLiveState()),sequence=++activeSnapSequence
  const request=activeSnapPreflightCommand(scope,objectActiveSnapLiveState(),sequence)
  if(!request)return false
  const owner={scope,sequence,stage:'preflight',reply:null,authority:null}
  owner.interrupt=()=>interruptActiveSnap(owner)
  owner.outside=e=>{if(e.target!==scope.canvas)interruptActiveSnap(owner)}
  objectActiveSnapOwner.value=owner;busy.value=true
  globalThis.window?.addEventListener('blur',owner.interrupt)
  globalThis.window?.addEventListener('resize',owner.interrupt)
  globalThis.document?.addEventListener?.('focusin',owner.outside,true)
  globalThis.document?.addEventListener?.('pointerdown',owner.outside,true)
  status.value='正在核验吸附到活动项的原生选区…';err.value=''
  const liveNow=allowBusy=>objectActiveSnapLiveState(allowBusy,false,owner)
  try{
    const reply=await api('/api/preflight-objects-to-active',{method:'POST',
      headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(request)})
    if(objectActiveSnapOwner.value!==owner){cancelActiveSnapProof(activeSnapCancelCommand(reply,scope,sequence));return false}
    owner.reply=reply
    if(!acceptActiveSnapPreflight(reply,scope,liveNow(true),sequence)||pointerAddModalPresent()){
      closeActiveSnapOwner(owner)
      cancelActiveSnapProof(activeSnapCancelCommand(reply,scope,sequence))
      status.value='吸附到活动项预检已过期或未通过；未写入存档';return false
    }
    // Hand busy ownership directly to edit synchronously, no await or
    // alternate menu can dispatch in between. All actual writes require
    // this same current owner and the one-use authority's request check.
    busy.value=false
    const authority=createActiveSnapAuthority({reply,scope,sequence,liveNow})
    if(!authority){closeActiveSnapOwner(owner);cancelActiveSnapProof(activeSnapCancelCommand(reply,scope,sequence));return false}
    owner.authority=Object.freeze({...authority,finish:()=>closeActiveSnapOwner(owner)})
    owner.stage='commit'
    const command=owner.authority.command
    return await edit(command.op,command.data,command.object,owner.authority)
  }catch(error){
    if(objectActiveSnapOwner.value===owner){err.value=error?.message||'原生预检未通过';status.value='吸附到活动项未提交'}
    return false
  }finally{
    if(closeActiveSnapOwner(owner)){
      cancelActiveSnapProof(owner.authority?.cancel()??activeSnapCancelCommand(owner.reply,scope,sequence))
    }
  }
}

// CORE20 native Geometry to Origin: separate explicit confirmation, no preview mesh
// or generated browser coordinates. Keep own pending/ready/commit owner exclusive.
let geometryOriginGeneration=0,geometryOriginSequence=0
const geometryOriginPlan=shallowRef(null),geometryOriginStage=ref('')
function geometryOriginPortal(owner){
  return owner?globalThis.document?.querySelector('[role="dialog"][data-state="open"].geometry-origin-dialog[data-geometry-owner="'+owner.sequence+'"]'):null
}
function geometryOriginPortalBlocked(owner){
  const omit=owner?':not(.geometry-origin-dialog[data-geometry-owner="'+owner.sequence+'"])':''
  return !!globalThis.document?.querySelector('[role="dialog"][data-state="open"]'+omit+',[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]')
}
function geometryOriginOwnFocus(owner,canvas,target=canvas?.ownerDocument?.activeElement){
  return target===canvas||!!(owner&&geometryOriginPortal(owner)?.contains?.(target))
}
function geometryOriginLiveState(allowBusy=false,allowContext=false,owner=null,entry=null){
  const canvas=host.value?.querySelector('canvas')
  // Prospective eligibility for the exact entry portal only; no proof or
  // write path receives entry. All actual native calls still require canvas
  // focus and the closed-portal normal scope.
  const search=entry==='search'&&opSearchOpen.value&&!menubarValue.value
  const menu=entry==='menu'&&menubarValue.value==='object'&&!opSearchOpen.value
  return {enabled:state.value?.geometryOriginEnabled===true&&online.value&&(allowBusy||!busy.value)&&
    (owner?geometryOriginOwner.value===owner:!geometryOriginOwner.value)&&
    !readOnlyObject.value&&!previewing.value&&pendingFrame.value===null&&!inCamera.value&&
    !localTarget.value&&!numericTransform.value&&tool.value==='select'&&!objectDeleteOpen.value&&(!menubarValue.value||menu)&&
    (entry===null||search||menu)&&!objectDeleteCompeting(search,allowContext,false,false,false,!!owner)&&
    !!canvas&&(allowContext||search||menu||!geometryOriginPortalBlocked(owner)&&geometryOriginOwnFocus(owner,canvas)),
    state:state.value,mesh:mesh.value,object:name.value,selection:objectSelection.value,display:display.value,tool:tool.value,
    epoch:vertexGroupDocumentEpoch.value,generation:geometryOriginGeneration,workspace:workspace.value,camera:camera.value,
    projection:projection.value,canvas}
}
const geometryOriginMenuScope=computed(()=>captureGeometryOriginScope(geometryOriginLiveState(false,false,null,menubarValue.value==='object'?'menu':null)))
function launchGeometryOriginEntry(entry){
  if(!['search','menu'].includes(entry))return false
  const scope=captureGeometryOriginScope(geometryOriginLiveState(false,false,null,entry))
  const canvas=scope?.canvas,doc=canvas?.ownerDocument
  const marker=entry==='search'?
    '[role="dialog"][data-geometry-origin-entry="search"][data-state="open"]':
    '[role="menu"][data-geometry-origin-entry="menu"][data-geometry-origin-portal="set-origin"][data-state="open"]'
  const portal=doc?.activeElement?.closest?.(marker)
  if(!scope||!portal||!portal.isConnected||!portal.contains(doc.activeElement))return false
  // At click time, only the actual owned Reka portal is allowed. The
  // Object submenu may coexist with its one marked parent menu; no other
  // open menu/dialog is permitted (even if it disappears before nextTick).
  const openPortals=[...doc.querySelectorAll('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]')]
  const otherPortals=openPortals.filter(p=>p!==portal)
  const mainMarker='[role="menu"][data-geometry-origin-entry="menu"][data-geometry-origin-portal="object-main"][data-state="open"]'
  if(!openPortals.includes(portal)||(entry==='search'?otherPortals.length!==0:
    otherPortals.length>1||otherPortals.some(p=>!p.isConnected||!p.matches(mainMarker))))return false
  const trigger=entry==='menu'?doc.querySelector('[data-geometry-origin-trigger="object"]'):null
  let stale=false
  // The ticket exists only until the source portal closes. Observe identity
  // changes synchronously (including away-and-back before the next tick).
  const stop=watch(()=>[state.value,mesh.value,objectSelection.value,name.value,display.value,tool.value,
    state.value?.geometryOriginEnabled,state.value?.scene,state.value?.frame,state.value?.timeline?.subframe,
    vertexGroupDocumentEpoch.value,workspace.value,camera.value,projection.value,online.value,busy.value,previewing.value,
    pendingFrame.value,inCamera.value,localTarget.value,numericTransform.value,readOnlyObject.value,objectDeleteOpen.value,
    geometryOriginOwner.value,!!objectDeleteCompeting(entry==='search'),host.value],(now,old)=>{
      if(old&&now.some((v,i)=>!Object.is(v,old[i])))stale=true
    },{flush:'sync'})
  const stopPortal=watch([menubarValue,opSearchOpen],([menu,search])=>{if(menu||search)stale=true},{flush:'sync'})
  const allowedFocus=target=>target===canvas||target===doc.body||target===trigger&&!!trigger||portal.contains(target)
  const outside=e=>{if(!allowedFocus(e.target))stale=true}
  const invalidate=()=>{stale=true}
  doc.addEventListener('focusin',outside,true);doc.addEventListener('pointerdown',outside,true)
  globalThis.window?.addEventListener('blur',invalidate);globalThis.window?.addEventListener('resize',invalidate)
  if(entry==='search'){executingSearch=true;opSearchOpen.value=false}
  else menubarValue.value=''
  void nextTick(()=>{
    let fresh=null
    try{
      if(!stale&&!menubarValue.value&&!opSearchOpen.value&&!geometryOriginPortalBlocked(null)&&
        canvas.isConnected&&canvas===host.value?.querySelector('canvas')&&allowedFocus(doc.activeElement)){
        canvas.focus({preventScroll:true})
        if(!stale&&doc.activeElement===canvas)fresh=captureGeometryOriginScope(geometryOriginLiveState())
      }
    }finally{
      stop();stopPortal()
      doc.removeEventListener('focusin',outside,true);doc.removeEventListener('pointerdown',outside,true)
      globalThis.window?.removeEventListener('blur',invalidate);globalThis.window?.removeEventListener('resize',invalidate)
      if(entry==='search')executingSearch=false
    }
    if(!stale&&sameGeometryOriginScope(scope,fresh))void runGeometryOrigin(scope.key)
  })
  return true
}
function cancelGeometryOriginProof(request){
  if(!request)return
  void api('/api/cancel-geometry-to-origin',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
    body:JSON.stringify(request)}).catch(()=>{})
}
function closeGeometryOriginOwner(owner,restoreFocus=true){
  if(geometryOriginOwner.value!==owner)return false
  geometryOriginOwner.value=null
  geometryOriginPlan.value=null;geometryOriginStage.value=''
  globalThis.window?.removeEventListener('blur',owner.interrupt)
  globalThis.window?.removeEventListener('resize',owner.interrupt)
  globalThis.document?.removeEventListener?.('focusin',owner.outside,true)
  globalThis.document?.removeEventListener?.('pointerdown',owner.outside,true)
  if(owner.stage!=='commit')busy.value=false
  if(restoreFocus)void nextTick(()=>{
    if(!geometryOriginOwner.value&&!objectDeleteCompeting()&&!geometryOriginPortalBlocked(null)&&owner.scope.canvas.isConnected&&
       owner.scope.canvas===host.value?.querySelector('canvas'))owner.scope.canvas.focus?.({preventScroll:true})
  })
  return true
}
function interruptGeometryOrigin(owner=geometryOriginOwner.value,restoreFocus=true){
  if(!owner||!closeGeometryOriginOwner(owner,restoreFocus))return false
  geometryOriginGeneration++
  cancelGeometryOriginProof(owner.authority?.cancel()??geometryOriginCancelCommand(owner.reply,owner.scope,owner.sequence))
  status.value=owner.stage==='commit'?'几何体到原点已提交；结果需核验，请勿重复提交':'几何体到原点预检或确认已取消；未写入存档'
  return true
}
// Do not compare fresh arrays by identity: the bool-normalized peer condition
// can be re-evaluated while the own portal mounts or the busy handoff occurs.
watch(()=>geometryOriginOwner.value?[state.value,mesh.value,objectSelection.value,name.value,display.value,tool.value,
  vertexGroupDocumentEpoch.value,workspace.value,camera.value,projection.value,online.value,previewing.value,
  pendingFrame.value,inCamera.value,localTarget.value,numericTransform.value,readOnlyObject.value,objectDeleteOpen.value,
  !!objectDeleteCompeting(false,false,false,false,false,true),menubarValue.value,host.value]:null,(now,old)=>{
  if(old&&now&&geometryOriginOwner.value&&old.some((v,i)=>v!==now[i]))interruptGeometryOrigin(geometryOriginOwner.value,false)
},{flush:'sync'})
onUnmounted(()=>interruptGeometryOrigin(geometryOriginOwner.value,false))
async function runGeometryOrigin(expectedKey){
  if(!expectedKey||geometryOriginOwner.value||pointerAddModalPresent())return false
  const current=captureGeometryOriginScope(geometryOriginLiveState())
  if(!current||current.key!==expectedKey)return false
  geometryOriginGeneration++
  const scope=captureGeometryOriginScope(geometryOriginLiveState()),sequence=++geometryOriginSequence
  const request=geometryOriginPreflightCommand(scope,geometryOriginLiveState(),sequence)
  if(!request)return false
  const owner={scope,sequence,stage:'preflight',reply:null,authority:null}
  owner.interrupt=()=>interruptGeometryOrigin(owner,false)
  owner.outside=e=>{
    if(!geometryOriginOwnFocus(owner,scope.canvas,e.target)||e.type==='pointerdown'&&e.target===scope.canvas&&geometryOriginPortal(owner)){
      if(e.type==='pointerdown'){e.preventDefault?.();e.stopImmediatePropagation?.()}
      interruptGeometryOrigin(owner,false)
    }
  }
  geometryOriginOwner.value=owner;busy.value=true
  globalThis.window?.addEventListener('blur',owner.interrupt)
  globalThis.window?.addEventListener('resize',owner.interrupt)
  globalThis.document?.addEventListener?.('focusin',owner.outside,true)
  globalThis.document?.addEventListener?.('pointerdown',owner.outside,true)
  geometryOriginStage.value='正在核验原生网格、中心与保护数据…'
  status.value='正在核验几何体到原点…';err.value=''
  try{
    const reply=await api('/api/preflight-geometry-to-origin',{method:'POST',
      headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(request)})
    if(geometryOriginOwner.value!==owner){cancelGeometryOriginProof(geometryOriginCancelCommand(reply,scope,sequence));return false}
    owner.reply=reply
    const approval=acceptGeometryOriginPreflight(reply,scope,geometryOriginLiveState(true,false,owner),sequence)
    if(!approval){
      closeGeometryOriginOwner(owner)
      cancelGeometryOriginProof(geometryOriginCancelCommand(reply,scope,sequence))
      status.value='几何体到原点预检已过期或未通过；未写入存档';return false
    }
    // Store only the canonical approved envelope. Its native plan and token
    // are immutable while the user decides; never reread mutable transport data.
    owner.reply=Object.freeze({...approval.plan,revision:approval.revision,sequence:approval.sequence,proof:approval.proof})
    owner.stage='ready'
    geometryOriginPlan.value=approval.plan
    geometryOriginStage.value='原生预检通过；等待明确确认（尚未写入）'
    status.value='几何体到原点等待确认'
    return true
  }catch(error){
    if(closeGeometryOriginOwner(owner)){cancelGeometryOriginProof(geometryOriginCancelCommand(owner.reply,scope,sequence));err.value=error?.message||'原生预检未通过';status.value='几何体到原点未提交'}
    return false
  }
}
async function confirmGeometryOrigin(intent){
  const owner=geometryOriginOwner.value
  if(!owner||owner.stage!=='ready'||intent?.sequence!==owner.sequence||intent?.plan!==geometryOriginPlan.value)return false
  if(!acceptGeometryOriginPreflight(owner.reply,owner.scope,geometryOriginLiveState(true,false,owner),owner.sequence)){interruptGeometryOrigin(owner);return false}
  // A deliberate dialog Apply alone hands the exclusive busy owner to edit.
  // No await between relinquishing busy and checking the single-use authority.
  busy.value=false
  const liveNow=allowBusy=>geometryOriginLiveState(allowBusy,false,owner)
  const authority=createGeometryOriginAuthority({reply:owner.reply,scope:owner.scope,sequence:owner.sequence,liveNow})
  if(!authority){interruptGeometryOrigin(owner);return false}
  owner.authority=Object.freeze({...authority,finish:()=>closeGeometryOriginOwner(owner)})
  owner.stage='commit'
  geometryOriginStage.value='正在写入原生 Blender 存档…'
  const command=owner.authority.command
  try{
    const result=await edit(command.op,command.data,command.object,owner.authority)
    if(result!==true&&geometryOriginOwner.value===owner){
      status.value='几何体到原点已尝试提交；结果需核验，请勿重复提交'
    }
    return result
  }finally{if(closeGeometryOriginOwner(owner))cancelGeometryOriginProof(owner.authority.cancel())}
}

// CORE23 native Origin to Geometry: separate explicit confirmation, no preview mesh
// or generated browser coordinates. Keep own pending/ready/commit owner exclusive.
let originToGeometryGeneration=0,originToGeometrySequence=0
const originToGeometryPlan=shallowRef(null),originToGeometryStage=ref('')
function originToGeometryPortal(owner){
  if(!owner)return null
  const doc=owner.scope.document
  if(doc!==owner.scope.canvas?.ownerDocument||typeof doc?.querySelectorAll!=='function')return null
  const matches=doc?.querySelectorAll('[role="dialog"][data-state="open"].origin-to-geometry-dialog[data-origin-to-geometry-owner="'+owner.sequence+'"]')
  return matches?.length===1&&matches[0].isConnected?matches[0]:null
}
function originToGeometryPortalBlocked(owner){
  const doc=owner?.scope.document??host.value?.querySelector('canvas')?.ownerDocument
  if(typeof doc?.querySelectorAll!=='function'||owner&&doc!==owner.scope.canvas.ownerDocument)return true
  const own=originToGeometryPortal(owner)
  return [...doc.querySelectorAll('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]')].some(p=>p!==own)
}
function originToGeometryOwnFocus(owner,canvas,target=canvas?.ownerDocument?.activeElement){
  return target===canvas||!!(owner&&originToGeometryPortal(owner)?.contains?.(target))
}
function originToGeometryLiveState(allowBusy=false,allowContext=false,owner=null,entry=null){
  const canvas=host.value?.querySelector('canvas')
  // Prospective eligibility for the exact entry portal only; no proof or
  // write path receives entry. All actual native calls still require canvas
  // focus and the closed-portal normal scope.
  const search=entry==='search'&&opSearchOpen.value&&!menubarValue.value
  const menu=entry==='menu'&&menubarValue.value==='object'&&!opSearchOpen.value
  return {enabled:state.value?.originToGeometryEnabled===true&&online.value&&(allowBusy||!busy.value)&&
    (owner?originToGeometryOwner.value===owner:!originToGeometryOwner.value)&&
    (!owner||owner.stage==='preflight'||!!originToGeometryPortal(owner)?.contains(canvas?.ownerDocument?.activeElement))&&
    !readOnlyObject.value&&!previewing.value&&pendingFrame.value===null&&!inCamera.value&&
    !localTarget.value&&!numericTransform.value&&!vp?.hasGrab()&&!vp?.isLassoSelecting?.()&&!vp?.isCircleSelecting?.()&&!nativeObjectSnapOwner.value&&!nativeObjectSnapOpen.value&&tool.value==='select'&&!objectDeleteOpen.value&&(!menubarValue.value||menu)&&
    (entry===null||search||menu)&&!objectDeleteCompeting(search,allowContext,false,false,false,false,false,false,!!owner)&&
    !!canvas&&(allowContext||search||menu||!originToGeometryPortalBlocked(owner)&&originToGeometryOwnFocus(owner,canvas)),
    state:state.value,mesh:mesh.value,object:name.value,selection:objectSelection.value,display:display.value,tool:tool.value,
    epoch:vertexGroupDocumentEpoch.value,generation:originToGeometryGeneration,workspace:workspace.value,camera:camera.value,
    projection:projection.value,canvas}
}
const originToGeometryMenuScope=computed(()=>captureOriginToGeometryScope(originToGeometryLiveState(false,false,null,menubarValue.value==='object'?'menu':null)))
function launchOriginToGeometryEntry(entry){
  if(!['search','menu'].includes(entry))return false
  const scope=captureOriginToGeometryScope(originToGeometryLiveState(false,false,null,entry))
  const canvas=scope?.canvas,doc=scope?.document
  const marker=entry==='search'?
    '[role="dialog"][data-origin-to-geometry-entry="search"][data-state="open"]':
    '[role="menu"][data-origin-to-geometry-entry="menu"][data-origin-to-geometry-portal="set-origin"][data-state="open"]'
  const portal=doc?.activeElement?.closest?.(marker)
  if(!scope||!portal||!portal.isConnected||!portal.contains(doc.activeElement))return false
  // At click time, only the actual owned Reka portal is allowed. The
  // Object submenu may coexist with its one marked parent menu; no other
  // open menu/dialog is permitted (even if it disappears before nextTick).
  const openPortals=[...doc.querySelectorAll('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]')]
  const otherPortals=openPortals.filter(p=>p!==portal)
  const mainMarker='[role="menu"][data-origin-to-geometry-entry="menu"][data-origin-to-geometry-portal="object-main"][data-state="open"]'
  if(!openPortals.includes(portal)||(entry==='search'?otherPortals.length!==0:
    otherPortals.length>1||otherPortals.some(p=>!p.isConnected||!p.matches(mainMarker))))return false
  const trigger=entry==='menu'?doc.querySelector('[data-origin-to-geometry-trigger="object"]'):null
  let stale=false
  // The ticket exists only until the source portal closes. Observe identity
  // changes synchronously (including away-and-back before the next tick).
  const stop=watch(()=>[state.value,mesh.value,objectSelection.value,name.value,display.value,tool.value,
    state.value?.originToGeometryEnabled,state.value?.scene,state.value?.frame,state.value?.timeline?.subframe,
    vertexGroupDocumentEpoch.value,workspace.value,camera.value,projection.value,online.value,busy.value,previewing.value,
    pendingFrame.value,inCamera.value,localTarget.value,numericTransform.value,readOnlyObject.value,objectDeleteOpen.value,
    originToGeometryOwner.value,nativeObjectSnapOwner.value,nativeObjectSnapOpen.value,state.value?.revision,state.value?.originToGeometryContext,mesh.value?.originToGeometry,!!objectDeleteCompeting(entry==='search'),host.value],(now,old)=>{
      if(old&&now.some((v,i)=>!Object.is(v,old[i])))stale=true
    },{flush:'sync'})
  const stopPortal=watch([menubarValue,opSearchOpen],([menu,search])=>{if(menu||search)stale=true},{flush:'sync'})
  const allowedFocus=target=>target===canvas||target===doc.body||target===trigger&&!!trigger||portal.contains(target)
  const outside=e=>{if(!allowedFocus(e.target))stale=true}
  const invalidate=()=>{stale=true}
  doc.addEventListener('focusin',outside,true);doc.addEventListener('pointerdown',invalidate,true)
  globalThis.window?.addEventListener('blur',invalidate);globalThis.window?.addEventListener('resize',invalidate)
  if(entry==='search'){executingSearch=true;opSearchOpen.value=false}
  else menubarValue.value=''
  void nextTick(()=>{
    let fresh=null
    try{
      if(!stale&&!menubarValue.value&&!opSearchOpen.value&&canvas.isConnected&&canvas.ownerDocument===doc&&
        canvas===host.value?.querySelector('canvas')&&!originToGeometryPortalBlocked(null)&&allowedFocus(doc.activeElement)){
        canvas.focus({preventScroll:true})
        if(!stale&&doc.activeElement===canvas)fresh=captureOriginToGeometryScope(originToGeometryLiveState())
      }
    }finally{
      stop();stopPortal()
      doc.removeEventListener('focusin',outside,true);doc.removeEventListener('pointerdown',invalidate,true)
      globalThis.window?.removeEventListener('blur',invalidate);globalThis.window?.removeEventListener('resize',invalidate)
      if(entry==='search')executingSearch=false
    }
    if(!stale&&sameOriginToGeometryScope(scope,fresh))void runOriginToGeometry(scope.key)
  })
  return true
}
function cancelOriginToGeometryProof(request){
  if(!request)return
  void api('/api/cancel-origin-to-geometry',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
    body:JSON.stringify(request)}).catch(()=>{})
}
function closeOriginToGeometryOwner(owner,restoreFocus=true){
  if(originToGeometryOwner.value!==owner)return false
  originToGeometryOwner.value=null
  originToGeometryPlan.value=null;originToGeometryStage.value=''
  globalThis.window?.removeEventListener('blur',owner.interrupt)
  globalThis.window?.removeEventListener('resize',owner.interrupt)
  owner.scope.document?.removeEventListener?.('focusin',owner.outside,true)
  owner.scope.document?.removeEventListener?.('pointerdown',owner.outside,true)
  if(owner.stage!=='commit')busy.value=false
  if(restoreFocus)void nextTick(()=>{
    if(!originToGeometryOwner.value&&!nativeObjectSnapOwner.value&&!nativeObjectSnapOpen.value&&!objectDeleteCompeting()&&!originToGeometryPortalBlocked(null)&&owner.scope.canvas.isConnected&&
       owner.scope.canvas===host.value?.querySelector('canvas')&&owner.scope.canvas.ownerDocument===owner.scope.document&&
       [owner.scope.canvas,owner.scope.canvas.ownerDocument?.body].includes(owner.scope.canvas.ownerDocument?.activeElement))owner.scope.canvas.focus?.({preventScroll:true})
  })
  return true
}
function interruptOriginToGeometry(owner=originToGeometryOwner.value,restoreFocus=true){
  if(!owner||!closeOriginToGeometryOwner(owner,restoreFocus))return false
  originToGeometryGeneration++
  cancelOriginToGeometryProof(owner.authority?.cancel()??originToGeometryCancelCommand(owner.reply,owner.scope,owner.sequence))
  status.value=owner.stage==='commit'?'原点到几何体已提交；结果需核验，请勿重复提交':'原点到几何体预检或确认已取消；未写入存档'
  return true
}
// Do not compare fresh arrays by identity: the bool-normalized peer condition
// can be re-evaluated while the own portal mounts or the busy handoff occurs.
watch(()=>originToGeometryOwner.value?[state.value,mesh.value,objectSelection.value,name.value,display.value,tool.value,
  vertexGroupDocumentEpoch.value,workspace.value,camera.value,projection.value,online.value,previewing.value,
  pendingFrame.value,inCamera.value,localTarget.value,numericTransform.value,readOnlyObject.value,objectDeleteOpen.value,
  nativeObjectSnapOwner.value,nativeObjectSnapOpen.value,state.value?.revision,state.value?.originToGeometryEnabled,state.value?.scene,state.value?.frame,state.value?.timeline?.subframe,state.value?.originToGeometryContext,mesh.value?.originToGeometry,!!objectDeleteCompeting(false,false,false,false,false,false,false,false,true),menubarValue.value,host.value]:null,(now,old)=>{
  if(old&&now&&originToGeometryOwner.value&&old.some((v,i)=>v!==now[i]))interruptOriginToGeometry(originToGeometryOwner.value,false)
},{flush:'sync'})
onUnmounted(()=>interruptOriginToGeometry(originToGeometryOwner.value,false))
async function runOriginToGeometry(expectedKey){
  if(!expectedKey||originToGeometryOwner.value||pointerAddModalPresent())return false
  const current=captureOriginToGeometryScope(originToGeometryLiveState())
  if(!current||current.key!==expectedKey)return false
  originToGeometryGeneration++
  const scope=captureOriginToGeometryScope(originToGeometryLiveState()),sequence=++originToGeometrySequence
  const request=originToGeometryPreflightCommand(scope,originToGeometryLiveState(),sequence)
  if(!request)return false
  const owner={scope,sequence,stage:'preflight',reply:null,ready:null,authority:null}
  owner.interrupt=()=>interruptOriginToGeometry(owner,false)
  owner.outside=e=>{
    if(scope.canvas.ownerDocument!==scope.document||!originToGeometryOwnFocus(owner,scope.canvas,e.target)||e.type==='pointerdown'&&e.target===scope.canvas){
      if(e.type==='pointerdown'){e.preventDefault?.();e.stopImmediatePropagation?.()}
      interruptOriginToGeometry(owner,false)
    }
  }
  originToGeometryOwner.value=owner;busy.value=true
  globalThis.window?.addEventListener('blur',owner.interrupt)
  globalThis.window?.addEventListener('resize',owner.interrupt)
  scope.document?.addEventListener?.('focusin',owner.outside,true)
  scope.document?.addEventListener?.('pointerdown',owner.outside,true)
  originToGeometryStage.value='正在核验原生网格、中心与保护数据…'
  status.value='正在核验原点到几何体…';err.value=''
  try{
    const reply=await api('/api/preflight-origin-to-geometry',{method:'POST',
      headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(request)})
    if(originToGeometryOwner.value!==owner){cancelOriginToGeometryProof(originToGeometryCancelCommand(reply,scope,sequence));return false}
    owner.reply=reply
    const approval=acceptOriginToGeometryPreflight(reply,scope,originToGeometryLiveState(true,false,owner),sequence)
    if(!approval){
      closeOriginToGeometryOwner(owner)
      cancelOriginToGeometryProof(originToGeometryCancelCommand(reply,scope,sequence))
      status.value='原点到几何体预检已过期或未通过；未写入存档';return false
    }
    // Store only the canonical approved envelope. Its native plan and token
    // are immutable while the user decides; never reread mutable transport data.
    owner.reply=Object.freeze({...approval.plan,revision:approval.revision,sequence:approval.sequence,proof:approval.proof})
    owner.ready=approval
    owner.stage='ready'
    originToGeometryPlan.value=approval.plan
    originToGeometryStage.value='原生预检通过；等待明确确认（尚未写入）'
    status.value='原点到几何体等待确认'
    return true
  }catch(error){
    if(closeOriginToGeometryOwner(owner)){cancelOriginToGeometryProof(originToGeometryCancelCommand(owner.reply,scope,sequence));err.value=error?.message||'原生预检未通过';status.value='原点到几何体未提交'}
    return false
  }
}
async function confirmOriginToGeometry(intent){
  const owner=originToGeometryOwner.value
  if(!owner||owner.stage!=='ready'||intent?.confirm!==true||intent?.sequence!==owner.sequence||intent?.plan!==originToGeometryPlan.value||owner.ready?.plan!==intent.plan)return false
  if(!originToGeometryPortal(owner)?.contains(owner.scope.canvas.ownerDocument?.activeElement)||
    !sameOriginToGeometryScope(owner.scope,captureOriginToGeometryScope(originToGeometryLiveState(true,false,owner)))){interruptOriginToGeometry(owner);return false}
  // A deliberate dialog Apply alone hands the exclusive busy owner to edit.
  // No await between relinquishing busy and checking the single-use authority.
  busy.value=false
  const liveNow=allowBusy=>originToGeometryLiveState(allowBusy,false,owner)
  const authority=createOriginToGeometryAuthority({ready:owner.ready,scope:owner.scope,sequence:owner.sequence,confirmation:intent,liveNow})
  if(!authority){interruptOriginToGeometry(owner);return false}
  owner.authority=Object.freeze({...authority,finish:()=>closeOriginToGeometryOwner(owner)})
  owner.stage='commit'
  originToGeometryStage.value='正在写入原生 Blender 存档…'
  const command=owner.authority.command
  try{
    const result=await edit(command.op,command.data,command.object,owner.authority)
    if(result!==true&&originToGeometryOwner.value===owner){
      status.value='原点到几何体已尝试提交；结果需核验，请勿重复提交'
    }
    return result
  }finally{if(closeOriginToGeometryOwner(owner))cancelOriginToGeometryProof(owner.authority.cancel())}
}


let originToSurfaceGeneration=0,originToSurfaceSequence=0
const originToSurfacePlan=shallowRef(null),originToSurfaceStage=ref('')
function originToSurfacePortal(owner){
  if(!owner)return null
  const doc=owner.scope.document
  if(doc!==owner.scope.canvas?.ownerDocument||typeof doc?.querySelectorAll!=='function')return null
  const matches=doc?.querySelectorAll('[role="dialog"][data-state="open"].origin-to-surface-dialog[data-origin-to-surface-owner="'+owner.sequence+'"]')
  return matches?.length===1&&matches[0].isConnected?matches[0]:null
}
function originToSurfacePortalBlocked(owner){
  const doc=owner?.scope.document??host.value?.querySelector('canvas')?.ownerDocument
  if(typeof doc?.querySelectorAll!=='function'||owner&&doc!==owner.scope.canvas.ownerDocument)return true
  const own=originToSurfacePortal(owner)
  return [...doc.querySelectorAll('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]')].some(p=>p!==own)
}
function originToSurfaceOwnFocus(owner,canvas,target=canvas?.ownerDocument?.activeElement){
  // Canvas focus is only legitimate before the confirmation portal mounts.
  // READY/COMMIT must never survive a canvas focus-away/back ABA.
  return target===canvas?(!owner||owner.stage==='preflight'):!!(owner&&originToSurfacePortal(owner)?.contains?.(target))
}
function originToSurfaceLiveState(allowBusy=false,allowContext=false,owner=null,entry=null){
  const canvas=host.value?.querySelector('canvas')
  // Prospective eligibility for the exact entry portal only; no proof or
  // write path receives entry. All actual native calls still require canvas
  // focus and the closed-portal normal scope.
  const search=entry==='search'&&opSearchOpen.value&&!menubarValue.value
  const menu=entry==='menu'&&menubarValue.value==='object'&&!opSearchOpen.value
  return {enabled:state.value?.originToSurfaceEnabled===true&&online.value&&(allowBusy||!busy.value)&&
    (owner?originToSurfaceOwner.value===owner:!originToSurfaceOwner.value)&&
    (!owner||owner.stage==='preflight'||!!originToSurfacePortal(owner)?.contains(canvas?.ownerDocument?.activeElement))&&
    !readOnlyObject.value&&!previewing.value&&pendingFrame.value===null&&!inCamera.value&&
    !localTarget.value&&!numericTransform.value&&!vp?.hasGrab()&&!vp?.isLassoSelecting?.()&&!vp?.isCircleSelecting?.()&&!nativeObjectSnapOwner.value&&!nativeObjectSnapOpen.value&&tool.value==='select'&&!objectDeleteOpen.value&&(!menubarValue.value||menu)&&
    (entry===null||search||menu)&&!objectDeleteCompeting(search,allowContext,false,false,false,false,false,false,false,!!owner)&&
    !!canvas&&(allowContext||search||menu||!originToSurfacePortalBlocked(owner)&&originToSurfaceOwnFocus(owner,canvas)),
    state:state.value,mesh:mesh.value,object:name.value,selection:objectSelection.value,display:display.value,tool:tool.value,
    epoch:vertexGroupDocumentEpoch.value,generation:originToSurfaceGeneration,workspace:workspace.value,camera:camera.value,
    projection:projection.value,canvas}
}
const originToSurfaceMenuScope=computed(()=>captureOriginToSurfaceScope(originToSurfaceLiveState(false,false,null,menubarValue.value==='object'?'menu':null)))
function launchOriginToSurfaceEntry(entry,event=null){
  if(!['search','menu'].includes(entry)||entry==='menu'&&(event?.type!=='menu.itemSelect'||event.defaultPrevented||typeof event.preventDefault!=='function'))return false
  const scope=captureOriginToSurfaceScope(originToSurfaceLiveState(false,false,null,entry))
  const canvas=scope?.canvas,doc=scope?.document
  const marker=entry==='search'?
    '[role="dialog"][data-origin-to-surface-entry="search"][data-state="open"]':
    '[role="menu"][data-origin-to-surface-entry="menu"][data-origin-to-surface-portal="set-origin"][data-state="open"]'
  const portal=doc?.activeElement?.closest?.(marker)
  if(!scope||!portal||!portal.isConnected||!portal.contains(doc.activeElement))return false
  // At click time, only the actual owned Reka portal is allowed. The
  // Object submenu may coexist with its one marked parent menu; no other
  // open menu/dialog is permitted (even if it disappears before nextTick).
  const openPortals=[...doc.querySelectorAll('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]')]
  const otherPortals=openPortals.filter(p=>p!==portal)
  const mainMarker='[role="menu"][data-origin-to-surface-entry="menu"][data-origin-to-surface-portal="object-main"][data-state="open"]'
  if(!openPortals.includes(portal)||(entry==='search'?otherPortals.length!==0:
    otherPortals.length>1||otherPortals.some(p=>!p.isConnected||!p.matches(mainMarker))))return false
  let trigger=null,root=null,childTrigger=null
  if(entry==='menu'){
    // Same Reka native item/ARIA identity discipline as the verified Snap
    // menu; a focused foreign or other Set Origin item cannot invoke Surface.
    const roots=[...doc.querySelectorAll(mainMarker)],subs=[...doc.querySelectorAll(marker)]
    const triggers=[...doc.querySelectorAll('[role="menuitem"][data-origin-to-surface-trigger="object"]')]
    root=roots[0];trigger=triggers[0]
    const children=root?.querySelectorAll('[role="menuitem"][data-reka-menubar-subtrigger][data-origin-to-surface-trigger="set-origin"]');childTrigger=children?.[0]
    const items=portal.querySelectorAll('[role="menuitem"][data-origin-to-surface-action="surface"]'),item=items[0]
    const linked=(p,t)=>p?.isConnected&&t?.isConnected&&!!p.id&&!!t.id&&t.getAttribute('aria-controls')===p.id&&p.getAttribute('aria-labelledby')===t.id
    if(roots.length!==1||subs.length!==1||subs[0]!==portal||triggers.length!==1||children?.length!==1||
       !root?.hasAttribute('data-reka-menubar-content')||!portal.hasAttribute('data-reka-menubar-content')||
       !linked(root,trigger)||!linked(portal,childTrigger)||root===portal||!root.contains(childTrigger)||
       openPortals.length!==2||!openPortals.includes(root)||items.length!==1||!item?.isConnected||
       item.hasAttribute('data-disabled')||item.getAttribute('aria-disabled')==='true'||doc.activeElement!==item||!portal.contains(item))return false
  }
  let stale=false
  // The ticket exists only until the source portal closes. Observe identity
  // changes synchronously (including away-and-back before the next tick).
  const stop=watch(()=>[state.value,mesh.value,objectSelection.value,name.value,display.value,tool.value,
    state.value?.originToSurfaceEnabled,state.value?.scene,state.value?.frame,state.value?.timeline?.subframe,
    vertexGroupDocumentEpoch.value,workspace.value,camera.value,projection.value,online.value,busy.value,previewing.value,
    pendingFrame.value,inCamera.value,localTarget.value,numericTransform.value,readOnlyObject.value,objectDeleteOpen.value,
    originToSurfaceOwner.value,nativeObjectSnapOwner.value,nativeObjectSnapOpen.value,state.value?.revision,state.value?.originToSurfaceContext,mesh.value?.originToSurface,!!objectDeleteCompeting(entry==='search'),host.value],(now,old)=>{
      if(old&&now.some((v,i)=>!Object.is(v,old[i])))stale=true
    },{flush:'sync'})
  const stopPortal=watch([menubarValue,opSearchOpen],([menu,search])=>{if(menu||search)stale=true},{flush:'sync'})
  const allowedFocus=target=>target===canvas||target===doc.body||target===trigger&&!!trigger||target===childTrigger&&!!childTrigger||!!root?.contains(target)||portal.contains(target)
  const outside=e=>{if(!allowedFocus(e.target))stale=true}
  const invalidate=()=>{stale=true}
  doc.addEventListener('focusin',outside,true);doc.addEventListener('pointerdown',invalidate,true)
  globalThis.window?.addEventListener('blur',invalidate);globalThis.window?.addEventListener('resize',invalidate)
  if(entry==='search'){executingSearch=true;opSearchOpen.value=false}
  else {event.preventDefault();menubarValue.value=''}
  void nextTick(()=>{
    let fresh=null
    try{
      if(!stale&&!menubarValue.value&&!opSearchOpen.value&&canvas.isConnected&&canvas.ownerDocument===doc&&
        canvas===host.value?.querySelector('canvas')&&!originToSurfacePortalBlocked(null)&&allowedFocus(doc.activeElement)){
        canvas.focus({preventScroll:true})
        if(!stale&&doc.activeElement===canvas)fresh=captureOriginToSurfaceScope(originToSurfaceLiveState())
      }
    }finally{
      stop();stopPortal()
      doc.removeEventListener('focusin',outside,true);doc.removeEventListener('pointerdown',invalidate,true)
      globalThis.window?.removeEventListener('blur',invalidate);globalThis.window?.removeEventListener('resize',invalidate)
      if(entry==='search')executingSearch=false
    }
    if(!stale&&sameOriginToSurfaceScope(scope,fresh))void runOriginToSurface(scope.key)
  })
  return true
}
function cancelOriginToSurfaceProof(request){
  if(!request)return
  void api('/api/cancel-origin-to-surface',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
    body:JSON.stringify(request)}).catch(()=>{})
}
function closeOriginToSurfaceOwner(owner,restoreFocus=true){
  if(originToSurfaceOwner.value!==owner)return false
  originToSurfaceOwner.value=null
  originToSurfacePlan.value=null;originToSurfaceStage.value=''
  globalThis.window?.removeEventListener('blur',owner.interrupt)
  globalThis.window?.removeEventListener('resize',owner.interrupt)
  owner.scope.document?.removeEventListener?.('focusin',owner.outside,true)
  owner.scope.document?.removeEventListener?.('pointerdown',owner.outside,true)
  if(owner.stage!=='commit')busy.value=false
  if(restoreFocus)void nextTick(()=>{
    if(!originToSurfaceOwner.value&&!nativeObjectSnapOwner.value&&!nativeObjectSnapOpen.value&&!objectDeleteCompeting()&&!originToSurfacePortalBlocked(null)&&owner.scope.canvas.isConnected&&
       owner.scope.canvas===host.value?.querySelector('canvas')&&owner.scope.canvas.ownerDocument===owner.scope.document&&
       [owner.scope.canvas,owner.scope.canvas.ownerDocument?.body].includes(owner.scope.canvas.ownerDocument?.activeElement))owner.scope.canvas.focus?.({preventScroll:true})
  })
  return true
}
function interruptOriginToSurface(owner=originToSurfaceOwner.value,restoreFocus=true){
  if(!owner||!closeOriginToSurfaceOwner(owner,restoreFocus))return false
  originToSurfaceGeneration++
  cancelOriginToSurfaceProof(owner.authority?.cancel()??originToSurfaceCancelCommand(owner.reply,owner.scope,owner.sequence))
  status.value=owner.stage==='commit'?'原点到质心（表面）已提交；结果需核验，请勿重复提交':'原点到质心（表面）预检或确认已取消；未写入存档'
  return true
}
// Do not compare fresh arrays by identity: the bool-normalized peer condition
// can be re-evaluated while the own portal mounts or the busy handoff occurs.
watch(()=>originToSurfaceOwner.value?[state.value,mesh.value,objectSelection.value,name.value,display.value,tool.value,
  vertexGroupDocumentEpoch.value,workspace.value,camera.value,projection.value,online.value,previewing.value,
  pendingFrame.value,inCamera.value,localTarget.value,numericTransform.value,readOnlyObject.value,objectDeleteOpen.value,
  nativeObjectSnapOwner.value,nativeObjectSnapOpen.value,state.value?.revision,state.value?.originToSurfaceEnabled,state.value?.scene,state.value?.frame,state.value?.timeline?.subframe,state.value?.originToSurfaceContext,mesh.value?.originToSurface,!!objectDeleteCompeting(false,false,false,false,false,false,false,false,false,true),menubarValue.value,host.value]:null,(now,old)=>{
  if(old&&now&&originToSurfaceOwner.value&&old.some((v,i)=>v!==now[i]))interruptOriginToSurface(originToSurfaceOwner.value,false)
},{flush:'sync'})
onUnmounted(()=>interruptOriginToSurface(originToSurfaceOwner.value,false))
async function runOriginToSurface(expectedKey){
  if(!expectedKey||originToSurfaceOwner.value||pointerAddModalPresent())return false
  const current=captureOriginToSurfaceScope(originToSurfaceLiveState())
  if(!current||current.key!==expectedKey)return false
  originToSurfaceGeneration++
  const scope=captureOriginToSurfaceScope(originToSurfaceLiveState()),sequence=++originToSurfaceSequence
  const request=originToSurfacePreflightCommand(scope,originToSurfaceLiveState(),sequence)
  if(!request)return false
  const owner={scope,sequence,stage:'preflight',reply:null,ready:null,authority:null}
  owner.interrupt=()=>interruptOriginToSurface(owner,false)
  owner.outside=e=>{
    if(scope.canvas.ownerDocument!==scope.document||!originToSurfaceOwnFocus(owner,scope.canvas,e.target)||e.type==='pointerdown'&&e.target===scope.canvas){
      if(e.type==='pointerdown'){e.preventDefault?.();e.stopImmediatePropagation?.()}
      interruptOriginToSurface(owner,false)
    }
  }
  originToSurfaceOwner.value=owner;busy.value=true
  globalThis.window?.addEventListener('blur',owner.interrupt)
  globalThis.window?.addEventListener('resize',owner.interrupt)
  scope.document?.addEventListener?.('focusin',owner.outside,true)
  scope.document?.addEventListener?.('pointerdown',owner.outside,true)
  originToSurfaceStage.value='正在核验原生三角面、表面积质心与保护数据…'
  status.value='正在核验原点到质心（表面）…';err.value=''
  try{
    const reply=await api('/api/preflight-origin-to-surface',{method:'POST',
      headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(request)})
    if(originToSurfaceOwner.value!==owner){cancelOriginToSurfaceProof(originToSurfaceCancelCommand(reply,scope,sequence));return false}
    owner.reply=reply
    const approval=acceptOriginToSurfacePreflight(reply,scope,originToSurfaceLiveState(true,false,owner),sequence)
    if(!approval){
      closeOriginToSurfaceOwner(owner)
      cancelOriginToSurfaceProof(originToSurfaceCancelCommand(reply,scope,sequence))
      status.value='原点到质心（表面）预检已过期或未通过；未写入存档';return false
    }
    // Store only the canonical approved envelope. Its native plan and token
    // are immutable while the user decides; never reread mutable transport data.
    owner.reply=Object.freeze({...approval.plan,revision:approval.revision,sequence:approval.sequence,proof:approval.proof})
    owner.ready=approval
    owner.stage='ready'
    originToSurfacePlan.value=approval.plan
    originToSurfaceStage.value='原生预检通过；等待明确确认（尚未写入）'
    status.value='原点到质心（表面）等待确认'
    return true
  }catch(error){
    if(closeOriginToSurfaceOwner(owner)){cancelOriginToSurfaceProof(originToSurfaceCancelCommand(owner.reply,scope,sequence));err.value=error?.message||'原生预检未通过';status.value='原点到质心（表面）未提交'}
    return false
  }
}
async function confirmOriginToSurface(intent){
  const owner=originToSurfaceOwner.value
  if(!owner||owner.stage!=='ready'||intent?.confirm!==true||intent?.sequence!==owner.sequence||intent?.plan!==originToSurfacePlan.value||owner.ready?.plan!==intent.plan)return false
  const portal=originToSurfacePortal(owner),doc=owner.scope.document
  const buttons=portal?.querySelectorAll?.('button.origin-to-surface-confirm'),apply=buttons?.[0]
  // Cancel is the autofocus default. Only the uniquely connected, enabled
  // Apply button itself may authorize the explicit confirmation. During
  // receipt verification the existing owned-portal focus guard remains
  // broader because Apply is disabled once the native request is pending.
  if(buttons?.length!==1||!apply?.isConnected||apply.ownerDocument!==doc||apply.disabled!==false||
    !portal.contains(apply)||doc.activeElement!==apply||
    !sameOriginToSurfaceScope(owner.scope,captureOriginToSurfaceScope(originToSurfaceLiveState(true,false,owner)))){interruptOriginToSurface(owner);return false}
  // The real Apply is disabled when COMMIT begins. Explicitly move focus
  // (never click) to the same actual connected Close button before that
  // render, otherwise a browser can drop focus to body. The button stays
  // present and enabled in both READY and COMMIT; receipt still requires
  // the real connected owned modal rather than accepting body/canvas.
  const closes=portal.querySelectorAll('button.origin-to-surface-close'),close=closes?.[0]
  if(closes?.length!==1||!close?.isConnected||close.ownerDocument!==doc||close.disabled!==false||
     !portal.contains(close)||typeof close.focus!=='function'){interruptOriginToSurface(owner);return false}
  close.focus({preventScroll:true})
  if(originToSurfaceOwner.value!==owner||originToSurfacePortal(owner)!==portal||doc.activeElement!==close||
     !sameOriginToSurfaceScope(owner.scope,captureOriginToSurfaceScope(originToSurfaceLiveState(true,false,owner)))){interruptOriginToSurface(owner);return false}
  // A deliberate dialog Apply alone hands the exclusive busy owner to edit.
  // No await between relinquishing busy and checking the single-use authority.
  busy.value=false
  const liveNow=allowBusy=>originToSurfaceLiveState(allowBusy,false,owner)
  const authority=createOriginToSurfaceAuthority({ready:owner.ready,scope:owner.scope,sequence:owner.sequence,confirmation:intent,liveNow})
  if(!authority){interruptOriginToSurface(owner);return false}
  owner.authority=Object.freeze({...authority,finish:()=>closeOriginToSurfaceOwner(owner)})
  owner.stage='commit'
  originToSurfaceStage.value='正在写入原生 Blender 存档…'
  const command=owner.authority.command
  try{
    const result=await edit(command.op,command.data,command.object,owner.authority)
    if(result!==true&&originToSurfaceOwner.value===owner){
      status.value='原点到质心（表面）已尝试提交；结果需核验，请勿重复提交'
    }
    return result
  }finally{if(closeOriginToSurfaceOwner(owner))cancelOriginToSurfaceProof(owner.authority.cancel())}
}


let originToVolumeGeneration=0,originToVolumeSequence=0,originToVolumeEntryTicket=null
const originToVolumePlan=shallowRef(null),originToVolumeStage=ref('')
const originToVolumeDraft=createOriginToVolumeUiDraft({enabled:true,certifiedRuntimes:[{version:[4,3,2],buildHash:null},{version:[5,3,1],buildHash:'6dba84d904e6'}],adapter:originToVolumeUiAdapter})
function originToVolumeLiveState(allowBusy=false,allowContext=false,owner=null,entry=null){
  const canvas=host.value?.querySelector('canvas'),search=entry==='search'&&opSearchOpen.value&&!menubarValue.value,menu=entry==='menu'&&menubarValue.value==='object'&&!opSearchOpen.value
  // Handoff is a read-only scope check. Actual leaf attempt independently
  // requires closed actual portals and canvas focus before it can issue.
  const prospective=entry==='handoff'||search||menu
  return {eligible:state.value?.originToVolumeEnabled===true&&online.value&&(allowBusy||!busy.value)&&
      (owner?originToVolumeOwner.value===owner:!originToVolumeOwner.value)&&!readOnlyObject.value&&!modelLocked.value&&
      !previewing.value&&pendingFrame.value===null&&!inCamera.value&&!localTarget.value&&!numericTransform.value&&!vp?.hasGrab()&&!vp?.isLassoSelecting?.()&&!vp?.isCircleSelecting?.()&&
      !nativeObjectSnapOwner.value&&!nativeObjectSnapOpen.value&&tool.value==='select'&&!objectDeleteOpen.value&&(!menubarValue.value||menu||entry==='handoff')&&
      (entry===null||prospective)&&!objectDeleteCompeting(search||entry==='handoff'&&opSearchOpen.value,allowContext,false,false,false,false,false,false,false,false,!!owner)&&!!canvas,
    state:state.value,mesh:mesh.value,object:name.value,selection:objectSelection.value,display:display.value,tool:tool.value,epoch:vertexGroupDocumentEpoch.value,
    generation:originToVolumeGeneration,workspace:workspace.value,camera:camera.value,projection:projection.value,canvas}
}
const originToVolumeMenuScope=computed(()=>state.value?.originToVolumeEnabled===true?originToVolumeDraft.capture(originToVolumeLiveState(false,false,null,menubarValue.value==='object'?'menu':null)):null)
function originToVolumeRefs(owner=null,entry=null){return [state.value,mesh.value,objectSelection.value,name.value,display.value,tool.value,vertexGroupDocumentEpoch.value,workspace.value,camera.value,projection.value,online.value,previewing.value,pendingFrame.value,inCamera.value,localTarget.value,numericTransform.value,readOnlyObject.value,modelLocked.value,objectDeleteOpen.value,nativeObjectSnapOwner.value,nativeObjectSnapOpen.value,state.value?.revision,state.value?.originToVolumeEnabled,state.value?.scene,state.value?.frame,state.value?.timeline?.subframe,state.value?.originToVolumeContext,mesh.value?.originToVolume,!!objectDeleteCompeting(entry==='search',false,false,false,false,false,false,false,false,false,!!owner),host.value]}
function launchOriginToVolumeEntry(entry,event=null){
  if(originToVolumeEntryTicket||!['menu','search'].includes(entry))return false
  const scope=originToVolumeDraft.capture(originToVolumeLiveState(false,false,null,entry)),doc=scope?.document,canvas=scope?.canvas
  if(!scope)return false
  let nativeTicket=null,allowed,sourceTrigger=null
  if(entry==='menu'){
    nativeTicket=originToVolumeDraft.menuTicket(scope,event);if(!nativeTicket)return false
    allowed=new Set([nativeTicket.root,nativeTicket.portal]);sourceTrigger=nativeTicket.trigger
  }else{
    const portals=[...doc.querySelectorAll('[role="dialog"][data-state="open"][data-origin-to-volume-entry="search"]')],portal=portals[0],open=[...doc.querySelectorAll(volumeOpenSelector)]
    const input=portal?.querySelector('[role="combobox"][aria-controls="op-search-options"]'),rows=portal?.querySelectorAll('[role="option"][id="os-origin-to-volume"]'),item=rows?.[0]
    if(portals.length!==1||!portal?.isConnected||open.length!==1||open[0]!==portal||rows?.length!==1||!item?.isConnected||!input?.isConnected||doc.activeElement!==input||!portal.contains(input)||!portal.contains(item))return false
    if(event?.type==='keydown'){if(event.key!=='Enter'||event.target!==input||event.isComposing||input.getAttribute('aria-activedescendant')!=='os-origin-to-volume')return false}
    else if(event?.type==='click'){if(!item.contains(event.target))return false}else return false
    allowed=new Set([portal])
  }
  const allowedFocus=target=>target===canvas||target===doc.body||target===sourceTrigger||target===nativeTicket?.child||[...allowed].some(p=>p.contains(target))
  const ticket={stale:false};originToVolumeEntryTicket=ticket
  const invalidate=()=>{ticket.stale=true;if(nativeTicket)originToVolumeDraft.observeMenu(nativeTicket,originToVolumeLiveState(false,false,null,'handoff'),{interrupt:true})}
  const inspect=()=>{if([...doc.querySelectorAll(volumeOpenSelector)].some(p=>!allowed.has(p)))invalidate();if(nativeTicket&&!ticket.stale&&!originToVolumeDraft.observeMenu(nativeTicket,originToVolumeLiveState(false,false,null,'handoff')))invalidate()}
  const obs=observeVolumePortals(doc,()=>allowed,invalidate)
  if(!obs){invalidate();originToVolumeEntryTicket=null;return false}
  const stop=watch(()=>[...originToVolumeRefs(null,entry),originToVolumeOwner.value,busy.value],(now,old)=>{if(old&&now.some((v,i)=>!Object.is(v,old[i])))invalidate()},{flush:'sync'})
  const stopPortal=watch([menubarValue,opSearchOpen],([menu,search])=>{if(menu||search)invalidate();else inspect()},{flush:'sync'})
  const focus=e=>{if(!allowedFocus(e.target))invalidate();else inspect()}
  doc.addEventListener('focusin',focus,true);doc.addEventListener('pointerdown',invalidate,true)
  globalThis.window?.addEventListener('blur',invalidate);globalThis.window?.addEventListener('resize',invalidate)
  if(entry==='menu'){event.preventDefault();menubarValue.value=''}else{executingSearch=true;opSearchOpen.value=false}
  void nextTick(()=>{
    let fresh=null
    try{
      obs.flush();inspect()
      if(originToVolumeEntryTicket===ticket&&!ticket.stale&&!menubarValue.value&&!opSearchOpen.value&&canvas.isConnected&&canvas.ownerDocument===doc&&canvas===host.value?.querySelector('canvas')&&doc.querySelectorAll(volumeOpenSelector).length===0&&allowedFocus(doc.activeElement)){
        canvas.focus({preventScroll:true});obs.flush()
        if(!ticket.stale&&doc.activeElement===canvas){const live=originToVolumeLiveState();fresh=nativeTicket?originToVolumeDraft.afterMenu(nativeTicket,live,{stale:false}):originToVolumeDraft.capture(live);if(!sameVolumeEntryScope(scope,fresh))fresh=null}
      }
    }finally{
      if(nativeTicket&&!fresh)originToVolumeDraft.afterMenu(nativeTicket,originToVolumeLiveState(),{stale:true})
      stop();stopPortal();obs.disconnect();doc.removeEventListener('focusin',focus,true);doc.removeEventListener('pointerdown',invalidate,true);globalThis.window?.removeEventListener('blur',invalidate);globalThis.window?.removeEventListener('resize',invalidate)
      if(originToVolumeEntryTicket===ticket)originToVolumeEntryTicket=null
      if(entry==='search')executingSearch=false
    }
    if(fresh&&!ticket.stale)void runOriginToVolume(fresh)
  });return true
}
function cancelOriginToVolumeProof(request){if(request)void api('/api/cancel-origin-to-volume',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(request)}).catch(()=>{})}
function closeOriginToVolumeOwner(owner,restore=true){
  if(originToVolumeOwner.value!==owner)return false
  owner.stop?.();owner.observer?.disconnect();owner.scope.document.removeEventListener('focusin',owner.outside,true);owner.scope.document.removeEventListener('pointerdown',owner.outside,true)
  globalThis.window?.removeEventListener('blur',owner.interrupt);globalThis.window?.removeEventListener('resize',owner.interrupt)
  originToVolumeOwner.value=null;originToVolumePlan.value=null;originToVolumeStage.value='';originToVolumeGeneration++
  if(owner.stage!=='commit')busy.value=false
  if(restore)void nextTick(()=>{const doc=owner.scope.document,canvas=owner.scope.canvas;if(!originToVolumeOwner.value&&!objectDeleteCompeting()&&!doc.querySelectorAll(volumeOpenSelector).length&&canvas.isConnected&&canvas===host.value?.querySelector('canvas')&&[canvas,doc.body].includes(doc.activeElement))canvas.focus({preventScroll:true})})
  return true
}
function interruptOriginToVolume(owner=originToVolumeOwner.value,restore=true,cancel=null){
  if(!owner||!closeOriginToVolumeOwner(owner,restore))return false
  cancelOriginToVolumeProof(cancel??owner.attempt.retire())
  status.value=owner.dispatched?'原点到质心（体积）已提交；结果需核验，请勿重复提交':'原点到质心（体积）预检或确认已取消；未写入存档';return true
}
function originToVolumeOwnPortal(owner){const doc=owner.scope.document,rows=[...doc.querySelectorAll('[role="dialog"][data-state="open"].origin-to-volume-dialog[data-origin-to-volume-owner="'+owner.sequence+'"]')];return rows.length===1&&rows[0].isConnected?rows[0]:null}
function observeOriginToVolumeOwner(owner,force=false){if(originToVolumeOwner.value!==owner)return false;const cancel=owner.attempt.observe(originToVolumeLiveState(true,false,owner),{interrupt:force});if(owner.attempt.stage()==='retired'){interruptOriginToVolume(owner,false,cancel);return false}return true}
async function runOriginToVolume(scope){
  if(!scope||originToVolumeOwner.value||pointerAddModalPresent())return false
  const live=originToVolumeLiveState(),sequence=++originToVolumeSequence,attempt=originToVolumeDraft.attempt(scope,live,sequence)
  if(!attempt)return false
  const owner={scope,sequence,attempt,stage:'preflight',ready:null,authority:null,portal:null,dispatched:false}
  owner.interrupt=()=>observeOriginToVolumeOwner(owner,true)
  owner.outside=e=>{const p=originToVolumeOwnPortal(owner);if(e.type==='pointerdown'&&!p?.contains(e.target)){e.preventDefault?.();e.stopImmediatePropagation?.();owner.interrupt()}else observeOriginToVolumeOwner(owner)}
  originToVolumeOwner.value=owner;busy.value=true
  owner.observer=observeVolumePortals(scope.document,()=>{const p=originToVolumeOwnPortal(owner);if(owner.portal&&owner.portal!==p)return null;if(p&&!owner.portal)owner.portal=p;return new Set(p?[p]:[])},owner.interrupt)
  if(!owner.observer){interruptOriginToVolume(owner,false);return false}
  owner.stop=watch(()=>[...originToVolumeRefs(owner),menubarValue.value,opSearchOpen.value],(now,old)=>{if(old&&now.some((v,i)=>!Object.is(v,old[i])))owner.interrupt()},{flush:'sync'})
  globalThis.window?.addEventListener('blur',owner.interrupt);globalThis.window?.addEventListener('resize',owner.interrupt)
  scope.document.addEventListener('focusin',owner.outside,true);scope.document.addEventListener('pointerdown',owner.outside,true)
  originToVolumeStage.value='正在核验原生封闭体积质心与保护数据…';status.value='正在核验原点到质心（体积）…';err.value=''
  try{
    const reply=await api('/api/preflight-origin-to-volume',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(attempt.request)})
    if(originToVolumeOwner.value===owner)owner.observer.flush()
    const approved=attempt.accept(reply,originToVolumeLiveState(true,false,owner));cancelOriginToVolumeProof(approved.cancel)
    if(originToVolumeOwner.value!==owner)return false
    if(!approved.ready){interruptOriginToVolume(owner);status.value='原点到体积质心预检已过期或未通过；未写入存档';return false}
    owner.ready=approved.ready;owner.stage='ready';originToVolumePlan.value=approved.ready.plan;originToVolumeStage.value='原生预检通过；等待明确确认（尚未写入）';status.value='原点到质心（体积）等待确认';return true
  }catch(error){if(interruptOriginToVolume(owner)){err.value=error?.message||'原生体积质心预检未通过'}return false}
}
async function confirmOriginToVolume(intent){
  const owner=originToVolumeOwner.value
  if(!owner||owner.stage!=='ready'||!owner.observer.flush()||originToVolumeOwner.value!==owner)return false
  const approved=owner.attempt.confirm(intent,originToVolumeLiveState(true,false,owner));cancelOriginToVolumeProof(approved.cancel)
  if(!approved.command||originToVolumeOwner.value!==owner){interruptOriginToVolume(owner);return false}
  owner.stage='commit';busy.value=false
  const command=approved.command
  const authority=Object.freeze({kind:'ORIGIN_VOLUME_MOVE',checkRequest:(op,data,object)=>{const ok=originToVolumeOwner.value===owner&&owner.observer.flush()&&owner.attempt.checkRequest({op,data,object,revision:state.value?.revision},originToVolumeLiveState(false,false,owner));if(ok)owner.dispatched=true;return ok},
    checkReceipt:r=>originToVolumeOwner.value===owner&&owner.observer.flush()&&owner.attempt.checkReceipt(r,originToVolumeLiveState(true,false,owner)),finish:()=>closeOriginToVolumeOwner(owner)})
  owner.authority=authority;originToVolumeStage.value='正在写入原生 Blender 存档…'
  try{const result=await edit(command.op,command.data,command.object,authority);if(result!==true&&originToVolumeOwner.value===owner)status.value='原点到体积质心已尝试提交；结果需核验，请勿重复提交';return result}
  finally{if(originToVolumeOwner.value===owner)interruptOriginToVolume(owner)}
}
onUnmounted(()=>{if(originToVolumeEntryTicket)originToVolumeEntryTicket.stale=true;interruptOriginToVolume(originToVolumeOwner.value,false)})

// CORE21 native stock Shade Auto Smooth first add: own angle parameter,
// explicit preflight and explicit one-use Apply. No preview mesh or normals.
let autoSmoothGeneration=0,autoSmoothOwnerId=0,autoSmoothSequence=0
const autoSmoothAngle=ref(autoSmoothDefaultAngle),autoSmoothAngleGeneration=ref(0)
const autoSmoothPlan=shallowRef(null),autoSmoothPhase=ref(''),autoSmoothStage=ref('')
function autoSmoothPortal(owner){
  return owner?globalThis.document?.querySelector('[role="dialog"][data-state="open"].auto-smooth-dialog[data-auto-smooth-owner="'+owner.id+'"]'):null
}
function autoSmoothPortalBlocked(owner){
  const omit=owner?':not(.auto-smooth-dialog[data-auto-smooth-owner="'+owner.id+'"])':''
  return !!globalThis.document?.querySelector('[role="dialog"][data-state="open"]'+omit+',[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]')
}
function autoSmoothOwnFocus(owner,canvas,target=canvas?.ownerDocument?.activeElement){
  return target===canvas||!!(owner&&autoSmoothPortal(owner)?.contains?.(target))
}
function autoSmoothLiveState(allowBusy=false,allowSearch=false,allowContext=false,owner=null,menuEntry=false){
  const canvas=host.value?.querySelector('canvas')
  // UI26 prospective menubar eligibility only; actual old owner and calls
  // still require the original closed-menu scope and exact proof.
  const menu=menuEntry===true&&menubarValue.value==='object'&&!opSearchOpen.value&&!allowBusy&&!allowSearch&&!allowContext&&!owner
  return {enabled:state.value?.objectAutoSmoothEnabled===true&&online.value&&(allowBusy||!busy.value)&&
    (owner?autoSmoothOwner.value===owner:!autoSmoothOwner.value)&&
    !readOnlyObject.value&&!previewing.value&&pendingFrame.value===null&&!inCamera.value&&
    !localTarget.value&&!numericTransform.value&&tool.value==='select'&&!objectDeleteOpen.value&&(!menubarValue.value||menu)&&
    (!menuEntry||menu)&&!objectDeleteCompeting(allowSearch,allowContext,false,false,false,false,!!owner)&&
    !!canvas&&(allowSearch||allowContext||menu||!autoSmoothPortalBlocked(owner)&&autoSmoothOwnFocus(owner,canvas)),
    state:state.value,mesh:mesh.value,object:name.value,selection:objectSelection.value,display:display.value,tool:tool.value,
    epoch:vertexGroupDocumentEpoch.value,generation:autoSmoothGeneration,workspace:workspace.value,camera:camera.value,
    projection:projection.value,canvas,angleDegrees:autoSmoothAngle.value,angleGeneration:autoSmoothAngleGeneration.value}
}
function cancelAutoSmoothProof(request){
  if(!request)return
  void api('/api/cancel-object-auto-smooth',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
    body:JSON.stringify(request)}).catch(()=>{})
}
function retireAutoSmoothAttempt(owner){
  const attempt=owner.attempt
  owner.attempt=null;autoSmoothPlan.value=null
  if(attempt?.authority)cancelAutoSmoothProof(attempt.authority.cancel())
  else if(attempt?.approval)cancelAutoSmoothProof(autoSmoothCancelApproved(attempt.approval,attempt.intent,attempt.sequence))
  // Pending response is cleaned up by its own awaited request, even if angle
  // changes back or a fresh attempt with a new sequence already exists.
}
function setAutoSmoothStage(owner,phase,text){
  owner.stage=phase;autoSmoothPhase.value=phase;autoSmoothStage.value=text
}
function closeAutoSmoothOwner(owner,restoreFocus=true,cancelProof=true){
  if(autoSmoothOwner.value!==owner)return false
  autoSmoothOwner.value=null
  if(cancelProof)retireAutoSmoothAttempt(owner)
  else {owner.attempt=null;autoSmoothPlan.value=null}
  autoSmoothPhase.value='';autoSmoothStage.value=''
  globalThis.window?.removeEventListener('blur',owner.interrupt)
  globalThis.window?.removeEventListener('resize',owner.interrupt)
  globalThis.document?.removeEventListener?.('focusin',owner.outside,true)
  globalThis.document?.removeEventListener?.('pointerdown',owner.outside,true)
  if(owner.stage!=='commit')busy.value=false
  if(restoreFocus)void nextTick(()=>{
    if(!autoSmoothOwner.value&&!objectDeleteCompeting()&&!autoSmoothPortalBlocked(null)&&owner.scope.canvas.isConnected&&
       owner.scope.canvas===host.value?.querySelector('canvas'))owner.scope.canvas.focus?.({preventScroll:true})
  })
  return true
}
function interruptAutoSmooth(owner=autoSmoothOwner.value,restoreFocus=true){
  if(!owner||!closeAutoSmoothOwner(owner,restoreFocus))return false
  autoSmoothGeneration++
  status.value=owner.stage==='commit'?'自动平滑着色已提交；结果需核验，请勿重复提交':'自动平滑着色已取消；未写入存档'
  return true
}
watch(()=>autoSmoothOwner.value?[state.value,mesh.value,objectSelection.value,name.value,display.value,tool.value,
  vertexGroupDocumentEpoch.value,workspace.value,camera.value,projection.value,online.value,previewing.value,
  pendingFrame.value,inCamera.value,localTarget.value,numericTransform.value,readOnlyObject.value,objectDeleteOpen.value,
  !!objectDeleteCompeting(false,false,false,false,false,false,true),menubarValue.value,host.value]:null,(now,old)=>{
  if(old&&now&&autoSmoothOwner.value&&old.some((v,i)=>v!==now[i]))interruptAutoSmooth(autoSmoothOwner.value,false)
},{flush:'sync'})
onUnmounted(()=>interruptAutoSmooth(autoSmoothOwner.value,false))
function openAutoSmooth(expectedKey){
  if(!expectedKey||autoSmoothOwner.value||pointerAddModalPresent())return false
  const current=captureAutoSmoothScope(autoSmoothLiveState())
  if(!current||current.key!==expectedKey)return false
  autoSmoothGeneration++
  const scope=captureAutoSmoothScope(autoSmoothLiveState())
  if(!scope)return false
  const owner={id:++autoSmoothOwnerId,scope,stage:'params',attempt:null}
  owner.interrupt=()=>interruptAutoSmooth(owner,false)
  owner.outside=e=>{
    if(!autoSmoothOwnFocus(owner,scope.canvas,e.target)||e.type==='pointerdown'&&e.target===scope.canvas&&autoSmoothPortal(owner)){
      // Keep the modal open for outside pointer input. Cancelling/detaching
      // on pointerdown could pass the subsequent click to the underlying UI.
      if(e.type==='pointerdown'){e.preventDefault?.();e.stopImmediatePropagation?.();return}
      interruptAutoSmooth(owner,false)
    }
  }
  autoSmoothAngle.value=autoSmoothDefaultAngle;autoSmoothAngleGeneration.value++
  autoSmoothOwner.value=owner;busy.value=true
  globalThis.window?.addEventListener('blur',owner.interrupt)
  globalThis.window?.addEventListener('resize',owner.interrupt)
  globalThis.document?.addEventListener?.('focusin',owner.outside,true)
  globalThis.document?.addEventListener?.('pointerdown',owner.outside,true)
  setAutoSmoothStage(owner,'params','选择角度并明确开始原生预检；尚未写入')
  status.value='自动平滑着色：等待角度预检';err.value=''
  return true
}
function changeAutoSmoothAngle(event){
  const owner=autoSmoothOwner.value
  if(!owner||event?.ownerId!==owner.id||owner.stage==='commit')return false
  retireAutoSmoothAttempt(owner)
  autoSmoothAngle.value=event.value;autoSmoothAngleGeneration.value++
  setAutoSmoothStage(owner,'params','角度已变化；请重新原生预检（尚未写入）')
  return true
}
async function preflightAutoSmooth(event){
  const owner=autoSmoothOwner.value
  if(!owner||event?.ownerId!==owner.id||owner.stage!=='params'||event?.angle!==autoSmoothAngle.value)return false
  const intent=captureAutoSmoothIntent(owner.scope,autoSmoothLiveState(true,false,false,owner)),sequence=++autoSmoothSequence
  const request=intent&&autoSmoothPreflightCommand(intent,autoSmoothLiveState(true,false,false,owner),sequence)
  if(!request)return false
  const attempt={intent,sequence,approval:null,authority:null}
  owner.attempt=attempt
  setAutoSmoothStage(owner,'pending','正在核验原生 stock、原始网格及角度…')
  status.value='正在核验自动平滑着色';err.value=''
  try{
    const reply=await api('/api/preflight-object-auto-smooth',{method:'POST',
      headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(request)})
    if(autoSmoothOwner.value!==owner||owner.attempt!==attempt){
      cancelAutoSmoothProof(autoSmoothCancelCommand(reply,intent,sequence));return false
    }
    const approval=acceptAutoSmoothPreflight(reply,intent,autoSmoothLiveState(true,false,false,owner),sequence)
    if(!approval){
      cancelAutoSmoothProof(autoSmoothCancelCommand(reply,intent,sequence))
      retireAutoSmoothAttempt(owner)
      setAutoSmoothStage(owner,'params','原生预检已过期或未通过；尚未写入')
      status.value='自动平滑着色未预检通过';return false
    }
    // Approval is the already deep-frozen canonical envelope. Never retain
    // the mutable transport reply while the user decides.
    attempt.approval=approval;autoSmoothPlan.value=approval.plan
    setAutoSmoothStage(owner,'ready','原生预检通过；等待明确确认（尚未写入）')
    status.value='自动平滑着色等待确认';return true
  }catch(error){
    if(autoSmoothOwner.value===owner&&owner.attempt===attempt){
      retireAutoSmoothAttempt(owner);setAutoSmoothStage(owner,'params','预检失败；尚未写入')
      err.value=error?.message||'原生预检未通过';status.value='自动平滑着色未提交'
    }
    return false
  }
}
async function confirmAutoSmooth(event){
  const owner=autoSmoothOwner.value,attempt=owner?.attempt
  if(!owner||owner.stage!=='ready'||!attempt?.approval||event?.ownerId!==owner.id||
     event.sequence!==attempt.sequence||event.plan!==autoSmoothPlan.value||event.confirm!==true)return false
  busy.value=false
  const liveNow=allowBusy=>autoSmoothLiveState(allowBusy,false,false,owner)
  const authority=createAutoSmoothAuthority({approval:attempt.approval,intent:attempt.intent,sequence:attempt.sequence,
    confirmation:{plan:event.plan,sequence:event.sequence,confirm:true},liveNow})
  if(!authority){interruptAutoSmooth(owner);return false}
  owner.authority=attempt.authority=Object.freeze({...authority,finish:()=>closeAutoSmoothOwner(owner,true,false)})
  setAutoSmoothStage(owner,'commit','正在写入原生 Blender 存档…')
  const command=owner.authority.command
  try{
    const result=await edit(command.op,command.data,command.object,owner.authority)
    if(result===true){mirror.value=true;propTab.value='mods'}
    else if(autoSmoothOwner.value===owner)status.value='自动平滑着色已尝试提交；结果需核验，请勿重复提交'
    return result
  }finally{closeAutoSmoothOwner(owner)}
}
const autoSmoothReadback=computed(()=>state.value?.objectAutoSmoothEnabled===true&&objectPicked.value?
  captureAutoSmoothReadback(state.value,mesh.value,name.value):null)
const autoSmoothReadbackUnavailable=computed(()=>objectPicked.value&&!autoSmoothReadback.value&&
  (mesh.value?.objectAutoSmoothStock!=null||mesh.value?.evaluated?.nativeNormalDigest!==undefined))

// CORE22 independent existing stock Angle panel transaction. No edits to first-add.
let stockAngleGeneration=0,stockAngleOwnerId=0,stockAngleSequence=0
const stockAngleButton=shallowRef(null),stockAngleDraft=ref(null),stockAngleDraftGeneration=ref(0)
const stockAnglePlan=shallowRef(null),stockAnglePhase=ref(''),stockAngleStage=ref('')
function stockAnglePortal(owner){
  return owner?globalThis.document?.querySelector('[role="dialog"][data-state="open"].stock-angle-dialog[data-stock-angle-owner="'+owner.id+'"]'):null
}
function stockAnglePortalBlocked(owner){
  const omit=owner?':not(.stock-angle-dialog[data-stock-angle-owner="'+owner.id+'"])':''
  return !!globalThis.document?.querySelector('[role="dialog"][data-state="open"]'+omit+',[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]')
}
function stockAngleOwnFocus(owner,target){
  const portal=stockAnglePortal(owner)
  return portal?!!portal.contains?.(target):target===stockAngleButton.value
}
function stockAngleLiveState(allowBusy=false,owner=null,requireFocus=true){
  const canvas=host.value?.querySelector('canvas'),button=stockAngleButton.value
  return {enabled:state.value?.objectAutoSmoothEnabled===true&&state.value?.objectAutoSmoothAngleEnabled===true&&
    online.value&&(allowBusy||!busy.value)&&(owner?stockAngleOwner.value===owner:!stockAngleOwner.value)&&
    propTab.value==='mods'&&objectPicked.value&&!modelLocked.value&&!readOnlyObject.value&&!previewing.value&&pendingFrame.value===null&&
    !inCamera.value&&!localTarget.value&&!numericTransform.value&&tool.value==='select'&&!objectDeleteOpen.value&&!menubarValue.value&&
    !objectDeleteCompeting(false,false,false,false,false,false,false,!!owner)&&!!canvas&&!!button&&
    (!requireFocus||!stockAnglePortalBlocked(owner)&&stockAngleOwnFocus(owner,button.ownerDocument?.activeElement)),
    state:state.value,mesh:mesh.value,object:name.value,selection:objectSelection.value,display:display.value,tool:tool.value,
    epoch:vertexGroupDocumentEpoch.value,generation:stockAngleGeneration,workspace:workspace.value,camera:camera.value,
    projection:projection.value,canvas,button,angleDegrees:stockAngleDraft.value,angleGeneration:stockAngleDraftGeneration.value}
}
const stockAngleEligible=computed(()=>!!captureStockAngleScope(stockAngleLiveState(false,null,false)))
function cancelStockAngleProof(request){
  if(!request)return
  void api('/api/cancel-object-auto-smooth-angle',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
    body:JSON.stringify(request)}).catch(()=>{})
}
function retireStockAngleAttempt(owner){
  const attempt=owner.attempt
  owner.attempt=null;stockAnglePlan.value=null
  if(attempt?.authority)cancelStockAngleProof(attempt.authority.cancel())
  else if(attempt?.ready)cancelStockAngleProof(stockAngleCancelApproved(attempt.ready,attempt.intent,attempt.sequence))
}
function setStockAngleStage(owner,phase,text){
  owner.stage=phase;stockAnglePhase.value=phase;stockAngleStage.value=text
}
function closeStockAngleOwner(owner,restoreFocus=true,cancelProof=true){
  if(stockAngleOwner.value!==owner)return false
  stockAngleOwner.value=null
  if(cancelProof)retireStockAngleAttempt(owner)
  else {owner.attempt=null;stockAnglePlan.value=null}
  stockAnglePhase.value='';stockAngleStage.value=''
  globalThis.window?.removeEventListener('blur',owner.interrupt)
  globalThis.window?.removeEventListener('resize',owner.interrupt)
  globalThis.document?.removeEventListener?.('focusin',owner.outside,true)
  globalThis.document?.removeEventListener?.('pointerdown',owner.outside,true)
  if(owner.stage!=='commit')busy.value=false
  if(restoreFocus)void nextTick(()=>{
    if(!stockAngleOwner.value&&!objectDeleteCompeting()&&!stockAnglePortalBlocked(null)&&
       owner.scope.button.isConnected&&stockAngleButton.value===owner.scope.button&&propTab.value==='mods'&&name.value===owner.scope.object)
      owner.scope.button.focus?.({preventScroll:true})
  })
  return true
}
function interruptStockAngle(owner=stockAngleOwner.value,restoreFocus=true){
  if(!owner||!closeStockAngleOwner(owner,restoreFocus))return false
  stockAngleGeneration++
  status.value=owner.stage==='commit'?'Angle 已尝试提交；结果需核验，请勿重复提交':'Angle 修改已取消；未写入存档'
  return true
}
watch(()=>stockAngleOwner.value?[state.value,mesh.value,objectSelection.value,name.value,display.value,tool.value,
  vertexGroupDocumentEpoch.value,workspace.value,propTab.value,camera.value,projection.value,online.value,previewing.value,
  pendingFrame.value,inCamera.value,localTarget.value,numericTransform.value,readOnlyObject.value,objectDeleteOpen.value,
  !!objectDeleteCompeting(false,false,false,false,false,false,false,true),menubarValue.value,host.value,stockAngleButton.value]:null,(now,old)=>{
  if(old&&now&&stockAngleOwner.value&&old.some((v,i)=>v!==now[i]))interruptStockAngle(stockAngleOwner.value,false)
},{flush:'sync'})
onUnmounted(()=>interruptStockAngle(stockAngleOwner.value,false))
function openStockAngle(event){
  if(stockAngleOwner.value||pointerAddModalPresent()||event?.currentTarget!==stockAngleButton.value)return false
  stockAngleButton.value?.focus?.({preventScroll:true})
  const current=captureStockAngleScope(stockAngleLiveState())
  if(!current)return false
  stockAngleGeneration++
  const scope=captureStockAngleScope(stockAngleLiveState())
  if(!scope)return false
  const owner={id:++stockAngleOwnerId,scope,stage:'params',attempt:null}
  owner.interrupt=()=>interruptStockAngle(owner,false)
  owner.outside=e=>{
    if(!stockAngleOwnFocus(owner,e.target)){
      if(e.type==='pointerdown'){e.preventDefault?.();e.stopImmediatePropagation?.();return}
      interruptStockAngle(owner,false)
    }
  }
  stockAngleDraft.value=null;stockAngleDraftGeneration.value++
  stockAngleOwner.value=owner;busy.value=true
  globalThis.window?.addEventListener('blur',owner.interrupt)
  globalThis.window?.addEventListener('resize',owner.interrupt)
  globalThis.document?.addEventListener?.('focusin',owner.outside,true)
  globalThis.document?.addEventListener?.('pointerdown',owner.outside,true)
  setStockAngleStage(owner,'params','输入新角度并开始原生核验；尚未写入')
  status.value='修改已有 Smooth by Angle：等待核验';err.value=''
  return true
}
function changeStockAngle(event){
  const owner=stockAngleOwner.value
  if(!owner||event?.ownerId!==owner.id||owner.stage==='commit')return false
  retireStockAngleAttempt(owner)
  stockAngleDraft.value=event.value;stockAngleDraftGeneration.value++
  setStockAngleStage(owner,'params','角度已变化；请重新原生核验（尚未写入）')
  return true
}
async function preflightStockAngle(event){
  const owner=stockAngleOwner.value
  if(!owner||event?.ownerId!==owner.id||owner.stage!=='params'||!Object.is(event?.angle,stockAngleDraft.value))return false
  const intent=captureStockAngleIntent(owner.scope,stockAngleLiveState(true,owner)),sequence=++stockAngleSequence
  const request=intent&&stockAnglePreflightCommand(intent,stockAngleLiveState(true,owner),sequence)
  if(!request)return false
  const attempt={intent,sequence,ready:null,authority:null}
  owner.attempt=attempt
  setStockAngleStage(owner,'pending','核验已有原生修改器及当前 Angle…')
  status.value='正在核验已有 Smooth by Angle';err.value=''
  try{
    const reply=await api('/api/preflight-object-auto-smooth-angle',{method:'POST',
      headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(request)})
    if(stockAngleOwner.value!==owner||owner.attempt!==attempt){
      cancelStockAngleProof(stockAngleCancelCommand(reply,intent,sequence));return false
    }
    const ready=acceptStockAnglePreflight(reply,intent,stockAngleLiveState(true,owner),sequence)
    if(!ready){
      cancelStockAngleProof(stockAngleCancelCommand(reply,intent,sequence));retireStockAngleAttempt(owner)
      setStockAngleStage(owner,'params','原生核验已过期或不支持；尚未写入')
      status.value='Angle 核验未通过';return false
    }
    attempt.ready=ready;stockAnglePlan.value=ready.approval.plan
    setStockAngleStage(owner,'ready','原生核验通过；等待明确应用（尚未写入）')
    status.value='Angle 等待应用';return true
  }catch(error){
    if(stockAngleOwner.value===owner&&owner.attempt===attempt){
      retireStockAngleAttempt(owner);setStockAngleStage(owner,'params','核验失败；尚未写入')
      err.value=error?.message||'原生核验未通过';status.value='Angle 未提交'
    }
    return false
  }
}
async function confirmStockAngle(event){
  const owner=stockAngleOwner.value,attempt=owner?.attempt
  if(!owner||owner.stage!=='ready'||!attempt?.ready||event?.ownerId!==owner.id||
     event.sequence!==attempt.sequence||event.plan!==stockAnglePlan.value||event.confirm!==true)return false
  busy.value=false
  const liveNow=allowBusy=>stockAngleLiveState(allowBusy,owner)
  const authority=createStockAngleAuthority({ready:attempt.ready,intent:attempt.intent,sequence:attempt.sequence,
    confirmation:{plan:event.plan,sequence:event.sequence,confirm:true},liveNow})
  if(!authority){interruptStockAngle(owner);return false}
  owner.authority=attempt.authority=Object.freeze({...authority,finish:()=>closeStockAngleOwner(owner,true,false)})
  setStockAngleStage(owner,'commit','正在写入原生 Blender 存档…')
  const command=owner.authority.command
  try{
    const result=await edit(command.op,command.data,command.object,owner.authority)
    if(result!==true&&stockAngleOwner.value===owner)status.value='Angle 已尝试提交；结果需核验，请勿重复提交'
    return result
  }finally{closeStockAngleOwner(owner)}
}

const objectContextMenu=ref(null)
function objectContextBlocked(reactiveOnly=false){
  return !!(menubarValue.value||modePieModalPresent(false,'object-context',reactiveOnly)||vp?.hasGrab())
}
function objectContextRoutePredicates(shade=captureObjectShadeScope(objectShadeLiveState(false,false,true)),keep=null,individual=null,activeSnap=null,geometryOrigin=null,autoSmooth=null,originToGeometry=null,originToSurface=null,originToVolume=null){
  const rows=state.value?.objects??[],selection=objectSelection.value,active=selection.active
  const row=rows.find(o=>o.name===active),m=mesh.value
  const target=!!row&&row.kind==='MESH'&&canSelectObject(row)&&selection.selected.includes(active)&&
    active===name.value&&m?.name===active&&!m.objectHidden
  const single=target&&selection.selected.length===1&&!localTarget.value
  // The native preview remains authoritative for dependency checks not in
  // the state payload. Disable known structural blockers before preview.
  const nonempty=Array.isArray(m?.count)&&m.count[0]>0
  const noChildren=!rows.some(o=>o.parent===active)
  const noModifiers=Array.isArray(m?.modifiers)&&m.modifiers.length===0
  const noPositionLocks=Array.isArray(m?.transformLocks?.position)&&m.transformLocks.position.every(v=>v===false)
  const base=single&&canDuplicate.value&&row.parent===null&&noChildren&&noModifiers&&nonempty&&noPositionLocks
  const duplicate=base&&Array.isArray(row.collections)&&row.collections.length===1
  const pair=joinPair.value,other=pair&&rows.find(o=>o.name===pair.source)
  const join=target&&!!pair&&pair.object===active&&!localTarget.value&&row.editable===true&&other?.editable===true&&
    row.parent===null&&other.parent===null&&Array.isArray(row.collections)&&row.collections.length===1&&
    Array.isArray(other.collections)&&other.collections.length===1&&row.collections[0]===other.collections[0]&&noModifiers
  const matrix=m?.matrix,cursor=state.value?.transformPivot?.cursorWorld
  const originMoved=Array.isArray(matrix)&&matrix.length===16&&matrix.every(Number.isFinite)&&
    Array.isArray(cursor)&&cursor.length===3&&cursor.every(Number.isFinite)&&
    Math.hypot(...cursor.map((v,i)=>v-matrix[i*4+3]))>1e-6
  const origin=base&&canApplyTransform.value&&Array.isArray(m.rotation)&&m.rotation.every(Number.isFinite)&&
    Array.isArray(m.scale)&&m.scale.length===3&&m.scale.every(v=>Number.isFinite(v)&&v>=1e-5&&v<=10000)&&originMoved
  // UI22 uses only verified native cursor snap semantics. The leaf
  // independently validates the exact visible/editable selected set (1–64)
  // and requires the raw native MEDIAN_POINT for Cursor to Selected.
  // The browser's synthetic pivotMode/nativePivot fallback is not evidence.
  const snap=target&&!localTarget.value&&canPlaceCursor.value&&
    Array.isArray(cursor)&&cursor.length===3&&cursor.every(v=>Number.isFinite(v)&&Math.abs(v)<=10000)
  return {JOIN:!!join,DUPLICATE:!!duplicate,DUPLICATE_LINKED:!!duplicate,
    RENAME:!!(single&&canRename.value&&!readOnlyObject.value&&!modelLocked.value),ORIGIN_CURSOR:!!origin,GEOMETRY_ORIGIN:!!geometryOrigin,ORIGIN_GEOMETRY:!!originToGeometry,ORIGIN_CENTER_OF_MASS:!!originToSurface,ORIGIN_CENTER_OF_VOLUME:!!originToVolume,
    DELETE:!!captureObjectDeleteScope(objectDeleteLiveState(false,false,true)),
    SHADE_SMOOTH:objectShadeAllowed(shade,true),SHADE_FLAT:objectShadeAllowed(shade,false),SHADE_AUTO_SMOOTH:!!autoSmooth,
    SNAP_SELECTION_CURSOR_OFFSET:!!keep&&!!snap,
    SNAP_SELECTION_CURSOR:!!individual&&!!snap,
    SNAP_SELECTION_ACTIVE:!!activeSnap&&!!snap,
    SNAP_CURSOR_SELECTED:!!snap&&state.value?.transformPivot?.mode==='MEDIAN_POINT',SNAP_CURSOR_ACTIVE:!!snap,
    SNAP_CURSOR_ORIGIN:!!snap&&display.value==='object'&&state.value?.cursorOriginReset?.needed===true}
}
function captureObjectContextScope(){
  const shade=captureObjectShadeScope(objectShadeLiveState(false,false,true))
  const keep=state.value?.objectKeepOffsetEnabled===true?captureKeepOffsetScope(objectKeepOffsetLiveState(false,true)):null
  const individual=state.value?.objectIndividualSnapEnabled===true?captureIndividualSnapScope(objectIndividualSnapLiveState(false,true)):null
  const activeSnap=state.value?.objectActiveSnapEnabled===true?captureActiveSnapScope(objectActiveSnapLiveState(false,true)):null
  const geometryOrigin=state.value?.geometryOriginEnabled===true?captureGeometryOriginScope(geometryOriginLiveState(false,true)):null
  const autoSmooth=state.value?.objectAutoSmoothEnabled===true?captureAutoSmoothScope(autoSmoothLiveState(false,false,true)):null
  const originToGeometry=state.value?.originToGeometryEnabled===true?captureOriginToGeometryScope(originToGeometryLiveState(false,true)):null
  const originToSurface=state.value?.originToSurfaceEnabled===true?captureOriginToSurfaceScope(originToSurfaceLiveState(false,true)):null
  const originToVolume=state.value?.originToVolumeEnabled===true?originToVolumeDraft.capture(originToVolumeLiveState(false,true)):null
  return captureObjectContext({enabled:!!(state.value&&online.value&&!busy.value&&
    !previewing.value&&pendingFrame.value===null&&!inCamera.value&&!numericTransform.value&&!objectContextBlocked(true)),
    display:display.value,tool:tool.value,revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,
    workspace:workspace.value,camera:camera.value,projection:projection.value,localTarget:localTarget.value,
    selection:objectSelection.value,objects:state.value?.objects,allowed:objectContextRoutePredicates(shade,keep,individual,activeSnap,geometryOrigin,autoSmooth,originToGeometry,originToSurface,originToVolume),
    nativePivotMode:state.value?.transformPivot?.mode,
    cursorOriginReset:state.value?.cursorOriginReset,cursorWorld:state.value?.transformPivot?.cursorWorld,objectShadeState:shade?[shade.object,shade.faceCount,shade.smoothCount]:null,keepOffsetKey:keep?.key??null,individualSnapKey:individual?.key??null,activeSnapKey:activeSnap?.key??null,geometryOriginKey:geometryOrigin?.key??null,autoSmoothKey:autoSmooth?.key??null,originToGeometryKey:originToGeometry?.key??null,originToSurfaceKey:originToSurface?.key??null,originToVolumeKey:originToVolume?volumeScopeFingerprint(originToVolume):null})
}
const objectContextScope=computed(captureObjectContextScope)
function sameObjectContextIntent(intent,scope=objectContextScope.value){
  return !!intent&&intent.state===state.value&&intent.mesh===mesh.value&&intent.selection===objectSelection.value&&
    intent.scene===state.value?.scene&&intent.frame===state.value?.frame&&intent.name===name.value&&
    intent.canvas===host.value?.querySelector('canvas')&&sameObjectContext(intent.scope,scope)
}
function cancelObjectContext(intent){
  if(objectContextRequest.value===intent)objectContextRequest.value=null
}
// Ref identity (not merely serialized equality), scene/frame and exact
// selected names/active; synchronous cancellation makes ABA stale forever.
// The closed context menu does not scan scene rows or preflight eligibility.
// Track the request alone until an actual open, then observe the exact scope.
watch(()=>objectContextRequest.value?[captureObjectContextScope(),state.value,mesh.value,objectSelection.value,name.value,host.value]:null,live=>{
  const intent=objectContextRequest.value
  if(intent&&!sameObjectContextIntent(intent,live?.[0]??null)){
    objectContextRequest.value=null;objectContextMenu.value?.close({restoreFocus:false})
  }
},{flush:'sync'})
function openObjectContext(event){
  const canvas=host.value?.querySelector('canvas'),scope=captureObjectContextScope()
  if(!canvas||canvas.ownerDocument?.activeElement!==canvas||objectContextRequest.value||
    !canOpenObjectContext(event,{canvas,scope,blocked:objectContextBlocked()})||!objectContextMenu.value)return false
  const intent=Object.freeze({scope,canvas,state:state.value,mesh:mesh.value,selection:objectSelection.value,
    name:name.value,scene:state.value?.scene,frame:state.value?.frame})
  if(!objectContextMenu.value.openAt({viewport:canvas,clientX:event.clientX,clientY:event.clientY,request:intent,scope}))return false
  objectContextRequest.value=intent
  return true
}
async function acceptObjectContext(kind,intent,choice=null){
  if(!intent||objectContextRequest.value!==intent)return false
  let volumeBridge=null
  if(kind==='ORIGIN_CENTER_OF_VOLUME'){
    const doc=intent.canvas.ownerDocument
    if(!choice||choice.document!==doc||doc.activeElement!==intent.canvas){objectContextRequest.value=null;return false}
    // The component still holds its bridge during this synchronous call.
    // Install the App bridge before consuming that one-shot choice.
    volumeBridge=createVolumeRmbBridge(doc,choice.portals,intent.canvas,globalThis.window)
    if(!volumeBridge||!objectContextMenu.value?.consumeVolumeChoice?.(choice,intent)){
      volumeBridge?.disconnect();objectContextRequest.value=null;return false
    }
  }
  try{
    await nextTick()
    if(volumeBridge&&(!volumeBridge.flush()||choice.document.activeElement!==intent.canvas||choice.document.querySelectorAll(volumeOpenSelector).length)){if(objectContextRequest.value===intent)objectContextRequest.value=null;return false}
  }finally{volumeBridge?.disconnect()}
  if(objectContextRequest.value!==intent)return false
  // Re-capture at call time, even if shallow source metadata was replaced
  // in place; a cached computed scope is not sufficient write authority.
  const scope=captureObjectContextScope()
  const childRoutes=['ORIGIN_CURSOR','GEOMETRY_ORIGIN','ORIGIN_GEOMETRY','ORIGIN_CENTER_OF_MASS','ORIGIN_CENTER_OF_VOLUME'].includes(kind)?objectContextOriginAllowed:
    ['SNAP_SELECTION_CURSOR','SNAP_SELECTION_CURSOR_OFFSET','SNAP_SELECTION_ACTIVE','SNAP_CURSOR_SELECTED','SNAP_CURSOR_ORIGIN','SNAP_CURSOR_ACTIVE'].includes(kind)?objectContextSnapAllowed:objectContextAllowed
  const permitted=childRoutes(scope),original=childRoutes(intent.scope)
  const valid=!!(sameObjectContextIntent(intent,scope)&&!objectContextBlocked()&&
    intent.canvas.ownerDocument?.activeElement===intent.canvas&&permitted.includes(kind)&&original.includes(kind))
  // Releasing just this menu BEFORE invoking the established handler is
  // necessary for normal CORE13 scope/nonce generation and modal ownership.
  objectContextRequest.value=null
  if(!valid)return false
  if(kind==='JOIN')return openJoin()
  if(kind==='DUPLICATE')return openDuplicate(false,false)
  if(kind==='DUPLICATE_LINKED')return openDuplicate(true,false)
  if(kind==='RENAME')return openRename()
  if(kind==='GEOMETRY_ORIGIN')return runGeometryOrigin(intent.scope.geometryOrigin)
  if(kind==='ORIGIN_GEOMETRY')return runOriginToGeometry(intent.scope.originToGeometry)
  if(kind==='ORIGIN_CENTER_OF_MASS')return runOriginToSurface(intent.scope.originToSurface)
  if(kind==='ORIGIN_CENTER_OF_VOLUME'){const volume=originToVolumeDraft.capture(originToVolumeLiveState());return volume&&volumeScopeFingerprint(volume)===intent.scope.originToVolume?runOriginToVolume(volume):false}
  if(kind==='ORIGIN_CURSOR')return openOriginToCursor()
  if(kind==='DELETE')return openObjectDelete()
  if(kind==='SHADE_AUTO_SMOOTH')return openAutoSmooth(intent.scope.autoSmooth)
  if(kind==='SHADE_SMOOTH'||kind==='SHADE_FLAT')return runObjectShading(kind==='SHADE_SMOOTH')
  // SNAP is a parent, never a command. Only a verified child commits
  // existing cursor_place targets using the exact frozen selection.
  if(kind==='SNAP_SELECTION_CURSOR_OFFSET')return runKeepOffset(intent.scope.keep)
  if(kind==='SNAP_SELECTION_CURSOR')return runIndividualSnap(intent.scope.individual)
  if(kind==='SNAP_SELECTION_ACTIVE')return runActiveSnap(intent.scope.activeSnap)
  if(kind==='SNAP_CURSOR_SELECTED')return edit('cursor_place',{target:'OBJECT_SELECTION',objects:[...intent.scope.selected]})
  if(kind==='SNAP_CURSOR_ACTIVE')return edit('cursor_place',{target:'OBJECT_ACTIVE',active:intent.scope.active,objects:[...intent.scope.selected]})
  if(kind==='SNAP_CURSOR_ORIGIN')return edit('cursor_place',{target:'ORIGIN_MATRIX'})
  return false
}


// UI25 independent, explicit browser-session mode; old Shift+S remains the
// default and Edit mode always uses the unchanged legacy branch.
// Native Snap refs are initialized before any gated CORE23 scope evaluation.
let nativeObjectSnapSequence=0
const nativeObjectSnapStyle=computed(()=>nativeObjectSnapOwner.value?.placement?{
  left:nativeObjectSnapOwner.value.placement.x+'px',top:nativeObjectSnapOwner.value.placement.y+'px',width:pieSize.width+'px',height:pieSize.height+'px'}:null)
function toggleNativeObjectSnapMode(){
  if(display.value!=='object'||busy.value||nativeObjectSnapOwner.value)return false
  nativeObjectSnapMode.value=!nativeObjectSnapMode.value
  return true
}
function captureNativeObjectSnapIntent(){
  const canvas=host.value?.querySelector('canvas')
  if(!nativeObjectSnapMode.value||display.value!=='object'||!canvas||canvas.ownerDocument?.activeElement!==canvas||
     busy.value||pointerAddModalPresent()||objectDeleteCompeting())return null
  const context=captureObjectContextScope()
  const keep=state.value?.objectKeepOffsetEnabled===true?captureKeepOffsetScope(objectKeepOffsetLiveState()):null
  const individual=state.value?.objectIndividualSnapEnabled===true?captureIndividualSnapScope(objectIndividualSnapLiveState()):null
  const active=state.value?.objectActiveSnapEnabled===true?captureActiveSnapScope(objectActiveSnapLiveState()):null
  return captureNativeObjectSnap({state:state.value,mesh:mesh.value,selection:objectSelection.value,canvas,context,keep,individual,active})
}
function nativeObjectSnapPortal(owner){
  return owner?.scope.canvas.ownerDocument?.querySelector('[role="dialog"][data-state="open"][data-native-object-snap-owner="'+owner.id+'"]')
}
function clearNativeObjectSnapOwner(owner,restoreFocus=false){
  if(nativeObjectSnapOwner.value!==owner)return false
  const canvas=owner.scope.canvas,doc=canvas.ownerDocument
  nativeObjectSnapOwner.value=null;nativeObjectSnapOpen.value=false
  owner.stop?.()
  doc.removeEventListener('focusin',owner.outside,true);doc.removeEventListener('pointerdown',owner.outside,true)
  globalThis.window?.removeEventListener('blur',owner.interrupt);globalThis.window?.removeEventListener('resize',owner.interrupt)
  busy.value=false
  if(restoreFocus)void nextTick(()=>{
    if(!nativeObjectSnapOwner.value&&!busy.value&&!pointerAddModalPresent()&&canvas.isConnected&&canvas===host.value?.querySelector('canvas')&&
      (doc.activeElement===doc.body||doc.activeElement===canvas||owner.portal?.contains(doc.activeElement)))canvas.focus({preventScroll:true})
  })
  return true
}
function cancelNativeObjectSnap(owner=nativeObjectSnapOwner.value){
  if(!owner||nativeObjectSnapOwner.value!==owner)return false
  owner.stage='cancelled'
  return clearNativeObjectSnapOwner(owner,true)
}
function nativeObjectSnapOpenChanged(open){
  if(!open)cancelNativeObjectSnap()
}
function nativeObjectSnapReturnFocus(event){event.preventDefault()}
function openNativeObjectSnap(){
  if(nativeObjectSnapOwner.value||nativeObjectSnapOpen.value||busy.value)return false
  const scope=captureNativeObjectSnapIntent()
  if(!scope)return false
  const canvas=scope.canvas,doc=canvas.ownerDocument
  const owner={id:++nativeObjectSnapSequence,scope,stage:'open',portal:null,
    placement:host.value?snapPieLayout(host.value.getBoundingClientRect(),snapPointer):null}
  owner.interrupt=()=>cancelNativeObjectSnap(owner)
  owner.outside=e=>{
    if(nativeObjectSnapOwner.value!==owner)return
    const portal=nativeObjectSnapPortal(owner)??owner.portal
    if(owner.stage==='open'&&portal)owner.portal=portal
    const inside=!!portal?.contains(e.target)
    if(owner.stage==='handoff'){
      if(e.type==='pointerdown'||!(inside||e.target===canvas||e.target===doc.body))cancelNativeObjectSnap(owner)
    }else if(!inside&&!(e.target===canvas&&!portal&&e.type==='focusin')){
      if(e.type==='pointerdown'){e.preventDefault?.();e.stopImmediatePropagation?.()}
      cancelNativeObjectSnap(owner)
    }
  }
  // The existing busy gate prevents every App edit while the pie owns the
  // scope, including the mount/close gaps. No old snapDialog state is reused.
  busy.value=true;nativeObjectSnapOwner.value=owner;nativeObjectSnapOpen.value=true
  owner.stop=watch(()=>[state.value,mesh.value,objectSelection.value,name.value,display.value,tool.value,vertexGroupDocumentEpoch.value,
    state.value?.scene,state.value?.frame,state.value?.timeline?.subframe,state.value?.objectKeepOffsetEnabled,
    state.value?.objectIndividualSnapEnabled,state.value?.objectActiveSnapEnabled,workspace.value,camera.value,projection.value,online.value,
    busy.value,previewing.value,pendingFrame.value,inCamera.value,localTarget.value,numericTransform.value,readOnlyObject.value,
    nativeObjectSnapMode.value,menubarValue.value,!!objectDeleteCompeting(),host.value],(now,old)=>{
      if(old&&now.some((v,i)=>!Object.is(v,old[i])))cancelNativeObjectSnap(owner)
    },{flush:'sync'})
  globalThis.window?.addEventListener('blur',owner.interrupt);globalThis.window?.addEventListener('resize',owner.interrupt)
  doc.addEventListener('focusin',owner.outside,true);doc.addEventListener('pointerdown',owner.outside,true)
  return true
}
function routeNativeObjectSnapShortcut(event){
  // null means use existing shortcut. false means native mode intercepted
  // the stroke outside its focused main canvas; leave the event alone and
  // never fall through to a legacy action. true consumes valid native input.
  if(display.value!=='object'||!nativeObjectSnapMode.value)return null
  if(event?.code!=='KeyS'||event.shiftKey!==true||event.ctrlKey||event.altKey||event.metaKey||event.defaultPrevented||event.isComposing||event.keyCode===229)return false
  const canvas=host.value?.querySelector('canvas')
  if(!canvas||event.target!==canvas||canvas.ownerDocument?.activeElement!==canvas)return false
  if(!event.repeat)openNativeObjectSnap()
  return true
}
function chooseNativeObjectSnap(id,event){
  const owner=nativeObjectSnapOwner.value
  if(!owner||owner.stage!=='open'||!nativeObjectSnapOpen.value||!busy.value||!nativeObjectSnapAction(owner.scope,id))return false
  const canvas=owner.scope.canvas,doc=canvas.ownerDocument,portal=nativeObjectSnapPortal(owner)
  const button=event?.currentTarget
  const openPortals=[...doc.querySelectorAll('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]')]
  if(!portal||!portal.isConnected||openPortals.length!==1||openPortals[0]!==portal||
    !button||button.disabled||button!==portal.querySelector('[data-native-snap-slot="'+id+'"]')||
    !portal.contains(doc.activeElement)||!portal.contains(button))return false
  owner.portal=portal;owner.stage='handoff';nativeObjectSnapOpen.value=false
  void nextTick(()=>{
    if(nativeObjectSnapOwner.value!==owner||owner.stage!=='handoff')return
    const focused=doc.activeElement
    if(pointerAddModalPresent()||!canvas.isConnected||canvas!==host.value?.querySelector('canvas')||
       !(focused===doc.body||focused===canvas||portal.contains(focused))){cancelNativeObjectSnap(owner);return}
    canvas.focus({preventScroll:true})
    if(nativeObjectSnapOwner.value!==owner||doc.activeElement!==canvas){cancelNativeObjectSnap(owner);return}
    // Release only the busy owned by this popup. No await before exact fresh
    // normal-scope verification and invocation of its established handler.
    if(!clearNativeObjectSnapOwner(owner,false))return
    const fresh=captureNativeObjectSnapIntent()
    if(!sameNativeObjectSnap(owner.scope,fresh))return
    const action=nativeObjectSnapAction(fresh,id)
    if(!action)return
    if(action.kind==='keep')void runKeepOffset(action.key)
    else if(action.kind==='individual')void runIndividualSnap(action.key)
    else if(action.kind==='active')void runActiveSnap(action.key)
    else void edit(action.op,action.data)
  })
  return true
}
onUnmounted(()=>{if(nativeObjectSnapOwner.value)clearNativeObjectSnapOwner(nativeObjectSnapOwner.value,false)})

// UI26: only the three existing certified object shading operations. This
// ticket never sends an RPC or changes a proof. It transfers one actual
// top-level Reka Object menu item to the established closed-menu handler.
let objectShadeMenuTicket=null
function objectShadeMenuScope(kind,prospective=true){
  if(!['smooth','auto','flat'].includes(kind)||display.value!=='object'||opSearchOpen.value||
     (prospective?menubarValue.value!=='object':!!menubarValue.value)||nativeObjectSnapOwner.value||nativeObjectSnapOpen.value||
     !objectPicked.value||modelLocked.value||!online.value||busy.value||vp?.hasGrab()||vp?.isLassoSelecting?.()||vp?.isCircleSelecting?.()||objectDeleteCompeting())return null
  const canvas=host.value?.querySelector('canvas'),doc=canvas?.ownerDocument
  if(!canvas?.isConnected||!doc||!prospective&&(doc.activeElement!==canvas||pointerAddModalPresent()))return null
  const scope=kind==='auto'?captureAutoSmoothScope(autoSmoothLiveState(false,false,false,null,prospective)):
    captureObjectShadeScope(objectShadeLiveState())
  // CORE16 native operators can remove Smooth-by-Angle. The verified
  // contract prohibits all modifiers, so refuse contradictory/missing
  // published stack metadata here even if a stale shade counter says ready.
  if(!scope||kind!=='auto'&&(!objectShadeAllowed(scope,kind==='smooth')||!['4.3.2','5.3.1'].includes(scope.state.version)||
     !Array.isArray(scope.mesh.modifiers)||scope.mesh.modifiers.length!==0||!Array.isArray(scope.mesh.modifierInfo)||scope.mesh.modifierInfo.length!==0))return null
  return Object.freeze({kind,scope,canvas,doc,subframe:state.value?.timeline?.subframe})
}
function objectShadeMenuWitness(captured){
  // Copy the received publication at click (including signed zero) rather
  // than rely solely on its shallow object identity or the displayed normals.
  // This is an entry-staleness witness, never a geometry or native proof.
  const {scope,kind}=captured,mesh=scope.mesh
  try{return JSON.stringify([scope.state.scene,scope.state.frame,scope.state.timeline?.subframe,
    scope.state.version,scope.state.buildHash,scope.selection.selected,scope.selection.active,
    mesh.count,mesh.vertices,mesh.edges,mesh.faces,mesh.tri,mesh.hidden,mesh.matrix,mesh.position,mesh.rotation,mesh.scale,
    mesh.modifiers,mesh.modifierInfo,mesh.sharpEdges,mesh.transformLocks,kind==='auto'?[mesh.objectAutoSmooth,scope.state.objectAutoSmoothCapability,scope.state.objectAutoSmoothContext]:mesh.objectShade],
    (_key,v)=>Object.is(v,-0)?['UI26:negative-zero']:v)}catch{return null}
}
function sameObjectShadeMenuScope(before,after){
  return !!before&&!!after&&before.kind===after.kind&&before.canvas===after.canvas&&before.doc===after.doc&&
    Object.is(before.subframe,after.subframe)&&(before.kind==='auto'?sameAutoSmoothScope(before.scope,after.scope):sameObjectShadeScope(before.scope,after.scope))
}
function objectShadeMenuReturnFocus(event){
  // Reka FocusScope emits from the very content being unmounted. Do not
  // alter its ordinary close behavior for any other Object menu action.
  if(objectShadeMenuTicket&&event?.target===objectShadeMenuTicket.portal)event.preventDefault()
}
function launchObjectShadeMenu(kind,event){
  if(objectShadeMenuTicket||event?.type!=='menu.itemSelect'||event.defaultPrevented||typeof event.preventDefault!=='function')return false
  const captured=objectShadeMenuScope(kind),canvas=captured?.canvas,doc=captured?.doc
  if(!captured||typeof doc.querySelectorAll!=='function')return false
  const all='[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]'
  const marker='[role="menu"][data-state="open"][data-reka-menubar-content][data-object-shade-menu="main"]'
  const portals=[...doc.querySelectorAll(all)],own=[...doc.querySelectorAll(marker)]
  const triggers=[...doc.querySelectorAll('[role="menuitem"][data-object-shade-trigger="object"]')]
  const portal=own[0],trigger=triggers[0],itemMarker='[role="menuitem"][data-object-shade-action="'+kind+'"]'
  const items=portal?.querySelectorAll(itemMarker),item=items?.[0]
  // Select events are Reka CustomEvents, not click events (target may be
  // null). The actual focused row and aria-linked root supply provenance.
  if(own.length!==1||portals.length!==1||portals[0]!==portal||triggers.length!==1||!portal?.isConnected||!trigger?.isConnected||
     !portal.id||!trigger.id||trigger.getAttribute('aria-controls')!==portal.id||portal.getAttribute('aria-labelledby')!==trigger.id||
     items?.length!==1||!item?.isConnected||item.hasAttribute('data-disabled')||item.getAttribute('aria-disabled')==='true'||
     doc.activeElement!==item||!portal.contains(item))return false
  const witness=objectShadeMenuWitness(captured)
  if(witness===null)return false
  const ticket={portal,stale:false}
  objectShadeMenuTicket=ticket
  const invalidate=()=>{ticket.stale=true}
  const allowedFocus=target=>target===canvas||target===doc.body||target===trigger||portal.contains(target)
  const outside=e=>{if(!allowedFocus(e.target))invalidate()}
  const stop=watch(()=>[state.value,mesh.value,objectSelection.value,name.value,display.value,tool.value,
    state.value?.revision,state.value?.scene,state.value?.frame,state.value?.timeline?.subframe,state.value?.objectShadeEnabled,
    state.value?.objectAutoSmoothEnabled,state.value?.objectAutoSmoothCapability,state.value?.objectAutoSmoothContext,
    mesh.value?.objectShade,mesh.value?.objectAutoSmooth,vertexGroupDocumentEpoch.value,workspace.value,camera.value,projection.value,
    online.value,busy.value,previewing.value,pendingFrame.value,inCamera.value,localTarget.value,numericTransform.value,readOnlyObject.value,
    objectPicked.value,modelLocked.value,nativeObjectSnapOwner.value,nativeObjectSnapOpen.value,autoSmoothOwner.value,
    !!objectDeleteCompeting(),host.value],(now,old)=>{if(old&&now.some((v,i)=>!Object.is(v,old[i])))invalidate()},{flush:'sync'})
  const stopPortal=watch([menubarValue,opSearchOpen],([menu,search])=>{if(menu||search)invalidate()},{flush:'sync'})
  doc.addEventListener('focusin',outside,true);doc.addEventListener('pointerdown',invalidate,true)
  globalThis.window?.addEventListener('blur',invalidate);globalThis.window?.addEventListener('resize',invalidate)
  // Prevent the delayed Reka close callback from closing a newer menu.
  event.preventDefault();menubarValue.value=''
  void nextTick(()=>{
    let fresh=null
    try{
      if(objectShadeMenuTicket===ticket&&!ticket.stale&&!menubarValue.value&&!opSearchOpen.value&&canvas.isConnected&&
         canvas.ownerDocument===doc&&canvas===host.value?.querySelector('canvas')&&!doc.querySelectorAll(all).length&&allowedFocus(doc.activeElement)){
        canvas.focus({preventScroll:true})
        if(!ticket.stale&&doc.activeElement===canvas)fresh=objectShadeMenuScope(kind,false)
      }
    }finally{
      stop();stopPortal();doc.removeEventListener('focusin',outside,true);doc.removeEventListener('pointerdown',invalidate,true)
      globalThis.window?.removeEventListener('blur',invalidate);globalThis.window?.removeEventListener('resize',invalidate)
      if(objectShadeMenuTicket===ticket)objectShadeMenuTicket=null
    }
    if(ticket.stale||!sameObjectShadeMenuScope(captured,fresh)||witness!==objectShadeMenuWitness(fresh))return
    if(kind==='auto')void openAutoSmooth(captured.scope.key)
    else void runObjectShading(kind==='smooth')
  })
  return true
}
onUnmounted(()=>{if(objectShadeMenuTicket)objectShadeMenuTicket.stale=true})

// UI27: native Object group layout, reusing only existing bounded actions.
// This ticket is entrance provenance/staleness, not a new edit or native proof.
const objectGroupKinds=Object.freeze(['duplicate','linked','join','reveal','hide','hide-unselected','delete','preserve'])
const objectGroupVisibilityKinds=Object.freeze(['reveal','hide','hide-unselected'])
let objectGroupMenuTicket=null
function objectGroupDeleteRows(version){
  // Native 5.3 reverses the 4.3 Delete pair. Unknown runtimes have no
  // claimed Global layout; Global is never an action or ordinary fallback.
  return version==='5.3.1'?['global','delete']:version==='4.3.2'?['delete','global']:['delete']
}
function objectGroupMenuScope(kind,prospective=true){
  if(!objectGroupKinds.includes(kind)||display.value!=='object'||tool.value!=='select'||opSearchOpen.value||
     (prospective?menubarValue.value!=='object':!!menubarValue.value)||objectShadeMenuTicket||nativeObjectSnapOwner.value||nativeObjectSnapOpen.value||
     !online.value||busy.value||previewing.value||pendingFrame.value!==null||inCamera.value||localTarget.value||numericTransform.value||
     objectDeleteOpen.value||objectDeleteCompeting()||vp?.hasGrab()||vp?.isLassoSelecting?.()||vp?.isCircleSelecting?.())return null
  // Join and view-layer Hide legitimately allow multi-selection, where
  // global modelLocked and objectPicked intentionally denote singleton edits.
  if(readOnlyObject.value||['duplicate','linked','delete','preserve'].includes(kind)&&modelLocked.value)return null
  const source=state.value,m=mesh.value,selection=objectSelection.value,canvas=host.value?.querySelector('canvas'),doc=canvas?.ownerDocument
  const rows=source?.objects,chosen=selection?.selected,active=selection?.active
  if(!source||!Number.isSafeInteger(source.revision)||source.revision<0||typeof source.scene!=='string'||!Number.isFinite(source.frame)||!Array.isArray(rows)||!Array.isArray(chosen)||new Set(chosen).size!==chosen.length||
     !chosen.every(n=>typeof n==='string'&&n.length>0)||!rows.every(r=>r&&typeof r.name==='string'&&r.name.length>0)||new Set(rows.map(r=>r.name)).size!==rows.length||
     !canvas?.isConnected||!doc||!prospective&&(doc.activeElement!==canvas||pointerAddModalPresent()))return null
  const safeVisible=r=>r?.kind==='MESH'&&r.editable===true&&r.hidden===false&&r.viewportHidden===false&&r.viewportGloballyHidden===false&&r.selectableInView===true
  const activeRow=rows.find(r=>r.name===active),selectedRows=chosen.map(n=>rows.find(r=>r.name===n))
  if((active!==null&&!activeRow)||selectedRows.some(r=>!r))return null
  let nativeDelete=null,pair=null,targets=null
  if(kind==='duplicate'||kind==='linked'||kind==='join'){
    if((kind!=='join'&&!objectPicked.value)||active!==name.value||m?.name!==active||!chosen.includes(active)||!selectedRows.every(safeVisible)||
       m.editable!==true||m.tooLarge===true||m.meshUsers!==1||!Array.isArray(m.modifierInfo)||m.modifierInfo.length!==0)return null
    // Use the previously certified RMB predicate and old dialog eligibility.
    // Native preview remains the authority for backend dependencies.
    const allowed=objectContextRoutePredicates(null,null,null,null,null,null,null)
    if(kind==='join'){
      pair=joinPair.value
      if(!allowed.JOIN||!pair||chosen.length!==2||pair.object!==active||pair.source!==chosen.find(n=>n!==active))return null
    }else{
      // Native Duplicate refuses any location lock; a missing, short or
      // sparse published lock tuple is not evidence of three unlocked axes.
      const locks=m.transformLocks?.position
      if(!canDuplicate.value||chosen.length!==1||!(kind==='linked'?allowed.DUPLICATE_LINKED:allowed.DUPLICATE)||
         !Array.isArray(locks)||locks.length!==3||![0,1,2].every(i=>Object.hasOwn(locks,i)&&locks[i]===false))return null
    }
  }else if(kind==='hide'||kind==='hide-unselected'){
    if(!canHideObjects.value||!chosen.length||chosen.length>64||!selectedRows.every(safeVisible)||
       !Array.isArray(hideObjectTargets.value)||hideObjectTargets.value.length!==chosen.length||hideObjectTargets.value.some((n,i)=>n!==chosen[i]))return null
    if(kind==='hide-unselected'){
      const candidates=rows.filter(r=>r.kind==='MESH'&&r.editable===true&&r.hidden===false&&!chosen.includes(r.name))
      if(!canHideUnselectedObjects.value||candidates.length<1||candidates.length>64)return null
    }
    targets=Object.freeze([...hideObjectTargets.value])
  }else if(kind==='reveal'){
    if(!canRevealObjects.value)return null
    // This is a published known eligibility witness, NOT a fabricated
    // native reveal target list. The old backend discovers real targets.
    targets=Object.freeze(rows.filter(r=>r.kind==='MESH'&&r.editable===true&&r.viewportHidden===true&&r.viewportGloballyHidden===false).map(r=>r.name))
    if(!targets.length||targets.length>64)return null
  }else{
    if(!objectPicked.value||source.objectDeleteEnabled!==true)return null
    nativeDelete=captureObjectDeleteScope(objectDeleteLiveState())
    const info=m?.materialSlotInfo
    if(!nativeDelete||!!nativeDelete.material!==(kind==='preserve')||info?.block!==null||!Array.isArray(info.slots)||
       info.slots.length!==(kind==='preserve'?1:0))return null
  }
  return Object.freeze({kind,source,mesh:m,selection,selectedArray:chosen,rowsRef:rows,objectRows:Object.freeze([...rows]),canvas,doc,activeRow,pair:pair?Object.freeze({...pair}):null,targets,nativeDelete,
    name:name.value,epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value,camera:camera.value,projection:projection.value,
    revision:source.revision,scene:source.scene,frame:source.frame,subframe:source.timeline?.subframe})
}
function objectGroupMenuWitness(captured){
  if(!captured)return null
  const {source,mesh,selection,pair,targets,nativeDelete}=captured
  // Raw received publication, not inferred geometry or proof. Bind all rows
  // (visibility/ownership/collection) and existing active source pose/cage.
  try{return JSON.stringify([source.version,source.buildHash,source.scene,source.frame,source.timeline?.subframe,source.objectDeleteEnabled,source.materialPreserveEnabled,
    source.objects,source.context,source.objectSelection,selection.selected,selection.active,pair,targets,mesh?.name,mesh?.count,mesh?.vertices,mesh?.edges,mesh?.faces,mesh?.hidden,
    mesh?.tri,mesh?.triNormals,mesh?.sharpEdges,mesh?.seamEdges,mesh?.faceMaterialKeys,mesh?.materialColors,mesh?.evaluated,
    mesh?.matrix,mesh?.position,mesh?.rotation,mesh?.scale,mesh?.modifiers,mesh?.modifierInfo,mesh?.transformLocks,mesh?.objectHidden,mesh?.meshUsers,mesh?.materialSlotInfo,nativeDelete?.material],
    (_key,v)=>Object.is(v,-0)?['UI27:negative-zero']:v)}catch{return null}
}
function sameObjectGroupMenuScope(a,b){
  return !!a&&!!b&&['kind','source','mesh','selection','selectedArray','rowsRef','canvas','doc','activeRow','name','epoch','workspace','camera','projection','revision','scene','frame','subframe'].every(k=>Object.is(a[k],b[k]))&&
    a.objectRows.length===b.objectRows.length&&a.objectRows.every((r,i)=>r===b.objectRows[i])&&
    (!a.nativeDelete&&!b.nativeDelete||!!a.nativeDelete&&!!b.nativeDelete&&sameObjectDeleteScope(a.nativeDelete,b.nativeDelete))
}
function objectGroupMenuReturnFocus(event){
  // Merge with the original UI26 close listener; unrelated close is unchanged.
  if(objectGroupMenuTicket?.portals.includes(event?.target))event.preventDefault()
}
function launchObjectGroupMenu(kind,event){
  if(objectGroupMenuTicket||event?.type!=='menu.itemSelect'||event.defaultPrevented||typeof event.preventDefault!=='function')return false
  const captured=objectGroupMenuScope(kind),canvas=captured?.canvas,doc=captured?.doc
  if(!captured||typeof doc.querySelectorAll!=='function')return false
  const all='[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]'
  const marker=value=>'[role="menu"][data-state="open"][data-reka-menubar-content][data-object-group-menu="'+value+'"]'
  const main=[...doc.querySelectorAll(marker('main'))],roots=[...doc.querySelectorAll('[role="menuitem"][data-object-group-trigger="object"]')]
  const root=main[0],rootTrigger=roots[0],open=[...doc.querySelectorAll(all)],sub=objectGroupVisibilityKinds.includes(kind)
  const parent=[root],triggers=[rootTrigger]
  const linked=(portal,trigger)=>portal?.isConnected&&trigger?.isConnected&&!!portal.id&&!!trigger.id&&trigger.getAttribute('aria-controls')===portal.id&&portal.getAttribute('aria-labelledby')===trigger.id
  if(main.length!==1||roots.length!==1||!linked(root,rootTrigger))return false
  let portal=root
  if(sub){
    const children=[...doc.querySelectorAll(marker('show-hide'))],childTriggers=[...root.querySelectorAll('[role="menuitem"][data-reka-menubar-subtrigger][data-object-group-trigger="show-hide"]')]
    const child=children[0],trigger=childTriggers[0]
    if(children.length!==1||childTriggers.length!==1||!linked(child,trigger)||!root.contains(trigger)||child===root)return false
    portal=child;parent.push(child);triggers.push(trigger)
  }
  if(open.length!==parent.length||parent.some(p=>!open.includes(p)))return false
  const items=portal.querySelectorAll('[role="menuitem"][data-object-group-action="'+kind+'"]'),item=items[0]
  if(items.length!==1||!item?.isConnected||item.hasAttribute('data-disabled')||item.getAttribute('aria-disabled')==='true'||doc.activeElement!==item||!portal.contains(item))return false
  const witness=objectGroupMenuWitness(captured);if(witness===null)return false
  const ticket={portals:parent,stale:false};objectGroupMenuTicket=ticket
  const invalidate=()=>{ticket.stale=true}
  const allowedFocus=target=>target===canvas||target===doc.body||triggers.includes(target)||parent.some(p=>p.contains(target))
  const outside=e=>{if(!allowedFocus(e.target))invalidate()}
  const stop=watch(()=>[state.value,mesh.value,objectSelection.value,name.value,display.value,tool.value,state.value?.revision,state.value?.scene,state.value?.frame,state.value?.timeline?.subframe,
    state.value?.objectDeleteEnabled,state.value?.materialPreserveEnabled,vertexGroupDocumentEpoch.value,workspace.value,camera.value,projection.value,
    online.value,busy.value,previewing.value,pendingFrame.value,inCamera.value,localTarget.value,numericTransform.value,readOnlyObject.value,objectPicked.value,modelLocked.value,
    nativeObjectSnapOwner.value,nativeObjectSnapOpen.value,objectDeleteOpen.value,!!objectDeleteCompeting(),host.value],(now,old)=>{if(old&&now.some((v,i)=>!Object.is(v,old[i])))invalidate()},{flush:'sync'})
  const stopPortal=watch([menubarValue,opSearchOpen],([menu,search])=>{if(menu||search)invalidate()},{flush:'sync'})
  doc.addEventListener('focusin',outside,true);doc.addEventListener('pointerdown',invalidate,true)
  globalThis.window?.addEventListener('blur',invalidate);globalThis.window?.addEventListener('resize',invalidate)
  event.preventDefault();menubarValue.value=''
  void nextTick(()=>{
    let fresh=null
    try{
      if(objectGroupMenuTicket===ticket&&!ticket.stale&&!menubarValue.value&&!opSearchOpen.value&&!doc.querySelectorAll(all).length&&
         canvas.isConnected&&canvas.ownerDocument===doc&&canvas===host.value?.querySelector('canvas')&&allowedFocus(doc.activeElement)){
        canvas.focus({preventScroll:true})
        if(!ticket.stale&&doc.activeElement===canvas)fresh=objectGroupMenuScope(kind,false)
      }
    }finally{
      stop();stopPortal();doc.removeEventListener('focusin',outside,true);doc.removeEventListener('pointerdown',invalidate,true)
      globalThis.window?.removeEventListener('blur',invalidate);globalThis.window?.removeEventListener('resize',invalidate)
      if(objectGroupMenuTicket===ticket)objectGroupMenuTicket=null
    }
    if(ticket.stale||!sameObjectGroupMenuScope(captured,fresh)||witness!==objectGroupMenuWitness(fresh))return
    if(kind==='duplicate'||kind==='linked')void openDuplicate(kind==='linked',false)
    else if(kind==='join')void openJoin()
    else if(kind==='hide')void hideSelectedObjects()
    else if(kind==='hide-unselected')void hideUnselectedObjects()
    else if(kind==='reveal')void revealHiddenObjects()
    else if(kind==='delete'||kind==='preserve')void openObjectDelete()
  })
  return true
}
onUnmounted(()=>{if(objectGroupMenuTicket)objectGroupMenuTicket.stale=true})

// UI28 native Object > Snap is a separate menubar entry, NOT the legacy
// Shift+S or the optional UI25 pie. Reuse the already issued UI25 scope and
// existing CORE15/17/18/19/UI22 actions; this entry owns no native proof.
const objectMenuSnapIds=Object.freeze({SNAP_SELECTION_GRID:'selection-grid',SNAP_SELECTION_CURSOR:'selection-cursor',
  SNAP_SELECTION_CURSOR_OFFSET:'selection-cursor-offset',SNAP_SELECTION_ACTIVE:'selection-active',SNAP_CURSOR_SELECTED:'cursor-selection',
  SNAP_CURSOR_ORIGIN:'cursor-origin',SNAP_CURSOR_GRID:'cursor-grid',SNAP_CURSOR_ACTIVE:'cursor-active'})
const objectMenuSnapRows=Object.freeze(objectContextSnapRows.map(row=>Object.freeze({...row,id:objectMenuSnapIds[row.kind]})))
let objectMenuSnapTicket=null
function captureObjectMenuSnapIntent(prospective=true){
  if(display.value!=='object'||tool.value!=='select'||opSearchOpen.value||
     (prospective?menubarValue.value!=='object':!!menubarValue.value)||objectShadeMenuTicket||objectGroupMenuTicket||
     nativeObjectSnapOwner.value||nativeObjectSnapOpen.value||!online.value||busy.value||previewing.value||pendingFrame.value!==null||
     inCamera.value||localTarget.value||numericTransform.value||readOnlyObject.value||objectDeleteOpen.value||objectDeleteCompeting()||
     vp?.hasGrab()||vp?.isLassoSelecting?.()||vp?.isCircleSelecting?.())return null
  const source=state.value,m=mesh.value,selection=objectSelection.value,canvas=host.value?.querySelector('canvas'),doc=canvas?.ownerDocument
  const chosen=selection?.selected,rows=source?.objects,contextRows=source?.context
  if(!source||!['4.3.2','5.3.1'].includes(source.version)||!Number.isSafeInteger(source.revision)||source.revision<0||
     typeof source.scene!=='string'||!source.scene||!Number.isSafeInteger(source.frame)||source.timeline?.frame!==source.frame||
     !Number.isFinite(source.timeline?.subframe)||Math.fround(source.timeline.subframe)!==source.timeline.subframe||source.timeline.subframe<0||source.timeline.subframe>1||
     !['MEDIAN_POINT','BOUNDING_BOX_CENTER','ACTIVE_ELEMENT','INDIVIDUAL_ORIGINS','CURSOR'].includes(source.transformPivot?.mode)||
     !canvas?.isConnected||!doc||!prospective&&(doc.activeElement!==canvas||pointerAddModalPresent())||
     !Array.isArray(chosen)||chosen.length<1||chosen.length>64||!Array.from({length:chosen.length},(_,i)=>Object.hasOwn(chosen,i)&&typeof chosen[i]==='string'&&chosen[i].length>0).every(Boolean)||new Set(chosen).size!==chosen.length||
     !Array.isArray(rows)||!Array.from({length:rows.length},(_,i)=>Object.hasOwn(rows,i)&&!!rows[i]&&typeof rows[i].name==='string').every(Boolean)||new Set(rows.map(r=>r.name)).size!==rows.length||
     selection.active!==name.value||m!==source.mesh||m?.name!==selection.active||!chosen.includes(selection.active))return null
  // The old three live-state functions deliberately refuse any open menu.
  // For this PROSPECTIVE entry only, the explicit outer checks above cover
  // every non-menu gate (including all proof owners), and the existing
  // live state supplies exact refs/generation/metadata. No proof/commit
  // path consumes the prospective enabled value. After closing, evaluate
  // the unchanged normal live functions with their ordinary focus guards.
  const proof=(gate,owner,live,capture)=>{
    if(source[gate]!==true||owner)return null
    const l=live(false,prospective)
    return capture(prospective?{...l,enabled:true}:l)
  }
  const keep=proof('objectKeepOffsetEnabled',objectKeepOffsetOwner.value,objectKeepOffsetLiveState,captureKeepOffsetScope)
  const individual=proof('objectIndividualSnapEnabled',objectIndividualSnapOwner.value,objectIndividualSnapLiveState,captureIndividualSnapScope)
  const active=proof('objectActiveSnapEnabled',objectActiveSnapOwner.value,objectActiveSnapLiveState,captureActiveSnapScope)
  const routes=objectContextRoutePredicates(null,keep,individual,active,null,null,null)
  // Isolate Snap from unrelated Object menu capability keys.
  const allowed=Object.fromEntries(Object.entries(routes).filter(([k])=>k.startsWith('SNAP_')))
  const context=captureObjectContext({enabled:true,display:display.value,tool:tool.value,revision:source.revision,epoch:vertexGroupDocumentEpoch.value,
    workspace:workspace.value,camera:camera.value,projection:projection.value,localTarget:localTarget.value,selection,objects:rows,allowed,
    nativePivotMode:source.transformPivot.mode,cursorOriginReset:source.cursorOriginReset,cursorWorld:source.transformPivot.cursorWorld,
    keepOffsetKey:keep?.key??null,individualSnapKey:individual?.key??null,activeSnapKey:active?.key??null})
  const intent=captureNativeObjectSnap({state:source,mesh:m,selection,canvas,context,keep,individual,active})
  if(!intent)return null
  return Object.freeze({intent,doc,nativeSelection:source.objectSelection,selectionArray:chosen,rows,refs:Object.freeze([...rows]),
    contextRows,contextRefs:Array.isArray(contextRows)?Object.freeze([...contextRows]):null})
}
const objectMenuSnapScope=computed(()=>captureObjectMenuSnapIntent())
function objectMenuSnapWitness(captured){
  if(!captured)return null
  const {state:s,mesh:m,selection}=captured.intent
  // Received publication only. No mean, grid step, pose or geometry is
  // synthesized on the client; native-origin witnesses come from UI25.
  try{return JSON.stringify([s.version,s.buildHash,s.scene,s.frame,s.timeline?.subframe,s.objectSelection,s.transformPivot,s.cursorOriginReset,
    s.objectKeepOffsetEnabled,s.objectIndividualSnapEnabled,s.objectActiveSnapEnabled,s.objectKeepOffsetContext,s.objectIndividualSnapContext,s.objectActiveSnapContext,
    s.objects,s.context,selection.selected,selection.active,m.name,m.count,m.matrix,m.position,m.rotation,m.scale,m.transformLocks,m.modifiers,m.modifierInfo],
    (_k,v)=>Object.is(v,-0)?['UI28:negative-zero']:v)}catch{return null}
}
function sameObjectMenuSnapIntent(a,b){
  const list=(x,y)=>x===null&&y===null||!!x&&!!y&&x.length===y.length&&x.every((r,i)=>r===y[i])
  return !!a&&!!b&&a.doc===b.doc&&a.nativeSelection===b.nativeSelection&&a.selectionArray===b.selectionArray&&a.rows===b.rows&&a.contextRows===b.contextRows&&
    list(a.refs,b.refs)&&list(a.contextRefs,b.contextRefs)&&sameNativeObjectSnap(a.intent,b.intent)
}
function objectMenuSnapReturnFocus(event){
  if(objectMenuSnapTicket?.portals.includes(event?.target))event.preventDefault()
}
function launchObjectMenuSnap(id,event){
  if(objectMenuSnapTicket||event?.type!=='menu.itemSelect'||event.defaultPrevented||typeof event.preventDefault!=='function')return false
  const captured=captureObjectMenuSnapIntent(),canvas=captured?.intent.canvas,doc=captured?.doc
  if(!captured||!nativeObjectSnapAction(captured.intent,id)||typeof doc.querySelectorAll!=='function')return false
  const all='[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]'
  const marker=value=>'[role="menu"][data-state="open"][data-reka-menubar-content][data-object-snap-menu="'+value+'"]'
  const mains=[...doc.querySelectorAll(marker('main'))],subs=[...doc.querySelectorAll(marker('snap'))],triggers=[...doc.querySelectorAll('[role="menuitem"][data-object-snap-trigger="object"]')]
  const root=mains[0],portal=subs[0],rootTrigger=triggers[0]
  const children=root?.querySelectorAll('[role="menuitem"][data-reka-menubar-subtrigger][data-object-snap-trigger="snap"]'),childTrigger=children?.[0]
  const linked=(p,t)=>p?.isConnected&&t?.isConnected&&!!p.id&&!!t.id&&t.getAttribute('aria-controls')===p.id&&p.getAttribute('aria-labelledby')===t.id
  const open=[...doc.querySelectorAll(all)]
  if(mains.length!==1||subs.length!==1||triggers.length!==1||children?.length!==1||!linked(root,rootTrigger)||!linked(portal,childTrigger)||
     root===portal||!root.contains(childTrigger)||open.length!==2||!open.includes(root)||!open.includes(portal))return false
  const items=portal.querySelectorAll('[role="menuitem"][data-object-snap-action="'+id+'"]'),item=items[0]
  if(items.length!==1||!item?.isConnected||item.hasAttribute('data-disabled')||item.getAttribute('aria-disabled')==='true'||doc.activeElement!==item||!portal.contains(item))return false
  const witness=objectMenuSnapWitness(captured);if(witness===null)return false
  const ticket={portals:[root,portal],stale:false};objectMenuSnapTicket=ticket
  const invalidate=()=>{ticket.stale=true}
  const allowedFocus=target=>target===canvas||target===doc.body||target===rootTrigger||target===childTrigger||root.contains(target)||portal.contains(target)
  const outside=e=>{if(!allowedFocus(e.target))invalidate()}
  const stop=watch(()=>[state.value,mesh.value,objectSelection.value,name.value,display.value,tool.value,vertexGroupDocumentEpoch.value,workspace.value,camera.value,projection.value,
    state.value?.revision,state.value?.scene,state.value?.frame,state.value?.timeline?.subframe,state.value?.objectKeepOffsetEnabled,state.value?.objectIndividualSnapEnabled,state.value?.objectActiveSnapEnabled,
    state.value?.transformPivot,state.value?.cursorOriginReset,state.value?.objectKeepOffsetContext,state.value?.objectIndividualSnapContext,state.value?.objectActiveSnapContext,
    online.value,busy.value,previewing.value,pendingFrame.value,inCamera.value,localTarget.value,numericTransform.value,readOnlyObject.value,objectDeleteOpen.value,
    nativeObjectSnapOwner.value,nativeObjectSnapOpen.value,objectKeepOffsetOwner.value,objectIndividualSnapOwner.value,objectActiveSnapOwner.value,!!objectDeleteCompeting(),host.value],(now,old)=>{
      if(old&&now.some((v,i)=>!Object.is(v,old[i])))invalidate()
    },{flush:'sync'})
  const stopPortal=watch([menubarValue,opSearchOpen],([menu,search])=>{if(menu||search)invalidate()},{flush:'sync'})
  doc.addEventListener('focusin',outside,true);doc.addEventListener('pointerdown',invalidate,true)
  globalThis.window?.addEventListener('blur',invalidate);globalThis.window?.addEventListener('resize',invalidate)
  event.preventDefault();menubarValue.value=''
  void nextTick(()=>{
    let fresh=null
    try{
      if(objectMenuSnapTicket===ticket&&!ticket.stale&&!menubarValue.value&&!opSearchOpen.value&&!doc.querySelectorAll(all).length&&
         canvas.isConnected&&canvas.ownerDocument===doc&&canvas===host.value?.querySelector('canvas')&&allowedFocus(doc.activeElement)){
        canvas.focus({preventScroll:true})
        if(!ticket.stale&&doc.activeElement===canvas)fresh=captureObjectMenuSnapIntent(false)
      }
    }finally{
      stop();stopPortal();doc.removeEventListener('focusin',outside,true);doc.removeEventListener('pointerdown',invalidate,true)
      globalThis.window?.removeEventListener('blur',invalidate);globalThis.window?.removeEventListener('resize',invalidate)
      if(objectMenuSnapTicket===ticket)objectMenuSnapTicket=null
    }
    if(ticket.stale||!sameObjectMenuSnapIntent(captured,fresh)||witness!==objectMenuSnapWitness(fresh))return
    const action=nativeObjectSnapAction(fresh.intent,id);if(!action)return
    if(action.kind==='keep')void runKeepOffset(action.key)
    else if(action.kind==='individual')void runIndividualSnap(action.key)
    else if(action.kind==='active')void runActiveSnap(action.key)
    else void edit(action.op,action.data)
  })
  return true
}
onUnmounted(()=>{if(objectMenuSnapTicket)objectMenuSnapTicket.stale=true})

// UI30 native Object Select: isolated read-only cold operation. The new
// separate scope route must return a server-qualified capability. User mode
// is opt-in and independent of capability, so a refusal never falls back.
const nativeSelectMode=ref(false),nativeSelectCapability=shallowRef(null),nativeSelectSession=ref(null)
// Distinct verified quad lane is intentionally absent in the current
// server boot gate. The existing V1 opt-in still owns its original path.
const nativeSelectQuadActive=ref(false),nativeSelectQuadEpoch=ref(0),nativeSelectQuadAuthEpoch=ref(0)
const nativeSelectLoading=ref(false),nativeSelectMenuValue=ref(''),nativeSelectTicket=shallowRef(null),nativeSelectMenuRetired=ref(false)
const nativeSelectHeader=ref(null),nativeSelectTrigger=ref(null),nativeSelectContent=ref(null)
const nativeSelectRendered=shallowRef(null),nativeSelectRenderEpoch=ref(0),nativeSelectSelectionEpoch=ref(0),nativeSelectFocusEpoch=ref(0)
const nativeSelectRowsDom=new Map()
let nativeSelectScopeIntent=0,nativeSelectCapabilityAuth=null,nativeSelectSessionAuth=null,nativeSelectScopeAbort=null,nativeSelectViewportStop=null,nativeSelectDisposed=false,nativeSelectOwnClose=false
const nativeSelectElement=x=>{const e=x?.$el??x;return e?.nodeType===1?e:null}
function nativeSelectRowRef(action,x){const e=nativeSelectElement(x);if(e)nativeSelectRowsDom.set(action,e);else nativeSelectRowsDom.delete(action)}
function nativeSelectActualCanvas(){return host.value?.querySelector('canvas')??null}
function nativeSelectBlocked(){
  return !!objectDeleteCompeting()||!!objectDeleteOpen.value||!!nativeObjectSnapOwner.value||nativeObjectSnapOpen.value||!!menubarValue.value
}
function nativeSelectRead(){
  const canvas=nativeSelectActualCanvas(),stamp=nativeSelectMode.value?vp?.readNativeObjectSelectionRender?.():null
  const actual=!!stamp&&stamp===nativeSelectRendered.value&&stamp.canvas===canvas&&stamp.mesh===mesh.value&&stamp.selection===objectSelection.value
  const cap=nativeSelectCapabilityAuth===auth?nativeSelectCapability.value:null
  return {activated:nativeSelectMode.value,display:display.value,tool:tool.value,online:online.value,state:state.value,mesh:mesh.value,
    selection:objectSelection.value,capability:cap,workspace:workspace.value,layout:activeLayout.value,camera:camera.value,projection:projection.value,
    host:host.value,canvas,header:nativeSelectElement(nativeSelectHeader.value),renderedIds:actual?stamp.ids:null,selectableIds:inversionObjects.value,
    documentEpoch:vertexGroupDocumentEpoch.value,selectionEpoch:nativeSelectSelectionEpoch.value,renderEpoch:nativeSelectRenderEpoch.value,focusEpoch:nativeSelectFocusEpoch.value,
    busy:busy.value,preview:previewing.value,framePending:pendingFrame.value!==null,sceneCamera:inCamera.value,local:!!localTarget.value,
    readOnly:!!readOnlyObject.value,numericTransform:!!numericTransform.value,gesture:!!(vp?.hasGrab()||vp?.isLassoSelecting?.()||vp?.isCircleSelecting?.()||
      duplicatePlacement.value||extrudeGesture.value||insetGesture.value||slideVertexGesture.value||proportionalSession.value||knifeScope.value),
    peerPending:nativeSelectBlocked(),modal:nativeSelectBlocked(),search:opSearchOpen.value,importing:busy.value,closing:nativeSelectDisposed}
}
function nativeSelectSubscribe(change){
  // Existing App publications and selection updates replace refs. Capture
  // relevant reactive flags/epochs synchronously; the leaf independently
  // deep-copies raw content and rejects same-ref persistent drift.
  return watch(()=>nativeSelectRead(),()=>change(),{flush:'sync',deep:true})
}
const nativeSelectHttp=createNativeObjectSelectHttp({api,authNow:()=>auth,capabilityNow:()=>nativeSelectCapabilityAuth===auth?nativeSelectCapability.value:null})
function nativeSelectNotify(result){
    nativeSelectTicket.value=null
    if(result.kind==='refused'&&nativeSelectMenuValue.value==='ui30-select')nativeSelectMenuRetired.value=true
    if(nativeSelectDisposed)return
    if(result.kind==='selected')status.value='原生对象选择：'+result.selected.length+' 个对象 · 活动 '+(result.active??'无')+' · 未写入存档'
    else if(result.kind==='unchanged')status.value='原生选择无变化 · 未写入存档'
    else status.value='原生对象选择未执行或结果已失效 · 原选区保留 · 未写入存档'
}
const nativeSelectTetraController=createNativeObjectSelectionController({
  read:nativeSelectRead,subscribe:nativeSelectSubscribe,transport:req=>nativeSelectHttp.select(req),cancelRequest:req=>nativeSelectHttp.cancel(req),
  selectionRef:objectSelection,anchorRef:outlinerAnchor,editSelectionRef:sel,closeOwnedMenu:closeNativeSelectOwnedMenu,
  notify:nativeSelectNotify})
function nativeSelectQuadRead(){
  const original=nativeSelectRead(),stamp=nativeSelectRendered.value
  // Reuse completed viewport proof only. Do not add the Three object graph
  // to the old deep reactive V1 subscription.
  return {...original,renderStamp:stamp&&original.renderedIds===stamp.ids?stamp:null}
}
function nativeSelectQuadSubscribe(change){
  return watch(()=>[nativeSelectQuadAuthEpoch.value,nativeSelectRead()],()=>change(),{flush:'sync',deep:true})
}
// Explicit provider availability signal for the future real adapter. The
// current built-in immutable null provider returns an inert disposer.
const nativeSelectQuadProviderStop=subscribeCurrentNativeQuadAppBinding(()=>{nativeSelectQuadEpoch.value++})
const nativeSelectQuadGate=createNativeQuadAppGate({bindingNow:currentNativeQuadAppBinding,subscribeBinding:subscribeCurrentNativeQuadAppBinding,readHost:nativeSelectQuadRead,
  subscribe:nativeSelectQuadSubscribe,authNow:()=>auth,tetraAuthorityNow:()=>nativeSelectSessionAuth===auth?{auth,session:nativeSelectSession.value}:null,
  selectionRef:objectSelection,anchorRef:outlinerAnchor,editSelectionRef:sel,
  closeOwnedMenu:closeNativeSelectOwnedMenu,notify:nativeSelectNotify,onChange:()=>{nativeSelectQuadEpoch.value++}})
const nativeSelectController=createNativeSelectAppControllerRouter({tetra:nativeSelectTetraController,quad:nativeSelectQuadGate,
  quadSelected:()=>nativeSelectQuadActive.value})
const nativeSelectQuadAvailable=computed(()=>{
  // Reactive source/epoch; provider is hard-null until real server scope
  // AND dedicated transport are explicitly injected in a future gate.
  nativeSelectQuadEpoch.value;state.value
  return nativeSelectQuadGate.available()
})
const nativeSelectAppCapability=computed(()=>{
  if(!nativeSelectQuadActive.value)return nativeSelectCapability.value
  nativeSelectQuadEpoch.value;return nativeSelectQuadGate.availableCapability
})
const nativeSelectAppLoading=computed(()=>{
  if(!nativeSelectQuadActive.value)return nativeSelectLoading.value
  nativeSelectQuadEpoch.value;return nativeSelectQuadGate.loading
})
function nativeSelectKeyboardRoute(event){
  if(!nativeSelectMode.value||display.value!=='object')return false
  const result=nativeSelectController.handleKey(event)
  return result.route!=='legacy'
}
function nativeSelectViewportUpdate(stamp){
  if(!nativeSelectMode.value||nativeSelectDisposed||nativeSelectRendered.value===stamp)return
  nativeSelectRendered.value=stamp
  nativeSelectRenderEpoch.value++
}
function nativeSelectFocusChanged(event){
  if(!nativeSelectMode.value)return
  const t=event.target,canvas=nativeSelectActualCanvas(),head=nativeSelectElement(nativeSelectHeader.value),content=nativeSelectElement(nativeSelectContent.value)
  if(t===canvas||head?.contains(t)||content?.contains(t))return
  nativeSelectFocusEpoch.value++
}
function nativeSelectWindowBlur(){if(nativeSelectMode.value)nativeSelectFocusEpoch.value++}
function nativeSelectStartObservation(){
  if(!nativeSelectViewportStop)nativeSelectViewportStop=vp?.observeNativeObjectSelectionRender?.(nativeSelectViewportUpdate)??null
  document.addEventListener('focusin',nativeSelectFocusChanged,true)
  window.addEventListener('blur',nativeSelectWindowBlur,true)
}
function nativeSelectStopObservation(){
  nativeSelectViewportStop?.();nativeSelectViewportStop=null
  nativeSelectRendered.value=null
  document.removeEventListener('focusin',nativeSelectFocusChanged,true)
  window.removeEventListener('blur',nativeSelectWindowBlur,true)
}
function invalidateNativeSelectCapability(){
  nativeSelectScopeIntent++
  nativeSelectScopeAbort?.abort();nativeSelectScopeAbort=null
  nativeSelectController.cancel();nativeSelectTicket.value=null
  nativeSelectCapability.value=null;nativeSelectLoading.value=false
  if(nativeSelectSessionAuth!==auth){nativeSelectSession.value=null;nativeSelectSessionAuth=null}
  nativeSelectCapabilityAuth=null
}
async function revalidateNativeSelectCapability(){
  if(!nativeSelectMode.value||display.value!=='object'||workspace.value!=='layout'||!online.value||busy.value||
    previewing.value||inCamera.value||localTarget.value||nativeSelectLoading.value||nativeSelectDisposed||!state.value)return
  nativeSelectController.cancel();nativeSelectTicket.value=null;nativeSelectCapability.value=null
  if(nativeSelectSessionAuth!==auth){nativeSelectSession.value=null;nativeSelectSessionAuth=null}
  const source=state.value,serviceAuth=auth,epoch=vertexGroupDocumentEpoch.value,own=++nativeSelectScopeIntent,session=nativeSelectSession.value
  const abort=new AbortController();nativeSelectScopeAbort=abort;nativeSelectLoading.value=true
  try{
    const cap=await nativeSelectHttp.scope(session,AbortSignal.any([abort.signal,AbortSignal.timeout(32000)]))
    if(own!==nativeSelectScopeIntent||abort.signal.aborted||nativeSelectDisposed||!nativeSelectMode.value||state.value!==source||
      auth!==serviceAuth||epoch!==vertexGroupDocumentEpoch.value||display.value!=='object'||workspace.value!=='layout'||busy.value||!online.value||
      previewing.value||inCamera.value||localTarget.value)return
    if(!cap||cap.revision!==source.revision||cap.scene!==source.scene||source.version!=='5.3.1'||source.buildHash!==cap.buildHash){
      status.value='原生对象选择未获服务器资格；原选区保留，可切回旧版。';return
    }
    nativeSelectSession.value=cap.session;nativeSelectSessionAuth=serviceAuth;nativeSelectCapabilityAuth=serviceAuth;nativeSelectCapability.value=cap
    status.value='已核验原生对象选择会话；仅限定原始网格可选，未写入存档。'
  }catch{
    if(own===nativeSelectScopeIntent&&!abort.signal.aborted&&!nativeSelectDisposed)status.value='原生对象选择当前不可用；未执行旧版替代，可切回旧版。'
  }finally{if(own===nativeSelectScopeIntent){nativeSelectLoading.value=false;nativeSelectScopeAbort=null}}
}
function toggleNativeSelectMode(){
  if(nativeSelectMode.value){
    invalidateNativeSelectCapability();nativeSelectMode.value=false;nativeSelectMenuValue.value='';nativeSelectStopObservation()
    status.value='已切回旧版对象选择。';return
  }
  if(display.value!=='object'||busy.value||nativeSelectDisposed)return
  nativeSelectMode.value=true;nativeSelectStartObservation()
  if(workspace.value!=='layout'||!online.value||previewing.value||inCamera.value||localTarget.value)status.value='原生对象选择需要已核验的普通布局视口；未执行旧版替代。'
  else void revalidateNativeSelectCapability()
}
// App extension switches are explicit. Quad mode is shown only when a
// qualified scope AND the distinct transport provider exist; no fallback
// to the old tetra mode after any qualified quad lane refusal.
function toggleNativeSelectAppMode(){
  if(!nativeSelectQuadActive.value){toggleNativeSelectMode();return}
  if(!nativeSelectQuadGate.deactivate())return
  nativeSelectQuadActive.value=false;nativeSelectMode.value=false;nativeSelectTicket.value=null;nativeSelectMenuValue.value=''
  nativeSelectStopObservation();status.value='已切回旧版对象选择。'
}
async function revalidateNativeSelectAppCapability(){
  if(!nativeSelectQuadActive.value)return revalidateNativeSelectCapability()
  if(!nativeSelectMode.value||nativeSelectDisposed||nativeSelectAppLoading.value)return
  nativeSelectTicket.value=null
  const cap=await nativeSelectQuadGate.revalidate()
  if(!nativeSelectQuadActive.value||nativeSelectDisposed)return
  status.value=cap?'已核验原生四边面/三角面选择会话 · 未写入存档':'原生混合网格选择当前不可用；未执行旧版替代，可退出原生模式。'
}
function toggleNativeSelectQuadMode(){
  if(nativeSelectMode.value||nativeSelectQuadActive.value||busy.value||display.value!=='object'||nativeSelectDisposed||!nativeSelectQuadGate.activate())return
  nativeSelectQuadActive.value=true;nativeSelectMode.value=true;nativeSelectStartObservation()
  void revalidateNativeSelectAppCapability()
}
// Render prospective enabled state before capturing the menu owner; never
// enable disabled rows *after* the ticket, which would itself mutate DOM
// ownership during observation. A retired open menu must be reopened.
const nativeSelectRowEnabled=computed(()=>{
  if(nativeSelectQuadActive.value){
    nativeSelectQuadEpoch.value
    if(!nativeSelectMode.value||nativeSelectMenuRetired.value||nativeSelectAppLoading.value||!nativeSelectAppCapability.value)return false
    const menu=nativeSelectElement(nativeSelectContent.value),trigger=nativeSelectElement(nativeSelectTrigger.value)
    const opened=menu?.getAttribute('data-state')==='open'
    const rows=nativeSelectQuadGate.rows(opened?trigger:null,opened?menu:null)
    return rows.length===nativeSelectRows.length&&rows.every(x=>x.enabled)
  }
  if(!nativeSelectMode.value||nativeSelectMenuRetired.value||nativeSelectLoading.value||!nativeSelectCapability.value)return false
  const menu=nativeSelectElement(nativeSelectContent.value)
  return !!captureNativeSelectScope(nativeSelectRead(),{allowedPortal:menu?.getAttribute('data-state')==='open'?menu:null})
})
async function openNativeSelectTicket(){
  if(!nativeSelectMode.value||nativeSelectMenuValue.value!=='ui30-select'||nativeSelectTicket.value)return
  // Reka content/trigger/row refs refer to mounted actual DOM, never a
  // synthetic query by text. This opening is read-only.
  await nextTick();await nextTick()
  if(!nativeSelectMode.value||nativeSelectMenuValue.value!=='ui30-select'||nativeSelectTicket.value||nativeSelectOwnClose||!nativeSelectRowEnabled.value)return
  const trigger=nativeSelectElement(nativeSelectTrigger.value),content=nativeSelectElement(nativeSelectContent.value)
  nativeSelectTicket.value=nativeSelectController.openMenu(trigger,content)
  if(!nativeSelectTicket.value)nativeSelectMenuRetired.value=true
}
function selectNativeObjectMenuRow(action,event){
  const row=nativeSelectRowsDom.get(action),ticket=nativeSelectTicket.value
  if(!ticket||!row){event?.preventDefault?.();status.value='本次原生选择菜单已失效，请重新打开。';return}
  void nativeSelectController.selectMenu(ticket,row,event)
}
function nativeSelectCloseAutoFocus(event){if(nativeSelectOwnClose)event.preventDefault()}
async function closeNativeSelectOwnedMenu({trigger,menu,row,canvas}){
  if(!nativeSelectMode.value||nativeSelectMenuValue.value!=='ui30-select'||trigger!==nativeSelectElement(nativeSelectTrigger.value)||
    menu!==nativeSelectElement(nativeSelectContent.value)||row!==nativeSelectRowsDom.get(row.getAttribute('data-ui30-object-select-action'))||
    canvas!==nativeSelectActualCanvas())throw Error('UI30 menu owner changed')
  nativeSelectOwnClose=true
  try{
    nativeSelectTicket.value=null;nativeSelectMenuValue.value=''
    await nextTick()
    const doc=canvas.ownerDocument
    if(!canvas.isConnected||canvas!==nativeSelectActualCanvas()||doc.hasFocus()!==true||
      [...doc.querySelectorAll('[role="menu"],[role="dialog"],[role="alertdialog"]')].some(v=>v!==menu&&v.getAttribute('data-state')!=='closed')||
      ![doc.body,row,canvas].includes(doc.activeElement))throw Error('UI30 focus handoff refused')
    canvas.focus({preventScroll:true})
    if(doc.activeElement!==canvas)throw Error('UI30 main canvas focus failed')
  }finally{nativeSelectOwnClose=false}
}
watch(nativeSelectMenuValue,(value)=>{
  if(value==='ui30-select'){nativeSelectMenuRetired.value=false;void openNativeSelectTicket()}
  else if(!nativeSelectOwnClose){if(nativeSelectTicket.value)nativeSelectController.cancel();nativeSelectTicket.value=null}
},{flush:'post'})
watch(objectSelection,()=>{if(nativeSelectMode.value)nativeSelectSelectionEpoch.value++},{flush:'sync'})
watch([state,vertexGroupDocumentEpoch,workspace,display,previewing,inCamera,localTarget,online],()=>{
  if(nativeSelectMode.value)invalidateNativeSelectCapability()
},{flush:'sync'})
onUnmounted(()=>{
  nativeSelectDisposed=true;nativeSelectScopeAbort?.abort();nativeSelectController.dispose();nativeSelectQuadProviderStop()
  if(nativeSelectMode.value)nativeSelectStopObservation()
})


</script>

<template>
  <ObjectContextMenu ref="objectContextMenu" @choose="acceptObjectContext" @cancel="cancelObjectContext"/>
  <DialogRoot :open="nativeObjectSnapOpen" @update:open="nativeObjectSnapOpenChanged">
    <DialogPortal><DialogOverlay :class="['veil',{'snap-veil':nativeObjectSnapOwner?.placement}]"/>
      <DialogContent :class="['native-object-snap-pie',nativeObjectSnapOwner?.placement?'snap-pie':'help cursor-snap']"
        :data-native-object-snap-owner="nativeObjectSnapOwner?.id" :style="nativeObjectSnapStyle" @close-auto-focus="nativeObjectSnapReturnFocus">
        <div class="snap-head">
          <DialogTitle>原生对象吸附 · Shift+S</DialogTitle>
          <DialogDescription :class="{'snap-a11y':nativeObjectSnapOwner?.placement}">仅已核验的对象操作；灰色项不可用。旧版可从物体菜单切回。</DialogDescription>
          <DialogClose class="snap-cancel">取消</DialogClose>
        </div>
        <div :class="nativeObjectSnapOwner?.placement?'snap-spokes':'snap-actions'">
          <button v-for="slot in nativeObjectSnapSlots" :key="slot.id" type="button" :class="'snap-'+slot.direction"
            :data-direction="slot.direction" :data-native-snap-slot="slot.id" :aria-label="slot.label+' '+slot.english"
            :title="slot.english" :disabled="!nativeObjectSnapOwner?.scope.allowed.includes(slot.id)" @click="chooseNativeObjectSnap(slot.id,$event)">
            {{slot.label}}<small v-if="slot.id==='cursor-grid'||slot.id==='selection-grid'">未实现</small>
          </button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
  <ObjectAddMenu ref="pointerAddMenu" :enabled="allowPointerAdd" @add="acceptPointerAdd" @cancel="cancelPointerAdd"/>
  <ViewNavigationPie ref="viewPieMenu" @choose="acceptViewPie" @cancel="cancelViewPie"/>
  <TransformPivotPie ref="pivotPieMenu" @choose="acceptPivotPie" @cancel="cancelPivotPie"/>
  <MergePointerMenu ref="mergeMenu" @choose="acceptMergeMenu" @cancel="cancelMergeMenu"/>
  <VertexPointerMenu ref="vertexMenu" @choose="acceptVertexMenu" @cancel="cancelVertexMenu"/>
  <EdgePointerMenu ref="edgeMenu" @choose="acceptEdgeMenu" @cancel="cancelEdgeMenu"/>
  <SimilarPointerMenu ref="similarMenu" @choose="acceptSimilarMenu" @cancel="cancelSimilarMenu"/>
  <FacePointerMenu ref="faceMenu" @choose="acceptFaceMenu" @cancel="cancelFaceMenu"/>
  <DeletePointerMenu ref="deleteMenu" @choose="acceptDeleteMenu" @cancel="cancelDeleteMenu"/>
  <ObjectDeleteDialog :open="objectDeleteOpen" :session="objectDeleteSession" :preflight="objectDeleteProof"
    :sequence="objectDeleteSequence" :stage="objectDeleteStage" @update:open="v=>{if(!v)closeObjectDelete()}"
    @confirm="confirmObjectDelete" @return-focus="returnObjectDeleteFocus"/>
  <GeometryOriginDialog :open="!!geometryOriginOwner" :sequence="geometryOriginOwner?.sequence" :object-name="geometryOriginOwner?.scope.object"
    :plan="geometryOriginPlan" :stage="geometryOriginStage" :committing="geometryOriginOwner?.stage==='commit'"
    @cancel="interruptGeometryOrigin()" @confirm="confirmGeometryOrigin"/>
  <OriginToGeometryDialog :open="!!originToGeometryOwner" :sequence="originToGeometryOwner?.sequence" :object-name="originToGeometryOwner?.scope.object"
    :plan="originToGeometryPlan" :stage="originToGeometryStage" :committing="originToGeometryOwner?.stage==='commit'"
    @cancel="interruptOriginToGeometry()" @confirm="confirmOriginToGeometry"/>
  <OriginToSurfaceDialog :open="!!originToSurfaceOwner" :sequence="originToSurfaceOwner?.sequence" :object-name="originToSurfaceOwner?.scope.object"
    :plan="originToSurfacePlan" :stage="originToSurfaceStage" :committing="originToSurfaceOwner?.stage==='commit'"
    @cancel="interruptOriginToSurface()" @confirm="confirmOriginToSurface"/>
  <OriginToVolumeDialog :open="!!originToVolumeOwner" :sequence="originToVolumeOwner?.sequence" :object-name="originToVolumeOwner?.scope.object"
    :plan="originToVolumePlan" :stage="originToVolumeStage" :committing="originToVolumeOwner?.stage==='commit'"
    @cancel="interruptOriginToVolume()" @confirm="confirmOriginToVolume"/>
  <ObjectAutoSmoothDialog :open="!!autoSmoothOwner" :owner-id="autoSmoothOwner?.id" :object-name="autoSmoothOwner?.scope.object"
    :face-count="autoSmoothOwner?.scope.metadata.native.meta.faceCount" :smooth-before="autoSmoothOwner?.scope.metadata.native.meta.smoothBefore"
    :angle="autoSmoothAngle" :plan="autoSmoothPlan" :sequence="autoSmoothOwner?.attempt?.sequence"
    :phase="autoSmoothPhase" :stage="autoSmoothStage"
    @change-angle="changeAutoSmoothAngle" @preflight="preflightAutoSmooth" @cancel="interruptAutoSmooth()" @confirm="confirmAutoSmooth"/>
  <ObjectStockAngleDialog :open="!!stockAngleOwner" :owner-id="stockAngleOwner?.id" :object-name="stockAngleOwner?.scope.object"
    :current="stockAngleOwner?.scope.read.stock" :angle="stockAngleDraft" :plan="stockAnglePlan" :sequence="stockAngleOwner?.attempt?.sequence"
    :phase="stockAnglePhase" :stage="stockAngleStage" @change-angle="changeStockAngle" @preflight="preflightStockAngle"
    @cancel="interruptStockAngle()" @confirm="confirmStockAngle"/>
<div :class="['workbench',{'viewport-max':maxViewport}]">
  <input ref="filePicker" type="file" hidden accept=".blend" @change="importFile">
  <header class="topbar">
    <div class="brand" title="Blender Link"><Icon name="logo" :size="21"/><b>Blender Link</b></div>
    <MenubarRoot class="bar-menu" v-model="menubarValue">
      <MenubarMenu value="file"><MenubarTrigger>文件</MenubarTrigger><MenubarPortal><MenubarContent class="pop" :side-offset="2">
        <MenubarItem @select="filePicker.click()" :disabled="!online||busy"><Icon name="folder"/>打开 .blend <kbd>Ctrl+O</kbd></MenubarItem>
        <MenubarItem @select="edit('empty')" :disabled="!online||busy"><Icon name="plus"/>新建空网格</MenubarItem>
        <MenubarSeparator class="sep"/>
        <MenubarItem @select="downloadBlend" :disabled="!online"><Icon name="download"/>下载当前 .blend <kbd>Ctrl+S</kbd></MenubarItem>
        <MenubarItem @select="openNamedBlend()" :disabled="!online||busy"><Icon name="download"/>另存为 .blend… <kbd>Ctrl+Shift+S</kbd></MenubarItem>
        <MenubarItem @select="openNamedBlend(true)" :disabled="!online||busy||!state?.history?.length"><Icon name="download"/>下载历史存档…</MenubarItem>
      </MenubarContent></MenubarPortal></MenubarMenu>
      <MenubarMenu value="edit"><MenubarTrigger>编辑</MenubarTrigger><MenubarPortal><MenubarContent class="pop" :side-offset="2">
        <MenubarItem @select="openOperatorSearch">菜单搜索 <kbd>F3</kbd></MenubarItem>
        <MenubarItem :disabled="!canRename" @select="openRename">重命名对象 <kbd>F2</kbd></MenubarItem>
        <MenubarItem v-if="display==='edit'" :disabled="!canJoinTriPair" @select="openJoinTriPair">三角对转四边面 <kbd>Alt+J</kbd></MenubarItem>
        <MenubarItem v-if="display==='edit'" :disabled="!canTriangulateFaces" @select="openTriangulateFaces">三角化选面 <kbd>Ctrl+T</kbd></MenubarItem>
        <MenubarItem v-if="display==='edit'" :disabled="!canFillRim" @select="openFillRim">填充开口为面</MenubarItem>
        <MenubarItem v-if="display==='edit'" :disabled="!canBridgeRims" @select="openBridgeRims">桥接边界环</MenubarItem>
        <MenubarItem v-if="display==='edit'" :disabled="!canSplitFaces" @select="openSplitFaces">原地拆分选面 <kbd>Y</kbd></MenubarItem>
        <MenubarItem v-if="display==='edit'" :disabled="!canDuplicateElements" @select="openDuplicateElements">复制网格选区 <kbd>Shift+D</kbd></MenubarItem>
        <MenubarItem :disabled="!canDuplicate||!!localTarget" @select="openDuplicate()">独立复制对象 <kbd>Shift+D</kbd></MenubarItem>
        <MenubarItem :disabled="!canDuplicate||!!localTarget" @select="openDuplicate(true)">创建共享网格副本 <kbd>Alt+D</kbd></MenubarItem>
        <MenubarItem :disabled="!canApplyTransform" @select="openApplyTransform">应用对象变换 <kbd>Ctrl+A</kbd></MenubarItem>
        <MenubarItem :disabled="!joinPair" @select="openJoin">合并为活动对象 <kbd>Ctrl+J</kbd></MenubarItem>
        <MenubarSeparator class="sep"/>
        <MenubarItem :disabled="busy||!online||!state?.undo" @select="edit('undo')">撤销 <kbd>Ctrl Z</kbd></MenubarItem>
        <MenubarItem :disabled="busy||!online||!state?.redo" @select="edit('redo')">重做 <kbd>Ctrl Shift Z</kbd></MenubarItem>
        <MenubarSeparator class="sep"/>
        <MenubarItem v-for="(h,i) in state?.history||[]" :key="i" :disabled="busy||!online||inCamera||previewing||i===state.cursor" @select="edit('history',{index:i})">历史 {{i+1}} · {{h}}</MenubarItem>
        <MenubarSeparator class="sep"/>
        <MenubarItem v-if="display==='object'" :disabled="!canInvertObjectSelection" @select="invertCurrentObjectSelection">反选可选对象 <kbd>Ctrl+I</kbd></MenubarItem>
        <MenubarItem v-if="display==='edit'" :disabled="!canInvertMeshSelection" @select="invertCurrentMeshSelection">反选网格元素 <kbd>Ctrl+I</kbd></MenubarItem>
        <MenubarItem :disabled="display==='object'?!canInvertObjectSelection:!canInvertMeshSelection" @select="selectAll">全选 <kbd>A</kbd></MenubarItem>
        <MenubarItem :disabled="display==='object'?!canInvertObjectSelection:!canInvertMeshSelection" @select="deselectAll">取消全选 <kbd>Alt+A</kbd></MenubarItem>
      </MenubarContent></MenubarPortal></MenubarMenu>
      <MenubarMenu value="add"><MenubarTrigger>添加</MenubarTrigger><MenubarPortal><MenubarContent class="pop" :side-offset="2">
        <template v-for="[key,title] in primitives" :key="key">
          <MenubarSeparator v-if="key==='grid'||key==='empty'" class="sep"/>
          <MenubarItem :disabled="!online||busy||previewing||modelLocked||(display==='edit'&&(key==='empty'||!writable))" @select="shape(key)"><Icon :name="key==='plane'?'plane':'logo'"/>{{title}}</MenubarItem>
        </template>
      </MenubarContent></MenubarPortal></MenubarMenu>
      <MenubarMenu v-if="display==='object'" value="object"><MenubarTrigger data-geometry-origin-trigger="object" data-origin-to-geometry-trigger="object" data-origin-to-surface-trigger="object" data-origin-to-volume-trigger="object" data-object-shade-trigger="object" data-object-group-trigger="object" data-object-snap-trigger="object">物体</MenubarTrigger><MenubarPortal><MenubarContent class="pop" :side-offset="2" data-geometry-origin-entry="menu" data-geometry-origin-portal="object-main" data-origin-to-geometry-entry="menu" data-origin-to-geometry-portal="object-main" data-origin-to-surface-entry="menu" data-origin-to-surface-portal="object-main" data-origin-to-volume-portal="object-main" data-object-shade-menu="main" @close-auto-focus="objectShadeMenuReturnFocus" data-object-group-menu="main" data-object-snap-menu="main" v-on="{closeAutoFocus:[objectGroupMenuReturnFocus,objectMenuSnapReturnFocus]}">
        <MenubarSub><MenubarSubTrigger data-origin-to-surface-trigger="set-origin" data-origin-to-volume-trigger="set-origin">设置原点 <kbd>›</kbd></MenubarSubTrigger>
          <MenubarPortal><MenubarSubContent class="pop" :side-offset="3" data-geometry-origin-entry="menu" data-geometry-origin-portal="set-origin" data-origin-to-geometry-entry="menu" data-origin-to-geometry-portal="set-origin" data-origin-to-surface-entry="menu" data-origin-to-surface-portal="set-origin" data-origin-to-volume-portal="set-origin">
            <MenubarItem :disabled="state?.geometryOriginEnabled!==true||!geometryOriginMenuScope" @select="launchGeometryOriginEntry('menu')">几何体到原点…</MenubarItem>
            <MenubarItem :disabled="state?.originToGeometryEnabled!==true||!originToGeometryMenuScope" @select="launchOriginToGeometryEntry('menu')">原点到几何体</MenubarItem>
            <MenubarItem :disabled="!canApplyTransform" @select="openOriginToCursor">原点到 3D 游标</MenubarItem>
            <MenubarItem :disabled="state?.originToSurfaceEnabled!==true||!originToSurfaceMenuScope" title="Origin to Center of Mass (Surface)" data-origin-to-surface-action="surface" @select="launchOriginToSurfaceEntry('menu',$event)">原点到质心（表面）</MenubarItem>
            <MenubarItem :disabled="state?.originToVolumeEnabled!==true||!originToVolumeMenuScope" title="Origin to Center of Mass (Volume)" data-origin-to-volume-action="volume" @select="launchOriginToVolumeEntry('menu',$event)">原点到质心（体积）</MenubarItem>
          </MenubarSubContent></MenubarPortal>
        </MenubarSub>
        <MenubarSub><MenubarSubTrigger data-object-snap-trigger="snap">吸附 <kbd>›</kbd></MenubarSubTrigger>
          <MenubarPortal><MenubarSubContent class="pop" :side-offset="3" data-object-snap-menu="snap" @close-auto-focus="objectMenuSnapReturnFocus">
            <template v-for="row in objectMenuSnapRows" :key="row.id">
              <MenubarSeparator v-if="row.separator" class="sep"/>
              <MenubarItem :data-object-snap-action="row.id" :title="row.english" :disabled="!row.route||!objectMenuSnapScope?.intent.allowed.includes(row.id)" @select="launchObjectMenuSnap(row.id,$event)">{{row.label}} <small v-if="!row.route">未实现</small></MenubarItem>
            </template>
          </MenubarSubContent></MenubarPortal>
        </MenubarSub>
        <MenubarSeparator class="sep"/>
        <MenubarItem data-object-group-action="duplicate" :disabled="!objectGroupMenuScope('duplicate')" @select="launchObjectGroupMenu('duplicate',$event)" title="Duplicate Objects · 独立网格副本">复制对象 <kbd>Shift+D</kbd></MenubarItem>
        <MenubarItem data-object-group-action="linked" :disabled="!objectGroupMenuScope('linked')" @select="launchObjectGroupMenu('linked',$event)" title="Duplicate Linked · 共享网格副本">关联复制 <kbd>Alt+D</kbd></MenubarItem>
        <MenubarItem data-object-group-action="join" :disabled="!objectGroupMenuScope('join')" @select="launchObjectGroupMenu('join',$event)" title="Join · 两个已核验网格合并为活动对象">合并 <kbd>Ctrl+J</kbd></MenubarItem>
        <MenubarSeparator class="sep"/>
        <MenubarItem data-object-shade-action="smooth" :disabled="!objectShadeMenuScope('smooth')" @select="launchObjectShadeMenu('smooth',$event)" title="Shade Smooth · 保留已有锐边">平滑着色（保留锐边）</MenubarItem>
        <MenubarItem data-object-shade-action="auto" :disabled="!objectShadeMenuScope('auto')" @select="launchObjectShadeMenu('auto',$event)" title="Shade Auto Smooth · 原生首次添加，明确角度后确认">自动平滑着色…</MenubarItem>
        <MenubarItem data-object-shade-action="flat" :disabled="!objectShadeMenuScope('flat')" @select="launchObjectShadeMenu('flat',$event)" title="Shade Flat · 保留已有锐边">平直着色（保留锐边）</MenubarItem>
        <MenubarSeparator class="sep"/>
        <MenubarSub><MenubarSubTrigger data-object-group-trigger="show-hide">显示／隐藏 <kbd>›</kbd></MenubarSubTrigger>
          <MenubarPortal><MenubarSubContent class="pop" :side-offset="3" data-object-group-menu="show-hide" @close-auto-focus="objectGroupMenuReturnFocus">
            <MenubarItem data-object-group-action="reveal" :disabled="!objectGroupMenuScope('reveal')" @select="launchObjectGroupMenu('reveal',$event)" title="Show Hidden · 当前视图层本地网格">显示隐藏网格 <kbd>Alt+H</kbd></MenubarItem>
            <MenubarSeparator class="sep"/>
            <MenubarItem data-object-group-action="hide" :disabled="!objectGroupMenuScope('hide')" @select="launchObjectGroupMenu('hide',$event)" title="Hide Selected · 本地网格">隐藏所选网格 <kbd>H</kbd></MenubarItem>
            <MenubarItem data-object-group-action="hide-unselected" :disabled="!objectGroupMenuScope('hide-unselected')" @select="launchObjectGroupMenu('hide-unselected',$event)" title="Hide Unselected · 本地网格">隐藏未选网格 <kbd>Shift+H</kbd></MenubarItem>
          </MenubarSubContent></MenubarPortal>
        </MenubarSub>
        <MenubarSeparator class="sep"/>
        <template v-for="entry in objectGroupDeleteRows(state?.version)" :key="entry">
          <MenubarItem v-if="entry==='global'" disabled title="Delete Global · 未实现">全局删除 <small>未实现</small></MenubarItem>
          <MenubarItem v-else data-object-group-action="delete" :disabled="!objectGroupMenuScope('delete')" @select="launchObjectGroupMenu('delete',$event)" title="Delete · 已核验的独立本地网格">删除对象… <kbd>X / Delete</kbd></MenubarItem>
        </template>
        <MenubarSeparator class="sep"/>
        <MenubarLabel>Blender Link 扩展</MenubarLabel>
        <MenubarItem v-if="state?.objectDeleteEnabled===true&&objectDeleteScope?.material" data-object-group-action="preserve" :disabled="!objectGroupMenuScope('preserve')" @select="launchObjectGroupMenu('preserve',$event)">删除对象并保留材质（Fake User）…</MenubarItem>
        <MenubarItem :disabled="!canMakeSingleUser" @select="openSingleUserMesh">解除选中对象的网格共享</MenubarItem>
        <MenubarItem :disabled="!quickBoolPair" @select="openQuickDifference()">快速布尔（两个所选网格）</MenubarItem>
        <MenubarItem :disabled="busy||!!nativeObjectSnapOwner" @select="toggleNativeObjectSnapMode">Shift+S 吸附：{{nativeObjectSnapMode?'原生对象（切回旧版）':'旧版（切换原生对象）'}}</MenubarItem>
      </MenubarContent></MenubarPortal></MenubarMenu>
      <MenubarMenu value="view"><MenubarTrigger>视图</MenubarTrigger><MenubarPortal><MenubarContent class="pop" :side-offset="2">
        <MenubarItem @select="resetPanels">{{panels.source?'恢复 Blender 原始分栏':'重置网页分栏'}}</MenubarItem>
        <MenubarItem :disabled="!canMaximizeView" @select="toggleMaxViewport">{{maxViewport?'恢复分栏':'最大化 3D 视口'}} <kbd>Ctrl+Space</kbd></MenubarItem>
        <MenubarSeparator class="sep"/>
        <!-- Blender 4.3.2 VIEW3D_MT_view: selected, all, projection, local. -->
        <MenubarItem :disabled="!canFrameViewport" @select="frameSelectedMeshes()">框入选中 <kbd>Num.</kbd></MenubarItem>
        <MenubarItem :disabled="!canFrameViewport" @select="frameAllMeshes">框入可见网格 <kbd>Home</kbd></MenubarItem>
        <MenubarItem @select="toggleProjection">透视／正交 <kbd>Num5</kbd></MenubarItem>
        <MenubarItem :disabled="!localTarget&&!localEligible" @select="toggleLocalView">{{localTarget?'退出局部视图':'切换局部视图'}} <kbd>Num/</kbd></MenubarItem>
        <MenubarSeparator class="sep"/>
        <MenubarSub><MenubarSubTrigger>视角 <kbd>›</kbd></MenubarSubTrigger>
          <MenubarPortal><MenubarSubContent class="pop" :side-offset="5">
            <MenubarItem :disabled="!inCamera&&(!frameCamera||!!localTarget||!!numericTransform)" @select="toggleSceneCamera">{{inCamera?'返回原视口':'场景相机取景'}} <kbd>Num0</kbd></MenubarItem>
            <template v-for="(pair,i) in axisViewGroups" :key="i">
              <MenubarSeparator class="sep"/>
              <MenubarItem v-for="[key,label,_aliases,shortcut] in pair" :key="key" :disabled="!!numericTransform" @select="setCam(key)">{{label}} <kbd>{{shortcut}}</kbd></MenubarItem>
            </template>
          </MenubarSubContent></MenubarPortal>
        </MenubarSub>
        <MenubarItem :disabled="!!numericTransform" @select="setCam('iso')">45° 用户视角</MenubarItem>
        <MenubarItem :disabled="!canToggleViewportRegions||display!=='edit'" @select="toggleViewportRegion('toolbar')">{{viewportRegions.toolbar?'隐藏视口工具栏':'显示视口工具栏'}} <kbd>T</kbd></MenubarItem>
        <MenubarItem :disabled="!canToggleViewportRegions" @select="toggleViewportRegion('sidebar')">{{showViewportSidebar?'隐藏视口侧栏':'显示视口侧栏'}} <kbd>N</kbd></MenubarItem>
        <MenubarItem @select="restoreNative">恢复 Blender 原生视角</MenubarItem>
        <MenubarItem :disabled="!canSaveView" @select="openViewSave">保存当前视角到 Blender</MenubarItem>
      </MenubarContent></MenubarPortal></MenubarMenu>
    </MenubarRoot>
    <nav class="workspaces" aria-label="工作区"><button v-for="[key,title] in workspaces" :key="key" :aria-pressed="workspace===key" @click="ws(key)">{{title}}</button></nav>
    <div class="righthead">
      <span class="engine"><i :class="{online}"></i>{{online?'Blender '+state.version:'离线'}}</span>
      <a v-if="online" class="download" href="/api/download" download aria-label="下载 .blend"><Icon name="download"/> <span>.blend</span></a>
      <DialogRoot>
        <DialogTrigger class="square" title="原生布局与快捷键" aria-label="原生布局与快捷键"><Icon name="info"/></DialogTrigger>
        <DialogPortal><DialogOverlay class="veil"/><DialogContent class="help">
          <DialogTitle>Blender 原生布局对照</DialogTitle>
          <DialogDescription>以下区域来自当前 Blender 后端的工作区数据，不是网页预设清单。</DialogDescription>
          <dl class="release-provenance" aria-label="版本与源码对照">
            <div><dt>Blender Link 应用</dt><dd>{{appRelease}}</dd></div>
            <div><dt>当前 Blender 后端</dt><dd>{{runtimeSummary(state?.version,online).version||'—'}} · {{runtimeSummary(state?.version,online).label}}</dd></div>
            <div><dt>后端构建提交</dt><dd>{{runtimeBuildSummary(state?.buildHash,online).label}}</dd></div>
            <div><dt>官方对照源码</dt><dd><a :href="blenderSourceLink" target="_blank" rel="noopener noreferrer">Blender {{blenderReference.version}} · <code>{{blenderReference.commit.slice(0,12)}}</code></a></dd></div>
          </dl>
          <p>网页按所列源码对照开发；实际建模由已安装的无头 Blender 执行。此安装包不含 Blender 二进制，也不从源码编译。</p>
          <select v-model="referenceSpace" aria-label="Blender 原生工作区"><option v-for="l of state?.layout||[]" :key="l.name" :value="l.name">{{l.name}}</option></select>
          <div class="native-areas"><span v-for="(a,i) in nativeLayout?.areas||[]" :key="i">{{areaName(a)}} · {{a.w}} × {{a.h}}</span></div>
          <p>鼠标中键旋转，Shift + 中键平移；滚轮缩放。小键盘 1／3／7 切视角，Ctrl 切反面，2／4／6／8 旋转，5 切透视／正交。聚焦会保留当前视角。视口聚焦后 Tab 切模式，Ctrl+R 环切和滑移。选择工具下 Shift+右键放置 3D 游标。</p>
          <p>当前分栏：{{panels.source?activeLayout.name+' 的 Blender 区域比例':'网页备用布局（这组区域尚不支持）'}}。底部时间轴可查看 Blender 求值后的帧，不保存帧或更改关键帧；编辑历史在「编辑」菜单。可从大纲查看相机、灯光和空对象的只读属性；UV 查看器支持原始图层查看、显式新建、切换活动编辑层、整图打包、统一岛比例与按面原生展开；其它 UV 编辑、雕刻、动画和其它 Blender 编辑器尚未移植。</p>
          <DialogClose class="apply">关闭</DialogClose>
        </DialogContent></DialogPortal>
      </DialogRoot>
    </div>
  </header>
  <DialogRoot v-model:open="namedBlendOpen">
    <DialogPortal>
      <DialogOverlay class="veil"/>
      <DialogContent class="help named-blend">
        <DialogTitle>{{namedBlendHistory?'下载历史存档':'另存为 Blender 文件'}}</DialogTitle>
        <DialogDescription v-if="namedBlendHistory">导出所选历史的 .blend 副本，当前 R{{namedBlendRev}} 不会回退。</DialogDescription>
        <DialogDescription v-else>将当前 R{{namedBlendRev}} 下载成一个真正的 .blend 副本，不会重命名或修改打开的工程。</DialogDescription>
        <form @submit.prevent="downloadNamedBlend">
          <label v-if="namedBlendHistory">历史存档 <select v-model.number="namedBlendSlot" aria-label="历史存档">
            <option v-for="(label,i) in state?.history||[]" :key="i" :value="i">历史 {{i+1}} · {{label}}{{i===state.cursor?'（当前）':''}}</option>
          </select></label>
          <label>下载文件名 <input v-model="namedBlendDraft" autofocus aria-label="下载文件名" maxlength="100" autocomplete="off"></label>
          <p v-if="!namedBlendIsCurrent" role="status">项目版本已变，请关闭后重新打开。</p>
          <p v-else-if="!namedBlendSafe" role="status">请输入有效的文件名，只能另存为 .blend。</p>
          <p v-else role="status">{{namedBlendSafe}} · 下载时不写入工程</p>
          <div class="dialog-actions"><DialogClose as-child><button type="button">取消</button></DialogClose>
            <button type="submit" class="apply" :disabled="!namedBlendSafe||!namedBlendIsCurrent||!namedBlendSlotOK">下载命名副本</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
  <DialogRoot v-model:open="addDialog">
    <DialogPortal><DialogOverlay class="veil"/><DialogContent class="help add-dialog">
      <DialogTitle>调整上一步 · {{addName}}</DialogTitle>
      <DialogDescription>在 Blender 中重算这次创建，不增加对象或撤销步数。</DialogDescription>
      <div v-if="addDraft" class="primitive-options">
        <label v-for="[key] in addOptionEntries" :key="key">
          <span>{{primitiveLabels[key]||key}}</span>
          <select v-if="key.endsWith('fill_type')" v-model="addDraft.params[key]" :aria-label="primitiveLabels[key]">
            <option v-for="[value,label] in fillOptions" :key="value" :value="value">{{label}}</option>
          </select>
          <input v-else v-model.number="addDraft.params[key]" :aria-label="primitiveLabels[key]" type="number" :step="integerProps.has(key)?1:.1">
        </label>
        <label><span>生成 UV</span><input type="checkbox" v-model="addDraft.params.uv"></label>
        <div class="dialog-triple"><b>位置</b><input v-for="(_,i) in addDraft.at" :key="i" type="number" step=".1" :aria-label="'创建位置 '+'XYZ'[i]" v-model.number="addDraft.at[i]"></div>
        <div class="dialog-triple"><b>旋转（度）</b><input v-for="(_,i) in addDraft.rotation" :key="i" type="number" step="1" :aria-label="'创建旋转 '+'XYZ'[i]" v-model.number="addDraft.rotation[i]"></div>
      </div>
      <p v-if="err" class="warn" role="alert">{{err}}</p>
      <div class="dialog-actions"><DialogClose>取消</DialogClose><button class="apply" :disabled="busy||!state?.lastAdd" @click="applyAdd">重算此几何体</button></div>
    </DialogContent></DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="itemCenterDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help coordinate-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>设置选区中心</DialogTitle>
        <DialogDescription>等量平移选区中的去重顶点，保持选区形状与对象原点。确认后才保存。</DialogDescription>
        <form v-if="itemCenterDraft" novalidate @submit.prevent="applyItemCenter">
          <div class="coordinate-fields">
            <label v-for="(axis,i) in ['X','Y','Z']" :key="axis">{{axis}}（{{itemCenterDraft.space==='WORLD'?'世界':'本地'}}）
              <input type="number" step="any" v-model.number="itemCenterFields[i]" :aria-label="'目标中心 '+axis"/>
            </label>
          </div>
          <p class="inset-stage" role="status">{{itemCenterStatus}}</p>
          <p v-if="itemCenterResult">{{itemCenterResult.count}} 个顶点 · 青色为移动后布线</p>
          <p v-if="itemCenterResult?.modifiersOmitted">预览为原始网格，修改器在确认后更新。</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!itemCenterResult">应用统一平移</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
  <DialogRoot v-model:open="dimensionDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help coordinate-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>调整对象尺寸</DialogTitle>
        <DialogDescription>按对象自身 X/Y/Z 轴和场景单位设置尺寸。确认后只改变必要的缩放值，不移动原点或改网格顶点。</DialogDescription>
        <form v-if="dimensionDraft" novalidate @submit.prevent="applyDimensions">
          <div class="coordinate-fields">
            <label v-for="(axis,i) in ['X','Y','Z']" :key="axis">{{axis}}（{{dimensionDraft.unit}}）
              <input type="number" step="any" :aria-label="'目标尺寸 '+axis" :disabled="!!dimensionDraft.locked[i]" v-model.number="dimensionValues[i]"/>
            </label>
          </div>
          <p class="inset-stage">确认前不写入存档。</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!dimensionPayload">写入尺寸</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
  <DialogRoot v-model:open="cursorDialog">
    <DialogPortal><DialogOverlay class="veil"/>
      <DialogContent class="help cursor-dialog">
        <DialogTitle>放置 3D 游标</DialogTitle>
        <DialogDescription>输入世界 X/Y/Z 坐标。只移动场景游标，不移动网格。</DialogDescription>
        <form @submit.prevent="commitCursor">
          <div class="cursor-form">
            <label v-for="(axis,i) in ['X','Y','Z']" :key="axis">{{axis}}
              <input v-model="cursorDraft[i]" :aria-label="'游标 '+axis" type="number" step="any" min="-10000" max="10000" required/>
            </label>
          </div>
          <div class="dialog-actions"><DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!cursorChanged||!canPlaceCursor">应用坐标</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <section v-if="insetGesture" class="inset-pointer-hud" :aria-label="bevelDraft?'鼠标倒角':'鼠标内插'">
    <strong>{{insetTitle}} · {{bevelDraft?'偏移量':'厚度'}} {{insetThickness}}<template v-if="bevelDraft"> · {{bevelSegments}} 段</template></strong>
    <span role="status">{{insetStage}}</span>
    <small>{{bevelDraft?'鼠标或数字调偏移量 · 滚轮改段数':'鼠标或数字调厚度'}} · 左键 / Enter 应用 · 右键 / Esc 取消</small>
  </section>
  <DialogRoot v-model:open="insetDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="returnInsetFocus">
        <DialogTitle>{{insetTitle}} · {{bevelDraft?'Ctrl+B':'I'}}</DialogTitle>
        <DialogDescription v-if="bevelDraft">对小型封闭凸网格的一条凸棱做 1–4 段倒角。偏移量使用网格本地单位，沿相邻面从原棱量到新外沿，不是两条新外沿的距离。</DialogDescription>
        <DialogDescription v-else>沿选面外边界等距内缩。支持 1–32 个面；多面必须共边连通、共平面，外边界为凸形且无孔。厚度是网格本地单位，确认后写入 Blender。</DialogDescription>
        <form @submit.prevent="applyInset">
          <p><label>{{bevelDraft?'偏移量（Offset）':'内插厚度'}} <input v-model="insetThickness" type="number" min="0.00001" max="1000" step="any" required/></label></p>
          <p v-if="bevelDraft"><label>段数 <input v-model="bevelSegments" type="number" min="1" max="4" step="1" required/></label></p>
          <p class="inset-stage" role="status">{{insetStage}}</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!validInset||!matchingInset||!insetApproved">{{bevelDraft?'应用倒角':'应用内插'}}</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot :open="collapseOpen" @update:open="setCollapseDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help collapse-wire-dialog" @close-auto-focus="contextReturnFocus">
        <DialogTitle>塌陷独立线链 · Collapse</DialogTitle>
        <DialogDescription>仅支持完整、互相独立的开放线链；每个连通分量变成一个原生顶点。不是到中心，不支持面塌陷。</DialogDescription>
        <p class="inset-stage" role="status">{{collapseState.stage}}</p>
        <template v-if="collapseState.preview">
          <p>原生预览：{{collapseState.preview.components.length}} 个连通分量 · 点／边／面 {{collapseState.preview.before.join('／')}} → {{collapseState.preview.after.join('／')}}</p>
          <p>青色标记显示实际原生保留点。确认才写入存档；未选独立线链保留。</p>
        </template>
        <div class="dialog-actions">
          <DialogClose as-child><button type="button">取消</button></DialogClose>
          <button class="apply" type="button" :disabled="!collapseCanApply" @click="applyCollapse(collapseState)">应用塌陷</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot :open="deleteLoopOpen" @update:open="setDeleteLoopDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help delete-edge-loop-dialog" @close-auto-focus="contextReturnFocus">
        <DialogTitle>删除边循环 · Delete Edge Loops</DialogTitle>
        <DialogDescription>仅支持完整三层矩形闭壳的中部四边循环，保留外围角点和闭壳。不是普通溶解边，不支持任意边环。使用原生默认 Face Split。</DialogDescription>
        <p class="inset-stage" role="status">{{deleteLoopState.stage}}</p>
        <template v-if="deleteLoopState.preview">
          <p>原生预览：点／边／面 {{deleteLoopState.preview.before.join('／')}} → {{deleteLoopState.preview.after.join('／')}}</p>
          <p>青色线为原生保留边；当前橙色中部循环将移除。确认才写入存档。</p>
        </template>
        <div class="dialog-actions">
          <DialogClose as-child><button type="button">取消</button></DialogClose>
          <button class="apply" type="button" :disabled="!deleteLoopCanApply" @click="applyDeleteLoop(deleteLoopState)">应用删除边循环</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot :open="subdivideWireOpen" @update:open="setSubdivideWireDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help subdivide-wire-dialog" @close-auto-focus="contextReturnFocus">
        <DialogTitle>细分独立裸边 · Subdivide</DialogTitle>
        <DialogDescription>仅支持 1–16 条互相独立的裸边；固定一次等分、零平滑，不支持面或任意边环。</DialogDescription>
        <p class="inset-stage" role="status">{{subdivideWireState.stage}}</p>
        <p v-if="subdivideWireState.preview">原生预览：点／边／面 {{subdivideWireState.preview.before.join('／')}} → {{subdivideWireState.preview.after.join('／')}}。青色为原生细分边及新顶点，确认才写入。</p>
        <div class="dialog-actions">
          <DialogClose as-child><button type="button">取消</button></DialogClose>
          <button class="apply" type="button" :disabled="!subdivideWireCanApply" @click="applySubdivideWire(subdivideWireState)">应用细分</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot :open="extrudeVertexOpen" @update:open="setExtrudeVertexDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help extrude-vertex-dialog" @close-auto-focus="contextReturnFocus">
        <DialogTitle>挤出独立顶点 · Extrude Vertices</DialogTitle>
        <DialogDescription>仅一个孤立点或开放裸线端点。明确本地轴向距离（非零），原生增加一个点和一条边；不会挤出面或多个点。</DialogDescription>
        <p><label>本地轴 <select v-model="extrudeVertexAxis" :disabled="extrudeVertexState.phase!=='idle'"><option>X</option><option>Y</option><option>Z</option></select></label></p>
        <p><label>距离（本地单位） <input v-model="extrudeVertexDistance" type="number" min="-1000" max="1000" step="any" :disabled="extrudeVertexState.phase!=='idle'"/></label></p>
        <p class="inset-stage" role="status">{{extrudeVertexState.stage||'填写轴向距离，再计算原生预览；未写入存档'}}</p>
        <p v-if="extrudeVertexState.preview">原生预览：点／边／面 {{extrudeVertexState.preview.before.join('／')}} → {{extrudeVertexState.preview.after.join('／')}}。青色为原生新点与新边，确认才写入。</p>
        <div class="dialog-actions">
          <DialogClose as-child><button type="button">取消</button></DialogClose>
          <button type="button" :disabled="!extrudeVertexCanPreview" @click="previewExtrudeVertex">计算预览</button>
          <button class="apply" type="button" :disabled="!extrudeVertexCanApply" @click="applyExtrudeVertex(extrudeVertexState)">应用挤出</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="weldDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="contextReturnFocus">
        <DialogTitle>{{weldSettings?weldLabel:'合并 · M'}}</DialogTitle>
        <DialogDescription>{{!weldSettings?'选择合并方式。':weldKind==='DISTANCE'?'仅合并距离内的选中顶点；距离使用网格本地单位。青色标记是合并后的保留点。':'只合并选中顶点，青色标记是合并后的保留点。'}}</DialogDescription>
        <div v-if="!weldSettings">
          <div class="dialog-actions">
            <button :disabled="!weldDraft?.order" @click="chooseWeldKind('FIRST')">到首选点</button>
            <button :disabled="!weldDraft?.order" @click="chooseWeldKind('LAST')">到末选点</button>
          </div>
          <p v-if="!weldDraft?.order">逐个点击顶点后，才可以按选择顺序合并。</p>
          <div class="dialog-actions">
            <button @click="chooseWeldKind('CENTER')">到中心</button>
            <button @click="chooseWeldKind('CURSOR')">到 3D 游标</button>
            <button class="apply" @click="chooseWeldKind('DISTANCE')">按距离</button>
          </div>
        </div>
        <form v-else @submit.prevent="applyWeld">
          <p v-if="weldKind==='DISTANCE'"><label>合并距离 <input v-model="weldDistance" type="number" min="0.000001" max="10" step="any" required/></label></p>
          <p class="inset-stage" role="status">{{weldStage}}</p>
          <p v-if="weldResult&&orderMerge(weldKind)">保留顶点 {{weldDraft.order[weldKind==='FIRST'?0:weldDraft.order.length-1]+1}}</p>
          <p v-if="weldResult">将减少 {{weldResult.before[0]-weldResult.after[0]}} 个顶点 · 点／边／面 {{weldResult.before.join('／')}} → {{weldResult.after.join('／')}}</p>
          <p v-if="weldResult&&weldResult.before[2]>weldResult.after[2]" role="alert">确认后将移除 {{weldResult.before[2]-weldResult.after[2]}} 个面。</p>
          <p v-if="weldResult?.modifiersOmitted">仅预览原网格，修改器确认后重新计算。</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!weldMatching||!weldValid||!weldResult">应用合并</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <section v-if="slideVertexGesture" class="inset-pointer-hud" aria-label="鼠标顶点滑移">
    <strong>顶点滑移<template v-if="slideVertexChoice"> · 朝顶点 {{slideVertexChoice.id+1}} · 比例 {{slideVertexChoice.factor}}</template></strong>
    <span role="status">{{slideVertexStage}}</span>
    <small>沿可见边移动鼠标 · 左键 / Enter 应用 · 右键 / Esc 取消</small>
  </section>
  <section v-if="duplicatePlacement" class="inset-pointer-hud" aria-label="放置网格副本">
    <strong>{{duplicatePlacement.kind==='object'?(duplicateLinked?'放置共享网格副本':'放置独立对象副本'):'放置网格副本'}} · {{placementHint}}</strong>
    <span>世界偏移 X / Y / Z：{{placementOffsets.every(x=>x!=='')?placementOffsets.join(' / '):'不可用'}}</span>
    <span role="status">{{placementStatus}}</span>
    <span>X/Y/Z 锁轴 · 左键/Enter 确认 · Esc/右键取消整次复制</span>
  </section>
  <section v-if="extrudeGesture" class="inset-pointer-hud" aria-label="鼠标法线挤出">
    <strong>沿法线挤出 · {{Number.isFinite(extrudeDistance)?extrudeDistance:'超出范围'}}</strong>
    <span role="status">{{extrudeStage}}</span>
    <small>鼠标或键入距离 · 左键/Enter 确认 · 右键/Esc 取消</small>
  </section>
  <DialogRoot v-model:open="shadeMenu">
    <DialogPortal><DialogOverlay class="veil snap-veil"/>
      <DialogContent :class="shadePlacement?'snap-pie shade-pie':'help shade-list'" :style="shadeStyle"
        @keydown="shadeMenuKeys" @close-auto-focus="returnShadeFocus">
        <div :class="shadePlacement?'snap-head':''">
          <DialogTitle>视口着色 · Z</DialogTitle>
          <DialogDescription :class="shadePlacement?'snap-a11y':''">只改变网页视口。左键盘方向为线框，右为实心；穿透仍用 Alt+Z。材质预览与渲染尚未实现。</DialogDescription>
          <DialogClose v-if="shadePlacement" as-child><button type="button" class="snap-cancel">取消</button></DialogClose>
        </div>
        <div :class="shadePlacement?'snap-spokes':'shade-options'">
          <button v-for="slot in shadeSlots" :key="slot.value" type="button" :class="'snap-'+slot.direction"
            :aria-label="slot.label" :aria-pressed="slot.enabled?shading===slot.value:undefined"
            :disabled="!slot.enabled" @click="setShading(slot.value)">
            {{slot.label}} <small v-if="!slot.enabled">未实现</small>
          </button>
        </div>
        <DialogClose v-if="!shadePlacement" as-child><button type="button">取消</button></DialogClose>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="extrudeDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help">
        <DialogTitle>挤出选中边／面 · E</DialogTitle>
        <DialogDescription>青色线框显示新增端部，浅色线是侧壁轮廓。方向、距离和拓扑确认后才写入。</DialogDescription>
        <form @submit.prevent="applyExtrude">
          <label>挤出方向 <select aria-label="挤出方向" v-model="extrudeDirection">
            <option v-if="extrudeDraft?.mode==='f'" value="NORMAL">选面法线</option>
            <option value="X">世界 X</option><option value="Y">世界 Y</option><option value="Z">世界 Z</option>
          </select></label>
          <label>世界距离 <input type="number" aria-label="挤出世界距离" v-model.number="extrudeDistance" min="-1000" max="1000" step="any"/></label>
          <p class="inset-stage" role="status">{{extrudeStage}}</p>
          <p v-if="extrudeResult">{{extrudeResult.before.join('／')}} → {{extrudeResult.count.join('／')}}（点／边／面）</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!extrudeResult">应用挤出</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="renameDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help">
        <DialogTitle>重命名对象 · F2</DialogTitle>
        <DialogDescription>只修改对象名称，不改网格数据的名称、几何和位置。</DialogDescription>
        <form @submit.prevent="applyRename">
          <label>对象新名称 <input v-model="renameText" aria-label="对象新名称" maxlength="63" @focus="$event.target.select()"/></label>
          <p class="inset-stage" role="status">{{renameValidation||'可重命名 · 未写入存档'}}</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!renameMatching||!!renameValidation">应用重命名</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="triPairDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>三角对转四边面 · Alt+J</DialogTitle>
        <DialogDescription>珊瑚色标出将移除的公共对角线。只合并两个相邻、同平面、属性连续的三角面；UV 缝、锐边和材质边界会被保留。</DialogDescription>
        <form @submit.prevent="applyJoinTriPair">
          <p class="inset-stage" role="status">{{triPairStage}}</p>
          <p v-if="triPairResult">2 个三角面 → 1 个四边面 · {{triPairResult.before.join('／')}} → {{triPairResult.count.join('／')}}（点／边／面）</p>
          <p v-if="triPairResult?.modifiersOmitted">仅预览原网格。修改器结果在确认后更新，旧网格以外的修改器效果不在此预览中。</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!triPairResult||!triPairParams">应用合并</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="triangulateDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>三角化选面 · Ctrl+T</DialogTitle>
        <DialogDescription>青色标出会写入的真实对角边。Blender 采用默认 Beauty 方法，只拆所选的多边面，不移动顶点或修改未选面。</DialogDescription>
        <form @submit.prevent="applyTriangulateFaces">
          <p class="inset-stage" role="status">{{triangulateStage}}</p>
          <p v-if="triangulateResult">{{triangulateResult.targets}} 个选面 → {{triangulateResult.trianglesMade}} 个三角面 · {{triangulateResult.before.join('／')}} → {{triangulateResult.count.join('／')}}（点／边／面）</p>
          <p v-if="triangulateResult?.modifiersOmitted">仅预览原网格。修改器结果在确认后更新，新增面不会自动展开 UV。</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!triangulateResult||!triangulateParams">应用三角化</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <IndividualInsetDialog v-model:open="individualInsetOpen" :session="individualInsetSession" v-model:draft="individualInsetDraft"
    @confirm="applyIndividualInset" @return-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus({preventScroll:true})}"/>
  <CheckerSelectionDialog :open="checkerOpen" :session="checkerSession" v-model:draft="checkerDraft"
    @update:open="value=>{if(!value)closeCheckerSelection()}" @confirm="applyCheckerSelection"
    @return-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus({preventScroll:true})}"/>
  <ShrinkFattenDialog v-model:open="shrinkFattenOpen" :session="shrinkFattenSession" v-model:draft="shrinkFattenDraft"
    @confirm="applyShrinkFatten" @return-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus({preventScroll:true})}"/>
  <BisectDialog v-model:open="bisectOpen" :session="bisectSession" v-model:draft="bisectDraft"
    @confirm="applyBisect" @return-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus({preventScroll:true})}"/>
  <ToSphereDialog v-model:open="sphereOpen" :session="sphereSession" v-model:draft="sphereDraft" @confirm="applySphere"
    @return-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus({preventScroll:true})}"/>
  <ExtrudeNormalsDialog v-model:open="extrudeNormalsOpen" :session="extrudeNormalsSession" v-model:draft="extrudeNormalsDraft"
    @confirm="applyExtrudeNormals" @return-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus({preventScroll:true})}"/>
  <SplitNonplanarDialog v-model:open="splitNonplanarOpen" :session="splitNonplanarSession" v-model:draft="splitNonplanarDraft"
    @confirm="applySplitNonplanar" @return-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus({preventScroll:true})}"/>
  <DeleteLooseDialog v-model:open="deleteLooseOpen" :session="deleteLooseSession" v-model:draft="deleteLooseDraft"
    @confirm="applyDeleteLoose" @return-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus({preventScroll:true})}"/>
  <DegenerateDissolveDialog v-model:open="degenerateDissolveOpen" :session="degenerateDissolveSession" v-model:draft="degenerateDissolveDraft"
    @confirm="applyDegenerateDissolve" @return-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus({preventScroll:true})}"/>
  <SolidifyFacesDialog v-model:open="solidifyFacesOpen" :session="solidifyFacesSession" v-model:draft="solidifyFacesDraft" @confirm="applySolidifyFaces"
    @return-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus({preventScroll:true})}"/>
  <SpinWireDialog v-model:open="spinWireOpen" :session="spinWireSession" v-model:draft="spinWireDraft"
    @confirm="applySpinWire" @return-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus({preventScroll:true})}"/>
  <OutsetDialog v-model:open="outsetOpen" :session="outsetSession" v-model:draft="outsetDraft"
    @confirm="applyOutset" @return-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus({preventScroll:true})}"/>
  <IndividualExtrudeDialog v-model:open="individualExtrudeOpen" :session="individualExtrudeSession" v-model:draft="individualExtrudeDraft"
    @confirm="applyIndividualExtrude" @return-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus({preventScroll:true})}"/>
  <VertexBevelDialog v-model:open="vertexBevelOpen" :session="vertexBevelSession" v-model:draft="vertexBevelDraft"
    @confirm="applyVertexBevel" @return-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus({preventScroll:true})}"/>
  <GridFillDialog v-model:open="gridFillOpen" :session="gridFillSession" v-model:draft="gridFillDraft"
    @confirm="applyGridFill" @return-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus({preventScroll:true})}"/>
  <DialogRoot v-model:open="fillDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>填充开口为面</DialogTitle>
        <DialogDescription>青色区域是 Blender 计算的新面。仅封闭一条近似共面的简单开口边界；不移动点、不加内部布线。</DialogDescription>
        <form @submit.prevent="applyFillRim">
          <p class="inset-stage" role="status">{{fillStage}}</p>
          <p v-if="fillResult">新增 1 个 {{fillResult.sides}} 边面 · {{fillResult.before.join('／')}} → {{fillResult.count.join('／')}}（点／边／面）</p>
          <p v-if="fillResult?.modifiersOmitted">仅预览原网格。修改器结果在确认后更新，新增面不会自动展开 UV。</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!fillResult||!fillParams">应用补面</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="bridgeDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>桥接边界环</DialogTitle>
        <DialogDescription>青色标出新连接边。选两条边数相同、分离且近似平行的凸边界环，确认只添加四边面，不移动原顶点。</DialogDescription>
        <form @submit.prevent="applyBridgeRims">
          <p class="inset-stage" role="status">{{bridgeStage}}</p>
          <p v-if="bridgeResult">新增 {{bridgeResult.faces}} 个四边面 · {{bridgeResult.before.join('／')}} → {{bridgeResult.count.join('／')}}（点／边／面）</p>
          <p v-if="bridgeResult?.modifiersOmitted">仅预览原网格。修改器结果在确认后更新，新增面不会自动展开 UV。</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!bridgeResult||!bridgeParams">应用桥接</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="splitDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>原地拆分选面 · Y</DialogTitle>
        <DialogDescription>青色标出会断开的共用边。面不移动、不删面，也不创建新对象；拆开后可单独选择两边。</DialogDescription>
        <form @submit.prevent="applySplitFaces">
          <p class="inset-stage" role="status">{{splitStage}}</p>
          <p v-if="splitResult">断开 {{splitResult.inner.length}} 条共用边 · {{splitResult.before.join('／')}} → {{splitResult.count.join('／')}}（点／边／面）</p>
          <p v-if="splitResult?.modifiersOmitted">仅预览原网格。修改器结果在确认后更新，镜像焊接可能在显示上重新接缝。</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!splitResult||!splitParams">应用原地拆分</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="edgeLengthDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>按相似边长选边</DialogTitle>
        <DialogDescription>与任一选中边的世界长度平方比较（Blender 4.3.2 的方式）；仅追加可见边。</DialogDescription>
        <form @submit.prevent="applySimilarEdgeLength">
          <label>边长平方容差 <input type="number" min="0" max="1" step="any" aria-label="边长平方容差" v-model.number="edgeLengthTolerance"></label>
          <p class="inset-stage" role="status">{{edgeLengthMatches?'匹配 '+edgeLengthMatches.length+' 条边 · 未写入存档':'请选择可见参考边并输入 0 到 1 的数字'}}</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!edgeLengthMatches">选择相似边</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="edgeFaceCountDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>按相邻面数量选边</DialogTitle>
        <DialogDescription>比较原始网格中每条边连接的面数；满足任一参考边条件即可追加到选区，不选隐藏边。</DialogDescription>
        <form @submit.prevent="applySimilarEdgeFaceCount">
          <label>比较方式 <select aria-label="相邻面数比较" v-model="edgeFaceCountCompare"><option value="EQUAL">等于</option><option value="GREATER">大于</option><option value="LESS">小于</option></select></label>
          <p class="inset-stage" role="status">{{edgeFaceCountMatches?'匹配 '+edgeFaceCountMatches.length+' 条边 · 未写入存档':'请选择一条可见参考边'}}</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!edgeFaceCountMatches">追加相似边</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="edgeDirectionDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>按相似方向选边</DialogTitle>
        <DialogDescription>与任一可见参考边比较世界坐标夹角，不区分边的正反方向；跳过零长度与隐藏边。</DialogDescription>
        <form @submit.prevent="applySimilarEdgeDirection">
          <label>方向角度容差 <input type="number" min="0" max="90" step="any" aria-label="方向角度容差" v-model.number="edgeDirectionDegrees"></label>
          <p class="inset-stage" role="status">{{edgeDirectionMatches?'匹配 '+edgeDirectionMatches.length+' 条边 · 未写入存档':'请选择可见参考边并输入 0 到 90 度的数字'}}</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!edgeDirectionMatches">选择相似边</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="areaDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>按相似{{metricLabel}}选面</DialogTitle>
        <DialogDescription>与任一当前选中面的世界{{metricLabel}}比较，追加匹配的可见面。容差单位为 {{metricUnit}}。</DialogDescription>
        <form @submit.prevent="applySimilarArea">
          <label>绝对容差 <input type="number" min="0" :max="faceMetric==='NORMAL'?180:1" step="any" :aria-label="metricLabel+'容差'" v-model.number="areaThreshold"></label>
          <p class="inset-stage" role="status">{{areaMatches?'匹配 '+areaMatches.length+' 个面 · 未写入存档':'请选择可见的参考面并输入 有效容差'}}</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!areaMatches">选择相似面</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="bySidesDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>按边数选面</DialogTitle>
        <DialogDescription>按原始面的边数筛选，不把显示用的三角面算进去，也不选隐藏的面。</DialogDescription>
        <form @submit.prevent="applyBySides">
          <div class="row">
            <select aria-label="边数比较" v-model="sideCompare"><option value="LESS">少于</option><option value="EQUAL">等于</option><option value="GREATER">多于</option><option value="NOTEQUAL">不等于</option></select>
            <input type="number" min="3" max="2147483647" step="1" aria-label="每面边数" v-model.number="sideCount">
          </div>
          <label><input type="checkbox" v-model="sideExtend">追加到当前选区</label>
          <p class="inset-stage" role="status">{{sideMatches?'匹配 '+sideMatches.length+' 个面 · 未写入存档':'请输入至少为 3 的整数边数'}}</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!sideMatches">选择匹配面</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="normalsDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>{{normalsDraft?.flip?'翻转所选面法线':'重算所选壳外侧法线 · Shift+N'}}</DialogTitle>
        <DialogDescription>{{normalsDraft?.flip?'反转所选面的顶点绕序，开放面也可操作。未选面不改。':'仅修正所选的完整闭合壳，其他未选面不改。开放面或部分壳选择不执行。'}}</DialogDescription>
        <form @submit.prevent="applyRecalcNormals">
          <p class="inset-stage" role="status">{{normalsStage}}</p>
          <p v-if="normalsResult">{{normalsDraft?.flip?'':'所选 '+normalsResult.shells+' 个壳体、'}}{{normalsResult.selected}} 个面，翻转 {{normalsResult.changed.length}} 个面。</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!normalsResult||!normalsParams">{{normalsDraft?.flip?'应用翻转':'应用外侧法线'}}</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="singleUserDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>解除选中对象的网格共享</DialogTitle>
        <DialogDescription>只给 {{singleUserDraft?.object}} 复制一份网格。对象不移动，其他对象继续使用原网格。</DialogDescription>
        <form @submit.prevent="commitSingleUserMesh">
          <p class="inset-stage" role="status">{{singleUserStage}}</p>
          <template v-if="singleUserResult">
            <p>当前 {{singleUserResult.users}} 个对象共享「{{singleUserResult.dataName}}」。</p>
            <p>确认后，选中对象可单独编辑；原网格保留 {{singleUserResult.users-1}} 个使用者。</p>
          </template>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!singleUserResult||!singleUserParams">解除共享</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="originDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>原点到 3D 游标</DialogTitle>
        <DialogDescription>{{originDraft?.object}}：只移动对象原点，网格在世界中的位置和 3D 游标不变。</DialogDescription>
        <form @submit.prevent="commitOriginToCursor">
          <p class="inset-stage" role="status">{{originStage}}</p>
          <template v-if="originResult">
            <p>当前世界原点：{{transformTriplet(originResult.oldOrigin)}}</p>
            <p>目标世界原点：{{transformTriplet(originResult.origin)}}</p>
          </template>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!originResult||!originParams">设置原点</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="applyTransformDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>应用对象变换 · Ctrl+A</DialogTitle>
        <DialogDescription>{{applyTransformDraft?.object}}：将变换写入网格数据，世界空间中的几何位置不变。</DialogDescription>
        <form @submit.prevent="commitApplyTransform">
          <label>应用范围
            <select v-model="applyTransformKind" aria-label="应用变换范围">
              <option value="ROTATION_SCALE">旋转和缩放</option>
              <option value="ROTATION">仅旋转</option>
              <option value="SCALE">仅缩放</option>
            </select>
          </label>
          <p class="inset-stage" role="status">{{applyTransformStage}}</p>
          <template v-if="applyTransformResult">
            <p>旋转（度）：{{transformTriplet(applyTransformResult.oldRotation)}} → {{transformTriplet(applyTransformResult.rotation)}}</p>
            <p>缩放：{{transformTriplet(applyTransformResult.oldScale)}} → {{transformTriplet(applyTransformResult.scale)}}</p>
          </template>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!applyTransformResult||!applyTransformParams">应用变换</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="duplicateElementsDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>复制网格选区 · Shift+D</DialogTitle>
        <DialogDescription>在同一网格中复制所选点、边或面，不与原几何焊接。青色是副本位置。</DialogDescription>
        <form @submit.prevent="applyDuplicateElements">
          <div class="duplicate-offsets">
            <label v-for="(axis,i) in ['X','Y','Z']" :key="axis">{{axis}}
              <input type="number" :aria-label="'选区世界偏移 '+axis" v-model.number="elementOffsets[i]" step="any" min="-10000" max="10000"/>
            </label>
          </div>
          <p class="inset-stage" role="status">{{elementDuplicateStatus}}</p>
          <p v-if="elementDuplicateResult">{{elementDuplicateResult.before.join('／')}} → {{elementDuplicateResult.count.join('／')}}（点／边／面）</p>
          <p v-if="elementDuplicateResult&&elementOffsets.every(x=>x===0)">零偏移：副本与原几何重叠，但不会焊接。</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!elementDuplicateResult">应用选区复制</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="duplicateDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help">
        <DialogTitle>{{duplicateLinked?'创建共享网格副本 · Alt+D':'独立复制对象 · Shift+D'}}</DialogTitle>
        <DialogDescription>{{duplicateLinked?'青色是副本位置。原对象和副本共用同一网格；网页锁定两者的几何编辑，但可以单独修改对象变换。':'保留原对象。青色是副本的预览位置；确认后两件的网格可分别编辑。'}}</DialogDescription>
        <form @submit.prevent="applyDuplicate">
          <label>副本名称 <input v-model="duplicateName" aria-label="副本名称" placeholder="留空自动编号" maxlength="63"/></label>
          <div class="duplicate-offsets">
            <label v-for="(axis,i) in ['X','Y','Z']" :key="axis">{{axis}}
              <input type="number" :aria-label="'世界偏移 '+axis" v-model.number="duplicateOffsets[i]" step="any" min="-10000" max="10000"/>
            </label>
          </div>
          <p class="inset-stage" role="status">{{duplicateStage}}</p>
          <p v-if="duplicateResult">{{duplicateResult.name}} · {{duplicateResult.count.join('／')}}（点／边／面）</p>
          <p v-if="duplicateResult&&duplicateResult.offset.every(x=>x===0)">零偏移：副本会与原对象重叠。</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!duplicateResult||!duplicateParams">{{duplicateLinked?'应用共享复制':'应用独立复制'}}</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="joinDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help">
        <DialogTitle>合并为活动对象 · Ctrl+J</DialogTitle>
        <DialogDescription>保留活动对象 {{joinDraft?.object}} 的原点与变换。把 {{joinDraft?.source}} 的网格原位并入后，移除来源对象本身；不会焊接顶点。</DialogDescription>
        <form @submit.prevent="applyJoin">
          <p class="inset-stage" role="status">{{joinStage}}</p>
          <p v-if="joinResult">活动对象 {{joinResult.targetCount.join('／')}} ＋ 来源 {{joinResult.sourceCount.join('／')}} → {{joinResult.total.join('／')}}（点／边／面）</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!joinMatching||!joinResult">应用对象合并</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="separateDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help">
        <DialogTitle>分离所选部件 · P</DialogTitle>
        <DialogDescription>把完整的相连部件变成独立 Blender 对象，不改变它所在的位置；不同对象间不再共用网格。首版不支持切开仍相连的边。</DialogDescription>
        <form @submit.prevent="applySeparate">
          <label>新对象名称 <input v-model="separateName" aria-label="新对象名称" placeholder="留空由 Blender 命名" maxlength="63"/></label>
          <p class="inset-stage" role="status">{{separateStage}}</p>
          <p v-if="separateResult">原对象保留 {{separateResult.remaining.join('／')}}；新对象 {{separateResult.separated.join('／')}}（点／边／面）</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!separateMatching||!separateResult">应用分离</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="slideVertexOpen">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help">
        <DialogTitle>顶点滑移 · Shift+V</DialogTitle>
        <DialogDescription>只移动所选点，沿一条已有相邻边。0.5 是原边中点；青色点代表提交后的位置。</DialogDescription>
        <form @submit.prevent="applySlideVertex">
          <p><label>沿边朝向
            <select v-model="slideVertexTip" aria-label="滑移相邻点">
              <option v-for="id in slideVertexRails" :key="id" :value="id">顶点 {{id+1}}（{{mesh.vertices[id].map(v=>Number(v.toFixed(3))).join(', ')}}）</option>
            </select>
          </label></p>
          <p><label>比例 <input v-model="slideVertexRatio" aria-label="滑移比例" type="number" min=".00001" max=".99" step="any" required/></label></p>
          <p class="inset-stage" role="status">{{slideVertexStage}}</p>
          <p v-if="slideVertexResult">点／边／面仍是 {{slideVertexResult.count.join('／')}}</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!slideVertexMatching||!slideVertexValid||!slideVertexResult">应用滑移</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="viewSaveOpen">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help">
        <DialogTitle>保存当前视角到 Blender</DialogTitle>
        <DialogDescription>只更新 {{viewSaveDraft?.workspace}} 的 3D 视口，不移动场景相机或任何对象。</DialogDescription>
        <p>投影：{{viewSaveDraft?.projection==='ORTHO'?'正交':'透视'}} · 焦距 {{viewSaveDraft?.lens}}</p>
        <div class="dialog-actions">
          <DialogClose as-child><button type="button">取消</button></DialogClose>
          <button class="apply" type="button" :disabled="!canSaveView" @click="applyViewSave">保存视角</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="opSearchOpen">
    <DialogPortal><DialogOverlay class="veil opsearch-veil"/>
      <DialogContent class="help opsearch" data-geometry-origin-entry="search" data-origin-to-geometry-entry="search" data-origin-to-surface-entry="search" data-origin-to-volume-entry="search"
          @open-auto-focus="e=>{e.preventDefault();opSearchInput?.focus()}"
          @close-auto-focus="e=>{e.preventDefault();if(!executingSearch)host?.querySelector('canvas')?.focus({preventScroll:true})}">
        <DialogTitle>菜单搜索 <kbd>F3</kbd></DialogTitle>
        <DialogDescription>只显示当前模式可用的项，支持中英文搜索。</DialogDescription>
        <input ref="opSearchInput" v-model="opSearchQuery" aria-label="搜索建模命令" placeholder="例如：环切、Bevel、布尔"
          role="combobox" aria-expanded="true" aria-controls="op-search-options" :aria-activedescendant="activeOp?'os-'+activeOp.id:undefined"
          @keydown="searchMenuKeys"/>
        <ul id="op-search-options" role="listbox" aria-label="命令搜索结果">
          <li v-for="(row,i) in opSearchResults" :id="'os-'+row.id" :key="row.id" role="option"
              :aria-selected="opSearchIndex===i" :title="row.help||undefined" :aria-description="row.help||undefined" @mouseenter="opSearchIndex=i" @mousedown.prevent @click="launchOperator(row.id,$event)">
            <span><b>{{row.label}}</b><small>{{row.path}}</small></span><kbd v-if="row.shortcut">{{row.shortcut}}</kbd>
          </li>
        </ul>
        <p v-if="!opSearchResults.length" role="status">没有可用命令</p>
        <p class="hint">↑ ↓ 选择 · Enter 打开 · Esc 取消</p>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="bakeMirrorDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>应用镜像至原网格</DialogTitle>
        <DialogDescription>确认才把 Blender 镜像几何写入原网格，并移除此镜像修改器。</DialogDescription>
        <p v-if="bakeMirrorDraft">目标：{{bakeMirrorDraft.object}} · 修改器：{{bakeMirrorDraft.bake.modifier}}</p>
        <form @submit.prevent="applyBakeMirror">
          <p class="inset-stage" role="status">{{bakeMirrorStage}}</p>
          <template v-if="bakeMirrorResult">
            <p>原网格 点／边／面：{{bakeMirrorResult.before.join('／')}} → {{bakeMirrorResult.after.join('／')}}</p>
            <p>镜像轴 {{mirrorBakeAxes}} · 焊缝 {{bakeMirrorResult.settings.merge?'开启':'关闭'}} · 裁剪 {{bakeMirrorResult.settings.clipping?'开启':'关闭'}}</p>
            <p>位于局部镜像平面：{{mirrorBakePlanes}}</p>
            <p v-if="bakeMirrorResult.retained?.length">保留后续可编辑修改器：{{bakeMirrorResult.retained.join("、")}}</p>
          </template>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!bakeMirrorResult||!bakeMirrorParams">确认应用镜像</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="bakeBooleanDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>应用布尔至原网格</DialogTitle>
        <DialogDescription>确认后把 Blender 求值结果写入目标的原网格，移除此布尔修改器；不会删除或移动切割体。</DialogDescription>
        <p v-if="bakeBooleanDraft">目标：{{bakeBooleanDraft.object}} · 切割体：{{bakeBooleanDraft.bake.operand}}</p>
        <form @submit.prevent="applyBakeBoolean">
          <p class="inset-stage" role="status">{{bakeBooleanStage}}</p>
          <p v-if="bakeBooleanResult">点／边／面：{{bakeBooleanResult.before.join('／')}} → {{bakeBooleanResult.after.join('／')}}</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!bakeBooleanResult||!bakeBooleanParams">确认应用布尔</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="stackPairOpen">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help">
        <DialogTitle>预览调换镜像与布尔顺序</DialogTitle>
        <DialogDescription>由 Blender 临时求值。确认只改变两个修改器的先后，不应用修改器或删除切割体。</DialogDescription>
        <p role="status" class="inset-stage">{{stackPairStatus}}</p>
        <p v-if="stackPairPreview">当前：{{stackPairPreview.order.join(' → ')}}（{{stackPairPreview.before.join('／')}}）</p>
        <p v-if="stackPairPreview">调整后：{{stackPairPreview.next.join(' → ')}}（{{stackPairPreview.after.join('／')}}）</p>
        <div class="dialog-actions"><DialogClose>取消</DialogClose><button class="apply" :disabled="!stackPairPreview||!canSwapStackPair" @click="applyStackPair">确认调整顺序</button></div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
  <DialogRoot v-model:open="boolPreviewDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help">
        <DialogTitle>{{boolPreviewDraft?.pair?'快速布尔 · Blender EXACT':'只读布尔预览'}}</DialogTitle>
        <DialogDescription>Blender EXACT 在临时场景计算。预览时仅在视口隐去切割体，关闭即恢复，不修改存档。</DialogDescription>
        <p v-if="boolPreviewDraft?.pair">目标：{{boolPreviewDraft.object}} · 切割体：{{boolPreviewDraft.operand}}。确认后保留两件和原网格。</p>
        <button v-if="boolPreviewDraft?.pair" type="button" :disabled="!boolPreviewMatching||busy" class="wide"
          title="只交换活动目标与切割体，不写入存档" @click="swapQuickBooleanRoles">交换目标和切割体</button>
        <label v-if="boolPreviewDraft?.pair">布尔运算
          <select aria-label="快速布尔运算" :value="boolPreviewDraft.operation" @change="changeQuickBoolean($event.target.value)">
            <option v-for="[id,label] in quickBoolModes" :key="id" :value="id">{{label}}</option>
          </select>
        </label>
        <p class="inset-stage" role="status">{{boolPreviewStage}}</p>
        <p v-if="Number.isFinite(boolPreviewResult?.volumeDeltaFraction)">相对目标体积 {{boolPreviewResult.volumeDeltaFraction>0?'+':''}}{{(boolPreviewResult.volumeDeltaFraction*100).toFixed(1)}}%。</p>
        <p v-if="boolPreviewResult?.mirrorInput">先求值原镜像 {{boolPreviewResult.mirrorInput}}（{{boolPreviewResult.before.join('／')}}），再追加 EXACT 差集。</p>
        <p v-if="boolPreviewResult?.seamEdges">原笼子仍是开放半边；{{boolPreviewResult.seamEdges}} 条本地 {{boolPreviewResult.seamAxis}}=0 缝边由 Blender 镜像焊合后再计算差集。</p>
        <p v-if="boolPreviewResult">结果点／边／面 {{boolPreviewResult.count.join('／')}}<template v-if="!boolPreviewResult.count[2]">，结果无面</template></p>
        <div class="dialog-actions">
          <DialogClose as-child><button type="button">关闭预览</button></DialogClose>
          <button class="apply" type="button" :disabled="!boolPreviewMatching||!boolPreviewResult" @click="publishBoolPreview">保存为修改器</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="deleteDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help">
        <DialogTitle>删除 · X</DialogTitle>
        <DialogDescription>红色标出待移除的几何；如果希望去掉中线而不挖洞，请选「溶解边」。</DialogDescription>
        <form @submit.prevent="applyDelete">
          <div class="row">
            <button v-for="[key,label] in deleteChoices[deleteDraft?.mode]??[]" :key="key" type="button"
                :aria-pressed="deleteKind===key" @click="deleteKind=key">{{label}}</button>
            <button v-if="deleteDraft?.mode==='v'" :disabled="!canDissolveVertices" type="button" @click="openDissolveVertices(true)">溶解顶点</button>
            <button v-if="deleteDraft?.mode==='e'" :disabled="!canBevel" type="button" @click="openDeleteDissolve">溶解边</button>
          </div>
          <p v-if="deleteKind" class="inset-stage" role="status">{{deleteStage}}</p>
          <p v-if="deleteResult">点／边／面 {{deleteResult.before.join('／')}} → {{deleteResult.after.join('／')}}</p>
          <p v-if="deleteResult?.before[2]>deleteResult?.after[2]">将移除 {{deleteResult.before[2]-deleteResult.after[2]}} 个面。</p>
          <p v-if="deleteResult?.markersTruncated">预览标记已截断，计数仍覆盖全部结果。</p>
          <p v-if="deleteResult?.modifiersOmitted">仅预览原网格，修改器确认后重新计算。</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!deleteMatching||!deleteResult">应用删除</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="dissolveVerticesOpen">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>溶解顶点</DialogTitle>
        <DialogDescription>按 Blender 原生规则溶解 {{dissolveVerticesDraft?.ids.length}} 个选中顶点，相邻面的拓扑可能改变。</DialogDescription>
        <form @submit.prevent="applyDissolveVertices">
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!canDissolveVertices">应用溶解顶点</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="symmetrizeOpen">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>对称化 Symmetrize</DialogTitle>
        <DialogDescription>以物体局部坐标为准，将源侧复制到另一侧。请选择完整的独立网格部件。</DialogDescription>
        <form @submit.prevent="applySymmetrize">
          <label>复制方向
            <select v-model="symmetrizeDirection" aria-label="对称化复制方向">
              <option v-for="d in symmetrizeDirections" :key="d" :value="d">{{d}} → {{d[0]==='-'?'+':'-'}}{{d[1]}}</option>
            </select>
          </label>
          <label>合并距离 <input v-model="symmetrizeDistance" type="number" min="0" max="1" step="any" required aria-label="对称化合并距离"/></label>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!canSymmetrize||!symmetrizeValid">应用对称化</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="edgeCreaseOpen">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>{{bevelWeightDialog?'边倒角权重':'边折痕'}}</DialogTitle>
        <DialogDescription>{{bevelWeightDialog?'将所有选中边设为同一权重。0 清除，1 为最大权重；已有权重限制（Weight）的倒角修改器会读取它，不直接执行倒角。确认前不写入存档。':'将所有选中边设为同一数值。0 清除折痕，1 使用最大细分折痕。确认前不写入存档。'}}</DialogDescription>
        <form @submit.prevent="applyEdgeCrease">
          <label>{{bevelWeightDialog?'权重（0–1）':'折痕（0–1）'}} <input v-model.number="edgeCreaseValue" :aria-label="bevelWeightDialog?'边倒角权重':'边折痕强度'" type="number" min="0" max="1" step="any" required /></label>
          <p v-if="!edgeCreaseMatching" class="inset-stage" role="status">场景或选择已变化，请关闭后重试。</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!edgeCreaseValid||!edgeCreaseMatching">{{bevelWeightDialog?'应用边倒角权重':'应用边折痕'}}</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="limitedDissolveOpen">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>有限溶解</DialogTitle>
        <DialogDescription>橙线标出将移除的边。保护材质分界、接缝、锐边和 UV 分界；确认前不写入存档。</DialogDescription>
        <form @submit.prevent="applyLimitedDissolve">
          <label>角度阈值（°） <input v-model.number="limitedDissolveAngle" aria-label="有限溶解角度（度）" type="number" min="0" max="180" step="any" required /></label>
          <p class="inset-stage" role="status">{{limitedDissolveStage}}</p>
          <p v-if="limitedDissolveResult">点／边／面 {{limitedDissolveResult.before.join('／')}} → {{limitedDissolveResult.after.join('／')}}</p>
          <p v-if="limitedDissolveResult?.markersTruncated">只显示部分移除边，计数覆盖完整结果。</p>
          <p v-if="limitedDissolveResult?.modifiersOmitted">仅预览原网格，修改器确认后重新计算。</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!validLimitedAngle||!limitedDissolveMatching||!limitedDissolveResult">应用有限溶解</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
  <DialogRoot v-model:open="dissolveDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>溶解边</DialogTitle>
        <DialogDescription>移除一条共平面内边，把两侧合并成一个面。橙线将移除，青线保留，不会挖洞。</DialogDescription>
        <form @submit.prevent="applyDissolve">
          <p class="inset-stage" role="status">{{dissolveStage}}</p>
          <p v-if="dissolveResult">点／边／面 {{dissolveResult.before.join('／')}} → {{dissolveResult.after.join('／')}}</p>
          <p v-if="dissolveResult?.modifiersOmitted">仅预览原网格，修改器确认后重新计算。</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!dissolveMatching||!dissolveResult">应用溶解</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="sharpDialog">
    <DialogPortal>
      <DialogOverlay class="veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>调整上一步：选择锐边</DialogTitle>
        <DialogDescription>以操作前的选区为基础重算，不会累加上一次的结果，也不会写入 .blend。</DialogDescription>
        <form @submit.prevent="adjustSharp">
          <label>锐边角度（°） <input v-model.number="sharpAngleDraft" aria-label="锐边角度（度）" type="number" min="0.01" max="180" step="any" required /></label>
          <div class="dialog-actions"><DialogClose type="button">取消</DialogClose><button class="apply" type="submit" :disabled="!validSharpAngle||!canSelectSharp">重算锐边选区</button></div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="mirrorDialog">
    <DialogPortal>
      <DialogOverlay class="veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>调整上一步：选择镜像元素</DialogTitle>
        <DialogDescription>按对象局部坐标轴，从操作前的选区重算；不会写入 .blend。</DialogDescription>
        <form @submit.prevent="adjustMirror">
          <fieldset><legend>局部镜像轴</legend>
            <label v-for="axis in mirrorAxes" :key="axis"><input type="checkbox" :value="axis" v-model="mirrorAxesDraft" /> {{axis}}</label>
          </fieldset>
          <label><input type="checkbox" v-model="mirrorExtendDraft" /> 保留原选区</label>
          <div class="dialog-actions"><DialogClose type="button">取消</DialogClose><button class="apply" type="submit" :disabled="!canAdjustMirror||!mirrorAxesDraft.length">重算镜像选区</button></div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="snapDialog">
    <DialogPortal><DialogOverlay :class="['veil',{'snap-veil':snapPlacement}]"/>
      <DialogContent :class="snapPlacement?'snap-pie':'help cursor-snap'" :style="snapStyle"
        @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <div class="snap-head">
          <DialogTitle>吸附 · Shift+S</DialogTitle>
          <DialogDescription :class="{'snap-a11y':snapPlacement}">{{snapDraft?.display==='edit'?'以所选点、边、面覆盖的去重顶点计算世界中心。':'以所选可见对象的世界原点计算中心。'}} 灰色选项不可用。Esc 取消。</DialogDescription>
          <DialogClose v-if="snapPlacement" class="snap-cancel">取消</DialogClose>
        </div>
        <div :class="snapPlacement?'snap-spokes':'snap-actions'">
          <button v-for="slot in (snapPlacement?snapSlots:snapSlots.filter(s=>snapImplemented.has(s.id)))"
            :key="slot.id" type="button" :class="'snap-'+slot.direction" :data-direction="slot.direction"
            :disabled="!availableSnap(slot.id)" @click="chooseSnap(slot.id)">
            {{slot.label}}<small v-if="slot.id==='cursor-active'&&snapDraft?.display==='edit'">仅物体模式</small><small v-else-if="!snapImplemented.has(slot.id)">未实现</small>
          </button>
        </div>
        <div v-if="!snapPlacement" class="dialog-actions"><DialogClose>取消</DialogClose></div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <MaterialSlotLinkModeDialog v-model:open="materialLinkModeOpen" :session="materialLinkModeSession"
    :disabled="!materialLinkModeEligible.scope||busy" :stale="materialLinkModeStale" :reason="materialLinkModeEligible.reason"
    @confirm="confirmMaterialLinkMode" @return-focus="returnMaterialLinkModeFocus"/>
  <MaterialSlotRenameDialog v-model:open="materialRenameOpen" v-model:new-name="materialRenameDraft" :session="materialRenameSession"
    :disabled="!materialRenameEligible.scope||busy" :stale="materialRenameStale" :reason="materialRenameEligible.reason"
    @confirm="confirmMaterialRename" @return-focus="returnMaterialRenameFocus"/>
  <MaterialSlotRemoveDialog v-model:open="materialRemoveOpen" :session="materialRemoveSession"
    :disabled="!materialRemoveEligible.scope||busy" :stale="materialRemoveStale" :reason="materialRemoveEligible.reason"
    @confirm="confirmMaterialRemove" @return-focus="returnMaterialRemoveFocus"/>
  <MaterialCreateBindDialog v-model:open="materialCreateBindOpen" v-model:name="materialCreateBindName" v-model:hex="materialCreateBindHex"
    :session="materialCreateBindSession" :disabled="!materialCreateBindEligible.scope||busy"
    :stale="materialCreateBindStale" :reason="materialCreateBindEligible.reason"
    @confirm="confirmMaterialCreateBind" @return-focus="returnMaterialCreateBindFocus"/>
  <MaterialBindDialog v-model:open="materialBindOpen" v-model:query="materialBindQuery" v-model:selected-name="materialBindSelected"
    :session="materialBindSession" :catalog="materialBindCatalog" :request="materialBindRequest"
    :disabled="!materialBindEligible.scope||busy" :stale="materialBindStale" :reason="materialBindEligible.reason"
    :loading="materialBindLoading" :error="materialBindError" @retry="scheduleMaterialBindCatalog(0)"
    @confirm="confirmMaterialBind" @return-focus="returnMaterialBindFocus"/>
  <MaterialAttachDialog v-model:open="materialAttachOpen" v-model:query="materialAttachQuery" v-model:selected-name="materialAttachSelected" :session="materialAttachSession" :catalog="materialAttachCatalog" :request="materialAttachRequest" :disabled="!materialAttachEligible.scope||busy" :stale="materialAttachStale" :reason="materialAttachEligible.reason" :loading="materialAttachLoading" :error="materialAttachError" @retry="scheduleMaterialAttachCatalog(0)" @confirm="confirmMaterialAttach"/>
  <MaterialColorDialog v-model:open="materialColorOpen" v-model:hex="materialColorHex" :session="materialColorSession" :disabled="!materialColorEligible.scope||busy" :stale="materialColorStale" :reason="materialColorEligible.reason" @confirm="confirmMaterialColor"/>
  <MaterialCreateDialog v-model:open="materialCreateOpen" v-model:name="materialCreateNameDraft" v-model:hex="materialCreateHex" :session="materialCreateSession" :disabled="!materialCreateEligible.scope||busy" :stale="materialCreateStale" :reason="materialCreateEligible.reason" @confirm="confirmMaterialCreate"/>
  <UvResetDialog v-model:open="uvResetOpen" :session="uvResetSession" :disabled="!canUvReset||busy" :stale="uvResetStale" :reason="uvResetEligible.reason" @confirm="confirmUvReset"/>
  <UvPinDialog v-model:open="uvPinOpen" :session="uvPinSession" :disabled="!canUvPin||busy" :stale="uvPinStale" :reason="uvPinEligible.reason" @confirm="confirmUvPin"/>
  <UvRenameDialog v-model:open="uvRenameOpen" v-model:new-name="uvRenameDraft" :session="uvRenameSession" :disabled="!canUvRename||busy" :stale="uvRenameStale" :reason="uvRenameEligible.reason" @confirm="confirmUvRename"/>
  <UvAverageScaleDialog v-model:open="uvAverageOpen" :session="uvAverageSession" :disabled="!canUvAverage||busy" :stale="uvAverageStale" :reason="uvAverageEligible.reason" @confirm="confirmUvAverage"/>
  <UvPackDialog v-model:open="uvPackOpen" v-model:margin-text="uvPackMarginText" :session="uvPackSession" :options="uvPackOptions"
    :disabled="!canUvPack||busy" :stale="uvPackStale" :reason="uvPackEligible.reason" @confirm="confirmUvPack"/>
  <UvActivateDialog v-model:open="uvActivateOpen" v-model:target="uvActivateTarget" :session="uvActivateSession"
    :disabled="!activeUvActivateEligibility.scope||busy" :stale="uvActivateStale" :reason="activeUvActivateEligibility.reason" @confirm="confirmUvActivate"/>
  <UvCreateDialog v-model:open="uvCreateOpen" v-model:name="uvCreateDraftName" v-model:method="uvCreateMethod" :session="uvCreateSession"
    :disabled="!canUvCreate||busy" :stale="uvCreateStale" :reason="uvCreateEligible.reason" @confirm="confirmUvCreate"/>
  <UvUnwrapDialog v-model:open="uvUnwrapOpen" v-model:method="uvUnwrapMethod" :session="uvUnwrapSession"
    :disabled="!canUvUnwrap||busy" :stale="uvUnwrapStale" :reason="uvUnwrapEligible.reason" @confirm="confirmUvUnwrap"/>
  <AreaDock ref="dock" :workspace-key="paneKey" :baseline="panels" :show-timeline="workspace!=='model'&&panels.timeline!==null"
    :max-viewport="maxViewport" :can-change="canChangeDock">
    <template #viewport>
      <div class="uv-slot">
        <div class="uv-split" :class="{'is-uv-open':uvVisible}">
          <UvViewer v-if="uvVisible" key="uv-viewer" :maps="uvInfo.maps" :active-map="uvInfo.active"
            :map="uvMap" :geometry="uvGeometry" :selected-face-ids="uvSelectedFaces" :view-key="uvViewKey"
            :loading="uvLoading" :block="uvInfo.block" :error="uvError" :unwrap-enabled="canUvUnwrap"
            :unwrap-reason="uvUnwrapEligible.reason" :create-enabled="canUvCreate" :create-reason="uvCreateEligible.reason" @create="openUvCreate"  :render-map="uvRoleInfo.render" :clone-map="uvRoleInfo.clone" :activate-enabled="canUvActivateViewer" :activate-reason="uvActivateViewerEligible.reason" @activate="openUvActivate('VIEWER')" :pack-enabled="canUvPack" :pack-reason="uvPackEligible.reason" @pack="openUvPack" :average-enabled="canUvAverage" :average-reason="uvAverageEligible.reason" @average="openUvAverage" :rename-enabled="canUvRename" :rename-reason="uvRenameEligible.reason" @rename="openUvRename" :pin-enabled="canUvPin" :pin-reason="uvPinEligible.reason" @pin="openUvPin" :reset-enabled="canUvReset" :reset-reason="uvResetEligible.reason" @reset="openUvReset" @unwrap="openUvUnwrap" @map="chooseUvMap" @close="closeUv"/>
          <div class="viewport-panel" key="main-3d-viewport">
            <div class="editorbar">
              <Icon name="scene"/>
              <select aria-label="编辑器模式" :value="display" @change="setDisplay($event.target.value)"><option value="object">物体模式</option><option value="edit">编辑模式</option></select>
              <button type="button" aria-label="打开模式切换菜单" aria-haspopup="dialog"
                :aria-expanded="viewPieRequest?.kind==='mode'" :disabled="!modePieContext||!!viewPieRequest||!!pivotPieRequest||!!mergeMenuRequest||!!pointerAddRequest"
                title="模式切换（Ctrl+Tab 可能被浏览器拦截，点击打开）" @click="openModePieFromButton($event)">模式 ▾</button>
              <MenubarRoot v-if="display==='object'" ref="nativeSelectHeader" v-model="nativeSelectMenuValue" class="bar-menu modeling-menubar"
                aria-label="3D 视口物体选择菜单" data-ui30-object-select-header>
                <MenubarMenu value="ui30-select">
                  <MenubarTrigger as-child><button ref="nativeSelectTrigger" type="button" data-ui30-object-select-trigger class="modeling-trigger">选择</button></MenubarTrigger>
                  <MenubarPortal><MenubarContent as-child :side-offset="2" @close-auto-focus="nativeSelectCloseAutoFocus">
                    <div ref="nativeSelectContent" data-ui30-object-select-menu class="pop viewport-select-root">
                    <MenubarItem v-for="item in nativeSelectRows" :key="item.action" as-child :disabled="!nativeSelectRowEnabled"
                      @select="selectNativeObjectMenuRow(item.action,$event)">
                      <div :ref="el=>nativeSelectRowRef(item.action,el)" :data-ui30-object-select-action="item.action" :title="item.english">{{item.label}} <kbd>{{item.shortcut}}</kbd></div>
                    </MenubarItem>
                    <MenubarSeparator class="sep"/>
                    <MenubarItem disabled>框选 <kbd>B</kbd></MenubarItem>
                    <MenubarItem disabled>刷选 <kbd>C</kbd></MenubarItem>
                    <MenubarItem disabled>套索选择</MenubarItem>
                    <MenubarSeparator class="sep"/>
                    <MenubarItem disabled>选中活动相机</MenubarItem>
                    <MenubarItem disabled>选择镜像</MenubarItem>
                    <MenubarItem disabled>随机选择</MenubarItem>
                    <MenubarSeparator class="sep"/>
                    <MenubarItem disabled>更多/更少 ›</MenubarItem>
                    <MenubarSeparator class="sep"/>
                    <MenubarItem disabled>按类型选择全部 ›</MenubarItem>
                    <MenubarItem disabled>分组选择 ›</MenubarItem>
                    <MenubarItem disabled>关联选择 ›</MenubarItem>
                    <MenubarItem disabled>按模式选择…</MenubarItem>
                    </div>
                  </MenubarContent></MenubarPortal>
                </MenubarMenu>
              </MenubarRoot>
              <button v-if="display==='object'" type="button" class="modeling-trigger"
                :disabled="!nativeSelectMode&&busy" :aria-pressed="nativeSelectMode" @click="toggleNativeSelectAppMode"
                title="Web 扩展：原生对象选择独立授权，未核验时不替换为旧版算法">{{nativeSelectQuadActive?'原生混合网格选择':'原生选择'}} {{nativeSelectMode?'开':'关'}}</button>
              <button v-if="display==='object'&&!nativeSelectMode&&nativeSelectQuadAvailable" type="button" class="modeling-trigger"
                :disabled="busy||!online" @click="toggleNativeSelectQuadMode"
                title="Web 扩展：经独立资格的三角面/四边面选择；无旧版替代">原生混合网格选择</button>
              <button v-if="display==='object'&&nativeSelectMode&&!nativeSelectAppCapability" type="button" class="modeling-trigger"
                :disabled="nativeSelectAppLoading||busy||!online" @click="revalidateNativeSelectAppCapability">{{nativeSelectAppLoading?'核验中…':'重新核验'}}</button>
              <div v-if="display==='edit'" class="pickers" aria-label="网格选择模式">
                <button v-for="[key,label,short] in modes" :key="key" :aria-label="label+'选择'" :title="label+'选择 '+short" :aria-pressed="mode===key" @click="setMode(key)"><Icon :name="{v:'vertex',e:'edge',f:'face'}[key]"/></button>
              </div>
              <button v-if="display==='edit'&&mode==='v'" ref="vertexMenuButton" type="button" aria-label="打开顶点操作菜单"
                aria-haspopup="menu" :aria-expanded="!!vertexMenuRequest" :disabled="vertexMenuButtonDisabled"
                title="顶点操作（Ctrl+V 可能被浏览器粘贴占用，点击打开）" @click="openVertexMenuFromButton($event)">顶点操作 ▾</button>
              <button v-if="display==='edit'&&mode==='e'" ref="edgeMenuButton" type="button" aria-label="打开边操作菜单"
                aria-haspopup="menu" :aria-expanded="!!edgeMenuRequest" :disabled="edgeMenuButtonDisabled"
                title="边操作（Ctrl+E 可能被浏览器占用，点击打开）" @click="openEdgeMenuFromButton($event)">边操作 ▾</button>
              <button v-if="display==='edit'&&mode==='f'" ref="faceMenuButton" type="button" aria-label="打开面操作菜单"
                aria-haspopup="menu" :aria-expanded="!!faceMenuRequest" :disabled="faceMenuButtonDisabled"
                title="面操作（Ctrl+F 可能打开浏览器搜索，点击打开）" @click="openFaceMenuFromButton($event)">面操作 ▾</button>
              <MenubarRoot v-if="display==='edit'" v-model="modelingMenu" class="bar-menu modeling-menubar" aria-label="3D 视口建模菜单">
                <MenubarMenu value="mesh-select">
                  <MenubarTrigger class="modeling-trigger">选择</MenubarTrigger>
                  <MenubarPortal><MenubarContent class="pop viewport-select-root" :side-offset="2" @close-auto-focus="restoreViewportFocusOnClose">
                    <ViewportMenuBranch :items="viewportSelectMenu" @run="runViewportSelection"/>
                  </MenubarContent></MenubarPortal>
                </MenubarMenu>
                <MenubarMenu v-for="group in viewportMenus" :key="group.id" :value="group.id">
                  <MenubarTrigger class="modeling-trigger">{{group.label}}</MenubarTrigger>
                  <MenubarPortal><MenubarContent class="pop" :side-offset="2">
                    <MenubarItem v-for="item in group.items" :key="item.id" :disabled="!item.enabled"
                      @select="launchViewportOperation(group.id,item.id)">{{item.label}} <kbd v-if="item.shortcut">{{item.shortcut}}</kbd></MenubarItem>
                  </MenubarContent></MenubarPortal>
                </MenubarMenu>
                <button class="modeling-trigger" type="button" :disabled="!canOpenUv&&!uvOpen" title="查看原始 UV；新建及展开须单独确认" :aria-pressed="uvOpen" @click="toggleUv">UV</button>
                <MenubarMenu value="compact">
                  <MenubarTrigger class="modeling-compact">建模菜单</MenubarTrigger>
                  <MenubarPortal><MenubarContent class="pop" :side-offset="2" @close-auto-focus="restoreViewportFocusOnClose">
                    <MenubarSub>
                      <MenubarSubTrigger>选择 ›</MenubarSubTrigger>
                      <MenubarPortal><MenubarSubContent class="pop viewport-select-root" :side-offset="3">
                        <ViewportMenuBranch :items="viewportSelectMenu" @run="runViewportSelection"/>
                      </MenubarSubContent></MenubarPortal>
                    </MenubarSub>
                    <MenubarSub v-for="group in viewportMenus" :key="group.id">
                      <MenubarSubTrigger>{{group.label}} ›</MenubarSubTrigger>
                      <MenubarPortal><MenubarSubContent class="pop" :side-offset="3">
                        <MenubarItem v-for="item in group.items" :key="item.id" :disabled="!item.enabled"
                          @select="launchViewportOperation(group.id,item.id)">{{item.label}}</MenubarItem>
                      </MenubarSubContent></MenubarPortal>
                    </MenubarSub>
                    <MenubarItem :disabled="!canOpenUv&&!uvOpen" @select="toggleUv">查看 UV</MenubarItem>
                  </MenubarContent></MenubarPortal>
                </MenubarMenu>
              </MenubarRoot>
              <button v-if="display==='edit'" :aria-pressed="proportionalOn" :disabled="busy||!!proportionalSession"
                title="比例编辑 O：首版仅 G、顶点模式、Smooth" aria-label="比例编辑 O" @click="toggleProportional">O 比例</button>
              <label v-if="display==='edit'&&proportionalOn" :title="proportionalReason" class="pivot-menu">
                <input type="checkbox" v-model="proportionalConnected" :disabled="!!proportionalSession||busy">仅相连</label>
              <label v-if="display==='edit'&&proportionalOn" :title="proportionalReason" class="pivot-menu">Smooth
                <input type="number" aria-label="比例半径（世界单位）" min="0.001" max="100" step="0.1" :value="proportionalRadius"
                  :disabled="!!proportionalSession||busy" style="width:4.8em"
                  @change="e=>{if(!changeProportionalRadius(Number(e.target.value)))e.target.value=proportionalRadius}"/></label>
              <label v-if="display==='edit'" class="pivot-menu" :title="!pivotOverride&&nativePivot!=='MEDIAN_POINT'&&nativePivot!=='CURSOR'?'此原生枢轴模式尚未支持，使用选点中心':'只影响当前网页 R/S，不改 .blend 中的设置；. 打开枢轴菜单'">
                <select aria-label="旋转缩放枢轴" :value="pivotMode" :disabled="!!numericTransform||busy||previewing" @change="choosePivot">
                  <option value="MEDIAN_POINT">枢轴：选点中心</option>
                  <option value="CURSOR" :disabled="!cursorWorld">枢轴：3D 游标</option>
                </select>
              </label>
              <button :disabled="!canPlaceCursor" aria-label="编辑 3D 游标坐标" title="编辑世界坐标；Shift+右键表面放置，Shift+S 吸附（选择工具）" @click="editCursorDialog">3D 游标</button>
              <div class="space"></div>
              <button :aria-pressed="faceOrientation&&canShowFaceOrientation" :disabled="!canShowFaceOrientation"
                @click="toggleFaceOrientation" title="仅检查当前网格：蓝色正面、红色背面" aria-label="面朝向检查">面向</button>
              <button :aria-pressed="grid" @click="grid=!grid" title="网格"><Icon name="grid"/></button>
              <button :aria-pressed="wire" @click="wire=!wire" title="几何布线覆盖；青色：锐边，红色：UV 接缝，紫色：锐边＋接缝" aria-label="线框"><Icon name="stack"/></button>
              <button @click="openShadeMenu($event.currentTarget)" :disabled="inCamera||previewing" aria-label="视口着色" title="视口着色 Z">{{shading==='WIREFRAME'?'线框':solidColorType==='MATERIAL'?'实心·材质':'实心'}}</button>
              <DialogRoot :open="solidColorOpen" @update:open="setSolidColorOpen">
                <DialogTrigger class="square" :disabled="!canOpenSolidColorSettings" aria-label="实心颜色设置" title="实心颜色设置（非材质渲染）"><Icon name="chevron" :size="12"/></DialogTrigger>
                <DialogPortal><DialogOverlay class="veil"/>
                  <DialogContent class="help shade-list">
                    <DialogTitle>实心颜色设置</DialogTitle>
                    <DialogDescription>仅改变网页实心视口，不写入 Blender 存档。</DialogDescription>
                    <p><label>实心颜色类型
                      <select aria-label="实心颜色类型" :value="solidColorType" @change="setSolidColorType">
                        <option value="SINGLE">单色（灰色）</option>
                        <option value="MATERIAL">材质显示色</option>
                      </select>
                    </label></p>
                    <p class="hint">{{solidColorReason}}</p>
                    <DialogClose as-child><button type="button">关闭</button></DialogClose>
                  </DialogContent>
                </DialogPortal>
              </DialogRoot>
              <button v-if="display==='edit'" :aria-pressed="xray" aria-label="穿透选择" title="穿透选择 Alt+Z" @click="xray=!xray"><Icon name="bool"/></button>
              <button @click="toggleProjection" title="透视／正交">{{projection==='persp'?'透视':'正交'}}</button>
            </div>
            <div class="canvasarea" :class="{'sidebar-visible':showViewportSidebar}" :style="{'--model-sidebar-size':viewportRegions.width+'px'}">
              <div class="view" ref="host" @pointerdown.capture="cancelMaterialSlotReadFromViewport" @keydown.capture="cancelMaterialSlotReadFromViewport" @pointermove="rememberSnapPointer" @pointerleave="clearSnapPointer"></div>
              <DropdownMenuRoot v-model:open="meshContextOpen">
                <DropdownMenuTrigger as-child>
                  <button class="mesh-context-anchor" type="button" tabindex="-1" :style="meshContextStyle" aria-label="编辑网格上下文菜单"></button>
                </DropdownMenuTrigger>
                <DropdownMenuPortal>
                  <DropdownMenuContent aria-label="编辑网格上下文菜单" class="pop mesh-context-menu" side="bottom" align="start"
                    :side-offset="2" :collision-boundary="host || undefined" :collision-padding="8" @close-auto-focus="contextReturnFocus">
                    <DropdownMenuLabel class="mesh-context-title">{{meshContextTitle}}</DropdownMenuLabel>
                    <DropdownMenuItem v-for="item in meshContextItems" :key="item.id" :disabled="!item.enabled"
                      @select="launchMeshContext(item.id)">{{item.label}} <kbd v-if="item.shortcut">{{item.shortcut}}</kbd></DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenuPortal>
              </DropdownMenuRoot>
              <div class="viewlabel"><div v-if="inCamera">相机取景 · {{frameCamera?.name}}（{{frameCamera?.type==='ORTHO'?'正交':'透视'}} · 只读）</div><div v-else>{{({front:'前视',back:'后视',left:'左视',side:'右视',top:'顶视',bottom:'底视',iso:'用户'})[camera]}} · {{projection==='persp'?'透视':'正交'}}</div><small>{{state?.scene||'Scene'}} <span v-if="pickedName">/ {{pickedName}}</span> <span v-if="localTarget" class="frame-preview-badge">· 局部视图</span> <span v-if="previewing" class="frame-preview-badge">· 时间轴只读</span></small><MeshWriteNotice :notice="meshReadonlyNotice" variant="viewport"/></div>
              <div v-if="inCamera" class="trim-tools" aria-label="仅调整取景画框">
                <button aria-label="缩小画框" @click="vp?.filmAction(1/1.2)">−</button>
                <button aria-label="放大画框" @click="vp?.filmAction(1.2)">+</button>
                <button aria-label="重置画框" @click="vp?.filmAction('reset')">适应</button>
              </div>
              <div class="toolsdock" v-if="display==='edit'&&viewportRegions.toolbar&&!inCamera&&!previewing" aria-label="视口工具栏">
                <button :aria-pressed="tool==='select'" @click="tool='select'" aria-label="选择工具" title="选择"><Icon name="select"/></button>
                <button :aria-pressed="tool==='move'" :disabled="!writable" @click="setTool('move')" aria-label="移动手柄" title="移动 G"><Icon name="move"/></button>
                <button :aria-pressed="tool==='place'" :disabled="!writable" @click="setTool('place')" aria-label="放置顶点" title="放置顶点"><Icon name="vertex"/></button>
                <button :disabled="!writable" @click="quickCut" :aria-pressed="tool==='loop'" aria-label="环切工具" title="环切 Ctrl+R"><Icon name="cut"/></button>
                <button v-if="mesh?.knifeBlock!==undefined" type="button" :disabled="!knifeCanStart" @click="startKnife"
                  :aria-label="mesh.knifeFoldedPathBlock===null||mesh.knifePathBlock===null?'切割 Knife（K）':'单面切割 Knife（K）'"
                  :title="mesh.knifeBlock??(mesh.knifeFoldedPathBlock===null?'Knife：同面、共面或受限折面 · K':mesh.knifePathBlock===null
                    ?'Knife：两个可见边界点，单面或 2–8 个连续共面凸面 · K'
                    :'单面切割 Knife：同一可见严格凸平面的两个边界点 · K')">K</button>
              </div>
              <div class="navigation" aria-label="视口导航">
                <div class="gizmo">
                  <svg width="80" height="72" class="gizmo-lines" viewBox="0 0 80 72" aria-hidden="true">
                    <path v-for="e in gizmoEndpoints" :key="e.id" :d="gizmo[e.id]?'M40 36 L'+gizmo[e.id][0]+' '+gizmo[e.id][1]:''"
                      :stroke="e.c" :opacity="e.sign<0?.35:.85"/>
                  </svg>
                  <button v-for="e in gizmoEndpoints" v-show="gizmo[e.id]" :key="e.id" class="signed-axis"
                    :class="{negative:e.sign<0}" :style="gizmoPlace(e)" :aria-label="e.label+' '+(e.sign<0?'−':'+')+e.axis.toUpperCase()"
                    :title="e.label+' '+e.shortcut" :aria-pressed="projection==='ortho'&&camera===e.view"
                    @click="setCam(e.view)">{{e.sign<0?'−':''}}{{e.axis.toUpperCase()}}</button>
                </div>
                <div class="navtool"><button @click="setCam('iso')" aria-label="用户透视" title="用户视角"><Icon name="orbit"/></button>
                  <button @click="frameSelectedMeshes(true);host?.querySelector('canvas')?.focus({preventScroll:true})" aria-label="聚焦对象" title="框入选中 Num."><Icon name="fit"/></button></div>
              </div>
              <aside v-if="showViewportSidebar" class="native-viewport-sidebar" aria-label="视口侧栏">
                <header><strong>项目（Item）</strong><button title="关闭侧栏 N" aria-label="关闭视口侧栏"
                  @click="toggleViewportRegion('sidebar');host?.querySelector('canvas')?.focus()">×</button></header>
                <section v-if="sidebarTransforms.length">
                  <h4>变换 <small v-if="!canWriteObjectTransform">只读</small></h4>
                  <form novalidate @submit.prevent="transform">
                    <fieldset :disabled="!canWriteObjectTransform">
                      <div v-for="group in sidebarTransforms" :key="group.key">
                        <b>{{group.label}}</b>
                        <template v-if="group.values">
                          <label v-for="(_,i) in group.values" :key="i" class="viewport-value">
                            <span>{{'XYZ'[i]}}</span>
                            <input type="number" :step="group.step" v-model.number="group.values[i]"
                              :disabled="axisLocked(group.key,i)" :title="axisLocked(group.key,i)?'Blender 轴已锁定':''"
                              :aria-label="'侧栏 '+group.label+' '+'XYZ'[i]"/>
                          </label>
                        </template>
                        <p v-else>非欧拉旋转只读。</p>
                      </div>
                      <button class="apply" type="submit" :disabled="!transformDraftValid">写入侧栏变换</button>
                    </fieldset>
                  </form>
                  <div v-if="itemDimensions" class="item-dimensions" aria-label="对象原生尺寸">
                    <h4>尺寸 <small>已保存</small></h4>
                    <div v-for="(value,i) in itemDimensions.values" :key="i" class="viewport-value"
                      :title="'Blender 单位 '+printLength(itemDimensions.raw[i])">
                      <span>{{'XYZ'[i]}}</span><span>{{printLength(value)}} {{itemDimensions.unit}}</span>
                    </div>
                    <button type="button" class="wide" :disabled="!canSetDimensions" @click="openDimensions">调整尺寸…</button>
                    <small v-if="dimensionsEditBlock" class="dimension-write-block">只读：{{dimensionsEditBlock}}</small>
                  </div>
                  <p>数值与右侧「对象」属性共享。确认前不会写入存档。</p>
                </section>
                <section v-else>
                  <h4>{{display==='edit'?'选择':'对象'}} <small>只读</small></h4>
                  <p>{{display==='edit'?'已选 '+sel.length+' '+labels[mode]:pickedName||'未选中单个可编辑网格'}}</p>
                  <p v-if="display==='edit'&&mesh?.count">总计 {{mesh.count.join('／')}}（点／边／面）</p>
                  <div v-if="display==='edit'" class="item-dimensions" aria-label="选区顶点平均坐标">
                    <h4>选区中心 <small>Blender 单位</small></h4>
                    <select v-model="itemCenterSpace" aria-label="选区坐标空间">
                      <option value="LOCAL">本地</option><option value="WORLD">世界</option>
                    </select>
                    <template v-if="itemCenterCoords">
                      <p>{{itemCenter.count}} 个去重顶点 · 原始编辑网格</p>
                      <div v-for="(v,i) in itemCenterCoords" :key="i" class="viewport-value">
                        <span>{{'XYZ'[i]}}</span><span>{{Math.abs(v)<.0005?'0.000':v.toFixed(3)}}</span>
                      </div>
                    </template>
                    <p v-else>{{itemCenter?'世界坐标不可用':'没有选中可见顶点'}}</p>
                    <button :disabled="!canMoveItemCenter" type="button" @click="openItemCenter">设置选区中心…</button>
                  </div>
                </section>
              </aside>
              <div v-if="!mesh?.vertices" class="centerhint">{{mesh?.tooLarge?'网格超出当前编辑上限':online?(readOnlyObject?'当前对象只读':'从「添加」菜单新建网格'):'正在连接 Blender'}}</div>
              <svg v-if="linearGuide" class="linear-guide" aria-hidden="true"><line v-bind="linearGuide"
                :stroke="({X:'#e78386',Y:'#a3cf83',Z:'#90b3ff'})[numericTransform.axis]"/></svg>
              <button v-if="maxViewport" class="restore-areas" @click="toggleMaxViewport" :disabled="!canMaximizeView" title="恢复分栏 Ctrl+Space">恢复分栏</button>
              <div v-if="numericTransform?.pivot" class="linear-pivot" :class="{'cursor-pivot':numericTransform.pivotMode==='CURSOR'}" aria-hidden="true"
                :style="{left:numericTransform.pivot[0]+'px',top:numericTransform.pivot[1]+'px'}"></div>
              <div v-if="proportionalSession" class="viewcue numeric-transform" role="status">
                比例 G · Smooth · {{proportionalSession.settings.connectedOnly?'仅相连':'全部'}} · 半径 {{Number(proportionalRadius.toPrecision(4))}} ·
                {{proportionalSession.phase==='READY'?'原生权重近似预览 · Enter确认':proportionalSession.phase==='WAITING'?'读取原生权重…':proportionalSession.phase==='COMMITTING'?'Blender 原生提交中':proportionalSession.error}} ·
                {{proportionalSession.phase==='COMMITTING'?'不可撤回已提交请求':'滚轮调整距离 · Esc取消'}}
              </div>
              <div v-if="numericTransform" class="viewcue numeric-transform" role="status">
                {{numericTransform.kind==='rotate'?'旋转 R':'缩放 S'}} · {{numericTransform.axis?(numericTransform.space==='LOCAL'?'局部 ':'世界 ')+numericTransform.axis:(numericTransform.kind==='rotate'?'视轴':'全轴')}} ·
                {{numericTransform.text||(numericTransform.mouse??(numericTransform.kind==='rotate'?0:1))}}{{numericTransform.kind==='rotate'?'°':' 倍'}} ·
                {{numericTransform.pivotMode==='CURSOR'?'3D 游标':'选点中心'}} · {{linearPointerLabel(numericTransform)}} · 左键/Enter 确认 · 右键/Esc 取消
                <span v-if="numericStage"> · {{numericStage}}</span>
              </div>
              <button v-if="(sharpAdjustment||mirrorAdjustment||state?.lastAdd)&&tool==='select'" class="viewcue adjust-last" @click="sharpAdjustment?showSharpAdjustment():mirrorAdjustment?showMirrorAdjustment():configureLastAdd()">调整上一步 <kbd>F9</kbd></button>
              <div v-if="knifeScope||tool==='lasso'" class="viewcue" aria-hidden="true">{{status}}</div>
              <div v-if="tool==='place'&&display==='edit'" class="viewcue">点画布，在当前视平面创建顶点</div><div v-if="tool==='loop'" class="viewcue">{{slip===null?('环切 '+loopCount+' 刀 · 滚轮或 1–4 调刀数 · '+(loopCount===1?'左键或 Enter 进入滑移':'左键或 Enter 等分确认')+' · 右键／Esc 取消'):(slipInvalid?'无效百分比：'+slipDigits+' · 输入 1–99':'滑移 '+Math.round(slip*100)+'% · '+(slipDigits?'数字锁定 · Backspace 清除':'可键入百分比')+' · Enter 确认 · 右键居中 · Esc 放弃')}}</div>
            </div>
          </div>
        </div>
      </div>
    </template>
    <template #timeline>
      <Timeline :timeline="state?.timeline" :shown="shownFrame" :pending="pendingFrame" :previewing="previewing"
        :disabled="!online||busy" @frame="previewFrame" @restore="restoreProjectFrame">
        <template #actions><button type="button" class="dock-join" :disabled="previewing" @click="mergeTimelinePanel" :title="previewing?'先回到存档帧，再合并时间线':'将时间线合并到 3D 视口'">合并到视口</button></template>
      </Timeline>
    </template>
    <template #outliner>
          <div class="outliner">
            <div class="editorbar"><Icon name="tree"/><b>大纲</b><div class="space"></div><label class="search"><Icon name="search"/><input v-model="query" placeholder="搜索" aria-label="搜索场景对象"></label></div>
            <div class="tree"><div class="treehead"><Icon name="scene"/>{{state?.scene||'Scene'}} Collection</div>
              <CollapsibleRoot v-for="[group,items] in outliner" :key="group" :open="!collapsedCollections.has(group)" @update:open="setCollectionOpen(group,$event)" class="collection">
                <CollapsibleTrigger class="treegroup"><Icon name="chevron"/><Icon name="folder"/>{{group}}</CollapsibleTrigger>
                <CollapsibleContent>
                  <div v-for="o in items" :key="o.name" class="treerow-wrap"><button class="treerow" :class="{selected:objectSelection.selected.includes(o.name),active:o.name===activeName}" :aria-label="'对象 '+o.name" :aria-pressed="objectSelection.selected.includes(o.name)" :data-active="o.name===activeName?'true':null"
                    :disabled="busy||!online||!canSelectObject(o)||!inLocalView(localTarget,o.name)" :title="o.selectableInView===false&&!o.hidden?o.name+' · 此视图层不可选':o.kind==='MESH'?o.name:o.name+' · 只读'" @click="outlinerPick(group,o.name,$event)">
                    <Icon :name="objectKind(o.kind)"/><span>{{o.name}}</span><small v-if="o.parent">↳ {{o.parent}}</small><small v-if="o.kind!=='MESH'">{{o.kind}}</small>
                  </button><button v-if="o.kind==='MESH'" class="eye" :disabled="!o.editable||o.viewportGloballyHidden||busy||!online||!!readOnlyObject||!!localTarget||previewing||inCamera||!!numericTransform" :aria-label="(o.viewportHidden?'显示 ':'隐藏 ')+o.name" :title="o.viewportGloballyHidden?'此对象已全局禁用视口显示':o.viewportHidden?'仅在当前视图层显示':'仅在当前视图层隐藏'" @click="eye(o)">{{o.hidden?'◌':'◉'}}</button><button v-if="o.kind==='MESH'" class="eye render-eye"
                    :class="{'render-off':o.renderHidden}" :aria-label="(o.renderHidden?'在渲染中启用 ':'在渲染中禁用 ')+o.name"
                    :title="o.renderHidden?'渲染禁用；不改变视口眼睛':'渲染启用；不改变视口眼睛'"
                    :disabled="!o.renderVisibilityEditable||busy||!online||!!readOnlyObject||!!localTarget||previewing||inCamera||!!numericTransform"
                    @click="renderEye(o)"><Icon :name="o.renderHidden?'cameraOff':'camera'" :size="14"/></button></div>
                </CollapsibleContent>
              </CollapsibleRoot>
              <p v-if="!outliner.length" class="empty">没有匹配的对象</p>
            </div>
          </div>
    </template>
    <template #properties>
          <div class="properties">
            <div class="editorbar"><Icon name="wrench"/><b>属性</b><div class="space"></div><span class="dim ellipsis">{{activeUnselected?activeName+' · 活跃但未选':pickedName||'未选对象'}}</span></div>
            <MeshWriteNotice :notice="meshReadonlyNotice"/>
            <ReadOnlyObject v-if="readOnlyObject" :object="readOnlyObject"/>
            <TabsRoot v-else class="inspector" v-model="propTab" orientation="vertical">
              <TabsList class="inspector-tabs" aria-label="属性分类"><TabsTrigger v-for="[key,icon,label] in contextTabs" :key="key" :value="key" :title="label" :aria-label="label"><Icon :name="icon"/></TabsTrigger></TabsList>
              <TabsContent value="tool" class="content">
                <h3>网格编辑 <span>{{sel.length}} {{labels[mode]}}</span></h3>
                <p v-if="display!=='edit'" class="hint">切到编辑模式使用点、边、面工具。</p>
                <p v-else-if="hiddenElementCount" class="hint">隐藏 {{mesh.hidden?.v?.length||0}} 点 · {{mesh.hidden?.e?.length||0}} 边 · {{mesh.hidden?.f?.length||0}} 面</p>
                <p v-if="display==='edit'&&activeMeshElement!==null" class="hint">活动{{labels[mode]}} #{{activeMeshElement}}</p>
                <fieldset :disabled="!writable||display!=='edit'">
                  <div class="row"><button :aria-pressed="tool==='box'" @click="boxTool">框选 B</button><button :aria-pressed="tool==='circle'" :disabled="!canCircleSelect()" @click="startCircleSelect">刷选 C</button><button :aria-pressed="multi" @click="multi=!multi">连续多选</button><button @click="selectAll">全选</button></div>
                  <div class="row"><button :aria-pressed="tool==='lasso'" :disabled="!canLassoTool()&&tool!=='lasso'" title="穿透模式：左键套索替换；实心仅 Ctrl+右键加选、Ctrl+Shift+右键减选" @click="tool==='lasso'?cancelLassoTool():startLassoTool()">套索</button></div><div class="hint">Ctrl+右键套索加选；Ctrl+Shift+右键减选。替换需开启穿透。</div>
                  <button class="wide" :disabled="!canInvertMeshSelection" @click="invertCurrentMeshSelection">反选 Ctrl+I</button>
                  <button class="wide" :disabled="!canSelectLinked" title="Ctrl+L：扩展现有选区；L / Shift+L：实心点/边悬停相连增选/减选（无修改器，拒绝重叠）" @click="selectLinkedMesh">选择相连元素</button>
                  <button v-if="mode!=='f'" class="wide" :disabled="!shortestPathEligible||regionPending" @click="selectShortestPath">选择最短路径</button>
                  <button v-if="mode==='e'" class="wide" :disabled="!canSelectEdgeLength" @click="openSimilarEdgeLength">按相似边长选边…</button>
                  <button v-if="mode==='e'" class="wide" :disabled="!canSelectEdgeLength" @click="openSimilarEdgeDirection">按相似方向选边…</button>
                  <button v-if="mode==='e'" class="wide" :disabled="!canSelectEdgeFaceCount" @click="openSimilarEdgeFaceCount">按相邻面数量选边…</button>
                  <button v-if="mode==='f'" class="wide" :disabled="!canSelectArea" @click="openSimilarFaceMetric('AREA')">按相似面积选面…</button>
                  <button v-if="mode==='f'" class="wide" :disabled="!canSelectArea" @click="openSimilarFaceMetric('PERIMETER')">按相似周长选面…</button>
                  <button v-if="mode==='f'" class="wide" :disabled="!canSelectArea" @click="openSimilarFaceMetric('NORMAL')">按相似法线方向选面…</button>
                  <button v-if="mode==='f'" class="wide" :disabled="!canSelectMaterial" @click="selectBySimilarMaterial">按相同材质选面</button>
                  <button v-if="mode==='f'" class="wide" :disabled="!canSelectBySides" @click="openBySides">按边数选面…</button>
                  <button class="wide" :disabled="!canSelectLoose" @click="selectLooseGeometry">选择松散几何</button>
                  <button v-if="mode==='e'" class="wide" :disabled="!canSelectNonManifold" @click="selectNonManifoldEdges">选择非流形边</button>
                  <button v-if="mode==='e'" class="wide" :disabled="!canSelectBoundary" @click="selectBoundaryLoops">扩展到闭合边界环</button>
                  <button v-if="mode==='e'" class="wide" :disabled="!canSelectLoopRegion" @click="selectLoopRegion()">边界环选内部区域</button>
                  <button v-if="mode==='f'" class="wide" :disabled="!canConvertFaceRegion" @click="selectFaceRegionBoundary">面选区转边界边</button>
                  <button v-if="mode==='v'" class="wide" :disabled="!canSeparate" @click="openSeparate">分离所选部件 P</button>
                  <div v-if="mode==='e'" class="row">
                    <button :disabled="edgeSelectionSeed===null" title="沿边走向选择 · Alt+左键；Shift 加选" @click="chooseEdges(edgeSelectionSeed,'loop')">选边循环</button>
                    <button :disabled="edgeSelectionSeed===null" title="跨四边面取对边 · Ctrl+Alt+左键；Shift 加选" @click="chooseEdges(edgeSelectionSeed,'ring')">选边环</button>
                  </div>
                  <div class="row">
                    <button :disabled="!canHideMesh" @click="meshVisibility('HIDE')">隐藏 H</button>
                    <button :disabled="!canHideMesh" @click="meshVisibility('ISOLATE')" title="Shift+H">隔离</button>
                    <button :disabled="!canRevealMesh" @click="meshVisibility('REVEAL')" title="Alt+H">显示隐藏</button>
                  </div>
                  <h4>移动／挤出</h4>
                  <div class="row"><select aria-label="Blender 本地轴" v-model="axis"><option>X</option><option>Y</option><option>Z</option></select><input aria-label="距离" type="number" v-model.number="amount" step=".1"></div>
                  <div class="row"><button :disabled="!sel.length" @click="step('move')">移动</button><button :disabled="mode==='v'?!extrudeVertexMenuAvailable:!canExtrude" @click="mode==='v'?openExtrudeVertex():openExtrude()">挤出 E</button></div>
                  <button v-if="mode==='f'" class="wide" :disabled="!individualExtrudeEligible.scope" :title="individualExtrudeEligible.reason??'原生挤出各个面'" @click="openIndividualExtrude">挤出各个面…</button>
                  <h4>拓扑</h4>
                  <button class="wide" :disabled="!canInset" @click="openInset($event.currentTarget)">面内插 I</button>
                  <button v-if="mode==='f'" class="wide" :disabled="!individualInsetEligible.scope" :title="individualInsetEligible.reason??'原生内插各个面'" @click="openIndividualInset">内插各个面…</button>
                  <button v-if="mode==='v'" class="wide" :disabled="!vertexBevelEligible.scope" :title="vertexBevelEligible.reason??'原生顶点倒角'" @click="openVertexBevel">顶点倒角 Ctrl+Shift+B</button>
                  <button class="wide" :disabled="!canBevel" @click="openInset($event.currentTarget,false,'bevel_edge')">边倒角 Ctrl+B</button>
                  <button v-if="mode==='f'" class="wide" :disabled="!canSymmetrize" @click="openSymmetrize">对称化…</button>
                  <button v-if="mode==='f'" class="wide" :disabled="!canLimitedDissolve" @click="openLimitedDissolve">有限溶解…</button>
                  <button v-if="mode==='e'" class="wide" :disabled="!canBevel" @click="openDissolve">溶解边</button>
                  <button v-if="mode==='v'" class="wide" :disabled="!canSlideVertex" @click="openSlideVertex">顶点滑移 Shift+V</button>
                  <div class="row"><button :disabled="!canWeld" @click="openWeld(true)">按距离合并</button></div>
                  <div class="row"><button :disabled="mode!=='v'||sel.length<2" @click="selectedOp('make')">建边／面 F</button><button @click="quickCut">环切</button></div>
                  <div class="row"><button :disabled="!canDelete" @click="openDelete">删除 X</button><button :disabled="!canRecalcNormals" @click="openRecalcNormals">重算外侧法线 ⇧N</button></div>
                  <button v-if="mode==='f'" class="wide" :disabled="!canFlipNormals" @click="openRecalcNormals(true)">翻转所选面法线</button>
                  <h4>加点（本地坐标）</h4>
                  <div class="row triple"><input v-for="(_,i) in coord" :key="i" v-model.number="coord[i]" :aria-label="'新顶点 '+'XYZ'[i]" type="number" step=".1"></div>
                  <button class="wide" @click="add(coord.map(Number))">添加顶点</button>
                </fieldset>
              </TabsContent>
              <TabsContent value="object" class="content">
                <button v-if="cutterReturnTarget" class="wide" :disabled="!canReturnFromCutter" @click="returnFromCutter">
                  返回布尔目标：{{cutterReturnTarget}}
                </button>
                <h3>变换</h3>
                <p v-if="showLegacySharedMeshHint(mesh)" class="hint">{{mesh.meshUsers}} 个对象共享网格，几何编辑已锁定。</p>
                <button v-if="mesh?.meshUsers>1" :disabled="!canMakeSingleUser" class="wide" @click="openSingleUserMesh">解除网格共享…</button>
                <fieldset :disabled="!canWriteObjectTransform">
                  <h4>位置</h4><div class="row triple"><input v-for="(_,i) in pos" :key="i" v-model.number="pos[i]" :aria-label="'对象位置 '+'XYZ'[i]" :disabled="axisLocked('position',i)" type="number" step=".1"></div>
                  <h4>欧拉旋转（度）</h4><div v-if="rot" class="row triple"><input v-for="(_,i) in rot" :key="i" v-model.number="rot[i]" :aria-label="'对象旋转 '+'XYZ'[i]" :disabled="axisLocked('rotation',i)" type="number" step="1"></div><p class="hint" v-else>非欧拉旋转只读。</p>
                  <h4>缩放</h4><div class="row triple"><input v-for="(_,i) in scale" :key="i" v-model.number="scale[i]" :aria-label="'对象缩放 '+'XYZ'[i]" :disabled="axisLocked('scale',i)" type="number" step=".1"></div>
                  <button class="apply wide" :disabled="!transformDraftValid" @click="transform">写入对象变换</button>
                </fieldset>
              </TabsContent>
              <TabsContent value="mesh" class="content"><h3>原始网格</h3>
                <dl class="stats"><dt>顶点</dt><dd>{{mesh?.count[0]??0}}</dd><dt>边</dt><dd>{{mesh?.count[1]??0}}</dd><dt>面</dt><dd>{{mesh?.count[2]??0}}</dd></dl>
                <p class="hint">这些是 Blender 网格统计，不是用于显示的三角形数量。</p>
                <div class="uv-property-info">
                  <h4>UV 图层（{{uvInfo.maps.length}}）</h4>
                  <button type="button" class="wide" :disabled="!canUvCreate" :title="uvCreateEligible.reason??'显式创建原生 UV 图层'" @click="openUvCreate">＋ 新建 UV 图层…</button>
                  <p v-if="!canUvCreate&&uvCreateEligible.reason" class="hint">{{uvCreateEligible.reason}}</p>
                  <button type="button" class="wide" :disabled="!canUvActivateChoose" :title="uvActivateChooseEligible.reason??'设置原生活动编辑 UV'" @click="openUvActivate('CHOOSE')">设置活动编辑 UV…</button>
                  <p v-if="uvInfo.active" class="hint">原生活动编辑 UV：<code>{{uvInfo.active}}</code></p>
                  <p v-if="uvRoleInfo.render" class="hint">原生渲染 UV：<code>{{uvRoleInfo.render}}</code></p>
                  <p v-if="uvRoleInfo.clone" class="hint">原生克隆 UV：<code>{{uvRoleInfo.clone}}</code></p>
                  <p v-else-if="mesh?.uvInfo?.block" class="hint">{{mesh.uvInfo.block}}</p>
                  <button type="button" class="wide" :disabled="!canOpenUv&&!uvOpen" :aria-pressed="uvOpen" @click="toggleUv">
                    {{uvOpen?'关闭 UV 视图':'打开 UV 视图'}}
                  </button>
                </div>
                <VertexGroupsPanel :key="vertexGroupDocumentEpoch" :info="mesh?.vertexGroupInfo??{groups:[],block:'当前没有可编辑网格'}"
                  :object-name="name" :revision="state?.revision??0" :disabled="!canVertexGroup"
                  :vertex-editing="vertexGroupEditing" :selected-ids="sel" :hidden-ids="mesh?.hidden?.v??[]"
                  @write="writeVertexGroup" @select="selectVertexGroup"/>
              </TabsContent>
              <TabsContent value="material" class="content">
                <MaterialSlotsPanel :key="vertexGroupDocumentEpoch+':'+name" :info="objectPicked?mesh?.materialSlotInfo:null"
                  :activation="materialActivation" :pending-index="materialPending" @activate="writeMaterialSlot"
                  :assignment="materialAssignment" :assign-pending="materialAssignPending" @assign="assignMaterialSlot"
                  :selection="materialSlotFaceSelection" :selection-pending="materialSlotFacesPending" @slot-selection="readMaterialSlotFaces"
                  :create-enabled="!!materialCreateEligible.scope" :create-reason="materialCreateEligible.reason" @create="openMaterialCreate"
                  :color-enabled="!!materialColorEligible.scope" :color-reason="materialColorEligible.reason" @edit-color="openMaterialColor"
                  :create-bind-availability="materialCreateBindControls" :create-bind-pending="materialCreateBindPending" @create-bind="openMaterialCreateBind"
                  :bind-availability="materialBindControls" :bind-pending="materialBindPending" @bind-existing="openMaterialBind"
                  :attach-enabled="!!materialAttachEligible.scope" :attach-reason="materialAttachEligible.reason" @attach="openMaterialAttach"
                  :removal="materialRemoveEligible" @remove-slot="openMaterialRemove"
                  :move-controls="materialMoveControls" :move-pending="materialMovePending" @move-slot="moveMaterialSlot"
                  :link-mode-controls="materialLinkModeControls" :link-mode-pending="materialLinkModePending" @change-link-mode="openMaterialLinkMode"
                  :empty-add-controls="materialEmptyAddControls" :empty-add-pending="materialEmptyAddPending" @add-empty-slot="addEmptyMaterialSlot"
                  :rename-availability="materialRenameEligible" @rename-material="openMaterialRename"/>
              </TabsContent>
              <TabsContent value="mods" class="content">
                <h3>修改器</h3>
                <ModifierAddMenu :state="modifierAddState" @add="acceptModifierAdd"/>
                <ModifierStackPanel :options="mesh?.modifierInfo??[]" :object-name="name" :revision="state?.revision??0"
                  :disabled="!canSolidify" :block="mesh?.modifierStackOrderBlock??(mesh?.modifierStackOrderBlock===null?null:'当前无法调整')"
                  @move="moveModifierStack"/>
                <ObjectAutoSmoothReadback v-if="autoSmoothReadback" :info="autoSmoothReadback"/>
                <p v-else-if="autoSmoothReadbackUnavailable" class="hint" role="status">无法核验原生自动平滑结果；当前仅显示原网格。请同步核对存档。</p>
                <template v-if="autoSmoothReadback&&state?.objectAutoSmoothAngleEnabled===true">
                  <button ref="stockAngleButton" type="button" class="wide stock-angle-edit" :disabled="!stockAngleEligible&&!stockAngleOwner" @click="openStockAngle">Angle · 修改已有修改器角度…</button>
                  <p v-if="!stockAngleEligible&&!stockAngleOwner" class="hint">当前原生 Angle 不可编辑或缺少有效核验。其他设置保持只读。</p>
                </template>
                <button v-if="canSwapStackPair" class="wide" @click="openStackPair">预览调换镜像与布尔顺序…</button>
                <ModifierControlLayout :stack="mesh?.modifierInfo??[]" v-model:expanded="modifierMoreOpen">
                  <template #DECIMATE>
                    <p v-if="mesh?.modifierInfo?.some(m=>m.kind==='DECIMATE')&&!planarDecimateModifiers.length" class="hint">已有其他模式的简化修改器；此面板仅支持平面简化，保留原生设置。</p>
                    <PlanarDecimatePanel :options="planarDecimateModifiers" :object-name="name" :revision="state?.revision??0"
                      :disabled="!canSolidify" :cannot-add="mesh?.modifierInfo?.some(m=>m.kind==='DECIMATE')"
                      :preview-block="mesh?.planarDecimatePreviewBlock" @add="writePlanarDecimate()" @update="writePlanarDecimate"/>
                  </template>
                  <template #EDGE_SPLIT>
                    <EdgeSplitPanel :options="edgeSplitModifiers" :object-name="name" :revision="state?.revision??0"
                      :disabled="!canSolidify" :preview-block="mesh?.edgeSplitPreviewBlock" @add="writeEdgeSplit()" @update="writeEdgeSplit"/>
                  </template>
                  <template #WELD>
                    <WeldPanel :options="weldModifiers" :object-name="name" :revision="state?.revision??0"
                      :disabled="!canSolidify" :preview-block="mesh?.weldPreviewBlock" @add="writeWeldModifier()" @update="writeWeldModifier"/>
                  </template>
                  <template #TRIANGULATE>
                    <TriangulatePanel :options="triangulateModifiers" :object-name="name" :revision="state?.revision??0"
                      :disabled="!canSolidify" :preview-block="mesh?.triangulatePreviewBlock" @add="writeTriangulate()" @update="writeTriangulate"/>
                  </template>
                  <template #SUBSURF>
                    <SubdivisionPanel :options="subdivisionModifiers" :object-name="name" :revision="state?.revision??0"
                      :disabled="!canSolidify" :preview-block="mesh?.subdivisionPreviewBlock" @add="writeSubdivision()" @update="writeSubdivision"/>
                  </template>
                  <template #ARRAY>
                    <ArrayPanel :options="arrayModifiers" :object-name="name" :revision="state?.revision??0"
                      :disabled="!canSolidify" :preview-block="mesh?.arrayPreviewBlock" @add="writeArray()" @update="writeArray"/>
                  </template>
                  <template #BEVEL>
                    <BevelPanel :options="bevelModifiers" :object-name="name" :revision="state?.revision??0"
                      :vertex-group-info="mesh?.vertexGroupInfo??null" :document-epoch="vertexGroupDocumentEpoch"
                      :disabled="!canSolidify" @add="writeBevel()" @update="writeBevel"/>
                  </template>
                  <template #SOLIDIFY>
                    <fieldset :disabled="!canSolidify">
                      <h4>实体化 Solidify</h4>
                      <button type="button" class="wide" :disabled="solidifyOptions.length>=3" @click="addSolidify">添加实体化</button>
                      <template v-if="solidifyDraft&&selectedSolidify">
                        <select class="wide" aria-label="实体化修改器" :value="selectedSolidify.name" @change="solidifyId=$event.target.value">
                          <option v-for="m in solidifyOptions" :key="m.name" :value="m.name">{{m.name}}</option>
                        </select>
                        <MirrorNumberField ref="solidifyThickness" label="实体化厚度" :min="-1000" :max="1000" :step=".01" :precision-step=".001"
                          :disabled="!canSolidify" :context-key="solidifyContext" v-model="solidifyDraft.thickness"/>
                        <MirrorNumberField ref="solidifyOffset" label="实体化偏移" :min="-1" :max="1" :step=".1" :precision-step=".01"
                          :disabled="!canSolidify" :context-key="solidifyContext" v-model="solidifyDraft.offset"/>
                        <div class="row">
                          <label><input type="checkbox" v-model="solidifyDraft.rim">填充边缘</label>
                          <label><input type="checkbox" v-model="solidifyDraft.showViewport">视口启用</label>
                        </div>
                        <button type="button" class="apply wide" :disabled="!validSolidifyDraft||!Object.keys(solidifyPatch).length" @click="saveSolidify">写入实体化参数</button>
                      </template>
                    </fieldset>
                  </template>
                  <template #MIRROR>
                    <fieldset :disabled="!writable">
                      <h4>镜像</h4><div class="row"><button v-if="!mesh?.mirror" @click="edit('mirror',{enabled:true})"><Icon name="mirror"/> X 镜像</button><button :aria-pressed="mirrorDetails" @click="mirrorDetails=!mirrorDetails">镜像参数</button><button :aria-pressed="mirror" @click="mirror=!mirror">求值显示</button></div>
                      <div class="row" v-if="mirrorTogglable">
                        <button :aria-pressed="mirrorTogglable.showViewport" :disabled="!canChangeMirrorVisibility" aria-label="镜像修改器视口开关" @click="changeMirrorVisibility('viewport')">视口：{{mirrorTogglable.showViewport?'启用':'暂停'}}</button>
                        <button :aria-pressed="mirrorTogglable.showRender" :disabled="!canChangeMirrorVisibility" aria-label="镜像修改器渲染开关" @click="changeMirrorVisibility('render')">渲染：{{mirrorTogglable.showRender?'启用':'暂停'}}</button>
                      </div>
                      <div v-if="mirrorDetails" class="mirror-settings">
                        <select v-if="mirrorOptions.length" class="wide" aria-label="镜像修改器" :value="mirrorId" @change="readMirror($event.target.value)"><option v-for="m in mirrorOptions" :key="m.name">{{m.name}}</option></select>
                        <form @submit.prevent="commitMirror">
                        <div v-for="[field,label] in [['axes','轴'],['bisect','切分'],['flip','反向']]" :key="field" class="mirror-row"><span>{{label}}</span><label v-for="(letter,i) in ['X','Y','Z']" :key="letter"><input type="checkbox" :aria-label="label+' '+letter" v-model="mirrorDraft[field][i]" :disabled="field==='flip'&&!mirrorDraft.bisect.some(Boolean)">{{letter}}</label></div>
                        <div class="row"><label><input type="checkbox" v-model="mirrorDraft.clipping">裁剪锁缝</label><label><input type="checkbox" v-model="mirrorDraft.merge">合并焊缝</label></div>
                        <MirrorNumberField ref="mirrorMergeField" label="镜像合并距离" :min="0" :max="100" :step=".01" :precision-step=".001"
                          :context-key="mirrorDistanceContext" :drag-max="mirrorDistanceDragMax(mirrorDraft.mergeDistance)"
                          :disabled="!mirrorDraft.merge" v-model="mirrorDraft.mergeDistance" />
                        <MirrorNumberField ref="mirrorBisectField" label="镜像切分距离" :min="0" :max="100" :step=".01" :precision-step=".001"
                          :context-key="mirrorDistanceContext" :drag-max="mirrorDistanceDragMax(mirrorDraft.bisectDistance)"
                          :disabled="!mirrorDraft.bisect.some(Boolean)" v-model="mirrorDraft.bisectDistance" />
                        <button class="apply wide" type="submit" :disabled="!mirrorDraftValid">提交镜像参数</button>
                        </form>
                        <div v-if="canMoveSelectedMirror" class="row">
                          <button type="button" :disabled="currentMirrorIndex===0" @click="moveSelectedMirror('UP')">上移所选镜像</button>
                          <button type="button" :disabled="currentMirrorIndex===mirrorStack.length-1" @click="moveSelectedMirror('DOWN')">下移所选镜像</button>
                        </div>
                        <p v-if="canMoveSelectedMirror&&currentMirrorIndex!==0" class="hint">只支持应用栈首镜像。可先将所选项上移。</p>
                        <div class="row"><button :disabled="!canBakeMirror" @click="openBakeMirror">应用镜像到网格…</button><button v-if="mirrorId==='Web X Mirror'" @click="edit('mirror',{enabled:false})">移除镜像</button></div>
                      </div>
                    </fieldset>
                  </template>
                  <template #BOOLEAN>
                    <fieldset :disabled="!writable">
                      <h4>布尔 <small>EXACT</small></h4>
                      <p v-if="mesh?.modifierInfo?.some(m=>m.kind==='BOOLEAN'&&m.name!=='Web Boolean')" class="hint">其他原生布尔仍保留；此面板只编辑 Web Boolean。</p>
                      <p class="hint" v-if="mesh">目标：{{mesh.name}}</p>
                      <select class="wide" aria-label="布尔操作" v-model="boolOp"><option value="DIFFERENCE">差集</option><option value="UNION">并集</option><option value="INTERSECT">交集</option></select>
                      <label for="boolean-operand">切割体</label>
                      <select id="boolean-operand" class="wide" aria-label="布尔操作对象" v-model="operand"><option disabled value="">选择另一个网格</option><option v-for="ob in operands" :key="ob.name">{{ob.name}}</option></select>
                      <label><input type="checkbox" v-model="showCutter">切割体线框（青色，仅视口）</label>
                      <p v-if="boolInspectState" class="hint">{{boolInspectState}}</p>
                      <section class="bool-check" v-if="boolInspect" aria-label="布尔输入诊断" aria-live="polite">
                        <p>包围盒：{{boundsLabels[boolInspect.boundsRelation]}} <small>（不等于实际网格相交）</small></p>
                        <template v-for="[key,label] in [['target','目标'],['cutter','切割体']]" :key="key">
                          <p><strong>{{label}}</strong>：{{boolInspect[key].name}}<template v-if="boolInspect[key].hidden">（场景中隐藏）</template></p>
                          <p v-if="boolInspect[key].noFaces||checks.some(([k])=>boolInspect[key][k])" class="bool-warn">
                            {{[...(boolInspect[key].noFaces?['无面']:[]),...checks.filter(([k])=>boolInspect[key][k]).map(([k,l])=>l+' '+boolInspect[key][k])].join(' · ')}}
                          </p>
                          <p v-else class="hint">未检出开口、非流形边、绕序冲突、孤点或退化面</p>
                        </template>
                        <p class="hint" v-if="boolInspect.target.hasModifiers||boolInspect.cutter.hasModifiers">只检查原始网格，不含其他修改器求值；不检查自交。</p>
                      </section>
                      <button class="apply wide" :disabled="!boolReadOnlyOkay" @click="openBoolPreview">只读布尔预览</button>
                      <button class="wide" :disabled="!operand" @click="boolean('configure')">保存布尔修改器</button>
                      <div v-if="webBool">
                        <button v-if="savedCutter" class="wide" :disabled="!canOpenSavedCutter" @click="openSavedCutter">
                          {{savedCutter.viewportHidden?'显示并选中':'选中'}}已保存切割体：{{savedCutter.name}}
                        </button>
                        <div v-if="webBool.operation==='DIFFERENCE'&&webBool.solver==='EXACT'" class="row">
                          <button :aria-pressed="webBool.showViewport" :disabled="!canChangeBooleanVisibility" aria-label="布尔修改器视口开关" @click="changeBooleanVisibility('viewport')">视口：{{webBool.showViewport?'启用':'暂停'}}</button>
                          <button :aria-pressed="webBool.showRender" :disabled="!canChangeBooleanVisibility" aria-label="布尔修改器渲染开关" @click="changeBooleanVisibility('render')">渲染：{{webBool.showRender?'启用':'暂停'}}</button>
                        </div>
                        <p v-if="!boolApplied" class="hint">这些参数尚未保存；保存为修改器后才可应用至网格。</p>
                        <p v-else-if="boolCounts">当前求值：{{boolCounts.join(' / ')}}（点／边／面）<template v-if="!boolCounts[2]">，结果无面</template></p>
                        <p v-else class="hint">此修改器栈无法在网页预览；未验证求值结果。</p>
                        <div class="row"><button :aria-pressed="mirror" @click="setDisplay('object');mirror=!mirror">显示求值</button><button :disabled="!canBakeBoolean" @click="openBakeBoolean">应用至网格…</button><button @click="boolean('remove')">移除</button></div>
                      </div>
                    </fieldset>
                  </template>
                </ModifierControlLayout>
              </TabsContent>
            </TabsRoot>
          </div>
    </template>
  </AreaDock>
  <footer class="statusline"><span role="status" :class="{warn:err}">{{err||status}}</span>
  <small v-if="statusMeshCounts" :title="statusMeshCounts.selected ? '原始网格 · 选中数／总数' : '原始网格总数'">
    <template v-for="([,label],i) in modes" :key="label">{{i?' · ':''}}{{label}} {{statusMeshCounts.selected ? statusMeshCounts.selected[i]+' / ' : ''}}{{statusMeshCounts.totals[i]}}</template>
  </small><small v-if="state">R{{state.revision}} / 自动保存</small></footer>
  <ImportImageNotice v-if="importNotice" :message="importNotice" @dismiss="importNotice=''"/>
</div>
</template>

<style>
.opsearch-veil{background:#0002}
.opsearch{width:min(540px,calc(100vw - 32px));top:min(20vh,166px);transform:translate(-50%,0);padding:13px}
.opsearch h2{display:flex;justify-content:space-between;margin-bottom:6px}
.opsearch > input{width:100%;box-sizing:border-box;padding:8px 10px}
.opsearch ul{max-height:min(420px,55vh);overflow:auto;padding:3px 0;margin:5px 0;list-style:none}
.opsearch li{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:6px 9px;cursor:pointer;border-radius:3px}
.opsearch li[aria-selected=true]{background:#315987;color:#fff}
.opsearch li small{margin-left:12px;opacity:.8;font-size:11px}
</style>

<style>

.restore-areas{position:absolute;right:74px;top:12px;z-index:5;padding:4px 8px}
</style>
