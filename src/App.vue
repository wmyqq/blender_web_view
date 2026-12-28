<script setup>
import {faceNormalsAvailable,validFaceNormalLength,FACE_NORMAL_LENGTH_DEFAULT,FACE_NORMAL_LENGTH_MIN,FACE_NORMAL_LENGTH_MAX} from './native-face-normal-overlay.js'
import {vertexNormalsAvailable} from './native-vertex-normal-overlay.js'
import {splitNormalsAvailable} from './native-split-normal-overlay.js'
import {edgeMeasureAvailable} from './native-edge-measure-overlay.js'
import {faceAreaAvailable} from './native-face-area-overlay.js'
import {edgeAngleAvailable} from './native-edge-angle-overlay.js'
import {faceAngleAvailable} from './native-face-angle-overlay.js'
import {elementIndexAvailable} from './native-element-index-overlay.js'
import {createProportionalSession,proportionalScope,nextProportionalRadius,proportionalWheelSteps} from './modules/mesh-23/proportional-session.mjs' 
import ImportImageNotice from './modules/core-07/ImportImageNotice.vue'
import ReferenceImageDialog from './modules/ref-01/ReferenceImageDialog.vue'
import ReferenceImageProperties from './modules/ref-01/ReferenceImageProperties.vue'
import ReferenceViewportProperties from './modules/ref-02/ReferenceViewportProperties.vue'
import ReferenceManagementPanel from './modules/ref-03/ReferenceManagementPanel.vue'
import {createReferenceImageController} from './modules/ref-01/reference-image-controller.mjs'
import {captureReferenceScope,referenceState,referenceUploadRequest,referenceContentRequest} from './modules/ref-01/reference-image-ui.mjs'
import {importImageWarning} from './modules/core-07/import-diagnostics.mjs'
import {getKeyboardContext} from './modules/ui-03/keyboard-context.mjs'
import SelectionDomainIcon from './modules/ui-domain-icons/SelectionDomainIcon.vue'
import SelectionToolGroup from './modules/ui-selection-tool-group/SelectionToolGroup.vue'
import ExtrudeToolGroup from './modules/ui-extrude-tool-group/ExtrudeToolGroup.vue'
import KnifeBisectToolGroup from './modules/ui-knife-bisect-group/KnifeBisectToolGroup.vue'
import PrimitivePlacementToolGroup from './modules/ui-cube-placement/PrimitivePlacementToolGroup.vue'
import {boxPlacementSpec,cylinderHeightSpec,editCubeTranslationMatrix,editCubeSimilarityMatrix} from './modules/ui-cube-placement/cube-placement.mjs'
import SelectionModeStrip from './modules/ui-selection-tool-group/SelectionModeStrip.vue'
import {SELECTION_MODES,COMBINE_MODES,combineSelection} from './modules/ui-selection-tool-group/selection-mode.mjs'
import ViewportInfo from './modules/ui-viewport-info/ViewportInfo.vue'
import EditorTypeIcon from './modules/ui-editor-type/EditorTypeIcon.vue'
import PropertyContextIcon from './modules/ui-property-context/PropertyContextIcon.vue'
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
import NativeBridgeEdgeLoopsDialog from './modules/mesh-49/NativeBridgeEdgeLoopsDialog.vue'
import {captureBridgeEdgeLoopsScope,sameBridgeEdgeLoopsBase,sameBridgeEdgeLoopsScope,bridgeEdgeLoopsDefaults,bridgeEdgeLoopsEligibility,validBridgeEdgeLoopsReceipt,bridgeEdgeLoopsOverlay} from './modules/mesh-49/bridge-edge-loops-ui.mjs'
import {createBridgeEdgeLoopsController} from './modules/mesh-49/bridge-edge-loops-controller.mjs'
import {captureWireScope,sameWireBase,wireEligibility,sameWireScope,validWireReceipt,wireOverlay} from './modules/mesh-45-46/wire-proof-ui.mjs'
import NativeSubdivideDialog from './modules/mesh-47/NativeSubdivideDialog.vue'
import {captureSubdivideScope,sameSubdivideBase,sameSubdivideScope,subdivideDefaults,subdivideEligibility,validSubdivideReceipt,subdivideOverlay} from './modules/mesh-47/subdivide-ui.mjs'
import {createSubdivideController} from './modules/mesh-47/subdivide-controller.mjs'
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
import ShapeKeysPanel from './modules/key-01-ui/ShapeKeysPanel.vue'
import {validateShapeKeyReceipt} from './modules/key-01-ui/shape-key-contract.mjs'
import {shapeEvaluationMatches} from './modules/key-02-ui/shape-parameter-contract.mjs'
import {rawShapeKeySnapshot,vertexReceiptMatches} from './modules/key-03-ui/shape-vertex-contract.mjs'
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
import BaseColorTexturePanel from './modules/mat-21-ui/BaseColorTexturePanel.vue'
import {validateTextureStage,validateTextureReceipt} from './modules/mat-21-ui/base-color-texture-contract.mjs'
import UvViewer from './modules/uv-01/UvViewer.vue'
import UvEditCanvas from './modules/uv-16/UvEditCanvas.vue'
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
import {captureGMoveHistory,verifiedGMoveHistory,canApplyGMoveHistory} from './native-g-move-history.js'
import UvNativeProjectionDialog from './modules/uv-12/UvNativeProjectionDialog.vue'
import {UV_PROJECTION_CHOICES,DEFAULT_NATIVE_PROJECTION,nativeProjectionEligibility,sameNativeProjectionScope,nativeProjectionCommand} from './modules/uv-12/native-projection.mjs'
import UvLightmapPackDialog from './modules/uv-13/UvLightmapPackDialog.vue'
import {DEFAULT_LIGHTMAP_PACK,lightmapPackEligibility,sameLightmapPackScope,lightmapPackCommand} from './modules/uv-13/lightmap-pack.mjs'
import UvFollowActiveQuadsDialog from './modules/uv-14/UvFollowActiveQuadsDialog.vue'
import {DEFAULT_FOLLOW_ACTIVE_QUADS,followActiveQuadsEligibility,sameFollowActiveQuadsScope,followActiveQuadsCommand} from './modules/uv-14/follow-active-quads.mjs'
import UvProjectFromViewDialog from './modules/uv-15/UvProjectFromViewDialog.vue'
import {defaultProjectFromViewSettings,projectFromViewEligibility,sameProjectFromViewScope,projectFromViewCommand} from './modules/uv-15/project-from-view.mjs'
import UvUnwrapDialog from './modules/uv-02/UvUnwrapDialog.vue'
import UvSmartProjectDialog from './modules/uv-11/UvSmartProjectDialog.vue'
import {DEFAULT_SMART_PROJECT,smartProjectEligibility,smartProjectCommand} from './modules/uv-11/smart-project.mjs'
import UvPointerMenu from './modules/uv-11/UvPointerMenu.vue'
import {canOpenUvMenu,uvMenuAllowed} from './modules/uv-11/uv-pointer-menu.mjs'
import {UV_UNWRAP_METHODS,uvUnwrapEligibility,sameUnwrapScope,unwrapCommand} from './modules/uv-02/uv-unwrap.mjs'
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
import {VIEWPORT_GRID_UNIT} from './viewport-grid.js'
import ViewportMenuBranch from './ViewportMenuBranch.vue'
import ObjectViewportMenus from './ObjectViewportMenus.vue'
import ViewportActionBranch from './ObjectViewportBranch.vue'
import {objectBoxSurfaceNames,objectBoxSelection} from './object-box-select.mjs'
import {objectCircleOrigins} from './object-circle-select.mjs'
import {CIRCLE_RADIUS_DEFAULT,CIRCLE_RADIUS_MAX} from './modules/circle-select/circle-select.mjs'
import {objectSelectTypeRows,objectSelectTypeSupported,selectObjectsByType} from './object-select-type.mjs'
import {selectLinkedMeshData} from './object-select-linked-data.mjs'
import {selectLinkedMaterial} from './object-select-linked-material.mjs'
import {validObjectPattern,applyPatternQuery} from './object-select-pattern.mjs'
import {groupedRows,groupedTypeSupported,applyGroupedQuery,groupedCollectionPlan} from './object-select-grouped.mjs'
import {activeCameraTarget,selectActiveCamera} from './object-select-active-camera.mjs'
import {objectMirrorAvailable,applyObjectMirrorQuery} from './object-select-mirror.mjs'
import MeshTopbarMenu from './modules/ui-06/MeshTopbarMenu.vue'
import MeshMenuBranch from './modules/ui-06/MeshMenuBranch.vue'
import {captureMeshMenuIntent,canDispatchMeshMenuIntent} from './modules/ui-06/mesh-menu-intent.mjs'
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
import {linkedSelection,linkedPickSelection} from './linked-select.mjs'
import {expandBoundaryLoops} from './boundary-loop.mjs'
import {chooseSlideRail} from './slide-rail.mjs'
import {menuResults,stepMenuSelection} from './menu-search.mjs'
import {applyEdgeSelection,edgeSelection} from './edge-selection.mjs'
import {bevelWheelSteps} from './bevel-wheel.mjs'
import {localViewTarget,inLocalView} from './local-view.mjs'
import {placeShadePie,shadeSlots as baseShadeSlots,shadeArrow,shadeSize} from './shade-pie.mjs'
import {pieSize,snapPieLayout,snapSlots} from './snap-pie.mjs'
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
import {edgeCreaseF9Scope,sameEdgeCreaseF9Scope,edgeCreaseF9Command} from './modules/ui-31/edge-crease-f9.mjs'
import {edgeBevelWeightF9Scope,sameEdgeBevelWeightF9Scope,edgeBevelWeightF9Command} from './modules/ui-31/edge-bevel-weight-f9.mjs'
import NativeGltfExportDialog from './modules/io-01/NativeGltfExportDialog.vue'
import {captureGltfExportScope,downloadGltfExport} from './modules/io-01/gltf-export-ui.mjs'
import {createGltfExportController} from './modules/io-01/gltf-export-controller.mjs'
import NativeMeshFormatExportDialog from './modules/io-02/NativeMeshFormatExportDialog.vue'
import {captureMeshFormatExportScope,downloadMeshFormatExport} from './modules/io-02/mesh-format-export-ui.mjs'
import {createMeshFormatExportController} from './modules/io-02/mesh-format-export-controller.mjs'
import AreaDock from './modules/ui-01/AreaDock.vue'
import UvWorkspaceArea from './modules/ui-30/UvWorkspaceArea.vue'
import {UV_WORKSPACE,deriveUvWorkspace} from './modules/ui-30/uv-workspace.mjs'
import ObjectAddMenu from './modules/ui-05/ObjectAddMenu.vue'
import ObjectContextMenu from './modules/ui-object-context/ObjectContextMenu.vue'
import {captureObjectContext,sameObjectContext,objectContextAllowed,objectContextOriginAllowed,objectContextOriginRows,objectContextSnapAllowed,objectContextSnapRows,objectSnapToActiveAvailable,objectSnapToCursorIndividualAvailable,objectSnapKeepOffsetAvailable,objectSnapToGridAvailable,objectCursorToSelectedAvailable,canOpenObjectContext} from './modules/ui-object-context/object-context.mjs'
import ViewNavigationPie from './modules/ui-view-pie/ViewNavigationPie.vue'
import {canOpenViewPie,viewPieActions} from './modules/ui-view-pie/view-pie.mjs'
import TransformPivotPie from './modules/ui-pivot-pie/TransformPivotPie.vue'
import {canOpenPivotPie,pivotActions} from './modules/ui-pivot-pie/pivot-pie.mjs'
import {canOpenModePie,modePieActions} from './modules/ui-mode-pie/mode-pie.mjs'
import MergePointerMenu from './modules/ui-merge-menu/MergePointerMenu.vue'
import EdgePointerMenu from './modules/ui-edge-menu/EdgePointerMenu.vue'
import {edgeMenuAllowed,unsubdividePreflight,sharpnessAnglePreflight,offsetEdgeLoopsPreflight,fillHolesPreflight,freestyleEdgePreflight,edgeCollapsePreflight,canOpenEdgeMenu} from './modules/ui-edge-menu/edge-menu.mjs'
import SimilarPointerMenu from './modules/ui-similar-menu/SimilarPointerMenu.vue'
import {similarAllowed,canOpenSimilarMenu} from './modules/ui-similar-menu/similar-menu.mjs'
import VertexPointerMenu from './modules/ui-vertex-menu/VertexPointerMenu.vue'
import {useVertexCrease} from './modules/mesh-82/vertex-crease.mjs'
import VertexCreaseDialog from './modules/mesh-82/VertexCreaseDialog.vue'
import {vertexMenuAllowed,connectVertexPairsPreflight,canOpenVertexMenu} from './modules/ui-vertex-menu/vertex-menu.mjs'
import FacePointerMenu from './modules/ui-face-menu/FacePointerMenu.vue'
import {faceMenuAllowed,beautifyFacesPreflight,intersectFacesPreflight,convexHullPreflight,freestyleFacePreflight,averageNormalsPreflight,canOpenFaceMenu} from './modules/ui-face-menu/face-menu.mjs'
import DeletePointerMenu from './modules/ui-delete-menu/DeletePointerMenu.vue'
import {captureDeleteScope,sameDeleteScope,deleteAllowed,canOpenDeleteMenu} from './modules/ui-delete-menu/delete-menu.mjs'
import {captureMergeScope,sameMergeScope,mergeAllowed,canOpenMergeMenu} from './modules/ui-merge-menu/merge-menu.mjs'
import {canOpenMeshAdd} from './modules/ui-05/add-menu.mjs'
import ObjectDeleteDialog from './modules/core-object-delete/ObjectDeleteDialog.vue'
import {captureObjectDeleteScope,sameObjectDeleteScope,objectDeletePreflightCommand,validObjectDeletePreflight,confirmedObjectDeleteCommand,validObjectDeleteConfirmedReceipt,objectDeletePreserveCancelCommand} from './modules/core-object-delete/object-delete-ui.mjs'
import {DropdownMenuRoot,DropdownMenuTrigger,DropdownMenuPortal,DropdownMenuContent,DropdownMenuItem,DropdownMenuLabel,
  MenubarRoot,MenubarMenu,MenubarTrigger,MenubarPortal,MenubarContent,MenubarItem,MenubarSeparator,MenubarSub,MenubarSubTrigger,MenubarSubContent,
  TabsRoot,TabsList,TabsTrigger,TabsContent,
  DialogRoot,DialogTrigger,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose,
  CollapsibleRoot,CollapsibleTrigger,CollapsibleContent} from 'reka-ui'
const filePicker=ref(null),host=ref(null), state=shallowRef(null), busy=ref(false), status=ref('æ­£åœ¨è¿žæŽ¥ Blenderâ€¦'), err=ref('')
const objectDeleteOpen=ref(false)
const referenceManagementOpen=ref(false)
const refImageDialog=shallowRef(Object.freeze({open:false,phase:'closed',scope:null,draft:null,descriptor:null,message:''}))
const uvPointerMenu=ref(null),uvPointerRequest=shallowRef(null)
const edgeMenuRequest=shallowRef(null)
const gltfExportState=shallowRef(Object.freeze({open:false,phase:'closed',scope:null,draft:null,error:''}))
const gltfExportOpen=computed(()=>gltfExportState.value.open)
const meshFormatExportState=shallowRef(Object.freeze({open:false,phase:'closed',scope:null,draft:null,error:''}))
const meshFormatExportOpen=computed(()=>meshFormatExportState.value.open)
const faceMenuRequest=shallowRef(null)
const vertexMenuRequest=shallowRef(null)
const vertexCreaseOpen=ref(false)
const objectContextRequest=shallowRef(null)
const subdivideWireState=shallowRef(Object.freeze({phase:'idle',stage:''})),extrudeVertexState=shallowRef(Object.freeze({phase:'idle',stage:''}))
const extrudeVertexDraft=shallowRef(null)
const subdivideMeshState=shallowRef(Object.freeze({phase:'idle',stage:''})),subdivideMeshScope=shallowRef(null),subdivideMeshDraft=shallowRef(null)
const bridgeEdgeLoopsState=shallowRef(Object.freeze({phase:'idle',stage:''})),bridgeEdgeLoopsScope=shallowRef(null),bridgeEdgeLoopsDraft=shallowRef(null)
const wirePreviewOwner=computed(()=>bridgeEdgeLoopsScope.value||bridgeEdgeLoopsState.value.phase!=='idle'?'bridge-edge-loops':subdivideMeshScope.value||subdivideMeshState.value.phase!=='idle'?'subdivide-mesh':subdivideWireState.value.phase!=='idle'?'subdivide-wire':
  extrudeVertexDraft.value||extrudeVertexState.value.phase!=='idle'?'extrude-vertex':null)
const importNotice=ref(''), vertexGroupDocumentEpoch=ref(0)
const online=ref(false), mode=ref('v'), tool=ref('select'), sel=ref([]), multi=ref(false), selectBoxTool=ref(false), selectCircleTool=ref(false), selectLassoTool=ref(false), circleToolRadius=ref(CIRCLE_RADIUS_DEFAULT)
const selectionToolModes=ref({box:'SET',circle:'SET',lasso:'SET'})
const xray=ref(false),wire=ref(true), nativeEdgeOverlay=ref(true),nativeEdgeCrease=ref(true),nativeEdgeBevelWeight=ref(true),nativeEdgeSharp=ref(true),nativeEdgeSeam=ref(true), mirror=ref(true), camera=ref('iso'), axis=ref('Z'), amount=ref(.5)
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
const defaultPropertyTab=key=>key==='model'||key==='uv'?'tool':key==='inspect'?'mods':'object'
const workspaces=[['layout','å¸ƒå±€'],['model','å»ºæ¨¡'],['uv','UV ç¼–è¾‘'],['inspect','æ£€æŸ¥']]
const primitives=[['plane','å¹³é¢'],['cube','ç«‹æ–¹ä½“'],['circle','åœ†è½®å»“'],['uv_sphere','UV çƒä½“'],['ico_sphere','æ£±è§’çƒ'],
  ['cylinder','åœ†æŸ±ä½“'],['cone','åœ†é”¥ä½“'],['torus','åœ†çŽ¯ä½“'],['grid','ç½‘æ ¼å¹³é¢'],['monkey','çŒ´å¤´ï¼ˆSuzanneï¼‰'],['empty','ç©ºç½‘æ ¼']]
const menubarValue=ref(''),addDialog=ref(false),addDraft=ref(null)
const primitiveLabels={size:'å°ºå¯¸',width:'å®½åº¦ X',height:'é«˜åº¦ Z',vertices:'é¡¶ç‚¹æ•°',radius:'åŠå¾„',depth:'æ·±åº¦',radius1:'åº•éƒ¨åŠå¾„',radius2:'é¡¶éƒ¨åŠå¾„',end_fill_type:'å°å£æ–¹å¼',fill_type:'å¡«å……æ–¹å¼',segments:'ç»å‘æ®µæ•°',ring_count:'çº¬å‘çŽ¯æ•°',subdivisions:'ç»†åˆ†çº§æ•°',major_segments:'ä¸»çŽ¯æ®µæ•°',minor_segments:'æˆªé¢æ®µæ•°',major_radius:'ä¸»çŽ¯åŠå¾„',minor_radius:'æˆªé¢åŠå¾„',x_subdivisions:'X å‘ç»†åˆ†',y_subdivisions:'Y å‘ç»†åˆ†'}
const integerProps=new Set(['vertices','segments','ring_count','subdivisions','major_segments','minor_segments','x_subdivisions','y_subdivisions'])
const fillOptions=[['NGON','N è¾¹å½¢'],['TRIFAN','ä¸‰è§’æ‰‡'],['NOTHING','æ— ']]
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
const addName=computed(()=>primitives.find(([kind])=>kind===addDraft.value?.kind)?.[1]||'å‡ ä½•ä½“')
const contextTabs=[['tool','toolSettings','å·¥å…·'],['object','objectProperties','å¯¹è±¡'],['mesh','meshData','ç½‘æ ¼æ•°æ®'],['mods','wrench','ä¿®æ”¹å™¨'],['material','material','æè´¨']]
const nativeNames={VIEW_3D:'3D è§†å£',OUTLINER:'å¤§çº²è§†å›¾',PROPERTIES:'å±žæ€§ç¼–è¾‘å™¨',DOPESHEET_EDITOR:'åŠ¨ç”»æ‘„å½±è¡¨',
  TIMELINE:'æ—¶é—´è½´',IMAGE_EDITOR:'å›¾åƒç¼–è¾‘å™¨',TEXT_EDITOR:'æ–‡æœ¬ç¼–è¾‘å™¨',NODE_EDITOR:'èŠ‚ç‚¹ç¼–è¾‘å™¨'}
const gizmo=shallowRef({}), slip=ref(null), slipDigits=ref(""), slipInvalid=ref(false), loopCount=ref(1), numericTransform=shallowRef(null), numericStage=ref('')
watch(tool,t=>{if(t!=='loop'){slip.value=null;slipDigits.value="";slipInvalid.value=false;loopCount.value=1}})
const layouts=computed(()=>state.value?.layout||[])
const nativeLayout=computed(()=>findWorkspace(layouts.value,referenceSpace.value))
const activeLayout=computed(()=>workspace.value==='uv'?layouts.value.find(w=>w.name===UV_WORKSPACE):
  findWorkspace(layouts.value,workspace.value==='model'?'Modeling':'Layout'))
const panels=computed(()=>workspace.value==='uv'?deriveUvWorkspace(activeLayout.value):derivePanels(activeLayout.value))
const dock=ref(null),uvWorkspaceArea=ref(null),maxViewport=ref(false),quadActive=ref(false)
const paneKey=computed(()=>JSON.stringify([workspace.value,activeLayout.value?.screen,panels.value]))
function canChangeDock(){return !busy.value&&!numericTransform.value&&!insetActive.value&&
  !extrudeGesture.value&&!slideVertexGesture.value&&!duplicatePlacement.value&&
  tool.value!=='loop'&&tool.value!=='box'&&!vp?.hasGrab()}
function resetPanels(){if(!canChangeDock())return false;if(workspace.value==='uv')uvWorkspaceArea.value?.reset();return dock.value?.reset()}
function mergeTimelinePanel(){return !previewing.value&&dock.value?.mergeTimeline()}
const collapsedCollections=shallowRef(new Set()),outlinerAnchor=ref(null)
const outliner=computed(()=>{
  const q=query.value.trim().toLowerCase(), map=new Map()
  for(const item of state.value?.objects||[]){
    if(q&&!item.name.toLowerCase().includes(q))continue
    for(const c of new Set(item.collections?.length?item.collections:['åœºæ™¯å¯¹è±¡'])){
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
const boundsLabels={DISJOINT:'ä¸é‡å ',TOUCHING:'æŽ¥è§¦æˆ–é‡å ä½“ç§¯æŽ¥è¿‘é›¶',SAME_BOUNDS:'ç›¸åŒ',
  CUTTER_BOUNDS_INSIDE:'åˆ‡å‰²ä½“åŒ…å›´ç›’åœ¨ç›®æ ‡å†…',TARGET_BOUNDS_INSIDE:'ç›®æ ‡åŒ…å›´ç›’åœ¨åˆ‡å‰²ä½“å†…',OVERLAP:'éƒ¨åˆ†é‡å ',NO_BOUNDS:'è‡³å°‘ä¸€ä¸ªç½‘æ ¼ä¸ºç©º'}
const checks=[['boundary','å¼€å£è¾¹'],['nonManifold','å…¶ä»–éžæµå½¢è¾¹'],['inconsistent','ç»•åºå†²çªè¾¹'],
  ['isolated','å­¤ç«‹ç‚¹'],['degenerate','é€€åŒ–é¢']]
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
const modes=[['v','ç‚¹','1'],['e','è¾¹','2'],['f','é¢','3']]
// Blender 4.3.2 VIEW3D_MT_view_viewpoint groups: Camera; Top/Bottom; Front/Back; Right/Left.
const axisViewGroups=[
  [['top','é¡¶è§†',['Top View','ä¿¯è§†'],'Num7'],['bottom','åº•è§†',['Bottom View','ä»°è§†'],'Ctrl Num7']],
  [['front','å‰è§†',['Front View','æ­£è§†'],'Num1'],['back','åŽè§†',['Back View','Rear View'],'Ctrl Num1']],
  [['side','å³è§†',['Right View','ä¾§è§†'],'Num3'],['left','å·¦è§†',['Left View'],'Ctrl Num3']],
]
const mesh=computed(()=>state.value?.mesh)
const materialPreviewMessage=ref('')
const canMaterialPreview=computed(()=>{
  if(quadActive.value||wirePreviewOwner.value||state.value?.materialTexturesEnabled!==true)return false
  const current=mesh.value,meta=[current?.materialTextures,current?.evaluated?.materialTextures,
    ...(state.value?.context||[]).map(e=>e.materialTextures)]
  return meta.some(m=>m?.block===null&&Array.isArray(m.triangles)&&m.triangles.length>0)
})
const shadeSlots=computed(()=>baseShadeSlots.map(slot=>slot.value==='MATERIAL'?{...slot,enabled:canMaterialPreview.value}:slot))
watch(canMaterialPreview,enabled=>{if(!enabled&&shading.value==='MATERIAL'){shading.value='SOLID';materialPreviewMessage.value='å½“å‰åŽŸç”Ÿæ˜¾ç¤ºçº¹ç†ä¸å¯ç”¨'}})
function materialTextureScope(object,source){
  if(quadActive.value||wirePreviewOwner.value||state.value?.materialTexturesEnabled!==true||previewing.value||inCamera.value||localTarget.value||
     !Number.isSafeInteger(state.value.revision)||!mesh.value?.name)return null
  const owner=mesh.value.name,revision=state.value.revision
  const displayed=object===owner?(source==='EVALUATED'?mesh.value.evaluated:mesh.value):
    state.value.context?.find(e=>e.name===object&&e.surfaceSource===source)
  if(displayed?.materialTextures?.block!==null)return null
  return {id:JSON.stringify([vertexGroupDocumentEpoch.value,revision,owner,object,source]),owner,object,source,revision}
}
async function loadMaterialTexture(scope,asset,{signal}={}){
  if(materialTextureScope(scope.object,scope.source)?.id!==scope.id)throw Error('æè´¨çº¹ç†èŒƒå›´å·²å˜åŒ–')
  const q=new URLSearchParams({object:scope.object,owner:scope.owner,source:scope.source,revision:String(scope.revision),asset})
  const reply=await api('/api/material-texture?'+q,{headers:{'X-Modeler-Token':auth},signal:signal?AbortSignal.any([signal,AbortSignal.timeout(32000)]):AbortSignal.timeout(32000)})
  if(materialTextureScope(scope.object,scope.source)?.id!==scope.id||reply.object!==scope.object||reply.owner!==scope.owner||
     reply.source!==scope.source||reply.revision!==scope.revision||reply.asset!==asset)throw Error('æè´¨çº¹ç†å›žæ‰§å·²è¿‡æœŸ')
  return reply
}

// Native edge Creases is on by default. The vertex pass uses a separate
// all-ones mask, independent of this edge-channel toggle.
const canShowNativeEdgeCrease=computed(()=>nativeEdgeOverlay.value&&Array.isArray(mesh.value?.edgeCreases))
const canShowNativeEdgeBevelWeight=computed(()=>nativeEdgeOverlay.value&&Array.isArray(mesh.value?.edgeBevelWeights))
const canShowNativeEdgeSharp=computed(()=>nativeEdgeOverlay.value&&Array.isArray(mesh.value?.sharpEdges))
const canShowNativeEdgeSeam=computed(()=>nativeEdgeOverlay.value&&Array.isArray(mesh.value?.seamEdges))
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
const shapeKeyScope=computed(()=>{
  if(state.value?.shapeKeysEnabled!==true||!online.value||!objectPicked.value||!mesh.value||mesh.value.name!==name.value||
     previewing.value||inCamera.value||localTarget.value||quadActive.value||wirePreviewOwner.value||!Number.isSafeInteger(state.value.revision))return null
  const revision=state.value.revision,object=name.value
  const id=JSON.stringify([vertexGroupDocumentEpoch.value,object,revision,workspace.value,display.value,tool.value])
  return {id,object,revision,canWrite:display.value==='object'&&!busy.value&&!numericTransform.value&&!mesh.value.tooLarge&&
    !mesh.value.objectHidden&&tool.value==='select'&&!modePieModalPresent(false,'shape-key',true)}
})
async function loadShapeKeys(scope,signal){
  if(shapeKeyScope.value?.id!==scope.id)throw Error('å½¢æ€é”®è¯»å–èŒƒå›´å·²å˜åŒ–')
  const query=new URLSearchParams({object:scope.object,revision:String(scope.revision)})
  return api('/api/shape-keys?'+query,{headers:{'X-Modeler-Token':auth},signal:AbortSignal.any([signal,AbortSignal.timeout(32000)])})
}
function writeShapeKey(scope,op,data){
  const live=shapeKeyScope.value
  if(!live||live.id!==scope.id||!live.canWrite||vp?.hasGrab()||!['shape_key_create','shape_key_rename','shape_key_parameters','shape_key_vertices'].includes(op))return false
  return edit(op,data,scope.object)
}
let shapeEvaluationOwner=null
function clearShapeEvaluation(scope){
  if(scope&&shapeEvaluationOwner?.id===scope.id&&shapeEvaluationOwner.kind==='parameters'){shapeEvaluationOwner=null;vp?.linearPreview(null)}
}
watch(()=>shapeKeyScope.value?.id,(next,prev)=>{
  if(prev&&prev!==next&&shapeEvaluationOwner?.id===prev){shapeEvaluationOwner=null;vp?.linearPreview(null)}
  if(prev&&prev!==next&&shapeCageOwner?.scope.id===prev){shapeCageOwner=null;vp?.setShapeKeyCage(null)}
})
async function loadShapeEvaluation(scope,signal){
  if(state.value?.shapeParametersEnabled!==true||scope.id!==shapeKeyScope.value?.id||display.value!=='object')
    throw Error('å½“å‰å½¢æ€æ±‚å€¼èŒƒå›´å·²å¤±æ•ˆ')
  const q=new URLSearchParams({object:scope.object,revision:String(scope.revision)})
  return api('/api/shape-key-evaluation?'+q,{headers:{'X-Modeler-Token':auth},signal:AbortSignal.any([signal,AbortSignal.timeout(32000)])})
}
async function previewShapeParameters(scope,sequence,parameters,signal){
  const live=shapeKeyScope.value
  if(state.value?.shapeParametersEnabled!==true||scope.id!==live?.id||!live.canWrite||vp?.hasGrab())throw Error('å½“å‰å½¢æ€é¢„è§ˆèŒƒå›´å·²å¤±æ•ˆ')
  return api('/api/preview-shape-parameters',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
    body:JSON.stringify({object:scope.object,revision:scope.revision,sequence,parameters}),signal:AbortSignal.any([signal,AbortSignal.timeout(32000)])})
}
function showShapeEvaluation(scope,reply,kind='parameters'){
  if(state.value?.shapeParametersEnabled!==true||scope.id!==shapeKeyScope.value?.id||display.value!=='object'||
     mesh.value?.editable!==false||!vp||vp.hasGrab()||numericTransform.value||!shapeEvaluationMatches(reply,scope,mesh.value))
    throw Error('æ— æ³•è¯æ˜ŽåŽŸç”Ÿæ±‚å€¼é¡¶ç‚¹ä¸Žå½“å‰ç½‘æ ¼ç´¢å¼•ä¸€è‡´')
  shapeEvaluationOwner={id:scope.id,kind}
  // This only changes rendered positions, not state.mesh, source topology, or native selection.
  vp.linearPreview(reply.positions.map((point,index)=>[index,point]))
}
let shapeCageOwner=null
async function readShapeKeyVertices(scope,key,signal){
  if(state.value?.shapeVerticesEnabled!==true||scope.id!==shapeKeyScope.value?.id)throw Error('å½¢æ€é”®é¡¶ç‚¹èŒƒå›´å·²å¤±æ•ˆ')
  const q=new URLSearchParams({object:scope.object,revision:String(scope.revision),key})
  return api('/api/shape-key-vertices?'+q,{headers:{'X-Modeler-Token':auth},signal:AbortSignal.any([signal,AbortSignal.timeout(32000)])})
}
async function previewShapeVertices(scope,sequence,patch,signal){
  const live=shapeKeyScope.value
  if(state.value?.shapeVerticesEnabled!==true||scope.id!==live?.id||!live.canWrite||!shapeCageOwner||shapeCageOwner.scope.id!==scope.id||shapeCageOwner.key!==patch.key||vp?.hasGrab())
    throw Error('å½¢æ€é”®åŽŸå§‹ç¬¼é¢„è§ˆèŒƒå›´å·²å¤±æ•ˆ')
  return api('/api/preview-shape-key-vertices',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
    body:JSON.stringify({object:scope.object,revision:scope.revision,sequence,patch}),signal:AbortSignal.any([signal,AbortSignal.timeout(32000)])})
}
function showShapeCage(scope,raw,index,onPick,onClose){
  if(state.value?.shapeVerticesEnabled!==true||scope.id!==shapeKeyScope.value?.id||display.value!=='object'||
    !vp||vp.hasGrab()||numericTransform.value||mesh.value?.editable!==false||
    !rawShapeKeySnapshot(raw,scope,raw?.key)||!shapeEvaluationMatches(raw,scope,mesh.value))
    throw Error('æ— æ³•è¯æ˜ŽåŽŸå§‹å½¢æ€é”®ç¬¼åæ ‡ä¸Žå½“å‰ç½‘æ ¼ç´¢å¼•ä¸€è‡´')
  shapeCageOwner={scope,key:raw.key,onClose}
  vp.setShapeKeyCage(raw,index,(n)=>{
    if(shapeCageOwner?.scope.id===scope.id&&shapeCageOwner.key===raw.key&&shapeKeyScope.value?.id===scope.id)onPick(n)
  })
}
function clearShapeCage(scope,key){
  if(shapeCageOwner?.scope.id===scope?.id&&shapeCageOwner.key===key){shapeCageOwner=null;vp?.setShapeKeyCage(null)}
}
function showVertexEvaluation(scope,reply){
  if(shapeCageOwner?.scope.id!==scope.id)throw Error('å½“å‰åŽŸå§‹å½¢æ€é”®ç¬¼å·²å…³é—­')
  showShapeEvaluation(scope,reply,'vertices')
}
function clearVertexEvaluation(scope){
  if(shapeEvaluationOwner?.id===scope?.id&&shapeEvaluationOwner.kind==='vertices'){shapeEvaluationOwner=null;vp?.linearPreview(null)}
}
function stopShapeCage(){
  if(shapeCageOwner){const previous=shapeCageOwner;shapeCageOwner=null;vp?.setShapeKeyCage(null);previous.onClose?.()}
}
watch(()=>mesh.value,(next,previous)=>{if(previous&&previous!==next&&shapeCageOwner)stopShapeCage()})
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
  status.value='é¡¶ç‚¹ç»„ï¼š'+sel.value.length+' ä¸ªå¯è§é¡¶ç‚¹ Â· æœªå†™å…¥å­˜æ¡£'
  return true
}
const statusMeshCounts=computed(()=>selectionStatus(mesh.value,mode.value,sel.value,{
  editing:display.value==='edit'&&objectPicked.value,previewing:previewing.value,
}))
const writable=computed(()=>!!mesh.value?.editable&&!mesh.value?.tooLarge&&online.value&&!busy.value&&!inCamera.value&&!previewing.value&&objectPicked.value)
const canWriteObjectTransform=computed(()=>writable.value||!!mesh.value?.sharedObjectTransform&&!mesh.value?.tooLarge&&
  display.value==='object'&&online.value&&!busy.value&&!inCamera.value&&!previewing.value&&objectPicked.value&&!modelLocked.value)
const edgeSelectReady=computed(()=>writable.value&&display.value==='edit'&&mode.value==='e'&&tool.value==='select'&&
  !mesh.value?.objectHidden&&!numericTransform.value&&!insetDialog.value&&!weldDialog.value&&!deleteDialog.value&&!vertexCreaseOpen.value&&!dissolveDialog.value&&!dissolveFacesDialog.value&&!snapDialog.value&&
  !insetGesture.value&&!cursorDialog.value)
const edgeSelectionSeed=computed(()=>edgeSelectReady.value&&sel.value.length===1?sel.value[0]:null)
const labels={v:'ç‚¹',e:'è¾¹',f:'é¢'}
let vp, auth, ticker
const faceOrientation=ref(false),solidColorType=ref('SINGLE'),solidColorOpen=ref(false)
const faceNormalsOn=ref(false),vertexNormalsOn=ref(false),splitNormalsOn=ref(false),faceNormalLength=ref(FACE_NORMAL_LENGTH_DEFAULT)
const faceCenterOn=ref(false)
const canShowFaceCenter=computed(()=>display.value==='edit'&&mode.value==='f'&&objectPicked.value&&
  !!mesh.value?.editable&&!mesh.value.objectHidden&&!mesh.value.elementIndexOverlay?.block&&
  Array.isArray(mesh.value.elementIndexOverlay?.faces)&&mesh.value.elementIndexOverlay.faces.some(record=>Array.isArray(record)))
const canShowFaceNormals=computed(()=>display.value==='edit'&&objectPicked.value&&mesh.value?.editable&&
  !mesh.value?.objectHidden&&!inCamera.value&&!previewing.value&&faceNormalsAvailable(mesh.value))
const canShowVertexNormals=computed(()=>display.value==='edit'&&objectPicked.value&&mesh.value?.editable&&
  !mesh.value?.objectHidden&&!inCamera.value&&!previewing.value&&vertexNormalsAvailable(mesh.value))
const showFaceNormalLength=computed(()=>faceNormalsOn.value&&canShowFaceNormals.value)
const showVertexNormalLength=computed(()=>vertexNormalsOn.value&&canShowVertexNormals.value)
const canShowSplitNormals=computed(()=>display.value==='edit'&&objectPicked.value&&mesh.value?.editable&&
  !mesh.value?.objectHidden&&!inCamera.value&&!previewing.value&&splitNormalsAvailable(mesh.value))
const showSplitNormalLength=computed(()=>splitNormalsOn.value&&canShowSplitNormals.value)
const edgeMeasureOn=ref(false), faceAreaOn=ref(false), edgeAngleOn=ref(false), faceAngleOn=ref(false), elementIndexOn=ref(false), edgeMeasureSpace=ref('LOCAL')
const canShowEdgeMeasure=computed(()=>display.value==='edit'&&objectPicked.value&&mesh.value?.editable&&
  !mesh.value?.objectHidden&&!inCamera.value&&!previewing.value&&edgeMeasureAvailable(mesh.value))
const canShowFaceArea=computed(()=>display.value==='edit'&&objectPicked.value&&mesh.value?.editable&&
  !mesh.value?.objectHidden&&!inCamera.value&&!previewing.value&&faceAreaAvailable(mesh.value))
const canShowEdgeAngle=computed(()=>display.value==='edit'&&objectPicked.value&&mesh.value?.editable&&
  !mesh.value?.objectHidden&&!inCamera.value&&!previewing.value&&edgeAngleAvailable(mesh.value))
const canShowFaceAngle=computed(()=>display.value==='edit'&&objectPicked.value&&mesh.value?.editable&&
  !mesh.value?.objectHidden&&!inCamera.value&&!previewing.value&&faceAngleAvailable(mesh.value))
const canShowElementIndex=computed(()=>display.value==='edit'&&objectPicked.value&&mesh.value?.editable&&
  !mesh.value?.objectHidden&&!inCamera.value&&!previewing.value&&elementIndexAvailable(mesh.value,mode.value))
const measurementSpaceLabel=computed(()=>{
  const labels=[edgeMeasureOn.value&&canShowEdgeMeasure.value?'è¾¹é•¿':null,
    edgeAngleOn.value&&canShowEdgeAngle.value?'è¾¹è§’':null,faceAreaOn.value&&canShowFaceArea.value?'é¢ç§¯':null,
    faceAngleOn.value&&canShowFaceAngle.value?'é¢è§’':null].filter(Boolean)
  return (labels.length===1?labels[0]:'')+'æµ‹é‡åæ ‡ç©ºé—´'
})

const normalLengthLabel=computed(()=>{
  const labels=[showVertexNormalLength.value?'é¡¶ç‚¹æ³•çº¿ä¸–ç•Œé•¿åº¦':null,showSplitNormalLength.value?'åˆ†è£‚æ³•çº¿ä¸–ç•Œé•¿åº¦':null,
    showFaceNormalLength.value?'é¢æ³•çº¿ä¸–ç•Œé•¿åº¦':null].filter(Boolean)
  return labels.length===1?labels[0]:'æ³•çº¿ä¸–ç•Œé•¿åº¦'
})
function changeFaceNormalLength(event){
  const value=event.target.valueAsNumber
  if(!vp?.hasGrab()&&!numericTransform.value&&validFaceNormalLength(value))faceNormalLength.value=value
  else event.target.value=faceNormalLength.value
}

const canShowFaceOrientation=computed(()=>objectPicked.value&&!mesh.value?.objectHidden&&!!mesh.value?.tri?.length&&
  orientationAvailable(mesh.value?.matrix,{shading:shading.value,camera:inCamera.value,timeline:previewing.value,xray:display.value==='edit'&&xray.value}))
function toggleFaceOrientation(){if(canShowFaceOrientation.value)faceOrientation.value=!faceOrientation.value}
function syncViewport(){vp?.setState({mode:mode.value,sel:sel.value,activeElement:activeMeshElement.value,tool:tool.value,selectBoxTool:selectBoxTool.value,selectCircleTool:selectCircleTool.value,selectLassoTool:selectLassoTool.value,wire:wire.value,nativeEdgeOverlay:nativeEdgeOverlay.value,nativeEdgeCrease:nativeEdgeCrease.value,nativeEdgeBevelWeight:nativeEdgeBevelWeight.value,nativeEdgeSharp:nativeEdgeSharp.value,nativeEdgeSeam:nativeEdgeSeam.value,shading:shading.value,materialType:solidColorType.value,previewing:previewing.value,faceOrientation:faceOrientation.value&&canShowFaceOrientation.value,faceCenterOn:faceCenterOn.value&&canShowFaceCenter.value,faceNormalsOn:showFaceNormalLength.value,vertexNormalsOn:showVertexNormalLength.value,splitNormalsOn:showSplitNormalLength.value,edgeMeasureOn:edgeMeasureOn.value&&canShowEdgeMeasure.value,faceAreaOn:faceAreaOn.value&&canShowFaceArea.value,edgeAngleOn:edgeAngleOn.value&&canShowEdgeAngle.value,faceAngleOn:faceAngleOn.value&&canShowFaceAngle.value,elementIndexOn:elementIndexOn.value&&canShowElementIndex.value,edgeMeasureSpace:edgeMeasureSpace.value,faceNormalLength:faceNormalLength.value,mirror:mirror.value,cursor:!numericTransform.value&&!previewing.value?cursorWorld.value:null,objectSelection:previewing.value?emptySelection():objectSelection.value,busy:busy.value||objectDeleteOpen.value||!!numericTransform.value,display:previewing.value?'object':display.value,grid:grid.value,xray:xray.value,operandWire:operandWire.value,forbiddenObjectPicks:forbiddenObjectPicks.value})}
function setMode(m){
  if(numericTransform.value||mode.value===m)return
  const ids=display.value==='edit'?switchMeshSelection(mesh.value,mode.value,m,sel.value):[]
  mode.value=m
  sel.value=ids
  if(tool.value==='place'||['extrude','inset'].includes(tool.value)&&m!=='f'||tool.value==='bevel'&&m!=='e')tool.value='select'
}
// Bulk selection and domain changes do not invent a click history.
const meshPickHistory=shallowRef([])
const activeMeshElement=computed(()=>meshPickHistory.value.at(-1)??null)
watch([mode,sel,activeMeshElement,tool,selectBoxTool,selectCircleTool,selectLassoTool,wire,nativeEdgeOverlay,nativeEdgeCrease,nativeEdgeBevelWeight,nativeEdgeSharp,nativeEdgeSeam,shading,solidColorType,objectPicked,faceOrientation,canShowFaceOrientation,faceCenterOn,canShowFaceCenter,faceNormalsOn,canShowFaceNormals,vertexNormalsOn,canShowVertexNormals,splitNormalsOn,canShowSplitNormals,edgeMeasureOn,canShowEdgeMeasure,faceAreaOn,canShowFaceArea,edgeAngleOn,canShowEdgeAngle,faceAngleOn,canShowFaceAngle,elementIndexOn,canShowElementIndex,edgeMeasureSpace,faceNormalLength,mirror,busy,objectDeleteOpen,display,grid,xray,operandWire,previewing,objectSelection,()=>!!numericTransform.value],syncViewport,{flush:'post'})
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
  status.value=(kind==='ring'?'è¾¹çŽ¯':'è¾¹å¾ªçŽ¯')+'ï¼š'+result.length+' æ¡è¾¹'+(extend?' Â· å…±é€‰ '+sel.value.length+' æ¡':'')
}
const canSelectLinked=computed(()=>edgeSelectReady.value&&sel.value.length>0||
  (writable.value&&display.value==='edit'&&mode.value!=='e'&&tool.value==='select'&&
   !mesh.value?.objectHidden&&!numericTransform.value&&sel.value.length>0))
function selectLinkedMesh(){
  if(!canSelectLinked.value||insetActive.value||slideVertexActive.value||vp?.hasGrab())return false
  const ids=linkedSelection(mesh.value,mode.value,sel.value)
  if(!ids.length)return false
  sel.value=ids
  status.value='ç›¸è¿žé€‰æ‹©ï¼š'+ids.length+' '+labels[mode.value]+' Â· æœªå†™å…¥å­˜æ¡£'
  return true
}
// Native L/Shift+L are cursor-pick add/subtract, not the Ctrl+L seed route.
// Pure face mode uses Blender's fresh default seam delimiter. X-Ray,
// ambiguous overlapping hits and modifier cages remain outside this subset.
function selectHoveredLinked(e){
  const canvas=host.value?.querySelector('canvas')
  if(!canvas||e.target!==canvas||canvas.ownerDocument?.activeElement!==canvas||e.code!=='KeyL'||
     e.defaultPrevented||e.isComposing||e.keyCode===229||e.repeat||e.ctrlKey||e.metaKey||e.altKey||
     !canTopologyPreview.value||!mesh.value||mesh.value.objectHidden||localTarget.value||
     pointerMenuConflict('linked')||modePieModalPresent()||vp?.hasGrab())return false
  if(!['v','e','f'].includes(mode.value)||mode.value==='f'&&(!Array.isArray(mesh.value.seamEdges)||!mesh.value.faces?.length)||
    xray.value||shading.value!=='SOLID'||mesh.value.modifierInfo?.length||mesh.value.evaluated){
    status.value='æ‚¬åœç›¸è¿žé€‰æ‹©ä»…æ”¯æŒå®žå¿ƒåŽŸç½‘æ ¼ï¼ˆæ— ä¿®æ”¹å™¨ï¼‰ï¼›ç¼ºå¤±é¢ç¼åˆçº¿ã€X-Ray ä¸Žé‡å æ‹¾å–æœªæŽ¥å…¥'
    return true
  }
  const source=mesh.value,seed=vp?.hoveredLinkedElement?.(source,toRaw(source),mode.value)
  if(!Number.isSafeInteger(seed)){
    status.value='è¯·æ‚¬åœä¸€ä¸ªæ˜Žç¡®å¯è§çš„ç‚¹ã€è¾¹æˆ–é¢ï¼›æœªæ”¹å˜é€‰åŒºï¼ˆé‡å æ‹¾å–ä¸æ”¯æŒï¼‰'
    return true
  }
  const result=linkedPickSelection(source,mode.value,seed,sel.value,meshPickHistory.value,e.shiftKey===true)
  if(!result){status.value='å½“å‰å…ƒç´ æ²¡æœ‰å¯éåŽ†çš„å¯è§è¿žé€šåˆ†é‡ï¼›æœªæ”¹å˜é€‰åŒº';return true}
  if(result.selected.length!==sel.value.length||result.selected.some((id,i)=>id!==sel.value[i])){
    sel.value=result.selected
    meshPickHistory.value=result.history
  }
  status.value=(e.shiftKey?'å–æ¶ˆç›¸è¿žé€‰æ‹©ï¼š':'å¢žåŠ ç›¸è¿žé€‰æ‹©ï¼š')+result.component.length+' '+labels[mode.value]+(mode.value==='f'?' Â· é»˜è®¤ç¼åˆçº¿åˆ†éš”':'')+' Â· æœªå†™å…¥å­˜æ¡£'
  return true
}
const canSelectNativeTrait=computed(()=>canInvertMeshSelection.value&&['v','e','f'].includes(mode.value)&&!regionPending.value&&
  !localTarget.value&&!mesh.value?.evaluated&&Array.isArray(mesh.value?.count)&&
  ['vertices','edges','faces'].every((key,i)=>Array.isArray(mesh.value[key])&&mesh.value[key].length===mesh.value.count[i]))
const canSelectNonManifold=computed(()=>canSelectNativeTrait.value&&['v','e'].includes(mode.value))
const canSelectLoose=computed(()=>canSelectNativeTrait.value)
const canSelectInteriorFaces=computed(()=>canSelectNativeTrait.value)
const canSelectNativeBySides=computed(()=>canSelectNativeTrait.value)
function selectNonManifoldEdges(){return selectNativeMeshTrait('NON_MANIFOLD',true)}
function selectLooseGeometry(){return selectNativeMeshTrait('LOOSE',false)}
function selectInteriorFaces(){return selectNativeMeshTrait('INTERIOR_FACES',true)}
function extendLooseGeometry(){return selectNativeMeshTrait('LOOSE',true)}
function selectNativeMeshTrait(kind,extend,parameters={}){
  const loose=kind==='LOOSE',interior=kind==='INTERIOR_FACES',sides=kind==='FACES_BY_SIDES',length=kind==='SIMILAR_EDGE_LENGTH',area=kind==='SIMILAR_FACE_AREA',direction=kind==='SIMILAR_EDGE_DIRECTION',edgeFaces=kind==='SIMILAR_EDGE_FACES',perimeter=kind==='SIMILAR_FACE_PERIMETER',normal=kind==='SIMILAR_FACE_NORMAL',material=kind==='SIMILAR_FACE_MATERIAL',faceSides=kind==='SIMILAR_FACE_SIDES',vertexEdges=kind==='SIMILAR_VERT_EDGES',vertexFaces=kind==='SIMILAR_VERT_FACES',vertexNormal=kind==='SIMILAR_VERT_NORMAL',edgeSeam=kind==='SIMILAR_EDGE_SEAM',edgeSharp=kind==='SIMILAR_EDGE_SHARPNESS',faceSmooth=kind==='SIMILAR_FACE_SMOOTH',coplanar=kind==='SIMILAR_FACE_COPLANAR',edgeAngle=kind==='SIMILAR_EDGE_FACE_ANGLE',edgeCrease=kind==='SIMILAR_EDGE_CREASE',edgeBevel=kind==='SIMILAR_EDGE_BEVEL',vertexCrease=kind==='SIMILAR_VERT_CREASE',vertexGroups=kind==='SIMILAR_VERT_GROUPS',edgeFreestyle=kind==='SIMILAR_EDGE_FREESTYLE',faceFreestyle=kind==='SIMILAR_FACE_FREESTYLE',faceRegions=kind==='SIMILAR_FACE_REGIONS',label=faceRegions?'ç›¸ä¼¼é¢åŒºåŸŸ':faceFreestyle?'ç›¸åŒFreestyleé¢æ ‡è®°':edgeFreestyle?'ç›¸åŒFreestyleè¾¹æ ‡è®°':vertexGroups?'ç›¸åŒæ­£æƒé‡é¡¶ç‚¹ç»„':vertexCrease?'ç›¸ä¼¼ç‚¹æŠ˜ç—•æƒé‡':edgeBevel?'ç›¸ä¼¼å€’è§’æƒé‡':edgeCrease?'ç›¸ä¼¼æŠ˜ç—•æƒé‡':edgeAngle?'ç›¸é‚»é¢å¤¹è§’':coplanar?'ç›¸ä¼¼å…±é¢':faceSmooth?'ç›¸åŒå¹³ç›´/å¹³æ»‘çŠ¶æ€':edgeSharp?'ç›¸åŒé”è¾¹çŠ¶æ€':edgeSeam?'ç›¸åŒæŽ¥ç¼çŠ¶æ€':vertexNormal?'ç›¸ä¼¼ç‚¹æ³•çº¿':vertexFaces?'ç›¸é‚»é¢æ•°é‡':vertexEdges?'ç›¸è¿žè¾¹æ•°é‡':faceSides?'ç›¸ä¼¼å¤šè¾¹å½¢è¾¹æ•°':material?'ç›¸åŒæè´¨ï¼ˆåŽŸç”Ÿ DATA æ§½ï¼‰':normal?'ç›¸ä¼¼æ³•çº¿æ–¹å‘':perimeter?'ç›¸ä¼¼å‘¨é•¿':edgeFaces?'ç›¸é‚»é¢æ•°é‡':direction?'ç›¸ä¼¼è¾¹æ–¹å‘':area?'ç›¸ä¼¼é¢ç§¯':length?'ç›¸ä¼¼è¾¹é•¿':sides?'æŒ‰è¾¹æ•°é€‰é¢':loose?'æ¾æ•£å‡ ä½•':interior?'å†…éƒ¨é¢é€‰æ‹©':'éžæµå½¢é€‰æ‹©'
  if(!(faceRegions?canSelectNativeFaceRegions.value:faceFreestyle?canSelectNativeFaceFreestyle.value:edgeFreestyle?canSelectNativeEdgeFreestyle.value:faceSmooth?canSelectNativeFaceSmooth.value:edgeSharp||edgeSeam||edgeCrease||edgeBevel?canSelectNativeEdgeAttribute.value:vertexNormal?canSelectNativeVertexNormal.value:vertexEdges||vertexFaces||vertexCrease||vertexGroups?canSelectNativeVertexCount.value:faceSides?canSelectNativeFaceSides.value:material?canSelectMaterial.value:edgeFaces?canSelectNativeEdgeFaceCount.value:direction||edgeAngle?canSelectNativeEdgeLength.value:area||perimeter||normal||coplanar?canSelectNativeArea.value:length?canSelectNativeEdgeLength.value:sides?canSelectNativeBySides.value:loose?canSelectLoose.value:interior?canSelectInteriorFaces.value:canSelectNonManifold.value)||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||
     extrudeActive.value||vp?.hasGrab()||vp?.isCircleSelecting()||vp?.isLassoSelecting())return false
  const source=mesh.value,sourceState=state.value,selected=sel.value,historyRef=meshPickHistory.value,
    epoch=regionEpoch,revision=sourceState.revision,object=name.value,activeMode=mode.value
  const count=source.count['vef'.indexOf(activeMode)],hidden=new Set(source.hidden?.[activeMode]||[])
  const validIds=ids=>Array.isArray(ids)&&new Set(ids).size===ids.length&&
    ids.every(i=>Number.isSafeInteger(i)&&i>=0&&i<count&&!hidden.has(i))
  const ids=[...selected],history=[...historyRef]
  if(!validIds(ids)||!validIds(history)||history.some(i=>!ids.includes(i)))return false
  const selection={kind,mode:activeMode,ids,history,...(loose||sides?{extend}:{}),...(sides?{number:parameters.number,type:parameters.type}:{}),...(length||area||direction||perimeter||normal||vertexNormal||coplanar||edgeAngle||edgeCrease||edgeBevel||vertexCrease?{threshold:parameters.threshold,compare:parameters.compare}:edgeFaces||faceSides||vertexEdges||vertexFaces?{compare:parameters.compare}:{})}
  const wantedHistory=extend?history:[]
  const current=()=>regionEpoch===epoch&&state.value===sourceState&&mesh.value===source&&sel.value===selected&&
    meshPickHistory.value===historyRef&&display.value==='edit'&&tool.value==='select'&&name.value===object&&
    mode.value===activeMode&&!localTarget.value&&!vp?.hasGrab()&&!vp?.isCircleSelecting()&&!vp?.isLassoSelecting()
  regionPending.value=true
  void api('/api/select-region',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
    body:JSON.stringify({object,revision,selection})}).then(reply=>{
      if(!current())return
      if(reply?.revision!==revision||reply.object!==object||reply.kind!==kind||reply.mode!==activeMode||reply.extend!==extend||(sides&&(reply.number!==selection.number||reply.type!==selection.type))||((length||area||direction||perimeter||normal||vertexNormal||coplanar||edgeAngle||edgeCrease||edgeBevel||vertexCrease)&&(reply.threshold!==selection.threshold||reply.compare!==selection.compare))||((edgeFaces||faceSides||vertexEdges||vertexFaces)&&reply.compare!==selection.compare)||
        !validIds(reply.ids)||(extend&&ids.some(i=>!reply.ids.includes(i)))||!validIds(reply.history)||
        reply.history.length!==wantedHistory.length||reply.history.some((i,k)=>i!==wantedHistory[k]||!reply.ids.includes(i))){
        err.value=label+'ï¼šæ— æ³•éªŒè¯åŽŸç”Ÿ Blender é€‰åŒºå›žæ‰§';return
      }
      sel.value=reply.ids;meshPickHistory.value=reply.history
      err.value=''
      status.value='åŽŸç”Ÿ'+label+'ï¼š'+(extend?'æ–°å¢ž '+(reply.ids.length-ids.length)+' '+labels[activeMode]+' Â· å…±é€‰ '+reply.ids.length+' '+labels[activeMode]:reply.ids.length+' '+labels[activeMode]+' Â· å·²æ›¿æ¢é€‰åŒº')+' Â· æœªå†™å…¥å­˜æ¡£'
    }).catch(e=>{if(current())err.value=label+'å¤±è´¥ï¼š'+e.message})
      .finally(()=>{regionPending.value=false})
  return true
}

const bySidesDialog=ref(false), sideCount=ref(4), sideCompare=ref('EQUAL'), sideExtend=ref(true), sideIntent=shallowRef(null)
// Face-metric and material similarity remain scoped to face mode.
const canSelectBySides=computed(()=>writable.value&&display.value==='edit'&&mode.value==='f'&&tool.value==='select'&&
  !mesh.value?.objectHidden&&!numericTransform.value)
const sideDraftValid=computed(()=>Number.isSafeInteger(sideCount.value)&&sideCount.value>=3&&sideCount.value<=2147483647&&
  ['LESS','EQUAL','GREATER','NOTEQUAL'].includes(sideCompare.value)&&typeof sideExtend.value==='boolean')
function sameSideIntent(){
  const d=sideIntent.value
  return !!d&&d.state===state.value&&d.mesh===mesh.value&&d.ids===sel.value&&d.history===meshPickHistory.value&&
    d.object===name.value&&d.mode===mode.value&&d.epoch===regionEpoch
}
const sideReady=computed(()=>bySidesDialog.value&&canSelectNativeBySides.value&&sideDraftValid.value&&sameSideIntent())
watch(bySidesDialog,value=>{if(!value)sideIntent.value=null},{flush:'sync'})
function openBySides(){
  if(!canSelectNativeBySides.value||bySidesDialog.value||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||vp?.hasGrab())return false
  sideCount.value=4;sideCompare.value='EQUAL';sideExtend.value=true
  sideIntent.value=Object.freeze({state:state.value,mesh:mesh.value,ids:sel.value,history:meshPickHistory.value,
    object:name.value,mode:mode.value,epoch:regionEpoch})
  bySidesDialog.value=true
  return true
}
function applyBySides(){
  if(!sideReady.value)return false
  const number=sideCount.value,type=sideCompare.value,extend=sideExtend.value
  bySidesDialog.value=false
  return selectNativeMeshTrait('FACES_BY_SIDES',extend,{number,type})
}
const areaDialog=ref(false), areaThreshold=ref(0.01), faceMetric=ref('AREA'),areaCompare=ref('EQUAL'),areaIntent=shallowRef(null)
const metricLabel=computed(()=>faceMetric.value==='VERT_CREASE'?'ç‚¹æŠ˜ç—•æƒé‡':faceMetric.value==='EDGE_BEVEL'?'å€’è§’æƒé‡':faceMetric.value==='EDGE_CREASE'?'æŠ˜ç—•æƒé‡':faceMetric.value==='EDGE_FACE_ANGLE'?'ç›¸é‚»é¢å¤¹è§’':faceMetric.value==='VERT_NORMAL'?'æ³•çº¿æ–¹å‘':faceMetric.value==='VERT_FACES'?'ç›¸é‚»é¢æ•°é‡':faceMetric.value==='VERT_EDGES'?'ç›¸è¿žè¾¹æ•°é‡':faceMetric.value==='SIDES'?'å¤šè¾¹å½¢è¾¹æ•°':faceMetric.value==='COPLANAR'?'å…±é¢':faceMetric.value==='NORMAL'?'æ³•çº¿æ–¹å‘':faceMetric.value==='PERIMETER'?'å‘¨é•¿':'é¢ç§¯')
const angularMetric=computed(()=>['NORMAL','VERT_NORMAL'].includes(faceMetric.value))
const metricUnit=computed(()=>faceMetric.value==='VERT_CREASE'?'ç‚¹æŠ˜ç—•æƒé‡ï¼ˆ0â€“1ï¼‰':faceMetric.value==='EDGE_BEVEL'?'å€’è§’æƒé‡ï¼ˆ0â€“1ï¼‰':faceMetric.value==='EDGE_CREASE'?'æŠ˜ç—•æƒé‡ï¼ˆ0â€“1ï¼‰':faceMetric.value==='EDGE_FACE_ANGLE'?'å¼§åº¦ï¼ˆåŽŸç”Ÿé˜ˆå€¼ 0â€“1ï¼‰':angularMetric.value?'åº¦':faceMetric.value==='COPLANAR'?'åŽŸç”Ÿæ— é‡çº²é˜ˆå€¼ï¼ˆ0â€“1ï¼‰':faceMetric.value==='PERIMETER'?'Blender å•ä½':'Blender å•ä½Â²')
const canSelectArea=computed(()=>canSelectBySides.value&&sel.value.length>0&&Array.isArray(mesh.value?.matrix))
const canSelectNativeArea=computed(()=>canSelectArea.value&&canSelectNativeTrait.value)
const canSelectNativeFaceSides=computed(()=>canSelectBySides.value&&sel.value.length>0&&canSelectNativeTrait.value)
const canSelectNativeVertexCount=computed(()=>mode.value==='v'&&sel.value.length>0&&canSelectNativeTrait.value)
const canSelectNativeVertexNormal=computed(()=>canSelectNativeVertexCount.value&&Array.isArray(mesh.value?.matrix))
const countMetric=computed(()=>['SIDES','VERT_EDGES','VERT_FACES'].includes(faceMetric.value))
const areaDraftValid=computed(()=>['AREA','PERIMETER','NORMAL','COPLANAR','EDGE_FACE_ANGLE','EDGE_CREASE','EDGE_BEVEL','SIDES','VERT_EDGES','VERT_FACES','VERT_NORMAL','VERT_CREASE'].includes(faceMetric.value)&&(countMetric.value||(Number.isFinite(areaThreshold.value)&&
  areaThreshold.value>=0&&areaThreshold.value<=(angularMetric.value?180:1)))&&
  (angularMetric.value||(['COPLANAR','EDGE_FACE_ANGLE'].includes(faceMetric.value)?areaCompare.value==='EQUAL':['EQUAL','GREATER','LESS'].includes(areaCompare.value))))
const areaReady=computed(()=>{
  const d=areaIntent.value
  return areaDialog.value&&(['EDGE_CREASE','EDGE_BEVEL'].includes(faceMetric.value)?canSelectNativeEdgeAttribute.value:faceMetric.value==='EDGE_FACE_ANGLE'?canSelectNativeEdgeLength.value:faceMetric.value==='VERT_NORMAL'?canSelectNativeVertexNormal.value:['VERT_EDGES','VERT_FACES','VERT_CREASE'].includes(faceMetric.value)?canSelectNativeVertexCount.value:faceMetric.value==='SIDES'?canSelectNativeFaceSides.value:canSelectNativeArea.value)&&areaDraftValid.value&&!!d&&
    d.state===state.value&&d.mesh===mesh.value&&d.ids===sel.value&&d.history===meshPickHistory.value&&d.object===name.value&&d.mode===mode.value&&d.epoch===regionEpoch
})
watch(areaDialog,value=>{if(!value)areaIntent.value=null},{flush:'sync'})
function openSimilarFaceMetric(metric){
  if(!['AREA','PERIMETER','NORMAL','COPLANAR','EDGE_FACE_ANGLE','EDGE_CREASE','EDGE_BEVEL','SIDES','VERT_EDGES','VERT_FACES','VERT_NORMAL','VERT_CREASE'].includes(metric)||!(['EDGE_CREASE','EDGE_BEVEL'].includes(metric)?canSelectNativeEdgeAttribute.value:metric==='EDGE_FACE_ANGLE'?canSelectNativeEdgeLength.value:metric==='VERT_NORMAL'?canSelectNativeVertexNormal.value:['VERT_EDGES','VERT_FACES','VERT_CREASE'].includes(metric)?canSelectNativeVertexCount.value:metric==='SIDES'?canSelectNativeFaceSides.value:canSelectNativeArea.value)||areaDialog.value||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||vp?.hasGrab())return false
  faceMetric.value=metric;areaThreshold.value=['NORMAL','VERT_NORMAL'].includes(metric)?1.8:0.01;areaCompare.value='EQUAL'
  areaIntent.value=Object.freeze({state:state.value,mesh:mesh.value,ids:sel.value,history:meshPickHistory.value,object:name.value,mode:mode.value,epoch:regionEpoch})
  areaDialog.value=true;return true
}
function applySimilarArea(){
  if(!areaReady.value)return false
  const normal=angularMetric.value
  const threshold=normal?areaThreshold.value/180:areaThreshold.value,compare=normal||['COPLANAR','EDGE_FACE_ANGLE'].includes(faceMetric.value)?'EQUAL':areaCompare.value,
    kind=faceMetric.value==='VERT_CREASE'?'SIMILAR_VERT_CREASE':faceMetric.value==='EDGE_BEVEL'?'SIMILAR_EDGE_BEVEL':faceMetric.value==='EDGE_CREASE'?'SIMILAR_EDGE_CREASE':faceMetric.value==='EDGE_FACE_ANGLE'?'SIMILAR_EDGE_FACE_ANGLE':faceMetric.value==='COPLANAR'?'SIMILAR_FACE_COPLANAR':faceMetric.value==='VERT_NORMAL'?'SIMILAR_VERT_NORMAL':normal?'SIMILAR_FACE_NORMAL':faceMetric.value==='VERT_FACES'?'SIMILAR_VERT_FACES':faceMetric.value==='VERT_EDGES'?'SIMILAR_VERT_EDGES':faceMetric.value==='SIDES'?'SIMILAR_FACE_SIDES':faceMetric.value==='PERIMETER'?'SIMILAR_FACE_PERIMETER':'SIMILAR_FACE_AREA'
  areaDialog.value=false
  return selectNativeMeshTrait(kind,true,{threshold,compare})
}
const canSelectEdgeLength=computed(()=>edgeSelectReady.value&&sel.value.length>0&&Array.isArray(mesh.value?.matrix))
const canSelectNativeEdgeLength=computed(()=>canSelectEdgeLength.value&&canSelectNativeTrait.value)
const edgeLengthDialog=ref(false), edgeLengthTolerance=ref(0.01),edgeLengthCompare=ref('EQUAL'),edgeLengthIntent=shallowRef(null)
const edgeLengthDraftValid=computed(()=>Number.isFinite(edgeLengthTolerance.value)&&edgeLengthTolerance.value>=0&&edgeLengthTolerance.value<=1&&
  ['EQUAL','GREATER','LESS'].includes(edgeLengthCompare.value))
const edgeLengthReady=computed(()=>{
  const d=edgeLengthIntent.value
  return edgeLengthDialog.value&&canSelectNativeEdgeLength.value&&edgeLengthDraftValid.value&&!!d&&
    d.state===state.value&&d.mesh===mesh.value&&d.ids===sel.value&&d.history===meshPickHistory.value&&d.object===name.value&&d.mode===mode.value&&d.epoch===regionEpoch
})
watch(edgeLengthDialog,value=>{if(!value)edgeLengthIntent.value=null},{flush:'sync'})
function openSimilarEdgeLength(){
  if(!canSelectNativeEdgeLength.value||edgeLengthDialog.value||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||vp?.hasGrab())return false
  edgeLengthTolerance.value=0.01;edgeLengthCompare.value='EQUAL'
  edgeLengthIntent.value=Object.freeze({state:state.value,mesh:mesh.value,ids:sel.value,history:meshPickHistory.value,object:name.value,mode:mode.value,epoch:regionEpoch})
  edgeLengthDialog.value=true;return true
}
function applySimilarEdgeLength(){
  if(!edgeLengthReady.value)return false
  const threshold=edgeLengthTolerance.value,compare=edgeLengthCompare.value
  edgeLengthDialog.value=false
  return selectNativeMeshTrait('SIMILAR_EDGE_LENGTH',true,{threshold,compare})
}
const edgeDirectionDialog=ref(false),edgeDirectionDegrees=ref(1.8),edgeDirectionIntent=shallowRef(null)
const edgeDirectionDraftValid=computed(()=>Number.isFinite(edgeDirectionDegrees.value)&&edgeDirectionDegrees.value>=0&&edgeDirectionDegrees.value<=90)
const edgeDirectionReady=computed(()=>{
  const d=edgeDirectionIntent.value
  return edgeDirectionDialog.value&&canSelectNativeEdgeLength.value&&edgeDirectionDraftValid.value&&!!d&&
    d.state===state.value&&d.mesh===mesh.value&&d.ids===sel.value&&d.history===meshPickHistory.value&&d.object===name.value&&d.mode===mode.value&&d.epoch===regionEpoch
})
watch(edgeDirectionDialog,value=>{if(!value)edgeDirectionIntent.value=null},{flush:'sync'})
function openSimilarEdgeDirection(){
  if(!canSelectNativeEdgeLength.value||edgeDirectionDialog.value||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||vp?.hasGrab())return false
  edgeDirectionDegrees.value=1.8
  edgeDirectionIntent.value=Object.freeze({state:state.value,mesh:mesh.value,ids:sel.value,history:meshPickHistory.value,object:name.value,mode:mode.value,epoch:regionEpoch})
  edgeDirectionDialog.value=true;return true
}
function applySimilarEdgeDirection(){
  if(!edgeDirectionReady.value)return false
  // Native RNA threshold is a fraction of pi; the UI uses degrees.
  const threshold=edgeDirectionDegrees.value/180
  edgeDirectionDialog.value=false
  return selectNativeMeshTrait('SIMILAR_EDGE_DIRECTION',true,{threshold,compare:'EQUAL'})
}
const canSelectNativeEdgeFaceCount=computed(()=>edgeSelectReady.value&&sel.value.length>0&&canSelectNativeTrait.value)
const edgeFaceCountDialog=ref(false),edgeFaceCountCompare=ref('EQUAL'),edgeFaceCountIntent=shallowRef(null)
const edgeFaceCountDraftValid=computed(()=>['EQUAL','GREATER','LESS'].includes(edgeFaceCountCompare.value))
const edgeFaceCountReady=computed(()=>{
  const d=edgeFaceCountIntent.value
  return edgeFaceCountDialog.value&&canSelectNativeEdgeFaceCount.value&&edgeFaceCountDraftValid.value&&!!d&&
    d.state===state.value&&d.mesh===mesh.value&&d.ids===sel.value&&d.history===meshPickHistory.value&&d.object===name.value&&d.mode===mode.value&&d.epoch===regionEpoch
})
watch(edgeFaceCountDialog,value=>{if(!value)edgeFaceCountIntent.value=null},{flush:'sync'})
function openSimilarEdgeFaceCount(){
  if(!canSelectNativeEdgeFaceCount.value||edgeFaceCountDialog.value||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||vp?.hasGrab())return false
  edgeFaceCountCompare.value='EQUAL'
  edgeFaceCountIntent.value=Object.freeze({state:state.value,mesh:mesh.value,ids:sel.value,history:meshPickHistory.value,object:name.value,mode:mode.value,epoch:regionEpoch})
  edgeFaceCountDialog.value=true;return true
}
function applySimilarEdgeFaceCount(){
  if(!edgeFaceCountReady.value)return false
  const compare=edgeFaceCountCompare.value
  edgeFaceCountDialog.value=false
  return selectNativeMeshTrait('SIMILAR_EDGE_FACES',true,{compare})
}
const canSelectNativeEdgeAttribute=computed(()=>edgeSelectReady.value&&sel.value.length>0&&canSelectNativeTrait.value)
const canSelectNativeEdgeFreestyle=computed(()=>canSelectNativeEdgeAttribute.value&&state.value?.nativeFreestyleEdgeAvailable===true)
function selectSimilarEdgeFreestyle(){return selectNativeMeshTrait('SIMILAR_EDGE_FREESTYLE',true)}
function selectSimilarVertexGroups(){return selectNativeMeshTrait('SIMILAR_VERT_GROUPS',true)}
function selectSimilarEdgeSeam(){return selectNativeMeshTrait('SIMILAR_EDGE_SEAM',true)}
function selectSimilarEdgeSharpness(){return selectNativeMeshTrait('SIMILAR_EDGE_SHARPNESS',true)}
const canSelectNativeFaceSmooth=computed(()=>canSelectBySides.value&&sel.value.length>0&&canSelectNativeTrait.value)
const canSelectNativeFaceFreestyle=computed(()=>canSelectNativeFaceSmooth.value&&state.value?.nativeFreestyleFaceAvailable===true)
const canSelectNativeFaceRegions=computed(()=>canSelectNativeFaceSmooth.value&&sel.value.length>=2)
function selectSimilarFaceRegions(){return selectNativeMeshTrait('SIMILAR_FACE_REGIONS',true)}
function selectSimilarFaceFreestyle(){return selectNativeMeshTrait('SIMILAR_FACE_FREESTYLE',true)}
function selectSimilarFaceSmooth(){return selectNativeMeshTrait('SIMILAR_FACE_SMOOTH',true)}
const canSelectMaterial=computed(()=>canSelectBySides.value&&sel.value.length>0&&canSelectNativeTrait.value)
function selectBySimilarMaterial(){
  // Blender 4.3.2 matches the actual Mesh DATA material slots.
  return selectNativeMeshTrait('SIMILAR_FACE_MATERIAL',true)
}
const canSelectBoundary=computed(()=>edgeSelectReady.value&&sel.value.length>0)
function selectBoundaryLoops(){
  if(!canSelectBoundary.value||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||vp?.hasGrab())return false
  const edges=expandBoundaryLoops(mesh.value,sel.value)
  if(!edges?.length){
    status.value='é€‰åŒºå«éžè¾¹ç•Œã€æ–­å¼€æˆ–éšè—çš„è¾¹ Â· åŽŸé€‰æ‹©æ²¡æœ‰æ”¹å˜'
    return false
  }
  sel.value=edges
  status.value='é—­åˆè¾¹ç•ŒçŽ¯ï¼š'+edges.length+' æ¡è¾¹ Â· æœªå†™å…¥å­˜æ¡£'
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
  status.value='é¢é€‰åŒºè½¬è¾¹ç•Œè¾¹ï¼š'+boundary.length+' æ¡è¾¹ Â· æœªå†™å…¥å­˜æ¡£'
  return true
}
const canSelectLoopRegion=computed(()=>canInvertMeshSelection.value&&mode.value==='e'&&sel.value.length>0&&
  !regionPending.value&&!insetActive.value&&!slideVertexActive.value&&!duplicateElementsActive.value)
function selectLoopRegion(larger=false){
  if(!canSelectLoopRegion.value||vp?.hasGrab())return false
  const edges=loopRegion(mesh.value,sel.value,larger)
  sel.value=edges
  err.value=''
  status.value=(larger?'è¾¹ç•ŒçŽ¯é€‰æ‹©è¾ƒå¤§åŒºåŸŸ':'è¾¹ç•ŒçŽ¯é€‰å†…éƒ¨åŒºåŸŸ')+'ï¼š'+edges.length+' æ¡è¾¹ Â· æœªå†™å…¥å­˜æ¡£'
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
  status.value='åé€‰ï¼š'+ids.length+' '+labels[mode.value]+' Â· æœªå†™å…¥å­˜æ¡£'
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
  const label=kind==='SHARP'?'é€‰æ‹©é”è¾¹ï¼ˆ'+angle+'Â°ï¼‰':kind==='MORE'?'æ‰©å¤§é€‰åŒº':kind==='MIRROR'?'é€‰æ‹©é•œåƒå…ƒç´ ï¼ˆå±€éƒ¨ '+mirror.axes.join('/')+(mirror.extend?' Â· ä¿ç•™åŽŸé€‰':'')+'ï¼‰':'ç¼©å°é€‰åŒº'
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
    status.value=label+'ï¼š'+result.ids.length+' '+labels[activeMode]+' Â· æœªå†™å…¥å­˜æ¡£'
  }).catch(e=>{if(epoch===regionEpoch)err.value=label+'å¤±è´¥ï¼š'+e.message})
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
function cameraSelectionTarget(){
  if(!canInvertObjectSelection.value||objectDeleteOpen.value||duplicatePlacement.value||vp?.hasGrab())return null
  return activeCameraTarget(state.value,referenceSpace.value)
}
function chooseActiveCamera(){
  const target=cameraSelectionTarget()
  if(!target)return false
  const selection=selectActiveCamera(objectSelection.value,state.value,referenceSpace.value)
  if(!selection)return false
  void applyObjectSelection(selection)
  status.value='é€‰æ‹©æ´»åŠ¨ç›¸æœº Â· '+(target.source==='LOCAL'?'å±€éƒ¨ç›¸æœº':'åœºæ™¯ç›¸æœº')+' '+target.name+' Â· æœªå†™å…¥å­˜æ¡£'
  return true
}
const objectMirrorPending=ref(false)
function objectMirrorScopeAvailable(){
  return canInvertObjectSelection.value&&!objectDeleteOpen.value&&!duplicatePlacement.value&&!vp?.hasGrab()&&
    objectMirrorAvailable(objectSelection.value,state.value?.objects)
}
function canSelectObjectMirror(){return !objectMirrorPending.value&&objectMirrorScopeAvailable()}
async function chooseObjectMirror(extend=false){
  if(!canSelectObjectMirror())return false
  const scope={state:state.value,selection:objectSelection.value,host:host.value,workspace:workspace.value}
  const draft={revision:scope.state.revision,selected:[...scope.selection.selected],extend}
  objectMirrorPending.value=true
  try{
    const result=await api('/api/select-object-mirror',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(draft)})
    if(scope.state!==state.value||scope.selection!==objectSelection.value||scope.host!==host.value||
       scope.workspace!==workspace.value||!objectMirrorScopeAvailable())return false
    const selection=applyObjectMirrorQuery(scope.selection,scope.state.objects,draft,result)
    if(!selection){status.value='å½“å‰å¿«ç…§ä¸ŽåŽŸç”Ÿé•œåƒåç§°èŒƒå›´ä¸åŒï¼Œé€‰åŒºæœªæ”¹å˜';return false}
    await applyObjectSelection(selection)
    if(objectSelection.value===selection)
      status.value=(extend?'æ‰©å±•é•œåƒåç§°é€‰æ‹©':'é•œåƒåç§°é€‰æ‹©')+'ï¼šåŒ¹é… '+result.steps.filter(step=>step.target!==null).length+
        ' ä¸ªå¯¹è±¡ Â· å·²é€‰ '+selection.selected.length+' ä¸ªå¯¹è±¡ Â· æœªå†™å…¥å­˜æ¡£'
    return true
  }catch(error){
    if(scope.state===state.value&&scope.selection===objectSelection.value)status.value=error.message
    return false
  }finally{objectMirrorPending.value=false}
}
function canSelectObjectType(kind){
  return canInvertObjectSelection.value&&objectSelectTypeSupported(kind)&&
    !objectDeleteOpen.value&&!duplicatePlacement.value&&!vp?.hasGrab()
}
function selectObjectType(kind,extend=false){
  if(!canSelectObjectType(kind))return false
  const selection=selectObjectsByType(objectSelection.value,state.value?.objects,kind,extend)
  if(!selection)return false
  void applyObjectSelection(selection)
  status.value=(extend?'æŒ‰ç±»åž‹æ‰©å±•é€‰åŒºï¼š':'æŒ‰ç±»åž‹å…¨é€‰ï¼š')+objectSelectTypeRows.find(item=>item?.[0]===kind)[1]+
    ' Â· å·²é€‰ '+selection.selected.length+' ä¸ªå¯¹è±¡ Â· æœªå†™å…¥å­˜æ¡£'
  return true
}
const objectPatternOpen=ref(false),objectPatternText=ref('*'),objectPatternCase=ref(false),objectPatternExtend=ref(true)
const objectPatternScope=shallowRef(null),objectPatternPending=ref(false),objectPatternError=ref('')
function canSelectObjectPattern(){
  return canInvertObjectSelection.value&&!objectDeleteOpen.value&&!duplicatePlacement.value&&!vp?.hasGrab()
}
function patternScopeCurrent(scope){
  return !!scope&&scope.state===state.value&&scope.selection===objectSelection.value&&
    scope.host===host.value&&scope.workspace===workspace.value&&canSelectObjectPattern()
}
function openObjectPattern(){
  if(!canSelectObjectPattern())return false
  objectPatternText.value='*';objectPatternCase.value=false;objectPatternExtend.value=true
  objectPatternError.value='';objectPatternPending.value=false
  objectPatternScope.value={state:state.value,selection:objectSelection.value,host:host.value,workspace:workspace.value}
  objectPatternOpen.value=true
  return true
}
watch([objectPatternOpen],([open])=>{
  if(!open){objectPatternScope.value=null;objectPatternPending.value=false}
},{flush:'sync'})
const objectPatternValid=computed(()=>patternScopeCurrent(objectPatternScope.value)&&validObjectPattern(objectPatternText.value))
async function selectObjectPattern(){
  if(!objectPatternOpen.value||!objectPatternValid.value||objectPatternPending.value)return
  const scope=objectPatternScope.value
  const draft={revision:scope.state.revision,pattern:objectPatternText.value,caseSensitive:objectPatternCase.value,extend:objectPatternExtend.value}
  objectPatternPending.value=true;objectPatternError.value=''
  try{
    const result=await api('/api/select-pattern',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(draft)})
    if(objectPatternScope.value!==scope||!objectPatternOpen.value)return
    if(!patternScopeCurrent(scope)){objectPatternError.value='é¡¹ç›®æˆ–é€‰åŒºå·²æ”¹å˜ï¼Œè¯·å…³é—­åŽé‡æ–°æ‰“å¼€';return}
    const selection=applyPatternQuery(scope.selection,scope.state.objects,draft,result)
    if(!selection){objectPatternError.value='å½“å‰å¿«ç…§ä¸ŽåŽŸç”ŸåŒ¹é…èŒƒå›´ä¸åŒï¼Œé€‰åŒºæœªæ”¹å˜';return}
    objectPatternOpen.value=false
    void applyObjectSelection(selection)
    status.value='æŒ‰æ¨¡å¼é€‰æ‹©ï¼šåŒ¹é… '+result.matches.length+' ä¸ªå¯¹è±¡ Â· å·²é€‰ '+selection.selected.length+' ä¸ªå¯¹è±¡ Â· æœªå†™å…¥å­˜æ¡£'
  }catch(error){
    if(objectPatternScope.value===scope)objectPatternError.value=error.message
  }finally{
    if(objectPatternScope.value===scope)objectPatternPending.value=false
  }
}
const objectGroupedPending=ref(false),collectionChoiceOpen=ref(false),collectionChoiceScope=shallowRef(null)
function collectionScopeCurrent(scope){
  return !!scope&&scope.state===state.value&&scope.selection===objectSelection.value&&scope.host===host.value&&
    scope.workspace===workspace.value&&groupedScopeAvailable('COLLECTION')
}
watch(collectionChoiceOpen,open=>{
  if(open)return
  if(collectionChoiceScope.value){
    status.value=collectionChoiceScope.value.extend?'å·²å–æ¶ˆé›†åˆé€‰æ‹©ï¼Œä¿ç•™åŽŸé€‰åŒº Â· æœªå†™å…¥å­˜æ¡£':
      'å·²å–æ¶ˆé›†åˆé€‰æ‹©ï¼Œå¯è§é€‰åŒºå·²æŒ‰åŽŸç”Ÿæ›¿æ¢è§„åˆ™æ¸…ç©º Â· æœªå†™å…¥å­˜æ¡£'
    collectionChoiceScope.value=null
  }
},{flush:'sync'})
const collectionChoiceValid=computed(()=>collectionScopeCurrent(collectionChoiceScope.value))
function chooseGroupedCollection(id){
  const scope=collectionChoiceScope.value
  if(!collectionChoiceOpen.value||!collectionScopeCurrent(scope))return false
  const choice=scope.choices.find(item=>item.id===id)
  if(!choice?.selection)return false
  collectionChoiceScope.value=null;collectionChoiceOpen.value=false
  void applyObjectSelection(choice.selection)
  status.value='æˆç»„é€‰æ‹© Â· é›†åˆ '+choice.name+'ï¼šåŒ¹é… '+choice.count+' ä¸ªå¯¹è±¡ Â· å·²é€‰ '+choice.selection.selected.length+' ä¸ªå¯¹è±¡ Â· æœªå†™å…¥å­˜æ¡£'
  return true
}
async function applyGroupedCollection(scope,draft,result){
  const plan=groupedCollectionPlan(scope.selection,scope.state.objects,draft,result)
  if(!plan){status.value='å½“å‰å¿«ç…§ä¸ŽåŽŸç”Ÿé›†åˆèŒƒå›´ä¸åŒï¼Œé€‰åŒºæœªæ”¹å˜';return false}
  const {base,choices}=plan
  if(!choices.length){
    await applyObjectSelection(base)
    status.value=(draft.extend?'æ´»åŠ¨å¯¹è±¡ä¸å±žäºŽæ™®é€šé›†åˆï¼Œä¿ç•™åŽŸé€‰åŒº':'æ´»åŠ¨å¯¹è±¡ä¸å±žäºŽæ™®é€šé›†åˆï¼Œæ¸…ç©ºå¯è§é€‰åŒº')+' Â· æœªå†™å…¥å­˜æ¡£'
    return true
  }
  if(!choices.some(choice=>choice.selection)){
    status.value='é›†åˆåŒ¹é…åˆ°ç½‘é¡µå°šä¸æ”¯æŒé€‰æ‹©çš„å¯¹è±¡ç±»åž‹ï¼Œé€‰åŒºæœªæ”¹å˜';return false
  }
  if(choices.length===1){
    const choice=choices[0]
    await applyObjectSelection(choice.selection)
    if(objectSelection.value===choice.selection)
      status.value='æˆç»„é€‰æ‹© Â· é›†åˆ '+choice.name+'ï¼šåŒ¹é… '+choice.count+' ä¸ªå¯¹è±¡ Â· å·²é€‰ '+choice.selection.selected.length+' ä¸ªå¯¹è±¡ Â· æœªå†™å…¥å­˜æ¡£'
    return true
  }
  // Native default replacement clears the visible selection before the
  // collection popup. The follow-on collection operation adds its members.
  if(!draft.extend)await applyObjectSelection(base)
  if(scope.state!==state.value||scope.host!==host.value||scope.workspace!==workspace.value||
     objectSelection.value!==(draft.extend?scope.selection:base)||!groupedScopeAvailable('COLLECTION'))return false
  collectionChoiceScope.value={...scope,selection:objectSelection.value,choices,extend:draft.extend}
  collectionChoiceOpen.value=true
  return true
}

function groupedScopeAvailable(kind){
  return groupedTypeSupported(kind)&&canInvertObjectSelection.value&&!objectDeleteOpen.value&&
    !duplicatePlacement.value&&!vp?.hasGrab()&&
    state.value?.objects?.some(o=>o.name===objectSelection.value.active&&isVisibleSupportedObject(o))
}
function canSelectObjectGrouped(kind){return !objectGroupedPending.value&&!collectionChoiceOpen.value&&groupedScopeAvailable(kind)}
async function selectObjectGrouped(kind,extend=false){
  if(!canSelectObjectGrouped(kind))return false
  const scope={state:state.value,selection:objectSelection.value,host:host.value,workspace:workspace.value}
  const draft={revision:scope.state.revision,seed:scope.selection.active,type:kind,extend}
  objectGroupedPending.value=true
  try{
    const result=await api('/api/select-grouped',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(draft)})
    if(scope.state!==state.value||scope.selection!==objectSelection.value||scope.host!==host.value||
       scope.workspace!==workspace.value||!groupedScopeAvailable(kind))return false
    if(kind==='COLLECTION')return await applyGroupedCollection(scope,draft,result)
    const selection=applyGroupedQuery(scope.selection,scope.state.objects,draft,result)
    if(!selection){status.value='å½“å‰å¿«ç…§ä¸ŽåŽŸç”Ÿå±‚çº§èŒƒå›´ä¸åŒï¼Œé€‰åŒºæœªæ”¹å˜';return false}
    await applyObjectSelection(selection)
    if(objectSelection.value===selection)
      status.value='æˆç»„é€‰æ‹© Â· '+groupedRows.find(row=>row[0]===kind)[1]+'ï¼šåŒ¹é… '+result.matches.length+
        ' ä¸ªå¯¹è±¡ Â· å·²é€‰ '+selection.selected.length+' ä¸ªå¯¹è±¡ Â· æœªå†™å…¥å­˜æ¡£'
    return true
  }catch(error){
    if(scope.state===state.value&&scope.selection===objectSelection.value)status.value=error.message
    return false
  }finally{objectGroupedPending.value=false}
}
function canSelectLinkedData(){
  return canInvertObjectSelection.value&&!objectDeleteOpen.value&&!duplicatePlacement.value&&!vp?.hasGrab()&&
    !!selectLinkedMeshData(objectSelection.value,state.value?.objects,true)
}
function selectObjectLinkedData(extend=false){
  if(!canSelectLinkedData())return false
  // Only compare identity groups belonging to the current snapshot.
  const current=objectSelection.value
  const result=selectLinkedMeshData(current,state.value?.objects,extend)
  if(!result)return false
  if(extend&&result.selected.length===current.selected.length&&result.selected.every((n,i)=>n===current.selected[i])){
    status.value='ç›¸è¿žé€‰æ‹©ï¼šæ²¡æœ‰æ–°å¢žçš„å…±äº«ç½‘æ ¼æ•°æ®å¯¹è±¡ Â· æœªå†™å…¥å­˜æ¡£'
    return true
  }
  void applyObjectSelection(result)
  status.value=(extend?'ç›¸è¿žé€‰æ‹© Â· æ‰©å±•ç½‘æ ¼æ•°æ®':'ç›¸è¿žé€‰æ‹© Â· ç½‘æ ¼æ•°æ®')+' Â· å·²é€‰ '+result.selected.length+' ä¸ªå¯¹è±¡ Â· æœªå†™å…¥å­˜æ¡£'
  return true
}
function canSelectLinkedMaterial(){
  return canInvertObjectSelection.value&&!objectDeleteOpen.value&&!duplicatePlacement.value&&!vp?.hasGrab()&&
    !!selectLinkedMaterial(objectSelection.value,state.value?.objects,true)
}
function selectObjectLinkedMaterial(extend=false){
  if(!canSelectLinkedMaterial())return false
  const current=objectSelection.value
  const result=selectLinkedMaterial(current,state.value?.objects,extend)
  if(!result)return false
  const {selection,emptySeed}=result
  if(emptySeed){
    // Native OBDATA/MATERIAL exec pre-deselects for replacement before it
    // discovers a null material and returns CANCELLED.
    if(!extend)void applyObjectSelection(selection)
    status.value=(extend?'æ´»åŠ¨å¯¹è±¡æ— æè´¨ï¼Œä¿ç•™åŽŸé€‰åŒº':'æ´»åŠ¨å¯¹è±¡æ— æè´¨ï¼Œæ¸…ç©ºå¯è§é€‰åŒº')+' Â· æœªå†™å…¥å­˜æ¡£'
    return true
  }
  if(extend&&selection.selected.length===current.selected.length&&selection.selected.every((n,i)=>n===current.selected[i])){
    status.value='ç›¸è¿žé€‰æ‹©ï¼šæ²¡æœ‰æ–°å¢žçš„å…±äº«æè´¨å¯¹è±¡ Â· æœªå†™å…¥å­˜æ¡£'
    return true
  }
  void applyObjectSelection(selection)
  status.value=(extend?'ç›¸è¿žé€‰æ‹© Â· æ‰©å±•æè´¨':'ç›¸è¿žé€‰æ‹© Â· æ´»åŠ¨æè´¨')+' Â· å·²é€‰ '+selection.selected.length+' ä¸ªå¯¹è±¡ Â· æœªå†™å…¥å­˜æ¡£'
  return true
}
function deselectAll(){
  if(display.value==='object')return selectObjects(false)
  if(!canInvertMeshSelection.value||insetActive.value||slideVertexActive.value||duplicateElementsActive.value||vp?.hasGrab())return false
  sel.value=[]
  status.value='å·²æ¸…ç©ºç½‘æ ¼é€‰æ‹© Â· æœªå†™å…¥å­˜æ¡£'
  return true
}
async function api(path,options){
  const r=await fetch(path,{cache:'no-store',signal:AbortSignal.timeout(32000),...options})
  const result=await r.json()
  if(!r.ok)throw Object.assign(new Error(result.error||'è¿žæŽ¥å¤±è´¥'),{code:r.status})
  return result
}
const uvOpen=ref(false),uvMap=ref(null),uvGeometry=shallowRef(null),uvLoading=ref(false),uvError=ref(null)
let uvViewIntent=0,normalUvOpenBeforeWorkspace=false
const uvVisible=computed(()=>uvOpen.value&&!previewing.value&&!inCamera.value&&!localTarget.value)
const uvPanelVisible=computed(()=>workspace.value==='uv'||uvVisible.value)
const canOpenUv=computed(()=>online.value&&objectPicked.value&&!!mesh.value&&!busy.value&&!previewing.value&&
  !inCamera.value&&!localTarget.value&&!numericTransform.value&&tool.value==='select')
const uvInfo=computed(()=>objectPicked.value&&mesh.value?.uvInfo?
  mesh.value.uvInfo:{maps:[],active:null,block:'è¯·é€‰æ‹©ä¸€ä¸ªç½‘æ ¼å¯¹è±¡'})
const uvRoleInfo=computed(()=>({render:uvInfo.value.maps.includes(mesh.value?.uvRoleInfo?.render)?mesh.value.uvRoleInfo.render:null,clone:uvInfo.value.maps.includes(mesh.value?.uvRoleInfo?.clone)?mesh.value.uvRoleInfo.clone:null}))
const uvScope=computed(()=>JSON.stringify([vertexGroupDocumentEpoch.value,name.value]))
let lastUvScope='',uvRequest=0
const uvViewKey=computed(()=>JSON.stringify([workspace.value==='uv'?'uv':'normal',uvScope.value,uvMap.value]))
const uvSelectedFaces=computed(()=>visibleFaceHighlight({display:display.value,mode:mode.value,
  ids:sel.value,faces:mesh.value?.faces,hiddenIds:mesh.value?.hidden?.f??[]}))
function openUv(){
  if(!canOpenUv.value||vp?.hasGrab())return false
  if(!uvOpen.value){uvViewIntent++;uvOpen.value=true}
  return true
}
function closeUv(){
  if(workspace.value==='uv')return false
  if(uvOpen.value){uvViewIntent++;uvOpen.value=false}
  nextTick(()=>host.value?.querySelector('canvas')?.focus({preventScroll:true}))
}
function toggleUv(){if(workspace.value==='uv')return false;if(uvOpen.value){closeUv();return true}return openUv()}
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
        object:name.value,uvMap:uvMap.value,request:uvRequest},result))throw Error('UV å“åº”ç‰ˆæœ¬ä¸åŒ¹é…')
    const geometry=readUvGeometry(result,mesh.value?.faces,mesh.value?.hidden?.f??null,mesh.value?.count?.[2])
    if(!geometry)throw Error('UV æ•°æ®ä¸ŽåŽŸå§‹ç½‘æ ¼ä¸åŒ¹é…')
    uvGeometry.value=geometry
  }catch(e){if(!ctrl.signal.aborted&&request===uvRequest&&key===uvRequestKey.value)uvError.value=e.message}
  finally{if(request===uvRequest)uvLoading.value=false}
},{flush:'pre'})
watch([propTab,name,operand,()=>state.value?.revision],([tab,target,cutter,revision],_,onCleanup)=>{
  boolInspect.value=null;boolInspectState.value=''
  if(tab!=='mods'||!target||!cutter)return
  boolInspectState.value='æ­£åœ¨æ£€æŸ¥åŽŸå§‹ç½‘æ ¼â€¦'
  const ctrl=new AbortController()
  const timer=setTimeout(async()=>{
    try{
      const result=await api('/api/boolean-diagnostics?object='+encodeURIComponent(target)+'&operand='+encodeURIComponent(cutter),
        {signal:AbortSignal.any([ctrl.signal,AbortSignal.timeout(5000)])})
      if(ctrl.signal.aborted)return
      if(result.revision===revision){boolInspect.value=result;boolInspectState.value=''}
      else boolInspectState.value='å­˜æ¡£ç‰ˆæœ¬å·²å˜åŒ–ï¼Œè¯·é‡æ–°è¯»å–åŽæ£€æŸ¥'
    }catch(e){if(!ctrl.signal.aborted)boolInspectState.value='æ£€æŸ¥å¤±è´¥ï¼š'+e.message}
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
    vp?.setMesh(result.mesh,false,result.context||[])
    if(inCamera.value&&!vp?.showSceneCamera(frameCamera.value))leaveSceneCamera()
    status.value='Blender å¸§é¢„è§ˆ Â· åªè¯»'
  }else{
    pendingFrame.value=null
    status.value=error.message
  }
})
function previewFrame(frame){
  if(localTarget.value){status.value='å…ˆé€€å‡ºå±€éƒ¨è§†å›¾ï¼Œå†é¢„è§ˆå¸§';return}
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
    syncViewport();vp?.setMesh(state.value.mesh,false,state.value.context||[])
    if(inCamera.value&&!vp?.showSceneCamera(frameCamera.value))leaveSceneCamera()
    status.value='å·²è¿”å›žå­˜æ¡£å¸§'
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
  sel.value=[];syncViewport();vp?.setMesh(value.mesh,fit,value.context||[])
  sel.value=selected;syncViewport();online.value=true
  // The transform request contains every channel, including locked axes.
  // Keep Blender's actual values in the shared Properties/N-panel draft;
  // rounding here would turn untouched channels into unintended edits.
  pos.value=(value.mesh?.position||[0,0,0]).slice()
  rot.value=value.mesh?.rotation?.slice()||null
  scale.value=(value.mesh?.scale||[1,1,1]).slice()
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
  auth=result.token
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
    ?'å·²é€‰ '+selected.selected.length+' ä¸ªå¯¹è±¡ Â· æ´»è·ƒ '+selected.active+(activeUnselected.value?'ï¼ˆæœªé€‰ä¸­ï¼‰':'')
    :'å·²å–æ¶ˆå¯¹è±¡é€‰æ‹©'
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
  if(!/\.blend$/i.test(file.name)||file.size>64*1024*1024){err.value='è¯·é€‰æ‹©ä¸è¶…è¿‡ 64 MiB çš„ .blend æ–‡ä»¶';return}
  exitLocalView()
  busy.value=true;err.value='';status.value='Blender æ­£åœ¨æ‰“å¼€æ–‡ä»¶â€¦'
  try{
    const {importDiagnostics,...r}=await api('/api/import',{method:'POST',headers:{'Content-Type':'application/octet-stream',
      'X-Modeler-Token':auth,'X-Modeler-Revision':String(state.value.revision)},body:file})
    workspacePanelState.clear();workspaceViewportState.clear();normalUvOpenBeforeWorkspace=false;query.value='';propTab.value=defaultPropertyTab(workspace.value)
    viewportRegionOverrides.value={};pivotOverride.value=null;quickBoolDisplay.value=null;cutterRoute.value=null;vertexGroupDocumentEpoch.value++;accept(r,true);status.value='å·²æ‰“å¼€ä¸ºå·¥ä½œå‰¯æœ¬ Â· '+file.name;restoreNative();dock.value?.resetDocument()
    importNotice.value=importImageWarning(importDiagnostics)
  }catch(e){err.value=e.message;status.value='æ‰“å¼€å¤±è´¥';if(e.code===409)try{await refresh()}catch{}}
  finally{busy.value=false}
}
const materialPending=ref(null)
function materialSlotLiveState(){
  return {info:objectPicked.value?mesh.value?.materialSlotInfo:null,activateBlock:mesh.value?.materialSlotActivateBlock,
    object:name.value,epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,display:display.value,domain:mode.value,
    editEnabled:writable.value,
    interactionBlocked:insetActive.value||extrudeActive.value||slideVertexActive.value||duplicateElementsActive.value||weldDialog.value||deleteDialog.value||regionPending.value||meshContextOpen.value||opSearchOpen.value,
    enabled:objectPicked.value&&!modelLocked.value&&online.value&&!busy.value&&!previewing.value&&!inCamera.value&&!localTarget.value&&!numericTransform.value&&!duplicatePlacement.value&&!vp?.hasGrab()&&tool.value==='select'&&materialPending.value===null,
    disabledReason:'å½“å‰çŠ¶æ€ä¸å¯è®¾ç½®æ´»åŠ¨æè´¨æ§½'}
}
const materialActivation=computed(()=>materialSlotActivationEligibility(materialSlotLiveState(),readMaterialSlots))
const baseColorTextureScope=computed(()=>{
  if(quadActive.value||wirePreviewOwner.value||state.value?.baseColorTextureEnabled!==true||!online.value||!objectPicked.value||mesh.value?.name!==name.value||
     previewing.value||inCamera.value||localTarget.value||!Number.isSafeInteger(state.value.revision))return null
  const native=mesh.value.materialSlotInfo,index=native?.activeIndex??null,fromCount=native?.slots?.length??0
  const material=index!==null?native?.slots?.[index]?.material?.name??null:null
  const object=name.value,revision=state.value.revision
  const id=JSON.stringify([vertexGroupDocumentEpoch.value,revision,object,index,fromCount,material,workspace.value,display.value,tool.value])
  return {id,object,revision,index,fromCount,material,canWrite:display.value==='object'&&!busy.value&&!numericTransform.value&&
    tool.value==='select'&&!mesh.value?.objectHidden&&!modePieModalPresent(false,'base-color-texture',true)}
})
async function loadBaseColorTexture(scope,signal){
  if(scope.id!==baseColorTextureScope.value?.id)throw Error('æè´¨å›¾åƒè¯»å–èŒƒå›´å·²å˜åŒ–')
  const q=new URLSearchParams({object:scope.object,revision:String(scope.revision)})
  return api('/api/base-color-texture?'+q,{headers:{'X-Modeler-Token':auth},signal:AbortSignal.any([signal,AbortSignal.timeout(32000)])})
}
async function loadBaseColorTextureContent(scope,signal){
  if(scope.id!==baseColorTextureScope.value?.id)throw Error('æè´¨å›¾åƒè¯»å–èŒƒå›´å·²å˜åŒ–')
  const q=new URLSearchParams({object:scope.object,revision:String(scope.revision),index:String(scope.index),fromCount:String(scope.fromCount),material:scope.material})
  return api('/api/base-color-texture-content?'+q,{headers:{'X-Modeler-Token':auth},signal:AbortSignal.any([signal,AbortSignal.timeout(32000)])})
}
async function commitBaseColorTexture(scope,descriptor){
  const live=baseColorTextureScope.value
  if(!live?.canWrite||live.id!==scope.id||!scope.material||!Number.isSafeInteger(scope.index)||vp?.hasGrab())return false
  let uploadId=null
  busy.value=true;err.value='';status.value='æ­£åœ¨éªŒè¯æœ¬åœ°å›¾åƒå’ŒåŽŸç”Ÿæ´»åŠ¨æ§½â€¦'
  try{
    const q=new URLSearchParams({object:scope.object,revision:String(scope.revision),index:String(scope.index),fromCount:String(scope.fromCount),material:scope.material,filename:descriptor.name})
    const stage=await api('/api/base-color-texture/upload?'+q,{method:'POST',headers:{'Content-Type':'application/octet-stream','X-Modeler-Token':auth},body:descriptor.file})
    if(typeof stage?.uploadId==='string'&&/^[0-9a-f]{48}$/.test(stage.uploadId))uploadId=stage.uploadId
    if(baseColorTextureScope.value?.id!==scope.id||!validateTextureStage(stage,scope,descriptor))
      throw Error('å›¾åƒä¸Šä¼ èŒƒå›´æˆ–åŽŸç”Ÿæ ¡éªŒå›žæ‰§å·²å¤±æ•ˆï¼›è¯·é‡æ–°é€‰æ‹©')
    status.value='æ­£åœ¨å†™å…¥åŽŸç”Ÿ Base Color å›¾åƒå¹¶æ‰“åŒ…â€¦'
    const out=await api('/api/edit',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
      body:JSON.stringify({op:'material_slot_base_color_texture',object:scope.object,revision:scope.revision,
      data:{index:scope.index,fromCount:scope.fromCount,material:scope.material,uploadId}})})
    if(baseColorTextureScope.value?.id!==scope.id||!validateTextureReceipt(out,scope,descriptor)){
      try{await refresh()}catch{}
      err.value='åŽŸç”Ÿå›¾åƒäº‹åŠ¡å›žæ‰§æ— æ³•ç¡®è®¤ï¼›è¯·æ ¸å¯¹å·²ä¿å­˜å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤';status.value='Base Color å›¾åƒéœ€æ ¸éªŒ'
      return false
    }
    accept(out,false,[...sel.value]);status.value='Base Color åŽŸç”Ÿå›¾åƒå·²è¿žæŽ¥å¹¶æ‰“åŒ…'
    return true
  }catch(e){
    err.value=e?.message??'åŽŸç”Ÿå›¾åƒæäº¤æœªèŽ·ç¡®è®¤';status.value='Base Color å›¾åƒæœªç¡®è®¤'
    if(e?.code===409||e?.code===403){try{await refresh()}catch{}}
    if(!e?.code||e?.code===503){try{await refresh()}catch{}}
    return false
  }finally{
    if(uploadId){try{await api('/api/base-color-texture/upload?'+new URLSearchParams({uploadId}),
      {method:'DELETE',headers:{'X-Modeler-Token':auth}})}catch{}}
    busy.value=false
  }
}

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
    disabledReason:'å½“å‰çŠ¶æ€ä¸å¯æŒ‰æè´¨æ§½é€‰é¢ã€‚'}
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
    status.value='æè´¨æ§½ #'+result.index+' Â· åŒ¹é… '+result.matched+' é¢ Â· '+
      (result.changed?(result.action==='SELECT'?'æ–°å¢ž ':'ç§»é™¤ ')+result.changed+' é¢':'é€‰åŒºæœªæ”¹å˜')+
      ' Â· å…±é€‰ '+result.selected.length+' é¢ Â· æœªå†™å…¥å­˜æ¡£'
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
    disabledReason:'å½“å‰çŠ¶æ€ä¸å¯åˆ†é…é¢æè´¨'}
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
    disabledReason:'å½“å‰çŠ¶æ€ä¸å¯æ–°å»ºæè´¨'}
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
    disabledReason:'å½“å‰çŠ¶æ€ä¸å¯ä¿®æ”¹çº¯è‰²æè´¨'}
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
    disabledReason:'å½“å‰çŠ¶æ€ä¸å¯è¿½åŠ å·²æœ‰æè´¨',catalogRequest:materialAttachRequest.value,query:materialAttachQuery.value}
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
    disabledReason:'å½“å‰å¯¹è±¡ä¸æ»¡è¶³ç§»é™¤æ´»åŠ¨æ§½çš„æ¡ä»¶ã€‚'}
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
      err.value='å·²æ”¶åˆ°å­˜æ¡£å“åº”ï¼Œä½†ç§»é™¤å›žæ‰§ä¸ä¸€è‡´ã€‚è¯·æ£€æŸ¥å½“å‰æè´¨æ§½ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
      status.value='æè´¨æ§½ç§»é™¤ç»“æžœéœ€æ ¸éªŒ'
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
    disabledReason:'å½“å‰å¯¹è±¡ä¸æ»¡è¶³é‡å‘½åæè´¨çš„æ¡ä»¶ã€‚'}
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
      err.value='å·²æ”¶åˆ°å­˜æ¡£å“åº”ï¼Œä½†é‡å‘½åå›žæ‰§ä¸ä¸€è‡´ã€‚è¯·æ£€æŸ¥å½“å‰æè´¨åç§°ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
      status.value='æè´¨é‡å‘½åç»“æžœéœ€æ ¸éªŒ'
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
    disabledReason:'å½“å‰å¯¹è±¡ä¸æ»¡è¶³é‡æŽ’æè´¨æ§½çš„æ¡ä»¶ã€‚'}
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
      err.value='å·²æ”¶åˆ°å­˜æ¡£å“åº”ï¼Œä½†æè´¨æ§½é‡æŽ’ç»“æžœä¸ä¸€è‡´ã€‚è¯·æ£€æŸ¥å½“å‰æ§½é¡ºåºï¼Œä¸è¦é‡å¤æäº¤ã€‚'
      status.value='æè´¨æ§½é‡æŽ’ç»“æžœéœ€æ ¸éªŒ'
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
    disabledReason:'å½“å‰å¯¹è±¡ä¸æ»¡è¶³æ›´æ”¹æè´¨æ§½é“¾æŽ¥çš„æ¡ä»¶ã€‚'}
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
      err.value='å·²æ”¶åˆ°å­˜æ¡£å“åº”ï¼Œä½†æè´¨æ§½é“¾æŽ¥å›žæ‰§ä¸ä¸€è‡´ã€‚è¯·æ ¸å¯¹å½“å‰æ§½ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
      status.value='æè´¨æ§½é“¾æŽ¥ç»“æžœéœ€æ ¸éªŒ'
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
    disabledReason:'å½“å‰å¯¹è±¡ä¸æ»¡è¶³æ·»åŠ ç©ºæè´¨æ§½çš„æ¡ä»¶ã€‚'}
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
        status.value='æ–°å¢žç©ºæè´¨æ§½ #'+r.index+' Â· '+r.link+'ï¼›æœªåˆ›å»ºæè´¨'
      }else{
        err.value='å·²æ”¶åˆ°å­˜æ¡£å“åº”ï¼Œä½†ç©ºæ§½å›žæ‰§ä¸ä¸€è‡´ã€‚è¯·æ£€æŸ¥å½“å‰æè´¨æ§½ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='æ–°å¢žç©ºæè´¨æ§½ç»“æžœéœ€æ ¸éªŒ'
      }
    }
  }finally{materialEmptyAddPending.value=false}
}

const desc={bridge_edge_loops_native:'åŽŸç”Ÿæ¡¥æŽ¥å¾ªçŽ¯è¾¹',subdivide_mesh:'åŽŸç”Ÿç½‘æ ¼ç»†åˆ†',subdivide_wire:'ç»†åˆ†ç‹¬ç«‹è£¸è¾¹',extrude_vertex_wire:'æŒ¤å‡ºç‹¬ç«‹é¡¶ç‚¹',delete_edge_loop:'åˆ é™¤è¾¹å¾ªçŽ¯',collapse_wire:'å¡Œé™·ç‹¬ç«‹çº¿é“¾',delete_mesh_object:'åˆ é™¤å•ä¸ªç½‘æ ¼å¯¹è±¡',delete_mesh_object_preserve_material:'åˆ é™¤å¯¹è±¡å¹¶ä¿ç•™æè´¨ï¼ˆFake Userï¼‰',outset_faces:'å¤–æ’é‚»é¢',spin_wire:'æ—‹ç»•',solidify_faces:'é¢å®žä½“åŒ–',dissolve_degenerate:'é€€åŒ–æº¶è§£',delete_loose:'åˆ é™¤æ¾æ•£å…ƒç´ ',split_nonplanar_faces:'æ‹†åˆ†éžå¹³é¢',planarize_faces:'é¢å¹³é¢åŒ–',extrude_along_normals:'æ²¿æ³•çº¿æŒ¤å‡º',to_sphere:'çƒå½¢åŒ–',bisect_mesh:'å¹³åˆ†ç½‘æ ¼',shrink_fatten:'æ³•å‘ç¼©æ”¾',inset_individual_faces:'å†…æ’å„ä¸ªé¢',extrude_individual_faces:'æŒ¤å‡ºå„ä¸ªé¢',vertex_bevel:'é¡¶ç‚¹å€’è§’',grid_fill:'ç½‘æ ¼å¡«å……',material_slot_create_bind:'åœ¨æ´»åŠ¨ç©ºæ§½æ–°å»ºæè´¨',proportional_move:'æ¯”ä¾‹ç§»åŠ¨é¡¶ç‚¹',knife_folded_path:'æœ‰é™æŠ˜é¢åˆ‡å‰²',knife_path:'å¤šé¢å…±é¢ç›´çº¿åˆ‡å‰²',knife_segment:'å•é¢åˆ‡å‰²',material_slot_bind:'ç»‘å®šå·²æœ‰æè´¨åˆ°æ´»åŠ¨ç©ºæ§½',material_slot_add_empty:'æ·»åŠ ç©ºæè´¨æ§½',material_slot_link_mode:'æ›´æ”¹æ´»åŠ¨æè´¨æ§½é“¾æŽ¥',material_slot_move:'é‡æŽ’æ´»åŠ¨æè´¨æ§½',material_slot_rename:'é‡å‘½åæ´»åŠ¨æè´¨',material_slot_remove:'ç§»é™¤æœªä½¿ç”¨çš„æ´»åŠ¨æè´¨æ§½',material_slot_attach:'è¿½åŠ å·²æœ‰æè´¨',material_slot_color:'ä¿®æ”¹çº¯è‰²æè´¨',material_slot_create:'æ–°å»ºçº¯è‰²æè´¨',material_slot_assign:'åˆ†é…é¢æè´¨',material_slot_activate:'è®¾ç½®æ´»åŠ¨æè´¨æ§½',edge_bevel_weight:'è®¾ç½®è¾¹å€’è§’æƒé‡',vertex_group:'ç¼–è¾‘é¡¶ç‚¹ç»„',uv_reset:'é‡ç½®æ‰€é€‰é¢ UV',uv_pin:'è®¾ç½® UV å›ºå®šç‚¹',uv_rename:'é‡å‘½å UV å›¾å±‚',uv_average:'ç»Ÿä¸€æ´»åŠ¨ UV å²›æ¯”ä¾‹',uv_pack:'æ‰“åŒ…æ•´ä¸ªæ´»åŠ¨ UV å›¾å±‚',uv_activate:'è®¾ç½®æ´»åŠ¨ç¼–è¾‘ UV å›¾å±‚',uv_create:'æ–°å»º UV å›¾å±‚',uv_lightmap_pack:'å…‰ç…§è´´å›¾æ‰“åŒ…',uv_follow_active_quads:'æ²¿æ´»åŠ¨å››è¾¹é¢å±•å¼€',uv_project_from_view:'ä»Žè§†è§’æŠ•å½±',uv_transform_selected:'ç¼–è¾‘é€‰ä¸­ UV è§’ç‚¹',uv_unwrap:'å±•å¼€æ‰€é€‰é¢ UV',uv_smart_project:'æ™ºèƒ½ UV æŠ•å½±',uv_native_projection:'åŽŸç”Ÿå‡ ä½• UV æŠ•å½±',edge_seam:'è®¾ç½® UV æŽ¥ç¼',edge_sharp:'è®¾ç½®é”è¾¹æ ‡è®°',face_shading:'è®¾ç½®é¢ç€è‰²',vertex_crease:'è®¾ç½®é¡¶ç‚¹æŠ˜ç—•',edge_crease:'è®¾ç½®è¾¹æŠ˜ç—•',smooth_vertices:'å¹³æ»‘é¡¶ç‚¹',poke_faces:'é¢ä¸­å¿ƒç»†åˆ†',rotate_edge:'æ—‹è½¬é€‰ä¸­è¾¹',planar_decimate_modifier:'å¹³é¢ç®€åŒ–ä¿®æ”¹å™¨',edge_split_modifier:'æ‹†è¾¹ä¿®æ”¹å™¨',weld_modifier:'ç„ŠæŽ¥ä¿®æ”¹å™¨',cube:'åˆ›å»ºç«‹æ–¹ä½“',empty:'åˆ›å»ºç©ºç½‘æ ¼',add:'æ·»åŠ é¡¶ç‚¹',make:'å»ºè¾¹ï¼é¢',move:'ç§»åŠ¨',mesh_linear:'ç½‘æ ¼æ—‹è½¬ï¼ç¼©æ”¾',cursor_place:'æ”¾ç½® 3D æ¸¸æ ‡',cursor_to_world_origin:'3D æ¸¸æ ‡é‡ç½®åˆ°ä¸–ç•ŒåŽŸç‚¹',cursor_to_grid:'3D æ¸¸æ ‡åŽŸç”Ÿå•ä½æ …æ ¼å¸é™„',cursor_to_objects_selected:'3D æ¸¸æ ‡åŽŸç”Ÿå¸é™„åˆ°æ‰€é€‰å¯¹è±¡',viewport_pose:'ä¿å­˜ Blender è§†è§’',selection_to_cursor:'é€‰åŒºå¸é™„åˆ°æ¸¸æ ‡',selection_to_cursor_individual:'æ‰€é€‰é¡¶ç‚¹é€ä¸ªå¸é™„åˆ°æ¸¸æ ‡',selection_to_cursor_keep_offset:'é€‰åŒºåŽŸç”Ÿä¿ç•™åç§»å¸é™„åˆ°æ¸¸æ ‡',selection_to_grid:'æ‰€é€‰é¡¶ç‚¹åŽŸç”Ÿé€ä¸ªå¸é™„åˆ°å•ä½æ …æ ¼',selection_to_active:'æ‰€é€‰é¡¶ç‚¹å¸é™„åˆ°æ´»åŠ¨å…ƒç´ ',cursor_to_edit_active:'3D æ¸¸æ ‡å¸é™„åˆ°æ´»åŠ¨å…ƒç´ ',cursor_to_edit_selected:'3D æ¸¸æ ‡åŽŸç”Ÿå¸é™„åˆ°æ‰€é€‰ç½‘æ ¼å…ƒç´ ',item_center:'è®¾ç½®é€‰åŒºä¸­å¿ƒåæ ‡',objects_to_cursor:'ç‰©ä½“ç»„å¸é™„åˆ°æ¸¸æ ‡',objects_to_active:'é€‰ä¸­é¡¹å¸é™„åˆ°æ´»åŠ¨é¡¹',objects_to_cursor_individual:'é€‰ä¸­é¡¹é€ä¸ªå¸é™„åˆ°æ¸¸æ ‡',objects_to_cursor_keep_offset:'é€‰ä¸­é¡¹åŽŸç”Ÿä¿ç•™åç§»å¸é™„åˆ°æ¸¸æ ‡',objects_to_grid:'ç‰©ä½“åŽŸç”Ÿé€ä¸ªå¸é™„åˆ°å•ä½æ …æ ¼',delete:'åˆ é™¤',extrude:'æŒ¤å‡º',duplicate_elements:'å¤åˆ¶ç½‘æ ¼é€‰åŒº',split_faces:'åŽŸåœ°æ‹†åˆ†é€‰é¢',bridge_rims:'æ¡¥æŽ¥è¾¹ç•ŒçŽ¯',fill_rim:'å¡«å……å¼€å£ä¸ºé¢',triangulate_faces:'ä¸‰è§’åŒ–é€‰é¢',join_tri_pair:'ä¸‰è§’å¯¹è½¬å››è¾¹é¢',inset_face:'é¢å†…æ’',bevel_edge:'è¾¹å€’è§’',weld_distance:'æŒ‰è·ç¦»åˆå¹¶',merge_target:'åˆå¹¶åˆ°ç›®æ ‡',vertex_slide:'é¡¶ç‚¹æ»‘ç§»',dissolve_edge:'æº¶è§£è¾¹',connect_vertex_path:'è¿žæŽ¥é¡¶ç‚¹è·¯å¾„',dissolve_vertices:'æº¶è§£é¡¶ç‚¹',limited_dissolve:'æœ‰é™æº¶è§£',symmetrize:'å¯¹ç§°åŒ–',normals:'é‡ç®—æ³•çº¿',mirror:'æ›´æ–°é•œåƒ',undo:'æ’¤é”€',redo:'é‡åš',history:'æ¢å¤å­˜æ¡£',object_transform:'å¯¹è±¡å˜æ¢',object_grab_move:'ç‰©ä½“ G ç§»åŠ¨',object_grab_rotate:'ç‰©ä½“ R æ—‹è½¬',object_grab_scale:'ç‰©ä½“ S ç¼©æ”¾',object_dimensions:'è°ƒæ•´å¯¹è±¡å°ºå¯¸',primitive:'æ·»åŠ å‡ ä½•ä½“',adjust_primitive:'è°ƒæ•´å‡ ä½•ä½“',boolean:'å¸ƒå°”',boolean_pair_difference:'å¿«é€Ÿå·®é›†ä¿®æ”¹å™¨',boolean_pair_operation:'å¿«é€Ÿå¸ƒå°”ä¿®æ”¹å™¨',boolean_bake:'åº”ç”¨åŽŸç”Ÿå¸ƒå°”è‡³ç½‘æ ¼',boolean_visibility:'å¸ƒå°”æ˜¾ç¤ºå¼€å…³',mirror_visibility:'é•œåƒæ˜¾ç¤ºå¼€å…³',solidify:'å®žä½“åŒ–ä¿®æ”¹å™¨',bevel_modifier:'å€’è§’ä¿®æ”¹å™¨',mirror_bake:'åº”ç”¨åŽŸç”Ÿé•œåƒè‡³ç½‘æ ¼',loopcut:'çŽ¯åˆ‡',object_hide_selected:'éšè—æ‰€é€‰å¯¹è±¡',object_reveal_hidden:'æ˜¾ç¤ºéšè—å¯¹è±¡',object_hide_unselected:'éšè—æœªé€‰ç½‘æ ¼',mesh_visibility:'æ›´æ–°ç½‘æ ¼å¯è§æ€§',separate_islands:'åˆ†ç¦»æ‰€é€‰éƒ¨ä»¶',join_meshes:'åˆå¹¶ä¸ºæ´»åŠ¨å¯¹è±¡',duplicate_mesh:'ç‹¬ç«‹å¤åˆ¶å¯¹è±¡',duplicate_linked_mesh:'åˆ›å»ºå…±äº«ç½‘æ ¼å‰¯æœ¬',make_single_user_mesh:'è§£é™¤é€‰ä¸­å¯¹è±¡çš„ç½‘æ ¼å…±äº«',rename_mesh:'é‡å‘½åå¯¹è±¡',apply_mesh_transform:'åº”ç”¨å¯¹è±¡å˜æ¢',origin_to_cursor:'è®¾ç½®åŽŸç‚¹åˆ° 3D æ¸¸æ ‡',origin_to_geometry:'è®¾ç½®åŽŸç‚¹åˆ°å‡ ä½•ä½“',geometry_to_origin:'ç§»åŠ¨å‡ ä½•ä½“åˆ°åŽŸç‚¹',origin_to_surface:'è®¾ç½®åŽŸç‚¹åˆ°è¡¨é¢è´¨å¿ƒ',origin_to_volume:'è®¾ç½®åŽŸç‚¹åˆ°ä½“ç§¯è´¨å¿ƒ',visibility:'åˆ‡æ¢å¯¹è±¡å¯è§æ€§',render_visibility:'åˆ‡æ¢å¯¹è±¡æ¸²æŸ“å¯è§æ€§',modifier_stack_move:'è°ƒæ•´ä¿®æ”¹å™¨æ ˆé¡ºåº',mirror_reorder:'ç§»åŠ¨æ‰€é€‰é•œåƒ',reorder_pair:'è°ƒæ•´é•œåƒä¸Žå¸ƒå°”é¡ºåº'}
Object.assign(desc,{shape_key_create:'åˆ›å»ºåŽŸç”Ÿå½¢æ€é”®',shape_key_rename:'é‡å‘½ååŽŸç”Ÿå½¢æ€é”®',shape_key_parameters:'æ›´æ–°åŽŸç”Ÿå½¢æ€é”®å‚æ•°',shape_key_vertices:'æ›´æ–°æŒ‡å®šåŽŸç”Ÿå½¢æ€é”®é¡¶ç‚¹'})
async function edit(op,data={},objectName=name.value,knifeSource=null,gHistoryScope=null){
  if(vertexCreaseOpen.value){status.value='è¯·å…ˆç¡®è®¤æˆ–å–æ¶ˆé¡¶ç‚¹æŠ˜ç—•ï¼›æœªå†™å…¥å­˜æ¡£';return false}
  const keyWrite=['shape_key_create','shape_key_rename','shape_key_parameters','shape_key_vertices'].includes(op),keyScope=keyWrite?shapeKeyScope.value:null
  if(keyWrite&&(!keyScope?.canWrite||objectName!==keyScope.object||vp?.hasGrab()||vp?.isQuadView?.()))return false
  if(vp?.isQuadView?.()){status.value="å››è§†å›¾ä»…å¯¼èˆªï¼Œè¯·å…ˆæ¢å¤å•è§†å£ç¼–è¾‘";return false}
  if(objectDeleteOpen.value){status.value='è¯·å…ˆç¡®è®¤æˆ–å–æ¶ˆå¯¹è±¡åˆ é™¤ï¼›æœªå†™å…¥å­˜æ¡£';return false}
  if(localTarget.value&&(!inLocalView(localTarget.value,objectName)||
      ['cube','empty','rename_mesh','duplicate_mesh','duplicate_linked_mesh','make_single_user_mesh','separate_islands','join_meshes','visibility','render_visibility','boolean','boolean_bake','mirror_bake','boolean_pair_difference','boolean_pair_operation','viewport_pose','objects_to_active','objects_to_cursor_individual','objects_to_cursor_keep_offset','objects_to_grid'].includes(op)||
      ['primitive','adjust_primitive'].includes(op)&&data.geometryMode!=='edit')){
    status.value='å…ˆé€€å‡ºå±€éƒ¨è§†å›¾ï¼Œå†æ‰§è¡Œè¿™ä¸ªæ“ä½œ';return
  }
  if(numericTransform.value){status.value='è¯·å…ˆç¡®è®¤æˆ–å–æ¶ˆå½“å‰å˜æ¢';return}
  if(previewing.value){status.value='å…ˆè¿”å›žå­˜æ¡£å¸§ï¼Œå†ç¼–è¾‘';return}
  if(inCamera.value){status.value='å…ˆæŒ‰ Num0 é€€å‡ºåªè¯»ç›¸æœºå–æ™¯ï¼Œå†ç¼–è¾‘';return}
  if(!online.value||busy.value||!state.value)return
  if(readOnlyObject.value&&!['cursor_place','cursor_to_world_origin','cursor_to_grid','cursor_to_objects_selected','viewport_pose','objects_to_cursor','objects_to_active','objects_to_cursor_individual','objects_to_cursor_keep_offset','objects_to_grid','undo','redo','history'].includes(op)){status.value='å½“å‰å¯¹è±¡åªè¯»ï¼Œæœªä¿®æ”¹é¡¹ç›®';return}
  if(modelLocked.value&&!['cursor_place','cursor_to_world_origin','cursor_to_grid','cursor_to_objects_selected','viewport_pose','objects_to_cursor','objects_to_active','objects_to_cursor_individual','objects_to_cursor_keep_offset','objects_to_grid','join_meshes','boolean_pair_difference','boolean_pair_operation','object_hide_selected','object_reveal_hidden','object_hide_unselected','visibility','render_visibility','undo','redo','history'].includes(op)){status.value='å»ºæ¨¡å†™å…¥ä»…æ”¯æŒå•ä¸ªå·²é€‰ä¸­çš„æ´»è·ƒç½‘æ ¼';return}
  if(!objectPicked.value&&!['cursor_place','cursor_to_world_origin','cursor_to_grid','cursor_to_objects_selected','viewport_pose','objects_to_cursor','objects_to_active','objects_to_cursor_individual','objects_to_cursor_keep_offset','objects_to_grid','join_meshes','boolean_pair_difference','boolean_pair_operation','cube','empty','primitive','object_hide_selected','object_reveal_hidden','object_hide_unselected','visibility','render_visibility','undo','redo','history'].includes(op)){status.value='è¯·å…ˆé€‰ä¸­ä¸€ä¸ªç½‘æ ¼';return}
  if(op==='delete_mesh_object'||op==='delete_mesh_object_preserve_material'){
    const confirmed=knifeSource&&confirmedObjectDeleteCommand(knifeSource.scope,objectDeleteLiveState(),
      knifeSource.proof,knifeSource.sequence,op==='delete_mesh_object_preserve_material'?knifeSource.choice:true)
    if(!knifeSource||knifeSource.receiptGeneration!==objectDeleteReceiptGeneration||
       confirmed?.op!==op||JSON.stringify(confirmed?.data)!==JSON.stringify(data)||
       objectName!==knifeSource.scope.object){status.value='å¯¹è±¡åˆ é™¤ç¡®è®¤å·²å¤±æ•ˆï¼›æœªå†™å…¥å­˜æ¡£';return false}
  }
  const editLabel=op==='normals'&&data.method==='FLIP'?'ç¿»è½¬æ‰€é€‰é¢æ³•çº¿':op==='uv_pin'?(data.pin?'å›ºå®šæ‰€é€‰é¢ UV':'å–æ¶ˆå›ºå®šæ‰€é€‰é¢ UV'):desc[op]
  busy.value=true;err.value='';status.value=editLabel+'â€¦'
  const stamp=performance.now()
  try{
    const r=await api(op==='bridge_edge_loops_native'?'/api/bridge-edge-loops':op==='subdivide_mesh'?'/api/subdivide-mesh':op==='uv_transform_selected'?'/api/uv-transform':'/api/edit',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
      body:JSON.stringify({op,revision:state.value.revision,object:objectName||null,data})})
    if(keyWrite&&(shapeKeyScope.value?.id!==keyScope.id||!(op==='shape_key_vertices'?vertexReceiptMatches(r,keyScope,data):validateShapeKeyReceipt(r,keyScope,op,data)))){
      try{await refresh()}catch{}
      err.value='å½¢æ€é”®å“åº”èŒƒå›´æˆ–å›žæ‰§æ— æ³•ç¡®è®¤ï¼›è¯·æ ¸å¯¹å½“å‰åŽ†å²ï¼Œä¸è¦é‡å¤æäº¤'
      status.value='å½¢æ€é”®ç»“æžœéœ€æ ¸éªŒ'
      return false
    }
    if(op==='inset_individual_faces'){
      if(!knifeSource||individualInsetReceiptGeneration!==knifeSource.receiptGeneration||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!=='f'||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validIndividualInsetReceipt(r,knifeSource,data)){
        err.value='Blender è¿”å›žçš„å„ä¸ªé¢å†…æ’å›žæ‰§æˆ–ç¼–è¾‘èŒƒå›´æ— æ³•ç¡®è®¤ï¼Œè¯·æ ¸å¯¹å½“å‰å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='å„ä¸ªé¢å†…æ’ç»“æžœéœ€æ ¸éªŒ'
        return false
      }
    }
    if(op==='shrink_fatten'){
      if(!knifeSource||shrinkFattenReceiptGeneration!==knifeSource.receiptGeneration||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!==knifeSource.mode||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validShrinkFattenReceipt(r,knifeSource,data)){
        err.value='Blender è¿”å›žçš„æ³•å‘ç¼©æ”¾å›žæ‰§æˆ–ç¼–è¾‘èŒƒå›´æ— æ³•ç¡®è®¤ï¼Œè¯·æ ¸å¯¹å½“å‰å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='æ³•å‘ç¼©æ”¾ç»“æžœéœ€æ ¸éªŒ'
        return false
      }
    }
    if(op==='bisect_mesh'){
      if(!knifeSource||bisectGeneration!==knifeSource.generation||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!=='f'||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validBisectReceipt(r,knifeSource,data)){
        err.value='åŽŸç”Ÿå¹³åˆ†å›žæ‰§æˆ–ç¼–è¾‘èŒƒå›´ä¸ä¸€è‡´ï¼Œè¯·æ ¸å¯¹å½“å‰å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='å¹³åˆ†ç»“æžœéœ€æ ¸éªŒ';return false
      }
      mode.value='e'
    }
    if(op==='to_sphere'){
      if(!knifeSource||sphereReceiptEpoch!==knifeSource.receiptEpoch||mesh.value!==knifeSource.mesh||
        vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
        state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
        display.value!=='edit'||mode.value!=='v'||sel.value.length!==knifeSource.ids.length||
        !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validSphereReceipt(r,knifeSource,data)){
        err.value='Blender çƒå½¢åŒ–å›žæ‰§æˆ–èŒƒå›´æ— æ³•ç¡®è®¤ï¼Œè¯·æ ¸å¯¹å½“å‰å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='çƒå½¢åŒ–ç»“æžœéœ€æ ¸éªŒ'
        return false
      }
    }
    if(op==='extrude_along_normals'){
      if(!knifeSource||extrudeNormalsReceiptGeneration!==knifeSource.receiptGeneration||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!=='f'||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validExtrudeNormalsReceipt(r,knifeSource,data)){
        err.value='Blender è¿”å›žçš„æ²¿æ³•çº¿æŒ¤å‡ºå›žæ‰§æˆ–ç¼–è¾‘èŒƒå›´æ— æ³•ç¡®è®¤ï¼Œè¯·æ ¸å¯¹å½“å‰å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='æ²¿æ³•çº¿æŒ¤å‡ºç»“æžœéœ€æ ¸éªŒ'
        return false
      }
    }
    if(op==='planarize_faces'){
      if(!knifeSource||planarizeFacesReceiptGeneration!==knifeSource.receiptGeneration||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!=='f'||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||
          !validPlanarizeFacesReceipt(r,knifeSource,data)){
        err.value='Blender è¿”å›žçš„é¢å¹³é¢åŒ–å›žæ‰§æˆ–ç¼–è¾‘èŒƒå›´æ— æ³•ç¡®è®¤ï¼Œè¯·æ ¸å¯¹å½“å‰å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='é¢å¹³é¢åŒ–ç»“æžœéœ€æ ¸éªŒ'
        return false
      }
    }
    if(op==='split_nonplanar_faces'){
      if(!knifeSource||splitNonplanarReceiptGeneration!==knifeSource.receiptGeneration||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!=='f'||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validSplitNonplanarReceipt(r,knifeSource,data)){
        err.value='Blender è¿”å›žçš„éžå¹³é¢æ‹†åˆ†å›žæ‰§æˆ–ç¼–è¾‘èŒƒå›´æ— æ³•ç¡®è®¤ï¼Œè¯·æ ¸å¯¹å½“å‰å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='éžå¹³é¢æ‹†åˆ†ç»“æžœéœ€æ ¸éªŒ'
        return false
      }
    }
    if(op==='delete_loose'){
      if(!knifeSource||deleteLooseReceiptGeneration!==knifeSource.receiptGeneration||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!==knifeSource.mode||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validDeleteLooseReceipt(r,knifeSource,data)){
        err.value='Blender è¿”å›žçš„åˆ é™¤æ¾æ•£å›žæ‰§æˆ–ç¼–è¾‘èŒƒå›´æ— æ³•ç¡®è®¤ï¼Œè¯·æ ¸å¯¹å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='åˆ é™¤æ¾æ•£ç»“æžœéœ€æ ¸éªŒ';return false
      }
    }
    if(op==='dissolve_degenerate'){
      if(!knifeSource||degenerateDissolveReceiptGeneration!==knifeSource.receiptGeneration||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!==knifeSource.mode||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validDegenerateDissolveReceipt(r,knifeSource,data)){
        err.value='Blender è¿”å›žçš„é€€åŒ–æº¶è§£å›žæ‰§æˆ–ç¼–è¾‘èŒƒå›´æ— æ³•ç¡®è®¤ï¼Œè¯·æ ¸å¯¹å½“å‰å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='é€€åŒ–æº¶è§£ç»“æžœéœ€æ ¸éªŒ'
        return false
      }
    }
    if(op==='solidify_faces'){
      if(!knifeSource||solidifyFacesEpoch!==knifeSource.receiptEpoch||mesh.value!==knifeSource.mesh||
        vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
        state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
        display.value!=='edit'||mode.value!=='f'||sel.value.length!==knifeSource.ids.length||
        !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validSolidifyFacesReceipt(r,knifeSource,data)){
        err.value='Blender é¢å®žä½“åŒ–å›žæ‰§æˆ–èŒƒå›´æ— æ³•ç¡®è®¤ï¼Œè¯·æ ¸å¯¹å½“å‰å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='é¢å®žä½“åŒ–ç»“æžœéœ€æ ¸éªŒ';return false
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
        err.value='åŽŸç”Ÿå¡Œé™·å›žæ‰§æˆ–ç¼–è¾‘èŒƒå›´æ— æ³•ç¡®è®¤ï¼Œè¯·æ ¸å¯¹å½“å‰å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='å¡Œé™·ç»“æžœéœ€æ ¸éªŒ';return false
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
        err.value='åŽŸç”Ÿåˆ é™¤è¾¹å¾ªçŽ¯å›žæ‰§æˆ–ç¼–è¾‘èŒƒå›´æ— æ³•ç¡®è®¤ï¼Œè¯·æ ¸å¯¹å½“å‰å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='åˆ é™¤è¾¹å¾ªçŽ¯ç»“æžœéœ€æ ¸éªŒ';return false
      }
    }
    if(op==='subdivide_mesh'){
      const source=knifeSource?.scope
      if(!source||subdivideMeshGeneration.value!==source.generation||mesh.value!==source.mesh||
          vertexGroupDocumentEpoch.value!==source.epoch||name.value!==source.object||
          state.value?.revision!==source.revision||workspace.value!==source.workspace||
          display.value!=='edit'||mode.value!==source.mode||sel.value.length!==source.ids.length||
          !sel.value.every((id,i)=>id===source.ids[i])||
          !validSubdivideReceipt(r,source,knifeSource.preview,knifeSource.sequence)){
        err.value='åŽŸç”Ÿç»†åˆ†å›žæ‰§æˆ–ç¼–è¾‘èŒƒå›´æ— æ³•ç¡®è®¤ï¼Œè¯·æ ¸å¯¹å½“å‰å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='åŽŸç”Ÿç»†åˆ†ç»“æžœéœ€æ ¸éªŒ';return false
      }
    }
    if(op==='bridge_edge_loops_native'){
      const source=knifeSource?.scope
      if(!source||bridgeEdgeLoopsGeneration.value!==source.generation||mesh.value!==source.mesh||
          vertexGroupDocumentEpoch.value!==source.epoch||name.value!==source.object||
          state.value?.revision!==source.revision||workspace.value!==source.workspace||
          display.value!=='edit'||mode.value!==source.mode||sel.value.length!==source.ids.length||
          !sel.value.every(id=>source.ids.includes(id))||
          !validBridgeEdgeLoopsReceipt(r,source,knifeSource.preview,knifeSource.sequence)){
        err.value='åŽŸç”Ÿæ¡¥æŽ¥å›žæ‰§æˆ–ç¼–è¾‘èŒƒå›´æ— æ³•ç¡®è®¤ï¼Œè¯·æ ¸å¯¹å½“å‰å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='åŽŸç”Ÿæ¡¥æŽ¥ç»“æžœéœ€æ ¸éªŒ';return false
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
        err.value='åŽŸç”Ÿç»†åˆ†ç‹¬ç«‹è£¸è¾¹å›žæ‰§æˆ–ç¼–è¾‘èŒƒå›´æ— æ³•ç¡®è®¤ï¼Œè¯·æ ¸å¯¹å½“å‰å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='ç»†åˆ†ç‹¬ç«‹è£¸è¾¹ç»“æžœéœ€æ ¸éªŒ';return false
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
        err.value='åŽŸç”ŸæŒ¤å‡ºç‹¬ç«‹é¡¶ç‚¹å›žæ‰§æˆ–ç¼–è¾‘èŒƒå›´æ— æ³•ç¡®è®¤ï¼Œè¯·æ ¸å¯¹å½“å‰å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='æŒ¤å‡ºç‹¬ç«‹é¡¶ç‚¹ç»“æžœéœ€æ ¸éªŒ';return false
      }
    }
    if(op==='spin_wire'){
      if(!knifeSource||spinWireReceiptGeneration!==knifeSource.receiptGeneration||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!==knifeSource.mode||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validSpinWireReceipt(r,knifeSource,data)){
        err.value='Blender è¿”å›žçš„æ—‹ç»•å›žæ‰§æˆ–ç¼–è¾‘èŒƒå›´æ— æ³•ç¡®è®¤ï¼Œè¯·æ ¸å¯¹å½“å‰å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='æ—‹ç»•ç»“æžœéœ€æ ¸éªŒ'
        return false
      }
    }
    if(op==='outset_faces'){
      if(!knifeSource||outsetGeneration!==knifeSource.generation||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!=='f'||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validOutsetReceipt(r,knifeSource,data)){
        err.value='åŽŸç”Ÿå¤–æ’å›žæ‰§æˆ–ç¼–è¾‘èŒƒå›´ä¸ä¸€è‡´ï¼Œè¯·æ ¸å¯¹å½“å‰å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='å¤–æ’ç»“æžœéœ€æ ¸éªŒ';return false
      }
    }
    if(op==='extrude_individual_faces'){
      if(!knifeSource||individualExtrudeReceiptGeneration!==knifeSource.receiptGeneration||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!=='f'||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||!validIndividualExtrudeReceipt(r,knifeSource,data)){
        err.value='Blender è¿”å›žçš„å„ä¸ªé¢æŒ¤å‡ºå›žæ‰§æˆ–ç¼–è¾‘èŒƒå›´æ— æ³•ç¡®è®¤ï¼Œè¯·æ ¸å¯¹å½“å‰å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='å„ä¸ªé¢æŒ¤å‡ºç»“æžœéœ€æ ¸éªŒ'
        return false
      }
    }
    if(op==='vertex_bevel'){
      if(!knifeSource||vertexBevelReceiptGeneration!==knifeSource.receiptGeneration||mesh.value!==knifeSource.mesh||
          vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!=='v'||sel.value.length!==1||sel.value[0]!==knifeSource.vertex||
          !validVertexBevelReceipt(r,knifeSource,data)){
        err.value='Blender è¿”å›žçš„é¡¶ç‚¹å€’è§’å›žæ‰§æˆ–ç¼–è¾‘èŒƒå›´æ— æ³•ç¡®è®¤ï¼Œè¯·æ ¸å¯¹å½“å‰å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='é¡¶ç‚¹å€’è§’ç»“æžœéœ€æ ¸éªŒ'
        return false
      }
    }
    if(op==='grid_fill'){
      if(!knifeSource||vertexGroupDocumentEpoch.value!==knifeSource.epoch||name.value!==knifeSource.object||
          state.value?.revision!==knifeSource.revision||workspace.value!==knifeSource.workspace||
          display.value!=='edit'||mode.value!=='e'||!validGridFillReceipt(r,knifeSource,data)){
        err.value='Blender è¿”å›žçš„ç½‘æ ¼å¡«å……å›žæ‰§æˆ–ç¼–è¾‘èŒƒå›´æ— æ³•ç¡®è®¤ï¼Œè¯·æ ¸å¯¹å½“å‰å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='ç½‘æ ¼å¡«å……ç»“æžœéœ€æ ¸éªŒ'
        return false
      }
      mode.value='f'
    }
    if(op==='knife_segment'||op==='knife_path'||op==='knife_folded_path'){
      const valid=op==='knife_folded_path'?validKnifeFoldedReceipt(r,knifeSource,data):op==='knife_path'?validKnifePathReceipt(r,knifeSource,data):validKnifeReceipt(r,knifeSource,data)
      if(!valid){
        err.value='Blender è¿”å›žçš„åˆ‡è¾¹å›žæ‰§ä¸ä¸€è‡´ï¼Œè¯·æ£€æŸ¥å½“å‰å­˜æ¡£ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='Knife åˆ‡å‰²ç»“æžœéœ€æ ¸éªŒ'
        return false
      }
      mode.value='e'
    }
    if(op==='delete_mesh_object'||op==='delete_mesh_object_preserve_material'){
      if(!knifeSource||knifeSource.receiptGeneration!==objectDeleteReceiptGeneration||
         !sameObjectDeleteScope(knifeSource.scope,captureObjectDeleteScope(objectDeleteLiveState(true)))||
         !validObjectDeleteConfirmedReceipt(r,knifeSource.scope,knifeSource.proof,knifeSource.sequence)){
        err.value='å·²æ”¶åˆ°å¯¹è±¡åˆ é™¤å“åº”ï¼Œä½†å­˜æ¡£å›žæ‰§æˆ–èŒƒå›´æ— æ³•æ ¸éªŒï¼›è¯·åŒæ­¥å¹¶æ ¸å¯¹åŽ†å²ï¼Œä¸è¦é‡å¤æäº¤ã€‚'
        status.value='å¯¹è±¡åˆ é™¤ç»“æžœéœ€æ ¸éªŒ'
        return false
      }
    }
    const preserveMeshSelection=['cursor_place','cursor_to_world_origin','cursor_to_grid','cursor_to_objects_selected','viewport_pose','render_visibility','vertex_group','proportional_move','planarize_faces','to_sphere','shrink_fatten','material_slot_create_bind','material_slot_bind','material_slot_add_empty','material_slot_link_mode','material_slot_move','material_slot_rename','material_slot_remove','material_slot_attach','material_slot_color','material_slot_create','material_slot_assign','material_slot_activate','uv_reset','uv_pin','uv_rename','uv_average','uv_pack','uv_activate','uv_create','uv_unwrap','uv_smart_project','uv_native_projection','uv_lightmap_pack','uv_follow_active_quads','uv_project_from_view','uv_transform_selected'].includes(op)||
      op==='visibility'&&data.target!==name.value
    const uvSelectionContext=()=>({epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,
      object:name.value,mode:mode.value,display:display.value,ids:[...sel.value],history:[...meshPickHistory.value]})
    const uvPickBefore=(['selection_to_grid','selection_to_cursor_keep_offset','cursor_to_world_origin','cursor_to_grid','cursor_to_edit_selected','cursor_to_edit_active','selection_to_active','proportional_move','planarize_faces','to_sphere','shrink_fatten','material_slot_create_bind','material_slot_bind','material_slot_add_empty','material_slot_link_mode','material_slot_move','material_slot_rename','material_slot_remove','material_slot_attach','material_slot_color','material_slot_create','material_slot_assign','material_slot_activate','uv_reset','uv_pin','uv_rename','uv_average','uv_pack','uv_activate','uv_create','uv_unwrap','uv_smart_project','uv_native_projection','uv_lightmap_pack','uv_follow_active_quads','uv_project_from_view','uv_transform_selected'].includes(op))&&objectName===name.value&&r.mesh?.name===name.value?
      uvSelectionContext():null
    const gHistory=op==='move'&&gHistoryScope?verifiedGMoveHistory(gHistoryScope,gMoveHistoryContext(),r,data):null
    if(op==='loopcut'){mode.value='e';tool.value='select'}
    accept(r,['cube','empty','primitive'].includes(op)&&data.geometryMode!=='edit',preserveMeshSelection?[...sel.value]:r.selected??[])
    if(uvPickBefore)meshPickHistory.value=preserveUvPickHistory(uvPickBefore,uvSelectionContext(),mesh.value)
    if(gHistory&&canApplyGMoveHistory(gHistoryScope,gMoveHistoryContext(),r,gHistory)){meshPickHistory.value=gHistory;syncViewport()}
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
    status.value=editLabel+'å®Œæˆ Â· '+Math.round(performance.now()-stamp)+' ms'
    return true
  }catch(e){
    err.value=e.message;status.value='æœªæäº¤'
    if(e.code===409||e.code===403){try{await refresh()}catch{}}
    if(!e.code||e.code===503){online.value=false;status.value='æ­£åœ¨é‡æ–°è¿žæŽ¥â€¦'}
  }finally{busy.value=false}
}
function add(at){if(writable.value){mode.value='v';return edit('add',{at})}}
function gMoveHistoryContext(){
  return {epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,object:name.value,mode:mode.value,
    display:display.value,workspace:workspace.value,localTarget:localTarget.value,previewing:previewing.value,inCamera:inCamera.value,
    mesh:mesh.value,activeObject:objectSelection.value.active,objectIds:[...objectSelection.value.selected],
    ids:[...sel.value],history:[...meshPickHistory.value]}
}
function shift(delta,origin=null){
  if(writable.value&&sel.value.length){
    const data={mode:mode.value,ids:[...sel.value],delta}
    const history=captureGMoveHistory(gMoveHistoryContext(),origin,data)
    return edit('move',data,name.value,null,history)
  }
}
function objectGrabReason(kind){
  return kind==='scale'?mesh.value?.objectScaleBlock:kind==='rotate'?mesh.value?.objectRotateBlock:mesh.value?.objectGrabBlock
}
function objectGrabEligible(kind='move'){
  return display.value==='object'&&writable.value&&!modelLocked.value&&!mesh.value?.objectHidden&&
    objectGrabReason(kind)===null&&
    !localTarget.value&&!numericTransform.value&&['select','move','rotate','scale'].includes(tool.value)
}
function objectToolMoveScope(){
  if(tool.value!=='move'||!objectGrabEligible())return null
  return {epoch:vertexGroupDocumentEpoch.value,revision:state.value.revision,object:name.value,mesh:mesh.value}
}
function objectToolRotateScope(){
  if(tool.value!=='rotate'||!objectGrabEligible('rotate'))return null
  return {epoch:vertexGroupDocumentEpoch.value,revision:state.value.revision,object:name.value,mesh:mesh.value}
}
function objectToolScaleScope(){
  if(tool.value!=='scale'||!objectGrabEligible('scale'))return null
  return {epoch:vertexGroupDocumentEpoch.value,revision:state.value.revision,object:name.value,mesh:mesh.value}
}
const objectScaleToolAxes=computed(()=>[...'XYZ'].filter(a=>Number.isInteger(mesh.value?.objectScaleAxes?.[a])))
const objectScaleToolTip=computed(()=>mesh.value?.objectScaleBlock||
  'ç¼©æ”¾å·¥å…·ï¼šç™½è‰²ä¸­å¿ƒå‡åŒ€ç¼©æ”¾'+(objectScaleToolAxes.value.length?'ï¼›å¯¹é½çš„ä¸–ç•Œè½´ '+objectScaleToolAxes.value.join('/'):
    'ï¼›ä¸–ç•Œè½´æœªä¸Žå±€éƒ¨è½´å¯¹é½ï¼Œä»…æ”¯æŒå‡åŒ€ç¼©æ”¾ï¼Œé¿å…å‰ªåˆ‡')+
  'ï¼›æ¾å¼€ç¡®è®¤ï¼ŒEsc å–æ¶ˆï¼›N ä¾§æ æˆ–å±žæ€§ä¸­è¾“å…¥ç¼©æ”¾å€¼')
function activateObjectScaleTool(){
  if(!objectGrabEligible('scale'))return
  tool.value='scale'
  status.value='ç¼©æ”¾æ‰‹æŸ„ï¼šç™½è‰²ä¸­å¿ƒå‡åŒ€ç¼©æ”¾'+(objectScaleToolAxes.value.length?'ï¼›ä¸–ç•Œ '+objectScaleToolAxes.value.join('/')+' å¯ç”¨':'ï¼›éžå¯¹é½å•è½´å·²éšè—ï¼Œé¿å…å‰ªåˆ‡')+' Â· æœªå†™å…¥å­˜æ¡£'
}
function startObjectGrab(kind='move'){
  if(!objectGrabEligible(kind)){
    status.value=objectGrabReason(kind)||
      'ç‰©ä½“ G/R/S ä»…æ”¯æŒå•ä¸ªå¯è§ã€å¯ç¼–è¾‘çš„æ™®é€šç‰©ä½“ï¼›å…ˆç»“æŸå…¶ä»–æ“ä½œ'
    return false
  }
  return vp?.beginObjectGrab({epoch:vertexGroupDocumentEpoch.value,revision:state.value.revision,object:name.value,mesh:mesh.value},kind)
}
function launchObjectGrabFromMenu(kind='move'){
  if(!objectGrabEligible(kind))return
  returnViewportFocus=true;menubarValue.value=''
  nextTick(()=>{
    const canvas=host.value?.querySelector('canvas')
    if(!canvas?.isConnected||!objectGrabEligible(kind))return
    canvas.focus({preventScroll:true})
    startObjectGrab(kind)
  })
}
function commitObjectGrab(scope,delta,axis){
  if(!objectGrabEligible()||scope.epoch!==vertexGroupDocumentEpoch.value||scope.revision!==state.value?.revision||
     scope.object!==name.value||scope.mesh!==mesh.value){
    status.value='ç‰©ä½“ç§»åŠ¨å·²å¤±æ•ˆï¼Œæœªå†™å…¥å­˜æ¡£';return
  }
  void edit('object_grab_move',{delta,axis},scope.object)
}
function commitObjectRotate(scope,data){
  if(!objectGrabEligible('rotate')||scope.epoch!==vertexGroupDocumentEpoch.value||scope.revision!==state.value?.revision||
     scope.object!==name.value||scope.mesh!==mesh.value){
    status.value='ç‰©ä½“æ—‹è½¬å·²å¤±æ•ˆï¼Œæœªå†™å…¥å­˜æ¡£';return
  }
  void edit('object_grab_rotate',data,scope.object)
}
function commitObjectScale(scope,data){
  if(!objectGrabEligible('scale')||scope.epoch!==vertexGroupDocumentEpoch.value||scope.revision!==state.value?.revision||
     scope.object!==name.value||scope.mesh!==mesh.value){
    status.value='ç‰©ä½“ç¼©æ”¾å·²å¤±æ•ˆï¼Œæœªå†™å…¥å­˜æ¡£';return
  }
  void edit('object_grab_scale',data,scope.object)
}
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
  if(localTarget.value){status.value='å…ˆé€€å‡ºå±€éƒ¨è§†å›¾ï¼Œå†è¿›å…¥åœºæ™¯ç›¸æœº';return}
  if(numericTransform.value)return
  if(inCamera.value){leaveSceneCamera();status.value='å·²è¿”å›žåŽŸè§†å£';return}
  const c=frameCamera.value
  if(!c?.projection){status.value=c?'æ­¤ç›¸æœºç±»åž‹æš‚ä¸èƒ½é¢„è§ˆï¼š'+c.type:'åœºæ™¯æœªæŒ‡å®šç›¸æœº';return}
  tool.value='select'
  if(vp?.showSceneCamera(c)){inCamera.value=true;status.value='åªè¯»å–æ™¯ Â· '+c.name+' Â· å†æŒ‰ Num0 è¿”å›ž'}
}
function setCam(view,fit=false){if(numericTransform.value)return;leaveSceneCamera();vp?.view(view,fit);camera.value=view;projection.value=view==='iso'?'persp':'ortho'}
function restoreNative(){
  exitLocalView()
  solidColorType.value='SINGLE'
  shading.value=nativeLayout.value?.view?.shading==='WIREFRAME'?'WIREFRAME':nativeLayout.value?.view?.shading==='MATERIAL'&&canMaterialPreview.value?'MATERIAL':'SOLID'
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
  const next=e.key==='ArrowDown'&&canMaterialPreview.value?'MATERIAL':shadeArrow(e.key)
  if(next&&!e.repeat)setShading(next)
}
function returnShadeFocus(e){
  e.preventDefault()
  const target=shadeTrigger?.isConnected&&!shadeTrigger.disabled?shadeTrigger:host.value?.querySelector('canvas')
  target?.focus({preventScroll:true})
  shadeTrigger=null
}
function setShading(value){
  if(!['SOLID','WIREFRAME','MATERIAL'].includes(value)||inCamera.value||value==='MATERIAL'&&!canMaterialPreview.value)return
  shadeMenu.value=false
  shading.value=value
  status.value='ç€è‰²ï¼š'+(value==='WIREFRAME'?'çº¿æ¡†':value==='MATERIAL'?'åŽŸç”Ÿæè´¨é¢„è§ˆ':'å®žå¿ƒ')+' Â· æœªå†™å…¥å­˜æ¡£'
}
const solidColorReason=computed(()=>{
  if(inCamera.value||previewing.value)return 'é¢„è§ˆå’Œç›¸æœºè§†å›¾ä¿æŒåŽŸç€è‰²ã€‚'
  if(faceOrientation.value&&canShowFaceOrientation.value)return 'é¢æœå‘æ£€æŸ¥ä¼˜å…ˆï¼Œä¸æ˜¾ç¤ºæè´¨é¢œè‰²ã€‚'
  if(display.value==='edit'&&xray.value)return 'ç©¿é€é€‰æ‹©ä¼˜å…ˆï¼Œä¸æ˜¾ç¤ºæè´¨é¢œè‰²ã€‚'
  if(display.value!=='edit'&&mirror.value&&mesh.value?.evaluated?.tri&&!mesh.value.evaluated.materialColors)
    return 'å½“å‰è¯„ä¼°ç½‘æ ¼çš„é¢œè‰²ä¸å¯æ ¸éªŒæˆ–å·²è¶…å‡ºå®¹é‡ï¼Œä¿æŒç°è‰²ã€‚'
  return 'ä½¿ç”¨å¯¹åº”ç½‘æ ¼çš„è§†å£æè´¨ RGBï¼›æ— æ³•æ ¸éªŒæˆ–è¶…å‡ºå®¹é‡çš„ç½‘æ ¼ä¿æŒç°è‰²ã€‚ä¸æ˜¾ç¤ºç€è‰²å™¨æˆ–è´´å›¾ã€‚'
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
  status.value='å®žå¿ƒé¢œè‰²ï¼š'+(value==='MATERIAL'?'æè´¨æ˜¾ç¤ºè‰²':'å•è‰²')+' Â· æœªå†™å…¥å­˜æ¡£'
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
    status.value='å·²é€€å‡ºå±€éƒ¨è§†å›¾ Â· æœªå†™å…¥å­˜æ¡£';return true
  }
  const target=localEligible.value
  if(!target||!objectPicked.value||!vp?.localView(true))return false
  localBrowserPose.value={camera:camera.value,projection:projection.value}
  localTarget.value=target;status.value='å±€éƒ¨è§†å›¾ Â· ä»…æ˜¾ç¤º '+target+' Â· æœªå†™å…¥å­˜æ¡£'
  return true
}
const canFrameViewport=computed(()=>online.value&&!busy.value&&!inCamera.value&&!previewing.value&&
  !numericTransform.value&&!insetActive.value&&(tool.value==='select'||
    ['move','rotate','scale','extrude','inset','bevel'].includes(tool.value)&&display.value==='edit'&&!extrudeDialog.value&&!extrudeGesture.value))
function frameAllMeshes(){
  if(!canFrameViewport.value)return false
  const result=vp?.frameAll()
  if(!result)return false
  if(result.blocked){status.value=result.blocked;return true}
  const center=result.center.map(x=>Math.abs(x)<.0005?0:Number(x.toFixed(3))).join(' / ')
  status.value=(localTarget.value?'å·²æ¡†å…¥å±€éƒ¨ç½‘æ ¼':'å·²æ¡†å…¥å¯è§ç½‘æ ¼')+' Â· '+result.count+' ä»¶ Â· ä¸­å¿ƒ '+center+' Â· æœªå†™å…¥å­˜æ¡£'
  return true
}
function frameSelectedMeshes(allowObjectFallback=false){
  if(!canFrameViewport.value)return false
  const result=vp?.frameSelected({allowObjectFallback:allowObjectFallback===true})
  if(result?.blocked)status.value=result.blocked
  else if(result){
    const center=result.center.map(x=>Math.abs(x)<.0005?0:Number(x.toFixed(3))).join(' / ')
    if(result.elements){
      status.value=(result.recenter?'å·²å±…ä¸­é€‰åŒºï¼ˆæ­£äº¤ç¼©æ”¾ä¸å˜ï¼‰':'å·²æ¡†å…¥ç½‘æ ¼é€‰åŒº')+' Â· '+result.count+' ä¸ªé¡¶ç‚¹ Â· ä¸­å¿ƒ '+center+' Â· æœªå†™å…¥å­˜æ¡£'
    }else status.value='å·²æ¡†å…¥æ‰€é€‰ç½‘æ ¼ Â· '+result.count+' ä»¶ Â· ä¸­å¿ƒ '+center+' Â· æœªå†™å…¥å­˜æ¡£'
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
    addDialog.value||primitiveHeightDraft.value||regionPending.value||modelingMenu.value||meshContextOpen.value||dimensionDialog.value||itemCenterDialog.value||bySidesDialog.value||
    uvSmartOpen.value||uvProjectionOpen.value||uvLightmapOpen.value||uvViewProjectOpen.value||uvFollowOpen.value||uvUnwrapOpen.value||uvCreateOpen.value||uvActivateOpen.value||uvPackOpen.value||uvAverageOpen.value||uvRenameOpen.value||uvPinOpen.value||uvResetOpen.value||
    materialCreateOpen.value||materialColorOpen.value||materialAttachOpen.value||materialCreateBindOpen.value||materialBindOpen.value||materialRemoveOpen.value||materialRenameOpen.value||materialLinkModeOpen.value||
    duplicatePlacement.value||extrudeGesture.value||insetGesture.value||slideVertexGesture.value||proportionalSession.value||knifeScope.value||
    insetActive.value||extrudeActive.value||slideVertexActive.value||duplicateElementsActive.value||
    bisectOpen.value||stackPairOpen.value||namedBlendOpen.value||meshFormatExportOpen.value||gltfExportOpen.value||opSearchOpen.value||viewSaveOpen.value||slideVertexOpen.value||separateDialog.value||joinDialog.value||
    duplicateDialog.value||renameDialog.value||applyTransformDialog.value||originDialog.value||singleUserDialog.value||normalsDialog.value||splitDialog.value||bridgeDialog.value||fillDialog.value||
    gridFillOpen.value||vertexBevelOpen.value||individualExtrudeOpen.value||individualInsetOpen.value||checkerOpen.value||shrinkFattenOpen.value||triangulateDialog.value||triPairDialog.value||
    bakeBooleanDialog.value||bakeMirrorDialog.value||extrudeDialog.value||duplicateElementsDialog.value||shadeMenu.value||solidColorOpen.value||sphereOpen.value||
    extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value||
    vertexCreaseOpen.value||intersectFacesOpen.value||fillHolesOpen.value||sharpnessAngleOpen.value||offsetLoopsOpen.value||unsubdivideOpen.value||edgeCreaseOpen.value||dissolveVerticesOpen.value||symmetrizeOpen.value||limitedDissolveOpen.value||sharpDialog.value||mirrorDialog.value||snapDialog.value||insetDialog.value||cursorDialog.value||weldDialog.value||dissolveDialog.value||dissolveFacesDialog.value||deleteDialog.value||boolPreviewDialog.value||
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
  !slideVertexActive.value&&(tool.value==='select'||display.value==='object'&&['move','rotate','scale'].includes(tool.value))&&!vp?.hasGrab())
function toggleViewportRegion(key){
  if(!canToggleViewportRegions.value||!['toolbar','sidebar'].includes(key))return false
  const now=!viewportRegions.value[key],id=viewportRegionKey.value
  viewportRegionOverrides.value={...viewportRegionOverrides.value,[id]:{
    ...viewportRegionOverrides.value[id],[key]:now
  }}
  status.value=(key==='sidebar'?'è§†å£ä¾§æ ':'è§†å£å·¥å…·æ ')+(now?'å·²æ˜¾ç¤º':'å·²éšè—')+' Â· æœªå†™å…¥å­˜æ¡£'
  return true
}
const objectLocks=computed(()=>mesh.value?.transformLocks||{})
const axisLocked=(channel,i)=>!!objectLocks.value[channel]?.[i]
const objectAxisTitle=(label,channel,i,value)=>label+' '+'XYZ'[i]+'ï¼š'+String(value??'')+
  (axisLocked(channel,i)?'ï¼ˆBlender è½´å·²é”å®šï¼‰':'')
const transformDraftValid=computed(()=>{
  const valid=arr=>Array.isArray(arr)&&arr.length===3&&arr.every(x=>x!==''&&x!==null&&Number.isFinite(Number(x))&&Math.abs(Number(x))<=10000)
  return valid(pos.value)&&valid(scale.value)&&scale.value.every(x=>Math.abs(Number(x))>=.0001)&&
    (rot.value===null||valid(rot.value))
})
const sidebarTransforms=computed(()=>{
  if(display.value!=='object'||!objectPicked.value||readOnlyObject.value)return []
  return [{key:'position',label:'ä½ç½®',values:pos.value,step:.1},
    {key:'rotation',label:'æ¬§æ‹‰æ—‹è½¬ï¼ˆåº¦ï¼‰',values:rot.value,step:1},
    {key:'scale',label:'ç¼©æ”¾',values:scale.value,step:.1}]
})
// Numeric transforms remain in the Item panel and N sidebar.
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
  itemCenterStatus.value=result?'é¢„è§ˆå°±ç»ª Â· æœªå†™å…¥å­˜æ¡£':error?.message||'æ— æ³•é¢„è§ˆé€‰åŒºä½ç§»'
})
watch(itemCenterResult,r=>vp?.weldPreview(r),{flush:'post'})
watch(itemCenterParams,params=>{
  itemCenterQueue.invalidate();itemCenterResult.value=null
  if(!params){if(itemCenterDialog.value)itemCenterDialog.value=false;return}
  const fields=itemCenterFields.value,d=itemCenterDraft.value
  if(fields.some(x=>x===''||x===null||!Number.isFinite(Number(x))||Math.abs(Number(x))>10000)){
    itemCenterStatus.value='è¯·è¾“å…¥ Â±10000 ä»¥å†…çš„ Blender åæ ‡';return
  }
  if(fields.every((x,i)=>Number(x)===d.initial[i])){
    itemCenterStatus.value='ä¿®æ”¹åæ ‡ä»¥é¢„è§ˆç»Ÿä¸€å¹³ç§»';return
  }
  itemCenterStatus.value='æ­£åœ¨éªŒè¯æ¯ä¸ªé¡¶ç‚¹çš„ä½ç§»â€¦'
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
  if(workspace.value===key||quadActive.value||!canChangeDock())return
  maxViewport.value=false
  resetNumericPreview()
  numericTransform.value=null
  restoreProjectFrame()
  exitLocalView()
  leaveSceneCamera()
  const pose=vp?.currentNativePose()
  if(pose)workspaceViewportState.set(workspace.value,{pose,view:camera.value,shading:shading.value,materialType:solidColorType.value})
  workspacePanelState.set(workspace.value,{query:query.value,propTab:propTab.value})
  if(key==='uv'&&workspace.value!=='uv'){
    normalUvOpenBeforeWorkspace=uvOpen.value;uvViewIntent++;uvOpen.value=true
  }else if(workspace.value==='uv'&&key!=='uv'){
    uvViewIntent++;uvOpen.value=normalUvOpenBeforeWorkspace
  }
  workspace.value=key
  referenceSpace.value=activeLayout.value?.name||'Layout'
  const saved=workspaceViewportState.get(key)
  if(saved&&vp?.nativeView(saved.pose,saved.view)){
    camera.value=saved.view
    projection.value=saved.pose.projection==='ORTHO'?'ortho':'persp'
    shading.value=saved.shading
    solidColorType.value=saved.materialType??'SINGLE'
  }else restoreNative()
  display.value=(key==='model'||key==='uv')&&objectPicked.value?'edit':'object'
  const panel=workspacePanelState.get(key)
  query.value=panel?.query??''
  propTab.value=panel?.propTab??defaultPropertyTab(key)
  sel.value=[];tool.value='select'
}
function setDisplay(value){if(numericTransform.value)return;if(previewing.value||value==='edit'&&!objectPicked.value)return;leaveSceneCamera();display.value=value;sel.value=[];tool.value='select';propTab.value=value==='edit'?'tool':'object'}
const objectBoxNames=computed(()=>objectBoxSurfaceNames(state.value))
const canObjectBox=computed(()=>display.value==='object'&&online.value&&!busy.value&&!previewing.value&&
  !inCamera.value&&!localTarget.value&&!numericTransform.value&&!objectDeleteOpen.value&&
  shading.value==='SOLID'&&['select','box'].includes(tool.value)&&!vp?.hasGrab()&&!!objectBoxNames.value)
let objectBoxIntent=null
function objectBoxScope(){
  const s=objectBoxIntent
  return s&&canObjectBox.value&&tool.value==='box'&&s.state===state.value&&s.selection===objectSelection.value&&
    s.names===objectBoxNames.value&&s.workspace===workspace.value&&s.camera===camera.value&&s.projection===projection.value&&
    s.host===host.value&&s.xray===xray.value?s:null
}
function objectBoxApply(scope,hits,subtract,operation=null){
  if(scope!==objectBoxScope()||!Array.isArray(hits)||hits.some(n=>!scope.names.includes(n))){cancelBox();return false}
  let selection
  if(COMBINE_MODES.includes(operation)){
    // Native 4.3.2 Object Box skips its select loop with zero GPU hits.
    const combined=operation==='AND'&&!hits.length?[...scope.selection.selected]:
      combineSelection(scope.selection.selected,hits,operation,scope.names)
    selection=combined?{active:scope.selection.active,selected:combined}:null
  }else selection=operation==='SET'?{active:scope.selection.active,selected:[...new Set(hits)]}:objectBoxSelection(scope.selection,hits,subtract)
  objectBoxIntent=null;tool.value='select'
  if(selection)void applyObjectSelection(selection)
  return !!selection
}
watch([state,objectSelection,display,workspace,camera,projection,host,xray,shading,tool,busy,previewing,inCamera,localTarget],()=>{
  if(objectBoxIntent&&!objectBoxScope())cancelBox()
},{flush:'sync'})
function boxTool(){
  if(display.value==='object'){
    if(tool.value==='box')return cancelBox()
    if(!canObjectBox.value){
      status.value='ç‰©ä½“æ¡†é€‰åªæ”¯æŒå®žå¿ƒè§†å›¾ã€å®Œæ•´æ™®é€šå¯è§ç½‘æ ¼ï¼›å¤æ‚ã€ç¼ºå¤±æˆ–éžç½‘æ ¼å¯¹è±¡æš‚æœªæŽ¥å…¥'
      return false
    }
    objectBoxIntent=Object.freeze({state:state.value,selection:objectSelection.value,names:objectBoxNames.value,
      workspace:workspace.value,camera:camera.value,projection:projection.value,host:host.value,xray:xray.value})
    tool.value='box';status.value='ç‰©ä½“æ¡†é€‰ï¼šå·¦é”®æ‹–é€‰ï¼ŒShift å·¦é”®æˆ–ä¸­é”®æ‹–å‡ï¼ŒæŒ‰ä½ Space å¹³ç§»é€‰æ¡†ï¼ŒEsc å–æ¶ˆ';return true
  }
  if(!writable.value||display.value!=='edit')return
  tool.value=tool.value==='box'?'select':'box'
  if(tool.value==='box')status.value='æ¡†é€‰ï¼šå·¦é”®æ‹–é€‰ï¼Œä¸­é”®æˆ– Ctrl å·¦é”®æ‹–å‡ï¼ŒæŒ‰ä½ Space å¹³ç§»é€‰æ¡†ï¼ŒEsc å–æ¶ˆ'
}
function boxSelection(ids,subtract,operation=null,eligible=null){
  if(!writable.value||tool.value!=='box')return
  const filtered=new Set(ids)
  if(COMBINE_MODES.includes(operation)){
    if(!selectionCombineAllowed()||!Array.isArray(eligible)){cancelBox();return}
    const next=combineSelection(sel.value,ids,operation,eligible)
    if(!next){cancelBox();return}
    const retainedHistory=meshPickHistory.value.filter(id=>next.includes(id))
    sel.value=next;meshPickHistory.value=retainedHistory
  }else sel.value=operation==='SET'?[...filtered]:subtract?sel.value.filter(i=>!filtered.has(i)):[...new Set([...sel.value,...ids])]
  status.value='å·²é€‰æ‹© '+sel.value.length+' '+labels[mode.value]+(xray.value?' Â· ç©¿é€':'')
  tool.value='select'
}
function cancelBox(){objectBoxIntent=null;tool.value='select';status.value='æ¡†é€‰å·²å–æ¶ˆ'}
// A persistent toolbar choice is separate from B's one-shot modal tool.
// Each pointer gesture still enters the existing guarded Box transaction.
const canSelectBoxTool=computed(()=>display.value==='object'?canObjectBox.value:
  writable.value&&display.value==='edit'&&!modelLocked.value&&!mesh.value?.objectHidden&&
  !numericTransform.value&&!insetActive.value&&!extrudeActive.value&&!vp?.hasGrab()&&
  ['select','move','rotate','scale','extrude','inset','bevel','box'].includes(tool.value))
function activateSelectBox(){
  if(!canSelectBoxTool.value)return
  if(tool.value==='box')cancelBox()
  tool.value='select';selectCircleTool.value=false;selectLassoTool.value=false;selectBoxTool.value=true
  status.value='æŒç»­æ¡†é€‰ï¼šå·¦é”®ç‚¹å‡»æ™®é€šé€‰æ‹©ï¼Œæ‹–æ¡†æŒ‰é¡¶æ æ¨¡å¼ï¼ŒShift åŠ é€‰ï¼ŒCtrl å‡é€‰ï¼›æ¾å¼€åŽä¿ç•™å·¥å…· Â· æœªå†™å…¥å­˜æ¡£'
  host.value?.querySelector('canvas')?.focus({preventScroll:true})
}
function activateSelectionTool(){selectBoxTool.value=false;selectCircleTool.value=false;selectLassoTool.value=false;if(tool.value==='box')cancelBox();else tool.value='select'}
watch(tool,value=>{if(value!=='select'&&value!=='box')selectBoxTool.value=false},{flush:'sync'})
watch([display,workspace],()=>{selectBoxTool.value=false},{flush:'sync'})
function beginPersistentBox(){
  if(!selectBoxTool.value||tool.value!=='select'||!canSelectBoxTool.value)return false
  boxTool()
  if(tool.value!=='box')return false
  status.value='æŒç»­æ¡†é€‰ï¼šå·¦é”®æ‹–æ¡†ï¼ŒShift åŠ é€‰ï¼ŒCtrl å‡é€‰ï¼›æŒ‰ä½ Space å¹³ç§»é€‰æ¡† Â· æœªå†™å…¥å­˜æ¡£'
  return true
}
function finishPersistentBoxClick(scope){
  if(!selectBoxTool.value||tool.value!=='box'||!canSelectBoxTool.value||
     (display.value==='object'&&scope!==objectBoxScope())){cancelBox();return false}
  objectBoxIntent=null;tool.value='select'
  status.value='æŒç»­æ¡†é€‰ï¼šç‚¹å‡»é€‰æ‹©æˆ–æ‹–æ¡† Â· æœªå†™å…¥å­˜æ¡£'
  return true
}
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
    status.value='çŽ¯åˆ‡èŒƒå›´å·²å˜åŒ–ï¼Œæœªå†™å…¥ç½‘æ ¼'
  }
},{flush:'sync'})
function quickCut(){
  if(tool.value==='loop')return cancelCut()
  const key=loopContext.value
  if(!key||!['select','move','place'].includes(tool.value)||vp?.hasGrab()||
      globalThis.document?.querySelector('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]'))return false
  loopSession.value=Object.freeze({key,tool:tool.value,mesh:mesh.value})
  tool.value='loop'
  status.value='æ‚¬åœå››è¾¹é¢çŽ¯èµ·å§‹è¾¹ï¼Œæ»šè½®è®¾ç½® 1â€“4 åˆ€ï¼Œå³é”®å–æ¶ˆ'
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
  status.value='çŽ¯åˆ‡å·²å–æ¶ˆï¼Œç½‘æ ¼æœªæ”¹åŠ¨'
  return true
}
function loopBlur(){if(loopSession.value)cancelCut()}
function slideCut(factor,digits='',invalid=false){
  slip.value=factor;slipDigits.value=digits;slipInvalid.value=invalid
  status.value=invalid?'ç™¾åˆ†æ¯”é¡»åœ¨ 1â€“99 Â· æœªå†™å…¥å­˜æ¡£':
    'æ»‘ç§» '+Math.round(factor*100)+'% Â· å·¦é”®æˆ– Enter ç¡®è®¤ï¼Œå³é”®å±…ä¸­'
}
const lastEditBoxAdd=computed(()=>state.value?.lastAdd?.geometryMode==='edit'&&(state.value.lastAdd.f9Disabled===true||state.value.lastAdd.kind==='cube'&&state.value.lastAdd.params?.width!==undefined))
function configureLastAdd(){
  if(numericTransform.value||!state.value?.lastAdd||busy.value)return
  if(lastEditBoxAdd.value){status.value='æ­¤ç¼–è¾‘æ‹–æ”¾æš‚ä¸æ”¯æŒ F9 é‡ç®—ï¼›å¯æ’¤é”€åŽé‡æ–°æ”¾ç½®';return}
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
  if(display.value==='edit'&&!writable.value){err.value='è¯·é€‰æ‹©å¯ç¼–è¾‘ç½‘æ ¼åŽå†æ·»åŠ å‡ ä½•ä½“';return}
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
    vp?.setMesh(state.value.mesh,false,state.value.context||[]);syncViewport()
  }
  stackPairPreview.value=null
})
watch(()=>state.value?.revision,()=>{if(stackPairOpen.value)stackPairOpen.value=false})
async function openStackPair(){
  if(!canSwapStackPair.value||stackPairOpen.value||vp?.hasGrab())return
  const revision=state.value.revision, object=name.value, order=mesh.value.modifierInfo.map(m=>m.name)
  const g=++stackPairGeneration
  stackPairStatus.value='æ­£åœ¨è®¡ç®—æ–°é¡ºåºâ€¦';stackPairOpen.value=true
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
    stackPairStatus.value='é¢„è§ˆå°±ç»ª Â· æœªå†™å…¥å­˜æ¡£'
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
  boolPreviewStage.value=boolPreviewResult.value?'é¢„è§ˆå°±ç»ª Â· æœªå†™å…¥å­˜æ¡£':error?.message||'æ— æ³•é¢„è§ˆå¸ƒå°”'
})
watch([boolPreviewDialog,boolPreviewMatching,boolPreviewDraft],()=>{
  boolPreviewQueue.invalidate()
  const didReplace=!!boolPreviewResult.value
  boolPreviewResult.value=null
  if(didReplace&&state.value){
    vp?.setMesh(state.value.mesh,false,state.value.context||[])
    syncViewport()
  }
  if(!boolPreviewDialog.value)return
  if(!boolPreviewMatching.value){boolPreviewDialog.value=false;return}
  boolPreviewStage.value='æ­£åœ¨ç”¨ Blender EXACT æ±‚å€¼â€¦'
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
  bakeBooleanStage.value=bakeBooleanResult.value?'é¢„è§ˆå°±ç»ª Â· æœªå†™å…¥å­˜æ¡£':error?.message||'æ— æ³•åº”ç”¨å½“å‰ä¿®æ”¹å™¨'
})
watch(bakeBooleanParams,params=>{
  bakeBooleanQueue.invalidate();bakeBooleanResult.value=null
  if(!params){if(bakeBooleanDialog.value)bakeBooleanDialog.value=false;return}
  bakeBooleanStage.value='æ­£åœ¨æ ¸å¯¹ Blender æ±‚å€¼ç½‘æ ¼â€¦'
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
  bakeMirrorStage.value=bakeMirrorResult.value?'é¢„è§ˆå°±ç»ª Â· æœªå†™å…¥å­˜æ¡£':error?.message||'æ— æ³•åº”ç”¨å½“å‰é•œåƒ'
})
watch(bakeMirrorParams,params=>{
  bakeMirrorQueue.invalidate();bakeMirrorResult.value=null
  if(!params){if(bakeMirrorDialog.value)bakeMirrorDialog.value=false;return}
  bakeMirrorStage.value='æ­£åœ¨æ ¸å¯¹ Blender é•œåƒæ±‚å€¼â€¦'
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
  .map((count,i)=>count==null?null:'XYZ'[i]+': '+count+' ç‚¹').filter(Boolean).join(' Â· '))
function downloadBlend(){document.querySelector('a.download')?.click()}
function gltfExportLive(){
  return {enabled:online.value&&state.value?.gltfExportEnabled===true&&!busy.value&&!previewing.value&&pendingFrame.value===null,
    revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value,objects:objectSelection.value.selected}
}
const gltfExportMenuAvailable=computed(()=>!gltfExportState.value.open&&!!captureGltfExportScope(gltfExportLive()))
const gltfExportController=createGltfExportController({
  getLive:gltfExportLive,
  request:(data,{signal})=>fetch('/api/export-gltf',{method:'POST',cache:'no-store',signal,
    headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(data)}),
  download:result=>{downloadGltfExport(result);status.value='å·²è¯·æ±‚ä¸‹è½½ '+result.filename+' Â· æœªä¿®æ”¹é¡¹ç›®'},
  onState:next=>{gltfExportState.value=next}
})
function openGltfExport(){
  if(!gltfExportMenuAvailable.value||shapeCageOwner||shapeEvaluationOwner||modePieModalPresent(false,'gltf-export',true)||vp?.hasGrab())return false
  return gltfExportController.open()
}
function setGltfExportOpen(open){if(!open)gltfExportController.close()}
watch(()=>[online.value,busy.value,state.value?.gltfExportEnabled,state.value?.revision,vertexGroupDocumentEpoch.value,workspace.value,
  objectSelection.value,previewing.value,pendingFrame.value],()=>gltfExportController.observe(),{flush:'sync'})
onUnmounted(()=>gltfExportController.close())
function meshFormatExportLive(){
  return {enabled:online.value&&state.value?.meshFormatExportEnabled===true&&!busy.value&&!previewing.value&&pendingFrame.value===null,
    revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value,objects:objectSelection.value.selected}
}
const meshFormatExportMenuAvailable=computed(()=>!meshFormatExportState.value.open&&!!captureMeshFormatExportScope(meshFormatExportLive()))
const meshFormatExportController=createMeshFormatExportController({
  getLive:meshFormatExportLive,
  request:(data,{signal})=>fetch('/api/export-mesh-format',{method:'POST',cache:'no-store',signal,
    headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(data)}),
  download:result=>{downloadMeshFormatExport(result);status.value='å·²è¯·æ±‚ä¸‹è½½ '+result.filename+' Â· æœªä¿®æ”¹é¡¹ç›®'},
  onState:next=>{meshFormatExportState.value=next}
})
function openMeshFormatExport(format='OBJ'){
  if(!meshFormatExportMenuAvailable.value||shapeCageOwner||shapeEvaluationOwner||modePieModalPresent(false,'mesh-format-export',true)||vp?.hasGrab())return false
  return meshFormatExportController.open(format)
}
function setMeshFormatExportOpen(open){if(!open)meshFormatExportController.close()}
watch(()=>[online.value,busy.value,state.value?.meshFormatExportEnabled,state.value?.revision,vertexGroupDocumentEpoch.value,workspace.value,
  objectSelection.value,previewing.value,pendingFrame.value],()=>meshFormatExportController.observe(),{flush:'sync'})
onUnmounted(()=>meshFormatExportController.close())
const namedBlendOpen=ref(false),namedBlendDraft=ref(''),namedBlendRev=ref(null)
const namedBlendHistory=ref(false),namedBlendSlot=ref(null)
const namedBlendSlotOK=computed(()=>!namedBlendHistory.value||Number.isInteger(namedBlendSlot.value)&&namedBlendSlot.value>=0&&namedBlendSlot.value<(state.value?.history?.length||0))
const namedBlendSafe=computed(()=>blendDownloadName(namedBlendDraft.value))
const namedBlendIsCurrent=computed(()=>online.value&&!busy.value&&namedBlendRev.value===state.value?.revision)
function openNamedBlend(history=false){
  if(gltfExportOpen.value||meshFormatExportOpen.value)return
  if(!online.value||busy.value||!state.value||history&&!state.value.history?.length)return
  namedBlendHistory.value=history
  namedBlendSlot.value=history?state.value.cursor:null
  namedBlendRev.value=state.value.revision
  namedBlendDraft.value=history?'åŽ†å²å­˜æ¡£':'model-r'+state.value.revision
  namedBlendOpen.value=true
}
function downloadNamedBlend(){
  if(!namedBlendOpen.value||meshFormatExportOpen.value||gltfExportOpen.value||!namedBlendSafe.value||!namedBlendIsCurrent.value||!namedBlendSlotOK.value)return
  const link=document.createElement('a')
  const params=new URLSearchParams({name:namedBlendSafe.value,rev:String(namedBlendRev.value)})
  if(namedBlendHistory.value)params.set('slot',String(namedBlendSlot.value))
  link.href='/api/download?'+params
  link.download=namedBlendSafe.value
  document.body.append(link);link.click();link.remove()
  namedBlendOpen.value=false
  status.value='å·²è¯·æ±‚ä¸‹è½½ '+namedBlendSafe.value+' Â· æœªä¿®æ”¹é¡¹ç›®'
}

function eye(o){return edit('visibility',{target:o.name,hidden:!o.viewportHidden})}
function renderEye(o){return edit('render_visibility',{target:o.name,hidden:!o.renderHidden})}
function gizmoPlace(e){
  const point=gizmo.value[e.id]
  return point?{left:point[0]+'px',top:point[1]+'px',zIndex:point[2],'--axis-color':e.c}:null
}
function objectKind(k){return ({MESH:'treeMesh',CAMERA:'treeCamera',LIGHT:'treeLight',EMPTY:'treeEmpty'})[k]||'face'}
function areaName(a){return nativeNames[a.ui]||nativeNames[a.kind]||a.ui}
function setTool(t){if(numericTransform.value)return;tool.value=tool.value===t?'select':t;if(t==='place'){mode.value='v';sel.value=[]}}
const pivotOverride=ref(null)
const cursorWorld=computed(()=>{
  const p=state.value?.transformPivot?.cursorWorld
  return Array.isArray(p)&&p.length===3&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<=10000)?p:null
})
// Initial interactive primitives are fixed-aspect placements in actual
// top orthographic view, on the world XY plane at cursor Z.
const cubePlacementIntent=shallowRef(null)
const cubePlacementAspect=ref('FIXED'),editCubePlacementAspect=ref('FIXED'),editCylinderPlacementAspect=ref('FIXED'),editConePlacementAspect=ref('FIXED'),cylinderPlacementAspect=ref('FIXED'),conePlacementAspect=ref('FIXED'),primitiveHeightDraft=shallowRef(null),primitiveHeight=ref(1)
const primitiveHeightName=computed(()=>(primitiveHeightDraft.value?.scope??cubePlacementIntent.value)?.independentCylinder?'åœ†æŸ±ä½“':'é•¿æ–¹ä½“')
const primitiveHeightResult=computed(()=>primitiveHeightDraft.value?.scope.independentCylinder?
  cylinderHeightSpec(primitiveHeightDraft.value.footprint,primitiveHeight.value):
  boxPlacementSpec(primitiveHeightDraft.value?.footprint,primitiveHeight.value))
function changePrimitivePlacementAspect(e,kind){
  if(display.value==='edit'){
    const aspect=e.target.value
    const supported=kind==='cube'&&Object.hasOwn(cardinalEditBoxPlacement,camera.value)||kind==='cylinder'&&Object.hasOwn(cardinalEditCylinderDepthPlacement,camera.value)||kind==='cone'&&Object.hasOwn(cardinalEditConeDepthPlacement,camera.value)
    if(!supported||!['FIXED','MOUSE'].includes(aspect)||!cubePlacementScope()||activePrimitivePlacement.value!==kind)return
    cancelCubePlacement();if(kind==='cube')editCubePlacementAspect.value=aspect;else if(kind==='cylinder')editCylinderPlacementAspect.value=aspect;else editConePlacementAspect.value=aspect;activateCubePlacement(kind,false);return
  }
  const aspect=e.target.value,allowed=kind==='cube'?['FIXED','BOX','MOUSE']:kind==='cylinder'?['FIXED','INDEPENDENT','MOUSE']:kind==='cone'?['FIXED','MOUSE']:[]
  if((camera.value!=='top'&&!(Object.hasOwn(cardinalObjectBoxPlacement,camera.value)&&(kind==='cube'&&aspect!=='BOX'||kind==='cylinder'&&aspect!=='INDEPENDENT'||kind==='cone')))||!allowed.includes(aspect)||!cubePlacementScope()||activePrimitivePlacement.value!==kind||primitiveHeightDraft.value)return
  cancelCubePlacement()
  if(kind==='cube')cubePlacementAspect.value=aspect
  else if(kind==='cylinder')cylinderPlacementAspect.value=aspect
  else conePlacementAspect.value=aspect
  activateCubePlacement(kind,false)
}

const primitivePlacementTools={cube:'cube-add',uv_sphere:'sphere-add',cylinder:'cylinder-add',cone:'cone-add',ico_sphere:'ico-add'}
const primitivePlacementLabels={cube:'ç«‹æ–¹ä½“',uv_sphere:'UV çƒä½“',cylinder:'åœ†æŸ±ä½“',cone:'åœ†é”¥ä½“',ico_sphere:'æ£±è§’çƒ'}
const activePrimitivePlacement=computed(()=>Object.keys(primitivePlacementTools).find(k=>primitivePlacementTools[k]===tool.value)??null)
const cardinalObjectBoxPlacement={
  front:{label:'å‰è§†',plane:'XZ',axis:1,sign:-1,marker:'FRONT_ORTHO_OBJECT_BOX',rotation:[90,-90,0],worldKeys:['depth','height','width']},
  side:{label:'å³è§†',plane:'YZ',axis:0,sign:1,marker:'RIGHT_ORTHO_OBJECT_BOX',rotation:[90,0,90],worldKeys:['height','width','depth']},
  back:{label:'åŽè§†',plane:'XZ',axis:1,sign:1,marker:'BACK_ORTHO_OBJECT_BOX',rotation:[-90,-90,0],worldKeys:['depth','height','width']},
  left:{label:'å·¦è§†',plane:'YZ',axis:0,sign:-1,marker:'LEFT_ORTHO_OBJECT_BOX',rotation:[-90,0,90],worldKeys:['height','width','depth']},
  bottom:{label:'åº•è§†',plane:'XY',axis:2,sign:-1,marker:'BOTTOM_ORTHO_OBJECT_BOX',rotation:[180,0,0],worldKeys:['width','depth','height']}
}
const oppositePlacementView={front:'back',back:'front',side:'left',left:'side',bottom:'top',top:'bottom'}
function awayPlacementRotation(view,towards){
  return view==='bottom'?[0,0,0]:towards[oppositePlacementView[view]].rotation
}
const cardinalEditBoxPlacement={
  top:{label:'é¡¶è§†',plane:'XY',axis:2,sign:1,marker:'TOP_ORTHO_EDIT_BOX',rotation:[0,0,0],worldKeys:['width','depth','height']},
  front:{...cardinalObjectBoxPlacement.front,marker:'FRONT_ORTHO_EDIT_BOX'},
  side:{...cardinalObjectBoxPlacement.side,marker:'RIGHT_ORTHO_EDIT_BOX'},
  back:{...cardinalObjectBoxPlacement.back,marker:'BACK_ORTHO_EDIT_BOX'},
  left:{...cardinalObjectBoxPlacement.left,marker:'LEFT_ORTHO_EDIT_BOX'},
  bottom:{...cardinalObjectBoxPlacement.bottom,marker:'BOTTOM_ORTHO_EDIT_BOX'}
}
const cardinalObjectSpherePlacement={
  front:{label:'å‰è§†',plane:'XZ',axis:1,sign:-1,marker:'FRONT_ORTHO_OBJECT_UV_SPHERE',rotation:[90,-90,0]},
  side:{label:'å³è§†',plane:'YZ',axis:0,sign:1,marker:'RIGHT_ORTHO_OBJECT_UV_SPHERE',rotation:[90,0,90]},
  back:{label:'åŽè§†',plane:'XZ',axis:1,sign:1,marker:'BACK_ORTHO_OBJECT_UV_SPHERE',rotation:[-90,-90,0]},
  left:{label:'å·¦è§†',plane:'YZ',axis:0,sign:-1,marker:'LEFT_ORTHO_OBJECT_UV_SPHERE',rotation:[-90,0,90]},
  bottom:{label:'åº•è§†',plane:'XY',axis:2,sign:-1,marker:'BOTTOM_ORTHO_OBJECT_UV_SPHERE',rotation:[180,0,0]}
}
const cardinalObjectCylinderPlacement={
  front:{...cardinalObjectSpherePlacement.front,marker:'FRONT_ORTHO_OBJECT_CYLINDER'},
  side:{...cardinalObjectSpherePlacement.side,marker:'RIGHT_ORTHO_OBJECT_CYLINDER'},
  back:{...cardinalObjectSpherePlacement.back,marker:'BACK_ORTHO_OBJECT_CYLINDER'},
  left:{...cardinalObjectSpherePlacement.left,marker:'LEFT_ORTHO_OBJECT_CYLINDER'},
  bottom:{...cardinalObjectSpherePlacement.bottom,marker:'BOTTOM_ORTHO_OBJECT_CYLINDER'}
}
const cardinalObjectConePlacement={
  front:{...cardinalObjectSpherePlacement.front,marker:'FRONT_ORTHO_OBJECT_CONE'},
  side:{...cardinalObjectSpherePlacement.side,marker:'RIGHT_ORTHO_OBJECT_CONE'},
  back:{...cardinalObjectSpherePlacement.back,marker:'BACK_ORTHO_OBJECT_CONE'},
  left:{...cardinalObjectSpherePlacement.left,marker:'LEFT_ORTHO_OBJECT_CONE'},
  bottom:{...cardinalObjectSpherePlacement.bottom,marker:'BOTTOM_ORTHO_OBJECT_CONE'}
}
const cardinalObjectIcoSpherePlacement={
  front:{...cardinalObjectSpherePlacement.front,marker:'FRONT_ORTHO_OBJECT_ICO_SPHERE'},
  side:{...cardinalObjectSpherePlacement.side,marker:'RIGHT_ORTHO_OBJECT_ICO_SPHERE'},
  back:{...cardinalObjectSpherePlacement.back,marker:'BACK_ORTHO_OBJECT_ICO_SPHERE'},
  left:{...cardinalObjectSpherePlacement.left,marker:'LEFT_ORTHO_OBJECT_ICO_SPHERE'},
  bottom:{...cardinalObjectSpherePlacement.bottom,marker:'BOTTOM_ORTHO_OBJECT_ICO_SPHERE'}
}
const objectPrimitivePlacementKinds=computed(()=>camera.value==='top'||Object.hasOwn(cardinalObjectIcoSpherePlacement,camera.value)?Object.keys(primitivePlacementTools):[])
const cardinalEditCubePlacement={
  front:{...cardinalObjectSpherePlacement.front,marker:'FRONT_ORTHO_EDIT_CUBE'},
  side:{...cardinalObjectSpherePlacement.side,marker:'RIGHT_ORTHO_EDIT_CUBE'},
  back:{...cardinalObjectSpherePlacement.back,marker:'BACK_ORTHO_EDIT_CUBE'},
  left:{...cardinalObjectSpherePlacement.left,marker:'LEFT_ORTHO_EDIT_CUBE'},
  bottom:{...cardinalObjectSpherePlacement.bottom,marker:'BOTTOM_ORTHO_EDIT_CUBE'}
}
const cardinalEditSpherePlacement={
  front:{...cardinalObjectSpherePlacement.front,marker:'FRONT_ORTHO_EDIT_UV_SPHERE'},
  side:{...cardinalObjectSpherePlacement.side,marker:'RIGHT_ORTHO_EDIT_UV_SPHERE'},
  back:{...cardinalObjectSpherePlacement.back,marker:'BACK_ORTHO_EDIT_UV_SPHERE'},
  left:{...cardinalObjectSpherePlacement.left,marker:'LEFT_ORTHO_EDIT_UV_SPHERE'},
  bottom:{...cardinalObjectSpherePlacement.bottom,marker:'BOTTOM_ORTHO_EDIT_UV_SPHERE'}
}
const cardinalEditIcoSpherePlacement={
  front:{...cardinalObjectSpherePlacement.front,marker:'FRONT_ORTHO_EDIT_ICO_SPHERE'},
  side:{...cardinalObjectSpherePlacement.side,marker:'RIGHT_ORTHO_EDIT_ICO_SPHERE'},
  back:{...cardinalObjectSpherePlacement.back,marker:'BACK_ORTHO_EDIT_ICO_SPHERE'},
  left:{...cardinalObjectSpherePlacement.left,marker:'LEFT_ORTHO_EDIT_ICO_SPHERE'},
  bottom:{...cardinalObjectSpherePlacement.bottom,marker:'BOTTOM_ORTHO_EDIT_ICO_SPHERE'}
}
const cardinalEditCylinderPlacement={
  front:{...cardinalObjectSpherePlacement.front,marker:'FRONT_ORTHO_EDIT_CYLINDER'},
  side:{...cardinalObjectSpherePlacement.side,marker:'RIGHT_ORTHO_EDIT_CYLINDER'},
  back:{...cardinalObjectSpherePlacement.back,marker:'BACK_ORTHO_EDIT_CYLINDER'},
  left:{...cardinalObjectSpherePlacement.left,marker:'LEFT_ORTHO_EDIT_CYLINDER'},
  bottom:{...cardinalObjectSpherePlacement.bottom,marker:'BOTTOM_ORTHO_EDIT_CYLINDER'}
}
const cardinalEditCylinderDepthPlacement={
  top:{label:'é¡¶è§†',plane:'XY',axis:2,sign:1,marker:'TOP_ORTHO_EDIT_CYLINDER_DEPTH',rotation:[0,0,0]},
  front:{...cardinalEditCylinderPlacement.front,marker:'FRONT_ORTHO_EDIT_CYLINDER_DEPTH'},
  side:{...cardinalEditCylinderPlacement.side,marker:'RIGHT_ORTHO_EDIT_CYLINDER_DEPTH'},
  back:{...cardinalEditCylinderPlacement.back,marker:'BACK_ORTHO_EDIT_CYLINDER_DEPTH'},
  left:{...cardinalEditCylinderPlacement.left,marker:'LEFT_ORTHO_EDIT_CYLINDER_DEPTH'},
  bottom:{...cardinalEditCylinderPlacement.bottom,marker:'BOTTOM_ORTHO_EDIT_CYLINDER_DEPTH'}
}
const cardinalEditConePlacement={
  front:{...cardinalObjectSpherePlacement.front,marker:'FRONT_ORTHO_EDIT_CONE'},
  side:{...cardinalObjectSpherePlacement.side,marker:'RIGHT_ORTHO_EDIT_CONE'},
  back:{...cardinalObjectSpherePlacement.back,marker:'BACK_ORTHO_EDIT_CONE'},
  left:{...cardinalObjectSpherePlacement.left,marker:'LEFT_ORTHO_EDIT_CONE'},
  bottom:{...cardinalObjectSpherePlacement.bottom,marker:'BOTTOM_ORTHO_EDIT_CONE'}
}
const cardinalEditConeDepthPlacement={
  top:{label:'é¡¶è§†',plane:'XY',axis:2,sign:1,marker:'TOP_ORTHO_EDIT_CONE_DEPTH',rotation:[0,0,0]},
  front:{...cardinalEditConePlacement.front,marker:'FRONT_ORTHO_EDIT_CONE_DEPTH'},
  side:{...cardinalEditConePlacement.side,marker:'RIGHT_ORTHO_EDIT_CONE_DEPTH'},
  back:{...cardinalEditConePlacement.back,marker:'BACK_ORTHO_EDIT_CONE_DEPTH'},
  left:{...cardinalEditConePlacement.left,marker:'LEFT_ORTHO_EDIT_CONE_DEPTH'},
  bottom:{...cardinalEditConePlacement.bottom,marker:'BOTTOM_ORTHO_EDIT_CONE_DEPTH'}
}
const editPrimitivePlacementKinds=computed(()=>{
  if(!writable.value||!mesh.value||mesh.value.objectGrabBlock!==null)return []
  if(Object.hasOwn(cardinalEditCubePlacement,camera.value))return editCubeTranslationMatrix(mesh.value.matrix)||editCubeSimilarityMatrix(mesh.value.matrix,mesh.value.scale)?(Object.hasOwn(cardinalEditConePlacement,camera.value)?['cube','uv_sphere','ico_sphere','cylinder','cone']:['cube','uv_sphere','ico_sphere','cylinder']):[]
  if(camera.value!=='top')return []
  if(editCubeTranslationMatrix(mesh.value.matrix))return ['cube','uv_sphere','ico_sphere','cylinder','cone']
  return editCubeSimilarityMatrix(mesh.value.matrix,mesh.value.scale)?['cube','uv_sphere','ico_sphere','cylinder','cone']:[]
})
const editPrimitivePlacementBlock=computed(()=>{
  if(!writable.value||!mesh.value||mesh.value.objectGrabBlock!==null)return mesh.value?.objectGrabBlock||'è¯·é€‰æ‹©æ™®é€šã€å¯å†™ã€å•ä¸ªæœ¬åœ°ç‹¬å ç½‘æ ¼'
  const cardinal=Object.hasOwn(cardinalEditCubePlacement,camera.value)
  if((camera.value!=='top'&&!cardinal)||projection.value!=='ortho'||shading.value!=='SOLID')return 'æŒ‰ Num7 è¿›å…¥é¡¶è§†æ­£äº¤å®žå¿ƒè§†å›¾ï¼Œæˆ–å…¶å®ƒæ ‡å‡†æ­£äº¤è§†è§’ä½¿ç”¨å¹³ç§»æˆ–æ—‹è½¬ï¼‹æ­£å‡åŒ€ç¼©æ”¾å¯¹è±¡çš„å›ºå®šç«‹æ–¹ä½“'
  if(!editPrimitivePlacementKinds.value.length)return cardinal?'éžé¡¶æ­£äº¤ç¼–è¾‘æ‹–æ”¾ä»…æ”¯æŒå¹³ç§»æˆ–æ—‹è½¬ï¼‹æ­£å‡åŒ€ç¼©æ”¾ï¼Œä¸æ”¯æŒéžå‡åŒ€ã€è´Ÿç¼©æ”¾æˆ–å‰ªåˆ‡':'ç¼–è¾‘æ‹–æ”¾ä¸æ”¯æŒéžå‡åŒ€ç¼©æ”¾ã€è´Ÿç¼©æ”¾æˆ–å‰ªåˆ‡ï¼›äº”ç§åŸºç¡€å‡ ä½•ä½“å¯ç”¨æ—‹è½¬ä¸Žæ­£å‡åŒ€ç¼©æ”¾'
  return null
})
const cubePlacementAvailable=computed(()=>online.value&&!!state.value&&!busy.value&&
  (display.value==='object'&&objectPrimitivePlacementKinds.value.length>0||display.value==='edit'&&editPrimitivePlacementBlock.value===null&&['select','cube-add','sphere-add','ico-add','cylinder-add','cone-add'].includes(tool.value))&&
  !previewing.value&&!inCamera.value&&!localTarget.value&&!readOnlyObject.value&&!modelLocked.value&&
  !numericTransform.value&&!objectDeleteOpen.value&&shading.value==='SOLID'&&(camera.value==='top'||display.value==='object'&&['front','side','back','left','bottom'].includes(camera.value)||display.value==='edit'&&Object.hasOwn(cardinalEditCubePlacement,camera.value))&&
  projection.value==='ortho'&&!!cursorWorld.value&&['select','cube-add','sphere-add','cylinder-add','cone-add','ico-add'].includes(tool.value)&&!vp?.hasGrab())
function cubePlacementScope(){
  const s=cubePlacementIntent.value
  return s&&cubePlacementAvailable.value&&tool.value===primitivePlacementTools[s.kind]&&s.state===state.value&&
    s.workspace===workspace.value&&s.selection===objectSelection.value&&s.host===host.value&&
    s.cursor===cursorWorld.value&&s.display===display.value&&s.view===camera.value&&(s.display!=='object'||objectPrimitivePlacementKinds.value.includes(s.kind))&&(s.display!=='edit'||editPrimitivePlacementKinds.value.includes(s.kind)&&s.editMode===mode.value&&s.oldSelection.length===sel.value.length&&s.oldSelection.every((id,i)=>id===sel.value[i])&&s.object===name.value)?s:null
}
function cancelCubePlacement(message='å‡ ä½•ä½“æ”¾ç½®å·²å–æ¶ˆ'){
  if(!cubePlacementIntent.value)return
  cubePlacementIntent.value=null;primitiveHeightDraft.value=null;vp?.clearCubePlacement()
  if(activePrimitivePlacement.value)tool.value='select'
  status.value=message+' Â· æœªå†™å…¥å­˜æ¡£'
}
function activateCubePlacement(kind='cube',toggle=true){
  if(!Object.hasOwn(primitivePlacementTools,kind)||!cubePlacementAvailable.value||modePieModalPresent()||!vp||display.value==='edit'&&!editPrimitivePlacementKinds.value.includes(kind)||display.value==='object'&&!objectPrimitivePlacementKinds.value.includes(kind))return
  if(activePrimitivePlacement.value===kind){
    if(toggle)cancelCubePlacement()
    else host.value?.querySelector('canvas')?.focus({preventScroll:true})
    return
  }
  if(activePrimitivePlacement.value)cancelCubePlacement()
  const frontFixed=camera.value==='front'&&(display.value==='object'&&['cube','uv_sphere','cylinder','cone','ico_sphere'].includes(kind)||display.value==='edit'&&['cube','uv_sphere','ico_sphere','cylinder','cone'].includes(kind))
  const rightFixed=camera.value==='side'&&(display.value==='object'&&['cube','uv_sphere','cylinder','cone','ico_sphere'].includes(kind)||display.value==='edit'&&['cube','uv_sphere','ico_sphere','cylinder','cone'].includes(kind))
  const backFixed=camera.value==='back'&&(display.value==='object'&&['cube','uv_sphere','cylinder','cone','ico_sphere'].includes(kind)||display.value==='edit'&&['cube','uv_sphere','ico_sphere','cylinder','cone'].includes(kind))
  const leftFixed=camera.value==='left'&&(display.value==='object'&&['cube','uv_sphere','cylinder','cone','ico_sphere'].includes(kind)||display.value==='edit'&&['cube','uv_sphere','ico_sphere','cylinder','cone'].includes(kind))
  const bottomFixed=camera.value==='bottom'&&(display.value==='object'&&['cube','uv_sphere','cylinder','cone','ico_sphere'].includes(kind)||display.value==='edit'&&['cube','uv_sphere','ico_sphere','cylinder','cone'].includes(kind))
  cubePlacementIntent.value=Object.freeze({state:state.value,workspace:workspace.value,selection:objectSelection.value,
    host:host.value,cursor:cursorWorld.value,baseX:cursorWorld.value[0],baseZ:cursorWorld.value[2],baseY:cursorWorld.value[1],view:camera.value,frontFixed,rightFixed,backFixed,leftFixed,bottomFixed,kind,display:display.value,editMode:mode.value,oldSelection:Object.freeze([...sel.value]),object:name.value,
    rectangle:kind==='cube'&&(display.value==='object'&&(camera.value==='top'&&cubePlacementAspect.value!=='FIXED'||Object.hasOwn(cardinalObjectBoxPlacement,camera.value)&&cubePlacementAspect.value==='MOUSE')||display.value==='edit'&&Object.hasOwn(cardinalEditBoxPlacement,camera.value)&&editCubePlacementAspect.value==='MOUSE'),
    independentCylinder:kind==='cylinder'&&(display.value==='object'&&(camera.value==='top'&&cylinderPlacementAspect.value!=='FIXED'||Object.hasOwn(cardinalObjectCylinderPlacement,camera.value)&&cylinderPlacementAspect.value==='MOUSE')||display.value==='edit'&&Object.hasOwn(cardinalEditCylinderDepthPlacement,camera.value)&&editCylinderPlacementAspect.value==='MOUSE'),
    mouseDepth:display.value==='object'&&(kind==='cube'&&cubePlacementAspect.value==='MOUSE'&&(camera.value==='top'||Object.hasOwn(cardinalObjectBoxPlacement,camera.value))||kind==='cylinder'&&cylinderPlacementAspect.value==='MOUSE'&&(camera.value==='top'||Object.hasOwn(cardinalObjectCylinderPlacement,camera.value))||kind==='cone'&&conePlacementAspect.value==='MOUSE'&&(camera.value==='top'||Object.hasOwn(cardinalObjectConePlacement,camera.value)))||display.value==='edit'&&(kind==='cube'&&Object.hasOwn(cardinalEditBoxPlacement,camera.value)&&editCubePlacementAspect.value==='MOUSE'||kind==='cylinder'&&Object.hasOwn(cardinalEditCylinderDepthPlacement,camera.value)&&editCylinderPlacementAspect.value==='MOUSE'||kind==='cone'&&Object.hasOwn(cardinalEditConeDepthPlacement,camera.value)&&editConePlacementAspect.value==='MOUSE')})
  tool.value=primitivePlacementTools[kind]
  const sphereCardinal=display.value==='object'&&kind==='uv_sphere'?cardinalObjectSpherePlacement[camera.value]:null
  const cardinalAxis=sphereCardinal?'XYZ'[sphereCardinal.axis]:''
  const cylinderCardinal=display.value==='object'&&kind==='cylinder'?cardinalObjectCylinderPlacement[camera.value]:null
  const coneCardinal=display.value==='object'&&kind==='cone'?cardinalObjectConePlacement[camera.value]:null
  const icoCardinal=display.value==='object'&&kind==='ico_sphere'?cardinalObjectIcoSpherePlacement[camera.value]:null
  const editCardinal=display.value==='edit'&&kind==='cube'?cardinalEditCubePlacement[camera.value]:null
  const editSphereCardinal=display.value==='edit'&&kind==='uv_sphere'?cardinalEditSpherePlacement[camera.value]:null
  const editIcoCardinal=display.value==='edit'&&kind==='ico_sphere'?cardinalEditIcoSpherePlacement[camera.value]:null
  const editCylinderCardinal=display.value==='edit'&&kind==='cylinder'?cardinalEditCylinderPlacement[camera.value]:null
  const editConeCardinal=display.value==='edit'&&kind==='cone'?cardinalEditConePlacement[camera.value]:null
  const boxCardinal=kind==='cube'&&display.value==='object'&&cubePlacementIntent.value.mouseDepth?cardinalObjectBoxPlacement[camera.value]:null
  const editBoxCardinal=kind==='cube'&&display.value==='edit'&&cubePlacementIntent.value.mouseDepth?cardinalEditBoxPlacement[camera.value]:null
  const editCylinderDepth=kind==='cylinder'&&display.value==='edit'&&cubePlacementIntent.value.mouseDepth?cardinalEditCylinderDepthPlacement[camera.value]:null
  const editConeDepth=kind==='cone'&&display.value==='edit'&&cubePlacementIntent.value.mouseDepth?cardinalEditConeDepthPlacement[camera.value]:null
  status.value=editConeDepth?'æ ‡å‡†'+editConeDepth.label+'æ­£äº¤ç¼–è¾‘åœ†é”¥ä½“ï¼šæ¸¸æ ‡ '+'XYZ'[editConeDepth.axis]+' å¹³é¢æ‹–åœ†å½¢åº•ï¼Œé‡Šæ”¾é”å®šï¼Œå‘å±å¹•å³ä¸Šå®šé¡¶å°–æœ '+(editConeDepth.sign>0?'+':'âˆ’')+'XYZ'[editConeDepth.axis]+' æ·±åº¦ï¼›å†æ¬¡æŒ‰å·¦é”®åŽŸç”Ÿè¿½åŠ å¹¶é€‰æ‹©æ–°å…ƒç´ ï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':editCylinderDepth?'æ ‡å‡†'+editCylinderDepth.label+'æ­£äº¤ç¼–è¾‘åœ†æŸ±ä½“ï¼šæ¸¸æ ‡ '+'XYZ'[editCylinderDepth.axis]+' å¹³é¢æ‹–åœ†å½¢åº•ï¼Œé‡Šæ”¾é”å®šï¼Œå‘å±å¹•å³ä¸Šå®šæœ '+(editCylinderDepth.sign>0?'+':'âˆ’')+'XYZ'[editCylinderDepth.axis]+' æ·±åº¦ï¼›å†æ¬¡æŒ‰å·¦é”®åŽŸç”Ÿè¿½åŠ å¹¶é€‰æ‹©æ–°å…ƒç´ ï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':editBoxCardinal?'æ ‡å‡†'+editBoxCardinal.label+'æ­£äº¤ç¼–è¾‘é•¿æ–¹ä½“ï¼šæ¸¸æ ‡ '+'XYZ'[editBoxCardinal.axis]+' å¹³é¢æ‹–ç‹¬ç«‹ '+editBoxCardinal.plane+' çŸ©å½¢ï¼Œé‡Šæ”¾é”å®šï¼Œå‘å±å¹•å³ä¸Šå®šæœ '+(editBoxCardinal.sign>0?'+':'âˆ’')+'XYZ'[editBoxCardinal.axis]+' æ·±åº¦ï¼›å†æ¬¡æŒ‰å·¦é”®åŽŸç”Ÿè¿½åŠ å¹¶é€‰æ‹©æ–°å…ƒç´ ï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':coneCardinal&&cubePlacementIntent.value.mouseDepth?'æ ‡å‡†'+coneCardinal.label+'æ­£äº¤åœ†é”¥ä½“ï¼šåœ¨æ¸¸æ ‡ '+'XYZ'[coneCardinal.axis]+' å¹³é¢æ‹–åœ†å½¢åº•ï¼Œé‡Šæ”¾é”å®šï¼Œå†å‘å±å¹•å³ä¸Šç§»åŠ¨é¼ æ ‡å®šé¡¶å°–æœ '+(coneCardinal.sign>0?'+':'âˆ’')+'XYZ'[coneCardinal.axis]+' æ·±åº¦ï¼›å†æ¬¡æŒ‰å·¦é”®åŽŸç”Ÿåˆ›å»ºï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':cylinderCardinal&&cubePlacementIntent.value.mouseDepth?'æ ‡å‡†'+cylinderCardinal.label+'æ­£äº¤åœ†æŸ±ä½“ï¼šåœ¨æ¸¸æ ‡ '+'XYZ'[cylinderCardinal.axis]+' å¹³é¢æ‹–åœ†å½¢åº•ï¼Œé‡Šæ”¾é”å®šï¼Œå†å‘å±å¹•å³ä¸Šç§»åŠ¨é¼ æ ‡å®š '+(cylinderCardinal.sign>0?'+':'âˆ’')+'XYZ'[cylinderCardinal.axis]+' æ·±åº¦ï¼›å†æ¬¡æŒ‰å·¦é”®åŽŸç”Ÿåˆ›å»ºï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':boxCardinal?'æ ‡å‡†'+boxCardinal.label+'æ­£äº¤é•¿æ–¹ä½“ï¼šåœ¨æ¸¸æ ‡ '+'XYZ'[boxCardinal.axis]+' å¹³é¢æ‹–ç‹¬ç«‹ '+boxCardinal.plane+' çŸ©å½¢ï¼Œé‡Šæ”¾é”å®šï¼Œå†å‘å±å¹•å³ä¸Šç§»åŠ¨é¼ æ ‡å®š '+(boxCardinal.sign>0?'+':'âˆ’')+'XYZ'[boxCardinal.axis]+' æ·±åº¦ï¼›å†æ¬¡æŒ‰å·¦é”®åŽŸç”Ÿåˆ›å»ºï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':editConeCardinal?'æ ‡å‡†'+editConeCardinal.label+'æ­£äº¤ç¼–è¾‘ç½‘æ ¼åœ†é”¥ä½“ï¼šæ¸¸æ ‡ '+'XYZ'[editConeCardinal.axis]+' å¹³é¢æ‹– '+editConeCardinal.plane+' åœ†å½¢åº•ï¼Œé¡¶å°–æœ '+(editConeCardinal.sign>0?'+':'âˆ’')+'XYZ'[editConeCardinal.axis]+' å»¶ä¼¸åº•ç›´å¾„ï¼›é¡¶åŠå¾„0ã€32è¾¹ã€NGONï¼Œæ¾å¼€åŽŸç”Ÿè¿½åŠ å¹¶é€‰æ‹©æ–°å…ƒç´ ï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':editCylinderCardinal?'æ ‡å‡†'+editCylinderCardinal.label+'æ­£äº¤ç¼–è¾‘ç½‘æ ¼åœ†æŸ±ä½“ï¼šæ¸¸æ ‡ '+'XYZ'[editCylinderCardinal.axis]+' å¹³é¢æ‹– '+editCylinderCardinal.plane+' åœ†å½¢åº•ï¼Œæœ '+(editCylinderCardinal.sign>0?'+':'âˆ’')+'XYZ'[editCylinderCardinal.axis]+' å»¶ä¼¸ç›´å¾„ï¼›32è¾¹ã€NGONï¼Œæ¾å¼€åŽŸç”Ÿè¿½åŠ å¹¶é€‰æ‹©æ–°å…ƒç´ ï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':editIcoCardinal?'æ ‡å‡†'+editIcoCardinal.label+'æ­£äº¤ç¼–è¾‘ç½‘æ ¼æ£±è§’çƒï¼šæ¸¸æ ‡ '+'XYZ'[editIcoCardinal.axis]+' å¹³é¢æ‹– '+editIcoCardinal.plane+' åä¹‰åœ†å½¢ï¼Œæœ '+(editIcoCardinal.sign>0?'+':'âˆ’')+'XYZ'[editIcoCardinal.axis]+' åç§»åŠå¾„ï¼›ç»†åˆ†2ï¼Œéžå®žé™…å¤šè¾¹å½¢è½®å»“ï¼Œæ¾å¼€åŽŸç”Ÿè¿½åŠ å¹¶é€‰æ‹©æ–°å…ƒç´ ï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':editSphereCardinal?'æ ‡å‡†'+editSphereCardinal.label+'æ­£äº¤ç¼–è¾‘ç½‘æ ¼ UV çƒä½“ï¼šæ¸¸æ ‡ '+'XYZ'[editSphereCardinal.axis]+' å¹³é¢æ‹– '+editSphereCardinal.plane+' åœ†å½¢ï¼Œæœ '+(editSphereCardinal.sign>0?'+':'âˆ’')+'XYZ'[editSphereCardinal.axis]+' åç§»åŠå¾„ï¼Œå›ºå®š32Ã—16ï¼›æ¾å¼€åŽŸç”Ÿè¿½åŠ å¹¶é€‰æ‹©æ–°å…ƒç´ ï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':editCardinal?'æ ‡å‡†'+editCardinal.label+'æ­£äº¤ç¼–è¾‘ç½‘æ ¼å›ºå®šç«‹æ–¹ä½“ï¼šæ¸¸æ ‡ '+'XYZ'[editCardinal.axis]+' å¹³é¢æ‹– '+editCardinal.plane+' æ–¹å½¢ï¼Œæœ '+(editCardinal.sign>0?'+':'âˆ’')+'XYZ'[editCardinal.axis]+' å»¶ä¼¸åŒé•¿åº¦ï¼›æ¾å¼€åŽŸç”Ÿè¿½åŠ å¹¶é€‰æ‹©æ–°å…ƒç´ ï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':icoCardinal?'æ ‡å‡†'+icoCardinal.label+'æ­£äº¤æ£±è§’çƒï¼šæ¸¸æ ‡ '+'XYZ'[icoCardinal.axis]+' å¹³é¢æ‹– '+icoCardinal.plane+' åä¹‰åœ†å½¢ï¼Œæœ '+(icoCardinal.sign>0?'+':'âˆ’')+'XYZ'[icoCardinal.axis]+' åç§»åŠå¾„ï¼›ç»†åˆ†2ï¼Œéžå®žé™…å¤šè¾¹å½¢è½®å»“ï¼Œæ¾å¼€åŽŸç”Ÿåˆ›å»ºï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':coneCardinal?'æ ‡å‡†'+coneCardinal.label+'æ­£äº¤å›ºå®šåœ†é”¥ä½“ï¼šæ¸¸æ ‡ '+'XYZ'[coneCardinal.axis]+' å¹³é¢æ‹– '+coneCardinal.plane+' åœ†å½¢åº•ï¼Œé¡¶å°–æœ '+(coneCardinal.sign>0?'+':'âˆ’')+'XYZ'[coneCardinal.axis]+' å»¶ä¼¸åº•ç›´å¾„ï¼›é¡¶åŠå¾„0ã€32è¾¹ã€NGONï¼Œæ¾å¼€åŽŸç”Ÿåˆ›å»ºï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':cylinderCardinal?'æ ‡å‡†'+cylinderCardinal.label+'æ­£äº¤å›ºå®šåœ†æŸ±ä½“ï¼šæ¸¸æ ‡ '+'XYZ'[cylinderCardinal.axis]+' å¹³é¢æ‹– '+cylinderCardinal.plane+' åœ†å½¢åº•ï¼Œæœ '+(cylinderCardinal.sign>0?'+':'âˆ’')+'XYZ'[cylinderCardinal.axis]+' å»¶ä¼¸ç›´å¾„é•¿åº¦ï¼›32è¾¹ã€NGONã€æ¾å¼€åŽŸç”Ÿåˆ›å»ºï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':sphereCardinal?'æ ‡å‡†'+sphereCardinal.label+'æ­£äº¤ UV çƒä½“ï¼šæ¸¸æ ‡ '+cardinalAxis+' å¹³é¢æ‹– '+sphereCardinal.plane+' åœ†å½¢ï¼Œæœ '+(sphereCardinal.sign>0?'+':'âˆ’')+cardinalAxis+' åç§»åŠå¾„ï¼Œå›ºå®š32Ã—16ï¼›æ¾å¼€åŽŸç”Ÿåˆ›å»ºï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':bottomFixed?'æ ‡å‡†åº•è§†æ­£äº¤å›ºå®šç«‹æ–¹ä½“ï¼šæ¸¸æ ‡ Z å¹³é¢æ‹– XY æ–¹å½¢ï¼Œæœè§†å›¾ï¼ˆâˆ’Zï¼‰å»¶ä¼¸åŒé•¿åº¦ï¼›æ¾å¼€åŽŸç”Ÿåˆ›å»ºï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':leftFixed?'æ ‡å‡†å·¦è§†æ­£äº¤å›ºå®šç«‹æ–¹ä½“ï¼šæ¸¸æ ‡ X å¹³é¢æ‹– YZ æ–¹å½¢ï¼Œæœè§†å›¾ï¼ˆâˆ’Xï¼‰å»¶ä¼¸åŒé•¿åº¦ï¼›æ¾å¼€åŽŸç”Ÿåˆ›å»ºï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':backFixed?'æ ‡å‡†åŽè§†æ­£äº¤å›ºå®šç«‹æ–¹ä½“ï¼šæ¸¸æ ‡ Y å¹³é¢æ‹– XZ æ–¹å½¢ï¼Œæœè§†å›¾ï¼ˆ+Yï¼‰å»¶ä¼¸åŒé•¿åº¦ï¼›æ¾å¼€åŽŸç”Ÿåˆ›å»ºï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':rightFixed?'æ ‡å‡†å³è§†æ­£äº¤å›ºå®šç«‹æ–¹ä½“ï¼šæ¸¸æ ‡ X å¹³é¢æ‹– YZ æ–¹å½¢ï¼Œæœè§†å›¾ï¼ˆ+Xï¼‰å»¶ä¼¸åŒé•¿åº¦ï¼›æ¾å¼€åŽŸç”Ÿåˆ›å»ºï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':frontFixed?'æ ‡å‡†å‰è§†æ­£äº¤å›ºå®šç«‹æ–¹ä½“ï¼šæ¸¸æ ‡ Y å¹³é¢æ‹– XZ æ–¹å½¢ï¼Œæœè§†å›¾ï¼ˆâˆ’Yï¼‰å»¶ä¼¸åŒé•¿åº¦ï¼›æ¾å¼€åŽŸç”Ÿåˆ›å»ºï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':display.value==='edit'?'ç¼–è¾‘ç½‘æ ¼å›ºå®š'+primitivePlacementLabels[kind]+'ï¼šé¡¶è§†æ­£äº¤æ¸¸æ ‡ Z å¹³é¢æ‹–åŠ¨ï¼Œæ¾å¼€åŽŸç”Ÿè¿½åŠ åˆ°å½“å‰ç½‘æ ¼å¹¶é€‰æ‹©æ–°å…ƒç´ ï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':cubePlacementIntent.value.mouseDepth?'é¡¶è§†æ­£äº¤'+(kind==='cube'?'é•¿æ–¹ä½“':primitivePlacementLabels[kind])+'ï¼šæ‹–åº•é¢ï¼Œé‡Šæ”¾é”å®šï¼Œ'+(kind==='cone'?'å‘å±å¹•å³ä¸Šå®š +Zï¼å·¦ä¸‹å®š âˆ’Z é¡¶å°–':'å‘å±å¹•å³ä¸Šå®š +Zï¼å·¦ä¸‹å®š âˆ’Z æ·±åº¦')+'ï¼Œå†æ¬¡æŒ‰å·¦é”®ç¡®è®¤ï¼›Escå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':cubePlacementIntent.value.rectangle?'é¡¶è§†æ­£äº¤é•¿æ–¹ä½“ï¼šæ‹–å‡ºç‹¬ç«‹å®½åº¦ X ä¸Žæ·±åº¦ Yï¼Œæ¾å¼€åŽè¾“å…¥é«˜åº¦ Z å¹¶ç¡®è®¤ Â· æœªå†™å…¥å­˜æ¡£':cubePlacementIntent.value.independentCylinder?'é¡¶è§†æ­£äº¤åœ†æŸ±ä½“ï¼šæ‹–å‡ºåœ†å½¢åº•é¢åŠå¾„ï¼Œæ¾å¼€åŽè¾“å…¥ç‹¬ç«‹é«˜åº¦ Z å¹¶ç¡®è®¤ Â· æœªå†™å…¥å­˜æ¡£':'é¡¶è§†æ­£äº¤å›ºå®šæ¯”ä¾‹'+primitivePlacementLabels[kind]+(kind==='cylinder'?'ï¼ˆé«˜=ç›´å¾„ï¼‰':kind==='cone'?'ï¼ˆé«˜=åº•ç›´å¾„ï¼Œé¡¶åŠå¾„0ï¼‰':kind==='ico_sphere'?'ï¼ˆç»†åˆ†2ï¼Œåä¹‰ç›´å¾„å¼•å¯¼ï¼‰':'')+'ï¼šåœ¨æ¸¸æ ‡ Z å¹³é¢æ‹–åŠ¨å¯¹è§’ï¼Œæ¾å¼€åŽŸç”Ÿåˆ›å»ºï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£'
  host.value?.querySelector('canvas')?.focus({preventScroll:true})
}
function cubePlacementPreview(spec){
  const scope=cubePlacementScope()
  if(!scope)return
  const circularCardinal=scope.mouseDepth?(scope.kind==='cylinder'?(scope.display==='edit'?cardinalEditCylinderDepthPlacement:cardinalObjectCylinderPlacement)[scope.view]:scope.kind==='cone'?(scope.display==='edit'?cardinalEditConeDepthPlacement:cardinalObjectConePlacement)[scope.view]:null):null
  if(circularCardinal){
    const direction=(circularCardinal.sign*(spec?.height<0?-1:1)>0?'+':'âˆ’')+'XYZ'[circularCardinal.axis]
    const farDirection=(circularCardinal.sign>0?'âˆ’':'+')+'XYZ'[circularCardinal.axis]
    const centeredRound=scope.display==='object'&&(scope.kind==='cylinder'||scope.kind==='cone')
    status.value=spec?.stage==='depth'?(spec.height===null?'åœ†å½¢åº•é¢å·²é”å®š Â· å‘å±å¹•å³ä¸Šå®š '+direction+(scope.display==='object'||scope.display==='edit'?'ï¼å·¦ä¸‹å®š '+farDirection:'')+' æ·±åº¦'+(centeredRound?' Â· Altä¸´æ—¶å±…ä¸­':'')+' Â· Escå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':'æ–œæŠ•å½±å®šæ·± '+direction+' '+Math.abs(spec.height).toFixed(4)+(spec.centered?' Â· å±…ä¸­å®šæ·±ï¼ˆæ€»é«˜ï¼‰':'')+' Â· å†æ¬¡æŒ‰å·¦é”®åŽŸç”Ÿåˆ›å»ºï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£'):(spec?primitivePlacementLabels[scope.kind]+'åº•é¢åŠå¾„ '+spec.radius.toFixed(4)+(spec.baseCentered?' Â· èµ·ç‚¹å±…ä¸­':'')+' Â· æ¾å¼€é”å®šï¼Œé¼ æ ‡å®šæ·± Â· æœªå†™å…¥å­˜æ¡£':'æ‹–å‡ºæœ‰æ•ˆåœ†å½¢åº•é¢ Â· æœªå†™å…¥å­˜æ¡£')
    return
  }
  const boxCardinal=scope.kind==='cube'&&scope.mouseDepth?(scope.display==='edit'?cardinalEditBoxPlacement:cardinalObjectBoxPlacement)[scope.view]:null
  if(boxCardinal){
    const direction=(boxCardinal.sign*(spec?.height<0?-1:1)>0?'+':'âˆ’')+'XYZ'[boxCardinal.axis]
    const farDirection=(boxCardinal.sign>0?'âˆ’':'+')+'XYZ'[boxCardinal.axis]
    status.value=spec?.stage==='depth'?(spec.height===null?'åº•é¢å·²é”å®š Â· å‘å±å¹•å³ä¸Šå®š '+direction+(scope.display==='object'||scope.display==='edit'?'ï¼å·¦ä¸‹å®š '+farDirection:'')+' æ·±åº¦'+(scope.display==='object'||scope.display==='edit'?' Â· Altå±…ä¸­ï¼Shiftå®šæ¯”ï¼ˆå¯ç»„åˆï¼‰':'')+' Â· Escå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':'æ–œæŠ•å½±å®šæ·± '+direction+' '+Math.abs(spec.height).toFixed(4)+(spec.centered?(spec.fixedAspect?' Â· å±…ä¸­å›ºå®šæ¯”ä¾‹æ·±åº¦':' Â· å±…ä¸­å®šæ·±ï¼ˆæ€»é«˜ï¼‰'):spec.fixedAspect?' Â· å›ºå®šæ¯”ä¾‹æ·±åº¦':'')+' Â· å†æ¬¡æŒ‰å·¦é”®åŽŸç”Ÿåˆ›å»ºï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£'):(spec?'é•¿æ–¹ä½“åº•é¢ '+[0,1,2].filter(i=>i!==boxCardinal.axis).map(i=>'XYZ'[i]+' '+spec[boxCardinal.worldKeys[i]].toFixed(4)).join(' Ã— ')+(spec.baseCentered?(spec.baseFixed?' Â· èµ·ç‚¹å±…ä¸­æ­£æ–¹å½¢':' Â· èµ·ç‚¹å±…ä¸­'):spec.baseFixed?' Â· å›ºå®šæ­£æ–¹å½¢åº•é¢':'')+' Â· æ¾å¼€é”å®šï¼Œé¼ æ ‡å®šæ·± Â· æœªå†™å…¥å­˜æ¡£':'æ‹–å‡ºæœ‰æ•ˆçŸ©å½¢åº•é¢ Â· æœªå†™å…¥å­˜æ¡£')
    return
  }
  if(scope.mouseDepth&&(scope.rectangle||scope.kind==='cylinder'||scope.kind==='cone')&&scope.display==='object'&&scope.view==='top'&&spec?.stage==='depth'){
    status.value=spec.height===null?'åº•é¢å·²é”å®š Â· å‘å±å¹•å³ä¸Šå®š +Zï¼å·¦ä¸‹å®š âˆ’Z æ·±åº¦'+(scope.kind==='cube'?' Â· Altä¸´æ—¶å±…ä¸­ï¼Shiftå›ºå®šæ¯”ä¾‹ï¼ˆå¯ç»„åˆï¼‰':(scope.kind==='cylinder'||scope.kind==='cone')?' Â· Altä¸´æ—¶å±…ä¸­':'')+'ï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':
      'æ–œæŠ•å½±å®šæ·± '+(spec.height<0?'âˆ’Z ':'+Z ')+Math.abs(spec.height).toFixed(4)+(spec.centered?(spec.fixedAspect?' Â· å±…ä¸­å›ºå®šæ¯”ä¾‹æ·±åº¦':' Â· å±…ä¸­å®šæ·±ï¼ˆæ€»é«˜ï¼‰'):spec.fixedAspect?' Â· å›ºå®šæ¯”ä¾‹æ·±åº¦':'')+' Â· å†æ¬¡æŒ‰å·¦é”®åŽŸç”Ÿåˆ›å»ºï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£'
    return
  }
  if(scope.mouseDepth&&spec?.stage==='depth'){
    status.value=spec.height===null?(scope.rectangle?'é•¿æ–¹ä½“':primitivePlacementLabels[scope.kind])+'åº•é¢å·²é”å®š Â· å‘å±å¹•å³ä¸Šç§»åŠ¨é¼ æ ‡å®šæ­£ Z é«˜ Â· Escå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£':
      'æ–œæŠ•å½±å®šé«˜ Z '+spec.height.toFixed(4)+' Â· å†æ¬¡æŒ‰å·¦é”®åŽŸç”Ÿåˆ›å»ºï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£'
    return
  }
  if(scope.mouseDepth){
    status.value=scope.rectangle?(spec?'é•¿æ–¹ä½“åº•é¢ X '+spec.width.toFixed(4)+' Ã— Y '+spec.depth.toFixed(4)+(spec.baseCentered?(spec.baseFixed?' Â· èµ·ç‚¹å±…ä¸­æ­£æ–¹å½¢':' Â· èµ·ç‚¹å±…ä¸­'):spec.baseFixed?' Â· å›ºå®šæ­£æ–¹å½¢åº•é¢':'')+' Â· æ¾å¼€é”å®šï¼Œé¼ æ ‡å®šé«˜ Â· æœªå†™å…¥å­˜æ¡£':'æ‹–å‡ºæœ‰æ•ˆçŸ©å½¢åº•é¢ Â· æœªå†™å…¥å­˜æ¡£'):(spec?primitivePlacementLabels[scope.kind]+'åº•é¢åŠå¾„ '+spec.radius.toFixed(4)+(spec.baseCentered?' Â· èµ·ç‚¹å±…ä¸­':'')+' Â· æ¾å¼€é”å®šï¼Œé¼ æ ‡å®šé«˜ Â· æœªå†™å…¥å­˜æ¡£':'æ‹–å‡ºæœ‰æ•ˆåœ†å½¢åº•é¢ Â· æœªå†™å…¥å­˜æ¡£')
    return
  }
  if(scope.independentCylinder){
    status.value=spec?'åœ†æŸ±ä½“åº•é¢åŠå¾„ '+spec.radius.toFixed(4)+' Â· ç›´å¾„ '+(spec.radius*2).toFixed(4)+' Â· æ¾å¼€åŽè¾“å…¥ç‹¬ç«‹é«˜åº¦ Z Â· æœªå†™å…¥å­˜æ¡£':'æ‹–å‡ºæœ‰æ•ˆåœ†å½¢åº•é¢ Â· æœªå†™å…¥å­˜æ¡£'
    return
  }
  if(scope.rectangle){
    status.value=spec?'é•¿æ–¹ä½“åº•é¢ X '+spec.width.toFixed(4)+' Ã— Y '+spec.depth.toFixed(4)+' Â· æ¾å¼€åŽè¾“å…¥é«˜åº¦ Z Â· æœªå†™å…¥å­˜æ¡£':'æ‹–å‡ºæœ‰æ•ˆçŸ©å½¢åº•é¢ Â· æœªå†™å…¥å­˜æ¡£'
    return
  }
  const sphere=scope.kind==='uv_sphere',ico=scope.kind==='ico_sphere',cylinder=scope.kind==='cylinder',cone=scope.kind==='cone'
  status.value=spec?(sphere?'UV çƒä½“åŠå¾„ '+spec.radius.toFixed(4):ico?'æ£±è§’çƒåä¹‰åŠå¾„ '+spec.radius.toFixed(4)+' Â· é«˜ '+(spec.radius*2).toFixed(4)+'ï¼ˆç›´å¾„ï¼‰ Â· ç»†åˆ† 2':cylinder?'åœ†æŸ±ä½“åŠå¾„ '+spec.radius.toFixed(4)+' Â· é«˜ '+spec.depth.toFixed(4)+'ï¼ˆç›´å¾„ï¼‰':cone?'åœ†é”¥ä½“åº•åŠå¾„ '+spec.radius.toFixed(4)+' Â· é«˜ '+spec.depth.toFixed(4)+'ï¼ˆåº•ç›´å¾„ï¼‰ Â· é¡¶åŠå¾„ 0':'ç«‹æ–¹ä½“è¾¹é•¿ '+spec.size.toFixed(4))+
    ' Â· ä¸­å¿ƒ '+spec.at.map(v=>v.toFixed(3)).join(' / ')+' Â· æ¾å¼€åŽŸç”Ÿåˆ›å»º Â· æœªå†™å…¥å­˜æ¡£':
    'æ‹–å‡ºæœ‰æ•ˆ'+(sphere||ico||cylinder||cone?'åœ†å½¢':'æ–¹å½¢')+'èŒƒå›´ Â· æœªå†™å…¥å­˜æ¡£'
}
function cancelPrimitiveHeight(){cancelCubePlacement(primitiveHeightName.value+'æ”¾ç½®å·²å–æ¶ˆ')}
function confirmPrimitiveHeight(){
  const draft=primitiveHeightDraft.value,result=primitiveHeightResult.value
  if(!draft||!result||draft.scope!==cubePlacementScope())return
  primitiveHeightDraft.value=null
  if(modePieModalPresent(false,'view',true)){cancelPrimitiveHeight();return}
  cubePlacementIntent.value=null;tool.value='select'
  const cylinder=draft.scope.independentCylinder
  const params=cylinder?{radius:result.radius,depth:result.depth,vertices:32,end_fill_type:'NGON',uv:true}:
    {width:result.width,depth:result.depth,height:result.height,uv:true}
  void edit('primitive',{kind:cylinder?'cylinder':'cube',geometryMode:'object',selectMode:mode.value,
    params,at:result.at,rotation:[0,0,0]})
}
function commitCubePlacement(scope,spec){
  const editConeDepth=scope?.kind==='cone'&&scope.display==='edit'&&scope.mouseDepth?cardinalEditConeDepthPlacement[scope.view]:null
  if(editConeDepth){
    const radius=spec?.radius,depth=spec?.depth,{axis,sign,marker,rotation}=editConeDepth,half=depth/2,depthSign=spec?.depthSign??1,away=depthSign===-1
    const valid=scope===cubePlacementScope()&&editPrimitivePlacementBlock.value===null&&
      (editCubeTranslationMatrix(mesh.value.matrix)||editCubeSimilarityMatrix(mesh.value.matrix,mesh.value.scale))&&camera.value===scope.view&&
      Number.isFinite(radius)&&radius>=.0001&&radius<=1000&&Number.isFinite(depth)&&depth>=.0001&&depth<=1000&&Array.isArray(spec.at)&&spec.at.length===3&&
      spec.at.every((n,i)=>Number.isFinite(n)&&Math.abs(n)+(i===axis?half:radius)<=10000)&&
      [1,-1].includes(depthSign)&&spec.at[axis]===Math.fround(scope.cursor[axis]+sign*depthSign*half)&&!modePieModalPresent()
    if(!valid){cancelCubePlacement(editConeDepth.label+'æ­£äº¤ç¼–è¾‘åœ†é”¥ä½“æ”¾ç½®å·²å¤±æ•ˆ');return}
    cubePlacementIntent.value=null;tool.value='select'
    void edit('primitive',{kind:'cone',geometryMode:'edit',selectMode:scope.editMode,placement:away?marker.replace(/_DEPTH$/,'_AWAY_DEPTH'):marker,
      params:{radius1:radius,radius2:0,depth,vertices:32,end_fill_type:'NGON',uv:true},at:spec.at,rotation:away?awayPlacementRotation(scope.view,cardinalEditConeDepthPlacement):rotation},scope.object)
    return
  }
  const editConeCardinal=scope?.kind==='cone'&&scope.display==='edit'?cardinalEditConePlacement[scope.view]:null
  if(editConeCardinal){
    const radius=spec?.radius,{axis,sign,marker,rotation}=editConeCardinal
    const valid=scope===cubePlacementScope()&&editPrimitivePlacementBlock.value===null&&(editCubeTranslationMatrix(mesh.value.matrix)||editCubeSimilarityMatrix(mesh.value.matrix,mesh.value.scale))&&camera.value===scope.view&&
      Number.isFinite(radius)&&radius>=.0001&&radius<=500&&spec.depth===radius*2&&Array.isArray(spec.at)&&spec.at.length===3&&
      spec.at.every(n=>Number.isFinite(n)&&Math.abs(n)+radius<=10000)&&
      spec.at[axis]===Math.fround(scope.cursor[axis]+sign*radius)&&!modePieModalPresent()
    if(!valid){cancelCubePlacement('æ­£äº¤ç¼–è¾‘ç½‘æ ¼åœ†é”¥ä½“æ”¾ç½®å·²å¤±æ•ˆ');return}
    cubePlacementIntent.value=null;tool.value='select'
    void edit('primitive',{kind:'cone',geometryMode:'edit',selectMode:scope.editMode,placement:marker,
      params:{radius1:radius,radius2:0,depth:spec.depth,vertices:32,end_fill_type:'NGON',uv:true},at:spec.at,rotation},scope.object)
    return
  }
  const editCylinderDepth=scope?.kind==='cylinder'&&scope.display==='edit'&&scope.mouseDepth?cardinalEditCylinderDepthPlacement[scope.view]:null
  if(editCylinderDepth){
    const radius=spec?.radius,depth=spec?.depth,{axis,sign,marker,rotation}=editCylinderDepth,half=depth/2,depthSign=spec?.depthSign??1,away=depthSign===-1
    const valid=scope===cubePlacementScope()&&scope.independentCylinder&&editPrimitivePlacementBlock.value===null&&
      (editCubeTranslationMatrix(mesh.value.matrix)||editCubeSimilarityMatrix(mesh.value.matrix,mesh.value.scale))&&camera.value===scope.view&&
      Number.isFinite(radius)&&radius>=.0001&&radius<=1000&&Number.isFinite(depth)&&depth>=.0001&&depth<=1000&&Array.isArray(spec.at)&&spec.at.length===3&&
      spec.at.every((n,i)=>Number.isFinite(n)&&Math.abs(n)+(i===axis?half:radius)<=10000)&&
      [1,-1].includes(depthSign)&&spec.at[axis]===Math.fround(scope.cursor[axis]+sign*depthSign*half)&&!modePieModalPresent()
    if(!valid){cancelCubePlacement(editCylinderDepth.label+'æ­£äº¤ç¼–è¾‘åœ†æŸ±ä½“æ”¾ç½®å·²å¤±æ•ˆ');return}
    cubePlacementIntent.value=null;tool.value='select'
    void edit('primitive',{kind:'cylinder',geometryMode:'edit',selectMode:scope.editMode,placement:away?marker.replace(/_DEPTH$/,'_AWAY_DEPTH'):marker,
      params:{radius,depth,vertices:32,end_fill_type:'NGON',uv:true},at:spec.at,rotation:away?awayPlacementRotation(scope.view,cardinalEditCylinderDepthPlacement):rotation},scope.object)
    return
  }
  const editCylinderCardinal=scope?.kind==='cylinder'&&scope.display==='edit'?cardinalEditCylinderPlacement[scope.view]:null
  if(editCylinderCardinal){
    const radius=spec?.radius,{axis,sign,marker,rotation}=editCylinderCardinal
    const valid=scope===cubePlacementScope()&&editPrimitivePlacementBlock.value===null&&(editCubeTranslationMatrix(mesh.value.matrix)||editCubeSimilarityMatrix(mesh.value.matrix,mesh.value.scale))&&camera.value===scope.view&&
      Number.isFinite(radius)&&radius>=.0001&&radius<=500&&spec.depth===radius*2&&Array.isArray(spec.at)&&spec.at.length===3&&
      spec.at.every(n=>Number.isFinite(n)&&Math.abs(n)+radius<=10000)&&
      spec.at[axis]===Math.fround(scope.cursor[axis]+sign*radius)&&!modePieModalPresent()
    if(!valid){cancelCubePlacement('æ­£äº¤ç¼–è¾‘ç½‘æ ¼åœ†æŸ±ä½“æ”¾ç½®å·²å¤±æ•ˆ');return}
    cubePlacementIntent.value=null;tool.value='select'
    void edit('primitive',{kind:'cylinder',geometryMode:'edit',selectMode:scope.editMode,placement:marker,
      params:{radius,depth:spec.depth,vertices:32,end_fill_type:'NGON',uv:true},at:spec.at,rotation},scope.object)
    return
  }
  const editIcoCardinal=scope?.kind==='ico_sphere'&&scope.display==='edit'?cardinalEditIcoSpherePlacement[scope.view]:null
  if(editIcoCardinal){
    const radius=spec?.radius,{axis,sign,marker,rotation}=editIcoCardinal
    const valid=scope===cubePlacementScope()&&editPrimitivePlacementBlock.value===null&&(editCubeTranslationMatrix(mesh.value.matrix)||editCubeSimilarityMatrix(mesh.value.matrix,mesh.value.scale))&&camera.value===scope.view&&
      Number.isFinite(radius)&&radius>=.0001&&radius<=1000&&Array.isArray(spec.at)&&spec.at.length===3&&
      spec.at.every(n=>Number.isFinite(n)&&Math.abs(n)+radius<=10000)&&
      spec.at[axis]===Math.fround(scope.cursor[axis]+sign*radius)&&!modePieModalPresent()
    if(!valid){cancelCubePlacement('æ­£äº¤ç¼–è¾‘ç½‘æ ¼æ£±è§’çƒæ”¾ç½®å·²å¤±æ•ˆ');return}
    cubePlacementIntent.value=null;tool.value='select'
    void edit('primitive',{kind:'ico_sphere',geometryMode:'edit',selectMode:scope.editMode,placement:marker,
      params:{radius,subdivisions:2,uv:true},at:spec.at,rotation},scope.object)
    return
  }
  const editSphereCardinal=scope?.kind==='uv_sphere'&&scope.display==='edit'?cardinalEditSpherePlacement[scope.view]:null
  if(editSphereCardinal){
    const radius=spec?.radius,{axis,sign,marker,rotation}=editSphereCardinal
    const valid=scope===cubePlacementScope()&&editPrimitivePlacementBlock.value===null&&(editCubeTranslationMatrix(mesh.value.matrix)||editCubeSimilarityMatrix(mesh.value.matrix,mesh.value.scale))&&camera.value===scope.view&&
      Number.isFinite(radius)&&radius>=.0001&&radius<=1000&&Array.isArray(spec.at)&&spec.at.length===3&&
      spec.at.every(n=>Number.isFinite(n)&&Math.abs(n)+radius<=10000)&&
      spec.at[axis]===Math.fround(scope.cursor[axis]+sign*radius)&&!modePieModalPresent()
    if(!valid){cancelCubePlacement('æ­£äº¤ç¼–è¾‘ç½‘æ ¼ UV çƒä½“æ”¾ç½®å·²å¤±æ•ˆ');return}
    cubePlacementIntent.value=null;tool.value='select'
    void edit('primitive',{kind:'uv_sphere',geometryMode:'edit',selectMode:scope.editMode,placement:marker,
      params:{radius,segments:32,ring_count:16,uv:true},at:spec.at,rotation},scope.object)
    return
  }
  const editBoxCardinal=scope?.kind==='cube'&&scope.display==='edit'&&scope.mouseDepth?cardinalEditBoxPlacement[scope.view]:null
  if(editBoxCardinal){
    const {axis,sign,marker,rotation,worldKeys}=editBoxCardinal
    const depthSign=spec?.depthSign??1,away=depthSign===-1,centered=spec?.centerDepth===true,fixed=spec?.fixedDepth===true
    const placement=marker+(centered&&fixed?(away?'_FIXED_CENTER_AWAY':'_FIXED_CENTER_DEPTH'):centered?(away?'_CENTER_AWAY':'_CENTER_DEPTH'):fixed?(away?'_FIXED_AWAY':'_FIXED_DEPTH'):away?'_AWAY':'')
    const valid=scope===cubePlacementScope()&&scope.rectangle&&editPrimitivePlacementBlock.value===null&&
      (editCubeTranslationMatrix(mesh.value.matrix)||editCubeSimilarityMatrix(mesh.value.matrix,mesh.value.scale))&&camera.value===scope.view&&
      ['width','depth','height'].every(k=>Number.isFinite(spec?.[k])&&spec[k]>=.0001&&spec[k]<=1000)&&Array.isArray(spec.at)&&spec.at.length===3&&
      spec.at.every((n,i)=>Number.isFinite(n)&&Math.abs(n)+spec[worldKeys[i]]/2<=10000)&&
      (depthSign===1||away)&&(!fixed||spec.height===Math.max(spec.width,spec.depth))&&spec.at[axis]===Math.fround(scope.cursor[axis]+(centered?0:sign*depthSign*spec.height/2))&&!modePieModalPresent()
    if(!valid){cancelCubePlacement(editBoxCardinal.label+'æ­£äº¤ç¼–è¾‘é•¿æ–¹ä½“æ”¾ç½®å·²å¤±æ•ˆ');return}
    cubePlacementIntent.value=null;tool.value='select'
    void edit('primitive',{kind:'cube',geometryMode:'edit',selectMode:scope.editMode,placement,
      params:{width:spec.width,depth:spec.depth,height:spec.height,uv:true},at:spec.at,rotation:away?awayPlacementRotation(scope.view,cardinalEditBoxPlacement):rotation},scope.object)
    return
  }
  const editCardinal=scope?.kind==='cube'&&scope.display==='edit'?cardinalEditCubePlacement[scope.view]:null
  if(editCardinal){
    const size=spec?.size,{axis,sign,marker,rotation}=editCardinal
    const valid=scope===cubePlacementScope()&&editPrimitivePlacementBlock.value===null&&(editCubeTranslationMatrix(mesh.value.matrix)||editCubeSimilarityMatrix(mesh.value.matrix,mesh.value.scale))&&camera.value===scope.view&&
      Number.isFinite(size)&&size>=.0001&&size<=1000&&Array.isArray(spec.at)&&spec.at.length===3&&
      spec.at.every(n=>Number.isFinite(n)&&Math.abs(n)+size/2<=10000)&&
      spec.at[axis]===Math.fround(scope.cursor[axis]+sign*size/2)&&!modePieModalPresent()
    if(!valid){cancelCubePlacement('æ­£äº¤ç¼–è¾‘ç½‘æ ¼ç«‹æ–¹ä½“æ”¾ç½®å·²å¤±æ•ˆ');return}
    cubePlacementIntent.value=null;tool.value='select'
    void edit('primitive',{kind:'cube',geometryMode:'edit',selectMode:scope.editMode,placement:marker,
      params:{size,uv:true},at:spec.at,rotation},scope.object)
    return
  }
  const icoCardinal=scope?.kind==='ico_sphere'&&scope.display==='object'?cardinalObjectIcoSpherePlacement[scope.view]:null
  if(icoCardinal){
    const radius=spec?.radius,{axis,sign,marker,rotation}=icoCardinal
    const valid=scope===cubePlacementScope()&&camera.value===scope.view&&
      Number.isFinite(radius)&&radius>=.0001&&radius<=1000&&Array.isArray(spec.at)&&spec.at.length===3&&
      spec.at.every(n=>Number.isFinite(n)&&Math.abs(n)+radius<=10000)&&
      spec.at[axis]===Math.fround(scope.cursor[axis]+sign*radius)&&!modePieModalPresent()
    if(!valid){cancelCubePlacement('æ­£äº¤æ£±è§’çƒæ”¾ç½®å·²å¤±æ•ˆ');return}
    cubePlacementIntent.value=null;tool.value='select'
    void edit('primitive',{kind:'ico_sphere',geometryMode:'object',selectMode:mode.value,placement:marker,
      params:{radius,subdivisions:2,uv:true},at:spec.at,rotation})
    return
  }
  const coneCardinal=scope?.kind==='cone'&&scope.display==='object'?cardinalObjectConePlacement[scope.view]:null
  if(coneCardinal){
    const radius=spec?.radius,depth=spec?.depth,{axis,sign,marker,rotation}=coneCardinal,independent=scope.mouseDepth
    const half=depth/2,depthSign=spec?.depthSign??1,away=independent&&depthSign===-1
    const centered=independent&&spec?.centerDepth===true,centerBase=independent&&spec?.centerBase===true
    const placement=independent?marker+(centered?(away?'_CENTER_AWAY_DEPTH':'_CENTER_DEPTH'):centerBase?(away?'_CENTER_BASE_AWAY_DEPTH':'_CENTER_BASE_DEPTH'):(away?'_AWAY_DEPTH':'_DEPTH')):marker
    const valid=scope===cubePlacementScope()&&camera.value===scope.view&&
      Number.isFinite(radius)&&radius>=.0001&&radius<=(independent?1000:500)&&Number.isFinite(depth)&&depth>=.0001&&depth<=1000&&(independent||depth===radius*2)&&
      Array.isArray(spec.at)&&spec.at.length===3&&spec.at.every((n,i)=>Number.isFinite(n)&&Math.abs(n)+(i===axis?half:radius)<=10000)&&
      (independent?[1,-1].includes(depthSign):depthSign===1)&&spec.at[axis]===Math.fround(scope.cursor[axis]+(centered?0:sign*depthSign*half))&&!modePieModalPresent()
    if(!valid){cancelCubePlacement('æ­£äº¤åœ†é”¥ä½“æ”¾ç½®å·²å¤±æ•ˆ');return}
    cubePlacementIntent.value=null;tool.value='select'
    void edit('primitive',{kind:'cone',geometryMode:'object',selectMode:mode.value,placement,
      params:{radius1:radius,radius2:0,depth,vertices:32,end_fill_type:'NGON',uv:true},at:spec.at,rotation:away?awayPlacementRotation(scope.view,cardinalObjectConePlacement):rotation})
    return
  }
  const cylinderCardinal=scope?.kind==='cylinder'&&scope.display==='object'?cardinalObjectCylinderPlacement[scope.view]:null
  if(cylinderCardinal){
    const radius=spec?.radius,depth=spec?.depth,{axis,sign,marker,rotation}=cylinderCardinal,independent=scope.mouseDepth
    const half=depth/2,depthSign=spec?.depthSign??1,away=independent&&depthSign===-1
    const centered=independent&&spec?.centerDepth===true,centerBase=independent&&spec?.centerBase===true
    const placement=independent?marker+(centered?(away?'_CENTER_AWAY_DEPTH':'_CENTER_DEPTH'):centerBase?(away?'_CENTER_BASE_AWAY_DEPTH':'_CENTER_BASE_DEPTH'):(away?'_AWAY_DEPTH':'_DEPTH')):marker
    const valid=scope===cubePlacementScope()&&camera.value===scope.view&&
      Number.isFinite(radius)&&radius>=.0001&&radius<=(independent?1000:500)&&Number.isFinite(depth)&&depth>=.0001&&depth<=1000&&(independent?scope.independentCylinder:depth===radius*2)&&
      Array.isArray(spec.at)&&spec.at.length===3&&spec.at.every((n,i)=>Number.isFinite(n)&&Math.abs(n)+(i===axis?half:radius)<=10000)&&
      (independent?[1,-1].includes(depthSign):depthSign===1)&&spec.at[axis]===Math.fround(scope.cursor[axis]+(centered?0:sign*depthSign*half))&&!modePieModalPresent()
    if(!valid){cancelCubePlacement('æ­£äº¤åœ†æŸ±ä½“æ”¾ç½®å·²å¤±æ•ˆ');return}
    cubePlacementIntent.value=null;tool.value='select'
    void edit('primitive',{kind:'cylinder',geometryMode:'object',selectMode:mode.value,placement,
      params:{radius,depth,vertices:32,end_fill_type:'NGON',uv:true},at:spec.at,rotation:away?awayPlacementRotation(scope.view,cardinalObjectCylinderPlacement):rotation})
    return
  }
  const sphereCardinal=scope?.kind==='uv_sphere'&&scope.display==='object'?cardinalObjectSpherePlacement[scope.view]:null
  if(sphereCardinal){
    const radius=spec?.radius,{axis,sign,marker,rotation}=sphereCardinal
    const valid=scope===cubePlacementScope()&&camera.value===scope.view&&
      Number.isFinite(radius)&&radius>=.0001&&radius<=1000&&Array.isArray(spec.at)&&spec.at.length===3&&
      spec.at.every(n=>Number.isFinite(n)&&Math.abs(n)+radius<=10000)&&
      spec.at[axis]===Math.fround(scope.cursor[axis]+sign*radius)&&!modePieModalPresent()
    if(!valid){cancelCubePlacement('æ­£äº¤ UV çƒä½“æ”¾ç½®å·²å¤±æ•ˆ');return}
    cubePlacementIntent.value=null;tool.value='select'
    void edit('primitive',{kind:'uv_sphere',geometryMode:'object',selectMode:mode.value,placement:marker,
      params:{radius,segments:32,ring_count:16,uv:true},at:spec.at,rotation})
    return
  }
  const boxCardinal=scope?.kind==='cube'&&scope.display==='object'&&scope.mouseDepth?cardinalObjectBoxPlacement[scope.view]:null
  if(boxCardinal){
    const {axis,sign,marker,rotation,worldKeys}=boxCardinal
    const depthSign=spec?.depthSign??1,away=depthSign===-1,centered=spec?.centerDepth===true,fixed=spec?.fixedDepth===true
    const placement=marker+(centered&&fixed?(away?'_FIXED_CENTER_AWAY':'_FIXED_CENTER_DEPTH'):centered?(away?'_CENTER_AWAY':'_CENTER_DEPTH'):fixed?(away?'_FIXED_AWAY':'_FIXED_DEPTH'):away?'_AWAY':'')
    const valid=scope===cubePlacementScope()&&scope.rectangle&&camera.value===scope.view&&
      ['width','depth','height'].every(k=>Number.isFinite(spec?.[k])&&spec[k]>=.0001&&spec[k]<=1000)&&Array.isArray(spec.at)&&spec.at.length===3&&
      spec.at.every((n,i)=>Number.isFinite(n)&&Math.abs(n)+spec[worldKeys[i]]/2<=10000)&&
      [1,-1].includes(depthSign)&&(!fixed||spec.height===Math.max(spec.width,spec.depth))&&spec.at[axis]===Math.fround(scope.cursor[axis]+(centered?0:sign*depthSign*spec.height/2))&&!modePieModalPresent()
    if(!valid){cancelCubePlacement(boxCardinal.label+'æ­£äº¤é•¿æ–¹ä½“æ”¾ç½®å·²å¤±æ•ˆ');return}
    cubePlacementIntent.value=null;tool.value='select'
    void edit('primitive',{kind:'cube',geometryMode:'object',selectMode:mode.value,placement,
      params:{width:spec.width,depth:spec.depth,height:spec.height,uv:true},at:spec.at,rotation:away?awayPlacementRotation(scope.view,cardinalObjectBoxPlacement):rotation})
    return
  }
  if(scope?.bottomFixed){
    const size=spec?.size
    const valid=scope===cubePlacementScope()&&scope.kind==='cube'&&scope.display==='object'&&camera.value==='bottom'&&
      Number.isFinite(size)&&size>=.0001&&size<=1000&&Array.isArray(spec.at)&&spec.at.length===3&&
      spec.at.every(n=>Number.isFinite(n)&&Math.abs(n)+size/2<=10000)&&spec.at[2]===Math.fround(scope.baseZ-size/2)&&!modePieModalPresent()
    if(!valid){cancelCubePlacement('åº•è§†æ­£äº¤ç«‹æ–¹ä½“æ”¾ç½®å·²å¤±æ•ˆ');return}
    cubePlacementIntent.value=null;tool.value='select'
    void edit('primitive',{kind:'cube',geometryMode:'object',selectMode:mode.value,placement:'BOTTOM_ORTHO_OBJECT_CUBE',
      params:{size,uv:true},at:spec.at,rotation:[180,0,0]})
    return
  }
  if(scope?.leftFixed){
    const size=spec?.size
    const valid=scope===cubePlacementScope()&&scope.kind==='cube'&&scope.display==='object'&&camera.value==='left'&&
      Number.isFinite(size)&&size>=.0001&&size<=1000&&Array.isArray(spec.at)&&spec.at.length===3&&
      spec.at.every(n=>Number.isFinite(n)&&Math.abs(n)+size/2<=10000)&&spec.at[0]===Math.fround(scope.baseX-size/2)&&!modePieModalPresent()
    if(!valid){cancelCubePlacement('å·¦è§†æ­£äº¤ç«‹æ–¹ä½“æ”¾ç½®å·²å¤±æ•ˆ');return}
    cubePlacementIntent.value=null;tool.value='select'
    void edit('primitive',{kind:'cube',geometryMode:'object',selectMode:mode.value,placement:'LEFT_ORTHO_OBJECT_CUBE',
      params:{size,uv:true},at:spec.at,rotation:[-90,0,90]})
    return
  }
  if(scope?.backFixed){
    const size=spec?.size
    const valid=scope===cubePlacementScope()&&scope.kind==='cube'&&scope.display==='object'&&camera.value==='back'&&
      Number.isFinite(size)&&size>=.0001&&size<=1000&&Array.isArray(spec.at)&&spec.at.length===3&&
      spec.at.every(n=>Number.isFinite(n)&&Math.abs(n)+size/2<=10000)&&spec.at[1]===Math.fround(scope.baseY+size/2)&&!modePieModalPresent()
    if(!valid){cancelCubePlacement('åŽè§†æ­£äº¤ç«‹æ–¹ä½“æ”¾ç½®å·²å¤±æ•ˆ');return}
    cubePlacementIntent.value=null;tool.value='select'
    void edit('primitive',{kind:'cube',geometryMode:'object',selectMode:mode.value,placement:'BACK_ORTHO_OBJECT_CUBE',
      params:{size,uv:true},at:spec.at,rotation:[-90,-90,0]})
    return
  }
  if(scope?.rightFixed){
    const size=spec?.size
    const valid=scope===cubePlacementScope()&&scope.kind==='cube'&&scope.display==='object'&&camera.value==='side'&&
      Number.isFinite(size)&&size>=.0001&&size<=1000&&Array.isArray(spec.at)&&spec.at.length===3&&
      spec.at.every(n=>Number.isFinite(n)&&Math.abs(n)+size/2<=10000)&&spec.at[0]===Math.fround(scope.baseX+size/2)&&!modePieModalPresent()
    if(!valid){cancelCubePlacement('å³è§†æ­£äº¤ç«‹æ–¹ä½“æ”¾ç½®å·²å¤±æ•ˆ');return}
    cubePlacementIntent.value=null;tool.value='select'
    void edit('primitive',{kind:'cube',geometryMode:'object',selectMode:mode.value,placement:'RIGHT_ORTHO_OBJECT_CUBE',
      params:{size,uv:true},at:spec.at,rotation:[90,0,90]})
    return
  }
  if(scope?.frontFixed){
    const size=spec?.size
    const valid=scope===cubePlacementScope()&&scope.kind==='cube'&&scope.display==='object'&&camera.value==='front'&&
      Number.isFinite(size)&&size>=.0001&&size<=1000&&Array.isArray(spec.at)&&spec.at.length===3&&
      spec.at.every(n=>Number.isFinite(n)&&Math.abs(n)+size/2<=10000)&&spec.at[1]===Math.fround(scope.baseY-size/2)&&!modePieModalPresent()
    if(!valid){cancelCubePlacement('å‰è§†æ­£äº¤ç«‹æ–¹ä½“æ”¾ç½®å·²å¤±æ•ˆ');return}
    cubePlacementIntent.value=null;tool.value='select'
    void edit('primitive',{kind:'cube',geometryMode:'object',selectMode:mode.value,placement:'FRONT_ORTHO_OBJECT_CUBE',
      params:{size,uv:true},at:spec.at,rotation:[90,-90,0]})
    return
  }
  if(scope?.display==='edit'){
    const sphere=scope.kind==='uv_sphere',ico=scope.kind==='ico_sphere',cylinder=scope.kind==='cylinder',cone=scope.kind==='cone',round=sphere||ico||cylinder||cone,amount=round?spec?.radius:spec?.size
    const valid=scope===cubePlacementScope()&&editPrimitivePlacementKinds.value.includes(scope.kind)&&editPrimitivePlacementBlock.value===null&&
      Number.isFinite(amount)&&amount>=.0001&&amount<=1000&&(!(cylinder||cone)||spec.depth===amount*2&&spec.depth<=1000)&&Array.isArray(spec.at)&&spec.at.length===3&&
      spec.at.every(n=>Number.isFinite(n)&&Math.abs(n)<=10000)&&spec.at[2]===Math.fround(scope.baseZ+(round?amount:amount/2))&&!modePieModalPresent()
    if(!valid){cancelCubePlacement('ç¼–è¾‘ç½‘æ ¼å‡ ä½•ä½“æ”¾ç½®å·²å¤±æ•ˆ');return}
    cubePlacementIntent.value=null;tool.value='select'
    const params=sphere?{radius:amount,segments:32,ring_count:16,uv:true}:ico?{radius:amount,subdivisions:2,uv:true}:cylinder?{radius:amount,depth:spec.depth,vertices:32,end_fill_type:'NGON',uv:true}:cone?{radius1:amount,radius2:0,depth:spec.depth,vertices:32,end_fill_type:'NGON',uv:true}:{size:amount,uv:true}
    void edit('primitive',{kind:scope.kind,geometryMode:'edit',selectMode:scope.editMode,
      placement:sphere?'TOP_ORTHO_EDIT_UV_SPHERE':ico?'TOP_ORTHO_EDIT_ICO_SPHERE':cylinder?'TOP_ORTHO_EDIT_CYLINDER':cone?'TOP_ORTHO_EDIT_CONE':'TOP_ORTHO_EDIT_CUBE',params,at:spec.at,rotation:[0,0,0]},scope.object)
    return
  }
  if(scope?.mouseDepth){
    const box=scope.kind==='cube'&&scope.rectangle,height=box?spec?.height:spec?.depth
    const dimensions=box?[spec?.width,spec?.depth,height]:[spec?.radius,height]
    const roundCenterKind=scope.kind==='cone'?'CONE':scope.kind==='cylinder'?'CYLINDER':null
    const centered=(box||roundCenterKind)&&scope.display==='object'&&scope.view==='top'&&spec?.centerDepth===true
    const centerBase=roundCenterKind!==null&&scope.display==='object'&&scope.view==='top'&&spec?.centerBase===true
    const fixed=box&&scope.display==='object'&&scope.view==='top'&&spec?.fixedDepth===true
    const away=(box||scope.kind==='cylinder'||scope.kind==='cone')&&scope.display==='object'&&scope.view==='top'&&spec?.depthSign===-1
    const valid=scope===cubePlacementScope()&&scope.display==='object'&&scope.view==='top'&&['cube','cylinder','cone'].includes(scope.kind)&&spec&&
      (!fixed||height===Math.max(spec.width,spec.depth))&&dimensions.every(n=>Number.isFinite(n)&&n>=.0001&&n<=1000)&&
      Array.isArray(spec.at)&&spec.at.length===3&&spec.at.every(n=>Number.isFinite(n)&&Math.abs(n)<=10000)&&
      spec.at[2]===Math.fround(scope.baseZ+(centered?0:(away?-1:1)*Math.fround(height)/2))&&!modePieModalPresent()
    if(!valid){cancelCubePlacement('å‡ ä½•ä½“å®šé«˜å·²å¤±æ•ˆ');return}
    cubePlacementIntent.value=null;tool.value='select'
    const params=box?{width:spec.width,depth:spec.depth,height:spec.height,uv:true}:scope.kind==='cone'?{radius1:spec.radius,radius2:0,depth:spec.depth,vertices:32,end_fill_type:'NGON',uv:true}:
      {radius:spec.radius,depth:spec.depth,vertices:32,end_fill_type:'NGON',uv:true}
    void edit('primitive',{kind:scope.kind,geometryMode:'object',selectMode:mode.value,...(centered&&fixed?{placement:away?'TOP_ORTHO_OBJECT_BOX_FIXED_CENTER_AWAY':'TOP_ORTHO_OBJECT_BOX_FIXED_CENTER_DEPTH'}:centered?{placement:box?(away?'TOP_ORTHO_OBJECT_BOX_CENTER_AWAY':'TOP_ORTHO_OBJECT_BOX_CENTER_DEPTH'):('TOP_ORTHO_OBJECT_'+roundCenterKind+'_CENTER_'+(away?'AWAY_DEPTH':'DEPTH'))}:centerBase?{placement:'TOP_ORTHO_OBJECT_'+roundCenterKind+'_CENTER_BASE_'+(away?'AWAY_DEPTH':'DEPTH')}:fixed?{placement:away?'TOP_ORTHO_OBJECT_BOX_FIXED_AWAY':'TOP_ORTHO_OBJECT_BOX_FIXED_DEPTH'}:away?{placement:box?'TOP_ORTHO_OBJECT_BOX_AWAY':scope.kind==='cone'?'TOP_ORTHO_OBJECT_CONE_AWAY_DEPTH':'TOP_ORTHO_OBJECT_CYLINDER_AWAY_DEPTH'}:{}),params,at:spec.at,rotation:away?[180,0,0]:[0,0,0]})
    return
  }
  if(scope?.rectangle||scope?.independentCylinder){
    if(scope!==cubePlacementScope()||modePieModalPresent()||!spec||spec.at?.[2]!==scope.baseZ){cancelPrimitiveHeight();return}
    primitiveHeight.value=scope.independentCylinder?Math.min(spec.radius*2,1000):Math.max(spec.width,spec.depth)
    primitiveHeightDraft.value=Object.freeze({scope,footprint:spec})
    status.value='è¯·è¾“å…¥'+primitiveHeightName.value+'é«˜åº¦ Z å¹¶ç¡®è®¤ Â· æœªå†™å…¥å­˜æ¡£'
    return
  }
  const sphere=scope?.kind==='uv_sphere',ico=scope?.kind==='ico_sphere',cylinder=scope?.kind==='cylinder',cone=scope?.kind==='cone',round=sphere||ico||cylinder||cone,amount=round?spec?.radius:spec?.size
  if(scope!==cubePlacementScope()||!Object.hasOwn(primitivePlacementTools,scope?.kind)||!Number.isFinite(amount)||amount<.0001||amount>1000||
      (cylinder||cone)&&(spec.depth!==amount*2||spec.depth>1000)||
      !Array.isArray(spec.at)||spec.at.length!==3||!spec.at.every(n=>Number.isFinite(n)&&Math.abs(n)<=10000)||
      spec.at[2]!==Math.fround(scope.baseZ+(round?amount:amount/2))||modePieModalPresent()){
    cancelCubePlacement('å‡ ä½•ä½“æ”¾ç½®èŒƒå›´å·²å¤±æ•ˆ');return
  }
  const params=sphere?{radius:amount,segments:32,ring_count:16,uv:true}:
    ico?{radius:amount,subdivisions:2,uv:true}:
    cylinder?{radius:amount,depth:spec.depth,vertices:32,end_fill_type:'NGON',uv:true}:
    cone?{radius1:amount,radius2:0,depth:spec.depth,vertices:32,end_fill_type:'NGON',uv:true}:{size:amount,uv:true}
  cubePlacementIntent.value=null;tool.value='select'
  void edit('primitive',{kind:scope.kind,geometryMode:'object',selectMode:mode.value,params,at:spec.at,rotation:[0,0,0]})
}
watch([cubePlacementAvailable,camera,state,workspace,objectSelection,host,cursorWorld,tool,display,mode,sel],()=>{
  if(cubePlacementIntent.value&&!cubePlacementScope())cancelCubePlacement('æ”¾ç½®è§†å›¾æˆ–å¯¹è±¡å·²å˜åŒ–')
},{flush:'post'})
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
  if(state.value.revision!==cursorDraftRevision){cursorDialog.value=false;status.value='åœºæ™¯å·²å˜åŒ–ï¼Œè¯·é‡æ–°æ‰“å¼€æ¸¸æ ‡åæ ‡';return}
  const pending=edit('cursor_place',{position:cursorDraft.value.map(Number)})
  cursorDialog.value=false
  await pending
}
const insetDialog=ref(false),insetThickness=ref('0.25'),bevelSegments=ref('1'),insetDraft=shallowRef(null)
let insetTrigger=null, insetTyped=null, bevelWheel=null
const insetGesture=shallowRef(null),insetActive=computed(()=>insetDialog.value||!!insetGesture.value)
const canTopologyPreview=computed(()=>writable.value&&!vertexCreaseOpen.value&&!modelLocked.value&&!numericTransform.value&&
  display.value==='edit'&&tool.value==='select'&&!vp?.hasGrab())
const uvCornerEditEnabled=computed(()=>canTopologyPreview.value&&!insetActive.value&&!localTarget.value&&
  uvVisible.value&&online.value&&!busy.value&&!uvLoading.value&&!uvError.value&&!uvInfo.value.block&&
  !!uvGeometry.value&&!!uvMap.value&&uvMap.value===uvInfo.value.active&&mesh.value?.uvTransformBlock===null)
function submitUvCornerEdit(command,epoch){
  if(!uvCornerEditEnabled.value||vp?.hasGrab()||epoch!==vertexGroupDocumentEpoch.value||command?.op!=='uv_transform_selected'||
    command.object!==name.value||command.revision!==state.value?.revision||command.data?.uvMap!==uvMap.value)return false
  return edit(command.op,command.data,command.object)
}
function uvCornerHistory(op){
  if(!['undo','redo'].includes(op)||!uvVisible.value||!online.value||busy.value||!state.value?.[op]||vp?.hasGrab())return false
  return edit(op)
}
function uvFollowContext(){
  return {intent:uvViewIntent,epoch:vertexGroupDocumentEpoch.value,object:name.value,revision:state.value?.revision,
    viewerOpen:uvOpen.value,viewedMap:uvMap.value,active:uvInfo.value.active,maps:uvInfo.value.maps}
}
const uvResetOpen=ref(false),uvResetSession=shallowRef(null),uvResetStale=ref(false)
const uvResetState=computed(()=>({
  display:display.value,mode:mode.value,
  enabled:canTopologyPreview.value&&!insetActive.value&&!localTarget.value&&!inCamera.value,
  epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,object:name.value,intent:uvViewIntent,
  resetBlock:mesh.value&&Object.hasOwn(mesh.value,'uvResetBlock')?mesh.value.uvResetBlock:'å°šæœªå–å¾—é‡ç½® UV æƒé™',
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
  if(!eligible.scope){status.value=eligible.reason??'å½“å‰æ— æ³•é‡ç½® UV';return false}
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
  pinBlock:mesh.value&&Object.hasOwn(mesh.value,'uvPinBlock')?mesh.value.uvPinBlock:'å°šæœªå–å¾—è®¾ç½® UV å›ºå®šç‚¹æƒé™',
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
  if(!capture){status.value=uvPinEligible.value.reason??'å½“å‰æ— æ³•è®¾ç½® UV å›ºå®šç‚¹';return false}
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
  renameBlock:mesh.value&&Object.hasOwn(mesh.value,'uvRenameBlock')?mesh.value.uvRenameBlock:'å°šæœªå–å¾—é‡å‘½å UV å›¾å±‚æƒé™',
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
  if(!eligible.scope){status.value=eligible.reason??'å½“å‰æ— æ³•é‡å‘½å UV å›¾å±‚';return false}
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
  averageBlock:mesh.value&&Object.hasOwn(mesh.value,'uvAverageBlock')?mesh.value.uvAverageBlock:'å°šæœªå–å¾—ç»Ÿä¸€æ´»åŠ¨ UV å²›æ¯”ä¾‹æƒé™',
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
  if(!eligible.scope){status.value=eligible.reason??'å½“å‰æ— æ³•ç»Ÿä¸€æ´»åŠ¨ UV å²›æ¯”ä¾‹';return false}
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
  packBlock:mesh.value&&Object.hasOwn(mesh.value,'uvPackBlock')?mesh.value.uvPackBlock:'å°šæœªå–å¾—æ‰“åŒ…æ´»åŠ¨ UV æƒé™',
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
  if(!eligible.scope){status.value=eligible.reason??'å½“å‰æ— æ³•æ‰“åŒ…æ´»åŠ¨ UV';return false}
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
  activateBlock:mesh.value&&Object.hasOwn(mesh.value,'uvActivateBlock')?mesh.value.uvActivateBlock:'å°šæœªå–å¾—åˆ‡æ¢æ´»åŠ¨ UV å›¾å±‚æƒé™',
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
  if(!eligible.scope){status.value=eligible.reason??'å½“å‰æ— æ³•è®¾ç½®æ´»åŠ¨ UV';return false}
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
  createBlock:mesh.value&&Object.hasOwn(mesh.value,'uvCreateBlock')?mesh.value.uvCreateBlock:'å°šæœªå–å¾—æ–°å»º UV å›¾å±‚æƒé™',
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
  if(!eligible.scope){status.value=eligible.reason??'å½“å‰æ— æ³•æ–°å»º UV å›¾å±‚';return false}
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
  unwrapBlock:mesh.value&&Object.hasOwn(mesh.value,'uvUnwrapBlock')?mesh.value.uvUnwrapBlock:'å°šæœªå–å¾— UV å±•å¼€æƒé™',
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
  if(!eligible.scope){status.value=eligible.reason??'å½“å‰æ— æ³•å±•å¼€ UV';return false}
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
const uvSmartOpen=ref(false),uvSmartSession=shallowRef(null),uvSmartSettings=ref({...DEFAULT_SMART_PROJECT}),uvSmartStale=ref(false)
const uvSmartState=computed(()=>({...uvUnwrapState.value,
  smartProjectBlock:mesh.value?.uvSmartProjectBlock,
  smartProjectLimit:mesh.value?.uvSmartProjectLimit
}))
const uvSmartEligible=computed(()=>smartProjectEligibility(uvSmartState.value))
const canUvSmartProject=computed(()=>!!uvSmartEligible.value.scope)
watch(uvSmartEligible,eligible=>{
  if(uvSmartOpen.value&&!sameUnwrapScope(uvSmartSession.value,eligible.scope))uvSmartStale.value=true
},{flush:'sync'})
function openUvSmartProject(){
  if(vp?.hasGrab())return false
  const eligible=uvSmartEligible.value
  if(!eligible.scope){status.value=eligible.reason??'å½“å‰æ— æ³•æ™ºèƒ½ UV æŠ•å½±';return false}
  uvSmartSession.value=eligible.scope
  uvSmartSettings.value={...DEFAULT_SMART_PROJECT};uvSmartStale.value=false;uvSmartOpen.value=true
  return true
}
function confirmUvSmartProject(){
  if(!uvSmartOpen.value||uvSmartStale.value||vp?.hasGrab())return
  const command=smartProjectCommand({scope:uvSmartSession.value,settings:uvSmartSettings.value,invalidated:uvSmartStale.value},uvSmartState.value)
  if(!command){uvSmartStale.value=true;return}
  uvSmartOpen.value=false
  return edit(command.op,command.data,command.object)
}
const uvProjectionOpen=ref(false),uvProjectionSession=shallowRef(null),uvProjectionKind=ref('CUBE'),uvProjectionSettings=ref({...DEFAULT_NATIVE_PROJECTION.CUBE}),uvProjectionStale=ref(false)
const uvProjectionState=computed(()=>({...uvUnwrapState.value,
  nativeProjectionBlock:mesh.value?.nativeProjectionBlock,nativeProjectionLimit:mesh.value?.nativeProjectionLimit
}))
const uvProjectionEligible=computed(()=>nativeProjectionEligibility(uvProjectionState.value))
const canUvProjection=computed(()=>!!uvProjectionEligible.value.scope)
const projectionCurrentState=()=>({...uvProjectionState.value,viewRotation:vp?.currentNativePose()?.rotation??null})
watch(uvProjectionEligible,eligible=>{
  if(uvProjectionOpen.value&&!sameNativeProjectionScope(uvProjectionSession.value,eligible.scope))uvProjectionStale.value=true
},{flush:'sync'})
function openUvProjection(kind){
  if(vp?.hasGrab()||!Object.hasOwn(DEFAULT_NATIVE_PROJECTION,kind))return false
  const eligible=nativeProjectionEligibility(projectionCurrentState())
  if(!eligible.scope){status.value=eligible.reason??'å½“å‰æ— æ³•æŠ•å½± UV';return false}
  uvProjectionKind.value=kind;uvProjectionSession.value=eligible.scope
  uvProjectionSettings.value={...DEFAULT_NATIVE_PROJECTION[kind]};uvProjectionStale.value=false;uvProjectionOpen.value=true
  return true
}
function confirmUvProjection(){
  if(!uvProjectionOpen.value||uvProjectionStale.value||vp?.hasGrab())return
  const command=nativeProjectionCommand({scope:uvProjectionSession.value,projection:uvProjectionKind.value,settings:uvProjectionSettings.value,invalidated:uvProjectionStale.value},projectionCurrentState())
  if(!command){uvProjectionStale.value=true;return}
  uvProjectionOpen.value=false
  return edit(command.op,command.data,command.object)
}
const uvLightmapOpen=ref(false),uvLightmapSession=shallowRef(null),uvLightmapSettings=ref({...DEFAULT_LIGHTMAP_PACK}),uvLightmapStale=ref(false)
const uvLightmapState=computed(()=>({...uvUnwrapState.value,
  lightmapPackBlock:mesh.value?.lightmapPackBlock,lightmapPackLimit:mesh.value?.lightmapPackLimit
}))
const uvLightmapEligible=computed(()=>lightmapPackEligibility(uvLightmapState.value))
const canUvLightmap=computed(()=>!!uvLightmapEligible.value.scope)
watch(uvLightmapEligible,eligible=>{
  if(uvLightmapOpen.value&&!sameLightmapPackScope(uvLightmapSession.value,eligible.scope))uvLightmapStale.value=true
},{flush:'sync'})
function openUvLightmap(){
  if(vp?.hasGrab())return false
  const eligible=uvLightmapEligible.value
  if(!eligible.scope){status.value=eligible.reason??'å½“å‰æ— æ³•å…‰ç…§è´´å›¾æ‰“åŒ…';return false}
  uvLightmapSession.value=eligible.scope
  uvLightmapSettings.value={...DEFAULT_LIGHTMAP_PACK};uvLightmapStale.value=false;uvLightmapOpen.value=true
  return true
}
function confirmUvLightmap(){
  if(!uvLightmapOpen.value||uvLightmapStale.value||vp?.hasGrab())return
  const command=lightmapPackCommand({scope:uvLightmapSession.value,settings:uvLightmapSettings.value,invalidated:uvLightmapStale.value},uvLightmapState.value)
  if(!command){uvLightmapStale.value=true;return}
  uvLightmapOpen.value=false
  return edit(command.op,command.data,command.object)
}
const uvFollowOpen=ref(false),uvFollowSession=shallowRef(null),uvFollowSettings=ref({...DEFAULT_FOLLOW_ACTIVE_QUADS}),uvFollowStale=ref(false)
const uvFollowState=computed(()=>({...uvUnwrapState.value,activeFace:activeMeshElement.value,
  followActiveQuadsBlock:mesh.value?.followActiveQuadsBlock,followActiveQuadsLimit:mesh.value?.followActiveQuadsLimit
}))
const uvFollowEligible=computed(()=>followActiveQuadsEligibility(uvFollowState.value))
const canUvFollow=computed(()=>!!uvFollowEligible.value.scope)
watch(uvFollowEligible,eligible=>{
  if(uvFollowOpen.value&&!sameFollowActiveQuadsScope(uvFollowSession.value,eligible.scope))uvFollowStale.value=true
},{flush:'sync'})
function openUvFollow(){
  if(vp?.hasGrab())return false
  const eligible=uvFollowEligible.value
  if(!eligible.scope){status.value=eligible.reason??'å½“å‰æ— æ³•æ²¿æ´»åŠ¨å››è¾¹é¢å±•å¼€';return false}
  uvFollowSession.value=eligible.scope
  uvFollowSettings.value={...DEFAULT_FOLLOW_ACTIVE_QUADS};uvFollowStale.value=false;uvFollowOpen.value=true
  return true
}
function confirmUvFollow(){
  if(!uvFollowOpen.value||uvFollowStale.value||vp?.hasGrab())return
  const command=followActiveQuadsCommand({scope:uvFollowSession.value,settings:uvFollowSettings.value,invalidated:uvFollowStale.value},uvFollowState.value)
  if(!command){uvFollowStale.value=true;return}
  uvFollowOpen.value=false
  return edit(command.op,command.data,command.object)
}
const uvViewProjectOpen=ref(false),uvViewProjectSession=shallowRef(null),uvViewProjectSettings=ref(defaultProjectFromViewSettings(false)),uvViewProjectStale=ref(false)
const uvViewProjectState=computed(()=>({...uvUnwrapState.value,
  projectFromViewBlock:mesh.value?.projectFromViewBlock,projectFromViewLimit:mesh.value?.projectFromViewLimit,
  // Camera/projection refs drive catalog updates; use fresh camera at open/confirm.
  cameraKey:camera.value,projectionKey:projection.value
}))
const uvViewProjectionRevision=ref(0)
const uvViewProjectCurrent=()=>{
  // Actual completed renderer frames invalidate cached eligibility after an
  // unsettled resize/transform, even with unchanged edit selection.
  void uvViewProjectionRevision.value
  return {...uvViewProjectState.value,view:vp?.currentProjectionView()??null}
}
const uvViewProjectEligible=computed(()=>projectFromViewEligibility(uvViewProjectCurrent()))
const canUvViewProject=computed(()=>!!uvViewProjectEligible.value.scope)
watch(uvViewProjectEligible,eligible=>{
  if(uvViewProjectOpen.value&&!sameProjectFromViewScope(uvViewProjectSession.value,eligible.scope))uvViewProjectStale.value=true
},{flush:'sync'})
function openUvViewProject(bounds=false){
  if(vp?.hasGrab())return false
  const eligible=projectFromViewEligibility(uvViewProjectCurrent())
  if(!eligible.scope){status.value=eligible.reason??'å½“å‰æ— æ³•ä»Žè§†è§’æŠ•å½±';return false}
  uvViewProjectSession.value=eligible.scope
  uvViewProjectSettings.value=defaultProjectFromViewSettings(bounds);uvViewProjectStale.value=false;uvViewProjectOpen.value=true
  return true
}
function confirmUvViewProject(){
  if(!uvViewProjectOpen.value||uvViewProjectStale.value||vp?.hasGrab())return
  const command=projectFromViewCommand({scope:uvViewProjectSession.value,settings:uvViewProjectSettings.value,invalidated:uvViewProjectStale.value},uvViewProjectCurrent())
  if(!command){uvViewProjectStale.value=true;return}
  uvViewProjectOpen.value=false
  return edit(command.op,command.data,command.object)
}
let insetToolRelease=null
// Active Inset can be selected before its face; the native scope below
// still requires exactly one eligible original face.
const insetToolAvailable=computed(()=>{
  const m=mesh.value
  return !!(writable.value&&!modelLocked.value&&display.value==='edit'&&mode.value==='f'&&!m?.objectHidden&&
    !proportionalOn.value&&!numericTransform.value&&!localTarget.value&&!extrudeActive.value&&
    ['select','move','rotate','scale','extrude','inset','bevel'].includes(tool.value)&&!vp?.hasGrab()&&
    objectSelection.value.selected.length===1&&objectSelection.value.active===name.value&&m?.faces?.length)
})
const insetToolEnabled=computed(()=>{
  const m=mesh.value,face=sel.value.length===1&&m?.faces?.[sel.value[0]]
  return !!(insetToolAvailable.value&&Array.isArray(face)&&face.length>=3&&face.length<=128&&new Set(face).size===face.length&&
    !m.hidden?.f?.includes(sel.value[0])&&face.every(i=>m.vertices[i]&&!m.hidden?.v?.includes(i)))
})
const canInset=computed(()=>(canTopologyPreview.value||tool.value==='inset'&&writable.value&&!modelLocked.value&&
  !numericTransform.value&&display.value==='edit'&&!vp?.hasGrab())&&mode.value==='f'&&sel.value.length>=1&&sel.value.length<=32)
function insetToolScope(){
  if(tool.value!=='inset'||!insetToolEnabled.value||insetActive.value)return null
  return {op:'inset_face',epoch:vertexGroupDocumentEpoch.value,revision:state.value.revision,workspace:workspace.value,
    object:name.value,mesh:mesh.value,mode:'f',ids:[...sel.value]}
}
function sameInsetToolScope(scope){
  return !!scope&&(scope.op==='bevel_edge'?bevelToolEnabled.value&&tool.value==='bevel':insetToolEnabled.value&&tool.value==='inset')&&
    scope.epoch===vertexGroupDocumentEpoch.value&&
    scope.revision===state.value?.revision&&scope.workspace===workspace.value&&scope.object===name.value&&scope.mesh===mesh.value&&
    scope.ids.length===sel.value.length&&scope.ids.every((id,i)=>id===sel.value[i])
}
function activateInsetTool(){
  if(!insetToolAvailable.value||insetActive.value)return
  tool.value='inset'
  status.value='é¢å†…æ’å·¥å…·ï¼šç‚¹å‡»é€‰ä¸­å•ä¸ªå¯è§å‡¸å¹³é¢ï¼Œå†æ‹–åŠ¨é»„è‰²çŽ¯å‘ä¸­å¿ƒå†…æ’ï¼›æ¾å¼€ç¡®è®¤ï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£'
}
// Choose Bevel on a supported shell before selecting its original edge.
const bevelToolAvailable=computed(()=>{
  const m=mesh.value
  return !!(writable.value&&!modelLocked.value&&display.value==='edit'&&mode.value==='e'&&!m?.objectHidden&&
    !proportionalOn.value&&!numericTransform.value&&!localTarget.value&&!extrudeActive.value&&
    ['select','move','rotate','scale','extrude','inset','bevel'].includes(tool.value)&&!vp?.hasGrab()&&
    objectSelection.value.selected.length===1&&objectSelection.value.active===name.value&&
    Array.isArray(m?.count)&&m.count[0]<=128&&m.count[1]<=256&&m.count[2]>=4&&m.count[2]<=128&&
    Array.isArray(m.edges)&&m.edges.length>0&&!['v','e','f'].some(k=>m.hidden?.[k]?.length)&&
    Array.isArray(m.edgeFaceCounts)&&m.edgeFaceCounts.length===m.edges.length&&m.edgeFaceCounts.every(n=>n===2)&&
    Array.isArray(m.nonManifoldEdges)&&!m.nonManifoldEdges.length)
})
const bevelToolEnabled=computed(()=>{
  const m=mesh.value,edge=sel.value.length===1&&m?.edges?.[sel.value[0]]
  if(!bevelToolAvailable.value||!Array.isArray(edge)||edge.length!==2||edge[0]===edge[1])return false
  // Native diagnostics above certify manifold contiguous edges. Require
  // the exact two valence-three endpoints of the existing bevel scope.
  return edge.every(i=>m.vertices[i]&&m.edges.filter(e=>e.includes(i)).length===3&&
    m.faces.filter(f=>f.includes(i)).length===3)
})
const canBevel=computed(()=>(canTopologyPreview.value||tool.value==='bevel'&&writable.value&&!modelLocked.value&&
  !numericTransform.value&&display.value==='edit'&&!vp?.hasGrab())&&mode.value==='e'&&sel.value.length===1)
function bevelToolScope(){
  if(tool.value!=='bevel'||!bevelToolEnabled.value||insetActive.value)return null
  return {op:'bevel_edge',epoch:vertexGroupDocumentEpoch.value,revision:state.value.revision,workspace:workspace.value,
    object:name.value,mesh:mesh.value,mode:'e',ids:[...sel.value]}
}
function activateBevelTool(){
  if(!bevelToolAvailable.value||insetActive.value)return
  tool.value='bevel'
  status.value='å€’è§’å·¥å…·ï¼šç‚¹å‡»å°åž‹å°é—­å‡¸å£³çš„å•æ¡ä¸‰ä»·å‡¸æ£±ï¼›å†æ‹–åŠ¨é»„è‰²çŽ¯å‘å¤–å¢žåŠ åç§»é‡ï¼Œæ»šè½®æ”¹æ®µæ•°1â€“4 Â· æœªå†™å…¥å­˜æ¡£'
}
const bevelDraft=computed(()=>insetDraft.value?.op==='bevel_edge')
const validSegments=computed(()=>!bevelDraft.value||(String(bevelSegments.value).trim()!==''&&
  Number.isInteger(Number(bevelSegments.value))&&Number(bevelSegments.value)>=1&&Number(bevelSegments.value)<=4))
const validInset=computed(()=>String(insetThickness.value).trim()!==''&&Number.isFinite(Number(insetThickness.value))&&
  Number(insetThickness.value)>=1e-5&&Number(insetThickness.value)<=1000&&validSegments.value)
const insetStage=ref(''),insetApproved=ref(false)
const matchingInset=computed(()=>{
  const d=insetDraft.value
  return !!d&&(bevelDraft.value?canBevel.value:canInset.value)&&(!d.toolScope||sameInsetToolScope(d.toolScope))&&name.value===d.object&&state.value?.revision===d.revision&&sel.value.length===d.ids.length&&sel.value.every((id,i)=>id===d.ids[i])
})
const insetQueue=latestQueue(()=>state.value?.revision,job=>api(job.bevel?'/api/preview-bevel':'/api/preview-inset',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(result,error)=>{
  if(!insetActive.value||!matchingInset.value||!validInset.value)return
  insetApproved.value=!!result&&result.object===insetDraft.value.object
  vp?.insetPreview(insetApproved.value?result:null,bevelDraft.value&&Number(bevelSegments.value)>1)
  insetStage.value=insetApproved.value
    ? (result.modifiersOmitted?'åŽŸç½‘æ ¼é¢„è§ˆ Â· ä¿®æ”¹å™¨ç¡®è®¤åŽæ›´æ–° Â· æœªå†™å…¥':'é¢„è§ˆå°±ç»ª Â· æœªå†™å…¥å­˜æ¡£')
    : error?.message||'æ— æ³•é¢„è§ˆå½“å‰é€‰æ‹©'
  // Drag-release may precede the last native preview. Only that exact,
  // still-current thickness is allowed to submit, or Esc retires it.
  if(insetToolRelease){
    const pending=insetToolRelease
    if(pending.scope!==insetDraft.value?.toolScope||pending.thickness!==Number(insetThickness.value)||
       pending.segments!==Number(bevelSegments.value)||!sameInsetToolScope(pending.scope)){cancelInset();return}
    if(insetApproved.value)applyInset()
    else cancelInset((bevelDraft.value?'å€’è§’':'å†…æ’')+'æœªç¡®è®¤ï¼š'+insetStage.value+' Â· æœªå†™å…¥å­˜æ¡£')
  }
})
watch([insetActive,insetThickness,bevelSegments,matchingInset],()=>{
  insetQueue.invalidate()
  insetApproved.value=false
  vp?.insetPreview(null)
  if(!insetActive.value)return
  if(!matchingInset.value){cancelInset('åœºæ™¯æˆ–é€‰æ‹©å·²å˜åŒ–ï¼Œæœªå†™å…¥å­˜æ¡£');return}
  if(!validSegments.value){insetStage.value='æ®µæ•°å¿…é¡»ä¸º 1â€“4 çš„æ•´æ•°';return}
  if(!validInset.value){
    const bevel=bevelDraft.value
    insetStage.value=insetGesture.value&&Number(insetThickness.value)===0
      ? (bevel?'è¿œç¦»æ‰€é€‰è¾¹çš„ä¸­ç‚¹ï¼Œæˆ–ç›´æŽ¥è¾“å…¥åç§»é‡':'å‘é€‰é¢ä¸­å¿ƒç§»åŠ¨é¼ æ ‡ï¼Œæˆ–ç›´æŽ¥è¾“å…¥åŽšåº¦')
      : (bevel?'è¯·è¾“å…¥æœ‰æ•ˆçš„æ­£åç§»é‡':'è¯·è¾“å…¥æœ‰æ•ˆçš„æ­£åŽšåº¦')
    return
  }
  insetStage.value='æ­£åœ¨è®¡ç®—é¢„è§ˆâ€¦'
  const d=insetDraft.value,n=Number(insetThickness.value)
  insetQueue.submit({object:d.object,...(bevelDraft.value
    ? {bevel:{mode:'e',ids:d.ids,width:n,segments:Number(bevelSegments.value)}}
    : {inset:{mode:'f',ids:d.ids,thickness:n}})})
},{flush:'sync'})
const insetTitle=computed(()=>bevelDraft.value?'å•è¾¹å€’è§’':(insetDraft.value?.ids.length??0)>1?'ç›¸é‚»é¢åŒºåŸŸå†…æ’':'å•é¢å†…æ’')
function cancelInset(message=bevelDraft.value?'å€’è§’å·²å–æ¶ˆï¼Œæœªå†™å…¥å­˜æ¡£':'å†…æ’å·²å–æ¶ˆï¼Œæœªå†™å…¥å­˜æ¡£'){
  if(insetDraft.value?.toolScope)vp?.releaseEditLinearPointer()
  insetToolRelease=null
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
  if(insetToolRelease)return true
  if(point&&insetTyped===null){
    const thickness=insetGesture.value(point)
    if(thickness!==null)insetThickness.value=String(Math.min(1000,thickness).toFixed(5))
  }
  if(action==='confirm'){
    const scope=insetDraft.value?.toolScope
    if(!scope)applyInset()
    else if(!sameInsetToolScope(scope)||!validInset.value)cancelInset((bevelDraft.value?'å€’è§’é‡Šæ”¾åç§»é‡/æ®µæ•°':'å†…æ’é‡Šæ”¾åŽšåº¦')+'æ— æ•ˆï¼Œæœªå†™å…¥å­˜æ¡£')
    else if(insetApproved.value)applyInset()
    else if(insetStage.value==='æ­£åœ¨è®¡ç®—é¢„è§ˆâ€¦'){
      insetToolRelease={scope,thickness:Number(insetThickness.value),segments:Number(bevelSegments.value)}
      status.value=(bevelDraft.value?'ç­‰å¾…æ­¤åç§»é‡ä¸Žæ®µæ•°':'ç­‰å¾…æ­¤åŽšåº¦')+'çš„åŽŸç”Ÿé¢„è§ˆ Â· Esc å¯ä»¥å–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£'
    }else cancelInset((bevelDraft.value?'å€’è§’':'å†…æ’')+'æœªç¡®è®¤ï¼š'+insetStage.value+' Â· æœªå†™å…¥å­˜æ¡£')
  }
  return true
}
function insetWheel(e){
  if(!insetGesture.value||insetToolRelease||!bevelDraft.value||!bevelWheel||e.ctrlKey||e.metaKey||
     Math.abs(e.deltaX)>Math.abs(e.deltaY))return
  const step=bevelWheel(e.deltaY,e.deltaMode)
  if(step)bevelSegments.value=String(Math.max(1,Math.min(4,Number(bevelSegments.value)+step)))
}
function insetKey(e){
  if(e.code==='Escape'){cancelInset();return}
  if(insetToolRelease)return
  if(e.code==='Enter'||e.code==='NumpadEnter'){
    if(!e.repeat){
      if(insetDraft.value?.toolScope){vp?.releaseEditLinearPointer();insetPointerEvent('confirm',null)}
      else applyInset()
    }
    return
  }
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(e.key==='Backspace')insetTyped=insetTyped?.slice(0,-1)||null
  else if(/^[0-9.]$/.test(e.key)&&((insetTyped||'').length<14)&&/^\d*\.?\d*$/.test((insetTyped||'')+e.key))
    insetTyped=(insetTyped||'')+e.key
  else return
  insetThickness.value=insetTyped||'0'
}
function canOpenInset(op='inset_face'){
  return !(!(op==='bevel_edge'?canBevel.value:canInset.value)||individualInsetOpen.value||checkerOpen.value||shrinkFattenOpen.value||bisectOpen.value||sphereOpen.value||extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value||insetActive.value||vp?.hasGrab()||cursorDialog.value||snapDialog.value)
}
function openInset(trigger,preferPointer=false,op='inset_face'){
  if(!canOpenInset(op))return false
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
function startInsetTool(scope,drag){
  if(!sameInsetToolScope(scope)||!canOpenInset('inset_face')||typeof drag!=='function')return false
  insetTrigger=null;insetTyped=null;insetToolRelease=null;bevelWheel=null
  bevelSegments.value='1';insetThickness.value='0'
  insetDraft.value={object:scope.object,revision:scope.revision,ids:scope.ids,op:'inset_face',toolScope:scope}
  insetGesture.value=drag
  status.value='é¢å†…æ’æ‰‹æŸ„ Â· å‘ä¸­å¿ƒæ‹–åŠ¨ï¼Œæ¾å¼€ç¡®è®¤ï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£'
  return true
}
function startBevelTool(scope,drag){
  if(!sameInsetToolScope(scope)||!canOpenInset('bevel_edge')||typeof drag!=='function')return false
  insetTrigger=null;insetTyped=null;insetToolRelease=null;bevelWheel=bevelWheelSteps()
  bevelSegments.value='1';insetThickness.value='0'
  insetDraft.value={object:scope.object,revision:scope.revision,ids:scope.ids,op:'bevel_edge',toolScope:scope}
  insetGesture.value=drag
  status.value='å•è¾¹å€’è§’æ‰‹æŸ„ Â· å‘å¤–æ‹–åŠ¨ï¼Œæ»šè½®æ”¹æ®µæ•°ï¼Œæ¾å¼€ç¡®è®¤ï¼ŒEscå–æ¶ˆ Â· æœªå†™å…¥å­˜æ¡£'
  return true
}
function applyInset(){
  const draft=insetDraft.value
  if(!insetActive.value||!draft||!validInset.value||!insetApproved.value)return
  if(!matchingInset.value||vp?.hasGrab()){
    cancelInset('åœºæ™¯æˆ–é€‰æ‹©å·²å˜åŒ–ï¼Œæœªå†™å…¥å­˜æ¡£')
    return
  }
  const thickness=Number(insetThickness.value),segments=Number(bevelSegments.value)
  if(draft.toolScope)vp?.releaseEditLinearPointer()
  insetToolRelease=null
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
const weldLabel=computed(()=>({DISTANCE:'æŒ‰è·ç¦»åˆå¹¶',CENTER:'åˆå¹¶åˆ°ä¸­å¿ƒ',CURSOR:'åˆå¹¶åˆ° 3D æ¸¸æ ‡',FIRST:'åˆå¹¶åˆ°é¦–é€‰ç‚¹',LAST:'åˆå¹¶åˆ°æœ«é€‰ç‚¹'})[weldKind.value])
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
  weldStage.value=weldResult.value?'é¢„è§ˆå°±ç»ª Â· æœªå†™å…¥å­˜æ¡£':error?.message||'æ— æ³•é¢„è§ˆåˆå¹¶'
})
watch([weldActive,weldDistance,weldMatching,weldKind],()=>{
  weldQueue.invalidate();weldResult.value=null;vp?.weldPreview(null)
  if(!weldActive.value)return
  if(!weldMatching.value){weldDialog.value=false;status.value='åœºæ™¯æˆ–é€‰æ‹©å·²å˜åŒ–ï¼Œæœªå†™å…¥åˆå¹¶';return}
  if(!weldValid.value){weldStage.value='è¯·è¾“å…¥ 0.000001â€“10 çš„æœ‰æ•ˆè·ç¦»';return}
  const d=weldDraft.value
  weldStage.value='æ­£åœ¨è®¡ç®—åˆå¹¶é¢„è§ˆâ€¦'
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
  slideVertexStage.value=slideVertexResult.value?'é¢„è§ˆå°±ç»ª Â· æœªå†™å…¥å­˜æ¡£':error?.message||'æ— æ³•é¢„è§ˆæ»‘ç§»'
})
watch([slideVertexActive,slideVertexMatching,slideVertexEndpoint,slideVertexFactor],(_,previous)=>{
  slideVertexQueue.invalidate()
  const had=!!slideVertexResult.value
  slideVertexResult.value=null
  if(had)vp?.weldPreview(null)
  if(!slideVertexActive.value){if(had||previous?.[0])vp?.insetPreview(null);return}
  if(!slideVertexMatching.value){cancelVertexSlide('åœºæ™¯æˆ–é€‰æ‹©å˜åŒ–ï¼Œæœªå†™å…¥');return}
  if(!slideVertexValid.value){vp?.insetPreview(null);slideVertexStage.value=slideVertexGesture.value?'æŠŠé¼ æ ‡ç§»å‘è¦æ»‘å…¥çš„è¾¹ï¼Œå†ç­‰å¾…åŽŸç”Ÿé¢„è§ˆã€‚':'é€‰æ‹©ç›¸é‚»ç‚¹ï¼Œè¾“å…¥ 0.00001â€“0.99 çš„æ¯”ä¾‹ã€‚';return}
  const d=slideVertexDraft.value
  if(slideVertexGesture.value){
    // Keep a rail guide visible while the authoritative Blender preview is pending.
    vp?.insetPreview({object:d.object,inner:[],spokes:[[mesh.value.vertices[d.start],mesh.value.vertices[slideVertexEndpoint.value]]]},false,0xd3a860)
  }else vp?.insetPreview(null)
  slideVertexStage.value='æ­£åœ¨è®¡ç®—åŽŸè¾¹ä¸Šçš„æ»‘ç§»â€¦'
  slideVertexQueue.submit({object:d.object,slide:{mode:'v',ids:[d.start],tip:slideVertexEndpoint.value,factor:slideVertexFactor.value}})
},{flush:'sync'})
function openSlideVertex(preferPointer=false){
  if(!canSlideVertex.value||slideVertexActive.value||insetActive.value||weldDialog.value||deleteDialog.value||
      dissolveDialog.value||dissolveFacesDialog.value||opSearchOpen.value||snapDialog.value||cursorDialog.value)return false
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
function cancelVertexSlide(message='é¡¶ç‚¹æ»‘ç§»å·²å–æ¶ˆï¼Œæœªå†™å…¥å­˜æ¡£'){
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
const quickBoolModes=[['DIFFERENCE','å·®é›†'],['UNION','å¹¶é›†'],['INTERSECT','äº¤é›†']]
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
    status.value='å·²åˆ‡æ¢æ´»åŠ¨å¯¹è±¡ï¼›æ–°ç›®æ ‡ä¸æ”¯æŒå¿«é€Ÿå¸ƒå°”ï¼Œæœªå†™å…¥'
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
  joinStage.value=joinResult.value?'é¢„è§ˆå°±ç»ª Â· æœªå†™å…¥å­˜æ¡£':error?.message||'æ— æ³•åˆå¹¶å½“å‰å¯¹è±¡'
})
watch([joinDialog,joinMatching],()=>{
  joinQueue.invalidate();joinResult.value=null
  if(!joinDialog.value)return
  if(!joinMatching.value){joinDialog.value=false;return}
  const d=joinDraft.value
  joinStage.value='æ­£åœ¨æ ¸å¯¹ä¸¤ä»¶ç½‘æ ¼åŠå…¶å¼•ç”¨â€¦'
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
  triPairStage.value=triPairResult.value?'é¢„è§ˆå°±ç»ª Â· æœªå†™å…¥å­˜æ¡£':error?.message||'æ— æ³•åˆå¹¶æ‰€é€‰ä¸‰è§’å¯¹'
})
watch(triPairParams,params=>{
  triPairQueue.invalidate();triPairResult.value=null
  if(!params){if(triPairDialog.value)triPairDialog.value=false;return}
  triPairStage.value='æ­£åœ¨æ£€æŸ¥è¦ç§»é™¤çš„å…±äº«è¾¹â€¦'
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
  triangulateStage.value=triangulateResult.value?'é¢„è§ˆå°±ç»ª Â· æœªå†™å…¥å­˜æ¡£':error?.message||'æ— æ³•ä¸‰è§’åŒ–æ‰€é€‰é¢'
})
watch(triangulateParams,params=>{
  triangulateQueue.invalidate();triangulateResult.value=null
  if(!params){if(triangulateDialog.value)triangulateDialog.value=false;return}
  triangulateStage.value='æ­£åœ¨ç”¨ Blender è®¡ç®—çœŸå®žå¯¹è§’è¾¹â€¦'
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
function individualExtrudeLiveState(fromExtrudeGroup=false){
  return {enabled:(canTopologyPreview.value&&tool.value==='select'||fromExtrudeGroup&&tool.value==='extrude'&&extrudeToolAvailable.value&&!extrudeActive.value)&&!localTarget.value&&!insetActive.value&&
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
    if(!validCheckerReply(reply,request)){err.value='é—´éš”å–æ¶ˆé€‰æ‹©ï¼šæ— æ³•éªŒè¯ Blender é€‰åŒºå›žæ‰§';return}
    sel.value=reply.ids
    meshPickHistory.value=reply.active===null?[]:history.filter(i=>reply.ids.includes(i))
    err.value=''
    status.value='é—´éš”å–æ¶ˆé€‰æ‹©ï¼š'+reply.ids.length+' '+labels[scope.mode]+' Â· æœªå†™å…¥å­˜æ¡£'
  }catch(error){if(current())err.value='é—´éš”å–æ¶ˆé€‰æ‹©å¤±è´¥ï¼š'+error.message}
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
function extrudeNormalsLiveState(fromExtrudeGroup=false){
  return {enabled:(canTopologyPreview.value&&tool.value==='select'||fromExtrudeGroup&&tool.value==='extrude'&&extrudeToolAvailable.value&&!extrudeActive.value)&&!localTarget.value&&!insetActive.value&&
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
  fillStage.value=fillResult.value?'é¢„è§ˆå°±ç»ª Â· æœªå†™å…¥å­˜æ¡£':error?.message||'æ— æ³•å¡«å……å½“å‰å¼€å£'
})
watch(fillParams,params=>{
  fillQueue.invalidate();fillResult.value=null
  if(!params){if(fillDialog.value)fillDialog.value=false;return}
  fillStage.value='æ­£åœ¨ç”¨ Blender è®¡ç®—è¡¥é¢å’ŒçœŸå®žå¯è§åŒºåŸŸâ€¦'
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
  bridgeStage.value=bridgeResult.value?'é¢„è§ˆå°±ç»ª Â· æœªå†™å…¥å­˜æ¡£':error?.message||'æ— æ³•æ¡¥æŽ¥å½“å‰é€‰æ‹©'
})
watch(bridgeParams,params=>{
  bridgeQueue.invalidate();bridgeResult.value=null
  if(!params){if(bridgeDialog.value)bridgeDialog.value=false;return}
  bridgeStage.value='æ­£åœ¨è®¡ç®—ä¸¤æ¡çŽ¯ä¹‹é—´çš„è¿žæŽ¥é¢â€¦'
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
  splitStage.value=splitResult.value?'é¢„è§ˆå°±ç»ª Â· æœªå†™å…¥å­˜æ¡£':error?.message||'æ— æ³•åŽŸåœ°æ‹†åˆ†å½“å‰é€‰æ‹©'
})
watch(splitParams,params=>{
  splitQueue.invalidate();splitResult.value=null
  if(!params){if(splitDialog.value)splitDialog.value=false;return}
  splitStage.value='æ­£åœ¨è®¡ç®—é€‰é¢ä¸Žæœªé€‰é¢çš„å…±ç”¨è¾¹â€¦'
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
  normalsStage.value=normalsResult.value?'é¢„è§ˆå°±ç»ª Â· æœªå†™å…¥å­˜æ¡£':error?.message||'æ— æ³•é‡ç®—å½“å‰é€‰æ‹©çš„æ³•çº¿'
})
watch(normalsParams,params=>{
  normalsQueue.invalidate();normalsResult.value=null
  if(!params){if(normalsDialog.value)normalsDialog.value=false;return}
  normalsStage.value='æ­£åœ¨æ ¸å¯¹æ‰€é€‰é¢çš„ç»•å‘â€¦'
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
  duplicateStage.value=duplicateResult.value?'é¢„è§ˆå°±ç»ª Â· æœªå†™å…¥å­˜æ¡£':error?.message||'æ— æ³•å¤åˆ¶å½“å‰å¯¹è±¡'
  if(duplicateResult.value&&confirmObjectDuplicateWhenReady===duplicateParams.value)applyDuplicate()
  else confirmObjectDuplicateWhenReady=null
})
watch(duplicateResult,r=>vp?.duplicatePreview(r),{flush:'post'})
watch(duplicateParams,params=>{
  duplicateQueue.invalidate();duplicateResult.×½ýßfòµë(š+myÖW2¢FB‚w6VÆV7BÖ–çFW&–÷"Öf6W2rÂ~˜žhºžXh^˜:Ž™Ú"rÅ²u6VÆV7B–çFW&–÷"f6W2rÂt–çFW&–÷"f6W2uÒÂ~˜žhº’(¢hÈžx›ž[èXZŽ˜’rÆ6å6VÆV7D–çFW&–÷$f6W2çfÇVRÇ6VÆV7D–çFW&–÷$f6W2¢FB‚w6VÆV7BÖÆö÷6RÖW‡FVæBrÂ~hšž[R+riÛîiZ>XzKÙ^ûÈŽ{Ùš^™˜NXªûÈ’rÅ²u6VÆV7BÆö÷6RvVöÖWG'’W‡FVæBrÂu6VÆV7BÆö÷6RW‡FVæBuÒÂ~˜žhº’(¢hÈžx›ž[èXZŽ˜’rÆ6å6VÆV7DÆö÷6RçfÇVRÆW‡FVæDÆö÷6TvVöÖWG'’¢FB‚w6VÆV7BÖÆö÷6RrÂ~˜žhºžiÛîiZ>XzKÙRrÅ²u6VÆV7BÆö÷6RvVöÖWG'’rÂu6VÆV7BÆö÷6RuÒÂ~˜žhº’(¢hÈžx›ž[èXZŽ˜’rÆ6å6VÆV7DÆö÷6RçfÇVRÇ6VÆV7DÆö÷6TvVöÖWG'’¢FB‚w6VÆV7BÖæöâÖÖæ–föÆBrÂ~˜žhºž™ÙîkX[Ú"rÅ²u6VÆV7BæöâÔÖæ–föÆBrÂtæöâÖæ–föÆBuÒÂ~˜žhº’(¢hÈžx›ž[èXZŽ˜’rÆ6å6VÆV7DæöäÖæ–föÆBçfÇVRÇ6VÆV7DæöäÖæ–föÆDVFvW2¢FB‚w6VÆV7BÖ&÷VæF'’rÂ~hšž[^X‹™zÞYŽ‹ëžyXÎxêòrÅ²u6VÆV7B&÷VæF'’Æö÷2rÂtW‡æB&÷VæF'’uÒÂ~˜žhº’(¢‹ëžyXÂrÆ6å6VÆV7D&÷VæF'’çfÇVRÇ6VÆV7D&÷VæF'”Æö÷2¢FB‚w6VÆV7BÖÆö÷×&Vv–öârÂ~‹ëžyXÎxêþ˜žXh^˜:ŽXË®YùòrÅ²tÆö÷Fò&Vv–öârÂu6VÆV7BÆö÷–ææW"Õ&Vv–öâuÒÂ~˜žhº’(¢˜žhºž[ê®xêòrÆ6å6VÆV7DÆö÷&Vv–öâçfÇVRÂ‚“Óç6VÆV7DÆö÷&Vv–öâ‚’¢FB‚w6VÆV7BÖÆö÷×&Vv–öâÖÆ&vW"rÂ~‹ëžyXÎxêþ˜žhºž‹è>ZJ~XË®YùòrÅ²u6VÆV7B&–vvW"Æö÷&Vv–öâuÒÂ~˜žhº’(¢˜žhºž[ê®xêòrÆ6å6VÆV7DÆö÷&Vv–öâçfÇVRÂ‚“Óç6VÆV7DÆö÷&Vv–öâ‡G'VR’¢FB‚w6VÆV7BÖf6R×&Vv–öâÖ&÷VæF'’rÂ~™Ú.˜žXË®‹ÚÎ‹ëžyXÎ‹ë’rÅ²u&Vv–öâFòÆö÷rÂu6VÆV7B&÷VæF'’Æö÷uÒÂ~˜žhº’(¢˜žhºž[ê®xêòrÆ6ä6öçfW'Df6U&Vv–öâçfÇVRÇ6VÆV7Df6U&Vv–öä&÷VæF'’¢FB‚v–çfW'BÖö&¦V7B×6VÆV7F–öârÂ~XøÞ˜žXúþ˜žZûž‹rÅ²t–çfW'Bö&¦V7B6VÆV7F–öârÂu6VÆV7B–çfW'6RuÒÂ~˜žhº’(¢XøÞ˜’rÆ6ä–çfW'Dö&¦V7E6VÆV7F–öâçfÇVRÆ–çfW'D7W'&VçDö&¦V7E6VÆV7F–öâÂt7G&Â´’r¢FB‚v–çfW'BÖÖW6‚×6VÆV7F–öârÂ~XøÞ˜ž{ÙjÎXX>{JrÅ²t–çfW'B6VÆV7F–öârÂu6VÆV7B–çfW'6RuÒÂ~˜žhº’(¢XøÞ˜’rÆ6ä–çfW'DÖW6…6VÆV7F–öâçfÇVRÆ–çfW'D7W'&VçDÖW6…6VÆV7F–öâÂt7G&Â´’r¢–b†F—7Æ’çfÇVSÓÓÒvVF—Br—°¢FB‚w6VÆV7BÖÆÂÖÖW6‚rÂ~XZŽ˜ž{ÙjÎXX>{JrÅ²u6VÆV7BÆÂÖW6‚VÆVÖVçG2uÒÂ~˜žhº’rÆ6ä–çfW'DÖW6…6VÆV7F–öâçfÇVRÇ6VÆV7DÆÂÂtr¢FB‚w6VÆV7BÖæöæRÖÖW6‚rÂ~XùnkhŽXZŽ˜ž{ÙjÎXX>{JrÅ²tFW6VÆV7BÆÂÖW6‚VÆVÖVçG2rÂu6VÆV7BæöæRuÒÂ~˜žhº’rÆ6ä–çfW'DÖW6…6VÆV7F–öâçfÇVRÆFW6VÆV7DÆÂÂtÇB´r¢FB‚w6VÆV7BÖ&÷‚ÖÖW6‚rÂ~jn˜’rÅ²t&÷‚6VÆV7BuÒÂ~˜žhº’rÆ6ä–çfW'DÖW6…6VÆV7F–öâçfÇVRÆ&÷…FööÂÂt"r¢FB‚w6VÆV7BÖ6—&6ÆRÖÖW6‚rÂ~X‹~˜’rÅ²t6—&6ÆR6VÆV7BuÒÂ~˜žhº’rÆ6ä6—&6ÆU6VÆV7B‚’Ç7F'D6—&6ÆU6VÆV7BÂt2rÂ~XÙ^XéþZx¾{ÙjÎx+žûÈþ‹ëžûÈþ™Ú.ûÉ¾K¸^XúþŠxh‰e‚×&žûÉ¾KˆÞXižZÙŽj2r¢FB‚w6VÆV7BÖÆ76òÖÖW6‚rÂ~ZY~{J.˜žXùnûÈŽz›þ˜þi»þhÚ.ûÈ’rÅ²tÆ76ò6VÆV7BrÂ~ZY~{J"uÒÂ~˜žhº’rÆ6äÆ76õFööÂ‚’Ç7F'DÆ76õFööÂÂt7G&Â¾Xû>™JârÂt7G&Â¾Xû>™JîXª˜žûÈÄ7G&Âµ6†–gB¾Xû>™JîXxþ˜žûÉ¾Zéî[ø>KˆÞiJþhÈi»þhÚ.ûÈÎz›þ˜þjŠ[ÈþXúþyJŽ[zn™JîZY~{J.i»þhÚ.ûÉ¾iÊ®XižXZ^ZÙŽj2r¢FB‚w6VÆV7B×6†÷'FW7B×F‚rÂ~˜žhºžiÈyúÞ‹zþ[èBrÅ²u6VÆV7B6†÷'FW7BF‚rÂu6†÷'FW7BF‚uÒÂ~˜žhº’(¢y»Ž‹ùârÂ6†÷'FW7EF„VÆ–v–&ÆRçfÇVRbb&Vv–öåVæF–ærçfÇVRÇ6VÆV7E6†÷'FW7EF‚ÂrrÂ~hZ[Þ˜žhºžKŠNKŠ®XúþŠxx+žh‰n‹ëžûÉ¾hÈžXéþZx¾{ÙjÎ[˜:Ž‹yÞzk¾Šêzé~ûÈÎKˆÞXižZÙŽj>8"r¢FB‚w6VÆV7BÖVFvRÖÆö÷rÂ~‹ëž[ê®xêòrÅ²tVFvRÆö÷2uÒÂ~˜žhº’(¢˜žhºž[ê®xêòrÆVFvU6VÆV7F–öå6VVBçfÇVRÓÖçVÆÂÂ‚“Óæ6†ö÷6TVFvW2†VFvU6VÆV7F–öå6VVBçfÇVRÂvÆö÷rÇG'VR’¢FB‚w6VÆV7BÖVFvR×&–ærrÂ~‹ëžxêòrÅ²tVFvR&–æw2uÒÂ~˜žhº’(¢˜žhºž[ê®xêòrÆVFvU6VÆV7F–öå6VVBçfÇVRÓÖçVÆÂÂ‚“Óæ6†ö÷6TVFvW2†VFvU6VÆV7F–öå6VVBçfÇVRÂw&–ærrÇG'VR’¢FB‚w6VÆV7BÖÖ—'&÷"ÖÖW6‚rÂ~˜žhºž™YÎX8þXX>{JrÅ²u6VÆV7BÖ—'&÷"rÂtÖ—'&÷"6VÆV7F–öâuÒÂ~˜žhº’rÆ6å6VÆV7E&Vv–öâçfÇVRÂ‚“Óç6VÆV7E&Vv–öâ‚tÔ•%$õ"r’¢FB‚w6VÆV7BÖçF‚ÖÖW6‚rÂ~™{N™©NXùnkhŽ˜žhº’rÅ²t6†V6¶W"FW6VÆV7BrÂu6VÆV7BçF‚rÂ~j8¾y¹ŽXùnkhŽ˜žhº’uÒÂ~˜žhº’rÂ6†V6¶W$VÆ–v–&ÆRçfÇVRç66÷RÀ¢÷Vä6†V6¶W%6VÆV7F–öâÂrrÆ6†V6¶W$VÆ–v–&ÆRçfÇVRç&V6öçÇÂ~K¸îkK¾XªŽXX>{J[ÈZx¾KªNi»þXùnkhŽûÈþKùÞyYžûÉ¾Xú®iKž˜žXË®ûÈÎKˆÞXižXZ^ZÙŽj>8"r¢FB‚w6VÆV7B×6†'ÖÖW6‚rÂ~˜žhºž™I‹ëžûÈƒ3+ûÈ’rÅ²u6VÆV7B6†'VFvW2rÂu6†'VFvW2uÒÂ~˜žhº’rÆ6å6VÆV7E6†'çfÇVRÂ‚“Óç6VÆV7E&Vv–öâ‚u4„%r’¢FB‚w6VÆV7BÖÖ÷&RrÂ~hšžZJ~˜žXË¢rÅ²u6VÆV7BÖ÷&RrÂtw&÷r6VÆV7F–öâuÒÂ~˜žhº’(¢hšžZJ~ûÈþ{Êž[òrÆ6å6VÆV7E&Vv–öâçfÇVRÂ‚“Óç6VÆV7E&Vv–öâ‚tÔõ$Rr’Ât7G&Â´çVÒ²r¢FB‚w6VÆV7BÖÆW72rÂ~{Êž[þ˜žXË¢rÅ²u6VÆV7BÆW72rÂu6‡&–æ²6VÆV7F–öâuÒÂ~˜žhº’(¢hšžZJ~ûÈþ{Êž[òrÆ6å6VÆV7E&Vv–öâçfÇVRÂ‚“Óç6VÆV7E&Vv–öâ‚tÄU52r’Ât7G&Â´çVÞ(‰"r¢Ð¢FB‚w6VÆV7BÖÆ–æ¶VBrÂ~˜žhºžy»Ž‹ùîXX>{JrÅ²u6VÆV7BÆ–æ¶VBrÂtÆ–æ¶VB6VÆV7F–öâuÒÂ~˜žhº’(¢y»Ž‹ùârÆ6å6VÆV7DÆ–æ¶VBçfÇVRÇ6VÆV7DÆ–æ¶VDÖW6‚Ât7G&Â´Âr¢–b†F—7Æ’çfÇVSÓÓÒvö&¦V7Br–FB‚v†–FRÖö&¦V7G2rÂ~™©‰xþh˜˜žZûž‹rÅ²t†–FR6VÆV7FVBrÂt†–FRö&¦V7G2uÒÂ~xšžKÙ2(¢i‹îzK®ûÈþ™©‰xòrÆ6ä†–FTö&¦V7G2çfÇVRÆ†–FU6VÆV7FVDö&¦V7G2Ât‚r¢–b†F—7Æ’çfÇVSÓÓÒvö&¦V7Br–FB‚w&WfVÂÖö&¦V7G2rÂ~i‹îzK®™©‰xþZûž‹rÅ²u&WfVÂö&¦V7G2rÂu6†÷r†–FFVâö&¦V7G2uÒÂ~xšžKÙ2(¢i‹îzK®ûÈþ™©‰xòrÆ6å&WfVÄö&¦V7G2çfÇVRÇ&WfVÄ†–FFVäö&¦V7G2ÂtÇB´‚r¢–b†F—7Æ’çfÇVSÓÓÒvö&¦V7Br–FB‚v†–FR×Vç6VÆV7FVBÖö&¦V7G2rÂ~™©‰xþiÊ®˜ž{ÙjÂrÅ²t†–FRVç6VÆV7FVBö&¦V7G2uÒÂ~xšžKÙ2(¢i‹îzK®ûÈþ™©‰xòrÆ6ä†–FUVç6VÆV7FVDö&¦V7G2çfÇVRÆ†–FUVç6VÆV7FVDö&¦V7G2Âu6†–gB´‚r¢FB‚v†–FRÖÖW6‚rÂ~™©‰xþh˜˜žXX>{JrÅ²t†–FR6VÆV7FVBuÒÂ~{ÙjÂ(¢XúþŠxh
rrÆ6ä†–FTÖW6‚çfÇVRÂ‚“ÓæÖW6…f—6–&–Æ—G’‚t„”DRr’Ât‚r¢FB‚w&WfVÂÖÖW6‚rÂ~i‹îzK®™©‰xþXX>{JrÅ²u&WfVÂ†–FFVâuÒÂ~{ÙjÂ(¢XúþŠxh
rrÆ6å&WfVÄÖW6‚çfÇVRÂ‚“ÓæÖW6…f—6–&–Æ—G’‚u$UdTÂr’ÂtÇB´‚r¢FB‚vFVÆWFRrÂ~XŠ™šBrÅ²tFVÆWFRrÂu&VÖ÷fRuÒÂ~{ÙjÂ(¢{Én‹érÆ6äFVÆWFRçfÇVRÆ÷VäFVÆWFRÂu‚r¢–b‡7FFRçfÇVSòæö&¦V7DFVÆWFTVæ&ÆVCÓÓ×G'VR—°¢6öç7B&WF–ã×7FFRçfÇVSòæÖFW&–Å&W6W'fTVæ&ÆVCÓÓ×G'VRbfÖW6‚çfÇVSòæÖFW&–Å6Æ÷D–æfóòç6Æ÷G3òæÆVæwFƒÓÓÓ¢–b‡&WF–â–FB‚vFVÆWFRÖö&¦V7B×&W6W'fRÖÖFW&–ÂrÂ~XŠ™šNZûž‹[›nKùÞyYžiÙ‹JŽûÈ„f¶RW6W.ûÈ’rÅ²tFVÆWFRö&¦V7B&W6W'fRÖFW&–ÂrÂtFVÆWFRö&¦V7BrÂtf¶RW6W"uÒÂ~xšžKÙ2rÆ6äö&¦V7DFVÆWFTg&öÕ6V&6‚çfÇVRÆ÷Väö&¦V7DFVÆWFRÂu‚òFVÆWFRrÂ~K¸^XéþyIþš(Nj8˜	®‹ø~y¨NiÊÎYËxºÎXÚiÙ‹JŽûÉ¾iˆîzîzîŠêNŠëî{Úâf¶RW6W"Yîh˜ÞXŠ™šNi[NKŠ®Zûž‹8"r¢VÇ6RFB‚vFVÆWFRÖö&¦V7BrÂ~XŠ™šNZûž‹(
brÅ²tFVÆWFRö&¦V7BrÂtö&¦V7BFVÆWFRuÒÂ~xšžKÙ2rÆ6äö&¦V7DFVÆWFTg&öÕ6V&6‚çfÇVRÆ÷Väö&¦V7DFVÆWFRÂu‚òFVÆWFRrÂ~zîŠêNXŠ™šNi[NKŠ®xºÎz¸¾iÊÎYËiziÙ‹JŽj{Þ{ÙjÎZûž‹ûÈÎXéþyIþš(Nj8˜	®‹ø~Yîh˜ÞXúþXižXZ^8"r¢Ð¢FB‚vFVÆWFRÖVFvRÖÆö÷rÂ~XŠ™šN‹ëž[ê®xêþ(
brÅ²tFVÆWFRVFvRÆö÷2rÂtVFvRÆö÷2XŠ™šBuÒÂ~{ÙjÂ(¢XŠ™šBrÆFVÆWFTÆö÷ÖVçTf–Æ&ÆRçfÇVRÆ÷VäFVÆWFTÆö÷ÂrrÂ~XéþyIþXŠ™šNZèÎi[NKˆž[.yúž[Ú.™zÞZ;>y¨NKŠÞ˜:ŽY¹¾‹ëž[ê®xêþûÉ¾XXŽš(NŠxŽûÈÎXhÞzîŠêN8"r¢FB‚vVFvRÖ6öÆÆ6RrÂ~ZÎ™›~‹ë’rÅ²t6öÆÆ6RVFvRrÂtVFvR6öÆÆ6RuÒÂ~{ÙjÂ(¢‹ë’rÆVFvT6öÆÆ6U&VfÆ–v‡B†ÖW6‚çfÇVRÇ6VÂçfÇVR’Â‚“ÓæVF—B‚vVFvUö6öÆÆ6RrÇ¶ÖöFS¢vRrÆ–G3¥²ââç6VÂçfÇVU×ÒÆæÖRçfÇVR’ÂrrÂt&ÆVæFW"XéþyIþXÙ^‹ëžZÎ™›~ûÉ¾K¸^iJþhÈKˆKŠ®XúþŠx‹ëž8"r¢FB‚vF—76öÇfRrÂ~k«nŠz>‹ë’rÅ²tF—76öÇfRVFvW2uÒÂ~{ÙjÂ(¢‹ë’rÆ6äF—76öÇfTVFvW2çfÇVRÆ÷VäF—76öÇfR¢FB‚vF—76öÇfRÖf6W2rÂ~k«nŠz>™Ú"rÅ²tF—76öÇfRf6W2rÂ~k«nŠz>˜ž™Ú"uÒÂ~{ÙjÂ(¢™Ú"rÆ6äF—76öÇfTf6W2çfÇVRÆ÷VäF—76öÇfTf6W2ÂrrÂ~K¸^iJþhÈ‹ùî{ºÞX[™Ú.KˆžûÈþY¹¾‹ëž™Ú.ûÈÎXXŽXéþyIþš(NŠxŽûÈÎzîŠêNh˜ÞXižXZ^8"r¢FB‚w6Æ–FRrÂ~šnx+žk¹z{²rÅ²ufW'FW‚6Æ–FRrÂu6Æ–FRfW'F–6W2uÒÂ~{ÙjÂ(¢x+’rÆ6å6Æ–FUfW'FW‚çfÇVRÆ÷Vå6Æ–FUfW'FW‚Âu6†–gBµbr¢FB‚wvVÆBrÂ~hÈž‹yÞzk¾YŽ[›brÅ²tÖW&vR'’F—7Fæ6RrÂuvVÆBuÒÂ~{ÙjÂ(¢x+’rÆ6åvVÆBçfÇVRÂ‚“Óæ÷VåvVÆB‡G'VR’ÂrrÂtÒh™>[ÈYŽ[›nikž[ÈþˆùÎXÙ^ûÉ¾jÚNšžy»Nhê^‹ù¾XZ^‹yÞzk¾š(NŠxŽ8"r¢FB‚w&–ærrÂ~˜ž‹ëžxêòrÅ²u6VÆV7BVFvR&–æruÒÂ~˜žhº’(¢‹ë’rÆVFvU6VÆV7F–öå6VVBçfÇVRÓÖçVÆÂÀ¢‚“Óæ6†ö÷6TVFvW2†VFvU6VÆV7F–öå6VVBçfÇVRÂw&–ærr’Ât7G&Â´ÇB¾[zn™Jâr¢FB‚vÆö÷6VÆV7BrÂ~˜ž‹ëž[ê®xêòrÅ²u6VÆV7BVFvRÆö÷uÒÂ~˜žhº’(¢‹ë’rÆVFvU6VÆV7F–öå6VVBçfÇVRÓÖçVÆÂÀ¢‚“Óæ6†ö÷6TVFvW2†VFvU6VÆV7F–öå6VVBçfÇVRÂvÆö÷r’ÂtÇB¾[zn™Jâr¢FB‚wVB×f–WrrÂ~Y¹¾ŠxnY»ârÅ²uVBf–WrrÂuFövvÆRVBf–WrrÂt7G&Â´ÇBµuÒÂ~ŠxnY»ârÆ6ä÷VåVEf–WrçfÇVRÇFövvÆUVEf–WrÂt7G&Â´ÇBµrÂ~šinx˜ŽK¸^išî˜	®[z^KÙÎXË®8X[>™zÒUbiú^yÈ¾YšŽYîy¨NZûž‹jŠ[Èþ˜þŠxnZéî[ø>ZûÎˆŠ®ûÉ¾h.ZHÞXÙ^ŠxnXú>Yî{Én‹é8"r¢FB‚vÖ†–Ö—¦RrÆÖ…f–Ww÷'BçfÇVSò~h.ZHÞXˆnjòs¢~iÈZJ~XÉb4BŠxnXú2rÅ²tÖ†–Ö—¦R&VrÂuFövvÆRÖ†–Ö—¦R&VrÂt7G&Âµ76RuÒÂ~ŠxnY»ârÆ6äÖ†–Ö—¦Uf–WrçfÇVRÇFövvÆTÖ…f–Ww÷'BÂt7G&Âµ76Rr¢FB‚vÆö6Â×f–WrrÆÆö6ÅF&vWBçfÇVSò~˜X{®[˜:ŽŠxnY»âs¢~Xˆ~hÚ.[˜:ŽŠxnY»ârÅ²tÆö6Âf–WrrÂuFövvÆRÆö6Âf–WruÒÂ~ŠxnY»ârÂÆö6ÅF&vWBçfÇVWÇÂÆö6ÄVÆ–v–&ÆRçfÇVRÇFövvÆTÆö6Åf–WrÂtçVÒòr¢FB‚vg&ÖRÖÆÂrÂ~jnXZ^XúþŠx{ÙjÂrÅ²tg&ÖRÆÂrÂtg&ÖRf—6–&ÆRÖW6†W2rÂt†öÖRuÒÂ~ŠxnY»ârÆ6äg&ÖUf–Ww÷'BçfÇVRÆg&ÖTÆÄÖW6†W2Ât†öÖRr¢FB‚vfö7W2rÂ~jnXZ^˜žKŠÒrÅ²tg&ÖR6VÆV7FVBrÂtfö7W2rÂ~ˆ®xJnZûž‹uÒÂ~ŠxnY»ârÆ6äg&ÖUf–Ww÷'BçfÇVRÆg&ÖU6VÆV7FVDÖW6†W2ÂtçVÒâr¢f÷"†6öç7B¶¶W’ÆÆ&VÂÆÆ–6W2Ç6†÷'F7WEÒöb†—5f–Wtw&÷W2æfÆB‚’¢FB†¶W’ÆÆ&VÂÆÆ–6W2Â~ŠxnY»â(¢ŠxnŠy"rÂçVÖW&–5G&ç6f÷&ÒçfÇVRÂ‚“Óç6WD6Ò†¶W’’Ç6†÷'F7WB¢FB‚w—"ÖF–ffW&Væ6RrÂ~[ú¾˜	þ[ˆ>[	NûÈŽKŠNKŠ®h˜˜ž{ÙjÎûÈ’rÅ²~[ú¾˜	þ[zî™¸brÂ~[ˆ>[	N[zî™¸brÂuV–6²&ööÆVârÂuV–6²&ööÆVâF–ffW&Væ6RrÂt&ööÆVâF–ffW&Væ6R6VÆV7FVBuÒÂ~xšžKÙ2(¢[ˆ>[	BrÂV–6´&ööÅ—"çfÇVRÂ‚“Óæ÷VåV–6´F–ffW&Væ6R‚’¢FB‚v&¶RÖ&ööÆVârÂ~[©NyJŽ[ˆ>[	Nˆ{>Xéþ{ÙjÂrÅ²tÇ’&ööÆVârÂt&¶R&ööÆVâÖöF–f–W"uÒÂ~[îh
r(¢KúîiKžYš‚rÆ6ä&¶T&ööÆVâçfÇVRÂ‚“Óç·&÷F"çfÇVSÒvÖöG2s¶÷Vä&¶T&ööÆVâ‚—Ò¢FB‚v&ööÂrÂ~Xú®Šû¾[ˆ>[	Nš(NŠx‚rÅ²t&ööÆVârÂtW†7B&ööÆVâuÒÂ~[îh
r(¢KúîiKžYš‚rÆ&ööÅ&VDöæÇ”ö¶’çfÇVRÀ¢‚“Óç·&÷F"çfÇVSÒvÖöG2s·&WfVÄÖöF–f–W$6öçG&öÇ2‚t$ôôÄTâr“¶÷Vä&ööÅ&Wf–Wr‚—Ò¢FB‚v&¶RÖÖ—'&÷"rÂ~[©NyJŽ™YÎX8þˆ{>Xéþ{ÙjÂrÅ²tÇ’Ö—'&÷"rÂt&¶RÖ—'&÷"ÖöF–f–W"uÒÂ~[îh
r(¢KúîiKžYš‚rÆ6ä&¶TÖ—'&÷"çfÇVRÂ‚“Óç·&÷F"çfÇVSÒvÖöG2s¶Ö—'&÷$FWF–Ç2çfÇVS×G'VS¶÷Vä&¶TÖ—'&÷"‚—Ò¢FB‚vÖ—'&÷"rÂ~™YÎX8þXø.i[rÅ²tÖ—'&÷"rÂtÖ—'&÷"ÖöF–f–W"uÒÂ~[îh
r(¢KúîiKžYš‚rÇw&—F&ÆRçfÇVRÀ¢‚“Óç·6WDF—7Æ’‚vö&¦V7Br“·&÷F"çfÇVSÒvÖöG2s¶Ö—'&÷$FWF–Ç2çfÇVS×G'VS·&WfVÄÖöF–f–W$6öçG&öÇ2‚tÔ•%$õ"r—Ò¢–b†F—7Æ’çfÇVSÓÓÒvö&¦V7Br—°¢FB‚w&VfW&Væ6RÖÖævVÖVçBrÂ~Xø.ˆ>Y»îzêyn(
brÅ²u&VfW&Væ6R–ÖvRÖævVÖVçBrÂtÖævR&VfW&Væ6R–ÖvW2uÒÂ~[îh
r(¢Y»îX8òrÇ7FFRçfÇVSòç&VfW&Væ6TÖævVÖVçDVæ&ÆVCÓÓ×G'VRbb'W7’çfÇVRÇFövvÆU&VfW&Væ6TÖævVÖVçB¢FB‚w&VfW&Væ6RÖ–ÖvRrÂ~k{¾XªXø.ˆ>Y»îX8þ(
brÅ²tFB&VfW&Væ6R–ÖvRrÂu&VfW&Væ6R–ÖvRrÂtFB–ÖvRV×G’uÒÂ~k{¾Xª(¢Y»îX8òrÇ&VfW&Væ6T–ÖvTFDf–Æ&ÆRçfÇVRÂ‚“Óæ÷Vå&VfW&Væ6T–ÖvR‚vFBrÂu$TdU$Tä4Rr’¢FB‚v&6¶w&÷VæBÖ–ÖvRrÂ~k{¾Xªˆ8ÎišþY»îX8þ(
brÅ²tFB&6¶w&÷VæB–ÖvRrÂt&6¶w&÷VæB–ÖvRuÒÂ~k{¾Xª(¢Y»îX8òrÇ&VfW&Væ6T–ÖvTFDf–Æ&ÆRçfÇVRÂ‚“Óæ÷Vå&VfW&Væ6T–ÖvR‚vFBrÂt$4´u$õTäBr’¢FB‚w&VfW&Væ6RÖ–ÖvR×&÷W'F–W2rÂ~‹>i[NXø.ˆ>Y»îX8þ[îh
~(
brÅ²u&VfW&Væ6R–ÖvR&÷W'F–W2rÂt–ÖvRV×G’&÷W'F–W2uÒÂ~[îh
r(¢Y»îX8òrÇ&VfW&Væ6T–ÖvTVF—Df–Æ&ÆRçfÇVRÂ‚“Óæ÷Vå&VfW&Væ6T–ÖvR‚vVF—Br’¢Ð¢f÷"†6öç7B¶¶W’ÆÆ&VÅÒöb&–Ö—F—fW2—°¢6öç7BÆÆ÷vVCÖöæÆ–æRçfÇVRbb'W7’çfÇVRbb&Wf–Wv–ærçfÇVRbbÖöFVÄÆö6¶VBçfÇVRb`¢†F—7Æ’çfÇVSÓÓÒvö&¦V7BwÇÂ†¶W’ÓÒvV×G’rbgw&—F&ÆRçfÇVR’¢FB‚vFBÒr¶¶W’Æ¶W“ÓÓÒvV×G’sò~ik[»®z›®{ÙjÂs¢~k{¾Xªr¶Æ&VÂÅ¶Æ&VÂÂtFBr¶¶W’ç&WÆ6TÆÂ‚uòrÂrr’Ââââ†¶W“ÓÓÒvÖöæ¶W’sõ²~xËNZKBrÂu7W¦ææRrÂtÖöæ¶W’uÓ¥µÒ•ÒÂ~k{¾XªrÆÆÆ÷vVBÂ‚“Óç6†R†¶W’’¢Ð¢&WGW&â&÷w0§Ò¢òò&ÆVæFW"Bã2ã"d”Us4EôÕEöVF—F÷%öÖVçW3¢ÖW6‚ÂfW'FW‚ÂVFvRÂf6RÂUbà¢òò6†÷röæÇ’ÖVB÷W&F–öç2æB¶VWF†Rc26FÆör2F†R6–ævÆR7F–öâ&Vv—7G'’à¦6öç7BÖöFVÆ–ætÖVçS×&Vb‚rr¦6öç7BÖöFVÆ–ætw&÷W3Õ°¢²wfW'FW‚rÂ~šnx+’rÅ²v6öææV7B×fW'FW‚×F‚rÂwfW'FW‚Ö&WfVÂrÂw6Æ–FRrÂwvVÆBuÕÒÀ¢²vVFvRrÂ~‹ë’rÅ²vW‡G'VFRrÂw7V&F—f–FRÖÖW6‚rÂw7–â×v—&RrÂv&WfVÂrÂv'&–FvRÖVFvRÖÆö÷2rÂv'&–FvR×&–×2rÂw&÷FFRÖVFvRÖ7rrÂw&÷FFRÖVFvRÖ67rrÂvÆö÷rÂvF—76öÇfRrÂw6VÆV7BÖ&÷VæF'’uÕÒÀ¢²vf6RrÂ~™Ú"rÅ²vW‡G'VFRrÂvW‡G'VFRÖæ÷&ÖÇ2rÂv–æF—f–GVÂÖW‡G'VFRrÂv–ç6WBrÂwö¶RÖf6W2rÂv÷WG6WBrÂv–æF—f–GVÂÖ–ç6WBrÂw7Æ—BÖæöçÆæ"rÂw6öÆ–F–g’Öf6W2rÂwG&–æwVÆFRÖf6W2rÂwÆæ&—¦RÖf6W2rÂv¦ö–â×G&’×—"rÂvf–ÆÂ×&–ÒrÂvw&–BÖf–ÆÂuÕÐ¥Ð¦6öç7Bf–Ww÷'E6VÆV7DÖVçSÖ6ö×WFVB‚‚“Óçf–Ww÷'E6VÆV7EG&VR†÷6FÆörçfÇVR’¦ÆWB&WGW&åf–Ww÷'Dfö7W3ÖfÇ6P¦ÆWBVæF–ætÖW6„ÖVçSÖçVÆÀ¦ÆWB6Æ÷6–ætÖW6„ÖVçSÖfÇ6P¦gVæ7F–öâ&W7F÷&Uf–Ww÷'Dfö7W4öä6Æ÷6R†WfVçB—°¢òò&V¶Ö’FVÆ—fW"6Æ÷6RÖWFòÖfö7W2gFW"F†RöæR×6†÷B6öÖÖæBv2Ç&VG¢òò6öç7VÖVBâ7W&W72F†BöÆBG&–vvW"&W7F÷&RÂæ÷BgWGW&RW66Rö÷WG6–FRà¢–b†6Æ÷6–ætÖW6„ÖVçR—¶6Æ÷6–ætÖW6„ÖVçSÖfÇ6S¶WfVçBç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b‚&WGW&åf–Ww÷'Dfö7W2—&WGW&à¢&WGW&åf–Ww÷'Dfö7W3ÖfÇ6P¢WfVçBç&WfVçDFVfVÇB‚¢æW‡EF–6²‚‚“Óæ†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ’§Ð¦gVæ7F–öâ'Våf–Ww÷'E6VÆV7F–öâ†–B—°¢6öç7Bf–æCÒ‚“Óæ÷6FÆörçfÇVRæf–æB‡ƒÓç‚æ–CÓÓÖ–Bbg‚æVæ&ÆVB¢–b‚f–æB‚—ÇÆF—7Æ’çfÇVRÓÒvVF—Br—&WGW&à¢&WGW&åf–Ww÷'Dfö7W3×G'VP¢ÖöFVÆ–ætÖVçRçfÇVSÒrp¢æW‡EF–6²‚‚“Óç°¢–b†F—7Æ’çfÇVRÓÒvVF—Br—&WGW&à¢†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ¢f–æB‚“òç'Vâ‚¢Ò§Ð¢òòT’Óc¢ÖF†R6ÖRÆ—fR6FÆöwVR–âF†Rv–FRæB6ö×7BÖW6‚ÖVçW2à¢òòFòæ÷BG&VBF†RÖVçR—G6VÆb26ö×WF–ærÖöFÂv†Vâ6†÷v–ærf–Æ&–Æ—G’à¦6öç7BÖW6„ÖVçT–çWG3Ö6ö×WFVB‚‚“Óç°¢6öç7BÆÆ÷vVCÖÖW&vTÆÆ÷vVB‡vVÆE66÷RçfÇVR¢6öç7BFöÖ–ã×·c¢wfW'F–6W2rÆS¢vVFvW2rÆc¢vf6W2wÕ¶ÖöFRçfÇVUÐ¢6öç7B—FV×3ÖÖW6‚çfÇVSòå¶FöÖ–åÒÆ†–FFVãÖÖW6‚çfÇVSòæ†–FFVãòå¶ÖöFRçfÇVUÐ¢6öç7BVæf–Æ&ÆSÖæWr6WB…²âââ„'&’æ—4'&’††–FFVâ“ö†–FFVã¥µÒ’Âââç6VÂçfÇVUÒ¢6öç7B†–FUVç6VÆV7FVCÖ6ä†–FTÖW6‚çfÇVRbd'&’æ—4'&’†—FV×2’bd'&’æ—4'&’††–FFVâ’b`¢—FV×2ç6öÖR‚…òÆ’“ÓâVæf–Æ&ÆRæ†2†’’¢&WGW&â¶6FÆös¥²ââæ÷6FÆörçfÇVRÀ¢¶–C¢v¶æ–fRrÆVæ&ÆVC¦¶æ–fT6å7F'BçfÇVRÇ'Vã§7F'D¶æ–fWÒÀ¢¶–C¢v6öÆÆ6RrÆVæ&ÆVC¦6öÆÆ6TÖVçTf–Æ&ÆRçfÇVRbfÖW&vUö–çFW$ÆÆ÷vVB‡vVÆE66÷RçfÇVR’æ–æ6ÇVFW2‚t4ôÄÄ4Rr’Ç'Vã¦÷Vä6öÆÆ6WÕÒÀ¢6VÆV7F–öäÖöFS¦ÖöFRçfÇVRÆÖW&vUF&vWG3§´d•%5C¦ÆÆ÷vVBæ–æ6ÇVFW2‚td•%5Br’ÄÄ5C¦ÆÆ÷vVBæ–æ6ÇVFW2‚tÄ5Br’À¢4TåDU#¦ÆÆ÷vVBæ–æ6ÇVFW2‚t4TåDU"r’Ä5U%4õ#¦ÆÆ÷vVBæ–æ6ÇVFW2‚t5U%4õ"r—ÒÆ†–FUVç6VÆV7FVGÐ§Ò¦6öç7BÆ—fTÖW6„ÖVçU66÷SÒ‚“Óâ‡¶F—7Æ“¦F—7Æ’çfÇVRÆWö6ƒ§fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÇ&Wf—6–öã§7FFRçfÇVSòç&Wf—6–öâÀ¢ö&¦V7C¦æÖRçfÇVRÆÖöFS¦ÖöFRçfÇVRÆ–G3§6VÂçfÇVRÆ†—7F÷'“¦ÖW6…–6´†—7F÷'’çfÇVWÒ¦6öç7BÖW6„ÖVçUf–Ww÷'D6öçFW‡CÒ‚“Óå¶†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’ÆÖW6‚çfÇVRÆö&¦V7E6VÆV7F–öâçfÇVRÀ¢æT¶W’çfÇVRÆÖ…f–Ww÷'BçfÇVRÆÆö6ÅF&vWBçfÇVRÆ6ÖW&çfÇVRÇ&ö¦V7F–öâçfÇVRÇ6†F–ærçfÇVRÇ‡&’çfÇVRÇFööÂçfÇVUÐ¦gVæ7F–öâ6ÖTÖW6„ÖVçUf–Ww÷'B†6GW&VB—°¢&WGW&âÖW6„ÖVçUf–Ww÷'D6öçFW‡B‚’æWfW'’‚‡fÇVRÆ’“ÓçfÇVSÓÓÖ6GW&VE¶•Ò§Ð¦gVæ7F–öâÖW6„ÖVçT6äF—7F6‚‚—°¢&WGW&âÖVçV&%fÇVRçfÇVRbbÖöFVÆ–ætÖVçRçfÇVRbbö&¦V7D6öçFW‡E&WVW7BçfÇVRbbv—&U&Wf–Wt÷væW"çfÇVRb`¢ö–çFW$ÖVçT6öæfÆ–7B‚vÖW6‚ÖÖVçRr’bbÖöFU–TÖöFÅ&W6VçB†fÇ6RÂvÖW6‚ÖÖVçRr’bbgòæ†4w&"‚§Ð¦gVæ7F–öâ'VäÖW6„ÖVçR†7F–öâ—°¢–b‡VæF–ætÖW6„ÖVçWÇÂ²vÖW6‚rÂv6ö×7BuÒæ–æ6ÇVFW2†ÖöFVÆ–ætÖVçRçfÇVR—ÇÇö–çFW$ÖVçT6öæfÆ–7B‚vÖW6‚ÖÖVçRr’—&WGW&à¢6öç7B–çFVçCÖ6GW&TÖW6„ÖVçT–çFVçB†Æ—fTÖW6„ÖVçU66÷R‚’ÆÖW6„ÖVçT–çWG2çfÇVRÆ7F–öâ¢6öç7B6öçFW‡CÖÖW6„ÖVçUf–Ww÷'D6öçFW‡B‚’Æ6çf3Ö6öçFW‡E³Ð¢–b‚–çFVçGÇÂ6çf3òæ—46öææV7FVB—&WGW&à¢6öç7BVæF–æs×¶–çFVçBÆ6öçFW‡GÐ¢VæF–ætÖW6„ÖVçS×VæF–æp¢6Æ÷6–ætÖW6„ÖVçS×G'VP¢&WGW&åf–Ww÷'Dfö7W3ÖfÇ6P¢ÖöFVÆ–ætÖVçRçfÇVSÒrp¢æW‡EF–6²‚‚“Óç°¢–b‡VæF–ætÖW6„ÖVçRÓ×VæF–ær—&WGW&à¢G'—°¢–b‚6çf2æ—46öææV7FVGÇÂ6ÖTÖW6„ÖVçUf–Ww÷'B†6öçFW‡B—ÇÂÖW6„ÖVçT6äF—7F6‚‚’—&WGW&à¢6çf2æfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ¢òò7–æ6‡&öæ÷W2fö7W26ÆÆ&6·2Ö’6†ævRF†RVF—BFöÖ–âÂ6VÆV7F–öâÀ¢òòö&¦V7BÂFö7VÖVçBfW'6–öâÂÖVçR÷væW"÷"WfVâ&WÆ6RF†R6çf2à¢–b‡VæF–ætÖW6„ÖVçRÓ×VæF–æwÇÆ6çf2æ÷væW$Fö7VÖVçCòæ7F—fTVÆVÖVçBÓÖ6çf7ÇÀ¢6ÖTÖW6„ÖVçUf–Ww÷'B†6öçFW‡B—ÇÂÖW6„ÖVçT6äF—7F6‚‚—ÇÀ¢6äF—7F6„ÖW6„ÖVçT–çFVçB†–çFVçBÆÆ—fTÖW6„ÖVçU66÷R‚’ÆÖW6„ÖVçT–çWG2çfÇVR’—&WGW&à¢VæF–ætÖW6„ÖVçSÖçVÆÀ¢6öç7B¶–BÆ¶–æGÓÖ–çFVçBæ7F–öà¢–b†–CÓÓÒvÖW&vR×F&vWBr—¶÷VåvVÆB‡G'VRÆ¶–æB“·&WGW&çÐ¢–b†–CÓÓÒvFVÆWFRr—¶÷VäFVÆWFU&Wf–Wr†¶–æB“·&WGW&çÐ¢–b†–CÓÓÒv†–FR×Vç6VÆV7FVBÖÖW6‚r—¶ÖW6…f—6–&–Æ—G’‚t•4ôÄDRr“·&WGW&çÐ¢ÖW6„ÖVçT–çWG2çfÇVRæ6FÆöræf–æB†—FVÓÓæ—FVÒæ–CÓÓÖ–Bbf—FVÒæVæ&ÆVCÓÓ×G'VR“òç'Vâ‚¢Öf–æÆÇ—¶–b‡VæF–ætÖW6„ÖVçSÓÓ×VæF–ær—VæF–ætÖW6„ÖVçSÖçVÆÇÐ¢Ò§Ð¢òò6Æ÷6–ær÷"&WÆ6–ærF†R6öçF–æ–ærVF—F÷"–çfÆ–FFW2–âÖfÆ–v‡BÖVçP¢òò–çFVçG2â÷F†W"F÷Ö&"w&÷W2¶VWF†V—"÷vâW†—7F–ærF—7F6‚F‡2à§vF6‚…¶F—7Æ’ÆÖöFRÇv÷&·76RÆÆö6ÅF&vWBÇæT¶W’ÆÖ…f–Ww÷'BÆ†÷7BÆÖW6‚Æö&¦V7E6VÆV7F–öâÆæÖRÀ¢fW'FW„w&÷WFö7VÖVçDWö6‚Â‚“Óç7FFRçfÇVSòç&Wf—6–öâÆ6ÖW&Ç&ö¦V7F–öâÇ6†F–ærÇ‡&’ÇFööÂÇ6VÂÆÖW6…–6´†—7F÷'•ÒÂ‚“Óç°¢VæF–ætÖW6„ÖVçSÖçVÆÀ¢–b…²vÖW6‚rÂv6ö×7BuÒæ–æ6ÇVFW2†ÖöFVÆ–ætÖVçRçfÇVR’–ÖöFVÆ–ætÖVçRçfÇVSÒrp§ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚†ÖöFVÆ–ætÖVçRÇfÇVSÓç¶–b‡fÇVR–6Æ÷6–ætÖW6„ÖVçSÖfÇ6WÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦öåVæÖ÷VçFVB‚‚“Óç·VæF–ætÖW6„ÖVçSÖçVÆÃ¶6Æ÷6–ætÖW6„ÖVçSÖfÇ6WÒ ¦6öç7Bf–Ww÷'DÖVçW3Ö6ö×WFVB‚‚“Óç°¢6öç7B6FÆösÖæWrÖ†÷6FÆörçfÇVRæÖ‡ƒÓå·‚æ–BÇ…Ò’¢&WGW&âÖöFVÆ–ætw&÷W2æÖ‚…¶–BÆÆ&VÂÆ–G5Ò“Óâ‡¶–BÆÆ&VÂÆ—FV×3¦–G2æfÆDÖ†³Óç°¢6öç7B—FVÓÖ6FÆörævWB†²¢–b‚—FVÒ—&WGW&âµÐ¢òòFòæ÷BGfW'F—6RF†RVFvR7F–öâ2Væ&ÆVBg&öÒF†Rf6RÖVçR÷"f–6RfW'6à¢6öç7B6ö×F–&ÆSÖ²ÓÒvW‡G'VFRwÇÆÖöFRçfÇVSÓÓÒ†–CÓÓÒvVFvRsòvRs¢vbr¢&WGW&â·²ââæ—FVÒÆVæ&ÆVC¦—FVÒæVæ&ÆVBbf6ö×F–&ÆWÕÐ¢Ò—Ò’§Ò§vF6‚†F—7Æ’ÆÓÓç¶–b†ÒÓÒvVF—Br–ÖöFVÆ–ætÖVçRçfÇVSÒrwÒ¦gVæ7F–öâÆVæ6…f–Ww÷'D÷W&F–öâ†w&÷WÆ–B—°¢6öç7Bf–æCÒ‚“Óçf–Ww÷'DÖVçW2çfÇVRæf–æB†ÓÓæÒæ–CÓÓÖw&÷W“òæ—FV×2æf–æB‡ƒÓç‚æ–CÓÓÖ–Bbg‚æVæ&ÆVB¢–b‚f–æB‚—ÇÆF—7Æ’çfÇVRÓÒvVF—Br—&WGW&à¢òò–ÖÖVF–FRö¶Rõ&÷FFRVFvRVF—G2FöâwB÷Vâæ÷F†W"F–Æörâ¶VWF†P¢òò6çf2fö7W6VB–ç7FVBöbÆWGF–ær&V¶fö7W2F†RÖVçRG&–vvW"à¢–b…²wö¶RÖf6W2rÂw&÷FFRÖVFvRÖ7rrÂw&÷FFRÖVFvRÖ67ruÒæ–æ6ÇVFW2†–B’—&WGW&åf–Ww÷'Dfö7W3×G'VP¢ÖöFVÆ–ætÖVçRçfÇVSÒrp¢æW‡EF–6²‚‚“Óç°¢–b†F—7Æ’çfÇVRÓÒvVF—Br—&WGW&à¢†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ¢f–æB‚“òç'Vâ‚¢Ò§Ð¢òò–â&ÆVæFW"d”Us4EôÕEöVF—EöÖW6…ö6öçFW‡EöÖVçRF†R7W'&VçB6VÆV7F–öâFöÖ–à¢òòFV6–FW2F†Rf—6–&ÆR6öÇVÖââÆ–¶RF†RæF—fRÖVçRÂ÷Væ–ær—B—2æ÷B–6²à¦6öç7BÖW6„6öçFW‡D÷Vã×&Vb†fÇ6R’ÆÖW6„6öçFW‡Eö–çC×6†ÆÆ÷u&Vb†çVÆÂ¦6öç7BÖW6„6öçFW‡Dw&÷W3×°¢c¥²v'&–FvRÖVFvRÖÆö÷2rÂw7V&F—f–FRÖÖW6‚rÂw7–â×v—&RrÂw6Æ–FRrÂwfW'FW‚Ö&WfVÂrÂwvVÆBrÂw6W&FRrÂv†–FRÖÖW6‚rÂw&WfVÂÖÖW6‚rÂvFVÆWFRuÒÀ¢S¥²w7V&F—f–FRÖÖW6‚rÂw7–â×v—&RrÂvW‡G'VFRrÂv&WfVÂrÂv'&–FvRÖVFvRÖÆö÷2rÂv'&–FvR×&–×2rÂvÆö÷rÂvF—76öÇfRrÂw6VÆV7BÖ&÷VæF'’rÂv†–FRÖÖW6‚rÂw&WfVÂÖÖW6‚rÂvFVÆWFRuÒÀ¢c¥²v'&–FvRÖVFvRÖÆö÷2rÂw7V&F—f–FRÖÖW6‚rÂvW‡G'VFRrÂvW‡G'VFRÖæ÷&ÖÇ2rÂv–æF—f–GVÂÖW‡G'VFRrÂv–ç6WBrÂv–æF—f–GVÂÖ–ç6WBrÂw7Æ—BÖæöçÆæ"rÂw6öÆ–F–g’Öf6W2rÂwG&–æwVÆFRÖf6W2rÂv¦ö–â×G&’×—"rÂw7Æ—BÖf6W2rÂvæ÷&ÖÇ2Ö÷WG6–FRrÂvæ÷&ÖÇ2ÖfÆ—rÂv†–FRÖÖW6‚rÂw&WfVÂÖÖW6‚rÂvFVÆWFRuÐ§Ð¦6öç7BW‡G'VFT6öçFW‡DöæÇ“×&Vb†fÇ6R¦6öç7BÖW6„6öçFW‡D—FV×3Ö6ö×WFVB‚‚“Óâ†W‡G'VFT6öçFW‡DöæÇ’çfÇVSõ²vW‡G'VFRrÂvW‡G'VFRÖæ÷&ÖÇ2rÂv–æF—f–GVÂÖW‡G'VFRuÓ¦ÖW6„6öçFW‡Dw&÷W5¶ÖöFRçfÇVUÒ’æfÆDÖ†¶W“Óç°¢6öç7B—FVÓÖ÷6FÆörçfÇVRæf–æB‡ƒÓç‚æ–CÓÓÖ¶W’¢&WGW&â—FVÓõ¶—FVÕÓ¥µÐ§Ò’¦6öç7BÖW6„6öçFW‡EF—FÆSÖ6ö×WFVB‚‚“ÓæW‡G'VFT6öçFW‡DöæÇ’çfÇVSò~hÊNX{¢+rW‡G'VFRs¢‡·c¢~šnx+’rÆS¢~‹ë’rÆc¢~™Ú"wÒ•¶ÖöFRçfÇVUÒ²r+r˜žKŠÒr·6VÂçfÇVRæÆVæwF‚¦6öç7BÖW6„6öçFW‡E7G–ÆSÖ6ö×WFVB‚‚“Óâ‡¶ÆVgC¢†ÖW6„6öçFW‡Eö–çBçfÇVSòå³×ÇÃ’²w‚rÇF÷¢†ÖW6„6öçFW‡Eö–çBçfÇVSòå³×ÇÃ’²w‚wÒ’¦gVæ7F–öâ÷VäÖW6„6öçFW‡B‡ö–çBÆW‡G'VFTöæÇ“ÖfÇ6R—°¢–b†ö&¦V7DFVÆWFT÷VâçfÇVWÇÇv—&U&Wf–Wt÷væW"çfÇVWÇÆFVÆWFTÆö÷'W7’çfÇVWÇÂw&—F&ÆRçfÇVWÇÆF—7Æ’çfÇVRÓÒvVF—BwÇÇFööÂçfÇVRÓÒw6VÆV7BwÇÆ–ä6ÖW&çfÇVWÇÇ&Wf–Wv–ærçfÇVWÇÀ¢çVÖW&–5G&ç6f÷&ÒçfÇVWÇÆ–ç6WD7F—fRçfÇVWÇÆ–æF—f–GVÄ–ç6WD÷VâçfÇVWÇÆ6†V6¶W$÷VâçfÇVWÇÇ6‡&–æ´fGFVä÷VâçfÇVWÇÆ&—6V7D÷VâçfÇVWÇÇ7†W&T÷VâçfÇVWÇÆW‡G'VFTæ÷&ÖÇ4÷VâçfÇVWÇÇ7Æ—DæöçÆæ$÷VâçfÇVWÇÆFVÆWFTÆö÷6T÷VâçfÇVWÇÆFVvVæW&FTF—76öÇfT÷VâçfÇVWÇÇ6öÆ–F–g”f6W4÷VâçfÇVWÇÇ7–åv—&T÷VâçfÇVWÇÆ÷WG6WD÷VâçfÇVWÇÆW‡G'VFT7F—fRçfÇVWÇÆGWÆ–6FTVÆVÖVçG47F—fRçfÇVWÇÀ¢6Æ–FUfW'FW„7F—fRçfÇVWÇÇ6†FTÖVçRçfÇVWÇÇ6æF–ÆörçfÇVWÇÆÖöFVÆ–ætÖVçRçfÇVWÇÆ÷6V&6„÷VâçfÇVWÇÀ¢'&’æ—4'&’‡ö–çB—ÇÇö–çBæÆVæwF‚ÓÓ'ÇÂö–çBæWfW'’„çVÖ&W"æ—4f–æ—FR’—&WGW&âfÇ6P¢W‡G'VFT6öçFW‡DöæÇ’çfÇVSÖW‡G'VFTöæÇ¢ÖW6„6öçFW‡Eö–çBçfÇVS×ö–ç@¢ÖW6„6öçFW‡D÷VâçfÇVS×G'VP¢&WGW&âG'VP§Ð¦gVæ7F–öâ6öçFW‡E&WGW&äfö7W2†R—°¢Rç&WfVçDFVfVÇB‚¢†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ§Ð¦gVæ7F–öâÆVæ6„ÖW6„6öçFW‡B†–B—°¢–b‚ÖW6„6öçFW‡D÷VâçfÇVR—&WGW&à¢ÖW6„6öçFW‡D÷VâçfÇVSÖfÇ6P¢æW‡EF–6²‚‚“Óç°¢–b†F—7Æ’çfÇVRÓÒvVF—BwÇÂw&—F&ÆRçfÇVWÇÆ–ä6ÖW&çfÇVWÇÇ&Wf–Wv–ærçfÇVR—&WGW&à¢6öç7B÷ÖÖW6„6öçFW‡D—FV×2çfÇVRæf–æB‡ƒÓç‚æ–CÓÓÖ–Bbg‚æVæ&ÆVB¢–b†÷—°¢†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ¢÷ç'Vâ‚¢Ð¢Ò§Ð§vF6‚…¶F—7Æ’ÆÖöFRÆ6ÖW&Ç&Wf–Wv–ærÆ–ä6ÖW&ÒÂ‚“Óç¶ÖW6„6öçFW‡D÷VâçfÇVSÖfÇ6WÒ¦6öç7B÷6V&6…&W7VÇG3Ö6ö×WFVB‚‚“ÓæÖVçU&W7VÇG2†÷6FÆörçfÇVRÆ÷6V&6…VW'’çfÇVR’¦6öç7B7F—fT÷Ö6ö×WFVB‚‚“Óæ÷6V&6…&W7VÇG2çfÇVU¶÷6V&6„–æFW‚çfÇVUÒ§vF6‚†÷6V&6…VW'’Â‚“Óç¶÷6V&6„–æFW‚çfÇVSÓÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚†÷6V&6…&W7VÇG2Ç&÷w3Óç¶–b†÷6V&6„–æFW‚çfÇVSã×&÷w2æÆVæwF‚–÷6V&6„–æFW‚çfÇVSÓÒ§vF6‚†7F—fT÷Ç&÷sÓç°¢–b†÷6V&6„÷VâçfÇVRbg&÷r–Fö7VÖVçBævWDVÆVÖVçD'”–B‚v÷2Òr·&÷ræ–B“òç67&öÆÄ–çFõf–Wr‡¶&Æö6³¢væV&W7BwÒ§ÒÇ¶fÇW6ƒ¢w÷7BwÒ ¦gVæ7F–öâ÷Vä÷W&F÷%6V&6‚‚—°¢–b†vÇFdW‡÷'D÷VâçfÇVWÇÆÖW6„f÷&ÖDW‡÷'D÷VâçfÇVWÇÇ&Vd–ÖvTF–ÆörçfÇVRæ÷VçÇÆö&¦V7DFVÆWFT÷VâçfÇVWÇÇv—&U&Wf–Wt÷væW"çfÇVWÇÆFVÆWFTÆö÷'W7’çfÇVWÇÆ–æF—f–GVÄ–ç6WD÷VâçfÇVWÇÆ6†V6¶W$÷VâçfÇVWÇÇ6‡&–æ´fGFVä÷VâçfÇVWÇÆ&—6V7D÷VâçfÇVWÇÇ7†W&T÷VâçfÇVWÇÆW‡G'VFTæ÷&ÖÇ4÷VâçfÇVWÇÇ7Æ—DæöçÆæ$÷VâçfÇVWÇÆFVÆWFTÆö÷6T÷VâçfÇVWÇÆFVvVæW&FTF—76öÇfT÷VâçfÇVWÇÇ6öÆ–F–g”f6W4÷VâçfÇVWÇÇ7–åv—&T÷VâçfÇVWÇÆ÷WG6WD÷VâçfÇVWÇÆ'W7’çfÇVWÇÂöæÆ–æRçfÇVWÇÇ&Wf–Wv–ærçfÇVWÇÆ–ä6ÖW&çfÇVWÇÆçVÖW&–5G&ç6f÷&ÒçfÇVWÇÆ–ç6WD7F—fRçfÇVWÇÀ¢fW'FW„7&V6T÷VâçfÇVWÇÆ–çFW'6V7Df6W4÷VâçfÇVWÇÆf–ÆÄ†öÆW4÷VâçfÇVWÇÇ6†'æW74ævÆT÷VâçfÇVWÇÆöfg6WDÆö÷4÷VâçfÇVWÇÇVç7V&F—f–FT÷VâçfÇVWÇÆVFvT7&V6T÷VâçfÇVWÇÆF—76öÇfUfW'F–6W4÷VâçfÇVWÇÇ7–ÖÖWG&—¦T÷VâçfÇVWÇÆÆ–Ö—FVDF—76öÇfT÷VâçfÇVWÇÇvVÆDF–ÆörçfÇVWÇÆFVÆWFTF–ÆörçfÇVWÇÆF—76öÇfTF–ÆörçfÇVWÇÆF—76öÇfTf6W4F–ÆörçfÇVWÇÆ&ööÅ&Wf–WtF–ÆörçfÇVWÇÇ6æF–ÆörçfÇVWÇÆ7W'6÷$F–ÆörçfÇVWÇÀ¢FDF–ÆörçfÇVWÇÇ&–Ö—F—fT†V–v‡DG&gBçfÇVWÇÇgòæ†4w&"‚—ÇÇFööÂçfÇVRÓÒw6VÆV7Br—&WGW&âfÇ6P¢÷6V&6…VW'’çfÇVSÒrs¶÷6V&6„–æFW‚çfÇVSÓ¶÷6V&6„÷VâçfÇVS×G'VP¢&WGW&âG'VP§Ð¦gVæ7F–öâÆVæ6„÷W&F÷"†–B—°¢6öç7B—FVÓÖ÷6FÆörçfÇVRæf–æB‡&÷sÓç&÷ræ–CÓÓÖ–Bbg&÷ræVæ&ÆVB¢–b‚÷6V&6„÷VâçfÇVWÇÂ—FV×ÇÆ'W7’çfÇVR—&WGW&à¢W†V7WF–æu6V&6ƒ×G'VP¢÷6V&6„÷VâçfÇVSÖfÇ6P¢æW‡EF–6²‚‚“Óç°¢G'—°¢†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ¢6öç7Bg&W6ƒÖ÷6FÆörçfÇVRæf–æB‡&÷sÓç&÷ræ–CÓÓÖ–Bbg&÷ræVæ&ÆVB¢–b†g&W6‚bb'W7’çfÇVR–g&W6‚ç'Vâ‚¢Öf–æÆÇ—¶W†V7WF–æu6V&6ƒÖfÇ6WÐ¢Ò§Ð¦gVæ7F–öâ6V&6„ÖVçT¶W—2†R—°¢–b†Ræ—46ö×÷6–ær—&WGW&à¢–b†Ræ¶W“ÓÓÒt'&÷tF÷vâwÇÆRæ¶W“ÓÓÒt'&÷uWr—°¢Rç&WfVçDFVfVÇB‚¢÷6V&6„–æFW‚çfÇVS×7FWÖVçU6VÆV7F–öâ†÷6V&6„–æFW‚çfÇVRÆ÷6V&6…&W7VÇG2çfÇVRæÆVæwF‚ÆRæ¶W“ÓÓÒt'&÷tF÷vâsó¢Ó¢ÖVÇ6R–b†Ræ¶W“ÓÓÒtVçFW"r—°¢Rç&WfVçDFVfVÇB‚¢–b†7F—fT÷çfÇVR–ÆVæ6„÷W&F÷"†7F—fT÷çfÇVRæ–B¢Ð§Ð¦6öç7BÆö÷÷væVD¶W—3Õ·¶÷væW#¢vÖöFÂrÆÖöFÃ¢vÆö÷rÆ¶W“¢w"rÆ7G&Ä¶W“§G'VRÇ&WVC§G'VRÆ7F–öã¢v†öÆBÖÆö÷wÕÐ¦6öç7Bö–çFW$FDÖVçS×&Vb†çVÆÂ’Çö–çFW$FE&WVW7C×6†ÆÆ÷u&Vb†çVÆÂ¦6öç7BÆÆ÷uö–çFW$FCÖ6ö×WFVB‚‚“Óå²vö&¦V7BrÂvVF—BuÒæ–æ6ÇVFW2†F—7Æ’çfÇVR’bföæÆ–æRçfÇVRbb'W7’çfÇVRb`¢7FFRçfÇVRbb&Wf–Wv–ærçfÇVRbb–ä6ÖW&çfÇVRbbÆö6ÅF&vWBçfÇVRbbÖöFVÄÆö6¶VBçfÇVRbgVæF–ætg&ÖRçfÇVSÓÓÖçVÆÂb`¢çVÖW&–5G&ç6f÷&ÒçfÇVRbe²w6VÆV7BrÂvÖ÷fRrÂwÆ6RuÒæ–æ6ÇVFW2‡FööÂçfÇVR’b`¢†F—7Æ’çfÇVSÓÓÒvö&¦V7BwÇÇw&—F&ÆRçfÇVRbbÖW6‚çfÇVSòæö&¦V7D†–FFVâ’¦6öç7Bö–çFW$FD6öçFW‡CÖ6ö×WFVB‚‚“ÓæÆÆ÷uö–çFW$FBçfÇVSô¥4ôâç7G&–æv–g’…°¢fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÇ7FFRçfÇVRç&Wf—6–öâÆæÖRçfÇVRÇv÷&·76RçfÇVRÆF—7Æ’çfÇVRÆÖöFRçfÇVRÇFööÂçfÇVRÇ6VÂçfÇVP¥Ò“¦çVÆÂ¦gVæ7F–öâ6æ6VÅö–çFW$FB†–çFVçB—°¢–b‡ö–çFW$FE&WVW7BçfÇVSÓÓÖ–çFVçB—ö–çFW$FE&WVW7BçfÇVSÖçVÆÀ§Ð§vF6‚‡ö–çFW$FD6öçFW‡BÆ¶W“Óç°¢6öç7B–çFVçC×ö–çFW$FE&WVW7BçfÇVP¢–b†–çFVçBbf–çFVçBæ¶W’ÓÖ¶W’—°¢ö–çFW$FE&WVW7BçfÇVSÖçVÆÀ¢ö–çFW$FDÖVçRçfÇVSòæ6Æ÷6R‡·&W7F÷&Tfö7W3¦fÇ6WÒ¢Ð§ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦gVæ7F–öâö–çFW$FDÖöFÅ&W6VçB†W†6ÇVFT6öÆÆ6SÖfÇ6RÆW†6ÇVFTVFvSÖfÇ6RÆW†6ÇVFTf6SÖfÇ6RÆW†6ÇVFTFVÆWFTÆö÷ÖfÇ6RÆW†6ÇVFUfW'FWƒÖfÇ6RÇv—&T÷væW#ÖçVÆÂ—°¢6öç7BF–ÆösÒu·&öÆSÒ&F–Æör%Õ¶FF×7FFSÒ&÷Vâ%Òr²†W†6ÇVFT6öÆÆ6Sòs¦æ÷B‚æ6öÆÆ6R×v—&RÖF–Æör’s¢rr’²†W†6ÇVFTFVÆWFTÆö÷òs¦æ÷B‚æFVÆWFRÖVFvRÖÆö÷ÖF–Æör’s¢rr’²‡v—&T÷væW#ÓÓÒw7V&F—f–FRÖÖW6‚sòs¦æ÷B‚ç7V&F—f–FRÖÖW6‚ÖF–Æör’s§v—&T÷væW#ÓÓÒv'&–FvRÖVFvRÖÆö÷2sòs¦æ÷B‚æ'&–FvRÖVFvRÖÆö÷2ÖF–Æör’s§v—&T÷væW#ÓÓÒw7V&F—f–FR×v—&Rsòs¦æ÷B‚ç7V&F—f–FR×v—&RÖF–Æör’s§v—&T÷væW#ÓÓÒvW‡G'VFR×fW'FW‚sòs¦æ÷B‚æW‡G'VFR×fW'FW‚ÖF–Æör’s¢rr¢6öç7BÖVçSÒu·&öÆSÒ&ÖVçR%Õ¶FF×7FFSÒ&÷Vâ%Òr²†W†6ÇVFTVFvSòs¦æ÷B‚æVFvR×ö–çFW"×÷W’s¢rr’²†W†6ÇVFTf6Sòs¦æ÷B‚æf6R×ö–çFW"×÷W’s¢rr’²†W†6ÇVFUfW'FWƒòs¦æ÷B‚çfW'FW‚×ö–çFW"×÷W’s¢rr’²‡v—&T÷væW#ÓÓÒvö&¦V7BÖ6öçFW‡Bsòs¦æ÷B‚æö&¦V7BÖ6öçFW‡B×÷W’s¢rr’²‡v—&T÷væW#ÓÓÒwWbsòs¦æ÷B‚çWb×ö–çFW"×÷W’s¢rr¢&WGW&âvÆö&ÅF†—2æFö7VÖVçCòçVW'•6VÆV7F÷"†F–Æör²rÅ·&öÆSÒ&ÆW'FF–Æör%Õ¶FF×7FFSÒ&÷Vâ%ÒÂr¶ÖVçR§Ð¢òò6†&VBö–çFW"ÖVçW2æWfW"F—7F6‚7&÷72æ÷F†W"Æ—fR–çFVçBâWfÇVFR@¢òò6ÆÂF–ÖRÂgFW"F†RÆFW"6WGW&Vg2&R–æ—F–Æ—¦VB†fö–BvF6†W"DE¢’à¦gVæ7F–öâö–çFW$ÖVçT6öæfÆ–7B†÷væW"—°¢&WGW&âfW'FW„7&V6T÷VâçfÇVWÇÆvÇFdW‡÷'D÷VâçfÇVWÇÆÖW6„f÷&ÖDW‡÷'D÷VâçfÇVWÇÆ÷væW"ÓÒw&VfW&Væ6RÖ–ÖvRrbg&Vd–ÖvTF–ÆörçfÇVRæ÷VçÇÇ&–Ö—F—fT†V–v‡DG&gBçfÇVWÇÆö&¦V7DFVÆWFT÷VâçfÇVWÇÆ÷væW"ÓÒwWbrbgWeö–çFW%&WVW7BçfÇVWÇÆ÷væW"ÓÒvö&¦V7BÖ6öçFW‡Brbfö&¦V7D6öçFW‡E&WVW7BçfÇVWÇÂv—&U&Wf–Wt÷væW"çfÇVRbf÷væW"Ó×v—&U&Wf–Wt÷væW"çfÇVWÇÆ÷væW"ÓÒvFVÆWFRÖÆö÷rbfFVÆWFTÆö÷'W7’çfÇVWÇÆ÷væW"ÓÒwfW'FW‚rbgfW'FW„ÖVçU&WVW7BçfÇVWÇÆ÷væW"ÓÒvVFvRrbfVFvTÖVçU&WVW7BçfÇVWÇÆ÷væW"ÓÒvf6Rrbff6TÖVçU&WVW7BçfÇVWÇÆ÷væW"ÓÒvFBrbb‡ö–çFW$FE&WVW7BçfÇVWÇÇö–çFW$FDÖVçRçfÇVSòæ—4÷Vâ‚’—ÇÀ¢÷væW"ÓÒwf–Wrrbgf–Wu–U&WVW7BçfÇVWÇÆ÷væW"ÓÒw—f÷Brbg—f÷E–U&WVW7BçfÇVWÇÀ¢÷væW"ÓÒvÖW&vRrbfÖW&vTÖVçU&WVW7BçfÇVWÇÆ÷væW"ÓÒvFVÆWFRrbfFVÆWFTÖVçU&WVW7BçfÇVWÇÆ÷væW"ÓÒw6–Ö–Æ"rbg6–Ö–Æ$ÖVçU&WVW7BçfÇVP§Ð¦gVæ7F–öâ÷Våö–çFW$FB†R—°¢6öç7B6çf3Ö†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’Æ¶W“×ö–çFW$FD6öçFW‡BçfÇVP¢–b‚6çf7ÇÆ6çf2æ÷væW$Fö7VÖVçCòæ7F—fTVÆVÖVçBÓÖ6çf7ÇÇö–çFW$ÖVçT6öæfÆ–7B‚vFBr—ÇÇö–çFW$FDÖöFÅ&W6VçB‚—ÇÀ¢6ä÷VäÖW6„FB†RÇ¶ÖöFS¦F—7Æ’çfÇVRÇf–Ww÷'C¦6çf2Æ&Æö6¶VC¢¶W—ÇÂgòæ†4w&"‚—Ò—ÇÀ¢ö–çFW$FE&WVW7BçfÇVWÇÂö–çFW$FDÖVçRçfÇVR—&WGW&âfÇ6P¢6öç7B–çFVçCÔö&¦V7Bæg&VW¦R‡¶¶W’ÆÖöFS¦F—7Æ’çfÇVWÒ¢òòö–çFW"6ö÷&F–æFW2÷6—F–öâF†RÖVçRöæÇ“²6†R‚’¶VW2æF—fR4B7W'6÷"Æ6VÖVçBà¢–b‚ö–çFW$FDÖVçRçfÇVRæ÷VäB‡·f–Ww÷'C¦6çf2Æ6Æ–VçEƒ§6æö–çFW#òç‚Æ6Æ–VçE“§6æö–çFW#òç’ÆÖöFS¦–çFVçBæÖöFRÇ&WVW7C¦–çFVçGÒ’—&WGW&âfÇ6P¢ö–çFW$FE&WVW7BçfÇVSÖ–çFVç@¢ÖVçV&%fÇVRçfÇVSÒrp¢&WGW&âG'VP§Ð¦gVæ7F–öâ66WEö–çFW$FB†¶–æBÆ–çFVçB—°¢–b‚–çFVçGÇÇö–çFW$FE&WVW7BçfÇVRÓÖ–çFVçB—&WGW&âfÇ6P¢ö–çFW$FE&WVW7BçfÇVSÖçVÆÀ¢–b†–çFVçBæ¶W’Ó×ö–çFW$FD6öçFW‡BçfÇVWÇÆ–çFVçBæÖöFRÓÖF—7Æ’çfÇVWÇÇö–çFW$ÖVçT6öæfÆ–7B‚vFBr—ÇÇö–çFW$FDÖöFÅ&W6VçB‚—ÇÀ¢gòæ†4w&"‚—ÇÆ¶–æCÓÓÒvV×G’rbf–çFVçBæÖöFSÓÓÒvVF—Br—&WGW&âfÇ6P¢–b…²w&VfW&Væ6RÖ–ÖvRrÂv&6¶w&÷VæBÖ–ÖvRuÒæ–æ6ÇVFW2†¶–æB’¢&WGW&â–çFVçBæÖöFSÓÓÒvö&¦V7Brbg&VfW&Væ6T–ÖvTFDf–Æ&ÆRçfÇVRbf÷Vå&VfW&Væ6T–ÖvR‚vFBrÆ¶–æCÓÓÒv&6¶w&÷VæBÖ–ÖvRsòt$4´u$õTäBs¢u$TdU$Tä4Rr¢–b‚&–Ö—F—fW2ç6öÖR‚…¶¶W•Ò“Óæ¶W“ÓÓÖ¶–æB’—&WGW&âfÇ6P¢6†R†¶–æB¢&WGW&âG'VP§Ð ¢òòÔU4ƒC3¢F†RæF—fR’GfW'F—6W2vFVB6&–Æ—G’âöæÇ’v†öÆRÀ¢òò–æFWVæFVçFÇ’6VÆV7FVB÷VâÆö÷6R×v—&RF‡2Ö’&V6‚—G2æF—fR&Wf–Wrà¦6öç7B6öÆÆ6TvVæW&F–öã×&Vbƒ’Æ6öÆÆ6U7FFS×6†ÆÆ÷u&Vb„ö&¦V7Bæg&VW¦R‡·†6S¢v–FÆRrÇ7FvS¢rwÒ’¦6öç7B6öÆÆ6T÷VãÖ6ö×WFVB‚‚“Óå²wVæF–ærrÂw&VG’rÂvW'&÷"uÒæ–æ6ÇVFW2†6öÆÆ6U7FFRçfÇVRç†6R’¦gVæ7F–öâ6öÆÆ6TÆ—fU7FFR‚—°¢&WGW&â¶Væ&ÆVC§7FFRçfÇVSòæ6öÆÆ6Uv—&TVæ&ÆVCÓÓ×G'VRbf6åF÷öÆöw•&Wf–WrçfÇVRb`¢ÖW6‚çfÇVSòæö&¦V7D†–FFVâbbÆö6ÅF&vWBçfÇVRbgVæF–ætg&ÖRçfÇVSÓÓÖçVÆÂÀ¢ÖW6ƒ¦ÖW6‚çfÇVRÆö&¦V7C¦æÖRçfÇVRÇ&Wf—6–öã§7FFRçfÇVSòç&Wf—6–öâÆWö6ƒ§fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÀ¢v÷&·76S§v÷&·76RçfÇVRÆvVæW&F–öã¦6öÆÆ6TvVæW&F–öâçfÇVRÆÖöFS¦ÖöFRçfÇVRÆ–G3§6VÂçfÇVWÐ§Ð¦6öç7B6öÆÆ6TVÆ–v–&ÆSÖ6ö×WFVB‚‚“Óæ6öÆÆ6TVÆ–v–&–Æ—G’†6öÆÆ6TÆ—fU7FFR‚’’¦6öç7B6öÆÆ6TÖVçTf–Æ&ÆSÖ6ö×WFVB‚‚“Óæ6öÆÆ6U7FFRçfÇVRç†6SÓÓÒv–FÆRrbb6öÆÆ6TVÆ–v–&ÆRçfÇVR¦gVæ7F–öâ6öÆÆ6T&Æö6¶VB‚—·&WGW&âö–çFW$ÖVçT6öæfÆ–7B‚v6öÆÆ6Rr—ÇÆÖöFU–TÖöFÅ&W6VçB‡G'VR—ÇÇgòæ†4w&"‚—Ð¦gVæ7F–öâ6öÆÆ6U÷7B‡&÷WFRÆ&öG’—·&WGW&â’‡&÷WFRÇ¶ÖWF†öC¢uõ5BrÆ†VFW'3§²t6öçFVçBÕG—Rs¢vÆ–6F–öâö§6öârÂu‚ÔÖöFVÆW"ÕFö¶Vâs¦WF‡ÒÀ¢&öG“¤¥4ôâç7G&–æv–g’†&öG’—Ò—Ð¦6öç7B6öÆÆ6T6öçG&öÆÆW#Ö7&VFT6öÆÆ6T6öçG&öÆÆW"‡°¢vWDÆ—fS¦6öÆÆ6TÆ—fU7FFRÆ&Æö6¶VC¦6öÆÆ6T&Æö6¶VBÀ¢&Wf–Ws¦6ÖCÓæ6öÆÆ6U÷7B‚rö’÷&Wf–WrÖ6öÆÆ6RrÆ6ÖB’À¢6æ6VÃ¦6ÖCÓæ6öÆÆ6U÷7B‚rö’ö6æ6VÂÖ6öÆÆ6RrÆ6ÖB’À¢6öÖÖ—C¢†6ÖBÇ&V6V—B“ÓæVF—B†6ÖBæ÷Æ6ÖBæFFÆ6ÖBæö&¦V7BÇ&V6V—B’À¢öå7FFS¦æW‡CÓç°¢6öç7B&Wf–÷W3Ö6öÆÆ6U7FFRçfÇVP¢6öÆÆ6U7FFRçfÇVSÖæW‡@¢–b†æW‡Bç†6SÓÓÒw&VG’r—gòçvVÆE&Wf–Wr†æW‡Bç&Wf–Wr¢VÇ6R–b‡&Wf–÷W2ç†6SÓÓÒw&VG’r—gòçvVÆE&Wf–Wr†çVÆÂ¢ÒÀ¢öä6öÖÖ—DW'&÷#¢‚“Óç¶W'"çfÇVSÒ~ZÎ™›~hùKªNx«nhizk9^zîŠêNûÈÎŠû~jŽZûž[Ù>X˜ÞZÙŽj>ûÈÎKˆÞŠh˜xÞZHÞhùKªN8"s·7FGW2çfÇVSÒ~ZÎ™›~{¹>iéÎ™ÈjŽš¨ÂwÐ§Ò¦gVæ7F–öâ÷Vä6öÆÆ6R‚—·&WGW&â6öÆÆ6T6öçG&öÆÆW"æ÷Vâ‚—Ð¦gVæ7F–öâ6Æ÷6T6öÆÆ6R‚—·&WGW&â6öÆÆ6T6öçG&öÆÆW"æ6æ6VÂ‚—Ð¦gVæ7F–öâ–çFW''WD6öÆÆ6R‚—¶6öÆÆ6TvVæW&F–öâçfÇVR²³¶6öÆÆ6T6öçG&öÆÆW"æö'6W'fR‚—Ð¦gVæ7F–öâ6WD6öÆÆ6TF–Æör†÷Vâ—¶–b‚÷Vâ–6Æ÷6T6öÆÆ6R‚—Ð¦gVæ7F–öâÇ”6öÆÆ6R†6GW&VB—·&WGW&â6öÆÆ6T6öçG&öÆÆW"æÇ’†6GW&VBÇG'VR—Ð¦6öç7B6öÆÆ6T6äÇ“Ö6ö×WFVB‚‚“Óæ6öÆÆ6U7FFRçfÇVRç†6SÓÓÒw&VG’rbg6ÖT6öÆÆ6U66÷R†6öÆÆ6U7FFRçfÇVRç66÷RÆ6öÆÆ6TVÆ–v–&ÆRçfÇVR’  ¦gVæ7F–öâÖW&vUö–çFW$ÆÆ÷vVB‡66÷R—°¢&WGW&âÖW&vTÆÆ÷vVB‡66÷RÇ¶6öÆÆ6S¦6öÆÆ6TÖVçTf–Æ&ÆRçfÇVWÒ§Ð¢òòÒ÷vç2æF—fR×7G–ÆRö–çFW"ÖVçRâ6†ö÷6–ær&÷röæÇ’VçFW'2F†P¢òòW†—7F–ær&VBÖöæÇ’vVÆB&Wf–Ws²Ç’&VÖ–ç2F†R6öÆR&6†—fRw&—FRà¦6öç7BÖW&vTÖVçS×&Vb†çVÆÂ’ÆÖW&vTÖVçU&WVW7C×6†ÆÆ÷u&Vb†çVÆÂ¦6öç7BÖW&vU÷W&Æö6¶VCÖ6ö×WFVB‚‚“ÓâvVÆE66÷RçfÇVWÇÆ6öÆÆ6T÷VâçfÇVWÇÆFVÆWFTÆö÷'W7’çfÇVWÇÇvVÆDF–ÆörçfÇVWÇÇ&Vv–öåVæF–ærçfÇVWÇÀ¢VæF–ætg&ÖRçfÇVRÓÖçVÆÇÇÆ–ç6WD7F—fRçfÇVWÇÆW‡G'VFT7F—fRçfÇVWÇÇ6Æ–FUfW'FW„7F—fRçfÇVWÇÆGWÆ–6FTVÆVÖVçG47F—fRçfÇVWÇÀ¢GWÆ–6FUÆ6VÖVçBçfÇVWÇÆ¶æ–fU66÷RçfÇVWÇÇ&÷÷'F–öæÅ6W76–öâçfÇVWÇÆÖW6„6öçFW‡D÷VâçfÇVWÇÆÖöFVÆ–ætÖVçRçfÇVWÇÆ÷6V&6„÷VâçfÇVWÇÀ¢w&–Df–ÆÄ÷VâçfÇVWÇÇfW'FW„&WfVÄ÷VâçfÇVWÇÆ–æF—f–GVÄW‡G'VFT÷VâçfÇVWÇÆ–æF—f–GVÄ–ç6WD÷VâçfÇVWÇÆ6†V6¶W$÷VâçfÇVWÇÀ¢6‡&–æ´fGFVä÷VâçfÇVWÇÆ&—6V7D÷VâçfÇVWÇÇ7†W&T÷VâçfÇVWÇÆW‡G'VFTæ÷&ÖÇ4÷VâçfÇVWÇÇ7Æ—DæöçÆæ$÷VâçfÇVWÇÀ¢FVÆWFTÆö÷6T÷VâçfÇVWÇÆFVvVæW&FTF—76öÇfT÷VâçfÇVWÇÇ6öÆ–F–g”f6W4÷VâçfÇVWÇÇ7–åv—&T÷VâçfÇVWÇÆ÷WG6WD÷VâçfÇVWÇÀ¢ö–çFW$FE&WVW7BçfÇVWÇÇf–Wu–U&WVW7BçfÇVWÇÆ7W'6÷$F–ÆörçfÇVWÇÇ6æF–ÆörçfÇVWÇÆFVÆWFTF–ÆörçfÇVWÇÆF—76öÇfTF–ÆörçfÇVWÇÆF—76öÇfTf6W4F–ÆörçfÇVR¦gVæ7F–öâ6æ6VÄÖW&vTÖVçR†–çFVçB—°¢–b†ÖW&vTÖVçU&WVW7BçfÇVSÓÓÖ–çFVçB–ÖW&vTÖVçU&WVW7BçfÇVSÖçVÆÀ§Ð§vF6‚…·vVÆE66÷RÆÖW&vU÷W&Æö6¶VBÆ6öÆÆ6TÖVçTf–Æ&ÆUÒÂ…·66÷RÆ&Æö6¶VEÒ“Óç°¢6öç7B–çFVçCÖÖW&vTÖVçU&WVW7BçfÇVP¢–b†–çFVçBbb†&Æö6¶VGÇÂ6ÖTÖW&vU66÷R†–çFVçBç66÷RÇ66÷R—ÇÆ–çFVçBæÆÆ÷vVBæ¦ö–â‚rÂr’ÓÖÖW&vUö–çFW$ÆÆ÷vVB‡66÷R’æ¦ö–â‚rÂr’’—°¢ÖW&vTÖVçU&WVW7BçfÇVSÖçVÆÃ¶ÖW&vTÖVçRçfÇVSòæ6Æ÷6R‡·&W7F÷&Tfö7W3¦fÇ6WÒ¢Ð§ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦gVæ7F–öâ÷VäÖW&vTÖVçR†R—°¢6öç7B6çf3Ö†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’Ç66÷S×vVÆE66÷RçfÇVP¢–b‚66÷WÇÆÖW&vU÷W&Æö6¶VBçfÇVWÇÆÖW&vTÖVçU&WVW7BçfÇVWÇÂÖW&vTÖVçRçfÇVWÇÇö–çFW$ÖVçT6öæfÆ–7B‚vÖW&vRr—ÇÇö–çFW$FDÖöFÅ&W6VçB‚—ÇÀ¢gòæ†4w&"‚—ÇÇgòæ—46—&6ÆU6VÆV7F–æsòâ‚—ÇÇgòæ—4Æ76õ6VÆV7F–æsòâ‚—ÇÂ6ä÷VäÖW&vTÖVçR†RÆ6çf2’—&WGW&âfÇ6P¢6öç7B–çFVçCÔö&¦V7Bæg&VW¦R‡·66÷RÆÆÆ÷vVC¦ÖW&vUö–çFW$ÆÆ÷vVB‡66÷R—Ò¢–b‚ÖW&vTÖVçRçfÇVRæ÷VäB‡·f–Ww÷'C¦6çf2Æ6Æ–VçEƒ§6æö–çFW#òç‚Æ6Æ–VçE“§6æö–çFW#òç’Ç&WVW7C¦–çFVçBÀ¢ÆÆ÷vVC¦–çFVçBæÆÆ÷vVBÆ6öÆÆ6TVæ&ÆVC¦–çFVçBæÆÆ÷vVBæ–æ6ÇVFW2‚t4ôÄÄ4Rr—Ò’—&WGW&âfÇ6P¢ÖW&vTÖVçU&WVW7BçfÇVSÖ–çFVç@¢&WGW&âG'VP§Ð¦7–æ2gVæ7F–öâ66WDÖW&vTÖVçR†¶–æBÆ–çFVçB—°¢–b‚–çFVçGÇÆÖW&vTÖVçU&WVW7BçfÇVRÓÖ–çFVçB—&WGW&âfÇ6P¢òòF†RÖVçRw2&öÆSÖÖVçRDôÒæöFR—2&VÖ÷fVB&Vf÷&R6†V6¶–ær÷F†W"÷W2à¢v—BæW‡EF–6²‚¢–b†ÖW&vTÖVçU&WVW7BçfÇVRÓÖ–çFVçB—&WGW&âfÇ6P¢ÖW&vTÖVçU&WVW7BçfÇVSÖçVÆÀ¢–b†ÖW&vU÷W&Æö6¶VBçfÇVWÇÂ6ÖTÖW&vU66÷R†–çFVçBç66÷RÇvVÆE66÷RçfÇVR—ÇÀ¢–çFVçBæÆÆ÷vVBæ–æ6ÇVFW2†¶–æB—ÇÂÖW&vUö–çFW$ÆÆ÷vVB‡vVÆE66÷RçfÇVR’æ–æ6ÇVFW2†¶–æB—ÇÇö–çFW$ÖVçT6öæfÆ–7B‚vÖW&vRr—ÇÇö–çFW$FDÖöFÅ&W6VçB‚—ÇÀ¢gòæ†4w&"‚—ÇÇgòæ—46—&6ÆU6VÆV7F–æsòâ‚—ÇÇgòæ—4Æ76õ6VÆV7F–æsòâ‚’—&WGW&âfÇ6P¢&WGW&â¶–æCÓÓÒt4ôÄÄ4Rsö÷Vä6öÆÆ6R‚“¦÷VåvVÆB‡G'VRÆ¶–æB§Ð ¢òò‚ôFVÆWFR÷Vç2F†RæF—fR×6†VBÖVçRv—F†÷WB6VÆV7F–ærö6öçfW'F–ærVÆVÖVçG2à¦6öç7BFVÆWFTÖVçS×&Vb†çVÆÂ’ÆFVÆWFTÖVçU&WVW7C×6†ÆÆ÷u&Vb†çVÆÂ¦6öç7BFVÆWFTÖVçTÆÆ÷vVCÖ6ö×WFVB‚‚“ÓæFVÆWFTÆÆ÷vVB†FVÆWFU66÷RçfÇVRÇ¶F—76öÇfUfW'F–6W3¦6äF—76öÇfUfW'F–6W2çfÇVRÀ¢F—76öÇfTVFvW3¦6äF—76öÇfTVFvW2çfÇVRÆF—76öÇfTf6W3¦6äF—76öÇfTf6W2çfÇVRÆÆ–Ö—FVDF—76öÇfS¦6äÆ–Ö—FVDF—76öÇfRçfÇVRÆVFvTÆö÷3¦FVÆWFTÆö÷ÖVçTf–Æ&ÆRçfÇVWÒ’¦gVæ7F–öâ6æ6VÄFVÆWFTÖVçR†–çFVçB—¶–b†FVÆWFTÖVçU&WVW7BçfÇVSÓÓÖ–çFVçB–FVÆWFTÖVçU&WVW7BçfÇVSÖçVÆÇÐ§vF6‚…¶FVÆWFU66÷RÆFVÆWFTÖVçTÆÆ÷vVEÒÂ…·66÷RÆÆÆ÷vVEÒ“Óç°¢6öç7B–çFVçCÖFVÆWFTÖVçU&WVW7BçfÇVP¢–b†–çFVçBbb‚6ÖTFVÆWFU66÷R†–çFVçBç66÷RÇ66÷R—ÇÆ–çFVçBæÆÆ÷vVBæ¦ö–â‚rÂr’ÓÖÆÆ÷vVBæ¦ö–â‚rÂr’’—°¢FVÆWFTÖVçU&WVW7BçfÇVSÖçVÆÃ¶FVÆWFTÖVçRçfÇVSòæ6Æ÷6R‡·&W7F÷&Tfö7W3¦fÇ6WÒ¢Ð§ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦gVæ7F–öâFVÆWFTÖVçTÖöFÅ&W6VçB‚—°¢òò&WW6RF†R'&öB6ÆÂ×F–ÖRÖöFRfÆÆ&6²wV&B†–æ6ÇVFW2VæÖ÷VçFVB&V¶¢òòF–Æöw2övW7GW&W2’ÂæB6†V6²WfW'’VW"ö–çFW"&WVW7BÂ–æ6ÇVF–ærf–Wrà¢&WGW&âö–çFW$ÖVçT6öæfÆ–7B‚vFVÆWFRr—ÇÆÖöFU–TÖöFÅ&W6VçB‚—ÇÇgòæ†4w&"‚§Ð¦gVæ7F–öâ÷VäFVÆWFTÖVçR†R—°¢6öç7B6çf3Ö†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’Ç66÷SÖFVÆWFU66÷RçfÇVP¢–b‚6ä÷VäFVÆWFTÖVçR†RÆ6çf2—ÇÆFVÆWFTÖVçU&WVW7BçfÇVWÇÆFVÆWFTÖVçTÖöFÅ&W6VçB‚’—&WGW&âfÇ6P¢òòö&¦V7BÖÖöFR‚ôFVÆWFR—2F–ffW&VçB&ÆVæFW"÷W&F÷"Âæ÷BÖW6‚æFVÆWFRà¢–b†F—7Æ’çfÇVSÓÓÒvö&¦V7Br—°¢–b†'W7’çfÇVWÇÇ&Wf–Wv–ærçfÇVR—&WGW&âfÇ6P¢–b‡7FFRçfÇVSòæö&¦V7DFVÆWFTVæ&ÆVCÓÓ×G'VR—°¢–b‚÷Väö&¦V7DFVÆWFR‚’—7FGW2çfÇVSÒ~Šû~˜žhºžXúþXŠ™šNy¨NXÙ^KŠ®iÊÎYË{ÙjÎûÉ¾iÊ®KúîiKžšžyºâp¢ÖVÇ6R7FGW2çfÇVSÒ~xšžKÙ>XŠ™šN[{.XÎyJŽh‰n[Ù>X˜ÞYîzºþKˆÞiJþhÈûÉ¾iÊ®KúîiKžšžyºâp¢&WGW&âG'VP¢Ð¢–b‚66÷WÇÂFVÆWFTÖVçTÆÆ÷vVBçfÇVRæÆVæwF‡ÇÂFVÆWFTÖVçRçfÇVR—&WGW&âfÇ6P¢6öç7B–çFVçCÔö&¦V7Bæg&VW¦R‡·66÷RÆÆÆ÷vVC¥²ââæFVÆWFTÖVçTÆÆ÷vVBçfÇVU×Ò¢–b‚FVÆWFTÖVçRçfÇVRæ÷VäB‡·f–Ww÷'C¦6çf2Æ6Æ–VçEƒ§6æö–çFW#òç‚Æ6Æ–VçE“§6æö–çFW#òç’Ç&WVW7C¦–çFVçBÆÆÆ÷vVC¦–çFVçBæÆÆ÷vVGÒ’—&WGW&âfÇ6P¢FVÆWFTÖVçU&WVW7BçfÇVSÖ–çFVç@¢&WGW&âG'VP§Ð¦7–æ2gVæ7F–öâ66WDFVÆWFTÖVçR†¶–æBÆ–çFVçB—°¢–b‚–çFVçGÇÆFVÆWFTÖVçU&WVW7BçfÇVRÓÖ–çFVçB—&WGW&âfÇ6P¢òòF†RÖVçRw2&öÆSÖÖVçRDôÒæöFRæVVG2Fò&R&VÖ÷fVB&Vf÷&RF†RÖöFÂ6†V6²à¢v—BæW‡EF–6²‚¢–b†FVÆWFTÖVçU&WVW7BçfÇVRÓÖ–çFVçB—&WGW&âfÇ6P¢FVÆWFTÖVçU&WVW7BçfÇVSÖçVÆÀ¢–b†FVÆWFTÖVçTÖöFÅ&W6VçB‚—ÇÂ6ÖTFVÆWFU66÷R†–çFVçBç66÷RÆFVÆWFU66÷RçfÇVR—ÇÀ¢–çFVçBæÆÆ÷vVBæ–æ6ÇVFW2†¶–æB—ÇÂFVÆWFTÖVçTÆÆ÷vVBçfÇVRæ–æ6ÇVFW2†¶–æB’—&WGW&âfÇ6P¢–b†¶–æCÓÓÒvF—76öÇfR×fW'F–6W2r—&WGW&â÷VäF—76öÇfUfW'F–6W2‚¢–b†¶–æCÓÓÒvF—76öÇfRÖVFvW2r—&WGW&â÷VäF—76öÇfR‚¢–b†¶–æCÓÓÒvF—76öÇfRÖf6W2r—&WGW&â÷VäF—76öÇfTf6W2‚¢–b†¶–æCÓÓÒvÆ–Ö—FVBÖF—76öÇfRr—&WGW&â÷VäÆ–Ö—FVDF—76öÇfR‚¢–b†¶–æCÓÓÒvVFvRÖÆö÷2r—&WGW&â÷VäFVÆWFTÆö÷‚¢&WGW&â÷VäFVÆWFU&Wf–Wr†¶–æB§Ð ¢òò6†–gB´r—26öçFW‡GVÂ6VÆV7B6–Ö–Æ#²W†—7F–ærvV"6VÆV7F÷'2&R&VBÖöæÇ’à¢òòF†R7W'&VçB6VÆV7F–öâ—2æ÷BG&ç6f÷&ÖVB÷"&V6ö×WFVBVçF–Â6†ö÷6–ær&÷rà¦6öç7B6–Ö–Æ$ÖVçS×&Vb†çVÆÂ’Ç6–Ö–Æ$ÖVçU&WVW7C×6†ÆÆ÷u&Vb†çVÆÂ¦6öç7B6–Ö–Æ%66÷SÖ6ö×WFVB‚‚“Óæ6GW&TFVÆWFU66÷R‡¶Væ&ÆVC¦6åF÷öÆöw•&Wf–WrçfÇVRbbÖW6‚çfÇVSòæö&¦V7D†–FFVâÀ¢ÖW6ƒ¦ÖW6‚çfÇVRÆö&¦V7C¦æÖRçfÇVRÇ&Wf—6–öã§7FFRçfÇVSòç&Wf—6–öâÆWö6ƒ§fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÀ¢v÷&·76S§v÷&·76RçfÇVRÆÆö6ÅF&vWC¦Æö6ÅF&vWBçfÇVRÆö&¦V7E6VÆV7F–öã¦ö&¦V7E6VÆV7F–öâçfÇVRÆÖöFS¦ÖöFRçfÇVRÆ–G3§6VÂçfÇVWÒ’¦6öç7B6–Ö–Æ$ÖVçTÆÆ÷vVCÖ6ö×WFVB‚‚“Óç6–Ö–Æ$ÆÆ÷vVB‡6–Ö–Æ%66÷RçfÇVRÇ·fW'FW„æ÷&ÖÃ¦6å6VÆV7DæF—fUfW'FW„æ÷&ÖÂçfÇVRÇfW'FW„f6W3¦6å6VÆV7DæF—fUfW'FW„6÷VçBçfÇVRÇfW'FW„VFvW3¦6å6VÆV7DæF—fUfW'FW„6÷VçBçfÇVRÇfW'FW„7&V6S¦6å6VÆV7DæF—fUfW'FW„6÷VçBçfÇVRÇfW'FW„w&÷W3¦6å6VÆV7DæF—fUfW'FW„6÷VçBçfÇVRÆVFvTÖWG&–3¦6å6VÆV7DæF—fTVFvTÆVæwF‚çfÇVRÆVFvTÆVæwFƒ¦6å6VÆV7DæF—fTVFvTÆVæwF‚çfÇVRÀ¢VFvTf6T6÷VçC¦6å6VÆV7DæF—fTVFvTf6T6÷VçBçfÇVRÆVFvTf6TævÆS¦6å6VÆV7DæF—fTVFvTÆVæwF‚çfÇVRÆVFvT7&V6S¦6å6VÆV7DæF—fTVFvTGG&–'WFRçfÇVRÆVFvT&WfVÃ¦6å6VÆV7DæF—fTVFvTGG&–'WFRçfÇVRÆVFvU6VÓ¦6å6VÆV7DæF—fTVFvTGG&–'WFRçfÇVRÆVFvU6†'¦6å6VÆV7DæF—fTVFvTGG&–'WFRçfÇVRÆVFvTg&VW7G–ÆS¦6å6VÆV7DæF—fTVFvTg&VW7G–ÆRçfÇVRÆf6TÖWG&–3¦6å6VÆV7DæF—fT&VçfÇVRÆf6T&V¦6å6VÆV7DæF—fT&VçfÇVRÆf6U6–FW3¦6å6VÆV7DæF—fTf6U6–FW2çfÇVRÆf6UW&–ÖWFW#¦6å6VÆV7DæF—fT&VçfÇVRÆf6TÖFW&–Ã¦6å6VÆV7DÖFW&–ÂçfÇVRÆf6U6Öö÷Fƒ¦6å6VÆV7DæF—fTf6U6Öö÷F‚çfÇVRÆf6Tg&VW7G–ÆS¦6å6VÆV7DæF—fTf6Tg&VW7G–ÆRçfÇVRÆf6U&Vv–öç3¦6å6VÆV7DæF—fTf6U&Vv–öç2çfÇVRÆf6T6÷Ææ#¦6å6VÆV7DæF—fT&VçfÇVWÒ’¦gVæ7F–öâ6æ6VÅ6–Ö–Æ$ÖVçR†–çFVçB—¶–b‡6–Ö–Æ$ÖVçU&WVW7BçfÇVSÓÓÖ–çFVçB—6–Ö–Æ$ÖVçU&WVW7BçfÇVSÖçVÆÇÐ§vF6‚…·6–Ö–Æ%66÷RÇ6–Ö–Æ$ÖVçTÆÆ÷vVEÒÂ…·66÷RÆÆÆ÷vVEÒ“Óç°¢6öç7B–çFVçC×6–Ö–Æ$ÖVçU&WVW7BçfÇVP¢–b†–çFVçBbb‚6ÖTFVÆWFU66÷R†–çFVçBç66÷RÇ66÷R—ÇÆ–çFVçBæÆÆ÷vVBæ¦ö–â‚rÂr’ÓÖÆÆ÷vVBæ¦ö–â‚rÂr’’—°¢6–Ö–Æ$ÖVçU&WVW7BçfÇVSÖçVÆÃ·6–Ö–Æ$ÖVçRçfÇVSòæ6Æ÷6R‡·&W7F÷&Tfö7W3¦fÇ6WÒ¢Ð§ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦gVæ7F–öâ6–Ö–Æ$ÖVçTÖöFÅ&W6VçB‚—°¢&WGW&âö–çFW$ÖVçT6öæfÆ–7B‚w6–Ö–Æ"r—ÇÆÖöFU–TÖöFÅ&W6VçB‚—ÇÇgòæ†4w&"‚§Ð¦gVæ7F–öâ÷Vå6–Ö–Æ$ÖVçR†R—°¢6öç7B6çf3Ö†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’Ç66÷S×6–Ö–Æ%66÷RçfÇVP¢–b‚66÷WÇÂ6ä÷Vå6–Ö–Æ$ÖVçR†RÆ6çf2—ÇÇ6–Ö–Æ$ÖVçU&WVW7BçfÇVWÇÇ6–Ö–Æ$ÖVçTÖöFÅ&W6VçB‚—ÇÂ6–Ö–Æ$ÖVçRçfÇVR—&WGW&âfÇ6P¢6öç7B–çFVçCÔö&¦V7Bæg&VW¦R‡·66÷RÆÆÆ÷vVC¥²ââç6–Ö–Æ$ÖVçTÆÆ÷vVBçfÇVU×Ò¢–b‚6–Ö–Æ$ÖVçRçfÇVRæ÷VäB‡·f–Ww÷'C¦6çf2Æ6Æ–VçEƒ§6æö–çFW#òç‚Æ6Æ–VçE“§6æö–çFW#òç’À¢&WVW7C¦–çFVçBÆÖöFS§66÷RæÖöFRÆÆÆ÷vVC¦–çFVçBæÆÆ÷vVGÒ’—&WGW&âfÇ6P¢6–Ö–Æ$ÖVçU&WVW7BçfÇVSÖ–çFVç@¢&WGW&âG'VP§Ð¦7–æ2gVæ7F–öâ66WE6–Ö–Æ$ÖVçR†¶–æBÆ–çFVçB—°¢–b‚–çFVçGÇÇ6–Ö–Æ$ÖVçU&WVW7BçfÇVRÓÖ–çFVçB—&WGW&âfÇ6P¢v—BæW‡EF–6²‚¢–b‡6–Ö–Æ$ÖVçU&WVW7BçfÇVRÓÖ–çFVçB—&WGW&âfÇ6P¢6–Ö–Æ$ÖVçU&WVW7BçfÇVSÖçVÆÀ¢–b‡6–Ö–Æ$ÖVçTÖöFÅ&W6VçB‚—ÇÂ6ÖTFVÆWFU66÷R†–çFVçBç66÷RÇ6–Ö–Æ%66÷RçfÇVR—ÇÀ¢–çFVçBæÆÆ÷vVBæ–æ6ÇVFW2†¶–æB—ÇÂ6–Ö–Æ$ÖVçTÆÆ÷vVBçfÇVRæ–æ6ÇVFW2†¶–æB’—&WGW&âfÇ6P¢–b†¶–æCÓÓÒtTDtUôÄTäuD‚r—&WGW&â÷Vå6–Ö–Æ$VFvTÆVæwF‚‚¢–b†¶–æCÓÓÒtTDtUôD•"r—&WGW&â÷Vå6–Ö–Æ$VFvTF—&V7F–öâ‚¢–b†¶–æCÓÓÒtTDtUôd4U2r—&WGW&â÷Vå6–Ö–Æ$VFvTf6T6÷VçB‚¢–b†¶–æCÓÓÒtTDtUôd4UôätÄRr—&WGW&â÷Vå6–Ö–Æ$f6TÖWG&–2‚tTDtUôd4UôätÄRr¢–b†¶–æCÓÓÒtTDtUô5$T4Rr—&WGW&â÷Vå6–Ö–Æ$f6TÖWG&–2‚tTDtUô5$T4Rr¢–b†¶–æCÓÓÒtTDtUô$UdTÂr—&WGW&â÷Vå6–Ö–Æ$f6TÖWG&–2‚tTDtUô$UdTÂr¢–b†¶–æCÓÓÒtTDtUõ4TÒr—&WGW&â6VÆV7E6–Ö–Æ$VFvU6VÒ‚¢–b†¶–æCÓÓÒtTDtUõ4„%r—&WGW&â6VÆV7E6–Ö–Æ$VFvU6†'æW72‚¢–b†¶–æCÓÓÒtTDtUôe$TU5E”ÄRr—&WGW&â6VÆV7E6–Ö–Æ$VFvTg&VW7G–ÆR‚¢–b†¶–æCÓÓÒudU%Eôäõ$ÔÂr—&WGW&â÷Vå6–Ö–Æ$f6TÖWG&–2‚udU%Eôäõ$ÔÂr¢–b†¶–æCÓÓÒudU%Eôd4U2r—&WGW&â÷Vå6–Ö–Æ$f6TÖWG&–2‚udU%Eôd4U2r¢–b†¶–æCÓÓÒudU%EôTDtU2r—&WGW&â÷Vå6–Ö–Æ$f6TÖWG&–2‚udU%EôTDtU2r¢–b†¶–æCÓÓÒudU%Eô5$T4Rr—&WGW&â÷Vå6–Ö–Æ$f6TÖWG&–2‚udU%Eô5$T4Rr¢–b†¶–æCÓÓÒudU%Eôu$õU2r—&WGW&â6VÆV7E6–Ö–Æ%fW'FW„w&÷W2‚¢–b†¶–æCÓÓÒtd4UôÔDU$”Âr—&WGW&â6VÆV7D'•6–Ö–Æ$ÖFW&–Â‚¢–b†¶–æCÓÓÒtd4Uõ4ÔôõD‚r—&WGW&â6VÆV7E6–Ö–Æ$f6U6Öö÷F‚‚¢–b†¶–æCÓÓÒtd4Uõ$Tt”ôå2r—&WGW&â6VÆV7E6–Ö–Æ$f6U&Vv–öç2‚¢–b†¶–æCÓÓÒtd4Uôe$TU5E”ÄRr—&WGW&â6VÆV7E6–Ö–Æ$f6Tg&VW7G–ÆR‚¢–b†¶–æCÓÓÒtd4Uô$Tr—&WGW&â÷Vå6–Ö–Æ$f6TÖWG&–2‚t$Tr¢–b†¶–æCÓÓÒtd4Uõ4”DU2r—&WGW&â÷Vå6–Ö–Æ$f6TÖWG&–2‚u4”DU2r¢–b†¶–æCÓÓÒtd4UõU$”ÔUDU"r—&WGW&â÷Vå6–Ö–Æ$f6TÖWG&–2‚uU$”ÔUDU"r¢–b†¶–æCÓÓÒtd4Uôäõ$ÔÂr—&WGW&â÷Vå6–Ö–Æ$f6TÖWG&–2‚täõ$ÔÂr¢–b†¶–æCÓÓÒtd4Uô4õÄä"r—&WGW&â÷Vå6–Ö–Æ$f6TÖWG&–2‚t4õÄä"r¢&WGW&âfÇ6P§Ð §vF6‚…·6†÷'FW7EF„VÆ–v–&ÆRÇfW'FW„w&÷WFö7VÖVçDWö6‚ÆÖW6„6öçFW‡D÷VâÆÖöFVÆ–ætÖVçRÆ÷6V&6„÷VåÒÂ‚“Óç°¢6†÷'FW7EF„Wö6‚²°§ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦öåVæÖ÷VçFVB‚‚“Óç·6†÷'FW7EF„Wö6‚²·Ò ¦gVæ7F–öâ¶æ–fTÆ—fU7FFR‚—°¢6öç7B6öçFW‡D&Æö6³Ö¶æ–fT6öçFW‡D&Æö6²‡7FFRçfÇVRÆæÖRçfÇVRÆ÷W&æEv—&RçfÇVR¢&WGW&â¶ö&¦V7C¦æÖRçfÇVRÆWö6ƒ§fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÇ&Wf—6–öã§7FFRçfÇVSòç&Wf—6–öâÆÖW6ƒ¦ÖW6‚çfÇVRÆ6öçFW‡D&Æö6²À¢Væ&ÆVC¢6öçFW‡D&Æö6²bgw&—F&ÆRçfÇVRbfF—7Æ’çfÇVSÓÓÒvVF—Brbb‡FööÂçfÇVSÓÓÒw6VÆV7BwÇÇFööÂçfÇVSÓÓÒv¶æ–fRr’b`¢ÖöFVÄÆö6¶VBçfÇVRbbÖW6‚çfÇVSòæö&¦V7D†–FFVâbg6†F–ærçfÇVSÓÓÒu4ôÄ”Brbb‡&’çfÇVRb`¢&Wf–Wv–ærçfÇVRbb–ä6ÖW&çfÇVRbbÆö6ÅF&vWBçfÇVRbgVæF–ætg&ÖRçfÇVSÓÓÖçVÆÂbbgòæ†4w&"‚’b`¢–ç6WD7F—fRçfÇVRbbW‡G'VFT7F—fRçfÇVRbb6Æ–FUfW'FW„7F—fRçfÇVRbbGWÆ–6FUÆ6VÖVçBçfÇVRb`¢GWÆ–6FTVÆVÖVçG47F—fRçfÇVRbbçVÖW&–5G&ç6f÷&ÒçfÇVRbbÖW6„6öçFW‡D÷VâçfÇVRbb÷6V&6„÷VâçfÇVRb`¢&Vv–öåVæF–ærçfÇVWÐ§Ð¦6öç7B¶æ–fT6å7F'CÖ6ö×WFVB‚‚“Óâ6GW&T¶æ–fU66÷R†¶æ–fTÆ—fU7FFR‚’’bb¶æ–fU66÷RçfÇVRbgFööÂçfÇVSÓÓÒw6VÆV7Br¢òòF†RæF—fRFööÆ&"w&÷W2¶æ–fRæB&—6V7Bâ&—6V7Bw2W†—7F–ær÷W&F÷ ¢òòöæÇ’W‡÷6W2Æö6ÂÖ†—2çVÖW&–26öÖÖæBÂæ÷Bf–Ww÷'BG&rvW7GW&Rà¦6öç7B¶æ–fTw&÷WÖVçTVæ&ÆVCÖ6ö×WFVB‚‚“Óæ&—6V7DÆ—fU7FFR‚’æVæ&ÆVBbb&—6V7D÷VâçfÇVR¦6öç7B¶æ–fUFööÄÆ&VÃÖ6ö×WFVB‚‚“ÓæÖW6‚çfÇVSòæ¶æ–fTföÆFVEF„&Æö6³ÓÓÖçVÆÇÇÆÖW6‚çfÇVSòæ¶æ–fUF„&Æö6³ÓÓÖçVÆÃò~Xˆ~X›"¶æ–f^ûÈ„¾ûÈ’s¢~XÙ^™Ú.Xˆ~X›"¶æ–f^ûÈ„¾ûÈ’r¦6öç7B¶æ–fUFööÅ&V6öãÖ6ö×WFVB‚‚“ÓæÖW6‚çfÇVSòæ¶æ–fT&Æö6³óò†ÖW6‚çfÇVSòæ¶æ–fTföÆFVEF„&Æö6³ÓÓÖçVÆÃòt¶æ–f^ûÉ®YÎ™Ú.8X[™Ú.h‰nXù~™™h©Ž™Ú"+r²s ¢ÖW6‚çfÇVSòæ¶æ–fUF„&Æö6³ÓÓÖçVÆÃòt¶æ–f^ûÉ®KŠNKŠ®XúþŠx‹ëžyXÎx+žûÈÎXÙ^™Ú.h‰b.(	3‚KŠ®‹ùî{ºÞX[™Ú.X{Ž™Ú"+r²s ¢~XÙ^™Ú.Xˆ~X›"¶æ–f^ûÉ®YÎKˆXúþŠxKŠ^jÎX{Ž[›>™Ú.y¨NKŠNKŠ®‹ëžyXÎx+’+r²r’¦6öç7B&—6V7Dw&÷W&V6öãÖ6ö×WFVB‚‚“Óæ&—6V7DVÆ–v–&ÆRçfÇVSò~XéþyIþ[˜:Ž‹ÛN[›>XˆnûÉ®i[XÎzîŠêNh˜ÞXižXZ^ûÈÎi¨.izh¹n{«þš(NŠx‚s¦ÖW6‚çfÇVSòæ&—6V7D&Æö6³óò~YÊŽ™Ú.jŠ[ÈþXZŽ˜žXÙ^KˆX{Ž™zÞZ;>YîXúþ[›>Xˆbr¦gVæ7F–öâ'Vä¶æ–fT&—6V7Dw&÷W†–B—°¢–b†¶æ–fTÖöFÅ&W6VçB‚’—&WGW&à¢–b†–CÓÓÒv¶æ–fRrbf¶æ–fT6å7F'BçfÇVR—&WGW&â7F'D¶æ–fR‚¢–b†–CÓÓÒv&—6V7Brbf¶æ–fTw&÷WÖVçTVæ&ÆVBçfÇVRbf&—6V7DVÆ–v–&ÆRçfÇVR—&WGW&â÷Vä&—6V7B‚§Ð¦gVæ7F–öâ¶æ–fTÖöFÅ&W6VçB‚—°¢&WGW&â–æF—f–GVÄ–ç6WD÷VâçfÇVWÇÆ6†V6¶W$÷VâçfÇVWÇÇ6‡&–æ´fGFVä÷VâçfÇVWÇÆ&—6V7D÷VâçfÇVWÇÇ7†W&T÷VâçfÇVWÇÆW‡G'VFTæ÷&ÖÇ4÷VâçfÇVWÇÇ7Æ—DæöçÆæ$÷VâçfÇVWÇÆFVÆWFTÆö÷6T÷VâçfÇVWÇÆFVvVæW&FTF—76öÇfT÷VâçfÇVWÇÇ6öÆ–F–g”f6W4÷VâçfÇVWÇÇ7–åv—&T÷VâçfÇVWÇÆ÷WG6WD÷VâçfÇVWÇÂvÆö&ÅF†—2æFö7VÖVçCòçVW'•6VÆV7F÷"‚u·&öÆSÒ&F–Æör%Õ¶FF×7FFSÒ&÷Vâ%ÒÅ·&öÆSÒ&ÆW'FF–Æör%Õ¶FF×7FFSÒ&÷Vâ%ÒÅ·&öÆSÒ&ÖVçR%Õ¶FF×7FFSÒ&÷Vâ%Òr§Ð¦gVæ7F–öâ7F'D¶æ–fR‚—°¢–b‚gÇÆ¶æ–fU66÷RçfÇVWÇÇFööÂçfÇVRÓÒw6VÆV7BwÇÆ¶æ–fTÖöFÅ&W6VçB‚’—&WGW&à¢6öç7BÆ—fSÖ¶æ–fTÆ—fU7FFR‚’Æ6GW&VCÖ6GW&T¶æ–fU66÷R†Æ—fR¢–b‚6GW&VB—°¢7FGW2çfÇVSÖÆ—fRæÖW6ƒòæ¶æ–fT&Æö6·ÇÆÆ—fRæ6öçFW‡D&Æö6·ÇÂ~XÙ^™Ú.Xˆ~X›.™ÈYÊŽXúþXižXéþZx¾{ÙjÎy¨N{Én‹éjŠ[ÈþY(ÎZéî[ø>ŠxnXú>Y
þXªŽûÉ¾X[>™zÒ‚Õ&ž8"p¢&WGW&à¢Ð¢6öç7B&V6öã×gæ&Vv–ä¶æ–fR‚¢–b‡&V6öâ—·7FGW2çfÇVS×&V6öã·&WGW&çÐ¢FööÂçfÇVSÒv¶æ–fRs¶¶æ–fU66÷RçfÇVSÖ6GW&V@¢†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ§Ð¦gVæ7F–öâ7F÷¶æ–fR‡&V6öãÒ~[{.Xùnkh‚¶æ–fRXˆ~X›.ûÈÎiÊ®XižXZ^ZÙŽj>8"r—°¢–b‚¶æ–fU66÷RçfÇVR—&WGW&à¢¶æ–fU66÷RçfÇVSÖçVÆÃ·gòæ6ÆV$¶æ–fR‚¢–b‡FööÂçfÇVSÓÓÒv¶æ–fRr—FööÂçfÇVSÒw6VÆV7Bp¢7FGW2çfÇVS×&V6öà§Ð¦gVæ7F–öâ¶æ–fT÷WG6–FR†WfVçB—°¢–b†¶æ–fU66÷RçfÇVRbfWfVçBçF&vWBÓÖ†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’—7F÷¶æ–fR‚§Ð¦gVæ7F–öâ¶æ–fT&ÇW"‚—¶–b†¶æ–fU66÷RçfÇVR—7F÷¶æ–fR‚—Ð¦7–æ2gVæ7F–öâw&—FT¶æ–fR‡–ÆöB—°¢6öç7B66÷SÖ¶æ–fU66÷RçfÇVP¢6öç7B&WVW7CÒ¶æ–fTÖöFÅ&W6VçB‚’bb„'&’æ—4'&’‡–ÆöCòæf6W2¢ò‡–ÆöBçö–çG3òæÆVæwFƒã#ö¶æ–fTföÆFVD6öÖÖæB‡66÷RÆ¶æ–fTÆ—fU7FFR‚’Ç–ÆöB“¦¶æ–fUF„6öÖÖæB‡66÷RÆ¶æ–fTÆ—fU7FFR‚’Ç–ÆöB’¢¦¶æ–fT6öÖÖæB‡66÷RÆ¶æ–fTÆ—fU7FFR‚’Ç–ÆöB’¢7F÷¶æ–fR‡&WVW7Cò~jÚ>YÊŽXižXZ^XéþyIþXˆ~‹ëž(
bs¢~XéþZx¾{ÙjÎh‰n{Én‹éx«nh[{.XùŽXÉnûÈÎiÊ®XižXZ^Xˆ~‹ëž8"r¢–b‡&WVW7B–v—BVF—B‡&WVW7Bæ÷Ç&WVW7BæFFÇ&WVW7Bæö&¦V7BÇ66÷R§Ð ¦gVæ7F–öâ¶W–&ö&B†R—°¢–b†vÇFdW‡÷'D÷VâçfÇVWÇÆÖW6„f÷&ÖDW‡÷'D÷VâçfÇVWÇÇgòæ—5VEf–Wsòâ‚’—&WGW&à¢–b‡6†T6vT÷væW"bfRçF&vWCÓÓÖ†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’—°¢–b†Ræ6öFSÓÓÒtW66Rr—¶Rç&WfVçDFVfVÇB‚“·7F÷6†T6vR‚“·&WGW&çÐ¢–b‚†Ræ7G&Ä¶W—ÇÆRæÖWF¶W’’be²t¶W•¢rÂt¶W•’uÒæ–æ6ÇVFW2†Ræ6öFR’—7F÷6†T6vR‚¢VÇ6R–b‚Ræ6öFRç7F'G5v—F‚‚tçV×Br’—¶Rç&WfVçDFVfVÇB‚“·7FGW2çfÇVSÒ~[Ú.h™JîXéþZx¾zËÎûÉ®x+ž˜žXéþZx¾{J.[É^YîYÊŽ[îh
~KŠÞ‹é>XZ^[˜:ŽYÙj~ûÈÄW62˜X{¢s·&WGW&çÐ¢Ð¢–b‡fW'FW„7&V6T÷VâçfÇVWÇÆ6öÆÆ6T÷VâçfÇVWÇÆFVÆWFTÆö÷'W7’çfÇVWÇÇv—&U&Wf–Wt÷væW"çfÇVR—&WGW&à¢–b†RæFVfVÇE&WfVçFVGÇÆRæ—46ö×÷6–æwÇÆRæ¶W”6öFSÓÓÓ##—ÇÇWeö–çFW%&WVW7BçfÇVWÇÆö&¦V7DFVÆWFT÷VâçfÇVWÇÇö–çFW$FDÖVçRçfÇVSòæ—4÷Vâ‚—ÇÇf–Wu–U&WVW7BçfÇVWÇÇ—f÷E–U&WVW7BçfÇVWÇÆÖW&vTÖVçU&WVW7BçfÇVWÇÆFVÆWFTÖVçU&WVW7BçfÇVWÇÇ6–Ö–Æ$ÖVçU&WVW7BçfÇVWÇÆVFvTÖVçU&WVW7BçfÇVWÇÆf6TÖVçU&WVW7BçfÇVWÇÇfW'FW„ÖVçU&WVW7BçfÇVWÇÆö&¦V7D6öçFW‡E&WVW7BçfÇVR—&WGW&à¢6öç7B¶W”6öçFW‡CÖvWD¶W–&ö&D6öçFW‡B†R¢–b†¶W”6öçFW‡Bç&Vv–öãÓÓÒwWb×ÆæRr—&WGW&à¢–b…²wFW‡BrÂv6öçG&öÂrÂw÷WuÒæ–æ6ÇVFW2†¶W”6öçFW‡Bæfö7W2’—&WGW&à¢–b†7V&UÆ6VÖVçD–çFVçBçfÇVRbfRçF&vWCÓÓÖ†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’—°¢Rç&WfVçDFVfVÇB‚¢–b†Ræ6öFSÓÓÒtW66Rr–6æ6VÄ7V&UÆ6VÖVçB‚¢&WGW&à¢Ð¢–b†÷WG6WD÷VâçfÇVWÇÆvÆö&ÅF†—2æFö7VÖVçCòçVW'•6VÆV7F÷"‚ræ÷WG6WBÖF–Æöu¶FF×7FFSÒ&÷Vâ%Òr’—&WGW&à¢–b†FVvVæW&FTF—76öÇfT÷VâçfÇVWÇÆvÆö&ÅF†—2æFö7VÖVçCòçVW'•6VÆV7F÷"‚ræFVvVæW&FRÖF—76öÇfRÖF–Æöu¶FF×7FFSÒ&÷Vâ%Òr’—&WGW&à¢òòF†W6RVF—B6†÷'F7WG2&VÆöærFòF†Rfö7W6VBÖ–â4B6çf2Âæ÷BFòWfW'¢òò6çf2÷"F†Rv–æF÷râÇ’&Vf÷&RÖöFÂ&÷WF–ær6òæ÷F†W"&Vv–öâw2çVÖ&W ¢òò¶W—7G&ö¶W26ææ÷BÆV²–çFò7FvVBG&ç6f÷&ÒV—F†W"à¢òò6ÖW&¶W—BæBÆö6Âf–Wr&VÆöærFòF†R6ÖRfö7W6VB&Vv–öâà¢–b…²t¶W”brÂt¶W”rrÂtF–v—CrÂtF–v—C"rÂtF–v—C2rÂuF"uÒæ–æ6ÇVFW2†Ræ6öFR—ÇÀ¢õâƒó¤çV×E³Ó•×ÄçV×DFV6–ÖÇÄçV×DF—f–FR’BòçFW7B†Ræ6öFR’—°¢6öç7B6çf3Ö†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r¢–b‚6çf7ÇÆRçF&vWBÓÖ6çf7ÇÆ6çf2æ÷væW$Fö7VÖVçCòæ7F—fTVÆVÖVçBÓÖ6çf7ÇÀ¢vÆö&ÅF†—2æFö7VÖVçCòçVW'•6VÆV7F÷"‚u·&öÆSÒ&F–Æör%Õ¶FF×7FFSÒ&÷Vâ%ÒÅ·&öÆSÒ&ÆW'FF–Æör%Õ¶FF×7FFSÒ&÷Vâ%ÒÅ·&öÆSÒ&ÖVçR%Õ¶FF×7FFSÒ&÷Vâ%Òr’—&WGW&à¢Ð¢òòg&W6†Ç’Ö÷VçFVB&V¶F–Æör÷vç2¶W–&ö&B–çWBWfVâ&Vf÷&Rfö7W2Ö÷fW2à¢–b‡6‡&–æ´fGFVä÷VâçfÇVWÇÆvÆö&ÅF†—2æFö7VÖVçCòçVW'•6VÆV7F÷"‚rç6‡&–æ²ÖfGFVâÖF–Æöu¶FF×7FFSÒ&÷Vâ%Òr’—&WGW&à¢–b‡gòæ—4Æ76õ6VÆV7F–ær‚—ÇÇFööÂçfÇVSÓÓÒvÆ76òr—°¢–b†RçF&vWCÓÓÖ†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’—°¢–b†Ræ6öFSÓÓÒtW66Rr—¶Rç&WfVçDFVfVÇB‚“¶6æ6VÄÆ76õFööÂ‚—Ð¢VÇ6R–b†Ræ6öFSÓÓÒuF"r–6æ6VÄÆ76õFööÂ‚¢VÇ6RRç&WfVçDFVfVÇB‚¢Ð¢&WGW&à¢Ð¢–b‡gòæ—46—&6ÆU6VÆV7F–ær‚’—¶–b†RçF&vWBæÖF6†W2‚v6çf2r’—¶Rç&WfVçDFVfVÇB‚“·gæ6—&6ÆU6VÆV7D¶W’†R—×&WGW&çÐ¢–b‡&÷÷'F–öæÅ6W76–öâçfÇVR—°¢–b‡&÷÷'F–öæÅ6W76–öâçfÇVRç†6RÓÒt4ôÔÔ•ED”ärrbbgòæ6†V6µ&÷÷'F–öæÅf–WtwV&B‚’—¶–b†RçF&vWBæÖF6†W2‚v6çf2r’–Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒtW66Rr—¶Rç&WfVçDFVfVÇB‚“·&÷÷'F–öæÄ6öçG&öÆÆW"æ6æ6VÂ‚vW66Rr“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒuvUWwÇÆRæ6öFSÓÓÒuvTF÷vâr—¶Rç&WfVçDFVfVÇB‚“¶6†ævU&÷÷'F–öæÅ&F—W2†æW‡E&÷÷'F–öæÅ&F—W2‡&÷÷'F–öæÅ&F—W2çfÇVRÆRæ6öFSÓÓÒuvUWsó¢Ó’“·&WGW&çÐ¢–b‡&÷÷'F–öæÅ6W76–öâçfÇVRç†6SÓÓÒu$TE’rbggòæw&$¶W’†R’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒtVçFW"wÇÆRæ6öFSÓÓÒtçV×DVçFW"wÇÆRçF&vWBæÖF6†W2‚v6çf2r’–Rç&WfVçDFVfVÇB‚¢&WGW&à¢Ð¢–b†¶æ–fU66÷RçfÇVR—°¢–b†Ræ6öFSÓÓÒuF"r—·7F÷¶æ–fR‚“·&WGW&çÐ¢–b‚Ræ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’bbRç6†–gD¶W’bfRçF&vWCÓÓÖ†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’—°¢–b†Ræ6öFSÓÓÒtW66Rr—¶Rç&WfVçDFVfVÇB‚“·7F÷¶æ–fR‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒtVçFW"wÇÆRæ6öFSÓÓÒtçV×DVçFW"r—¶Rç&WfVçDFVfVÇB‚“¶–b‚Rç&WVB—gòæ6öæf—&Ô¶æ–fR‚“·&WGW&çÐ¢Ð¢&WGW&à¢Ð¢–b†&VF–ÆörçfÇVWÇÆVFvTÆVæwF„F–ÆörçfÇVWÇÆVFvTF—&V7F–öäF–ÆörçfÇVWÇÆVFvTf6T6÷VçDF–ÆörçfÇVWÇÆÖöFVÆ–ætÖVçRçfÇVWÇÆÖW6„6öçFW‡D÷VâçfÇVWÇÆF–ÖVç6–öäF–ÆörçfÇVWÇÆ—FVÔ6VçFW$F–ÆörçfÇVWÇÆ'•6–FW4F–ÆörçfÇVWÇÇWe6Ö'D÷VâçfÇVWÇÇWe&ö¦V7F–öä÷VâçfÇVWÇÇWdÆ–v‡FÖ÷VâçfÇVWÇÇWef–Wu&ö¦V7D÷VâçfÇVWÇÇWdföÆÆ÷t÷VâçfÇVWÇÇWeVçw&÷VâçfÇVWÇÇWd7&VFT÷VâçfÇVWÇÇWd7F—fFT÷VâçfÇVWÇÇWe6´÷VâçfÇVWÇÇWdfW&vT÷VâçfÇVWÇÇWe&VæÖT÷VâçfÇVWÇÇWe–ä÷VâçfÇVWÇÇWe&W6WD÷VâçfÇVWÇÆÖFW&–Ä7&VFT÷VâçfÇVWÇÆÖFW&–Ä6öÆ÷$÷VâçfÇVWÇÆÖFW&–ÄGF6„÷VâçfÇVWÇÆÖFW&–Ä7&VFT&–æD÷VâçfÇVWÇÆÖFW&–Ä&–æD÷VâçfÇVWÇÆÖFW&–Å&VÖ÷fT÷VâçfÇVWÇÆÖFW&–Å&VæÖT÷VâçfÇVWÇÆÖFW&–ÄÆ–æ´ÖöFT÷VâçfÇVR—&WGW&à¢–b†GWÆ–6FUÆ6VÖVçBçfÇVR—¶Rç&WfVçDFVfVÇB‚“¶GWÆ–6FUÆ6VÖVçD¶W’†R“·&WGW&çÐ¢–b†W‡G'VFTvW7GW&RçfÇVR—¶Rç&WfVçDFVfVÇB‚“¶W‡G'VFT¶W’†R“·&WGW&çÐ¢–b†–ç6WDvW7GW&RçfÇVR—¶Rç&WfVçDFVfVÇB‚“¶–ç6WD¶W’†R“·&WGW&çÐ¢–b‡6Æ–FUfW'FW„vW7GW&RçfÇVR—°¢Rç&WfVçDFVfVÇB‚¢–b†Ræ6öFSÓÓÒtW66Rr–6æ6VÅfW'FW…6Æ–FR‚¢–b‚†Ræ6öFSÓÓÒtVçFW"wÇÆRæ6öFSÓÓÒtçV×DVçFW"r’bbRç&WVB–Ç•6Æ–FUfW'FW‚‚¢&WGW&à¢Ð¢–b†&—6V7D÷VâçfÇVWÇÇ7F6µ—$÷VâçfÇVWÇÆæÖVD&ÆVæD÷VâçfÇVWÇÆÖW6„f÷&ÖDW‡÷'D÷VâçfÇVWÇÆvÇFdW‡÷'D÷VâçfÇVWÇÆ÷6V&6„÷VâçfÇVWÇÇf–Wu6fT÷VâçfÇVWÇÇ6Æ–FUfW'FW„÷VâçfÇVWÇÇ6W&FTF–ÆörçfÇVWÇÆ¦ö–äF–ÆörçfÇVWÇÆGWÆ–6FTF–ÆörçfÇVWÇÇ&VæÖTF–ÆörçfÇVWÇÆÇ•G&ç6f÷&ÔF–ÆörçfÇVWÇÆ÷&–v–äF–ÆörçfÇVWÇÇ6–ævÆUW6W$F–ÆörçfÇVWÇÆæ÷&ÖÇ4F–ÆörçfÇVWÇÇ7Æ—DF–ÆörçfÇVWÇÆ'&–FvTF–ÆörçfÇVWÇÆf–ÆÄF–ÆörçfÇVWÇÆw&–Df–ÆÄ÷VâçfÇVWÇÇfW'FW„&WfVÄ÷VâçfÇVWÇÆ–æF—f–GVÄW‡G'VFT÷VâçfÇVWÇÆ–æF—f–GVÄ–ç6WD÷VâçfÇVWÇÆ6†V6¶W$÷VâçfÇVWÇÇ6‡&–æ´fGFVä÷VâçfÇVWÇÇG&–æwVÆFTF–ÆörçfÇVWÇÇG&•—$F–ÆörçfÇVWÇÆ&¶T&ööÆVäF–ÆörçfÇVWÇÆ&¶TÖ—'&÷$F–ÆörçfÇVWÇÆW‡G'VFTF–ÆörçfÇVWÇÆGWÆ–6FTVÆVÖVçG4F–ÆörçfÇVWÇÇ6†FTÖVçRçfÇVWÇÇ6öÆ–D6öÆ÷$÷VâçfÇVWÇÇ7†W&T÷VâçfÇVWÇÆW‡G'VFTæ÷&ÖÇ4÷VâçfÇVWÇÇ7Æ—DæöçÆæ$÷VâçfÇVWÇÆFVÆWFTÆö÷6T÷VâçfÇVWÇÆFVvVæW&FTF—76öÇfT÷VâçfÇVWÇÇ6öÆ–F–g”f6W4÷VâçfÇVWÇÇ7–åv—&T÷VâçfÇVWÇÆ÷WG6WD÷VâçfÇVR—&WGW&à¢–b†Ræ6öFSÓÓÒtc2rbbRç6†–gD¶W’bbRæÇD¶W’bbRæ7G&Ä¶W’bbRæÖWF¶W’b`¢RçF&vWBæ6Æ÷6W7B‚v–çWBÇ6VÆV7BÇFW‡F&VÅ·&öÆSÒ&F–Æör%Òr’bf÷Vä÷W&F÷%6V&6‚‚’—°¢Rç&WfVçDFVfVÇB‚“·&WGW&à¢Ð¢–b‡fW'FW„7&V6T÷VâçfÇVWÇÆ–çFW'6V7Df6W4÷VâçfÇVWÇÆf–ÆÄ†öÆW4÷VâçfÇVWÇÇ6†'æW74ævÆT÷VâçfÇVWÇÆöfg6WDÆö÷4÷VâçfÇVWÇÇVç7V&F—f–FT÷VâçfÇVWÇÆVFvT7&V6T÷VâçfÇVWÇÆF—76öÇfUfW'F–6W4÷VâçfÇVWÇÇ7–ÖÖWG&—¦T÷VâçfÇVWÇÆÆ–Ö—FVDF—76öÇfT÷VâçfÇVWÇÇ6†'F–ÆörçfÇVWÇÆÖ—'&÷$F–ÆörçfÇVWÇÇ6æF–ÆörçfÇVWÇÆ–ç6WDF–ÆörçfÇVWÇÆ7W'6÷$F–ÆörçfÇVWÇÇvVÆDF–ÆörçfÇVWÇÆF—76öÇfTF–ÆörçfÇVWÇÆF—76öÇfTf6W4F–ÆörçfÇVWÇÆFVÆWFTF–ÆörçfÇVWÇÆ&ööÅ&Wf–WtF–ÆörçfÇVR—&WGW&à¢–b†çVÖW&–5G&ç6f÷&ÒçfÇVRbbRçF&vWBæ6Æ÷6W7B‚v–çWBÇ6VÆV7BÇFW‡F&VÅ·&öÆSÒ&ÖVçR%ÒÅ·&öÆSÒ&F–Æör%Òr’—¶–b†çVÖW&–5G&ç6f÷&Ô¶W’†R’–Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢6öç7B¶W—EãÖRçF&vWBæÖF6†W2‚v6çf2r’bfRæ7G&Ä¶W’bbRç6†–gD¶W’bbRæÇD¶W’bbRæÖWF¶W’b`¢²tçV×C"rÂtçV×CBrÂtçV×CbrÂtçV×C‚uÒæ–æ6ÇVFW2†Ræ6öFR¢6öç7B¶W—E&öÆÃÖRçF&vWBæÖF6†W2‚v6çf2r’bfRç6†–gD¶W’bbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’b`¢²tçV×CBrÂtçV×CbuÒæ–æ6ÇVFW2†Ræ6öFR¢–b†Rç&WVBbfRçF&vWBæÖF6†W2‚v6çf2r’be²t¶W•2rÂt¶W”òuÒæ–æ6ÇVFW2†Ræ6öFR’bfRæ7G&Ä¶W’bbRæÖWF¶W’bbRæÇD¶W’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†RçF&vWBæ6Æ÷6W7B‚v–çWBÇ6VÆV7BÇFW‡F&VÅ·&öÆSÒ&ÖVçR%ÒÅ·&öÆSÒ&F–Æör%Òr—ÇÆRç&WVBbb†¶W—EçÇÆ¶W—E&öÆÂ’—&WGW&à¢–b†Ræ6öFSÓÓÒt¶W”²rbbRç&WVBbbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’bbRç6†–gD¶W’b`¢RçF&vWCÓÓÖ†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’bfF—7Æ’çfÇVSÓÓÒvVF—BrbfÖW6‚çfÇVSòæ¶æ–fT&Æö6²Ó×VæFVf–æVB—°¢Rç&WfVçDFVfVÇB‚“·7F'D¶æ–fR‚“·&WGW&à¢Ð¢6öç7B³ÖRæ¶W’çFôÆ÷vW$66R‚¢6öç7BvçG4÷VãÖRçF&vWBæÖF6†W2‚v6çf2r’bf&ÆVæD÷Vä¶W’†R¢–b‡vçG4÷Vâ—°¢Rç&WfVçDFVfVÇB‚¢–b‚öæÆ–æRçfÇVWÇÆ'W7’çfÇVWÇÇ&Wf–Wv–ærçfÇVWÇÆ–ä6ÖW&çfÇVWÇÇgòæ†4w&"‚—ÇÇFööÂçfÇVSÓÓÒvÆö÷wÇÇFööÂçfÇVSÓÓÒv&÷‚r—°¢7FGW2çfÇVSÒ~Šû~XXŽ{¹>iÙþ[Ù>X˜Þi8ÞKÙÎ[›nY¹îX‹ZÙŽj>[Š~ûÈÎXhÞh™>[Èæ&ÆVæBp¢&WGW&à¢Ð¢f–ÆU–6¶W"çfÇVSòæ6Æ–6²‚¢&WGW&à¢Ð¢6öç7BæF—fTf–ÆT¶W“ÖRçF&vWBæÖF6†W2‚v6çf2r“ö&ÆVæE6fT¶W’†R“¦çVÆÀ¢–b†æF—fTf–ÆT¶W’—°¢Rç&WfVçDFVfVÇB‚¢–b‚öæÆ–æRçfÇVWÇÆ'W7’çfÇVWÇÇ&Wf–Wv–ærçfÇVWÇÆ–ä6ÖW&çfÇVWÇÇgòæ†4w&"‚—ÇÇFööÂçfÇVSÓÓÒvÆö÷wÇÇFööÂçfÇVSÓÓÒv&÷‚r—°¢7FGW2çfÇVSÒ~Šû~XXŽ{¹>iÙþ[Ù>X˜Þi8ÞKÙÎ[›nY¹îX‹ZÙŽj>[Š~ûÈÎXhÞKˆ¾‹ÛÒæ&ÆVæBp¢&WGW&à¢Ð¢–b†æF—fTf–ÆT¶W“ÓÓÒvæÖVBr–÷VäæÖVD&ÆVæB‚¢VÇ6RF÷væÆöD&ÆVæB‚¢&WGW&à¢Ð¢–b‡FööÂçfÇVSÓÓÒvÆö÷rbfRçF&vWBæÖF6†W2‚v6çf2r’—°¢òò6V6öæB7G&Âµ"—2÷væVB'’F†RW†—7F–ær7WBÂæ÷BF†R'&÷w6W"à¢–b‡&÷WFU6†÷'F7WB†RÇ²ââæ¶W”6öçFW‡BÆÖöFÃ¢vÆö÷wÒÆÆö÷÷væVD¶W—2’ç&WfVçDFVfVÇB—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢òò¶VWF†Rv†öÆRvW7GW&RÖöFÃ¢Vç&VÆFVBVF—B÷v÷&·76R6†÷'F7WG2×W7@¢òòæWfW"&WÆ6RÆ—fR7WB÷"6W6RâVç&VÆFVBæF—fRw&—FRà¢–b‚Ræ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’bbRç6†–gD¶W’—°¢–b†Ræ6öFSÓÓÒtW66Rr—¶Rç&WfVçDFVfVÇB‚“¶6æ6VÄ7WB‚“·&WGW&çÐ¢–b‡gòæÆö÷6Æ–FTçVÖ&W$¶W’†R’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒtVçFW"wÇÆRæ6öFSÓÓÒtçV×DVçFW"r—°¢Rç&WfVçDFVfVÇB‚¢–b‚gòæ6öæf—&ÔÆö÷‚’—7FGW2çfÇVSÒ~XXŽh*ÎXÎYÊŽXúþxêþXˆ~y¨NY¹¾‹ëž™Ú.‹[~Zx¾‹ëžûÈÎiÊ®XižXZ^ZÙŽj2p¢&WGW&à¢Ð¢6öç7BÖ÷VçC×µvUW£ÅvTF÷vã¢ÓÄçV×DFC£ÄçV×E7V'G&7C¢ÓÕ¶Ræ6öFUÐ¢–b†Ö÷VçBbggòæ6†ævTÆö÷7WG2†Ö÷VçB’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b‚õå³ÓEÒBòçFW7B†²’bggòæ6†ævTÆö÷7WG2„çVÖ&W"†²’ÇG'VR’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢Ð¢òòÆVfR'&÷w6W"fö7W2æB&W6W'fVB6†÷'F7WG2ÆöæRÂ'WBFöâwB'Và¢òògW'F†W"&ÆVæFW"Æ–æ²6†÷'F7WBF—7F6‚v†–ÆRF†R&–ær—27FvVBà¢&WGW&à¢Ð¢–b†Ræ6öFSÓÓÒtW66Rrbggòæ6æ6VÅG&ç6f÷&ÔG&r‚’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b‡gòæw&$¶W’†R’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒuW&–öBr—°¢–b†÷Vå—f÷E–R†R’–Rç&WfVçDFVfVÇB‚¢&WGW&à¢Ð¢–b†Ræ6öFSÓÓÒt&6·V÷FRr—°¢–b†÷Våf–Wu–R†R’–Rç&WfVçDFVfVÇB‚¢&WGW&à¢Ð¢–b†Ræ6öFSÓÓÒu76RrbfRæ7G&Ä¶W’bbRç6†–gD¶W’bbRæÇD¶W’bbRæÖWF¶W’b`¢RçF&vWBæÖF6†W2‚v6çf2r’bgFövvÆTÖ…f–Ww÷'B‚’—°¢Rç&WfVçDFVfVÇB‚“·&WGW&à¢Ð¢–b†Ræ6öFSÓÓÒt†öÖRrbbRæÇD¶W’bbRæ7G&Ä¶W’bbRæÖWF¶W’bbRç6†–gD¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bfg&ÖTÆÄÖW6†W2‚’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒtçV×DF—f–FRrbbRæÇD¶W’bbRæ7G&Ä¶W’bbRæÖWF¶W’bbRç6†–gD¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bgFövvÆTÆö6Åf–Wr‚’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒtçV×CrbbRæÇD¶W’bbRæÖWF¶W’bbRæ7G&Ä¶W’—¶Rç&WfVçDFVfVÇB‚“·FövvÆU66VæT6ÖW&‚“·&WGW&çÐ¢–b†–ä6ÖW&çfÇVRbfRæ6öFSÓÓÒtW66Rr—¶Rç&WfVçDFVfVÇB‚“¶ÆVfU66VæT6ÖW&‚“·&WGW&çÐ¢–b†–ä6ÖW&çfÇVRbb†Ræ6öFRç7F'G5v—F‚‚tçV×Br’bb²tçV×C"rÂtçV×CBrÂtçV×CbrÂtçV×C‚rÂtçV×DFV6–ÖÂuÒæ–æ6ÇVFW2†Ræ6öFR’’—&WGW&à¢–b†¶W—EçÇÆ¶W—E&öÆÂ—°¢–b‚&Wf–Wv–ærçfÇVRbb'W7’çfÇVRbgFööÂçfÇVRÓÒv&÷‚rb`¢†¶W—Eã÷gòç7FWâ†Ræ6öFR“§gòç7FW&öÆÂ†Ræ6öFR’’–Rç&WfVçDFVfVÇB‚¢&WGW&à¢Ð ¢–b†Ræ6öFSÓÓÒt¶W”"rbfRæ7G&Ä¶W’bfRç6†–gD¶W’bbRæÇD¶W’bbRæÖWF¶W’bfRçF&vWCÓÓÖ†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’bfF—7Æ’çfÇVSÓÓÒvVF—BrbfÖöFRçfÇVSÓÓÒwbr—°¢Rç&WfVçDFVfVÇB‚¢–b‚÷VåfW'FW„&WfVÂ‚’—7FGW2çfÇVS×fW'FW„&WfVÄVÆ–v–&ÆRçfÇVRç&V6öãóò~[Ù>X˜Þizk9^[ÈZx¾šnx+žX	.Šy"p¢&WGW&à¢Ð¢–b†³ÓÓÒv"rbfRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’bbRç6†–gD¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bf÷Vä–ç6WB†RçF&vWBÇG'VRÂv&WfVÅöVFvRr’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒt¶W•RrbbRæ7G&Ä¶W’bbRç6†–gD¶W’bbRæÇD¶W’bbRæÖWF¶W’—°¢–b†÷VåWeö–çFW$ÖVçR†R’–Rç&WfVçDFVfVÇB‚¢&WGW&à¢Ð¢–b†Ræ6öFSÓÓÒt¶W”RrbfRæ7G&Ä¶W’bbRç6†–gD¶W’bbRæÇD¶W’bbRæÖWF¶W’—°¢–b†÷VäVFvTÖVçR†R’–Rç&WfVçDFVfVÇB‚¢&WGW&à¢Ð¢–b†Ræ6öFSÓÓÒt¶W”brbfRæ7G&Ä¶W’bbRç6†–gD¶W’bbRæÇD¶W’bbRæÖWF¶W’—°¢–b†÷Väf6TÖVçR†R’–Rç&WfVçDFVfVÇB‚¢&WGW&à¢Ð¢–b†Ræ6öFSÓÓÒt¶W•brbfRæ7G&Ä¶W’bbRç6†–gD¶W’bbRæÇD¶W’bbRæÖWF¶W’—°¢–b†÷VåfW'FW„ÖVçR†R’–Rç&WfVçDFVfVÇB‚¢&WGW&à¢Ð¢–b†Ræ6öFSÓÓÒt¶W”rrbfRç6†–gD¶W’bbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’—°¢–b†÷Vå6–Ö–Æ$ÖVçR†R’–Rç&WfVçDFVfVÇB‚¢&WGW&à¢Ð¢–b…²t¶W•‚rÂtFVÆWFRuÒæ–æ6ÇVFW2†Ræ6öFR’bbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’bbRç6†–gD¶W’—°¢–b†÷VäFVÆWFTÖVçR†R’–Rç&WfVçDFVfVÇB‚¢&WGW&à¢Ð¢–b‚†Ræ6öFSÓÓÒtçV×DFBwÇÆRæ6öFSÓÓÒtçV×E7V'G&7Br’bfRæ7G&Ä¶W’bbRç6†–gD¶W’bbRæÇD¶W’bbRæÖWF¶W’b`¢RçF&vWBæÖF6†W2‚v6çf2r’bfF—7Æ’çfÇVSÓÓÒvVF—Br—°¢Rç&WfVçDFVfVÇB‚¢6VÆV7E&Vv–öâ†Ræ6öFSÓÓÒtçV×DFBsòtÔõ$Rs¢tÄU52r¢&WGW&à¢Ð¢–b†Ræ6öFSÓÓÒt¶W”ÂrbbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’—°¢–b‡6VÆV7D†÷fW&VDÆ–æ¶VB†R’–Rç&WfVçDFVfVÇB‚¢&WGW&à¢Ð¢–b†³ÓÓÒvÂrbfRæ7G&Ä¶W’bbRç6†–gD¶W’bbRæÇD¶W’bbRæÖWF¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bg6VÆV7DÆ–æ¶VDÖW6‚‚’—°¢Rç&WfVçDFVfVÇB‚“·&WGW&à¢Ð¢–b†³ÓÓÒv‚rbfF—7Æ’çfÇVSÓÓÒvö&¦V7BrbfRç6†–gD¶W’bbRæÇD¶W’bbRæ7G&Ä¶W’bbRæÖWF¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bf†–FUVç6VÆV7FVDö&¦V7G2‚’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†³ÓÓÒv‚rbfF—7Æ’çfÇVSÓÓÒvö&¦V7BrbfRæÇD¶W’bbRæ7G&Ä¶W’bbRæÖWF¶W’bbRç6†–gD¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bg&WfVÄ†–FFVäö&¦V7G2‚’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†³ÓÓÒv‚rbfF—7Æ’çfÇVSÓÓÒvö&¦V7BrbbRæ7G&Ä¶W’bbRæÖWF¶W’bbRæÇD¶W’bbRç6†–gD¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bf†–FU6VÆV7FVDö&¦V7G2‚’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†³ÓÓÒv‚rbbRæ7G&Ä¶W’bbRæÖWF¶W’bb†RæÇD¶W’bfRç6†–gD¶W’’bfRçF&vWBæÖF6†W2‚v6çf2r’b`¢ÖW6…f—6–&–Æ—G’†RæÇD¶W“òu$UdTÂs¦Rç6†–gD¶W“òt•4ôÄDRs¢t„”DRr’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒt¶W”RrbfRæÇD¶W’bbRæ7G&Ä¶W’bbRæÖWF¶W’bbRç6†–gD¶W’bfRçF&vWCÓÓÖ†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’bfF—7Æ’çfÇVSÓÓÒvVF—BrbfÖöFRçfÇVSÓÓÒvbr—°¢6öç7B&V7CÖRçF&vWBævWD&÷VæF–æt6Æ–VçE&V7B‚¢–b†÷VäÖW6„6öçFW‡B…·6æö–çFW#÷6æö–çFW"ç‚×&V7BæÆVgC§&V7Bçv–GF‚ó"Ç6æö–çFW#÷6æö–çFW"ç’×&V7BçF÷§&V7Bæ†V–v‡Bó%ÒÇG'VR’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢Ð¢–b‚†³ÓÓÒvâwÇÆ³ÓÓÒwBr’bbRç6†–gD¶W’bbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’b`¢FövvÆUf–Ww÷'E&Vv–öâ†³ÓÓÒvâsòw6–FV&"s¢wFööÆ&"r’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒt¶W”ârbfRç6†–gD¶W’bbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bf÷Vå&V6Æ4æ÷&ÖÇ2‚’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†³ÓÓÒvc"rbbRæ7G&Ä¶W’bbRç6†–gD¶W’bbRæÇD¶W’bbRæÖWF¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bf÷Vå&VæÖR‚’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒt¶W”BrbfRæÇD¶W’bbRæ7G&Ä¶W’bbRç6†–gD¶W’bbRæÖWF¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bf÷VäGWÆ–6FR‡G'VRÇG'VR’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†³ÓÓÒv¢rbfRæÇD¶W’bbRç6†–gD¶W’bbRæ7G&Ä¶W’bbRæÖWF¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bf÷Vä¦ö–åG&•—"‚’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†³ÓÓÒwBrbfRæ7G&Ä¶W’bbRç6†–gD¶W’bbRæÇD¶W’bbRæÖWF¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bf÷VåG&–æwVÆFTf6W2‚’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†³ÓÓÒw’rbbRç6†–gD¶W’bbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bf÷Vå7Æ—Df6W2‚’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†³ÓÓÒvBrbfRç6†–gD¶W’bbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bb†F—7Æ’çfÇVSÓÓÒvVF—Bsö÷VäGWÆ–6FTVÆVÖVçG2‡G'VR“¦÷VäGWÆ–6FR†fÇ6RÇG'VR’’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒt¶W”rbfRæ7G&Ä¶W’bbRç6†–gD¶W’bbRæÇD¶W’bbRæÖWF¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bf÷VäÇ•G&ç6f÷&Ò‚’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†³ÓÓÒv¢rbfRæ7G&Ä¶W’bbRç6†–gD¶W’bbRæÇD¶W’bbRæÖWF¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bf÷Vä¦ö–â‚’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†³ÓÓÒwrbbRç6†–gD¶W’bbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bf÷Vå6W&FR‚’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†³ÓÓÒwbrbfRç6†–gD¶W’bbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bf÷Vå6Æ–FUfW'FW‚‡G'VR’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒt¶W”Òr—°¢–b†÷VäÖW&vTÖVçR†R’–Rç&WfVçDFVfVÇB‚¢&WGW&à¢Ð¢–b†³ÓÓÒv’rbbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’bbRç6†–gD¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bf÷Vä–ç6WB†RçF&vWBÇG'VR’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒt¶W•2rbfRæÇD¶W’bbRæ7G&Ä¶W’bbRæÖWF¶W’bbRç6†–gD¶W’b`¢RçF&vWCÓÓÖ†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’bfF—7Æ’çfÇVSÓÓÒvVF—BrbfÖW6‚çfÇVSòç6‡&–æ´fGFVä&Æö6²Ó×VæFVf–æVB—°¢Rç&WfVçDFVfVÇB‚¢–b‚÷Vå6‡&–æ´fGFVâ‚’—7FGW2çfÇVS×6‡&–æ´fGFVäVÆ–v–&ÆRçfÇVRç&V6öãóò~Šû~XXŽ{¹>iÙþ[Ù>X˜Þi8ÞKÙÂp¢&WGW&à¢Ð¢–b†Rç6†–gD¶W’bf³ÓÓÒw2rbbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bf÷Vå6æ‚’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒt¶W•"rbbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’bbRç6†–gD¶W’bfF—7Æ’çfÇVSÓÓÒvö&¦V7Brb`¢RçF&vWCÓÓÖ†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’bfRçF&vWBæ÷væW$Fö7VÖVçCòæ7F—fTVÆVÖVçCÓÓÖRçF&vWB—°¢Rç&WfVçDFVfVÇB‚“·7F'Dö&¦V7Dw&"‚w&÷FFRr“·&WGW&à¢Ð¢–b†Ræ6öFSÓÓÒt¶W•2rbbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’bbRç6†–gD¶W’bfF—7Æ’çfÇVSÓÓÒvö&¦V7Brb`¢RçF&vWCÓÓÖ†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’bfRçF&vWBæ÷væW$Fö7VÖVçCòæ7F—fTVÆVÖVçCÓÓÖRçF&vWB—°¢Rç&WfVçDFVfVÇB‚“·7F'Dö&¦V7Dw&"‚w66ÆRr“·&WGW&à¢Ð¢–b‚†³ÓÓÒw"wÇÆ³ÓÓÒw2r’bbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’bbRç6†–gD¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bg7F'DçVÖW&–5G&ç6f÷&Ò†³ÓÓÒw"sòw&÷FFRs¢w66ÆRr’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒtc’rbg6†'F§W7FÖVçBçfÇVR—¶Rç&WfVçDFVfVÇB‚“·6†÷u6†'F§W7FÖVçB‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒtc’rbfÖ—'&÷$F§W7FÖVçBçfÇVR—¶Rç&WfVçDFVfVÇB‚“·6†÷tÖ—'&÷$F§W7FÖVçB‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒtc’rbg7FFRçfÇVSòæÆ7DVFvT7&V6RbbRæ7G&Ä¶W’bbRæÇD¶W’bbRç6†–gD¶W’bbRæÖWF¶W’bbRç&WVB—¶Rç&WfVçDFVfVÇB‚“¶÷VäÆ7DVFvT7&V6R‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒtc’rbg7FFRçfÇVSòæÆ7DVFvT&WfVÅvV–v‡BbbRæ7G&Ä¶W’bbRæÇD¶W’bbRç6†–gD¶W’bbRæÖWF¶W’bbRç&WVB—¶Rç&WfVçDFVfVÇB‚“¶÷VäÆ7DVFvT&WfVÅvV–v‡B‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒtc’rbg7FFRçfÇVSòæÆ7DFB—¶Rç&WfVçDFVfVÇB‚“¶6öæf–wW&TÆ7DFB‚“·&WGW&çÐ¢–b†Rç6†–gD¶W’bf³ÓÓÒvrbbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’—°¢–b†÷Våö–çFW$FB†R’–Rç&WfVçDFVfVÇB‚¢&WGW&à¢Ð¢–b†Ræ6öFSÓÓÒt¶W”òrbbRæ7G&Ä¶W’bbRæÖWF¶W’bbRç6†–gD¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bfF—7Æ’çfÇVSÓÓÒvVF—Br—°¢Rç&WfVçDFVfVÇB‚¢–b†RæÇD¶W’—¶–b‚'W7’çfÇVRbbgòæ†4w&"‚’—&÷÷'F–öæÄ6öææV7FVBçfÇVSÒ&÷÷'F–öæÄ6öææV7FVBçfÇVWÐ¢VÇ6RFövvÆU&÷÷'F–öæÂ‚¢&WGW&à¢Ð¢–b†Ræ6öFSÓÓÒt¶W”rrbbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’bbRç6†–gD¶W’bfF—7Æ’çfÇVSÓÓÒvö&¦V7Br—°¢Rç&WfVçDFVfVÇB‚“·7F'Dö&¦V7Dw&"‚“·&WGW&à¢Ð¢–b†Ræ6öFSÓÓÒt¶W”rrbbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’bbRç6†–gD¶W’bfF—7Æ’çfÇVSÓÓÒvVF—Brb`¢w&—F&ÆRçfÇVRbbÖöFVÄÆö6¶VBçfÇVRbbÖW6‚çfÇVSòæö&¦V7D†–FFVâbgFööÂçfÇVRÓÒvÆö÷rbgFööÂçfÇVRÓÒv&÷‚r—°¢–b‡7F'E&÷÷'F–öæÄw&"‚—ÇÇgòæ&Vv–äw&"‚’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢Ð¢–b†Ræ6öFSÓÓÒtçV×C’rbbRæ7G&Ä¶W’bbRç6†–gD¶W’bbRæÇD¶W’bbRæÖWF¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’—°¢–b‚–ä6ÖW&çfÇVRbb&Wf–Wv–ærçfÇVRbb'W7’çfÇVRbgFööÂçfÇVRÓÒv&÷‚rbggòç7FW÷÷6—FR‚’–Rç&WfVçDFVfVÇB‚¢&WGW&à¢Ð¢–b†Ræ6öFRç7F'G5v—F‚‚tçV×Br’bbRæÇD¶W’bbRæÖWF¶W’—°¢6öç7B&W6WC×´çV×C¦Ræ7G&Ä¶W“òv&6²s¢vg&öçBrÄçV×C3¦Ræ7G&Ä¶W“òvÆVgBs¢w6–FRrÄçV×Cs¦Ræ7G&Ä¶W“òv&÷GFöÒs¢wF÷wÐ¢–b‡&W6WE¶Ræ6öFUÒ—°¢–b†Rç6†–gD¶W’—°¢–b‚RçF&vWBæÖF6†W2‚v6çf2r’—&WGW&à¢Rç&WfVçDFVfVÇB‚¢–b‡&Wf–Wv–ærçfÇVWÇÆ–ä6ÖW&çfÇVWÇÆ'W7’çfÇVWÇÇFööÂçfÇVSÓÓÒv&÷‚wÇÇFööÂçfÇVSÓÓÒvÆö÷r—&WGW&à¢–b†F—7Æ’çfÇVRÓÒvö&¦V7BwÇÂö&¦V7E–6¶VBçfÇVWÇÂgòæÆ–vä7F—fUf–Wr‡&W6WE¶Ræ6öFUÒ’—°¢7FGW2çfÇVSÒ~[˜:Ž‹ÛNZûž›Ù™ÈŠhxšžKÙ>jŠ[ÈþKˆ¾XÙ^˜žišî˜	®{ÙjÎûÈŽizXøÞ[Nh‰nXš®Xˆ~ûÈ’s·&WGW&à¢Ð¢7FGW2çfÇVSÒ~[{.Zûž›Ùr¶æÖRçfÇVR²r[˜:Ž‹ÛB+riÊ®XižXZ^ZÙŽj2p¢&WGW&à¢Ð¢Rç&WfVçDFVfVÇB‚“·6WD6Ò‡&W6WE¶Ræ6öFUÒ“·&WGW&à¢Ð¢–b†Ræ6öFSÓÓÒtçV×CRr—¶Rç&WfVçDFVfVÇB‚“·FövvÆU&ö¦V7F–öâ‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒtçV×DFV6–ÖÂr—¶Rç&WfVçDFVfVÇB‚“¶g&ÖU6VÆV7FVDÖW6†W2‚“·&WGW&çÐ¢–b…²tçV×C"rÂtçV×CBrÂtçV×CbrÂtçV×C‚uÒæ–æ6ÇVFW2†Ræ6öFR’bbRæ7G&Ä¶W’bbRç6†–gD¶W’—¶Rç&WfVçDFVfVÇB‚“·gòç7FW÷&&—B†Ræ6öFR“·&WGW&çÐ¢Ð¢–b†Ræ6öFSÓÓÒuF"r—°¢–b†Ræ7G&Ä¶W’bbRç6†–gD¶W’bbRæÇD¶W’bbRæÖWF¶W’—°¢–b†÷VäÖöFU–R†R’–Rç&WfVçDFVfVÇB‚¢&WGW&à¢Ð¢–b‚Rç6†–gD¶W’bbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’bb'W7’çfÇVRbb&Wf–Wv–ærçfÇVRb`¢FööÂçfÇVRÓÒv&÷‚rbb†F—7Æ’çfÇVSÓÓÒvVF—BwÇÆö&¦V7E–6¶VBçfÇVR’—°¢Rç&WfVçDFVfVÇB‚“·6WDF—7Æ’†F—7Æ’çfÇVSÓÓÒvVF—Bsòvö&¦V7Bs¢vVF—Br¢Ð¢&WGW&à¢Ð¢–b†³ÓÓÒw¢rbbRæÇD¶W’bbRæ7G&Ä¶W’bbRæÖWF¶W’bbRç6†–gD¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bf÷Vå6†FTÖVçR†RçF&vWB’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†RæÇD¶W’bf³ÓÓÒw¢rbfRçF&vWBæÖF6†W2‚v6çf2r’—¶Rç&WfVçDFVfVÇB‚“·‡&’çfÇVSÒ‡&’çfÇVS·&WGW&çÐ¢–b†Ræ6öFSÓÓÒt¶W”2rbbRæ7G&Ä¶W’bbRæÖWF¶W’bbRæÇD¶W’bbRç6†–gD¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’—¶Rç&WfVçDFVfVÇB‚“¶–b‚7F'D6—&6ÆU6VÆV7B‚’—7FGW2çfÇVSÒ~X‹~˜’2K¸^iJþhÈišî˜	®{ÙjÎ8Zéî[ø>ŠxnY»îY(ÎZèÎi[NYË®išþˆÈ>Y»Bs·&WGW&çÐ¢–b†³ÓÓÒv"rbbRæ7G&Ä¶W’bbRæÖWF¶W’bbRæÇD¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’—¶Rç&WfVçDFVfVÇB‚“¶&÷…FööÂ‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒt¶W•"rbfRæ7G&Ä¶W’bbRç6†–gD¶W’bbRæÇD¶W’bbRæÖWF¶W’b`¢RçF&vWCÓÓÖ†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’bfRçF&vWBæ÷væW$Fö7VÖVçCòæ7F—fTVÆVÖVçCÓÓÖRçF&vWB—°¢òòFòæ÷B&VÆöBF†RvV"g&öÒ—G2f–Ww÷'BÂ'WBæWfW"WFòÖVçFW"VF—BÖöFRà¢Rç&WfVçDFVfVÇB‚¢–b‚V–6´7WB‚’—7FGW2çfÇVSÒ~xêþXˆ~™ÈŠhXúþXižy¨N{Én‹éjŠ[Èþ{ÙjÂp¢&WGW&à¢Ð¢–b‚†Ræ7G&Ä¶W—ÇÆRæÖWF¶W’’bf³ÓÓÒw¢r—¶Rç&WfVçDFVfVÇB‚“¶VF—B†Rç6†–gD¶W“òw&VFòs¢wVæFòr“·&WGW&çÐ¢–b†Ræ7G&Ä¶W’bbRæÇD¶W’bbRç6†–gD¶W’bbRæÖWF¶W’bfRæ6öFSÓÓÒt¶W”’rbfRçF&vWBæÖF6†W2‚v6çf2r’bb†F—7Æ’çfÇVSÓÓÒvVF—Bsö–çfW'D7W'&VçDÖW6…6VÆV7F–öâ‚“¦–çfW'D7W'&VçDö&¦V7E6VÆV7F–öâ‚’’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒt¶W”rbbRæ7G&Ä¶W’bbRæÖWF¶W’bbRç6†–gD¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bb†RæÇD¶W“öFW6VÆV7DÆÂ‚“§6VÆV7DÆÂ‚’’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒt¶W•2rbfRç6†–gD¶W’bfRæÇD¶W’bbRæ7G&Ä¶W’bbRæÖWF¶W’bbRç&WVBbfRçF&vWBæÖF6†W2‚v6çf2r’bfF—7Æ’çfÇVSÓÓÒvVF—Br—°¢Rç&WfVçDFVfVÇB‚“¶–b‚÷Vå7†W&R‚’—7FGW2çfÇVSÒ~y>[Ú.XÉn™ÈŠh˜žKŠÞZèÎi[NXúþXižX{Ž[Ú.8"s·&WGW&à¢Ð¢–b†Ræ7G&Ä¶W—ÇÆRæÖWF¶W—ÇÆRæÇD¶W’—&WGW&à¢–b…²tF–v—CrÂtF–v—C"rÂtF–v—C2uÒæ–æ6ÇVFW2†Ræ6öFR’—°¢òò×VÇF’ÖFöÖ–âöW‡æB6VÆV7F–öâ—2æ÷B–WB7W÷'FVC¢æWfW"6–ÆVçFÇ¢òòG&ç6ÆFRÖöF–f–VB7G&ö¶R–çFòF–ffW&VçB6–ævÆRÖFöÖ–â6VÆV7F–öâà¢–b‚Rç6†–gD¶W’bfF—7Æ’çfÇVSÓÓÒvVF—Brbb'W7’çfÇVRbb&Wf–Wv–ærçfÇVRbfö&¦V7E–6¶VBçfÇVRbgFööÂçfÇVRÓÒv&÷‚r—°¢Rç&WfVçDFVfVÇB‚“·6WDÖöFR†ÖöFW5´çVÖ&W"†Ræ6öFRæB‚Ó’’ÓÕ³Ò¢Ð¢&WGW&à¢Ð¢–b†Ræ6öFSÓÓÒt¶W”RrbfÖöFRçfÇVSÓÓÒwbrbfF—7Æ’çfÇVSÓÓÒvVF—BrbbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’bbRç6†–gD¶W’bbRç&WVB—°¢6öç7B6çf3Ö†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r¢–b†6çf2bfRçF&vWCÓÓÖ6çf2bf6çf2æ÷væW$Fö7VÖVçCòæ7F—fTVÆVÖVçCÓÓÖ6çf2bf÷VäW‡G'VFUfW'FW‚‚’–Rç&WfVçDFVfVÇB‚¢&WGW&à¢Ð¢–b†³ÓÓÒvRrbbRæ7G&Ä¶W’bbRæÇD¶W’bbRæÖWF¶W’bbRç6†–gD¶W’bfRçF&vWBæÖF6†W2‚v6çf2r’bf÷VäW‡G'VFR‡G'VR’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†³ÓÓÒv¢rbbRç6†–gD¶W’bbRç&WVBbfRçF&vWBæÖF6†W2‚v6çf2r’bg'Vä6öææV7EfW'FW…F‚‚’—¶Rç&WfVçDFVfVÇB‚“·&WGW&çÐ¢–b†Ræ6öFSÓÓÒt¶W”brbbRç6†–gD¶W’bfF—7Æ’çfÇVSÓÓÒvVF—Brbgw&—F&ÆRçfÇVRbbÖöFVÄÆö6¶VBçfÇVRb`¢ÖW6‚çfÇVSòæö&¦V7D†–FFVâbgFööÂçfÇVRÓÒv&÷‚rbfÖöFRçfÇVSÓÓÒwbrbg6VÂçfÇVRæÆVæwFƒãÓ"—°¢Rç&WfVçDFVfVÇB‚“·6VÆV7FVD÷‚vÖ¶Rr“·&WGW&à¢Ð¢–b†³ÓÓÒvW66Rr—¶–b‡FööÂçfÇVSÓÓÒvÆö÷r–6æ6VÄ7WB‚“¶VÇ6R–b‡FööÂçfÇVSÓÓÒv&÷‚r–6æ6VÄ&÷‚‚“¶VÇ6W·6VÂçfÇVSÕµÓ·FööÂçfÇVSÒw6VÆV7Bw×Ð§Ð¦6öç7BÖFW&–Ä7&VFT&–æD÷Vã×&Vb†fÇ6R’ÆÖFW&–Ä7&VFT&–æE6W76–öã×6†ÆÆ÷u&Vb†çVÆÂ¦6öç7BÖFW&–Ä7&VFT&–æE7FÆS×&Vb†fÇ6R’ÆÖFW&–Ä7&VFT&–æEVæF–æs×&Vb†fÇ6R¦6öç7BÖFW&–Ä7&VFT&–æDæÖS×&Vb‚rr’ÆÖFW&–Ä7&VFT&–æD†Wƒ×&Vb„DTdTÅEôÔDU$”Åô5$TDUô„U‚¦ÆWBÖFW&–Ä7&VFT&–æEG&–vvW#ÖçVÆÀ¦gVæ7F–öâÖFW&–Ä7&VFT&–æDÆ—fU7FFR‚—°¢&WGW&â¶–æfó¦ö&¦V7E–6¶VBçfÇVSöÖW6‚çfÇVSòæÖFW&–Å6Æ÷D–æfó¦çVÆÂÆ7&VFT&–æD&Æö6³¦ÖW6‚çfÇVSòæÖFW&–Å6Æ÷D7&VFT&–æD&Æö6²À¢ö&¦V7C¦æÖRçfÇVRÆWö6ƒ§fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÇ&Wf—6–öã§7FFRçfÇVSòç&Wf—6–öâÆF—7Æ“¦F—7Æ’çfÇVRÀ¢f6T6÷VçC¦ÖW6‚çfÇVSòæ6÷VçCòå³%ÒÇv÷&·76S§v÷&·76RçfÇVRÀ¢Væ&ÆVC§&÷F"çfÇVSÓÓÒvÖFW&–Ârbgw&—F&ÆRçfÇVRbbÖöFVÄÆö6¶VBçfÇVRbbÖW6‚çfÇVSòæö&¦V7D†–FFVâb`¢Æö6ÅF&vWBçfÇVRbbçVÖW&–5G&ç6f÷&ÒçfÇVRbb–ç6WD7F—fRçfÇVRbbW‡G'VFT7F—fRçfÇVRbb6Æ–FUfW'FW„7F—fRçfÇVRb`¢GWÆ–6FUÆ6VÖVçBçfÇVRbbGWÆ–6FTVÆVÖVçG47F—fRçfÇVRbb&Vv–öåVæF–ærçfÇVRbbÖW6„6öçFW‡D÷VâçfÇVRb`¢÷6V&6„÷VâçfÇVRbbvVÆDF–ÆörçfÇVRbbFVÆWFTF–ÆörçfÇVRbgVæF–ætg&ÖRçfÇVSÓÓÖçVÆÂbbgòæ†4w&"‚’b`¢ÖFW&–ÅVæF–ærçfÇVSÓÓÖçVÆÂbbÖFW&–Ä76–våVæF–ærçfÇVRbbÖFW&–Å6Æ÷Df6W5VæF–ærçfÇVRb`¢ÖFW&–ÄÖ÷fUVæF–ærçfÇVSÓÓÖçVÆÂbbÖFW&–ÄÆ–æ´ÖöFUVæF–ærçfÇVRbbÖFW&–ÄV×G”FEVæF–ærçfÇVRb`¢ÖFW&–ÄGF6„÷VâçfÇVRbbÖFW&–Ä7&VFT÷VâçfÇVRbbÖFW&–Ä&–æD÷VâçfÇVRbbÖFW&–Ä&–æEVæF–ærçfÇVRb`¢ÖFW&–Ä7&VFT&–æEVæF–ærçfÇVRbb&÷÷'F–öæÅ6W76–öâçfÇVRbb¶æ–fU66÷RçfÇVRbgFööÂçfÇVSÓÓÒw6VÆV7BrÀ¢F—6&ÆVE&V6öã¢~[Ù>X˜ÞZûž‹KˆÞkº‹k>YÊŽkK¾XªŽz›®j{Þik[»®iÙ‹JŽy¨NiÚK»n8"wÐ§Ð¦6öç7BÖFW&–Ä7&VFT&–æDVÆ–v–&ÆSÖ6ö×WFVB‚‚“ÓæÖFW&–Ä7&VFT&–æDVÆ–v–&–Æ—G’†ÖFW&–Ä7&VFT&–æDÆ—fU7FFR‚’Ç&VDÖFW&–Å6Æ÷G2’¦6öç7BÖFW&–Ä7&VFT&–æD6öçG&öÇ3Ö6ö×WFVB‚‚“Óç°¢6öç7B&Æö6³ÖÖW6‚çfÇVSòæÖFW&–Å6Æ÷D7&VFT&–æD&Æö6°¢&WGW&â&Æö6³ÓÓÖçVÆÇÇÇG—Vöb&Æö6³ÓÓÒw7G&–ærrbf&Æö6²çG&–Ò‚“öÖFW&–Ä7&VFT&–æDVÆ–v–&ÆRçfÇVS¦çVÆÀ§Ò¦gVæ7F–öâvF6„ÖFW&–Ä7&VFT&–æE66÷R‚—°¢vF6‚†ÖFW&–Ä7&VFT&–æDVÆ–v–&ÆRÆVÆ–v–&ÆSÓç°¢–b†ÖFW&–Ä7&VFT&–æD÷VâçfÇVRbb6ÖTÖFW&–Ä7&VFT&–æE66÷R†ÖFW&–Ä7&VFT&–æE6W76–öâçfÇVRÆVÆ–v–&ÆRç66÷R’¢ÖFW&–Ä7&VFT&–æE7FÆRçfÇVS×G'VP¢ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§Ð¦gVæ7F–öâ÷VäÖFW&–Ä7&VFT&–æB†vW7GW&R—°¢–b†ÖFW&–Ä7&VFT&–æD÷VâçfÇVWÇÆvÆö&ÅF†—2æFö7VÖVçCòçVW'•6VÆV7F÷"‚u·&öÆSÒ&F–Æör%Õ¶FF×7FFSÒ&÷Vâ%ÒÅ·&öÆSÒ&ÆW'FF–Æör%Õ¶FF×7FFSÒ&÷Vâ%ÒÅ·&öÆSÒ&ÖVçR%Õ¶FF×7FFSÒ&÷Vâ%Òr’—&WGW&à¢6öç7BVÆ–v–&ÆSÖÖFW&–Ä7&VFT&–æDVÆ–v–&–Æ—G’†ÖFW&–Ä7&VFT&–æDÆ—fU7FFR‚’Ç&VDÖFW&–Å6Æ÷G2¢–b‚6ÖTÖFW&–Ä7&VFT&–æE66÷R†vW7GW&Sòç66÷RÆVÆ–v–&ÆRç66÷R’—&WGW&à¢ÖFW&–Ä7&VFT&–æEG&–vvW#ÖvW7GW&RçG&–vvW ¢ÖFW&–Ä7&VFT&–æDæÖRçfÇVSÒrs¶ÖFW&–Ä7&VFT&–æD†W‚çfÇVSÔDTdTÅEôÔDU$”Åô5$TDUô„U€¢ÖFW&–Ä7&VFT&–æE6W76–öâçfÇVSÖVÆ–v–&ÆRç66÷S¶ÖFW&–Ä7&VFT&–æE7FÆRçfÇVSÖfÇ6S¶ÖFW&–Ä7&VFT&–æD÷VâçfÇVS×G'VP§Ð¦gVæ7F–öâ&WGW&äÖFW&–Ä7&VFT&–æDfö7W2†WfVçB—°¢WfVçBç&WfVçDFVfVÇB‚¢6öç7BF&vWCÖÖFW&–Ä7&VFT&–æEG&–vvW#òæ—46öææV7FVBbbÖFW&–Ä7&VFT&–æEG&–vvW"æF—6&ÆVCð¢ÖFW&–Ä7&VFT&–æEG&–vvW#¦†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r¢ÖFW&–Ä7&VFT&–æEG&–vvW#ÖçVÆÀ¢F&vWCòæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ§Ð¦7–æ2gVæ7F–öâ6öæf—&ÔÖFW&–Ä7&VFT&–æB†6GW&VB—°¢–b‚ÖFW&–Ä7&VFT&–æD÷VâçfÇVWÇÆ6GW&VBÓÖÖFW&–Ä7&VFT&–æE6W76–öâçfÇVR—&WGW&à¢6öç7BÖFW&–ÄæÖSÖÖFW&–Ä7&VFT&–æDæÖRçfÇVRÆ†WƒÖÖFW&–Ä7&VFT&–æD†W‚çfÇVP¢6öç7B&WVW7CÖÖFW&–Ä7&VFT&–æD6öÖÖæB‡·66÷S¦6GW&VBÆæÖS¦ÖFW&–ÄæÖRÆ†W‡ÒÀ¢ÖFW&–Ä7&VFT&–æDÆ—fU7FFR‚’Ç&VDÖFW&–Å6Æ÷G2ÆÖFW&–Ä7&VFT&–æE7FÆRçfÇVR¢–b‚&WVW7B—&WGW&à¢ÖFW&–Ä7&VFT&–æD÷VâçfÇVSÖfÇ6P¢ÖFW&–Ä7&VFT&–æEVæF–ærçfÇVS×G'VP¢G'—°¢–b†v—BVF—B‡&WVW7Bæ÷Ç&WVW7BæFFÇ&WVW7Bæö&¦V7B’bf6GW&VBæWö6ƒÓÓ×fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRb`¢6GW&VBæö&¦V7CÓÓÖæÖRçfÇVR—°¢–b†ÖF6†W4ÖFW&–Ä7&VFT&–æE&V6V—B‡7FFRçfÇVRÆ6GW&VBÆÖFW&–ÄæÖRÆ†W‚Ç&VDÖFW&–Å6Æ÷G2’—°¢7FGW2çfÇVSÒ~[{.ik[»¢r¶ÖFW&–ÄæÖR²r[›nZ¾XZ^iÙ‹JŽj{Ò2r¶6GW&VBæ–æFW‚²r+riÊ®i»NiKž™Ú.{J.[ÉRp¢ÖVÇ6W°¢W'"çfÇVSÒ~[{.iKnX‹ZÙŽj>Y8Þ[©NûÈÎKØnik[»®[›n{¹Zé®iÙ‹JŽY¹îhš~KˆÞKˆˆ{N8.Šû~jŽZûžkK¾XªŽj{ÞûÈÎKˆÞŠh˜xÞZHÞhùKªN8"p¢7FGW2çfÇVSÒ~z›®j{Þik[»®iÙ‹JŽ{¹>iéÎ™ÈjŽš¨Âp¢Ð¢Ð¢Öf–æÆÇ—¶ÖFW&–Ä7&VFT&–æEVæF–ærçfÇVSÖfÇ6WÐ§Ð ¦6öç7BÖFW&–Ä&–æD÷Vã×&Vb†fÇ6R’ÆÖFW&–Ä&–æE6W76–öã×6†ÆÆ÷u&Vb†çVÆÂ’ÆÖFW&–Ä&–æE7FÆS×&Vb†fÇ6R’ÆÖFW&–Ä&–æEVæF–æs×&Vb†fÇ6R¦6öç7BÖFW&–Ä&–æEVW'“×&Vb‚rr’ÆÖFW&–Ä&–æE6VÆV7FVC×&Vb†çVÆÂ’ÆÖFW&–Ä&–æD6FÆös×6†ÆÆ÷u&Vb†çVÆÂ¦6öç7BÖFW&–Ä&–æE&WVW7C×&Vbƒ’ÆÖFW&–Ä&–æDÆöF–æs×&Vb†fÇ6R’ÆÖFW&–Ä&–æDW'&÷#×&Vb†çVÆÂ¦ÆWBÖFW&–Ä&–æEF–ÖW#ÖçVÆÂÆÖFW&–Ä&–æD&÷'CÖçVÆÂÆÖFW&–Ä&–æEG&–vvW#ÖçVÆÀ¦gVæ7F–öâÖFW&–Ä&–æDÆ—fU7FFR‚—°¢&WGW&â¶–æfó¦ö&¦V7E–6¶VBçfÇVSöÖW6‚çfÇVSòæÖFW&–Å6Æ÷D–æfó¦çVÆÂÆ&–æD&Æö6³¦ÖW6‚çfÇVSòæÖFW&–Å6Æ÷D&–æD&Æö6²À¢ö&¦V7C¦æÖRçfÇVRÆWö6ƒ§fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÇ&Wf—6–öã§7FFRçfÇVSòç&Wf—6–öâÆF—7Æ“¦F—7Æ’çfÇVRÀ¢f6T6÷VçC¦ÖW6‚çfÇVSòæ6÷VçCòå³%ÒÇv÷&·76S§v÷&·76RçfÇVRÀ¢Væ&ÆVC§&÷F"çfÇVSÓÓÒvÖFW&–Ârbgw&—F&ÆRçfÇVRbbÖöFVÄÆö6¶VBçfÇVRbbÖW6‚çfÇVSòæö&¦V7D†–FFVâb`¢Æö6ÅF&vWBçfÇVRbbçVÖW&–5G&ç6f÷&ÒçfÇVRbb–ç6WD7F—fRçfÇVRbbW‡G'VFT7F—fRçfÇVRbb6Æ–FUfW'FW„7F—fRçfÇVRb`¢GWÆ–6FUÆ6VÖVçBçfÇVRbbGWÆ–6FTVÆVÖVçG47F—fRçfÇVRbb&Vv–öåVæF–ærçfÇVRbbÖW6„6öçFW‡D÷VâçfÇVRb`¢÷6V&6„÷VâçfÇVRbbvVÆDF–ÆörçfÇVRbbFVÆWFTF–ÆörçfÇVRbgVæF–ætg&ÖRçfÇVSÓÓÖçVÆÂbbgòæ†4w&"‚’b`¢ÖFW&–ÅVæF–ærçfÇVSÓÓÖçVÆÂbbÖFW&–Ä76–våVæF–ærçfÇVRbbÖFW&–Å6Æ÷Df6W5VæF–ærçfÇVRb`¢ÖFW&–ÄÖ÷fUVæF–ærçfÇVSÓÓÖçVÆÂbbÖFW&–ÄÆ–æ´ÖöFUVæF–ærçfÇVRbbÖFW&–ÄV×G”FEVæF–ærçfÇVRb`¢ÖFW&–Ä&–æEVæF–ærçfÇVRbgFööÂçfÇVSÓÓÒw6VÆV7BrÀ¢F—6&ÆVE&V6öã¢~[Ù>X˜ÞZûž‹KˆÞkº‹k>{¹Zé®[{.iÈžiÙ‹JŽy¨NiÚK»n8"wÐ§Ð¦6öç7BÖFW&–Ä&–æDVÆ–v–&ÆSÖ6ö×WFVB‚‚“ÓæÖFW&–Ä&–æDVÆ–v–&–Æ—G’†ÖFW&–Ä&–æDÆ—fU7FFR‚’Ç&VDÖFW&–Å6Æ÷G2’¦6öç7BÖFW&–Ä&–æD6öçG&öÇ3Ö6ö×WFVB‚‚“Óç°¢6öç7B&Æö6³ÖÖW6‚çfÇVSòæÖFW&–Å6Æ÷D&–æD&Æö6°¢&WGW&â&Æö6³ÓÓÖçVÆÇÇÇG—Vöb&Æö6³ÓÓÒw7G&–ærrbf&Æö6²çG&–Ò‚“öÖFW&–Ä&–æDVÆ–v–&ÆRçfÇVS¦çVÆÀ§Ò¦gVæ7F–öâ–çfÆ–FFTÖFW&–Ä&–æD6FÆör‚—°¢ÖFW&–Ä&–æE&WVW7BçfÇVR²°¢–b†ÖFW&–Ä&–æEF–ÖW"ÓÖçVÆÂ–6ÆV%F–ÖV÷WB†ÖFW&–Ä&–æEF–ÖW"¢ÖFW&–Ä&–æEF–ÖW#ÖçVÆÀ¢ÖFW&–Ä&–æD&÷'Còæ&÷'B‚“¶ÖFW&–Ä&–æD&÷'CÖçVÆÀ¢ÖFW&–Ä&–æD6FÆörçfÇVSÖçVÆÃ¶ÖFW&–Ä&–æE6VÆV7FVBçfÇVSÖçVÆÃ¶ÖFW&–Ä&–æDÆöF–ærçfÇVSÖfÇ6S¶ÖFW&–Ä&–æDW'&÷"çfÇVSÖçVÆÀ§Ð¦gVæ7F–öâÖFW&–Ä&–æE&WVW7D7W'&VçB†6GW&VB—°¢–b‚ÖFW&–Ä&–æD÷VâçfÇVWÇÆÖFW&–Ä&–æE7FÆRçfÇVR—&WGW&âçVÆÀ¢6öç7BÆ—fSÖÖFW&–Ä&–æDVÆ–v–&–Æ—G’†ÖFW&–Ä&–æDÆ—fU7FFR‚’Ç&VDÖFW&–Å6Æ÷G2’ç66÷P¢–b‚6ÖTÖFW&–Ä&–æE66÷R†ÖFW&–Ä&–æE6W76–öâçfÇVRÆÆ—fR’—&WGW&âçVÆÀ¢6öç7Bæ÷sÖÖFW&–Ä&–æE&WVW7D6öçFW‡B†Æ—fRÆÖFW&–Ä&–æE&WVW7BçfÇVRÆÖFW&–Ä&–æEVW'’çfÇVR¢–b‚æ÷wÇÆæ÷rç&WVW7BÓÖ6GW&VBç&WVW7GÇÆæ÷rçÓÖ6GW&VBçÇÆæ÷ræ–æFW‚ÓÖ6GW&VBæ–æFW‡ÇÀ¢æ÷ræö&¦V7BÓÖ6GW&VBæö&¦V7GÇÆæ÷rç&Wf—6–öâÓÖ6GW&VBç&Wf—6–öçÇÆæ÷ræWö6‚ÓÖ6GW&VBæWö6‚—&WGW&âçVÆÀ¢&WGW&âæ÷p§Ð¦gVæ7F–öâ66†VGVÆTÖFW&–Ä&–æD6FÆör†FVÆ“Óƒ—°¢–çfÆ–FFTÖFW&–Ä&–æD6FÆör‚¢–b‚ÖFW&–Ä&–æD÷VâçfÇVWÇÆÖFW&–Ä&–æE7FÆRçfÇVR—&WGW&à¢6öç7BÆ—fSÖÖFW&–Ä&–æDVÆ–v–&–Æ—G’†ÖFW&–Ä&–æDÆ—fU7FFR‚’Ç&VDÖFW&–Å6Æ÷G2’ç66÷P¢–b‚6ÖTÖFW&–Ä&–æE66÷R†ÖFW&–Ä&–æE6W76–öâçfÇVRÆÆ—fR’—&WGW&à¢6öç7B6GW&VCÖÖFW&–Ä&–æE&WVW7D6öçFW‡B†Æ—fRÆÖFW&–Ä&–æE&WVW7BçfÇVRÆÖFW&–Ä&–æEVW'’çfÇVR¢–b‚6GW&VB—&WGW&à¢ÖFW&–Ä&–æDÆöF–ærçfÇVS×G'VP¢ÖFW&–Ä&–æEF–ÖW#×6WEF–ÖV÷WB†7–æ2‚“Óç°¢ÖFW&–Ä&–æEF–ÖW#ÖçVÆÀ¢–b‚ÖFW&–Ä&–æE&WVW7D7W'&VçB†6GW&VB’—°¢–b†ÖFW&–Ä&–æE&WVW7BçfÇVSÓÓÖ6GW&VBç&WVW7B–ÖFW&–Ä&–æDÆöF–ærçfÇVSÖfÇ6P¢&WGW&à¢Ð¢6öç7B6öçG&öÆÆW#ÖæWr&÷'D6öçG&öÆÆW"‚“¶ÖFW&–Ä&–æD&÷'CÖ6öçG&öÆÆW ¢G'—°¢6öç7BÖæWrU$Å6V&6…&×2‡¶ö&¦V7C¦6GW&VBæö&¦V7BÇ&Wf—6–öã¥7G&–ær†6GW&VBç&Wf—6–öâ’Ç¦6GW&VBçÒ¢6öç7B&W7VÇCÖv—B’‚rö’öÖFW&–ÂÖÆ–'&'’Ö&–æCòr·Ç¶†VFW'3§²u‚ÔÖöFVÆW"ÕFö¶Vâs¦WF‡ÒÀ¢6–væÃ¤&÷'E6–væÂæç’…¶6öçG&öÆÆW"ç6–væÂÄ&÷'E6–væÂçF–ÖV÷WBƒS•Ò—Ò¢6öç7Bæ÷sÖÖFW&–Ä&–æE&WVW7D7W'&VçB†6GW&VB¢–b‚æ÷wÇÆ6öçG&öÆÆW"ç6–væÂæ&÷'FVB—&WGW&à¢6öç7B6†V6¶VC×&VDÖFW&–Ä&–æD6FÆör‡&W7VÇBÆ6GW&VBÆæ÷r¢ÖFW&–Ä&–æD6FÆörçfÇVSÖ6†V6¶VBæ6FÆös¶ÖFW&–Ä&–æDW'&÷"çfÇVSÖ6†V6¶VBç&V6öà¢Ö6F6‚†R—°¢–b‚ÖFW&–Ä&–æE&WVW7D7W'&VçB†6GW&VB—ÇÆ6öçG&öÆÆW"ç6–væÂæ&÷'FVB—&WGW&à¢ÖFW&–Ä&–æDW'&÷"çfÇVSÖRæÖW76vP¢–b†Ræ6öFSÓÓÓC’–ÖFW&–Ä&–æE7FÆRçfÇVS×G'VP¢Öf–æÆÇ—°¢–b†ÖFW&–Ä&–æD&÷'CÓÓÖ6öçG&öÆÆW"—¶ÖFW&–Ä&–æD&÷'CÖçVÆÃ¶ÖFW&–Ä&–æDÆöF–ærçfÇVSÖfÇ6WÐ¢Ð¢ÒÆFVÆ’§Ð§vF6‚†ÖFW&–Ä&–æDVÆ–v–&ÆRÆVÆ–v–&ÆSÓç°¢–b†ÖFW&–Ä&–æD÷VâçfÇVRbbÖFW&–Ä&–æE7FÆRçfÇVRbb6ÖTÖFW&–Ä&–æE66÷R†ÖFW&–Ä&–æE6W76–öâçfÇVRÆVÆ–v–&ÆRç66÷R’—°¢ÖFW&–Ä&–æE7FÆRçfÇVS×G'VS¶–çfÆ–FFTÖFW&–Ä&–æD6FÆör‚¢Ð§ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚†ÖFW&–Ä&–æEVW'’Â‚“Óç¶–b†ÖFW&–Ä&–æD÷VâçfÇVR—66†VGVÆTÖFW&–Ä&–æD6FÆör‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚†ÖFW&–Ä&–æD÷VâÆ÷VãÓç¶–b‚÷Vâ––çfÆ–FFTÖFW&–Ä&–æD6FÆör‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦gVæ7F–öâ÷VäÖFW&–Ä&–æB†vW7GW&R—°¢–b†ÖFW&–Ä&–æD÷VâçfÇVWÇÆvÆö&ÅF†—2æFö7VÖVçCòçVW'•6VÆV7F÷"‚u·&öÆSÒ&F–Æör%Õ¶FF×7FFSÒ&÷Vâ%ÒÅ·&öÆSÒ&ÆW'FF–Æör%Õ¶FF×7FFSÒ&÷Vâ%ÒÅ·&öÆSÒ&ÖVçR%Õ¶FF×7FFSÒ&÷Vâ%Òr’—&WGW&à¢6öç7BVÆ–v–&ÆSÖÖFW&–Ä&–æDVÆ–v–&–Æ—G’†ÖFW&–Ä&–æDÆ—fU7FFR‚’Ç&VDÖFW&–Å6Æ÷G2¢–b‚6ÖTÖFW&–Ä&–æE66÷R†vW7GW&Sòç66÷RÆVÆ–v–&ÆRç66÷R’—&WGW&à¢ÖFW&–Ä&–æEG&–vvW#ÖvW7GW&RçG&–vvW ¢ÖFW&–Ä&–æEVW'’çfÇVSÒrs¶ÖFW&–Ä&–æE6W76–öâçfÇVSÖVÆ–v–&ÆRç66÷S¶ÖFW&–Ä&–æE7FÆRçfÇVSÖfÇ6S¶ÖFW&–Ä&–æD÷VâçfÇVS×G'VP¢66†VGVÆTÖFW&–Ä&–æD6FÆörƒ§Ð¦gVæ7F–öâ&WGW&äÖFW&–Ä&–æDfö7W2†WfVçB—°¢WfVçBç&WfVçDFVfVÇB‚¢6öç7BF&vWCÖÖFW&–Ä&–æEG&–vvW#òæ—46öææV7FVBbbÖFW&–Ä&–æEG&–vvW"æF—6&ÆVCð¢ÖFW&–Ä&–æEG&–vvW#¦†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r¢ÖFW&–Ä&–æEG&–vvW#ÖçVÆÀ¢F&vWCòæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ§Ð¦7–æ2gVæ7F–öâ6öæf—&ÔÖFW&–Ä&–æB†6GW&VB—°¢–b‚ÖFW&–Ä&–æD÷VâçfÇVWÇÆÖFW&–Ä&–æDÆöF–ærçfÇVWÇÆ6GW&VBÓÖÖFW&–Ä&–æE6W76–öâçfÇVR—&WGW&à¢6öç7BÖFW&–ÄæÖSÖÖFW&–Ä&–æE6VÆV7FVBçfÇVP¢6öç7BÆ—fS×²ââæÖFW&–Ä&–æDÆ—fU7FFR‚’Æ6FÆöu&WVW7C¦ÖFW&–Ä&–æE&WVW7BçfÇVRÇVW'“¦ÖFW&–Ä&–æEVW'’çfÇVWÐ¢6öç7B&WVW7CÖÖFW&–Ä&–æD6öÖÖæB‡·66÷S¦6GW&VBÆæÖS¦ÖFW&–ÄæÖRÆ6FÆös¦ÖFW&–Ä&–æD6FÆörçfÇVWÒÀ¢Æ—fRÇ&VDÖFW&–Å6Æ÷G2ÆÖFW&–Ä&–æE7FÆRçfÇVR¢–b‚&WVW7B—&WGW&à¢ÖFW&–Ä&–æD÷VâçfÇVSÖfÇ6P¢ÖFW&–Ä&–æEVæF–ærçfÇVS×G'VP¢G'—°¢–b†v—BVF—B‡&WVW7Bæ÷Ç&WVW7BæFFÇ&WVW7Bæö&¦V7B’bf6GW&VBæWö6ƒÓÓ×fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRb`¢6GW&VBæö&¦V7CÓÓÖæÖRçfÇVR—°¢–b†ÖF6†W4ÖFW&–Ä&–æE&V6V—B‡7FFRçfÇVRÆ6GW&VBÆÖFW&–ÄæÖRÇ&VDÖFW&–Å6Æ÷G2’—°¢7FGW2çfÇVSÒ~[{.{¹Zé¢r¶ÖFW&–ÄæÖR²rX‹iÙ‹JŽj{Ò2r¶6GW&VBæ–æFW‚²r+riÊ®i»NiKž™Ú.{J.[ÉRp¢ÖVÇ6W°¢W'"çfÇVSÒ~[{.iKnX‹ZÙŽj>Y8Þ[©NûÈÎKØn{¹Zé®iÙ‹JŽY¹îhš~KˆÞKˆˆ{N8.Šû~jŽZûžkK¾XªŽj{ÞûÈÎKˆÞŠh˜xÞZHÞhùKªN8"p¢7FGW2çfÇVSÒ~iÙ‹JŽj{Þ{¹Zé®{¹>iéÎ™ÈjŽš¨Âp¢Ð¢Ð¢Öf–æÆÇ—¶ÖFW&–Ä&–æEVæF–ærçfÇVSÖfÇ6WÐ§Ð ¦6öç7B&÷÷'F–öæÄöã×&Vb†fÇ6R’Ç&÷÷'F–öæÄ6öææV7FVC×&Vb†fÇ6R’Ç&÷÷'F–öæÅ&F—W3×&Vbƒ¦gVæ7F–öâ&÷÷'F–öæÄÆ—fR‚—°¢&WGW&â¶Væ&ÆVC§w&—F&ÆRçfÇVRbbÖöFVÄÆö6¶VBçfÇVRbbÆö6ÅF&vWBçfÇVRbbçVÖW&–5G&ç6f÷&ÒçfÇVRbb–ç6WD7F—fRçfÇVRb`¢W‡G'VFT7F—fRçfÇVRbb6Æ–FUfW'FW„7F—fRçfÇVRbbGWÆ–6FTVÆVÖVçG47F—fRçfÇVRbb&Vv–öåVæF–ærçfÇVRb`¢¶æ–fU66÷RçfÇVRbgVæF–ætg&ÖRçfÇVSÓÓÖçVÆÂbbÖW6„6öçFW‡D÷VâçfÇVRbgFööÂçfÇVSÓÓÒw6VÆV7BrÀ¢&÷÷'F–öæÄÖ÷fT&Æö6³¦ÖW6‚çfÇVSòç&÷÷'F–öæÄÖ÷fT&Æö6²ÆF—7Æ“¦F—7Æ’çfÇVRÆÖöFS¦ÖöFRçfÇVRÀ¢Wö6ƒ§fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÇ&Wf—6–öã§7FFRçfÇVSòç&Wf—6–öâÆö&¦V7C¦æÖRçfÇVRÀ¢–G3¥²ââç6VÂçfÇVUÒÇfW'FW„6÷VçC¦ÖW6‚çfÇVSòçfW'F–6W3òæÆVæwF‚À¢f–Wt¶W“¥·v÷&·76RçfÇVRÆ6ÖW&çfÇVRÇ&ö¦V7F–öâçfÇVRÆÖ…f–Ww÷'BçfÇVUÒæ¦ö–â‚s¢r—Ð§Ð¦6öç7B&÷÷'F–öæÄf–Æ&–Æ—G“Ö6ö×WFVB‚‚“Óç&÷÷'F–öæÅ66÷R‡&÷÷'F–öæÄÆ—fR‚’’¦6öç7B&÷÷'F–öæÅ&V6öãÖ6ö×WFVB‚‚“ÓçG—VöbÖW6‚çfÇVSòç&÷÷'F–öæÄÖ÷fT&Æö6³ÓÓÒw7G&–ærsöÖW6‚çfÇVRç&÷÷'F–öæÄÖ÷fT&Æö6³ ¢&÷÷'F–öæÄf–Æ&–Æ—G’çfÇVSò~jùNKè²rK¸^iJþhÈXÙ^KŠ®XúþXižXéþZx¾{ÙjÎy¨Nšnx+ž˜žhºž8"s¢u6Öö÷F‚XéþyIþiØ>˜xÞš(NŠxŽûÈŽ‹ùKËÎXzKÙ^ûÈžûÈÎzîŠêNYîyK&ÆVæFW"yÉþjÚ>z{¾XªŽ8"r¦6öç7B&÷÷'F–öæÄ6öçG&öÆÆW#Ö7&VFU&÷÷'F–öæÅ6W76–öâ‡¶vWDÆ—fS§&÷÷'F–öæÄÆ—fRÀ¢&VC¦&öG“Óæ’‚rö’÷&÷÷'F–öæÂ×&Wf–WrrÇ¶ÖWF†öC¢uõ5BrÆ†VFW'3§²t6öçFVçBÕG—Rs¢vÆ–6F–öâö§6öârÂu‚ÔÖöFVÆW"ÕFö¶Vâs¦WF‡ÒÀ¢&öG“¤¥4ôâç7G&–æv–g’†&öG’’Ç6–væÃ¤&÷'E6–væÂçF–ÖV÷WBƒS—Ò’À¢öå7FFS¦¦ö#Óç°¢&÷÷'F–öæÅ6W76–öâçfÇVSÖ¦ö ¢–b‚¦ö"—·gòæ6ÆV%&÷÷'F–öæÅf–WtwV&B‚“·&WGW&çÐ¢–b†¦ö"ç†6RÓÒt4ôÔÔ•ED”ärrbbgòæ6†V6µ&÷÷'F–öæÅf–WtwV&B‚’—·&÷÷'F–öæÄ6öçG&öÆÆW"æ6æ6VÂ‚wf–Ww÷'BÖ6†ævVBr“·&WGW&çÐ¢–b†¦ö"ç†6SÓÓÒu$TE’r—°¢–b‡gòæ†5&÷÷'F–öæÄw&"‚’—gç6WE&÷÷'F–öæÅvV–v‡G2†¦ö"çvV–v‡G2Æ¦ö"ç6WGF–æw2ç&F—W2¢VÇ6R–b‚gòæ&Vv–äw&"‡·vV–v‡G3¦¦ö"çvV–v‡G2Ç&F—W3¦¦ö"ç6WGF–æw2ç&F—W7Ò’—°¢&÷÷'F–öæÄ6öçG&öÆÆW"æ6æ6VÂ‚~ŠxnXú>[{.XùŽXÉnûÈÎiÊ®[ÈZx¾jùNKè¾z{¾Xª‚r“·&WGW&à¢Ð¢7FGW2çfÇVSÒ~jùNKè²r+r6Öö÷F‚+r[{.Xùn[é~XéþyIþiØ>˜xÞûÈÎš(NŠxŽiÊ®XižXZRp¢ÖVÇ6R–b†¦ö"ç†6SÓÓÒut•D”ärr—°¢gòç6WE&÷÷'F–öæÅvV–v‡G2†çVÆÂÆ¦ö"ç6WGF–æw2ç&F—W2¢7FGW2çfÇVSÒ~Šû¾Xùb&ÆVæFW"XéþyIþjùNKè¾iØ>˜xÞ(
b+rW62Xùnkh‚p¢ÖVÇ6R–b†¦ö"ç†6SÓÓÒtU%$õ"r—°¢gòç6WE&÷÷'F–öæÅvV–v‡G2†çVÆÂÆ¦ö"ç6WGF–æw2ç&F—W2¢7FGW2çfÇVSÖ¦ö"æW'&÷"²r+rW6>Xùnkh‚p¢Ð¢ÒÀ¢öä6æ6VÃ§&V6öãÓç·gòæ6æ6VÅ&÷÷'F–öæÄw&"‚“·7FGW2çfÇVS×&V6öãÓÓÒw66÷RÖ6†ævVBsò~YË®išþh‰n˜žhºž[{.XùŽXÉnûÈÎjùNKè¾z{¾XªŽ[{.Xùnkh‚s¥²wf–Ww÷'BÖ6†ævVBrÂwf–Ww÷'B×&W6—¦RrÂv6ÖW&Ö6†ævRuÒæ–æ6ÇVFW2‡&V6öâ“ò~ŠxnXú>[{.XùŽXÉnûÈÎjùNKè¾z{¾XªŽ[{.XùnkhŽûÈÎiÊ®XižXZRs¢~jùNKè¾z{¾XªŽ[{.XùnkhŽûÈÎiÊ®XižXZRwÒÀ¢6öÖÖ—C¦7–æ2‡¶ö&¦V7BÇ&Wf—6–öâÆFFÒ“Óç°¢–b‡7FFRçfÇVSòç&Wf—6–öâÓ×&Wf—6–öçÇÆæÖRçfÇVRÓÖö&¦V7B—&WGW&âfÇ6P¢6öç7Bö³Öv—BVF—B‚w&÷÷'F–öæÅöÖ÷fRrÆFFÆö&¦V7B¢–b†ö²bg7FFRçfÇVSòç&Wf—6–öãÓÓ×&Wf—6–öâ³bfæÖRçfÇVSÓÓÖö&¦V7B—°¢6öç7BÖ÷fVD6÷VçC×7FFRçfÇVSòç&÷÷'F–öæÄÖ÷fSòæÖ÷fVD6÷Vç@¢–b‚çVÖ&W"æ—56fT–çFVvW"†Ö÷fVD6÷VçB—ÇÆÖ÷fVD6÷VçCÃÇÆÖ÷fVD6÷VçCæÖW6‚çfÇVSòçfW'F–6W3òæÆVæwF‚—°¢W'"çfÇVSÒ~[{.hê^iKnZÙŽj>Y8Þ[©NûÈÎKØnjùNKè¾z{¾XªŽY¹îhš~KˆÞKˆˆ{NûÈÎŠû~jŽZûžšžyºîûÈÎKˆÞŠh˜xÞŠù^8"p¢7FGW2çfÇVSÒ~jùNKè¾z{¾XªŽ{¹>iéÎ™ÈjŽš¨Âp¢Ð¢Ð¢&WGW&âö°¢ÒÀ§Ò§vF6‚‡&÷÷'F–öæÄf–Æ&–Æ—G’Â‚“Óç&÷÷'F–öæÄ6öçG&öÆÆW"ç7–æ2‚’Ç¶fÇW6ƒ¢w7–æ2wÒ¦gVæ7F–öâFövvÆU&÷÷'F–öæÂ‚—°¢–b‡&÷÷'F–öæÅ6W76–öâçfÇVWÇÆ'W7’çfÇVWÇÆF—7Æ’çfÇVRÓÒvVF—BwÇÇgòæ†4w&"‚’—&WGW&à¢&÷÷'F–öæÄöâçfÇVSÒ&÷÷'F–öæÄöâçfÇVP¢7FGW2çfÇVS×&÷÷'F–öæÄöâçfÇVSò~jùNKè¾z{¾XªŽ[{.Y
þyJ‚+r6Öö÷F‚+rrs¢~jùNKè¾z{¾XªŽ[{.X[>™zÒ+rišî˜	¢rp§Ð¦gVæ7F–öâ6†ævU&÷÷'F–öæÅ&F—W2†æW‡B—°¢–b‚çVÖ&W"æ—4f–æ—FR†æW‡B—ÇÆæW‡CÂãÇÆæW‡Cã—&WGW&âfÇ6P¢–b‡&÷÷'F–öæÅ6W76–öâçfÇVRbb&÷÷'F–öæÄ6öçG&öÆÆW"ç&F—W2†æW‡B’—&WGW&âfÇ6P¢&÷÷'F–öæÅ&F—W2çfÇVSÖæW‡C·&WGW&âG'VP§Ð¦gVæ7F–öâ&÷÷'F–öæÅv†VVÂ†R—°¢6öç7B7FW×&÷÷'F–öæÅv†VVÅ7FW2†R¢–b‡7FW–6†ævU&÷÷'F–öæÅ&F—W2†æW‡E&÷÷'F–öæÅ&F—W2‡&÷÷'F–öæÅ&F—W2çfÇVRÇ7FW’§Ð¦gVæ7F–öâ7F'E&÷÷'F–öæÄw&"‚—°¢–b‡&÷÷'F–öæÄöâçfÇVRbb&÷÷'F–öæÅ6W76–öâçfÇVRbb‚gòæ&Vv–å&÷÷'F–öæÅf–WtwV&B‚’’—°¢7FGW2çfÇVSÒ~[Ù>X˜ÞŠxnXú>KˆÞˆ;Þ[ÈZx¾jùNKè¾z{¾Xª‚s·&WGW&âG'VP¢Ð¢6öç7B&W7VÇC×&÷÷'F–öæÄ6öçG&öÆÆW"ç7F'B‡¶öã§&÷÷'F–öæÄöâçfÇVRÇ&F—W3§&÷÷'F–öæÅ&F—W2çfÇVRÀ¢6öææV7FVDöæÇ“§&÷÷'F–öæÄ6öææV7FVBçfÇVRÆfÆÆöfc¢u4ÔôõD‚wÒ¢–b‡&W7VÇCÓÓÒv&Æö6¶VBr—·gòæ6ÆV%&÷÷'F–öæÅf–WtwV&B‚“·7FGW2çfÇVS×&÷÷'F–öæÅ&V6öâçfÇVR²r+rXúþX[>™zÒòKÛþyJŽišî˜	¢rwÐ¢&WGW&â&W7VÇBÓÒwÆ–âp§Ð¦gVæ7F–öâ&÷÷'F–öæÄ÷WG6–FR†R—¶–b‡&÷÷'F–öæÅ6W76–öâçfÇVRbfRçF&vWBÓÖ†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’—&÷÷'F–öæÄ6öçG&öÆÆW"æ6æ6VÂ‚v÷WG6–FRr—Ð¦gVæ7F–öâ&÷÷'F–öæÄ&ÇW"‚—·&÷÷'F–öæÄ6öçG&öÆÆW"æ6æ6VÂ‚v&ÇW"r—Ð¦gVæ7F–öâ&÷÷'F–öæÅv–æF÷u&W6—¦R‚—·&÷÷'F–öæÄ6öçG&öÆÆW"æ6æ6VÂ‚wf–Ww÷'B×&W6—¦Rr—Ð ¦6öç7Bö&¦V7D6—&6ÆU&÷w3Ö6ö×WFVB‚‚“Óæö&¦V7D6—&6ÆT÷&–v–ç2‡7FFRçfÇVR’¦gVæ7F–öâ6—&6ÆU6VÆV7F–öå7FFR‚—°¢–b†F—7Æ’çfÇVSÓÓÒvö&¦V7Br—°¢–b‚öæÆ–æRçfÇVWÇÆ'W7’çfÇVWÇÇ&Wf–Wv–ærçfÇVWÇÆ–ä6ÖW&çfÇVWÇÆÆö6ÅF&vWBçfÇVWÇÆçVÖW&–5G&ç6f÷&ÒçfÇVWÇÀ¢ö&¦V7DFVÆWFT÷VâçfÇVWÇÂ²w6VÆV7BrÂv6—&6ÆRuÒæ–æ6ÇVFW2‡FööÂçfÇVR—ÇÇ6†F–ærçfÇVRÓÒu4ôÄ”BwÇÇgòæ†4w&"‚—ÇÀ¢ö&¦V7D6—&6ÆU&÷w2çfÇVR—&WGW&âçVÆÀ¢&WGW&â¶Wö6ƒ§fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÇ&Wf—6–öã§7FFRçfÇVSòç&Wf—6–öâÆö&¦V7C¦æÖRçfÇVRÆÖöFS¢vö&¦V7BrÀ¢‡&“§‡&’çfÇVRÆ7F—fS¦ö&¦V7E6VÆV7F–öâçfÇVRæ7F—fRÇv÷&·76S§v÷&·76RçfÇVRÆ÷&–v–ç3¦ö&¦V7D6—&6ÆU&÷w2çfÇVWÐ¢Ð¢–b‚w&—F&ÆRçfÇVWÇÆÖöFVÄÆö6¶VBçfÇVWÇÆF—7Æ’çfÇVRÓÒvVF—BwÇÂ²wbrÂvRrÂvbuÒæ–æ6ÇVFW2†ÖöFRçfÇVR—ÇÀ¢²w6VÆV7BrÂv6—&6ÆRuÒæ–æ6ÇVFW2‡FööÂçfÇVR—ÇÇ6†F–ærçfÇVRÓÒu4ôÄ”BwÇÆ–ä6ÖW&çfÇVWÇÇ&Wf–Wv–ærçfÇVWÇÆÆö6ÅF&vWBçfÇVWÇÀ¢çVÖW&–5G&ç6f÷&ÒçfÇVWÇÆ–ç6WD7F—fRçfÇVWÇÆW‡G'VFT7F—fRçfÇVWÇÆGWÆ–6FTVÆVÖVçG47F—fRçfÇVWÇÇ6Æ–FUfW'FW„7F—fRçfÇVWÇÀ¢&Vv–öåVæF–ærçfÇVWÇÆ¶æ–fU66÷RçfÇVWÇÇ&÷÷'F–öæÅ6W76–öâçfÇVWÇÆw&–Df–ÆÄ÷VâçfÇVWÇÇfW'FW„&WfVÄ÷VâçfÇVWÇÆ–æF—f–GVÄW‡G'VFT÷VâçfÇVWÇÆ–æF—f–GVÄ–ç6WD÷VâçfÇVWÇÆ6†V6¶W$÷VâçfÇVWÇÇ6‡&–æ´fGFVä÷VâçfÇVWÇÆ&—6V7D÷VâçfÇVWÇÇ7†W&T÷VâçfÇVWÇÆW‡G'VFTæ÷&ÖÇ4÷VâçfÇVWÇÇ7Æ—DæöçÆæ$÷VâçfÇVWÇÆFVÆWFTÆö÷6T÷VâçfÇVWÇÆFVvVæW&FTF—76öÇfT÷VâçfÇVWÇÇ6öÆ–F–g”f6W4÷VâçfÇVWÇÇ7–åv—&T÷VâçfÇVWÇÆ÷WG6WD÷VâçfÇVWÇÆÖW6„6öçFW‡D÷VâçfÇVWÇÆ÷6V&6„÷VâçfÇVWÇÀ¢ÖW6‚çfÇVSòæö&¦V7D†–FFVçÇÆÖW6‚çfÇVSòæÖöF–f–W$–æfóòæÆVæwF‡ÇÇgòæ†4w&"‚—ÇÀ¢¶ÖW6‚çfÇVSòçfW'F–6W3òæÆVæwF‚ÆÖW6‚çfÇVSòæVFvW3òæÆVæwF‚ÆÖW6‚çfÇVSòæf6W3òæÆVæwF…ÒæWfW'’†ãÓäçVÖ&W"æ—56fT–çFVvW"†â’bfãÃÓƒ—ÇÀ¢çVÖ&W"æ—56fT–çFVvW"†ÖW6‚çfÇVSòçG&“òæÆVæwF‚—ÇÆÖW6‚çfÇVRçG&’æÆVæwFƒã#—&WGW&âçVÆÀ¢&WGW&â¶Wö6ƒ§fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÇ&Wf—6–öã§7FFRçfÇVSòç&Wf—6–öâÆö&¦V7C¦æÖRçfÇVRÆÖöFS¦ÖöFRçfÇVRÇ‡&“§‡&’çfÇVWÐ§Ð¦gVæ7F–öâ6ä6—&6ÆU6VÆV7B‚—·&WGW&âFööÂçfÇVSÓÓÒw6VÆV7Brbb6—&6ÆU6VÆV7F–öå7FFR‚—Ð¢òòF†RFööÆ&"÷W&F÷"—2F—7F–æ7Bv—Eöf÷%ö–çWCÖfÇ6R7G&ö¶Râ2—0¢òò7F–ÆÂF†RW†—7F–ærÖöFÂÂv—F‚—G2÷vâ&F—W2æB6†–gBôÔÔ"7V'G&7F–öâà¦gVæ7F–öâ7F—fFU6VÆV7D6—&6ÆR‚—°¢–b‚6ä6—&6ÆU6VÆV7B‚’—&WGW&à¢6VÆV7D&÷…FööÂçfÇVSÖfÇ6S·6VÆV7DÆ76õFööÂçfÇVSÖfÇ6S·6VÆV7D6—&6ÆUFööÂçfÇVS×G'VP¢7FGW2çfÇVSÒ~hÈ{ºÞYÈŽ˜žûÉ®[zn™JîhÈžšnjþjŠ[ÈþûÈÅ6†–gBXª˜žûÈÄ7G&ÂXxþ˜žûÉ¾iÛî[È{¹>iÙþiÊÎzÉNûÈÎ[z^X[~KùÞyY’+riÊ®XižXZ^ZÙŽj2p¢†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ§Ð§vF6‚‡FööÂÇfÇVSÓç¶–b‡fÇVRÓÒw6VÆV7BrbgfÇVRÓÒv6—&6ÆRr—6VÆV7D6—&6ÆUFööÂçfÇVSÖfÇ6WÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚…¶F—7Æ’Çv÷&·76UÒÂ‚“Óç·6VÆV7D6—&6ÆUFööÂçfÇVSÖfÇ6WÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦gVæ7F–öâ6†ævT6—&6ÆUFööÅ&F—W2‡fÇVR—°¢–b‚çVÖ&W"æ—56fT–çFVvW"‡fÇVR—ÇÇfÇVSÃÇÇfÇVSä4•$4ÄUõ$D•U5ôÔ‚—&WGW&âfÇ6P¢6—&6ÆUFööÅ&F—W2çfÇVS×fÇVS·&WGW&âG'VP§Ð¦gVæ7F–öâW'6—7FVçD6—&6ÆT÷F–öç2‚—°¢&WGW&â6VÆV7D6—&6ÆUFööÂçfÇVRbf6ä6—&6ÆU6VÆV7B‚“÷·W'6—7FVçC§G'VRÇ&F—W3¦6—&6ÆUFööÅ&F—W2çfÇVRÆÖöFS§6VÆV7F–öåFööÄÖöFW2çfÇVRæ6—&6ÆWÓ¦çVÆÀ§Ð¦gVæ7F–öâ&Vv–åW'6—7FVçD6—&6ÆR†6VçFW"—°¢6öç7B÷F–öç3×W'6—7FVçD6—&6ÆT÷F–öç2‚¢–b‚÷F–öç7ÇÂg—&WGW&âfÇ6P¢FööÂçfÇVSÒv6—&6ÆRp¢–b‚gæ&Vv–ä6—&6ÆU6VÆV7B‡²ââæ÷F–öç2Æ6VçFW'Ò’—·FööÂçfÇVSÒw6VÆV7Bs·7FGW2çfÇVSÒ~[Ù>X˜Þ{ÙjÎh‰nŠxnŠy.KˆÞˆ;Þ[ÈZx¾hÈ{ºÞYÈŽ˜’s·&WGW&âfÇ6WÐ¢7FGW2çfÇVSÒ~hÈ{ºÞYÈŽ˜žûÉ®[Ù>X˜ÞzÉNX‰"+riÊ®XižXZ^ZÙŽj2p¢&WGW&âG'VP§Ð¦gVæ7F–öâ7F'D6—&6ÆU6VÆV7B‚—°¢–b‚6ä6—&6ÆU6VÆV7B‚’—&WGW&âfÇ6P¢FööÂçfÇVSÒv6—&6ÆRp¢–b‚gòæ&Vv–ä6—&6ÆU6VÆV7B‚’—·FööÂçfÇVSÒw6VÆV7Bs·7FGW2çfÇVSÒ~[Ù>X˜Þ{ÙjÎh‰nŠxnŠy.KˆÞˆ;Þ[ÈZx¾X‹~˜’2s·&WGW&âfÇ6WÐ¢7FGW2çfÇVSÒ†F—7Æ’çfÇVSÓÓÒvö&¦V7Bsò~xšžKÙ>X‹~˜’>ûÈŽXéþx+žûÈžûÉ¢s¢~X‹~˜’>ûÉ¢r’²~[zn™JîXªûÈÅ6†–gB[zn™Jîh‰nKŠÞ™JîXxþûÈÎk¹®‹Úî‹>XØ®[èNûÈÄW62þXû>™JâôVçFW.{¹>iÙò+riÊ®XižXZ^ZÙŽj2p¢&WGW&âG'VP§Ð¦gVæ7F–öâ66WD6—&6ÆU6VÆV7F–öâ‡&W7VÇB—°¢6öç7B66÷SÖ6—&6ÆU6VÆV7F–öå7FFR‚¢–b‡FööÂçfÇVRÓÒv6—&6ÆRwÇÂ66÷R—&WGW&à¢–b‡66÷RæÖöFSÓÓÒvö&¦V7Br—°¢6öç7B7W'&VçCÖö&¦V7E6VÆV7F–öâçfÇVP¢6öç7BÆÆ÷vVCÖæWr6WB…²ââç66÷Ræ÷&–v–ç2æÖ†óÓæòææÖR’Âââæ7W'&VçBç6VÆV7FVEÒ¢–b‚'&’æ—4'&’‡&W7VÇCòç6VÆV7FVB—ÇÆæWr6WB‡&W7VÇBç6VÆV7FVB’ç6—¦RÓ×&W7VÇBç6VÆV7FVBæÆVæwF‡ÇÀ¢&W7VÇBç6VÆV7FVBæWfW'’†ãÓæÆÆ÷vVBæ†2†â’’—&WGW&à¢òòæF—fR2FöW2æ÷B6†ævRF†R7F—fRö&¦V7C²æòæF—fR&6†—fRw&—FRà¢fö–BÇ”ö&¦V7E6VÆV7F–öâ‡¶7F—fS¦7W'&VçBæ7F—fRÇ6VÆV7FVC§&W7VÇBç6VÆV7FVGÒ¢7FGW2çfÇVSÒ~xšžKÙ>X‹~˜’+r[{.˜’r·&W7VÇBç6VÆV7FVBæÆVæwF‚²rKŠ®Zûž‹+riÊ®XižXZ^ZÙŽj2p¢&WGW&à¢Ð¢6öç7B6÷VçCÖÖöFRçfÇVSÓÓÒwbsöÖW6‚çfÇVRçfW'F–6W2æÆVæwFƒ¦ÖöFRçfÇVSÓÓÒvRsöÖW6‚çfÇVRæVFvW2æÆVæwFƒ¦ÖW6‚çfÇVRæf6W2æÆVæwF€¢–b‚'&’æ—4'&’‡&W7VÇCòç6VÆV7FVB—ÇÂ'&’æ—4'&’‡&W7VÇCòæ†—7F÷'’—ÇÆæWr6WB‡&W7VÇBç6VÆV7FVB’ç6—¦RÓ×&W7VÇBç6VÆV7FVBæÆVæwF‡ÇÀ¢&W7VÇBç6VÆV7FVBæWfW'’†–CÓäçVÖ&W"æ—56fT–çFVvW"†–B’bf–CãÓbf–CÆ6÷VçB’—&WGW&à¢6öç7B6VÆV7FVCÖæWr6WB‡&W7VÇBç6VÆV7FVB’Æ†—7F÷'“ÖÖW6…–6´†—7F÷'’çfÇVRæf–ÇFW"†–CÓç6VÆV7FVBæ†2†–B’¢–b††—7F÷'’æÆVæwF‚Ó×&W7VÇBæ†—7F÷'’æÆVæwF‡ÇÂ†—7F÷'’æWfW'’‚†–BÆ’“Óæ–CÓÓ×&W7VÇBæ†—7F÷'•¶•Ò’—&WGW&à¢6VÂçfÇVS×&W7VÇBç6VÆV7FVC¶ÖW6…–6´†—7F÷'’çfÇVSÖ†—7F÷'¢7FGW2çfÇVSÒ~YÈŽ˜’+r[{.˜’r·6VÂçfÇVRæÆVæwF‚²rr¶Æ&VÇ5¶ÖöFRçfÇVUÒ²r+riÊ®XižXZ^ZÙŽj2p§Ð¦gVæ7F–öâf–æ—6„6—&6ÆU6VÆV7F–öâ‡&V6öâ—°¢–b‡FööÂçfÇVSÓÓÒv6—&6ÆRr—FööÂçfÇVSÒw6VÆV7Bp¢7FGW2çfÇVSÒ‡&V6öãÓÓÒw7G&ö¶RÖVæBsò~YÈŽ˜žiÊÎzÉN[{.{¹>iÙþûÈÎ[z^X[~KùÞyY’s§&V6öãÓÓÒw66÷RÖ6†ævVBsò~ŠxnXú>8Zûž‹h‰n{Én‹éx«nh[{.XùŽXÉnûÈÎX‹~˜ž[{.{¹>iÙòs¢~X‹~˜ž[{.{¹>iÙòr’²r+rXéþ˜žXË®KùÞyY’+riÊ®XižXZ^ZÙŽj2p§Ð¦gVæ7F–öâ6—&6ÆT÷WG6–FR†R—°¢–b‡gòæ—46—&6ÆU6VÆV7F–ær‚’bfRçF&vWBÓÖ†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’—gæf–æ—6„6—&6ÆU6VÆV7B‚§Ð¦gVæ7F–öâ6—&6ÆT&ÇW"‚—·gòæf–æ—6„6—&6ÆU6VÆV7B‚—Ð§vF6‚…·7FFRÆF—7Æ’ÆÖöFRÇFööÂÇ6†F–ærÇ‡&’Æ'W7’ÆÆö6ÅF&vWBÇv÷&·76RÆö&¦V7E6VÆV7F–öâÆw&–Df–ÆÄ÷VâÇfW'FW„&WfVÄ÷VâÆ–æF—f–GVÄW‡G'VFT÷VâÆ–æF—f–GVÄ–ç6WD÷VâÆ6†V6¶W$÷VâÇ6‡&–æ´fGFVä÷VâÆ&—6V7D÷VâÇ7†W&T÷VâÆW‡G'VFTæ÷&ÖÇ4÷VâÇ7Æ—DæöçÆæ$÷VâÆFVÆWFTÆö÷6T÷VâÆFVvVæW&FTF—76öÇfT÷VâÇ6öÆ–F–g”f6W4÷VâÇ7–åv—&T÷VâÆ÷WG6WD÷VåÒÂ‚“Óç·gòæ6†V6´6—&6ÆU6VÆV7B‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ ¦öäÖ÷VçFVB†7–æ2‚“Óç°¢G'—·g×f–Ww÷'B††÷7BçfÇVRÇ·VD6†ævVBÇFövvÆUVEf–WrÆÆöE&VfW&Væ6T–ÖvS¦ÆöE6¶VE&VfW&Væ6T–ÖvRÆÖFW&–ÅFW‡GW&U66÷RÆÆöDÖFW&–ÅFW‡GW&RÆÖFW&–ÅFW‡GW&U7FGW3§fÇVSÓç¶ÖFW&–Å&Wf–WtÖW76vRçfÇVS×fÇVWÒÇ&ö¦V7F–öåf–Wt6†ævVC¢‚“Óç·Wef–Wu&ö¦V7F–öå&Wf—6–öâçfÇVR²·ÒÆ7V&UÆ6VÖVçE66÷RÆ7V&UÆ6VÖVçE&Wf–WrÆ6öÖÖ—D7V&UÆ6VÖVçBÀ¢6æ6VÄ7V&UÆ6VÖVçC¢‡66÷RÇ&V6öâ“Óç¶–b‡66÷SÓÓÖ7V&UÆ6VÖVçD–çFVçBçfÇVR–6æ6VÄ7V&UÆ6VÖVçB‡&V6öâ—ÒÇ6VÆV7C¦6†ö÷6RÆVFvU6VÆV7C¦6†ö÷6TVFvW2ÆFBÆÖ÷fS§6†–gBÆö&¦V7C¦÷Väö&¦V7BÆ7WC¦7WDBÆ6æ6VÄ7WBÆ7WD6÷VçC¦ãÓç¶Æö÷6÷VçBçfÇVSÖçÒÆw&%&Wf–Ws¢††—2ÆBÇ76RÇVæf–Æ&ÆR“Óç·7FGW2çfÇVS×Væf–Æ&ÆSò~[˜:Ž‹ÛNKˆÞXúþyJŽûÉ®Zûž‹yúž™‹^ZÙŽYÊŽXš®Xˆ~h‰nKˆÞXúþ˜b+rW62Xùnkh‚s¢~z{¾Xª‚r²††—3òrr²‡76SÓÓÒtÄô4Âsò~[˜:‚s¢~K‰nyXÂr’¶†—2çFõWW$66R‚“¢rr’²r+rr¶BæÖ‡cÓçbçFôf—†VBƒ2’’æ¦ö–â‚ròr’²r+rVçFW"zîŠêNûÈÄW62Xùnkh‚wÒÀ¢ö&¦V7Dw&%&Wf–Ws¢††—2ÆBÇfÆ–B“Óç·7FGW2çfÇVS×fÆ–Cò~xšžKÙ>z{¾Xª‚r²††—3ò~K‰nyXÂr¶†—2çFõWW$66R‚“¢~Šxn[›>™Ú"r’°¢r+rr¶BæÖ‡cÓçbçFôf—†VBƒ2’’æ¦ö–â‚ròr’²r+r‚õ’õ¢{ªniÙþûÈÎ[zn™JâòVçFW"zîŠêNûÈÄW62Xùnkh‚+riÊ®XižXZ^ZÙŽj2s ¢~z{¾XªŽ‹h^X{®ˆÈ>Y»NûÈÄW62XùnkhŽh‰n˜xÞikz{¾Xª‚wÒÀ¢ö&¦V7EFööÄÖ÷fU66÷RÀ¢ö&¦V7EFööÄÖ÷fU&Wf–Ws¢††—2ÆBÇfÆ–B“Óç·7FGW2çfÇVS×fÆ–Cò~xšžKÙ>z{¾XªŽh˜¾iøBr²††—3ò~K‰nyXÂr¶†—3¢~Šxn[›>™Ú"r’°¢r+rr¶BæÖ‡cÓçbçFôf—†VBƒ2’’æ¦ö–â‚ròr’²r+riÛî[È›Êj~zîŠêNûÈÄW62Xùnkh‚+riÊ®XižXZ^ZÙŽj2s ¢~z{¾XªŽ‹h^X{®ˆÈ>Y»NûÈÄW62XùnkhŽh‰nh¹nY¹îˆÈ>Y»NXhRwÒÀ¢ö&¦V7Dw&$6öÖÖ—C¦6öÖÖ—Dö&¦V7Dw&"À¢ö&¦V7E&÷FFU&Wf–Ws¢††—2ÆævÆRÇfÆ–B“Óç¶6öç7BF—&V7F–öãÖ†—3ò~K‰nyXÂr¶†—2çFõWW$66R‚“¢~ŠxnŠy"p¢7FGW2çfÇVS×fÆ–Cò~xšžKÙ>ix¾‹ÚÂr¶F—&V7F–öâ²r+rr¶ævÆRçFôf—†VBƒ"’²|++r‚õ’õ¢{ªniÙþûÈÎ[zn™JâòVçFW"zîŠêNûÈÄW62Xùnkh‚+riÊ®XižXZ^ZÙŽj2s ¢~xšžKÙ>ix¾‹ÚÂr¶F—&V7F–öâ²r+rz{¾XªŽ›Êj~zk¾[ÈXéþx+žh‰n‹é>XZ^Šy.[ªnûÈŽ‹ÛNhê^‹ù[›>ŠÎŠxn{«þ[›>™Ú.i{nŠû~y»Nhê^‹é>XZ^ûÈ’+riÊ®XižXZ^ZÙŽj2wÒÀ¢ö&¦V7EFööÅ&÷FFU66÷RÀ¢ö&¦V7EFööÅ&÷FFU&Wf–Ws¢††—2ÆævÆRÇfÆ–B“Óç¶6öç7BF—&V7F–öãÖ†—3ÓÓÒtRsò~ŠxnY	s¢~K‰nyXÂr¶†—0¢7FGW2çfÇVS×fÆ–Cò~xšžKÙ>ix¾‹ÚÎh˜¾iøBr¶F—&V7F–öâ²r+rr¶ævÆRçFôf—†VBƒ"’²|++riÛî[È›Êj~zîŠêNûÈÄW62Xùnkh‚+riÊ®XižXZ^ZÙŽj2s ¢~xšžKÙ>ix¾‹ÚÎh˜¾iøBr¶F—&V7F–öâ²r+r[Ù>X˜ÞŠy.[ªniziXŽûÈÎh¹nY¹îh‰bW62Xùnkh‚+riÊ®XižXZ^ZÙŽj2wÒÀ¢ö&¦V7E&÷FFT6öÖÖ—C¦6öÖÖ—Dö&¦V7E&÷FFRÀ¢ö&¦V7E&÷FFT6æ6VÆVC¢‚“Óç·7FGW2çfÇVSÒ~ix¾‹ÚÎ[{.XùnkhŽh‰nŠy.[ªnK‹®™»b+riÊ®XižXZ^ZÙŽj2wÒÀ¢ö&¦V7E66ÆU&Wf–Ws¢††—2Æf7F÷"ÇfÆ–BÇ&V6öâ“Óç°¢7FGW2çfÇVS×fÆ–Cò~xšžKÙ>{ÊžiKâr²††—3ò~K‰nyXÂr¶†—3¢~YØ~XÈr’²r+rr¶f7F÷"çFôf—†VBƒB’²rXÒ+r‚õ’õ¢{ªniÙþûÈÎ[zn™JâòVçFW"zîŠêNûÈÄW62Xùnkh‚+riÊ®XižXZ^ZÙŽj2s ¢~xšžKÙ>{ÊžiKâr²††—3ò~K‰nyXÂr¶†—3¢~YØ~XÈr’²r+rr·&V6öâ²r+riÊ®XižXZ^ZÙŽj2wÒÀ¢VF—DÆ–æV%FööÅ66÷RÇ7F'DVF—DÆ–æV%FööÂÆW‡G'VFUFööÅ66÷RÇ7F'DW‡G'VFUFööÂÆ–ç6WEFööÅ66÷RÇ7F'D–ç6WEFööÂÆ&WfVÅFööÅ66÷RÇ7F'D&WfVÅFööÂÀ¢ö&¦V7EFööÅ66ÆU66÷RÀ¢ö&¦V7EFööÅ66ÆU&Wf–Ws¢††—2Æf7F÷"ÇfÆ–B“Óç¶6öç7BF—&V7F–öãÖ†—3ÓÓÒu…•¢sò~YØ~XÈs¢~K‰nyXÂr¶†—0¢7FGW2çfÇVS×fÆ–Cò~xšžKÙ>{ÊžiKîh˜¾iøBr¶F—&V7F–öâ²r+rr¶f7F÷"çFôf—†VBƒB’²rXÒ+riÛî[È›Êj~zîŠêNûÈÄW62Xùnkh‚+riÊ®XižXZ^ZÙŽj2s ¢~xšžKÙ>{ÊžiKîh˜¾iøBr¶F—&V7F–öâ²r+rŠû~K¸îKŠÞ[ø>ZInKê~h¹nXªŽûÈÎKùÞhÈjÚ>XÞi[ûÈƒã(	3ûÈ’+riÊ®XižXZ^ZÙŽj2wÒÀ¢ö&¦V7E66ÆT6öÖÖ—C¦6öÖÖ—Dö&¦V7E66ÆRÀ¢ö&¦V7E66ÆT6æ6VÆVC¢‚“Óç·7FGW2çfÇVSÒ~{ÊžiKî[{.XùnkhŽh‰nXÞi[K‹¢+riÊ®XižXZ^ZÙŽj2wÒÀ¢Æ76õ66÷S¢‚“Óâ¶æ–fTÖöFÅ&W6VçB‚“öÆ76õ6VÆV7F–öå7FFR‚“¦çVÆÂÇW'6—7FVçDÆ76ôf–Æ&ÆRÀ¢W'6—7FVçE6VÆV7F–öäÖöFS¦VffV7F—fU6VÆV7F–öäÖöFRÇW'6—7FVçE6VÆV7F–öä6öÖ&–æS§6VÆV7F–öä6öÖ&–æTÆÆ÷vVBÀ¢Æ76õ6VÆV7F–öã¢‚“ÓæF—7Æ’çfÇVSÓÓÒvö&¦V7Bs÷·6VÆV7FVC¦ö&¦V7E6VÆV7F–öâçfÇVRç6VÆV7FVBÆ†—7F÷'“¥µ×Ó§·6VÆV7FVC§6VÂçfÇVRÆ†—7F÷'“¦ÖW6…–6´†—7F÷'’çfÇVWÒÀ¢Æ76ôÇ“¦66WDÆ76õ6VÆV7F–öâÆÆ76ôf–æ—6ƒ¦f–æ—6„Æ76õ6VÆV7F–öâÀ¢6—&6ÆU66÷S¢‚“ÓçFööÂçfÇVSÓÓÒv6—&6ÆRsö6—&6ÆU6VÆV7F–öå7FFR‚“¦çVÆÂÇW'6—7FVçD6—&6ÆT÷F–öç2Æ&Vv–åW'6—7FVçD6—&6ÆRÆ6—&6ÆUFööÅ&F—W46†ævVC¦6†ævT6—&6ÆUFööÅ&F—W2Æ6—&6ÆU6VÆV7F–öã¢‚“ÓæF—7Æ’çfÇVSÓÓÒvö&¦V7Bs÷·6VÆV7FVC¦ö&¦V7E6VÆV7F–öâçfÇVRç6VÆV7FVBÆ†—7F÷'“¥µ×Ó§·6VÆV7FVC§6VÂçfÇVRÆ†—7F÷'“¦ÖW6…–6´†—7F÷'’çfÇVWÒÀ¢6—&6ÆTÇ“¦66WD6—&6ÆU6VÆV7F–öâÆ6—&6ÆTf–æ—6ƒ¦f–æ—6„6—&6ÆU6VÆV7F–öâÆ6—&6ÆT'VFvWC¦ÖW76vSÓç·7FGW2çfÇVSÖÖW76vWÒÀ¢&÷÷'F–öæÄ7F—fS¢‚“Óâ&÷÷'F–öæÅ6W76–öâçfÇVRÀ¢&÷÷'F–öæÅ&VG“¢‚“Óç&÷÷'F–öæÅ6W76–öâçfÇVSòç†6SÓÓÒu$TE’rÀ¢&÷÷'F–öæÅv†VVÂÇ&÷÷'F–öæÄ6æ6VÃ§&V6öãÓç&÷÷'F–öæÄ6öçG&öÆÆW"æ6æ6VÂ‡&V6öçÇÂvW66Rr’À¢&÷÷'F–öæÄFVÇF¦CÓç&÷÷'F–öæÄ6öçG&öÆÆW"æÖ÷fR†B’Ç&÷÷'F–öæÄ6öÖÖ—C¢‚“Óçfö–B&÷÷'F–öæÄ6öçG&öÆÆW"æ6öæf—&Ò‚’À¢¶æ–fTfVVF&6³§FW‡CÓç·7FGW2çfÇVS×FW‡GÒÆ¶æ–fT6æ6VÆVC§7F÷¶æ–fRÆ¶æ–fT6öÖÖ—C§w&—FT¶æ–fRÆ6öçFW‡DÖVçS¦÷VäÖW6„6öçFW‡BÆö&¦V7D6öçFW‡DÖVçS¦÷Väö&¦V7D6öçFW‡BÇÆ6T7W'6÷#§Æ6T7W'6÷$g&öÕf–WrÆ6åÆ6T7W'6÷#¢‚“Óæ6åÆ6T7W'6÷"çfÇVRbb7W'6÷$F–ÆörçfÇVRbb6æF–ÆörçfÇVRbb–ç6WD7F—fRçfÇVRÆÆ–æV%ö–çFW#¢†ÇÇ6†–gB“ÓæGWÆ–6FUÆ6VÖVçBçfÇVSöGWÆ–6FUÆ6VÖVçEö–çFW"†ÇÇ6†–gB“¦W‡G'VFTvW7GW&RçfÇVSöW‡G'VFUö–çFW$WfVçB†ÇÇ6†–gB“§6Æ–FUfW'FW„vW7GW&RçfÇVS÷6Æ–FUfW'FW…ö–çFW"†Ç“¦–ç6WDvW7GW&RçfÇVSö–ç6WEö–çFW$WfVçB†Ç“¦Æ–æV%ö–çFW"†Ç’ÆÆ–æV$7F—fS¢‚“ÓâçVÖW&–5G&ç6f÷&ÒçfÇVWÇÂ–ç6WDvW7GW&RçfÇVWÇÂ6Æ–FUfW'FW„vW7GW&RçfÇVWÇÂW‡G'VFTvW7GW&RçfÇVWÇÂGWÆ–6FUÆ6VÖVçBçfÇVRÆÆ–æV%v†VVÃ¦–ç6WEv†VVÂÆw&$6æ6VÆVC¢‚“Óç·7FGW2çfÇVSÒ~z{¾XªŽ[{.XùnkhŽh‰n‹yÞzk¾K‹®™»bwÒÆ&÷ƒ¦&÷…6VÆV7F–öâÆ6æ6VÄ&÷‚Æö&¦V7D&÷…66÷RÆö&¦V7D&÷„Ç’Æ&Vv–åW'6—7FVçD&÷‚Æf–æ—6…W'6—7FVçD&÷„6Æ–6²Ç6Æ–FS§6Æ–FT7WBÆ÷&&—E7F'FVC¢‡Æ¶W“Òv—6òr“Óç¶6ÖW&çfÇVSÖ¶W“·&ö¦V7F–öâçfÇVS×ÒÆv—¦Öó¦Óç¶v—¦ÖòçfÇVSÖ×Ò—Ö6F6‚†R—¶W'"çfÇVSÒ~izk9^Y
þXª‚vV$tÂ.ûÉ¢r¶RæÖW76vWÐ¢G'—¶v—B&Vg&W6‚‚“·7FGW2çfÇVSÒt&ÆVæFW"[{.‹ùîhêRwÖ6F6‚†R—¶W'"çfÇVSÖRæÖW76vWÐ¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v¶W–F÷vârÆ¶W–&ö&B¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆö&¦V7DFVÆWFT–çFW''WB“·v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆö&¦V7DFVÆWFT–çFW''WB¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆ–ç6WD&ÇW"¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆÆö÷&ÇW"¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆ¶æ–fT&ÇW"¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆÆ76ô&ÇW"¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆÆ76ô&ÇW"¢v–æF÷ræFDWfVçDÆ—7FVæW"‚wö–çFW&F÷vârÆÆ76ô÷WG6–FRÇG'VR¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆ6—&6ÆT&ÇW"¢v–æF÷ræFDWfVçDÆ—7FVæW"‚wö–çFW&F÷vârÆ6—&6ÆT÷WG6–FRÇG'VR¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÇ&÷÷'F–öæÄ&ÇW"¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÇ&÷÷'F–öæÅv–æF÷u&W6—¦R¢v–æF÷ræFDWfVçDÆ—7FVæW"‚wö–çFW&F÷vârÇ&÷÷'F–öæÄ÷WG6–FRÇG'VR¢v–æF÷ræFDWfVçDÆ—7FVæW"‚wö–çFW&F÷vârÆ¶æ–fT÷WG6–FRÇG'VR¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆ6æ6VÅF÷öÆöw”öå&W6—¦R¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆ6Æ÷6Tw&–Df–ÆÂ¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆ6Æ÷6Tw&–Df–ÆÂ¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆ6Æ÷6UfW'FW„&WfVÂ¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆ6Æ÷6UfW'FW„&WfVÂ¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WE6‡&–æ´fGFVâ¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WE6‡&–æ´fGFVâ¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WD&—6V7B¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WD&—6V7B¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WE7†W&R¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WE7†W&R¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WDW‡G'VFTæ÷&ÖÇ2¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WDW‡G'VFTæ÷&ÖÇ2¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WE7Æ—DæöçÆæ"¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WE7Æ—DæöçÆæ"¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WDFVÆWFTÆö÷6R¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WDFVÆWFTÆö÷6R¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WDFVvVæW&FTF—76öÇfR¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WDFVvVæW&FTF—76öÇfR¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WE6öÆ–F–g”f6W2¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WE6öÆ–F–g”f6W2¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WE7–åv—&R¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WE7–åv—&R¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WD÷WG6WB¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WD÷WG6WB¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆ6Æ÷6T–æF—f–GVÄW‡G'VFR¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆ6Æ÷6T–æF—f–GVÄW‡G'VFR¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆ6Æ÷6T–æF—f–GVÄ–ç6WB¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆ6Æ÷6T–æF—f–GVÄ–ç6WB¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WD6†V6¶W%6VÆV7F–öâ¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WD6†V6¶W%6VÆV7F–öâ¢v–æF÷ræFDWfVçDÆ—7FVæW"‚wö–çFW&F÷vârÆ–ç6WD÷WFW%ö–çFW"ÇG'VR¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆF—6Ö—756æöå&W6—¦R¢F–6¶W#×6WD–çFW'fÂ†7–æ2‚“Óç°¢–b†'W7’çfÇVWÇÆFö7VÖVçBæ†–FFVâ—&WGW&à¢G'—°¢6öç7B#Öv—B’‚rö’÷fW'6–öâr¢–b‚'W7’çfÇVRbb‚öæÆ–æRçfÇVWÇÇ"ç&Wf—6–öâÓ×7FFRçfÇVSòç&Wf—6–öâ’—°¢'W7’çfÇVS×G'VP¢G'—¶v—B&Vg&W6‚‚“¶W'"çfÇVSÒrs·7FGW2çfÇVSÒ~[{.YÎjÚR&ÆVæFW"wÖf–æÆÇ—¶'W7’çfÇVSÖfÇ6WÐ¢Ð¢Ö6F6‡¶öæÆ–æRçfÇVSÖfÇ6S·7FGW2çfÇVSÒ~‹ùîhê^KŠÞijÞûÈÎzØž[è^h.ZHÒwÐ¢ÒÃ##§Ò§vF6‚…¶ÖW6‚Â‚“Óç7FFRçfÇVSòç&Wf—6–öâÇfW'FW„w&÷WFö7VÖVçDWö6‚Çv÷&·76RÆF—7Æ’ÆÖöFRÇ6†F–ærÇ‡&’ÇFööÂÀ¢&Wf–Wv–ærÆ–ä6ÖW&ÆÆö6ÅF&vWBÆ'W7’Æö&¦V7E6VÆV7F–öâÆ÷W&æEv—&UÒÂ‚“Óç°¢–b†¶æ–fU66÷RçfÇVR—7F÷¶æ–fR‚~{Én‹éˆÈ>Y»Nh‰nŠxnY»î[{.XùŽXÉnûÈÎXÙ^™Ú.Xˆ~X›.[{.XùnkhŽ8"r§ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6„ÖFW&–Ä7&VFT&–æE66÷R‚§vF6‚†w&–Df–ÆÄVÆ–v–&ÆRÇfÇVSÓç¶–b†w&–Df–ÆÄ÷VâçfÇVRbb6ÖTw&–E66÷R†w&–Df–ÆÅ6W76–öâçfÇVRÇfÇVRç66÷R’–6Æ÷6Tw&–Df–ÆÂ‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚‡fW'FW„&WfVÄVÆ–v–&ÆRÇfÇVSÓç¶–b‡fW'FW„&WfVÄ÷VâçfÇVRbb6ÖUfW'FW„&WfVÅ66÷R‡fW'FW„&WfVÅ6W76–öâçfÇVRÇfÇVRç66÷R’–6Æ÷6UfW'FW„&WfVÂ‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚‚‚“Óå·fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÆæÖRçfÇVRÇ7FFRçfÇVSòç&Wf—6–öâÇv÷&·76RçfÇVRÆF—7Æ’çfÇVRÆÖöFRçfÇVRÆÖW6‚çfÇVRÅ²ââç6VÂçfÇVUÒÇ7†W&T÷VâçfÇVRÆW‡G'VFTæ÷&ÖÇ4÷VâçfÇVRÇ7Æ—DæöçÆæ$÷VâçfÇVRÆFVÆWFTÆö÷6T÷VâçfÇVRÆFVvVæW&FTF—76öÇfT÷VâçfÇVRÇ6öÆ–F–g”f6W4÷VâçfÇVRÇ7–åv—&T÷VâçfÇVRÆ÷WG6WD÷VâçfÇVUÒÀ¢‚“Óç·fW'FW„&WfVÅ&V6V—DvVæW&F–öâ²·ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚‡6‡&–æ´fGFVäVÆ–v–&ÆRÇfÇVSÓç¶–b‡6‡&–æ´fGFVä÷VâçfÇVRbb6ÖU6‡&–æ´fGFVå66÷R‡6‡&–æ´fGFVå6W76–öâçfÇVRÇfÇVRç66÷R’–6Æ÷6U6‡&–æ´fGFVâ‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚‚‚“Óå·fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÆæÖRçfÇVRÇ7FFRçfÇVSòç&Wf—6–öâÇv÷&·76RçfÇVRÆF—7Æ’çfÇVRÆÖöFRçfÇVRÆÖW6‚çfÇVRÅ²ââç6VÂçfÇVUÒÀ¢&Wf–Wv–ærçfÇVRÆ–ä6ÖW&çfÇVRÆÆö6ÅF&vWBçfÇVRÇFööÂçfÇVRÇVæF–ætg&ÖRçfÇVRÆ–æF—f–GVÄ–ç6WD÷VâçfÇVRÆ6†V6¶W$÷VâçfÇVRÆ&—6V7D÷VâçfÇVRÇ7†W&T÷VâçfÇVRÆW‡G'VFTæ÷&ÖÇ4÷VâçfÇVRÇ7Æ—DæöçÆæ$÷VâçfÇVRÆFVÆWFTÆö÷6T÷VâçfÇVRÆFVvVæW&FTF—76öÇfT÷VâçfÇVRÇ6öÆ–F–g”f6W4÷VâçfÇVRÇ7–åv—&T÷VâçfÇVRÆ÷WG6WD÷VâçfÇVUÒÀ¢‚“Óç·6‡&–æ´fGFVå&V6V—DvVæW&F–öâ²·ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚†&—6V7DVÆ–v–&ÆRÇfÇVSÓç¶–b†&—6V7D÷VâçfÇVRbb6ÖT&—6V7E66÷R†&—6V7E6W76–öâçfÇVRÇfÇVR’–6Æ÷6T&—6V7B‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚‚‚“Óå·fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÆæÖRçfÇVRÇ7FFRçfÇVSòç&Wf—6–öâÇv÷&·76RçfÇVRÆF—7Æ’çfÇVRÆÖöFRçfÇVRÆÖW6‚çfÇVRÅ²ââç6VÂçfÇVUÒÀ¢&Wf–Wv–ærçfÇVRÆ–ä6ÖW&çfÇVRÆÆö6ÅF&vWBçfÇVRÇFööÂçfÇVRÇVæF–ætg&ÖRçfÇVRÆ–æF—f–GVÄ–ç6WD÷VâçfÇVRÆ6†V6¶W$÷VâçfÇVRÇ6‡&–æ´fGFVä÷VâçfÇVRÇ7†W&T÷VâçfÇVRÆW‡G'VFTæ÷&ÖÇ4÷VâçfÇVRÇ7Æ—DæöçÆæ$÷VâçfÇVRÆFVÆWFTÆö÷6T÷VâçfÇVRÆFVvVæW&FTF—76öÇfT÷VâçfÇVRÇ6öÆ–F–g”f6W4÷VâçfÇVRÇ7–åv—&T÷VâçfÇVRÆ÷WG6WD÷VâçfÇVUÒÀ¢‚“Óç¶&—6V7DvVæW&F–öâ²·ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚‡7†W&TVÆ–v–&ÆRÇfÇVSÓç¶–b‡7†W&T÷VâçfÇVRbb6ÖU7†W&U66÷R‡7†W&U6W76–öâçfÇVRÇfÇVR’–6Æ÷6U7†W&R‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚‚‚“Óå·fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÆæÖRçfÇVRÇ7FFRçfÇVSòç&Wf—6–öâÇv÷&·76RçfÇVRÆF—7Æ’çfÇVRÆÖöFRçfÇVRÆÖW6‚çfÇVRÅ²ââç6VÂçfÇVUÒÀ¢—f÷DÖöFRçfÇVRÆ7W'6÷%v÷&ÆBçfÇVRÇ&Wf–Wv–ærçfÇVRÆ–ä6ÖW&çfÇVRÆÆö6ÅF&vWBçfÇVRÇFööÂçfÇVRÇVæF–ætg&ÖRçfÇVRÇ&÷÷'F–öæÄöâçfÇVRÀ¢ö&¦V7E6VÆV7F–öâçfÇVRÆö&¦V7E–6¶VBçfÇVRÆÖöFVÄÆö6¶VBçfÇVRÀ¢–æF—f–GVÄ–ç6WD÷VâçfÇVRÆ6†V6¶W$÷VâçfÇVRÇ6‡&–æ´fGFVä÷VâçfÇVRÆ&—6V7D÷VâçfÇVRÆw&–Df–ÆÄ÷VâçfÇVRÇfW'FW„&WfVÄ÷VâçfÇVRÆ–æF—f–GVÄW‡G'VFT÷VâçfÇVRÆW‡G'VFTæ÷&ÖÇ4÷VâçfÇVRÇ7Æ—DæöçÆæ$÷VâçfÇVRÆFVÆWFTÆö÷6T÷VâçfÇVRÆFVvVæW&FTF—76öÇfT÷VâçfÇVRÇ6öÆ–F–g”f6W4÷VâçfÇVRÇ7–åv—&T÷VâçfÇVRÆ÷WG6WD÷VâçfÇVUÒÀ¢‚“Óç·7†W&U&V6V—DWö6‚²·ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦öåVæÖ÷VçFVB‚‚“Óç·7†W&U&V6V—DWö6‚²·Ò§vF6‚‚‚“Óå·fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÆæÖRçfÇVRÇ7FFRçfÇVSòç&Wf—6–öâÇv÷&·76RçfÇVRÆF—7Æ’çfÇVRÆÖöFRçfÇVRÆÖW6‚çfÇVRÅ²ââç6VÂçfÇVUÒÀ¢&Wf–Wv–ærçfÇVRÆ–ä6ÖW&çfÇVRÆÆö6ÅF&vWBçfÇVRÇFööÂçfÇVRÇVæF–ætg&ÖRçfÇVRÆö&¦V7E6VÆV7F–öâçfÇVRÆö&¦V7E–6¶VBçfÇVRÆÖöFVÄÆö6¶VBçfÇVRÀ¢&Vv–öåVæF–ærçfÇVRÆçVÖW&–5G&ç6f÷&ÒçfÇVRÆ–ç6WD7F—fRçfÇVRÆW‡G'VFT7F—fRçfÇVRÇ6Æ–FUfW'FW„7F—fRçfÇVRÆGWÆ–6FTVÆVÖVçG47F—fRçfÇVRÀ¢GWÆ–6FUÆ6VÖVçBçfÇVRÆ¶æ–fU66÷RçfÇVRÇ&÷÷'F–öæÅ6W76–öâçfÇVRÆÖW6„6öçFW‡D÷VâçfÇVRÆÖöFVÆ–ætÖVçRçfÇVRÆ÷6V&6„÷VâçfÇVRÀ¢w&–Df–ÆÄ÷VâçfÇVRÇfW'FW„&WfVÄ÷VâçfÇVRÆ–æF—f–GVÄW‡G'VFT÷VâçfÇVRÆ–æF—f–GVÄ–ç6WD÷VâçfÇVRÆ6†V6¶W$÷VâçfÇVRÇ6‡&–æ´fGFVä÷VâçfÇVRÀ¢&—6V7D÷VâçfÇVRÇ7†W&T÷VâçfÇVRÆW‡G'VFTæ÷&ÖÇ4÷VâçfÇVRÇ7Æ—DæöçÆæ$÷VâçfÇVRÆFVÆWFTÆö÷6T÷VâçfÇVRÆFVvVæW&FTF—76öÇfT÷VâçfÇVRÇ6öÆ–F–g”f6W4÷VâçfÇVRÇ7–åv—&T÷VâçfÇVRÆ÷WG6WD÷VâçfÇVUÒÂ‚“Óç·Ææ&—¦Tf6W5&V6V—DvVæW&F–öâ²·ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦öåVæÖ÷VçFVB‚‚“Óç·Ææ&—¦Tf6W5&V6V—DvVæW&F–öâ²·Ò§vF6‚‡7Æ—DæöçÆæ$VÆ–v–&ÆRÇfÇVSÓç¶–b‡7Æ—DæöçÆæ$÷VâçfÇVRbb6ÖU7Æ—DæöçÆæ%66÷R‡7Æ—DæöçÆæ%6W76–öâçfÇVRÇfÇVRç66÷R’–6Æ÷6U7Æ—DæöçÆæ"‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚‚‚“Óå·fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÆæÖRçfÇVRÇ7FFRçfÇVSòç&Wf—6–öâÇv÷&·76RçfÇVRÆF—7Æ’çfÇVRÆÖöFRçfÇVRÆÖW6‚çfÇVRÅ²ââç6VÂçfÇVUÒÀ¢&Wf–Wv–ærçfÇVRÆ–ä6ÖW&çfÇVRÆÆö6ÅF&vWBçfÇVRÇFööÂçfÇVRÇVæF–ætg&ÖRçfÇVRÆö&¦V7E6VÆV7F–öâçfÇVRÆö&¦V7E–6¶VBçfÇVRÆÖöFVÄÆö6¶VBçfÇVRÀ¢&Vv–öåVæF–ærçfÇVRÆçVÖW&–5G&ç6f÷&ÒçfÇVRÆ–ç6WD7F—fRçfÇVRÆW‡G'VFT7F—fRçfÇVRÇ6Æ–FUfW'FW„7F—fRçfÇVRÆGWÆ–6FTVÆVÖVçG47F—fRçfÇVRÀ¢GWÆ–6FUÆ6VÖVçBçfÇVRÆ¶æ–fU66÷RçfÇVRÇ&÷÷'F–öæÅ6W76–öâçfÇVRÆÖW6„6öçFW‡D÷VâçfÇVRÆÖöFVÆ–ætÖVçRçfÇVRÆ÷6V&6„÷VâçfÇVRÀ¢w&–Df–ÆÄ÷VâçfÇVRÇfW'FW„&WfVÄ÷VâçfÇVRÆ–æF—f–GVÄW‡G'VFT÷VâçfÇVRÆ–æF—f–GVÄ–ç6WD÷VâçfÇVRÆ6†V6¶W$÷VâçfÇVRÇ6‡&–æ´fGFVä÷VâçfÇVRÀ¢&—6V7D÷VâçfÇVRÇ7†W&T÷VâçfÇVRÆW‡G'VFTæ÷&ÖÇ4÷VâçfÇVRÆFVÆWFTÆö÷6T÷VâçfÇVRÆFVvVæW&FTF—76öÇfT÷VâçfÇVRÇ6öÆ–F–g”f6W4÷VâçfÇVRÇ7–åv—&T÷VâçfÇVRÆ÷WG6WD÷VâçfÇVUÒÀ¢‚“Óç·7Æ—DæöçÆæ%&V6V—DvVæW&F–öâ²·ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦öåVæÖ÷VçFVB‚‚“Óç·7Æ—DæöçÆæ%&V6V—DvVæW&F–öâ²·Ò §vF6‚†FVÆWFTÆö÷6TVÆ–v–&ÆRÇfÇVSÓç¶–b†FVÆWFTÆö÷6T÷VâçfÇVRbb6ÖTFVÆWFTÆö÷6U66÷R†FVÆWFTÆö÷6U6W76–öâçfÇVRÇfÇVRç66÷R’–6Æ÷6TFVÆWFTÆö÷6R‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚‚‚“Óå·fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÆæÖRçfÇVRÇ7FFRçfÇVSòç&Wf—6–öâÇv÷&·76RçfÇVRÆF—7Æ’çfÇVRÆÖöFRçfÇVRÆÖW6‚çfÇVRÅ²ââç6VÂçfÇVUÒÀ¢&Wf–Wv–ærçfÇVRÆ–ä6ÖW&çfÇVRÆÆö6ÅF&vWBçfÇVRÇFööÂçfÇVRÇVæF–ætg&ÖRçfÇVRÆö&¦V7E6VÆV7F–öâçfÇVRÆö&¦V7E–6¶VBçfÇVRÆÖöFVÄÆö6¶VBçfÇVRÀ¢&Vv–öåVæF–ærçfÇVRÆçVÖW&–5G&ç6f÷&ÒçfÇVRÆ–ç6WD7F—fRçfÇVRÆW‡G'VFT7F—fRçfÇVRÇ6Æ–FUfW'FW„7F—fRçfÇVRÆGWÆ–6FTVÆVÖVçG47F—fRçfÇVRÀ¢GWÆ–6FUÆ6VÖVçBçfÇVRÆ¶æ–fU66÷RçfÇVRÇ&÷÷'F–öæÅ6W76–öâçfÇVRÆÖW6„6öçFW‡D÷VâçfÇVRÆÖöFVÆ–ætÖVçRçfÇVRÆ÷6V&6„÷VâçfÇVRÀ¢w&–Df–ÆÄ÷VâçfÇVRÇfW'FW„&WfVÄ÷VâçfÇVRÆ–æF—f–GVÄW‡G'VFT÷VâçfÇVRÆ–æF—f–GVÄ–ç6WD÷VâçfÇVRÆ6†V6¶W$÷VâçfÇVRÇ6‡&–æ´fGFVä÷VâçfÇVRÀ¢&—6V7D÷VâçfÇVRÇ7†W&T÷VâçfÇVRÆW‡G'VFTæ÷&ÖÇ4÷VâçfÇVRÇ7Æ—DæöçÆæ$÷VâçfÇVRÆFVvVæW&FTF—76öÇfT÷VâçfÇVRÇ6öÆ–F–g”f6W4÷VâçfÇVRÇ7–åv—&T÷VâçfÇVRÆ÷WG6WD÷VâçfÇVUÒÀ¢‚“Óç¶FVÆWFTÆö÷6U&V6V—DvVæW&F–öâ²·ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦öåVæÖ÷VçFVB‚‚“Óç¶FVÆWFTÆö÷6U&V6V—DvVæW&F–öâ²·Ò§vF6‚†FVvVæW&FTF—76öÇfTVÆ–v–&ÆRÇfÇVSÓç¶–b†FVvVæW&FTF—76öÇfT÷VâçfÇVRbb6ÖTFVvVæW&FTF—76öÇfU66÷R†FVvVæW&FTF—76öÇfU6W76–öâçfÇVRÇfÇVRç66÷R’–6Æ÷6TFVvVæW&FTF—76öÇfR‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚‚‚“Óå·fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÆæÖRçfÇVRÇ7FFRçfÇVSòç&Wf—6–öâÇv÷&·76RçfÇVRÆF—7Æ’çfÇVRÆÖöFRçfÇVRÆÖW6‚çfÇVRÅ²ââç6VÂçfÇVUÒÀ¢&Wf–Wv–ærçfÇVRÆ–ä6ÖW&çfÇVRÆÆö6ÅF&vWBçfÇVRÇFööÂçfÇVRÇVæF–ætg&ÖRçfÇVRÆö&¦V7E6VÆV7F–öâçfÇVRÆö&¦V7E–6¶VBçfÇVRÆÖöFVÄÆö6¶VBçfÇVRÀ¢&Vv–öåVæF–ærçfÇVRÆçVÖW&–5G&ç6f÷&ÒçfÇVRÆ–ç6WD7F—fRçfÇVRÆW‡G'VFT7F—fRçfÇVRÇ6Æ–FUfW'FW„7F—fRçfÇVRÆGWÆ–6FTVÆVÖVçG47F—fRçfÇVRÀ¢GWÆ–6FUÆ6VÖVçBçfÇVRÆ¶æ–fU66÷RçfÇVRÇ&÷÷'F–öæÅ6W76–öâçfÇVRÆÖW6„6öçFW‡D÷VâçfÇVRÆÖöFVÆ–ætÖVçRçfÇVRÆ÷6V&6„÷VâçfÇVRÀ¢w&–Df–ÆÄ÷VâçfÇVRÇfW'FW„&WfVÄ÷VâçfÇVRÆ–æF—f–GVÄW‡G'VFT÷VâçfÇVRÆ–æF—f–GVÄ–ç6WD÷VâçfÇVRÆ6†V6¶W$÷VâçfÇVRÇ6‡&–æ´fGFVä÷VâçfÇVRÀ¢&—6V7D÷VâçfÇVRÇ7†W&T÷VâçfÇVRÆW‡G'VFTæ÷&ÖÇ4÷VâçfÇVRÇ7Æ—DæöçÆæ$÷VâçfÇVRÆFVÆWFTÆö÷6T÷VâçfÇVRÇ6öÆ–F–g”f6W4÷VâçfÇVRÇ7–åv—&T÷VâçfÇVRÆ÷WG6WD÷VâçfÇVUÒÀ¢‚“Óç¶FVvVæW&FTF—76öÇfU&V6V—DvVæW&F–öâ²·ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦öåVæÖ÷VçFVB‚‚“Óç¶FVvVæW&FTF—76öÇfU&V6V—DvVæW&F–öâ²·Ò§vF6‚‡6öÆ–F–g”f6W4VÆ–v–&ÆRÇfÇVSÓç¶–b‡6öÆ–F–g”f6W4÷VâçfÇVRbb6ÖU6öÆ–F–g”f6W566÷R‡6öÆ–F–g”f6W56W76–öâçfÇVRÇfÇVRç66÷R’–6Æ÷6U6öÆ–F–g”f6W2‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚‚‚“Óå·fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÆæÖRçfÇVRÇ7FFRçfÇVSòç&Wf—6–öâÇv÷&·76RçfÇVRÆF—7Æ’çfÇVRÆÖöFRçfÇVRÆÖW6‚çfÇVRÅ²ââç6VÂçfÇVUÒÀ¢&Wf–Wv–ærçfÇVRÆ–ä6ÖW&çfÇVRÆÆö6ÅF&vWBçfÇVRÇFööÂçfÇVRÇVæF–ætg&ÖRçfÇVRÆö&¦V7E6VÆV7F–öâçfÇVRÆö&¦V7E–6¶VBçfÇVRÆÖöFVÄÆö6¶VBçfÇVRÀ¢&Vv–öåVæF–ærçfÇVRÆçVÖW&–5G&ç6f÷&ÒçfÇVRÆ–ç6WD7F—fRçfÇVRÆW‡G'VFT7F—fRçfÇVRÇ6Æ–FUfW'FW„7F—fRçfÇVRÆGWÆ–6FTVÆVÖVçG47F—fRçfÇVRÀ¢GWÆ–6FUÆ6VÖVçBçfÇVRÆ¶æ–fU66÷RçfÇVRÇ&÷÷'F–öæÅ6W76–öâçfÇVRÆÖW6„6öçFW‡D÷VâçfÇVRÆÖöFVÆ–ætÖVçRçfÇVRÆ÷6V&6„÷VâçfÇVRÀ¢w&–Df–ÆÄ÷VâçfÇVRÇfW'FW„&WfVÄ÷VâçfÇVRÆ–æF—f–GVÄW‡G'VFT÷VâçfÇVRÆ–æF—f–GVÄ–ç6WD÷VâçfÇVRÆ6†V6¶W$÷VâçfÇVRÇ6‡&–æ´fGFVä÷VâçfÇVRÀ¢&—6V7D÷VâçfÇVRÇ7†W&T÷VâçfÇVRÆW‡G'VFTæ÷&ÖÇ4÷VâçfÇVRÇ7Æ—DæöçÆæ$÷VâçfÇVRÆFVÆWFTÆö÷6T÷VâçfÇVRÆFVvVæW&FTF—76öÇfT÷VâçfÇVRÇ7–åv—&T÷VâçfÇVRÆ÷WG6WD÷VâçfÇVUÒÀ¢‚“Óç·6öÆ–F–g”f6W4Wö6‚²·ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦öåVæÖ÷VçFVB‚‚“Óç·6öÆ–F–g”f6W4Wö6‚²·Ò§vF6‚†÷WG6WDVÆ–v–&ÆRÇfÇVSÓç¶–b†÷WG6WD÷VâçfÇVRbb6ÖT÷WG6WE66÷R†÷WG6WE6W76–öâçfÇVRÇfÇVR’–6Æ÷6T÷WG6WB‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚‚‚“Óå·fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÆæÖRçfÇVRÇ7FFRçfÇVSòç&Wf—6–öâÇv÷&·76RçfÇVRÆF—7Æ’çfÇVRÆÖöFRçfÇVRÆÖW6‚çfÇVRÅ²ââç6VÂçfÇVUÒÀ¢&Wf–Wv–ærçfÇVRÆ–ä6ÖW&çfÇVRÆÆö6ÅF&vWBçfÇVRÇFööÂçfÇVRÇVæF–ætg&ÖRçfÇVRÆö&¦V7E6VÆV7F–öâçfÇVRÆö&¦V7E–6¶VBçfÇVRÆÖöFVÄÆö6¶VBçfÇVRÀ¢&Vv–öåVæF–ærçfÇVRÆçVÖW&–5G&ç6f÷&ÒçfÇVRÆ–ç6WD7F—fRçfÇVRÆW‡G'VFT7F—fRçfÇVRÇ6Æ–FUfW'FW„7F—fRçfÇVRÆGWÆ–6FTVÆVÖVçG47F—fRçfÇVRÀ¢GWÆ–6FUÆ6VÖVçBçfÇVRÆ¶æ–fU66÷RçfÇVRÇ&÷÷'F–öæÅ6W76–öâçfÇVRÆÖW6„6öçFW‡D÷VâçfÇVRÆÖöFVÆ–ætÖVçRçfÇVRÆ÷6V&6„÷VâçfÇVRÀ¢w&–Df–ÆÄ÷VâçfÇVRÇfW'FW„&WfVÄ÷VâçfÇVRÆ–æF—f–GVÄW‡G'VFT÷VâçfÇVRÆ–æF—f–GVÄ–ç6WD÷VâçfÇVRÆ6†V6¶W$÷VâçfÇVRÇ6‡&–æ´fGFVä÷VâçfÇVRÀ¢&—6V7D÷VâçfÇVRÇ7†W&T÷VâçfÇVRÆW‡G'VFTæ÷&ÖÇ4÷VâçfÇVRÇ7Æ—DæöçÆæ$÷VâçfÇVRÆFVÆWFTÆö÷6T÷VâçfÇVRÆFVvVæW&FTF—76öÇfT÷VâçfÇVRÀ¢6öÆ–F–g”f6W4÷VâçfÇVRÇ7–åv—&T÷VâçfÇVUÒÀ¢‚“Óç¶÷WG6WDvVæW&F–öâ²·ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦öåVæÖ÷VçFVB‚‚“Óç¶÷WG6WDvVæW&F–öâ²·Ò§vF6‚†–æF—f–GVÄW‡G'VFTVÆ–v–&ÆRÇfÇVSÓç¶–b†–æF—f–GVÄW‡G'VFT÷VâçfÇVRbb6ÖT–æF—f–GVÄW‡G'VFU66÷R†–æF—f–GVÄW‡G'VFU6W76–öâçfÇVRÇfÇVRç66÷R’–6Æ÷6T–æF—f–GVÄW‡G'VFR‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚†6†V6¶W$VÆ–v–&ÆRÇfÇVSÓç¶–b†6†V6¶W$÷VâçfÇVRbb6ÖT6†V6¶W%66÷R†6†V6¶W%6W76–öâçfÇVRÇfÇVRç66÷R’–6Æ÷6T6†V6¶W%6VÆV7F–öâ‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚…·6VÂÆÖW6…–6´†—7F÷'’ÆÖöFRÆF—7Æ’ÇFööÂÆæÖRÇv÷&·76RÇ&Wf–Wv–ærÆ–ä6ÖW&ÆÆö6ÅF&vWBÆ'W7’ÆöæÆ–æRÇVæF–ætg&ÖRÀ¢ÖW6„6öçFW‡D÷VâÆÖöFVÆ–ætÖVçRÆ÷6V&6„÷VâÇfW'FW„w&÷WFö7VÖVçDWö6‚ÆÖW6‚Æ6åF÷öÆöw•&Wf–WrÀ¢–ç6WD7F—fRÆW‡G'VFT7F—fRÇ6Æ–FUfW'FW„7F—fRÆGWÆ–6FTVÆVÖVçG47F—fRÆGWÆ–6FUÆ6VÖVçBÆ¶æ–fU66÷RÇ&÷÷'F–öæÅ6W76–öâÀ¢w&–Df–ÆÄ÷VâÇfW'FW„&WfVÄ÷VâÆ–æF—f–GVÄW‡G'VFT÷VâÆ–æF—f–GVÄ–ç6WD÷VâÇ6‡&–æ´fGFVä÷VâÆ&—6V7D÷VâÇ7†W&T÷VâÆW‡G'VFTæ÷&ÖÇ4÷VâÇ7Æ—DæöçÆæ$÷VâÆFVÆWFTÆö÷6T÷VâÆFVvVæW&FTF—76öÇfT÷VâÇ6öÆ–F–g”f6W4÷VâÇ7–åv—&T÷VâÆ÷WG6WD÷VâÂ‚“Óç7FFRçfÇVSòç&Wf—6–öåÒÂ‚“Óç¶6†V6¶W$Wö6‚²·ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦öåVæÖ÷VçFVB‚‚“Óç¶6†V6¶W$Wö6‚²·Ò§vF6‚‚‚“Óå·fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÆæÖRçfÇVRÇ7FFRçfÇVSòç&Wf—6–öâÇv÷&·76RçfÇVRÆF—7Æ’çfÇVRÆÖöFRçfÇVRÆÖW6‚çfÇVRÅ²ââç6VÂçfÇVUÒÇ7†W&T÷VâçfÇVRÆW‡G'VFTæ÷&ÖÇ4÷VâçfÇVRÇ7Æ—DæöçÆæ$÷VâçfÇVRÆFVÆWFTÆö÷6T÷VâçfÇVRÆFVvVæW&FTF—76öÇfT÷VâçfÇVRÇ6öÆ–F–g”f6W4÷VâçfÇVRÇ7–åv—&T÷VâçfÇVRÆ÷WG6WD÷VâçfÇVUÒÀ¢‚“Óç¶–æF—f–GVÄW‡G'VFU&V6V—DvVæW&F–öâ²·ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚†–æF—f–GVÄ–ç6WDVÆ–v–&ÆRÇfÇVSÓç¶–b†–æF—f–GVÄ–ç6WD÷VâçfÇVRbb6ÖT–æF—f–GVÄ–ç6WE66÷R†–æF—f–GVÄ–ç6WE6W76–öâçfÇVRÇfÇVRç66÷R’–6Æ÷6T–æF—f–GVÄ–ç6WB‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚‚‚“Óå·fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÆæÖRçfÇVRÇ7FFRçfÇVSòç&Wf—6–öâÇv÷&·76RçfÇVRÆF—7Æ’çfÇVRÆÖöFRçfÇVRÆÖW6‚çfÇVRÅ²ââç6VÂçfÇVUÒÀ¢&Wf–Wv–ærçfÇVRÆ–ä6ÖW&çfÇVRÆÆö6ÅF&vWBçfÇVRÆö&¦V7E6VÆV7F–öâçfÇVRÇVæF–ætg&ÖRçfÇVRÇFööÂçfÇVRÆ6†V6¶W$÷VâçfÇVRÇ6‡&–æ´fGFVä÷VâçfÇVRÆ&—6V7D÷VâçfÇVRÇ7†W&T÷VâçfÇVRÆW‡G'VFTæ÷&ÖÇ4÷VâçfÇVRÇ7Æ—DæöçÆæ$÷VâçfÇVRÆFVÆWFTÆö÷6T÷VâçfÇVRÆFVvVæW&FTF—76öÇfT÷VâçfÇVRÇ6öÆ–F–g”f6W4÷VâçfÇVRÇ7–åv—&T÷VâçfÇVRÆ÷WG6WD÷VâçfÇVUÒÀ¢‚“Óç¶–æF—f–GVÄ–ç6WE&V6V—DvVæW&F–öâ²·ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚†W‡G'VFTæ÷&ÖÇ4VÆ–v–&ÆRÇfÇVSÓç¶–b†W‡G'VFTæ÷&ÖÇ4÷VâçfÇVRbb6ÖTW‡G'VFTæ÷&ÖÇ566÷R†W‡G'VFTæ÷&ÖÇ56W76–öâçfÇVRÇfÇVRç66÷R’–6Æ÷6TW‡G'VFTæ÷&ÖÇ2‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚‚‚“Óå·fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÆæÖRçfÇVRÇ7FFRçfÇVSòç&Wf—6–öâÇv÷&·76RçfÇVRÆF—7Æ’çfÇVRÆÖöFRçfÇVRÆÖW6‚çfÇVRÅ²ââç6VÂçfÇVUÒÀ¢&Wf–Wv–ærçfÇVRÆ–ä6ÖW&çfÇVRÆÆö6ÅF&vWBçfÇVRÇFööÂçfÇVRÇVæF–ætg&ÖRçfÇVRÆ–æF—f–GVÄ–ç6WD÷VâçfÇVRÆ6†V6¶W$÷VâçfÇVRÇ6‡&–æ´fGFVä÷VâçfÇVRÆ&—6V7D÷VâçfÇVRÇ7†W&T÷VâçfÇVRÇ7Æ—DæöçÆæ$÷VâçfÇVRÆFVÆWFTÆö÷6T÷VâçfÇVRÆFVvVæW&FTF—76öÇfT÷VâçfÇVRÇ6öÆ–F–g”f6W4÷VâçfÇVRÇ7–åv—&T÷VâçfÇVRÆ÷WG6WD÷VâçfÇVUÒÀ¢‚“Óç¶W‡G'VFTæ÷&ÖÇ5&V6V—DvVæW&F–öâ²·ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚‡7–åv—&TVÆ–v–&ÆRÇfÇVSÓç¶–b‡7–åv—&T÷VâçfÇVRbb6ÖU7–åv—&U66÷R‡7–åv—&U6W76–öâçfÇVRÇfÇVRç66÷R’–6Æ÷6U7–åv—&R‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚‚‚“Óå·fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÆæÖRçfÇVRÇ7FFRçfÇVSòç&Wf—6–öâÇv÷&·76RçfÇVRÆF—7Æ’çfÇVRÆÖöFRçfÇVRÆÖW6‚çfÇVRÅ²ââç6VÂçfÇVUÒÀ¢&Wf–Wv–ærçfÇVRÆ–ä6ÖW&çfÇVRÆÆö6ÅF&vWBçfÇVRÇFööÂçfÇVRÇVæF–ætg&ÖRçfÇVRÆö&¦V7E6VÆV7F–öâçfÇVRÆö&¦V7E–6¶VBçfÇVRÆÖöFVÄÆö6¶VBçfÇVRÀ¢&Vv–öåVæF–ærçfÇVRÆçVÖW&–5G&ç6f÷&ÒçfÇVRÆ–ç6WD7F—fRçfÇVRÆW‡G'VFT7F—fRçfÇVRÇ6Æ–FUfW'FW„7F—fRçfÇVRÆGWÆ–6FTVÆVÖVçG47F—fRçfÇVRÀ¢GWÆ–6FUÆ6VÖVçBçfÇVRÆ¶æ–fU66÷RçfÇVRÇ&÷÷'F–öæÅ6W76–öâçfÇVRÆÖW6„6öçFW‡D÷VâçfÇVRÆÖöFVÆ–ætÖVçRçfÇVRÆ÷6V&6„÷VâçfÇVRÀ¢w&–Df–ÆÄ÷VâçfÇVRÇfW'FW„&WfVÄ÷VâçfÇVRÆ–æF—f–GVÄW‡G'VFT÷VâçfÇVRÆ–æF—f–GVÄ–ç6WD÷VâçfÇVRÆ6†V6¶W$÷VâçfÇVRÇ6‡&–æ´fGFVä÷VâçfÇVRÀ¢&—6V7D÷VâçfÇVRÇ7†W&T÷VâçfÇVRÆW‡G'VFTæ÷&ÖÇ4÷VâçfÇVRÇ7Æ—DæöçÆæ$÷VâçfÇVRÆFVÆWFTÆö÷6T÷VâçfÇVRÆFVvVæW&FTF—76öÇfT÷VâçfÇVRÇ6öÆ–F–g”f6W4÷VâçfÇVRÆ÷WG6WD÷VâçfÇVUÒÀ¢‚“Óç·7–åv—&U&V6V—DvVæW&F–öâ²·ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦öåVæÖ÷VçFVB‚‚“Óç·7–åv—&U&V6V—DvVæW&F–öâ²·Ò§vF6‚…¶ÖFW&–Å6Æ÷Df6U6VÆV7F–öâÇv÷&·76RÇ&÷F"Æö&¦V7E6VÆV7F–öåÒÂ‚“ÓæÖFW&–Å6Æ÷Df6W5&VFW"æ–çfÆ–FFR‚’Ç¶fÇW6ƒ¢w7–æ2wÒ§vF6‚†ÖFW&–ÄÆ–æ´ÖöFTVÆ–v–&ÆRÆVÆ–v–&ÆSÓç°¢–b†ÖFW&–ÄÆ–æ´ÖöFT÷VâçfÇVRbbÖFW&–ÄÆ–æ´ÖöFT6öæf—&ÖF–öä7W'&VçB†ÖFW&–ÄÆ–æ´ÖöFU6W76–öâçfÇVRÆVÆ–v–&ÆR’¢ÖFW&–ÄÆ–æ´ÖöFU7FÆRçfÇVS×G'VP§ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚†ÖFW&–Å&VæÖTVÆ–v–&ÆRÆVÆ–v–&ÆSÓç°¢–b†ÖFW&–Å&VæÖT÷VâçfÇVRbb6ÖTÖFW&–Å&VæÖU66÷R†ÖFW&–Å&VæÖU6W76–öâçfÇVRÆVÆ–v–&ÆRç66÷R’¢ÖFW&–Å&VæÖU7FÆRçfÇVS×G'VP§ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚†ÖFW&–Å&VÖ÷fTVÆ–v–&ÆRÆVÆ–v–&ÆSÓç°¢–b†ÖFW&–Å&VÖ÷fT÷VâçfÇVRbb6ÖTÖFW&–Å&VÖ÷fU66÷R†ÖFW&–Å&VÖ÷fU6W76–öâçfÇVRÆVÆ–v–&ÆRç66÷R’¢ÖFW&–Å&VÖ÷fU7FÆRçfÇVS×G'VP§ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦öåVæÖ÷VçFVB‚‚“Óç¶–çfÆ–FFTÖFW&–Ä&–æD6FÆör‚“¶–çfÆ–FFTÖFW&–ÄGF6„6FÆör‚“·gòæ6æ6VÄÆ76õ6VÆV7B‚“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆÆ76ô&ÇW"“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆÆ76ô&ÇW"“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚wö–çFW&F÷vârÆÆ76ô÷WG6–FRÇG'VR“·gòæf–æ—6„6—&6ÆU6VÆV7B‚“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆ6—&6ÆT&ÇW"“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚wö–çFW&F÷vârÆ6—&6ÆT÷WG6–FRÇG'VR“·&÷÷'F–öæÄ6öçG&öÆÆW"æ6æ6VÂ‚“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÇ&÷÷'F–öæÄ&ÇW"“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÇ&÷÷'F–öæÅv–æF÷u&W6—¦R“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚wö–çFW&F÷vârÇ&÷÷'F–öæÄ÷WG6–FRÇG'VR“¶ÖFW&–Å6Æ÷Df6W5&VFW"æ–çfÆ–FFR‚“¶–ç6WEVWVRæ–çfÆ–FFR‚“¶W‡G'VFUVWVRæ–çfÆ–FFR‚“¶GWÆ–6FTVÆVÖVçG5VWVRæ–çfÆ–FFR‚“·7Æ—EVWVRæ–çfÆ–FFR‚“¶'&–FvUVWVRæ–çfÆ–FFR‚“¶f–ÆÅVWVRæ–çfÆ–FFR‚“·G&–æwVÆFUVWVRæ–çfÆ–FFR‚“·G&•—%VWVRæ–çfÆ–FFR‚“¶6ÆV$–çFW'fÂ‡F–6¶W"“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v¶W–F÷vârÆ¶W–&ö&B“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆ–ç6WD&ÇW"“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆÆö÷&ÇW"“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆ¶æ–fT&ÇW"“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚wö–çFW&F÷vârÆ¶æ–fT÷WG6–FRÇG'VR“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆ6æ6VÅF÷öÆöw”öå&W6—¦R“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆ6Æ÷6Tw&–Df–ÆÂ“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆ6Æ÷6Tw&–Df–ÆÂ“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆ6Æ÷6UfW'FW„&WfVÂ“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆ6Æ÷6UfW'FW„&WfVÂ“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WE6‡&–æ´fGFVâ“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WE6‡&–æ´fGFVâ“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WD&—6V7B“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WD&—6V7B“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WE7†W&R“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WE7†W&R“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WDW‡G'VFTæ÷&ÖÇ2“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WDW‡G'VFTæ÷&ÖÇ2“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WE7Æ—DæöçÆæ"“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WE7Æ—DæöçÆæ"“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WDFVÆWFTÆö÷6R“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WDFVÆWFTÆö÷6R“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WDFVvVæW&FTF—76öÇfR“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WDFVvVæW&FTF—76öÇfR“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WE6öÆ–F–g”f6W2“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WE6öÆ–F–g”f6W2“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WE7–åv—&R“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WE7–åv—&R“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WD÷WG6WB“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WD÷WG6WB“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆ6Æ÷6T–æF—f–GVÄW‡G'VFR“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆ6Æ÷6T–æF—f–GVÄW‡G'VFR“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆ6Æ÷6T–æF—f–GVÄ–ç6WB“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆ6Æ÷6T–æF—f–GVÄ–ç6WB“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WD6†V6¶W%6VÆV7F–öâ“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WD6†V6¶W%6VÆV7F–öâ“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚wö–çFW&F÷vârÆ–ç6WD÷WFW%ö–çFW"ÇG'VR“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆF—6Ö—756æöå&W6—¦R“·gòæ6Æ÷6R‚—Ò¢òòF†RæF—fRW&–öB–R—2âVF—BÖÖöFR6†÷'F7WBFòF†RW†—7F–ær'&÷w6W""õ0¢òò6öçG&öÇ2öæÇ’âæV—F†W"÷Væ–æræ÷"6†ö÷6–ærW'6—7G2&ÆVæFW"FööÂ6WGF–ærà¦6öç7B—f÷E–TÖVçS×&Vb†çVÆÂ’Ç—f÷E–U&WVW7C×6†ÆÆ÷u&Vb†çVÆÂ¦6öç7B—f÷E–T6öçFW‡CÖ6ö×WFVB‚‚“Óç°¢–b‚7FFRçfÇVWÇÂw&—F&ÆRçfÇVWÇÆF—7Æ’çfÇVRÓÒvVF—BwÇÆÖöFVÄÆö6¶VBçfÇVWÇÀ¢öæÆ–æRçfÇVWÇÆ'W7’çfÇVWÇÇ&Wf–Wv–ærçfÇVWÇÆ–ä6ÖW&çfÇVWÇÆÆö6ÅF&vWBçfÇVWÇÀ¢VæF–ætg&ÖRçfÇVRÓÖçVÆÇÇÇFööÂçfÇVRÓÒw6VÆV7BwÇÇ&Vv–öåVæF–ærçfÇVWÇÀ¢–ç6WD7F—fRçfÇVWÇÆW‡G'VFT7F—fRçfÇVWÇÇ6Æ–FUfW'FW„7F—fRçfÇVWÇÆGWÆ–6FTVÆVÖVçG47F—fRçfÇVWÇÀ¢çVÖW&–5G&ç6f÷&ÒçfÇVWÇÆGWÆ–6FUÆ6VÖVçBçfÇVWÇÇ&÷÷'F–öæÅ6W76–öâçfÇVWÇÆ¶æ–fU66÷RçfÇVWÇÀ¢FDF–ÆörçfÇVWÇÇ&–Ö—F—fT†V–v‡DG&gBçfÇVWÇÆÖVçV&%fÇVRçfÇVWÇÇö–çFW$FE&WVW7BçfÇVWÇÇf–Wu–U&WVW7BçfÇVWÇÆÖW&vTÖVçU&WVW7BçfÇVWÇÀ¢ÖöFVÆ–ætÖVçRçfÇVWÇÆÖW6„6öçFW‡D÷VâçfÇVWÇÆF–ÖVç6–öäF–ÆörçfÇVWÇÆ—FVÔ6VçFW$F–ÆörçfÇVWÇÆ'•6–FW4F–ÆörçfÇVWÇÀ¢We6Ö'D÷VâçfÇVWÇÇWe&ö¦V7F–öä÷VâçfÇVWÇÇWdÆ–v‡FÖ÷VâçfÇVWÇÇWef–Wu&ö¦V7D÷VâçfÇVWÇÇWdföÆÆ÷t÷VâçfÇVWÇÇWeVçw&÷VâçfÇVWÇÇWd7&VFT÷VâçfÇVWÇÇWd7F—fFT÷VâçfÇVWÇÇWe6´÷VâçfÇVWÇÇWdfW&vT÷VâçfÇVWÇÀ¢We&VæÖT÷VâçfÇVWÇÇWe–ä÷VâçfÇVWÇÇWe&W6WD÷VâçfÇVWÇÆÖFW&–Ä7&VFT÷VâçfÇVWÇÆÖFW&–Ä6öÆ÷$÷VâçfÇVWÇÀ¢ÖFW&–ÄGF6„÷VâçfÇVWÇÆÖFW&–Ä7&VFT&–æD÷VâçfÇVWÇÆÖFW&–Ä&–æD÷VâçfÇVWÇÆÖFW&–Å&VÖ÷fT÷VâçfÇVWÇÀ¢ÖFW&–Å&VæÖT÷VâçfÇVWÇÆÖFW&–ÄÆ–æ´ÖöFT÷VâçfÇVWÇÆ&—6V7D÷VâçfÇVWÇÇ7F6µ—$÷VâçfÇVWÇÆæÖVD&ÆVæD÷VâçfÇVWÇÆÖW6„f÷&ÖDW‡÷'D÷VâçfÇVWÇÆvÇFdW‡÷'D÷VâçfÇVWÇÀ¢÷6V&6„÷VâçfÇVWÇÇf–Wu6fT÷VâçfÇVWÇÇ6Æ–FUfW'FW„÷VâçfÇVWÇÇ6W&FTF–ÆörçfÇVWÇÆ¦ö–äF–ÆörçfÇVWÇÀ¢GWÆ–6FTF–ÆörçfÇVWÇÇ&VæÖTF–ÆörçfÇVWÇÆÇ•G&ç6f÷&ÔF–ÆörçfÇVWÇÆ÷&–v–äF–ÆörçfÇVWÇÇ6–ævÆUW6W$F–ÆörçfÇVWÇÀ¢æ÷&ÖÇ4F–ÆörçfÇVWÇÇ7Æ—DF–ÆörçfÇVWÇÆ'&–FvTF–ÆörçfÇVWÇÆf–ÆÄF–ÆörçfÇVWÇÆw&–Df–ÆÄ÷VâçfÇVWÇÀ¢fW'FW„&WfVÄ÷VâçfÇVWÇÆ–æF—f–GVÄW‡G'VFT÷VâçfÇVWÇÆ–æF—f–GVÄ–ç6WD÷VâçfÇVWÇÆ6†V6¶W$÷VâçfÇVWÇÀ¢6‡&–æ´fGFVä÷VâçfÇVWÇÇG&–æwVÆFTF–ÆörçfÇVWÇÇG&•—$F–ÆörçfÇVWÇÆ&¶T&ööÆVäF–ÆörçfÇVWÇÀ¢&¶TÖ—'&÷$F–ÆörçfÇVWÇÆW‡G'VFTF–ÆörçfÇVWÇÆGWÆ–6FTVÆVÖVçG4F–ÆörçfÇVWÇÇ6†FTÖVçRçfÇVWÇÇ6öÆ–D6öÆ÷$÷VâçfÇVWÇÀ¢7†W&T÷VâçfÇVWÇÆW‡G'VFTæ÷&ÖÇ4÷VâçfÇVWÇÇ7Æ—DæöçÆæ$÷VâçfÇVWÇÆFVÆWFTÆö÷6T÷VâçfÇVWÇÀ¢FVvVæW&FTF—76öÇfT÷VâçfÇVWÇÇ6öÆ–F–g”f6W4÷VâçfÇVWÇÇ7–åv—&T÷VâçfÇVWÇÆ÷WG6WD÷VâçfÇVWÇÀ¢fW'FW„7&V6T÷VâçfÇVWÇÆ–çFW'6V7Df6W4÷VâçfÇVWÇÆf–ÆÄ†öÆW4÷VâçfÇVWÇÇ6†'æW74ævÆT÷VâçfÇVWÇÆöfg6WDÆö÷4÷VâçfÇVWÇÇVç7V&F—f–FT÷VâçfÇVWÇÆVFvT7&V6T÷VâçfÇVWÇÆF—76öÇfUfW'F–6W4÷VâçfÇVWÇÇ7–ÖÖWG&—¦T÷VâçfÇVWÇÆÆ–Ö—FVDF—76öÇfT÷VâçfÇVWÇÀ¢6†'F–ÆörçfÇVWÇÆÖ—'&÷$F–ÆörçfÇVWÇÇ6æF–ÆörçfÇVWÇÆ–ç6WDF–ÆörçfÇVWÇÆ7W'6÷$F–ÆörçfÇVWÇÀ¢vVÆDF–ÆörçfÇVWÇÆF—76öÇfTF–ÆörçfÇVWÇÆF—76öÇfTf6W4F–ÆörçfÇVWÇÆFVÆWFTF–ÆörçfÇVWÇÆ&ööÅ&Wf–WtF–ÆörçfÇVR—&WGW&âçVÆÀ¢&WGW&â¥4ôâç7G&–æv–g’…·fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÇ7FFRçfÇVRç&Wf—6–öâÇv÷&·76RçfÇVRÆæÖRçfÇVRÆF—7Æ’çfÇVRÀ¢ÖöFRçfÇVRÇ6VÂçfÇVRÆö&¦V7E6VÆV7F–öâçfÇVRÆö&¦V7E–6¶VBçfÇVRÇFööÂçfÇVRÆ6ÖW&çfÇVRÇ&ö¦V7F–öâçfÇVRÀ¢—f÷D÷fW'&–FRçfÇVRÆæF—fU—f÷BçfÇVRÆ7W'6÷%v÷&ÆBçfÇVUÒ§Ò¦gVæ7F–öâ—f÷E–TÆÆ÷vVB‚—·&WGW&â—f÷D7F–öç2æf–ÇFW"†–CÓæ–CÓÓÒtÔTD”åõô”åBwÇÂ7W'6÷%v÷&ÆBçfÇVR—Ð¦gVæ7F–öâ6æ6VÅ—f÷E–R†–çFVçB—¶–b‡—f÷E–U&WVW7BçfÇVSÓÓÖ–çFVçB——f÷E–U&WVW7BçfÇVSÖçVÆÇÐ§vF6‚‡—f÷E–T6öçFW‡BÆ¶W“Óç°¢6öç7B–çFVçC×—f÷E–U&WVW7BçfÇVP¢–b†–çFVçBbf–çFVçBæ¶W’ÓÖ¶W’—·—f÷E–U&WVW7BçfÇVSÖçVÆÃ·—f÷E–TÖVçRçfÇVSòæ6Æ÷6R‡·&W7F÷&Tfö7W3¦fÇ6WÒ—Ð§ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦gVæ7F–öâ÷Vå—f÷E–R†R—°¢6öç7B6çf3Ö†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’Æ¶W“×—f÷E–T6öçFW‡BçfÇVP¢–b‚¶W—ÇÂgÇÇgæ†4w&"‚—ÇÇgæ—46—&6ÆU6VÆV7F–ær‚—ÇÇgæ—4Æ76õ6VÆV7F–ær‚—ÇÀ¢—f÷E–U&WVW7BçfÇVWÇÇö–çFW$ÖVçT6öæfÆ–7B‚w—f÷Br—ÇÇö–çFW$FDÖöFÅ&W6VçB‚—ÇÂ6ä÷Vå—f÷E–R†RÆ6çf2—ÇÂ—f÷E–TÖVçRçfÇVR—&WGW&âfÇ6P¢6öç7B–çFVçCÔö&¦V7Bæg&VW¦R‡¶¶W—Ò¢–b‚—f÷E–TÖVçRçfÇVRæ÷VäB‡·f–Ww÷'C¦6çf2Æ6Æ–VçEƒ§6æö–çFW#òç‚Æ6Æ–VçE“§6æö–çFW#òç’Ç&WVW7C¦–çFVçBÀ¢ÆÆ÷vVC§—f÷E–TÆÆ÷vVB‚’Æ7W'&VçC§—f÷DÖöFRçfÇVWÒ’—&WGW&âfÇ6P¢—f÷E–U&WVW7BçfÇVSÖ–çFVç@¢&WGW&âG'VP§Ð¦gVæ7F–öâ66WE—f÷E–R†–BÆ–çFVçB—°¢–b‚–çFVçGÇÇ—f÷E–U&WVW7BçfÇVRÓÖ–çFVçB—&WGW&âfÇ6P¢—f÷E–U&WVW7BçfÇVSÖçVÆÀ¢–b†–çFVçBæ¶W’Ó×—f÷E–T6öçFW‡BçfÇVWÇÂgÇÇgæ†4w&"‚—ÇÇgæ—46—&6ÆU6VÆV7F–ær‚—ÇÇgæ—4Æ76õ6VÆV7F–ær‚—ÇÀ¢ö–çFW$ÖVçT6öæfÆ–7B‚w—f÷Br—ÇÇö–çFW$FDÖöFÅ&W6VçB‚—ÇÂ—f÷E–TÆÆ÷vVB‚’æ–æ6ÇVFW2†–B’—&WGW&âfÇ6P¢&WGW&â6WE—f÷DÖöFR†–B§Ð  ¢òòT“#¢æF—fRfW'FW‚ÖVçRÂW†—7F–ær&÷fVâ÷W&F–öç2öæÇ’â'&÷w6W"7FP¢òò¶VW2&–÷&—G’÷WG6–FRF†RvVçV–æVÇ’fö7W6VBÂVÆ–v–&ÆRfW'FW‚VF—F÷"à¦6öç7BfW'FW„ÖVçS×&Vb†çVÆÂ’ÇfW'FW„ÖVçT'WGFöã×6†ÆÆ÷u&Vb†çVÆÂ¦6öç7BfW'FW„ÖVçU66÷SÖ6ö×WFVB‚‚“Óæ6GW&TFVÆWFU66÷R‡¶Væ&ÆVC¦6åF÷öÆöw•&Wf–WrçfÇVRbfÖöFRçfÇVSÓÓÒwbrb`¢ÖW6‚çfÇVSòæö&¦V7D†–FFVâbbÆö6ÅF&vWBçfÇVRbgVæF–ætg&ÖRçfÇVSÓÓÖçVÆÂÆÖW6ƒ¦ÖW6‚çfÇVRÆö&¦V7C¦æÖRçfÇVRÀ¢&Wf—6–öã§7FFRçfÇVSòç&Wf—6–öâÆWö6ƒ§fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÇv÷&·76S§v÷&·76RçfÇVRÆÆö6ÅF&vWC¦Æö6ÅF&vWBçfÇVRÀ¢ö&¦V7E6VÆV7F–öã¦ö&¦V7E6VÆV7F–öâçfÇVRÆÖöFS¦ÖöFRçfÇVRÆ–G3§6VÂçfÇVWÒ’¦6öç7B6ä6öææV7EfW'FW…—'3Ö6ö×WFVB‚‚“Óç7FFRçfÇVSòæ6öææV7EfW'FW…—'4Væ&ÆVCÓÓ×G'VRb`¢6åF÷öÆöw•&Wf–WrçfÇVRbfÖöFRçfÇVSÓÓÒwbrbbÆö6ÅF&vWBçfÇVRbgVæF–ætg&ÖRçfÇVSÓÓÖçVÆÂb`¢6öææV7EfW'FW…—'5&VfÆ–v‡B†ÖW6‚çfÇVRÇ6VÂçfÇVR’¦gVæ7F–öâ'Vä6öææV7EfW'FW…—'2‚—°¢6öç7B66÷S×fW'FW„ÖVçU66÷RçfÇVP¢–b‚6ä6öææV7EfW'FW…—'2çfÇVWÇÂ66÷R—&WGW&âfÇ6P¢òòFVfW"öæRF–6²6ò6VÆV7F–öâ÷FööÂ6†ævR&Vf÷&RF—7F6‚&WF—&W2F†R–çFVçBà¢æW‡EF–6²‚‚“Óç¶–b‡6ÖTFVÆWFU66÷R‡66÷RÇfW'FW„ÖVçU66÷RçfÇVR’bf6ä6öææV7EfW'FW…—'2çfÇVR¢VF—B‚v6öææV7E÷fW'FW…÷—'2rÇ¶ÖöFS¢wbrÆ–G3¥²ââç66÷Ræ–G5×ÒÇ66÷Ræö&¦V7B—Ò¢&WGW&âG'VP§Ð¦6öç7BfW'FW„ÖVçT7F–öç3Ö6ö×WFVB‚‚“ÓçfW'FW„ÖVçTÆÆ÷vVB‡fW'FW„ÖVçU66÷RçfÇVRÇ¶&WfVÃ¢fW'FW„&WfVÄVÆ–v–&ÆRçfÇVRç66÷RÀ¢6öææV7C¦6ä6öææV7EfW'FW…F‚çfÇVRÇ6Æ–FS¦6å6Æ–FUfW'FW‚çfÇVRÇ6Öö÷Fƒ¦6å6Öö÷F…fW'F–6W2çfÇVRÇ6Öö÷F„ÆÆ6–ã¦6å6Öö÷F„ÆÆ6–âçfÇVRÆW‡G'VFS¦W‡G'VFUfW'FW„ÖVçTf–Æ&ÆRçfÇVRÆ7&V6S¦6åfW'FW„7&V6RçfÇVRÆ6öææV7E—'3¦6ä6öææV7EfW'FW…—'2çfÇVRÆ&ÆVæE6†S¦6ä&ÆVæE6†RçfÇVWÒ’¦gVæ7F–öâfW'FW„ÖVçTÖöFÅ&W6VçB‚—·&WGW&âÖöFU–TÖöFÅ&W6VçB†fÇ6RÂwfW'FW‚r—ÇÇgòæ†4w&"‚—Ð¦gVæ7F–öâ6æ6VÅfW'FW„ÖVçR†–çFVçB—¶–b‡fW'FW„ÖVçU&WVW7BçfÇVSÓÓÖ–çFVçB—fW'FW„ÖVçU&WVW7BçfÇVSÖçVÆÇÐ¢òò6öææV7F—f—G’F–væ÷7F–72&R6ö×WFVBÆ¦–Ç’öæÇ’v†–ÆR÷Væ–ær÷W6–ærF†P¢òòfW'FW‚ÖVçRÂæ÷BöâWfW'’÷&F–æ'’VF—BÖÖöFR6VÆV7F–öâv†Vâ—B—26Æ÷6VBà§vF6‚…·fW'FW„ÖVçU66÷RÇfW'FW„&WfVÄVÆ–v–&ÆRÆ6ä6öææV7EfW'FW…F‚Æ6å6Æ–FUfW'FW‚Æ6å6Öö÷F…fW'F–6W2Æ6å6Öö÷F„ÆÆ6–âÆW‡G'VFUfW'FW„ÖVçTf–Æ&ÆRÆ6åfW'FW„7&V6RÆ6ä6öææV7EfW'FW…—'2ÇfW'FW„ÖVçTÖöFÅ&W6VçBÆ6ÖW&Ç&ö¦V7F–öåÒÂ‚“Óç°¢6öç7B–çFVçC×fW'FW„ÖVçU&WVW7BçfÇVP¢–b†–çFVçBbb‡fW'FW„ÖVçTÖöFÅ&W6VçB‚—ÇÆ6ÖW&çfÇVRÓÖ–çFVçBçf–WwÇÇ&ö¦V7F–öâçfÇVRÓÖ–çFVçBç&ö¦V7F–öçÇÀ¢6ÖTFVÆWFU66÷R†–çFVçBç66÷RÇfW'FW„ÖVçU66÷RçfÇVR—ÇÆ–çFVçBæÆÆ÷vVBæ¦ö–â‚rÂr’Ó×fW'FW„ÖVçT7F–öç2çfÇVRæ¦ö–â‚rÂr’’—°¢fW'FW„ÖVçU&WVW7BçfÇVSÖçVÆÃ·fW'FW„ÖVçRçfÇVSòæ6Æ÷6R‡·&W7F÷&Tfö7W3¦fÇ6WÒ¢Ð§ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦gVæ7F–öâÆVæ6…fW'FW„ÖVçR†6çf2Çö–çB—°¢6öç7B66÷S×fW'FW„ÖVçU66÷RçfÇVP¢–b‚6çf7ÇÂ66÷WÇÇfW'FW„ÖVçU&WVW7BçfÇVWÇÇfW'FW„ÖVçTÖöFÅ&W6VçB‚—ÇÂfW'FW„ÖVçRçfÇVR—&WGW&âfÇ6P¢6öç7B–çFVçCÔö&¦V7Bæg&VW¦R‡·66÷RÆ6çf2Çf–Ws¦6ÖW&çfÇVRÇ&ö¦V7F–öã§&ö¦V7F–öâçfÇVRÆÆÆ÷vVC¤ö&¦V7Bæg&VW¦R…²ââçfW'FW„ÖVçT7F–öç2çfÇVUÒ—Ò¢–b‚fW'FW„ÖVçRçfÇVRæ÷VäB‡·f–Ww÷'C¦6çf2Æ6Æ–VçEƒ§ö–çCòç‚Æ6Æ–VçE“§ö–çCòç’Ç&WVW7C¦–çFVçBÆÖöFS¢wbrÆÆÆ÷vVC¦–çFVçBæÆÆ÷vVGÒ’—&WGW&âfÇ6P¢fW'FW„ÖVçU&WVW7BçfÇVSÖ–çFVç@¢&WGW&âG'VP§Ð¦gVæ7F–öâ÷VåfW'FW„ÖVçR†R—°¢6öç7B6çf3Ö†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r¢&WGW&â6ä÷VåfW'FW„ÖVçR†RÆ6çf2’bfÆVæ6…fW'FW„ÖVçR†6çf2Ç6æö–çFW"§Ð¢òò¶VWDôÒÖöæÇ’wV&G2B7GVÂ6ÆÂF–ÖRÂfö–F–ær7FÆRF—6&ÆVB66†Rà¦6öç7BfW'FW„ÖVçT'WGFöäF—6&ÆVCÖ6ö×WFVB‚‚“ÓâfW'FW„ÖVçU66÷RçfÇVWÇÂfW'FW„ÖVçU&WVW7BçfÇVWÇÆÖöFU–TÖöFÅ&W6VçB†fÇ6RÂwfW'FW‚rÇG'VR’¦gVæ7F–öâ÷VåfW'FW„ÖVçTg&öÔ'WGFöâ†R—°¢6öç7B6çf3Ö†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’Ç&V7CÖ6çf3òævWD&÷VæF–æt6Æ–VçE&V7B‚’Æ'WGFöãÖSòæ7W'&VçEF&vW@¢–b‚&V7GÇÂ'WGFöçÇÆ'WGFöâÓ×fW'FW„ÖVçT'WGFöâçfÇVWÇÆ'WGFöâæF—6&ÆVGÇÇfW'FW„ÖVçT'WGFöäF—6&ÆVBçfÇVR—&WGW&âfÇ6P¢6öç7B&÷VæG3Ö'WGFöâævWD&÷VæF–æt6Æ–VçE&V7B‚¢6öç7BƒÖRæFWF–ÃãbdçVÖ&W"æ—4f–æ—FR†Ræ6Æ–VçE‚“öRæ6Æ–VçEƒ¢†&÷VæG2æÆVgB¶&÷VæG2ç&–v‡B’ó ¢6öç7B“ÖRæFWF–ÃãbdçVÖ&W"æ—4f–æ—FR†Ræ6Æ–VçE’“öRæ6Æ–VçE“¢†&÷VæG2çF÷¶&÷VæG2æ&÷GFöÒ’ó ¢&WGW&âÆVæ6…fW'FW„ÖVçR†6çf2Ç·ƒ¤ÖF‚æÖ‚‡&V7BæÆVgBÄÖF‚æÖ–â‡&V7Bç&–v‡BÇ‚’’Ç“¤ÖF‚æÖ‚‡&V7BçF÷ÄÖF‚æÖ–â‡&V7Bæ&÷GFöÒÇ’’—Ò§Ð¦7–æ2gVæ7F–öâ66WEfW'FW„ÖVçR†¶–æBÆ–çFVçB—°¢–b‚–çFVçGÇÇfW'FW„ÖVçU&WVW7BçfÇVRÓÖ–çFVçB—&WGW&âfÇ6P¢v—BæW‡EF–6²‚¢–b‡fW'FW„ÖVçU&WVW7BçfÇVRÓÖ–çFVçB—&WGW&âfÇ6P¢fW'FW„ÖVçU&WVW7BçfÇVSÖçVÆÀ¢–b‡fW'FW„ÖVçTÖöFÅ&W6VçB‚—ÇÆ–çFVçBæ6çf2ÓÖ†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r—ÇÆ–çFVçBæ6çf2æ÷væW$Fö7VÖVçCòæ7F—fTVÆVÖVçBÓÖ–çFVçBæ6çf7ÇÀ¢–çFVçBçf–WrÓÖ6ÖW&çfÇVWÇÆ–çFVçBç&ö¦V7F–öâÓ×&ö¦V7F–öâçfÇVWÇÂ6ÖTFVÆWFU66÷R†–çFVçBç66÷RÇfW'FW„ÖVçU66÷RçfÇVR—ÇÀ¢–çFVçBæÆÆ÷vVBæ–æ6ÇVFW2†¶–æB—ÇÂfW'FW„ÖVçT7F–öç2çfÇVRæ–æ6ÇVFW2†¶–æB’—&WGW&âfÇ6P¢–b†¶–æCÓÓÒtU…E%TDRr—&WGW&â÷VäW‡G'VFUfW'FW‚‚¢–b†¶–æCÓÓÒt$UdTÂr—&WGW&â÷VåfW'FW„&WfVÂ‚¢–b†¶–æCÓÓÒtäUuôTDtUôd4Rr—·6VÆV7FVD÷‚vÖ¶Rr“·&WGW&âG'VWÐ¢–b†¶–æCÓÓÒt4ôääT5EõD‚r—&WGW&â'Vä6öææV7EfW'FW…F‚‚¢–b†¶–æCÓÓÒu4Ä”DRr—&WGW&â÷Vå6Æ–FUfW'FW‚‚¢–b†¶–æCÓÓÒt$ÄTäEõ4„Rr—&WGW&â'Vä&ÆVæE6†R‚¢–b†¶–æCÓÓÒu45$Urr—&WGW&â'Vå67&Wr‚¢–b†¶–æCÓÓÒtTDtUõ5Ä•Br—&WGW&â'VäVFvU7Æ—B‚¢–b†¶–æCÓÓÒut•$Te$ÔRr—&WGW&â'Våv—&Vg&ÖR‚¢–b†¶–æCÓÓÒt”åDU%4T5Eô$ôôÄTâr—&WGW&â'Vä–çFW'6V7D&ööÆVâ‚¢–b†¶–æCÓÓÒu4ÔôõD…ôÄÄ4”âr—&WGW&â'Vå6Öö÷F„ÆÆ6–â‚¢–b†¶–æCÓÓÒu4ÔôõD‚r—&WGW&â'Vå6Öö÷F…fW'F–6W2‚¢–b†¶–æCÓÓÒt5$T4Rr—&WGW&â÷VåfW'FW„7&V6R‚¢–b†¶–æCÓÓÒt4ôääT5Eõ•%2r—&WGW&â'Vä6öææV7EfW'FW…—'2‚¢&WGW&âfÇ6P§Ð ¢òòT“ƒ¢æF—fRVFvRÖVçRÂFVÆ–&W&FVÇ’66÷VBFò7W'&VçBW‡Æ–6—BVFvR6VÆV7F–öâà¦6öç7Bf–ÆÄ†öÆW4÷Vã×&Vb†fÇ6R’Æf–ÆÄ†öÆW56–FW3×&Vbƒ’Æf–ÆÄ†öÆW4G&gC×6†ÆÆ÷u&Vb†çVÆÂ¦6öç7B6äf–ÆÄ†öÆW3Ö6ö×WFVB‚‚“Óç7FFRçfÇVSòæf–ÆÄ†öÆW4Væ&ÆVCÓÓ×G'VRbf6åF÷öÆöw•&Wf–WrçfÇVRbfÖöFRçfÇVSÓÓÒvRrbff–ÆÄ†öÆW5&VfÆ–v‡B†ÖW6‚çfÇVRÇ6VÂçfÇVR’¦6öç7Bf–ÆÄ†öÆW4ÖF6†–æsÖ6ö×WFVB‚‚“Óç¶6öç7BCÖf–ÆÄ†öÆW4G&gBçfÇVS·&WGW&âBbf6äf–ÆÄ†öÆW2çfÇVRbfBç&Wf—6–öãÓÓ×7FFRçfÇVSòç&Wf—6–öâbfBæö&¦V7CÓÓÖæÖRçfÇVRbfBæ–G2æÆVæwFƒÓÓ×6VÂçfÇVRæÆVæwF‚bfBæ–G2æWfW'’‚†–BÆ’“Óæ–CÓÓ×6VÂçfÇVU¶•Ò—Ò¦gVæ7F–öâ÷Väf–ÆÄ†öÆW2‚—¶–b‚6äf–ÆÄ†öÆW2çfÇVWÇÆf–ÆÄ†öÆW4÷VâçfÇVWÇÆÖöFU–TÖöFÅ&W6VçB†fÇ6RÂvf–ÆÂÖ†öÆW2rÇG'VR—ÇÇgòæ†4w&"‚’—&WGW&âfÇ6S¶f–ÆÄ†öÆW4G&gBçfÇVS×¶ö&¦V7C¦æÖRçfÇVRÇ&Wf—6–öã§7FFRçfÇVRç&Wf—6–öâÆ–G3¥²ââç6VÂçfÇVU×Ó¶f–ÆÄ†öÆW56–FW2çfÇVSÓ¶f–ÆÄ†öÆW4÷VâçfÇVS×G'VS·&WGW&âG'VWÐ¦gVæ7F–öâ6æ6VÄf–ÆÄ†öÆW2‚—¶f–ÆÄ†öÆW4÷VâçfÇVSÖfÇ6S¶f–ÆÄ†öÆW4G&gBçfÇVSÖçVÆÇÐ¦gVæ7F–öâÇ”f–ÆÄ†öÆW2‚—¶–b‚f–ÆÄ†öÆW4ÖF6†–ærçfÇVWÇÂçVÖ&W"æ—4–çFVvW"†f–ÆÄ†öÆW56–FW2çfÇVR—ÇÆf–ÆÄ†öÆW56–FW2çfÇVSÃ7ÇÆf–ÆÄ†öÆW56–FW2çfÇVSã—¶6æ6VÄf–ÆÄ†öÆW2‚“·&WGW&âfÇ6WÖ6öç7BCÖf–ÆÄ†öÆW4G&gBçfÇVRÆãÖf–ÆÄ†öÆW56–FW2çfÇVS¶6æ6VÄf–ÆÄ†öÆW2‚“·&WGW&âVF—B‚vf–ÆÅö†öÆW2rÇ¶ÖöFS¢vRrÆ–G3¥²ââæBæ–G5ÒÇ6–FW3¦çÒÆBæö&¦V7B—Ð§vF6‚†f–ÆÄ†öÆW4ÖF6†–ærÆö³Óç¶–b†f–ÆÄ†öÆW4÷VâçfÇVRbbö²–6æ6VÄf–ÆÄ†öÆW2‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦6öç7B6†'æW74ævÆT÷Vã×&Vb†fÇ6R’Ç6†'æW74ævÆS×&Vb„ÖF‚å’ó"’Ç6†'æW74W‡FVæC×&Vb†fÇ6R’Ç6†'æW74G&gC×6†ÆÆ÷u&Vb†çVÆÂ¦6öç7B6å6†'æW74ævÆSÖ6ö×WFVB‚‚“Óç7FFRçfÇVSòç6†'æW74'”ævÆTVæ&ÆVCÓÓ×G'VRbf6åF÷öÆöw•&Wf–WrçfÇVRbfÖöFRçfÇVSÓÓÒvRrbg6†'æW74ævÆU&VfÆ–v‡B†ÖW6‚çfÇVRÇ6VÂçfÇVR’¦6öç7B6†'æW74ÖF6†–æsÖ6ö×WFVB‚‚“Óç¶6öç7BC×6†'æW74G&gBçfÇVS·&WGW&âBbf6å6†'æW74ævÆRçfÇVRbfBç&Wf—6–öãÓÓ×7FFRçfÇVSòç&Wf—6–öâbfBæö&¦V7CÓÓÖæÖRçfÇVRbfBæ–G2æÆVæwFƒÓÓ×6VÂçfÇVRæÆVæwF‚bfBæ–G2æWfW'’‚†–BÆ’“Óæ–CÓÓ×6VÂçfÇVU¶•Ò—Ò¦gVæ7F–öâ÷Vå6†'æW74ævÆR‚—¶–b‚6å6†'æW74ævÆRçfÇVWÇÇ6†'æW74ævÆT÷VâçfÇVWÇÆÖöFU–TÖöFÅ&W6VçB†fÇ6RÂw6†'æW72ÖævÆRrÇG'VR—ÇÇgòæ†4w&"‚’—&WGW&âfÇ6S·6†'æW74G&gBçfÇVS×¶ö&¦V7C¦æÖRçfÇVRÇ&Wf—6–öã§7FFRçfÇVRç&Wf—6–öâÆ–G3¥²ââç6VÂçfÇVU×Ó·6†'æW74ævÆT÷VâçfÇVS×G'VS·&WGW&âG'VWÐ¦gVæ7F–öâ6æ6VÅ6†'æW74ævÆR‚—·6†'æW74ævÆT÷VâçfÇVSÖfÇ6S·6†'æW74G&gBçfÇVSÖçVÆÇÐ¦gVæ7F–öâÇ•6†'æW74ævÆR‚—¶–b‚6†'æW74ÖF6†–ærçfÇVWÇÂçVÖ&W"æ—4f–æ—FR‡6†'æW74ævÆRçfÇVR—ÇÇ6†'æW74ævÆRçfÇVSÃÇÇ6†'æW74ævÆRçfÇVSäÖF‚å’—¶6æ6VÅ6†'æW74ævÆR‚“·&WGW&âfÇ6WÖ6öç7BC×6†'æW74G&gBçfÇVRÆ×6†'æW74ævÆRçfÇVRÆS×6†'æW74W‡FVæBçfÇVS¶6æ6VÅ6†'æW74ævÆR‚“·&WGW&âVF—B‚w6†'æW75ö'•öævÆRrÇ¶ÖöFS¢vRrÆ–G3¥²ââæBæ–G5ÒÆævÆS¦ÆW‡FVæC¦WÒÆBæö&¦V7B—Ð§vF6‚‡6†'æW74ÖF6†–ærÆö³Óç¶–b‡6†'æW74ævÆT÷VâçfÇVRbbö²–6æ6VÅ6†'æW74ævÆR‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦6öç7Böfg6WDÆö÷4÷Vã×&Vb†fÇ6R’Æöfg6WD6VæGö–çC×&Vb†fÇ6R’Æöfg6WDÆö÷4G&gC×6†ÆÆ÷u&Vb†çVÆÂ¦6öç7B6äöfg6WDÆö÷3Ö6ö×WFVB‚‚“Óç7FFRçfÇVSòæöfg6WDVFvTÆö÷4Væ&ÆVCÓÓ×G'VRbf6åF÷öÆöw•&Wf–WrçfÇVRbfÖöFRçfÇVSÓÓÒvRrbföfg6WDVFvTÆö÷5&VfÆ–v‡B†ÖW6‚çfÇVRÇ6VÂçfÇVR’¦6öç7Böfg6WDÆö÷4ÖF6†–æsÖ6ö×WFVB‚‚“Óç¶6öç7BCÖöfg6WDÆö÷4G&gBçfÇVS·&WGW&âBbf6äöfg6WDÆö÷2çfÇVRbfBç&Wf—6–öãÓÓ×7FFRçfÇVSòç&Wf—6–öâbfBæö&¦V7CÓÓÖæÖRçfÇVRbfBæ–G2æÆVæwFƒÓÓ×6VÂçfÇVRæÆVæwF‚bfBæ–G2æWfW'’‚†–BÆ’“Óæ–CÓÓ×6VÂçfÇVU¶•Ò—Ò¦gVæ7F–öâ÷Väöfg6WDÆö÷2‚—¶–b‚6äöfg6WDÆö÷2çfÇVWÇÆöfg6WDÆö÷4÷VâçfÇVWÇÆÖöFU–TÖöFÅ&W6VçB†fÇ6RÂvöfg6WBÖÆö÷2rÇG'VR—ÇÇgòæ†4w&"‚’—&WGW&âfÇ6S¶öfg6WDÆö÷4G&gBçfÇVS×¶ö&¦V7C¦æÖRçfÇVRÇ&Wf—6–öã§7FFRçfÇVRç&Wf—6–öâÆ–G3¥²ââç6VÂçfÇVU×Ó¶öfg6WD6VæGö–çBçfÇVSÖfÇ6S¶öfg6WDÆö÷4÷VâçfÇVS×G'VS·&WGW&âG'VWÐ¦gVæ7F–öâ6æ6VÄöfg6WDÆö÷2‚—¶öfg6WDÆö÷4÷VâçfÇVSÖfÇ6S¶öfg6WDÆö÷4G&gBçfÇVSÖçVÆÇÐ¦gVæ7F–öâÇ”öfg6WDÆö÷2‚—¶–b‚öfg6WDÆö÷4ÖF6†–ærçfÇVR—¶6æ6VÄöfg6WDÆö÷2‚“·&WGW&âfÇ6WÖ6öç7BCÖöfg6WDÆö÷4G&gBçfÇVRÆ3Ööfg6WD6VæGö–çBçfÇVS¶6æ6VÄöfg6WDÆö÷2‚“·&WGW&âVF—B‚vöfg6WEöVFvUöÆö÷2rÇ¶ÖöFS¢vRrÆ–G3¥²ââæBæ–G5ÒÆ6VæGö–çC¦7ÒÆBæö&¦V7B—Ð§vF6‚†öfg6WDÆö÷4ÖF6†–ærÆö³Óç¶–b†öfg6WDÆö÷4÷VâçfÇVRbbö²–6æ6VÄöfg6WDÆö÷2‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦6öç7BVç7V&F—f–FT÷Vã×&Vb†fÇ6R’ÇVç7V&F—f–FT—FW&F–öç3×&Vbƒ’ÇVç7V&F—f–FTG&gC×6†ÆÆ÷u&Vb†çVÆÂ¦6öç7B6åVç7V&F—f–FSÖ6ö×WFVB‚‚“Óç7FFRçfÇVSòçVç7V&F—f–FTVæ&ÆVCÓÓ×G'VRbf6åF÷öÆöw•&Wf–WrçfÇVRbfÖöFRçfÇVSÓÓÒvRrb`¢Æö6ÅF&vWBçfÇVRbgVæF–ætg&ÖRçfÇVSÓÓÖçVÆÂbgVç7V&F—f–FU&VfÆ–v‡B†ÖW6‚çfÇVRÇ6VÂçfÇVR’¦6öç7BVç7V&F—f–FTÖF6†–æsÖ6ö×WFVB‚‚“Óç¶6öç7BC×Vç7V&F—f–FTG&gBçfÇVP¢&WGW&âBbf6åVç7V&F—f–FRçfÇVRbfBç&Wf—6–öãÓÓ×7FFRçfÇVSòç&Wf—6–öâbfBæö&¦V7CÓÓÖæÖRçfÇVRb`¢Bæ–G2æÆVæwFƒÓÓ×6VÂçfÇVRæÆVæwF‚bfBæ–G2æWfW'’‚†–BÆ’“Óæ–CÓÓ×6VÂçfÇVU¶•Ò—Ò§vF6‚‡Vç7V&F—f–FTÖF6†–ærÆö³Óç¶–b‡Vç7V&F—f–FT÷VâçfÇVRbbö²—·Vç7V&F—f–FT÷VâçfÇVSÖfÇ6S·Vç7V&F—f–FTG&gBçfÇVSÖçVÆÃ·7FGW2çfÇVSÒ~YË®išþh‰n˜žXË®[{.XùŽXÉnûÈÎiÊ®XøÞ{¸nXˆbw×ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦gVæ7F–öâ÷VåVç7V&F—f–FR‚—°¢–b‚6åVç7V&F—f–FRçfÇVWÇÇVç7V&F—f–FT÷VâçfÇVWÇÆÖöFU–TÖöFÅ&W6VçB†fÇ6RÂwVç7V&F—f–FRrÇG'VR—ÇÇgòæ†4w&"‚’—&WGW&âfÇ6P¢Vç7V&F—f–FTG&gBçfÇVS×¶ö&¦V7C¦æÖRçfÇVRÇ&Wf—6–öã§7FFRçfÇVRç&Wf—6–öâÆ–G3¥²ââç6VÂçfÇVU×Ð¢Vç7V&F—f–FT—FW&F–öç2çfÇVSÓ·Vç7V&F—f–FT÷VâçfÇVS×G'VS·&WGW&âG'VP§Ð¦gVæ7F–öâ6æ6VÅVç7V&F—f–FR‚—·Vç7V&F—f–FT÷VâçfÇVSÖfÇ6S·Vç7V&F—f–FTG&gBçfÇVSÖçVÆÇÐ¦gVæ7F–öâÇ•Vç7V&F—f–FR‚—°¢–b‚Vç7V&F—f–FT÷VâçfÇVWÇÂVç7V&F—f–FTÖF6†–ærçfÇVWÇÂ³Ã%Òæ–æ6ÇVFW2‡Vç7V&F—f–FT—FW&F–öç2çfÇVR’—¶6æ6VÅVç7V&F—f–FR‚“·&WGW&âfÇ6WÐ¢6öç7BC×Vç7V&F—f–FTG&gBçfÇVS¶6æ6VÅVç7V&F—f–FR‚¢&WGW&âVF—B‚wVç7V&F—f–FRrÇ¶ÖöFS¢vRrÆ–G3¥²ââæBæ–G5ÒÆ—FW&F–öç3§Vç7V&F—f–FT—FW&F–öç2çfÇVWÒÆBæö&¦V7B§Ð¦6öç7BVFvTÖVçS×&Vb†çVÆÂ’ÆVFvTÖVçT'WGFöã×6†ÆÆ÷u&Vb†çVÆÂ¦6öç7BVFvTÖVçU66÷SÖ6ö×WFVB‚‚“Óæ6GW&TFVÆWFU66÷R‡¶Væ&ÆVC¦6åF÷öÆöw•&Wf–WrçfÇVRbfÖöFRçfÇVSÓÓÒvRrb`¢ÖW6‚çfÇVSòæö&¦V7D†–FFVâbbÆö6ÅF&vWBçfÇVRbgVæF–ætg&ÖRçfÇVSÓÓÖçVÆÂÆÖW6ƒ¦ÖW6‚çfÇVRÆö&¦V7C¦æÖRçfÇVRÀ¢&Wf—6–öã§7FFRçfÇVSòç&Wf—6–öâÆWö6ƒ§fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÇv÷&·76S§v÷&·76RçfÇVRÆÆö6ÅF&vWC¦Æö6ÅF&vWBçfÇVRÀ¢ö&¦V7E6VÆV7F–öã¦ö&¦V7E6VÆV7F–öâçfÇVRÆÖöFS¦ÖöFRçfÇVRÆ–G3§6VÂçfÇVWÒ’¦6öç7BVFvTÖVçT7F–öç3Ö6ö×WFVB‚‚“ÓæVFvTÖVçTÆÆ÷vVB†VFvTÖVçU66÷RçfÇVRÇ¶W‡G'VFS¦6äW‡G'VFRçfÇVRÆ&WfVÃ¦6ä&WfVÂçfÇVRÀ¢'&–FvS¦'&–FvTVFvTÆö÷4ÖVçTf–Æ&ÆRçfÇVWÇÆ6ä'&–FvU&–×2çfÇVRÇ67&Ws¦6å67&WrçfÇVRÆVFvU7Æ—C¦6äVFvU7Æ—BçfÇVRÇ&÷FFS¦6å&÷FFU6VÆV7FVDVFvRçfÇVRÆÆö÷¢Æö÷6öçFW‡BçfÇVRÆGG&–'WFS¦6äVFvT7&V6RçfÇVRÆfÆw3¦6äVFvU6†'çfÇVRÇVç7V&F—f–FS¦6åVç7V&F—f–FRçfÇVRÇ6†'æW74ævÆS¦6å6†'æW74ævÆRçfÇVRÆöfg6WDÆö÷3¦6äöfg6WDÆö÷2çfÇVRÆf–ÆÄ†öÆW3¦6äf–ÆÄ†öÆW2çfÇVRÆg&VW7G–ÆTVFvS¦g&VW7G–ÆTVFvU&VfÆ–v‡B†ÖW6‚çfÇVRÇ6VÂçfÇVR’ÆVFvT6öÆÆ6S¦VFvT6öÆÆ6U&VfÆ–v‡B†ÖW6‚çfÇVRÇ6VÂçfÇVR’Ç7V&F—f–FS§7V&F—f–FUv—&TÖVçTf–Æ&ÆRçfÇVRÇ7V&F—f–FTæF—fS§7V&F—f–FTÖW6„ÖVçTf–Æ&ÆRçfÇVWÒ’¦gVæ7F–öâVFvTÖVçTÖöFÅ&W6VçB‚—·&WGW&âÖöFU–TÖöFÅ&W6VçB†fÇ6RÂvVFvRr—ÇÇgòæ†4w&"‚—Ð¦gVæ7F–öâ6æ6VÄVFvTÖVçR†–çFVçB—¶–b†VFvTÖVçU&WVW7BçfÇVSÓÓÖ–çFVçB–VFvTÖVçU&WVW7BçfÇVSÖçVÆÇÐ§vF6‚…¶VFvTÖVçU66÷RÆVFvTÖVçT7F–öç2Æ6åVç7V&F—f–FRÆ6å6†'æW74ævÆRÆ6äöfg6WDÆö÷2Æ6äf–ÆÄ†öÆW2ÆVFvTÖVçTÖöFÅ&W6VçBÆ6ÖW&Ç&ö¦V7F–öåÒÂ…·66÷RÆÆÆ÷vVBÆ&Æö6¶VBÇf–WrÇ&ö¥Ò“Óç°¢6öç7B–çFVçCÖVFvTÖVçU&WVW7BçfÇVP¢–b†–çFVçBbb†&Æö6¶VGÇÇf–WrÓÖ–çFVçBçf–WwÇÇ&ö¢ÓÖ–çFVçBç&ö¦V7F–öçÇÂ6ÖTFVÆWFU66÷R†–çFVçBç66÷RÇ66÷R—ÇÆ–çFVçBæÆÆ÷vVBæ¦ö–â‚rÂr’ÓÖÆÆ÷vVBæ¦ö–â‚rÂr’’—°¢VFvTÖVçU&WVW7BçfÇVSÖçVÆÃ¶VFvTÖVçRçfÇVSòæ6Æ÷6R‡·&W7F÷&Tfö7W3¦fÇ6WÒ¢Ð§ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦gVæ7F–öâÆVæ6„VFvTÖVçR†6çf2Çö–çB—°¢6öç7B66÷SÖVFvTÖVçU66÷RçfÇVP¢–b‚6çf7ÇÂ66÷WÇÆVFvTÖVçU&WVW7BçfÇVWÇÆVFvTÖVçTÖöFÅ&W6VçB‚—ÇÂVFvTÖVçRçfÇVR—&WGW&âfÇ6P¢6öç7B–çFVçCÔö&¦V7Bæg&VW¦R‡·66÷RÆ6çf2Çf–Ws¦6ÖW&çfÇVRÇ&ö¦V7F–öã§&ö¦V7F–öâçfÇVRÆÆÆ÷vVC¤ö&¦V7Bæg&VW¦R…²ââæVFvTÖVçT7F–öç2çfÇVUÒ—Ò¢–b‚VFvTÖVçRçfÇVRæ÷VäB‡·f–Ww÷'C¦6çf2Æ6Æ–VçEƒ§ö–çCòç‚Æ6Æ–VçE“§ö–çCòç’À¢&WVW7C¦–çFVçBÆÖöFS¢vRrÆÆÆ÷vVC¦–çFVçBæÆÆ÷vVGÒ’—&WGW&âfÇ6P¢VFvTÖVçU&WVW7BçfÇVSÖ–çFVç@¢&WGW&âG'VP§Ð¦gVæ7F–öâ÷VäVFvTÖVçR†R—°¢6öç7B6çf3Ö†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r¢&WGW&â6ä÷VäVFvTÖVçR†RÆ6çf2’bfÆVæ6„VFvTÖVçR†6çf2Ç6æö–çFW"§Ð¢òòDôÒÖöæÇ’÷'FÇ2&R6†V6¶VBg&W6‚'’ÆVæ6‚ö66WBÂæ÷B66†VB–â6ö×WFVB'WGFöâ7FFRà¦6öç7BVFvTÖVçT'WGFöäF—6&ÆVCÖ6ö×WFVB‚‚“ÓâVFvTÖVçU66÷RçfÇVWÇÂVFvTÖVçU&WVW7BçfÇVWÇÆÖöFU–TÖöFÅ&W6VçB†fÇ6RÂvVFvRrÇG'VR’¦gVæ7F–öâ÷VäVFvTÖVçTg&öÔ'WGFöâ†R—°¢6öç7B6çf3Ö†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’Ç&V7CÖ6çf3òævWD&÷VæF–æt6Æ–VçE&V7B‚’Æ'WGFöãÖSòæ7W'&VçEF&vW@¢–b‚&V7GÇÂ'WGFöçÇÆ'WGFöâÓÖVFvTÖVçT'WGFöâçfÇVWÇÆ'WGFöâæF—6&ÆVGÇÆVFvTÖVçT'WGFöäF—6&ÆVBçfÇVR—&WGW&âfÇ6P¢6öç7B&÷VæG3Ö'WGFöâævWD&÷VæF–æt6Æ–VçE&V7B‚¢6öç7BƒÖRæFWF–ÃãbdçVÖ&W"æ—4f–æ—FR†Ræ6Æ–VçE‚“öRæ6Æ–VçEƒ¢†&÷VæG2æÆVgB¶&÷VæG2ç&–v‡B’ó ¢6öç7B“ÖRæFWF–ÃãbdçVÖ&W"æ—4f–æ—FR†Ræ6Æ–VçE’“öRæ6Æ–VçE“¢†&÷VæG2çF÷¶&÷VæG2æ&÷GFöÒ’ó ¢&WGW&âÆVæ6„VFvTÖVçR†6çf2Ç·ƒ¤ÖF‚æÖ‚‡&V7BæÆVgBÄÖF‚æÖ–â‡&V7Bç&–v‡BÇ‚’’Ç“¤ÖF‚æÖ‚‡&V7BçF÷ÄÖF‚æÖ–â‡&V7Bæ&÷GFöÒÇ’’—Ò§Ð¦7–æ2gVæ7F–öâ66WDVFvTÖVçR†¶–æBÆ–çFVçB—°¢–b‚–çFVçGÇÆVFvTÖVçU&WVW7BçfÇVRÓÖ–çFVçB—&WGW&âfÇ6P¢v—BæW‡EF–6²‚¢–b†VFvTÖVçU&WVW7BçfÇVRÓÖ–çFVçB—&WGW&âfÇ6P¢VFvTÖVçU&WVW7BçfÇVSÖçVÆÀ¢–b†VFvTÖVçTÖöFÅ&W6VçB‚—ÇÆ–çFVçBæ6çf2ÓÖ†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r—ÇÆ–çFVçBæ6çf2æ÷væW$Fö7VÖVçCòæ7F—fTVÆVÖVçBÓÖ–çFVçBæ6çf7ÇÀ¢–çFVçBçf–WrÓÖ6ÖW&çfÇVWÇÆ–çFVçBç&ö¦V7F–öâÓ×&ö¦V7F–öâçfÇVWÇÂ6ÖTFVÆWFU66÷R†–çFVçBç66÷RÆVFvTÖVçU66÷RçfÇVR—ÇÀ¢–çFVçBæÆÆ÷vVBæ–æ6ÇVFW2†¶–æB—ÇÂVFvTÖVçT7F–öç2çfÇVRæ–æ6ÇVFW2†¶–æB’—&WGW&âfÇ6P¢–b†¶–æCÓÓÒu5T$D•d”DRr—&WGW&â7V&F—f–FTÖW6„ÖVçTf–Æ&ÆRçfÇVSö÷Vå7V&F—f–FTÖW6‚‚“¦÷Vå7V&F—f–FUv—&R‚¢–b†¶–æCÓÓÒtU…E%TDRr—&WGW&â÷VäW‡G'VFR‚¢–b†¶–æCÓÓÒt$UdTÂr—&WGW&â÷Vä–ç6WB††÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’ÆfÇ6RÂv&WfVÅöVFvRr¢–b†¶–æCÓÓÒt%$”DtRr—&WGW&â'&–FvTVFvTÆö÷4ÖVçTf–Æ&ÆRçfÇVSö÷Vä'&–FvTVFvTÆö÷2‚“¦÷Vä'&–FvU&–×2‚¢–b†¶–æCÓÓÒu45$Urr—&WGW&â'Vå67&Wr‚¢–b†¶–æCÓÓÒtTDtUõ5Ä•Br—&WGW&â'VäVFvU7Æ—B‚¢–b†¶–æCÓÓÒu$õDDUô5rwÇÆ¶–æCÓÓÒu$õDDUô45rr—&WGW&â'Vå&÷FFU6VÆV7FVDVFvR†¶–æCÓÓÒu$õDDUô45rr¢–b†¶–æCÓÓÒtÄôõô5UBr—&WGW&âV–6´7WB‚¢–b†¶–æCÓÓÒtÔ$µôe$TU5E”ÄRwÇÆ¶–æCÓÓÒt4ÄT%ôe$TU5E”ÄRr—°¢–b‚g&VW7G–ÆTVFvU&VfÆ–v‡B†ÖW6‚çfÇVRÇ6VÂçfÇVR’—&WGW&âfÇ6P¢&WGW&âVF—B‚vg&VW7G–ÆUöVFvRrÇ¶ÖöFS¢vRrÆ–G3¥²ââç6VÂçfÇVUÒÆ6ÆV#¦¶–æCÓÓÒt4ÄT%ôe$TU5E”ÄRwÒÆæÖRçfÇVR¢Ð¢–b†¶–æCÓÓÒtTDtUô4ôÄÄ4Rr—°¢–b‚VFvT6öÆÆ6U&VfÆ–v‡B†ÖW6‚çfÇVRÇ6VÂçfÇVR’—&WGW&âfÇ6P¢&WGW&âVF—B‚vVFvUö6öÆÆ6RrÇ¶ÖöFS¢vRrÆ–G3¥²ââç6VÂçfÇVU×ÒÆæÖRçfÇVR¢Ð¢–b†¶–æCÓÓÒt$UdTÅõtT”t…Br—&WGW&â÷VäVFvT&WfVÅvV–v‡B‚¢–b†¶–æCÓÓÒt5$T4Rr—&WGW&â÷VäVFvT7&V6R‚¢–b†¶–æCÓÓÒuTå5T$D•d”DRr—&WGW&â÷VåVç7V&F—f–FR‚¢–b†¶–æCÓÓÒu4„%äU55ôätÄRr—&WGW&â÷Vå6†'æW74ævÆR‚¢–b†¶–æCÓÓÒtôde4UEôÄôõ2r—&WGW&â÷Väöfg6WDÆö÷2‚¢–b†¶–æCÓÓÒtd”ÄÅô„ôÄU2r—&WGW&â÷Väf–ÆÄ†öÆW2‚¢–b†¶–æCÓÓÒtÔ$µõ4TÒwÇÆ¶–æCÓÓÒt4ÄT%õ4TÒr—&WGW&â'VäVFvU6VÒ†¶–æCÓÓÒtÔ$µõ4TÒr¢–b†¶–æCÓÓÒtÔ$µõ4„%wÇÆ¶–æCÓÓÒt4ÄT%õ4„%r—&WGW&â'VäVFvU6†'†¶–æCÓÓÒtÔ$µõ4„%r¢&WGW&âfÇ6P§Ð ¢òòT““¢W†7BæF—fRf6RÖVçR÷&FW"ÂW†—7F–ærfÆ–FFVB&÷WFW2öæÇ’à¢òò7G&Â´bÖ’&VÆöærFòF†R'&÷w6W#²f6RÖFöÖ–â†VFW"fÆÆ&6²6†&W2F†R66÷Rà¦6öç7Bf6TÖVçS×&Vb†çVÆÂ’Æf6TÖVçT'WGFöã×6†ÆÆ÷u&Vb†çVÆÂ¦6öç7Bf6TÖVçU66÷SÖ6ö×WFVB‚‚“Óæ6GW&TFVÆWFU66÷R‡¶Væ&ÆVC¦6åF÷öÆöw•&Wf–WrçfÇVRbfÖöFRçfÇVSÓÓÒvbrb`¢ÖW6‚çfÇVSòæö&¦V7D†–FFVâbbÆö6ÅF&vWBçfÇVRbgVæF–ætg&ÖRçfÇVSÓÓÖçVÆÂÆÖW6ƒ¦ÖW6‚çfÇVRÆö&¦V7C¦æÖRçfÇVRÀ¢&Wf—6–öã§7FFRçfÇVSòç&Wf—6–öâÆWö6ƒ§fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÇv÷&·76S§v÷&·76RçfÇVRÆÆö6ÅF&vWC¦Æö6ÅF&vWBçfÇVRÀ¢ö&¦V7E6VÆV7F–öã¦ö&¦V7E6VÆV7F–öâçfÇVRÆÖöFS¦ÖöFRçfÇVRÆ–G3§6VÂçfÇVWÒ’¦6öç7B6ä6öçfW„‡VÆÃÖ6ö×WFVB‚‚“Óç7FFRçfÇVSòæ6öçfW„‡VÆÄVæ&ÆVCÓÓ×G'VRbf6åF÷öÆöw•&Wf–WrçfÇVRbfÖöFRçfÇVSÓÓÒwbrbf6öçfW„‡VÆÅ&VfÆ–v‡B†ÖW6‚çfÇVRÇ6VÂçfÇVR’¦gVæ7F–öâ'Vä6öçfW„‡VÆÂ‚—¶6öç7B66÷S×¶ö&¦V7C¦æÖRçfÇVRÇ&Wf—6–öã§7FFRçfÇVSòç&Wf—6–öâÆ–G3¥²ââç6VÂçfÇVUÒÆÖW6ƒ¦ÖW6‚çfÇVWÓ¶–b‚6ä6öçfW„‡VÆÂçfÇVR—&WGW&âfÇ6S¶æW‡EF–6²‚‚“Óç¶–b†6ä6öçfW„‡VÆÂçfÇVRbg66÷Rç&Wf—6–öãÓÓ×7FFRçfÇVSòç&Wf—6–öâbg66÷Ræö&¦V7CÓÓÖæÖRçfÇVRbg66÷RæÖW6ƒÓÓÖÖW6‚çfÇVRbg66÷Ræ–G2æÆVæwFƒÓÓ×6VÂçfÇVRæÆVæwF‚bg66÷Ræ–G2æWfW'’‚†–BÆ’“Óæ–CÓÓ×6VÂçfÇVU¶•Ò’–VF—B‚v6öçfW…ö‡VÆÂrÇ¶ÖöFS¢wbrÆ–G3¥²ââç66÷Ræ–G5×ÒÇ66÷Ræö&¦V7B—Ò“·&WGW&âG'VWÐ¦6öç7B–çFW'6V7Df6W4÷Vã×&Vb†fÇ6R’Æ–çFW'6V7E6W&FTÖöFS×&Vb‚tÄÂr’Æ–çFW'6V7EF‡&W6†öÆC×&Vbƒã’Æ–çFW'6V7E6öÇfW#×&Vb‚td5Br’Æ–çFW'6V7DG&gC×6†ÆÆ÷u&Vb†çVÆÂ¦6öç7B6ä–çFW'6V7Df6W3Ö6ö×WFVB‚‚“Óç7FFRçfÇVSòæ–çFW'6V7Df6W4Væ&ÆVCÓÓ×G'VRbf6åF÷öÆöw•&Wf–WrçfÇVRbfÖöFRçfÇVSÓÓÒvbrbf–çFW'6V7Df6W5&VfÆ–v‡B†ÖW6‚çfÇVRÇ6VÂçfÇVR’¦6öç7B–çFW'6V7DÖF6†–æsÖ6ö×WFVB‚‚“Óç¶6öç7BCÖ–çFW'6V7DG&gBçfÇVS·&WGW&âBbf6ä–çFW'6V7Df6W2çfÇVRbfBç&Wf—6–öãÓÓ×7FFRçfÇVSòç&Wf—6–öâbfBæö&¦V7CÓÓÖæÖRçfÇVRbfBæ–G2æÆVæwFƒÓÓ×6VÂçfÇVRæÆVæwF‚bfBæ–G2æWfW'’‚†–BÆ’“Óæ–CÓÓ×6VÂçfÇVU¶•Ò—Ò¦gVæ7F–öâ÷Vä–çFW'6V7Df6W2‚—¶–b‚6ä–çFW'6V7Df6W2çfÇVWÇÆ–çFW'6V7Df6W4÷VâçfÇVWÇÆÖöFU–TÖöFÅ&W6VçB†fÇ6RÂv–çFW'6V7BÖf6W2rÇG'VR—ÇÇgòæ†4w&"‚’—&WGW&âfÇ6S¶–çFW'6V7DG&gBçfÇVS×¶ö&¦V7C¦æÖRçfÇVRÇ&Wf—6–öã§7FFRçfÇVRç&Wf—6–öâÆ–G3¥²ââç6VÂçfÇVU×Ó¶–çFW'6V7E6W&FTÖöFRçfÇVSÒtÄÂs¶–çFW'6V7EF‡&W6†öÆBçfÇVSÓã¶–çFW'6V7E6öÇfW"çfÇVSÒtd5Bs¶–çFW'6V7Df6W4÷VâçfÇVS×G'VS·&WGW&âG'VWÐ¦gVæ7F–öâ6æ6VÄ–çFW'6V7Df6W2‚—¶–çFW'6V7Df6W4÷VâçfÇVSÖfÇ6S¶–çFW'6V7DG&gBçfÇVSÖçVÆÇÐ¦gVæ7F–öâÇ”–çFW'6V7Df6W2‚—¶–b‚–çFW'6V7DÖF6†–ærçfÇVWÇÂ²tÄÂrÂt5UBrÂtäôäRuÒæ–æ6ÇVFW2†–çFW'6V7E6W&FTÖöFRçfÇVR—ÇÂ²td5BrÂtU„5BuÒæ–æ6ÇVFW2†–çFW'6V7E6öÇfW"çfÇVR—ÇÂçVÖ&W"æ—4f–æ—FR†–çFW'6V7EF‡&W6†öÆBçfÇVR—ÇÆ–çFW'6V7EF‡&W6†öÆBçfÇVSÃÇÆ–çFW'6V7EF‡&W6†öÆBçfÇVSã—¶6æ6VÄ–çFW'6V7Df6W2‚“·&WGW&âfÇ6WÖ6öç7BCÖ–çFW'6V7DG&gBçfÇVRÆFF×¶ÖöFS¢vbrÆ–G3¥²ââæBæ–G5ÒÇ6W&FUöÖöFS¦–çFW'6V7E6W&FTÖöFRçfÇVRÇF‡&W6†öÆC¦–çFW'6V7EF‡&W6†öÆBçfÇVRÇ6öÇfW#¦–çFW'6V7E6öÇfW"çfÇVWÓ¶6æ6VÄ–çFW'6V7Df6W2‚“·&WGW&âVF—B‚v–çFW'6V7Eöf6W2rÆFFÆBæö&¦V7B—Ð§vF6‚†–çFW'6V7DÖF6†–ærÆö³Óç¶–b†–çFW'6V7Df6W4÷VâçfÇVRbbö²–6æ6VÄ–çFW'6V7Df6W2‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦6öç7B6ä&VWF–g”f6W3Ö6ö×WFVB‚‚“Óç7FFRçfÇVSòæ&VWF–g”f6W4Væ&ÆVCÓÓ×G'VRb`¢6åF÷öÆöw•&Wf–WrçfÇVRbfÖöFRçfÇVSÓÓÒvbrbbÆö6ÅF&vWBçfÇVRbgVæF–ætg&ÖRçfÇVSÓÓÖçVÆÂb`¢&VWF–g”f6W5&VfÆ–v‡B†ÖW6‚çfÇVRÇ6VÂçfÇVR’¦gVæ7F–öâ'Vä&VWF–g”f6W2‚—°¢6öç7B66÷SÖf6TÖVçU66÷RçfÇVP¢–b‚6ä&VWF–g”f6W2çfÇVWÇÂ66÷R—&WGW&âfÇ6P¢æW‡EF–6²‚‚“Óç¶–b‡6ÖTFVÆWFU66÷R‡66÷RÆf6TÖVçU66÷RçfÇVR’bf6ä&VWF–g”f6W2çfÇVR¢VF—B‚v&VWF–g•öf6W2rÇ¶ÖöFS¢vbrÆ–G3¥²ââç66÷Ræ–G5×ÒÇ66÷Ræö&¦V7B—Ò¢&WGW&âG'VP§Ð¦6öç7Bf6TÖVçT7F–öç3Ö6ö×WFVB‚‚“Óæf6TÖVçTÆÆ÷vVB†f6TÖVçU66÷RçfÇVRÇ¶W‡G'VFS¦6äW‡G'VFRçfÇVRÀ¢W‡G'VFTæ÷&ÖÇ3¢W‡G'VFTæ÷&ÖÇ4VÆ–v–&ÆRçfÇVRç66÷RÆ–æF—f–GVÄW‡G'VFS¢–æF—f–GVÄW‡G'VFTVÆ–v–&ÆRçfÇVRç66÷RÀ¢–ç6WC¦6ä–ç6WBçfÇVRÇö¶S¦6åö¶Tf6W2çfÇVRÇG&–æwVÆFS¦6åG&–æwVÆFTf6W2çfÇVRÇG&•—#¦6ä¦ö–åG&•—"çfÇVRÆ&VWF–g“¦6ä&VWF–g”f6W2çfÇVRÀ¢6öÆ–F–g“¢6öÆ–F–g”f6W4VÆ–v–&ÆRçfÇVRç66÷RÇ6†FS¦6äf6U6†F–ærçfÇVRÆ–çFW'6V7C¦6ä–çFW'6V7Df6W2çfÇVRÇv—&Vg&ÖS¦6åv—&Vg&ÖRçfÇVRÆ–çFW'6V7D&ööÆVã¦6ä–çFW'6V7D&ööÆVâçfÇVRÆw&–Df–ÆÃ¢w&–Df–ÆÄVÆ–v–&ÆRçfÇVRç66÷RÆ6öçfW„‡VÆÃ¦fÇ6RÆg&VW7G–ÆTf6S¦g&VW7G–ÆTf6U&VfÆ–v‡B†ÖW6‚çfÇVRÇ6VÂçfÇVR’ÆfW&vTæ÷&ÖÇ3¦fW&vTæ÷&ÖÇ5&VfÆ–v‡B†ÖW6‚çfÇVRÇ6VÂçfÇVR—Ò’¦gVæ7F–öâf6TÖVçTÖöFÅ&W6VçB‚—·&WGW&âÖöFU–TÖöFÅ&W6VçB†fÇ6RÂvf6Rr—ÇÇgòæ†4w&"‚—Ð¦gVæ7F–öâ6æ6VÄf6TÖVçR†–çFVçB—¶–b†f6TÖVçU&WVW7BçfÇVSÓÓÖ–çFVçB–f6TÖVçU&WVW7BçfÇVSÖçVÆÇÐ§vF6‚…¶f6TÖVçU66÷RÆf6TÖVçT7F–öç2Æ6ä&VWF–g”f6W2Æ6ä–çFW'6V7Df6W2Æf6TÖVçTÖöFÅ&W6VçBÆ6ÖW&Ç&ö¦V7F–öåÒÂ…·66÷RÆÆÆ÷vVBÆ&Æö6¶VBÇf–WrÇ&ö¥Ò“Óç°¢6öç7B–çFVçCÖf6TÖVçU&WVW7BçfÇVP¢–b†–çFVçBbb†&Æö6¶VGÇÇf–WrÓÖ–çFVçBçf–WwÇÇ&ö¢ÓÖ–çFVçBç&ö¦V7F–öçÇÂ6ÖTFVÆWFU66÷R†–çFVçBç66÷RÇ66÷R—ÇÆ–çFVçBæÆÆ÷vVBæ¦ö–â‚rÂr’ÓÖÆÆ÷vVBæ¦ö–â‚rÂr’’—°¢f6TÖVçU&WVW7BçfÇVSÖçVÆÃ¶f6TÖVçRçfÇVSòæ6Æ÷6R‡·&W7F÷&Tfö7W3¦fÇ6WÒ¢Ð§ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦gVæ7F–öâÆVæ6„f6TÖVçR†6çf2Çö–çB—°¢6öç7B66÷SÖf6TÖVçU66÷RçfÇVP¢–b‚6çf7ÇÂ66÷WÇÆf6TÖVçU&WVW7BçfÇVWÇÆf6TÖVçTÖöFÅ&W6VçB‚—ÇÂf6TÖVçRçfÇVR—&WGW&âfÇ6P¢6öç7B–çFVçCÔö&¦V7Bæg&VW¦R‡·66÷RÆ6çf2Çf–Ws¦6ÖW&çfÇVRÇ&ö¦V7F–öã§&ö¦V7F–öâçfÇVRÆÆÆ÷vVC¤ö&¦V7Bæg&VW¦R…²ââæf6TÖVçT7F–öç2çfÇVUÒ—Ò¢–b‚f6TÖVçRçfÇVRæ÷VäB‡·f–Ww÷'C¦6çf2Æ6Æ–VçEƒ§ö–çCòç‚Æ6Æ–VçE“§ö–çCòç’Ç&WVW7C¦–çFVçBÆÖöFS¢vbrÆÆÆ÷vVC¦–çFVçBæÆÆ÷vVGÒ’—&WGW&âfÇ6P¢f6TÖVçU&WVW7BçfÇVSÖ–çFVç@¢&WGW&âG'VP§Ð¦gVæ7F–öâ÷Väf6TÖVçR†R—°¢6öç7B6çf3Ö†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r¢&WGW&â6ä÷Väf6TÖVçR†RÆ6çf2’bfÆVæ6„f6TÖVçR†6çf2Ç6æö–çFW"§Ð¦6öç7Bf6TÖVçT'WGFöäF—6&ÆVCÖ6ö×WFVB‚‚“Óâf6TÖVçU66÷RçfÇVWÇÂf6TÖVçU&WVW7BçfÇVWÇÆÖöFU–TÖöFÅ&W6VçB†fÇ6RÂvf6RrÇG'VR’¦gVæ7F–öâ÷Väf6TÖVçTg&öÔ'WGFöâ†R—°¢6öç7B6çf3Ö†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’Ç&V7CÖ6çf3òævWD&÷VæF–æt6Æ–VçE&V7B‚’Æ'WGFöãÖSòæ7W'&VçEF&vW@¢–b‚&V7GÇÂ'WGFöçÇÆ'WGFöâÓÖf6TÖVçT'WGFöâçfÇVWÇÆ'WGFöâæF—6&ÆVGÇÆf6TÖVçT'WGFöäF—6&ÆVBçfÇVR—&WGW&âfÇ6P¢6öç7B&÷VæG3Ö'WGFöâævWD&÷VæF–æt6Æ–VçE&V7B‚¢6öç7BƒÖRæFWF–ÃãbdçVÖ&W"æ—4f–æ—FR†Ræ6Æ–VçE‚“öRæ6Æ–VçEƒ¢†&÷VæG2æÆVgB¶&÷VæG2ç&–v‡B’ó ¢6öç7B“ÖRæFWF–ÃãbdçVÖ&W"æ—4f–æ—FR†Ræ6Æ–VçE’“öRæ6Æ–VçE“¢†&÷VæG2çF÷¶&÷VæG2æ&÷GFöÒ’ó ¢&WGW&âÆVæ6„f6TÖVçR†6çf2Ç·ƒ¤ÖF‚æÖ‚‡&V7BæÆVgBÄÖF‚æÖ–â‡&V7Bç&–v‡BÇ‚’’Ç“¤ÖF‚æÖ‚‡&V7BçF÷ÄÖF‚æÖ–â‡&V7Bæ&÷GFöÒÇ’’—Ò§Ð¦7–æ2gVæ7F–öâ66WDf6TÖVçR†¶–æBÆ–çFVçB—°¢–b‚–çFVçGÇÆf6TÖVçU&WVW7BçfÇVRÓÖ–çFVçB—&WGW&âfÇ6P¢v—BæW‡EF–6²‚¢–b†f6TÖVçU&WVW7BçfÇVRÓÖ–çFVçB—&WGW&âfÇ6P¢f6TÖVçU&WVW7BçfÇVSÖçVÆÀ¢–b†f6TÖVçTÖöFÅ&W6VçB‚—ÇÆ–çFVçBæ6çf2ÓÖ†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r—ÇÆ–çFVçBæ6çf2æ÷væW$Fö7VÖVçCòæ7F—fTVÆVÖVçBÓÖ–çFVçBæ6çf7ÇÀ¢–çFVçBçf–WrÓÖ6ÖW&çfÇVWÇÆ–çFVçBç&ö¦V7F–öâÓ×&ö¦V7F–öâçfÇVWÇÂ6ÖTFVÆWFU66÷R†–çFVçBç66÷RÆf6TÖVçU66÷RçfÇVR—ÇÀ¢–çFVçBæÆÆ÷vVBæ–æ6ÇVFW2†¶–æB—ÇÂf6TÖVçT7F–öç2çfÇVRæ–æ6ÇVFW2†¶–æB’—&WGW&âfÇ6P¢–b†¶–æCÓÓÒtU…E%TDRr—&WGW&â÷VäW‡G'VFR‚¢–b†¶–æCÓÓÒtU…E%TDUôäõ$ÔÅ2r—&WGW&â÷VäW‡G'VFTæ÷&ÖÇ2‚¢–b†¶–æCÓÓÒtU…E%TDUô”äD•d”ETÂr—&WGW&â÷Vä–æF—f–GVÄW‡G'VFR‚¢–b†¶–æCÓÓÒt”å4UBr—&WGW&â÷Vä–ç6WB††÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’ÆfÇ6R¢–b†¶–æCÓÓÒuô´Rr—&WGW&â'Våö¶Tf6W2‚¢–b†¶–æCÓÓÒut•$Te$ÔRr—&WGW&â'Våv—&Vg&ÖR‚¢–b†¶–æCÓÓÒt”åDU%4T5Eô$ôôÄTâr—&WGW&â'Vä–çFW'6V7D&ööÆVâ‚¢–b†¶–æCÓÓÒt$TUD”e•ôd”ÄÂr—&WGW&â'Vä&VWF–g”f6W2‚¢–b†¶–æCÓÓÒt”åDU%4T5Br—&WGW&â÷Vä–çFW'6V7Df6W2‚¢–b†¶–æCÓÓÒt4ôådU…ô…TÄÂr—&WGW&â'Vä6öçfW„‡VÆÂ‚¢–b†¶–æCÓÓÒuE$”äuTÄDRr—&WGW&â÷VåG&–æwVÆFTf6W2‚¢–b†¶–æCÓÓÒuE$•5õDõõTE2r—&WGW&â÷Vä¦ö–åG&•—"‚¢–b†¶–æCÓÓÒu4ôÄ”D”e’r—&WGW&â÷Vå6öÆ–F–g”f6W2‚¢–b†¶–æCÓÓÒtd”ÄÅôu$”Br—&WGW&â÷Väw&–Df–ÆÂ‚¢–b†¶–æCÓÓÒtÔ$µôe$TU5E”ÄUôd4RwÇÆ¶–æCÓÓÒt4ÄT%ôe$TU5E”ÄUôd4Rr—°¢–b‚g&VW7G–ÆTf6U&VfÆ–v‡B†ÖW6‚çfÇVRÇ6VÂçfÇVR’—&WGW&âfÇ6P¢&WGW&âVF—B‚vg&VW7G–ÆUöf6RrÇ¶ÖöFS¢vbrÆ–G3¥²ââç6VÂçfÇVUÒÆ6ÆV#¦¶–æCÓÓÒt4ÄT%ôe$TU5E”ÄUôd4RwÒÆæÖRçfÇVR¢Ð¢–b†¶–æCÓÓÒtdU$tUôäõ$ÔÅ2r—°¢–b‚fW&vTæ÷&ÖÇ5&VfÆ–v‡B†ÖW6‚çfÇVRÇ6VÂçfÇVR’—&WGW&âfÇ6P¢&WGW&âVF—B‚vfW&vUöæ÷&ÖÇ2rÇ¶ÖöFS¢vbrÆ–G3¥²ââç6VÂçfÇVUÒÆfW&vUG—S¢t5U5DôÕôäõ$ÔÂrÇvV–v‡C£SÇF‡&W6†öÆC¢ãÒÆæÖRçfÇVR¢Ð¢–b†¶–æCÓÓÒu4„DUõ4ÔôõD‚wÇÆ¶–æCÓÓÒu4„DUôdÄBr—&WGW&â'Väf6U6†F–ær†¶–æCÓÓÒu4„DUõ4ÔôõD‚r¢&WGW&âfÇ6P§Ð ¢òò4õ$S2W‡Æ–6—Bö&¦V7BÖFVÆWFR6öæf—&ÖF–öã²4õ$SBÖFW&–Â&W6W'fRW6W26W&FR&ööbæBW‡Æ–6—BöÆ–7’à¢òòÖFW&–Â×&W6W'fR6&–Æ—G’—2v—F††VÆBv†VâV—F†W"¶–ÆÂ7v—F6‚—27F—fRà¢òò6W&FRg&öÒÖW6‚ÖVÆVÖVçB‚ÖVçRà¦6öç7Bö&¦V7DFVÆWFU6W76–öã×6†ÆÆ÷u&Vb†çVÆÂ’Æö&¦V7DFVÆWFU&ööc×6†ÆÆ÷u&Vb†çVÆÂ’Æö&¦V7DFVÆWFU7FvS×&Vb‚rr¦6öç7Bö&¦V7DFVÆWFTvVæW&F–öã×&Vbƒ’Æö&¦V7DFVÆWFU6WVVæ6S×&Vbƒ¦ÆWBö&¦V7DFVÆWFU&V6V—DvVæW&F–öãÓ ¦gVæ7F–öâö&¦V7DFVÆWFT6ö×WF–ær†ÆÆ÷u6V&6ƒÖfÇ6RÆÆÆ÷tö&¦V7D6öçFW‡CÖfÇ6R—°¢&WGW&â6öÆÆ6T÷VâçfÇVWÇÆFVÆWFTÆö÷'W7’çfÇVWÇÂv—&U&Wf–Wt÷væW"çfÇVWÇÂ‚ÆÆ÷tö&¦V7D6öçFW‡Bbfö&¦V7D6öçFW‡E&WVW7BçfÇVR—ÇÇö–çFW$FE&WVW7BçfÇVWÇÇö–çFW$FDÖVçRçfÇVSòæ—4÷Vâ‚—ÇÇf–Wu–U&WVW7BçfÇVWÇÇ—f÷E–U&WVW7BçfÇVWÇÆÖW&vTÖVçU&WVW7BçfÇVWÇÀ¢FVÆWFTÖVçU&WVW7BçfÇVWÇÇ6–Ö–Æ$ÖVçU&WVW7BçfÇVWÇÆVFvTÖVçU&WVW7BçfÇVWÇÆf6TÖVçU&WVW7BçfÇVWÇÇfW'FW„ÖVçU&WVW7BçfÇVWÇÆ&VF–ÆörçfÇVWÇÆVFvTÆVæwF„F–ÆörçfÇVWÇÆVFvTF—&V7F–öäF–ÆörçfÇVWÇÆVFvTf6T6÷VçDF–ÆörçfÇVWÇÀ¢FDF–ÆörçfÇVWÇÇ&–Ö—F—fT†V–v‡DG&gBçfÇVWÇÇ&Vv–öåVæF–ærçfÇVWÇÆÖöFVÆ–ætÖVçRçfÇVWÇÆÖW6„6öçFW‡D÷VâçfÇVWÇÆF–ÖVç6–öäF–ÆörçfÇVWÇÆ—FVÔ6VçFW$F–ÆörçfÇVWÇÆ'•6–FW4F–ÆörçfÇVWÇÀ¢We6Ö'D÷VâçfÇVWÇÇWe&ö¦V7F–öä÷VâçfÇVWÇÇWdÆ–v‡FÖ÷VâçfÇVWÇÇWef–Wu&ö¦V7D÷VâçfÇVWÇÇWdföÆÆ÷t÷VâçfÇVWÇÇWeVçw&÷VâçfÇVWÇÇWd7&VFT÷VâçfÇVWÇÇWd7F—fFT÷VâçfÇVWÇÇWe6´÷VâçfÇVWÇÇWdfW&vT÷VâçfÇVWÇÇWe&VæÖT÷VâçfÇVWÇÇWe–ä÷VâçfÇVWÇÇWe&W6WD÷VâçfÇVWÇÀ¢ÖFW&–Ä7&VFT÷VâçfÇVWÇÆÖFW&–Ä6öÆ÷$÷VâçfÇVWÇÆÖFW&–ÄGF6„÷VâçfÇVWÇÆÖFW&–Ä7&VFT&–æD÷VâçfÇVWÇÆÖFW&–Ä&–æD÷VâçfÇVWÇÆÖFW&–Å&VÖ÷fT÷VâçfÇVWÇÆÖFW&–Å&VæÖT÷VâçfÇVWÇÆÖFW&–ÄÆ–æ´ÖöFT÷VâçfÇVWÇÀ¢GWÆ–6FUÆ6VÖVçBçfÇVWÇÆW‡G'VFTvW7GW&RçfÇVWÇÆ–ç6WDvW7GW&RçfÇVWÇÇ6Æ–FUfW'FW„vW7GW&RçfÇVWÇÇ&÷÷'F–öæÅ6W76–öâçfÇVWÇÆ¶æ–fU66÷RçfÇVWÇÀ¢–ç6WD7F—fRçfÇVWÇÆW‡G'VFT7F—fRçfÇVWÇÇ6Æ–FUfW'FW„7F—fRçfÇVWÇÆGWÆ–6FTVÆVÖVçG47F—fRçfÇVWÇÀ¢&—6V7D÷VâçfÇVWÇÇ7F6µ—$÷VâçfÇVWÇÆæÖVD&ÆVæD÷VâçfÇVWÇÆÖW6„f÷&ÖDW‡÷'D÷VâçfÇVWÇÆvÇFdW‡÷'D÷VâçfÇVWÇÂ‚ÆÆ÷u6V&6‚bf÷6V&6„÷VâçfÇVR—ÇÇf–Wu6fT÷VâçfÇVWÇÇ6Æ–FUfW'FW„÷VâçfÇVWÇÇ6W&FTF–ÆörçfÇVWÇÆ¦ö–äF–ÆörçfÇVWÇÀ¢GWÆ–6FTF–ÆörçfÇVWÇÇ&VæÖTF–ÆörçfÇVWÇÆÇ•G&ç6f÷&ÔF–ÆörçfÇVWÇÆ÷&–v–äF–ÆörçfÇVWÇÇ6–ævÆUW6W$F–ÆörçfÇVWÇÆæ÷&ÖÇ4F–ÆörçfÇVWÇÇ7Æ—DF–ÆörçfÇVWÇÆ'&–FvTF–ÆörçfÇVWÇÆf–ÆÄF–ÆörçfÇVWÇÀ¢w&–Df–ÆÄ÷VâçfÇVWÇÇfW'FW„&WfVÄ÷VâçfÇVWÇÆ–æF—f–GVÄW‡G'VFT÷VâçfÇVWÇÆ–æF—f–GVÄ–ç6WD÷VâçfÇVWÇÆ6†V6¶W$÷VâçfÇVWÇÇ6‡&–æ´fGFVä÷VâçfÇVWÇÇG&–æwVÆFTF–ÆörçfÇVWÇÇG&•—$F–ÆörçfÇVWÇÀ¢&¶T&ööÆVäF–ÆörçfÇVWÇÆ&¶TÖ—'&÷$F–ÆörçfÇVWÇÆW‡G'VFTF–ÆörçfÇVWÇÆGWÆ–6FTVÆVÖVçG4F–ÆörçfÇVWÇÇ6†FTÖVçRçfÇVWÇÇ6öÆ–D6öÆ÷$÷VâçfÇVWÇÇ7†W&T÷VâçfÇVWÇÀ¢W‡G'VFTæ÷&ÖÇ4÷VâçfÇVWÇÇ7Æ—DæöçÆæ$÷VâçfÇVWÇÆFVÆWFTÆö÷6T÷VâçfÇVWÇÆFVvVæW&FTF—76öÇfT÷VâçfÇVWÇÇ6öÆ–F–g”f6W4÷VâçfÇVWÇÇ7–åv—&T÷VâçfÇVWÇÆ÷WG6WD÷VâçfÇVWÇÀ¢fW'FW„7&V6T÷VâçfÇVWÇÆ–çFW'6V7Df6W4÷VâçfÇVWÇÆf–ÆÄ†öÆW4÷VâçfÇVWÇÇ6†'æW74ævÆT÷VâçfÇVWÇÆöfg6WDÆö÷4÷VâçfÇVWÇÇVç7V&F—f–FT÷VâçfÇVWÇÆVFvT7&V6T÷VâçfÇVWÇÆF—76öÇfUfW'F–6W4÷VâçfÇVWÇÇ7–ÖÖWG&—¦T÷VâçfÇVWÇÆÆ–Ö—FVDF—76öÇfT÷VâçfÇVWÇÇ6†'F–ÆörçfÇVWÇÆÖ—'&÷$F–ÆörçfÇVWÇÇ6æF–ÆörçfÇVWÇÆ–ç6WDF–ÆörçfÇVWÇÆ7W'6÷$F–ÆörçfÇVWÇÇvVÆDF–ÆörçfÇVWÇÆF—76öÇfTF–ÆörçfÇVWÇÆF—76öÇfTf6W4F–ÆörçfÇVWÇÆFVÆWFTF–ÆörçfÇVWÇÆ&ööÅ&Wf–WtF–ÆörçfÇVWÇÀ¢gòæ†4w&"‚—ÇÇgòæ—4Æ76õ6VÆV7F–æsòâ‚—ÇÇgòæ—46—&6ÆU6VÆV7F–æsòâ‚§Ð¦gVæ7F–öâö&¦V7DFVÆWFTÆ—fU7FFR†ÆÆ÷t'W7“ÖfÇ6RÆÆÆ÷u6V&6ƒÖfÇ6RÆÆÆ÷tö&¦V7D6öçFW‡CÖfÇ6R—°¢&WGW&â¶Væ&ÆVC§7FFRçfÇVSòæö&¦V7DFVÆWFTVæ&ÆVCÓÓ×G'VRbföæÆ–æRçfÇVRbb†ÆÆ÷t'W7—ÇÂ'W7’çfÇVR’b`¢ö&¦V7E–6¶VBçfÇVRbbÖöFVÄÆö6¶VBçfÇVRbb&VDöæÇ”ö&¦V7BçfÇVRbb&Wf–Wv–ærçfÇVRbgVæF–ætg&ÖRçfÇVSÓÓÖçVÆÂb`¢–ä6ÖW&çfÇVRbbÆö6ÅF&vWBçfÇVRbbçVÖW&–5G&ç6f÷&ÒçfÇVRbgFööÂçfÇVSÓÓÒw6VÆV7Brbbö&¦V7DFVÆWFT6ö×WF–ær†ÆÆ÷u6V&6‚ÆÆÆ÷tö&¦V7D6öçFW‡B’À¢ÖFW&–Å&W6W'fTVæ&ÆVC§7FFRçfÇVSòæÖFW&–Å&W6W'fTVæ&ÆVCÓÓ×G'VRÀ¢7FFS§7FFRçfÇVRÆö&¦V7C¦æÖRçfÇVRÆF—7Æ“¦F—7Æ’çfÇVRÇ6VÆV7F–öã¦ö&¦V7E6VÆV7F–öâçfÇVRÆÖW6ƒ¦ÖW6‚çfÇVRÀ¢v÷&·76S§v÷&·76RçfÇVRÆWö6ƒ§fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÆvVæW&F–öã¦ö&¦V7DFVÆWFTvVæW&F–öâçfÇVRÆ6ÖW&¦6ÖW&çfÇVRÇ&ö¦V7F–öã§&ö¦V7F–öâçfÇVWÐ§Ð¦6öç7Bö&¦V7DFVÆWFU66÷SÖ6ö×WFVB‚‚“Óæ6GW&Tö&¦V7DFVÆWFU66÷R†ö&¦V7DFVÆWFTÆ—fU7FFR‚’’¦6öç7B6äö&¦V7DFVÆWFTg&öÕ6V&6ƒÖ6ö×WFVB‚‚“Óâ6GW&Tö&¦V7DFVÆWFU66÷R†ö&¦V7DFVÆWFTÆ—fU7FFR†fÇ6RÇG'VR’’¦gVæ7F–öâ6æ6VÄö&¦V7DFVÆWFU&W6W'fU&ööb‡66÷RÇ&ööbÇ6WVVæ6R—°¢6öç7B&WVW7CÖö&¦V7DFVÆWFU&W6W'fT6æ6VÄ6öÖÖæB‡66÷RÇ&ööbÇ6WVVæ6R¢–b‚&WVW7B—&WGW&à¢òòÖF6†–ærFö¶Vâ÷6WVVæ6RöæÇ’âFVÆ–VB6æ6VÂ6ææ÷B&WF—&RæWvW ¢òòæF—fR&ööbÂæ÷"FöW26æ6VÆÆF–öâWfW"6ÆÂâVF—BVæGö–çBà¢fö–B’‚rö’ö6æ6VÂÖÖFW&–Â×&W6W'fRÖFVÆWFRrÇ¶ÖWF†öC¢uõ5BrÆ†VFW'3§²t6öçFVçBÕG—Rs¢vÆ–6F–öâö§6öârÂu‚ÔÖöFVÆW"ÕFö¶Vâs¦WF‡ÒÀ¢&öG“¤¥4ôâç7G&–æv–g’‡&WVW7B—Ò’æ6F6‚‚‚“Óç·Ò§Ð¦gVæ7F–öâ6Æ÷6Tö&¦V7DFVÆWFR‚—°¢–b‚ö&¦V7DFVÆWFT÷VâçfÇVRbbö&¦V7DFVÆWFU6W76–öâçfÇVR—&WGW&âfÇ6P¢6öç7B66÷SÖö&¦V7DFVÆWFU6W76–öâçfÇVRÇ&ööcÖö&¦V7DFVÆWFU&ööbçfÇVRÇ6WVVæ6SÖö&¦V7DFVÆWFU6WVVæ6RçfÇVP¢ö&¦V7DFVÆWFT÷VâçfÇVSÖfÇ6S¶ö&¦V7DFVÆWFU6W76–öâçfÇVSÖçVÆÃ¶ö&¦V7DFVÆWFU&ööbçfÇVSÖçVÆÀ¢ö&¦V7DFVÆWFTvVæW&F–öâçfÇVR²°¢7FGW2çfÇVSÒ~[{.XùnkhŽZûž‹XŠ™šNûÉ¾iÊ®XižXZ^ZÙŽj2p¢–b‡66÷SòæÖFW&–Â–6æ6VÄö&¦V7DFVÆWFU&W6W'fU&ööb‡66÷RÇ&ööbÇ6WVVæ6R¢&WGW&âG'VP§Ð¦gVæ7F–öâ&WGW&äö&¦V7DFVÆWFTfö7W2†R—°¢Rç&WfVçDFVfVÇB‚¢–b‚ö–çFW$FDÖöFÅ&W6VçB‚’–†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ§Ð§vF6‚†ö&¦V7DFVÆWFU66÷RÆg&W6ƒÓç°¢–b†ö&¦V7DFVÆWFU6W76–öâçfÇVRbb6ÖTö&¦V7DFVÆWFU66÷R†ö&¦V7DFVÆWFU6W76–öâçfÇVRÆg&W6‚’–6Æ÷6Tö&¦V7DFVÆWFR‚§ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚‚‚“Óå·7FFRçfÇVRÆæÖRçfÇVRÆF—7Æ’çfÇVRÇv÷&·76RçfÇVRÇfW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÆö&¦V7E6VÆV7F–öâçfÇVRÆÖW6‚çfÇVRÀ¢FööÂçfÇVRÇVæF–ætg&ÖRçfÇVRÇ&Wf–Wv–ærçfÇVRÆ–ä6ÖW&çfÇVRÆÆö6ÅF&vWBçfÇVRÆçVÖW&–5G&ç6f÷&ÒçfÇVRÀ¢6ÖW&çfÇVRÇ&ö¦V7F–öâçfÇVRÆö&¦V7DFVÆWFT6ö×WF–ær‚’Æö&¦V7DFVÆWFTvVæW&F–öâçfÇVUÒÂ‚“Óç°¢ö&¦V7DFVÆWFU&V6V—DvVæW&F–öâ²°¢–b†ö&¦V7DFVÆWFT÷VâçfÇVRbfö&¦V7DFVÆWFU6W76–öâçfÇVRb`¢6ÖTö&¦V7DFVÆWFU66÷R†ö&¦V7DFVÆWFU6W76–öâçfÇVRÆ6GW&Tö&¦V7DFVÆWFU66÷R†ö&¦V7DFVÆWFTÆ—fU7FFR‚’’’–6Æ÷6Tö&¦V7DFVÆWFR‚§ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦7–æ2gVæ7F–öâ6†V6´ö&¦V7DFVÆWFR‡66÷RÇ6WVVæ6R—°¢6öç7B&WVW7CÖö&¦V7DFVÆWFU&VfÆ–v‡D6öÖÖæB‡66÷RÆö&¦V7DFVÆWFTÆ—fU7FFR‚’Ç6WVVæ6R¢–b‚&WVW7B—&WGW&à¢G'—°¢6öç7B&W7VÇCÖv—B’‡66÷RæÖFW&–Ãòrö’÷&VfÆ–v‡BÖÖFW&–Â×&W6W'fRÖFVÆWFRs¢rö’÷&VfÆ–v‡BÖö&¦V7BÖFVÆWFRrÀ¢¶ÖWF†öC¢uõ5BrÆ†VFW'3§²t6öçFVçBÕG—Rs¢vÆ–6F–öâö§6öârÂu‚ÔÖöFVÆW"ÕFö¶Vâs¦WF‡ÒÆ&öG“¤¥4ôâç7G&–æv–g’‡&WVW7B—Ò¢–b‚ö&¦V7DFVÆWFT÷VâçfÇVWÇÆö&¦V7DFVÆWFU6W76–öâçfÇVRÓ×66÷WÇÆö&¦V7DFVÆWFU6WVVæ6RçfÇVRÓ×6WVVæ6WÇÀ¢6ÖTö&¦V7DFVÆWFU66÷R‡66÷RÆö&¦V7DFVÆWFU66÷RçfÇVR’—°¢–b‡66÷RæÖFW&–Â–6æ6VÄö&¦V7DFVÆWFU&W6W'fU&ööb‡66÷RÇ&W7VÇBÇ6WVVæ6R¢&WGW&à¢Ð¢–b‚fÆ–Dö&¦V7DFVÆWFU&VfÆ–v‡B‡&W7VÇBÇ66÷RÇ6WVVæ6R’—¶ö&¦V7DFVÆWFU7FvRçfÇVSÒ~XéþyIþš(Nj8Y¹îhš~KˆÞKˆˆ{NûÉ¾KˆÞXúþXŠ™šBs·&WGW&çÐ¢ö&¦V7DFVÆWFU&ööbçfÇVS×66÷RæÖFW&–Ãôö&¦V7Bæg&VW¦R‡²ââç&W7VÇBÆÖFW&–Ã¤ö&¦V7Bæg&VW¦R‡²ââç&W7VÇBæÖFW&–ÇÒ—Ò“¤ö&¦V7Bæg&VW¦R‡&W7VÇB¢ö&¦V7DFVÆWFU7FvRçfÇVS×66÷RæÖFW&–Ãð¢~XéþyIþš(Nj8˜	®‹ø~8.Xú®iÈžiˆîzî˜žhºž(	ÎXŠ™šNZûž‹[›nKùÞyYžiÙ‹JŽûÈ„f¶RW6W.ûÈž(	Þh˜ÞXižXZ^ûÉ¾XùnkhŽKˆÞKúîiKžšžyºî8"s ¢~XéþyIþš(Nj8˜	®‹ø~8.zîŠêNYîh˜ÞXŠ™šN[›nXižXZ^ZÙŽj>ûÉ¾XùnkhŽKˆÞKúîiKžšžyºî8"p¢Ö6F6‚†W'&÷"—°¢–b†ö&¦V7DFVÆWFT÷VâçfÇVRbfö&¦V7DFVÆWFU6W76–öâçfÇVSÓÓ×66÷Rbfö&¦V7DFVÆWFU6WVVæ6RçfÇVSÓÓ×6WVVæ6R—°¢ö&¦V7DFVÆWFU&ööbçfÇVSÖçVÆÃ¶ö&¦V7DFVÆWFU7FvRçfÇVSÖW'&÷#òæÖW76vWÇÂ~XéþyIþš(Nj8iÊ®˜	®‹ø~ûÉ¾KˆÞXúþXŠ™šBp¢Ð¢Ð§Ð¦gVæ7F–öâ÷Väö&¦V7DFVÆWFR‚—°¢–b‚ö&¦V7DFVÆWFU66÷RçfÇVWÇÆö&¦V7DFVÆWFT÷VâçfÇVWÇÇö–çFW$FDÖöFÅ&W6VçB‚’—&WGW&âfÇ6P¢ö&¦V7DFVÆWFTvVæW&F–öâçfÇVR²°¢6öç7B66÷SÖö&¦V7DFVÆWFU66÷RçfÇVP¢–b‚66÷R—&WGW&âfÇ6P¢ö&¦V7DFVÆWFU6W76–öâçfÇVS×66÷S¶ö&¦V7DFVÆWFU&ööbçfÇVSÖçVÆÃ¶ö&¦V7DFVÆWFT÷VâçfÇVS×G'VP¢ö&¦V7DFVÆWFU7FvRçfÇVSÒ~jÚ>YÊŽjŽš¨ÎXéþyIþZûž‹Y(ÎKéÞ‹YnX[>{;¾(
bp¢6öç7B6WVVæ6SÒ²¶ö&¦V7DFVÆWFU6WVVæ6RçfÇVP¢fö–B6†V6´ö&¦V7DFVÆWFR‡66÷RÇ6WVVæ6R¢&WGW&âG'VP§Ð¦gVæ7F–öâÆVæ6„ö&¦V7DFVÆWFTg&öÔÖVçR‚—°¢ÖVçV&%fÇVRçfÇVSÒrp¢æW‡EF–6²‚‚“Óç¶†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ“¶÷Väö&¦V7DFVÆWFR‚—Ò§Ð¦7–æ2gVæ7F–öâ6öæf—&Ôö&¦V7DFVÆWFR†6GW&VB—°¢6öç7B·66÷RÇ&ööbÇ6WVVæ6RÆ6†ö–6WÓÖ6GW&VCó÷·Ð¢–b‚ö&¦V7DFVÆWFT÷VâçfÇVWÇÆö&¦V7DFVÆWFU6W76–öâçfÇVRÓ×66÷WÇÆö&¦V7DFVÆWFU&ööbçfÇVRÓ×&öögÇÆö&¦V7DFVÆWFU6WVVæ6RçfÇVRÓ×6WVVæ6R—&WGW&âfÇ6P¢6öç7B6öç6VçC×66÷SòæÖFW&–Ãö6†ö–6S§G'VP¢6öç7B&WVW7CÖ6öæf—&ÖVDö&¦V7DFVÆWFT6öÖÖæB‡66÷RÆö&¦V7DFVÆWFTÆ—fU7FFR‚’Ç&ööbÇ6WVVæ6RÆ6öç6VçB¢–b‚&WVW7B—&WGW&âfÇ6P¢6öç7B&V6V—DvVæW&F–öãÖö&¦V7DFVÆWFU&V6V—DvVæW&F–öà¢ö&¦V7DFVÆWFU6W76–öâçfÇVSÖçVÆÃ¶ö&¦V7DFVÆWFU&ööbçfÇVSÖçVÆÃ¶ö&¦V7DFVÆWFT÷VâçfÇVSÖfÇ6P¢&WGW&âVF—B‡&WVW7Bæ÷Ç&WVW7BæFFÇ&WVW7Bæö&¦V7BÇ·66÷RÇ&ööbÇ6WVVæ6RÇ&V6V—DvVæW&F–öâÆ6†ö–6S¦6öç6VçGÒ§Ð¦gVæ7F–öâö&¦V7DFVÆWFT–çFW''WB‚—¶–b†ö&¦V7DFVÆWFT÷VâçfÇVR–6Æ÷6Tö&¦V7DFVÆWFR‚“¶VÇ6Rö&¦V7DFVÆWFU&V6V—DvVæW&F–öâ²·Ð¦öåVæÖ÷VçFVB‚‚“Óç¶ö&¦V7DFVÆWFT–çFW''WB‚“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆö&¦V7DFVÆWFT–çFW''WB“·v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆö&¦V7DFVÆWFT–çFW''WB—Ò ¢òòÆ76ò—2öæR×6†÷B'&÷w6W"ÖöæÇ’6VÆV7F–öââæòÖW6‚6öÖÖæB—2F—7F6†VBà§vF6‚‚‚“Óå·fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÆæÖRçfÇVRÇ7FFRçfÇVSòç&Wf—6–öâÇv÷&·76RçfÇVRÆF—7Æ’çfÇVRÆÖöFRçfÇVRÀ¢ÖW6‚çfÇVRÅ²ââç6VÂçfÇVUÒÆö&¦V7E6VÆV7F–öâçfÇVRÆö&¦V7E–6¶VBçfÇVRÆÖöFVÄÆö6¶VBçfÇVRÇ&Wf–Wv–ærçfÇVRÀ¢–ä6ÖW&çfÇVRÆÆö6ÅF&vWBçfÇVRÇFööÂçfÇVRÇVæF–ætg&ÖRçfÇVRÆçVÖW&–5G&ç6f÷&ÒçfÇVRÆöæÆ–æRçfÇVRÀ¢6öÆÆ6T&Æö6¶VB‚•ÒÆ–çFW''WD6öÆÆ6RÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚†'W7’Â‚“Óæ6öÆÆ6T6öçG&öÆÆW"æö'6W'fR‚’Ç¶fÇW6ƒ¢w7–æ2wÒ§vF6‚‚‚“Óå·fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÆæÖRçfÇVRÇ7FFRçfÇVSòç&Wf—6–öâÇv÷&·76RçfÇVRÆF—7Æ’çfÇVRÆÖöFRçfÇVRÀ¢ÖW6‚çfÇVRÅ²ââç6VÂçfÇVUÒÆö&¦V7E6VÆV7F–öâçfÇVRÆö&¦V7E–6¶VBçfÇVRÆÖöFVÄÆö6¶VBçfÇVRÇ&Wf–Wv–ærçfÇVRÀ¢–ä6ÖW&çfÇVRÆÆö6ÅF&vWBçfÇVRÇFööÂçfÇVRÇVæF–ætg&ÖRçfÇVRÆçVÖW&–5G&ç6f÷&ÒçfÇVRÆöæÆ–æRçfÇVRÀ¢7FFRçfÇVSòæFVÆWFTVFvTÆö÷Væ&ÆVBÆFVÆWFTÆö÷&Æö6¶VB‚•ÒÆ–çFW''WDFVÆWFTÆö÷Ç¶fÇW6ƒ¢w7–æ2wÒ§vF6‚†'W7’Â‚“ÓæFVÆWFTÆö÷6öçG&öÆÆW"æö'6W'fR‚’Ç¶fÇW6ƒ¢w7–æ2wÒ§vF6‚‚‚“Óå·7FFRçfÇVSòç&Wf—6–öâÇfW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÇv÷&·76RçfÇVRÆF—7Æ’çfÇVRÆö&¦V7E6VÆV7F–öâçfÇVRÇ&VDöæÇ”ö&¦V7BçfÇVRÆöæÆ–æRçfÇVRÆ'W7’çfÇVRÇ&Wf–Wv–ærçfÇVRÆ–ä6ÖW&çfÇVRÆçVÖW&–5G&ç6f÷&ÒçfÇVRÆÆö6ÅF&vWBçfÇVRÇVæF–ætg&ÖRçfÇVRÇFööÂçfÇVUÒÂ‚“Óç&Vd–ÖvT6öçG&öÆÆW"æö'6W'fR‚’Ç¶fÇW6ƒ¢w7–æ2wÒ¦6öç7Bv—&U66÷UvF6ƒÕ·fW'FW„w&÷WFö7VÖVçDWö6‚ÆæÖRÂ‚“Óç7FFRçfÇVSòç&Wf—6–öâÇv÷&·76RÆF—7Æ’ÆÖöFRÆÖW6‚Â‚“Óä¥4ôâç7G&–æv–g’‡6VÂçfÇVR’À¢ö&¦V7E6VÆV7F–öâÆö&¦V7E–6¶VBÆÖöFVÄÆö6¶VBÇ&Wf–Wv–ærÆ–ä6ÖW&ÆÆö6ÅF&vWBÇFööÂÇVæF–ætg&ÖRÆçVÖW&–5G&ç6f÷&ÒÆöæÆ–æRÆ6ÖW&Ç&ö¦V7F–öåÐ¢òò¶VWF†R7GVÂVF—BÖ6öçFW‡B–FVçF—G’6W&FRg&öÒ&V7F—fRÖöFÂ÷væW'6†—à¢òòâ÷vâVæF–ærö6öæf–wW&–ær÷væW"6†ævW2F†RVW"w2&Æö6¶W"æB6âG&–vvW ¢òòæW7FVB7–æ6‡&öæ÷W2gVRWFFW2âfÇ7’öWV—fÆVçB&Æö6¶W"—2æ÷Bâ$¢òòVF—BÖ6öçFW‡BG&ç6—F–öââV&Æ—6‚F†RÆ7BfÇVR&Vf÷&R–çfö¶–ær–çFW''WF–öà¢òò6ò&V7W'6—fVÇ’–çfÆ–FFVBFWVæFVæ6–W26ææ÷B6æ6VÂF†V—"÷vâ÷væW"à¦gVæ7F–öâvF6…v—&U66÷R†6&–Æ—G’Æ–çFW''WB—°¢ÆWB&Wf–÷W3ÖçVÆÀ¢vF6‚…²ââçv—&U66÷UvF6‚Â‚“Óç7FFRçfÇVSòå¶6&–Æ—G•ÓÓÓ×G'VUÒÆ7W'&VçCÓç°¢6öç7B&Vf÷&S×&Wf–÷W3·&Wf–÷W3Õ²ââæ7W'&VçEÐ¢–b†&Vf÷&Rbf7W'&VçBç6öÖR‚‡fÇVRÆ’“Óâö&¦V7Bæ—2‡fÇVRÆ&Vf÷&U¶•Ò’’––çFW''WB‚¢ÒÇ¶fÇW6ƒ¢w7–æ2rÆ–ÖÖVF–FS§G'VWÒ§Ð¦gVæ7F–öâvF6…v—&UVW"†÷væW"Æ–çFW''WB—°¢ÆWB&Wf–÷W3ÖçVÆÀ¢vF6‚‚‚“Óâv—&TVF—D&Æö6¶VB†÷væW"ÇG'VR’Æ&Æö6¶VCÓç°¢6öç7B&Vf÷&S×&Wf–÷W3·&Wf–÷W3Ö&Æö6¶V@¢–b†&Vf÷&SÓÓÖfÇ6Rbf&Æö6¶VB––çFW''WB‚¢ÒÇ¶fÇW6ƒ¢w7–æ2rÆ–ÖÖVF–FS§G'VWÒ§Ð§vF6…v—&U66÷R‚w7V&F—f–FTÖW6„Væ&ÆVBrÆ–çFW''WE7V&F—f–FTÖW6‚§vF6…v—&UVW"‚w7V&F—f–FRÖÖW6‚rÆ–çFW''WE7V&F—f–FTÖW6‚§vF6…v—&U66÷R‚v'&–FvTVFvTÆö÷4Væ&ÆVBrÆ–çFW''WD'&–FvTVFvTÆö÷2§vF6…v—&UVW"‚v'&–FvRÖVFvRÖÆö÷2rÆ–çFW''WD'&–FvTVFvTÆö÷2§vF6…v—&U66÷R‚w7V&F—f–FUv—&TVæ&ÆVBrÆ–çFW''WE7V&F—f–FUv—&R§vF6…v—&U66÷R‚vW‡G'VFUfW'FW„Væ&ÆVBrÆ–çFW''WDW‡G'VFUfW'FW‚§vF6…v—&UVW"‚w7V&F—f–FR×v—&RrÆ–çFW''WE7V&F—f–FUv—&R§vF6…v—&UVW"‚vW‡G'VFR×fW'FW‚rÆ–çFW''WDW‡G'VFUfW'FW‚§vF6‚…¶W‡G'VFUfW'FW„†—2ÆW‡G'VFUfW'FW„F—7Fæ6UÒÂ‚“Óç¶–b†W‡G'VFUfW'FW…7FFRçfÇVRç†6RÓÒv–FÆRr––çFW''WDW‡G'VFUfW'FW‚‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚†'W7’Â‚“Óç¶'&–FvTVFvTÆö÷46öçG&öÆÆW"æö'6W'fR‚“·7V&F—f–FUv—&T6öçG&öÆÆW"æö'6W'fR‚“¶W‡G'VFUfW'FW„6öçG&öÆÆW"æö'6W'fR‚“·7V&F—f–FTÖW6„6öçG&öÆÆW"æö'6W'fR‚—ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦öäÖ÷VçFVB‚‚“Óç°¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WEv—&U&Wf–Ww2¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WEv—&U&Wf–Ww2¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WDFVÆWFTÆö÷¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WDFVÆWFTÆö÷¢v–æF÷ræFDWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WD6öÆÆ6R¢v–æF÷ræFDWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WD6öÆÆ6R§Ò¦öåVæÖ÷VçFVB‚‚“Óç°¢v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WEv—&U&Wf–Ww2¢v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WEv—&U&Wf–Ww2¢–çFW''WEv—&U&Wf–Ww2‚“¶6Æ÷6U7V&F—f–FUv—&R‚“¶6Æ÷6TW‡G'VFUfW'FW‚‚“¶6Æ÷6T'&–FvTVFvTÆö÷2‚“¶6Æ÷6U7V&F—f–FTÖW6‚‚¢v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WDFVÆWFTÆö÷¢v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WDFVÆWFTÆö÷¢FVÆWFTÆö÷vVæW&F–öâçfÇVR²³¶6Æ÷6TFVÆWFTÆö÷‚¢v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚v&ÇW"rÆ–çFW''WD6öÆÆ6R¢v–æF÷rç&VÖ÷fTWfVçDÆ—7FVæW"‚w&W6—¦RrÆ–çFW''WD6öÆÆ6R¢6öÆÆ6TvVæW&F–öâçfÇVR²³¶6Æ÷6T6öÆÆ6R‚§Ò ¦gVæ7F–öâÆ76õ6VÆV7F–öå7FFR‡¶ÖVçSÖfÇ6WÓ×·Ò—°¢–b†F—7Æ’çfÇVSÓÓÒvö&¦V7Br—°¢–b‚öæÆ–æRçfÇVWÇÆ'W7’çfÇVWÇÇ&Wf–Wv–ærçfÇVWÇÆ–ä6ÖW&çfÇVWÇÆÆö6ÅF&vWBçfÇVWÇÆçVÖW&–5G&ç6f÷&ÒçfÇVWÇÀ¢ö&¦V7DFVÆWFT÷VâçfÇVWÇÂ²w6VÆV7BrÂvÆ76òuÒæ–æ6ÇVFW2‡FööÂçfÇVR—ÇÇ6†F–ærçfÇVRÓÒu4ôÄ”BwÇÇgòæ†4w&"‚—ÇÀ¢gòæ—46—&6ÆU6VÆV7F–ær‚—ÇÂ‚ÖVçRbb†÷6V&6„÷VâçfÇVWÇÆÖVçV&%fÇVRçfÇVR’—ÇÇ6†FTÖVçRçfÇVWÇÀ¢6æF–ÆörçfÇVWÇÆ7W'6÷$F–ÆörçfÇVWÇÂö&¦V7D6—&6ÆU&÷w2çfÇVR—&WGW&âçVÆÀ¢&WGW&â¶Wö6ƒ§fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÇ&Wf—6–öã§7FFRçfÇVSòç&Wf—6–öâÆö&¦V7C¦æÖRçfÇVRÆÖöFS¢vö&¦V7BrÀ¢‡&“§‡&’çfÇVRÇv÷&·76S§v÷&·76RçfÇVRÇFööÃ§FööÂçfÇVRÆ7F—fS¦ö&¦V7E6VÆV7F–öâçfÇVRæ7F—fRÆ÷&–v–ç3¦ö&¦V7D6—&6ÆU&÷w2çfÇVWÐ¢Ð¢–b‚w&—F&ÆRçfÇVWÇÆÖöFVÄÆö6¶VBçfÇVWÇÆF—7Æ’çfÇVRÓÒvVF—BwÇÂ²wbrÂvRrÂvbuÒæ–æ6ÇVFW2†ÖöFRçfÇVR—ÇÀ¢²w6VÆV7BrÂvÆ76òuÒæ–æ6ÇVFW2‡FööÂçfÇVR—ÇÇ6†F–ærçfÇVRÓÒu4ôÄ”BwÇÆ–ä6ÖW&çfÇVWÇÇ&Wf–Wv–ærçfÇVWÇÆÆö6ÅF&vWBçfÇVWÇÀ¢çVÖW&–5G&ç6f÷&ÒçfÇVWÇÆ–ç6WD7F—fRçfÇVWÇÆW‡G'VFT7F—fRçfÇVWÇÆGWÆ–6FTVÆVÖVçG47F—fRçfÇVWÇÇ6Æ–FUfW'FW„7F—fRçfÇVWÇÀ¢GWÆ–6FUÆ6VÖVçBçfÇVWÇÇ&Vv–öåVæF–ærçfÇVWÇÆ¶æ–fU66÷RçfÇVWÇÇ&÷÷'F–öæÅ6W76–öâçfÇVWÇÆw&–Df–ÆÄ÷VâçfÇVWÇÇfW'FW„&WfVÄ÷VâçfÇVWÇÆ–æF—f–GVÄW‡G'VFT÷VâçfÇVWÇÆ–æF—f–GVÄ–ç6WD÷VâçfÇVWÇÆ6†V6¶W$÷VâçfÇVWÇÇ6‡&–æ´fGFVä÷VâçfÇVWÇÆ&—6V7D÷VâçfÇVWÇÇ7†W&T÷VâçfÇVWÇÆW‡G'VFTæ÷&ÖÇ4÷VâçfÇVWÇÇ7Æ—DæöçÆæ$÷VâçfÇVWÇÆFVÆWFTÆö÷6T÷VâçfÇVWÇÆFVvVæW&FTF—76öÇfT÷VâçfÇVWÇÇ6öÆ–F–g”f6W4÷VâçfÇVWÇÇ7–åv—&T÷VâçfÇVWÇÆ÷WG6WD÷VâçfÇVWÇÀ¢ÖW6„6öçFW‡D÷VâçfÇVWÇÂ‚ÖVçRbb†÷6V&6„÷VâçfÇVWÇÆÖöFVÆ–ætÖVçRçfÇVR’—ÇÇVæF–ætg&ÖRçfÇVRÓÖçVÆÇÇÀ¢6†FTÖVçRçfÇVWÇÇ6æF–ÆörçfÇVWÇÆ7W'6÷$F–ÆörçfÇVWÇÆÖW6‚çfÇVSòæö&¦V7D†–FFVçÇÆÖW6‚çfÇVSòæÖöF–f–W$–æfóòæÆVæwF‡ÇÀ¢gòæ†4w&"‚—ÇÇgòæ—46—&6ÆU6VÆV7F–ær‚—ÇÂ‡FööÂçfÇVSÓÓÒvÆ76òrbb‡&’çfÇVR—ÇÀ¢¶ÖW6‚çfÇVSòçfW'F–6W3òæÆVæwF‚ÆÖW6‚çfÇVSòæVFvW3òæÆVæwF‚ÆÖW6‚çfÇVSòæf6W3òæÆVæwF…ÒæWfW'’†ãÓäçVÖ&W"æ—56fT–çFVvW"†â’bfãÃÓƒ—ÇÀ¢çVÖ&W"æ—56fT–çFVvW"†ÖW6‚çfÇVSòçG&“òæÆVæwF‚—ÇÆÖW6‚çfÇVRçG&’æÆVæwFƒã#—&WGW&âçVÆÀ¢&WGW&â¶Wö6ƒ§fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÇ&Wf—6–öã§7FFRçfÇVSòç&Wf—6–öâÆö&¦V7C¦æÖRçfÇVRÆÖöFS¦ÖöFRçfÇVRÀ¢‡&“§‡&’çfÇVRÇv÷&·76S§v÷&·76RçfÇVRÇFööÃ§FööÂçfÇVWÐ§Ð¦gVæ7F–öâ6äÆ76õFööÂ‚—·&WGW&â†F—7Æ’çfÇVSÓÓÒvö&¦V7BwÇÇ‡&’çfÇVR’bgFööÂçfÇVSÓÓÒw6VÆV7BrbbÆ76õ6VÆV7F–öå7FFR‡¶ÖVçS§G'VWÒ—Ð¢òò&ÆVæFW"w2W'6—7FVçBFööÂ—24Ä”4µôE$rÂæ÷BF†RÖVçRw2öæR×6†÷BÆ76òà¢òògVÆÂ4UBôDBõ5T"—27W÷'FVBöæÇ’f÷"÷&F–æ'’ö&¦V7B÷&–v–ç2æB‚Õ&¢òòVF—BvVöÖWG'“²F†RW†—7F–ær4ôÄ”BVF—B7G&Âµ$Ô"6†÷'F7WB7F—26W&FRà¦gVæ7F–öâ7F—fFU6VÆV7DÆ76ò‚—°¢–b‚6äÆ76õFööÂ‚’—&WGW&à¢6VÆV7D&÷…FööÂçfÇVSÖfÇ6S·6VÆV7D6—&6ÆUFööÂçfÇVSÖfÇ6S·6VÆV7DÆ76õFööÂçfÇVS×G'VP¢7FGW2çfÇVSÒ†F—7Æ’çfÇVSÓÓÒvö&¦V7Bsò~hÈ{ºÞXéþx+žZY~{J"s¢~hÈ{ºÞz›þ˜þZY~{J"r’²~ûÉ®XÙ^X{¾išî˜	®˜žhºžûÈÎ[zn™Jîh¹nX{®™zÞYŽ‹zþ[èNhÈžšnjþjŠ[ÈþûÈÅ6†–gBXª˜žûÈÄ7G&ÂXxþ˜žûÉ¾iÛî[ÈYîKùÞyYž[z^X[r+riÊ®XižXZ^ZÙŽj2p¢†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ§Ð¦gVæ7F–öâW'6—7FVçDÆ76ôf–Æ&ÆR‚—·&WGW&â6VÆV7DÆ76õFööÂçfÇVRbf6äÆ76õFööÂ‚—Ð¦6öç7B6VÆV7F–öåFööÄ7F—fSÖ6ö×WFVB‚‚“Óç6VÆV7D&÷…FööÂçfÇVRbe²w6VÆV7BrÂv&÷‚uÒæ–æ6ÇVFW2‡FööÂçfÇVR“òv&÷‚s ¢6VÆV7D6—&6ÆUFööÂçfÇVRbe²w6VÆV7BrÂv6—&6ÆRuÒæ–æ6ÇVFW2‡FööÂçfÇVR“òv6—&6ÆRs ¢6VÆV7DÆ76õFööÂçfÇVRbe²w6VÆV7BrÂvÆ76òuÒæ–æ6ÇVFW2‡FööÂçfÇVR“òvÆ76òs§FööÂçfÇVSÓÓÒw6VÆV7Bsòw6VÆV7Bs¦çVÆÂ¦6öç7B6VÆV7F–öåFööÄVæ&ÆVCÖ6ö×WFVB‚‚“Óâ‡·6VÆV7C§G'VRÆ&÷ƒ¦6å6VÆV7D&÷…FööÂçfÇVRÆ6—&6ÆS¦6ä6—&6ÆU6VÆV7B‚’ÆÆ76ó¦6äÆ76õFööÂ‚—Ò’¢òòæF—fR‚Õ&’ö–çBæBf6R—FW&F÷'26¶—6Æ—VBö†–FFVâVÆVÖVçG2à¢òòVFvRäB†2F–ffW&VçBf—'7B×72÷'F–ÂÖfÆÆ&6²6öçG&7BÂæBF†P¢òòV&Æ–W"6öÆ–B–6¶–ær—6âwB6ö×ÆWFRæF—fRf—6–&–Æ—G’”B&ööbà¦gVæ7F–öâ6VÆV7F–öä6öÖ&–æTÆÆ÷vVB‚—°¢&WGW&âF—7Æ’çfÇVSÓÓÒvö&¦V7BwÇÆF—7Æ’çfÇVSÓÓÒvVF—Brbg‡&’çfÇVRbg6†F–ærçfÇVSÓÓÒu4ôÄ”Brb`¢²wbrÂvbuÒæ–æ6ÇVFW2†ÖöFRçfÇVR’bbÖW6‚çfÇVSòæÖöF–f–W$–æfóòæÆVæwF‚b`¢¶ÖW6‚çfÇVSòçfW'F–6W3òæÆVæwF‚ÆÖW6‚çfÇVSòæVFvW3òæÆVæwF‚ÆÖW6‚çfÇVSòæf6W3òæÆVæwF…ÒæWfW'’†ãÓäçVÖ&W"æ—56fT–çFVvW"†â’bfãÃÓƒ’b`¢çVÖ&W"æ—56fT–çFVvW"†ÖW6‚çfÇVSòçG&“òæÆVæwF‚’bfÖW6‚çfÇVRçG&’æÆVæwFƒÃÓ# §Ð¦gVæ7F–öâVffV7F—fU6VÆV7F–öäÖöFR†–B—°¢6öç7BfÇVS×6VÆV7F–öåFööÄÖöFW2çfÇVU¶–EÐ¢&WGW&â4ôÔ$”äUôÔôDU2æ–æ6ÇVFW2‡fÇVR’bb6VÆV7F–öä6öÖ&–æTÆÆ÷vVB‚“òu4UBs§fÇVP§Ð¦gVæ7F–öâ6†ævU6VÆV7F–öåFööÄÖöFR‡fÇVR—°¢6öç7B–C×6VÆV7F–öåFööÄ7F—fRçfÇVP¢–b‚²v&÷‚rÂv6—&6ÆRrÂvÆ76òuÒæ–æ6ÇVFW2†–B—ÇÇFööÂçfÇVRÓÒw6VÆV7BwÇÂ6VÆV7F–öåFööÄVæ&ÆVBçfÇVU¶–E×ÇÂ…4TÄT5D”ôåôÔôDU2æ–æ6ÇVFW2‡fÇVR—ÇÆ–BÓÒv6—&6ÆRrbg6VÆV7F–öä6öÖ&–æTÆÆ÷vVB‚’bd4ôÔ$”äUôÔôDU2æ–æ6ÇVFW2‡fÇVR’’—&WGW&à¢6VÆV7F–öåFööÄÖöFW2çfÇVU¶–EÓ×fÇVP¢†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ§Ð¦gVæ7F–öâ7v—F6…6VÆV7F–öåFööÂ†–B—°¢–b‚6VÆV7F–öåFööÄVæ&ÆVBçfÇVU¶–EÒ—&WGW&à¢6öç7B7F–öç3×·6VÆV7C¦7F—fFU6VÆV7F–öåFööÂÆ&÷ƒ¦7F—fFU6VÆV7D&÷‚Æ6—&6ÆS¦7F—fFU6VÆV7D6—&6ÆRÆÆ76ó¦7F—fFU6VÆV7DÆ76÷Ð¢7F–öç5¶–EÓòâ‚¢†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ§Ð§vF6‚‡FööÂÇfÇVSÓç¶–b‡fÇVRÓÒw6VÆV7BrbgfÇVRÓÒvÆ76òr—6VÆV7DÆ76õFööÂçfÇVSÖfÇ6WÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚…¶F—7Æ’Çv÷&·76UÒÂ‚“Óç·6VÆV7DÆ76õFööÂçfÇVSÖfÇ6WÒÇ¶fÇW6ƒ¢w7–æ2wÒ§vF6‚‡‡&’ÇfÇVSÓç¶–b†F—7Æ’çfÇVSÓÓÒvVF—BrbbfÇVR—6VÆV7DÆ76õFööÂçfÇVSÖfÇ6WÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦gVæ7F–öâ7F'DÆ76õFööÂ‚—°¢–b‚6äÆ76õFööÂ‚’—&WGW&âfÇ6P¢FööÂçfÇVSÒvÆ76òp¢†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ¢7FGW2çfÇVSÒ†F—7Æ’çfÇVSÓÓÒvö&¦V7Bsò~xšžKÙ>Xéþx+žZY~{J.ûÉ®[zn™Jîi»þhÚ.ûÈÅ6†–gN[zn™JîXªûÈÄ7G&Î[zn™JîXxòs¢~z›þ˜þZY~{J.i»þhÚ.ûÉ®[zn™Jîh¹nX{®zèXÙ^™zÞYŽ‹zþ[èBr’²~ûÈÎiÛî[ÈzîŠêNûÈÄW62Xùnkh‚+riÊ®XižXZ^ZÙŽj2p¢&WGW&âG'VP§Ð¦gVæ7F–öâ66WDÆ76õ6VÆV7F–öâ‡&W7VÇBÆFWF–Â—°¢6öç7B66÷SÖÆ76õ6VÆV7F–öå7FFR‚¢–b‚66÷WÇÆ¶æ–fTÖöFÅ&W6VçB‚’—&WGW&à¢–b‡66÷RæÖöFSÓÓÒvö&¦V7Br—°¢6öç7B7W'&VçCÖö&¦V7E6VÆV7F–öâçfÇVRÆÆÆ÷vVCÖæWr6WB…²ââç66÷Ræ÷&–v–ç2æÖ†óÓæòææÖR’Âââæ7W'&VçBç6VÆV7FVEÒ¢–b‚'&’æ—4'&’‡&W7VÇCòç6VÆV7FVB—ÇÆæWr6WB‡&W7VÇBç6VÆV7FVB’ç6—¦RÓ×&W7VÇBç6VÆV7FVBæÆVæwF‡ÇÀ¢&W7VÇBç6VÆV7FVBæWfW'’†ãÓæÆÆ÷vVBæ†2†â’’—&WGW&à¢fö–BÇ”ö&¦V7E6VÆV7F–öâ‡¶7F—fS¦7W'&VçBæ7F—fRÇ6VÆV7FVC§&W7VÇBç6VÆV7FVGÒ¢7FGW2çfÇVSÒ~xšžKÙ>ZY~{J"+r[{.˜’r·&W7VÇBç6VÆV7FVBæÆVæwF‚²rKŠ®Zûž‹+riÊ®XižXZ^ZÙŽj2p¢&WGW&à¢Ð¢6öç7B6÷VçCÖÖöFRçfÇVSÓÓÒwbsöÖW6‚çfÇVRçfW'F–6W2æÆVæwFƒ¦ÖöFRçfÇVSÓÓÒvRsöÖW6‚çfÇVRæVFvW2æÆVæwFƒ¦ÖW6‚çfÇVRæf6W2æÆVæwF€¢6öç7B†–FFVãÖæWr6WB†ÖW6‚çfÇVRæ†–FFVãòå¶ÖöFRçfÇVU×ÇÅµÒ¢–b‚'&’æ—4'&’‡&W7VÇCòç6VÆV7FVB—ÇÂ'&’æ—4'&’‡&W7VÇCòæ†—7F÷'’—ÇÆæWr6WB‡&W7VÇBç6VÆV7FVB’ç6—¦RÓ×&W7VÇBç6VÆV7FVBæÆVæwF‡ÇÀ¢&W7VÇBç6VÆV7FVBæWfW'’†–CÓäçVÖ&W"æ—56fT–çFVvW"†–B’bf–CãÓbf–CÆ6÷VçBbb†–FFVâæ†2†–B’’—&WGW&à¢6öç7B6VÆV7FVCÖæWr6WB‡&W7VÇBç6VÆV7FVB’Æ†—7F÷'“ÖÖW6…–6´†—7F÷'’çfÇVRæf–ÇFW"†–CÓç6VÆV7FVBæ†2†–B’¢–b††—7F÷'’æÆVæwF‚Ó×&W7VÇBæ†—7F÷'’æÆVæwF‡ÇÂ†—7F÷'’æWfW'’‚†–BÆ’“Óæ–CÓÓ×&W7VÇBæ†—7F÷'•¶•Ò’—&WGW&à¢6VÂçfÇVS×&W7VÇBç6VÆV7FVC¶ÖW6…–6´†—7F÷'’çfÇVSÖ†—7F÷'¢7FGW2çfÇVSÒ~ZY~{J"+r[{.˜’r·6VÂçfÇVRæÆVæwF‚²rr¶Æ&VÇ5¶ÖöFRçfÇVUÒ²r+riÊ®XižXZ^ZÙŽj2p§Ð¦gVæ7F–öâf–æ—6„Æ76õ6VÆV7F–öâ‡·&V6öâÆÖW76vWÓ×·Ò—°¢–b‡FööÂçfÇVSÓÓÒvÆ76òr—FööÂçfÇVSÒw6VÆV7Bp¢–b‡&V6öãÓÓÒvf–æ—6†VBr—7FGW2çfÇVR³Òr+rr²†ÖW76vWÇÂrr¢VÇ6R7FGW2çfÇVSÖÖW76vWÇÂ~ZY~{J.[{.XùnkhŽûÈÎiÊ®iKžXùŽ˜žXË®8"p§Ð¦gVæ7F–öâ6æ6VÄÆ76õFööÂ‚—°¢–b‚gòæ6æ6VÄÆ76õ6VÆV7B‚’bgFööÂçfÇVSÓÓÒvÆ76òr–f–æ—6„Æ76õ6VÆV7F–öâ‚§Ð¦gVæ7F–öâÆ76ô÷WG6–FR†R—°¢–b†RçF&vWBÓÖ†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’bb‡gòæ—4Æ76õ6VÆV7F–ær‚—ÇÇFööÂçfÇVSÓÓÒvÆ76òr’–6æ6VÄÆ76õFööÂ‚§Ð¦gVæ7F–öâÆ76ô&ÇW"‚—¶6æ6VÄÆ76õFööÂ‚“·gòç&VÆV6TÆ76õö–çFW#òâ‚—Ð§vF6‚‚‚“Óå¶Æ76õ6VÆV7F–öå7FFR‚’Å²ââç6VÂçfÇVUÒÅ²ââæÖW6…–6´†—7F÷'’çfÇVUÒÆö&¦V7E6VÆV7F–öâçfÇVUÒÂ‚“Óç°¢gòæ6†V6´Æ76õ6VÆV7B‚¢–b‡FööÂçfÇVSÓÓÒvÆ76òrbbÆ76õ6VÆV7F–öå7FFR‚’–6æ6VÄÆ76õFööÂ‚§ÒÇ¶fÇW6ƒ¢w7–æ2wÒ  ¢òòT“#¢6÷W&6RÖÆ–væVBö&¦V7B6öçFW‡BÖVçRâÆ–â$Ô"&WF–ç2W†—7F–æp¢òò6VÆV7F–öã²ÆÂVæ&ÆVB&÷w2&÷WFRFòF†R÷&–v–æÂ&Wf–Wrö6öæf—&ÒF‡2à¦6öç7Bö&¦V7D6öçFW‡DÖVçS×&Vb†çVÆÂ¦gVæ7F–öâö&¦V7D6öçFW‡D&Æö6¶VB‡&V7F—fTöæÇ“ÖfÇ6RÇF÷6æÖfÇ6R—°¢&WGW&â‚‡F÷6æò²vö&¦V7BrÂv÷bÖ6ö×7BuÒæ–æ6ÇVFW2†ÖVçV&%fÇVRçfÇVR—ÇÆö&¦V7D6öçFW‡E&WVW7BçfÇVS¦ÖVçV&%fÇVRçfÇVR—ÇÀ¢ÖöFU–TÖöFÅ&W6VçB†fÇ6RÂvö&¦V7BÖ6öçFW‡BrÇ&V7F—fTöæÇ’—ÇÇgòæ†4w&"‚’§Ð¦gVæ7F–öâö&¦V7D6öçFW‡E&÷WFU&VF–6FW2‚—°¢6öç7B&÷w3×7FFRçfÇVSòæö&¦V7G3óõµÒÇ6VÆV7F–öãÖö&¦V7E6VÆV7F–öâçfÇVRÆ7F—fS×6VÆV7F–öâæ7F—fP¢6öç7B&÷s×&÷w2æf–æB†óÓæòææÖSÓÓÖ7F—fR’ÆÓÖÖW6‚çfÇVP¢6öç7BF&vWCÒ&÷rbg&÷ræ¶–æCÓÓÒtÔU4‚rbf6å6VÆV7Dö&¦V7B‡&÷r’bg6VÆV7F–öâç6VÆV7FVBæ–æ6ÇVFW2†7F—fR’b`¢7F—fSÓÓÖæÖRçfÇVRbfÓòææÖSÓÓÖ7F—fRbbÒæö&¦V7D†–FFVà¢6öç7B6–ævÆS×F&vWBbg6VÆV7F–öâç6VÆV7FVBæÆVæwFƒÓÓÓbbÆö6ÅF&vWBçfÇVP¢òòF†RæF—fR&Wf–Wr&VÖ–ç2WF†÷&—FF—fRf÷"FWVæFVæ7’6†V6·2æ÷B–à¢òòF†R7FFR–ÆöBâF—6&ÆR¶æ÷vâ7G'V7GW&Â&Æö6¶W'2&Vf÷&R&Wf–Wrà¢6öç7BæöæV×G“Ô'&’æ—4'&’†Óòæ6÷VçB’bfÒæ6÷VçE³Óã ¢6öç7Bæô6†–ÆG&VãÒ&÷w2ç6öÖR†óÓæòç&VçCÓÓÖ7F—fR¢6öç7BæôÖöF–f–W'3Ô'&’æ—4'&’†ÓòæÖöF–f–W'2’bfÒæÖöF–f–W'2æÆVæwFƒÓÓÓ ¢6öç7Bæõ÷6—F–öäÆö6·3Ô'&’æ—4'&’†ÓòçG&ç6f÷&ÔÆö6·3òç÷6—F–öâ’bfÒçG&ç6f÷&ÔÆö6·2ç÷6—F–öâæWfW'’‡cÓçcÓÓÖfÇ6R¢6öç7B&6S×6–ævÆRbf6äGWÆ–6FRçfÇVRbg&÷rç&VçCÓÓÖçVÆÂbfæô6†–ÆG&VâbfæôÖöF–f–W'2bfæöæV×G’bfæõ÷6—F–öäÆö6·0¢6öç7BGWÆ–6FSÖ&6Rbd'&’æ—4'&’‡&÷ræ6öÆÆV7F–öç2’bg&÷ræ6öÆÆV7F–öç2æÆVæwFƒÓÓÓ¢6öç7B—#Ö¦ö–å—"çfÇVRÆ÷F†W#×—"bg&÷w2æf–æB†óÓæòææÖSÓÓ×—"ç6÷W&6R¢6öç7B¦ö–ã×F&vWBbb—"bg—"æö&¦V7CÓÓÖ7F—fRbbÆö6ÅF&vWBçfÇVRbg&÷ræVF—F&ÆSÓÓ×G'VRbf÷F†W#òæVF—F&ÆSÓÓ×G'VRb`¢&÷rç&VçCÓÓÖçVÆÂbf÷F†W"ç&VçCÓÓÖçVÆÂbd'&’æ—4'&’‡&÷ræ6öÆÆV7F–öç2’bg&÷ræ6öÆÆV7F–öç2æÆVæwFƒÓÓÓb`¢'&’æ—4'&’†÷F†W"æ6öÆÆV7F–öç2’bf÷F†W"æ6öÆÆV7F–öç2æÆVæwFƒÓÓÓbg&÷ræ6öÆÆV7F–öç5³ÓÓÓÖ÷F†W"æ6öÆÆV7F–öç5³ÒbfæôÖöF–f–W'0¢6öç7BÖG&—ƒÖÓòæÖG&—‚Æ7W'6÷#×7FFRçfÇVSòçG&ç6f÷&Õ—f÷Còæ7W'6÷%v÷&Æ@¢6öç7B÷&–v–äÖ÷fVCÔ'&’æ—4'&’†ÖG&—‚’bfÖG&—‚æÆVæwFƒÓÓÓbbfÖG&—‚æWfW'’„çVÖ&W"æ—4f–æ—FR’b`¢'&’æ—4'&’†7W'6÷"’bf7W'6÷"æÆVæwFƒÓÓÓ2bf7W'6÷"æWfW'’„çVÖ&W"æ—4f–æ—FR’b`¢ÖF‚æ‡—÷B‚ââæ7W'6÷"æÖ‚‡bÆ’“ÓçbÖÖG&—…¶’£B³5Ò’“ãRÓ`¢6öç7B÷&–v–ävVöÖWG'“Ö&6Rbf6äÇ•G&ç6f÷&ÒçfÇVRbd'&’æ—4'&’†Òç&÷FF–öâ’bfÒç&÷FF–öâæWfW'’„çVÖ&W"æ—4f–æ—FR’b`¢'&’æ—4'&’†Òç66ÆR’bfÒç66ÆRæÆVæwFƒÓÓÓ2bfÒç66ÆRæWfW'’‡cÓäçVÖ&W"æ—4f–æ—FR‡b’bgcãÓRÓRbgcÃÓ¢6öç7B÷&–v–ãÖ÷&–v–ävVöÖWG'’bf÷&–v–äÖ÷fV@¢òòF†R&VÂæF—fR7W'6÷"Fò6VÆV7FVB66WG2F†RW‡Æ–6—B7W'&VçB66VæR—f÷Bà¢òòF†R'&÷w6W"7–çF†WF–2—f÷BfÆÆ&6²—2æ÷BWf–FVæ6Rà¢6öç7B6æ×F&vWBbbÆö6ÅF&vWBçfÇVRbf6åÆ6T7W'6÷"çfÇVRb`¢'&’æ—4'&’†7W'6÷"’bf7W'6÷"æÆVæwFƒÓÓÓ2bf7W'6÷"æWfW'’‡cÓäçVÖ&W"æ—4f–æ—FR‡b’bdÖF‚æ'2‡b“ÃÓ¢&WGW&â´¤ô”ã¢¦ö–âÄEUÄ”4DS¢GWÆ–6FRÄEUÄ”4DUôÄ”ä´TC¢GWÆ–6FRÀ¢$TäÔS¢‡6–ævÆRbf6å&VæÖRçfÇVRbb&VDöæÇ”ö&¦V7BçfÇVRbbÖöFVÄÆö6¶VBçfÇVR’Äõ$”t”åô5U%4õ#¢÷&–v–âÄõ$”t”åôtTôÔUE%“¢÷&–v–ävVöÖWG'’ÄtTôÔUE%•ôõ$”t”ã¢÷&–v–ävVöÖWG'’Äõ$”t”åô4TåDU%ôôeôÔ53¢†÷&–v–ävVöÖWG'’bfÒæ6÷VçE³%Óã’Äõ$”t”åô4TåDU%ôôeõdôÅTÔS¢†÷&–v–ävVöÖWG'’bf6ä÷&–v–åFõföÇVÖR‚’’À¢DTÄUDS¢6GW&Tö&¦V7DFVÆWFU66÷R†ö&¦V7DFVÆWFTÆ—fU7FFR†fÇ6RÆfÇ6RÇG'VR’’À¢4äô5U%4õ%ôõ$”t”ã¢‚Æö6ÅF&vWBçfÇVRbf÷&–v–äf–Æ&ÆRçfÇVR’Å4äô5U%4õ%ôu$”C¢7W'6÷$w&–Df–Æ&ÆRçfÇVRÀ¢4äõ4TÄT5D”ôåôu$”C¢‡Væ—Dw&–E66÷Tf–Æ&ÆRçfÇVRbfö&¦V7E6æFôw&–Df–Æ&ÆR‡6VÆV7F–öâÇ&÷w2’’À¢4äô5U%4õ%õ4TÄT5DTC¢‚Æö6ÅF&vWBçfÇVRbf6åÆ6T7W'6÷"çfÇVRbfö&¦V7D7W'6÷%Fõ6VÆV7FVDf–Æ&ÆR‡6VÆV7F–öâÇ&÷w2À¢7FFRçfÇVSòçG&ç6f÷&Õ—f÷CòæÖöFRÇ7FFRçfÇVSòæ7W'6÷$ö&¦V7E6VÆV7FVDf–Æ&ÆR’’Å4äô5U%4õ%ô5D•dS¢6æÀ¢4äõ4TÄT5D”ôåô5D•dS¢‡F&vWBbbÆö6ÅF&vWBçfÇVRbf6åÆ6T7W'6÷"çfÇVRbfö&¦V7E6æFô7F—fTf–Æ&ÆR‡6VÆV7F–öâÇ&÷w2’’À¢4äõ4TÄT5D”ôåô5U%4õ#¢‡6æbfö&¦V7E6æFô7W'6÷$–æF—f–GVÄf–Æ&ÆR‡6VÆV7F–öâÇ&÷w2’’À¢4äõ4TÄT5D”ôåô5U%4õ%ôôde4UC¢‡6æbfö&¦V7E6æ¶VWöfg6WDf–Æ&ÆR‡6VÆV7F–öâÇ&÷w2Ç7FFRçfÇVSòçG&ç6f÷&Õ—f÷CòæÖöFRÇ7FFRçfÇVSòæ7W'6÷$ö&¦V7E6VÆV7FVDf–Æ&ÆR’—Ð§Ð¦gVæ7F–öâ6GW&Tö&¦V7D6öçFW‡E66÷R‡F÷6æÖfÇ6R—°¢&WGW&â6GW&Tö&¦V7D6öçFW‡B‡¶Væ&ÆVC¢‡7FFRçfÇVRbföæÆ–æRçfÇVRbb'W7’çfÇVRb`¢&Wf–Wv–ærçfÇVRbgVæF–ætg&ÖRçfÇVSÓÓÖçVÆÂbb–ä6ÖW&çfÇVRbbçVÖW&–5G&ç6f÷&ÒçfÇVRbbö&¦V7D6öçFW‡D&Æö6¶VB‡G'VRÇF÷6æ’’À¢F—7Æ“¦F—7Æ’çfÇVRÇFööÃ§FööÂçfÇVRÇ&Wf—6–öã§7FFRçfÇVSòç&Wf—6–öâÆWö6ƒ§fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÀ¢v÷&·76S§v÷&·76RçfÇVRÆ6ÖW&¦6ÖW&çfÇVRÇ&ö¦V7F–öã§&ö¦V7F–öâçfÇVRÆÆö6ÅF&vWC¦Æö6ÅF&vWBçfÇVRÀ¢6VÆV7F–öã¦ö&¦V7E6VÆV7F–öâçfÇVRÆö&¦V7G3§7FFRçfÇVSòæö&¦V7G2ÆÆÆ÷vVC¦ö&¦V7D6öçFW‡E&÷WFU&VF–6FW2‚’À¢æF—fU—f÷DÖöFS§7FFRçfÇVSòçG&ç6f÷&Õ—f÷CòæÖöFWÒ§Ð¦6öç7Bö&¦V7D6öçFW‡E66÷SÖ6ö×WFVB‚‚“Óæ6GW&Tö&¦V7D6öçFW‡E66÷R‚’¦gVæ7F–öâ6ÖTö&¦V7D6öçFW‡D–çFVçB†–çFVçBÇ66÷SÖö&¦V7D6öçFW‡E66÷RçfÇVR—°¢&WGW&â–çFVçBbf–çFVçBç7FFSÓÓ×7FFRçfÇVRbf–çFVçBæÖW6ƒÓÓÖÖW6‚çfÇVRbf–çFVçBç6VÆV7F–öãÓÓÖö&¦V7E6VÆV7F–öâçfÇVRb`¢–çFVçBç66VæSÓÓ×7FFRçfÇVSòç66VæRbf–çFVçBæg&ÖSÓÓ×7FFRçfÇVSòæg&ÖRbf–çFVçBææÖSÓÓÖæÖRçfÇVRb`¢–çFVçBæ6çf3ÓÓÖ†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’bg6ÖTö&¦V7D6öçFW‡B†–çFVçBç66÷RÇ66÷R§Ð¦gVæ7F–öâ6æ6VÄö&¦V7D6öçFW‡B†–çFVçB—°¢–b†ö&¦V7D6öçFW‡E&WVW7BçfÇVSÓÓÖ–çFVçB–ö&¦V7D6öçFW‡E&WVW7BçfÇVSÖçVÆÀ§Ð¢òò&Vb–FVçF—G’†æ÷BÖW&VÇ’6W&–Æ—¦VBWVÆ—G’’Â66VæRög&ÖRæBW†7@¢òò6VÆV7FVBæÖW2ö7F—fS²7–æ6‡&öæ÷W26æ6VÆÆF–öâÖ¶W2$7FÆRf÷&WfW"à¢òòF†R6Æ÷6VB6öçFW‡BÖVçRFöW2æ÷B66â66VæR&÷w2÷"&VfÆ–v‡BVÆ–v–&–Æ—G’à¢òòG&6²F†R&WVW7BÆöæRVçF–Ââ7GVÂ÷VâÂF†Vâö'6W'fRF†RW†7B66÷Rà§vF6‚‚‚“Óæö&¦V7D6öçFW‡E&WVW7BçfÇVSõ¶6GW&Tö&¦V7D6öçFW‡E66÷R‚’Ç7FFRçfÇVRÆÖW6‚çfÇVRÆö&¦V7E6VÆV7F–öâçfÇVRÆæÖRçfÇVRÆ†÷7BçfÇVUÓ¦çVÆÂÆÆ—fSÓç°¢6öç7B–çFVçCÖö&¦V7D6öçFW‡E&WVW7BçfÇVP¢–b†–çFVçBbb6ÖTö&¦V7D6öçFW‡D–çFVçB†–çFVçBÆÆ—fSòå³ÓóöçVÆÂ’—°¢ö&¦V7D6öçFW‡E&WVW7BçfÇVSÖçVÆÃ¶ö&¦V7D6öçFW‡DÖVçRçfÇVSòæ6Æ÷6R‡·&W7F÷&Tfö7W3¦fÇ6WÒ¢Ð§ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦gVæ7F–öâ÷Väö&¦V7D6öçFW‡B†WfVçB—°¢6öç7B6çf3Ö†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r’Ç66÷SÖ6GW&Tö&¦V7D6öçFW‡E66÷R‚¢–b‚6çf7ÇÆ6çf2æ÷væW$Fö7VÖVçCòæ7F—fTVÆVÖVçBÓÖ6çf7ÇÆö&¦V7D6öçFW‡E&WVW7BçfÇVWÇÀ¢6ä÷Väö&¦V7D6öçFW‡B†WfVçBÇ¶6çf2Ç66÷RÆ&Æö6¶VC¦ö&¦V7D6öçFW‡D&Æö6¶VB‚—Ò—ÇÂö&¦V7D6öçFW‡DÖVçRçfÇVR—&WGW&âfÇ6P¢6öç7B–çFVçCÔö&¦V7Bæg&VW¦R‡·66÷RÆ6çf2Ç7FFS§7FFRçfÇVRÆÖW6ƒ¦ÖW6‚çfÇVRÇ6VÆV7F–öã¦ö&¦V7E6VÆV7F–öâçfÇVRÀ¢æÖS¦æÖRçfÇVRÇ66VæS§7FFRçfÇVSòç66VæRÆg&ÖS§7FFRçfÇVSòæg&ÖWÒ¢–b‚ö&¦V7D6öçFW‡DÖVçRçfÇVRæ÷VäB‡·f–Ww÷'C¦6çf2Æ6Æ–VçEƒ¦WfVçBæ6Æ–VçE‚Æ6Æ–VçE“¦WfVçBæ6Æ–VçE’Ç&WVW7C¦–çFVçBÇ66÷WÒ’—&WGW&âfÇ6P¢ö&¦V7D6öçFW‡E&WVW7BçfÇVSÖ–çFVç@¢&WGW&âG'VP§Ð¦7–æ2gVæ7F–öâ66WDö&¦V7D6öçFW‡B†¶–æBÆ–çFVçB—°¢–b‚–çFVçGÇÆö&¦V7D6öçFW‡E&WVW7BçfÇVRÓÖ–çFVçB—&WGW&âfÇ6P¢v—BæW‡EF–6²‚¢–b†ö&¦V7D6öçFW‡E&WVW7BçfÇVRÓÖ–çFVçB—&WGW&âfÇ6P¢òò&RÖ6GW&RB6ÆÂF–ÖRÂWfVâ–b6†ÆÆ÷r6÷W&6RÖWFFFv2&WÆ6V@¢òò–âÆ6S²66†VB6ö×WFVB66÷R—2æ÷B7Vff–6–VçBw&—FRWF†÷&—G’à¢6öç7B66÷SÖ6GW&Tö&¦V7D6öçFW‡E66÷R‚¢6öç7B6†–ÆE&÷WFW3Õ²tõ$”t”åô5U%4õ"rÂtõ$”t”åôtTôÔUE%’rÂttTôÔUE%•ôõ$”t”ârÂtõ$”t”åô4TåDU%ôôeôÔ52rÂtõ$”t”åô4TåDU%ôôeõdôÅTÔRuÒæ–æ6ÇVFW2†¶–æB“öö&¦V7D6öçFW‡D÷&–v–äÆÆ÷vVC ¢²u4äô5U%4õ%ôõ$”t”ârÂu4äô5U%4õ%ôu$”BrÂu4äõ4TÄT5D”ôåôu$”BrÂu4äô5U%4õ%õ4TÄT5DTBrÂu4äô5U%4õ%ô5D•dRrÂu4äõ4TÄT5D”ôåô5D•dRrÂu4äõ4TÄT5D”ôåô5U%4õ"rÂu4äõ4TÄT5D”ôåô5U%4õ%ôôde4UBuÒæ–æ6ÇVFW2†¶–æB“öö&¦V7D6öçFW‡E6æÆÆ÷vVC¦ö&¦V7D6öçFW‡DÆÆ÷vV@¢6öç7BW&Ö—GFVCÖ6†–ÆE&÷WFW2‡66÷R’Æ÷&–v–æÃÖ6†–ÆE&÷WFW2†–çFVçBç66÷R¢6öç7BfÆ–CÒ‡6ÖTö&¦V7D6öçFW‡D–çFVçB†–çFVçBÇ66÷R’bbö&¦V7D6öçFW‡D&Æö6¶VB‚’b`¢–çFVçBæ6çf2æ÷væW$Fö7VÖVçCòæ7F—fTVÆVÖVçCÓÓÖ–çFVçBæ6çf2bgW&Ö—GFVBæ–æ6ÇVFW2†¶–æB’bf÷&–v–æÂæ–æ6ÇVFW2†¶–æB’¢òò&VÆV6–ær§W7BF†—2ÖVçR$Tdõ$R–çfö¶–ærF†RW7F&Æ—6†VB†æFÆW"—0¢òòæV6W76'’f÷"æ÷&ÖÂ4õ$S266÷Röæöæ6RvVæW&F–öâæBÖöFÂ÷væW'6†—à¢ö&¦V7D6öçFW‡E&WVW7BçfÇVSÖçVÆÀ¢–b‚fÆ–B—&WGW&âfÇ6P¢–b†¶–æCÓÓÒt¤ô”âr—&WGW&â÷Vä¦ö–â‚¢–b†¶–æCÓÓÒtEUÄ”4DRr—&WGW&â÷VäGWÆ–6FR†fÇ6RÆfÇ6R¢–b†¶–æCÓÓÒtEUÄ”4DUôÄ”ä´TBr—&WGW&â÷VäGWÆ–6FR‡G'VRÆfÇ6R¢–b†¶–æCÓÓÒu$TäÔRr—&WGW&â÷Vå&VæÖR‚¢–b†¶–æCÓÓÒtõ$”t”åô5U%4õ"r—&WGW&â÷Vä÷&–v–åFô7W'6÷"‚¢–b†¶–æCÓÓÒtõ$”t”åôtTôÔUE%’r—&WGW&â÷Vä÷&–v–åFôvVöÖWG'’‚¢–b†¶–æCÓÓÒttTôÔUE%•ôõ$”t”âr—&WGW&â÷VävVöÖWG'•Fô÷&–v–â‚¢–b†¶–æCÓÓÒtõ$”t”åô4TåDU%ôôeôÔ52r—&WGW&â÷Vä÷&–v–åFõ7W&f6R‚¢–b†¶–æCÓÓÒtõ$”t”åô4TåDU%ôôeõdôÅTÔRr—&WGW&â÷Vä÷&–v–åFõföÇVÖR‚¢–b†¶–æCÓÓÒtDTÄUDRr—&WGW&â÷Väö&¦V7DFVÆWFR‚¢òò4ä—2&VçBÂæWfW"6öÖÖæBâöæÇ’fW&–f–VB6†–ÆB6öÖÖ—G0¢òòW†—7F–ær7W'6÷%÷Æ6RF&vWG2W6–ærF†RW†7Bg&÷¦Vâ6VÆV7F–öâà¢&WGW&âw&—FTö&¦V7E6æ†¶–æBÆ–çFVçBç66÷R§Ð¦gVæ7F–öâw&—FTö&¦V7E6æ†¶–æBÇ66÷R—°¢–b†¶–æCÓÓÒu4äô5U%4õ%ôõ$”t”âr—&WGW&âVF—B‚v7W'6÷%÷Fõ÷v÷&ÆEö÷&–v–ârÇ·Ò¢–b†¶–æCÓÓÒu4äô5U%4õ%ôu$”Br—&WGW&âVF—B‚v7W'6÷%÷Fõöw&–BrÇ·Ò¢–b†¶–æCÓÓÒu4äõ4TÄT5D”ôåôu$”Br—&WGW&âVF—B‚vö&¦V7G5÷Fõöw&–BrÇ¶ö&¦V7G3¥²ââç66÷Rç6VÆV7FVEÒÆ7F—fS§66÷Ræ7F—fWÒ¢–b†¶–æCÓÓÒu4äô5U%4õ%õ4TÄT5DTBr—&WGW&âVF—B‚v7W'6÷%÷Fõöö&¦V7G5÷6VÆV7FVBrÇ¶ö&¦V7G3¥²ââç66÷Rç6VÆV7FVE×Ò¢–b†¶–æCÓÓÒu4äô5U%4õ%ô5D•dRr—&WGW&âVF—B‚v7W'6÷%÷Æ6RrÇ·F&vWC¢tô$¤T5Eô5D•dRrÆ7F—fS§66÷Ræ7F—fRÆö&¦V7G3¥²ââç66÷Rç6VÆV7FVE×Ò¢–b†¶–æCÓÓÒu4äõ4TÄT5D”ôåô5D•dRr—&WGW&âVF—B‚vö&¦V7G5÷Fõö7F—fRrÇ¶ö&¦V7G3¥²ââç66÷Rç6VÆV7FVEÒÆ7F—fS§66÷Ræ7F—fWÒ¢–b†¶–æCÓÓÒu4äõ4TÄT5D”ôåô5U%4õ"r—&WGW&âVF—B‚vö&¦V7G5÷Fõö7W'6÷%ö–æF—f–GVÂrÇ¶ö&¦V7G3¥²ââç66÷Rç6VÆV7FVEÒÆ7F—fS§66÷Ræ7F—fWÒ¢–b†¶–æCÓÓÒu4äõ4TÄT5D”ôåô5U%4õ%ôôde4UBr—&WGW&âVF—B‚vö&¦V7G5÷Fõö7W'6÷%ö¶VWööfg6WBrÇ¶ö&¦V7G3¥²ââç66÷Rç6VÆV7FVEÒÆ7F—fS§66÷Ræ7F—fWÒ¢&WGW&âfÇ6P§Ð ¢òòö&¦V7B(i"6æW6W2F†R6ÖRæF—fRÖ6†V6¶VB66÷RæBF—7F6‚2$Ô"à¢òòöæÇ’F†R7W'&VçFÇ’÷VæVBö&¦V7BÖVçRæB—G2÷vâ7V&ÖVçR&RW†V×@¢òòg&öÒF†R6ö×WF–ærÖÖVçRwV&Bâ6Æ÷6–ær÷&WÆ6–ærF†R66÷R&WF—&W2—Bà¦6öç7BF÷6æ–çFVçC×6†ÆÆ÷u&Vb†çVÆÂ¦ÆWBF÷6æ&WGW&äfö7W3ÖçVÆÀ¦gVæ7F–öâ&WGW&åF÷6æfö7W2†WfVçB—°¢6öç7B6çf3×F÷6æ&WGW&äfö7W0¢F÷6æ&WGW&äfö7W3ÖçVÆÀ¢–b‚6çf3òæ—46öææV7FVB—&WGW&à¢WfVçBç&WfVçDFVfVÇB‚¢6çf2æfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ§Ð¦gVæ7F–öâWFFUF÷6æ†÷Vâ—°¢F÷6æ–çFVçBçfÇVSÖçVÆÀ¢–b‚÷Vâ—&WGW&à¢6öç7B66÷SÖ6GW&Tö&¦V7D6öçFW‡E66÷R‡G'VR’Æ6çf3Ö†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r¢–b‚66÷WÇÂ6çf2—&WGW&à¢F÷6æ–çFVçBçfÇVSÔö&¦V7Bæg&VW¦R‡·66÷RÆ6çf2Ç7FFS§7FFRçfÇVRÆÖW6ƒ¦ÖW6‚çfÇVRÇ6VÆV7F–öã¦ö&¦V7E6VÆV7F–öâçfÇVRÀ¢æÖS¦æÖRçfÇVRÇ66VæS§7FFRçfÇVSòç66VæRÆg&ÖS§7FFRçfÇVSòæg&ÖWÒ§Ð¦6öç7BF÷6æÆÆ÷vVCÖ6ö×WFVB‚‚“Óæö&¦V7D6öçFW‡E6æÆÆ÷vVB‡F÷6æ–çFVçBçfÇVSòç66÷R’§vF6‚‚‚“ÓçF÷6æ–çFVçBçfÇVSõ¶6GW&Tö&¦V7D6öçFW‡E66÷R‡G'VR’Ç7FFRçfÇVRÆÖW6‚çfÇVRÆö&¦V7E6VÆV7F–öâçfÇVRÆæÖRçfÇVRÆ†÷7BçfÇVUÓ¦çVÆÂÆÆ—fSÓç°¢–b‡F÷6æ–çFVçBçfÇVRbb6ÖTö&¦V7D6öçFW‡D–çFVçB‡F÷6æ–çFVçBçfÇVRÆÆ—fSòå³ÓóöçVÆÂ’—F÷6æ–çFVçBçfÇVSÖçVÆÀ§ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦gVæ7F–öâ6†ö÷6UF÷6æ†¶–æB—°¢6öç7B–çFVçC×F÷6æ–çFVçBçfÇVRÇ66÷SÖ6GW&Tö&¦V7D6öçFW‡E66÷R‡G'VR¢6öç7B6ö×WF–æsÖvÆö&ÅF†—2æFö7VÖVçCòçVW'•6VÆV7F÷"‚u·&öÆSÒ&F–Æör%Õ¶FF×7FFSÒ&÷Vâ%ÒÅ·&öÆSÒ&ÆW'FF–Æör%Õ¶FF×7FFSÒ&÷Vâ%ÒÅ·&öÆSÒ&ÖVçR%Õ¶FF×7FFSÒ&÷Vâ%Ó¦æ÷B‚æö&¦V7BÖÖVçV&"ÖÖVçR“¦æ÷B‚æö&¦V7BÖÖVçV&"×6æ“¦æ÷B‚æö&¦V7B×f–Ww÷'BÖ6ö×7B’r¢6öç7BfÆ–CÒ†–çFVçBbb6ö×WF–ærbg6ÖTö&¦V7D6öçFW‡D–çFVçB†–çFVçBÇ66÷R’b`¢ö&¦V7D6öçFW‡E6æÆÆ÷vVB†–çFVçBç66÷R’æ–æ6ÇVFW2†¶–æB’bfö&¦V7D6öçFW‡E6æÆÆ÷vVB‡66÷R’æ–æ6ÇVFW2†¶–æB’¢F÷6æ–çFVçBçfÇVSÖçVÆÀ¢–b‚fÆ–B—&WGW&âfÇ6P¢F÷6æ&WGW&äfö7W3Ö–çFVçBæ6çf0¢ÖVçV&%fÇVRçfÇVSÒrp¢&WGW&âw&—FTö&¦V7E6æ†¶–æBÇ66÷R§Ð  ¢òòGvò7GVÂ&V¶ÖVçV&'2ÂöæRW†6ÇW6—fRÖVçR÷væW"â6Æ÷6–ær†–FFVà¢òò&ö÷BæWfW"6ÆV'2â7F—fRÖVçR–âF†R÷F†W"&ö÷Bà¦6öç7Bö&¦V7Ef–Ww÷'DÖVçT¶W—3ÖæWr6WB…²v÷b×f–WrrÂv÷b×6VÆV7BrÂv÷bÖFBrÂvö&¦V7BrÂv÷bÖ6ö×7BuÒ¦6öç7BvÆö&ÄÖVçV&$ÖöFVÃÖ6ö×WFVB‡°¢vWC¢‚“Óæö&¦V7Ef–Ww÷'DÖVçT¶W—2æ†2†ÖVçV&%fÇVRçfÇVR“òrs¦ÖVçV&%fÇVRçfÇVRÀ¢6WC§fÇVSÓç¶–b‡fÇVWÇÂö&¦V7Ef–Ww÷'DÖVçT¶W—2æ†2†ÖVçV&%fÇVRçfÇVR’–ÖVçV&%fÇVRçfÇVS×fÇVWÇÂrwÐ§Ò¦6öç7Bö&¦V7Ef–Ww÷'DÖVçV&$ÖöFVÃÖ6ö×WFVB‡°¢vWC¢‚“Óæö&¦V7Ef–Ww÷'DÖVçT¶W—2æ†2†ÖVçV&%fÇVRçfÇVR“öÖVçV&%fÇVRçfÇVS¢rrÀ¢6WC§fÇVSÓç¶–b‡fÇVWÇÆö&¦V7Ef–Ww÷'DÖVçT¶W—2æ†2†ÖVçV&%fÇVRçfÇVR’–ÖVçV&%fÇVRçfÇVS×fÇVWÇÂrwÐ§Ò§vF6‚†F—7Æ’Â‚“Óç¶ÖVçV&%fÇVRçfÇVSÒrwÒ¢òò&ÆVæFW"Bã2ã"d”Us4EôÕEöVF—F÷%öÖVçW3¢6öÖÖöâf–WrÂæBF†RW†—7F–æp¢òòÖW6‚ÖFBÆ—7B†F—&V7B–âVF—BÖW6‚ÂæW7FVBVæFW"FB(i"ÖW6‚–âö&¦V7BÖöFR’à¦6öç7Bf–Ww÷'DÖVçU&÷sÒ†–BÆÆ&VÂÆVæ&ÆVBÇ'VâÇ6†÷'F7WCÒrrÆfö7W3×G'VR“Óâ‡¶–BÆÆ&VÂÆVæ&ÆVC¢Væ&ÆVBÇ'VâÇ6†÷'F7WBÆfö7W7Ò¦6öç7Bf–Ww÷'DÖVçU6WÖ–CÓâ‡¶–BÇ6W&F÷#§G'VWÒ¦6öç7Bf–Ww÷'DÖVçT'&æ6ƒÒ†–BÆÆ&VÂÆ6†–ÆG&VâÆW‡G&×·Ò“Óâ‡¶–BÆÆ&VÂÆ6†–ÆG&VâÂââæW‡G&Ò¦6öç7Bf–Ww÷'E&–Ö—F—fU&÷w3Ö6ö×WFVB‚‚“Óç°¢6öç7BVF—F–æsÖF—7Æ’çfÇVSÓÓÒvVF—Bp¢6öç7BÆÆ÷vVCÖöæÆ–æRçfÇVRbb'W7’çfÇVRbb&Wf–Wv–ærçfÇVRbbÖöFVÄÆö6¶VBçfÇVRbb‚VF—F–æwÇÇw&—F&ÆRçfÇVR¢&WGW&â&–Ö—F—fW2æf–ÇFW"‚…¶¶–æEÒ“ÓâVF—F–æwÇÆ¶–æBÓÒvV×G’r’æfÆDÖ‚…¶¶–æBÆÆ&VÅÒ“Óç°¢6öç7B—FVÓ×f–Ww÷'DÖVçU&÷r‚vFBÒr¶¶–æBÆÆ&VÂÆÆÆ÷vVBÂ‚“Óç6†R†¶–æB’¢&WGW&â¶–æCÓÓÒvw&–BwÇÆ¶–æCÓÓÒvV×G’sõ·f–Ww÷'DÖVçU6W‚vFB×6WÒr¶¶–æB’Æ—FVÕÓ¥¶—FVÕÐ¢Ò§Ò¦6öç7Bf–Ww÷'Ef–Wu&÷w3Ö6ö×WFVB‚‚“Óå°¢f–Ww÷'DÖVçU&÷r‚w6†÷r×FööÆ&"rÇf–Ww÷'E&Vv–öç2çfÇVRçFööÆ&#ò~™©‰xþŠxnXú>[z^X[~jòs¢~i‹îzK®ŠxnXú>[z^X[~jòrÆ6åFövvÆUf–Ww÷'E&Vv–öç2çfÇVRÂ‚“ÓçFövvÆUf–Ww÷'E&Vv–öâ‚wFööÆ&"r’ÂuBr’À¢f–Ww÷'DÖVçU&÷r‚w6†÷r×6–FV&"rÇ6†÷uf–Ww÷'E6–FV&"çfÇVSò~™©‰xþŠxnXú>Kê~jòs¢~i‹îzK®ŠxnXú>Kê~jòrÆ6åFövvÆUf–Ww÷'E&Vv–öç2çfÇVRÂ‚“ÓçFövvÆUf–Ww÷'E&Vv–öâ‚w6–FV&"r’Âtâr’À¢f–Ww÷'DÖVçU6W‚wf–Wr×6WÓr’À¢f–Ww÷'DÖVçU&÷r‚vg&ÖR×6VÆV7FVBrÂ~jnXZ^˜žKŠÒrÆ6äg&ÖUf–Ww÷'BçfÇVRÂ‚“Óæg&ÖU6VÆV7FVDÖW6†W2‚’ÂtçVÒâr’À¢f–Ww÷'DÖVçU&÷r‚vg&ÖRÖÆÂrÂ~jnXZ^XúþŠx{ÙjÂrÆ6äg&ÖUf–Ww÷'BçfÇVRÆg&ÖTÆÄÖW6†W2Ât†öÖRr’À¢f–Ww÷'DÖVçU&÷r‚w&ö¦V7F–öârÂ~˜þŠxnûÈþjÚ>KªBrÇG'VRÇFövvÆU&ö¦V7F–öâÂtçVÓRr’À¢f–Ww÷'DÖVçU&÷r‚vÆö6Â×f–WrrÆÆö6ÅF&vWBçfÇVSò~˜X{®[˜:ŽŠxnY»âs¢~Xˆ~hÚ.[˜:ŽŠxnY»ârÂÆö6ÅF&vWBçfÇVWÇÆÆö6ÄVÆ–v–&ÆRçfÇVRÇFövvÆTÆö6Åf–WrÂtçVÒòr’À¢f–Ww÷'DÖVçU6W‚wf–Wr×6WÓ"r’À¢f–Ww÷'DÖVçT'&æ6‚‚v6ÖW&2rÂ~y»ŽiË¢rÅ·f–Ww÷'DÖVçU&÷r‚v6ÖW&×FövvÆRrÆ–ä6ÖW&çfÇVSò~‹ùNY¹îXéþŠxnXú2s¢~YË®išþy»ŽiË®XùnišòrÆ–ä6ÖW&çfÇVWÇÂg&ÖT6ÖW&çfÇVRbbÆö6ÅF&vWBçfÇVRbbçVÖW&–5G&ç6f÷&ÒçfÇVRÇFövvÆU66VæT6ÖW&ÂtçVÓr•Ò’À¢f–Ww÷'DÖVçT'&æ6‚‚wf–Wwö–çBrÂ~ŠxnŠy"rÆ†—5f–Wtw&÷W2æfÆDÖ‚‡—"Æ’“Óå²âââ†“õ·f–Ww÷'DÖVçU6W‚wf–WrÖ†—2×6WÒr¶’•Ó¥µÒ’Âââç—"æÖ‚…¶¶W’ÆÆ&VÂÅöÆ–6W2Ç6†÷'F7WEÒ“Óçf–Ww÷'DÖVçU&÷r‚wf–WrÒr¶¶W’ÆÆ&VÂÂçVÖW&–5G&ç6f÷&ÒçfÇVRÂ‚“Óç6WD6Ò†¶W’’Ç6†÷'F7WB’•Ò’’À¢f–Ww÷'DÖVçU&÷r‚wf–WrÖ—6òrÂsC\+yJŽh‹~ŠxnŠy"rÂçVÖW&–5G&ç6f÷&ÒçfÇVRÂ‚“Óç6WD6Ò‚v—6òr’’À¢f–Ww÷'DÖVçU6W‚wf–Wr×6WÓ2r’À¢f–Ww÷'DÖVçU&÷r‚wVB×f–WrrÂ~Y¹¾ŠxnY»â+rK¸^ZûÎˆŠ¢rÆ6ä÷VåVEf–WrçfÇVRÇFövvÆUVEf–WrÂt7G&Â´ÇBµr’À¢f–Ww÷'DÖVçU&÷r‚vÖ†–Ö—¦RrÆÖ…f–Ww÷'BçfÇVSò~h.ZHÞXˆnjòs¢~iÈZJ~XÉb4BŠxnXú2rÆ6äÖ†–Ö—¦Uf–WrçfÇVRÇFövvÆTÖ…f–Ww÷'BÂt7G&Âµ76Rr’À¢f–Ww÷'DÖVçU&÷r‚w&W6WB×æVÇ2rÇæVÇ2çfÇVRç6÷W&6Sò~h.ZHÒ&ÆVæFW"XéþZx¾Xˆnjòs¢~˜xÞ{Úî{Ùš^XˆnjòrÇG'VRÇ&W6WEæVÇ2’À¢f–Ww÷'DÖVçU&÷r‚w&W7F÷&RÖæF—fRrÂ~h.ZHÒ&ÆVæFW"XéþyIþŠxnŠy"rÇG'VRÇ&W7F÷&TæF—fR’À¢f–Ww÷'DÖVçU&÷r‚w6fR×f–WrrÂ~KùÞZÙŽ[Ù>X˜ÞŠxnŠy.X‹&ÆVæFW"rÆ6å6fUf–WrçfÇVRÆ÷Våf–Wu6fRÂrrÆfÇ6R¢Ò ¦6öç7Bö&¦V7Ef–Ww÷'Dw&÷W3Ö6ö×WFVB‚‚“Óç°¢6öç7B&÷s×f–Ww÷'DÖVçU&÷rÇ6W×f–Ww÷'DÖVçU6WÆ'&æ6ƒ×f–Ww÷'DÖVçT'&æ6€¢6öç7BF—6&ÆVCÒ†–BÆÆ&VÂ“Óâ‡¶–BÆÆ&VÂÆVæ&ÆVC¦fÇ6RÇVæ–×ÆVÖVçFVC§G'VWÒ¢6öç7B&–Ö—F—fW5&÷w3×f–Ww÷'E&–Ö—F—fU&÷w2çfÇVP¢6öç7Bf–Wu&÷w3×f–Ww÷'Ef–Wu&÷w2çfÇVP¢6öç7B6VÆV7EG—U&÷w3Õ°¢ââæö&¦V7E6VÆV7EG—U&÷w2æÖ‚†—FVÒÆ’“Óæ—FVÓÓÓÖçVÆÃ÷6W‚w6VÆV7B×G—R×6WÒr¶’“ ¢ö&¦V7E6VÆV7EG—U7W÷'FVB†—FVÕ³Ò“÷&÷r‚w6VÆV7B×G—RÒr¶—FVÕ³ÒÆ—FVÕ³ÒÆ6å6VÆV7Dö&¦V7EG—R†—FVÕ³Ò’Â‚“Óç6VÆV7Dö&¦V7EG—R†—FVÕ³Ò’“ ¢F—6&ÆVB‚w6VÆV7B×G—RÒr¶—FVÕ³ÒÆ—FVÕ³Ò’’À¢6W‚w6VÆV7B×G—RÖW‡FVæBÖF—f–FW"r’À¢&÷r‚w6VÆV7B×G—RÖW‡FVæBÖÆ&VÂrÂ~hšž[^˜žXË®ûÈŽ{Ùš^™˜NXªûÈ’rÆfÇ6R’À¢ââæö&¦V7E6VÆV7EG—U&÷w2æf–ÇFW"†—FVÓÓæ—FVÒbfö&¦V7E6VÆV7EG—U7W÷'FVB†—FVÕ³Ò’’æÖ‚…¶¶–æBÆÆ&VÅÒ“Óà¢&÷r‚w6VÆV7B×G—RÖW‡FVæBÒr¶¶–æBÂ~hšž[R+rr¶Æ&VÂÆ6å6VÆV7Dö&¦V7EG—R†¶–æB’Â‚“Óç6VÆV7Dö&¦V7EG—R†¶–æBÇG'VR’’¢Ð¢6öç7B6VÆV7Dw&÷WVE&÷w3Õ°¢ââæw&÷WVE&÷w2æÖ‚…¶¶–æBÆÆ&VÅÒ“Óæw&÷WVEG—U7W÷'FVB†¶–æB“ð¢&÷r‚w6VÆV7BÖw&÷WVBÒr¶¶–æBÆÆ&VÂÆ6å6VÆV7Dö&¦V7Dw&÷WVB†¶–æB’Â‚“Óç6VÆV7Dö&¦V7Dw&÷WVB†¶–æB’“ ¢F—6&ÆVB‚w6VÆV7BÖw&÷WVBÒr¶¶–æBÆÆ&VÂ’’À¢6W‚w6VÆV7BÖw&÷WVBÖW‡FVæBÖF—f–FW"r’Ç&÷r‚w6VÆV7BÖw&÷WVBÖW‡FVæBÖÆ&VÂrÂ~hšž[^˜žXË®ûÈŽ{Ùš^™˜NXªûÈ’rÆfÇ6R’À¢ââæw&÷WVE&÷w2æf–ÇFW"‚…¶¶–æEÒ“Óæw&÷WVEG—U7W÷'FVB†¶–æB’’æÖ‚…¶¶–æBÆÆ&VÅÒ“Óà¢&÷r‚w6VÆV7BÖw&÷WVBÖW‡FVæBÒr¶¶–æBÂ~hšž[R+rr¶Æ&VÂÆ6å6VÆV7Dö&¦V7Dw&÷WVB†¶–æB’Â‚“Óç6VÆV7Dö&¦V7Dw&÷WVB†¶–æBÇG'VR’’¢Ð¢6öç7B6VÆV7DÆ–æ¶VE&÷w3Õ°¢&÷r‚w6VÆV7BÖÆ–æ¶VBÖFFrÂ~xšžKÙ>i[hÚârÆ6å6VÆV7DÆ–æ¶VDFF‚’Â‚“Óç6VÆV7Dö&¦V7DÆ–æ¶VDFF‚’’À¢&÷r‚w6VÆV7BÖÆ–æ¶VBÖÖFW&–ÂrÂ~iÙ‹J‚rÆ6å6VÆV7DÆ–æ¶VDÖFW&–Â‚’Â‚“Óç6VÆV7Dö&¦V7DÆ–æ¶VDÖFW&–Â‚’’ÆF—6&ÆVB‚w6VÆV7BÖÆ–æ¶VBÖ6öÆÆV7F–öârÂ~™¸nY‚r’À¢F—6&ÆVB‚w6VÆV7BÖÆ–æ¶VB×'F–6ÆRrÂ~{).ZÙ{;¾{¹òr’ÆF—6&ÆVB‚w6VÆV7BÖÆ–æ¶VBÖÆ–'&'’rÂ~[©2r’À¢F—6&ÆVB‚w6VÆV7BÖÆ–æ¶VBÖÆ–'&'’ÖFFrÂ~[©>ûÈŽxšžKÙ>i[hÚîûÈ’r’À¢6W‚w6VÆV7BÖÆ–æ¶VBÖW‡FVæBÖF—f–FW"r’Ç&÷r‚w6VÆV7BÖÆ–æ¶VBÖW‡FVæBÖÆ&VÂrÂ~hšž[^˜žXË®ûÈŽ{Ùš^™˜NXªûÈ’rÆfÇ6R’À¢&÷r‚w6VÆV7BÖÆ–æ¶VBÖW‡FVæBÖFFrÂ~hšž[R+rxšžKÙ>i[hÚârÆ6å6VÆV7DÆ–æ¶VDFF‚’Â‚“Óç6VÆV7Dö&¦V7DÆ–æ¶VDFF‡G'VR’’À¢&÷r‚w6VÆV7BÖÆ–æ¶VBÖW‡FVæBÖÖFW&–ÂrÂ~hšž[R+riÙ‹J‚rÆ6å6VÆV7DÆ–æ¶VDÖFW&–Â‚’Â‚“Óç6VÆV7Dö&¦V7DÆ–æ¶VDÖFW&–Â‡G'VR’¢Ð¢6öç7B6VÆV7E&÷w3Õ°¢&÷r‚w6VÆV7BÖÆÂrÂ~XZŽ˜’rÆ6ä–çfW'Dö&¦V7E6VÆV7F–öâçfÇVRÇ6VÆV7DÆÂÂtr’À¢&÷r‚w6VÆV7BÖæöæRrÂ~XùnkhŽXZŽ˜’rÆ6ä–çfW'Dö&¦V7E6VÆV7F–öâçfÇVRÆFW6VÆV7DÆÂÂtÇB´r’À¢&÷r‚w6VÆV7BÖ–çfW'BrÂ~XøÞ˜’rÆ6ä–çfW'Dö&¦V7E6VÆV7F–öâçfÇVRÆ–çfW'D7W'&VçDö&¦V7E6VÆV7F–öâÂt7G&Â´’r’À¢6W‚w6VÆV7B×6WÓr’Ç&÷r‚w6VÆV7BÖ&÷‚rÂ~jn˜’rÆ6äö&¦V7D&÷‚çfÇVRÆ&÷…FööÂÂt"r’Ç&÷r‚w6VÆV7BÖ6—&6ÆRrÂ~X‹~˜’rÆ6ä6—&6ÆU6VÆV7B‚’Ç7F'D6—&6ÆU6VÆV7BÂt2r’Ç&÷r‚w6VÆV7BÖÆ76òrÂ~ZY~{J.˜žhº’rÆ6äÆ76õFööÂ‚’Ç7F'DÆ76õFööÂÂt7G&Â¾Xû>™Jâr’À¢6W‚w6VÆV7B×6WÓ"r’Ç²ââç&÷r‚w6VÆV7BÖ6ÖW&rÂ~˜žhºžkK¾XªŽy»ŽiË¢rÂ6ÖW&6VÆV7F–öåF&vWB‚’Æ6†ö÷6T7F—fT6ÖW&’ÇF—FÆS¦6ÖW&6VÆV7F–öåF&vWB‚“òææÖWÇÂ~[Ù>X˜ÞXø.ˆ>ŠxnXú>k*iÈžXúþŠx8Xúþ˜žy¨NXéþyIþy»ŽiË¢wÒÇ²ââç&÷r‚w6VÆV7BÖÖ—'&÷"rÂ~™YÎX8þ˜žhº’rÆ6å6VÆV7Dö&¦V7DÖ—'&÷"‚’Â‚“Óæ6†ö÷6Tö&¦V7DÖ—'&÷"‚’’ÇF—FÆS¢~hÈžXéþyIþ[znXû>YÞz{Y(Î{ÉnXû~˜žhºžûÈÎKˆÞhÈžz›®™{NKØÞ{ÚâwÒÇ&÷r‚w6VÆV7BÖÖ—'&÷"ÖW‡FVæBrÂ~hšž[R+r™YÎX8þ˜žhºžûÈŽ{Ùš^™˜NXªûÈ’rÆ6å6VÆV7Dö&¦V7DÖ—'&÷"‚’Â‚“Óæ6†ö÷6Tö&¦V7DÖ—'&÷"‡G'VR’’ÆF—6&ÆVB‚w6VÆV7B×&æFöÒrÂ~™¨þiË®˜žhº’r’À¢6W‚w6VÆV7B×6WÓ2r’ÆF—6&ÆVB‚w6VÆV7BÖÖ÷&RÖÆW72rÂ~hšžZJ~ûÈþ{Êž[þ˜žhº’r’Ç6W‚w6VÆV7B×6WÓBr’À¢'&æ6‚‚w6VÆV7B×G—RrÂ~hÈž{¾Yè¾XZŽ˜’rÇ6VÆV7EG—U&÷w2Ç¶6öçFVçD6Æ73¢vö&¦V7B×6VÆV7B×G—RÖÖVçRrÆ&–Æ&VÃ¢~hÈž{¾Yè¾XZŽ˜’6VÆV7B'’G—RwÒ’Æ'&æ6‚‚w6VÆV7BÖw&÷WVBrÂ~h‰{¸N˜žhº’rÇ6VÆV7Dw&÷WVE&÷w2Ç¶6öçFVçD6Æ73¢vö&¦V7B×6VÆV7BÖw&÷WVBÖÖVçRrÆ&–Æ&VÃ¢~h‰{¸N˜žhº’6VÆV7Bw&÷WVBwÒ’Æ'&æ6‚‚w6VÆV7BÖÆ–æ¶VBrÂ~y»Ž‹ùî˜žhº’rÇ6VÆV7DÆ–æ¶VE&÷w2Ç¶&–Æ&VÃ¢~y»Ž‹ùî˜žhº’6VÆV7BÆ–æ¶VBrÆ6öçFVçD6Æ73¢vö&¦V7B×6VÆV7BÖÆ–æ¶VBÖÖVçRwÒ’Ç&÷r‚w6VÆV7B×GFW&ârÂ~hÈžjŠ[Èþ˜žhºž(
brÆ6å6VÆV7Dö&¦V7EGFW&â‚’Æ÷Väö&¦V7EGFW&âÂrrÆfÇ6R¢Ð¢6öç7Bö&¦V7E&÷w3Õ°¢'&æ6‚‚wG&ç6f÷&ÒrÂ~XùŽhÚ"rÅ·&÷r‚vÖ÷fRrÂ~z{¾Xª‚rÆö&¦V7Dw&$VÆ–v–&ÆR‚’Â‚“ÓæÆVæ6„ö&¦V7Dw&$g&öÔÖVçR‚vÖ÷fRr’ÂtrrÆfÇ6R’À¢&÷r‚w&÷FFRrÂ~ix¾‹ÚÂrÆö&¦V7Dw&$VÆ–v–&ÆR‚w&÷FFRr’Â‚“ÓæÆVæ6„ö&¦V7Dw&$g&öÔÖVçR‚w&÷FFRr’Âu"rÆfÇ6R’À¢&÷r‚w66ÆRrÂ~{ÊžiKârÆö&¦V7Dw&$VÆ–v–&ÆR‚w66ÆRr’Â‚“ÓæÆVæ6„ö&¦V7Dw&$g&öÔÖVçR‚w66ÆRr’Âu2rÆfÇ6R•Ò’À¢'&æ6‚‚v÷&–v–ârÂ~Šëî{ÚîXéþx+’rÆö&¦V7D6öçFW‡D÷&–v–å&÷w2æÖ†—FVÓÓâ‡²ââç&÷r†—FVÒæ¶–æBÆ—FVÒæÆ&VÂÆ—FVÒæ¶–æCÓÓÒtõ$”t”åô4TåDU%ôôeõdôÅTÔRsö6ä÷&–v–åFõföÇVÖR‚“¦—FVÒæ¶–æCÓÓÒtõ$”t”åô4TåDU%ôôeôÔ52sö6ä÷&–v–åFõ7W&f6R‚“¥²tõ$”t”åôtTôÔUE%’rÂttTôÔUE%•ôõ$”t”âuÒæ–æ6ÇVFW2†—FVÒæ¶–æB“ö6ä÷&–v–åFôvVöÖWG'’‚“¦—FVÒæ¶–æCÓÓÒtõ$”t”åô5U%4õ"sö6äÇ•G&ç6f÷&ÒçfÇVS¦fÇ6RÆ—FVÒæ¶–æCÓÓÒtõ$”t”åô4TåDU%ôôeõdôÅTÔRsö÷Vä÷&–v–åFõföÇVÖS¦—FVÒæ¶–æCÓÓÒtõ$”t”åô4TåDU%ôôeôÔ52sö÷Vä÷&–v–åFõ7W&f6S¦—FVÒæ¶–æCÓÓÒttTôÔUE%•ôõ$”t”âsö÷VävVöÖWG'•Fô÷&–v–ã¦—FVÒæ¶–æCÓÓÒtõ$”t”åôtTôÔUE%’sö÷Vä÷&–v–åFôvVöÖWG'“¦÷Vä÷&–v–åFô7W'6÷"ÂrrÆfÇ6R’ÇF—FÆS¦—FVÒæVævÆ—6‚ÇVæ–×ÆVÖVçFVC¢—FVÒç&÷WFWÒ’’Ç¶&–Æ&VÃ¢~Šëî{ÚîXéþx+’6WB÷&–v–âwÒ’À¢'&æ6‚‚w6ærÂ~YŽ™˜BrÆö&¦V7D6öçFW‡E6æ&÷w2æfÆDÖ†—FVÓÓå°¢âââ†—FVÒç6W&F÷#õ·6W‚vö&¦V7B×6æ×6Wr•Ó¥µÒ’À¢²ââç&÷r†—FVÒæ¶–æBÆ—FVÒæÆ&VÂÇF÷6æÆÆ÷vVBçfÇVRæ–æ6ÇVFW2†—FVÒæ¶–æB’Â‚“Óæ6†ö÷6UF÷6æ†—FVÒæ¶–æB’ÂrrÆfÇ6R’ÇF—FÆS¦—FVÒæVævÆ—6‚ÇVæ–×ÆVÖVçFVC¢—FVÒç&÷WFWÐ¢Ò’Ç¶6öçFVçD6Æ73¢vö&¦V7BÖÖVçV&"×6ærÆ&–Æ&VÃ¢~YŽ™˜B6æwÒ’À¢6W‚vö&¦V7B×6WÓr’À¢&÷r‚vGWÆ–6FRrÂ~xºÎz¸¾ZHÞX‹nZûž‹rÆ6äGWÆ–6FRçfÇVRbbÆö6ÅF&vWBçfÇVRÂ‚“Óæ÷VäGWÆ–6FR‚’Âu6†–gB´BrÆfÇ6R’À¢&÷r‚vGWÆ–6FRÖÆ–æ¶VBrÂ~X‰¾[»®X[Kª¾{ÙjÎXšþiÊÂrÆ6äGWÆ–6FRçfÇVRbbÆö6ÅF&vWBçfÇVRÂ‚“Óæ÷VäGWÆ–6FR‡G'VR’ÂtÇB´BrÆfÇ6R’À¢&÷r‚v¦ö–ârÂ~YŽ[›nK‹®kK¾XªŽZûž‹rÂ¦ö–å—"çfÇVRÆ÷Vä¦ö–âÂt7G&Â´¢rÆfÇ6R’À¢&÷r‚vÇ’rÂ~[©NyJŽZûž‹XùŽhÚ"rÆ6äÇ•G&ç6f÷&ÒçfÇVRÆ÷VäÇ•G&ç6f÷&ÒÂt7G&Â´rÆfÇ6R’À¢&÷r‚w&VæÖRrÂ~˜xÞYÞYÞZûž‹rÆ6å&VæÖRçfÇVRÆ÷Vå&VæÖRÂtc"rÆfÇ6R’À¢6W‚vö&¦V7B×6WÓ"r’À¢&÷r‚w6–ævÆR×W6W"rÂ~Šz>™šN˜žKŠÞZûž‹y¨N{ÙjÎX[Kª²rÆ6äÖ¶U6–ævÆUW6W"çfÇVRÆ÷Vå6–ævÆUW6W$ÖW6‚ÂrrÆfÇ6R’À¢&÷r‚v&ööÆVârÂ~[ú¾˜	þ[ˆ>[	NûÈŽKŠNKŠ®h˜˜ž{ÙjÎûÈ’rÂV–6´&ööÅ—"çfÇVRÂ‚“Óæ÷VåV–6´F–ffW&Væ6R‚’ÂrrÆfÇ6R’À¢6W‚vö&¦V7B×6WÓ2r’À¢'&æ6‚‚w6†÷v†–FRrÂ~i‹îzK®ûÈþ™©‰xòrÅ°¢&÷r‚v†–FR×6VÆV7FVBrÂ~™©‰xþh˜˜žZûž‹rÆ6ä†–FTö&¦V7G2çfÇVRÆ†–FU6VÆV7FVDö&¦V7G2Ât‚r’À¢&÷r‚v†–FR×Vç6VÆV7FVBrÂ~™©‰xþiÊ®˜ž{ÙjÂrÆ6ä†–FUVç6VÆV7FVDö&¦V7G2çfÇVRÆ†–FUVç6VÆV7FVDö&¦V7G2Âu6†–gB´‚r’À¢&÷r‚w&WfVÂrÂ~i‹îzK®™©‰xþZûž‹rÆ6å&WfVÄö&¦V7G2çfÇVRÇ&WfVÄ†–FFVäö&¦V7G2ÂtÇB´‚r•Ò’À¢âââ‡7FFRçfÇVSòæö&¦V7DFVÆWFTVæ&ÆVCÓÓ×G'VSõ·&÷r‚vFVÆWFRÖö&¦V7BrÆö&¦V7DFVÆWFU66÷RçfÇVSòæÖFW&–Ãò~XŠ™šNZûž‹[›nKùÞyYžiÙ‹JŽûÈ„f¶RW6W.ûÈž(
bs¢~XŠ™šNZûž‹(
brÂö&¦V7DFVÆWFU66÷RçfÇVRÆÆVæ6„ö&¦V7DFVÆWFTg&öÔÖVçRÂu‚òFVÆWFRrÆfÇ6R•Ó¥µÒ¢Ð¢&WGW&â°¢¶–C¢v÷b×f–WrrÆÆ&VÃ¢~ŠxnY»ârÆ—FV×3§f–Wu&÷w7ÒÀ¢¶–C¢v÷b×6VÆV7BrÆÆ&VÃ¢~˜žhº’rÆ—FV×3§6VÆV7E&÷w7ÒÀ¢¶–C¢v÷bÖFBrÆÆ&VÃ¢~k{¾XªrÆ—FV×3¥¶'&æ6‚‚vÖW6‚ÖFBrÂ~{ÙjÂrÇ&–Ö—F—fW5&÷w2’ÆF—6&ÆVB‚vFBÖ7W'fRrÂ~i».{«òr’ÆF—6&ÆVB‚vFB×7W&f6RrÂ~i».™Ú"r’ÆF—6&ÆVB‚vFBÖÖWF&ÆÂrÂ~‰èÞy2r’ÆF—6&ÆVB‚vFB×FW‡BrÂ~ih~iÊÂr’ÆF—6&ÆVB‚vFB×föÇVÖRrÂ~KÙ>zzòr’ÆF—6&ÆVB‚vFBÖw&V6R×Væ6–ÂrÂ~‰ÊzÉBr’Ç6W‚vFB×6W×G—W2r’ÆF—6&ÆVB‚vFBÖ&ÖGW&RrÂ~šªŽiëbr’ÆF—6&ÆVB‚vFBÖÆGF–6RrÂ~i›njÂr’ÆF—6&ÆVB‚vFBÖV×G’Öö&¦V7BrÂ~z›®xšžKÙ2r’Æ'&æ6‚‚vFBÖ–ÖvRrÂ~Y»îX8òrÅ·&÷r‚vFB×&VfW&Væ6RÖ–ÖvRrÂ~Xø.ˆ2rÇ&VfW&Væ6T–ÖvTFDf–Æ&ÆRçfÇVRÂ‚“Óæ÷Vå&VfW&Væ6T–ÖvR‚vFBrÂu$TdU$Tä4Rr’ÂrrÆfÇ6R’Ç&÷r‚vFBÖ&6¶w&÷VæBÖ–ÖvRrÂ~ˆ8ÎišòrÇ&VfW&Væ6T–ÖvTFDf–Æ&ÆRçfÇVRÂ‚“Óæ÷Vå&VfW&Væ6T–ÖvR‚vFBrÂt$4´u$õTäBr’ÂrrÆfÇ6R•Ò’ÆF—6&ÆVB‚vFBÖÆ–v‡BrÂ~xþXX’r’ÆF—6&ÆVB‚vFBÖ6ÖW&rÂ~y»ŽiË¢r•×ÒÀ¢¶–C¢vö&¦V7BrÆÆ&VÃ¢~xšžKÙ2rÆ—FV×3¦ö&¦V7E&÷w2Æ6öçFVçD6Æ73¢vö&¦V7BÖÖVçV&"ÖÖVçRwÐ¢Ð§Ò¦gVæ7F–öâWFFTö&¦V7Ef–Ww÷'E7V&ÖVçR†–BÆ÷Vâ—¶–b†–CÓÓÒw6ær—WFFUF÷6æ†÷Vâ—Ð¦gVæ7F–öâ&WGW&äö&¦V7Ef–Ww÷'DÖVçTfö7W2†WfVçB—·&WGW&åF÷6æfö7W2†WfVçB“¶–b‚WfVçBæFVfVÇE&WfVçFVB—&W7F÷&Uf–Ww÷'Dfö7W4öä6Æ÷6R†WfVçB—Ð¦gVæ7F–öâ'Väö&¦V7Ef–Ww÷'DÖVçR†–B—°¢–b†F—7Æ’çfÇVRÓÒvö&¦V7BwÇÂö&¦V7Ef–Ww÷'DÖVçT¶W—2æ†2†ÖVçV&%fÇVRçfÇVR’—&WGW&âfÇ6P¢gVæ7F–öâf–æB†—FV×2—¶f÷"†6öç7B—FVÒöb—FV×2—¶–b†—FVÒæ–CÓÓÖ–B—&WGW&â—FVÓ¶6öç7B6†–ÆCÖ—FVÒæ6†–ÆG&Vâbff–æB†—FVÒæ6†–ÆG&Vâ“¶–b†6†–ÆB—&WGW&â6†–ÆG×&WGW&âçVÆÇÐ¢6öç7B—FVÓÖf–æB†ö&¦V7Ef–Ww÷'Dw&÷W2çfÇVRæfÆDÖ†w&÷WÓæw&÷Wæ—FV×2’¢–b‚—FVÓòæVæ&ÆVGÇÇG—Vöb—FVÒç'VâÓÒvgVæ7F–öâr—&WGW&âfÇ6P¢òòW†—7F–ærÖöFÂ&÷WFW2&WF–âF†V—"÷vâfö7W2ö6Æ÷6R†æFÆ–ærÂ–æ6ÇVF–ærrõ"À¢òò6ææBFVÆWF–öââ–ÖÖVF–FRf–Ww÷'B7F–öç2&W7F÷&Rfö7W2gFW"6Æ÷6Rà¢–b†—FVÒæfö7W2—·&WGW&åf–Ww÷'Dfö7W3×G'VS¶ÖVçV&%fÇVRçfÇVSÒrwÐ¢–b†–CÓÓÒvFB×&VfW&Væ6RÖ–ÖvRwÇÆ–CÓÓÒvFBÖ&6¶w&÷VæBÖ–ÖvRr–ÖVçV&%fÇVRçfÇVSÒrp¢&WGW&â—FVÒç'Vâ‚§Ð ¢òò&ÆVæFW"Bã2ã"d”Us4EôÕE÷WeöÖæB”ÔtUôÕE÷Wg5÷Vçw&à¢òòW†—7F–ærUbVF—F÷"gVæ7F–öç2&R6W&FRÂW‡Æ–6—FÇ’Æ&VÆÆVBW‡FVç6–öç2à¦6öç7Bf–Ww÷'EWe&÷w3Ö6ö×WFVB‚‚“Óç°¢6öç7B6FÆösÖæWrÖ†÷6FÆörçfÇVRæÖ†—FVÓÓå¶—FVÒæ–BÆ—FVÕÒ’¢6öç7B&÷s×f–Ww÷'DÖVçU&÷rÇ6W×f–Ww÷'DÖVçU6WÆ'&æ6ƒ×f–Ww÷'DÖVçT'&æ6€¢6öç7BF—6&ÆVCÒ†–BÆÆ&VÂ“Óâ‡¶–BÆÆ&VÂÆVæ&ÆVC¦fÇ6RÇVæ–×ÆVÖVçFVC§G'VWÒ¢6öç7B6öÖÖæCÒ†–BÆÆ&VÂÆfö7W3ÖfÇ6R“Óç°¢6öç7B—FVÓÖ6FÆörævWB†–B¢&WGW&â²ââç&÷r†–BÆÆ&VÃóö—FVÓòæÆ&VÂÂ—FVÓòæVæ&ÆVBÆ—FVÓòç'VâÆ—FVÓòç6†÷'F7WCóòrrÆfö7W2’ÇF—FÆS¦—FVÓòæ†VÇÐ¢Ð¢&WGW&â°¢&÷r‚wWb×f–WvW"×FövvÆRrÇv÷&·76RçfÇVSÓÓÒwWbsòuUb[z^KÙÎXË®Y»®Zé®iú^yÈ¾Yš‚s§Wd÷VâçfÇVSò~X[>™zÒUbiú^yÈ¾Yš‚s¢~h™>[ÈUbiú^yÈ¾Yš‚rÇv÷&·76RçfÇVRÓÒwWbrbb‡Wd÷VâçfÇVWÇÆ6ä÷VåWbçfÇVR’ÇFövvÆUWb’À¢6W‚wWb×f–WvW"×6Wr’À¢'&æ6‚‚wWb×Vçw&ÖÖVçRrÂ~[^[ÈrÅ°¢ââåUeõTåu$ôÔUD„ôE2æÖ†ÖWF†öCÓç&÷r‚wWb×Vçw&Òr¶ÖWF†öBçfÇVRÆÖWF†öBæÆ&VÂÆ6åWeVçw&çfÇVRÂ‚“Óç°¢–b‚÷VåWeVçw&‚’—&WGW&âfÇ6P¢WeVçw&ÖWF†öBçfÇVSÖÖWF†öBçfÇVP¢&WGW&âG'VP¢ÒÂrrÆfÇ6R’’À¢F—6&ÆVB‚wWb×Vçw&ÖÖ–æ–×VÒ×7G&WF6‚rÂ~iÈ[þh¸žKËŽûÈ„Ö–æ–×VÒ7G&WF6ŽûÈ’r’À¢6W‚wWb×Vçw&×&ö¦V7F–öç2r’À¢6öÖÖæB‚wWb×6Ö'B×&ö¦V7BrÂ~i›®ˆ;ÒUbh©^[Ûr’Æ6öÖÖæB‚wWbÖÆ–v‡FÖ×6²rÂ~XXžxZ~‹KNY»îh™>XÈRr’Æ6öÖÖæB‚wWbÖföÆÆ÷rÖ7F—fR×VG2rÂ~k+þkK¾XªŽY¹¾‹ëž™Ú.[^[Èr’À¢6W‚wWb×Vçw&×&–Ö—F—fW2r’À¢6öÖÖæB‚wWbÖ7V&R×&ö¦V7BrÂ~z¸¾ikžKÙ>h©^[Ûr’Æ6öÖÖæB‚wWbÖ7–Æ–æFW"×&ö¦V7BrÂ~YÈniûKÙ>h©^[Ûr’Æ6öÖÖæB‚wWb×7†W&R×&ö¦V7BrÂ~y>KÙ>h©^[Ûr¢Ò’À¢6W‚wWb×&ö¦V7B×6Wr’À¢6öÖÖæB‚wWb×&ö¦V7B×f–WrrÂ~K¸îŠxnŠy.h©^[Ûr’Æ6öÖÖæB‚wWb×&ö¦V7B×f–WrÖ&÷VæG2rÂ~K¸îŠxnŠy.h©^[ÛûÈŽ‹ëžyXÎûÈ’r’À¢6W‚wWb×6VÒ×6Wr’À¢6öÖÖæB‚vÖ&²×6VÒrÂ~j~Šëhê^{ÉÒrÇG'VR’Æ6öÖÖæB‚v6ÆV"×6VÒrÂ~kˆ^™šNhê^{ÉÒrÇG'VR’À¢6W‚wWb×&W6WB×6Wr’À¢6öÖÖæB‚wWb×&W6WBrÂ~˜xÞ{Úîh˜˜ž™Ú"Un(
br’À¢6W‚wWbÖW‡FVç6–öâ×6Wr’À¢'&æ6‚‚wWbÖVF—F÷"Ö÷W&F–öç2rÂuUb{Én‹éYšŽi8ÞKÙÎûÈŽhšž[^ûÈ’rÅ°¢6öÖÖæB‚wWb×–âr’Æ6öÖÖæB‚wWb×Vç–âr’Ç6W‚wWbÖVF—F÷"×6²×6Wr’Æ6öÖÖæB‚wWb×6²r’Æ6öÖÖæB‚wWbÖfW&vRr¢Ò’À¢'&æ6‚‚wWbÖÆ–W"Ö÷W&F–öç2rÂuUbY»î[.ûÈŽhšž[^ûÈ’rÅ°¢6öÖÖæB‚wWbÖ7&VFRr’Æ6öÖÖæB‚wWbÖ7F—fFRr’Æ6öÖÖæB‚wWb×&VæÖRr¢Ò¢Ð§Ò¢òòæ'&÷rf–Ww÷'BÇ&VG’7VæG2Gvò÷÷fW"ÆWfVÇ2öâ—G26ö×7BÖVçRà¢òòfÆGFVâF†—2UbÆWfVÂ6òWfW'’7W÷'FVB7F–öâ&VÖ–ç2Ö÷W6RÖFG&W76&ÆS°¢òò¶VWF†R6ÖRÆ—fR&÷w2Â”G2ÂÖWF†öG2æB6öæf—&ÖF–öâ†æFÆW"à¦6öç7Bf–Ww÷'D6ö×7EWe&÷w3Ö6ö×WFVB‚‚“Óçf–Ww÷'EWe&÷w2çfÇVRæfÆDÖ†—FVÓÓæ—FVÒæ6†–ÆG&Vãõ°¢²ââçf–Ww÷'DÖVçU&÷r‚wWbÖ6ö×7BÖ†VF–ærÒr¶—FVÒæ–BÆ—FVÒæÆ&VÂÆfÇ6RÆçVÆÂ’ÇF—FÆS¢~Xˆn{¸Nj~š)‚wÒÀ¢ââæ—FVÒæ6†–ÆG&Và¥Ó¥¶—FVÕÒ’¢òòUbÓRÖVçRW6W2F†RW†—7F–ærÆ—fR&÷r&Vv—7G'’æBæWfW"7V&Ö—G2vVöÖWG'’—G6VÆbà¦6öç7BWeö–çFW$6öçFW‡CÖ6ö×WFVB‚‚“Óä¥4ôâç7G&–æv–g’…·fW'FW„w&÷WFö7VÖVçDWö6‚çfÇVRÇ7FFRçfÇVSòç&Wf—6–öâÀ¢v÷&·76RçfÇVRÆF—7Æ’çfÇVRÆÖöFRçfÇVRÆæÖRçfÇVRÆÆö6ÅF&vWBçfÇVRÆ6ÖW&çfÇVRÇ&ö¦V7F–öâçfÇVRÀ¢Wd÷VâçfÇVRÇWdÖçfÇVRÆÖW6‚çfÇVSòçWd–æfóòæ7F—fRÇ6VÂçfÇVRÆö&¦V7E6VÆV7F–öâçfÇVRÇWdÖVçTÆÆ÷vVB‡f–Ww÷'EWe&÷w2çfÇVR•Ò’¦gVæ7F–öâWeö–çFW$&Æö6¶VB‚—·&WGW&âöæÆ–æRçfÇVWÇÆ'W7’çfÇVWÇÇ&Wf–Wv–ærçfÇVWÇÇFööÂçfÇVRÓÒw6VÆV7BwÇÆÖöFU–TÖöFÅ&W6VçB†fÇ6RÂwWbr—ÇÂgòæ†4w&"‚—Ð¦gVæ7F–öâ6æ6VÅWeö–çFW$ÖVçR†–çFVçB—¶–b‡Weö–çFW%&WVW7BçfÇVSÓÓÖ–çFVçB—Weö–çFW%&WVW7BçfÇVSÖçVÆÇÐ§vF6‚…·Weö–çFW$6öçFW‡BÇWeö–çFW$&Æö6¶VBÆÖW6…ÒÂ…¶¶W’Æ&Æö6¶VBÆ7W'&VçDÖW6…Ò“Óç°¢6öç7B–çFVçC×Weö–çFW%&WVW7BçfÇVP¢–b†–çFVçBbb†&Æö6¶VGÇÆ¶W’ÓÖ–çFVçBæ¶W—ÇÆ7W'&VçDÖW6‚ÓÖ–çFVçBæÖW6‚’—°¢Weö–çFW%&WVW7BçfÇVSÖçVÆÃ·Weö–çFW$ÖVçRçfÇVSòæ6Æ÷6R‡·&W7F÷&Tfö7W3¦fÇ6WÒ¢Ð§ÒÇ¶fÇW6ƒ¢w7–æ2wÒ¦gVæ7F–öâ÷VåWeö–çFW$ÖVçR†R—°¢6öç7B6çf3Ö†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r¢–b‚6ä÷VåWdÖVçR†RÆ6çf2ÆF—7Æ’çfÇVRÇWeö–çFW$&Æö6¶VB‚’—ÇÇWeö–çFW%&WVW7BçfÇVWÇÂWeö–çFW$ÖVçRçfÇVR—&WGW&âfÇ6P¢6öç7B–çFVçCÔö&¦V7Bæg&VW¦R‡¶¶W“§Weö–çFW$6öçFW‡BçfÇVRÆÖW6ƒ¦ÖW6‚çfÇVRÆ6çf7Ò¢6öç7BÆÆ÷vVC×WdÖVçTÆÆ÷vVB‡f–Ww÷'EWe&÷w2çfÇVR¢–b‚Weö–çFW$ÖVçRçfÇVRæ÷VäB‡·f–Ww÷'C¦6çf2Æ6Æ–VçEƒ§6æö–çFW#òç‚Æ6Æ–VçE“§6æö–çFW#òç’Ç&WVW7C¦–çFVçBÆÆÆ÷vVBÆF—7Æ“¦F—7Æ’çfÇVWÒ’—&WGW&âfÇ6P¢Weö–çFW%&WVW7BçfÇVSÖ–çFVçC·&WGW&âG'VP§Ð¦7–æ2gVæ7F–öâ66WEWeö–çFW$ÖVçR†–BÆ–çFVçB—°¢–b‚–çFVçGÇÇWeö–çFW%&WVW7BçfÇVRÓÖ–çFVçB—&WGW&âfÇ6P¢v—BæW‡EF–6²‚¢–b‡Weö–çFW%&WVW7BçfÇVRÓÖ–çFVçB—&WGW&âfÇ6P¢Weö–çFW%&WVW7BçfÇVSÖçVÆÀ¢–b‡Weö–çFW$&Æö6¶VB‚—ÇÇWeö–çFW$6öçFW‡BçfÇVRÓÖ–çFVçBæ¶W—ÇÆÖW6‚çfÇVRÓÖ–çFVçBæÖW6‡ÇÀ¢–çFVçBæ6çf2ÓÖ†÷7BçfÇVSòçVW'•6VÆV7F÷"‚v6çf2r—ÇÆ–çFVçBæ6çf2æ÷væW$Fö7VÖVçCòæ7F—fTVÆVÖVçBÓÖ–çFVçBæ6çf7ÇÀ¢WdÖVçTÆÆ÷vVB‡f–Ww÷'EWe&÷w2çfÇVR’æ–æ6ÇVFW2†–B’—&WGW&âfÇ6P¢gVæ7F–öâf–æB‡&÷w2—¶f÷"†6öç7B&÷röb&÷w2—¶–b‡&÷ræ–CÓÓÖ–B—&WGW&â&÷s¶6öç7B6†–ÆC×&÷ræ6†–ÆG&Vâbff–æB‡&÷ræ6†–ÆG&Vâ“¶–b†6†–ÆB—&WGW&â6†–ÆG×&WGW&âçVÆÇÐ¢6öç7B&÷sÖf–æB‡f–Ww÷'EWe&÷w2çfÇVR¢&WGW&â&÷sòæVæ&ÆVBbgG—Vöb&÷rç'VãÓÓÒvgVæ7F–öâs÷&÷rç'Vâ‚“¦fÇ6P§Ð ¦gVæ7F–öâ'VäVF—Ef–Ww÷'DW‚†–B—°¢–b†F—7Æ’çfÇVRÓÒvVF—BwÇÂ²vVF—B×f–WrrÂvVF—BÖFBrÂvVF—B×WbrÂv6ö×7BuÒæ–æ6ÇVFW2†ÖöFVÆ–ætÖVçRçfÇVR’—&WGW&âfÇ6P¢6öç7B—FV×3ÖÖöFVÆ–ætÖVçRçfÇVSÓÓÒvVF—B×f–Wrs÷f–Ww÷'Ef–Wu&÷w2çfÇVS¦ÖöFVÆ–ætÖVçRçfÇVSÓÓÒvVF—BÖFBs÷f–Ww÷'E&–Ö—F—fU&÷w2çfÇVS ¢ÖöFVÆ–ætÖVçRçfÇVSÓÓÒvVF—B×Wbs÷f–Ww÷'EWe&÷w2çfÇVS¥²ââçf–Ww÷'Ef–Wu&÷w2çfÇVRÂââçf–Ww÷'E&–Ö—F—fU&÷w2çfÇVRÂââçf–Ww÷'EWe&÷w2çfÇVUÐ¢gVæ7F–öâf–æB‡&÷w2—¶f÷"†6öç7B—FVÒöb&÷w2—¶–b†—FVÒæ–CÓÓÖ–B—&WGW&â—FVÓ¶6öç7B6†–ÆCÖ—FVÒæ6†–ÆG&Vâbff–æB†—FVÒæ6†–ÆG&Vâ“¶–b†6†–ÆB—&WGW&â6†–ÆG×&WGW&âçVÆÇÐ¢6öç7B—FVÓÖf–æB†—FV×2¢–b‚—FVÓòæVæ&ÆVGÇÇG—Vöb—FVÒç'VâÓÒvgVæ7F–öâr—&WGW&âfÇ6P¢òò6ÖR6Æ÷6Röfö7W26öçG&7B2W†—7F–ærVF—BÖVçR7F–öç2âf–Wr6fRæ@¢òòUb6öæf—&ÖF–öç2÷vâF†V—"F–Æörfö7W2âW†—7F–ær÷W&F÷'2&VÖ–âWF†÷&—FF—fRà¢–b†—FVÒæfö7W2—&WGW&åf–Ww÷'Dfö7W3×G'VP¢ÖöFVÆ–ætÖVçRçfÇVSÒrp¢&WGW&â—FVÒç'Vâ‚§Ð £Â÷67&—Cà £ÇFV×ÆFSà¢Äö&¦V7D6öçFW‡DÖVçR&VcÒ&ö&¦V7D6öçFW‡DÖVçR"6†ö÷6SÒ&66WDö&¦V7D6öçFW‡B"6æ6VÃÒ&6æ6VÄö&¦V7D6öçFW‡B"óà¢Å&VfW&Væ6T–ÖvTF–Æör§7FFSÒ'&Vd–ÖvTF–Æör"¦6âÖÇ“Ò'&VfW&Væ6T–ÖvT6äÇ’ ¢6Æ÷6SÒ&6Æ÷6U&VfW&Væ6T–ÖvR"6öæf–wW&SÒ'&Vd–ÖvT6öçG&öÆÆW"æ6öæf–wW&R"6†ö÷6SÒ'&Vd–ÖvT6öçG&öÆÆW"æ6†ö÷6R"6ÆV"Ö–ÖvSÒ'&Vd–ÖvT6öçG&öÆÆW"æ6ÆV$–ÖvR ¢6öæf—&ÓÒ&Ç•&VfW&Væ6T–ÖvR"&WGW&âÖfö7W3Ò&6öçFW‡E&WGW&äfö7W2"óà¢Äö&¦V7DFDÖVçR&VcÒ'ö–çFW$FDÖVçR"¦Væ&ÆVCÒ&ÆÆ÷uö–çFW$FB"§&VfW&Væ6RÖVæ&ÆVCÒ'7FFSòç&VfW&Væ6T–ÖvTVæ&ÆVCÓÓ×G'VRbfF—7Æ“ÓÓÒvö&¦V7Br"FCÒ&66WEö–çFW$FB"6æ6VÃÒ&6æ6VÅö–çFW$FB"óà¢Åf–Wtæf–vF–öå–R&VcÒ'f–Wu–TÖVçR"6†ö÷6SÒ&66WEf–Wu–R"6æ6VÃÒ&6æ6VÅf–Wu–R"óà¢ÅG&ç6f÷&Õ—f÷E–R&VcÒ'—f÷E–TÖVçR"6†ö÷6SÒ&66WE—f÷E–R"6æ6VÃÒ&6æ6VÅ—f÷E–R"óà¢ÅWeö–çFW$ÖVçR&VcÒ'Weö–çFW$ÖVçR"6†ö÷6SÒ&66WEWeö–çFW$ÖVçR"6æ6VÃÒ&6æ6VÅWeö–çFW$ÖVçR"óà¢ÄÖW&vUö–çFW$ÖVçR&VcÒ&ÖW&vTÖVçR"6†ö÷6SÒ&66WDÖW&vTÖVçR"6æ6VÃÒ&6æ6VÄÖW&vTÖVçR"óà¢ÅfW'FW…ö–çFW$ÖVçR&VcÒ'fW'FW„ÖVçR"6†ö÷6SÒ&66WEfW'FW„ÖVçR"6æ6VÃÒ&6æ6VÅfW'FW„ÖVçR"óà¢ÄVFvUö–çFW$ÖVçR&VcÒ&VFvTÖVçR"6†ö÷6SÒ&66WDVFvTÖVçR"6æ6VÃÒ&6æ6VÄVFvTÖVçR"óà¢Å6–Ö–Æ%ö–çFW$ÖVçR&VcÒ'6–Ö–Æ$ÖVçR"6†ö÷6SÒ&66WE6–Ö–Æ$ÖVçR"6æ6VÃÒ&6æ6VÅ6–Ö–Æ$ÖVçR"óà¢Äf6Uö–çFW$ÖVçR&VcÒ&f6TÖVçR"6†ö÷6SÒ&66WDf6TÖVçR"6æ6VÃÒ&6æ6VÄf6TÖVçR"óà¢ÄFVÆWFUö–çFW$ÖVçR&VcÒ&FVÆWFTÖVçR"6†ö÷6SÒ&66WDFVÆWFTÖVçR"6æ6VÃÒ&6æ6VÄFVÆWFTÖVçR"óà¢Äö&¦V7DFVÆWFTF–Æör¦÷VãÒ&ö&¦V7DFVÆWFT÷Vâ"§6W76–öãÒ&ö&¦V7DFVÆWFU6W76–öâ"§&VfÆ–v‡CÒ&ö&¦V7DFVÆWFU&ööb ¢§6WVVæ6SÒ&ö&¦V7DFVÆWFU6WVVæ6R"§7FvSÒ&ö&¦V7DFVÆWFU7FvR"WFFS¦÷VãÒ'cÓç¶–b‚b–6Æ÷6Tö&¦V7DFVÆWFR‚—Ò ¢6öæf—&ÓÒ&6öæf—&Ôö&¦V7DFVÆWFR"&WGW&âÖfö7W3Ò'&WGW&äö&¦V7DFVÆWFTfö7W2"óà£ÆF—b¦6Æ73Ò%²wv÷&¶&Væ6‚rÇ²wf–Ww÷'BÖÖ‚s¦Ö…f–Ww÷'GÕÒ#à¢Æ–çWB&VcÒ&f–ÆU–6¶W""G—SÒ&f–ÆR"†–FFVâ66WCÒ"æ&ÆVæB"6†ævSÒ&–×÷'Df–ÆR#à¢Æ†VFW"6Æ73Ò'F÷&"#à¢ÆF—b6Æ73Ò&'&æB"F—FÆSÒ$&ÆVæFW"Æ–æ²#ãÄ–6öâæÖSÒ&Æövò"§6—¦SÒ##"óãÆ#ä&ÆVæFW"Æ–æ³Âö#ãÂöF—cà¢ÄÖVçV&%&ö÷B6Æ73Ò&&"ÖÖVçR"bÖÖöFVÃÒ&vÆö&ÄÖVçV&$ÖöFVÂ#à¢ÄÖVçV&$ÖVçRfÇVSÒ&f–ÆR#ãÄÖVçV&%G&–vvW#îih~K»cÂôÖVçV&%G&–vvW#ãÄÖVçV&%÷'FÃãÄÖVçV&$6öçFVçB6Æ73Ò'÷"§6–FRÖöfg6WCÒ#"#à¢ÄÖVçV&$—FVÒ6VÆV7CÒ&f–ÆU–6¶W"æ6Æ–6²‚’"¦F—6&ÆVCÒ"öæÆ–æWÇÆ'W7’#ãÄ–6öâæÖSÒ&föÆFW""óîh™>[Èæ&ÆVæBÆ¶&Cä7G&Â´óÂö¶&CãÂôÖVçV&$—FVÓà¢ÄÖVçV&$—FVÒ6VÆV7CÒ&VF—B‚vV×G’r’"¦F—6&ÆVCÒ"öæÆ–æWÇÆ'W7’#ãÄ–6öâæÖSÒ'ÇW2"óîik[»®z›®{ÙjÃÂôÖVçV&$—FVÓà¢ÄÖVçV&%6W&F÷"6Æ73Ò'6W"óà¢ÄÖVçV&$—FVÒ6VÆV7CÒ&F÷væÆöD&ÆVæB"¦F—6&ÆVCÒ"öæÆ–æR#ãÄ–6öâæÖSÒ&F÷væÆöB"óîKˆ¾‹ÛÞ[Ù>X˜Òæ&ÆVæBÆ¶&Cä7G&Âµ3Âö¶&CãÂôÖVçV&$—FVÓà¢ÄÖVçV&$—FVÒ6VÆV7CÒ&÷VäæÖVD&ÆVæB‚’"¦F—6&ÆVCÒ"öæÆ–æWÇÆ'W7’#ãÄ–6öâæÖSÒ&F÷væÆöB"óîXúnZÙŽK‹¢æ&ÆVæN(
bÆ¶&Cä7G&Âµ6†–gBµ3Âö¶&CãÂôÖVçV&$—FVÓà¢ÄÖVçV&$—FVÒ6VÆV7CÒ&÷VäæÖVD&ÆVæB‡G'VR’"¦F—6&ÆVCÒ"öæÆ–æWÇÆ'W7—ÇÂ7FFSòæ†—7F÷'“òæÆVæwF‚#ãÄ–6öâæÖSÒ&F÷væÆöB"óîKˆ¾‹ÛÞXènXû.ZÙŽj>(
cÂôÖVçV&$—FVÓà¢ÄÖVçV&%6W&F÷"6Æ73Ò'6W"óà¢ÄÖVçV&%7V#ãÄÖVçV&%7V%G&–vvW#îZûÎX{¢(£ÂôÖVçV&%7V%G&–vvW#à¢ÄÖVçV&%÷'FÃãÄÖVçV&%7V$6öçFVçB6Æ73Ò'÷"§6–FRÖöfg6WCÒ#2#à¢ÄÖVçV&$—FVÒ¦F—6&ÆVCÒ"ÖW6„f÷&ÖDW‡÷'DÖVçTf–Æ&ÆR"6VÆV7CÒ&÷VäÖW6„f÷&ÖDW‡÷'B‚tô$¢r’#åvfVg&öçB‚æö&¢ž(
cÂôÖVçV&$—FVÓà¢ÄÖVçV&$—FVÒ¦F—6&ÆVCÒ"ÖW6„f÷&ÖDW‡÷'DÖVçTf–Æ&ÆR"6VÆV7CÒ&÷VäÖW6„f÷&ÖDW‡÷'B‚td%‚r’#äd%‚‚æf'‚ž(
cÂôÖVçV&$—FVÓà¢ÄÖVçV&$—FVÒ¦F—6&ÆVCÒ"vÇFdW‡÷'DÖVçTf–Æ&ÆR"6VÆV7CÒ&÷VävÇFdW‡÷'B#ævÅDb"ã‚ævÆ"òævÇFbž(
cÂôÖVçV&$—FVÓà¢ÂôÖVçV&%7V$6öçFVçCãÂôÖVçV&%÷'FÃà¢ÂôÖVçV&%7V#à¢ÂôÖVçV&$6öçFVçCãÂôÖVçV&%÷'FÃãÂôÖVçV&$ÖVçSà¢ÄÖVçV&$ÖVçRfÇVSÒ&VF—B#ãÄÖVçV&%G&–vvW#î{Én‹éÂôÖVçV&%G&–vvW#ãÄÖVçV&%÷'FÃãÄÖVçV&$6öçFVçB6Æ73Ò'÷"§6–FRÖöfg6WCÒ#"#à¢ÄÖVçV&$—FVÒ6VÆV7CÒ&÷Vä÷W&F÷%6V&6‚#îˆùÎXÙ^i	Î{J"Æ¶&Cäc3Âö¶&CãÂôÖVçV&$—FVÓà¢ÄÖVçV&$—FVÒbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦F—6&ÆVCÒ"6å&VæÖR"6VÆV7CÒ&÷Vå&VæÖR#î˜xÞYÞYÞZûž‹Æ¶&Cäc#Âö¶&CãÂôÖVçV&$—FVÓà¢ÄÖVçV&$—FVÒbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦F—6&ÆVCÒ"6ä¦ö–åG&•—""6VÆV7CÒ&÷Vä¦ö–åG&•—"#îKˆžŠy.Zûž‹ÚÎY¹¾‹ëž™Ú"Æ¶&CäÇB´£Âö¶&CãÂôÖVçV&$—FVÓà¢ÄÖVçV&$—FVÒbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦F—6&ÆVCÒ"6åG&–æwVÆFTf6W2"6VÆV7CÒ&÷VåG&–æwVÆFTf6W2#îKˆžŠy.XÉn˜ž™Ú"Æ¶&Cä7G&ÂµCÂö¶&CãÂôÖVçV&$—FVÓà¢ÄÖVçV&$—FVÒbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦F—6&ÆVCÒ"6äf–ÆÅ&–Ò"6VÆV7CÒ&÷Väf–ÆÅ&–Ò#îZ¾XX^[ÈXú>K‹®™Ú#ÂôÖVçV&$—FVÓà¢ÄÖVçV&$—FVÒbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦F—6&ÆVCÒ"'&–FvTVFvTÆö÷4ÖVçTf–Æ&ÆRbb6ä'&–FvU&–×2"6VÆV7CÒ&'&–FvTVFvTÆö÷4ÖVçTf–Æ&ÆSö÷Vä'&–FvTVFvTÆö÷2‚“¦÷Vä'&–FvU&–×2‚’#îj^hê^[ê®xêþ‹ë“ÂôÖVçV&$—FVÓà¢ÄÖVçV&$—FVÒbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦F—6&ÆVCÒ"6å7Æ—Df6W2"6VÆV7CÒ&÷Vå7Æ—Df6W2#îXéþYËh¸nXˆn˜ž™Ú"Æ¶&Cå“Âö¶&CãÂôÖVçV&$—FVÓà¢ÄÖVçV&$—FVÒbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦F—6&ÆVCÒ"6äGWÆ–6FTVÆVÖVçG2"6VÆV7CÒ&÷VäGWÆ–6FTVÆVÖVçG2#îZHÞX‹n{ÙjÎ˜žXË¢Æ¶&Cå6†–gB´CÂö¶&CãÂôÖVçV&$—FVÓà¢ÄÖVçV&$—FVÒbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦F—6&ÆVCÒ"6äGWÆ–6FWÇÂÆö6ÅF&vWB"6VÆV7CÒ&÷VäGWÆ–6FR‚’#îxºÎz¸¾ZHÞX‹nZûž‹Æ¶&Cå6†–gB´CÂö¶&CãÂôÖVçV&$—FVÓà¢ÄÖVçV&$—FVÒbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦F—6&ÆVCÒ"6äGWÆ–6FWÇÂÆö6ÅF&vWB"6VÆV7CÒ&÷VäGWÆ–6FR‡G'VR’#îX‰¾[»®X[Kª¾{ÙjÎXšþiÊÂÆ¶&CäÇB´CÂö¶&CãÂôÖVçV&$—FVÓà¢ÄÖVçV&$—FVÒbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦F—6&ÆVCÒ"6äÇ•G&ç6f÷&Ò"6VÆV7CÒ&÷VäÇ•G&ç6f÷&Ò#î[©NyJŽZûž‹XùŽhÚ"Æ¶&Cä7G&Â´Âö¶&CãÂôÖVçV&$—FVÓà¢ÄÖVçV&$—FVÒbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦F—6&ÆVCÒ"¦ö–å—""6VÆV7CÒ&÷Vä¦ö–â#îYŽ[›nK‹®kK¾XªŽZûž‹Æ¶&Cä7G&Â´£Âö¶&CãÂôÖVçV&$—FVÓà¢ÄÖVçV&%6W&F÷"6Æ73Ò'6W"óà¢ÄÖVçV&$—FVÒ¦F—6&ÆVCÒ&'W7—ÇÂöæÆ–æWÇÂ7FFSòçVæFò"6VÆV7CÒ&VF—B‚wVæFòr’#îi*N™HÆ¶&Cä7G&Â£Âö¶&CãÂôÖVçV&$—FVÓà¢ÄÖVçV&$—FVÒ¦F—6&ÆVCÒ&'W7—ÇÂöæÆ–æWÇÂ7FFSòç&VFò"6VÆV7CÒ&VF—B‚w&VFòr’#î˜xÞX¢Æ¶&Cä7G&Â6†–gB£Âö¶&CãÂôÖVçV&$—FVÓà¢ÄÖVçV&%6W&F÷"6Æ73Ò'6W"óà¢ÄÖVçV&$—FVÒbÖf÷#Ò"†‚Æ’’–â7FFSòæ†—7F÷'—ÇÅµÒ"¦¶W“Ò&’"¦F—6&ÆVCÒ&'W7—ÇÂöæÆ–æWÇÆ–ä6ÖW&ÇÇ&Wf–Wv–æwÇÆ“ÓÓ×7FFRæ7W'6÷""6VÆV7CÒ&VF—B‚v†—7F÷'’rÇ¶–æFWƒ¦—Ò’#îXènXû"·¶’³×Ò+r·¶‡×ÓÂôÖVçV&$—FVÓà¢ÄÖVçV&%6W&F÷"6Æ73Ò'6W"óà ¢ÄÖVçV&$—FVÒbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦F—6&ÆVCÒ"6ä–çfW'DÖW6…6VÆV7F–öâ"6VÆV7CÒ&–çfW'D7W'&VçDÖW6…6VÆV7F–öâ#îXøÞ˜ž{ÙjÎXX>{JÆ¶&Cä7G&Â´“Âö¶&CãÂôÖVçV&$—FVÓà¢ÄÖVçV&$—FVÒbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦F—6&ÆVCÒ"6ä–çfW'DÖW6…6VÆV7F–öâ"6VÆV7CÒ'6VÆV7DÆÂ#îXZŽ˜’Æ¶&CäÂö¶&CãÂôÖVçV&$—FVÓà¢ÄÖVçV&$—FVÒbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦F—6&ÆVCÒ"6ä–çfW'DÖW6…6VÆV7F–öâ"6VÆV7CÒ&FW6VÆV7DÆÂ#îXùnkhŽXZŽ˜’Æ¶&CäÇB´Âö¶&CãÂôÖVçV&$—FVÓà¢ÂôÖVçV&$6öçFVçCãÂôÖVçV&%÷'FÃãÂôÖVçV&$ÖVçSà¢ÂôÖVçV&%&ö÷Cà¢Ææb6Æ73Ò'v÷&·76W2"&–ÖÆ&VÃÒ.[z^KÙÎXË¢#ãÆ'WGFöâbÖf÷#Ò%¶¶W’ÇF—FÆUÒ–âv÷&·76W2"¦¶W“Ò&¶W’"¦&–×&W76VCÒ'v÷&·76SÓÓÖ¶W’"6Æ–6³Ò'w2†¶W’’#ç··F—FÆW×ÓÂö'WGFöããÂöæcà¢ÆF—b6Æ73Ò'&–v‡F†VB#à¢Ç7â6Æ73Ò&Væv–æR#ãÆ’¦6Æ73Ò'¶öæÆ–æWÒ#ãÂö“ç·¶öæÆ–æSòt&ÆVæFW"r·7FFRçfW'6–öã¢~zk¾{«òw×ÓÂ÷7ãà¢ÆbÖ–cÒ&öæÆ–æR"6Æ73Ò&F÷væÆöB"‡&VcÒ"ö’öF÷væÆöB"F÷væÆöB&–ÖÆ&VÃÒ.Kˆ¾‹ÛÒæ&ÆVæB#ãÄ–6öâæÖSÒ&F÷væÆöB"óâÇ7ãâæ&ÆVæCÂ÷7ããÂöà¢ÄF–Æöu&ö÷Cà¢ÄF–ÆöuG&–vvW"6Æ73Ò'7V&R"F—FÆSÒ.XéþyIþ[ˆ>[Kˆî[ú¾hÛ~™Jâ"&–ÖÆ&VÃÒ.XéþyIþ[ˆ>[Kˆî[ú¾hÛ~™Jâ#ãÄ–6öâæÖSÒ&–æfò"óãÂôF–ÆöuG&–vvW#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â"óãÄF–Æöt6öçFVçB6Æ73Ò&†VÇ#à¢ÄF–ÆöuF—FÆSä&ÆVæFW"XéþyIþ[ˆ>[ZûžxZsÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîKº^Kˆ¾XË®YùþiÚ^ˆz®[Ù>X˜Ò&ÆVæFW"Yîzºþy¨N[z^KÙÎXË®i[hÚîûÈÎKˆÞiŠþ{Ùš^š(NŠëîkˆ^XÙ^8#ÂôF–ÆötFW67&—F–öãà¢ÆFÂ6Æ73Ò'&VÆV6R×&÷fVææ6R"&–ÖÆ&VÃÒ.x˜ŽiÊÎKˆîk©zZûžxZr#à¢ÆF—cãÆGCä&ÆVæFW"Æ–æ²[©NyJƒÂöGCãÆFCç·¶&VÆV6W×ÓÂöFCãÂöF—cà¢ÆF—cãÆGCî[Ù>X˜Ò&ÆVæFW"YîzºóÂöGCãÆFCç··'VçF–ÖU7VÖÖ'’‡7FFSòçfW'6–öâÆöæÆ–æR’çfW'6–öçÇÂ~(	Bw×Ò+r··'VçF–ÖU7VÖÖ'’‡7FFSòçfW'6–öâÆöæÆ–æR’æÆ&VÇ×ÓÂöFCãÂöF—cà¢ÆF—cãÆGCîYîzºþièN[»®hùKªCÂöGCãÆFCç··'VçF–ÖT'V–ÆE7VÖÖ'’‡7FFSòæ'V–ÆD†6‚ÆöæÆ–æR’æÆ&VÇ×ÓÂöFCãÂöF—cà¢ÆF—cãÆGCîZéŽikžZûžxZ~k©zÂöGCãÆFCãÆ¦‡&VcÒ&&ÆVæFW%6÷W&6TÆ–æ²"F&vWCÒ%ö&Ææ²"&VÃÒ&æö÷VæW"æ÷&VfW'&W"#ä&ÆVæFW"·¶&ÆVæFW%&VfW&Væ6RçfW'6–öç×Ò+rÆ6öFSç·¶&ÆVæFW%&VfW&Væ6Ræ6öÖÖ—Bç6Æ–6RƒÃ"—×ÓÂö6öFSãÂöãÂöFCãÂöF—cà¢ÂöFÃà¢Çî{Ùš^hÈžh˜X‰~k©zZûžxZ~[ÈXùûÉ¾Zéî™˜^[»®jŠyK[{.ZèžŠ8^y¨NizZKB&ÆVæFW"hš~ŠÎ8.jÚNZèžŠ8^XÈ^KˆÞY
²&ÆVæFW"K¨Î‹ù¾X‹nûÈÎK™þKˆÞK¸îk©z{ÉnŠù8#Â÷à¢Ç6VÆV7BbÖÖöFVÃÒ'&VfW&Væ6U76R"&–ÖÆ&VÃÒ$&ÆVæFW"XéþyIþ[z^KÙÎXË¢#ãÆ÷F–öâbÖf÷#Ò&Âöb7FFSòæÆ–÷WGÇÅµÒ"¦¶W“Ò&ÂææÖR"§fÇVSÒ&ÂææÖR#ç·¶ÂææÖW×ÓÂö÷F–öããÂ÷6VÆV7Cà¢ÆF—b6Æ73Ò&æF—fRÖ&V2#ãÇ7âbÖf÷#Ò"†Æ’’–âæF—fTÆ–÷WCòæ&V7ÇÅµÒ"¦¶W“Ò&’#ç·¶&VæÖR†—×Ò+r·¶çw×Ò9r·¶æ‡×ÓÂ÷7ããÂöF—cà¢ÇîxšžKÙ>jŠ[Èþz{¾XªŽ[z^X[~ûÉ®[znKê~z{¾XªŽY»îj~køkK¾K‰nyXÂ…•¢h˜¾iøNûÈÎh¹nXªŽzîŠêNûÉ¾i[XÎKØÞ{ÚîK¸ÞYÊŽ[îh
~Y(ÂâKê~jþ8$rz{¾XªŽûÉ¥‚õ’õ¢{ªniÙþX‹K‰nyXÎ‹ÛNûÈÎXhÞhÈžYÎ‹ÛNŠz>™šNûÉ¾[zn™Jîh‰bVçFW"zîŠêNûÈÄW62XùnkhŽûÈŽK¸^išî˜	®Xúþz{¾XªŽXÙ^xšžKÙ>ûÈž8.xšžKÙ>jŠ[Èò"{¹^ˆz®‹ª¾Xéþx+žKº^ŠxnŠy.‹ÛNix¾‹ÚÎûÈÅ‚õ’õ¢Xúþ{ªniÙþK‰nyXÎ‹ÛNûÈŽ˜xÞZHÞŠz>™šNûÈžûÉ¾›Êj~h‰n‹é>XZ^Šy.[ªnûÈÎ[zn™JâòVçFW"zîŠêNûÈÄW62XùnkhŽ8.xšžKÙ>jŠ[Èò2{¹^ˆz®‹ª¾Xéþx+žYØ~XÈ{ÊžiKîûÉµ‚õ’õ¢K¸^hê^Xù~Kˆî[˜:Ž‹ÛNZûž›Ùy¨NK‰nyXÎ‹ÛNûÈÎ›Êj~h‰njÚ>XÞi[‹é>XZ^ûÈÎ[zn™JâòVçFW"zîŠêNûÈÄW62XùnkhŽ8.›Êj~KŠÞ™Jîix¾‹ÚÎûÈÅ6†–gB²KŠÞ™Jî[›>z{¾ûÉ¾k¹®‹Úî{ÊžiKî8.[þ™Jîy¹‚ûÈó>ûÈórXˆ~ŠxnŠy.ûÈÄ7G&ÂXˆ~XøÞ™Ú.ûÈÃ.ûÈóNûÈónûÈó‚ix¾‹ÚÎûÈÃRXˆ~˜þŠxnûÈþjÚ>KªN8.ˆ®xJnKÉ®KùÞyYž[Ù>X˜ÞŠxnŠy.8.ŠxnXú>ˆ®xJnYâF"Xˆ~jŠ[ÈþûÈÄ7G&Âµ"xêþXˆ~Y(Îk¹z{¾8.˜žhºž[z^X[~Kˆ²6†–gB¾Xû>™JîiKî{Úâ4Bk‹Žj~8#Â÷à¢Çî[Ù>X˜ÞXˆnjþûÉ§··æVÇ2ç6÷W&6Sö7F—fTÆ–÷WBææÖR²ry¨B&ÆVæFW"XË®YùþjùNKè²s¢~{Ùš^ZH~yJŽ[ˆ>[ûÈŽ‹ùž{¸NXË®Yùþ[	®KˆÞiJþhÈûÈ’w×Þ8.[©^˜:Ži{n™{N‹ÛNXúþiú^yÈ²&ÆVæFW"k.XÎYîy¨N[Š~ûÈÎKˆÞKùÞZÙŽ[Š~h‰ni»NiKžX[>™Jî[Š~ûÉ¾{Én‹éXènXû.YÊŽ8Î{Én‹é8ÞˆùÎXÙ^8.XúþK¸îZJ~{«.iú^yÈ¾y»ŽiË®8xþXXžY(Îz›®Zûž‹y¨NXú®Šû¾[îh
~ûÉµUbiú^yÈ¾YšŽiJþhÈXéþZx¾Y»î[.iú^yÈ¾8i‹î[Èþik[»®8Xˆ~hÚ.kK¾XªŽ{Én‹é[.8i[NY»îh™>XÈ^8{¹þKˆ[)¾jùNKè¾KˆîhÈž™Ú.XéþyIþ[^[ÈûÉ¾X[nZè2Ub{Én‹é8™¹^X‹¾8XªŽyK¾Y(ÎX[nZè2&ÆVæFW"{Én‹éYšŽ[	®iÊ®z{¾jHÞ8#Â÷à¢ÄF–Æöt6Æ÷6R6Æ73Ò&Ç’#îX[>™zÓÂôF–Æöt6Æ÷6Sà¢ÂôF–Æöt6öçFVçCãÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà¢ÂöF—cà¢Âö†VFW#à¢ÄæF—fTvÇFdW‡÷'DF–Æör§7FFSÒ&vÇFdW‡÷'E7FFR"WFFS¦÷VãÒ'6WDvÇFdW‡÷'D÷Vâ ¢WFFS¦G&gCÒ&vÇFdW‡÷'D6öçG&öÆÆW"çWFFTG&gB"6öæf—&ÓÒ&vÇFdW‡÷'D6öçG&öÆÆW"æ6öæf—&Ò"&WGW&âÖfö7W3Ò&6öçFW‡E&WGW&äfö7W2"óà¢ÄæF—fTÖW6„f÷&ÖDW‡÷'DF–Æör§7FFSÒ&ÖW6„f÷&ÖDW‡÷'E7FFR"WFFS¦÷VãÒ'6WDÖW6„f÷&ÖDW‡÷'D÷Vâ ¢WFFS¦G&gCÒ&ÖW6„f÷&ÖDW‡÷'D6öçG&öÆÆW"çWFFTG&gB"6öæf—&ÓÒ&ÖW6„f÷&ÖDW‡÷'D6öçG&öÆÆW"æ6öæf—&Ò"&WGW&âÖfö7W3Ò&6öçFW‡E&WGW&äfö7W2"óà¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&æÖVD&ÆVæD÷Vâ#à¢ÄF–Æöu÷'FÃà¢ÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇæÖVBÖ&ÆVæB#à¢ÄF–ÆöuF—FÆSç·¶æÖVD&ÆVæD†—7F÷'“ò~Kˆ¾‹ÛÞXènXû.ZÙŽj2s¢~XúnZÙŽK‹¢&ÆVæFW"ih~K»bw×ÓÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öâbÖ–cÒ&æÖVD&ÆVæD†—7F÷'’#îZûÎX{®h˜˜žXènXû.y¨Bæ&ÆVæBXšþiÊÎûÈÎ[Ù>X˜Ò'·¶æÖVD&ÆVæE&Wg×ÒKˆÞKÉ®Y¹î˜8#ÂôF–ÆötFW67&—F–öãà¢ÄF–ÆötFW67&—F–öâbÖVÇ6Sî[n[Ù>X˜Ò'·¶æÖVD&ÆVæE&Wg×ÒKˆ¾‹ÛÞh‰KˆKŠ®yÉþjÚ>y¨Bæ&ÆVæBXšþiÊÎûÈÎKˆÞKÉ®˜xÞYÞYÞh‰nKúîiKžh™>[Èy¨N[z^zˆ¾8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&F÷væÆöDæÖVD&ÆVæB#à¢ÆÆ&VÂbÖ–cÒ&æÖVD&ÆVæD†—7F÷'’#îXènXû.ZÙŽj2Ç6VÆV7BbÖÖöFVÂæçVÖ&W#Ò&æÖVD&ÆVæE6Æ÷B"&–ÖÆ&VÃÒ.XènXû.ZÙŽj2#à¢Æ÷F–öâbÖf÷#Ò"†Æ&VÂÆ’’–â7FFSòæ†—7F÷'—ÇÅµÒ"¦¶W“Ò&’"§fÇVSÒ&’#îXènXû"·¶’³×Ò+r·¶Æ&VÇ××·¶“ÓÓ×7FFRæ7W'6÷#ò~ûÈŽ[Ù>X˜ÞûÈ’s¢rw×ÓÂö÷F–öãà¢Â÷6VÆV7CãÂöÆ&VÃà¢ÆÆ&VÃîKˆ¾‹ÛÞih~K»nYÒÆ–çWBbÖÖöFVÃÒ&æÖVD&ÆVæDG&gB"WFöfö7W2&–ÖÆ&VÃÒ.Kˆ¾‹ÛÞih~K»nYÒ"Ö†ÆVæwFƒÒ#"WFö6ö×ÆWFSÒ&öfb#ãÂöÆ&VÃà¢ÇbÖ–cÒ"æÖVD&ÆVæD—47W'&VçB"&öÆSÒ'7FGW2#îšžyºîx˜ŽiÊÎ[{.XùŽûÈÎŠû~X[>™zÞYî˜xÞikh™>[È8#Â÷à¢ÇbÖVÇ6RÖ–cÒ"æÖVD&ÆVæE6fR"&öÆSÒ'7FGW2#îŠû~‹é>XZ^iÈžiXŽy¨Nih~K»nYÞûÈÎXú®ˆ;ÞXúnZÙŽK‹¢æ&ÆVæN8#Â÷à¢ÇbÖVÇ6R&öÆSÒ'7FGW2#ç·¶æÖVD&ÆVæE6fW×Ò+rKˆ¾‹ÛÞi{nKˆÞXižXZ^[z^zˆ³Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#ãÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâG—SÒ'7V&Ö—B"6Æ73Ò&Ç’"¦F—6&ÆVCÒ"æÖVD&ÆVæE6fWÇÂæÖVD&ÆVæD—47W'&VçGÇÂæÖVD&ÆVæE6Æ÷Dô²#îKˆ¾‹ÛÞYÞYÞXšþiÊÃÂö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà¢ÄF–Æöu&ö÷B¦÷VãÒ"&–Ö—F—fT†V–v‡DG&gB"WFFS¦÷VãÒ&÷VãÓç¶–b‚÷Vâbg&–Ö—F—fT†V–v‡DG&gB–6æ6VÅ&–Ö—F—fT†V–v‡B‚—Ò#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â&–Ö—F—fR×fV–Â"óãÄF–Æöt6öçFVçB6Æ73Ò&†VÇFBÖF–Æör"¦6Æ73Ò'&–Ö—F—fT†V–v‡DG&gCòç66÷Ræ–æFWVæFVçD7–Æ–æFW#òv7–Æ–æFW"Ö†V–v‡BÖF–Æörs¢v&÷‚Ö†V–v‡BÖF–Æörr ¢6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSç··&–Ö—F—fT†V–v‡DæÖW×Ò+rš¹Ž[ªb£ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãî[{.h¹nX{§··&–Ö—F—fT†V–v‡DG&gCòç66÷Ræ–æFWVæFVçD7–Æ–æFW#ò~YÈn[Ú"s¢~xºÎz¸¾yúž[Ú"w×Þ[©^™Ú.8.‹é>XZ^K‰nyXÂ¢š¹Ž[ªnûÈÎzîŠêNYîh˜ÞyK&ÆVæFW"XéþyIþX‰¾[»®ûÈÎ[©^™Ú.KØÞK¨îk‹Žjr®8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&ÒbÖ–cÒ'&–Ö—F—fT†V–v‡DG&gB"æ÷fÆ–FFR7V&Ö—Bç&WfVçCÒ&6öæf—&Õ&–Ö—F—fT†V–v‡B#à¢ÆF—b6Æ73Ò'&–Ö—F—fRÖ÷F–öç2#ãÆF—b6Æ73Ò'&–Ö—F—fRÖvVöÖWG'’#à¢ÇFV×ÆFRbÖ–cÒ'&–Ö—F—fT†V–v‡DG&gBç66÷Ræ–æFWVæFVçD7–Æ–æFW"#à¢ÆÆ&VÂ6Æ73Ò'&–Ö—F—fR×&Ò×&÷r#ãÇ7ãîXØ®[èCÂ÷7ããÆ÷WGWCç··&–Ö—F—fT†V–v‡DG&gBæfö÷G&–çBç&F—W2çFôf—†VBƒB—×ÓÂö÷WGWCãÂöÆ&VÃà¢ÆÆ&VÂ6Æ73Ò'&–Ö—F—fR×&Ò×&÷r#ãÇ7ãî[©^™Ú.y»N[èCÂ÷7ããÆ÷WGWCç·²‡&–Ö—F—fT†V–v‡DG&gBæfö÷G&–çBç&F—W2£"’çFôf—†VBƒB—×ÓÂö÷WGWCãÂöÆ&VÃà¢Â÷FV×ÆFSãÇFV×ÆFRbÖVÇ6Sà¢ÆÆ&VÂ6Æ73Ò'&–Ö—F—fR×&Ò×&÷r#ãÇ7ãîZëÞ[ªbƒÂ÷7ããÆ÷WGWCç··&–Ö—F—fT†V–v‡DG&gBæfö÷G&–çBçv–GF‚çFôf—†VBƒB—×ÓÂö÷WGWCãÂöÆ&VÃà¢ÆÆ&VÂ6Æ73Ò'&–Ö—F—fR×&Ò×&÷r#ãÇ7ãîk{[ªb“Â÷7ããÆ÷WGWCç··&–Ö—F—fT†V–v‡DG&gBæfö÷G&–çBæFWF‚çFôf—†VBƒB—×ÓÂö÷WGWCãÂöÆ&VÃà¢Â÷FV×ÆFSà¢ÆÆ&VÂ6Æ73Ò'&–Ö—F—fR×&Ò×&÷r#ãÇ7ãîš¹Ž[ªb£Â÷7ããÆ–çWBG—SÒ&çVÖ&W""Ö–ãÒ"ã"ÖƒÒ#"7FWÒ&ç’"¦&–ÖÆ&VÃÒ'&–Ö—F—fT†V–v‡DæÖR²~š¹Ž[ªb¢r"bÖÖöFVÂæçVÖ&W#Ò'&–Ö—F—fT†V–v‡B#ãÂöÆ&VÃà¢ÂöF—cãÂöF—cà¢ÇbÖ–cÒ"&–Ö—F—fT†V–v‡E&W7VÇB"6Æ73Ò'v&â"&öÆSÒ&ÆW'B#îš¹Ž[ªnš¾YÊ‚ã(	3Xh^ûÈÎK‰NKˆÞ‹h^‹ø~K‰nyXÎYÙj~ˆÈ>Y»N8#Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#ãÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâG—SÒ'7V&Ö—B"6Æ73Ò&Ç’"¦F—6&ÆVCÒ"&–Ö—F—fT†V–v‡E&W7VÇGÇÂ7V&UÆ6VÖVçE66÷R‚’#îX‰¾[»§··&–Ö—F—fT†V–v‡DæÖW×ÓÂö'WGFöãà¢ÂöF—cãÂöf÷&Óà¢ÂôF–Æöt6öçFVçCãÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&FDF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â&–Ö—F—fR×fV–Â"óãÄF–Æöt6öçFVçB6Æ73Ò&†VÇFBÖF–Æör#à¢ÄF–ÆöuF—FÆSî‹>i[NKˆ®KˆjÚR+r·¶FDæÖW×ÓÆ¶&B&–Ö†–FFVãÒ'G'VR#äc“Âö¶&CãÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîYÊ‚&ÆVæFW"KŠÞ˜xÞzé~‹ùžjÊX‰¾[»®ûÈÎKˆÞZ)îXªZûž‹h‰ni*N™HjÚ^i[8#ÇFV×ÆFRbÖ–cÒ&FDG&gCòç&×3òçv–GF‚Ó×VæFVf–æVGÇÆFDG&gCòæ¶–æCÓÓÒv7–Æ–æFW"r#âKØÞ{ÚîiŠþZûž‹KŠÞ[ø>ûÉ¾˜xÞzé~[®ZûŽi{nKùÞyYžKŠÞ[ø>ûÈÎ[©^™Ú.KˆÞKÉ®ˆz®XªŽ˜xÞik‹KNYŽk‹Žj~8#ÇFV×ÆFRbÖ–cÒ&FDG&gCòç&×3òçv–GF‚Ó×VæFVf–æVB#âZëÞ8š¹ŽKˆîk{[ªnK‹®Zûž‹[˜:‚Ž8®8’‹ÛN[®ZûŽ8#Â÷FV×ÆFSãÂ÷FV×ÆFSãÂôF–ÆötFW67&—F–öãà¢ÆF—bbÖ–cÒ&FDG&gB"6Æ73Ò'&–Ö—F—fRÖ÷F–öç2#à¢ÆF—b6Æ73Ò'&–Ö—F—fRÖvVöÖWG'’#à¢ÆÆ&VÂbÖf÷#Ò%¶¶W•Ò–âFD÷F–öäVçG&–W2"¦¶W“Ò&¶W’"6Æ73Ò'&–Ö—F—fR×&Ò×&÷r#à¢Ç7ãç··&–Ö—F—fTÆ&VÇ5¶¶W•×ÇÆ¶W—×ÓÂ÷7ãà¢Ç6VÆV7BbÖ–cÒ&¶W’æVæG5v—F‚‚vf–ÆÅ÷G—Rr’"bÖÖöFVÃÒ&FDG&gBç&×5¶¶W•Ò"¦&–ÖÆ&VÃÒ'&–Ö—F—fTÆ&VÇ5¶¶W•Ò#à¢Æ÷F–öâbÖf÷#Ò%·fÇVRÆÆ&VÅÒ–âf–ÆÄ÷F–öç2"¦¶W“Ò'fÇVR"§fÇVSÒ'fÇVR#ç·¶Æ&VÇ×ÓÂö÷F–öãà¢Â÷6VÆV7Cà¢Æ–çWBbÖVÇ6RbÖÖöFVÂæçVÖ&W#Ò&FDG&gBç&×5¶¶W•Ò"¦&–ÖÆ&VÃÒ'&–Ö—F—fTÆ&VÇ5¶¶W•Ò"G—SÒ&çVÖ&W""§7FWÒ&–çFVvW%&÷2æ†2†¶W’“ó¢ã#à¢ÂöÆ&VÃà¢ÆÆ&VÂ6Æ73Ò'&–Ö—F—fR×&Ò×&÷r&–Ö—F—fR×Wb×&÷r#ãÇ7ãîyIþh‰UcÂ÷7ããÆ–çWBG—SÒ&6†V6¶&÷‚"bÖÖöFVÃÒ&FDG&gBç&×2çWb#ãÂöÆ&VÃà¢ÂöF—cà¢ÆF—b6Æ73Ò'&–Ö—F—fR×G&ç6f÷&×2#à¢ÆF—b6Æ73Ò'&–Ö—F—fR×fV7F÷"Öw&÷W#à¢Æ#îKØÞ{ÚãÂö#à¢ÆF—b6Æ73Ò'&–Ö—F—fRÖ†—2Öf–VÆG2#à¢ÆÆ&VÂbÖf÷#Ò"…òÆ’’–âFDG&gBæB"¦¶W“Ò&’"6Æ73Ò'&–Ö—F—fRÖ†—2Öf–VÆB#à¢Ç7â&–Ö†–FFVãÒ'G'VR#ç·²u…•¢u¶•××ÓÂ÷7ãà¢Æ–çWBG—SÒ&çVÖ&W""7FWÒ"ã"¦&–ÖÆ&VÃÒ"~X‰¾[»®KØÞ{Úâr²u…•¢u¶•Ò"bÖÖöFVÂæçVÖ&W#Ò&FDG&gBæE¶•Ò#à¢ÂöÆ&VÃà¢ÂöF—cà¢ÂöF—cà¢ÆF—b6Æ73Ò'&–Ö—F—fR×fV7F÷"Öw&÷W#à¢Æ#îix¾‹ÚÎûÈŽ[ªnûÈ“Âö#à¢ÆF—b6Æ73Ò'&–Ö—F—fRÖ†—2Öf–VÆG2#à¢ÆÆ&VÂbÖf÷#Ò"…òÆ’’–âFDG&gBç&÷FF–öâ"¦¶W“Ò&’"6Æ73Ò'&–Ö—F—fRÖ†—2Öf–VÆB#à¢Ç7â&–Ö†–FFVãÒ'G'VR#ç·²u…•¢u¶•××ÓÂ÷7ãà¢Æ–çWBG—SÒ&çVÖ&W""7FWÒ#"¦&–ÖÆ&VÃÒ"~X‰¾[»®ix¾‹ÚÂr²u…•¢u¶•Ò"bÖÖöFVÂæçVÖ&W#Ò&FDG&gBç&÷FF–öå¶•Ò#à¢ÂöÆ&VÃà¢ÂöF—cà¢ÂöF—cà¢ÂöF—cà¢ÂöF—cà¢ÇbÖ–cÒ&W'""6Æ73Ò'v&â"&öÆSÒ&ÆW'B#ç·¶W''×ÓÂ÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#ãÄF–Æöt6Æ÷6SîXùnkhƒÂôF–Æöt6Æ÷6SãÆ'WGFöâ6Æ73Ò&Ç’"¦F—6&ÆVCÒ&'W7—ÇÂ7FFSòæÆ7DFB"6Æ–6³Ò&Ç”FB#î˜xÞzé~jÚNXzKÙ^KÙ3Âö'WGFöããÂöF—cà¢ÂôF–Æöt6öçFVçCãÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&—FVÔ6VçFW$F–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ6ö÷&F–æFRÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSîŠëî{Úî˜žXË®KŠÞ[ø3ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîzØž˜xþ[›>z{¾˜žXË®KŠÞy¨NXë¾˜xÞšnx+žûÈÎKùÞhÈ˜žXË®[Ú.x«nKˆîZûž‹Xéþx+ž8.zîŠêNYîh˜ÞKùÞZÙŽ8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&ÒbÖ–cÒ&—FVÔ6VçFW$G&gB"æ÷fÆ–FFR7V&Ö—Bç&WfVçCÒ&Ç”—FVÔ6VçFW"#à¢ÆF—b6Æ73Ò&6ö÷&F–æFRÖf–VÆG2#à¢ÆÆ&VÂbÖf÷#Ò"††—2Æ’’–â²u‚rÂu’rÂu¢uÒ"¦¶W“Ò&†—2#ç·¶†—7×ÞûÈ‡·¶—FVÔ6VçFW$G&gBç76SÓÓÒutõ$ÄBsò~K‰nyXÂs¢~iÊÎYËw×ÞûÈ¢Æ–çWBG—SÒ&çVÖ&W""7FWÒ&ç’"bÖÖöFVÂæçVÖ&W#Ò&—FVÔ6VçFW$f–VÆG5¶•Ò"¦&–ÖÆ&VÃÒ"~yºîj~KŠÞ[ø2r¶†—2"óà¢ÂöÆ&VÃà¢ÂöF—cà¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶—FVÔ6VçFW%7FGW7×ÓÂ÷à¢ÇbÖ–cÒ&—FVÔ6VçFW%&W7VÇB#ç·¶—FVÔ6VçFW%&W7VÇBæ6÷VçG×ÒKŠ®šnx+’+r™Ù.ˆ›.K‹®z{¾XªŽYî[ˆ>{«óÂ÷à¢ÇbÖ–cÒ&—FVÔ6VçFW%&W7VÇCòæÖöF–f–W'4öÖ—GFVB#îš(NŠxŽK‹®XéþZx¾{ÙjÎûÈÎKúîiKžYšŽYÊŽzîŠêNYîi»Nik8#Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"—FVÔ6VçFW%&W7VÇB#î[©NyJŽ{¹þKˆ[›>z{³Âö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&F–ÖVç6–öäF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ6ö÷&F–æFRÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSî‹>i[NZûž‹[®ZûƒÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîhÈžZûž‹ˆz®‹ª²‚õ’õ¢‹ÛNY(ÎYË®išþXÙ^KØÞŠëî{Úî[®ZûŽ8.zîŠêNYîXú®iKžXùŽ[ø^Šhy¨N{ÊžiKîXÎûÈÎKˆÞz{¾XªŽXéþx+žh‰niKž{ÙjÎšnx+ž8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&ÒbÖ–cÒ&F–ÖVç6–öäG&gB"æ÷fÆ–FFR7V&Ö—Bç&WfVçCÒ&Ç”F–ÖVç6–öç2#à¢ÆF—b6Æ73Ò&6ö÷&F–æFRÖf–VÆG2#à¢ÆÆ&VÂbÖf÷#Ò"††—2Æ’’–â²u‚rÂu’rÂu¢uÒ"¦¶W“Ò&†—2#ç·¶†—7×ÞûÈ‡·¶F–ÖVç6–öäG&gBçVæ—G×ÞûÈ¢Æ–çWBG—SÒ&çVÖ&W""7FWÒ&ç’"¦&–ÖÆ&VÃÒ"~yºîj~[®Zû‚r¶†—2"¦F—6&ÆVCÒ"F–ÖVç6–öäG&gBæÆö6¶VE¶•Ò"bÖÖöFVÂæçVÖ&W#Ò&F–ÖVç6–öåfÇVW5¶•Ò"óà¢ÂöÆ&VÃà¢ÂöF—cà¢Ç6Æ73Ò&–ç6WB×7FvR#îzîŠêNX˜ÞKˆÞXižXZ^ZÙŽj>8#Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"F–ÖVç6–öå–ÆöB#îXižXZ^[®ZûƒÂö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&7W'6÷$F–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ7W'6÷"ÖF–Æör#à¢ÄF–ÆöuF—FÆSîiKî{Úâ4Bk‹ŽjsÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãî‹é>XZ^K‰nyXÂ‚õ’õ¢YÙj~8.Xú®z{¾XªŽYË®išþk‹Žj~ûÈÎKˆÞz{¾XªŽ{ÙjÎ8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&6öÖÖ—D7W'6÷"#à¢ÆF—b6Æ73Ò&7W'6÷"Öf÷&Ò#à¢ÆÆ&VÂbÖf÷#Ò"††—2Æ’’–â²u‚rÂu’rÂu¢uÒ"¦¶W“Ò&†—2#ç·¶†—7×Ð¢Æ–çWBbÖÖöFVÃÒ&7W'6÷$G&gE¶•Ò"¦&–ÖÆ&VÃÒ"~k‹Žjrr¶†—2"G—SÒ&çVÖ&W""7FWÒ&ç’"Ö–ãÒ"Ó"ÖƒÒ#"&WV—&VBóà¢ÂöÆ&VÃà¢ÂöF—cà¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#ãÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"7W'6÷$6†ævVGÇÂ6åÆ6T7W'6÷"#î[©NyJŽYÙjsÂö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢Ç6V7F–öâbÖ–cÒ&–ç6WDvW7GW&R"6Æ73Ò&–ç6WB×ö–çFW"Ö‡VB"¦&–ÖÆ&VÃÒ&&WfVÄG&gCò~›Êj~X	.Šy"s¢~›Êj~Xh^hù"r#à¢Ç7G&öæsç·¶–ç6WEF—FÆW×Ò+r·¶&WfVÄG&gCò~Xþz{¾˜xòs¢~Xé®[ªbw×Ò·¶–ç6WEF†–6¶æW77×ÓÇFV×ÆFRbÖ–cÒ&&WfVÄG&gB#â+r·¶&WfVÅ6VvÖVçG7×ÒjëSÂ÷FV×ÆFSãÂ÷7G&öæsà¢Ç7â&öÆSÒ'7FGW2#ç·¶–ç6WE7FvW×ÓÂ÷7ãà¢Ç6ÖÆÃç·¶&WfVÄG&gCò~›Êj~h‰ni[ZÙ~‹>Xþz{¾˜xò+rk¹®‹ÚîiKžjë^i[s¢~›Êj~h‰ni[ZÙ~‹>Xé®[ªbw×Ò+r·¶–ç6WDG&gCòçFööÅ66÷Sò~iÛî[È[zn™JâòVçFW"[©NyJ‚s¢~[zn™JâòVçFW"[©NyJ‚w×Ò+rXû>™JâòW62XùnkhƒÂ÷6ÖÆÃà¢Â÷6V7F–öãà¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&–ç6WDF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò'&WGW&ä–ç6WDfö7W2#à¢ÄF–ÆöuF—FÆSç·¶–ç6WEF—FÆW×Ò+r·¶&WfVÄG&gCòt7G&Â´"s¢t’w×ÓÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öâbÖ–cÒ&&WfVÄG&gB#îZûž[þYè¾[™zÞX{Ž{ÙjÎy¨NKˆiÚX{Žj;X¢(	3Bjë^X	.Šy.8.Xþz{¾˜xþKÛþyJŽ{ÙjÎiÊÎYËXÙ^KØÞûÈÎk+þy»Ž˜+¾™Ú.K¸îXéþj;˜xþX‹ikZInk+þûÈÎKˆÞiŠþKŠNiÚikZInk+þy¨N‹yÞzk¾8#ÂôF–ÆötFW67&—F–öãà¢ÄF–ÆötFW67&—F–öâbÖVÇ6Sîk+þ˜ž™Ú.ZIn‹ëžyXÎzØž‹yÞXh^{Êž8.iJþhÈ(	33"KŠ®™Ú.ûÉ¾ZI®™Ú.[ø^š¾X[‹ëž‹ùî˜	®8X[[›>™Ú.ûÈÎZIn‹ëžyXÎK‹®X{Ž[Ú.K‰NizZÙN8.Xé®[ªniŠþ{ÙjÎiÊÎYËXÙ^KØÞûÈÎzîŠêNYîXižXZR&ÆVæFW.8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç”–ç6WB#à¢ÇãÆÆ&VÃç·¶&WfVÄG&gCò~Xþz{¾˜xþûÈ„öfg6WNûÈ’s¢~Xh^hù.Xé®[ªbw×ÒÆ–çWBbÖÖöFVÃÒ&–ç6WEF†–6¶æW72"G—SÒ&çVÖ&W""Ö–ãÒ#ã"ÖƒÒ#"7FWÒ&ç’"&WV—&VBóãÂöÆ&VÃãÂ÷à¢ÇbÖ–cÒ&&WfVÄG&gB#ãÆÆ&VÃîjë^i[Æ–çWBbÖÖöFVÃÒ&&WfVÅ6VvÖVçG2"G—SÒ&çVÖ&W""Ö–ãÒ#"ÖƒÒ#B"7FWÒ#"&WV—&VBóãÂöÆ&VÃãÂ÷à¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶–ç6WE7FvW×ÓÂ÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"fÆ–D–ç6WGÇÂÖF6†–æt–ç6WGÇÂ–ç6WD&÷fVB#ç·¶&WfVÄG&gCò~[©NyJŽX	.Šy"s¢~[©NyJŽXh^hù"w×ÓÂö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷B¦÷VãÒ&6öÆÆ6T÷Vâ"WFFS¦÷VãÒ'6WD6öÆÆ6TF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ6öÆÆ6R×v—&RÖF–Æör"6Æ÷6RÖWFòÖfö7W3Ò&6öçFW‡E&WGW&äfö7W2#à¢ÄF–ÆöuF—FÆSîZÎ™›~xºÎz¸¾{«þ™;â+r6öÆÆ6SÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîK¸^iJþhÈZèÎi[N8K©.y»ŽxºÎz¸¾y¨N[ÈiKî{«þ™;îûÉ¾jøþKŠ®‹ùî˜	®Xˆn˜xþXùŽh‰KˆKŠ®XéþyIþšnx+ž8.KˆÞiŠþX‹KŠÞ[ø>ûÈÎKˆÞiJþhÈ™Ú.ZÎ™›~8#ÂôF–ÆötFW67&—F–öãà¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶6öÆÆ6U7FFRç7FvW×ÓÂ÷à¢ÇFV×ÆFRbÖ–cÒ&6öÆÆ6U7FFRç&Wf–Wr#à¢ÇîXéþyIþš(NŠxŽûÉ§·¶6öÆÆ6U7FFRç&Wf–Wræ6ö×öæVçG2æÆVæwF‡×ÒKŠ®‹ùî˜	®Xˆn˜xò+rx+žûÈþ‹ëžûÈþ™Ú"·¶6öÆÆ6U7FFRç&Wf–Wræ&Vf÷&Ræ¦ö–â‚~ûÈòr—×Ò(i"·¶6öÆÆ6U7FFRç&Wf–WrægFW"æ¦ö–â‚~ûÈòr—×ÓÂ÷à¢Çî™Ù.ˆ›.j~Šëi‹îzK®Zéî™˜^XéþyIþKùÞyYžx+ž8.zîŠêNh˜ÞXižXZ^ZÙŽj>ûÉ¾iÊ®˜žxºÎz¸¾{«þ™;îKùÞyYž8#Â÷à¢Â÷FV×ÆFSà¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ&'WGFöâ"¦F—6&ÆVCÒ"6öÆÆ6T6äÇ’"6Æ–6³Ò&Ç”6öÆÆ6R†6öÆÆ6U7FFR’#î[©NyJŽZÎ™›sÂö'WGFöãà¢ÂöF—cà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷B¦÷VãÒ&FVÆWFTÆö÷÷Vâ"WFFS¦÷VãÒ'6WDFVÆWFTÆö÷F–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇFVÆWFRÖVFvRÖÆö÷ÖF–Æör"6Æ÷6RÖWFòÖfö7W3Ò&6öçFW‡E&WGW&äfö7W2#à¢ÄF–ÆöuF—FÆSîXŠ™šN‹ëž[ê®xêò+rFVÆWFRVFvRÆö÷3ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîK¸^iJþhÈZèÎi[NKˆž[.yúž[Ú.™zÞZ;>y¨NKŠÞ˜:ŽY¹¾‹ëž[ê®xêþûÈÎKùÞyYžZInY»NŠy.x+žY(Î™zÞZ;>8.KˆÞiŠþišî˜	®k«nŠz>‹ëžûÈÎKˆÞiJþhÈK»¾hHþ‹ëžxêþ8.KÛþyJŽXéþyIþ›¹ŽŠêBf6R7Æ—N8#ÂôF–ÆötFW67&—F–öãà¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶FVÆWFTÆö÷7FFRç7FvW×ÓÂ÷à¢ÇFV×ÆFRbÖ–cÒ&FVÆWFTÆö÷7FFRç&Wf–Wr#à¢ÇîXéþyIþš(NŠxŽûÉ®x+žûÈþ‹ëžûÈþ™Ú"·¶FVÆWFTÆö÷7FFRç&Wf–Wræ&Vf÷&Ræ¦ö–â‚~ûÈòr—×Ò(i"·¶FVÆWFTÆö÷7FFRç&Wf–WrægFW"æ¦ö–â‚~ûÈòr—×ÓÂ÷à¢Çî™Ù.ˆ›.{«þK‹®XéþyIþKùÞyYž‹ëžûÉ¾[Ù>X˜Þj™žˆ›.KŠÞ˜:Ž[ê®xêþ[nz{¾™šN8.zîŠêNh˜ÞXižXZ^ZÙŽj>8#Â÷à¢Â÷FV×ÆFSà¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ&'WGFöâ"¦F—6&ÆVCÒ"FVÆWFTÆö÷6äÇ’"6Æ–6³Ò&Ç”FVÆWFTÆö÷†FVÆWFTÆö÷7FFR’#î[©NyJŽXŠ™šN‹ëž[ê®xêóÂö'WGFöãà¢ÂöF—cà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄæF—fU7V&F—f–FTF–Æör¦÷VãÒ'7V&F—f–FTÖW6„÷Vâ"§7FFSÒ'7V&F—f–FTÖW6…7FFR"§66÷SÒ'7V&F—f–FTÖW6…66÷R"¦G&gCÒ'7V&F—f–FTÖW6„G&gB ¢¦6â×&Wf–WsÒ'7V&F—f–FTÖW6„6å&Wf–Wr"¦6âÖÇ“Ò'7V&F—f–FTÖW6„6äÇ’"WFFS¦÷VãÒ'6WE7V&F—f–FTÖW6„F–Æör ¢WFFS¦G&gCÒ'6WE7V&F—f–FTÖW6„G&gB"&Wf–WsÒ'&Wf–Wu7V&F—f–FTÖW6‚"F—66&CÒ&F—66&E7V&F—f–FTÖW6‚"6öæf—&ÓÒ&Ç•7V&F—f–FTÖW6‚"&WGW&âÖfö7W3Ò&6öçFW‡E&WGW&äfö7W2"óà¢ÄæF—fT'&–FvTVFvTÆö÷4F–Æör¦÷VãÒ&'&–FvTVFvTÆö÷4÷Vâ"§7FFSÒ&'&–FvTVFvTÆö÷57FFR"§66÷SÒ&'&–FvTVFvTÆö÷566÷R"¦G&gCÒ&'&–FvTVFvTÆö÷4G&gB ¢¦6â×&Wf–WsÒ&'&–FvTVFvTÆö÷46å&Wf–Wr"¦6âÖÇ“Ò&'&–FvTVFvTÆö÷46äÇ’"WFFS¦÷VãÒ'6WD'&–FvTVFvTÆö÷4F–Æör ¢WFFS¦G&gCÒ'6WD'&–FvTVFvTÆö÷4G&gB"&Wf–WsÒ'&Wf–Wt'&–FvTVFvTÆö÷2"F—66&CÒ&F—66&D'&–FvTVFvTÆö÷2"6öæf—&ÓÒ&Ç”'&–FvTVFvTÆö÷2"&WGW&âÖfö7W3Ò&6öçFW‡E&WGW&äfö7W2"óà¢ÄF–Æöu&ö÷B¦÷VãÒ'7V&F—f–FUv—&T÷Vâ"WFFS¦÷VãÒ'6WE7V&F—f–FUv—&TF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ7V&F—f–FR×v—&RÖF–Æör"6Æ÷6RÖWFòÖfö7W3Ò&6öçFW‡E&WGW&äfö7W2#à¢ÄF–ÆöuF—FÆSî{¸nXˆnxºÎz¸¾Š;Ž‹ë’+r7V&F—f–FSÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîK¸^iJþhÈ(	3biÚK©.y»ŽxºÎz¸¾y¨NŠ;Ž‹ëžûÉ¾Y»®Zé®KˆjÊzØžXˆn8™»n[›>k¹ûÈÎKˆÞiJþhÈ™Ú.h‰nK»¾hHþ‹ëžxêþ8#ÂôF–ÆötFW67&—F–öãà¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç··7V&F—f–FUv—&U7FFRç7FvW×ÓÂ÷à¢ÇbÖ–cÒ'7V&F—f–FUv—&U7FFRç&Wf–Wr#îXéþyIþš(NŠxŽûÉ®x+žûÈþ‹ëžûÈþ™Ú"··7V&F—f–FUv—&U7FFRç&Wf–Wræ&Vf÷&Ræ¦ö–â‚~ûÈòr—×Ò(i"··7V&F—f–FUv—&U7FFRç&Wf–WrægFW"æ¦ö–â‚~ûÈòr—×Þ8.™Ù.ˆ›.K‹®XéþyIþ{¸nXˆn‹ëžXø®ikšnx+žûÈÎzîŠêNh˜ÞXižXZ^8#Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ&'WGFöâ"¦F—6&ÆVCÒ"7V&F—f–FUv—&T6äÇ’"6Æ–6³Ò&Ç•7V&F—f–FUv—&R‡7V&F—f–FUv—&U7FFR’#î[©NyJŽ{¸nXˆcÂö'WGFöãà¢ÂöF—cà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷B¦÷VãÒ&W‡G'VFUfW'FW„÷Vâ"WFFS¦÷VãÒ'6WDW‡G'VFUfW'FW„F–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇW‡G'VFR×fW'FW‚ÖF–Æör"6Æ÷6RÖWFòÖfö7W3Ò&6öçFW‡E&WGW&äfö7W2#à¢ÄF–ÆöuF—FÆSîhÊNX{®xºÎz¸¾šnx+’+rW‡G'VFRfW'F–6W3ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîK¸^KˆKŠ®ZÚNz¸¾x+žh‰n[ÈiKîŠ;Ž{«þzºþx+ž8.iˆîzîiÊÎYË‹ÛNY	‹yÞzk¾ûÈŽ™Ùî™»nûÈžûÈÎXéþyIþZ)îXªKˆKŠ®x+žY(ÎKˆiÚ‹ëžûÉ¾KˆÞKÉ®hÊNX{®™Ú.h‰nZI®KŠ®x+ž8#ÂôF–ÆötFW67&—F–öãà¢ÇãÆÆ&VÃîiÊÎYË‹ÛBÇ6VÆV7BbÖÖöFVÃÒ&W‡G'VFUfW'FW„†—2"¦F—6&ÆVCÒ&W‡G'VFUfW'FW…7FFRç†6RÓÒv–FÆRr#ãÆ÷F–öãåƒÂö÷F–öããÆ÷F–öãå“Âö÷F–öããÆ÷F–öãå£Âö÷F–öããÂ÷6VÆV7CãÂöÆ&VÃãÂ÷à¢ÇãÆÆ&VÃî‹yÞzk¾ûÈŽiÊÎYËXÙ^KØÞûÈ’Æ–çWBbÖÖöFVÃÒ&W‡G'VFUfW'FW„F—7Fæ6R"G—SÒ&çVÖ&W""Ö–ãÒ"Ó"ÖƒÒ#"7FWÒ&ç’"¦F—6&ÆVCÒ&W‡G'VFUfW'FW…7FFRç†6RÓÒv–FÆRr"óãÂöÆ&VÃãÂ÷à¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶W‡G'VFUfW'FW…7FFRç7FvWÇÂ~Z¾Xiž‹ÛNY	‹yÞzk¾ûÈÎXhÞŠêzé~XéþyIþš(NŠxŽûÉ¾iÊ®XižXZ^ZÙŽj2w×ÓÂ÷à¢ÇbÖ–cÒ&W‡G'VFUfW'FW…7FFRç&Wf–Wr#îXéþyIþš(NŠxŽûÉ®x+žûÈþ‹ëžûÈþ™Ú"·¶W‡G'VFUfW'FW…7FFRç&Wf–Wræ&Vf÷&Ræ¦ö–â‚~ûÈòr—×Ò(i"·¶W‡G'VFUfW'FW…7FFRç&Wf–WrægFW"æ¦ö–â‚~ûÈòr—×Þ8.™Ù.ˆ›.K‹®XéþyIþikx+žKˆîik‹ëžûÈÎzîŠêNh˜ÞXižXZ^8#Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâG—SÒ&'WGFöâ"¦F—6&ÆVCÒ"W‡G'VFUfW'FW„6å&Wf–Wr"6Æ–6³Ò'&Wf–WtW‡G'VFUfW'FW‚#îŠêzé~š(NŠxƒÂö'WGFöãà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ&'WGFöâ"¦F—6&ÆVCÒ"W‡G'VFUfW'FW„6äÇ’"6Æ–6³Ò&Ç”W‡G'VFUfW'FW‚†W‡G'VFUfW'FW…7FFR’#î[©NyJŽhÊNX{£Âö'WGFöãà¢ÂöF—cà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ'vVÆDF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&6öçFW‡E&WGW&äfö7W2#à¢ÄF–ÆöuF—FÆSç··vVÆE6WGF–æw3÷vVÆDÆ&VÃ¢~YŽ[›b+rÒw×ÓÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãç·²vVÆE6WGF–æw3ò~˜žhºžYŽ[›nikž[Èþ8"s§vVÆD¶–æCÓÓÒtD•5Dä4Rsò~K¸^YŽ[›n‹yÞzk¾Xh^y¨N˜žKŠÞšnx+žûÉ¾‹yÞzk¾KÛþyJŽ{ÙjÎiÊÎYËXÙ^KØÞ8.™Ù.ˆ›.j~ŠëiŠþYŽ[›nYîy¨NKùÞyYžx+ž8"s¢~Xú®YŽ[›n˜žKŠÞšnx+žûÈÎ™Ù.ˆ›.j~ŠëiŠþYŽ[›nYîy¨NKùÞyYžx+ž8"w×ÓÂôF–ÆötFW67&—F–öãà¢ÆF—bbÖ–cÒ"vVÆE6WGF–æw2#à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢Æ'WGFöâ¦F—6&ÆVCÒ"vVÆDG&gCòæ÷&FW""6Æ–6³Ò&6†ö÷6UvVÆD¶–æB‚td•%5Br’#îX‹šin˜žx+“Âö'WGFöãà¢Æ'WGFöâ¦F—6&ÆVCÒ"vVÆDG&gCòæ÷&FW""6Æ–6³Ò&6†ö÷6UvVÆD¶–æB‚tÄ5Br’#îX‹iÊ¾˜žx+“Âö'WGFöãà¢ÂöF—cà¢ÇbÖ–cÒ"vVÆDG&gCòæ÷&FW"#î˜	KŠ®x+žX{¾šnx+žYîûÈÎh˜ÞXúþKº^hÈž˜žhºžš®[¨þYŽ[›n8#Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢Æ'WGFöâ6Æ–6³Ò&6†ö÷6UvVÆD¶–æB‚t4TåDU"r’#îX‹KŠÞ[ø3Âö'WGFöãà¢Æ'WGFöâ6Æ–6³Ò&6†ö÷6UvVÆD¶–æB‚t5U%4õ"r’#îX‹4Bk‹ŽjsÂö'WGFöãà¢Æ'WGFöâ6Æ73Ò&Ç’"6Æ–6³Ò&6†ö÷6UvVÆD¶–æB‚tD•5Dä4Rr’#îhÈž‹yÞzk³Âö'WGFöãà¢ÂöF—cà¢ÂöF—cà¢Æf÷&ÒbÖVÇ6R7V&Ö—Bç&WfVçCÒ&Ç•vVÆB#à¢ÇbÖ–cÒ'vVÆD¶–æCÓÓÒtD•5Dä4Rr#ãÆÆ&VÃîYŽ[›n‹yÞzk²Æ–çWBbÖÖöFVÃÒ'vVÆDF—7Fæ6R"G—SÒ&çVÖ&W""Ö–ãÒ#ã"ÖƒÒ#"7FWÒ&ç’"&WV—&VBóãÂöÆ&VÃãÂ÷à¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç··vVÆE7FvW×ÓÂ÷à¢ÇbÖ–cÒ'vVÆE&W7VÇBbf÷&FW$ÖW&vR‡vVÆD¶–æB’#îKùÞyYžšnx+’··vVÆDG&gBæ÷&FW%·vVÆD¶–æCÓÓÒtd•%5Bsó§vVÆDG&gBæ÷&FW"æÆVæwF‚ÓÒ³×ÓÂ÷à¢ÇbÖ–cÒ'vVÆE&W7VÇB#î[nXxþ[	··vVÆE&W7VÇBæ&Vf÷&U³Ò×vVÆE&W7VÇBægFW%³××ÒKŠ®šnx+’+rx+žûÈþ‹ëžûÈþ™Ú"··vVÆE&W7VÇBæ&Vf÷&Ræ¦ö–â‚~ûÈòr—×Ò(i"··vVÆE&W7VÇBægFW"æ¦ö–â‚~ûÈòr—×ÓÂ÷à¢ÇbÖ–cÒ'vVÆE&W7VÇBbgvVÆE&W7VÇBæ&Vf÷&U³%ÓçvVÆE&W7VÇBægFW%³%Ò"&öÆSÒ&ÆW'B#îzîŠêNYî[nz{¾™šB··vVÆE&W7VÇBæ&Vf÷&U³%Ò×vVÆE&W7VÇBægFW%³%××ÒKŠ®™Ú.8#Â÷à¢ÇbÖ–cÒ'vVÆE&W7VÇCòæÖöF–f–W'4öÖ—GFVB#îK¸^š(NŠxŽXéþ{ÙjÎûÈÎKúîiKžYšŽzîŠêNYî˜xÞikŠêzé~8#Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"vVÆDÖF6†–æwÇÂvVÆEfÆ–GÇÂvVÆE&W7VÇB#î[©NyJŽYŽ[›cÂö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢Ç6V7F–öâbÖ–cÒ'6Æ–FUfW'FW„vW7GW&R"6Æ73Ò&–ç6WB×ö–çFW"Ö‡VB"&–ÖÆ&VÃÒ.›Êj~šnx+žk¹z{²#à¢Ç7G&öæsîšnx+žk¹z{³ÇFV×ÆFRbÖ–cÒ'6Æ–FUfW'FW„6†ö–6R#â+riÉÞšnx+’··6Æ–FUfW'FW„6†ö–6Ræ–B³×Ò+rjùNKè²··6Æ–FUfW'FW„6†ö–6Ræf7F÷'×ÓÂ÷FV×ÆFSãÂ÷7G&öæsà¢Ç7â&öÆSÒ'7FGW2#ç··6Æ–FUfW'FW…7FvW×ÓÂ÷7ãà¢Ç6ÖÆÃîk+þXúþŠx‹ëžz{¾XªŽ›Êjr+r[zn™JâòVçFW"[©NyJ‚+rXû>™JâòW62XùnkhƒÂ÷6ÖÆÃà¢Â÷6V7F–öãà¢Ç6V7F–öâbÖ–cÒ&GWÆ–6FUÆ6VÖVçB"6Æ73Ò&–ç6WB×ö–çFW"Ö‡VB"&–ÖÆ&VÃÒ.iKî{Úî{ÙjÎXšþiÊÂ#à¢Ç7G&öæsç·¶GWÆ–6FUÆ6VÖVçBæ¶–æCÓÓÒvö&¦V7Bsò†GWÆ–6FTÆ–æ¶VCò~iKî{ÚîX[Kª¾{ÙjÎXšþiÊÂs¢~iKî{ÚîxºÎz¸¾Zûž‹XšþiÊÂr“¢~iKî{Úî{ÙjÎXšþiÊÂw×Ò+r··Æ6VÖVçD†–çG×ÓÂ÷7G&öæsà¢Ç7ãîK‰nyXÎXþz{²‚ò’ò®ûÉ§··Æ6VÖVçDöfg6WG2æWfW'’‡ƒÓç‚ÓÒrr“÷Æ6VÖVçDöfg6WG2æ¦ö–â‚ròr“¢~KˆÞXúþyJ‚w×ÓÂ÷7ãà¢Ç7â&öÆSÒ'7FGW2#ç··Æ6VÖVçE7FGW7×ÓÂ÷7ãà¢Ç7ãå‚õ’õ¢™H‹ÛB+r[zn™JâôVçFW"zîŠêB+rW62þXû>™JîXùnkhŽi[NjÊZHÞX‹cÂ÷7ãà¢Â÷6V7F–öãà¢Ç6V7F–öâbÖ–cÒ&W‡G'VFTvW7GW&R"6Æ73Ò&–ç6WB×ö–çFW"Ö‡VB"&–ÖÆ&VÃÒ.›Êj~k9^{«þhÊNX{¢#à¢Ç7G&öæsîk+þk9^{«þhÊNX{¢+r·´çVÖ&W"æ—4f–æ—FR†W‡G'VFTF—7Fæ6R“öW‡G'VFTF—7Fæ6S¢~‹h^X{®ˆÈ>Y»Bw×ÓÂ÷7G&öæsà¢Ç7â&öÆSÒ'7FGW2#ç·¶W‡G'VFU7FvW×ÓÂ÷7ãà¢Ç6ÖÆÃî›Êj~h‰n™JîXZ^‹yÞzk²+r·¶W‡G'VFTG&gCòçFööÅ66÷Sò~iÛî[È[zn™JâôVçFW"zîŠêBs¢~[zn™JâôVçFW"zîŠêBw×Ò+rXû>™JâôW62XùnkhƒÂ÷6ÖÆÃà¢Â÷6V7F–öãà¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ'6†FTÖVçR#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â6æ×fV–Â"óà¢ÄF–Æöt6öçFVçB¦6Æ73Ò'6†FUÆ6VÖVçCòw6æ×–R6†FR×–Rs¢v†VÇ6†FRÖÆ—7Br"§7G–ÆSÒ'6†FU7G–ÆR ¢¶W–F÷vãÒ'6†FTÖVçT¶W—2"6Æ÷6RÖWFòÖfö7W3Ò'&WGW&å6†FTfö7W2#à¢ÆF—b¦6Æ73Ò'6†FUÆ6VÖVçCòw6æÖ†VBs¢rr#à¢ÄF–ÆöuF—FÆSîŠxnXú>yØˆ›"+r£ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öâ¦6Æ73Ò'6†FUÆ6VÖVçCòw6æÖ’s¢rr#îXú®iKžXùŽ{Ùš^ŠxnXú>8.[zn™Jîy¹ŽikžY	K‹®{«þjnûÈÎXû>K‹®Zéî[ø>ûÉ¾z›þ˜þK¸ÞyJ‚ÇBµ®8.iÙ‹JŽš(NŠxŽKˆîk‹.iù>[	®iÊ®Zéîxë8#ÂôF–ÆötFW67&—F–öãà¢ÄF–Æöt6Æ÷6RbÖ–cÒ'6†FUÆ6VÖVçB"2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ"6Æ73Ò'6æÖ6æ6VÂ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢ÂöF—cà¢ÆF—b¦6Æ73Ò'6†FUÆ6VÖVçCòw6æ×7ö¶W2s¢w6†FRÖ÷F–öç2r#à¢Æ'WGFöâbÖf÷#Ò'6Æ÷B–â6†FU6Æ÷G2"¦¶W“Ò'6Æ÷BçfÇVR"G—SÒ&'WGFöâ"¦6Æ73Ò"w6æÒr·6Æ÷BæF—&V7F–öâ ¢¦&–ÖÆ&VÃÒ'6Æ÷BæÆ&VÂ"¦&–×&W76VCÒ'6Æ÷BæVæ&ÆVC÷6†F–æsÓÓ×6Æ÷BçfÇVS§VæFVf–æVB ¢¦F—6&ÆVCÒ"6Æ÷BæVæ&ÆVB"6Æ–6³Ò'6WE6†F–ær‡6Æ÷BçfÇVR’#à¢··6Æ÷BæÆ&VÇ×ÒÇ6ÖÆÂbÖ–cÒ"6Æ÷BæVæ&ÆVB#îiÊ®ZéîxëÂ÷6ÖÆÃà¢Âö'WGFöãà¢ÂöF—cà¢ÄF–Æöt6Æ÷6RbÖ–cÒ"6†FUÆ6VÖVçB"2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&W‡G'VFTF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ#à¢ÄF–ÆöuF—FÆSîhÊNX{®˜žKŠÞ‹ëžûÈþ™Ú"+rSÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãî™Ù.ˆ›.{«þjni‹îzK®ikZ)îzºþ˜:ŽûÈÎkX^ˆ›.{«þiŠþKê~Z8‹Úî[¹>8.ikžY	8‹yÞzk¾Y(Îh¹>h™zîŠêNYîh˜ÞXižXZ^8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç”W‡G'VFR#à¢ÆÆ&VÃîhÊNX{®ikžY	Ç6VÆV7B&–ÖÆ&VÃÒ.hÊNX{®ikžY	"bÖÖöFVÃÒ&W‡G'VFTF—&V7F–öâ#à¢Æ÷F–öâbÖ–cÒ&W‡G'VFTG&gCòæÖöFSÓÓÒvbr"fÇVSÒ$äõ$ÔÂ#î˜ž™Ú.k9^{«óÂö÷F–öãà¢Æ÷F–öâfÇVSÒ%‚#îK‰nyXÂƒÂö÷F–öããÆ÷F–öâfÇVSÒ%’#îK‰nyXÂ“Âö÷F–öããÆ÷F–öâfÇVSÒ%¢#îK‰nyXÂ£Âö÷F–öãà¢Â÷6VÆV7CãÂöÆ&VÃà¢ÆÆ&VÃîK‰nyXÎ‹yÞzk²Æ–çWBG—SÒ&çVÖ&W""&–ÖÆ&VÃÒ.hÊNX{®K‰nyXÎ‹yÞzk²"bÖÖöFVÂæçVÖ&W#Ò&W‡G'VFTF—7Fæ6R"Ö–ãÒ"Ó"ÖƒÒ#"7FWÒ&ç’"óãÂöÆ&VÃà¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶W‡G'VFU7FvW×ÓÂ÷à¢ÇbÖ–cÒ&W‡G'VFU&W7VÇB#ç·¶W‡G'VFU&W7VÇBæ&Vf÷&Ræ¦ö–â‚~ûÈòr—×Ò(i"·¶W‡G'VFU&W7VÇBæ6÷VçBæ¦ö–â‚~ûÈòr—×ÞûÈŽx+žûÈþ‹ëžûÈþ™Ú.ûÈ“Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"W‡G'VFU&W7VÇB#î[©NyJŽhÊNX{£Âö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ'&VæÖTF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ#à¢ÄF–ÆöuF—FÆSî˜xÞYÞYÞZûž‹+rc#ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîXú®KúîiKžZûž‹YÞz{ûÈÎKˆÞiKž{ÙjÎi[hÚîy¨NYÞz{8XzKÙ^Y(ÎKØÞ{Úî8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç•&VæÖR#à¢ÆÆ&VÃîZûž‹ikYÞz{Æ–çWBbÖÖöFVÃÒ'&VæÖUFW‡B"&–ÖÆ&VÃÒ.Zûž‹ikYÞz{"Ö†ÆVæwFƒÒ#c2"fö7W3Ò"FWfVçBçF&vWBç6VÆV7B‚’"óãÂöÆ&VÃà¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç··&VæÖUfÆ–FF–öçÇÂ~Xúþ˜xÞYÞYÒ+riÊ®XižXZ^ZÙŽj2w×ÓÂ÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"&VæÖTÖF6†–æwÇÂ&VæÖUfÆ–FF–öâ#î[©NyJŽ˜xÞYÞYÓÂö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ'G&•—$F–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSîKˆžŠy.Zûž‹ÚÎY¹¾‹ëž™Ú"+rÇB´£ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîxø®y®ˆ›.j~X{®[nz{¾™šNy¨NXZÎX[ZûžŠy.{«þ8.Xú®YŽ[›nKŠNKŠ®y»Ž˜+¾8YÎ[›>™Ú.8[îh
~‹ùî{ºÞy¨NKˆžŠy.™Ú.ûÉµUb{ÉÞ8™I‹ëžY(ÎiÙ‹JŽ‹ëžyXÎKÉ®Š*¾KùÞyYž8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç”¦ö–åG&•—"#à¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç··G&•—%7FvW×ÓÂ÷à¢ÇbÖ–cÒ'G&•—%&W7VÇB#ã"KŠ®KˆžŠy.™Ú"(i"KŠ®Y¹¾‹ëž™Ú"+r··G&•—%&W7VÇBæ&Vf÷&Ræ¦ö–â‚~ûÈòr—×Ò(i"··G&•—%&W7VÇBæ6÷VçBæ¦ö–â‚~ûÈòr—×ÞûÈŽx+žûÈþ‹ëžûÈþ™Ú.ûÈ“Â÷à¢ÇbÖ–cÒ'G&•—%&W7VÇCòæÖöF–f–W'4öÖ—GFVB#îK¸^š(NŠxŽXéþ{ÙjÎ8.KúîiKžYšŽ{¹>iéÎYÊŽzîŠêNYîi»NikûÈÎiz~{ÙjÎKº^ZIny¨NKúîiKžYšŽiXŽiéÎKˆÞYÊŽjÚNš(NŠxŽKŠÞ8#Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"G&•—%&W7VÇGÇÂG&•—%&×2#î[©NyJŽYŽ[›cÂö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ'G&–æwVÆFTF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSîKˆžŠy.XÉn˜ž™Ú"+r7G&ÂµCÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãî™Ù.ˆ›.j~X{®KÉ®XižXZ^y¨NyÉþZéîZûžŠy.‹ëž8$&ÆVæFW"˜x~yJŽ›¹ŽŠêB&VWG’ikžk9^ûÈÎXú®h¸nh˜˜žy¨NZI®‹ëž™Ú.ûÈÎKˆÞz{¾XªŽšnx+žh‰nKúîiKžiÊ®˜ž™Ú.8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç•G&–æwVÆFTf6W2#à¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç··G&–æwVÆFU7FvW×ÓÂ÷à¢ÇbÖ–cÒ'G&–æwVÆFU&W7VÇB#ç··G&–æwVÆFU&W7VÇBçF&vWG7×ÒKŠ®˜ž™Ú"(i"··G&–æwVÆFU&W7VÇBçG&–ævÆW4ÖFW×ÒKŠ®KˆžŠy.™Ú"+r··G&–æwVÆFU&W7VÇBæ&Vf÷&Ræ¦ö–â‚~ûÈòr—×Ò(i"··G&–æwVÆFU&W7VÇBæ6÷VçBæ¦ö–â‚~ûÈòr—×ÞûÈŽx+žûÈþ‹ëžûÈþ™Ú.ûÈ“Â÷à¢ÇbÖ–cÒ'G&–æwVÆFU&W7VÇCòæÖöF–f–W'4öÖ—GFVB#îK¸^š(NŠxŽXéþ{ÙjÎ8.KúîiKžYšŽ{¹>iéÎYÊŽzîŠêNYîi»NikûÈÎikZ)î™Ú.KˆÞKÉ®ˆz®XªŽ[^[ÈUn8#Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"G&–æwVÆFU&W7VÇGÇÂG&–æwVÆFU&×2#î[©NyJŽKˆžŠy.XÉcÂö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢Ä–æF—f–GVÄ–ç6WDF–ÆörbÖÖöFVÃ¦÷VãÒ&–æF—f–GVÄ–ç6WD÷Vâ"§6W76–öãÒ&–æF—f–GVÄ–ç6WE6W76–öâ"bÖÖöFVÃ¦G&gCÒ&–æF—f–GVÄ–ç6WDG&gB ¢6öæf—&ÓÒ&Ç”–æF—f–GVÄ–ç6WB"&WGW&âÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ—Ò"óà¢Ä6†V6¶W%6VÆV7F–öäF–Æör¦÷VãÒ&6†V6¶W$÷Vâ"§6W76–öãÒ&6†V6¶W%6W76–öâ"bÖÖöFVÃ¦G&gCÒ&6†V6¶W$G&gB ¢WFFS¦÷VãÒ'fÇVSÓç¶–b‚fÇVR–6Æ÷6T6†V6¶W%6VÆV7F–öâ‚—Ò"6öæf—&ÓÒ&Ç”6†V6¶W%6VÆV7F–öâ ¢&WGW&âÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ—Ò"óà¢Å6‡&–æ´fGFVäF–ÆörbÖÖöFVÃ¦÷VãÒ'6‡&–æ´fGFVä÷Vâ"§6W76–öãÒ'6‡&–æ´fGFVå6W76–öâ"bÖÖöFVÃ¦G&gCÒ'6‡&–æ´fGFVäG&gB ¢6öæf—&ÓÒ&Ç•6‡&–æ´fGFVâ"&WGW&âÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ—Ò"óà¢Ä&—6V7DF–ÆörbÖÖöFVÃ¦÷VãÒ&&—6V7D÷Vâ"§6W76–öãÒ&&—6V7E6W76–öâ"bÖÖöFVÃ¦G&gCÒ&&—6V7DG&gB ¢6öæf—&ÓÒ&Ç”&—6V7B"&WGW&âÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ—Ò"óà¢ÅFõ7†W&TF–ÆörbÖÖöFVÃ¦÷VãÒ'7†W&T÷Vâ"§6W76–öãÒ'7†W&U6W76–öâ"bÖÖöFVÃ¦G&gCÒ'7†W&TG&gB"6öæf—&ÓÒ&Ç•7†W&R ¢&WGW&âÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ—Ò"óà¢ÄW‡G'VFTæ÷&ÖÇ4F–ÆörbÖÖöFVÃ¦÷VãÒ&W‡G'VFTæ÷&ÖÇ4÷Vâ"§6W76–öãÒ&W‡G'VFTæ÷&ÖÇ56W76–öâ"bÖÖöFVÃ¦G&gCÒ&W‡G'VFTæ÷&ÖÇ4G&gB ¢6öæf—&ÓÒ&Ç”W‡G'VFTæ÷&ÖÇ2"&WGW&âÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ—Ò"óà¢Å7Æ—DæöçÆæ$F–ÆörbÖÖöFVÃ¦÷VãÒ'7Æ—DæöçÆæ$÷Vâ"§6W76–öãÒ'7Æ—DæöçÆæ%6W76–öâ"bÖÖöFVÃ¦G&gCÒ'7Æ—DæöçÆæ$G&gB ¢6öæf—&ÓÒ&Ç•7Æ—DæöçÆæ""&WGW&âÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ—Ò"óà¢ÄFVÆWFTÆö÷6TF–ÆörbÖÖöFVÃ¦÷VãÒ&FVÆWFTÆö÷6T÷Vâ"§6W76–öãÒ&FVÆWFTÆö÷6U6W76–öâ"bÖÖöFVÃ¦G&gCÒ&FVÆWFTÆö÷6TG&gB ¢6öæf—&ÓÒ&Ç”FVÆWFTÆö÷6R"&WGW&âÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ—Ò"óà¢ÄFVvVæW&FTF—76öÇfTF–ÆörbÖÖöFVÃ¦÷VãÒ&FVvVæW&FTF—76öÇfT÷Vâ"§6W76–öãÒ&FVvVæW&FTF—76öÇfU6W76–öâ"bÖÖöFVÃ¦G&gCÒ&FVvVæW&FTF—76öÇfTG&gB ¢6öæf—&ÓÒ&Ç”FVvVæW&FTF—76öÇfR"&WGW&âÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ—Ò"óà¢Å6öÆ–F–g”f6W4F–ÆörbÖÖöFVÃ¦÷VãÒ'6öÆ–F–g”f6W4÷Vâ"§6W76–öãÒ'6öÆ–F–g”f6W56W76–öâ"bÖÖöFVÃ¦G&gCÒ'6öÆ–F–g”f6W4G&gB"6öæf—&ÓÒ&Ç•6öÆ–F–g”f6W2 ¢&WGW&âÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ—Ò"óà¢Å7–åv—&TF–ÆörbÖÖöFVÃ¦÷VãÒ'7–åv—&T÷Vâ"§6W76–öãÒ'7–åv—&U6W76–öâ"bÖÖöFVÃ¦G&gCÒ'7–åv—&TG&gB ¢6öæf—&ÓÒ&Ç•7–åv—&R"&WGW&âÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ—Ò"óà¢Ä÷WG6WDF–ÆörbÖÖöFVÃ¦÷VãÒ&÷WG6WD÷Vâ"§6W76–öãÒ&÷WG6WE6W76–öâ"bÖÖöFVÃ¦G&gCÒ&÷WG6WDG&gB ¢6öæf—&ÓÒ&Ç”÷WG6WB"&WGW&âÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ—Ò"óà¢Ä–æF—f–GVÄW‡G'VFTF–ÆörbÖÖöFVÃ¦÷VãÒ&–æF—f–GVÄW‡G'VFT÷Vâ"§6W76–öãÒ&–æF—f–GVÄW‡G'VFU6W76–öâ"bÖÖöFVÃ¦G&gCÒ&–æF—f–GVÄW‡G'VFTG&gB ¢6öæf—&ÓÒ&Ç”–æF—f–GVÄW‡G'VFR"&WGW&âÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ—Ò"óà¢ÅfW'FW„&WfVÄF–ÆörbÖÖöFVÃ¦÷VãÒ'fW'FW„&WfVÄ÷Vâ"§6W76–öãÒ'fW'FW„&WfVÅ6W76–öâ"bÖÖöFVÃ¦G&gCÒ'fW'FW„&WfVÄG&gB ¢6öæf—&ÓÒ&Ç•fW'FW„&WfVÂ"&WGW&âÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ—Ò"óà¢Äw&–Df–ÆÄF–ÆörbÖÖöFVÃ¦÷VãÒ&w&–Df–ÆÄ÷Vâ"§6W76–öãÒ&w&–Df–ÆÅ6W76–öâ"bÖÖöFVÃ¦G&gCÒ&w&–Df–ÆÄG&gB ¢6öæf—&ÓÒ&Ç”w&–Df–ÆÂ"&WGW&âÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ—Ò"óà¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&f–ÆÄF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSîZ¾XX^[ÈXú>K‹®™Ú#ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãî™Ù.ˆ›.XË®YùþiŠò&ÆVæFW"Šêzé~y¨Nik™Ú.8.K¸^[™zÞKˆiÚ‹ùKËÎX[™Ú.y¨NzèXÙ^[ÈXú>‹ëžyXÎûÉ¾KˆÞz{¾XªŽx+ž8KˆÞXªXh^˜:Ž[ˆ>{«þ8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç”f–ÆÅ&–Ò#à¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶f–ÆÅ7FvW×ÓÂ÷à¢ÇbÖ–cÒ&f–ÆÅ&W7VÇB#îikZ)âKŠ¢·¶f–ÆÅ&W7VÇBç6–FW7×Ò‹ëž™Ú"+r·¶f–ÆÅ&W7VÇBæ&Vf÷&Ræ¦ö–â‚~ûÈòr—×Ò(i"·¶f–ÆÅ&W7VÇBæ6÷VçBæ¦ö–â‚~ûÈòr—×ÞûÈŽx+žûÈþ‹ëžûÈþ™Ú.ûÈ“Â÷à¢ÇbÖ–cÒ&f–ÆÅ&W7VÇCòæÖöF–f–W'4öÖ—GFVB#îK¸^š(NŠxŽXéþ{ÙjÎ8.KúîiKžYšŽ{¹>iéÎYÊŽzîŠêNYîi»NikûÈÎikZ)î™Ú.KˆÞKÉ®ˆz®XªŽ[^[ÈUn8#Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"f–ÆÅ&W7VÇGÇÂf–ÆÅ&×2#î[©NyJŽŠ^™Ú#Âö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&'&–FvTF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSîj^hê^‹ëžyXÎxêóÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãî™Ù.ˆ›.j~X{®ik‹ùîhê^‹ëž8.˜žKŠNiÚ‹ëži[y»ŽYÎ8Xˆnzk¾K‰N‹ùKËÎ[›>ŠÎy¨NX{Ž‹ëžyXÎxêþûÈÎzîŠêNXú®k{¾XªY¹¾‹ëž™Ú.ûÈÎKˆÞz{¾XªŽXéþšnx+ž8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç”'&–FvU&–×2#à¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶'&–FvU7FvW×ÓÂ÷à¢ÇbÖ–cÒ&'&–FvU&W7VÇB#îikZ)â·¶'&–FvU&W7VÇBæf6W7×ÒKŠ®Y¹¾‹ëž™Ú"+r·¶'&–FvU&W7VÇBæ&Vf÷&Ræ¦ö–â‚~ûÈòr—×Ò(i"·¶'&–FvU&W7VÇBæ6÷VçBæ¦ö–â‚~ûÈòr—×ÞûÈŽx+žûÈþ‹ëžûÈþ™Ú.ûÈ“Â÷à¢ÇbÖ–cÒ&'&–FvU&W7VÇCòæÖöF–f–W'4öÖ—GFVB#îK¸^š(NŠxŽXéþ{ÙjÎ8.KúîiKžYšŽ{¹>iéÎYÊŽzîŠêNYîi»NikûÈÎikZ)î™Ú.KˆÞKÉ®ˆz®XªŽ[^[ÈUn8#Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"'&–FvU&W7VÇGÇÂ'&–FvU&×2#î[©NyJŽj^hêSÂö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ'7Æ—DF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSîXéþYËh¸nXˆn˜ž™Ú"+r“ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãî™Ù.ˆ›.j~X{®KÉ®ijÞ[Èy¨NX[yJŽ‹ëž8.™Ú.KˆÞz{¾XªŽ8KˆÞXŠ™Ú.ûÈÎK™þKˆÞX‰¾[»®ikZûž‹ûÉ¾h¸n[ÈYîXúþXÙ^xºÎ˜žhºžKŠN‹ëž8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç•7Æ—Df6W2#à¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç··7Æ—E7FvW×ÓÂ÷à¢ÇbÖ–cÒ'7Æ—E&W7VÇB#îijÞ[È··7Æ—E&W7VÇBæ–ææW"æÆVæwF‡×ÒiÚX[yJŽ‹ë’+r··7Æ—E&W7VÇBæ&Vf÷&Ræ¦ö–â‚~ûÈòr—×Ò(i"··7Æ—E&W7VÇBæ6÷VçBæ¦ö–â‚~ûÈòr—×ÞûÈŽx+žûÈþ‹ëžûÈþ™Ú.ûÈ“Â÷à¢ÇbÖ–cÒ'7Æ—E&W7VÇCòæÖöF–f–W'4öÖ—GFVB#îK¸^š(NŠxŽXéþ{ÙjÎ8.KúîiKžYšŽ{¹>iéÎYÊŽzîŠêNYîi»NikûÈÎ™YÎX8þxH®hê^Xúþˆ;ÞYÊŽi‹îzK®Kˆ®˜xÞikhê^{ÉÞ8#Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"7Æ—E&W7VÇGÇÂ7Æ—E&×2#î[©NyJŽXéþYËh¸nXˆcÂö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&6öÆÆV7F–öä6†ö–6T÷Vâ#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSî˜žhºž™¸nYƒÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãç·¶6öÆÆV7F–öä6†ö–6U66÷SòæW‡FVæCò~KùÞyYžXéþ˜žXË®ûÈÎ˜žhºžKˆKŠ®Zéî™˜^™¸nYŽ[›nZ)î˜žX[ny»Nhê^h‰YŽ8"s¢~hÈ’&ÆVæFW"›¹ŽŠêNi»þhÚ.ŠxNX‰ž[{.kˆ^z›®XúþŠx˜žXË®8.˜žhºžKˆKŠ®Zéî™˜^™¸nYŽûÉ¾XùnkhŽKùÞhÈkˆ^z›®8"w×ÓÂôF–ÆötFW67&—F–öãà¢Æ'WGFöâbÖf÷#Ò&6†ö–6R–â6öÆÆV7F–öä6†ö–6U66÷Sòæ6†ö–6W7ÇÅµÒ"¦¶W“Ò&6†ö–6Ræ–B"6Æ73Ò'v–FR ¢G—SÒ&'WGFöâ"¦F—6&ÆVCÒ"6öÆÆV7F–öä6†ö–6UfÆ–GÇÂ6†ö–6Rç6VÆV7F–öâ"6Æ–6³Ò&6†ö÷6Tw&÷WVD6öÆÆV7F–öâ†6†ö–6Ræ–B’ ¢§F—FÆSÒ&6†ö–6Rç6VÆV7F–öãò~Šú^™¸nYŽy¨NXúþŠx8Xúþ˜žy»Nhê^h‰Y‚s¢~jÚN™¸nYŽY
¾{Ùš^[	®KˆÞiJþhÈ˜žhºžy¨NZûž‹{¾Yè²r#à¢·¶6†ö–6RææÖW×Ò+r·¶6†ö–6Rç6VÆV7F–öãö6†ö–6Ræ6÷VçB²rKŠ®Zûž‹s¢~i¨.KˆÞiJþhÈw×Ð¢Âö'WGFöãà¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#ãÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6SãÂöF—cà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&ö&¦V7EGFW&ä÷Vâ#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSîhÈžjŠ[Èþ˜žhº“ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîKÛþyJ‚&ÆVæFW"XéþyIþYÞz{jŠ[ÈþûÉ¢®8þ8¶&5Þ8²&5ÒzØž˜	®˜XÞzÊn8.K¸^˜žhºž[Ù>X˜ÞXúþŠx8Xúþ˜žxšžKÙ>8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ'6VÆV7Dö&¦V7EGFW&â#à¢ÆÆ&VÃîjŠ[ÈòÆ–çWBG—SÒ'FW‡B"&–ÖÆ&VÃÒ.YÞz{jŠ[Èò"bÖÖöFVÃÒ&ö&¦V7EGFW&åFW‡B"¦F—6&ÆVCÒ&ö&¦V7EGFW&åVæF–ær#ãÂöÆ&VÃà¢ÆF—b6Æ73Ò'&÷r#à¢ÆÆ&VÃãÆ–çWBG—SÒ&6†V6¶&÷‚"bÖÖöFVÃÒ&ö&¦V7EGFW&ä66R"¦F—6&ÆVCÒ&ö&¦V7EGFW&åVæF–ær#âXË®XˆnZJ~[þXi“ÂöÆ&VÃà¢ÆÆ&VÃãÆ–çWBG—SÒ&6†V6¶&÷‚"bÖÖöFVÃÒ&ö&¦V7EGFW&äW‡FVæB"¦F—6&ÆVCÒ&ö&¦V7EGFW&åVæF–ær#âhšž[^˜žXË£ÂöÆ&VÃà¢ÂöF—cà¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶ö&¦V7EGFW&äW'&÷'ÇÂ‚ö&¦V7EGFW&åfÆ–Cò~jŠ[ÈþiÈZI¢cBKŠ¢UDbÓ‚ZÙ~ˆ¨.ûÈÎK‰Nš¾KùÞhÈ[Ù>X˜Þ[ú¾xZrs¦ö&¦V7EGFW&åVæF–æsò~jÚ>YÊŽŠû¾XùnXéþyIþXËž˜XÞ(
bs¢~K¸^iKžXùŽ˜žXË¢+riÊ®XižXZ^ZÙŽj2r—×ÓÂ÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"ö&¦V7EGFW&åfÆ–GÇÆö&¦V7EGFW&åVæF–ær#î˜žhº“Âö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&VFvTÆVæwF„F–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSîhÈžy»ŽKËÎ‹ëž™[þ˜ž‹ë“ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîyK&ÆVæFW"XéþyIþjùN‹è>˜žKŠÞ‹ëžy¨NK‰nyXÎ™[þ[ªn[›>ikžûÉ¾hÈžhÈ~Zé®jùN‹è>ikž[ÈþK¸^‹ûÞXªXúþŠx‹ëžûÈÎKùÞyYžXø.ˆ>‹ëžY(Îy»Nhê^h»îXùnXènXû.8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç•6–Ö–Æ$VFvTÆVæwF‚#à¢ÆÆ&VÃî‹ëž™[þ[›>ikžZëž[zâÆ–çWBG—SÒ&çVÖ&W""Ö–ãÒ#"ÖƒÒ#"7FWÒ&ç’"&–ÖÆ&VÃÒ.‹ëž™[þ[›>ikžZëž[zâ"bÖÖöFVÂæçVÖ&W#Ò&VFvTÆVæwF…FöÆW&æ6R#ãÂöÆ&VÃà¢ÆÆ&VÃîjùN‹è>ikž[ÈòÇ6VÆV7B&–ÖÆ&VÃÒ.‹ëž™[þjùN‹è2"bÖÖöFVÃÒ&VFvTÆVæwF„6ö×&R#ãÆ÷F–öâfÇVSÒ$UTÂ#îzØžK¨ãÂö÷F–öããÆ÷F–öâfÇVSÒ$u$TDU"#îZI®K¨ãÂö÷F–öããÆ÷F–öâfÇVSÒ$ÄU52#î[	K¨ãÂö÷F–öããÂ÷6VÆV7CãÂöÆ&VÃà¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶VFvTÆVæwF„G&gEfÆ–Cò†VFvTÆVæwF…&VG“ò~XéþyIò&ÆVæFW"[nŠêzé~˜žXË¢+riÊ®XižXZ^ZÙŽj2s¢~XéþZx¾Xø.ˆ>˜žXË®[{.iKžXùŽûÈÎŠû~˜xÞikh™>[ÈYÞKºBr“¢~Šû~‹é>XZRX‹y¨Ni[ZÙrw×ÓÂ÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"VFvTÆVæwF…&VG’#î˜žhºžy»ŽKËÎ‹ë“Âö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&VFvTf6T6÷VçDF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSîhÈžy»Ž˜+¾™Ú.i[˜xþ˜ž‹ë“ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîyK&ÆVæFW"XéþyIþjùN‹è>jøþiÚ‹ëž‹ùîhê^y¨NXéþZx¾™Ú.i[˜xþûÉ¾zØžK¨î8ZJ~K¨îh‰n[þK¨îK»¾KˆXø.ˆ>‹ëžiÚK»ni{n‹ûÞXªXúþŠx‹ëžûÈÎKùÞyYžy»Nhê^h»îXùnXènXû.8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç•6–Ö–Æ$VFvTf6T6÷VçB#à¢ÆÆ&VÃîjùN‹è>ikž[ÈòÇ6VÆV7B&–ÖÆ&VÃÒ.y»Ž˜+¾™Ú.i[jùN‹è2"bÖÖöFVÃÒ&VFvTf6T6÷VçD6ö×&R#ãÆ÷F–öâfÇVSÒ$UTÂ#îzØžK¨ãÂö÷F–öããÆ÷F–öâfÇVSÒ$u$TDU"#îZJ~K¨ãÂö÷F–öããÆ÷F–öâfÇVSÒ$ÄU52#î[þK¨ãÂö÷F–öããÂ÷6VÆV7CãÂöÆ&VÃà¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶VFvTf6T6÷VçDG&gEfÆ–Cò†VFvTf6T6÷VçE&VG“ò~XéþyIò&ÆVæFW"[nŠêzé~˜žXË¢+riÊ®XižXZ^ZÙŽj2s¢~XéþZx¾Xø.ˆ>˜žXË®[{.iKžXùŽûÈÎŠû~˜xÞikh™>[ÈYÞKºBr“¢~Šû~˜žhºžiÈžiXŽjùN‹è>ikž[Èòw×ÓÂ÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"VFvTf6T6÷VçE&VG’#î‹ûÞXªy»ŽKËÎ‹ë“Âö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&VFvTF—&V7F–öäF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSîhÈžy»ŽKËÎikžY	˜ž‹ë“ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîyK&ÆVæFW"XéþyIþjùN‹è>K‰nyXÎYÙj~ZKžŠy.ûÈÎKˆÞXË®Xˆn‹ëžy¨NjÚ>XøÞikžY	ûÉ¾K¸^‹ûÞXªXúþŠx‹ëž8.˜XÉnXúþŠx‹ëžizk9^hùKé¾iÈžiXŽikžY	ûÈÎ[nh¹.{¹ÞiÊÎjÊiú^Šú.8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç•6–Ö–Æ$VFvTF—&V7F–öâ#à¢ÆÆ&VÃîikžY	Šy.[ªnZëž[zâÆ–çWBG—SÒ&çVÖ&W""Ö–ãÒ#"ÖƒÒ#“"7FWÒ&ç’"&–ÖÆ&VÃÒ.ikžY	Šy.[ªnZëž[zâ"bÖÖöFVÂæçVÖ&W#Ò&VFvTF—&V7F–öäFVw&VW2#ãÂöÆ&VÃà¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶VFvTF—&V7F–öäG&gEfÆ–Cò†VFvTF—&V7F–öå&VG“ò~XéþyIò&ÆVæFW"[nŠêzé~˜žXË¢+riÊ®XižXZ^ZÙŽj2s¢~XéþZx¾Xø.ˆ>˜žXË®[{.iKžXùŽûÈÎŠû~˜xÞikh™>[ÈYÞKºBr“¢~Šû~‹é>XZRX‹“[ªny¨Ni[ZÙrw×ÓÂ÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"VFvTF—&V7F–öå&VG’#î˜žhºžy»ŽKËÎ‹ë“Âö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&&VF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSç·¶f6TÖWG&–3ÓÓÒudU%Eô5$T4Rsò~hÈžy»ŽKËÎx+žh©Žyy^iØ>˜xÞ˜žx+’s¦f6TÖWG&–3ÓÓÒtTDtUô$UdTÂsò~hÈžy»ŽKËÎX	.Šy.iØ>˜xÞ˜ž‹ë’s¦f6TÖWG&–3ÓÓÒtTDtUô5$T4Rsò~hÈžy»ŽKËÎh©Žyy^iØ>˜xÞ˜ž‹ë’s¦f6TÖWG&–3ÓÓÒtTDtUôd4UôätÄRsò~hÈžy»ŽKËÎy»Ž˜+¾™Ú.ZKžŠy.˜ž‹ë’s¦f6TÖWG&–3ÓÓÒudU%Eôäõ$ÔÂsò~hÈžy»ŽKËÎk9^{«þikžY	˜žx+’s¦f6TÖWG&–3ÓÓÒudU%Eôd4U2sò~hÈžy»Ž˜+¾™Ú.i[˜xþ˜žx+’s¦f6TÖWG&–3ÓÓÒudU%EôTDtU2sò~hÈžy»Ž‹ùî‹ëži[˜xþ˜žx+’s¢~hÈžy»ŽKËÂr¶ÖWG&–4Æ&VÂ²~˜ž™Ú"w×ÓÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãç·¶f6TÖWG&–3ÓÓÒudU%Eô5$T4Rsò~yK&ÆVæFW"XéþyIþjùN‹è>XéþZx¾šnx+žh©Žyy^[îh
r7&V6U÷fW'NûÈ…ô”åBôdÄôNûÈžûÈÎk*iÈžjÚN[îh
~[.XÛ>hÈ“Xø.KˆîûÉ¾Xú®˜žhºžx+žûÈÎKˆÞŠëî{Úîh‰nX‰¾[»®h©Žyy^ûÈÎxºÎz¸¾K¨î‹ëžh©Žyy^8"s¦f6TÖWG&–3ÓÓÒtTDtUô$UdTÂsò~yK&ÆVæFW"XéþyIþjùN‹è>XéþZx¾‹ëžX	.Šy.iØ>˜xÒ&WfVÅ÷vV–v‡EöVFv^ûÈ„TDtRôdÄôNûÈžûÈÎk*iÈžjÚN[îh
~[.XÛ>hÈ“Xø.KˆîûÉ¾Xú®˜žhºž‹ëžûÈÎKˆÞŠëî{ÚîiØ>˜xÞûÈÎK™þKˆÞhš~ŠÎX	.Šy.8"s¦f6TÖWG&–3ÓÓÒtTDtUô5$T4Rsò~yK&ÆVæFW"XéþyIþjùN‹è>XéþZx¾‹ëžh©Žyy^[îh
r7&V6UöVFv^ûÈ„TDtRôdÄôNûÈžûÈÎk*iÈžjÚN[îh
~[.XÛ>hÈ“Xø.KˆîûÉ¾Xú®˜žhºž‹ëžûÈÎKˆÞŠëî{Úîh‰nX‰¾[»®h©Žyy^8"s¦f6TÖWG&–3ÓÓÒtTDtUôd4UôätÄRsò~yK&ÆVæFW"XéþyIþjùN‹è>˜+¾hê^™Ú.K‰nyXÎizY	ZKžŠy.ûÈÎ™ˆŽXÎK‹®[Ê~[ªnûÈŽKˆÞiŠþŠy.[ªn{ÊžiKîXÎûÈž8.Š;Ž‹ëžXø®‹ëžyXÎ‹ëžKˆÞXø.KˆîXËž˜XÞûÉ¾Kˆž™Ú.Kº^Kˆ®hÈžXéþyIó“+Y¹î˜ZHNynûÈÎXéþXø.ˆ>‹ëžXø®XènXû.KùÞyYž8"s¦f6TÖWG&–3ÓÓÒudU%Eôäõ$ÔÂsò~yK&ÆVæFW"XéþyIþjùN‹è>XéþZx´$ÖW6Žšnx+žy¨NK‰nyXÎiÈžY	k9^{«þûÉ¾iziXŽ˜XÉnk9^{«þh¹.{¹Þiú^Šú.ûÈÎKˆÞh¨®XøÞY	k9^{«þŠxnKÙÎYÎY	8"s¦f6TÖWG&–3ÓÓÒudU%Eôd4U2sò~yK&ÆVæFW"XéþyIþjùN‹è>Xø.ˆ>šnx+ž‹ùîhê^y¨NXéþZx¾™Ú.i[˜xþûÉ¾K¸^‹ûÞXªXËž˜XÞXúþŠxšnx+žûÈÎKùÞyYžy»Nhê^h»îXùnXènXû.8"s¦f6TÖWG&–3ÓÓÒudU%EôTDtU2sò~yK&ÆVæFW"XéþyIþjùN‹è>Xø.ˆ>šnx+ž‹ùîhê^y¨NXéþZx¾‹ëži[˜xþûÉ¾K¸^‹ûÞXªXËž˜XÞXúþŠxšnx+žûÈÎKùÞyYžy»Nhê^h»îXùnXènXû.8"s¦f6TÖWG&–3ÓÓÒu4”DU2sò~yK&ÆVæFW"XéþyIþjùN‹è>[Ù>X˜ÞXø.ˆ>™Ú.y¨NXéþZx¾ZI®‹ëž[Ú.‹ëži[ûÈÎK¸^‹ûÞXªXËž˜XÞXúþŠx™Ú.ûÈÎKùÞyYžy»Nhê^h»îXùnXènXû.8"s¦f6TÖWG&–3ÓÓÒt4õÄä"sò~yK&ÆVæFW"XéþyIþjùN‹è>K‰nyXÎ[›>™Ú.{;¾i[ûÉ¾YÎk9^{«þˆÎKˆÞYÎKØÞ{Úîy¨N™Ú.KˆÞKˆZé®XËž˜XÞ8.XÙ^KˆXéþyIþ™ˆŽXÎYÎi{n™™X‹nY¹¾{»N[›>™Ú.‹yÞzk¾8[›>™Ú.Xþz{¾Y(ÎZKžŠy.ûÈŽ™ˆŽXÂ9rƒ+ûÈžûÈÎK¸^‹ûÞXªXËž˜XÞXúþŠx™Ú.8"s¦f6TÖWG&–3ÓÓÒtäõ$ÔÂsò~yK&ÆVæFW"XéþyIþhÈžK‰nyXÎk9^{«þZKžŠy.Šêzé~ûÈÎiÈžY	k9^{«þKˆîXøÞY	k9^{«þKˆÞYÎûÉ¾K¸^‹ûÞXªXËž˜XÞXúþŠx™Ú.ûÈÎ˜XÉnXúþŠx™Ú.[nh¹.{¹Þiú^Šú.8"s¢~yK&ÆVæFW"XéþyIþŠêzé~XéþZx¾™Ú.y¨NK‰nyXÂr¶ÖWG&–4Æ&VÂ²~ûÈÎK¸^‹ûÞXªXËž˜XÞXúþŠx™Ú.[›nKùÞyYžy»Nhê^h»îXùnXènXû.8"w×ÓÇFV×ÆFRbÖ–cÒ"6÷VçDÖWG&–2#îZëž[zîXÙ^KØÞK‹¢·¶ÖWG&–5Væ—G×Þ8#Â÷FV×ÆFSãÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç•6–Ö–Æ$&V#à¢ÆÆ&VÂbÖ–cÒ"6÷VçDÖWG&–2#î{¹ÞZûžZëž[zâÆ–çWBG—SÒ&çVÖ&W""Ö–ãÒ#"¦ÖƒÒ&æwVÆ$ÖWG&–3óƒ£"7FWÒ&ç’"¦&–ÖÆ&VÃÒ&ÖWG&–4Æ&VÂ²~Zëž[zâr"bÖÖöFVÂæçVÖ&W#Ò&&VF‡&W6†öÆB#ãÂöÆ&VÃà¢ÆÆ&VÂbÖ–cÒ"æwVÆ$ÖWG&–2bb²t4õÄä"rÂtTDtUôd4UôätÄRuÒæ–æ6ÇVFW2†f6TÖWG&–2’#îjùN‹è>ikž[ÈòÇ6VÆV7B¦&–ÖÆ&VÃÒ&ÖWG&–4Æ&VÂ²~jùN‹è2r"bÖÖöFVÃÒ&&V6ö×&R#ãÆ÷F–öâfÇVSÒ$UTÂ#îzØžK¨ãÂö÷F–öããÆ÷F–öâfÇVSÒ$u$TDU"#îZI®K¨ãÂö÷F–öããÆ÷F–öâfÇVSÒ$ÄU52#î[	K¨ãÂö÷F–öããÂ÷6VÆV7CãÂöÆ&VÃà¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶&VG&gEfÆ–Cò†&V&VG“ò~XéþyIò&ÆVæFW"[nŠêzé~˜žXË¢+riÊ®XižXZ^ZÙŽj2s¢~XéþZx¾Xø.ˆ>˜žXË®[{.iKžXùŽûÈÎŠû~˜xÞikh™>[ÈYÞKºBr“¢†6÷VçDÖWG&–3ò~Šû~˜žhºžiÈžiXŽjùN‹è>ikž[Èòs¦æwVÆ$ÖWG&–3ò~Šû~‹é>XZRX‹ƒ[ªny¨Ni[ZÙrs¢~Šû~‹é>XZRX‹y¨Ni[ZÙrr—×ÓÂ÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"&V&VG’#ç·µ²tTDtUô5$T4RrÂtTDtUô$UdTÂrÂtTDtUôd4UôätÄRuÒæ–æ6ÇVFW2†f6TÖWG&–2“ò~˜žhºžy»ŽKËÎ‹ë’s¥²udU%EôTDtU2rÂudU%Eôd4U2rÂudU%Eôäõ$ÔÂrÂudU%Eô5$T4RuÒæ–æ6ÇVFW2†f6TÖWG&–2“ò~˜žhºžy»ŽKËÎx+’s¢~˜žhºžy»ŽKËÎ™Ú"w×ÓÂö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&'•6–FW4F–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSîhÈž‹ëži[˜ž™Ú#ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîyK&ÆVæFW"XéþyIþhÈžXéþZx¾™Ú.y¨N‹ëži[jùN‹è>ûÈÎjžhÚî[Ù>X˜Þx+ž8‹ëžh‰n™Ú.˜žhºžjŠ[Èþ‹ùNY¹îyÉþZéî˜žXË®8.KˆÞKÉ®KÛþyJŽi‹îzK®yJŽKˆžŠy.™Ú.ûÈÎK™þKˆÞ˜ž™©‰xþy¨N™Ú.8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç”'•6–FW2#à¢ÆF—b6Æ73Ò'&÷r#à¢Ç6VÆV7B&–ÖÆ&VÃÒ.‹ëži[jùN‹è2"bÖÖöFVÃÒ'6–FT6ö×&R#ãÆ÷F–öâfÇVSÒ$ÄU52#î[	K¨ãÂö÷F–öããÆ÷F–öâfÇVSÒ$UTÂ#îzØžK¨ãÂö÷F–öããÆ÷F–öâfÇVSÒ$u$TDU"#îZI®K¨ãÂö÷F–öããÆ÷F–öâfÇVSÒ$äõDUTÂ#îKˆÞzØžK¨ãÂö÷F–öããÂ÷6VÆV7Cà¢Æ–çWBG—SÒ&çVÖ&W""Ö–ãÒ#2"ÖƒÒ##CsCƒ3cCr"7FWÒ#"&–ÖÆ&VÃÒ.jøþ™Ú.‹ëži["bÖÖöFVÂæçVÖ&W#Ò'6–FT6÷VçB#à¢ÂöF—cà¢ÆÆ&VÃãÆ–çWBG—SÒ&6†V6¶&÷‚"bÖÖöFVÃÒ'6–FTW‡FVæB#î‹ûÞXªX‹[Ù>X˜Þ˜žXË£ÂöÆ&VÃà¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç··6–FTG&gEfÆ–Cò‡6–FU&VG“ò~XéþyIò&ÆVæFW"[nŠêzé~˜žXË¢+riÊ®XižXZ^ZÙŽj2s¢~XéþZx¾˜žXË®[{.iKžXùŽûÈÎŠû~˜xÞikh™>[ÈYÞKºBr“¢~Šû~‹é>XZR2ˆ{2#CsCƒ3cCry¨Ni[Ni[‹ëži[w×ÓÂ÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"6–FU&VG’#î˜žhºžXËž˜XÞ™Ú#Âö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&æ÷&ÖÇ4F–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSç·¶æ÷&ÖÇ4G&gCòæfÆ—ò~{û¾‹ÚÎh˜˜ž™Ú.k9^{«òs¢~˜xÞzé~h˜˜žZ;>ZInKê~k9^{«ò+r6†–gB´âw×ÓÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãç·¶æ÷&ÖÇ4G&gCòæfÆ—ò~XøÞ‹ÚÎh˜˜ž™Ú.y¨Nšnx+ž{¹^[¨þûÈÎ[ÈiKî™Ú.K™þXúþi8ÞKÙÎ8.iÊ®˜ž™Ú.KˆÞiKž8"s¢~K¸^KúîjÚ>h˜˜žy¨NZèÎi[N™zÞYŽZ;>ûÈÎX[nK¹niÊ®˜ž™Ú.KˆÞiKž8.[ÈiKî™Ú.h‰n˜:ŽXˆnZ;>˜žhºžKˆÞhš~ŠÎ8"w×ÓÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç•&V6Æ4æ÷&ÖÇ2#à¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶æ÷&ÖÇ57FvW×ÓÂ÷à¢ÇbÖ–cÒ&æ÷&ÖÇ5&W7VÇB#ç·¶æ÷&ÖÇ4G&gCòæfÆ—òrs¢~h˜˜’r¶æ÷&ÖÇ5&W7VÇBç6†VÆÇ2²rKŠ®Z;>KÙ>8w××·¶æ÷&ÖÇ5&W7VÇBç6VÆV7FVG×ÒKŠ®™Ú.ûÈÎ{û¾‹ÚÂ·¶æ÷&ÖÇ5&W7VÇBæ6†ævVBæÆVæwF‡×ÒKŠ®™Ú.8#Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"æ÷&ÖÇ5&W7VÇGÇÂæ÷&ÖÇ5&×2#ç·¶æ÷&ÖÇ4G&gCòæfÆ—ò~[©NyJŽ{û¾‹ÚÂs¢~[©NyJŽZInKê~k9^{«òw×ÓÂö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ'6–ævÆUW6W$F–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSîŠz>™šN˜žKŠÞZûž‹y¨N{ÙjÎX[Kª³ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîXú®{¹’··6–ævÆUW6W$G&gCòæö&¦V7G×ÒZHÞX‹nKˆK»Þ{ÙjÎ8.Zûž‹KˆÞz{¾XªŽûÈÎX[nK¹nZûž‹{º~{ºÞKÛþyJŽXéþ{ÙjÎ8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&6öÖÖ—E6–ævÆUW6W$ÖW6‚#à¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç··6–ævÆUW6W%7FvW×ÓÂ÷à¢ÇFV×ÆFRbÖ–cÒ'6–ævÆUW6W%&W7VÇB#à¢Çî[Ù>X˜Ò··6–ævÆUW6W%&W7VÇBçW6W'7×ÒKŠ®Zûž‹X[Kª¾8Ç··6–ævÆUW6W%&W7VÇBæFFæÖW×Þ8Þ8#Â÷à¢ÇîzîŠêNYîûÈÎ˜žKŠÞZûž‹XúþXÙ^xºÎ{Én‹éûÉ¾Xéþ{ÙjÎKùÞyY’··6–ævÆUW6W%&W7VÇBçW6W'2Ó×ÒKŠ®KÛþyJŽˆ^8#Â÷à¢Â÷FV×ÆFSà¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"6–ævÆUW6W%&W7VÇGÇÂ6–ævÆUW6W%&×2#îŠz>™šNX[Kª³Âö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&÷&–v–äF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSç·¶÷&–v–äG&gCòæ¶–æCÓÓÒwföÇVÖRsò~Xéþx+žX‹‹JŽ[ø>ûÈŽKÙ>zzþûÈ’s¦÷&–v–äG&gCòæ¶–æCÓÓÒw7W&f6Rsò~Xéþx+žX‹‹JŽ[ø>ûÈŽŠŽ™Ú.ûÈ’s¦÷&–v–äG&gCòæ¶–æCÓÓÒvvVöÖWG'’Ö÷&–v–âsò~XzKÙ^KÙ>X‹Xéþx+’s¦÷&–v–äG&gCòæ¶–æCÓÓÒvvVöÖWG'’sò~Xéþx+žX‹XzKÙ^KÙ2s¢~Xéþx+žX‹4Bk‹Žjrw×ÓÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãç·¶÷&–v–äG&gCòæö&¦V7G×ÞûÉ§·¶÷&–v–äG&gCòæ¶–æCÓÓÒwföÇVÖRsò~K¸^iJþhÈXÙ^KŠ®ZInY	Kˆˆ{N8™Ùî™»nKÙ>zzþy¨NX{Ž[™zÞZ;>ûÈŽKˆÞiJþhÈ[ÈiKî8X{žZ;>8ZI®Z;>ûÈž8.hÈžXéþyIþKÙ>zzþ‹JŽ[ø>z{¾XªŽZûž‹Xéþx+žûÈÎK‰nyXÎXzKÙ^KØÞ{ÚîXø¢4Bk‹Žj~KˆÞXùŽ8"s¦÷&–v–äG&gCòæ¶–æCÓÓÒw7W&f6Rsò~hÈžXéþZx¾{ÙjÎ[˜:ŽŠŽ™Ú.zzþXªiØ>Šêzé~XéþyIþ˜xÞ[ø>ûÈÎXú®z{¾XªŽZûž‹Xéþx+žûÉ¾K‰nyXÎXzKÙ^KØÞ{Úî84Bk‹Žj~KˆÞXùŽ8"s¦÷&–v–äG&gCòæ¶–æCÓÓÒvvVöÖWG'’Ö÷&–v–âsò~Xú®[›>z{¾{ÙjÎKÛþX[nXzKÙ^KŠÞ[ø>[Ù.X‹Zûž‹Xéþx+ž8.Zûž‹Xéþx+žXø®XùŽhÚ.KˆÞXùŽûÈÎ{ÙjÎy¨NK‰nyXÎKØÞ{ÚîKÉ®iKžXùŽ8"s¢~Xú®z{¾XªŽZûž‹Xéþx+žûÈÎ{ÙjÎYÊŽK‰nyXÎKŠÞy¨NKØÞ{ÚîY(Â4Bk‹Žj~KˆÞXùŽ8"w×ÓÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&6öÖÖ—D÷&–v–åFô7W'6÷"#à¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶÷&–v–å7FvW×ÓÂ÷à¢ÇFV×ÆFRbÖ–cÒ&÷&–v–å&W7VÇB#à¢Çî[Ù>X˜ÞK‰nyXÎXéþx+žûÉ§··G&ç6f÷&ÕG&—ÆWB†÷&–v–å&W7VÇBæöÆD÷&–v–â—×ÓÂ÷à¢ÇbÖ–cÒ&÷&–v–äG&gCòæ¶–æCÓÓÒvvVöÖWG'’Ö÷&–v–âr#îXzKÙ^KÙ>K‰nyXÎKØÞz{¾ûÈŽXéþyIþ{¹>iéÎûÈžûÉ§··G&ç6f÷&ÕG&—ÆWB†÷&–v–å&W7VÇBçv÷&ÆE6†–gB—×ÓÂ÷à¢ÇbÖVÇ6Sîyºîj~K‰nyXÎXéþx+žûÉ§··G&ç6f÷&ÕG&—ÆWB†÷&–v–å&W7VÇBæ÷&–v–â—×ÓÂ÷à¢ÇbÖ–cÒ&÷&–v–äG&gCòæ¶–æCÓÓÒwföÇVÖRr#îXéþyIþiÈžzÊnXû~[˜:ŽKÙ>zzþûÉ§·´çVÖ&W"†÷&–v–å&W7VÇBæÆö6ÅföÇVÖRçFõ&V6—6–öâƒr’—×ÓÂ÷à¢ÇbÖ–cÒ&÷&–v–äG&gCòæ¶–æBÓÒv7W'6÷"r#îXéþyIþXzKÙ^KŠÞ[ø>ûÉ§·¶÷&–v–å&W7VÇBæ6VçFW#ÓÓÒudôÅTÔRsò~KÙ>zzþ‹JŽ[ø>ûÈ…föÇVÖ^ûÈ’s¦÷&–v–å&W7VÇBæ6VçFW#ÓÓÒu5U$d4Rsò~ŠŽ™Ú.zzþ˜xÞ[ø>ûÈ…7W&f6^ûÈ’s¦÷&–v–å&W7VÇBæ6VçFW#ÓÓÒt$õTäE2sò~XÈ^Y»Ny¹.KŠÞ[ø>ûÈ„&÷VæG>ûÈ’s¢~KŠÞx+žûÈ„ÖVF–îûÈ’w×ÓÂ÷à¢Â÷FV×ÆFSà¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"÷&–v–å&W7VÇGÇÂ÷&–v–å&×2#ç·¶÷&–v–äG&gCòæ¶–æCÓÓÒvvVöÖWG'’Ö÷&–v–âsò~z{¾XªŽXzKÙ^KÙ2s¢~Šëî{ÚîXéþx+’w×ÓÂö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&Ç•G&ç6f÷&ÔF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSî[©NyJŽZûž‹XùŽhÚ"+r7G&Â´ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãç·¶Ç•G&ç6f÷&ÔG&gCòæö&¦V7G×ÞûÉ®[nXùŽhÚ.XižXZ^{ÙjÎi[hÚîûÈÎK‰nyXÎz›®™{NKŠÞy¨NXzKÙ^KØÞ{ÚîKˆÞXùŽ8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&6öÖÖ—DÇ•G&ç6f÷&Ò#à¢ÆÆ&VÃî[©NyJŽˆÈ>Y»@¢Ç6VÆV7BbÖÖöFVÃÒ&Ç•G&ç6f÷&Ô¶–æB"&–ÖÆ&VÃÒ.[©NyJŽXùŽhÚ.ˆÈ>Y»B#à¢Æ÷F–öâfÇVSÒ%$õDD”ôåõ44ÄR#îix¾‹ÚÎY(Î{ÊžiKãÂö÷F–öãà¢Æ÷F–öâfÇVSÒ%$õDD”ôâ#îK¸^ix¾‹ÚÃÂö÷F–öãà¢Æ÷F–öâfÇVSÒ%44ÄR#îK¸^{ÊžiKãÂö÷F–öãà¢Â÷6VÆV7Cà¢ÂöÆ&VÃà¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶Ç•G&ç6f÷&Õ7FvW×ÓÂ÷à¢ÇFV×ÆFRbÖ–cÒ&Ç•G&ç6f÷&Õ&W7VÇB#à¢Çîix¾‹ÚÎûÈŽ[ªnûÈžûÉ§··G&ç6f÷&ÕG&—ÆWB†Ç•G&ç6f÷&Õ&W7VÇBæöÆE&÷FF–öâ—×Ò(i"··G&ç6f÷&ÕG&—ÆWB†Ç•G&ç6f÷&Õ&W7VÇBç&÷FF–öâ—×ÓÂ÷à¢Çî{ÊžiKîûÉ§··G&ç6f÷&ÕG&—ÆWB†Ç•G&ç6f÷&Õ&W7VÇBæöÆE66ÆR—×Ò(i"··G&ç6f÷&ÕG&—ÆWB†Ç•G&ç6f÷&Õ&W7VÇBç66ÆR—×ÓÂ÷à¢Â÷FV×ÆFSà¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"Ç•G&ç6f÷&Õ&W7VÇGÇÂÇ•G&ç6f÷&Õ&×2#î[©NyJŽXùŽhÚ#Âö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&GWÆ–6FTVÆVÖVçG4F–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSîZHÞX‹n{ÙjÎ˜žXË¢+r6†–gB´CÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîYÊŽYÎKˆ{ÙjÎKŠÞZHÞX‹nh˜˜žx+ž8‹ëžh‰n™Ú.ûÈÎKˆÞKˆîXéþXzKÙ^xH®hê^8.™Ù.ˆ›.iŠþXšþiÊÎKØÞ{Úî8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç”GWÆ–6FTVÆVÖVçG2#à¢ÆF—b6Æ73Ò&GWÆ–6FRÖöfg6WG2#à¢ÆÆ&VÂbÖf÷#Ò"††—2Æ’’–â²u‚rÂu’rÂu¢uÒ"¦¶W“Ò&†—2#ç·¶†—7×Ð¢Æ–çWBG—SÒ&çVÖ&W""¦&–ÖÆ&VÃÒ"~˜žXË®K‰nyXÎXþz{²r¶†—2"bÖÖöFVÂæçVÖ&W#Ò&VÆVÖVçDöfg6WG5¶•Ò"7FWÒ&ç’"Ö–ãÒ"Ó"ÖƒÒ#"óà¢ÂöÆ&VÃà¢ÂöF—cà¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶VÆVÖVçDGWÆ–6FU7FGW7×ÓÂ÷à¢ÇbÖ–cÒ&VÆVÖVçDGWÆ–6FU&W7VÇB#ç·¶VÆVÖVçDGWÆ–6FU&W7VÇBæ&Vf÷&Ræ¦ö–â‚~ûÈòr—×Ò(i"·¶VÆVÖVçDGWÆ–6FU&W7VÇBæ6÷VçBæ¦ö–â‚~ûÈòr—×ÞûÈŽx+žûÈþ‹ëžûÈþ™Ú.ûÈ“Â÷à¢ÇbÖ–cÒ&VÆVÖVçDGWÆ–6FU&W7VÇBbfVÆVÖVçDöfg6WG2æWfW'’‡ƒÓçƒÓÓÓ’#î™»nXþz{¾ûÉ®XšþiÊÎKˆîXéþXzKÙ^˜xÞXúûÈÎKØnKˆÞKÉ®xH®hê^8#Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"VÆVÖVçDGWÆ–6FU&W7VÇB#î[©NyJŽ˜žXË®ZHÞX‹cÂö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&GWÆ–6FTF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ#à¢ÄF–ÆöuF—FÆSç·¶GWÆ–6FTÆ–æ¶VCò~X‰¾[»®X[Kª¾{ÙjÎXšþiÊÂ+rÇB´Bs¢~xºÎz¸¾ZHÞX‹nZûž‹+r6†–gB´Bw×ÓÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãç·¶GWÆ–6FTÆ–æ¶VCò~™Ù.ˆ›.iŠþXšþiÊÎKØÞ{Úî8.XéþZûž‹Y(ÎXšþiÊÎX[yJŽYÎKˆ{ÙjÎûÉ¾{Ùš^™HZé®KŠNˆ^y¨NXzKÙ^{Én‹éûÈÎKØnXúþKº^XÙ^xºÎKúîiKžZûž‹XùŽhÚ.8"s¢~KùÞyYžXéþZûž‹8.™Ù.ˆ›.iŠþXšþiÊÎy¨Nš(NŠxŽKØÞ{ÚîûÉ¾zîŠêNYîKŠNK»ny¨N{ÙjÎXúþXˆnXŠ¾{Én‹é8"w×ÓÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç”GWÆ–6FR#à¢ÆÆ&VÃîXšþiÊÎYÞz{Æ–çWBbÖÖöFVÃÒ&GWÆ–6FTæÖR"&–ÖÆ&VÃÒ.XšþiÊÎYÞz{"Æ6V†öÆFW#Ò.yYžz›®ˆz®XªŽ{ÉnXûr"Ö†ÆVæwFƒÒ#c2"óãÂöÆ&VÃà¢ÆF—b6Æ73Ò&GWÆ–6FRÖöfg6WG2#à¢ÆÆ&VÂbÖf÷#Ò"††—2Æ’’–â²u‚rÂu’rÂu¢uÒ"¦¶W“Ò&†—2#ç·¶†—7×Ð¢Æ–çWBG—SÒ&çVÖ&W""¦&–ÖÆ&VÃÒ"~K‰nyXÎXþz{²r¶†—2"bÖÖöFVÂæçVÖ&W#Ò&GWÆ–6FTöfg6WG5¶•Ò"7FWÒ&ç’"Ö–ãÒ"Ó"ÖƒÒ#"óà¢ÂöÆ&VÃà¢ÂöF—cà¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶GWÆ–6FU7FvW×ÓÂ÷à¢ÇbÖ–cÒ&GWÆ–6FU&W7VÇB#ç·¶GWÆ–6FU&W7VÇBææÖW×Ò+r·¶GWÆ–6FU&W7VÇBæ6÷VçBæ¦ö–â‚~ûÈòr—×ÞûÈŽx+žûÈþ‹ëžûÈþ™Ú.ûÈ“Â÷à¢ÇbÖ–cÒ&GWÆ–6FU&W7VÇBbfGWÆ–6FU&W7VÇBæöfg6WBæWfW'’‡ƒÓçƒÓÓÓ’#î™»nXþz{¾ûÉ®XšþiÊÎKÉ®KˆîXéþZûž‹˜xÞXú8#Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"GWÆ–6FU&W7VÇGÇÂGWÆ–6FU&×2#ç·¶GWÆ–6FTÆ–æ¶VCò~[©NyJŽX[Kª¾ZHÞX‹bs¢~[©NyJŽxºÎz¸¾ZHÞX‹bw×ÓÂö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&¦ö–äF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ#à¢ÄF–ÆöuF—FÆSîYŽ[›nK‹®kK¾XªŽZûž‹+r7G&Â´£ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîKùÞyYžkK¾XªŽZûž‹·¶¦ö–äG&gCòæö&¦V7G×Òy¨NXéþx+žKˆîXùŽhÚ.8.h¨¢·¶¦ö–äG&gCòç6÷W&6W×Òy¨N{ÙjÎXéþKØÞ[›nXZ^YîûÈÎz{¾™šNiÚ^k©Zûž‹iÊÎ‹ª¾ûÉ¾KˆÞKÉ®xH®hê^šnx+ž8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç”¦ö–â#à¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶¦ö–å7FvW×ÓÂ÷à¢ÇbÖ–cÒ&¦ö–å&W7VÇB#îkK¾XªŽZûž‹·¶¦ö–å&W7VÇBçF&vWD6÷VçBæ¦ö–â‚~ûÈòr—×ÒûÈ²iÚ^k©·¶¦ö–å&W7VÇBç6÷W&6T6÷VçBæ¦ö–â‚~ûÈòr—×Ò(i"·¶¦ö–å&W7VÇBçF÷FÂæ¦ö–â‚~ûÈòr—×ÞûÈŽx+žûÈþ‹ëžûÈþ™Ú.ûÈ“Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"¦ö–äÖF6†–æwÇÂ¦ö–å&W7VÇB#î[©NyJŽZûž‹YŽ[›cÂö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ'6W&FTF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ#à¢ÄF–ÆöuF—FÆSîXˆnzk¾h˜˜ž˜:ŽK»b+rÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîh¨®ZèÎi[Ny¨Ny»Ž‹ùî˜:ŽK»nXùŽh‰xºÎz¸²&ÆVæFW"Zûž‹ûÈÎKˆÞiKžXùŽZè>h˜YÊŽy¨NKØÞ{ÚîûÉ¾KˆÞYÎZûž‹™{NKˆÞXhÞX[yJŽ{ÙjÎ8.šinx˜ŽKˆÞiJþhÈXˆ~[ÈK¸Þy»Ž‹ùîy¨N‹ëž8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç•6W&FR#à¢ÆÆ&VÃîikZûž‹YÞz{Æ–çWBbÖÖöFVÃÒ'6W&FTæÖR"&–ÖÆ&VÃÒ.ikZûž‹YÞz{"Æ6V†öÆFW#Ò.yYžz›®yK&ÆVæFW"YÞYÒ"Ö†ÆVæwFƒÒ#c2"óãÂöÆ&VÃà¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç··6W&FU7FvW×ÓÂ÷à¢ÇbÖ–cÒ'6W&FU&W7VÇB#îXéþZûž‹KùÞyY’··6W&FU&W7VÇBç&VÖ–æ–æræ¦ö–â‚~ûÈòr—×ÞûÉ¾ikZûž‹··6W&FU&W7VÇBç6W&FVBæ¦ö–â‚~ûÈòr—×ÞûÈŽx+žûÈþ‹ëžûÈþ™Ú.ûÈ“Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"6W&FTÖF6†–æwÇÂ6W&FU&W7VÇB#î[©NyJŽXˆnzk³Âö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ'6Æ–FUfW'FW„÷Vâ#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ#à¢ÄF–ÆöuF—FÆSîšnx+žk¹z{²+r6†–gBµcÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîXú®z{¾XªŽh˜˜žx+žûÈÎk+þKˆiÚ[{.iÈžy»Ž˜+¾‹ëž8#ãRiŠþXéþ‹ëžKŠÞx+žûÉ¾™Ù.ˆ›.x+žKº>ŠŽhùKªNYîy¨NKØÞ{Úî8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç•6Æ–FUfW'FW‚#à¢ÇãÆÆ&VÃîk+þ‹ëžiÉÞY	¢Ç6VÆV7BbÖÖöFVÃÒ'6Æ–FUfW'FW…F—"&–ÖÆ&VÃÒ.k¹z{¾y»Ž˜+¾x+’#à¢Æ÷F–öâbÖf÷#Ò&–B–â6Æ–FUfW'FW…&–Ç2"¦¶W“Ò&–B"§fÇVSÒ&–B#îšnx+’·¶–B³×ÞûÈ‡·¶ÖW6‚çfW'F–6W5¶–EÒæÖ‡cÓäçVÖ&W"‡bçFôf—†VBƒ2’’’æ¦ö–â‚rÂr—×ÞûÈ“Âö÷F–öãà¢Â÷6VÆV7Cà¢ÂöÆ&VÃãÂ÷à¢ÇãÆÆ&VÃîjùNKè²Æ–çWBbÖÖöFVÃÒ'6Æ–FUfW'FW…&F–ò"&–ÖÆ&VÃÒ.k¹z{¾jùNKè²"G—SÒ&çVÖ&W""Ö–ãÒ"ã"ÖƒÒ"ã“’"7FWÒ&ç’"&WV—&VBóãÂöÆ&VÃãÂ÷à¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç··6Æ–FUfW'FW…7FvW×ÓÂ÷à¢ÇbÖ–cÒ'6Æ–FUfW'FW…&W7VÇB#îx+žûÈþ‹ëžûÈþ™Ú.K¸ÞiŠò··6Æ–FUfW'FW…&W7VÇBæ6÷VçBæ¦ö–â‚~ûÈòr—×ÓÂ÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"6Æ–FUfW'FW„ÖF6†–æwÇÂ6Æ–FUfW'FW…fÆ–GÇÂ6Æ–FUfW'FW…&W7VÇB#î[©NyJŽk¹z{³Âö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ'f–Wu6fT÷Vâ#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ#à¢ÄF–ÆöuF—FÆSîKùÞZÙŽ[Ù>X˜ÞŠxnŠy.X‹&ÆVæFW#ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîXú®i»Nik··f–Wu6fTG&gCòçv÷&·76W×Òy¨B4BŠxnXú>ûÈÎKˆÞz{¾XªŽYË®išþy»ŽiË®h‰nK»¾KÙ^Zûž‹8#ÂôF–ÆötFW67&—F–öãà¢Çîh©^[ÛûÉ§··f–Wu6fTG&gCòç&ö¦V7F–öãÓÓÒtõ%D„òsò~jÚ>KªBs¢~˜þŠxbw×Ò+rxJn‹yÒ··f–Wu6fTG&gCòæÆVç7×ÓÂ÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ&'WGFöâ"¦F—6&ÆVCÒ"6å6fUf–Wr"6Æ–6³Ò&Ç•f–Wu6fR#îKùÞZÙŽŠxnŠy#Âö'WGFöãà¢ÂöF—cà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&÷6V&6„÷Vâ#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â÷6V&6‚×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ÷6V&6‚ ¢÷VâÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶÷6V&6„–çWCòæfö7W2‚—Ò ¢6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶–b‚W†V7WF–æu6V&6‚–†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ—Ò#à¢ÄF–ÆöuF—FÆSîˆùÎXÙ^i	Î{J"Æ¶&Cäc3Âö¶&CãÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîXú®i‹îzK®[Ù>X˜ÞjŠ[ÈþXúþyJŽy¨NšžûÈÎiJþhÈKŠÞˆ»ih~i	Î{J.8#ÂôF–ÆötFW67&—F–öãà¢Æ–çWB&VcÒ&÷6V&6„–çWB"bÖÖöFVÃÒ&÷6V&6…VW'’"&–ÖÆ&VÃÒ.i	Î{J.[»®jŠYÞKºB"Æ6V†öÆFW#Ò.Kè¾Zh.ûÉ®xêþXˆ~8&WfVÎ8[ˆ>[	B ¢&öÆSÒ&6öÖ&ö&÷‚"&–ÖW‡æFVCÒ'G'VR"&–Ö6öçG&öÇ3Ò&÷×6V&6‚Ö÷F–öç2"¦&–Ö7F—fVFW66VæFçCÒ&7F—fT÷òv÷2Òr¶7F—fT÷æ–C§VæFVf–æVB ¢¶W–F÷vãÒ'6V&6„ÖVçT¶W—2"óà¢ÇVÂ–CÒ&÷×6V&6‚Ö÷F–öç2"&öÆSÒ&Æ—7F&÷‚"&–ÖÆ&VÃÒ.YÞKºNi	Î{J.{¹>iéÂ#à¢ÆÆ’bÖf÷#Ò"‡&÷rÆ’’–â÷6V&6…&W7VÇG2"¦–CÒ"v÷2Òr·&÷ræ–B"¦¶W“Ò'&÷ræ–B"&öÆSÒ&÷F–öâ ¢¦&–×6VÆV7FVCÒ&÷6V&6„–æFWƒÓÓÖ’"§F—FÆSÒ'&÷ræ†VÇÇÇVæFVf–æVB"¦&–ÖFW67&—F–öãÒ'&÷ræ†VÇÇÇVæFVf–æVB"Ö÷W6VVçFW#Ò&÷6V&6„–æFWƒÖ’"Ö÷W6VF÷vâç&WfVçB6Æ–6³Ò&ÆVæ6„÷W&F÷"‡&÷ræ–B’#à¢Ç7ããÆ#ç··&÷ræÆ&VÇ×ÓÂö#ãÇ6ÖÆÃç··&÷rçF‡×ÓÂ÷6ÖÆÃãÂ÷7ããÆ¶&BbÖ–cÒ'&÷rç6†÷'F7WB#ç··&÷rç6†÷'F7WG×ÓÂö¶&Cà¢ÂöÆ“à¢Â÷VÃà¢ÇbÖ–cÒ"÷6V&6…&W7VÇG2æÆVæwF‚"&öÆSÒ'7FGW2#îk*iÈžXúþyJŽYÞKºCÂ÷à¢Ç6Æ73Ò&†–çB#î(i(i2˜žhº’+rVçFW"h™>[È+rW62XùnkhƒÂ÷à¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&&¶TÖ—'&÷$F–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSî[©NyJŽ™YÎX8þˆ{>Xéþ{ÙjÃÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîzîŠêNh˜Þh¨¢&ÆVæFW"™YÎX8þXzKÙ^XižXZ^Xéþ{ÙjÎûÈÎ[›nz{¾™šNjÚN™YÎX8þKúîiKžYšŽ8#ÂôF–ÆötFW67&—F–öãà¢ÇbÖ–cÒ&&¶TÖ—'&÷$G&gB#îyºîj~ûÉ§·¶&¶TÖ—'&÷$G&gBæö&¦V7G×Ò+rKúîiKžYšŽûÉ§·¶&¶TÖ—'&÷$G&gBæ&¶RæÖöF–f–W'×ÓÂ÷à¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç”&¶TÖ—'&÷"#à¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶&¶TÖ—'&÷%7FvW×ÓÂ÷à¢ÇFV×ÆFRbÖ–cÒ&&¶TÖ—'&÷%&W7VÇB#à¢ÇîXéþ{ÙjÂx+žûÈþ‹ëžûÈþ™Ú.ûÉ§·¶&¶TÖ—'&÷%&W7VÇBæ&Vf÷&Ræ¦ö–â‚~ûÈòr—×Ò(i"·¶&¶TÖ—'&÷%&W7VÇBægFW"æ¦ö–â‚~ûÈòr—×ÓÂ÷à¢Çî™YÎX8þ‹ÛB·¶Ö—'&÷$&¶T†W7×Ò+rxH®{ÉÒ·¶&¶TÖ—'&÷%&W7VÇBç6WGF–æw2æÖW&vSò~[ÈY
òs¢~X[>™zÒw×Ò+rŠ8Xš¢·¶&¶TÖ—'&÷%&W7VÇBç6WGF–æw2æ6Æ—–æsò~[ÈY
òs¢~X[>™zÒw×ÓÂ÷à¢ÇîKØÞK¨î[˜:Ž™YÎX8þ[›>™Ú.ûÉ§·¶Ö—'&÷$&¶UÆæW7×ÓÂ÷à¢ÇbÖ–cÒ&&¶TÖ—'&÷%&W7VÇBç&WF–æVCòæÆVæwF‚#îKùÞyYžYî{ºÞXúþ{Én‹éKúîiKžYšŽûÉ§·¶&¶TÖ—'&÷%&W7VÇBç&WF–æVBæ¦ö–â‚.8"—×ÓÂ÷à¢Â÷FV×ÆFSà¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"&¶TÖ—'&÷%&W7VÇGÇÂ&¶TÖ—'&÷%&×2#îzîŠêN[©NyJŽ™YÎX8óÂö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&&¶T&ööÆVäF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSî[©NyJŽ[ˆ>[	Nˆ{>Xéþ{ÙjÃÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîzîŠêNYîh¨¢&ÆVæFW"k.XÎ{¹>iéÎXižXZ^yºîj~y¨NXéþ{ÙjÎûÈÎz{¾™šNjÚN[ˆ>[	NKúîiKžYšŽûÉ¾KˆÞKÉ®XŠ™šNh‰nz{¾XªŽXˆ~X›.KÙ>8#ÂôF–ÆötFW67&—F–öãà¢ÇbÖ–cÒ&&¶T&ööÆVäG&gB#îyºîj~ûÉ§·¶&¶T&ööÆVäG&gBæö&¦V7G×Ò+rXˆ~X›.KÙ>ûÉ§·¶&¶T&ööÆVäG&gBæ&¶Ræ÷W&æG×ÓÂ÷à¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç”&¶T&ööÆVâ#à¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶&¶T&ööÆVå7FvW×ÓÂ÷à¢ÇbÖ–cÒ&&¶T&ööÆVå&W7VÇB#îx+žûÈþ‹ëžûÈþ™Ú.ûÉ§·¶&¶T&ööÆVå&W7VÇBæ&Vf÷&Ræ¦ö–â‚~ûÈòr—×Ò(i"·¶&¶T&ööÆVå&W7VÇBægFW"æ¦ö–â‚~ûÈòr—×ÓÂ÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"&¶T&ööÆVå&W7VÇGÇÂ&¶T&ööÆVå&×2#îzîŠêN[©NyJŽ[ˆ>[	CÂö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ'7F6µ—$÷Vâ#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ#à¢ÄF–ÆöuF—FÆSîš(NŠxŽ‹>hÚ.™YÎX8þKˆî[ˆ>[	Nš®[¨óÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîyK&ÆVæFW"K‹Ni{nk.XÎ8.zîŠêNXú®iKžXùŽKŠNKŠ®KúîiKžYšŽy¨NXXŽYîûÈÎKˆÞ[©NyJŽKúîiKžYšŽh‰nXŠ™šNXˆ~X›.KÙ>8#ÂôF–ÆötFW67&—F–öãà¢Ç&öÆSÒ'7FGW2"6Æ73Ò&–ç6WB×7FvR#ç··7F6µ—%7FGW7×ÓÂ÷à¢ÇbÖ–cÒ'7F6µ—%&Wf–Wr#î[Ù>X˜ÞûÉ§··7F6µ—%&Wf–Wræ÷&FW"æ¦ö–â‚r(i"r—×ÞûÈ‡··7F6µ—%&Wf–Wræ&Vf÷&Ræ¦ö–â‚~ûÈòr—×ÞûÈ“Â÷à¢ÇbÖ–cÒ'7F6µ—%&Wf–Wr#î‹>i[NYîûÉ§··7F6µ—%&Wf–WrææW‡Bæ¦ö–â‚r(i"r—×ÞûÈ‡··7F6µ—%&Wf–WrægFW"æ¦ö–â‚~ûÈòr—×ÞûÈ“Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#ãÄF–Æöt6Æ÷6SîXùnkhƒÂôF–Æöt6Æ÷6SãÆ'WGFöâ6Æ73Ò&Ç’"¦F—6&ÆVCÒ"7F6µ—%&Wf–WwÇÂ6å7v7F6µ—""6Æ–6³Ò&Ç•7F6µ—"#îzîŠêN‹>i[Nš®[¨óÂö'WGFöããÂöF—cà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&&ööÅ&Wf–WtF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ#à¢ÄF–ÆöuF—FÆSç·¶&ööÅ&Wf–WtG&gCòç—#ò~[ú¾˜	þ[ˆ>[	B+r&ÆVæFW"U„5Bs¢~Xú®Šû¾[ˆ>[	Nš(NŠx‚w×ÓÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãä&ÆVæFW"U„5BYÊŽK‹Ni{nYË®išþŠêzé~8.š(NŠxŽi{nK¸^YÊŽŠxnXú>™©Xë¾Xˆ~X›.KÙ>ûÈÎX[>™zÞXÛ>h.ZHÞûÈÎKˆÞKúîiKžZÙŽj>8#ÂôF–ÆötFW67&—F–öãà¢ÇbÖ–cÒ&&ööÅ&Wf–WtG&gCòç—"#îyºîj~ûÉ§·¶&ööÅ&Wf–WtG&gBæö&¦V7G×Ò+rXˆ~X›.KÙ>ûÉ§·¶&ööÅ&Wf–WtG&gBæ÷W&æG×Þ8.zîŠêNYîKùÞyYžKŠNK»nY(ÎXéþ{ÙjÎ8#Â÷à¢Æ'WGFöâbÖ–cÒ&&ööÅ&Wf–WtG&gCòç—""G—SÒ&'WGFöâ"¦F—6&ÆVCÒ"&ööÅ&Wf–WtÖF6†–æwÇÆ'W7’"6Æ73Ò'v–FR ¢F—FÆSÒ.Xú®KªNhÚ.kK¾XªŽyºîj~KˆîXˆ~X›.KÙ>ûÈÎKˆÞXižXZ^ZÙŽj2"6Æ–6³Ò'7vV–6´&ööÆVå&öÆW2#îKªNhÚ.yºîj~Y(ÎXˆ~X›.KÙ3Âö'WGFöãà¢ÆÆ&VÂbÖ–cÒ&&ööÅ&Wf–WtG&gCòç—"#î[ˆ>[	N‹ùzép¢Ç6VÆV7B&–ÖÆ&VÃÒ.[ú¾˜	þ[ˆ>[	N‹ùzér"§fÇVSÒ&&ööÅ&Wf–WtG&gBæ÷W&F–öâ"6†ævSÒ&6†ævUV–6´&ööÆVâ‚FWfVçBçF&vWBçfÇVR’#à¢Æ÷F–öâbÖf÷#Ò%¶–BÆÆ&VÅÒ–âV–6´&ööÄÖöFW2"¦¶W“Ò&–B"§fÇVSÒ&–B#ç·¶Æ&VÇ×ÓÂö÷F–öãà¢Â÷6VÆV7Cà¢ÂöÆ&VÃà¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶&ööÅ&Wf–Wu7FvW×ÓÂ÷à¢ÇbÖ–cÒ$çVÖ&W"æ—4f–æ—FR†&ööÅ&Wf–Wu&W7VÇCòçföÇVÖTFVÇFg&7F–öâ’#îy»ŽZûžyºîj~KÙ>zzò·¶&ööÅ&Wf–Wu&W7VÇBçföÇVÖTFVÇFg&7F–öããòr²s¢rw××·²†&ööÅ&Wf–Wu&W7VÇBçföÇVÖTFVÇFg&7F–öâ£’çFôf—†VBƒ—×Ò^8#Â÷à¢ÇbÖ–cÒ&&ööÅ&Wf–Wu&W7VÇCòæÖ—'&÷$–çWB#îXXŽk.XÎXéþ™YÎX8ò·¶&ööÅ&Wf–Wu&W7VÇBæÖ—'&÷$–çWG×ÞûÈ‡·¶&ööÅ&Wf–Wu&W7VÇBæ&Vf÷&Ræ¦ö–â‚~ûÈòr—×ÞûÈžûÈÎXhÞ‹ûÞXªU„5B[zî™¸n8#Â÷à¢ÇbÖ–cÒ&&ööÅ&Wf–Wu&W7VÇCòç6VÔVFvW2#îXéþzËÎZÙK¸ÞiŠþ[ÈiKîXØ®‹ëžûÉ··¶&ööÅ&Wf–Wu&W7VÇBç6VÔVFvW7×ÒiÚiÊÎYË·¶&ööÅ&Wf–Wu&W7VÇBç6VÔ†—7×ÓÓ{ÉÞ‹ëžyK&ÆVæFW"™YÎX8þxH®YŽYîXhÞŠêzé~[zî™¸n8#Â÷à¢ÇbÖ–cÒ&&ööÅ&Wf–Wu&W7VÇB#î{¹>iéÎx+žûÈþ‹ëžûÈþ™Ú"·¶&ööÅ&Wf–Wu&W7VÇBæ6÷VçBæ¦ö–â‚~ûÈòr—×ÓÇFV×ÆFRbÖ–cÒ"&ööÅ&Wf–Wu&W7VÇBæ6÷VçE³%Ò#îûÈÎ{¹>iéÎiz™Ú#Â÷FV×ÆFSãÂ÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îX[>™zÞš(NŠxƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ&'WGFöâ"¦F—6&ÆVCÒ"&ööÅ&Wf–WtÖF6†–æwÇÂ&ööÅ&Wf–Wu&W7VÇB"6Æ–6³Ò'V&Æ—6„&ööÅ&Wf–Wr#îKùÞZÙŽK‹®KúîiKžYšƒÂö'WGFöãà¢ÂöF—cà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&F—76öÇfTf6W4F–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSîk«nŠz>™Ú"F—76öÇfRf6W3ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîhÈ’&ÆVæFW"XéþyIþŠxNX‰žk«nŠz>‹ùî{ºÞX[™Ú.y¨B·¶F—76öÇfTf6W4G&gCòæ–G2æÆVæwF‡×ÒKŠ®KˆžûÈþY¹¾‹ëž™Ú.8%Un8iÙ‹JŽKˆÞKˆˆ{N8™Ùî‹ùî{ºÞh‰n[Šnj~ŠëXh^˜:Ž‹ëžKÉ®h¹.{¹Þ8#ÂôF–ÆötFW67&—F–öãà¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶F—76öÇfTf6W57FvW×ÓÂ÷à¢ÇbÖ–cÒ&F—76öÇfTf6W5&W7VÇB#îx+žûÈþ‹ëžûÈþ™Ú"·¶F—76öÇfTf6W5&W7VÇBæ&Vf÷&Ræ¦ö–â‚~ûÈòr—×Ò(i"·¶F—76öÇfTf6W5&W7VÇBægFW"æ¦ö–â‚~ûÈòr—×ÓÂ÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#ãÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6SãÆ'WGFöâ6Æ73Ò&Ç’"G—SÒ&'WGFöâ"¦F—6&ÆVCÒ"F—76öÇfTf6W4ÖF6†–æwÇÂF—76öÇfTf6W5&W7VÇB"6Æ–6³Ò&Ç”F—76öÇfTf6W2#îzîŠêNk«nŠz>™Ú#Âö'WGFöããÂöF—cà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&FVÆWFTF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ#à¢ÄF–ÆöuF—FÆSîXŠ™šB+rƒÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãî{ª.ˆ›.j~X{®[è^z{¾™šNy¨NXzKÙ^ûÉ¾Zh.iéÎ[ˆÎiÉ¾Xë¾hèžKŠÞ{«þˆÎKˆÞhÉnkIîûÈÎŠû~˜ž8Îk«nŠz>‹ëž8Þ8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç”FVÆWFR#à¢ÆF—b6Æ73Ò'&÷r#à¢Æ'WGFöâbÖf÷#Ò%¶¶W’ÆÆ&VÅÒ–âFVÆWFT6†ö–6W5¶FVÆWFTG&gCòæÖöFUÓóõµÒ"¦¶W“Ò&¶W’"G—SÒ&'WGFöâ ¢¦&–×&W76VCÒ&FVÆWFT¶–æCÓÓÖ¶W’"6Æ–6³Ò&FVÆWFT¶–æCÖ¶W’#ç·¶Æ&VÇ×ÓÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&FVÆWFTG&gCòæÖöFSÓÓÒwbr"¦F—6&ÆVCÒ"6äF—76öÇfUfW'F–6W2"G—SÒ&'WGFöâ"6Æ–6³Ò&÷VäF—76öÇfUfW'F–6W2‡G'VR’#îk«nŠz>šnx+“Âö'WGFöãà¢Æ'WGFöâbÖ–cÒ&FVÆWFTG&gCòæÖöFSÓÓÒvRr"¦F—6&ÆVCÒ"6äF—76öÇfTVFvW2"G—SÒ&'WGFöâ"6Æ–6³Ò&÷VäFVÆWFTF—76öÇfR#îk«nŠz>‹ë“Âö'WGFöãà¢Æ'WGFöâbÖ–cÒ&FVÆWFTG&gCòæÖöFSÓÓÒvbr"¦F—6&ÆVCÒ"6äF—76öÇfTf6W2"G—SÒ&'WGFöâ"6Æ–6³Ò&÷VäFVÆWFTF—76öÇfTf6W2#îk«nŠz>™Ú#Âö'WGFöãà¢ÂöF—cà¢ÇbÖ–cÒ&FVÆWFT¶–æB"6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶FVÆWFU7FvW×ÓÂ÷à¢ÇbÖ–cÒ&FVÆWFU&W7VÇB#îx+žûÈþ‹ëžûÈþ™Ú"·¶FVÆWFU&W7VÇBæ&Vf÷&Ræ¦ö–â‚~ûÈòr—×Ò(i"·¶FVÆWFU&W7VÇBægFW"æ¦ö–â‚~ûÈòr—×ÓÂ÷à¢ÇbÖ–cÒ&FVÆWFU&W7VÇCòæ&Vf÷&U³%ÓæFVÆWFU&W7VÇCòægFW%³%Ò#î[nz{¾™šB·¶FVÆWFU&W7VÇBæ&Vf÷&U³%ÒÖFVÆWFU&W7VÇBægFW%³%××ÒKŠ®™Ú.8#Â÷à¢ÇbÖ–cÒ&FVÆWFU&W7VÇCòæÖ&¶W'5G'Væ6FVB#îš(NŠxŽj~Šë[{.hŠ®ijÞûÈÎŠêi[K¸ÞŠhny¹nXZŽ˜:Ž{¹>iéÎ8#Â÷à¢ÇbÖ–cÒ&FVÆWFU&W7VÇCòæÖöF–f–W'4öÖ—GFVB#îK¸^š(NŠxŽXéþ{ÙjÎûÈÎKúîiKžYšŽzîŠêNYî˜xÞikŠêzé~8#Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"FVÆWFTÖF6†–æwÇÂFVÆWFU&W7VÇB#î[©NyJŽXŠ™šCÂö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&F—76öÇfUfW'F–6W4÷Vâ#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSîk«nŠz>šnx+“ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîhÈ’&ÆVæFW"XéþyIþŠxNX‰žk«nŠz2·¶F—76öÇfUfW'F–6W4G&gCòæ–G2æÆVæwF‡×ÒKŠ®˜žKŠÞšnx+žûÈÎy»Ž˜+¾™Ú.y¨Nh¹>h™Xúþˆ;ÞiKžXùŽ8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç”F—76öÇfUfW'F–6W2#à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"6äF—76öÇfUfW'F–6W2#î[©NyJŽk«nŠz>šnx+“Âö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ'7–ÖÖWG&—¦T÷Vâ#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSîZûžz{XÉb7–ÖÖWG&—¦SÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîKº^xšžKÙ>[˜:ŽYÙj~K‹®XxnûÈÎ[nk©Kê~ZHÞX‹nX‹XúnKˆKê~8.Šû~˜žhºžZèÎi[Ny¨NxºÎz¸¾{ÙjÎ˜:ŽK»n8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç•7–ÖÖWG&—¦R#à¢ÆÆ&VÃîZHÞX‹nikžY	¢Ç6VÆV7BbÖÖöFVÃÒ'7–ÖÖWG&—¦TF—&V7F–öâ"&–ÖÆ&VÃÒ.Zûžz{XÉnZHÞX‹nikžY	#à¢Æ÷F–öâbÖf÷#Ò&B–â7–ÖÖWG&—¦TF—&V7F–öç2"¦¶W“Ò&B"§fÇVSÒ&B#ç·¶G×Ò(i"·¶E³ÓÓÓÒrÒsòr²s¢rÒw××·¶E³××ÓÂö÷F–öãà¢Â÷6VÆV7Cà¢ÂöÆ&VÃà¢ÆÆ&VÃîYŽ[›n‹yÞzk²Æ–çWBbÖÖöFVÃÒ'7–ÖÖWG&—¦TF—7Fæ6R"G—SÒ&çVÖ&W""Ö–ãÒ#"ÖƒÒ#"7FWÒ&ç’"&WV—&VB&–ÖÆ&VÃÒ.Zûžz{XÉnYŽ[›n‹yÞzk²"óãÂöÆ&VÃà¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"6å7–ÖÖWG&—¦WÇÂ7–ÖÖWG&—¦UfÆ–B#î[©NyJŽZûžz{XÉcÂö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&–çFW'6V7Df6W4÷Vâ#ãÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óãÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#ãÄF–ÆöuF—FÆSîy»ŽKªNûÈŽXˆXˆ~ûÈ“ÂôF–ÆöuF—FÆSãÄF–ÆötFW67&—F–öãîKÛþyJ‚&ÆVæFW"XéþyIò–çFW'6V7B„¶æ–fRžûÈÎK¸^Zûž[Ù>X˜ÞKŠNKŠ®˜xÞXúX[™Ú.KˆžŠy.™Ú.hš~ŠÎ8.zîŠêNX˜ÞKˆÞXižXZ^ZÙŽj>8#ÂôF–ÆötFW67&—F–öããÆf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç”–çFW'6V7Df6W2#ãÆÆ&VÃå6W&FRÖöFSÇ6VÆV7BbÖÖöFVÃÒ&–çFW'6V7E6W&FTÖöFR#ãÆ÷F–öâfÇVSÒ$ÄÂ#äÄÃÂö÷F–öããÆ÷F–öâfÇVSÒ$5UB#ä5UCÂö÷F–öããÆ÷F–öâfÇVSÒ$äôäR#ääôäSÂö÷F–öããÂ÷6VÆV7CãÂöÆ&VÃãÆÆ&VÃåF‡&W6†öÆNûÈƒ(	3ûÈ“Æ–çWBbÖÖöFVÂæçVÖ&W#Ò&–çFW'6V7EF‡&W6†öÆB"G—SÒ&çVÖ&W""Ö–ãÒ#"ÖƒÒ#"7FWÒ&ç’"&WV—&VBóãÂöÆ&VÃãÆÆ&VÃå6öÇfW#Ç6VÆV7BbÖÖöFVÃÒ&–çFW'6V7E6öÇfW"#ãÆ÷F–öâfÇVSÒ$d5B#äd5CÂö÷F–öããÆ÷F–öâfÇVSÒ$U„5B#äU„5CÂö÷F–öããÂ÷6VÆV7CãÂöÆ&VÃãÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#ãÆ'WGFöâG—SÒ&'WGFöâ"6Æ–6³Ò&6æ6VÄ–çFW'6V7Df6W2#îXùnkhƒÂö'WGFöããÆ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"–çFW'6V7DÖF6†–ær#î[©NyJƒÂö'WGFöããÂöF—cãÂöf÷&ÓãÂôF–Æöt6öçFVçCãÂôF–Æöu÷'FÃãÂôF–Æöu&ö÷Cà¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&f–ÆÄ†öÆW4÷Vâ#ãÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óãÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#ãÄF–ÆöuF—FÆSîZ¾XX^ZÙNkIãÂôF–ÆöuF—FÆSãÄF–ÆötFW67&—F–öãîKÛþyJ‚&ÆVæFW"XéþyIòf–ÆÂ†öÆW>ûÈÎ[Ù>X˜Þ˜žXË®[ø^š¾iŠþXZŽ˜:Ž‹ëžyXÎ‹ëž8.zîŠêNX˜ÞKˆÞXižXZ^ZÙŽj>8#ÂôF–ÆötFW67&—F–öããÆf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç”f–ÆÄ†öÆW2#ãÆÆ&VÃî‹ëži[Kˆ®™™ûÈƒ>(	3ûÈ“Æ–çWBbÖÖöFVÂæçVÖ&W#Ò&f–ÆÄ†öÆW56–FW2"G—SÒ&çVÖ&W""Ö–ãÒ#2"ÖƒÒ#"7FWÒ#"&WV—&VB&–ÖÆ&VÃÒ.Z¾XX^ZÙNkIî‹ëži[Kˆ®™™"óãÂöÆ&VÃãÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#ãÆ'WGFöâG—SÒ&'WGFöâ"6Æ–6³Ò&6æ6VÄf–ÆÄ†öÆW2#îXùnkhƒÂö'WGFöããÆ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"f–ÆÄ†öÆW4ÖF6†–æwÇÂçVÖ&W"æ—4–çFVvW"†f–ÆÄ†öÆW56–FW2—ÇÆf–ÆÄ†öÆW56–FW3Ã7ÇÆf–ÆÄ†öÆW56–FW3ã#î[©NyJƒÂö'WGFöããÂöF—cãÂöf÷&ÓãÂôF–Æöt6öçFVçCãÂôF–Æöu÷'FÃãÂôF–Æöu&ö÷Cà¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ'6†'æW74ævÆT÷Vâ#ãÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óãÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#ãÄF–ÆöuF—FÆSîhÈžŠy.[ªnŠëî{Úî™I‹ë“ÂôF–ÆöuF—FÆSãÄF–ÆötFW67&—F–öãî[n[Ù>X˜ÞXZŽ˜ž‹ëžhÈ’&ÆVæFW"XéþyIþŠy.[ªnŠxNX‰žŠëî{Úî™I‹ëž8.zîŠêNX˜ÞKˆÞXižXZ^ZÙŽj>8#ÂôF–ÆötFW67&—F–öããÆf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç•6†'æW74ævÆR#ãÆÆ&VÃîŠy.[ªnûÈƒ(	<ø[Ê~[ªnûÈ“Æ–çWBbÖÖöFVÂæçVÖ&W#Ò'6†'æW74ævÆR"G—SÒ&çVÖ&W""Ö–ãÒ#"ÖƒÒ#2ãCS“#cS3Sƒ“s“2"7FWÒ&ç’"&WV—&VB&–ÖÆ&VÃÒ.™I‹ëžŠy.[ªb"óãÂöÆ&VÃãÆÆ&VÃãÆ–çWBbÖÖöFVÃÒ'6†'æW74W‡FVæB"G—SÒ&6†V6¶&÷‚"óâW‡FVæNûÈŽKùÞyYž[{.iÈž™I‹ëžûÈ“ÂöÆ&VÃãÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#ãÆ'WGFöâG—SÒ&'WGFöâ"6Æ–6³Ò&6æ6VÅ6†'æW74ævÆR#îXùnkhƒÂö'WGFöããÆ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"6†'æW74ÖF6†–æwÇÂçVÖ&W"æ—4f–æ—FR‡6†'æW74ævÆR—ÇÇ6†'æW74ævÆSÃÇÇ6†'æW74ævÆSäÖF‚å’#î[©NyJƒÂö'WGFöããÂöF—cãÂöf÷&ÓãÂôF–Æöt6öçFVçCãÂôF–Æöu÷'FÃãÂôF–Æöu&ö÷Cà¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&öfg6WDÆö÷4÷Vâ#ãÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óãÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#ãÄF–ÆöuF—FÆSîXþz{¾‹ëž[ê®xêóÂôF–ÆöuF—FÆSãÄF–ÆötFW67&—F–öãîKÛþyJ‚&ÆVæFW"XéþyIòöfg6WBVFvRÆö÷>8.zîŠêNX˜ÞKˆÞXižXZ^ZÙŽj>8#ÂôF–ÆötFW67&—F–öããÆÆ&VÃãÆ–çWBbÖÖöFVÃÒ&öfg6WD6VæGö–çB"G—SÒ&6†V6¶&÷‚"óâ[zºþzºþx+žûÈ„6VæGö–çNûÈ“ÂöÆ&VÃãÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#ãÆ'WGFöâG—SÒ&'WGFöâ"6Æ–6³Ò&6æ6VÄöfg6WDÆö÷2#îXùnkhƒÂö'WGFöããÆ'WGFöâ6Æ73Ò&Ç’"G—SÒ&'WGFöâ"¦F—6&ÆVCÒ"öfg6WDÆö÷4ÖF6†–ær"6Æ–6³Ò&Ç”öfg6WDÆö÷2#î[©NyJƒÂö'WGFöããÂöF—cãÂôF–Æöt6öçFVçCãÂôF–Æöu÷'FÃãÂôF–Æöu&ö÷Cà¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ'Vç7V&F—f–FT÷Vâ#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSîXøÞ{¸nXˆcÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîK¸^Zûž[Ù>X˜ÞXZŽ˜žy¨N[™zÞY¹¾‹ëž™Ú.{ÙjÎhš~ŠÂ&ÆVæFW"XéþyIòVâÕ7V&F—f–F^8.zîŠêNX˜ÞKˆÞXižXZ^ZÙŽj>8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç•Vç7V&F—f–FR#à¢ÆÆ&VÃî‹úÞKº>jÊi[ûÈƒ(	3.ûÈ¢Æ–çWBbÖÖöFVÂæçVÖ&W#Ò'Vç7V&F—f–FT—FW&F–öç2"G—SÒ&çVÖ&W""Ö–ãÒ#"ÖƒÒ#""7FWÒ#"&WV—&VB&–ÖÆ&VÃÒ.XøÞ{¸nXˆn‹úÞKº>jÊi["óà¢ÂöÆ&VÃà¢ÇbÖ–cÒ"Vç7V&F—f–FTÖF6†–ær"6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#îYË®išþh‰n˜žXË®[{.XùŽXÉnûÈÎŠû~X[>™zÞYî˜xÞŠù^8#Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#ãÆ'WGFöâG—SÒ&'WGFöâ"6Æ–6³Ò&6æ6VÅVç7V&F—f–FR#îXùnkhƒÂö'WGFöãà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"Vç7V&F—f–FTÖF6†–æwÇÂ³Ã%Òæ–æ6ÇVFW2‡Vç7V&F—f–FT—FW&F–öç2’#î[©NyJŽXøÞ{¸nXˆcÂö'WGFöããÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÅfW'FW„7&V6TF–Æör¦6öçG&öÆÆW#Ò'fW'FW„7&V6R"&W7F÷&RÖfö7W3Ò&†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚’"óà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&VFvT7&V6T÷Vâ#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSç·¶VFvT7&V6Tc”F–Æösò†&WfVÅvV–v‡DF–Æösò~‹>i[NKˆ®KˆjÚ^ûÉ®‹ëžX	.Šy.iØ>˜xÒs¢~‹>i[NKˆ®KˆjÚ^ûÉ®‹ëžh©ŽyyRr“¦&WfVÅvV–v‡DF–Æösò~‹ëžX	.Šy.iØ>˜xÒs¢~‹ëžh©ŽyyRw×ÓÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãç·¶&WfVÅvV–v‡DF–Æösò~[nh˜iÈž˜žKŠÞ‹ëžŠëîK‹®YÎKˆiØ>˜xÞ8#kˆ^™šNûÈÃK‹®iÈZJ~iØ>˜xÞûÉ¾[{.iÈžiØ>˜xÞ™™X‹nûÈ…vV–v‡NûÈžy¨NX	.Šy.KúîiKžYšŽKÉ®Šû¾XùnZè>ûÈÎKˆÞy»Nhê^hš~ŠÎX	.Šy.8.zîŠêNX˜ÞKˆÞXižXZ^ZÙŽj>8"s¢~[nh˜iÈž˜žKŠÞ‹ëžŠëîK‹®YÎKˆi[XÎ8#kˆ^™šNh©Žyy^ûÈÃKÛþyJŽiÈZJ~{¸nXˆnh©Žyy^8.zîŠêNX˜ÞKˆÞXižXZ^ZÙŽj>8"w×ÓÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç”VFvT7&V6R#à¢ÆÆ&VÃç·¶&WfVÅvV–v‡DF–Æösò~iØ>˜xÞûÈƒ(	3ûÈ’s¢~h©Žyy^ûÈƒ(	3ûÈ’w×ÒÆ–çWBbÖÖöFVÂæçVÖ&W#Ò&VFvT7&V6UfÇVR"¦&–ÖÆ&VÃÒ&&WfVÅvV–v‡DF–Æösò~‹ëžX	.Šy.iØ>˜xÒs¢~‹ëžh©Žyy^[Ë®[ªbr"G—SÒ&çVÖ&W""Ö–ãÒ#"ÖƒÒ#"7FWÒ&ç’"&WV—&VBóãÂöÆ&VÃà¢ÇbÖ–cÒ&VFvT7&V6Tc”F–Æör"6Æ73Ò&–ç6WB×7FvR#îYû®K¨îXéþZx¾ZÙŽj>˜xÞikŠêzé~YÎKˆ‹ëž˜žXË®ûÉ¾i»þhÚ.Kˆ®KˆjÚ^ûÈÎKˆÞZ)îXªi*N™HjÚ^šªN8#Â÷à¢ÇbÖ–cÒ&VFvT7&V6Tc”F–ÆörbbVFvT7&V6UfÆ–B"6Æ73Ò&–ç6WB×7FvR#îŠû~‹é>XZ^KˆÞYÎy¨B(	3·¶&WfVÅvV–v‡DF–Æösò~iØ>˜xÒs¢~h©ŽyyRw×ÞXÎ8#Â÷à¢ÇbÖ–cÒ"VFvT7&V6TÖF6†–ær"6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#îYË®išþh‰n˜žhºž[{.XùŽXÉnûÈÎŠû~X[>™zÞYî˜xÞŠù^8#Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"VFvT7&V6UfÆ–GÇÂVFvT7&V6TÖF6†–ær#ç·¶VFvT7&V6Tc”F–Æösò†&WfVÅvV–v‡DF–Æösò~˜xÞzé~‹ëžX	.Šy.iØ>˜xÒs¢~˜xÞzé~‹ëžh©ŽyyRr“¦&WfVÅvV–v‡DF–Æösò~[©NyJŽ‹ëžX	.Šy.iØ>˜xÒs¢~[©NyJŽ‹ëžh©ŽyyRw×ÓÂö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&Æ–Ö—FVDF—76öÇfT÷Vâ#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSîiÈž™™k«nŠz3ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîj™ž{«þj~X{®[nz{¾™šNy¨N‹ëž8.KùÞhªNiÙ‹JŽXˆnyXÎ8hê^{ÉÞ8™I‹ëžY(ÂUbXˆnyXÎûÉ¾zîŠêNX˜ÞKˆÞXižXZ^ZÙŽj>8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç”Æ–Ö—FVDF—76öÇfR#à¢ÆÆ&VÃîŠy.[ªn™ˆŽXÎûÈŒ+ûÈ’Æ–çWBbÖÖöFVÂæçVÖ&W#Ò&Æ–Ö—FVDF—76öÇfTævÆR"&–ÖÆ&VÃÒ.iÈž™™k«nŠz>Šy.[ªnûÈŽ[ªnûÈ’"G—SÒ&çVÖ&W""Ö–ãÒ#"ÖƒÒ#ƒ"7FWÒ&ç’"&WV—&VBóãÂöÆ&VÃà¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶Æ–Ö—FVDF—76öÇfU7FvW×ÓÂ÷à¢ÇbÖ–cÒ&Æ–Ö—FVDF—76öÇfU&W7VÇB#îx+žûÈþ‹ëžûÈþ™Ú"·¶Æ–Ö—FVDF—76öÇfU&W7VÇBæ&Vf÷&Ræ¦ö–â‚~ûÈòr—×Ò(i"·¶Æ–Ö—FVDF—76öÇfU&W7VÇBægFW"æ¦ö–â‚~ûÈòr—×ÓÂ÷à¢ÇbÖ–cÒ&Æ–Ö—FVDF—76öÇfU&W7VÇCòæÖ&¶W'5G'Væ6FVB#îXú®i‹îzK®˜:ŽXˆnz{¾™šN‹ëžûÈÎŠêi[Šhny¹nZèÎi[N{¹>iéÎ8#Â÷à¢ÇbÖ–cÒ&Æ–Ö—FVDF—76öÇfU&W7VÇCòæÖöF–f–W'4öÖ—GFVB#îK¸^š(NŠxŽXéþ{ÙjÎûÈÎKúîiKžYšŽzîŠêNYî˜xÞikŠêzé~8#Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"fÆ–DÆ–Ö—FVDævÆWÇÂÆ–Ö—FVDF—76öÇfTÖF6†–æwÇÂÆ–Ö—FVDF—76öÇfU&W7VÇB#î[©NyJŽiÈž™™k«nŠz3Âö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&F—76öÇfTF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â–ç6WB×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSîk«nŠz>‹ë“ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîz{¾™šB(	3‚iÚ[ÛÎjÚNxºÎz¸¾y¨NX[[›>™Ú.Xh^‹ëžûÈÎYNˆz®YŽ[›nKŠNKê~™Ú.8.j™ž{«þ[nz{¾™šNûÈÎ™Ù.{«þKùÞyYžûÈÎKˆÞKÉ®hÉnkIî8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&Ç”F—76öÇfR#à¢Ç6Æ73Ò&–ç6WB×7FvR"&öÆSÒ'7FGW2#ç·¶F—76öÇfU7FvW×ÓÂ÷à¢ÇbÖ–cÒ&F—76öÇfU&W7VÇB#îx+žûÈþ‹ëžûÈþ™Ú"·¶F—76öÇfU&W7VÇBæ&Vf÷&Ræ¦ö–â‚~ûÈòr—×Ò(i"·¶F—76öÇfU&W7VÇBægFW"æ¦ö–â‚~ûÈòr—×ÓÂ÷à¢ÇbÖ–cÒ&F—76öÇfU&W7VÇCòæÖöF–f–W'4öÖ—GFVB#îK¸^š(NŠxŽXéþ{ÙjÎûÈÎKúîiKžYšŽzîŠêNYî˜xÞikŠêzé~8#Â÷à¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îXùnkhƒÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"F—76öÇfTÖF6†–æwÇÂF—76öÇfU&W7VÇB#î[©NyJŽk«nŠz3Âö'WGFöãà¢ÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ'6†'F–Æör#à¢ÄF–Æöu÷'FÃà¢ÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSî‹>i[NKˆ®KˆjÚ^ûÉ®˜žhºž™I‹ë“ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîKº^i8ÞKÙÎX˜Þy¨N˜žXË®K‹®Yû®z˜xÞzé~ûÈÎKˆÞKÉ®{JþXªKˆ®KˆjÊy¨N{¹>iéÎûÈÎK™þKˆÞKÉ®XižXZRæ&ÆVæN8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&F§W7E6†'#à¢ÆÆ&VÃî™I‹ëžŠy.[ªnûÈŒ+ûÈ’Æ–çWBbÖÖöFVÂæçVÖ&W#Ò'6†'ævÆTG&gB"&–ÖÆ&VÃÒ.™I‹ëžŠy.[ªnûÈŽ[ªnûÈ’"G—SÒ&çVÖ&W""Ö–ãÒ#ã"ÖƒÒ#ƒ"7FWÒ&ç’"&WV—&VBóãÂöÆ&VÃà¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#ãÄF–Æöt6Æ÷6RG—SÒ&'WGFöâ#îXùnkhƒÂôF–Æöt6Æ÷6SãÆ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"fÆ–E6†'ævÆWÇÂ6å6VÆV7E6†'#î˜xÞzé~™I‹ëž˜žXË£Âö'WGFöããÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ&Ö—'&÷$F–Æör#à¢ÄF–Æöu÷'FÃà¢ÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ–ç6WBÖ†VÇ"6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÄF–ÆöuF—FÆSî‹>i[NKˆ®KˆjÚ^ûÉ®˜žhºž™YÎX8þXX>{JÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîhÈžZûž‹[˜:ŽYÙj~‹ÛNûÈÎK¸îi8ÞKÙÎX˜Þy¨N˜žXË®˜xÞzé~ûÉ¾KˆÞKÉ®XižXZRæ&ÆVæN8#ÂôF–ÆötFW67&—F–öãà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&F§W7DÖ—'&÷"#à¢Æf–VÆG6WCãÆÆVvVæCî[˜:Ž™YÎX8þ‹ÛCÂöÆVvVæCà¢ÆÆ&VÂbÖf÷#Ò&†—2–âÖ—'&÷$†W2"¦¶W“Ò&†—2#ãÆ–çWBG—SÒ&6†V6¶&÷‚"§fÇVSÒ&†—2"bÖÖöFVÃÒ&Ö—'&÷$†W4G&gB"óâ·¶†—7×ÓÂöÆ&VÃà¢Âöf–VÆG6WCà¢ÆÆ&VÃãÆ–çWBG—SÒ&6†V6¶&÷‚"bÖÖöFVÃÒ&Ö—'&÷$W‡FVæDG&gB"óâKùÞyYžXéþ˜žXË£ÂöÆ&VÃà¢ÆF—b6Æ73Ò&F–ÆörÖ7F–öç2#ãÄF–Æöt6Æ÷6RG—SÒ&'WGFöâ#îXùnkhƒÂôF–Æöt6Æ÷6SãÆ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"6äF§W7DÖ—'&÷'ÇÂÖ—'&÷$†W4G&gBæÆVæwF‚#î˜xÞzé~™YÎX8þ˜žXË£Âö'WGFöããÂöF—cà¢Âöf÷&Óà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄF–Æöu&ö÷BbÖÖöFVÃ¦÷VãÒ'6æF–Æör#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’¦6Æ73Ò%²wfV–ÂrÇ²w6æ×fV–Âs§6æÆ6VÖVçGÕÒ"óà¢ÄF–Æöt6öçFVçB¦6Æ73Ò'6æÆ6VÖVçCòw6æ×–Rs¢v†VÇ7W'6÷"×6ær"§7G–ÆSÒ'6æ7G–ÆR ¢6Æ÷6RÖWFòÖfö7W3Ò&SÓç¶Rç&WfVçDFVfVÇB‚“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚—Ò#à¢ÆF—b6Æ73Ò'6æÖ†VB#à¢ÄF–ÆöuF—FÆSîYŽ™˜B+r6†–gBµ3ÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öâ¦6Æ73Ò'²w6æÖ’s§6æÆ6VÖVçGÒ#ç··6æG&gCòæF—7Æ“ÓÓÒvVF—Bsò~KùÞyYžXþz{¾i{nz{¾XªŽ˜žXË®KŠÞ[ø>ûÉ¾KˆÞKùÞyYžXþz{¾[n˜žXË®šnx+žXéþyIþk~YŽX‹k‹Žj~h‰niˆîzîy¨NkK¾XªŽXX>{JûÈŽKˆÞxH®hê^ûÈž8"s¢~Kº^h˜˜žXúþŠxZûž‹y¨NK‰nyXÎXéþx+žŠêzé~KŠÞ[ø>8"w×Òxˆ›.˜žšžKˆÞXúþyJŽ8$W62XùnkhŽ8#ÂôF–ÆötFW67&—F–öãà¢ÄF–Æöt6Æ÷6RbÖ–cÒ'6æÆ6VÖVçB"6Æ73Ò'6æÖ6æ6VÂ#îXùnkhƒÂôF–Æöt6Æ÷6Sà¢ÂöF—cà¢ÆF—b¦6Æ73Ò'6æÆ6VÖVçCòw6æ×7ö¶W2s¢w6æÖ7F–öç2r#à¢Æ'WGFöâbÖf÷#Ò'6Æ÷B–â‡6æÆ6VÖVçC÷6æ6Æ÷G3§6æ6Æ÷G2æf–ÇFW"‡3Óç6æ–×ÆVÖVçFVBæ†2‡2æ–B’’’ ¢¦¶W“Ò'6Æ÷Bæ–B"G—SÒ&'WGFöâ"¦6Æ73Ò"w6æÒr·6Æ÷BæF—&V7F–öâ"¦FFÖF—&V7F–öãÒ'6Æ÷BæF—&V7F–öâ ¢¦F—6&ÆVCÒ"f–Æ&ÆU6æ‡6Æ÷Bæ–B’"§F—FÆSÒ'6Æ÷Bæ–CÓÓÒw6VÆV7F–öâÖw&–Bsò~K¸^iJþhÈ[{.ŠøZéîy¨N˜þŠxcXÙ^KØÞXúþŠxj^jÎûÉ¾XéþyIþ˜	xšžKÙ>h‰n˜	šnx+žYŽ™˜NûÈÎKˆÞxH®hêRs§6Æ÷Bæ–CÓÓÒv7W'6÷"Öw&–Bsò~K¸^iJþhÈ[{.ŠøZéîy¨N˜þŠxcXÙ^KØÞXúþŠxj^jÎûÉ¾i[Ni[KØÞ{Úîiz™ÈYŽ™˜Bs§6æG&gCòæF—7Æ“ÓÓÒvVF—Brbe²w6VÆV7F–öâÖ7W'6÷"rÂw6VÆV7F–öâÖ7F—fRrÂv7W'6÷"Ö7F—fRrÂv7W'6÷"×6VÆV7F–öârÂw6VÆV7F–öâÖ7W'6÷"Ööfg6WBuÒæ–æ6ÇVFW2‡6Æ÷Bæ–B“ò†ÖW6ƒòæVF—E6æ7W'6÷$&Æö6·ÇÂ‡6Æ÷Bæ–CÓÓÒw6VÆV7F–öâÖ7W'6÷"Ööfg6WBsò~hÈžXéþyIþiê.‹ÛNKùÞyYžXþz{¾ûÉ¾kK¾XªŽXX>{Jiê.‹ÛNš¾ZèÎi[Ny»Nhê^x+ž˜žXènXû"s§6Æ÷Bæ–CÓÓÒv7W'6÷"×6VÆV7F–öâsò~yÉþZéîXéþyIþiê.‹ÛNY(Î˜žXË®ûÉ¾iz™ÈkK¾XªŽXX>{Js§6Æ÷Bæ–CÓÓÒv7W'6÷"Ö7F—fRsò~™ÈŠhZèÎi[Ny»Nhê^x+ž˜žXènXû.ûÉ¾k‹Žj~YŽ™˜NX‹kK¾XªŽXX>{JûÈÎix¾‹ÚÎKˆÞXù‚s§6Æ÷Bæ–CÓÓÒw6VÆV7F–öâÖ7F—fRsò~™ÈŠhZèÎi[Ny»Nhê^x+ž˜žXènXû.ûÉ¾XéþyIþk~YŽX‹kK¾XªŽXX>{JûÈÎKˆÞxH®hêRs¢~XéþyIþh˜˜žšnx+žk~YŽûÈÎKˆÞxH®hêRr’“§VæFVf–æVB"6Æ–6³Ò&6†ö÷6U6æ‡6Æ÷Bæ–B’#à¢··6Æ÷BæÆ&VÇ×ÓÇ6ÖÆÂbÖ–cÒ"6æ–×ÆVÖVçFVBæ†2‡6Æ÷Bæ–B’#îiÊ®ZéîxëÂ÷6ÖÆÃà¢Âö'WGFöãà¢ÂöF—cà¢ÆF—bbÖ–cÒ"6æÆ6VÖVçB"6Æ73Ò&F–ÆörÖ7F–öç2#ãÄF–Æöt6Æ÷6SîXùnkhƒÂôF–Æöt6Æ÷6SãÂöF—cà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà ¢ÄÖFW&–Å6Æ÷DÆ–æ´ÖöFTF–ÆörbÖÖöFVÃ¦÷VãÒ&ÖFW&–ÄÆ–æ´ÖöFT÷Vâ"§6W76–öãÒ&ÖFW&–ÄÆ–æ´ÖöFU6W76–öâ ¢¦F—6&ÆVCÒ"ÖFW&–ÄÆ–æ´ÖöFTVÆ–v–&ÆRç66÷WÇÆ'W7’"§7FÆSÒ&ÖFW&–ÄÆ–æ´ÖöFU7FÆR"§&V6öãÒ&ÖFW&–ÄÆ–æ´ÖöFTVÆ–v–&ÆRç&V6öâ ¢6öæf—&ÓÒ&6öæf—&ÔÖFW&–ÄÆ–æ´ÖöFR"&WGW&âÖfö7W3Ò'&WGW&äÖFW&–ÄÆ–æ´ÖöFTfö7W2"óà¢ÄÖFW&–Å6Æ÷E&VæÖTF–ÆörbÖÖöFVÃ¦÷VãÒ&ÖFW&–Å&VæÖT÷Vâ"bÖÖöFVÃ¦æWrÖæÖSÒ&ÖFW&–Å&VæÖTG&gB"§6W76–öãÒ&ÖFW&–Å&VæÖU6W76–öâ ¢¦F—6&ÆVCÒ"ÖFW&–Å&VæÖTVÆ–v–&ÆRç66÷WÇÆ'W7’"§7FÆSÒ&ÖFW&–Å&VæÖU7FÆR"§&V6öãÒ&ÖFW&–Å&VæÖTVÆ–v–&ÆRç&V6öâ ¢6öæf—&ÓÒ&6öæf—&ÔÖFW&–Å&VæÖR"&WGW&âÖfö7W3Ò'&WGW&äÖFW&–Å&VæÖTfö7W2"óà¢ÄÖFW&–Å6Æ÷E&VÖ÷fTF–ÆörbÖÖöFVÃ¦÷VãÒ&ÖFW&–Å&VÖ÷fT÷Vâ"§6W76–öãÒ&ÖFW&–Å&VÖ÷fU6W76–öâ ¢¦F—6&ÆVCÒ"ÖFW&–Å&VÖ÷fTVÆ–v–&ÆRç66÷WÇÆ'W7’"§7FÆSÒ&ÖFW&–Å&VÖ÷fU7FÆR"§&V6öãÒ&ÖFW&–Å&VÖ÷fTVÆ–v–&ÆRç&V6öâ ¢6öæf—&ÓÒ&6öæf—&ÔÖFW&–Å&VÖ÷fR"&WGW&âÖfö7W3Ò'&WGW&äÖFW&–Å&VÖ÷fTfö7W2"óà¢ÄÖFW&–Ä7&VFT&–æDF–ÆörbÖÖöFVÃ¦÷VãÒ&ÖFW&–Ä7&VFT&–æD÷Vâ"bÖÖöFVÃ¦æÖSÒ&ÖFW&–Ä7&VFT&–æDæÖR"bÖÖöFVÃ¦†WƒÒ&ÖFW&–Ä7&VFT&–æD†W‚ ¢§6W76–öãÒ&ÖFW&–Ä7&VFT&–æE6W76–öâ"¦F—6&ÆVCÒ"ÖFW&–Ä7&VFT&–æDVÆ–v–&ÆRç66÷WÇÆ'W7’ ¢§7FÆSÒ&ÖFW&–Ä7&VFT&–æE7FÆR"§&V6öãÒ&ÖFW&–Ä7&VFT&–æDVÆ–v–&ÆRç&V6öâ ¢6öæf—&ÓÒ&6öæf—&ÔÖFW&–Ä7&VFT&–æB"&WGW&âÖfö7W3Ò'&WGW&äÖFW&–Ä7&VFT&–æDfö7W2"óà¢ÄÖFW&–Ä&–æDF–ÆörbÖÖöFVÃ¦÷VãÒ&ÖFW&–Ä&–æD÷Vâ"bÖÖöFVÃ§VW'“Ò&ÖFW&–Ä&–æEVW'’"bÖÖöFVÃ§6VÆV7FVBÖæÖSÒ&ÖFW&–Ä&–æE6VÆV7FVB ¢§6W76–öãÒ&ÖFW&–Ä&–æE6W76–öâ"¦6FÆösÒ&ÖFW&–Ä&–æD6FÆör"§&WVW7CÒ&ÖFW&–Ä&–æE&WVW7B ¢¦F—6&ÆVCÒ"ÖFW&–Ä&–æDVÆ–v–&ÆRç66÷WÇÆ'W7’"§7FÆSÒ&ÖFW&–Ä&–æE7FÆR"§&V6öãÒ&ÖFW&–Ä&–æDVÆ–v–&ÆRç&V6öâ ¢¦ÆöF–æsÒ&ÖFW&–Ä&–æDÆöF–ær"¦W'&÷#Ò&ÖFW&–Ä&–æDW'&÷""&WG'“Ò'66†VGVÆTÖFW&–Ä&–æD6FÆörƒ’ ¢6öæf—&ÓÒ&6öæf—&ÔÖFW&–Ä&–æB"&WGW&âÖfö7W3Ò'&WGW&äÖFW&–Ä&–æDfö7W2"óà¢ÄÖFW&–ÄGF6„F–ÆörbÖÖöFVÃ¦÷VãÒ&ÖFW&–ÄGF6„÷Vâ"bÖÖöFVÃ§VW'“Ò&ÖFW&–ÄGF6…VW'’"bÖÖöFVÃ§6VÆV7FVBÖæÖSÒ&ÖFW&–ÄGF6…6VÆV7FVB"§6W76–öãÒ&ÖFW&–ÄGF6…6W76–öâ"¦6FÆösÒ&ÖFW&–ÄGF6„6FÆör"§&WVW7CÒ&ÖFW&–ÄGF6…&WVW7B"¦F—6&ÆVCÒ"ÖFW&–ÄGF6„VÆ–v–&ÆRç66÷WÇÆ'W7’"§7FÆSÒ&ÖFW&–ÄGF6…7FÆR"§&V6öãÒ&ÖFW&–ÄGF6„VÆ–v–&ÆRç&V6öâ"¦ÆöF–æsÒ&ÖFW&–ÄGF6„ÆöF–ær"¦W'&÷#Ò&ÖFW&–ÄGF6„W'&÷""&WG'“Ò'66†VGVÆTÖFW&–ÄGF6„6FÆörƒ’"6öæf—&ÓÒ&6öæf—&ÔÖFW&–ÄGF6‚"óà¢ÄÖFW&–Ä6öÆ÷$F–ÆörbÖÖöFVÃ¦÷VãÒ&ÖFW&–Ä6öÆ÷$÷Vâ"bÖÖöFVÃ¦†WƒÒ&ÖFW&–Ä6öÆ÷$†W‚"§6W76–öãÒ&ÖFW&–Ä6öÆ÷%6W76–öâ"¦F—6&ÆVCÒ"ÖFW&–Ä6öÆ÷$VÆ–v–&ÆRç66÷WÇÆ'W7’"§7FÆSÒ&ÖFW&–Ä6öÆ÷%7FÆR"§&V6öãÒ&ÖFW&–Ä6öÆ÷$VÆ–v–&ÆRç&V6öâ"6öæf—&ÓÒ&6öæf—&ÔÖFW&–Ä6öÆ÷""óà¢ÄÖFW&–Ä7&VFTF–ÆörbÖÖöFVÃ¦÷VãÒ&ÖFW&–Ä7&VFT÷Vâ"bÖÖöFVÃ¦æÖSÒ&ÖFW&–Ä7&VFTæÖTG&gB"bÖÖöFVÃ¦†WƒÒ&ÖFW&–Ä7&VFT†W‚"§6W76–öãÒ&ÖFW&–Ä7&VFU6W76–öâ"¦F—6&ÆVCÒ"ÖFW&–Ä7&VFTVÆ–v–&ÆRç66÷WÇÆ'W7’"§7FÆSÒ&ÖFW&–Ä7&VFU7FÆR"§&V6öãÒ&ÖFW&–Ä7&VFTVÆ–v–&ÆRç&V6öâ"6öæf—&ÓÒ&6öæf—&ÔÖFW&–Ä7&VFR"óà¢ÅWe&W6WDF–ÆörbÖÖöFVÃ¦÷VãÒ'We&W6WD÷Vâ"§6W76–öãÒ'We&W6WE6W76–öâ"¦F—6&ÆVCÒ"6åWe&W6WGÇÆ'W7’"§7FÆSÒ'We&W6WE7FÆR"§&V6öãÒ'We&W6WDVÆ–v–&ÆRç&V6öâ"6öæf—&ÓÒ&6öæf—&ÕWe&W6WB"óà¢ÅWe–äF–ÆörbÖÖöFVÃ¦÷VãÒ'We–ä÷Vâ"§6W76–öãÒ'We–å6W76–öâ"¦F—6&ÆVCÒ"6åWe–çÇÆ'W7’"§7FÆSÒ'We–å7FÆR"§&V6öãÒ'We–äVÆ–v–&ÆRç&V6öâ"6öæf—&ÓÒ&6öæf—&ÕWe–â"óà¢ÅWe&VæÖTF–ÆörbÖÖöFVÃ¦÷VãÒ'We&VæÖT÷Vâ"bÖÖöFVÃ¦æWrÖæÖSÒ'We&VæÖTG&gB"§6W76–öãÒ'We&VæÖU6W76–öâ"¦F—6&ÆVCÒ"6åWe&VæÖWÇÆ'W7’"§7FÆSÒ'We&VæÖU7FÆR"§&V6öãÒ'We&VæÖTVÆ–v–&ÆRç&V6öâ"6öæf—&ÓÒ&6öæf—&ÕWe&VæÖR"óà¢ÅWdfW&vU66ÆTF–ÆörbÖÖöFVÃ¦÷VãÒ'WdfW&vT÷Vâ"§6W76–öãÒ'WdfW&vU6W76–öâ"¦F—6&ÆVCÒ"6åWdfW&vWÇÆ'W7’"§7FÆSÒ'WdfW&vU7FÆR"§&V6öãÒ'WdfW&vTVÆ–v–&ÆRç&V6öâ"6öæf—&ÓÒ&6öæf—&ÕWdfW&vR"óà¢ÅWe6´F–ÆörbÖÖöFVÃ¦÷VãÒ'We6´÷Vâ"bÖÖöFVÃ¦Ö&v–â×FW‡CÒ'We6´Ö&v–åFW‡B"§6W76–öãÒ'We6µ6W76–öâ"¦÷F–öç3Ò'We6´÷F–öç2 ¢¦F—6&ÆVCÒ"6åWe6·ÇÆ'W7’"§7FÆSÒ'We6µ7FÆR"§&V6öãÒ'We6´VÆ–v–&ÆRç&V6öâ"6öæf—&ÓÒ&6öæf—&ÕWe6²"óà¢ÅWd7F—fFTF–ÆörbÖÖöFVÃ¦÷VãÒ'Wd7F—fFT÷Vâ"bÖÖöFVÃ§F&vWCÒ'Wd7F—fFUF&vWB"§6W76–öãÒ'Wd7F—fFU6W76–öâ ¢¦F—6&ÆVCÒ"7F—fUWd7F—fFTVÆ–v–&–Æ—G’ç66÷WÇÆ'W7’"§7FÆSÒ'Wd7F—fFU7FÆR"§&V6öãÒ&7F—fUWd7F—fFTVÆ–v–&–Æ—G’ç&V6öâ"6öæf—&ÓÒ&6öæf—&ÕWd7F—fFR"óà¢ÅWd7&VFTF–ÆörbÖÖöFVÃ¦÷VãÒ'Wd7&VFT÷Vâ"bÖÖöFVÃ¦æÖSÒ'Wd7&VFTG&gDæÖR"bÖÖöFVÃ¦ÖWF†öCÒ'Wd7&VFTÖWF†öB"§6W76–öãÒ'Wd7&VFU6W76–öâ ¢¦F—6&ÆVCÒ"6åWd7&VFWÇÆ'W7’"§7FÆSÒ'Wd7&VFU7FÆR"§&V6öãÒ'Wd7&VFTVÆ–v–&ÆRç&V6öâ"6öæf—&ÓÒ&6öæf—&ÕWd7&VFR"óà¢ÅWe6Ö'E&ö¦V7DF–ÆörbÖÖöFVÃ¦÷VãÒ'We6Ö'D÷Vâ"bÖÖöFVÃ§6WGF–æw3Ò'We6Ö'E6WGF–æw2"§6W76–öãÒ'We6Ö'E6W76–öâ ¢¦F—6&ÆVCÒ"6åWe6Ö'E&ö¦V7GÇÆ'W7’"§7FÆSÒ'We6Ö'E7FÆR"§&V6öãÒ'We6Ö'DVÆ–v–&ÆRç&V6öâ"6öæf—&ÓÒ&6öæf—&ÕWe6Ö'E&ö¦V7B"óà¢ÅWdæF—fU&ö¦V7F–öäF–ÆörbÖÖöFVÃ¦÷VãÒ'We&ö¦V7F–öä÷Vâ"bÖÖöFVÃ§6WGF–æw3Ò'We&ö¦V7F–öå6WGF–æw2"§&ö¦V7F–öãÒ'We&ö¦V7F–öä¶–æB"§6W76–öãÒ'We&ö¦V7F–öå6W76–öâ ¢¦F—6&ÆVCÒ"6åWe&ö¦V7F–öçÇÆ'W7’"§7FÆSÒ'We&ö¦V7F–öå7FÆR"§&V6öãÒ'We&ö¦V7F–öäVÆ–v–&ÆRç&V6öâ"6öæf—&ÓÒ&6öæf—&ÕWe&ö¦V7F–öâ"óà¢ÅWdÆ–v‡FÖ6´F–ÆörbÖÖöFVÃ¦÷VãÒ'WdÆ–v‡FÖ÷Vâ"bÖÖöFVÃ§6WGF–æw3Ò'WdÆ–v‡FÖ6WGF–æw2"§6W76–öãÒ'WdÆ–v‡FÖ6W76–öâ ¢¦F—6&ÆVCÒ"6åWdÆ–v‡FÖÇÆ'W7’"§7FÆSÒ'WdÆ–v‡FÖ7FÆR"§&V6öãÒ'WdÆ–v‡FÖVÆ–v–&ÆRç&V6öâ"6öæf—&ÓÒ&6öæf—&ÕWdÆ–v‡FÖ"óà¢ÅWdföÆÆ÷t7F—fUVG4F–ÆörbÖÖöFVÃ¦÷VãÒ'WdföÆÆ÷t÷Vâ"bÖÖöFVÃ§6WGF–æw3Ò'WdföÆÆ÷u6WGF–æw2"§6W76–öãÒ'WdföÆÆ÷u6W76–öâ ¢¦F—6&ÆVCÒ"6åWdföÆÆ÷wÇÆ'W7’"§7FÆSÒ'WdföÆÆ÷u7FÆR"§&V6öãÒ'WdföÆÆ÷tVÆ–v–&ÆRç&V6öâ"6öæf—&ÓÒ&6öæf—&ÕWdföÆÆ÷r"óà¢ÅWe&ö¦V7Dg&öÕf–WtF–ÆörbÖÖöFVÃ¦÷VãÒ'Wef–Wu&ö¦V7D÷Vâ"bÖÖöFVÃ§6WGF–æw3Ò'Wef–Wu&ö¦V7E6WGF–æw2"§6W76–öãÒ'Wef–Wu&ö¦V7E6W76–öâ ¢¦F—6&ÆVCÒ"6åWef–Wu&ö¦V7GÇÆ'W7’"§7FÆSÒ'Wef–Wu&ö¦V7E7FÆR"§&V6öãÒ'Wef–Wu&ö¦V7DVÆ–v–&ÆRç&V6öâ"6öæf—&ÓÒ&6öæf—&ÕWef–Wu&ö¦V7B"óà¢ÅWeVçw&F–ÆörbÖÖöFVÃ¦÷VãÒ'WeVçw&÷Vâ"bÖÖöFVÃ¦ÖWF†öCÒ'WeVçw&ÖWF†öB"§6W76–öãÒ'WeVçw&6W76–öâ ¢¦F—6&ÆVCÒ"6åWeVçw&ÇÆ'W7’"§7FÆSÒ'WeVçw&7FÆR"§&V6öãÒ'WeVçw&VÆ–v–&ÆRç&V6öâ"6öæf—&ÓÒ&6öæf—&ÕWeVçw&"óà¢Ä&VFö6²&VcÒ&Fö6²"§v÷&·76RÖ¶W“Ò'æT¶W’"¦&6VÆ–æSÒ'æVÇ2"§6†÷r×F–ÖVÆ–æSÒ'v÷&·76RÓÒvÖöFVÂrbgæVÇ2çF–ÖVÆ–æRÓÖçVÆÂ ¢¦Ö‚×f–Ww÷'CÒ&Ö…f–Ww÷'B"¦6âÖ6†ævSÒ&6ä6†ævTFö6²#à¢ÇFV×ÆFR7f–Ww÷'Cà¢ÅWev÷&·76T&V&VcÒ'Wev÷&·76T&V"¦FVF–6FVCÒ'v÷&·76SÓÓÒwWbr"§6†÷r×WcÒ'WeæVÅf—6–&ÆR ¢¦&6VÆ–æSÒ'æVÇ2çWe7Æ—CóóS"¦Fö7VÖVçBÖ¶W“Ò'fW'FW„w&÷WFö7VÖVçDWö6‚"¦6â×&W6—¦SÒ&6ä6†ævTFö6²#à¢ÅWef–WvW"bÖ–cÒ'WeæVÅf—6–&ÆR"¶W“Ò'Wb×f–WvW""¦6Æ÷6&ÆSÒ'v÷&·76RÓÒwWbr"¦Ö3Ò'Wd–æfòæÖ2"¦7F—fRÖÖÒ'Wd–æfòæ7F—fR ¢¦ÖÒ'WdÖ"¦vVöÖWG'“Ò'Wef—6–&ÆS÷WdvVöÖWG'“¦çVÆÂ"§6VÆV7FVBÖf6RÖ–G3Ò'We6VÆV7FVDf6W2"§f–WrÖ¶W“Ò'Wef–Wt¶W’ ¢¦ÆöF–æsÒ'WdÆöF–ær"¦&Æö6³Ò'Wef—6–&ÆS÷Wd–æfòæ&Æö6³¢~š(NŠxŽh‰n[˜:ŽŠxnY»îi¨.KˆÞXúþŠû¾XùbUbr"¦W'&÷#Ò'WdW'&÷""§Vçw&ÖVæ&ÆVCÒ&6åWeVçw& ¢§Vçw&×&V6öãÒ'WeVçw&VÆ–v–&ÆRç&V6öâ"¦7&VFRÖVæ&ÆVCÒ&6åWd7&VFR"¦7&VFR×&V6öãÒ'Wd7&VFTVÆ–v–&ÆRç&V6öâ"7&VFSÒ&÷VåWd7&VFR"§&VæFW"ÖÖÒ'We&öÆT–æfòç&VæFW""¦6ÆöæRÖÖÒ'We&öÆT–æfòæ6ÆöæR"¦7F—fFRÖVæ&ÆVCÒ&6åWd7F—fFUf–WvW""¦7F—fFR×&V6öãÒ'Wd7F—fFUf–WvW$VÆ–v–&ÆRç&V6öâ"7F—fFSÒ&÷VåWd7F—fFR‚ud”UtU"r’"§6²ÖVæ&ÆVCÒ&6åWe6²"§6²×&V6öãÒ'We6´VÆ–v–&ÆRç&V6öâ"6³Ò&÷VåWe6²"¦fW&vRÖVæ&ÆVCÒ&6åWdfW&vR"¦fW&vR×&V6öãÒ'WdfW&vTVÆ–v–&ÆRç&V6öâ"fW&vSÒ&÷VåWdfW&vR"§&VæÖRÖVæ&ÆVCÒ&6åWe&VæÖR"§&VæÖR×&V6öãÒ'We&VæÖTVÆ–v–&ÆRç&V6öâ"&VæÖSÒ&÷VåWe&VæÖR"§–âÖVæ&ÆVCÒ&6åWe–â"§–â×&V6öãÒ'We–äVÆ–v–&ÆRç&V6öâ"–ãÒ&÷VåWe–â"§&W6WBÖVæ&ÆVCÒ&6åWe&W6WB"§&W6WB×&V6öãÒ'We&W6WDVÆ–v–&ÆRç&V6öâ"&W6WCÒ&÷VåWe&W6WB"Vçw&Ò&÷VåWeVçw&"ÖÒ&6†ö÷6UWdÖ"6Æ÷6SÒ&6Æ÷6UWb"¦VF—F&ÆR×7W&f6SÒ'Wd6÷&æW$VF—DVæ&ÆVB#à¢ÇFV×ÆFR77W&f6RÖ÷fW&Æ“Ò'·f–WwÒ#à¢ÅWdVF—D6çf2bÖ–cÒ'f–WrbgWef—6–&ÆR"§f–WsÒ'f–Wr"¦vVöÖWG'“Ò'WdvVöÖWG'’"¦&6RÖf6W3Ò&ÖW6ƒòæf6W3óõµÒ ¢¦VFvW3Ò&ÖW6ƒòæVFvW3óõµÒ"§6VÒÖVFvW3Ò&ÖW6ƒòç6VÔVFvW3óõµÒ"¦ö&¦V7CÒ&æÖR"§&Wf—6–öãÒ'7FFSòç&Wf—6–öâ ¢¦Wö6ƒÒ'fW'FW„w&÷WFö7VÖVçDWö6‚"§WbÖÖÒ'WdÖ"¦7F—fRÖÖÒ'Wd–æfòæ7F—fR"¦Væ&ÆVCÒ'Wd6÷&æW$VF—DVæ&ÆVB ¢¦'W7“Ò&'W7’"6öÖÖæCÒ'7V&Ö—EWd6÷&æW$VF—B"†—7F÷'“Ò'Wd6÷&æW$†—7F÷'’"óà¢Â÷FV×ÆFSà¢ÂõWef–WvW#à¢ÆF—b6Æ73Ò'f–Ww÷'B×æVÂ"¶W“Ò&Ö–âÓ6B×f–Ww÷'B#à¢ÆF—b6Æ73Ò&VF—F÷&&"#à¢ÄVF—F÷%G—T–6öâ¶–æCÒ'f–Ww÷'B"óà¢Ç6VÆV7B6Æ73Ò'f–Ww÷'BÖÖöFR×6VÆV7B"¦FFÖÖöFSÒ&F—7Æ’"&–ÖÆ&VÃÒ.{Én‹éYšŽjŠ[Èò"§fÇVSÒ&F—7Æ’"6†ævSÒ'6WDF—7Æ’‚FWfVçBçF&vWBçfÇVR’#ãÆ÷F–öâfÇVSÒ&ö&¦V7B#îxšžKÙ>jŠ[ÈóÂö÷F–öããÆ÷F–öâfÇVSÒ&VF—B#î{Én‹éjŠ[ÈóÂö÷F–öããÂ÷6VÆV7Cà¢Æ'WGFöâG—SÒ&'WGFöâ"&–ÖÆ&VÃÒ.h™>[ÈjŠ[ÈþXˆ~hÚ.ˆùÎXÙR"&–Ö†7÷WÒ&F–Æör ¢¦&–ÖW‡æFVCÒ'f–Wu–U&WVW7Còæ¶–æCÓÓÒvÖöFRr"¦F—6&ÆVCÒ"ÖöFU–T6öçFW‡GÇÂf–Wu–U&WVW7GÇÂ—f÷E–U&WVW7GÇÂÖW&vTÖVçU&WVW7GÇÂö–çFW$FE&WVW7B ¢F—FÆSÒ.jŠ[ÈþXˆ~hÚ.ûÈ„7G&ÂµF"Xúþˆ;ÞŠ*¾kXþŠxŽYšŽhºnhŠ®ûÈÎx+žX{¾h™>[ÈûÈ’"6Æ–6³Ò&÷VäÖöFU–Tg&öÔ'WGFöâ‚FWfVçB’#îjŠ[Èò)kãÂö'WGFöãà¢ÆF—bbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"6Æ73Ò'–6¶W'2"&–ÖÆ&VÃÒ.{ÙjÎ˜žhºžjŠ[Èò#à¢Æ'WGFöâbÖf÷#Ò%¶¶W’ÆÆ&VÂÇ6†÷'EÒ–âÖöFW2"¦¶W“Ò&¶W’"¦&–ÖÆ&VÃÒ&Æ&VÂ²~˜žhº’r"§F—FÆSÒ&Æ&VÂ²~˜žhº’r·6†÷'B"¦&–×&W76VCÒ&ÖöFSÓÓÖ¶W’"6Æ–6³Ò'6WDÖöFR†¶W’’#ãÅ6VÆV7F–öäFöÖ–ä–6öâ¦FöÖ–ãÒ&¶W’"óãÂö'WGFöãà¢ÂöF—cà¢Æ'WGFöâbÖ–cÒ&F—7Æ“ÓÓÒvVF—BrbfÖöFSÓÓÒwbr"&VcÒ'fW'FW„ÖVçT'WGFöâ"G—SÒ&'WGFöâ"&–ÖÆ&VÃÒ.h™>[Èšnx+ži8ÞKÙÎˆùÎXÙR ¢&–Ö†7÷WÒ&ÖVçR"¦&–ÖW‡æFVCÒ"fW'FW„ÖVçU&WVW7B"¦F—6&ÆVCÒ'fW'FW„ÖVçT'WGFöäF—6&ÆVB ¢F—FÆSÒ.šnx+ži8ÞKÙÎûÈ„7G&ÂµbXúþˆ;ÞŠ*¾kXþŠxŽYšŽ{)Ž‹KNXÚyJŽûÈÎx+žX{¾h™>[ÈûÈ’"6Æ–6³Ò&÷VåfW'FW„ÖVçTg&öÔ'WGFöâ‚FWfVçB’#îšnx+ži8ÞKÙÂ)kãÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&F—7Æ“ÓÓÒvVF—BrbfÖöFSÓÓÒvRr"&VcÒ&VFvTÖVçT'WGFöâ"G—SÒ&'WGFöâ"&–ÖÆ&VÃÒ.h™>[È‹ëži8ÞKÙÎˆùÎXÙR ¢&–Ö†7÷WÒ&ÖVçR"¦&–ÖW‡æFVCÒ"VFvTÖVçU&WVW7B"¦F—6&ÆVCÒ&VFvTÖVçT'WGFöäF—6&ÆVB ¢F—FÆSÒ.‹ëži8ÞKÙÎûÈ„7G&Â´RXúþˆ;ÞŠ*¾kXþŠxŽYšŽXÚyJŽûÈÎx+žX{¾h™>[ÈûÈ’"6Æ–6³Ò&÷VäVFvTÖVçTg&öÔ'WGFöâ‚FWfVçB’#î‹ëži8ÞKÙÂ)kãÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&F—7Æ“ÓÓÒvVF—BrbfÖöFSÓÓÒvbr"&VcÒ&f6TÖVçT'WGFöâ"G—SÒ&'WGFöâ"&–ÖÆ&VÃÒ.h™>[È™Ú.i8ÞKÙÎˆùÎXÙR ¢&–Ö†7÷WÒ&ÖVçR"¦&–ÖW‡æFVCÒ"f6TÖVçU&WVW7B"¦F—6&ÆVCÒ&f6TÖVçT'WGFöäF—6&ÆVB ¢F—FÆSÒ.™Ú.i8ÞKÙÎûÈ„7G&Â´bXúþˆ;Þh™>[ÈkXþŠxŽYšŽi	Î{J.ûÈÎx+žX{¾h™>[ÈûÈ’"6Æ–6³Ò&÷Väf6TÖVçTg&öÔ'WGFöâ‚FWfVçB’#î™Ú.i8ÞKÙÂ)kãÂö'WGFöãà¢Äö&¦V7Ef–Ww÷'DÖVçW2bÖ–cÒ&F—7Æ“ÓÓÒvö&¦V7Br"bÖÖöFVÃÒ&ö&¦V7Ef–Ww÷'DÖVçV&$ÖöFVÂ"¦w&÷W3Ò&ö&¦V7Ef–Ww÷'Dw&÷W2 ¢'VãÒ''Väö&¦V7Ef–Ww÷'DÖVçR"7V&ÖVçSÒ'WFFTö&¦V7Ef–Ww÷'E7V&ÖVçR"6Æ÷6RÖWFòÖfö7W3Ò'&WGW&äö&¦V7Ef–Ww÷'DÖVçTfö7W2"óà¢ÄÖVçV&%&ö÷BbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"bÖÖöFVÃÒ&ÖöFVÆ–ætÖVçR"6Æ73Ò&&"ÖÖVçRÖöFVÆ–ærÖÖVçV&""&–ÖÆ&VÃÒ#4BŠxnXú>[»®jŠˆùÎXÙR#à¢ÄÖVçV&$ÖVçRfÇVSÒ&VF—B×f–Wr#à¢ÄÖVçV&%G&–vvW"6Æ73Ò&ÖöFVÆ–ær×G&–vvW"#îŠxnY»ãÂôÖVçV&%G&–vvW#à¢ÄÖVçV&%÷'FÃãÄÖVçV&$6öçFVçB6Æ73Ò'÷"§6–FRÖöfg6WCÒ#""6Æ÷6RÖWFòÖfö7W3Ò'&W7F÷&Uf–Ww÷'Dfö7W4öä6Æ÷6R#à¢Åf–Ww÷'D7F–öä'&æ6‚¦—FV×3Ò'f–Ww÷'Ef–Wu&÷w2"'VãÒ''VäVF—Ef–Ww÷'DW‚"óà¢ÂôÖVçV&$6öçFVçCãÂôÖVçV&%÷'FÃà¢ÂôÖVçV&$ÖVçSà¢ÄÖVçV&$ÖVçRfÇVSÒ&ÖW6‚×6VÆV7B#à¢ÄÖVçV&%G&–vvW"6Æ73Ò&ÖöFVÆ–ær×G&–vvW"#î˜žhº“ÂôÖVçV&%G&–vvW#à¢ÄÖVçV&%÷'FÃãÄÖVçV&$6öçFVçB6Æ73Ò'÷f–Ww÷'B×6VÆV7B×&ö÷B"§6–FRÖöfg6WCÒ#""6Æ÷6RÖWFòÖfö7W3Ò'&W7F÷&Uf–Ww÷'Dfö7W4öä6Æ÷6R#à¢Åf–Ww÷'DÖVçT'&æ6‚¦—FV×3Ò'f–Ww÷'E6VÆV7DÖVçR"'VãÒ''Våf–Ww÷'E6VÆV7F–öâ"óà¢ÂôÖVçV&$6öçFVçCãÂôÖVçV&%÷'FÃà¢ÂôÖVçV&$ÖVçSà¢ÄÖVçV&$ÖVçRfÇVSÒ&VF—BÖFB#à¢ÄÖVçV&%G&–vvW"6Æ73Ò&ÖöFVÆ–ær×G&–vvW"#îk{¾XªÂôÖVçV&%G&–vvW#à¢ÄÖVçV&%÷'FÃãÄÖVçV&$6öçFVçB6Æ73Ò'÷"§6–FRÖöfg6WCÒ#""6Æ÷6RÖWFòÖfö7W3Ò'&W7F÷&Uf–Ww÷'Dfö7W4öä6Æ÷6R#à¢Åf–Ww÷'D7F–öä'&æ6‚¦—FV×3Ò'f–Ww÷'E&–Ö—F—fU&÷w2"'VãÒ''VäVF—Ef–Ww÷'DW‚"óà¢ÂôÖVçV&$6öçFVçCãÂôÖVçV&%÷'FÃà¢ÂôÖVçV&$ÖVçSà¢ÄÖW6…F÷&$ÖVçRbÖ&–æCÒ&ÖW6„ÖVçT–çWG2"'VãÒ''VäÖW6„ÖVçR"6Æ÷6RÖWFòÖfö7W3Ò'&W7F÷&Uf–Ww÷'Dfö7W4öä6Æ÷6R"óà¢ÄÖVçV&$ÖVçRbÖf÷#Ò&w&÷W–âf–Ww÷'DÖVçW2"¦¶W“Ò&w&÷Wæ–B"§fÇVSÒ&w&÷Wæ–B#à¢ÄÖVçV&%G&–vvW"6Æ73Ò&ÖöFVÆ–ær×G&–vvW"#ç·¶w&÷WæÆ&VÇ×ÓÂôÖVçV&%G&–vvW#à¢ÄÖVçV&%÷'FÃãÄÖVçV&$6öçFVçB6Æ73Ò'÷"§6–FRÖöfg6WCÒ#""6Æ÷6RÖWFòÖfö7W3Ò'&W7F÷&Uf–Ww÷'Dfö7W4öä6Æ÷6R#à¢ÄÖVçV&$—FVÒbÖf÷#Ò&—FVÒ–âw&÷Wæ—FV×2"¦¶W“Ò&—FVÒæ–B"¦F—6&ÆVCÒ"—FVÒæVæ&ÆVB ¢6VÆV7CÒ&ÆVæ6…f–Ww÷'D÷W&F–öâ†w&÷Wæ–BÆ—FVÒæ–B’#ç·¶—FVÒæÆ&VÇ×ÒÆ¶&BbÖ–cÒ&—FVÒç6†÷'F7WB#ç·¶—FVÒç6†÷'F7WG×ÓÂö¶&CãÂôÖVçV&$—FVÓà¢ÂôÖVçV&$6öçFVçCãÂôÖVçV&%÷'FÃà¢ÂôÖVçV&$ÖVçSà¢ÄÖVçV&$ÖVçRfÇVSÒ&VF—B×Wb#à¢ÄÖVçV&%G&–vvW"6Æ73Ò&ÖöFVÆ–ær×G&–vvW"#åUcÂôÖVçV&%G&–vvW#à¢ÄÖVçV&%÷'FÃãÄÖVçV&$6öçFVçB6Æ73Ò'÷f–Ww÷'B×WbÖÖVçR"§6–FRÖöfg6WCÒ#""¦6öÆÆ—6–öâ×FF–æsÒ#b"6Æ÷6RÖWFòÖfö7W3Ò'&W7F÷&Uf–Ww÷'Dfö7W4öä6Æ÷6R#à¢Åf–Ww÷'D7F–öä'&æ6‚¦—FV×3Ò'f–Ww÷'EWe&÷w2"'VãÒ''VäVF—Ef–Ww÷'DW‚"óà¢ÂôÖVçV&$6öçFVçCãÂôÖVçV&%÷'FÃà¢ÂôÖVçV&$ÖVçSà¢ÄÖVçV&$ÖVçRfÇVSÒ&6ö×7B#à¢ÄÖVçV&%G&–vvW"6Æ73Ò&ÖöFVÆ–ærÖ6ö×7B#î[»®jŠˆùÎXÙSÂôÖVçV&%G&–vvW#à¢ÄÖVçV&%÷'FÃãÄÖVçV&$6öçFVçB6Æ73Ò'÷"§6–FRÖöfg6WCÒ#""6Æ÷6RÖWFòÖfö7W3Ò'&W7F÷&Uf–Ww÷'Dfö7W4öä6Æ÷6R#à¢ÄÖVçV&%7V#à¢ÄÖVçV&%7V%G&–vvW#îŠxnY»â(£ÂôÖVçV&%7V%G&–vvW#à¢ÄÖVçV&%÷'FÃãÄÖVçV&%7V$6öçFVçB6Æ73Ò'÷"§6–FRÖöfg6WCÒ#2#à¢Åf–Ww÷'D7F–öä'&æ6‚¦—FV×3Ò'f–Ww÷'Ef–Wu&÷w2"'VãÒ''VäVF—Ef–Ww÷'DW‚"óà¢ÂôÖVçV&%7V$6öçFVçCãÂôÖVçV&%÷'FÃà¢ÂôÖVçV&%7V#à¢ÄÖVçV&%7V#à¢ÄÖVçV&%7V%G&–vvW#î˜žhº’(£ÂôÖVçV&%7V%G&–vvW#à¢ÄÖVçV&%÷'FÃãÄÖVçV&%7V$6öçFVçB6Æ73Ò'÷f–Ww÷'B×6VÆV7B×&ö÷B"§6–FRÖöfg6WCÒ#2#à¢Åf–Ww÷'DÖVçT'&æ6‚¦—FV×3Ò'f–Ww÷'E6VÆV7DÖVçR"'VãÒ''Våf–Ww÷'E6VÆV7F–öâ"óà¢ÂôÖVçV&%7V$6öçFVçCãÂôÖVçV&%÷'FÃà¢ÂôÖVçV&%7V#à¢ÄÖVçV&%7V#à¢ÄÖVçV&%7V%G&–vvW#îk{¾Xª(£ÂôÖVçV&%7V%G&–vvW#à¢ÄÖVçV&%÷'FÃãÄÖVçV&%7V$6öçFVçB6Æ73Ò'÷"§6–FRÖöfg6WCÒ#2#à¢Åf–Ww÷'D7F–öä'&æ6‚¦—FV×3Ò'f–Ww÷'E&–Ö—F—fU&÷w2"'VãÒ''VäVF—Ef–Ww÷'DW‚"óà¢ÂôÖVçV&%7V$6öçFVçCãÂôÖVçV&%÷'FÃà¢ÂôÖVçV&%7V#à¢ÄÖVçV&%7V#à¢ÄÖVçV&%7V%G&–vvW#î{ÙjÂ(£ÂôÖVçV&%7V%G&–vvW#à¢ÄÖVçV&%÷'FÃãÄÖVçV&%7V$6öçFVçB6Æ73Ò'÷V“bÖÖW6‚Ö6öçFVçB"§6–FRÖöfg6WCÒ#2"¦6öÆÆ—6–öâ×FF–æsÒ#b#à¢ÄÖW6„ÖVçT'&æ6‚bÖ&–æCÒ&ÖW6„ÖVçT–çWG2"'VãÒ''VäÖW6„ÖVçR"óà¢ÂôÖVçV&%7V$6öçFVçCãÂôÖVçV&%÷'FÃà¢ÂôÖVçV&%7V#à¢ÄÖVçV&%7V"bÖf÷#Ò&w&÷W–âf–Ww÷'DÖVçW2"¦¶W“Ò&w&÷Wæ–B#à¢ÄÖVçV&%7V%G&–vvW#ç·¶w&÷WæÆ&VÇ×Ò(£ÂôÖVçV&%7V%G&–vvW#à¢ÄÖVçV&%÷'FÃãÄÖVçV&%7V$6öçFVçB6Æ73Ò'÷"§6–FRÖöfg6WCÒ#2#à¢ÄÖVçV&$—FVÒbÖf÷#Ò&—FVÒ–âw&÷Wæ—FV×2"¦¶W“Ò&—FVÒæ–B"¦F—6&ÆVCÒ"—FVÒæVæ&ÆVB ¢6VÆV7CÒ&ÆVæ6…f–Ww÷'D÷W&F–öâ†w&÷Wæ–BÆ—FVÒæ–B’#ç·¶—FVÒæÆ&VÇ×ÓÂôÖVçV&$—FVÓà¢ÂôÖVçV&%7V$6öçFVçCãÂôÖVçV&%÷'FÃà¢ÂôÖVçV&%7V#à¢ÄÖVçV&%7V#à¢ÄÖVçV&%7V%G&–vvW#åUb(£ÂôÖVçV&%7V%G&–vvW#à¢ÄÖVçV&%÷'FÃãÄÖVçV&%7V$6öçFVçB6Æ73Ò'÷f–Ww÷'B×WbÖÖVçR"§6–FRÖöfg6WCÒ#2"¦6öÆÆ—6–öâ×FF–æsÒ#b ¢7G–ÆSÒ&Ö‚Ö†V–v‡C¦Ö–âƒs‡f‚Çf"‚Ò×&V¶ÖÖVçV&"Ö6öçFVçBÖf–Æ&ÆRÖ†V–v‡BÃs‡f‚’“¶÷fW&fÆ÷r×“¦WFó¶÷fW'67&öÆÂÖ&V†f–÷#¦6öçF–â#à¢Åf–Ww÷'D7F–öä'&æ6‚¦—FV×3Ò'f–Ww÷'D6ö×7EWe&÷w2"'VãÒ''VäVF—Ef–Ww÷'DW‚"óà¢ÂôÖVçV&%7V$6öçFVçCãÂôÖVçV&%÷'FÃà¢ÂôÖVçV&%7V#à¢ÂôÖVçV&$6öçFVçCãÂôÖVçV&%÷'FÃà¢ÂôÖVçV&$ÖVçSà¢ÂôÖVçV&%&ö÷Cà¢Æ'WGFöâbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦&–×&W76VCÒ'&÷÷'F–öæÄöâ"¦F—6&ÆVCÒ&'W7—ÇÂ&÷÷'F–öæÅ6W76–öâ ¢F—FÆSÒ.jùNKè¾{Én‹éþûÉ®šinx˜ŽK¸R~8šnx+žjŠ[Èþ86Öö÷F‚"&–ÖÆ&VÃÒ.jùNKè¾{Én‹éò"6Æ–6³Ò'FövvÆU&÷÷'F–öæÂ#äòjùNKè³Âö'WGFöãà¢ÆÆ&VÂbÖ–cÒ&F—7Æ“ÓÓÒvVF—Brbg&÷÷'F–öæÄöâ"§F—FÆSÒ'&÷÷'F–öæÅ&V6öâ"6Æ73Ò'—f÷BÖÖVçR#à¢Æ–çWBG—SÒ&6†V6¶&÷‚"bÖÖöFVÃÒ'&÷÷'F–öæÄ6öææV7FVB"¦F—6&ÆVCÒ"&÷÷'F–öæÅ6W76–öçÇÆ'W7’#îK¸^y»Ž‹ùãÂöÆ&VÃà¢ÆÆ&VÂbÖ–cÒ&F—7Æ“ÓÓÒvVF—Brbg&÷÷'F–öæÄöâ"§F—FÆSÒ'&÷÷'F–öæÅ&V6öâ"6Æ73Ò'—f÷BÖÖVçR#å6Öö÷F€¢Æ–çWBG—SÒ&çVÖ&W""&–ÖÆ&VÃÒ.jùNKè¾XØ®[èNûÈŽK‰nyXÎXÙ^KØÞûÈ’"Ö–ãÒ#ã"ÖƒÒ#"7FWÒ#ã"§fÇVSÒ'&÷÷'F–öæÅ&F—W2 ¢¦F—6&ÆVCÒ"&÷÷'F–öæÅ6W76–öçÇÆ'W7’"7G–ÆSÒ'v–GFƒ£Bã†VÒ ¢6†ævSÒ&SÓç¶–b‚6†ævU&÷÷'F–öæÅ&F—W2„çVÖ&W"†RçF&vWBçfÇVR’’–RçF&vWBçfÇVS×&÷÷'F–öæÅ&F—W7Ò"óãÂöÆ&VÃà¢ÆÆ&VÂbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"6Æ73Ò'—f÷BÖÖVçR"§F—FÆSÒ"—f÷D÷fW'&–FRbfæF—fU—f÷BÓÒtÔTD”åõô”åBrbfæF—fU—f÷BÓÒt5U%4õ"sò~jÚNXéþyIþiê.‹ÛNjŠ[Èþ[	®iÊ®iJþhÈûÈÎKÛþyJŽ˜žx+žKŠÞ[ø2s¢~Xú®[ÛY8Þ[Ù>X˜Þ{ÙšR"õ>ûÈÎKˆÞiK’æ&ÆVæBKŠÞy¨NŠëî{ÚîûÉ²âh™>[Èiê.‹ÛNˆùÎXÙRr#à¢Ç6VÆV7B&–ÖÆ&VÃÒ.ix¾‹ÚÎ{ÊžiKîiê.‹ÛB"§fÇVSÒ'—f÷DÖöFR"¦F—6&ÆVCÒ"çVÖW&–5G&ç6f÷&×ÇÆ'W7—ÇÇ&Wf–Wv–ær"6†ævSÒ&6†ö÷6U—f÷B#à¢Æ÷F–öâfÇVSÒ$ÔTD”åõô”åB#îiê.‹ÛNûÉ®˜žx+žKŠÞ[ø3Âö÷F–öãà¢Æ÷F–öâfÇVSÒ$5U%4õ""¦F—6&ÆVCÒ"7W'6÷%v÷&ÆB#îiê.‹ÛNûÉ£4Bk‹ŽjsÂö÷F–öãà¢Â÷6VÆV7Cà¢ÂöÆ&VÃà¢Æ'WGFöâ¦F—6&ÆVCÒ"6åÆ6T7W'6÷""&–ÖÆ&VÃÒ.{Én‹é4Bk‹Žj~YÙjr"F—FÆSÒ.{Én‹éK‰nyXÎYÙj~ûÉµ6†–gB¾Xû>™JîŠŽ™Ú.iKî{ÚîûÈÅ6†–gBµ2YŽ™˜NûÈŽ˜žhºž[z^X[~ûÈ’"6Æ–6³Ò&VF—D7W'6÷$F–Æör#ã4Bk‹ŽjsÂö'WGFöãà¢ÆÆ&VÂbÖ–cÒ&F—7Æ“ÓÓÒvö&¦V7Brbf7F—fU&–Ö—F—fUÆ6VÖVçCÓÓÒv7V&Rr"6Æ73Ò'—f÷BÖÖVçR"F—FÆSÒ.Y»®Zé®jÚ>ikžKÙ>8šnŠxnxºÎz¸¾yúž[Ú.ûÈ¾i[XÎš¹ŽûÈÎh‰nXZÞY	j~XxnjÚ>KªNXøÎY	›Êj~Zé®k{ûÈŽxšžKÙ>Xû>Kˆ®iÉÞŠxnY»îûÈþ[znKˆ¾‹ùÎzk¾ŠxnY»îûÉ¾XZÞY	›Êj~™[þikžKÙ>XúþhÈ”ÇNK‹Ni{n[^KŠÞûÈõ6†–gNY»®Zé®jùNKè¾ûÈŽXúþ{¸NYŽûÈžûÉ¾KˆÞiJþhÈk¹®‹ÚÎh‰nYŽ™˜NûÈ’#à¢Ç6VÆV7B&–ÖÆ&VÃÒ.z¸¾ikžKÙ>iKî{ÚîjùNKè²"§fÇVSÒ&6ÖW&ÓÓÒwF÷wÇÄö&¦V7Bæ†4÷vâ†6&F–æÄö&¦V7D&÷…Æ6VÖVçBÆ6ÖW&’bf7V&UÆ6VÖVçD7V7CÓÓÒtÔõU4Rsö7V&UÆ6VÖVçD7V7C¢td•„TBr"6†ævSÒ&SÓæ6†ævU&–Ö—F—fUÆ6VÖVçD7V7B†RÂv7V&Rr’"¦F—6&ÆVCÒ"&–Ö—F—fT†V–v‡DG&gB#à¢Æ÷F–öâfÇVSÒ$d•„TB#îY»®Zé®jùNKè³Âö÷F–öããÆ÷F–öâfÇVSÒ$$õ‚"¦F—6&ÆVCÒ&6ÖW&ÓÒwF÷r#îxºÎz¸¾ZëÞk{š¹ŽûÈŽi[XÎûÈ“Âö÷F–öããÆ÷F–öâfÇVSÒ$ÔõU4R#îxºÎz¸¾ZëÞk{š¹ŽûÈŽ›Êj~ûÈ“Âö÷F–öãà¢Â÷6VÆV7Cà¢ÂöÆ&VÃà¢ÆÆ&VÂbÖ–cÒ&F—7Æ“ÓÓÒvVF—Brbf7F—fU&–Ö—F—fUÆ6VÖVçCÓÓÒv6öæRrbdö&¦V7Bæ†4÷vâ†6&F–æÄVF—D6öæTFWF…Æ6VÖVçBÆ6ÖW&’"6Æ73Ò'—f÷BÖÖVçR"F—FÆSÒ.{Én‹é{ÙjÎY»®Zé®š¹Žh‰nxºÎz¸¾YÈn[Ú.[©^›Êj~Zé®k{ûÈÎXZÞY	j~XxnjÚ>KªNûÈÎšnXØ®[èCûÉ¾K¸^[›>z{¾h‰nix¾‹ÚÎûÈ¾jÚ>YØ~XÈ{ÊžiKâ#à¢Ç6VÆV7B&–ÖÆ&VÃÒ.{Én‹éYÈn™J^KÙ>iKî{ÚîjùNKè²"§fÇVSÒ&VF—D6öæUÆ6VÖVçD7V7B"6†ævSÒ&SÓæ6†ævU&–Ö—F—fUÆ6VÖVçD7V7B†RÂv6öæRr’#à¢Æ÷F–öâfÇVSÒ$d•„TB#îš¹ƒÞ[©^y»N[èCÂö÷F–öããÆ÷F–öâfÇVSÒ$ÔõU4R#îxºÎz¸¾š¹ŽûÈŽ›Êj~ûÈ“Âö÷F–öãà¢Â÷6VÆV7Cà¢ÂöÆ&VÃà¢ÆÆ&VÂbÖ–cÒ&F—7Æ“ÓÓÒvVF—Brbf7F—fU&–Ö—F—fUÆ6VÖVçCÓÓÒv7–Æ–æFW"rbdö&¦V7Bæ†4÷vâ†6&F–æÄVF—D7–Æ–æFW$FWF…Æ6VÖVçBÆ6ÖW&’"6Æ73Ò'—f÷BÖÖVçR"F—FÆSÒ.{Én‹é{ÙjÎY»®Zé®š¹Žh‰nxºÎz¸¾YÈn[Ú.[©^›Êj~Zé®k{ûÈÎXZÞY	j~XxnjÚ>KªNûÉ¾K¸^[›>z{¾h‰nix¾‹ÚÎûÈ¾jÚ>YØ~XÈ{ÊžiKâ#à¢Ç6VÆV7B&–ÖÆ&VÃÒ.{Én‹éYÈniûKÙ>iKî{ÚîjùNKè²"§fÇVSÒ&VF—D7–Æ–æFW%Æ6VÖVçD7V7B"6†ævSÒ&SÓæ6†ævU&–Ö—F—fUÆ6VÖVçD7V7B†RÂv7–Æ–æFW"r’#à¢Æ÷F–öâfÇVSÒ$d•„TB#îš¹ƒÞy»N[èCÂö÷F–öããÆ÷F–öâfÇVSÒ$ÔõU4R#îxºÎz¸¾XØ®[èNš¹ŽûÈŽ›Êj~ûÈ“Âö÷F–öãà¢Â÷6VÆV7Cà¢ÂöÆ&VÃà¢ÆÆ&VÂbÖ–cÒ&F—7Æ“ÓÓÒvVF—Brbf7F—fU&–Ö—F—fUÆ6VÖVçCÓÓÒv7V&Rrbdö&¦V7Bæ†4÷vâ†6&F–æÄVF—D&÷…Æ6VÖVçBÆ6ÖW&’"6Æ73Ò'—f÷BÖÖVçR"F—FÆSÒ.{Én‹é{ÙjÎY»®Zé®z¸¾ikžKÙ>h‰nxºÎz¸¾yúž[Ú.›Êj~Zé®k{ûÈÎXZÞY	j~XxnjÚ>KªNûÉ¾K¸^[›>z{¾h‰nix¾‹ÚÎûÈ¾jÚ>YØ~XÈ{ÊžiKâ#à¢Ç6VÆV7B&–ÖÆ&VÃÒ.{Én‹éz¸¾ikžKÙ>iKî{ÚîjùNKè²"§fÇVSÒ&VF—D7V&UÆ6VÖVçD7V7B"6†ævSÒ&SÓæ6†ævU&–Ö—F—fUÆ6VÖVçD7V7B†RÂv7V&Rr’#à¢Æ÷F–öâfÇVSÒ$d•„TB#îY»®Zé®jùNKè³Âö÷F–öããÆ÷F–öâfÇVSÒ$ÔõU4R#îxºÎz¸¾ZëÞk{š¹ŽûÈŽ›Êj~ûÈ“Âö÷F–öãà¢Â÷6VÆV7Cà¢ÂöÆ&VÃà¢ÆÆ&VÂbÖ–cÒ&F—7Æ“ÓÓÒvö&¦V7Brbf7F—fU&–Ö—F—fUÆ6VÖVçCÓÓÒv7–Æ–æFW"r"6Æ73Ò'—f÷BÖÖVçR"F—FÆSÒ.Y»®Zé®š¹Ž8šnŠxni[XÎš¹ŽûÈÎh‰nXZÞY	jÚ>KªN›Êj~YÈn[©^Zé®k{ûÈŽxšžKÙ>Xû>Kˆ®iÉÞŠxnY»îûÈþ[znKˆ¾‹ùÎzk¾ŠxnY»îûÉ¾XZÞY	›Êj~YÈn[©RÇNK‹Ni{n[^KŠÞûÈÅ6†–gN™ÙîYÈnhŠ®™Ú.i¨.KˆÞiJþhÈûÉ¾KˆÞiJþhÈk¹®‹ÚÎh‰nYŽ™˜NûÈ’#à¢Ç6VÆV7B&–ÖÆ&VÃÒ.YÈniûKÙ>iKî{ÚîjùNKè²"§fÇVSÒ&6ÖW&ÓÓÒwF÷wÇÄö&¦V7Bæ†4÷vâ†6&F–æÄö&¦V7D7–Æ–æFW%Æ6VÖVçBÆ6ÖW&’bf7–Æ–æFW%Æ6VÖVçD7V7CÓÓÒtÔõU4Rsö7–Æ–æFW%Æ6VÖVçD7V7C¢td•„TBr"6†ævSÒ&SÓæ6†ævU&–Ö—F—fUÆ6VÖVçD7V7B†RÂv7–Æ–æFW"r’"¦F—6&ÆVCÒ"&–Ö—F—fT†V–v‡DG&gB#à¢Æ÷F–öâfÇVSÒ$d•„TB#îš¹ƒÞy»N[èCÂö÷F–öããÆ÷F–öâfÇVSÒ$”äDUTäDTåB"¦F—6&ÆVCÒ&6ÖW&ÓÒwF÷r#îxºÎz¸¾XØ®[èNš¹ŽûÈŽi[XÎûÈ“Âö÷F–öããÆ÷F–öâfÇVSÒ$ÔõU4R#îxºÎz¸¾XØ®[èNš¹ŽûÈŽ›Êj~ûÈ“Âö÷F–öãà¢Â÷6VÆV7Cà¢ÂöÆ&VÃà¢ÆÆ&VÂbÖ–cÒ&F—7Æ“ÓÓÒvö&¦V7Brbf7F—fU&–Ö—F—fUÆ6VÖVçCÓÓÒv6öæRr"6Æ73Ò'—f÷BÖÖVçR"F—FÆSÒ.Y»®Zé®š¹Žh‰nXZÞY	j~XxnjÚ>KªN›Êj~Zé®k{ûÉ¾šnXØ®[èCûÉ¾xšžKÙ>Xû>Kˆ®šn[	niÉÞŠxnY»îûÈþ[znKˆ¾‹ùÎzk¾ŠxnY»îûÈŽXZÞY	›Êj~YÈn[©RÇNK‹Ni{n[^KŠÞûÈÅ6†–gN™ÙîYÈnhŠ®™Ú.i¨.KˆÞiJþhÈûÉ¾KˆÞiJþhÈk¹®‹ÚÎh‰nYŽ™˜NûÈ’#à¢Ç6VÆV7B&–ÖÆ&VÃÒ.YÈn™J^KÙ>iKî{ÚîjùNKè²"§fÇVSÒ&6öæUÆ6VÖVçD7V7B"6†ævSÒ&SÓæ6†ævU&–Ö—F—fUÆ6VÖVçD7V7B†RÂv6öæRr’#à¢Æ÷F–öâfÇVSÒ$d•„TB#îš¹ƒÞ[©^y»N[èCÂö÷F–öããÆ÷F–öâfÇVSÒ$ÔõU4R#îxºÎz¸¾š¹ŽûÈŽ›Êj~ûÈ“Âö÷F–öãà¢Â÷6VÆV7Cà¢ÂöÆ&VÃà¢Å6VÆV7F–öäÖöFU7G&—bÖ–cÒ%²v&÷‚rÂv6—&6ÆRrÂvÆ76òuÒæ–æ6ÇVFW2‡6VÆV7F–öåFööÄ7F—fR’"§FööÃÒ'6VÆV7F–öåFööÄ7F—fR ¢¦ÖöFVÂ×fÇVSÒ&VffV7F—fU6VÆV7F–öäÖöFR‡6VÆV7F–öåFööÄ7F—fR’"¦6öÖ&–æSÒ'6VÆV7F–öä6öÖ&–æTÆÆ÷vVB‚’"¦F—6&ÆVCÒ'FööÂÓÒw6VÆV7BwÇÂ6VÆV7F–öåFööÄVæ&ÆVE·6VÆV7F–öåFööÄ7F—fUÒ ¢WFFS¦ÖöFVÂ×fÇVSÒ&6†ævU6VÆV7F–öåFööÄÖöFR"óà¢ÆÆ&VÂbÖ–cÒ'6VÆV7D6—&6ÆUFööÂbe²w6VÆV7BrÂv6—&6ÆRuÒæ–æ6ÇVFW2‡FööÂ’"6Æ73Ò'—f÷BÖÖVçR"F—FÆSÒ.hÈ{ºÞYÈŽ˜ž[z^X[~XØ®[èNûÈ„552X8þ{JûÈžûÈÎKˆâ2jŠhXØ®[èNxºÎz¸²#îXØ®[è@¢Æ–çWBG—SÒ&çVÖ&W""&–ÖÆ&VÃÒ.hÈ{ºÞYÈŽ˜žXØ®[èB"Ö–ãÒ#"¦ÖƒÒ$4•$4ÄUõ$D•U5ôÔ‚"7FWÒ#"§fÇVSÒ&6—&6ÆUFööÅ&F—W2"¦F—6&ÆVCÒ'FööÃÓÓÒv6—&6ÆRr"7G–ÆSÒ'v–GFƒ£FVÒ ¢6†ævSÒ&SÓç¶–b‚6†ævT6—&6ÆUFööÅ&F—W2„çVÖ&W"†RçF&vWBçfÇVR’’–RçF&vWBçfÇVSÖ6—&6ÆUFööÅ&F—W7Ò"óãÂöÆ&VÃà¢ÆF—b6Æ73Ò'76R#ãÂöF—cà¢ÆF—b6Æ73Ò'f–Ww÷'BÖ÷fW&Æ’Ö6öçG&öÇ2"&öÆSÒ&w&÷W"&–ÖÆ&VÃÒ.ŠxnXú>Šhny¹b#à¢Æ'WGFöâ¦&–×&W76VCÒ&f6T÷&–VçFF–öâbf6å6†÷tf6T÷&–VçFF–öâ"¦F—6&ÆVCÒ"6å6†÷tf6T÷&–VçFF–öâ ¢6Æ–6³Ò'FövvÆTf6T÷&–VçFF–öâ"F—FÆSÒ.K¸^j8iú^[Ù>X˜Þ{ÙjÎûÉ®‰9Þˆ›.jÚ>™Ú.8{ª.ˆ›.ˆ8Î™Ú""&–ÖÆ&VÃÒ.™Ú.iÉÞY	j8iúR#ãÄ–6öâæÖSÒ&f6T÷&–VçFF–öâ"óãÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦&–×&W76VCÒ&VFvTÖV7W&Töâbf6å6†÷tVFvTÖV7W&R ¢¦F—6&ÆVCÒ"6å6†÷tVFvTÖV7W&WÇÆ'W7—ÇÂçVÖW&–5G&ç6f÷&Ò ¢6Æ–6³Ò"gòæ†4w&"‚’bb†VFvTÖV7W&TöãÒVFvTÖV7W&Töâ’ ¢&–ÖÆ&VÃÒ.i‹îzK®‹ëž™[ò"§F—FÆSÒ&ÖW6ƒòæVFvTÖV7W&T÷fW&Æ“òæ&Æö6·ÇÂ~XéþZx¾{ÙjÎ˜žKŠÞ‹ëž™[þ[ªnûÉ¾izKúîiKžYšŽy¨Nišî˜	®šnx+’rZéîi{ni‹îzK®{¸þjŽZéîy¨N˜žKŠÞ‹ëžXø®y»Ž‹ùî‹ëžûÈŽizXÙ^KØÞ8Y»®Zé®{2þXéŽ{2þjú¾{>K‰NKˆÞh¸nXˆnûÈžûÉ¾X[nK¹nˆØžz‹þi¨.XÎûÈÎKˆÞXižXZ^ZÙŽj2r#ãÄ–6öâæÖSÒ&VFvTÖV7W&R"óãÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦&–×&W76VCÒ&VFvTævÆTöâbf6å6†÷tVFvTævÆR ¢¦F—6&ÆVCÒ"6å6†÷tVFvTævÆWÇÆ'W7—ÇÂçVÖW&–5G&ç6f÷&Ò ¢6Æ–6³Ò"gòæ†4w&"‚’bb†VFvTævÆTöãÒVFvTævÆTöâ’ ¢&–ÖÆ&VÃÒ.i‹îzK®‹ëžZKžŠy""§F—FÆSÒ&ÖW6ƒòæVFvTævÆT÷fW&Æ“òæ&Æö6·ÇÂ~XéþZx¾{ÙjÎ˜žKŠÞXøÎ™Ú.‹ëžy¨N™ÙîZé®Y	KŠN™Ú.k9^{«þZKžŠy.ûÉ¾‹ëžyXÂþ{«òþ™ÙîkX[Ú.izŠû¾i[ûÉ¾KØÞ{ÚîˆØžz‹þi¨.XÂr#ãÄ–6öâæÖSÒ&VFvTævÆR"óãÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦&–×&W76VCÒ&f6T&Vöâbf6å6†÷tf6T&V ¢¦F—6&ÆVCÒ"6å6†÷tf6T&VÇÆ'W7—ÇÂçVÖW&–5G&ç6f÷&Ò ¢6Æ–6³Ò"gòæ†4w&"‚’bb†f6T&VöãÒf6T&Vöâ’ ¢&–ÖÆ&VÃÒ.i‹îzK®™Ú.™Ú.zzò"§F—FÆSÒ&ÖW6ƒòæf6T&V÷fW&Æ“òæ&Æö6·ÇÂ~XéþZx¾{ÙjÎy¨NXéþyIþKˆžŠy.XÉn˜ž™Ú.™Ú.zzþûÉ¾Kˆî‹ëž™[þX[yJŽ[˜:‚þK‰nyXÎYÙj~ûÉ¾KØÞ{ÚîˆØžz‹þi¨.XÎûÈÎKˆÞXižXZ^ZÙŽj2r#ãÄ–6öâæÖSÒ&f6T&V"óãÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦&–×&W76VCÒ&f6TævÆTöâbf6å6†÷tf6TævÆR ¢¦F—6&ÆVCÒ"6å6†÷tf6TævÆWÇÆ'W7—ÇÂçVÖW&–5G&ç6f÷&Ò ¢6Æ–6³Ò"gòæ†4w&"‚’bb†f6TævÆTöãÒf6TævÆTöâ’ ¢&–ÖÆ&VÃÒ.i‹îzK®™Ú.Šy""§F—FÆSÒ&ÖW6ƒòæf6TævÆT÷fW&Æ“òæ&Æö6·ÇÂ~XéþZx¾{ÙjÎ˜žKŠÞ™Ú.y¨N˜	Šy.x+žZKžŠy.ûÈŽ™ÙîZé®Y	(	3ƒ+ûÈÎ™ÙîX{ž™Ú.XøÞŠy.ûÈžûÉ¾[˜:Žh‰nK‰nyXÎ8YË®išþŠy.[ªnXÙ^KØÞûÉ¾KØÞ{ÚîˆØžz‹þi¨.XÂr#ãÄ–6öâæÖSÒ&f6TævÆR"óãÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦&–×&W76VCÒ&VÆVÖVçD–æFW„öâbf6å6†÷tVÆVÖVçD–æFW‚ ¢¦F—6&ÆVCÒ"6å6†÷tVÆVÖVçD–æFW‡ÇÆ'W7—ÇÂçVÖW&–5G&ç6f÷&Ò ¢6Æ–6³Ò"gòæ†4w&"‚’bb†VÆVÖVçD–æFW„öãÒVÆVÖVçD–æFW„öâ’ ¢&–ÖÆ&VÃÒ.‹>Šù^XX>{J{J.[ÉR"§F—FÆSÒ&ÖW6ƒòæVÆVÖVçD–æFW„÷fW&Æ“òæ&Æö6·ÇÂ~‹>Šù^ûÉ®K¸^i‹îzK®XéþZx¾{ÙjÎ[Ù>X˜Þ˜žhºžYùþy¨N[{.˜žXX>{JXéþyIþ{J.[É^ûÉ¾ˆØžz‹þi¨.XÎûÈÎ˜xÞh¹>h™Yî{J.[É^Xúþˆ;ÞXùŽXÉnûÈÎKˆÞXižXZ^ZÙŽj2r#ãÄ–6öâæÖSÒ&VÆVÖVçD–æFW‚"óãÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦&–×&W76VCÒ'fW'FW„æ÷&ÖÇ4öâbf6å6†÷ufW'FW„æ÷&ÖÇ2 ¢¦F—6&ÆVCÒ"6å6†÷ufW'FW„æ÷&ÖÇ7ÇÆ'W7—ÇÂçVÖW&–5G&ç6f÷&Ò ¢6Æ–6³Ò"gòæ†4w&"‚’bb‡fW'FW„æ÷&ÖÇ4öãÒfW'FW„æ÷&ÖÇ4öâ’ ¢&–ÖÆ&VÃÒ.i‹îzK®šnx+žk9^{«ò"F—FÆSÒ.XéþZx¾{ÙjÎy¨NXéþyIþšnx+žk9^{«þY	˜xþûÈŽ‰9Þˆ›.ûÉ¾™ÙîXˆnŠ8"þˆz®Zé®K˜žŠy.k9^{«þûÉ¾ˆØžz‹þiÉþ™{Ni¨.XÎûÈ’#ãÄ–6öâæÖSÒ'fW'FW„æ÷&ÖÂ"óãÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦&–×&W76VCÒ'7Æ—Dæ÷&ÖÇ4öâbf6å6†÷u7Æ—Dæ÷&ÖÇ2 ¢¦F—6&ÆVCÒ"6å6†÷u7Æ—Dæ÷&ÖÇ7ÇÆ'W7—ÇÂçVÖW&–5G&ç6f÷&Ò ¢6Æ–6³Ò"gòæ†4w&"‚’bb‡7Æ—Dæ÷&ÖÇ4öãÒ7Æ—Dæ÷&ÖÇ4öâ’ ¢&–ÖÆ&VÃÒ.i‹îzK®XˆnŠ8.k9^{«ò"F—FÆSÒ.XéþZx¾{ÙjÎXéþyIþ˜	Šy.k9^{«þûÈŽY8{ª.ûÉ¾XÈ^Y
¾Zéî™˜^ˆz®Zé®K˜žŠy.k9^{«þûÉ¾ˆØžz‹þiÉþ™{Ni¨.XÎûÈ’#ãÄ–6öâæÖSÒ'7Æ—Dæ÷&ÖÂ"óãÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"¦&–×&W76VCÒ&f6Tæ÷&ÖÇ4öâbf6å6†÷tf6Tæ÷&ÖÇ2 ¢¦F—6&ÆVCÒ"6å6†÷tf6Tæ÷&ÖÇ7ÇÆ'W7—ÇÂçVÖW&–5G&ç6f÷&Ò ¢6Æ–6³Ò"gòæ†4w&"‚’bb†f6Tæ÷&ÖÇ4öãÒf6Tæ÷&ÖÇ4öâ’ ¢&–ÖÆ&VÃÒ.i‹îzK®™Ú.k9^{«ò"F—FÆSÒ.i‹îzK®XéþZx¾{ÙjÎy¨NXéþyIþ™Ú.k9^{«þY	˜xþûÈŽK‰nyXÎ™[þ[ªnûÈÎXzKÙ^ˆØžz‹þiÉþ™{Ni¨.XÎûÈÎKˆÞXižXZ^ZÙŽj>ûÈ’#ãÄ–6öâæÖSÒ&f6Tæ÷&ÖÂ"óãÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&F—7Æ“ÓÓÒvVF—BrbfÖöFSÓÓÒvbr"G—SÒ&'WGFöâ"6Æ73Ò'f–Ww÷'BÖæF—fRÖVFvR×FövvÆR ¢¦&–×&W76VCÒ&f6T6VçFW$öâ ¢¦F—6&ÆVCÒ"6å6†÷tf6T6VçFW'ÇÇ‡&—ÇÇ6†F–ærÓÒu4ôÄ”BwÇÆ'W7—ÇÇ&Wf–Wv–æwÇÂçVÖW&–5G&ç6f÷&Ò ¢&–ÖÆ&VÃÒ.i‹îzK®™Ú.KŠÞ[ø>ûÈŽZéî[ø>ûÈ’ ¢§F—FÆSÒ'‡&“ò~z›þ˜þ˜žhºž[Ë®X‹ni‹îzK®XúþjŽZéîy¨NXéþZx¾™Ú.KŠÞ[ø>ûÉ¾KùÞhÈZéî[ø>KŠÞ[ø>Šëî{Úâs§6†F–ærÓÒu4ôÄ”Bsò~Zéî[ø>jŠ[ÈþiJþhÈxºÎz¸¾™Ú.KŠÞ[ø>Šëî{Úâs¢6å6†÷tf6T6VçFW#ò~XéþZx¾™Ú.KŠÞ[ø>i[hÚîiÊ®jŽZéâs¢~i‹îzK®XéþZx¾™Ú.KŠÞ[ø>ûÈ„&ÆVæFW"6VçFW.ûÉ¾Zéî[ø>˜îhÊyIþiXŽûÉ¾K¸^{Ùš^i‹îzK®ûÈÎKˆÞXižXZ^ZÙŽj>ûÈ’r ¢6Æ–6³Ò&6å6†÷tf6T6VçFW"bbgòæ†4w&"‚’bb†f6T6VçFW$öãÒf6T6VçFW$öâ’#îKŠÞ[ø3Âö'WGFöãà¢Æ'WGFöâ¦&–×&W76VCÒ&w&–B"6Æ–6³Ò&w&–CÒw&–B"F—FÆSÒ.{ÙjÂ"&–ÖÆ&VÃÒ.{ÙjÎŠhny¹b#ãÄ–6öâæÖSÒ&w&–B"óãÂö'WGFöãà¢Æ'WGFöâ¦&–×&W76VCÒ'v—&R"6Æ–6³Ò'v—&SÒv—&R"§F—FÆSÒ&F—7Æ“ÓÓÒvVF—BrbfæF—fTVFvT÷fW&Æ“ò~XzKÙ^[ˆ>{«þŠhny¹nûÉ¾‹ëžj~Šë˜x~yJŽXéþyIþZInYÈŽûÈÎhê^{ÉÞûÉîX	.Šy.iØ>˜xÞûÉîh©Žyy^ûÉî™I‹ë’s¢~XzKÙ^[ˆ>{«þŠhny¹nûÉ¾iz~Šø®ijÞˆ›.ûÉ®™Ù.ˆ›.™I‹ëž8{ª.ˆ›%Unhê^{ÉÞ8{J¾ˆ›.™I‹ëžûÈ¾hê^{ÉÞûÉ¾iÊ®j~™I‹ë’þhê^{ÉÞy¨N‹ëžY8{ª.h©Žyy^8‰9Þˆ›.X	.Šy.iØ>˜xÞ8"r"&–ÖÆ&VÃÒ.{«þjb#ãÄ–6öâæÖSÒ'7F6²"óãÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"G—SÒ&'WGFöâ"6Æ73Ò'f–Ww÷'BÖæF—fRÖVFvR×FövvÆR"¦&–×&W76VCÒ&æF—fTVFvT÷fW&Æ’ ¢&–ÖÆ&VÃÒ.XéþyIþ‹ëžj~ŠëZInYÈ‚"¦F—6&ÆVCÒ&'W7—ÇÇ&Wf–Wv–æwÇÂçVÖW&–5G&ç6f÷&Ò ¢F—FÆSÒ.XéþyIþ‹ëžj~ŠëZInYÈŽûÈŽ‹ëž˜žhºž8šnx+žzºþx+žk‰XùŽ8kK¾Xª‚þ˜žKŠÞ™Ú.y¨NYŽ‹ëžXh^{«þûÈžûÉ¾X[>™zÞXúþh.ZHÞiz~ZHÞYŽ{J¾Šø®ijÞ8.Xú®iKžXùŽ[Ù>X˜Þ{Ùš^i‹îzK®ûÈÎKˆÞXižXZ^ZÙŽj>8" ¢6Æ–6³Ò"gòæ†4w&"‚’bb†æF—fTVFvT÷fW&Æ“ÒæF—fTVFvT÷fW&Æ’’#î‹ëžj~ŠëÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"G—SÒ&'WGFöâ"6Æ73Ò'f–Ww÷'BÖæF—fRÖVFvR×FövvÆR ¢¦&–×&W76VCÒ&æF—fTVFvT7&V6Rbf6å6†÷tæF—fTVFvT7&V6R ¢¦F—6&ÆVCÒ"6å6†÷tæF—fTVFvT7&V6WÇÆ'W7—ÇÇ&Wf–Wv–æwÇÂçVÖW&–5G&ç6f÷&Ò ¢&–ÖÆ&VÃÒ.i‹îzK®‹ëžh©ŽyyR ¢§F—FÆSÒ"æF—fTVFvT÷fW&Æ“ò~K¸^XéþyIþ‹ëžj~ŠëjŠ[ÈþiJþhÈxºÎz¸¾h©Žyy^i‹îzK¢s¢6å6†÷tæF—fTVFvT7&V6Sò~XéþZx¾‹ëžh©Žyy^i[hÚîiÊ®jŽZéâs¢~i‹îzK®XéþZx¾‹ëžh©Žyy^ûÈ„&ÆVæFW"7&V6W>ûÉ¾šnx+žh©Žyy^yKxºÎz¸¾XéþyIþx+žŠhny¹ni‹îzK®ûÈÎKˆÞXù~jÚN[ÈX[>[ÛY8ÞûÉ¾KˆÞXižXZ^ZÙŽj>ûÈ’r ¢6Æ–6³Ò&6å6†÷tæF—fTVFvT7&V6Rbbgòæ†4w&"‚’bb†æF—fTVFvT7&V6SÒæF—fTVFvT7&V6R’#îh©ŽyySÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"G—SÒ&'WGFöâ"6Æ73Ò'f–Ww÷'BÖæF—fRÖVFvR×FövvÆR ¢¦&–×&W76VCÒ&æF—fTVFvU6†'bf6å6†÷tæF—fTVFvU6†' ¢¦F—6&ÆVCÒ"6å6†÷tæF—fTVFvU6†'ÇÆ'W7—ÇÇ&Wf–Wv–æwÇÂçVÖW&–5G&ç6f÷&Ò ¢&–ÖÆ&VÃÒ.i‹îzK®™I‹ë’ ¢§F—FÆSÒ"æF—fTVFvT÷fW&Æ“ò~K¸^XéþyIþ‹ëžj~ŠëjŠ[ÈþiJþhÈxºÎz¸¾™I‹ëži‹îzK¢s¢6å6†÷tæF—fTVFvU6†'ò~XéþZx¾™I‹ëži[hÚîiÊ®jŽZéâs¢~i‹îzK®XéþZx¾™I‹ëžûÈ„&ÆVæFW"6†'ûÉ¾KˆÞKúîiKž‹ëž[îh
~ûÉ¾K¸^{Ùš^i‹îzK®ûÈÎKˆÞXižXZ^ZÙŽj>ûÈ’r ¢6Æ–6³Ò&6å6†÷tæF—fTVFvU6†'bbgòæ†4w&"‚’bb†æF—fTVFvU6†'ÒæF—fTVFvU6†'’#î™I‹ë“Âö'WGFöãà¢Æ'WGFöâbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"G—SÒ&'WGFöâ"6Æ73Ò'f–Ww÷'BÖæF—fRÖVFvR×FövvÆR ¢¦&–×&W76VCÒ&æF—fTVFvT&WfVÅvV–v‡Bbf6å6†÷tæF—fTVFvT&WfVÅvV–v‡B ¢¦F—6&ÆVCÒ"6å6†÷tæF—fTVFvT&WfVÅvV–v‡GÇÆ'W7—ÇÇ&Wf–Wv–æwÇÂçVÖW&–5G&ç6f÷&Ò ¢&–ÖÆ&VÃÒ.i‹îzK®‹ëžX	.Šy.iØ>˜xÒ ¢§F—FÆSÒ"æF—fTVFvT÷fW&Æ“ò~K¸^XéþyIþ‹ëžj~ŠëjŠ[ÈþiJþhÈxºÎz¸¾X	.Šy.iØ>˜xÞi‹îzK¢s¢6å6†÷tæF—fTVFvT&WfVÅvV–v‡Cò~XéþZx¾‹ëžX	.Šy.iØ>˜xÞi[hÚîiÊ®jŽZéâs¢~i‹îzK®XéþZx¾‹ëžX	.Šy.iØ>˜xÞûÈ„&ÆVæFW"&WfVÎûÉ¾KˆÞ[ÛY8Þh©Žyy^8™I‹ëž8hê^{ÉÞh‰n˜žXË®ûÉ¾K¸^{Ùš^i‹îzK®ûÈÎKˆÞXižXZ^ZÙŽj>ûÈ’r ¢6Æ–6³Ò&6å6†÷tæF—fTVFvT&WfVÅvV–v‡Bbbgòæ†4w&"‚’bb†æF—fTVFvT&WfVÅvV–v‡CÒæF—fTVFvT&WfVÅvV–v‡B’#îX	.Šy.iØ>˜xÓÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"G—SÒ&'WGFöâ"6Æ73Ò'f–Ww÷'BÖæF—fRÖVFvR×FövvÆR ¢¦&–×&W76VCÒ&æF—fTVFvU6VÒbf6å6†÷tæF—fTVFvU6VÒ ¢¦F—6&ÆVCÒ"6å6†÷tæF—fTVFvU6V×ÇÆ'W7—ÇÇ&Wf–Wv–æwÇÂçVÖW&–5G&ç6f÷&Ò ¢&–ÖÆ&VÃÒ.i‹îzK¢Ubhê^{ÉÒ ¢§F—FÆSÒ"æF—fTVFvT÷fW&Æ“ò~K¸^XéþyIþ‹ëžj~ŠëjŠ[ÈþiJþhÈxºÎz¸²Ubhê^{ÉÞi‹îzK¢s¢6å6†÷tæF—fTVFvU6VÓò~XéþZx²Ubhê^{ÉÞi[hÚîiÊ®jŽZéâs¢~i‹îzK®XéþZx²Ubhê^{ÉÞûÈ„&ÆVæFW"6V×>ûÉ¾KˆÞKúîiK’Ubh‰n‹ëž[îh
~ûÉ¾K¸^{Ùš^i‹îzK®ûÈÎKˆÞXižXZ^ZÙŽj>ûÈ’r ¢6Æ–6³Ò&6å6†÷tæF—fTVFvU6VÒbbgòæ†4w&"‚’bb†æF—fTVFvU6VÓÒæF—fTVFvU6VÒ’#îhê^{ÉÓÂö'WGFöãà¢ÂöF—cà¢ÆÆ&VÂbÖ–cÒ&F—7Æ“ÓÓÒvVF—Brbb†VFvTÖV7W&Töâbf6å6†÷tVFvTÖV7W&WÇÆf6T&Vöâbf6å6†÷tf6T&VÇÆVFvTævÆTöâbf6å6†÷tVFvTævÆWÇÆf6TævÆTöâbf6å6†÷tf6TævÆR’"6Æ73Ò'—f÷BÖÖVçR"F—FÆSÒ.‹ëž™[þ8‹ëžZKžŠy.8™Ú.™Ú.zzþKˆî™Ú.Šy.X[yJŽkX¾˜xþYÙj~z›®™{NûÉ¾K¸^iKžXùŽ{Ùš^i‹îzK¢#à¢Ç6VÆV7B¦&–ÖÆ&VÃÒ&ÖV7W&VÖVçE76TÆ&VÂ"§fÇVSÒ&VFvTÖV7W&U76R"¦F—6&ÆVCÒ&'W7—ÇÂçVÖW&–5G&ç6f÷&Ò ¢6†ævSÒ&SÓç¶–b‚gòæ†4w&"‚’–VFvTÖV7W&U76SÖRçF&vWBçfÇVS¶VÇ6RRçF&vWBçfÇVSÖVFvTÖV7W&U76WÒ#à¢Æ÷F–öâfÇVSÒ$Äô4Â#ç·¶ÖV7W&VÖVçE76TÆ&VÂç&WÆ6R‚~kX¾˜xþYÙj~z›®™{BrÂrr—ÇÂ~kX¾˜xòw×ÞûÉ®[˜:ƒÂö÷F–öããÆ÷F–öâfÇVSÒ$tÄô$Â#ç·¶ÖV7W&VÖVçE76TÆ&VÂç&WÆ6R‚~kX¾˜xþYÙj~z›®™{BrÂrr—ÇÂ~kX¾˜xòw×ÞûÉ®K‰nyXÃÂö÷F–öãà¢Â÷6VÆV7Cà¢ÂöÆ&VÃà¢ÆÆ&VÂbÖ–cÒ&F—7Æ“ÓÓÒvVF—Brbb‡6†÷tf6Tæ÷&ÖÄÆVæwF‡ÇÇ6†÷ufW'FW„æ÷&ÖÄÆVæwF‡ÇÇ6†÷u7Æ—Dæ÷&ÖÄÆVæwF‚’"6Æ73Ò'—f÷BÖÖVçR ¢F—FÆSÒ.šnx+ž8XˆnŠ8.8™Ú.k9^{«þX[yJŽK‰nyXÎ™[þ[ªnûÈ„&ÆVæFW.XÙ^KØÞûÈžûÉ¾K¸^{Ùš^i‹îzK®ûÈÎKˆÞKùÞZÙŽûÉ¾ˆØžz‹þiÉþ™{Ni¨.XÂ#îk9^{«þ™[þ[ª`¢Æ–çWB¦&–ÖÆ&VÃÒ&æ÷&ÖÄÆVæwF„Æ&VÂ"G—SÒ&çVÖ&W""¦Ö–ãÒ$d4Uôäõ$ÔÅôÄTäuD…ôÔ”â"¦ÖƒÒ$d4Uôäõ$ÔÅôÄTäuD…ôÔ‚"7FWÒ&ç’ ¢§fÇVSÒ&f6Tæ÷&ÖÄÆVæwF‚"¦F—6&ÆVCÒ&'W7—ÇÂçVÖW&–5G&ç6f÷&Ò"6†ævSÒ&6†ævTf6Tæ÷&ÖÄÆVæwF‚"7G–ÆSÒ'v–GFƒ£Bã†VÒ#à¢ÂöÆ&VÃà¢Æ'WGFöâbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"6Æ73Ò'f–Ww÷'B×‡&’×FövvÆR"¦&–×&W76VCÒ'‡&’"&–ÖÆ&VÃÒ.z›þ˜þ˜žhº’"F—FÆSÒ.z›þ˜þ˜žhº’ÇBµ¢"6Æ–6³Ò'‡&“Ò‡&’#ãÄ–6öâæÖSÒ'‡&’"óãÂö'WGFöãà¢Æ'WGFöâ6Æ73Ò'6†FRÖÖVçR×G&–vvW""6Æ–6³Ò&÷Vå6†FTÖVçR‚FWfVçBæ7W'&VçEF&vWB’"¦F—6&ÆVCÒ&–ä6ÖW&ÇÇ&Wf–Wv–ær"&–ÖÆ&VÃÒ.ŠxnXú>yØˆ›""F—FÆSÒ.ŠxnXú>yØˆ›.š[ÎˆùÎXÙR¢#å£Âö'WGFöãà¢ÆF—b6Æ73Ò'f–Ww÷'B×6†F–ær×7G&—"&öÆSÒ&w&÷W"&–ÖÆ&VÃÒ.ŠxnXú>yØˆ›.jŠ[Èò#à¢Æ'WGFöâbÖf÷#Ò'6Æ÷B–â6†FU6Æ÷G2"¦¶W“Ò'6Æ÷BçfÇVR"G—SÒ&'WGFöâ"6Æ73Ò'6†FRÖÖöFR"¦6Æ73Ò"w6†FRÖÖöFRÒr·6Æ÷BçfÇVRçFôÆ÷vW$66R‚’ ¢¦&–ÖÆ&VÃÒ'6Æ÷BæÆ&VÂ"¦&–×&W76VCÒ'6Æ÷BæVæ&ÆVC÷6†F–æsÓÓ×6Æ÷BçfÇVS§VæFVf–æVB ¢§F—FÆSÒ'6Æ÷BæÆ&VÂ²‡6Æ÷BæVæ&ÆVCòrs¢~ûÈŽiÊ®ZéîxëûÈ’r’ ¢¦F—6&ÆVCÒ"6Æ÷BæVæ&ÆVGÇÆ–ä6ÖW&ÇÇ&Wf–Wv–æwÇÆ'W7—ÇÂçVÖW&–5G&ç6f÷&×ÇÇFööÃÓÓÒv&÷‚wÇÇFööÃÓÓÒvÆö÷wÇÂgòæ†4w&"‚’ ¢6Æ–6³Ò'6Æ÷BæVæ&ÆVBbb–ä6ÖW&bb&Wf–Wv–ærbb'W7’bbçVÖW&–5G&ç6f÷&ÒbgFööÂÓÒv&÷‚rbgFööÂÓÒvÆö÷rbbgòæ†4w&"‚’bg6WE6†F–ær‡6Æ÷BçfÇVR’#à¢Ä–6öâ¦æÖSÒ'µt•$Te$ÔS¢w6†FUv—&RrÅ4ôÄ”C¢w6†FU6öÆ–BrÄÔDU$”Ã¢w6†FTÖFW&–ÂrÅ$TäDU$TC¢w6†FU&VæFW&VBwÕ·6Æ÷BçfÇVUÒ"óà¢Âö'WGFöãà¢ÄF–Æöu&ö÷B¦÷VãÒ'6öÆ–D6öÆ÷$÷Vâ"WFFS¦÷VãÒ'6WE6öÆ–D6öÆ÷$÷Vâ#à¢ÄF–ÆöuG&–vvW"6Æ73Ò'7V&R6†FR×6WGF–æw2×G&–vvW""¦F—6&ÆVCÒ"6ä÷Vå6öÆ–D6öÆ÷%6WGF–æw2"&–ÖÆ&VÃÒ.Zéî[ø>š)Îˆ›.Šëî{Úâ"F—FÆSÒ.Zéî[ø>š)Îˆ›.Šëî{ÚîûÈŽ™ÙîiÙ‹JŽk‹.iù>ûÈ’#ãÄ–6öâæÖSÒ&6†Wg&öâ"§6—¦SÒ#""óãÂôF–ÆöuG&–vvW#à¢ÄF–Æöu÷'FÃãÄF–Æöt÷fW&Æ’6Æ73Ò'fV–Â6öÆ–BÖ6öÆ÷"×fV–Â"óà¢ÄF–Æöt6öçFVçB6Æ73Ò&†VÇ6†FRÖÆ—7B6öÆ–BÖ6öÆ÷"ÖF–Æör#à¢ÄF–ÆöuF—FÆSîZéî[ø>š)Îˆ›.Šëî{ÚãÂôF–ÆöuF—FÆSà¢ÄF–ÆötFW67&—F–öãîK¸^iKžXùŽ{Ùš^Zéî[ø>ŠxnXú>ûÈÎKˆÞXižXZR&ÆVæFW"ZÙŽj>8#ÂôF–ÆötFW67&—F–öãà¢Ç6Æ73Ò'6öÆ–BÖ6öÆ÷"×&÷r#ãÆÆ&VÃîZéî[ø>š)Îˆ›.{¾Yè°¢Ç6VÆV7B&–ÖÆ&VÃÒ.Zéî[ø>š)Îˆ›.{¾Yè²"§fÇVSÒ'6öÆ–D6öÆ÷%G—R"6†ævSÒ'6WE6öÆ–D6öÆ÷%G—R#à¢Æ÷F–öâfÇVSÒ%4”ätÄR#îXÙ^ˆ›.ûÈŽxˆ›.ûÈ“Âö÷F–öãà¢Æ÷F–öâfÇVSÒ$ÔDU$”Â#îiÙ‹JŽi‹îzK®ˆ›#Âö÷F–öãà¢Â÷6VÆV7Cà¢ÂöÆ&VÃãÂ÷à¢Ç6Æ73Ò&†–çB#ç··6öÆ–D6öÆ÷%&V6öç×ÓÂ÷à¢ÄF–Æöt6Æ÷6R2Ö6†–ÆCãÆ'WGFöâG—SÒ&'WGFöâ#îX[>™zÓÂö'WGFöããÂôF–Æöt6Æ÷6Sà¢ÂôF–Æöt6öçFVçCà¢ÂôF–Æöu÷'FÃà¢ÂôF–Æöu&ö÷Cà¢ÂöF—cà¢Æ'WGFöâ6Æ–6³Ò'FövvÆU&ö¦V7F–öâ"F—FÆSÒ.˜þŠxnûÈþjÚ>KªB#ç··&ö¦V7F–öãÓÓÒwW'7sò~˜þŠxbs¢~jÚ>KªBw×ÓÂö'WGFöãà¢ÂöF—cà¢ÆF—b6Æ73Ò&6çf6&V"¦6Æ73Ò'²w6–FV&"×f—6–&ÆRs§6†÷uf–Ww÷'E6–FV&'Ò"§7G–ÆSÒ'²rÒÖÖöFVÂ×6–FV&"×6—¦Rs§f–Ww÷'E&Vv–öç2çv–GF‚²w‚wÒ#à¢ÆF—b6Æ73Ò'f–Wr"&VcÒ&†÷7B"ö–çFW&F÷vâæ6GW&SÒ&6æ6VÄÖFW&–Å6Æ÷E&VDg&öÕf–Ww÷'B"¶W–F÷vâæ6GW&SÒ&6æ6VÄÖFW&–Å6Æ÷E&VDg&öÕf–Ww÷'B"ö–çFW&Ö÷fSÒ'&VÖVÖ&W%6æö–çFW""ö–çFW&ÆVfSÒ&6ÆV%6æö–çFW"#ãÂöF—cà¢ÆF—bbÖ–cÒ'6†F–æsÓÓÒtÔDU$”Âr"6Æ73Ò&ÖFW&–Â×&Wf–Wr×7FGW2"&öÆSÒ'7FGW2"§F—FÆSÒ&ÖFW&–Å&Wf–WtÖW76vR ¢7G–ÆSÒ'÷6—F–öã¦'6öÇWFS¶ÆVgC£‡ƒ¶&÷GFöÓ£‡ƒ¶Ö‚×v–GFƒ£sRS·ö–çFW"ÖWfVçG3¦æöæS·¢Ö–æFWƒ£C¶&6¶w&÷VæC¢3#ƒ#ƒ#†F3·FF–æs£7‚gƒ¶6öÆ÷#¢6VVS¶föçB×6—¦S£ƒ¶&÷&FW"×&F—W3£7‚#â·¶ÖFW&–Å&Wf–WtÖW76vWÇÂ~iÙ‹JŽš(NŠxŽi¨.Y¹î˜XéþZx¾ŠŽ™Ú"w×ÒÂöF—cà¢ÄG&÷F÷väÖVçU&ö÷BbÖÖöFVÃ¦÷VãÒ&ÖW6„6öçFW‡D÷Vâ#à¢ÄG&÷F÷väÖVçUG&–vvW"2Ö6†–ÆCà¢Æ'WGFöâ6Æ73Ò&ÖW6‚Ö6öçFW‡BÖæ6†÷""G—SÒ&'WGFöâ"F&–æFWƒÒ"Ó"§7G–ÆSÒ&ÖW6„6öçFW‡E7G–ÆR"&–ÖÆ&VÃÒ.{Én‹é{ÙjÎKˆ®Kˆ¾ih~ˆùÎXÙR#ãÂö'WGFöãà¢ÂôG&÷F÷väÖVçUG&–vvW#à¢ÄG&÷F÷väÖVçU÷'FÃà¢ÄG&÷F÷väÖVçT6öçFVçB&–ÖÆ&VÃÒ.{Én‹é{ÙjÎKˆ®Kˆ¾ih~ˆùÎXÙR"6Æ73Ò'÷ÖW6‚Ö6öçFW‡BÖÖVçR"6–FSÒ&&÷GFöÒ"Æ–vãÒ'7F'B ¢§6–FRÖöfg6WCÒ#""¦6öÆÆ—6–öâÖ&÷VæF'“Ò&†÷7BÇÂVæFVf–æVB"¦6öÆÆ—6–öâ×FF–æsÒ#‚"6Æ÷6RÖWFòÖfö7W3Ò&6öçFW‡E&WGW&äfö7W2#à¢ÄG&÷F÷väÖVçTÆ&VÂ6Æ73Ò&ÖW6‚Ö6öçFW‡B×F—FÆR#ç·¶ÖW6„6öçFW‡EF—FÆW×ÓÂôG&÷F÷väÖVçTÆ&VÃà¢ÄG&÷F÷väÖVçT—FVÒbÖf÷#Ò&—FVÒ–âÖW6„6öçFW‡D—FV×2"¦¶W“Ò&—FVÒæ–B"¦F—6&ÆVCÒ"—FVÒæVæ&ÆVB ¢6VÆV7CÒ&ÆVæ6„ÖW6„6öçFW‡B†—FVÒæ–B’#ç·¶—FVÒæÆ&VÇ×ÒÆ¶&BbÖ–cÒ&—FVÒç6†÷'F7WB#ç·¶—FVÒç6†÷'F7WG×ÓÂö¶&CãÂôG&÷F÷väÖVçT—FVÓà¢ÂôG&÷F÷väÖVçT6öçFVçCà¢ÂôG&÷F÷väÖVçU÷'FÃà¢ÂôG&÷F÷väÖVçU&ö÷Cà¢Åf–Ww÷'D–æfò§f–WsÒ&6ÖW&"§&ö¦V7F–öãÒ'&ö¦V7F–öâ"¦–âÖ6ÖW&Ò&–ä6ÖW&"¦6ÖW&ÖæÖSÒ&g&ÖT6ÖW&òææÖWÇÂrr"¦6ÖW&×G—SÒ&g&ÖT6ÖW&òçG—WÇÂrr ¢¦Æö6ÃÒ"Æö6ÅF&vWB"§&Wf–Wv–æsÒ'&Wf–Wv–ær"¦VF—F–æsÒ&F—7Æ“ÓÓÒvVF—Br"§66VæRÖæÖSÒ'7FFSòç66VæWÇÂrr ¢¦g&ÖSÒ'6†÷väg&ÖSóò‡7FFSòçF–ÖVÆ–æS÷7FFRçF–ÖVÆ–æRæg&ÖR²‡7FFRçF–ÖVÆ–æRç7V&g&ÖSóó“¦çVÆÂ’"¦7F—fRÖæÖSÒ&7F—fTæÖWÇÂrr"¦7F—fR×6VÆV7FVCÒ"–6¶VDæÖR#à¢ÄÖW6…w&—FTæ÷F–6R¦æ÷F–6SÒ&ÖW6…&VFöæÇ”æ÷F–6R"f&–çCÒ'f–Ww÷'B"óà¢Âõf–Ww÷'D–æfóà¢ÆF—bbÖ–cÒ&–ä6ÖW&"6Æ73Ò'G&–Ò×FööÇ2"&–ÖÆ&VÃÒ.K¸^‹>i[NXùnišþyK¾jb#à¢Æ'WGFöâ&–ÖÆ&VÃÒ.{Êž[þyK¾jb"6Æ–6³Ò'gòæf–ÆÔ7F–öâƒóã"’#î(‰#Âö'WGFöãà¢Æ'WGFöâ&–ÖÆ&VÃÒ.iKîZJ~yK¾jb"6Æ–6³Ò'gòæf–ÆÔ7F–öâƒã"’#â³Âö'WGFöãà¢Æ'WGFöâ&–ÖÆ&VÃÒ.˜xÞ{ÚîyK¾jb"6Æ–6³Ò'gòæf–ÆÔ7F–öâ‚w&W6WBr’#î˜.[©CÂö'WGFöãà¢ÂöF—cà¢ÆF—b6Æ73Ò'FööÇ6Fö6²"bÖ–cÒ'f–Ww÷'E&Vv–öç2çFööÆ&"bb–ä6ÖW&bb&Wf–Wv–ær"&–ÖÆ&VÃÒ.ŠxnXú>[z^X[~jò#à¢Å6VÆV7F–öåFööÄw&÷W¦7F—fSÒ'6VÆV7F–öåFööÄ7F—fR"¦Væ&ÆVCÒ'6VÆV7F–öåFööÄVæ&ÆVB"6VÆV7CÒ'7v—F6…6VÆV7F–öåFööÂ"óà¢ÇFV×ÆFRbÖ–cÒ&F—7Æ“ÓÓÒvö&¦V7Br#à¢Æ'WGFöâG—SÒ&'WGFöâ"¦F—6&ÆVCÒ"6åÆ6T7W'6÷'ÇÇFööÂÓÒw6VÆV7Br"6Æ–6³Ò&VF—D7W'6÷$F–Æör"&–ÖÆ&VÃÒ#4Bk‹Žj~YÙj~[z^X[r"F—FÆSÒ#4Bk‹Žj~ûÉ®‹é>XZ^K‰nyXÎYÙj~ûÈ…6†–gB¾Xû>™JîXúþiKî{Úîk‹Žj~ûÈ’#ãÄ–6öâæÖSÒ&7W'6÷""óãÂö'WGFöãà¢Æ'WGFöâ6Æ73Ò'FööÆ&"Öw&÷W×7F'B"G—SÒ&'WGFöâ"¦F—6&ÆVCÒ"ö&¦V7Dw&$VÆ–v–&ÆR‚’"¦&–×&W76VCÒ'FööÃÓÓÒvÖ÷fRr"6Æ–6³Ò'FööÃÒvÖ÷fRr ¢&–ÖÆ&VÃÒ.z{¾XªŽZûž‹ûÈŽK‰nyXÎ‹ÛNh˜¾iøNûÈ’"§F—FÆSÒ&ÖW6ƒòæö&¦V7Dw&$&Æö6·ÇÂ~z{¾XªŽ[z^X[~ûÉ®h¹nXªŽK‰nyXÂ‚õ’õ¢‹ÛNh˜¾iøNûÈÎiÛî[ÈzîŠêNûÈÄW62XùnkhŽûÉ´âKê~jþh‰n[îh
~KŠÞ‹é>XZ^YÙjrr#ãÄ–6öâæÖSÒ&Ö÷fR"óãÂö'WGFöãà¢Æ'WGFöâG—SÒ&'WGFöâ"¦F—6&ÆVCÒ"ö&¦V7Dw&$VÆ–v–&ÆR‚w&÷FFRr’"¦&–×&W76VCÒ'FööÃÓÓÒw&÷FFRr"6Æ–6³Ò'FööÃÒw&÷FFRr ¢&–ÖÆ&VÃÒ.ix¾‹ÚÎZûž‹ûÈŽK‰nyXÎ‹ÛNYÈnxêþûÈ’"§F—FÆSÒ&ÖW6ƒòæö&¦V7E&÷FFT&Æö6·ÇÂ~ix¾‹ÚÎ[z^X[~ûÉ®h¹nXªŽK‰nyXÂ‚õ’õ¢h‰nZInKê~ŠxnY	YÈnxêþûÈÎ{¹^xšžKÙ>Xéþx+žûÈÎiÛî[ÈzîŠêNûÈÄW62XùnkhŽûÉ´âKê~jþh‰n[îh
~KŠÞ‹é>XZ^Šy.[ªbr#ãÄ–6öâæÖSÒ'&÷FFR"óãÂö'WGFöãà¢Æ'WGFöâG—SÒ&'WGFöâ"¦F—6&ÆVCÒ"ö&¦V7Dw&$VÆ–v–&ÆR‚w66ÆRr’"¦&–×&W76VCÒ'FööÃÓÓÒw66ÆRr"6Æ–6³Ò&7F—fFTö&¦V7E66ÆUFööÂ ¢&–ÖÆ&VÃÒ.{ÊžiKîZûž‹ûÈŽK‰nyXÎ‹ÛNh˜¾iøNûÈ’"§F—FÆSÒ&ö&¦V7E66ÆUFööÅF—#ãÄ–6öâæÖSÒ'66ÆR"óãÂö'WGFöãà¢Å&–Ö—F—fUÆ6VÖVçEFööÄw&÷W¦Væ&ÆVCÒ&7V&UÆ6VÖVçDf–Æ&ÆR"¦7F—fSÒ&7F—fU&–Ö—F—fUÆ6VÖVçB"¦g&öçB×f–WsÒ&6ÖW&ÓÓÒvg&öçBr"§&–v‡B×f–WsÒ&6ÖW&ÓÓÒw6–FRr"¦&6²×f–WsÒ&6ÖW&ÓÓÒv&6²r"¦ÆVgB×f–WsÒ&6ÖW&ÓÓÒvÆVgBr"¦&÷GFöÒ×f–WsÒ&6ÖW&ÓÓÒv&÷GFöÒr"¦ö&¦V7BÖ¶–æG3Ò&ö&¦V7E&–Ö—F—fUÆ6VÖVçD¶–æG2"'VãÒ&7F—fFT7V&UÆ6VÖVçB"óà¢Â÷FV×ÆFSà¢ÇFV×ÆFRbÖVÇ6Sà¢Æ'WGFöâ6Æ73Ò'FööÆ&"Öw&÷W×7F'B"¦&–×&W76VCÒ'FööÃÓÓÒvÖ÷fRr"¦F—6&ÆVCÒ"w&—F&ÆR"6Æ–6³Ò'6WEFööÂ‚vÖ÷fRr’"&–ÖÆ&VÃÒ.z{¾XªŽh˜¾iøB"F—FÆSÒ.z{¾Xª‚r#ãÄ–6öâæÖSÒ&Ö÷fR"óãÂö'WGFöãà¢Æ'WGFöâ¦&–×&W76VCÒ'FööÃÓÓÒw&÷FFRr"¦F—6&ÆVCÒ"VF—DÆ–æV%FööÄf–Æ&ÆR"6Æ–6³Ò&7F—fFTVF—DÆ–æV%FööÂ‚w&÷FFRr’ ¢&–ÖÆ&VÃÒ.{Én‹éix¾‹ÚÎûÈŽK‰nyXÎ‹ÛNYÈnxêþûÈ’"F—FÆSÒ.XXŽY
þyJŽûÈÎXhÞ˜žXùn{ÙjÎXX>{JûÉ®h¹nXªŽK‰nyXÂ‚õ’õ¢YÈnxêþûÈÎ{¹^˜žhºžKŠÞ[ø>h‰c4Nk‹Žj~ûÉ¾iÛî[ÈzîŠêNûÈÄW6>XùnkhŽ8.[˜:Ž‹ÛNKÛþyJ‚"Yî‹ùî{ºÞhÈžKŠNjÊ‹ÛN™Jâ#ãÄ–6öâæÖSÒ'&÷FFR"óãÂö'WGFöãà¢Æ'WGFöâ¦&–×&W76VCÒ'FööÃÓÓÒw66ÆRr"¦F—6&ÆVCÒ"VF—DÆ–æV%FööÄf–Æ&ÆR"6Æ–6³Ò&7F—fFTVF—DÆ–æV%FööÂ‚w66ÆRr’ ¢&–ÖÆ&VÃÒ.{Én‹é{ÊžiKîûÈŽK‰nyXÎ‹ÛNh˜¾iøNûÈ’"F—FÆSÒ.XXŽY
þyJŽûÈÎXhÞ˜žXùn{ÙjÎXX>{JûÉ®y›Þˆ›.KŠÞ[ø>YØ~XÈ{ÊžiKîûÈÎK‰nyXÂ‚õ’õ¢h˜¾iøNXúþ‹zŽ‹ø~iê.‹ÛN‹ù¾ŠÎ[ŠnzÊnXû~{ÊžiKîûÉ¾iJþhÈ˜žhºžKŠÞ[ø>h‰c4Nk‹Žj~ûÈÎiÛî[ÈzîŠêN8.[˜:Ž‹ÛNKÛþyJ‚2Yî‹ùî{ºÞhÈžKŠNjÊ‹ÛN™Jâ#ãÄ–6öâæÖSÒ'66ÆR"óãÂö'WGFöãà¢ÄW‡G'VFUFööÄw&÷W6Æ73Ò'FööÆ&"Öw&÷W×7F'B"¦7F—fSÒ'FööÃÓÓÒvW‡G'VFRr"¦ÖVçRÖVæ&ÆVCÒ&W‡G'VFTw&÷WÖVçTVæ&ÆVB ¢¦Væ&ÆVCÒ&W‡G'VFTw&÷WVæ&ÆVB"§&V6öç3Ò&W‡G'VFTw&÷W&V6öç2"'VãÒ''VäW‡G'VFTw&÷W"óà¢Æ'WGFöâ¦&–×&W76VCÒ'FööÃÓÓÒv–ç6WBr"¦F—6&ÆVCÒ"–ç6WEFööÄf–Æ&ÆWÇÆ–ç6WD7F—fR"6Æ–6³Ò&7F—fFT–ç6WEFööÂ ¢&–ÖÆ&VÃÒ.Xh^hù.˜ž™Ú.ûÈŽY	Xh^h˜¾iøNûÈ’"F—FÆSÒ.XXŽY
þyJŽûÈÎXhÞx+žX{¾XÙ^KŠ®XúþŠxKŠ^jÎX{Ž[›>™Ú.ûÉ®h¹nXªŽ›¸Nˆ›.xêþY	KŠÞ[ø>Xh^hù.ûÈÎiÛî[ÈzîŠêNûÈÄW6>XùnkhŽûÉ¾ZI®™Ú.Y(Îi[XÎKÛþyJ‚’h‰nxëiÈžˆùÎXÙR#ãÄ–6öâæÖSÒ&–ç6WB"óãÂö'WGFöãà¢Æ'WGFöâ¦&–×&W76VCÒ'FööÃÓÓÒv&WfVÂr"¦F—6&ÆVCÒ"&WfVÅFööÄf–Æ&ÆWÇÆ–ç6WD7F—fR"6Æ–6³Ò&7F—fFT&WfVÅFööÂ ¢&–ÖÆ&VÃÒ.‹ëžX	.Šy.ûÈŽY	ZInh˜¾iøNûÈ’"F—FÆSÒ.XXŽY
þyJŽûÈÎXhÞx+žX{¾[þYè¾[™zÞ‹ùî˜	®X{Ž{ÙjÎy¨NKˆiÚKˆžK»~X{Žj;ûÉ®h¹nXªŽ›¸Nˆ›.xêþY	ZInX	.Šy.ûÈÎk¹®‹Úã(	3Një^ûÈÎiÛî[ÈzîŠêNûÈÄW6>XùnkhŽ8.šnx+žX	.Šy.KÛþyJ‚7G&Âµ6†–gB´"#ãÄ–6öâæÖSÒ&&WfVÄVFvR"óãÂö'WGFöãà¢Æ'WGFöâ¦&–×&W76VCÒ'FööÃÓÓÒwÆ6Rr"¦F—6&ÆVCÒ"w&—F&ÆR"6Æ–6³Ò'6WEFööÂ‚wÆ6Rr’"&–ÖÆ&VÃÒ.iKî{Úîšnx+’"F—FÆSÒ.iKî{Úîšnx+’#ãÄ–6öâæÖSÒ'fW'FW‚"óãÂö'WGFöãà¢Æ'WGFöâ¦F—6&ÆVCÒ"w&—F&ÆR"6Æ–6³Ò'V–6´7WB"¦&–×&W76VCÒ'FööÃÓÓÒvÆö÷r"&–ÖÆ&VÃÒ.xêþXˆ~[z^X[r"F—FÆSÒ.xêþXˆr7G&Âµ"#ãÄ–6öâæÖSÒ&7WB"óãÂö'WGFöãà¢Ä¶æ–fT&—6V7EFööÄw&÷WbÖ–cÒ&ÖW6ƒòæ¶æ–fT&Æö6²Ó×VæFVf–æVGÇÆÖW6ƒòæ&—6V7D&Æö6²Ó×VæFVf–æVB ¢¦7F—fSÒ'FööÃÓÓÒv¶æ–fRr"¦¶æ–fRÖVæ&ÆVCÒ&¶æ–fT6å7F'B"¦&—6V7BÖVæ&ÆVCÒ&¶æ–fTw&÷WÖVçTVæ&ÆVBbb&—6V7DVÆ–v–&ÆR ¢¦ÖVçRÖVæ&ÆVCÒ&¶æ–fTw&÷WÖVçTVæ&ÆVB"¦¶æ–fRÖÆ&VÃÒ&¶æ–fUFööÄÆ&VÂ"¦¶æ–fR×&V6öãÒ&¶æ–fUFööÅ&V6öâ ¢¦&—6V7B×&V6öãÒ&&—6V7Dw&÷W&V6öâ"'VãÒ''Vä¶æ–fT&—6V7Dw&÷W"óà¢Å&–Ö—F—fUÆ6VÖVçEFööÄw&÷W¦Væ&ÆVCÒ&7V&UÆ6VÖVçDf–Æ&ÆR"¦7F—fSÒ&7F—fU&–Ö—F—fUÆ6VÖVçB"VF—B×Æ6VÖVçB¦g&öçB×f–WsÒ&6ÖW&ÓÓÒvg&öçBr"§&–v‡B×f–WsÒ&6ÖW&ÓÓÒw6–FRr"¦&6²×f–WsÒ&6ÖW&ÓÓÒv&6²r"¦ÆVgB×f–WsÒ&6ÖW&ÓÓÒvÆVgBr"¦&÷GFöÒ×f–WsÒ&6ÖW&ÓÓÒv&÷GFöÒr"¦VF—BÖ¶–æG3Ò&VF—E&–Ö—F—fUÆ6VÖVçD¶–æG2"¦&Æö6¶VB×&V6öãÒ&VF—E&–Ö—F—fUÆ6VÖVçD&Æö6·ÇÂrr"'VãÒ&7F—fFT7V&UÆ6VÖVçB"óà¢Â÷FV×ÆFSà¢ÂöF—cà¢ÆF—b6Æ73Ò&æf–vF–öâ"&–ÖÆ&VÃÒ.ŠxnXú>ZûÎˆŠ¢#à¢ÆF—b6Æ73Ò&v—¦Öò#à¢Ç7frv–GFƒÒ#ƒ"†V–v‡CÒ#s""6Æ73Ò&v—¦ÖòÖÆ–æW2"f–Wt&÷ƒÒ#ƒs""&–Ö†–FFVãÒ'G'VR#à¢ÇF‚bÖf÷#Ò&R–âv—¦ÖôVæGö–çG2"¦¶W“Ò&Ræ–B"¦CÒ&v—¦Öõ¶Ræ–EÓòtÓC3bÂr¶v—¦Öõ¶Ræ–EÕ³Ò²rr¶v—¦Öõ¶Ræ–EÕ³Ó¢rr ¢§7G&ö¶SÒ&Ræ2"¦÷6—G“Ò&Rç6–vãÃòã3S¢ãƒR"óà¢Â÷7fsà¢Æ'WGFöâbÖf÷#Ò&R–âv—¦ÖôVæGö–çG2"b×6†÷sÒ&v—¦Öõ¶Ræ–EÒ"¦¶W“Ò&Ræ–B"6Æ73Ò'6–væVBÖ†—2 ¢¦6Æ73Ò'¶æVvF—fS¦Rç6–vãÃÒ"§7G–ÆSÒ&v—¦ÖõÆ6R†R’"¦&–ÖÆ&VÃÒ&RæÆ&VÂ²rr²†Rç6–vãÃò~(‰"s¢r²r’¶Ræ†—2çFõWW$66R‚’ ¢§F—FÆSÒ&RæÆ&VÂ²rr¶Rç6†÷'F7WB"¦&–×&W76VCÒ'&ö¦V7F–öãÓÓÒv÷'F†òrbf6ÖW&ÓÓÖRçf–Wr ¢6Æ–6³Ò'6WD6Ò†Rçf–Wr’#ç·¶Rç6–vãÃò~(‰"s¢rw××·¶Ræ†—2çFõWW$66R‚—×ÓÂö'WGFöãà¢ÂöF—cà¢ÆF—b6Æ73Ò&ægFööÂ#ãÆ'WGFöâ6Æ–6³Ò'6WD6Ò‚v—6òr’"&–ÖÆ&VÃÒ.yJŽh‹~˜þŠxb"F—FÆSÒ.yJŽh‹~ŠxnŠy"#ãÄ–6öâæÖSÒ&÷&&—B"óãÂö'WGFöãà¢Æ'WGFöâ6Æ–6³Ò&g&ÖU6VÆV7FVDÖW6†W2‡G'VR“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‡·&WfVçE67&öÆÃ§G'VWÒ’"&–ÖÆ&VÃÒ.ˆ®xJnZûž‹"F—FÆSÒ.jnXZ^˜žKŠÒçVÒâ#ãÄ–6öâæÖSÒ&f—B"óãÂö'WGFöãà¢Æ'WGFöâG—SÒ&'WGFöâ"¦F—6&ÆVCÒ"–ä6ÖW&bb‚g&ÖT6ÖW&òç&ö¦V7F–öçÇÂÆö6ÅF&vWGÇÂçVÖW&–5G&ç6f÷&Ò’"¦&–×&W76VCÒ&–ä6ÖW&"6Æ–6³Ò'FövvÆU66VæT6ÖW&"&–ÖÆ&VÃÒ.YË®išþy»ŽiË®XùnišþXˆ~hÚ""F—FÆSÒ.YË®išþy»ŽiË®XùnišòçVÓ#ãÄ–6öâæÖSÒ&6ÖW&"óãÂö'WGFöãà¢Æ'WGFöâG—SÒ&'WGFöâ"¦F—6&ÆVCÒ"çVÖW&–5G&ç6f÷&Ò"¦&–×&W76VCÒ'&ö¦V7F–öãÓÓÒv÷'F†òrbb–ä6ÖW&"6Æ–6³Ò'FövvÆU&ö¦V7F–öâ"&–ÖÆ&VÃÒ.Xˆ~hÚ.˜þŠxnjÚ>KªB"F—FÆSÒ.˜þŠxnûÈþjÚ>KªBçVÓR#ãÄ–6öâ¦æÖSÒ'&ö¦V7F–öãÓÓÒv÷'F†òsòv÷'F†öw&†–2s¢wW'7V7F—fRr"óãÂö'WGFöããÂöF—cà¢ÂöF—cà¢Æ6–FRbÖ–cÒ'6†÷uf–Ww÷'E6–FV&""6Æ73Ò&æF—fR×f–Ww÷'B×6–FV&""&–ÖÆ&VÃÒ.ŠxnXú>Kê~jò#à¢Æ†VFW#ãÇ7G&öæsîšžyºîûÈ„—FVÞûÈ“Â÷7G&öæsãÆ'WGFöâF—FÆSÒ.X[>™zÞKê~jòâ"&–ÖÆ&VÃÒ.X[>™zÞŠxnXú>Kê~jò ¢6Æ–6³Ò'FövvÆUf–Ww÷'E&Vv–öâ‚w6–FV&"r“¶†÷7CòçVW'•6VÆV7F÷"‚v6çf2r“òæfö7W2‚’#ì9sÂö'WGFöããÂö†VFW#à¢Ç6V7F–öâbÖ–cÒ'6–FV&%G&ç6f÷&×2æÆVæwF‚#à¢ÆƒCîXùŽhÚ"Ç6ÖÆÂbÖ–cÒ"6åw&—FTö&¦V7EG&ç6f÷&Ò#îXú®Šû³Â÷6ÖÆÃãÂöƒCà¢Æf÷&Òæ÷fÆ–FFR7V&Ö—Bç&WfVçCÒ'G&ç6f÷&Ò#à¢Æf–VÆG6WB¦F—6&ÆVCÒ"6åw&—FTö&¦V7EG&ç6f÷&Ò#à¢ÆF—bbÖf÷#Ò&w&÷W–â6–FV&%G&ç6f÷&×2"¦¶W“Ò&w&÷Wæ¶W’"¦FF×G&ç6f÷&ÒÖw&÷WÒ&w&÷Wæ¶W’#à¢Æ#ç·¶w&÷WæÆ&VÇ×ÓÂö#à¢ÇFV×ÆFRbÖ–cÒ&w&÷WçfÇVW2#à¢ÆÆ&VÂbÖf÷#Ò"…òÆ’’–âw&÷WçfÇVW2"¦¶W“Ò&’"6Æ73Ò'f–Ww÷'B×fÇVR#à¢Ç7ãç·²u…•¢u¶•××ÓÂ÷7ãà¢Æ–çWBG—SÒ&çVÖ&W""§7FWÒ&w&÷Wç7FW"bÖÖöFVÂæçVÖ&W#Ò&w&÷WçfÇVW5¶•Ò ¢¦F—6&ÆVCÒ&†—4Æö6¶VB†w&÷Wæ¶W’Æ’’"§F—FÆSÒ&ö&¦V7D†—5F—FÆR†w&÷WæÆ&VÂÆw&÷Wæ¶W’Æ’Æw&÷WçfÇVW5¶•Ò’ ¢¦&–ÖÆ&VÃÒ"~Kê~jòr¶w&÷WæÆ&VÂ²rr²u…•¢u¶•Ò"óà¢ÂöÆ&VÃà¢Â÷FV×ÆFSà¢ÇbÖVÇ6Sî™ÙîjÊ~h¸žix¾‹ÚÎXú®Šû¾8#Â÷à¢ÂöF—cà¢Æ'WGFöâ6Æ73Ò&Ç’"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"G&ç6f÷&ÔG&gEfÆ–B#îXižXZ^Kê~jþXùŽhÚ#Âö'WGFöãà¢Âöf–VÆG6WCà¢Âöf÷&Óà¢ÆF—bbÖ–cÒ&—FVÔF–ÖVç6–öç2"6Æ73Ò&—FVÒÖF–ÖVç6–öç2"&–ÖÆ&VÃÒ.Zûž‹XéþyIþ[®Zû‚#à¢ÆƒCî[®Zû‚Ç6ÖÆÃî[{.KùÞZÙƒÂ÷6ÖÆÃãÂöƒCà¢ÆF—bbÖf÷#Ò"‡fÇVRÆ’’–â—FVÔF–ÖVç6–öç2çfÇVW2"¦¶W“Ò&’"6Æ73Ò'f–Ww÷'B×fÇVR ¢§F—FÆSÒ"t&ÆVæFW"XÙ^KØÒr·&–çDÆVæwF‚†—FVÔF–ÖVç6–öç2ç&u¶•Ò’#à¢Ç7ãç·²u…•¢u¶•××ÓÂ÷7ããÇ7ãç··&–çDÆVæwF‚‡fÇVR—×Ò·¶—FVÔF–ÖVç6–öç2çVæ—G×ÓÂ÷7ãà¢ÂöF—cà¢Æ'WGFöâG—SÒ&'WGFöâ"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6WDF–ÖVç6–öç2"6Æ–6³Ò&÷VäF–ÖVç6–öç2#î‹>i[N[®ZûŽ(
cÂö'WGFöãà¢Ç6ÖÆÂbÖ–cÒ&F–ÖVç6–öç4VF—D&Æö6²"6Æ73Ò&F–ÖVç6–öâ×w&—FRÖ&Æö6²#îXú®Šû¾ûÉ§·¶F–ÖVç6–öç4VF—D&Æö6·×ÓÂ÷6ÖÆÃà¢ÂöF—cà¢Çîi[XÎKˆîXû>Kê~8ÎZûž‹8Þ[îh
~X[Kª¾8.zîŠêNX˜ÞKˆÞKÉ®XižXZ^ZÙŽj>8#Â÷à¢Â÷6V7F–öãà¢Ç6V7F–öâbÖVÇ6Sà¢ÆƒCç·¶F—7Æ“ÓÓÒvVF—Bsò~˜žhº’s¢~Zûž‹w×ÒÇ6ÖÆÃîXú®Šû³Â÷6ÖÆÃãÂöƒCà¢Çç·¶F—7Æ“ÓÓÒvVF—Bsò~[{.˜’r·6VÂæÆVæwF‚²rr¶Æ&VÇ5¶ÖöFUÓ§–6¶VDæÖWÇÂ~iÊ®˜žKŠÞXÙ^KŠ®Xúþ{Én‹é{ÙjÂw×ÓÂ÷à¢ÇbÖ–cÒ&F—7Æ“ÓÓÒvVF—BrbfÖW6ƒòæ6÷VçB#îh¾Šê·¶ÖW6‚æ6÷VçBæ¦ö–â‚~ûÈòr—×ÞûÈŽx+žûÈþ‹ëžûÈþ™Ú.ûÈ“Â÷à¢ÆF—bbÖ–cÒ&F—7Æ“ÓÓÒvVF—Br"6Æ73Ò&—FVÒÖF–ÖVç6–öç2"&–ÖÆ&VÃÒ.˜žXË®šnx+ž[›>YØ~YÙjr#à¢ÆƒCî˜žXË®KŠÞ[ø2Ç6ÖÆÃä&ÆVæFW"XÙ^KØÓÂ÷6ÖÆÃãÂöƒCà¢Ç6VÆV7BbÖÖöFVÃÒ&—FVÔ6VçFW%76R"&–ÖÆ&VÃÒ.˜žXË®YÙj~z›®™{B#à¢Æ÷F–öâfÇVSÒ$Äô4Â#îiÊÎYËÂö÷F–öããÆ÷F–öâfÇVSÒ%tõ$ÄB#îK‰nyXÃÂö÷F–öãà¢Â÷6VÆV7Cà¢ÇFV×ÆFRbÖ–cÒ&—FVÔ6VçFW$6ö÷&G2#à¢Çç·¶—FVÔ6VçFW"æ6÷VçG×ÒKŠ®Xë¾˜xÞšnx+’+rXéþZx¾{Én‹é{ÙjÃÂ÷à¢ÆF—bbÖf÷#Ò"‡bÆ’’–â—FVÔ6VçFW$6ö÷&G2"¦¶W“Ò&’"6Æ73Ò'f–Ww÷'B×fÇVR#à¢Ç7ãç·²u…•¢u¶•××ÓÂ÷7ããÇ7ãç·´ÖF‚æ'2‡b“ÂãSòsãs§bçFôf—†VBƒ2—×ÓÂ÷7ãà¢ÂöF—cà¢Â÷FV×ÆFSà¢ÇbÖVÇ6Sç·¶—FVÔ6VçFW#ò~K‰nyXÎYÙj~KˆÞXúþyJ‚s¢~k*iÈž˜žKŠÞXúþŠxšnx+’w×ÓÂ÷à¢Æ'WGFöâ¦F—6&ÆVCÒ"6äÖ÷fT—FVÔ6VçFW""G—SÒ&'WGFöâ"6Æ–6³Ò&÷Vä—FVÔ6VçFW"#îŠëî{Úî˜žXË®KŠÞ[ø>(
cÂö'WGFöãà¢ÂöF—cà¢Â÷6V7F–öãà¢Âö6–FSà¢ÆF—bbÖ–cÒ"ÖW6ƒòçfW'F–6W2"6Æ73Ò&6VçFW&†–çB#ç·¶ÖW6ƒòçFöôÆ&vSò~{ÙjÎ‹h^X{®[Ù>X˜Þ{Én‹éKˆ®™™s¦öæÆ–æSò‡&VDöæÇ”ö&¦V7Cò~[Ù>X˜ÞZûž‹Xú®Šû²s¢~K¸î8Îk{¾Xª8ÞˆùÎXÙ^ik[»®{ÙjÂr“¢~jÚ>YÊŽ‹ùîhêR&ÆVæFW"w×ÓÂöF—cà¢Ç7frbÖ–cÒ&Æ–æV$wV–FR"6Æ73Ò&Æ–æV"ÖwV–FR"&–Ö†–FFVãÒ'G'VR#ãÆÆ–æRbÖ&–æCÒ&Æ–æV$wV–FR ¢§7G&ö¶SÒ"‡µƒ¢r6Ssƒ3ƒbrÅ“¢r666cƒ2rÅ£¢r3“#6fbwÒ•¶çVÖW&–5G&ç6f÷&Òæ†—5Ò"óãÂ÷7fsà¢Æ'WGFöâbÖ–cÒ&Ö…f–Ww÷'B"6Æ73Ò'&W7F÷&RÖ&V2"6Æ–6³Ò'FövvÆTÖ…f–Ww÷'B"¦F—6&ÆVCÒ"6äÖ†–Ö—¦Uf–Wr"F—FÆSÒ.h.ZHÞXˆnjò7G&Âµ76R#îh.ZHÞXˆnjóÂö'WGFöãà¢ÆF—bbÖ–cÒ&çVÖW&–5G&ç6f÷&Óòç—f÷B"6Æ73Ò&Æ–æV"×—f÷B"¦6Æ73Ò'²v7W'6÷"×—f÷Bs¦çVÖW&–5G&ç6f÷&Òç—f÷DÖöFSÓÓÒt5U%4õ"wÒ"&–Ö†–FFVãÒ'G'VR ¢§7G–ÆSÒ'¶ÆVgC¦çVÖW&–5G&ç6f÷&Òç—f÷E³Ò²w‚rÇF÷¦çVÖW&–5G&ç6f÷&Òç—f÷E³Ò²w‚wÒ#ãÂöF—cà¢ÆF—bbÖ–cÒ'&÷÷'F–öæÅ6W76–öâ"6Æ73Ò'f–Wv7VRçVÖW&–2×G&ç6f÷&Ò"&öÆSÒ'7FGW2#à¢jùNKè²r+r6Öö÷F‚+r··&÷÷'F–öæÅ6W76–öâç6WGF–æw2æ6öææV7FVDöæÇ“ò~K¸^y»Ž‹ùâs¢~XZŽ˜:‚w×Ò+rXØ®[èB·´çVÖ&W"‡&÷÷'F–öæÅ&F—W2çFõ&V6—6–öâƒB’—×Ò+p¢··&÷÷'F–öæÅ6W76–öâç†6SÓÓÒu$TE’sò~XéþyIþiØ>˜xÞ‹ùKËÎš(NŠx‚+rVçFW.zîŠêBs§&÷÷'F–öæÅ6W76–öâç†6SÓÓÒut•D”ärsò~Šû¾XùnXéþyIþiØ>˜xÞ(
bs§&÷÷'F–öæÅ6W76–öâç†6SÓÓÒt4ôÔÔ•ED”ärsòt&ÆVæFW"XéþyIþhùKªNKŠÒs§&÷÷'F–öæÅ6W76–öâæW'&÷'×Ò+p¢··&÷÷'F–öæÅ6W76–öâç†6SÓÓÒt4ôÔÔ•ED”ärsò~KˆÞXúþi*NY¹î[{.hùKªNŠû~k"s¢~k¹®‹Úî‹>i[N‹yÞzk²+rW6>Xùnkh‚w×Ð¢ÂöF—cà¢ÆF—bbÖ–cÒ&çVÖW&–5G&ç6f÷&Ò"6Æ73Ò'f–Wv7VRçVÖW&–2×G&ç6f÷&Ò"&öÆSÒ'7FGW2#à¢·¶çVÖW&–5G&ç6f÷&Òæ¶–æCÓÓÒw&÷FFRsò~ix¾‹ÚÂ"s¢~{ÊžiKâ2w×Ò+r·¶çVÖW&–5G&ç6f÷&Òæ†—3ò†çVÖW&–5G&ç6f÷&Òç76SÓÓÒtÄô4Âsò~[˜:‚s¢~K‰nyXÂr’¶çVÖW&–5G&ç6f÷&Òæ†—3¢†çVÖW&–5G&ç6f÷&Òæ¶–æCÓÓÒw&÷FFRsò~Šxn‹ÛBs¢~XZŽ‹ÛBr—×Ò+p¢·¶çVÖW&–5G&ç6f÷&ÒçFW‡GÇÂ†çVÖW&–5G&ç6f÷&ÒæÖ÷W6Sóò†çVÖW&–5G&ç6f÷&Òæ¶–æCÓÓÒw&÷FFRsó£’—××·¶çVÖW&–5G&ç6f÷&Òæ¶–æCÓÓÒw&÷FFRsò|+s¢rXÒw×Ò+p¢·¶çVÖW&–5G&ç6f÷&Òç—f÷DÖöFSÓÓÒt5U%4õ"sòs4Bk‹Žjrs¢~˜žx+žKŠÞ[ø2w×Ò+r·¶Æ–æV%ö–çFW$Æ&VÂ†çVÖW&–5G&ç6f÷&Ò—×Ò+r·¶çVÖW&–5G&ç6f÷&ÒçFööÄvW7GW&Sò~iÛî[È[zn™JâôVçFW"zîŠêBs¢~[zn™JâôVçFW"zîŠêBw×Ò+rXû>™JâôW62Xùnkh€¢Ç7âbÖ–cÒ&çVÖW&–57FvR#â+r·¶çVÖW&–57FvW×ÓÂ÷7ãà¢ÂöF—cà¢Æ'WGFöâbÖ–cÒ"‡6†'F§W7FÖVçGÇÆÖ—'&÷$F§W7FÖVçGÇÇ7FFSòæÆ7DFGÇÇ7FFSòæÆ7DVFvT7&V6WÇÇ7FFSòæÆ7DVFvT&WfVÅvV–v‡B’bgFööÃÓÓÒw6VÆV7Br"6Æ73Ò'f–Wv7VRF§W7BÖÆ7B"¦F—6&ÆVCÒ"6†'F§W7FÖVçBbbÖ—'&÷$F§W7FÖVçBbb†Æ7DVF—D&÷„FGÇÂ7FFSòæÆ7DVFvT7&V6Rbb6äF§W7DÆ7DVFvT7&V6WÇÂ7FFSòæÆ7DVFvT&WfVÅvV–v‡Bbb6äF§W7DÆ7DVFvT&WfVÅvV–v‡B’"§F—FÆSÒ&Æ7DVF—D&÷„FBbb6†'F§W7FÖVçBbbÖ—'&÷$F§W7FÖVçCò~jÚN{Én‹éh¹niKîi¨.KˆÞiJþhÈc’˜xÞzé~ûÉ¾i*N™HYî˜xÞikiKî{Úâs§7FFSòæÆ7DVFvT7&V6Rbb6äF§W7DÆ7DVFvT7&V6Sòtc’™ÈŠhKùÞhÈiÈYîKˆjÊ‹ëžh©Žyy^y¨NXéþZx¾‹ëž˜žXË¢s§7FFSòæÆ7DVFvT&WfVÅvV–v‡Bbb6äF§W7DÆ7DVFvT&WfVÅvV–v‡Còtc’™ÈŠhKùÞhÈiÈYîKˆjÊ‹ëžX	.Šy.iØ>˜xÞy¨NXéþZx¾‹ëž˜žXË¢s§VæFVf–æVB"6Æ–6³Ò'6†'F§W7FÖVçC÷6†÷u6†'F§W7FÖVçB‚“¦Ö—'&÷$F§W7FÖVçC÷6†÷tÖ—'&÷$F§W7FÖVçB‚“§7FFSòæÆ7DVFvT7&V6Sö÷VäÆ7DVFvT7&V6R‚“§7FFSòæÆ7DVFvT&WfVÅvV–v‡Cö÷VäÆ7DVFvT&WfVÅvV–v‡B‚“¦6öæf–wW&TÆ7DFB‚’#î‹>i[NKˆ®KˆjÚRÆ¶&Cäc“Âö¶&CãÂö'WGFöãà¢ÆF—bbÖ–cÒ&¶æ–fU66÷WÇÇFööÃÓÓÒvÆ76òr"6Æ73Ò'f–Wv7VR"&–Ö†–FFVãÒ'G'VR#ç··7FGW7×ÓÂöF—cà¢ÆF—bbÖ–cÒ'FööÃÓÓÒwÆ6RrbfF—7Æ“ÓÓÒvVF—Br"6Æ73Ò'f–Wv7VR#îx+žyK¾[ˆ>ûÈÎYÊŽ[Ù>X˜ÞŠxn[›>™Ú.X‰¾[»®šnx+“ÂöF—cà¢ÆF—bbÖ–cÒ'FööÃÓÓÒvÆö÷r"6Æ73Ò'f–Wv7VRÆö÷7WBÖ‡VB"¦6Æ73Ò'²vÆö÷7WBÖ–çfÆ–Bs§6Æ—–çfÆ–GÒ"&–ÖÆ&VÃÒ.xêþXˆ~i8ÞKÙÎhùzK¢#à¢ÆF—b6Æ73Ò&Æö÷7WBÖ‡VBÖ†VB#à¢Ç7G&öæsç··6Æ—ÓÓÖçVÆÃò~xêþXˆ~š(NŠx‚s¢~xêþXˆ~k¹z{²w×ÓÂ÷7G&öæsà¢Ç7â6Æ73Ò&Æö÷7WB×fÇVR#ç··6Æ—ÓÓÖçVÆÃöÆö÷6÷VçB²rXˆs§6Æ—–çfÆ–Cò~iziXŽi[XÂs¤ÖF‚ç&÷VæB‡6Æ—£’²rRw×ÓÂ÷7ãà¢Ç6ÖÆÃîiÊ®XižXZ^ZÙŽj3Â÷6ÖÆÃà¢ÂöF—cà¢ÆF—bbÖ–cÒ'6Æ—ÓÓÖçVÆÂ"6Æ73Ò&Æö÷7WBÖ‡VBÖ¶W—2#à¢Ç7ãîh*ÎXÎY¹¾‹ëž™Ú.xêþ‹[~Zx¾‹ë“Â÷7ãà¢Ç7ããÆ¶&Cîk¹®‹ÚãÂö¶&CâòÆ¶&CåuWõtFãÂö¶&CâòÆ¶&Cã(	3CÂö¶&Câ‹>Xˆi[Â÷7ãà¢Ç7ããÆ¶&Cî[zn™JãÂö¶&CâòÆ¶&CäVçFW#Âö¶&Câ·¶Æö÷6÷VçCÓÓÓò~‹ù¾XZ^k¹z{²s¢~zØžXˆnzîŠêBw×ÓÂ÷7ãà¢Ç7ããÆ¶&CîXû>™JãÂö¶&CâòÆ¶&CäW63Âö¶&CâXùnkhƒÂ÷7ãà¢ÂöF—cà¢ÆF—bbÖVÇ6R6Æ73Ò&Æö÷7WBÖ‡VBÖ¶W—2#à¢Ç7âbÖ–cÒ'6Æ—–çfÆ–B#îiziXŽy›îXˆnjùNûÉ§··6Æ—F–v—G7×Ò+r‹é>XZR(	3““Â÷7ãà¢Ç7âbÖVÇ6Sç··6Æ—F–v—G3ò~i[ZÙ~™HZé¢+r&6·76Rkˆ^™šBs¢~z{¾XªŽ›Êj~h‰n™JîXZ^y›îXˆnjùBw×ÓÂ÷7ãà¢Ç7âbÖ–cÒ"6Æ—–çfÆ–B#ãÆ¶&Cî[zn™JãÂö¶&CâòÆ¶&CäVçFW#Âö¶&CâzîŠêCÂ÷7ãà¢Ç7ããÆ¶&CîXû>™JãÂö¶&Câ[^KŠÞzîŠêCÂ÷7ãà¢Ç7ããÆ¶&CäW63Âö¶&CâiKî[È3Â÷7ãà¢ÂöF—cà¢ÂöF—cà¢ÂöF—cà¢ÂöF—cà¢ÂõWev÷&·76T&Và¢Â÷FV×ÆFSà¢ÇFV×ÆFR7F–ÖVÆ–æSà¢ÅF–ÖVÆ–æR§F–ÖVÆ–æSÒ'7FFSòçF–ÖVÆ–æR"§6†÷vãÒ'6†÷väg&ÖR"§VæF–æsÒ'VæF–ætg&ÖR"§&Wf–Wv–æsÒ'&Wf–Wv–ær ¢¦F—6&ÆVCÒ"öæÆ–æWÇÆ'W7’"g&ÖSÒ'&Wf–Wtg&ÖR"&W7F÷&SÒ'&W7F÷&U&ö¦V7Dg&ÖR#à¢ÇFV×ÆFR67F–öç3ãÆ'WGFöâG—SÒ&'WGFöâ"6Æ73Ò&Fö6²Ö¦ö–â"¦F—6&ÆVCÒ'&Wf–Wv–ær"6Æ–6³Ò&ÖW&vUF–ÖVÆ–æUæVÂ"§F—FÆSÒ'&Wf–Wv–æsò~XXŽY¹îX‹ZÙŽj>[Š~ûÈÎXhÞYŽ[›ni{n™{N{«òs¢~[ni{n™{N{«þYŽ[›nX‹4BŠxnXú2r#îYŽ[›nX‹ŠxnXú3Âö'WGFöããÂ÷FV×ÆFSà¢ÂõF–ÖVÆ–æSà¢Â÷FV×ÆFSà¢ÇFV×ÆFR6÷WFÆ–æW#à¢ÆF—b6Æ73Ò&÷WFÆ–æW"#à¢ÆF—b6Æ73Ò&VF—F÷&&"#ãÄVF—F÷%G—T–6öâ¶–æCÒ&÷WFÆ–æW""óãÆ#îZJ~{«#Âö#ãÆF—b6Æ73Ò'76R#ãÂöF—cãÆÆ&VÂ6Æ73Ò'6V&6‚#ãÄ–6öâæÖSÒ'6V&6‚"óãÆ–çWBbÖÖöFVÃÒ'VW'’"Æ6V†öÆFW#Ò.i	Î{J""&–ÖÆ&VÃÒ.i	Î{J.YË®išþZûž‹#ãÂöÆ&VÃãÂöF—cà¢ÆF—b6Æ73Ò'G&VR#ãÆF—b6Æ73Ò'G&VV†VB#ãÄ–6öâæÖSÒ'66VæR"óç··7FFSòç66VæWÇÂu66VæRw×Ò6öÆÆV7F–öãÂöF—cà¢Ä6öÆÆ6–&ÆU&ö÷BbÖf÷#Ò%¶w&÷WÆ—FV×5Ò–â÷WFÆ–æW""¦¶W“Ò&w&÷W"¦÷VãÒ"6öÆÆ6VD6öÆÆV7F–öç2æ†2†w&÷W’"WFFS¦÷VãÒ'6WD6öÆÆV7F–öä÷Vâ†w&÷WÂFWfVçB’"6Æ73Ò&6öÆÆV7F–öâ#à¢Ä6öÆÆ6–&ÆUG&–vvW"6Æ73Ò'G&VVw&÷W#ãÄ–6öâæÖSÒ&6†Wg&öâ"óãÄ–6öâæÖSÒ'G&VT6öÆÆV7F–öâ"óç·¶w&÷W×ÓÂô6öÆÆ6–&ÆUG&–vvW#à¢Ä6öÆÆ6–&ÆT6öçFVçCà¢ÆF—bbÖf÷#Ò&ò–â—FV×2"¦¶W“Ò&òææÖR"6Æ73Ò'G&VW&÷r×w&#ãÆ'WGFöâ6Æ73Ò'G&VW&÷r"¦6Æ73Ò'·6VÆV7FVC¦ö&¦V7E6VÆV7F–öâç6VÆV7FVBæ–æ6ÇVFW2†òææÖR’Æ7F—fS¦òææÖSÓÓÖ7F—fTæÖWÒ"¦FF×f–Ww÷'BÖ†–FFVãÒ%7G&–ær‚òæ†–FFVâ’"¦FF×6VÆV7BÖÆö6¶VCÒ%7G&–ær†òç6VÆV7F&ÆT–åf–WsÓÓÖfÇ6Rbbòæ†–FFVâ’"¦&–ÖÆ&VÃÒ"~Zûž‹r¶òææÖR"¦&–×&W76VCÒ&ö&¦V7E6VÆV7F–öâç6VÆV7FVBæ–æ6ÇVFW2†òææÖR’"¦FFÖ7F—fSÒ&òææÖSÓÓÖ7F—fTæÖSòwG'VRs¦çVÆÂ ¢¦F—6&ÆVCÒ&'W7—ÇÂöæÆ–æWÇÂ6å6VÆV7Dö&¦V7B†ò—ÇÂ–äÆö6Åf–Wr†Æö6ÅF&vWBÆòææÖR’"§F—FÆSÒ&òç6VÆV7F&ÆT–åf–WsÓÓÖfÇ6Rbbòæ†–FFVãöòææÖR²r+rjÚNŠxnY»î[.KˆÞXúþ˜’s¦òæ¶–æCÓÓÒtÔU4‚söòææÖS¦òææÖR²r+rXú®Šû²r"6Æ–6³Ò&÷WFÆ–æW%–6²†w&÷WÆòææÖRÂFWfVçB’#à¢Ä–6öâ¦æÖSÒ&ö&¦V7D¶–æB†òæ¶–æB’"óãÇ7ãç·¶òææÖW×ÓÂ÷7ããÇ6ÖÆÂbÖ–cÒ&òç&VçB#î(k2·¶òç&VçG×ÓÂ÷6ÖÆÃãÇ6ÖÆÂbÖ–cÒ&òæ¶–æBÓÒtÔU4‚r#ç·¶òæ¶–æG×ÓÂ÷6ÖÆÃà¢Âö'WGFöããÆ'WGFöâbÖ–cÒ&òæ¶–æCÓÓÒtÔU4‚r"6Æ73Ò&W–R"¦6Æ73Ò'²wf–WrÖöfbs¦òæ†–FFVçÒ"¦F—6&ÆVCÒ"òæVF—F&ÆWÇÆòçf–Ww÷'DvÆö&ÆÇ”†–FFVçÇÆ'W7—ÇÂöæÆ–æWÇÂ&VDöæÇ”ö&¦V7GÇÂÆö6ÅF&vWGÇÇ&Wf–Wv–æwÇÆ–ä6ÖW&ÇÂçVÖW&–5G&ç6f÷&Ò"¦&–ÖÆ&VÃÒ"†òçf–Ww÷'D†–FFVãò~i‹îzK¢s¢~™©‰xòr’¶òææÖR"§F—FÆSÒ&òçf–Ww÷'DvÆö&ÆÇ”†–FFVãò~jÚNZûž‹[{.XZŽ[zhyJŽŠxnXú>i‹îzK¢s¦òçf–Ww÷'D†–FFVãò~K¸^YÊŽ[Ù>X˜ÞŠxnY»î[.i‹îzK¢s¢~K¸^YÊŽ[Ù>X˜ÞŠxnY»î[.™©‰xòr"6Æ–6³Ò&W–R†ò’#ãÄ–6öâ¦æÖSÒ&òæ†–FFVãòwG&VTW–T6Æ÷6VBs¢wG&VTW–T÷Vâr"§6—¦SÒ#B"óãÂö'WGFöããÆ'WGFöâbÖ–cÒ&òæ¶–æCÓÓÒtÔU4‚r"6Æ73Ò&W–R&VæFW"ÖW–R ¢¦6Æ73Ò'²w&VæFW"Ööfbs¦òç&VæFW$†–FFVçÒ"¦&–ÖÆ&VÃÒ"†òç&VæFW$†–FFVãò~YÊŽk‹.iù>KŠÞY
þyJ‚s¢~YÊŽk‹.iù>KŠÞzhyJ‚r’¶òææÖR ¢§F—FÆSÒ&òç&VæFW$†–FFVãò~k‹.iù>zhyJŽûÉ¾KˆÞiKžXùŽŠxnXú>yËÎyÙ²s¢~k‹.iù>Y
þyJŽûÉ¾KˆÞiKžXùŽŠxnXú>yËÎyÙ²r ¢¦F—6&ÆVCÒ"òç&VæFW%f—6–&–Æ—G”VF—F&ÆWÇÆ'W7—ÇÂöæÆ–æWÇÂ&VDöæÇ”ö&¦V7GÇÂÆö6ÅF&vWGÇÇ&Wf–Wv–æwÇÆ–ä6ÖW&ÇÂçVÖW&–5G&ç6f÷&Ò ¢6Æ–6³Ò'&VæFW$W–R†ò’#ãÄ–6öâ¦æÖSÒ&òç&VæFW$†–FFVãòwG&VU&VæFW$öfbs¢wG&VU&VæFW$öâr"§6—¦SÒ#B"óãÂö'WGFöããÂöF—cà¢Âô6öÆÆ6–&ÆT6öçFVçCà¢Âô6öÆÆ6–&ÆU&ö÷Cà¢ÇbÖ–cÒ"÷WFÆ–æW"æÆVæwF‚"6Æ73Ò&V×G’#îk*iÈžXËž˜XÞy¨NZûž‹Â÷à¢ÂöF—cà¢ÂöF—cà¢Â÷FV×ÆFSà¢ÇFV×ÆFR7&÷W'F–W3à¢ÆF—b6Æ73Ò'&÷W'F–W2#à¢ÆF—b6Æ73Ò&VF—F÷&&"#ãÄVF—F÷%G—T–6öâ¶–æCÒ'&÷W'F–W2"óãÆ#î[îh
sÂö#ãÆF—b6Æ73Ò'76R#ãÂöF—cãÆ'WGFöâbÖ–cÒ'7FFSòç&VfW&Væ6TÖævVÖVçDVæ&ÆVB"G—SÒ&'WGFöâ"¦&–×&W76VCÒ'&VfW&Væ6TÖævVÖVçEf—6–&ÆR"¦F—6&ÆVCÒ&'W7’"&–ÖÆ&VÃÒ.Xø.ˆ>Y»îzêyb"6Æ–6³Ò'FövvÆU&VfW&Væ6TÖævVÖVçB#îXø.ˆ>Y»îzêycÂö'WGFöããÇ7â6Æ73Ò&F–ÒVÆÆ—6—2#ç·¶7F—fUVç6VÆV7FVCö7F—fTæÖR²r+rkK¾‹x>KØniÊ®˜’s§–6¶VDæÖWÇÂ~iÊ®˜žZûž‹w×ÓÂ÷7ããÂöF—cà¢ÄÖW6…w&—FTæ÷F–6R¦æ÷F–6SÒ&ÖW6…&VFöæÇ”æ÷F–6R"óà¢Å&VfW&Væ6TÖævVÖVçEæVÂ6Æ73Ò&6öçFVçB–ç7V7B×&VFöæÇ’"bÖ–cÒ'7FFSòç&VfW&Væ6TÖævVÖVçDVæ&ÆVB"b×6†÷sÒ'&VfW&Væ6TÖævVÖVçEf—6–&ÆR ¢¦Æ—fSÒ'&VfW&Væ6TÖævVÖVçDÆ—fR"¦6öÖÖ—CÒ&6öÖÖ—E&VfW&Væ6TÖævVÖVçB"&V6V—CÒ&66WE&VfW&Væ6TÖævVÖVçB"W'&÷#Ò'&VfW&Væ6TÖævVÖVçDW'&÷""óà¢Å&VfW&Væ6Uf–Ww÷'E&÷W'F–W2bÖ–cÒ&7F—fU&VfW&Væ6T–ÖvRbg7FFSòç&VfW&Væ6Uf–Ww÷'DVæ&ÆVBbg&VDöæÇ”ö&¦V7Còæ–ç7V7F–öãòç&VfW&Væ6Uf–Ww÷'B"b×6†÷sÒ"&VfW&Væ6TÖævVÖVçEf—6–&ÆR ¢¦Æ—fSÒ'&VfW&Væ6Uf–Ww÷'DÆ—fR"¦6öÖÖ—CÒ&6öÖÖ—E&VfW&Væ6Uf–Ww÷'B"&V6V—CÒ&66WE&VfW&Væ6Uf–Ww÷'B"W'&÷#Ò'&VfW&Væ6Uf–Ww÷'DW'&÷"#à¢Å&VfW&Væ6T–ÖvU&÷W'F–W2¦ö&¦V7CÒ'&VDöæÇ”ö&¦V7B"¦6âÖVF—CÒ'&VfW&Væ6T–ÖvTVF—Df–Æ&ÆR"§&Wf—6–öãÒ'7FFSòç&Wf—6–öâ ¢¦ÆöBÖ–ÖvSÒ&ÆöE6¶VE&VfW&Væ6T–ÖvR"VF—CÒ&÷Vå&VfW&Væ6T–ÖvR‚vVF—Br’"óà¢Âõ&VfW&Væ6Uf–Ww÷'E&÷W'F–W3à¢Å&VfW&Væ6T–ÖvU&÷W'F–W2bÖVÇ6RÖ–cÒ&7F—fU&VfW&Væ6T–ÖvR"b×6†÷sÒ"&VfW&Væ6TÖævVÖVçEf—6–&ÆR"¦ö&¦V7CÒ'&VDöæÇ”ö&¦V7B"¦6âÖVF—CÒ'&VfW&Væ6T–ÖvTVF—Df–Æ&ÆR"§&Wf—6–öãÒ'7FFSòç&Wf—6–öâ ¢¦ÆöBÖ–ÖvSÒ&ÆöE6¶VE&VfW&Væ6T–ÖvR"VF—CÒ&÷Vå&VfW&Væ6T–ÖvR‚vVF—Br’"óà¢Å&VDöæÇ”ö&¦V7BbÖVÇ6RÖ–cÒ'&VDöæÇ”ö&¦V7B"b×6†÷sÒ"&VfW&Væ6TÖævVÖVçEf—6–&ÆR"¦ö&¦V7CÒ'&VDöæÇ”ö&¦V7B"óà¢ÅF'5&ö÷BbÖVÇ6Rb×6†÷sÒ"&VfW&Væ6TÖævVÖVçEf—6–&ÆR"6Æ73Ò&–ç7V7F÷""bÖÖöFVÃÒ'&÷F""÷&–VçFF–öãÒ'fW'F–6Â#à¢ÅF'4Æ—7B6Æ73Ò&–ç7V7F÷"×F'2"&–ÖÆ&VÃÒ.[îh
~Xˆn{²#ãÅF'5G&–vvW"bÖf÷#Ò%¶¶W’Æ–6öâÆÆ&VÅÒ–â6öçFW‡EF'2"¦¶W“Ò&¶W’"§fÇVSÒ&¶W’"¦FFÖ6öçFW‡CÒ&¶W’"§F—FÆSÒ&Æ&VÂ"¦&–ÖÆ&VÃÒ&Æ&VÂ#ãÅ&÷W'G”6öçFW‡D–6öâ¦6öçFW‡CÒ&¶W’"óãÂõF'5G&–vvW#ãÂõF'4Æ—7Cà¢ÅF'46öçFVçBfÇVSÒ'FööÂ"6Æ73Ò&6öçFVçB#à¢Æƒ3î{ÙjÎ{Én‹éÇ7ãç··6VÂæÆVæwF‡×Ò·¶Æ&VÇ5¶ÖöFU××ÓÂ÷7ããÂöƒ3à¢ÇbÖ–cÒ&F—7Æ’ÓÒvVF—Br"6Æ73Ò&†–çB#îXˆ~X‹{Én‹éjŠ[ÈþKÛþyJŽx+ž8‹ëž8™Ú.[z^X[~8#Â÷à¢ÇbÖVÇ6RÖ–cÒ&†–FFVäVÆVÖVçD6÷VçB"6Æ73Ò&†–çB#î™©‰xò·¶ÖW6‚æ†–FFVãòçcòæÆVæwF‡ÇÃ×Òx+’+r·¶ÖW6‚æ†–FFVãòæSòæÆVæwF‡ÇÃ×Ò‹ë’+r·¶ÖW6‚æ†–FFVãòæcòæÆVæwF‡ÇÃ×Ò™Ú#Â÷à¢ÇbÖ–cÒ&F—7Æ“ÓÓÒvVF—Brbf7F—fTÖW6„VÆVÖVçBÓÖçVÆÂ"6Æ73Ò&†–çB#îkK¾Xª‡·¶Æ&VÇ5¶ÖöFU××Ò7·¶7F—fTÖW6„VÆVÖVçG×ÓÂ÷à¢Æf–VÆG6WB¦F—6&ÆVCÒ"w&—F&ÆWÇÆF—7Æ’ÓÒvVF—Br#à¢ÆF—b6Æ73Ò'&÷rÖW6‚×6VÆV7F–öâÖ7F–öç2#ãÆ'WGFöâ¦&–×&W76VCÒ'FööÃÓÓÒv&÷‚r"6Æ–6³Ò&&÷…FööÂ#îjn˜’#Âö'WGFöããÆ'WGFöâ¦&–×&W76VCÒ'FööÃÓÓÒv6—&6ÆRr"¦F—6&ÆVCÒ"6ä6—&6ÆU6VÆV7B‚’"6Æ–6³Ò'7F'D6—&6ÆU6VÆV7B#îX‹~˜’3Âö'WGFöããÆ'WGFöâ¦&–×&W76VCÒ&×VÇF’"6Æ–6³Ò&×VÇF“Ò×VÇF’#î‹ùî{ºÞZI®˜“Âö'WGFöããÆ'WGFöâ6Æ–6³Ò'6VÆV7DÆÂ#îXZŽ˜“Âö'WGFöããÂöF—cà¢ÆF—b6Æ73Ò'&÷r#ãÆ'WGFöâ¦&–×&W76VCÒ'FööÃÓÓÒvÆ76òr"¦F—6&ÆVCÒ"6äÆ76õFööÂ‚’bgFööÂÓÒvÆ76òr"F—FÆSÒ.z›þ˜þjŠ[ÈþûÉ®[zn™JîZY~{J.i»þhÚ.ûÉ¾Zéî[ø>K¸R7G&Â¾Xû>™JîXª˜ž87G&Âµ6†–gB¾Xû>™JîXxþ˜’"6Æ–6³Ò'FööÃÓÓÒvÆ76òsö6æ6VÄÆ76õFööÂ‚“§7F'DÆ76õFööÂ‚’#îZY~{J#Âö'WGFöããÂöF—cãÆF—b6Æ73Ò&†–çB#ä7G&Â¾Xû>™JîZY~{J.Xª˜žûÉ´7G&Âµ6†–gB¾Xû>™JîXxþ˜ž8.i»þhÚ.™È[ÈY
þz›þ˜þ8#ÂöF—cà¢Æ'WGFöâ6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6ä–çfW'DÖW6…6VÆV7F–öâ"6Æ–6³Ò&–çfW'D7W'&VçDÖW6…6VÆV7F–öâ#îXøÞ˜’7G&Â´“Âö'WGFöãà¢Æ'WGFöâ6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7DÆ–æ¶VB"F—FÆSÒ$7G&Â´ÎûÉ®hšž[^xëiÈž˜žXË®ûÉ´Âò6†–gB´ÎûÉ®Zéî[ø>x+’þ‹ëžh*ÎXÎy»Ž‹ùîZ)î˜’þXxþ˜žûÈŽizKúîiKžYšŽûÈÎh¹.{¹Þ˜xÞXúûÈ’"6Æ–6³Ò'6VÆV7DÆ–æ¶VDÖW6‚#î˜žhºžy»Ž‹ùîXX>{JÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFRÓÒvbr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6†÷'FW7EF„VÆ–v–&ÆWÇÇ&Vv–öåVæF–ær"6Æ–6³Ò'6VÆV7E6†÷'FW7EF‚#î˜žhºžiÈyúÞ‹zþ[èCÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒwbr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7DæF—fUfW'FW„æ÷&ÖÂ"6Æ–6³Ò&÷Vå6–Ö–Æ$f6TÖWG&–2‚udU%Eôäõ$ÔÂr’#îhÈžy»ŽKËÎk9^{«þikžY	˜žx+ž(
cÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒwbr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7DæF—fUfW'FW„6÷VçB"6Æ–6³Ò&÷Vå6–Ö–Æ$f6TÖWG&–2‚udU%Eôd4U2r’#îhÈžy»Ž˜+¾™Ú.i[˜xþ˜žx+ž(
cÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒwbr"6Æ73Ò'v–FR"F—FÆSÒ.XËž˜XÞXéþZx¾Xø.ˆ>x+žY
¾jÚ>iØ>˜xÞy¨Nšnx+ž{¸N[›n™¸nûÉ¾™»niØ>˜xÞh‰YŽKˆÞŠêXZ^ûÈÎxºÎz¸¾K¨îkK¾XªŽšnx+ž{¸B"¦F—6&ÆVCÒ"6å6VÆV7DæF—fUfW'FW„6÷VçB"6Æ–6³Ò'6VÆV7E6–Ö–Æ%fW'FW„w&÷W2#îhÈžy»ŽYÎjÚ>iØ>˜xÞšnx+ž{¸N˜žx+“Âö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒwbr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7DæF—fUfW'FW„6÷VçB"6Æ–6³Ò&÷Vå6–Ö–Æ$f6TÖWG&–2‚udU%EôTDtU2r’#îhÈžy»Ž‹ùî‹ëži[˜xþ˜žx+ž(
cÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒwbr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7DæF—fUfW'FW„6÷VçB"6Æ–6³Ò&÷Vå6–Ö–Æ$f6TÖWG&–2‚udU%Eô5$T4Rr’#îhÈžy»ŽKËÎx+žh©Žyy^iØ>˜xÞ˜žx+ž(
cÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvRr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7DæF—fTVFvTÆVæwF‚"6Æ–6³Ò&÷Vå6–Ö–Æ$VFvTÆVæwF‚#îhÈžy»ŽKËÎ‹ëž™[þ˜ž‹ëž(
cÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvRr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7DæF—fTVFvTÆVæwF‚"6Æ–6³Ò&÷Vå6–Ö–Æ$VFvTF—&V7F–öâ#îhÈžy»ŽKËÎikžY	˜ž‹ëž(
cÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvRr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7DæF—fTVFvTf6T6÷VçB"6Æ–6³Ò&÷Vå6–Ö–Æ$VFvTf6T6÷VçB#îhÈžy»Ž˜+¾™Ú.i[˜xþ˜ž‹ëž(
cÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvRr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7DæF—fTVFvTÆVæwF‚"6Æ–6³Ò&÷Vå6–Ö–Æ$f6TÖWG&–2‚tTDtUôd4UôätÄRr’#îhÈžy»ŽKËÎy»Ž˜+¾™Ú.ZKžŠy.˜ž‹ëž(
cÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvRr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7DæF—fTVFvTGG&–'WFR"6Æ–6³Ò&÷Vå6–Ö–Æ$f6TÖWG&–2‚tTDtUô5$T4Rr’#îhÈžy»ŽKËÎh©Žyy^iØ>˜xÞ˜ž‹ëž(
cÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvRr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7DæF—fTVFvTGG&–'WFR"6Æ–6³Ò&÷Vå6–Ö–Æ$f6TÖWG&–2‚tTDtUô$UdTÂr’#îhÈžy»ŽKËÎX	.Šy.iØ>˜xÞ˜ž‹ëž(
cÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvRr"6Æ73Ò'v–FR"F—FÆSÒ.XËž˜XÞXéþZx¾‹ëžy¨Nhê^{ÉÞj~Šëx«nhûÈÎKˆÞiŠõUn[)²"¦F—6&ÆVCÒ"6å6VÆV7DæF—fTVFvTGG&–'WFR"6Æ–6³Ò'6VÆV7E6–Ö–Æ$VFvU6VÒ#îhÈžy»ŽYÎhê^{ÉÞx«nh˜ž‹ë“Âö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvRr"6Æ73Ò'v–FR"F—FÆSÒ.XËž˜XÞXéþZx¾‹ëžy¨N™I‹ëžj~ŠëûÈÎKˆÞiŠþ™Ú.[›>y»Bþ[›>k¹h‰nZKžŠy.™ˆŽXÂ"¦F—6&ÆVCÒ"6å6VÆV7DæF—fTVFvTGG&–'WFR"6Æ–6³Ò'6VÆV7E6–Ö–Æ$VFvU6†'æW72#îhÈžy»ŽYÎ™I‹ëžx«nh˜ž‹ë“Âö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvRr"6Æ73Ò'v–FR"F—FÆSÒ.XËž˜XÞXéþZx´g&VW7G–Æ^‹ëžj~Šëx«nhûÉ¾™ÈŠhiJþhÈg&VW7G–Æ^y¨D&ÆVæFW.ièN[»¢"¦F—6&ÆVCÒ"6å6VÆV7DæF—fTVFvTg&VW7G–ÆR"6Æ–6³Ò'6VÆV7E6–Ö–Æ$VFvTg&VW7G–ÆR#îhÈžy»ŽYÄg&VW7G–Æ^‹ëžj~Šë˜ž‹ë“Âö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvbr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7DæF—fT&V"6Æ–6³Ò&÷Vå6–Ö–Æ$f6TÖWG&–2‚t$Tr’#îhÈžy»ŽKËÎ™Ú.zzþ˜ž™Ú.(
cÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvbr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7DæF—fTf6U6–FW2"6Æ–6³Ò&÷Vå6–Ö–Æ$f6TÖWG&–2‚u4”DU2r’#îhÈžy»ŽKËÎZI®‹ëž[Ú.‹ëži[˜ž™Ú.(
cÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvbr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7DæF—fT&V"6Æ–6³Ò&÷Vå6–Ö–Æ$f6TÖWG&–2‚uU$”ÔUDU"r’#îhÈžy»ŽKËÎYŽ™[þ˜ž™Ú.(
cÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvbr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7DæF—fT&V"6Æ–6³Ò&÷Vå6–Ö–Æ$f6TÖWG&–2‚täõ$ÔÂr’#îhÈžy»ŽKËÎk9^{«þikžY	˜ž™Ú.(
cÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvbr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7DæF—fT&V"6Æ–6³Ò&÷Vå6–Ö–Æ$f6TÖWG&–2‚t4õÄä"r’#îhÈžy»ŽKËÎX[™Ú.˜ž™Ú.(
cÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvbr"6Æ73Ò'v–FR"F—FÆSÒ$&ÆVæFW"XéþyIþhÈž{ÙjÂDDj{ÞiÙ‹JŽ‹ª¾K»ÞXËž˜XÞûÈÎKˆÞhÈži‹îzK®š)Îˆ›.h‰bô$¤T5BŠhny¹b"¦F—6&ÆVCÒ"6å6VÆV7DÖFW&–Â"6Æ–6³Ò'6VÆV7D'•6–Ö–Æ$ÖFW&–Â#îhÈžy»ŽYÎiÙ‹JŽ˜ž™Ú#Âö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvbr"6Æ73Ò'v–FR"F—FÆSÒ.XËž˜XÞXéþZx¾™Ú.y¨N[›>y»Bþ[›>k¹j~ŠëûÈÎxºÎz¸¾K¨î™I‹ëžY(Îi‹îzK®k9^{«ò"¦F—6&ÆVCÒ"6å6VÆV7DæF—fTf6U6Öö÷F‚"6Æ–6³Ò'6VÆV7E6–Ö–Æ$f6U6Öö÷F‚#îhÈžy»ŽYÎ[›>y»Bþ[›>k¹x«nh˜ž™Ú#Âö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvbr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7DæF—fTf6U&Vv–öç2"6Æ–6³Ò'6VÆV7E6–Ö–Æ$f6U&Vv–öç2"F—FÆSÒ.ˆ{>[	˜žKŠNKŠ®™Ú.ûÉ¾hÈ’&ÆVæFW"XéþyIþ{ÙjÎh¹>h™XËž˜XÒ#î˜žhºžy»ŽKËÎ™Ú.XË®YùóÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvbr"6Æ73Ò'v–FR"F—FÆSÒ.XËž˜XÞXéþZx´g&VW7G–Æ^™Ú.j~Šëx«nhûÉ¾™ÈŠhiJþhÈg&VW7G–Æ^y¨D&ÆVæFW.ièN[»¢"¦F—6&ÆVCÒ"6å6VÆV7DæF—fTf6Tg&VW7G–ÆR"6Æ–6³Ò'6VÆV7E6–Ö–Æ$f6Tg&VW7G–ÆR#îhÈžy»ŽYÄg&VW7G–Æ^™Ú.j~Šë˜ž™Ú#Âö'WGFöãà¢Æ'WGFöâ6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7DæF—fT'•6–FW2"6Æ–6³Ò&÷Vä'•6–FW2#îhÈž‹ëži[˜ž™Ú.(
cÂö'WGFöãà¢Æ'WGFöâ6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7DÆö÷6R"6Æ–6³Ò'6VÆV7DÆö÷6TvVöÖWG'’#î˜žhºžiÛîiZ>XzKÙSÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒwbwÇÆÖöFSÓÓÒvRr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7DæöäÖæ–föÆB"6Æ–6³Ò'6VÆV7DæöäÖæ–föÆDVFvW2#î˜žhºž™ÙîkX[Ú#Âö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvRr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7D&÷VæF'’"6Æ–6³Ò'6VÆV7D&÷VæF'”Æö÷2#îhšž[^X‹™zÞYŽ‹ëžyXÎxêóÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvRr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6VÆV7DÆö÷&Vv–öâ"6Æ–6³Ò'6VÆV7DÆö÷&Vv–öâ‚’#î‹ëžyXÎxêþ˜žXh^˜:ŽXË®YùóÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvbr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6ä6öçfW'Df6U&Vv–öâ"6Æ–6³Ò'6VÆV7Df6U&Vv–öä&÷VæF'’#î™Ú.˜žXË®‹ÚÎ‹ëžyXÎ‹ë“Âö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒwbr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6W&FR"6Æ–6³Ò&÷Vå6W&FR#îXˆnzk¾h˜˜ž˜:ŽK»bÂö'WGFöãà¢ÆF—bbÖ–cÒ&ÖöFSÓÓÒvRr"6Æ73Ò'&÷r#à¢Æ'WGFöâ¦F—6&ÆVCÒ&VFvU6VÆV7F–öå6VVCÓÓÖçVÆÂ"F—FÆSÒ.k+þ‹ëž‹[Y	˜žhº’+rÇB¾[zn™JîûÉµ6†–gBXª˜’"6Æ–6³Ò&6†ö÷6TVFvW2†VFvU6VÆV7F–öå6VVBÂvÆö÷r’#î˜ž‹ëž[ê®xêóÂö'WGFöãà¢Æ'WGFöâ¦F—6&ÆVCÒ&VFvU6VÆV7F–öå6VVCÓÓÖçVÆÂ"F—FÆSÒ.‹zŽY¹¾‹ëž™Ú.XùnZûž‹ë’+r7G&Â´ÇB¾[zn™JîûÉµ6†–gBXª˜’"6Æ–6³Ò&6†ö÷6TVFvW2†VFvU6VÆV7F–öå6VVBÂw&–ærr’#î˜ž‹ëžxêóÂö'WGFöãà¢ÂöF—cà¢ÆF—b6Æ73Ò'&÷r#à¢Æ'WGFöâ¦F—6&ÆVCÒ"6ä†–FTÖW6‚"6Æ–6³Ò&ÖW6…f—6–&–Æ—G’‚t„”DRr’#î™©‰xòƒÂö'WGFöãà¢Æ'WGFöâ¦F—6&ÆVCÒ"6ä†–FTÖW6‚"6Æ–6³Ò&ÖW6…f—6–&–Æ—G’‚t•4ôÄDRr’"F—FÆSÒ%6†–gB´‚#î™©Nzk³Âö'WGFöãà¢Æ'WGFöâ¦F—6&ÆVCÒ"6å&WfVÄÖW6‚"6Æ–6³Ò&ÖW6…f—6–&–Æ—G’‚u$UdTÂr’"F—FÆSÒ$ÇB´‚#îi‹îzK®™©‰xóÂö'WGFöãà¢ÂöF—cà¢ÆƒCîz{¾XªŽûÈþhÊNX{£ÂöƒCà¢ÆF—b6Æ73Ò&ö&¦V7BÖ†—2×7F6²ÖW6‚ÖÖ÷fRÖf–VÆG2#à¢ÆÆ&VÂ6Æ73Ò&ö&¦V7BÖ†—2Öf–VÆB#ãÇ7â&–Ö†–FFVãÒ'G'VR#î‹ÛCÂ÷7ãà¢Ç6VÆV7B&–ÖÆ&VÃÒ$&ÆVæFW"iÊÎYË‹ÛB"bÖÖöFVÃÒ&†—2#ãÆ÷F–öãåƒÂö÷F–öããÆ÷F–öãå“Âö÷F–öããÆ÷F–öãå£Âö÷F–öããÂ÷6VÆV7Cà¢ÂöÆ&VÃà¢ÆÆ&VÂ6Æ73Ò&ö&¦V7BÖ†—2Öf–VÆB#ãÇ7â&–Ö†–FFVãÒ'G'VR#î‹yÞzk³Â÷7ãà¢Æ–çWB&–ÖÆ&VÃÒ.‹yÞzk²"G—SÒ&çVÖ&W""bÖÖöFVÂæçVÖ&W#Ò&Ö÷VçB"7FWÒ"ã#à¢ÂöÆ&VÃà¢ÂöF—cà¢ÆF—b6Æ73Ò'&÷r#ãÆ'WGFöâ¦F—6&ÆVCÒ"6VÂæÆVæwF‚"6Æ–6³Ò'7FW‚vÖ÷fRr’#îz{¾XªƒÂö'WGFöããÆ'WGFöâ¦F—6&ÆVCÒ&ÖöFSÓÓÒwbsòW‡G'VFUfW'FW„ÖVçTf–Æ&ÆS¢6äW‡G'VFR"6Æ–6³Ò&ÖöFSÓÓÒwbsö÷VäW‡G'VFUfW'FW‚‚“¦÷VäW‡G'VFR‚’#îhÊNX{¢SÂö'WGFöããÂöF—cà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvbr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"–æF—f–GVÄW‡G'VFTVÆ–v–&ÆRç66÷R"§F—FÆSÒ&–æF—f–GVÄW‡G'VFTVÆ–v–&ÆRç&V6öãóò~XéþyIþhÊNX{®YNKŠ®™Ú"r"6Æ–6³Ò&÷Vä–æF—f–GVÄW‡G'VFR#îhÊNX{®YNKŠ®™Ú.(
cÂö'WGFöãà¢ÆƒCîh¹>h™ÂöƒCà¢Æ'WGFöâ6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6ä–ç6WB"6Æ–6³Ò&÷Vä–ç6WB‚FWfVçBæ7W'&VçEF&vWB’#î™Ú.Xh^hù"“Âö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvbr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"–æF—f–GVÄ–ç6WDVÆ–v–&ÆRç66÷R"§F—FÆSÒ&–æF—f–GVÄ–ç6WDVÆ–v–&ÆRç&V6öãóò~XéþyIþXh^hù.YNKŠ®™Ú"r"6Æ–6³Ò&÷Vä–æF—f–GVÄ–ç6WB#îXh^hù.YNKŠ®™Ú.(
cÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒwbr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"fW'FW„&WfVÄVÆ–v–&ÆRç66÷R"§F—FÆSÒ'fW'FW„&WfVÄVÆ–v–&ÆRç&V6öãóò~XéþyIþšnx+žX	.Šy"r"6Æ–6³Ò&÷VåfW'FW„&WfVÂ#îšnx+žX	.Šy"7G&Âµ6†–gB´#Âö'WGFöãà¢Æ'WGFöâ6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6ä&WfVÂ"6Æ–6³Ò&÷Vä–ç6WB‚FWfVçBæ7W'&VçEF&vWBÆfÇ6RÂv&WfVÅöVFvRr’#î‹ëžX	.Šy"7G&Â´#Âö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvbr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å7–ÖÖWG&—¦R"6Æ–6³Ò&÷Vå7–ÖÖWG&—¦R#îZûžz{XÉn(
cÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvbr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6äÆ–Ö—FVDF—76öÇfR"6Æ–6³Ò&÷VäÆ–Ö—FVDF—76öÇfR#îiÈž™™k«nŠz>(
cÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvRr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6äF—76öÇfTVFvW2"6Æ–6³Ò&÷VäF—76öÇfR#îk«nŠz>‹ë“Âö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒwbr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å6Æ–FUfW'FW‚"6Æ–6³Ò&÷Vå6Æ–FUfW'FW‚#îšnx+žk¹z{²6†–gBµcÂö'WGFöãà¢ÆF—b6Æ73Ò'&÷r#ãÆ'WGFöâ¦F—6&ÆVCÒ"6åvVÆB"6Æ–6³Ò&÷VåvVÆB‡G'VR’#îhÈž‹yÞzk¾YŽ[›cÂö'WGFöããÂöF—cà¢ÆF—b6Æ73Ò'&÷r#ãÆ'WGFöâ¦F—6&ÆVCÒ&ÖöFRÓÒwbwÇÇ6VÂæÆVæwFƒÃ""6Æ–6³Ò'6VÆV7FVD÷‚vÖ¶Rr’#î[»®‹ëžûÈþ™Ú"cÂö'WGFöããÆ'WGFöâ6Æ–6³Ò'V–6´7WB#îxêþXˆsÂö'WGFöããÂöF—cà¢Æ'WGFöâ6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6äFVÆWFR"6Æ–6³Ò&÷VäFVÆWFR#îXŠ™šBƒÂö'WGFöãà¢Ç6V7F–öâ6Æ73Ò&ÖW6‚Öæ÷&ÖÂÖ7F–öç2"&öÆSÒ&w&÷W"&–ÖÆ&VÃÒ.k9^{«þi8ÞKÙÂ#à¢ÆƒCîk9^{«óÂöƒCà¢Æ'WGFöâ6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å&V6Æ4æ÷&ÖÇ2"F—FÆSÒ.K¸^˜xÞzé~ZèÎi[N™zÞYŽ˜žZ;>y¨NZInKê~k9^{«þûÈÎXXŽš(NŠxŽzîŠêNûÈ…6†–gB´îûÈ’"6Æ–6³Ò&÷Vå&V6Æ4æ÷&ÖÇ2‚’#î˜xÞzé~ZInKê~k9^{«ò(ztãÂö'WGFöãà¢Æ'WGFöâbÖ–cÒ&ÖöFSÓÓÒvbr"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6äfÆ—æ÷&ÖÇ2"F—FÆSÒ.XøÞ‹ÚÎh˜˜ž™Ú.y¨Nšnx+ž{¹^[¨þûÈÎXXŽš(NŠxŽzîŠêB"6Æ–6³Ò&÷Vå&V6Æ4æ÷&ÖÇ2‡G'VR’#î{û¾‹ÚÎh˜˜ž™Ú.k9^{«óÂö'WGFöãà¢ÇbÖ–cÒ&f6T÷&–VçFF–öâbf6å6†÷tf6T÷&–VçFF–öâ"6Æ73Ò&†–çB#î™Ú.iÉÞY	j8iú^ûÉ®‰9Þˆ›.jÚ>™Ú"+r{ª.ˆ›.ˆ8Î™Ú#Â÷à¢Â÷6V7F–öãà¢ÆƒCîXªx+žûÈŽiÊÎYËYÙj~ûÈ“ÂöƒCà¢ÆF—b6Æ73Ò&ö&¦V7BÖ†—2×7F6²#à¢ÆÆ&VÂbÖf÷#Ò"…òÆ’’–â6ö÷&B"¦¶W“Ò&’"6Æ73Ò&ö&¦V7BÖ†—2Öf–VÆB#à¢Ç7â&–Ö†–FFVãÒ'G'VR#ç·²u…•¢u¶•Ò×ÓÂ÷7ãà¢Æ–çWBbÖÖöFVÂæçVÖ&W#Ò&6ö÷&E¶•Ò"¦&–ÖÆ&VÃÒ"~ikšnx+’r²u…•¢u¶•Ò"G—SÒ&çVÖ&W""7FWÒ"ã#à¢ÂöÆ&VÃà¢ÂöF—cà¢Æ'WGFöâ6Æ73Ò'v–FR"6Æ–6³Ò&FB†6ö÷&BæÖ„çVÖ&W"’’#îk{¾Xªšnx+“Âö'WGFöãà¢Âöf–VÆG6WCà¢ÂõF'46öçFVçCà¢ÅF'46öçFVçBfÇVSÒ&ö&¦V7B"6Æ73Ò&6öçFVçB#à¢Æ'WGFöâbÖ–cÒ&7WGFW%&WGW&åF&vWB"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6å&WGW&äg&öÔ7WGFW""6Æ–6³Ò'&WGW&äg&öÔ7WGFW"#à¢‹ùNY¹î[ˆ>[	Nyºîj~ûÉ§·¶7WGFW%&WGW&åF&vWG×Ð¢Âö'WGFöãà¢Æƒ3îXùŽhÚ#Âöƒ3à¢ÇbÖ–cÒ'6†÷tÆVv7•6†&VDÖW6„†–çB†ÖW6‚’"6Æ73Ò&†–çB#ç·¶ÖW6‚æÖW6…W6W'7×ÒKŠ®Zûž‹X[Kª¾{ÙjÎûÈÎXzKÙ^{Én‹é[{.™HZé®8#Â÷à¢Æ'WGFöâbÖ–cÒ&ÖW6ƒòæÖW6…W6W'3ã"¦F—6&ÆVCÒ"6äÖ¶U6–ævÆUW6W""6Æ73Ò'v–FR"6Æ–6³Ò&÷Vå6–ævÆUW6W$ÖW6‚#îŠz>™šN{ÙjÎX[Kª¾(
cÂö'WGFöãà¢Æf–VÆG6WB¦F—6&ÆVCÒ"6åw&—FTö&¦V7EG&ç6f÷&Ò#à¢ÆƒCîKØÞ{ÚãÂöƒCà¢ÆF—b6Æ73Ò&ö&¦V7BÖ†—2×7F6²#à¢ÆÆ&VÂbÖf÷#Ò"…òÆ’’–â÷2"¦¶W“Ò&’"6Æ73Ò&ö&¦V7BÖ†—2Öf–VÆB"§F—FÆSÒ&ö&¦V7D†—5F—FÆR‚~KØÞ{ÚârÂw÷6—F–öârÆ’Ç÷5¶•Ò’#à¢Ç7â&–Ö†–FFVãÒ'G'VR#ç·²u…•¢u¶•Ò×ÓÂ÷7ãà¢Æ–çWBbÖÖöFVÂæçVÖ&W#Ò'÷5¶•Ò"¦&–ÖÆ&VÃÒ"~Zûž‹KØÞ{Úâr²u…•¢u¶•Ò"¦F—6&ÆVCÒ&†—4Æö6¶VB‚w÷6—F–öârÆ’’"§F—FÆSÒ&ö&¦V7D†—5F—FÆR‚~KØÞ{ÚârÂw÷6—F–öârÆ’Ç÷5¶•Ò’"G—SÒ&çVÖ&W""7FWÒ"ã#à¢ÂöÆ&VÃà¢ÂöF—cà¢ÆƒCîjÊ~h¸žix¾‹ÚÎûÈŽ[ªnûÈ“ÂöƒCà¢ÆF—bbÖ–cÒ'&÷B"6Æ73Ò&ö&¦V7BÖ†—2×7F6²#à¢ÆÆ&VÂbÖf÷#Ò"…òÆ’’–â&÷B"¦¶W“Ò&’"6Æ73Ò&ö&¦V7BÖ†—2Öf–VÆB"§F—FÆSÒ&ö&¦V7D†—5F—FÆR‚~jÊ~h¸žix¾‹ÚÎûÈŽ[ªnûÈ’rÂw&÷FF–öârÆ’Ç&÷E¶•Ò’#à¢Ç7â&–Ö†–FFVãÒ'G'VR#ç·²u…•¢u¶•Ò×ÓÂ÷7ãà¢Æ–çWBbÖÖöFVÂæçVÖ&W#Ò'&÷E¶•Ò"¦&–ÖÆ&VÃÒ"~Zûž‹ix¾‹ÚÂr²u…•¢u¶•Ò"¦F—6&ÆVCÒ&†—4Æö6¶VB‚w&÷FF–öârÆ’’"§F—FÆSÒ&ö&¦V7D†—5F—FÆR‚~jÊ~h¸žix¾‹ÚÎûÈŽ[ªnûÈ’rÂw&÷FF–öârÆ’Ç&÷E¶•Ò’"G—SÒ&çVÖ&W""7FWÒ##à¢ÂöÆ&VÃà¢ÂöF—cà¢Ç6Æ73Ò&†–çB"bÖVÇ6Sî™ÙîjÊ~h¸žix¾‹ÚÎXú®Šû¾8#Â÷à¢ÆƒCî{ÊžiKãÂöƒCà¢ÆF—b6Æ73Ò&ö&¦V7BÖ†—2×7F6²#à¢ÆÆ&VÂbÖf÷#Ò"…òÆ’’–â66ÆR"¦¶W“Ò&’"6Æ73Ò&ö&¦V7BÖ†—2Öf–VÆB"§F—FÆSÒ&ö&¦V7D†—5F—FÆR‚~{ÊžiKârÂw66ÆRrÆ’Ç66ÆU¶•Ò’#à¢Ç7â&–Ö†–FFVãÒ'G'VR#ç·²u…•¢u¶•Ò×ÓÂ÷7ãà¢Æ–çWBbÖÖöFVÂæçVÖ&W#Ò'66ÆU¶•Ò"¦&–ÖÆ&VÃÒ"~Zûž‹{ÊžiKâr²u…•¢u¶•Ò"¦F—6&ÆVCÒ&†—4Æö6¶VB‚w66ÆRrÆ’’"§F—FÆSÒ&ö&¦V7D†—5F—FÆR‚~{ÊžiKârÂw66ÆRrÆ’Ç66ÆU¶•Ò’"G—SÒ&çVÖ&W""7FWÒ"ã#à¢ÂöÆ&VÃà¢ÂöF—cà¢Æ'WGFöâ6Æ73Ò&Ç’v–FR"¦F—6&ÆVCÒ"G&ç6f÷&ÔG&gEfÆ–B"6Æ–6³Ò'G&ç6f÷&Ò#îXižXZ^Zûž‹XùŽhÚ#Âö'WGFöãà¢Âöf–VÆG6WCà¢ÂõF'46öçFVçCà¢ÅF'46öçFVçBfÇVSÒ&ÖW6‚"6Æ73Ò&6öçFVçB#ãÆƒ3îXéþZx¾{ÙjÃÂöƒ3à¢ÆFÂ6Æ73Ò'7FG2#ãÆGCîšnx+“ÂöGCãÆFCç·¶ÖW6ƒòæ6÷VçE³Óóó×ÓÂöFCãÆGCî‹ë“ÂöGCãÆFCç·¶ÖW6ƒòæ6÷VçE³Óóó×ÓÂöFCãÆGCî™Ú#ÂöGCãÆFCç·¶ÖW6ƒòæ6÷VçE³%Óóó×ÓÂöFCãÂöFÃà¢Ç6Æ73Ò&†–çB#î‹ùžK©¾iŠò&ÆVæFW"{ÙjÎ{¹þŠêûÈÎKˆÞiŠþyJŽK¨îi‹îzK®y¨NKˆžŠy.[Ú.i[˜xþ8#Â÷à¢ÆF—b6Æ73Ò'Wb×&÷W'G’Ö–æfò#à¢ÆƒCåUbY»î[.ûÈ‡··Wd–æfòæÖ2æÆVæwF‡×ÞûÈ“ÂöƒCà¢Æ'WGFöâG—SÒ&'WGFöâ"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6åWd7&VFR"§F—FÆSÒ'Wd7&VFTVÆ–v–&ÆRç&V6öãóò~i‹î[ÈþX‰¾[»®XéþyIòUbY»î["r"6Æ–6³Ò&÷VåWd7&VFR#îûÈ²ik[»¢UbY»î[.(
cÂö'WGFöãà¢ÇbÖ–cÒ"6åWd7&VFRbgWd7&VFTVÆ–v–&ÆRç&V6öâ"6Æ73Ò&†–çB#ç··Wd7&VFTVÆ–v–&ÆRç&V6öç×ÓÂ÷à¢Æ'WGFöâG—SÒ&'WGFöâ"6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6åWd7F—fFT6†ö÷6R"§F—FÆSÒ'Wd7F—fFT6†ö÷6TVÆ–v–&ÆRç&V6öãóò~Šëî{ÚîXéþyIþkK¾XªŽ{Én‹éUbr"6Æ–6³Ò&÷VåWd7F—fFR‚t4„ôõ4Rr’#îŠëî{ÚîkK¾XªŽ{Én‹éUn(
cÂö'WGFöãà¢ÇbÖ–cÒ'Wd–æfòæ7F—fR"6Æ73Ò&†–çB#îXéþyIþkK¾XªŽ{Én‹éUnûÉ£Æ6öFSç··Wd–æfòæ7F—fW×ÓÂö6öFSãÂ÷à¢ÇbÖ–cÒ'We&öÆT–æfòç&VæFW""6Æ73Ò&†–çB#îXéþyIþk‹.iù2UnûÉ£Æ6öFSç··We&öÆT–æfòç&VæFW'×ÓÂö6öFSãÂ÷à¢ÇbÖ–cÒ'We&öÆT–æfòæ6ÆöæR"6Æ73Ò&†–çB#îXéþyIþXX¾™¨bUnûÉ£Æ6öFSç··We&öÆT–æfòæ6ÆöæW×ÓÂö6öFSãÂ÷à¢ÇbÖVÇ6RÖ–cÒ&ÖW6ƒòçWd–æfóòæ&Æö6²"6Æ73Ò&†–çB#ç·¶ÖW6‚çWd–æfòæ&Æö6·×ÓÂ÷à¢Æ'WGFöâG—SÒ&'WGFöâ"6Æ73Ò'v–FR"¦F—6&ÆVCÒ'v÷&·76SÓÓÒwWbwÇÂ6ä÷VåWbbbWd÷Vâ"¦&–×&W76VCÒ'Wd÷Vâ"6Æ–6³Ò'FövvÆUWb#à¢··v÷&·76SÓÓÒwWbsòuUb[z^KÙÎXË®[{.i‹îzK¢s§Wd÷Vãò~X[>™zÒUbŠxnY»âs¢~h™>[ÈUbŠxnY»âw×Ð¢Âö'WGFöãà¢ÂöF—cà¢ÅfW'FW„w&÷W5æVÂ¦¶W“Ò'fW'FW„w&÷WFö7VÖVçDWö6‚"¦–æfóÒ&ÖW6ƒòçfW'FW„w&÷W–æfóó÷¶w&÷W3¥µÒÆ&Æö6³¢~[Ù>X˜Þk*iÈžXúþ{Én‹é{ÙjÂwÒ ¢¦ö&¦V7BÖæÖSÒ&æÖR"§&Wf—6–öãÒ'7FFSòç&Wf—6–öãóó"¦F—6&ÆVCÒ"6åfW'FW„w&÷W ¢§fW'FW‚ÖVF—F–æsÒ'fW'FW„w&÷WVF—F–ær"§6VÆV7FVBÖ–G3Ò'6VÂ"¦†–FFVâÖ–G3Ò&ÖW6ƒòæ†–FFVãòçcóõµÒ ¢w&—FSÒ'w&—FUfW'FW„w&÷W"6VÆV7CÒ'6VÆV7EfW'FW„w&÷W"óà¢Å6†T¶W—5æVÂbÖ–cÒ'7FFSòç6†T¶W—4Væ&ÆVCÓÓ×G'VR"§66÷SÒ'6†T¶W•66÷R ¢¦ÆöCÒ&ÆöE6†T¶W—2"¦6öÖÖ—CÒ'w&—FU6†T¶W’"§&ÖWFW'2ÖVæ&ÆVCÒ'7FFSòç6†U&ÖWFW'4Væ&ÆVCÓÓ×G'VR ¢¦WfÇVFSÒ&ÆöE6†TWfÇVF–öâ"§&Wf–Wr×&ÖWFW'3Ò'&Wf–Wu6†U&ÖWFW'2"§6†÷rÖWfÇVF–öãÒ'6†÷u6†TWfÇVF–öâ"¦6ÆV"ÖWfÇVF–öãÒ&6ÆV%6†TWfÇVF–öâ ¢§fW'F–6W2ÖVæ&ÆVCÒ'7FFSòç6†UfW'F–6W4Væ&ÆVCÓÓ×G'VR"§&VB×fW'F–6W3Ò'&VE6†T¶W•fW'F–6W2"§&Wf–Wr×fW'F–6W3Ò'&Wf–Wu6†UfW'F–6W2 ¢§6†÷rÖ6vSÒ'6†÷u6†T6vR"¦6ÆV"Ö6vSÒ&6ÆV%6†T6vR"§6†÷r×fW'FW‚ÖWfÇVF–öãÒ'6†÷ufW'FW„WfÇVF–öâ"¦6ÆV"×fW'FW‚ÖWfÇVF–öãÒ&6ÆV%fW'FW„WfÇVF–öâ"óà¢ÂõF'46öçFVçCà¢ÅF'46öçFVçBfÇVSÒ&ÖFW&–Â"6Æ73Ò&6öçFVçB#à¢ÄÖFW&–Å6Æ÷G5æVÂ¦¶W“Ò'fW'FW„w&÷WFö7VÖVçDWö6‚²s¢r¶æÖR"¦–æfóÒ&ö&¦V7E–6¶VCöÖW6ƒòæÖFW&–Å6Æ÷D–æfó¦çVÆÂ ¢¦7F—fF–öãÒ&ÖFW&–Ä7F—fF–öâ"§VæF–ærÖ–æFWƒÒ&ÖFW&–ÅVæF–ær"7F—fFSÒ'w&—FTÖFW&–Å6Æ÷B ¢¦76–væÖVçCÒ&ÖFW&–Ä76–væÖVçB"¦76–vâ×VæF–æsÒ&ÖFW&–Ä76–våVæF–ær"76–vãÒ&76–väÖFW&–Å6Æ÷B ¢§6VÆV7F–öãÒ&ÖFW&–Å6Æ÷Df6U6VÆV7F–öâ"§6VÆV7F–öâ×VæF–æsÒ&ÖFW&–Å6Æ÷Df6W5VæF–ær"6Æ÷B×6VÆV7F–öãÒ'&VDÖFW&–Å6Æ÷Df6W2 ¢¦7&VFRÖVæ&ÆVCÒ"ÖFW&–Ä7&VFTVÆ–v–&ÆRç66÷R"¦7&VFR×&V6öãÒ&ÖFW&–Ä7&VFTVÆ–v–&ÆRç&V6öâ"7&VFSÒ&÷VäÖFW&–Ä7&VFR ¢¦6öÆ÷"ÖVæ&ÆVCÒ"ÖFW&–Ä6öÆ÷$VÆ–v–&ÆRç66÷R"¦6öÆ÷"×&V6öãÒ&ÖFW&–Ä6öÆ÷$VÆ–v–&ÆRç&V6öâ"VF—BÖ6öÆ÷#Ò&÷VäÖFW&–Ä6öÆ÷" ¢¦7&VFRÖ&–æBÖf–Æ&–Æ—G“Ò&ÖFW&–Ä7&VFT&–æD6öçG&öÇ2"¦7&VFRÖ&–æB×VæF–æsÒ&ÖFW&–Ä7&VFT&–æEVæF–ær"7&VFRÖ&–æCÒ&÷VäÖFW&–Ä7&VFT&–æB ¢¦&–æBÖf–Æ&–Æ—G“Ò&ÖFW&–Ä&–æD6öçG&öÇ2"¦&–æB×VæF–æsÒ&ÖFW&–Ä&–æEVæF–ær"&–æBÖW†—7F–æsÒ&÷VäÖFW&–Ä&–æB ¢¦GF6‚ÖVæ&ÆVCÒ"ÖFW&–ÄGF6„VÆ–v–&ÆRç66÷R"¦GF6‚×&V6öãÒ&ÖFW&–ÄGF6„VÆ–v–&ÆRç&V6öâ"GF6ƒÒ&÷VäÖFW&–ÄGF6‚ ¢§&VÖ÷fÃÒ&ÖFW&–Å&VÖ÷fTVÆ–v–&ÆR"&VÖ÷fR×6Æ÷CÒ&÷VäÖFW&–Å&VÖ÷fR ¢¦Ö÷fRÖ6öçG&öÇ3Ò&ÖFW&–ÄÖ÷fT6öçG&öÇ2"¦Ö÷fR×VæF–æsÒ&ÖFW&–ÄÖ÷fUVæF–ær"Ö÷fR×6Æ÷CÒ&Ö÷fTÖFW&–Å6Æ÷B ¢¦Æ–æ²ÖÖöFRÖ6öçG&öÇ3Ò&ÖFW&–ÄÆ–æ´ÖöFT6öçG&öÇ2"¦Æ–æ²ÖÖöFR×VæF–æsÒ&ÖFW&–ÄÆ–æ´ÖöFUVæF–ær"6†ævRÖÆ–æ²ÖÖöFSÒ&÷VäÖFW&–ÄÆ–æ´ÖöFR ¢¦V×G’ÖFBÖ6öçG&öÇ3Ò&ÖFW&–ÄV×G”FD6öçG&öÇ2"¦V×G’ÖFB×VæF–æsÒ&ÖFW&–ÄV×G”FEVæF–ær"FBÖV×G’×6Æ÷CÒ&FDV×G”ÖFW&–Å6Æ÷B ¢§&VæÖRÖf–Æ&–Æ—G“Ò&ÖFW&–Å&VæÖTVÆ–v–&ÆR"&VæÖRÖÖFW&–ÃÒ&÷VäÖFW&–Å&VæÖR"óà¢Ä&6T6öÆ÷%FW‡GW&UæVÂbÖ–cÒ'7FFSòæ&6T6öÆ÷%FW‡GW&TVæ&ÆVCÓÓ×G'VR"§66÷SÒ&&6T6öÆ÷%FW‡GW&U66÷R ¢¦ÆöCÒ&ÆöD&6T6öÆ÷%FW‡GW&R"¦ÆöBÖ6öçFVçCÒ&ÆöD&6T6öÆ÷%FW‡GW&T6öçFVçB"¦6öÖÖ—CÒ&6öÖÖ—D&6T6öÆ÷%FW‡GW&R"óà¢ÂõF'46öçFVçCà¢ÅF'46öçFVçBfÇVSÒ&ÖöG2"6Æ73Ò&6öçFVçB#à¢Æƒ3îKúîiKžYšƒÂöƒ3à¢ÄÖöF–f–W$FDÖVçR§7FFSÒ&ÖöF–f–W$FE7FFR"FCÒ&66WDÖöF–f–W$FB"óà¢ÄÖöF–f–W%7F6µæVÂ¦÷F–öç3Ò&ÖW6ƒòæÖöF–f–W$–æfóóõµÒ"¦ö&¦V7BÖæÖSÒ&æÖR"§&Wf—6–öãÒ'7FFSòç&Wf—6–öãóó ¢¦F—6&ÆVCÒ"6å6öÆ–F–g’"¦&Æö6³Ò&ÖW6ƒòæÖöF–f–W%7F6´÷&FW$&Æö6³óò†ÖW6ƒòæÖöF–f–W%7F6´÷&FW$&Æö6³ÓÓÖçVÆÃöçVÆÃ¢~[Ù>X˜Þizk9^‹>i[Br’ ¢Ö÷fSÒ&Ö÷fTÖöF–f–W%7F6²"óà¢Æ'WGFöâbÖ–cÒ&6å7v7F6µ—""6Æ73Ò'v–FR"6Æ–6³Ò&÷Vå7F6µ—"#îš(NŠxŽ‹>hÚ.™YÎX8þKˆî[ˆ>[	Nš®[¨þ(
cÂö'WGFöãà¢ÄÖöF–f–W$6öçG&öÄÆ–÷WB§7F6³Ò&ÖW6ƒòæÖöF–f–W$–æfóóõµÒ"bÖÖöFVÃ¦W‡æFVCÒ&ÖöF–f–W$Ö÷&T÷Vâ#à¢ÇFV×ÆFR4DT4”ÔDSà¢ÇbÖ–cÒ&ÖW6ƒòæÖöF–f–W$–æfóòç6öÖR†ÓÓæÒæ¶–æCÓÓÒtDT4”ÔDRr’bbÆæ$FV6–ÖFTÖöF–f–W'2æÆVæwF‚"6Æ73Ò&†–çB#î[{.iÈžX[nK¹njŠ[Èþy¨NzèXÉnKúîiKžYšŽûÉ¾jÚN™Ú.iÛþK¸^iJþhÈ[›>™Ú.zèXÉnûÈÎKùÞyYžXéþyIþŠëî{Úî8#Â÷à¢ÅÆæ$FV6–ÖFUæVÂ¦÷F–öç3Ò'Ææ$FV6–ÖFTÖöF–f–W'2"¦ö&¦V7BÖæÖSÒ&æÖR"§&Wf—6–öãÒ'7FFSòç&Wf—6–öãóó ¢¦F—6&ÆVCÒ"6å6öÆ–F–g’"¦6ææ÷BÖFCÒ&ÖW6ƒòæÖöF–f–W$–æfóòç6öÖR†ÓÓæÒæ¶–æCÓÓÒtDT4”ÔDRr’ ¢§&Wf–WrÖ&Æö6³Ò&ÖW6ƒòçÆæ$FV6–ÖFU&Wf–Wt&Æö6²"FCÒ'w&—FUÆæ$FV6–ÖFR‚’"WFFSÒ'w&—FUÆæ$FV6–ÖFR"óà¢Â÷FV×ÆFSà¢ÇFV×ÆFR4TDtUõ5Ä•Cà¢ÄVFvU7Æ—EæVÂ¦÷F–öç3Ò&VFvU7Æ—DÖöF–f–W'2"¦ö&¦V7BÖæÖSÒ&æÖR"§&Wf—6–öãÒ'7FFSòç&Wf—6–öãóó ¢¦F—6&ÆVCÒ"6å6öÆ–F–g’"§&Wf–WrÖ&Æö6³Ò&ÖW6ƒòæVFvU7Æ—E&Wf–Wt&Æö6²"FCÒ'w&—FTVFvU7Æ—B‚’"WFFSÒ'w&—FTVFvU7Æ—B"óà¢Â÷FV×ÆFSà¢ÇFV×ÆFR5tTÄCà¢ÅvVÆEæVÂ¦÷F–öç3Ò'vVÆDÖöF–f–W'2"¦ö&¦V7BÖæÖSÒ&æÖR"§&Wf—6–öãÒ'7FFSòç&Wf—6–öãóó ¢¦F—6&ÆVCÒ"6å6öÆ–F–g’"§&Wf–WrÖ&Æö6³Ò&ÖW6ƒòçvVÆE&Wf–Wt&Æö6²"FCÒ'w&—FUvVÆDÖöF–f–W"‚’"WFFSÒ'w&—FUvVÆDÖöF–f–W""óà¢Â÷FV×ÆFSà¢ÇFV×ÆFR5E$”äuTÄDSà¢ÅG&–æwVÆFUæVÂ¦÷F–öç3Ò'G&–æwVÆFTÖöF–f–W'2"¦ö&¦V7BÖæÖSÒ&æÖR"§&Wf—6–öãÒ'7FFSòç&Wf—6–öãóó ¢¦F—6&ÆVCÒ"6å6öÆ–F–g’"§&Wf–WrÖ&Æö6³Ò&ÖW6ƒòçG&–æwVÆFU&Wf–Wt&Æö6²"FCÒ'w&—FUG&–æwVÆFR‚’"WFFSÒ'w&—FUG&–æwVÆFR"óà¢Â÷FV×ÆFSà¢ÇFV×ÆFR55T%5U$cà¢Å7V&F—f—6–öåæVÂ¦÷F–öç3Ò'7V&F—f—6–öäÖöF–f–W'2"¦ö&¦V7BÖæÖSÒ&æÖR"§&Wf—6–öãÒ'7FFSòç&Wf—6–öãóó ¢¦F—6&ÆVCÒ"6å6öÆ–F–g’"§&Wf–WrÖ&Æö6³Ò&ÖW6ƒòç7V&F—f—6–öå&Wf–Wt&Æö6²"FCÒ'w&—FU7V&F—f—6–öâ‚’"WFFSÒ'w&—FU7V&F—f—6–öâ"óà¢Â÷FV×ÆFSà¢ÇFV×ÆFR4%$“à¢Ä'&•æVÂ¦÷F–öç3Ò&'&”ÖöF–f–W'2"¦ö&¦V7BÖæÖSÒ&æÖR"§&Wf—6–öãÒ'7FFSòç&Wf—6–öãóó ¢¦F—6&ÆVCÒ"6å6öÆ–F–g’"§&Wf–WrÖ&Æö6³Ò&ÖW6ƒòæ'&•&Wf–Wt&Æö6²"FCÒ'w&—FT'&’‚’"WFFSÒ'w&—FT'&’"óà¢Â÷FV×ÆFSà¢ÇFV×ÆFR4$UdTÃà¢Ä&WfVÅæVÂ¦÷F–öç3Ò&&WfVÄÖöF–f–W'2"¦ö&¦V7BÖæÖSÒ&æÖR"§&Wf—6–öãÒ'7FFSòç&Wf—6–öãóó ¢§fW'FW‚Öw&÷WÖ–æfóÒ&ÖW6ƒòçfW'FW„w&÷W–æfóóöçVÆÂ"¦Fö7VÖVçBÖWö6ƒÒ'fW'FW„w&÷WFö7VÖVçDWö6‚ ¢¦F—6&ÆVCÒ"6å6öÆ–F–g’"FCÒ'w&—FT&WfVÂ‚’"WFFSÒ'w&—FT&WfVÂ"óà¢Â÷FV×ÆFSà¢ÇFV×ÆFR54ôÄ”D”e“à¢Æf–VÆG6WB¦F—6&ÆVCÒ"6å6öÆ–F–g’#à¢ÆƒCîZéîKÙ>XÉb6öÆ–F–g“ÂöƒCà¢Æ'WGFöâG—SÒ&'WGFöâ"6Æ73Ò'v–FR"¦F—6&ÆVCÒ'6öÆ–F–g”÷F–öç2æÆVæwFƒãÓ2"6Æ–6³Ò&FE6öÆ–F–g’#îk{¾XªZéîKÙ>XÉcÂö'WGFöãà¢ÇFV×ÆFRbÖ–cÒ'6öÆ–F–g”G&gBbg6VÆV7FVE6öÆ–F–g’#à¢Ç6VÆV7B6Æ73Ò'v–FR"&–ÖÆ&VÃÒ.ZéîKÙ>XÉnKúîiKžYš‚"§fÇVSÒ'6VÆV7FVE6öÆ–F–g’ææÖR"6†ævSÒ'6öÆ–F–g”–CÒFWfVçBçF&vWBçfÇVR#à¢Æ÷F–öâbÖf÷#Ò&Ò–â6öÆ–F–g”÷F–öç2"¦¶W“Ò&ÒææÖR"§fÇVSÒ&ÒææÖR#ç·¶ÒææÖW×ÓÂö÷F–öãà¢Â÷6VÆV7Cà¢ÄÖ—'&÷$çVÖ&W$f–VÆB&VcÒ'6öÆ–F–g•F†–6¶æW72"Æ&VÃÒ.ZéîKÙ>XÉnXé®[ªb"¦Ö–ãÒ"Ó"¦ÖƒÒ#"§7FWÒ"ã"§&V6—6–öâ×7FWÒ"ã ¢¦F—6&ÆVCÒ"6å6öÆ–F–g’"¦6öçFW‡BÖ¶W“Ò'6öÆ–F–g”6öçFW‡B"bÖÖöFVÃÒ'6öÆ–F–g”G&gBçF†–6¶æW72"óà¢ÄÖ—'&÷$çVÖ&W$f–VÆB&VcÒ'6öÆ–F–g”öfg6WB"Æ&VÃÒ.ZéîKÙ>XÉnXþz{²"¦Ö–ãÒ"Ó"¦ÖƒÒ#"§7FWÒ"ã"§&V6—6–öâ×7FWÒ"ã ¢¦F—6&ÆVCÒ"6å6öÆ–F–g’"¦6öçFW‡BÖ¶W“Ò'6öÆ–F–g”6öçFW‡B"bÖÖöFVÃÒ'6öÆ–F–g”G&gBæöfg6WB"óà¢ÆF—b6Æ73Ò'&÷r#à¢ÆÆ&VÃãÆ–çWBG—SÒ&6†V6¶&÷‚"bÖÖöFVÃÒ'6öÆ–F–g”G&gBç&–Ò#îZ¾XX^‹ëž{ÉƒÂöÆ&VÃà¢ÆÆ&VÃãÆ–çWBG—SÒ&6†V6¶&÷‚"bÖÖöFVÃÒ'6öÆ–F–g”G&gBç6†÷uf–Ww÷'B#îŠxnXú>Y
þyJƒÂöÆ&VÃà¢ÂöF—cà¢Æ'WGFöâG—SÒ&'WGFöâ"6Æ73Ò&Ç’v–FR"¦F—6&ÆVCÒ"fÆ–E6öÆ–F–g”G&gGÇÂö&¦V7Bæ¶W—2‡6öÆ–F–g•F6‚’æÆVæwF‚"6Æ–6³Ò'6fU6öÆ–F–g’#îXižXZ^ZéîKÙ>XÉnXø.i[Âö'WGFöãà¢Â÷FV×ÆFSà¢Âöf–VÆG6WCà¢Â÷FV×ÆFSà¢ÇFV×ÆFR4Ô•%$õ#à¢Æf–VÆG6WB¦F—6&ÆVCÒ"w&—F&ÆR#à¢ÆƒCî™YÎX8óÂöƒCãÆF—b6Æ73Ò'&÷r#ãÆ'WGFöâbÖ–cÒ"ÖW6ƒòæÖ—'&÷""6Æ–6³Ò&VF—B‚vÖ—'&÷"rÇ¶Væ&ÆVC§G'VWÒ’#ãÄ–6öâæÖSÒ&Ö—'&÷""óâ‚™YÎX8óÂö'WGFöããÆ'WGFöâ¦&–×&W76VCÒ&Ö—'&÷$FWF–Ç2"6Æ–6³Ò&Ö—'&÷$FWF–Ç3ÒÖ—'&÷$FWF–Ç2#î™YÎX8þXø.i[Âö'WGFöããÆ'WGFöâ¦&–×&W76VCÒ&Ö—'&÷""6Æ–6³Ò&Ö—'&÷#ÒÖ—'&÷"#îk.XÎi‹îzK£Âö'WGFöããÂöF—cà¢ÆF—b6Æ73Ò'&÷r"bÖ–cÒ&Ö—'&÷%FövvÆ&ÆR#à¢Æ'WGFöâ¦&–×&W76VCÒ&Ö—'&÷%FövvÆ&ÆRç6†÷uf–Ww÷'B"¦F—6&ÆVCÒ"6ä6†ævTÖ—'&÷%f—6–&–Æ—G’"&–ÖÆ&VÃÒ.™YÎX8þKúîiKžYšŽŠxnXú>[ÈX[2"6Æ–6³Ò&6†ævTÖ—'&÷%f—6–&–Æ—G’‚wf–Ww÷'Br’#îŠxnXú>ûÉ§·¶Ö—'&÷%FövvÆ&ÆRç6†÷uf–Ww÷'Cò~Y
þyJ‚s¢~i¨.XÂw×ÓÂö'WGFöãà¢Æ'WGFöâ¦&–×&W76VCÒ&Ö—'&÷%FövvÆ&ÆRç6†÷u&VæFW""¦F—6&ÆVCÒ"6ä6†ævTÖ—'&÷%f—6–&–Æ—G’"&–ÖÆ&VÃÒ.™YÎX8þKúîiKžYšŽk‹.iù>[ÈX[2"6Æ–6³Ò&6†ævTÖ—'&÷%f—6–&–Æ—G’‚w&VæFW"r’#îk‹.iù>ûÉ§·¶Ö—'&÷%FövvÆ&ÆRç6†÷u&VæFW#ò~Y
þyJ‚s¢~i¨.XÂw×ÓÂö'WGFöãà¢ÂöF—cà¢ÆF—bbÖ–cÒ&Ö—'&÷$FWF–Ç2"6Æ73Ò&Ö—'&÷"×6WGF–æw2#à¢Ç6VÆV7BbÖ–cÒ&Ö—'&÷$÷F–öç2æÆVæwF‚"6Æ73Ò'v–FR"&–ÖÆ&VÃÒ.™YÎX8þKúîiKžYš‚"§fÇVSÒ&Ö—'&÷$–B"6†ævSÒ'&VDÖ—'&÷"‚FWfVçBçF&vWBçfÇVR’#ãÆ÷F–öâbÖf÷#Ò&Ò–âÖ—'&÷$÷F–öç2"¦¶W“Ò&ÒææÖR#ç·¶ÒææÖW×ÓÂö÷F–öããÂ÷6VÆV7Cà¢Æf÷&Ò7V&Ö—Bç&WfVçCÒ&6öÖÖ—DÖ—'&÷"#à¢ÆF—bbÖf÷#Ò%¶f–VÆBÆÆ&VÅÒ–âµ²v†W2rÂ~‹ÛBuÒÅ²v&—6V7BrÂ~Xˆ~XˆbuÒÅ²vfÆ—rÂ~XøÞY	uÕÒ"¦¶W“Ò&f–VÆB"6Æ73Ò&Ö—'&÷"×&÷r#ãÇ7ãç·¶Æ&VÇ×ÓÂ÷7ããÆÆ&VÂbÖf÷#Ò"†ÆWGFW"Æ’’–â²u‚rÂu’rÂu¢uÒ"¦¶W“Ò&ÆWGFW"#ãÆ–çWBG—SÒ&6†V6¶&÷‚"¦&–ÖÆ&VÃÒ&Æ&VÂ²rr¶ÆWGFW""bÖÖöFVÃÒ&Ö—'&÷$G&gE¶f–VÆEÕ¶•Ò"¦F—6&ÆVCÒ&f–VÆCÓÓÒvfÆ—rbbÖ—'&÷$G&gBæ&—6V7Bç6öÖR„&ööÆVâ’#ç·¶ÆWGFW'×ÓÂöÆ&VÃãÂöF—cà¢ÆF—b6Æ73Ò'&÷r#ãÆÆ&VÃãÆ–çWBG—SÒ&6†V6¶&÷‚"bÖÖöFVÃÒ&Ö—'&÷$G&gBæ6Æ—–ær#îŠ8Xš®™H{ÉÓÂöÆ&VÃãÆÆ&VÃãÆ–çWBG—SÒ&6†V6¶&÷‚"bÖÖöFVÃÒ&Ö—'&÷$G&gBæÖW&vR#îYŽ[›nxH®{ÉÓÂöÆ&VÃãÂöF—cà¢ÄÖ—'&÷$çVÖ&W$f–VÆB&VcÒ&Ö—'&÷$ÖW&vTf–VÆB"Æ&VÃÒ.™YÎX8þYŽ[›n‹yÞzk²"¦Ö–ãÒ#"¦ÖƒÒ#"§7FWÒ"ã"§&V6—6–öâ×7FWÒ"ã ¢¦6öçFW‡BÖ¶W“Ò&Ö—'&÷$F—7Fæ6T6öçFW‡B"¦G&rÖÖƒÒ&Ö—'&÷$F—7Fæ6TG&tÖ‚†Ö—'&÷$G&gBæÖW&vTF—7Fæ6R’ ¢¦F—6&ÆVCÒ"Ö—'&÷$G&gBæÖW&vR"bÖÖöFVÃÒ&Ö—'&÷$G&gBæÖW&vTF—7Fæ6R"óà¢ÄÖ—'&÷$çVÖ&W$f–VÆB&VcÒ&Ö—'&÷$&—6V7Df–VÆB"Æ&VÃÒ.™YÎX8þXˆ~Xˆn‹yÞzk²"¦Ö–ãÒ#"¦ÖƒÒ#"§7FWÒ"ã"§&V6—6–öâ×7FWÒ"ã ¢¦6öçFW‡BÖ¶W“Ò&Ö—'&÷$F—7Fæ6T6öçFW‡B"¦G&rÖÖƒÒ&Ö—'&÷$F—7Fæ6TG&tÖ‚†Ö—'&÷$G&gBæ&—6V7DF—7Fæ6R’ ¢¦F—6&ÆVCÒ"Ö—'&÷$G&gBæ&—6V7Bç6öÖR„&ööÆVâ’"bÖÖöFVÃÒ&Ö—'&÷$G&gBæ&—6V7DF—7Fæ6R"óà¢Æ'WGFöâ6Æ73Ò&Ç’v–FR"G—SÒ'7V&Ö—B"¦F—6&ÆVCÒ"Ö—'&÷$G&gEfÆ–B#îhùKªN™YÎX8þXø.i[Âö'WGFöãà¢Âöf÷&Óà¢ÆF—bbÖ–cÒ&6äÖ÷fU6VÆV7FVDÖ—'&÷""6Æ73Ò'&÷r#à¢Æ'WGFöâG—SÒ&'WGFöâ"¦F—6&ÆVCÒ&7W'&VçDÖ—'&÷$–æFWƒÓÓÓ"6Æ–6³Ò&Ö÷fU6VÆV7FVDÖ—'&÷"‚uUr’#îKˆ®z{¾h˜˜ž™YÎX8óÂö'WGFöãà¢Æ'WGFöâG—SÒ&'WGFöâ"¦F—6&ÆVCÒ&7W'&VçDÖ—'&÷$–æFWƒÓÓÖÖ—'&÷%7F6²æÆVæwF‚Ó"6Æ–6³Ò&Ö÷fU6VÆV7FVDÖ—'&÷"‚tDõtâr’#îKˆ¾z{¾h˜˜ž™YÎX8óÂö'WGFöãà¢ÂöF—cà¢ÇbÖ–cÒ&6äÖ÷fU6VÆV7FVDÖ—'&÷"bf7W'&VçDÖ—'&÷$–æFW‚ÓÓ"6Æ73Ò&†–çB#îXú®iJþhÈ[©NyJŽjŽšin™YÎX8þ8.XúþXXŽ[nh˜˜žšžKˆ®z{¾8#Â÷à¢ÆF—b6Æ73Ò'&÷rÖ—'&÷"ÖÖW6‚Ö7F–öç2#ãÆ'WGFöâ¦F—6&ÆVCÒ"6ä&¶TÖ—'&÷""6Æ–6³Ò&÷Vä&¶TÖ—'&÷"#î[©NyJŽ™YÎX8þX‹{ÙjÎ(
cÂö'WGFöããÆ'WGFöâbÖ–cÒ&Ö—'&÷$–CÓÓÒuvV"‚Ö—'&÷"r"6Æ–6³Ò&VF—B‚vÖ—'&÷"rÇ¶Væ&ÆVC¦fÇ6WÒ’#îz{¾™šN™YÎX8óÂö'WGFöããÂöF—cà¢ÂöF—cà¢Âöf–VÆG6WCà¢Â÷FV×ÆFSà¢ÇFV×ÆFR4$ôôÄTãà¢Æf–VÆG6WB¦F—6&ÆVCÒ"w&—F&ÆR#à¢ÆƒCî[ˆ>[	BÇ6ÖÆÃäU„5CÂ÷6ÖÆÃãÂöƒCà¢ÇbÖ–cÒ&ÖW6ƒòæÖöF–f–W$–æfóòç6öÖR†ÓÓæÒæ¶–æCÓÓÒt$ôôÄTârbfÒææÖRÓÒuvV"&ööÆVâr’"6Æ73Ò&†–çB#îX[nK¹nXéþyIþ[ˆ>[	NK¸ÞKùÞyYžûÉ¾jÚN™Ú.iÛþXú®{Én‹évV"&ööÆVî8#Â÷à¢Ç6Æ73Ò&†–çB"bÖ–cÒ&ÖW6‚#îyºîj~ûÉ§·¶ÖW6‚ææÖW×ÓÂ÷à¢ÆF—b6Æ73Ò&&ööÆVâÖ÷W&F–öâÖ6†ö–6W2"&öÆSÒ'&F–öw&÷W"&–ÖÆ&VÃÒ.[ˆ>[	Ni8ÞKÙÂ#à¢ÆÆ&VÂbÖf÷#Ò%·fÇVRÆÆ&VÅÒ–âµ²t”åDU%4T5BrÂ~KªN™¸buÒÅ²uTä”ôârÂ~[›n™¸buÒÅ²tD”ddU$Tä4RrÂ~[zî™¸buÕÒ"¦¶W“Ò'fÇVR#à¢Æ–çWBG—SÒ'&F–ò"æÖSÒ&&ööÆVâÖ÷W&F–öâ"§fÇVSÒ'fÇVR"bÖÖöFVÃÒ&&ööÄ÷#à¢Ç7ãç·¶Æ&VÇ×ÓÂ÷7ãà¢ÂöÆ&VÃà¢ÂöF—cà¢ÆÆ&VÂf÷#Ò&&ööÆVâÖ÷W&æB#îXˆ~X›.KÙ3ÂöÆ&VÃà¢Ç6VÆV7B–CÒ&&ööÆVâÖ÷W&æB"6Æ73Ò'v–FR"&–ÖÆ&VÃÒ.[ˆ>[	Ni8ÞKÙÎZûž‹"bÖÖöFVÃÒ&÷W&æB#ãÆ÷F–öâF—6&ÆVBfÇVSÒ"#î˜žhºžXúnKˆKŠ®{ÙjÃÂö÷F–öããÆ÷F–öâbÖf÷#Ò&ö"–â÷W&æG2"¦¶W“Ò&ö"ææÖR#ç·¶ö"ææÖW×ÓÂö÷F–öããÂ÷6VÆV7Cà¢ÆÆ&VÃãÆ–çWBG—SÒ&6†V6¶&÷‚"bÖÖöFVÃÒ'6†÷t7WGFW"#îXˆ~X›.KÙ>{«þjnûÈŽ™Ù.ˆ›.ûÈÎK¸^ŠxnXú>ûÈ“ÂöÆ&VÃà¢ÇbÖ–cÒ&&ööÄ–ç7V7E7FFR"6Æ73Ò&†–çB#ç·¶&ööÄ–ç7V7E7FFW×ÓÂ÷à¢Ç6V7F–öâ6Æ73Ò&&ööÂÖ6†V6²"bÖ–cÒ&&ööÄ–ç7V7B"&–ÖÆ&VÃÒ.[ˆ>[	N‹é>XZ^Šø®ijÒ"&–ÖÆ—fSÒ'öÆ—FR#à¢ÇîXÈ^Y»Ny¹.ûÉ§·¶&÷VæG4Æ&VÇ5¶&ööÄ–ç7V7Bæ&÷VæG5&VÆF–öå××ÒÇ6ÖÆÃîûÈŽKˆÞzØžK¨îZéî™˜^{ÙjÎy»ŽKªNûÈ“Â÷6ÖÆÃãÂ÷à¢ÇFV×ÆFRbÖf÷#Ò%¶¶W’ÆÆ&VÅÒ–âµ²wF&vWBrÂ~yºîjruÒÅ²v7WGFW"rÂ~Xˆ~X›.KÙ2uÕÒ"¦¶W“Ò&¶W’#à¢ÇãÇ7G&öæsç·¶Æ&VÇ×ÓÂ÷7G&öæsîûÉ§·¶&ööÄ–ç7V7E¶¶W•ÒææÖW×ÓÇFV×ÆFRbÖ–cÒ&&ööÄ–ç7V7E¶¶W•Òæ†–FFVâ#îûÈŽYË®išþKŠÞ™©‰xþûÈ“Â÷FV×ÆFSãÂ÷à¢ÇbÖ–cÒ&&ööÄ–ç7V7E¶¶W•Òææôf6W7ÇÆ6†V6·2ç6öÖR‚…¶µÒ“Óæ&ööÄ–ç7V7E¶¶W•Õ¶µÒ’"6Æ73Ò&&ööÂ×v&â#à¢·µ²âââ†&ööÄ–ç7V7E¶¶W•Òææôf6W3õ²~iz™Ú"uÓ¥µÒ’Âââæ6†V6·2æf–ÇFW"‚…¶µÒ“Óæ&ööÄ–ç7V7E¶¶W•Õ¶µÒ’æÖ‚…¶²ÆÅÒ“ÓæÂ²rr¶&ööÄ–ç7V7E¶¶W•Õ¶µÒ•Òæ¦ö–â‚r+rr—×Ð¢Â÷à¢ÇbÖVÇ6R6Æ73Ò&†–çB#îiÊ®j8X{®[ÈXú>8™ÙîkX[Ú.‹ëž8{¹^[¨þXk.z¨8ZÚNx+žh‰n˜XÉn™Ú#Â÷à¢Â÷FV×ÆFSà¢Ç6Æ73Ò&†–çB"bÖ–cÒ&&ööÄ–ç7V7BçF&vWBæ†4ÖöF–f–W'7ÇÆ&ööÄ–ç7V7Bæ7WGFW"æ†4ÖöF–f–W'2#îXú®j8iú^XéþZx¾{ÙjÎûÈÎKˆÞY
¾X[nK¹nKúîiKžYšŽk.XÎûÉ¾KˆÞj8iú^ˆz®KªN8#Â÷à¢Â÷6V7F–öãà¢Æ'WGFöâ6Æ73Ò&Ç’v–FR"¦F—6&ÆVCÒ"&ööÅ&VDöæÇ”ö¶’"6Æ–6³Ò&÷Vä&ööÅ&Wf–Wr#îXú®Šû¾[ˆ>[	Nš(NŠxƒÂö'WGFöãà¢Æ'WGFöâ6Æ73Ò'v–FR"¦F—6&ÆVCÒ"÷W&æB"6Æ–6³Ò&&ööÆVâ‚v6öæf–wW&Rr’#îKùÞZÙŽ[ˆ>[	NKúîiKžYšƒÂö'WGFöãà¢ÆF—bbÖ–cÒ'vV$&ööÂ#à¢Æ'WGFöâbÖ–cÒ'6fVD7WGFW""6Æ73Ò'v–FR"¦F—6&ÆVCÒ"6ä÷Vå6fVD7WGFW""6Æ–6³Ò&÷Vå6fVD7WGFW"#à¢··6fVD7WGFW"çf–Ww÷'D†–FFVãò~i‹îzK®[›n˜žKŠÒs¢~˜žKŠÒw×Þ[{.KùÞZÙŽXˆ~X›.KÙ>ûÉ§··6fVD7WGFW"ææÖW×Ð¢Âö'WGFöãà¢ÆF—bbÖ–cÒ'vV$&ööÂæ÷W&F–öãÓÓÒtD”ddU$Tä4RrbgvV$&ööÂç6öÇfW#ÓÓÒtU„5Br"6Æ73Ò'&÷r#à¢Æ'WGFöâ¦&–×&W76VCÒ'vV$&ööÂç6†÷uf–Ww÷'B"¦F—6&ÆVCÒ"6ä6†ævT&ööÆVåf—6–&–Æ—G’"&–ÖÆ&VÃÒ.[ˆ>[	NKúîiKžYšŽŠxnXú>[ÈX[2"6Æ–6³Ò&6†ævT&ööÆVåf—6–&–Æ—G’‚wf–Ww÷'Br’#îŠxnXú>ûÉ§··vV$&ööÂç6†÷uf–Ww÷'Cò~Y
þyJ‚s¢~i¨.XÂw×ÓÂö'WGFöãà¢Æ'WGFöâ¦&–×&W76VCÒ'vV$&ööÂç6†÷u&VæFW""¦F—6&ÆVCÒ"6ä6†ævT&ööÆVåf—6–&–Æ—G’"&–ÖÆ&VÃÒ.[ˆ>[	NKúîiKžYšŽk‹.iù>[ÈX[2"6Æ–6³Ò&6†ævT&ööÆVåf—6–&–Æ—G’‚w&VæFW"r’#îk‹.iù>ûÉ§··vV$&ööÂç6†÷u&VæFW#ò~Y
þyJ‚s¢~i¨.XÂw×ÓÂö'WGFöãà¢ÂöF—cà¢ÇbÖ–cÒ"&ööÄÆ–VB"6Æ73Ò&†–çB#î‹ùžK©¾Xø.i[[	®iÊ®KùÞZÙŽûÉ¾KùÞZÙŽK‹®KúîiKžYšŽYîh˜ÞXúþ[©NyJŽˆ{>{ÙjÎ8#Â÷à¢ÇbÖVÇ6RÖ–cÒ&&ööÄ6÷VçG2#î[Ù>X˜Þk.XÎûÉ§·¶&ööÄ6÷VçG2æ¦ö–â‚ròr—×ÞûÈŽx+žûÈþ‹ëžûÈþ™Ú.ûÈ“ÇFV×ÆFRbÖ–cÒ"&ööÄ6÷VçG5³%Ò#îûÈÎ{¹>iéÎiz™Ú#Â÷FV×ÆFSãÂ÷à¢ÇbÖVÇ6R6Æ73Ò&†–çB#îjÚNKúîiKžYšŽjŽizk9^YÊŽ{Ùš^š(NŠxŽûÉ¾iÊ®š¨ÎŠøk.XÎ{¹>iéÎ8#Â÷à¢ÆF—b6Æ73Ò'&÷r#ãÆ'WGFöâ¦&–×&W76VCÒ&Ö—'&÷""6Æ–6³Ò'6WDF—7Æ’‚vö&¦V7Br“¶Ö—'&÷#ÒÖ—'&÷"#îi‹îzK®k.XÃÂö'WGFöããÆ'WGFöâ¦F—6&ÆVCÒ"6ä&¶T&ööÆVâ"6Æ–6³Ò&÷Vä&¶T&ööÆVâ#î[©NyJŽˆ{>{ÙjÎ(
cÂö'WGFöããÆ'WGFöâ6Æ–6³Ò&&ööÆVâ‚w&VÖ÷fRr’#îz{¾™šCÂö'WGFöããÂöF—cà¢ÂöF—cà¢Âöf–VÆG6WCà¢Â÷FV×ÆFSà¢ÂôÖöF–f–W$6öçG&öÄÆ–÷WCà¢ÂõF'46öçFVçCà¢ÂõF'5&ö÷Cà¢ÂöF—cà¢Â÷FV×ÆFSà¢Âô&VFö6³à¢Æfö÷FW"6Æ73Ò'7FGW6Æ–æR#ãÇ7â&öÆSÒ'7FGW2"¦6Æ73Ò'·v&ã¦W''Ò#ç·¶W''ÇÇ7FGW7×ÓÂ÷7ãà¢Ç6ÖÆÂbÖ–cÒ'7FGW4ÖW6„6÷VçG2"§F—FÆSÒ'7FGW4ÖW6„6÷VçG2ç6VÆV7FVBò~XéþZx¾{ÙjÂ+r˜žKŠÞi[ûÈþh¾i[r¢~XéþZx¾{ÙjÎh¾i[r#à¢ÇFV×ÆFRbÖf÷#Ò"…²ÆÆ&VÅÒÆ’’–âÖöFW2"¦¶W“Ò&Æ&VÂ#ç·¶“òr+rs¢rw××·¶Æ&VÇ×Ò··7FGW4ÖW6„6÷VçG2ç6VÆV7FVBò7FGW4ÖW6„6÷VçG2ç6VÆV7FVE¶•Ò²ròr¢rw××··7FGW4ÖW6„6÷VçG2çF÷FÇ5¶•××ÓÂ÷FV×ÆFSà¢Â÷6ÖÆÃãÇ6ÖÆÂbÖ–cÒ'7FFR#å'··7FFRç&Wf—6–öç×Òòˆz®XªŽKùÞZÙƒÂ÷6ÖÆÃãÂöfö÷FW#à¢Ä–×÷'D–ÖvTæ÷F–6RbÖ–cÒ&–×÷'Dæ÷F–6R"¦ÖW76vSÒ&–×÷'Dæ÷F–6R"F—6Ö—73Ò&–×÷'Dæ÷F–6SÒrr"óà£ÂöF—cà£Â÷FV×ÆFSà £Ç7G–ÆSà¢æ÷6V&6‚×fV–Ç¶&6¶w&÷VæC¢3'Ð¢æ÷6V&6‡·v–GFƒ¦Ö–âƒSC‚Æ6Æ2ƒgrÒ3'‚’“·F÷¦Ö–âƒ#f‚Ãcg‚“·G&ç6f÷&Ó§G&ç6ÆFR‚ÓSRÃ“·FF–æs£7‡Ð¢æ÷6V&6‚ƒ'¶F—7Æ“¦fÆWƒ¶§W7F–g’Ö6öçFVçC§76RÖ&WGvVVã¶Ö&v–âÖ&÷GFöÓ£g‡Ð¢æ÷6V&6‚â–çWG·v–GFƒ£S¶&÷‚×6—¦–æs¦&÷&FW"Ö&÷ƒ·FF–æs£‡‚‡Ð¢æ÷6V&6‚VÇ¶Ö‚Ö†V–v‡C¦Ö–âƒC#‚ÃSWf‚“¶÷fW&fÆ÷s¦WFó·FF–æs£7‚¶Ö&v–ã£W‚¶Æ—7B×7G–ÆS¦æöæWÐ¢æ÷6V&6‚Æ—¶F—7Æ“¦fÆWƒ¶§W7F–g’Ö6öçFVçC§76RÖ&WGvVVã¶Æ–vâÖ—FV×3¦6VçFW#¶v£'ƒ·FF–æs£g‚—ƒ¶7W'6÷#§ö–çFW#¶&÷&FW"×&F—W3£7‡Ð¢æ÷6V&6‚Æ•¶&–×6VÆV7FVC×G'VU×¶&6¶w&÷VæC¢33S“ƒs¶6öÆ÷#¢6ffgÐ¢æ÷6V&6‚Æ’6ÖÆÇ¶Ö&v–âÖÆVgC£'ƒ¶÷6—G“¢ãƒ¶föçB×6—¦S£‡Ð£Â÷7G–ÆSà £Ç7G–ÆSà ¢ç&W7F÷&RÖ&V7·÷6—F–öã¦'6öÇWFS·&–v‡C£sGƒ·F÷£'ƒ·¢Ö–æFWƒ£S·FF–æs£G‚‡‡Ð£Â÷7G–ÆSà