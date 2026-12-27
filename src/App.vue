Warning: truncated output (original token count: 223171)
Total output lines: 11566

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
import ImageInterpolationPanel from './modules/mat-22/ImageInterpolationPanel.vue'
import ImageExtensionPanel from './modules/mat-23/ImageExtensionPanel.vue'
import ImageColorSpacePanel from './modules/mat-24/ImageColorSpacePanel.vue'
import {colorSpaceCommand,colorSpaceReceipt} from './modules/mat-24/image-color-space-contract.mjs'
import {extensionCommand,extensionReceipt} from './modules/mat-23/image-extension-contract.mjs'
import {interpolationCommand,interpolationReceipt} from './modules/mat-22/image-interpolation-contract.mjs'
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
  MenubarRoot,MenubarMenu,MenubarTrigger,MenubarPortal,MenubarContent,MenubarItem,MenubarSeparator,MenubarSub,MenubarSubTrigger,MenubarSubContent,
  TabsRoot,TabsList,TabsTrigger,TabsContent,
  DialogRoot,DialogTrigger,DialogPortal,DialogOverlay,DialogContent,DialogTitle,DialogDescription,DialogClose,
  CollapsibleRoot,CollapsibleTrigger,CollapsibleContent} from 'reka-ui'
const filePicker=ref(null),host=ref(null), state=shallowRef(null), busy=ref(false), status=ref('正在连接 Blender…'), err=ref('')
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
const workspaces=[['layout','布局'],['model','建模'],['uv','UV 编辑'],['inspect','检查']]
const primitives=[['plane','平面'],['cube','立方体'],['circle','圆轮廓'],['uv_sphere','UV 球体'],['ico_sphere','棱角球'],
  ['cylinder','圆柱体'],['cone','圆锥体'],['torus','圆环体'],['grid','网格平面'],['monkey','猴头（Suzanne）'],['empty','空网格']]
const menubarValue=ref(''),addDialog=ref(false),addDraft=ref(null)
const primitiveLabels={size:'尺寸',width:'宽度 X',height:'高度 Z',vertices:'顶点数',radius:'半径',depth:'深度',radius1:'底部半径',radius2:'顶部半径',end_fill_type:'封口方式',fill_type:'填充方式',segments:'经向段数',ring_count:'纬向环数',subdivisions:'细分级数',major_segments:'主环段数',minor_segments:'截面段数',major_radius:'主环半径',minor_radius:'截面半径',x_subdivisions:'X 向细分',y_subdivisions:'Y 向细分'}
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
const contextTabs=[['tool','toolSettings','工具'],['object','objectProperties','对象'],['mesh','meshData','网格数据'],['mods','wrench','修改器'],['material','material','材质']]
const nativeNames={VIEW_3D:'3D 视口',OUTLINER:'大纲视图',PROPERTIES:'属性编辑器',DOPESHEET_EDITOR:'动画摄影表',
  TIMELINE:'时间轴',IMAGE_EDITOR:'图像编辑器',TEXT_EDITOR:'文本编辑器',NODE_EDITOR:'节点编辑器'}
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
const materialPreviewMessage=ref('')
const canMaterialPreview=computed(()=>{
  if(quadActive.value||wirePreviewOwner.value||state.value?.materialTexturesEnabled!==true)return false
  const current=mesh.value,meta=[current?.materialTextures,current?.evaluated?.materialTextures,
    ...(state.value?.context||[]).map(e=>e.materialTextures)]
  return meta.some(m=>m?.block===null&&Array.isArray(m.triangles)&&m.triangles.length>0)
})
const shadeSlots=computed(()=>baseShadeSlots.map(slot=>slot.value==='MATERIAL'?{...slot,enabled:canMaterialPreview.value}:slot))
watch(canMaterialPreview,enabled=>{if(!enabled&&shading.value==='MATERIAL'){shading.value='SOLID';materialPreviewMessage.value='当前原生显示纹理不可用'}})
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
  if(materialTextureScope(scope.object,scope.source)?.id!==scope.id)throw Error('材质纹理范围已变化')
  const q=new URLSearchParams({object:scope.object,owner:scope.owner,source:scope.source,revision:String(scope.revision),asset})
  const reply=await api('/api/material-texture?'+q,{headers:{'X-Modeler-Token':auth},signal:signal?AbortSignal.any([signal,AbortSignal.timeout(32000)]):AbortSignal.timeout(32000)})
  if(materialTextureScope(scope.object,scope.source)?.id!==scope.id||reply.object!==scope.object||reply.owner!==scope.owner||
     reply.source!==scope.source||reply.revision!==scope.revision||reply.asset!==asset)throw Error('材质纹理回执已过期')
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
  if(shapeKeyScope.value?.id!==scope.id)throw Error('形态键读取范围已变化')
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
    throw Error('当前形态求值范围已失效')
  const q=new URLSearchParams({object:scope.object,revision:String(scope.revision)})
  return api('/api/shape-key-evaluation?'+q,{headers:{'X-Modeler-Token':auth},signal:AbortSignal.any([signal,AbortSignal.timeout(32000)])})
}
async function previewShapeParameters(scope,sequence,parameters,signal){
  const live=shapeKeyScope.value
  if(state.value?.shapeParametersEnabled!==true||scope.id!==live?.id||!live.canWrite||vp?.hasGrab())throw Error('当前形态预览范围已失效')
  return api('/api/preview-shape-parameters',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
    body:JSON.stringify({object:scope.object,revision:scope.revision,sequence,parameters}),signal:AbortSignal.any([signal,AbortSignal.timeout(32000)])})
}
function showShapeEvaluation(scope,reply,kind='parameters'){
  if(state.value?.shapeParametersEnabled!==true||scope.id!==shapeKeyScope.value?.id||display.value!=='object'||
     mesh.value?.editable!==false||!vp||vp.hasGrab()||numericTransform.value||!shapeEvaluationMatches(reply,scope,mesh.value))
    throw Error('无法证明原生求值顶点与当前网格索引一致')
  shapeEvaluationOwner={id:scope.id,kind}
  // This only changes rendered positions, not state.mesh, source topology, or native selection.
  vp.linearPreview(reply.positions.map((point,index)=>[index,point]))
}
let shapeCageOwner=null
async function readShapeKeyVertices(scope,key,signal){
  if(state.value?.shapeVerticesEnabled!==true||scope.id!==shapeKeyScope.value?.id)throw Error('形态键顶点范围已失效')
  const q=new URLSearchParams({object:scope.object,revision:String(scope.revision),key})
  return api('/api/shape-key-vertices?'+q,{headers:{'X-Modeler-Token':auth},signal:AbortSignal.any([signal,AbortSignal.timeout(32000)])})
}
async function previewShapeVertices(scope,sequence,patch,signal){
  const live=shapeKeyScope.value
  if(state.value?.shapeVerticesEnabled!==true||scope.id!==live?.id||!live.canWrite||!shapeCageOwner||shapeCageOwner.scope.id!==scope.id||shapeCageOwner.key!==patch.key||vp?.hasGrab())
    throw Error('形态键原始笼预览范围已失效')
  return api('/api/preview-shape-key-vertices',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
    body:JSON.stringify({object:scope.object,revision:scope.revision,sequence,patch}),signal:AbortSignal.any([signal,AbortSignal.timeout(32000)])})
}
function showShapeCage(scope,raw,index,onPick,onClose){
  if(state.value?.shapeVerticesEnabled!==true||scope.id!==shapeKeyScope.value?.id||display.value!=='object'||
    !vp||vp.hasGrab()||numericTransform.value||mesh.value?.editable!==false||
    !rawShapeKeySnapshot(raw,scope,raw?.key)||!shapeEvaluationMatches(raw,scope,mesh.value))
    throw Error('无法证明原始形态键笼坐标与当前网格索引一致')
  shapeCageOwner={scope,key:raw.key,onClose}
  vp.setShapeKeyCage(raw,index,(n)=>{
    if(shapeCageOwner?.scope.id===scope.id&&shapeCageOwner.key===raw.key&&shapeKeyScope.value?.id===scope.id)onPick(n)
  })
}
function clearShapeCage(scope,key){
  if(shapeCageOwner?.scope.id===scope?.id&&shapeCageOwner.key===key){shapeCageOwner=null;vp?.setShapeKeyCage(null)}
}
function showVertexEvaluation(scope,reply){
  if(shapeCageOwner?.scope.id!==scope.id)throw Error('当前原始形态键笼已关闭')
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
  const labels=[edgeMeasureOn.value&&canShowEdgeMeasure.value?'边长':null,
    edgeAngleOn.value&&canShowEdgeAngle.value?'边角':null,faceAreaOn.value&&canShowFaceArea.value?'面积':null,
    faceAngleOn.value&&canShowFaceAngle.value?'面角':null].filter(Boolean)
  return (labels.length===1?labels[0]:'')+'测量坐标空间'
})

const normalLengthLabel=computed(()=>{
  const labels=[showVertexNormalLength.value?'顶点法线世界长度':null,showSplitNormalLength.value?'分裂法线世界长度':null,
    showFaceNormalLength.value?'面法线世界长度':null].filter(Boolean)
  return labels.length===1?labels[0]:'法线世界长度'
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
    status.value='悬停相连选择仅支持实心原网格（无修改器）；缺失面缝合线、X-Ray 与重叠拾取未接入'
    return true
  }
  const source=mesh.value,seed=vp?.hoveredLinkedElement?.(source,toRaw(source),mode.value)
  if(!Number.isSafeInteger(seed)){
    status.value='请悬停一个明确可见的点、边或面；未改变选区（重叠拾取不支持）'
    return true
  }
  const result=linkedPickSelection(source,mode.value,seed,sel.value,meshPickHistory.value,e.shiftKey===true)
  if(!result){status.value='当前元素没有可遍历的可见连通分量；未改变选区';return true}
  if(result.selected.length!==sel.value.length||result.selected.some((id,i)=>id!==sel.value[i])){
    sel.value=result.selected
    meshPickHistory.value=result.history
  }
  status.value=(e.shiftKey?'取消相连选择：':'增加相连选择：')+result.component.length+' '+labels[mode.value]+(mode.value==='f'?' · 默认缝合线分隔':'')+' · 未写入存档'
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
  const loose=kind==='LOOSE',interior=kind==='INTERIOR_FACES',sides=kind==='FACES_BY_SIDES',length=kind==='SIMILAR_EDGE_LENGTH',area=kind==='SIMILAR_FACE_AREA',direction=kind==='SIMILAR_EDGE_DIRECTION',edgeFaces=kind==='SIMILAR_EDGE_FACES',perimeter=kind==='SIMILAR_FACE_PERIMETER',normal=kind==='SIMILAR_FACE_NORMAL',material=kind==='SIMILAR_FACE_MATERIAL',faceSides=kind==='SIMILAR_FACE_SIDES',vertexEdges=kind==='SIMILAR_VERT_EDGES',vertexFaces=kind==='SIMILAR_VERT_FACES',vertexNormal=kind==='SIMILAR_VERT_NORMAL',edgeSeam=kind==='SIMILAR_EDGE_SEAM',edgeSharp=kind==='SIMILAR_EDGE_SHARPNESS',faceSmooth=kind==='SIMILAR_FACE_SMOOTH',coplanar=kind==='SIMILAR_FACE_COPLANAR',edgeAngle=kind==='SIMILAR_EDGE_FACE_ANGLE',edgeCrease=kind==='SIMILAR_EDGE_CREASE',edgeBevel=kind==='SIMILAR_EDGE_BEVEL',vertexCrease=kind==='SIMILAR_VERT_CREASE',vertexGroups=kind==='SIMILAR_VERT_GROUPS',edgeFreestyle=kind==='SIMILAR_EDGE_FREESTYLE',faceFreestyle=kind==='SIMILAR_FACE_FREESTYLE',faceRegions=kind==='SIMILAR_FACE_REGIONS',label=faceRegions?'相似面区域':faceFreestyle?'相同Freestyle面标记':edgeFreestyle?'相同Freestyle边标记':vertexGroups?'相同正权重顶点组':vertexCrease?'相似点折痕权重':edgeBevel?'相似倒角权重':edgeCrease?'相似折痕权重':edgeAngle?'相邻面夹角':coplanar?'相似共面':faceSmooth?'相同平直/平滑状态':edgeSharp?'相同锐边状态':edgeSeam?'相同接缝状态':vertexNormal?'相似点法线':vertexFaces?'相邻面数量':vertexEdges?'相连边数量':faceSides?'相似多边形边数':material?'相同材质（原生 DATA 槽）':normal?'相似法线方向':perimeter?'相似周长':edgeFaces?'相邻面数量':direction?'相似边方向':area?'相似面积':length?'相似边长':sides?'按边数选面':loose?'松散几何':interior?'内部面选择':'非流形选择'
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
        err.value=label+'：无法验证原生 Blender 选区回执';return
      }
      sel.value=reply.ids;meshPickHistory.value=reply.history
      err.value=''
      status.value='原生'+label+'：'+(extend?'新增 '+(reply.ids.length-ids.length)+' '+labels[activeMode]+' · 共选 '+reply.ids.length+' '+labels[activeMode]:reply.ids.length+' '+labels[activeMode]+' · 已替换选区')+' · 未写入存档'
    }).catch(e=>{if(current())err.value=label+'失败：'+e.message})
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
const metricLabel=computed(()=>faceMetric.value==='VERT_CREASE'?'点折痕权重':faceMetric.value==='EDGE_BEVEL'?'倒角权重':faceMetric.value==='EDGE_CREASE'?'折痕权重':faceMetric.value==='EDGE_FACE_ANGLE'?'相邻面夹角':faceMetric.value==='VERT_NORMAL'?'法线方向':faceMetric.value==='VERT_FACES'?'相邻面数量':faceMetric.value==='VERT_EDGES'?'相连边数量':faceMetric.value==='SIDES'?'多边形边数':faceMetric.value==='COPLANAR'?'共面':faceMetric.value==='NORMAL'?'法线方向':faceMetric.value==='PERIMETER'?'周长':'面积')
const angularMetric=computed(()=>['NORMAL','VERT_NORMAL'].includes(faceMetric.value))
const metricUnit=computed(()=>faceMetric.value==='VERT_CREASE'?'点折痕权重（0–1）':faceMetric.value==='EDGE_BEVEL'?'倒角权重（0–1）':faceMetric.value==='EDGE_CREASE'?'折痕权重（0–1）':faceMetric.value==='EDGE_FACE_ANGLE'?'弧度（原生阈值 0–1）':angularMetric.value?'度':faceMetric.value==='COPLANAR'?'原生无量纲阈值（0–1）':faceMetric.value==='PERIMETER'?'Blender 单位':'Blender 单位²')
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
  status.value='选择活动相机 · '+(target.source==='LOCAL'?'局部相机':'场景相机')+' '+target.name+' · 未写入存档'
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
    if(!selection){status.value='当前快照与原生镜像名称范围不同，选区未改变';return false}
    await applyObjectSelection(selection)
    if(objectSelection.value===selection)
      status.value=(extend?'扩展镜像名称选择':'镜像名称选择')+'：匹配 '+result.steps.filter(step=>step.target!==null).length+
        ' 个对象 · 已选 '+selection.selected.length+' 个对象 · 未写入存档'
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
  status.value=(extend?'按类型扩展选区：':'按类型全选：')+objectSelectTypeRows.find(item=>item?.[0]===kind)[1]+
    ' · 已选 '+selection.selected.length+' 个对象 · 未写入存档'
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
    if(!patternScopeCurrent(scope)){objectPatternError.value='项目或选区已改变，请关闭后重新打开';return}
    const selection=applyPatternQuery(scope.selection,scope.state.objects,draft,result)
    if(!selection){objectPatternError.value='当前快照与原生匹配范围不同，选区未改变';return}
    objectPatternOpen.value=false
    void applyObjectSelection(selection)
    status.value='按模式选择：匹配 '+result.matches.length+' 个对象 · 已选 '+selection.selected.length+' 个对象 · 未写入存档'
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
    status.value=collectionChoiceScope.value.extend?'已取消集合选择，保留原选区 · 未写入存档':
      '已取消集合选择，可见选区已按原生替换规则清空 · 未写入存档'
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
  status.value='成组选择 · 集合 '+choice.name+'：匹配 '+choice.count+' 个对象 · 已选 '+choice.selection.selected.length+' 个对象 · 未写入存档'
  return true
}
async function applyGroupedCollection(scope,draft,result){
  const plan=groupedCollectionPlan(scope.selection,scope.state.objects,draft,result)
  if(!plan){status.value='当前快照与原生集合范围不同，选区未改变';return false}
  const {base,choices}=plan
  if(!choices.length){
    await applyObjectSelection(base)
    status.value=(draft.extend?'活动对象不属于普通集合，保留原选区':'活动对象不属于普通集合，清空可见选区')+' · 未写入存档'
    return true
  }
  if(!choices.some(choice=>choice.selection)){
    status.value='集合匹配到网页尚不支持选择的对象类型，选区未改变';return false
  }
  if(choices.length===1){
    const choice=choices[0]
    await applyObjectSelection(choice.selection)
    if(objectSelection.value===choice.selection)
      status.value='成组选择 · 集合 '+choice.name+'：匹配 '+choice.count+' 个对象 · 已选 '+choice.selection.selected.length+' 个对象 · 未写入存档'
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
    if(!selection){status.value='当前快照与原生层级范围不同，选区未改变';return false}
    await applyObjectSelection(selection)
    if(objectSelection.value===selection)
      status.value='成组选择 · '+groupedRows.find(row=>row[0]===kind)[1]+'：匹配 '+result.matches.length+
        ' 个对象 · 已选 '+selection.selected.length+' 个对象 · 未写入存档'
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
    status.value='相连选择：没有新增的共享网格数据对象 · 未写入存档'
    return true
  }
  void applyObjectSelection(result)
  status.value=(extend?'相连选择 · 扩展网格数据':'相连选择 · 网格数据')+' · 已选 '+result.selected.length+' 个对象 · 未写入存档'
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
    status.value=(extend?'活动对象无材质，保留原选区':'活动对象无材质，清空可见选区')+' · 未写入存档'
    return true
  }
  if(extend&&selection.selected.length===current.selected.length&&selection.selected.every((n,i)=>n===current.selected[i])){
    status.value='相连选择：没有新增的共享材质对象 · 未写入存档'
    return true
  }
  void applyObjectSelection(selection)
  status.value=(extend?'相连选择 · 扩展材质':'相连选择 · 活动材质')+' · 已选 '+selection.selected.length+' 个对象 · 未写入存档'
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
let uvViewIntent=0,normalUvOpenBeforeWorkspace=false
const uvVisible=computed(()=>uvOpen.value&&!previewing.value&&!inCamera.value&&!localTarget.value)
const uvPanelVisible=computed(()=>workspace.value==='uv'||uvVisible.value)
const canOpenUv=computed(()=>online.value&&objectPicked.value&&!!mesh.value&&!busy.value&&!previewing.value&&
  !inCamera.value&&!localTarget.value&&!numericTransform.value&&tool.value==='select')
const uvInfo=computed(()=>objectPicked.value&&mesh.value?.uvInfo?
  mesh.value.uvInfo:{maps:[],active:null,block:'请选择一个网格对象'})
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
    vp?.setMesh(result.mesh,false,result.context||[])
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
    syncViewport();vp?.setMesh(state.value.mesh,false,state.value.context||[])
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
    workspacePanelState.clear();workspaceViewportState.clear();normalUvOpenBeforeWorkspace=false;query.value='';propTab.value=defaultPropertyTab(workspace.value)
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
async function loadImageInterpolation(scope,signal){
  if(state.value?.imageInterpolationEnabled!==true||scope.id!==baseColorTextureScope.value?.id)throw Error('原生插值读取范围失效')
  const q=new URLSearchParams({object:scope.object,revision:String(scope.revision)})
  return api('/api/image-interpolation?'+q,{headers:{'X-Modeler-Token':auth},signal:AbortSignal.any([signal,AbortSignal.timeout(32000)])})
}
async function commitImageInterpolation(scope,command,before){
  const live=baseColorTextureScope.value,exact=interpolationCommand(live,before,command?.interpolation)
  if(state.value?.imageInterpolationEnabled!==true||!live?.canWrite||live.id!==scope.id||!exact||JSON.stringify(exact)!==JSON.stringify(command)||vp?.hasGrab())return false
  busy.value=true;err.value='';status.value='原生图像插值…'
  try{
    const r=await api('/api/edit',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify({op:'material_image_interpolation',object:scope.object,revision:scope.revision,data:command})})
    if(baseColorTextureScope.value?.id!==scope.id||!interpolationReceipt(r,scope,command,before)){
      try{await refresh()}catch{}
      err.value='原生图像插值回执失效，请核对已保存历史，不要重复提交';return false
    }
    accept(r,false,[...sel.value]);status.value='原生图像插值已保存 · '+command.interpolation;return true
  }catch(e){err.value=e?.message??'原生插值未确认';try{await refresh()}catch{};return false}
  finally{busy.value=false}
}
async function loadImageExtension(scope,signal){
  if(state.value?.imageExtensionEnabled!==true||scope.id!==baseColorTextureScope.value?.id)throw Error('原生延展读取范围失效')
  const q=new URLSearchParams({object:scope.object,revision:String(scope.revision)})
  return api('/api/image-extension?'+q,{headers:{'X-Modeler-Token':auth},signal:AbortSignal.any([signal,AbortSignal.timeout(32000)])})
}
async function commitImageExtension(scope,command,before){
  const live=baseColorTextureScope.value,exact=extensionCommand(live,before,command?.extension)
  if(state.value?.imageExtensionEnabled!==true||!live?.canWrite||live.id!==scope.id||!exact||JSON.stringify(exact)!==JSON.stringify(command)||vp?.hasGrab())return false
  busy.value=true;err.value='';status.value='原生图像延展…'
  try{
    const r=await api('/api/edit',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify({op:'material_image_extension',object:scope.object,revision:scope.revision,data:command})})
    if(baseColorTextureScope.value?.id!==scope.id||!extensionReceipt(r,scope,command,before)){
      try{await refresh()}catch{}
      err.value='原生图像延展回执失效，请核对已保存历史，不要重复提交';return false
    }
    accept(r,false,[...sel.value]);status.value='原生图像延展已保存 · '+command.extension;return true
  }catch(e){err.value=e?.message??'原生延展未确认';try{await refresh()}catch{};return false}
  finally{busy.value=false}
}
async function loadImageColorSpace(scope,signal){
  if(state.value?.imageColorSpaceEnabled!==true||scope.id!==baseColorTextureScope.value?.id)throw Error('原生色彩空间读取范围失效')
  const q=new URLSearchParams({object:scope.object,revision:String(scope.revision)})
  return api('/api/image-color-space?'+q,{headers:{'X-Modeler-Token':auth},signal:AbortSignal.any([signal,AbortSignal.timeout(32000)])})
}
async function commitImageColorSpace(scope,command,before){
  const live=baseColorTextureScope.value,exact=colorSpaceCommand(live,before,command?.colorSpace)
  if(state.value?.imageColorSpaceEnabled!==true||!live?.canWrite||live.id!==scope.id||!exact||JSON.stringify(exact)!==JSON.stringify(command)||vp?.hasGrab())return false
  busy.value=true;err.value='';status.value='原生图像色彩空间…'
  try{
    const r=await api('/api/edit',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify({op:'material_image_color_space',object:scope.object,revision:scope.revision,data:command})})
    if(baseColorTextureScope.value?.id!==scope.id||!colorSpaceReceipt(r,scope,command,before)){
      try{await refresh()}catch{}
      err.value='原生图像色彩空间回执失效，请核对已保存历史，不要重复提交';return false
    }
    accept(r,false,[...sel.value]);status.value='原生图像色彩空间已保存 · '+command.colorSpace;return true
  }catch(e){err.value=e?.message??'原生色彩空间未确认';try{await refresh()}catch{};return false}
  finally{busy.value=false}
}
async function loadBaseColorTexture(scope,signal){
  if(scope.id!==baseColorTextureScope.value?.id)throw Error('材质图像读取范围已变化')
  const q=new URLSearchParams({object:scope.object,revision:String(scope.revision)})
  return api('/api/base-color-texture?'+q,{headers:{'X-Modeler-Token':auth},signal:AbortSignal.any([signal,AbortSignal.timeout(32000)])})
}
async function loadBaseColorTextureContent(scope,signal){
  if(scope.id!==baseColorTextureScope.value?.id)throw Error('材质图像读取范围已变化')
  const q=new URLSearchParams({object:scope.object,revision:String(scope.revision),index:String(scope.index),fromCount:String(scope.fromCount),material:scope.material})
  return api('/api/base-color-texture-content?'+q,{headers:{'X-Modeler-Token':auth},signal:AbortSignal.any([signal,AbortSignal.timeout(32000)])})
}
async function commitBaseColorTexture(scope,descriptor){
  const live=baseColorTextureScope.value
  if(!live?.canWrite||live.id!==scope.id||!scope.material||!Number.isSafeInteger(scope.index)||vp?.hasGrab())return false
  let uploadId=null
  busy.value=true;err.value='';status.value='正在验证本地图像和原生活动槽…'
  try{
    const q=new URLSearchParams({object:scope.object,revision:String(scope.revision),index:String(scope.index),fromCount:String(scope.fromCount),material:scope.material,filename:descriptor.name})
    const stage=await api('/api/base-color-texture/upload?'+q,{method:'POST',headers:{'Content-Type':'application/octet-stream','X-Modeler-Token':auth},body:descriptor.file})
    if(typeof stage?.uploadId==='string'&&/^[0-9a-f]{48}$/.test(stage.uploadId))uploadId=stage.uploadId
    if(baseColorTextureScope.value?.id!==scope.id||!validateTextureStage(stage,scope,descriptor))
      throw Error('图像上传范围或原生校验回执已失效；请重新选择')
    status.value='正在写入原生 Base Color 图像并打包…'
    const out=await api('/api/edit',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
      body:JSON.stringify({op:'material_slot_base_color_texture',object:scope.object,revision:scope.revision,
      data:{index:scope.index,fromCount:scope.fromCount,material:scope.material,uploadId}})})
    if(baseColorTextureScope.value?.id!==scope.id||!validateTextureReceipt(out,scope,descriptor)){
      try{await refresh()}catch{}
      err.value='原生图像事务回执无法确认；请核对已保存存档，不要重复提交';status.value='Base Color 图像需核验'
      return false
    }
    accept(out,false,[...sel.value]);status.value='Base Color 原生图像已连接并打包'
    return true
  }catch(e){
    err.value=e?.message??'原生图像提交未获确认';status.value='Base Color 图像未确认'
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

const desc={bridge_edge_loops_native:'原生桥接循环边',subdivide_mesh:'原生网格细分',subdivide_wire:'细分独立裸边',extrude_vertex_wire:'挤出独立顶点',delete_edge_loop:'删除边循环',collapse_wire:'塌陷独立线链',delete_mesh_object:'删除单个网格对象',delete_mesh_object_preserve_material:'删除对象并保留材质（Fake User）',outset_faces:'外插邻面',spin_wire:'旋绕',solidify_faces:'面实体化',dissolve_degenerate:'退化溶解',delete_loose:'删除松散元素',split_nonplanar_faces:'拆分非平面',planarize_faces:'面平面化',extrude_along_normals:'沿法线挤出',to_sphere:'球形化',bisect_mesh:'平分网格',shrink_fatten:'法向缩放',inset_individual_faces:'内插各个面',extrude_individual_faces:'挤出各个面',vertex_bevel:'顶点倒角',grid_fill:'网格填充',material_slot_create_bind:'在活动空槽新建材质',proportional_move:'比例移动顶点',knife_folded_path:'有限折面切割',knife_path:'多面共面直线切割',knife_segment:'单面切割',material_slot_bind:'绑定已有材质到活动空槽',material_slot_add_empty:'添加空材质槽',material_slot_link_mode:'更改活动材质槽链接',material_slot_move:'重排活动材质槽',material_slot_rename:'重命名活动材质',material_slot_remove:'移除未使用的活动材质槽',material_slot_attach:'追加已有材质',material_slot_color:'修改纯色材质',material_slot_create:'新建纯色材质',material_slot_assign:'分配面材质',material_slot_activate:'设置活动材质槽',edge_bevel_weight:'设置边倒角权重',vertex_group:'编辑顶点组',uv_reset:'重置所选面 UV',uv_pin:'设置 UV 固定点',uv_rename:'重命名 UV 图层',uv_average:'统一活动 UV 岛比例',uv_pack:'打包整个活动 UV 图层',uv_activate:'设置活动编辑 UV 图层',uv_create:'新建 UV 图层',uv_lightmap_pack:'光照贴图打包',uv_follow_active_quads:'沿活动四边面展开',uv_project_from_view:'从视角投影',uv_transform_selected:'编辑选中 UV 角点',uv_unwrap:'展开所选面 UV',uv_smart_project:'智能 UV 投影',uv_native_projection:'原生几何 UV 投影',edge_seam:'设置 UV 接缝',edge_sharp:'设置锐边标记',face_shading:'设置面着色',edge_crease:'设置边折痕',smooth_vertices:'平滑顶点',poke_faces:'面中心细分',rotate_edge:'旋转选中边',planar_decimate_modifier:'平面简化修改器',edge_split_modifier:'拆边修改器',weld_modifier:'焊接修改器',cube:'创建立方体',empty:'创建空网格',add:'添加顶点',make:'建边／面',move:'移动',mesh_linear:'网格旋转／缩放',cursor_place:'放置 3D 游标',cursor_to_world_origin:'3D 游标重置到世界原点',cursor_to_grid:'3D 游标原生单位栅格吸附',cursor_to_objects_selected:'3D 游标原生吸附到所选对象',viewport_pose:'保存 Blender 视角',selection_to_cursor:'选区吸附到游标',selection_to_cursor_individual:'所选顶点逐个吸附到游标',selection_to_cursor_keep_offset:'选区原生保留偏移吸附到游标',selection_to_grid:'所选顶点原生逐个吸附到单位栅格',selection_to_active:'所选顶点吸附到活动元素',cursor_to_edit_active:'3D 游标吸附到活动元素',cursor_to_edit_selected:'3D 游标原生吸附到所选网格元素',item_center:'设置选区中心坐标',objects_to_cursor:'物体组吸附到游标',objects_to_active:'选中项吸附到活动项',objects_to_cursor_individual:'选中项逐个吸附到游标',objects_to_cursor_keep_offset:'选中项原生保留偏移吸附到游标',objects_to_grid:'物体原生逐个吸附到单位栅格',delete:'删除',extrude:'挤出',duplicate_elements:'复制网格选区',split_faces:'原地拆分选面',bridge_rims:'桥接边界环',fill_rim:'填充开口为面',triangulate_faces:'三角化选面',join_tri_pair:'三角对转四边面',inset_face:'面内插',bevel_edge:'边倒角',weld_distance:'按距离合并',merge_target:'合并到目标',vertex_slide:'顶点滑移',dissolve_edge:'溶解边',connect_vertex_path:'连接顶点路径',dissolve_vertices:'溶解顶点',limited_dissolve:'有限溶解',symmetrize:'对称化',normals:'重算法线',mirror:'更新镜像',undo:'撤销',redo:'重做',history:'恢复存档',object_transform:'对象变换',object_grab_move:'物体 G 移动',object_grab_rotate:'物体 R 旋转',object_grab_scale:'物体 S 缩放',object_dimensions:'调整对象尺寸',primitive:'添加几何体',adjust_primitive:'调整几何体',boolean:'布尔',boolean_pair_difference:'快速差集修改器',boolean_pair_operation:'快速布尔修改器',boolean_bake:'应用原生布尔至网格',boolean_visibility:'布尔显示开关',mirror_visibility:'镜像显示开关',solidify:'实体化修改器',bevel_modifier:'倒角修改器',mirror_bake:'应用原生镜像至网格',loopcut:'环切',object_hide_selected:'隐藏所选对象',object_reveal_hidden:'显示隐藏对象',object_hide_unselected:'隐藏未选网格',mesh_visibility:'更新网格可见性',separate_islands:'分离所选部件',join_meshes:'合并为活动对象',duplicate_mesh:'独立复制对象',duplicate_linked_mesh:'创建共享网格副本',make_single_user_mesh:'解除选中对象的网格共享',rename_mesh:'重命名对象',apply_mesh_transform:'应用对象变换',origin_to_cursor:'设置原点到 3D 游标',origin_to_geometry:'设置原点到几何体',geometry_to_origin:'移动几何体到原点',origin_to_surface:'设置原点到表面质心',origin_to_volume:'设置原点到体积质心',visibility:'切换对象可见性',render_visibility:'切换对象渲染可见性',modifier_stack_move:'调整修改器栈顺序',mirror_reorder:'移动所选镜像',reorder_pair:'调整镜像与布尔顺序'}
Object.assign(desc,{shape_key_create:'创建原生形态键',shape_key_rename:'重命名原生形态键',shape_key_parameters:'更新原生形态键参数',shape_key_vertices:'更新指定原生形态键顶点'})
async function edit(op,data={},objectName=name.value,knifeSource=null,gHistoryScope=null){
  const keyWrite=['shape_key_create','shape_key_rename','shape_key_parameters','shape_key_vertices'].includes(op),keyScope=keyWrite?shapeKeyScope.value:null
  if(keyWrite&&(!keyScope?.canWrite||objectName!==keyScope.object||vp?.hasGrab()||vp?.isQuadView?.()))return false
  if(vp?.isQuadView?.()){status.value="四视图仅导航，请先恢复单视口编辑";return false}
  if(objectDeleteOpen.value){status.value='请先确认或取消对象删除；未写入存档';return false}
  if(localTarget.value&&(!inLocalView(localTarget.value,objectName)||
      ['cube','empty','rename_mesh','duplicate_mesh','duplicate_linked_mesh','make_single_user_mesh','separate_islands','join_meshes','visibility','render_visibility','boolean','boolean_bake','mirror_bake','boolean_pair_difference','boolean_pair_operation','viewport_pose','objects_to_active','objects_to_cursor_individual','objects_to_cursor_keep_offset','objects_to_grid'].includes(op)||
      ['primitive','adjust_primitive'].includes(op)&&data.geometryMode!=='edit')){
    status.value='先退出局部视图，再执行这个操作';return
  }
  if(numericTransform.value){status.value='请先确认或取消当前变换';return}
  if(previewing.value){status.value='先返回存档帧，再编辑';return}
  if(inCamera.value){status.value='先按 Num0 退出只读相机取景，再编辑';return}
  if(!online.value||busy.value||!state.value)return
  if(readOnlyObject.value&&!['cursor_place','cursor_to_world_origin','cursor_to_grid','cursor_to_objects_selected','viewport_pose','objects_to_cursor','objects_to_active','objects_to_cursor_individual','objects_to_cursor_keep_offset','objects_to_grid','undo','redo','history'].includes(op)){status.value='当前对象只读，未修改项目';return}
  if(modelLocked.value&&!['cursor_place','cursor_to_world_origin','cursor_to_grid','cursor_to_objects_selected','viewport_pose','objects_to_cursor','objects_to_active','objects_to_cursor_individual','objects_to_cursor_keep_offset','objects_to_grid','join_meshes','boolean_pair_difference','boolean_pair_operation','object_hide_selected','object_reveal_hidden','object_hide_unselected','visibility','render_visibility','undo','redo','history'].includes(op)){status.value='建模写入仅支持单个已选中的活跃网格';return}
  if(!objectPicked.value&&!['cursor_place','cursor_to_world_origin','cursor_to_grid','cursor_to_objects_selected','viewport_pose','objects_to_cursor','objects_to_active','objects_to_cursor_individual','objects_to_cursor_keep_offset','objects_to_grid','join_meshes','boolean_pair_difference','boolean_pair_operation','cube','empty','primitive','object_hide_selected','object_reveal_hidden','object_hide_unselected','visibility','render_visibility','undo','redo','history'].includes(op)){status.value='请先选中一个网格';return}
  if(op==='delete_mesh_object'||op==='delete_mesh_object_preserve_material'){
    const confirmed=knifeSource&&confirmedObjectDeleteCommand(knifeSource.scope,objectDeleteLiveState(),
      knifeSource.proof,knifeSource.sequence,op==='delete_mesh_object_preserve_material'?knifeSource.choice:true)
    if(!knifeSource||knifeSource.receiptGeneration!==objectDeleteReceiptGeneration||
       confirmed?.op!==op||JSON.stringify(confirmed?.data)!==JSON.stringify(data)||
       objectName!==knifeSource.scope.object){status.value='对象删除确认已失效；未写入存档';return false}
  }
  const editLabel=op==='normals'&&data.method==='FLIP'?'翻转所选面法线':op==='uv_pin'?(data.pin?'固定所选面 UV':'取消固定所选面 UV'):desc[op]
  busy.value=true;err.value='';status.value=editLabel+'…'
  const stamp=performance.now()
  try{
    const r=await api(op==='bridge_edge_loops_native'?'/api/bridge-edge-loops':op==='subdivide_mesh'?'/api/subdivide-mesh':op==='uv_transform_selected'?'/api/uv-transform':'/api/edit',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
      body:JSON.stringify({op,revision:state.value.revision,object:objectName||null,data})})
    if(keyWrite&&(shapeKeyScope.value?.id!==keyScope.id||!(op==='shape_key_vertices'?vertexReceiptMatches(r,keyScope,data):validateShapeKeyReceipt(r,keyScope,op,data)))){
      try{await refresh()}catch{}
      err.value='形态键响应范围或回执无法确认；请核对当前历史，不要重复提交'
      status.value='形态键结果需核验'
      return false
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
          display.value!=='edit'||mode.value!=='f'||sel.value.length!==knifeSource.ids.length||
          !sel.value.every((id,i)=>id===knifeSource.ids[i])||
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
    if(op==='subdivide_mesh'){
      const source=knifeSource?.scope
      if(!source||subdivideMeshGeneration.value!==source.generation||mesh.value!==source.mesh||
          vertexGroupDocumentEpoch.value!==source.epoch||name.value!==source.object||
          state.value?.revision!==source.revision||workspace.value!==source.workspace||
          display.value!=='edit'||mode.value!==source.mode||sel.value.length!==source.ids.length||
          !sel.value.every((id,i)=>id===source.ids[i])||
          !validSubdivideReceipt(r,source,knifeSource.preview,knifeSource.sequence)){
        err.value='原生细分回执或编辑范围无法确认，请核对当前存档，不要重复提交。'
        status.value='原生细分结果需核验';return false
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
        err.value='原生桥接回执或编辑范围无法确认，请核对当前存档，不要重复提交。'
        status.value='原生桥接结果需核验';return false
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
    status.value=editLabel+'完成 · '+Math.round(performance.now()-stamp)+' ms'
    return true
  }catch(e){
    err.value=e.message;status.value='未提交'
    if(e.code===409||e.code===403){try{await refresh()}catch{}}
    if(!e.code||e.code===503){online.value=false;status.value='正在重新连接…'}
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
  '缩放工具：白色中心均匀缩放'+(objectScaleToolAxes.value.length?'；对齐的世界轴 '+objectScaleToolAxes.value.join('/'):
    '；世界轴未与局部轴对齐，仅支持均匀缩放，避免剪切')+
  '；松开确认，Esc 取消；N 侧栏或属性中输入缩放值')
function activateObjectScaleTool(){
  if(!objectGrabEligible('scale'))return
  tool.value='scale'
  status.value='缩放手柄：白色中心均匀缩放'+(objectScaleToolAxes.value.length?'；世界 '+objectScaleToolAxes.value.join('/')+' 可用':'；非对齐单轴已隐藏，避免剪切')+' · 未写入存档'
}
function startObjectGrab(kind='move'){
  if(!objectGrabEligible(kind)){
    status.value=objectGrabReason(kind)||
      '物体 G/R/S 仅支持单个可见、可编辑的普通物体；先结束其他操作'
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
    status.value='物体移动已失效，未写入存档';return
  }
  void edit('object_grab_move',{delta,axis},scope.object)
}
function commitObjectRotate(scope,data){
  if(!objectGrabEligible('rotate')||scope.epoch!==vertexGroupDocumentEpoch.value||scope.revision!==state.value?.revision||
     scope.object!==name.value||scope.mesh!==mesh.value){
    status.value='物体旋转已失效，未写入存档';return
  }
  void edit('object_grab_rotate',data,scope.object)
}
function commitObjectScale(scope,data){
  if(!objectGrabEligible('scale')||scope.epoch!==vertexGroupDocumentEpoch.value||scope.revision!==state.value?.revision||
     scope.object!==name.value||scope.mesh!==mesh.value){
    status.value='物体缩放已失效，未写入存档';return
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
  status.value='着色：'+(value==='WIREFRAME'?'线框':value==='MATERIAL'?'原生材质预览':'实心')+' · 未写入存档'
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
  !numericTransform.value&&!insetActive.value&&(tool.value==='select'||
    ['move','rotate','scale','extrude','inset','bevel'].includes(tool.value)&&display.value==='edit'&&!extrudeDialog.value&&!extrudeGesture.value))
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
    addDialog.value||primitiveHeightDraft.value||regionPending.value||modelingMenu.value||meshContextOpen.value||dimensionDialog.value||itemCenterDialog.value||bySidesDialog.value||
    uvSmartOpen.value||uvProjectionOpen.value||uvLightmapOpen.value||uvViewProjectOpen.value||uvFollowOpen.value||uvUnwrapOpen.value||uvCreateOpen.value||uvActivateOpen.value||uvPackOpen.value||uvAverageOpen.value||uvRenameOpen.value||uvPinOpen.value||uvResetOpen.value||
    materialCreateOpen.value||materialColorOpen.value||materialAttachOpen.value||materialCreateBindOpen.value||materialBindOpen.value||materialRemoveOpen.value||materialRenameOpen.valu…123171 tokens truncated…,'融球'),disabled('add-text','文本'),disabled('add-volume','体积'),disabled('add-grease-pencil','蜡笔'),sep('add-sep-types'),disabled('add-armature','骨架'),disabled('add-lattice','晶格'),disabled('add-empty-object','空物体'),branch('add-image','图像',[row('add-reference-image','参考',referenceImageAddAvailable.value,()=>openReferenceImage('add','REFERENCE'),' ',false),row('add-background-image','背景',referenceImageAddAvailable.value,()=>openReferenceImage('add','BACKGROUND'),' ',false)]),disabled('add-light','灯光'),disabled('add-camera','相机')]},
    {id:'object',label:'物体',items:objectRows,contentClass:'object-menubar-menu'}
  ]
})
function updateObjectViewportSubmenu(id,open){if(id==='snap')updateTopSnap(open)}
function returnObjectViewportMenuFocus(event){returnTopSnapFocus(event);if(!event.defaultPrevented)restoreViewportFocusOnClose(event)}
function runObjectViewportMenu(id){
  if(display.value!=='object'||!objectViewportMenuKeys.has(menubarValue.value))return false
  function find(items){for(const item of items){if(item.id===id)return item;const child=item.children&&find(item.children);if(child)return child}return null}
  const item=find(objectViewportGroups.value.flatMap(group=>group.items))
  if(!item?.enabled||typeof item.run!=='function')return false
  // Existing modal routes retain their own focus/close handling, including G/R,
  // Snap and deletion. Immediate viewport actions restore focus after close.
  if(item.focus){returnViewportFocus=true;menubarValue.value=''}
  if(id==='add-reference-image'||id==='add-background-image')menubarValue.value=''
  return item.run()
}

// Blender 4.3.2 VIEW3D_MT_uv_map and IMAGE_MT_uvs_unwrap.
// Existing UV Editor functions are separate, explicitly labelled extensions.
const viewportUvRows=computed(()=>{
  const catalog=new Map(opCatalog.value.map(item=>[item.id,item]))
  const row=viewportMenuRow,sep=viewportMenuSep,branch=viewportMenuBranch
  const disabled=(id,label)=>({id,label,enabled:false,unimplemented:true})
  const command=(id,label,focus=false)=>{
    const item=catalog.get(id)
    return {...row(id,label??item?.label,!!item?.enabled,item?.run,item?.shortcut??'',focus),title:item?.help}
  }
  return [
    row('uv-viewer-toggle',workspace.value==='uv'?'UV 工作区固定查看器':uvOpen.value?'关闭 UV 查看器':'打开 UV 查看器',workspace.value!=='uv'&&(uvOpen.value||canOpenUv.value),toggleUv),
    sep('uv-viewer-sep'),
    branch('uv-unwrap-menu','展开',[
      ...UV_UNWRAP_METHODS.map(method=>row('uv-unwrap-'+method.value,method.label,canUvUnwrap.value,()=>{
        if(!openUvUnwrap())return false
        uvUnwrapMethod.value=method.value
        return true
      },'',false)),
      disabled('uv-unwrap-minimum-stretch','最小拉伸（Minimum Stretch）'),
      sep('uv-unwrap-projections'),
      command('uv-smart-project','智能 UV 投影'),command('uv-lightmap-pack','光照贴图打包'),command('uv-follow-active-quads','沿活动四边面展开'),
      sep('uv-unwrap-primitives'),
      command('uv-cube-project','立方体投影'),command('uv-cylinder-project','圆柱体投影'),command('uv-sphere-project','球体投影')
    ]),
    sep('uv-project-sep'),
    command('uv-project-view','从视角投影'),command('uv-project-view-bounds','从视角投影（边界）'),
    sep('uv-seam-sep'),
    command('mark-seam','标记接缝',true),command('clear-seam','清除接缝',true),
    sep('uv-reset-sep'),
    command('uv-reset','重置所选面 UV…'),
    sep('uv-extension-sep'),
    branch('uv-editor-operations','UV 编辑器操作（扩展）',[
      command('uv-pin'),command('uv-unpin'),sep('uv-editor-pack-sep'),command('uv-pack'),command('uv-average')
    ]),
    branch('uv-layer-operations','UV 图层（扩展）',[
      command('uv-create'),command('uv-activate'),command('uv-rename')
    ])
  ]
})
// A narrow viewport already spends two popover levels on its compact menu.
// Flatten this UV level so every supported action remains mouse-addressable;
// keep the same live rows, IDs, methods and confirmation handler.
const viewportCompactUvRows=computed(()=>viewportUvRows.value.flatMap(item=>item.children?[
  {...viewportMenuRow('uv-compact-heading-'+item.id,item.label,false,null),title:'分组标题'},
  ...item.children
]:[item]))
// UV-11 U menu uses the existing live row registry and never submits geometry itself.
const uvPointerContext=computed(()=>JSON.stringify([vertexGroupDocumentEpoch.value,state.value?.revision,
 workspace.value,display.value,mode.value,name.value,localTarget.value,camera.value,projection.value,
 uvOpen.value,uvMap.value,mesh.value?.uvInfo?.active,sel.value,objectSelection.value,uvMenuAllowed(viewportUvRows.value)]))
function uvPointerBlocked(){return !online.value||busy.value||previewing.value||tool.value!=='select'||modePieModalPresent(false,'uv')||!!vp?.hasGrab()}
function cancelUvPointerMenu(intent){if(uvPointerRequest.value===intent)uvPointerRequest.value=null}
watch([uvPointerContext,uvPointerBlocked,mesh],([key,blocked,currentMesh])=>{
 const intent=uvPointerRequest.value
 if(intent&&(blocked||key!==intent.key||currentMesh!==intent.mesh)){
  uvPointerRequest.value=null;uvPointerMenu.value?.close({restoreFocus:false})
 }
},{flush:'sync'})
function openUvPointerMenu(e){
 const canvas=host.value?.querySelector('canvas')
 if(!canOpenUvMenu(e,canvas,display.value,uvPointerBlocked())||uvPointerRequest.value||!uvPointerMenu.value)return false
 const intent=Object.freeze({key:uvPointerContext.value,mesh:mesh.value,canvas})
 const allowed=uvMenuAllowed(viewportUvRows.value)
 if(!uvPointerMenu.value.openAt({viewport:canvas,clientX:snapPointer?.x,clientY:snapPointer?.y,request:intent,allowed,display:display.value}))return false
 uvPointerRequest.value=intent;return true
}
async function acceptUvPointerMenu(id,intent){
 if(!intent||uvPointerRequest.value!==intent)return false
 await nextTick()
 if(uvPointerRequest.value!==intent)return false
 uvPointerRequest.value=null
 if(uvPointerBlocked()||uvPointerContext.value!==intent.key||mesh.value!==intent.mesh||
   intent.canvas!==host.value?.querySelector('canvas')||intent.canvas.ownerDocument?.activeElement!==intent.canvas||
   !uvMenuAllowed(viewportUvRows.value).includes(id))return false
 function find(rows){for(const row of rows){if(row.id===id)return row;const child=row.children&&find(row.children);if(child)return child}return null}
 const row=find(viewportUvRows.value)
 return row?.enabled&&typeof row.run==='function'?row.run():false
}

function runEditViewportAux(id){
  if(display.value!=='edit'||!['edit-view','edit-add','edit-uv','compact'].includes(modelingMenu.value))return false
  const items=modelingMenu.value==='edit-view'?viewportViewRows.value:modelingMenu.value==='edit-add'?viewportPrimitiveRows.value:
    modelingMenu.value==='edit-uv'?viewportUvRows.value:[...viewportViewRows.value,...viewportPrimitiveRows.value,...viewportUvRows.value]
  function find(rows){for(const item of rows){if(item.id===id)return item;const child=item.children&&find(item.children);if(child)return child}return null}
  const item=find(items)
  if(!item?.enabled||typeof item.run!=='function')return false
  // Same close/focus contract as existing edit menu actions. View save and
  // UV confirmations own their dialog focus. Existing operators remain authoritative.
  if(item.focus)returnViewportFocus=true
  modelingMenu.value=''
  return item.run()
}

</script>

<template>
  <ObjectContextMenu ref="objectContextMenu" @choose="acceptObjectContext" @cancel="cancelObjectContext"/>
  <ReferenceImageDialog :state="refImageDialog" :can-apply="referenceImageCanApply"
    @close="closeReferenceImage" @configure="refImageController.configure" @choose="refImageController.choose" @clear-image="refImageController.clearImage"
    @confirm="applyReferenceImage" @return-focus="contextReturnFocus"/>
  <ObjectAddMenu ref="pointerAddMenu" :enabled="allowPointerAdd" :reference-enabled="state?.referenceImageEnabled===true&&display==='object'" @add="acceptPointerAdd" @cancel="cancelPointerAdd"/>
  <ViewNavigationPie ref="viewPieMenu" @choose="acceptViewPie" @cancel="cancelViewPie"/>
  <TransformPivotPie ref="pivotPieMenu" @choose="acceptPivotPie" @cancel="cancelPivotPie"/>
  <UvPointerMenu ref="uvPointerMenu" @choose="acceptUvPointerMenu" @cancel="cancelUvPointerMenu"/>
  <MergePointerMenu ref="mergeMenu" @choose="acceptMergeMenu" @cancel="cancelMergeMenu"/>
  <VertexPointerMenu ref="vertexMenu" @choose="acceptVertexMenu" @cancel="cancelVertexMenu"/>
  <EdgePointerMenu ref="edgeMenu" @choose="acceptEdgeMenu" @cancel="cancelEdgeMenu"/>
  <SimilarPointerMenu ref="similarMenu" @choose="acceptSimilarMenu" @cancel="cancelSimilarMenu"/>
  <FacePointerMenu ref="faceMenu" @choose="acceptFaceMenu" @cancel="cancelFaceMenu"/>
  <DeletePointerMenu ref="deleteMenu" @choose="acceptDeleteMenu" @cancel="cancelDeleteMenu"/>
  <ObjectDeleteDialog :open="objectDeleteOpen" :session="objectDeleteSession" :preflight="objectDeleteProof"
    :sequence="objectDeleteSequence" :stage="objectDeleteStage" @update:open="v=>{if(!v)closeObjectDelete()}"
    @confirm="confirmObjectDelete" @return-focus="returnObjectDeleteFocus"/>
<div :class="['workbench',{'viewport-max':maxViewport}]">
  <input ref="filePicker" type="file" hidden accept=".blend" @change="importFile">
  <header class="topbar">
    <div class="brand" title="Blender Link"><Icon name="logo" :size="21"/><b>Blender Link</b></div>
    <MenubarRoot class="bar-menu" v-model="globalMenubarModel">
      <MenubarMenu value="file"><MenubarTrigger>文件</MenubarTrigger><MenubarPortal><MenubarContent class="pop" :side-offset="2">
        <MenubarItem @select="filePicker.click()" :disabled="!online||busy"><Icon name="folder"/>打开 .blend <kbd>Ctrl+O</kbd></MenubarItem>
        <MenubarItem @select="edit('empty')" :disabled="!online||busy"><Icon name="plus"/>新建空网格</MenubarItem>
        <MenubarSeparator class="sep"/>
        <MenubarItem @select="downloadBlend" :disabled="!online"><Icon name="download"/>下载当前 .blend <kbd>Ctrl+S</kbd></MenubarItem>
        <MenubarItem @select="openNamedBlend()" :disabled="!online||busy"><Icon name="download"/>另存为 .blend… <kbd>Ctrl+Shift+S</kbd></MenubarItem>
        <MenubarItem @select="openNamedBlend(true)" :disabled="!online||busy||!state?.history?.length"><Icon name="download"/>下载历史存档…</MenubarItem>
        <MenubarSeparator class="sep"/>
        <MenubarSub><MenubarSubTrigger>导出 ›</MenubarSubTrigger>
          <MenubarPortal><MenubarSubContent class="pop" :side-offset="3">
            <MenubarItem :disabled="!meshFormatExportMenuAvailable" @select="openMeshFormatExport('OBJ')">Wavefront (.obj)…</MenubarItem>
            <MenubarItem :disabled="!meshFormatExportMenuAvailable" @select="openMeshFormatExport('FBX')">FBX (.fbx)…</MenubarItem>
            <MenubarItem :disabled="!gltfExportMenuAvailable" @select="openGltfExport">glTF 2.0 (.glb/.gltf)…</MenubarItem>
          </MenubarSubContent></MenubarPortal>
        </MenubarSub>
      </MenubarContent></MenubarPortal></MenubarMenu>
      <MenubarMenu value="edit"><MenubarTrigger>编辑</MenubarTrigger><MenubarPortal><MenubarContent class="pop" :side-offset="2">
        <MenubarItem @select="openOperatorSearch">菜单搜索 <kbd>F3</kbd></MenubarItem>
        <MenubarItem v-if="display==='edit'" :disabled="!canRename" @select="openRename">重命名对象 <kbd>F2</kbd></MenubarItem>
        <MenubarItem v-if="display==='edit'" :disabled="!canJoinTriPair" @select="openJoinTriPair">三角对转四边面 <kbd>Alt+J</kbd></MenubarItem>
        <MenubarItem v-if="display==='edit'" :disabled="!canTriangulateFaces" @select="openTriangulateFaces">三角化选面 <kbd>Ctrl+T</kbd></MenubarItem>
        <MenubarItem v-if="display==='edit'" :disabled="!canFillRim" @select="openFillRim">填充开口为面</MenubarItem>
        <MenubarItem v-if="display==='edit'" :disabled="!bridgeEdgeLoopsMenuAvailable&&!canBridgeRims" @select="bridgeEdgeLoopsMenuAvailable?openBridgeEdgeLoops():openBridgeRims()">桥接循环边</MenubarItem>
        <MenubarItem v-if="display==='edit'" :disabled="!canSplitFaces" @select="openSplitFaces">原地拆分选面 <kbd>Y</kbd></MenubarItem>
        <MenubarItem v-if="display==='edit'" :disabled="!canDuplicateElements" @select="openDuplicateElements">复制网格选区 <kbd>Shift+D</kbd></MenubarItem>
        <MenubarItem v-if="display==='edit'" :disabled="!canDuplicate||!!localTarget" @select="openDuplicate()">独立复制对象 <kbd>Shift+D</kbd></MenubarItem>
        <MenubarItem v-if="display==='edit'" :disabled="!canDuplicate||!!localTarget" @select="openDuplicate(true)">创建共享网格副本 <kbd>Alt+D</kbd></MenubarItem>
        <MenubarItem v-if="display==='edit'" :disabled="!canApplyTransform" @select="openApplyTransform">应用对象变换 <kbd>Ctrl+A</kbd></MenubarItem>
        <MenubarItem v-if="display==='edit'" :disabled="!joinPair" @select="openJoin">合并为活动对象 <kbd>Ctrl+J</kbd></MenubarItem>
        <MenubarSeparator class="sep"/>
        <MenubarItem :disabled="busy||!online||!state?.undo" @select="edit('undo')">撤销 <kbd>Ctrl Z</kbd></MenubarItem>
        <MenubarItem :disabled="busy||!online||!state?.redo" @select="edit('redo')">重做 <kbd>Ctrl Shift Z</kbd></MenubarItem>
        <MenubarSeparator class="sep"/>
        <MenubarItem v-for="(h,i) in state?.history||[]" :key="i" :disabled="busy||!online||inCamera||previewing||i===state.cursor" @select="edit('history',{index:i})">历史 {{i+1}} · {{h}}</MenubarItem>
        <MenubarSeparator class="sep"/>

        <MenubarItem v-if="display==='edit'" :disabled="!canInvertMeshSelection" @select="invertCurrentMeshSelection">反选网格元素 <kbd>Ctrl+I</kbd></MenubarItem>
        <MenubarItem v-if="display==='edit'" :disabled="!canInvertMeshSelection" @select="selectAll">全选 <kbd>A</kbd></MenubarItem>
        <MenubarItem v-if="display==='edit'" :disabled="!canInvertMeshSelection" @select="deselectAll">取消全选 <kbd>Alt+A</kbd></MenubarItem>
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
          <p>物体模式移动工具：左侧移动图标激活世界 XYZ 手柄，拖动确认；数值位置仍在属性和 N 侧栏。G 移动：X/Y/Z 约束到世界轴，再按同轴解除；左键或 Enter 确认，Esc 取消（仅普通可移动单物体）。物体模式 R 绕自身原点以视角轴旋转，X/Y/Z 可约束世界轴（重复解除）；鼠标或输入角度，左键 / Enter 确认，Esc 取消。物体模式 S 绕自身原点均匀缩放；X/Y/Z 仅接受与局部轴对齐的世界轴，鼠标或正倍数输入，左键 / Enter 确认，Esc 取消。鼠标中键旋转，Shift + 中键平移；滚轮缩放。小键盘 1／3／7 切视角，Ctrl 切反面，2／4／6／8 旋转，5 切透视／正交。聚焦会保留当前视角。视口聚焦后 Tab 切模式，Ctrl+R 环切和滑移。选择工具下 Shift+右键放置 3D 游标。</p>
          <p>当前分栏：{{panels.source?activeLayout.name+' 的 Blender 区域比例':'网页备用布局（这组区域尚不支持）'}}。底部时间轴可查看 Blender 求值后的帧，不保存帧或更改关键帧；编辑历史在「编辑」菜单。可从大纲查看相机、灯光和空对象的只读属性；UV 查看器支持原始图层查看、显式新建、切换活动编辑层、整图打包、统一岛比例与按面原生展开；其它 UV 编辑、雕刻、动画和其它 Blender 编辑器尚未移植。</p>
          <DialogClose class="apply">关闭</DialogClose>
        </DialogContent></DialogPortal>
      </DialogRoot>
    </div>
  </header>
  <NativeGltfExportDialog :state="gltfExportState" @update:open="setGltfExportOpen"
    @update:draft="gltfExportController.updateDraft" @confirm="gltfExportController.confirm" @return-focus="contextReturnFocus"/>
  <NativeMeshFormatExportDialog :state="meshFormatExportState" @update:open="setMeshFormatExportOpen"
    @update:draft="meshFormatExportController.updateDraft" @confirm="meshFormatExportController.confirm" @return-focus="contextReturnFocus"/>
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
  <DialogRoot :open="!!primitiveHeightDraft" @update:open="open=>{if(!open&&primitiveHeightDraft)cancelPrimitiveHeight()}">
    <DialogPortal><DialogOverlay class="veil primitive-veil"/><DialogContent class="help add-dialog" :class="primitiveHeightDraft?.scope.independentCylinder?'cylinder-height-dialog':'box-height-dialog'"
      @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
      <DialogTitle>{{primitiveHeightName}} · 高度 Z</DialogTitle>
      <DialogDescription>已拖出{{primitiveHeightDraft?.scope.independentCylinder?'圆形':'独立矩形'}}底面。输入世界 Z 高度，确认后才由 Blender 原生创建，底面位于游标 Z。</DialogDescription>
      <form v-if="primitiveHeightDraft" novalidate @submit.prevent="confirmPrimitiveHeight">
        <div class="primitive-options"><div class="primitive-geometry">
          <template v-if="primitiveHeightDraft.scope.independentCylinder">
            <label class="primitive-param-row"><span>半径</span><output>{{primitiveHeightDraft.footprint.radius.toFixed(4)}}</output></label>
            <label class="primitive-param-row"><span>底面直径</span><output>{{(primitiveHeightDraft.footprint.radius*2).toFixed(4)}}</output></label>
          </template><template v-else>
            <label class="primitive-param-row"><span>宽度 X</span><output>{{primitiveHeightDraft.footprint.width.toFixed(4)}}</output></label>
            <label class="primitive-param-row"><span>深度 Y</span><output>{{primitiveHeightDraft.footprint.depth.toFixed(4)}}</output></label>
          </template>
          <label class="primitive-param-row"><span>高度 Z</span><input type="number" min=".0001" max="1000" step="any" :aria-label="primitiveHeightName+'高度 Z'" v-model.number="primitiveHeight"></label>
        </div></div>
        <p v-if="!primitiveHeightResult" class="warn" role="alert">高度须在 0.0001–1000 内，且不超过世界坐标范围。</p>
        <div class="dialog-actions"><DialogClose as-child><button type="button">取消</button></DialogClose>
          <button type="submit" class="apply" :disabled="!primitiveHeightResult||!cubePlacementScope()">创建{{primitiveHeightName}}</button>
        </div></form>
    </DialogContent></DialogPortal>
  </DialogRoot>
  <DialogRoot v-model:open="addDialog">
    <DialogPortal><DialogOverlay class="veil primitive-veil"/><DialogContent class="help add-dialog">
      <DialogTitle>调整上一步 · {{addName}}<kbd aria-hidden="true">F9</kbd></DialogTitle>
      <DialogDescription>在 Blender 中重算这次创建，不增加对象或撤销步数。<template v-if="addDraft?.params?.width!==undefined||addDraft?.kind==='cylinder'"> 位置是对象中心；重算尺寸时保留中心，底面不会自动重新贴合游标。<template v-if="addDraft?.params?.width!==undefined"> 宽、高与深度为对象局部 X、Z、Y 轴尺寸。</template></template></DialogDescription>
      <div v-if="addDraft" class="primitive-options">
        <div class="primitive-geometry">
          <label v-for="[key] in addOptionEntries" :key="key" class="primitive-param-row">
            <span>{{primitiveLabels[key]||key}}</span>
            <select v-if="key.endsWith('fill_type')" v-model="addDraft.params[key]" :aria-label="primitiveLabels[key]">
              <option v-for="[value,label] in fillOptions" :key="value" :value="value">{{label}}</option>
            </select>
            <input v-else v-model.number="addDraft.params[key]" :aria-label="primitiveLabels[key]" type="number" :step="integerProps.has(key)?1:.1">
          </label>
          <label class="primitive-param-row primitive-uv-row"><span>生成 UV</span><input type="checkbox" v-model="addDraft.params.uv"></label>
        </div>
        <div class="primitive-transforms">
          <div class="primitive-vector-group">
            <b>位置</b>
            <div class="primitive-axis-fields">
              <label v-for="(_,i) in addDraft.at" :key="i" class="primitive-axis-field">
                <span aria-hidden="true">{{'XYZ'[i]}}</span>
                <input type="number" step=".1" :aria-label="'创建位置 '+'XYZ'[i]" v-model.number="addDraft.at[i]">
              </label>
            </div>
          </div>
          <div class="primitive-vector-group">
            <b>旋转（度）</b>
            <div class="primitive-axis-fields">
              <label v-for="(_,i) in addDraft.rotation" :key="i" class="primitive-axis-field">
                <span aria-hidden="true">{{'XYZ'[i]}}</span>
                <input type="number" step="1" :aria-label="'创建旋转 '+'XYZ'[i]" v-model.number="addDraft.rotation[i]">
              </label>
            </div>
          </div>
        </div>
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
    <small>{{bevelDraft?'鼠标或数字调偏移量 · 滚轮改段数':'鼠标或数字调厚度'}} · {{insetDraft?.toolScope?'松开左键 / Enter 应用':'左键 / Enter 应用'}} · 右键 / Esc 取消</small>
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

  <NativeSubdivideDialog :open="subdivideMeshOpen" :state="subdivideMeshState" :scope="subdivideMeshScope" :draft="subdivideMeshDraft"
    :can-preview="subdivideMeshCanPreview" :can-apply="subdivideMeshCanApply" @update:open="setSubdivideMeshDialog"
    @update:draft="setSubdivideMeshDraft" @preview="previewSubdivideMesh" @discard="discardSubdivideMesh" @confirm="applySubdivideMesh" @return-focus="contextReturnFocus"/>
  <NativeBridgeEdgeLoopsDialog :open="bridgeEdgeLoopsOpen" :state="bridgeEdgeLoopsState" :scope="bridgeEdgeLoopsScope" :draft="bridgeEdgeLoopsDraft"
    :can-preview="bridgeEdgeLoopsCanPreview" :can-apply="bridgeEdgeLoopsCanApply" @update:open="setBridgeEdgeLoopsDialog"
    @update:draft="setBridgeEdgeLoopsDraft" @preview="previewBridgeEdgeLoops" @discard="discardBridgeEdgeLoops" @confirm="applyBridgeEdgeLoops" @return-focus="contextReturnFocus"/>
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
    <small>鼠标或键入距离 · {{extrudeDraft?.toolScope?'松开左键/Enter 确认':'左键/Enter 确认'}} · 右键/Esc 取消</small>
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

  <DialogRoot v-model:open="collectionChoiceOpen">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>选择集合</DialogTitle>
        <DialogDescription>{{collectionChoiceScope?.extend?'保留原选区，选择一个实际集合并增选其直接成员。':'按 Blender 默认替换规则已清空可见选区。选择一个实际集合；取消保持清空。'}}</DialogDescription>
        <button v-for="choice in collectionChoiceScope?.choices||[]" :key="choice.id" class="wide"
          type="button" :disabled="!collectionChoiceValid||!choice.selection" @click="chooseGroupedCollection(choice.id)"
          :title="choice.selection?'该集合的可见、可选直接成员':'此集合含网页尚不支持选择的对象类型'">
          {{choice.name}} · {{choice.selection?choice.count+' 个对象':'暂不支持'}}
        </button>
        <div class="dialog-actions"><DialogClose as-child><button type="button">取消</button></DialogClose></div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="objectPatternOpen">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>按模式选择</DialogTitle>
        <DialogDescription>使用 Blender 原生名称模式：*、?、[abc]、[!abc] 等通配符。仅选择当前可见、可选物体。</DialogDescription>
        <form @submit.prevent="selectObjectPattern">
          <label>模式 <input type="text" aria-label="名称模式" v-model="objectPatternText" :disabled="objectPatternPending"></label>
          <div class="row">
            <label><input type="checkbox" v-model="objectPatternCase" :disabled="objectPatternPending"> 区分大小写</label>
            <label><input type="checkbox" v-model="objectPatternExtend" :disabled="objectPatternPending"> 扩展选区</label>
          </div>
          <p class="inset-stage" role="status">{{objectPatternError||(!objectPatternValid?'模式最多 64 个 UTF-8 字节，且须保持当前快照':objectPatternPending?'正在读取原生匹配…':'仅改变选区 · 未写入存档')}}</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!objectPatternValid||objectPatternPending">选择</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="edgeLengthDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>按相似边长选边</DialogTitle>
        <DialogDescription>由 Blender 原生比较选中边的世界长度平方；按指定比较方式仅追加可见边，保留参考边和直接拾取历史。</DialogDescription>
        <form @submit.prevent="applySimilarEdgeLength">
          <label>边长平方容差 <input type="number" min="0" max="1" step="any" aria-label="边长平方容差" v-model.number="edgeLengthTolerance"></label>
          <label>比较方式 <select aria-label="边长比较" v-model="edgeLengthCompare"><option value="EQUAL">等于</option><option value="GREATER">多于</option><option value="LESS">少于</option></select></label>
          <p class="inset-stage" role="status">{{edgeLengthDraftValid?(edgeLengthReady?'原生 Blender 将计算选区 · 未写入存档':'原始参考选区已改变，请重新打开命令'):'请输入 0 到 1 的数字'}}</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!edgeLengthReady">选择相似边</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="edgeFaceCountDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>按相邻面数量选边</DialogTitle>
        <DialogDescription>由 Blender 原生比较每条边连接的原始面数量；等于、大于或小于任一参考边条件时追加可见边，保留直接拾取历史。</DialogDescription>
        <form @submit.prevent="applySimilarEdgeFaceCount">
          <label>比较方式 <select aria-label="相邻面数比较" v-model="edgeFaceCountCompare"><option value="EQUAL">等于</option><option value="GREATER">大于</option><option value="LESS">小于</option></select></label>
          <p class="inset-stage" role="status">{{edgeFaceCountDraftValid?(edgeFaceCountReady?'原生 Blender 将计算选区 · 未写入存档':'原始参考选区已改变，请重新打开命令'):'请选择有效比较方式'}}</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!edgeFaceCountReady">追加相似边</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="edgeDirectionDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>按相似方向选边</DialogTitle>
        <DialogDescription>由 Blender 原生比较世界坐标夹角，不区分边的正反方向；仅追加可见边。退化可见边无法提供有效方向，将拒绝本次查询。</DialogDescription>
        <form @submit.prevent="applySimilarEdgeDirection">
          <label>方向角度容差 <input type="number" min="0" max="90" step="any" aria-label="方向角度容差" v-model.number="edgeDirectionDegrees"></label>
          <p class="inset-stage" role="status">{{edgeDirectionDraftValid?(edgeDirectionReady?'原生 Blender 将计算选区 · 未写入存档':'原始参考选区已改变，请重新打开命令'):'请输入 0 到 90 度的数字'}}</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!edgeDirectionReady">选择相似边</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="areaDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>{{faceMetric==='VERT_CREASE'?'按相似点折痕权重选点':faceMetric==='EDGE_BEVEL'?'按相似倒角权重选边':faceMetric==='EDGE_CREASE'?'按相似折痕权重选边':faceMetric==='EDGE_FACE_ANGLE'?'按相似相邻面夹角选边':faceMetric==='VERT_NORMAL'?'按相似法线方向选点':faceMetric==='VERT_FACES'?'按相邻面数量选点':faceMetric==='VERT_EDGES'?'按相连边数量选点':'按相似'+metricLabel+'选面'}}</DialogTitle>
        <DialogDescription>{{faceMetric==='VERT_CREASE'?'由 Blender 原生比较原始顶点折痕属性 crease_vert（POINT/FLOAT），没有此属性层即按0参与；只选择点，不设置或创建折痕，独立于边折痕。':faceMetric==='EDGE_BEVEL'?'由 Blender 原生比较原始边倒角权重 bevel_weight_edge（EDGE/FLOAT），没有此属性层即按0参与；只选择边，不设置权重，也不执行倒角。':faceMetric==='EDGE_CREASE'?'由 Blender 原生比较原始边折痕属性 crease_edge（EDGE/FLOAT），没有此属性层即按0参与；只选择边，不设置或创建折痕。':faceMetric==='EDGE_FACE_ANGLE'?'由 Blender 原生比较邻接面世界无向夹角，阈值为弧度（不是角度缩放值）。裸边及边界边不参与匹配；三面以上按原生90°回退处理，原参考边及历史保留。':faceMetric==='VERT_NORMAL'?'由 Blender 原生比较原始BMesh顶点的世界有向法线；无效退化法线拒绝查询，不把反向法线视作同向。':faceMetric==='VERT_FACES'?'由 Blender 原生比较参考顶点连接的原始面数量；仅追加匹配可见顶点，保留直接拾取历史。':faceMetric==='VERT_EDGES'?'由 Blender 原生比较参考顶点连接的原始边数量；仅追加匹配可见顶点，保留直接拾取历史。':faceMetric==='SIDES'?'由 Blender 原生比较当前参考面的原始多边形边数，仅追加匹配可见面，保留直接拾取历史。':faceMetric==='COPLANAR'?'由 Blender 原生比较世界平面系数；同法线而不同位置的面不一定匹配。单一原生阈值同时限制四维平面距离、平面偏移和夹角（阈值 × 180°），仅追加匹配可见面。':faceMetric==='NORMAL'?'由 Blender 原生按世界法线夹角计算，有向法线与反向法线不同；仅追加匹配可见面，退化可见面将拒绝查询。':'由 Blender 原生计算原始面的世界'+metricLabel+'，仅追加匹配可见面并保留直接拾取历史。'}}<template v-if="!countMetric">容差单位为 {{metricUnit}}。</template></DialogDescription>
        <form @submit.prevent="applySimilarArea">
          <label v-if="!countMetric">绝对容差 <input type="number" min="0" :max="angularMetric?180:1" step="any" :aria-label="metricLabel+'容差'" v-model.number="areaThreshold"></label>
          <label v-if="!angularMetric&&!['COPLANAR','EDGE_FACE_ANGLE'].includes(faceMetric)">比较方式 <select :aria-label="metricLabel+'比较'" v-model="areaCompare"><option value="EQUAL">等于</option><option value="GREATER">多于</option><option value="LESS">少于</option></select></label>
          <p class="inset-stage" role="status">{{areaDraftValid?(areaReady?'原生 Blender 将计算选区 · 未写入存档':'原始参考选区已改变，请重新打开命令'):(countMetric?'请选择有效比较方式':angularMetric?'请输入 0 到 180 度的数字':'请输入 0 到 1 的数字')}}</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!areaReady">{{['EDGE_CREASE','EDGE_BEVEL','EDGE_FACE_ANGLE'].includes(faceMetric)?'选择相似边':['VERT_EDGES','VERT_FACES','VERT_NORMAL','VERT_CREASE'].includes(faceMetric)?'选择相似点':'选择相似面'}}</button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <DialogRoot v-model:open="bySidesDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>按边数选面</DialogTitle>
        <DialogDescription>由 Blender 原生按原始面的边数比较，根据当前点、边或面选择模式返回真实选区。不会使用显示用三角面，也不选隐藏的面。</DialogDescription>
        <form @submit.prevent="applyBySides">
          <div class="row">
            <select aria-label="边数比较" v-model="sideCompare"><option value="LESS">少于</option><option value="EQUAL">等于</option><option value="GREATER">多于</option><option value="NOTEQUAL">不等于</option></select>
            <input type="number" min="3" max="2147483647" step="1" aria-label="每面边数" v-model.number="sideCount">
          </div>
          <label><input type="checkbox" v-model="sideExtend">追加到当前选区</label>
          <p class="inset-stage" role="status">{{sideDraftValid?(sideReady?'原生 Blender 将计算选区 · 未写入存档':'原始选区已改变，请重新打开命令'):'请输入 3 至 2147483647 的整数边数'}}</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!sideReady">选择匹配面</button>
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
        <DialogTitle>{{originDraft?.kind==='volume'?'原点到质心（体积）':originDraft?.kind==='surface'?'原点到质心（表面）':originDraft?.kind==='geometry-origin'?'几何体到原点':originDraft?.kind==='geometry'?'原点到几何体':'原点到 3D 游标'}}</DialogTitle>
        <DialogDescription>{{originDraft?.object}}：{{originDraft?.kind==='volume'?'仅支持单个外向一致、非零体积的凸封闭壳（不支持开放、凹壳、多壳）。按原生体积质心移动对象原点，世界几何位置及 3D 游标不变。':originDraft?.kind==='surface'?'按原始网格局部表面积加权计算原生重心，只移动对象原点；世界几何位置、3D 游标不变。':originDraft?.kind==='geometry-origin'?'只平移网格使其几何中心归到对象原点。对象原点及变换不变，网格的世界位置会改变。':'只移动对象原点，网格在世界中的位置和 3D 游标不变。'}}</DialogDescription>
        <form @submit.prevent="commitOriginToCursor">
          <p class="inset-stage" role="status">{{originStage}}</p>
          <template v-if="originResult">
            <p>当前世界原点：{{transformTriplet(originResult.oldOrigin)}}</p>
            <p v-if="originDraft?.kind==='geometry-origin'">几何体世界位移（原生结果）：{{transformTriplet(originResult.worldShift)}}</p>
            <p v-else>目标世界原点：{{transformTriplet(originResult.origin)}}</p>
            <p v-if="originDraft?.kind==='volume'">原生有符号局部体积：{{Number(originResult.localVolume.toPrecision(7))}}</p>
            <p v-if="originDraft?.kind!=='cursor'">原生几何中心：{{originResult.center==='VOLUME'?'体积质心（Volume）':originResult.center==='SURFACE'?'表面积重心（Surface）':originResult.center==='BOUNDS'?'包围盒中心（Bounds）':'中点（Median）'}}</p>
          </template>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!originResult||!originParams">{{originDraft?.kind==='geometry-origin'?'移动几何体':'设置原点'}}</button>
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
      <DialogContent class="help opsearch"
          @open-auto-focus="e=>{e.preventDefault();opSearchInput?.focus()}"
          @close-auto-focus="e=>{e.preventDefault();if(!executingSearch)host?.querySelector('canvas')?.focus({preventScroll:true})}">
        <DialogTitle>菜单搜索 <kbd>F3</kbd></DialogTitle>
        <DialogDescription>只显示当前模式可用的项，支持中英文搜索。</DialogDescription>
        <input ref="opSearchInput" v-model="opSearchQuery" aria-label="搜索建模命令" placeholder="例如：环切、Bevel、布尔"
          role="combobox" aria-expanded="true" aria-controls="op-search-options" :aria-activedescendant="activeOp?'os-'+activeOp.id:undefined"
          @keydown="searchMenuKeys"/>
        <ul id="op-search-options" role="listbox" aria-label="命令搜索结果">
          <li v-for="(row,i) in opSearchResults" :id="'os-'+row.id" :key="row.id" role="option"
              :aria-selected="opSearchIndex===i" :title="row.help||undefined" :aria-description="row.help||undefined" @mouseenter="opSearchIndex=i" @mousedown.prevent @click="launchOperator(row.id)">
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
        <DialogTitle>{{edgeCreaseF9Dialog?(bevelWeightDialog?'调整上一步：边倒角权重':'调整上一步：边折痕'):bevelWeightDialog?'边倒角权重':'边折痕'}}</DialogTitle>
        <DialogDescription>{{bevelWeightDialog?'将所有选中边设为同一权重。0 清除，1 为最大权重；已有权重限制（Weight）的倒角修改器会读取它，不直接执行倒角。确认前不写入存档。':'将所有选中边设为同一数值。0 清除折痕，1 使用最大细分折痕。确认前不写入存档。'}}</DialogDescription>
        <form @submit.prevent="applyEdgeCrease">
          <label>{{bevelWeightDialog?'权重（0–1）':'折痕（0–1）'}} <input v-model.number="edgeCreaseValue" :aria-label="bevelWeightDialog?'边倒角权重':'边折痕强度'" type="number" min="0" max="1" step="any" required /></label>
          <p v-if="edgeCreaseF9Dialog" class="inset-stage">基于原始存档重新计算同一边选区；替换上一步，不增加撤销步骤。</p>
          <p v-if="edgeCreaseF9Dialog&&!edgeCreaseValid" class="inset-stage">请输入不同的 0–1 {{bevelWeightDialog?'权重':'折痕'}}值。</p>
          <p v-if="!edgeCreaseMatching" class="inset-stage" role="status">场景或选择已变化，请关闭后重试。</p>
          <div class="dialog-actions">
            <DialogClose as-child><button type="button">取消</button></DialogClose>
            <button class="apply" type="submit" :disabled="!edgeCreaseValid||!edgeCreaseMatching">{{edgeCreaseF9Dialog?(bevelWeightDialog?'重算边倒角权重':'重算边折痕'):bevelWeightDialog?'应用边倒角权重':'应用边折痕'}}</button>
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
          <DialogDescription :class="{'snap-a11y':snapPlacement}">{{snapDraft?.display==='edit'?'保留偏移时移动选区中心；不保留偏移将选区顶点原生汇合到游标或明确的活动元素（不焊接）。':'以所选可见对象的世界原点计算中心。'}} 灰色选项不可用。Esc 取消。</DialogDescription>
          <DialogClose v-if="snapPlacement" class="snap-cancel">取消</DialogClose>
        </div>
        <div :class="snapPlacement?'snap-spokes':'snap-actions'">
          <button v-for="slot in (snapPlacement?snapSlots:snapSlots.filter(s=>snapImplemented.has(s.id)))"
            :key="slot.id" type="button" :class="'snap-'+slot.direction" :data-direction="slot.direction"
            :disabled="!availableSnap(slot.id)" :title="slot.id==='selection-grid'?'仅支持已证实的透视1单位可见栅格；原生逐物体或逐顶点吸附，不焊接':slot.id==='cursor-grid'?'仅支持已证实的透视1单位可见栅格；整数位置无需吸附':snapDraft?.display==='edit'&&['selection-cursor','selection-active','cursor-active','cursor-selection','selection-cursor-offset'].includes(slot.id)?(mesh?.editSnapCursorBlock||(slot.id==='selection-cursor-offset'?'按原生枢轴保留偏移；活动元素枢轴须完整直接点选历史':slot.id==='cursor-selection'?'真实原生枢轴和选区；无需活动元素':slot.id==='cursor-active'?'需要完整直接点选历史；游标吸附到活动元素，旋转不变':slot.id==='selection-active'?'需要完整直接点选历史；原生汇合到活动元素，不焊接':'原生所选顶点汇合，不焊接')):undefined" @click="chooseSnap(slot.id)">
            {{slot.label}}<small v-if="!snapImplemented.has(slot.id)">未实现</small>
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
  <UvSmartProjectDialog v-model:open="uvSmartOpen" v-model:settings="uvSmartSettings" :session="uvSmartSession"
    :disabled="!canUvSmartProject||busy" :stale="uvSmartStale" :reason="uvSmartEligible.reason" @confirm="confirmUvSmartProject"/>
  <UvNativeProjectionDialog v-model:open="uvProjectionOpen" v-model:settings="uvProjectionSettings" :projection="uvProjectionKind" :session="uvProjectionSession"
    :disabled="!canUvProjection||busy" :stale="uvProjectionStale" :reason="uvProjectionEligible.reason" @confirm="confirmUvProjection"/>
  <UvLightmapPackDialog v-model:open="uvLightmapOpen" v-model:settings="uvLightmapSettings" :session="uvLightmapSession"
    :disabled="!canUvLightmap||busy" :stale="uvLightmapStale" :reason="uvLightmapEligible.reason" @confirm="confirmUvLightmap"/>
  <UvFollowActiveQuadsDialog v-model:open="uvFollowOpen" v-model:settings="uvFollowSettings" :session="uvFollowSession"
    :disabled="!canUvFollow||busy" :stale="uvFollowStale" :reason="uvFollowEligible.reason" @confirm="confirmUvFollow"/>
  <UvProjectFromViewDialog v-model:open="uvViewProjectOpen" v-model:settings="uvViewProjectSettings" :session="uvViewProjectSession"
    :disabled="!canUvViewProject||busy" :stale="uvViewProjectStale" :reason="uvViewProjectEligible.reason" @confirm="confirmUvViewProject"/>
  <UvUnwrapDialog v-model:open="uvUnwrapOpen" v-model:method="uvUnwrapMethod" :session="uvUnwrapSession"
    :disabled="!canUvUnwrap||busy" :stale="uvUnwrapStale" :reason="uvUnwrapEligible.reason" @confirm="confirmUvUnwrap"/>
  <AreaDock ref="dock" :workspace-key="paneKey" :baseline="panels" :show-timeline="workspace!=='model'&&panels.timeline!==null"
    :max-viewport="maxViewport" :can-change="canChangeDock">
    <template #viewport>
      <UvWorkspaceArea ref="uvWorkspaceArea" :dedicated="workspace==='uv'" :show-uv="uvPanelVisible"
        :baseline="panels.uvSplit??50" :document-key="vertexGroupDocumentEpoch" :can-resize="canChangeDock">
          <UvViewer v-if="uvPanelVisible" key="uv-viewer" :closable="workspace!=='uv'" :maps="uvInfo.maps" :active-map="uvInfo.active"
            :map="uvMap" :geometry="uvVisible?uvGeometry:null" :selected-face-ids="uvSelectedFaces" :view-key="uvViewKey"
            :loading="uvLoading" :block="uvVisible?uvInfo.block:'预览或局部视图暂不可读取 UV'" :error="uvError" :unwrap-enabled="canUvUnwrap"
            :unwrap-reason="uvUnwrapEligible.reason" :create-enabled="canUvCreate" :create-reason="uvCreateEligible.reason" @create="openUvCreate"  :render-map="uvRoleInfo.render" :clone-map="uvRoleInfo.clone" :activate-enabled="canUvActivateViewer" :activate-reason="uvActivateViewerEligible.reason" @activate="openUvActivate('VIEWER')" :pack-enabled="canUvPack" :pack-reason="uvPackEligible.reason" @pack="openUvPack" :average-enabled="canUvAverage" :average-reason="uvAverageEligible.reason" @average="openUvAverage" :rename-enabled="canUvRename" :rename-reason="uvRenameEligible.reason" @rename="openUvRename" :pin-enabled="canUvPin" :pin-reason="uvPinEligible.reason" @pin="openUvPin" :reset-enabled="canUvReset" :reset-reason="uvResetEligible.reason" @reset="openUvReset" @unwrap="openUvUnwrap" @map="chooseUvMap" @close="closeUv" :editable-surface="uvCornerEditEnabled">
            <template #surface-overlay="{view}">
              <UvEditCanvas v-if="view&&uvVisible" :view="view" :geometry="uvGeometry" :base-faces="mesh?.faces??[]"
                :edges="mesh?.edges??[]" :seam-edges="mesh?.seamEdges??[]" :object="name" :revision="state?.revision"
                :epoch="vertexGroupDocumentEpoch" :uv-map="uvMap" :active-map="uvInfo.active" :enabled="uvCornerEditEnabled"
                :busy="busy" @command="submitUvCornerEdit" @history="uvCornerHistory"/>
            </template>
          </UvViewer>
          <div class="viewport-panel" key="main-3d-viewport">
            <div class="editorbar">
              <EditorTypeIcon kind="viewport"/>
              <select class="viewport-mode-select" :data-mode="display" aria-label="编辑器模式" :value="display" @change="setDisplay($event.target.value)"><option value="object">物体模式</option><option value="edit">编辑模式</option></select>
              <button type="button" aria-label="打开模式切换菜单" aria-haspopup="dialog"
                :aria-expanded="viewPieRequest?.kind==='mode'" :disabled="!modePieContext||!!viewPieRequest||!!pivotPieRequest||!!mergeMenuRequest||!!pointerAddRequest"
                title="模式切换（Ctrl+Tab 可能被浏览器拦截，点击打开）" @click="openModePieFromButton($event)">模式 ▾</button>
              <div v-if="display==='edit'" class="pickers" aria-label="网格选择模式">
                <button v-for="[key,label,short] in modes" :key="key" :aria-label="label+'选择'" :title="label+'选择 '+short" :aria-pressed="mode===key" @click="setMode(key)"><SelectionDomainIcon :domain="key"/></button>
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
              <ObjectViewportMenus v-if="display==='object'" v-model="objectViewportMenubarModel" :groups="objectViewportGroups"
                @run="runObjectViewportMenu" @submenu="updateObjectViewportSubmenu" @close-auto-focus="returnObjectViewportMenuFocus"/>
              <MenubarRoot v-if="display==='edit'" v-model="modelingMenu" class="bar-menu modeling-menubar" aria-label="3D 视口建模菜单">
                <MenubarMenu value="edit-view">
                  <MenubarTrigger class="modeling-trigger">视图</MenubarTrigger>
                  <MenubarPortal><MenubarContent class="pop" :side-offset="2" @close-auto-focus="restoreViewportFocusOnClose">
                    <ViewportActionBranch :items="viewportViewRows" @run="runEditViewportAux"/>
                  </MenubarContent></MenubarPortal>
                </MenubarMenu>
                <MenubarMenu value="mesh-select">
                  <MenubarTrigger class="modeling-trigger">选择</MenubarTrigger>
                  <MenubarPortal><MenubarContent class="pop viewport-select-root" :side-offset="2" @close-auto-focus="restoreViewportFocusOnClose">
                    <ViewportMenuBranch :items="viewportSelectMenu" @run="runViewportSelection"/>
                  </MenubarContent></MenubarPortal>
                </MenubarMenu>
                <MenubarMenu value="edit-add">
                  <MenubarTrigger class="modeling-trigger">添加</MenubarTrigger>
                  <MenubarPortal><MenubarContent class="pop" :side-offset="2" @close-auto-focus="restoreViewportFocusOnClose">
                    <ViewportActionBranch :items="viewportPrimitiveRows" @run="runEditViewportAux"/>
                  </MenubarContent></MenubarPortal>
                </MenubarMenu>
                <MeshTopbarMenu v-bind="meshMenuInputs" @run="runMeshMenu" @close-auto-focus="restoreViewportFocusOnClose"/>
                <MenubarMenu v-for="group in viewportMenus" :key="group.id" :value="group.id">
                  <MenubarTrigger class="modeling-trigger">{{group.label}}</MenubarTrigger>
                  <MenubarPortal><MenubarContent class="pop" :side-offset="2" @close-auto-focus="restoreViewportFocusOnClose">
                    <MenubarItem v-for="item in group.items" :key="item.id" :disabled="!item.enabled"
                      @select="launchViewportOperation(group.id,item.id)">{{item.label}} <kbd v-if="item.shortcut">{{item.shortcut}}</kbd></MenubarItem>
                  </MenubarContent></MenubarPortal>
                </MenubarMenu>
                <MenubarMenu value="edit-uv">
                  <MenubarTrigger class="modeling-trigger">UV</MenubarTrigger>
                  <MenubarPortal><MenubarContent class="pop viewport-uv-menu" :side-offset="2" :collision-padding="6" @close-auto-focus="restoreViewportFocusOnClose">
                    <ViewportActionBranch :items="viewportUvRows" @run="runEditViewportAux"/>
                  </MenubarContent></MenubarPortal>
                </MenubarMenu>
                <MenubarMenu value="compact">
                  <MenubarTrigger class="modeling-compact">建模菜单</MenubarTrigger>
                  <MenubarPortal><MenubarContent class="pop" :side-offset="2" @close-auto-focus="restoreViewportFocusOnClose">
                    <MenubarSub>
                      <MenubarSubTrigger>视图 ›</MenubarSubTrigger>
                      <MenubarPortal><MenubarSubContent class="pop" :side-offset="3">
                        <ViewportActionBranch :items="viewportViewRows" @run="runEditViewportAux"/>
                      </MenubarSubContent></MenubarPortal>
                    </MenubarSub>
                    <MenubarSub>
                      <MenubarSubTrigger>选择 ›</MenubarSubTrigger>
                      <MenubarPortal><MenubarSubContent class="pop viewport-select-root" :side-offset="3">
                        <ViewportMenuBranch :items="viewportSelectMenu" @run="runViewportSelection"/>
                      </MenubarSubContent></MenubarPortal>
                    </MenubarSub>
                    <MenubarSub>
                      <MenubarSubTrigger>添加 ›</MenubarSubTrigger>
                      <MenubarPortal><MenubarSubContent class="pop" :side-offset="3">
                        <ViewportActionBranch :items="viewportPrimitiveRows" @run="runEditViewportAux"/>
                      </MenubarSubContent></MenubarPortal>
                    </MenubarSub>
                    <MenubarSub>
                      <MenubarSubTrigger>网格 ›</MenubarSubTrigger>
                      <MenubarPortal><MenubarSubContent class="pop ui06-mesh-content" :side-offset="3" :collision-padding="6">
                        <MeshMenuBranch v-bind="meshMenuInputs" @run="runMeshMenu"/>
                      </MenubarSubContent></MenubarPortal>
                    </MenubarSub>
                    <MenubarSub v-for="group in viewportMenus" :key="group.id">
                      <MenubarSubTrigger>{{group.label}} ›</MenubarSubTrigger>
                      <MenubarPortal><MenubarSubContent class="pop" :side-offset="3">
                        <MenubarItem v-for="item in group.items" :key="item.id" :disabled="!item.enabled"
                          @select="launchViewportOperation(group.id,item.id)">{{item.label}}</MenubarItem>
                      </MenubarSubContent></MenubarPortal>
                    </MenubarSub>
                    <MenubarSub>
                      <MenubarSubTrigger>UV ›</MenubarSubTrigger>
                      <MenubarPortal><MenubarSubContent class="pop viewport-uv-menu" :side-offset="3" :collision-padding="6"
                        style="max-height:min(78vh,var(--reka-menubar-content-available-height,78vh));overflow-y:auto;overscroll-behavior:contain">
                        <ViewportActionBranch :items="viewportCompactUvRows" @run="runEditViewportAux"/>
                      </MenubarSubContent></MenubarPortal>
                    </MenubarSub>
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
              <label v-if="display==='object'&&activePrimitivePlacement==='cube'" class="pivot-menu" title="固定正方体、顶视独立矩形＋数值高，或六向标准正交双向鼠标定深（物体右上朝视图／左下远离视图；六向鼠标长方体可按Alt临时居中／Shift固定比例（可组合）；不支持滚转或吸附）">
                <select aria-label="立方体放置比例" :value="camera==='top'||Object.hasOwn(cardinalObjectBoxPlacement,camera)&&cubePlacementAspect==='MOUSE'?cubePlacementAspect:'FIXED'" @change="e=>changePrimitivePlacementAspect(e,'cube')" :disabled="!!primitiveHeightDraft">
                  <option value="FIXED">固定比例</option><option value="BOX" :disabled="camera!=='top'">独立宽深高（数值）</option><option value="MOUSE">独立宽深高（鼠标）</option>
                </select>
              </label>
              <label v-if="display==='edit'&&activePrimitivePlacement==='cone'&&Object.hasOwn(cardinalEditConeDepthPlacement,camera)" class="pivot-menu" title="编辑网格固定高或独立圆形底鼠标定深，六向标准正交，顶半径0；仅平移或旋转＋正均匀缩放">
                <select aria-label="编辑圆锥体放置比例" :value="editConePlacementAspect" @change="e=>changePrimitivePlacementAspect(e,'cone')">
                  <option value="FIXED">高=底直径</option><option value="MOUSE">独立高（鼠标）</option>
                </select>
              </label>
              <label v-if="display==='edit'&&activePrimitivePlacement==='cylinder'&&Object.hasOwn(cardinalEditCylinderDepthPlacement,camera)" class="pivot-menu" title="编辑网格固定高或独立圆形底鼠标定深，六向标准正交；仅平移或旋转＋正均匀缩放">
                <select aria-label="编辑圆柱体放置比例" :value="editCylinderPlacementAspect" @change="e=>changePrimitivePlacementAspect(e,'cylinder')">
                  <option value="FIXED">高=直径</option><option value="MOUSE">独立半径高（鼠标）</option>
                </select>
              </label>
              <label v-if="display==='edit'&&activePrimitivePlacement==='cube'&&Object.hasOwn(cardinalEditBoxPlacement,camera)" class="pivot-menu" title="编辑网格固定立方体或独立矩形鼠标定深，六向标准正交；仅平移或旋转＋正均匀缩放">
                <select aria-label="编辑立方体放置比例" :value="editCubePlacementAspect" @change="e=>changePrimitivePlacementAspect(e,'cube')">
                  <option value="FIXED">固定比例</option><option value="MOUSE">独立宽深高（鼠标）</option>
                </select>
              </label>
              <label v-if="display==='object'&&activePrimitivePlacement==='cylinder'" class="pivot-menu" title="固定高、顶视数值高，或六向正交鼠标圆底定深（物体右上朝视图／左下远离视图；六向鼠标圆底 Alt临时居中，Shift非圆截面暂不支持；不支持滚转或吸附）">
                <select aria-label="圆柱体放置比例" :value="camera==='top'||Object.hasOwn(cardinalObjectCylinderPlacement,camera)&&cylinderPlacementAspect==='MOUSE'?cylinderPlacementAspect:'FIXED'" @change="e=>changePrimitivePlacementAspect(e,'cylinder')" :disabled="!!primitiveHeightDraft">
                  <option value="FIXED">高=直径</option><option value="INDEPENDENT" :disabled="camera!=='top'">独立半径高（数值）</option><option value="MOUSE">独立半径高（鼠标）</option>
                </select>
              </label>
              <label v-if="display==='object'&&activePrimitivePlacement==='cone'" class="pivot-menu" title="固定高或六向标准正交鼠标定深；顶半径0；物体右上顶尖朝视图／左下远离视图（六向鼠标圆底 Alt临时居中，Shift非圆截面暂不支持；不支持滚转或吸附）">
                <select aria-label="圆锥体放置比例" :value="conePlacementAspect" @change="e=>changePrimitivePlacementAspect(e,'cone')">
                  <option value="FIXED">高=底直径</option><option value="MOUSE">独立高（鼠标）</option>
                </select>
              </label>
              <SelectionModeStrip v-if="['box','circle','lasso'].includes(selectionToolActive)" :tool="selectionToolActive"
                :model-value="effectiveSelectionMode(selectionToolActive)" :combine="selectionCombineAllowed()" :disabled="tool!=='select'||!selectionToolEnabled[selectionToolActive]"
                @update:model-value="changeSelectionToolMode"/>
              <label v-if="selectCircleTool&&['select','circle'].includes(tool)" class="pivot-menu" title="持续圈选工具半径（CSS 像素），与 C 模态半径独立">半径
                <input type="number" aria-label="持续圈选半径" min="1" :max="CIRCLE_RADIUS_MAX" step="1" :value="circleToolRadius" :disabled="tool==='circle'" style="width:4em"
                  @change="e=>{if(!changeCircleToolRadius(Number(e.target.value)))e.target.value=circleToolRadius}"/></label>
              <div class="space"></div>
              <div class="viewport-overlay-controls" role="group" aria-label="视口覆盖">
                <button :aria-pressed="faceOrientation&&canShowFaceOrientation" :disabled="!canShowFaceOrientation"
                  @click="toggleFaceOrientation" title="仅检查当前网格：蓝色正面、红色背面" aria-label="面朝向检查"><Icon name="faceOrientation"/></button>
                <button v-if="display==='edit'" :aria-pressed="edgeMeasureOn&&canShowEdgeMeasure"
                  :disabled="!canShowEdgeMeasure||busy||!!numericTransform"
                  @click="!vp?.hasGrab()&&(edgeMeasureOn=!edgeMeasureOn)"
                  aria-label="显示边长" :title="mesh?.edgeMeasureOverlay?.block||'原始网格选中边长度；无修改器的普通顶点 G 实时显示经核实的选中边及相连边（无单位、固定米/厘米/毫米且不拆分）；其他草稿暂停，不写入存档'"><Icon name="edgeMeasure"/></button>
                <button v-if="display==='edit'" :aria-pressed="edgeAngleOn&&canShowEdgeAngle"
                  :disabled="!canShowEdgeAngle||busy||!!numericTransform"
                  @click="!vp?.hasGrab()&&(edgeAngleOn=!edgeAngleOn)"
                  aria-label="显示边夹角" :title="mesh?.edgeAngleOverlay?.block||'原始网格选中双面边的非定向两面法线夹角；边界/线/非流形无读数；位置草稿暂停'"><Icon name="edgeAngle"/></button>
                <button v-if="display==='edit'" :aria-pressed="faceAreaOn&&canShowFaceArea"
                  :disabled="!canShowFaceArea||busy||!!numericTransform"
                  @click="!vp?.hasGrab()&&(faceAreaOn=!faceAreaOn)"
                  aria-label="显示面面积" :title="mesh?.faceAreaOverlay?.block||'原始网格的原生三角化选面面积；与边长共用局部/世界坐标；位置草稿暂停，不写入存档'"><Icon name="faceArea"/></button>
                <button v-if="display==='edit'" :aria-pressed="faceAngleOn&&canShowFaceAngle"
                  :disabled="!canShowFaceAngle||busy||!!numericTransform"
                  @click="!vp?.hasGrab()&&(faceAngleOn=!faceAngleOn)"
                  aria-label="显示面角" :title="mesh?.faceAngleOverlay?.block||'原始网格选中面的逐角点夹角（非定向0–180°，非凹面反角）；局部或世界、场景角度单位；位置草稿暂停'"><Icon name="faceAngle"/></button>
                <button v-if="display==='edit'" :aria-pressed="elementIndexOn&&canShowElementIndex"
                  :disabled="!canShowElementIndex||busy||!!numericTransform"
                  @click="!vp?.hasGrab()&&(elementIndexOn=!elementIndexOn)"
                  aria-label="调试元素索引" :title="mesh?.elementIndexOverlay?.block||'调试：仅显示原始网格当前选择域的已选元素原生索引；草稿暂停，重拓扑后索引可能变化，不写入存档'"><Icon name="elementIndex"/></button>
                <button v-if="display==='edit'" :aria-pressed="vertexNormalsOn&&canShowVertexNormals"
                  :disabled="!canShowVertexNormals||busy||!!numericTransform"
                  @click="!vp?.hasGrab()&&(vertexNormalsOn=!vertexNormalsOn)"
                  aria-label="显示顶点法线" title="原始网格的原生顶点法线向量（蓝色；非分裂/自定义角法线；草稿期间暂停）"><Icon name="vertexNormal"/></button>
                <button v-if="display==='edit'" :aria-pressed="splitNormalsOn&&canShowSplitNormals"
                  :disabled="!canShowSplitNormals||busy||!!numericTransform"
                  @click="!vp?.hasGrab()&&(splitNormalsOn=!splitNormalsOn)"
                  aria-label="显示分裂法线" title="原始网格原生逐角法线（品红；包含实际自定义角法线；草稿期间暂停）"><Icon name="splitNormal"/></button>
                <button v-if="display==='edit'" :aria-pressed="faceNormalsOn&&canShowFaceNormals"
                  :disabled="!canShowFaceNormals||busy||!!numericTransform"
                  @click="!vp?.hasGrab()&&(faceNormalsOn=!faceNormalsOn)"
                  aria-label="显示面法线" title="显示原始网格的原生面法线向量（世界长度，几何草稿期间暂停，不写入存档）"><Icon name="faceNormal"/></button>
                <button v-if="display==='edit'&&mode==='f'" type="button" class="viewport-native-edge-toggle"
                  :aria-pressed="faceCenterOn"
                  :disabled="!canShowFaceCenter||xray||shading!=='SOLID'||busy||previewing||!!numericTransform"
                  aria-label="显示面中心（实心）"
                  :title="xray?'穿透选择强制显示可核实的原始面中心；保持实心中心设置':shading!=='SOLID'?'实心模式支持独立面中心设置':!canShowFaceCenter?'原始面中心数据未核实':'显示原始面中心（Blender Center；实心遮挡生效；仅网页显示，不写入存档）'"
                  @click="canShowFaceCenter&&!vp?.hasGrab()&&(faceCenterOn=!faceCenterOn)">中心</button>
                <button :aria-pressed="grid" @click="grid=!grid" title="网格" aria-label="网格覆盖"><Icon name="grid"/></button>
                <button :aria-pressed="wire" @click="wire=!wire" :title="display==='edit'&&nativeEdgeOverlay?'几何布线覆盖；边标记采用原生外圈，接缝＞倒角权重＞折痕＞锐边':'几何布线覆盖；旧诊断色：青色锐边、红色UV接缝、紫色锐边＋接缝；未标锐边/接缝的边品红折痕、蓝色倒角权重。'" aria-label="线框"><Icon name="stack"/></button>
                <button v-if="display==='edit'" type="button" class="viewport-native-edge-toggle" :aria-pressed="nativeEdgeOverlay"
                  aria-label="原生边标记外圈" :disabled="busy||previewing||!!numericTransform"
                  title="原生边标记外圈（边选择、顶点端点渐变、活动/选中面的周边内线）；关闭可恢复旧复合紫诊断。只改变当前网页显示，不写入存档。"
                  @click="!vp?.hasGrab()&&(nativeEdgeOverlay=!nativeEdgeOverlay)">边标记</button>
                <button v-if="display==='edit'" type="button" class="viewport-native-edge-toggle"
                  :aria-pressed="nativeEdgeCrease&&canShowNativeEdgeCrease"
                  :disabled="!canShowNativeEdgeCrease||busy||previewing||!!numericTransform"
                  aria-label="显示边折痕"
                  :title="!nativeEdgeOverlay?'仅原生边标记模式支持独立折痕显示':!canShowNativeEdgeCrease?'原始边折痕数据未核实':'显示原始边折痕（Blender Creases；顶点折痕由独立原生点覆盖显示，不受此开关影响；不写入存档）'"
                  @click="canShowNativeEdgeCrease&&!vp?.hasGrab()&&(nativeEdgeCrease=!nativeEdgeCrease)">折痕</button>
                <button v-if="display==='edit'" type="button" class="viewport-native-edge-toggle"
                  :aria-pressed="nativeEdgeSharp&&canShowNativeEdgeSharp"
                  :disabled="!canShowNativeEdgeSharp||busy||previewing||!!numericTransform"
                  aria-label="显示锐边"
                  :title="!nativeEdgeOverlay?'仅原生边标记模式支持独立锐边显示':!canShowNativeEdgeSharp?'原始锐边数据未核实':'显示原始锐边（Blender Sharp；不修改边属性；仅网页显示，不写入存档）'"
                  @click="canShowNativeEdgeSharp&&!vp?.hasGrab()&&(nativeEdgeSharp=!nativeEdgeSharp)">锐边</button>
                <button v-if="display==='edit'" type="button" class="viewport-native-edge-toggle"
                  :aria-pressed="nativeEdgeBevelWeight&&canShowNativeEdgeBevelWeight"
                  :disabled="!canShowNativeEdgeBevelWeight||busy||previewing||!!numericTransform"
                  aria-label="显示边倒角权重"
                  :title="!nativeEdgeOverlay?'仅原生边标记模式支持独立倒角权重显示':!canShowNativeEdgeBevelWeight?'原始边倒角权重数据未核实':'显示原始边倒角权重（Blender Bevel；不影响折痕、锐边、接缝或选区；仅网页显示，不写入存档）'"
                  @click="canShowNativeEdgeBevelWeight&&!vp?.hasGrab()&&(nativeEdgeBevelWeight=!nativeEdgeBevelWeight)">倒角权重</button>
                <button v-if="display==='edit'" type="button" class="viewport-native-edge-toggle"
                  :aria-pressed="nativeEdgeSeam&&canShowNativeEdgeSeam"
                  :disabled="!canShowNativeEdgeSeam||busy||previewing||!!numericTransform"
                  aria-label="显示 UV 接缝"
                  :title="!nativeEdgeOverlay?'仅原生边标记模式支持独立 UV 接缝显示':!canShowNativeEdgeSeam?'原始 UV 接缝数据未核实':'显示原始 UV 接缝（Blender Seams；不修改 UV 或边属性；仅网页显示，不写入存档）'"
                  @click="canShowNativeEdgeSeam&&!vp?.hasGrab()&&(nativeEdgeSeam=!nativeEdgeSeam)">接缝</button>
              </div>
              <label v-if="display==='edit'&&(edgeMeasureOn&&canShowEdgeMeasure||faceAreaOn&&canShowFaceArea||edgeAngleOn&&canShowEdgeAngle||faceAngleOn&&canShowFaceAngle)" class="pivot-menu" title="边长、边夹角、面面积与面角共用测量坐标空间；仅改变网页显示">
                <select :aria-label="measurementSpaceLabel" :value="edgeMeasureSpace" :disabled="busy||!!numericTransform"
                  @change="e=>{if(!vp?.hasGrab())edgeMeasureSpace=e.target.value;else e.target.value=edgeMeasureSpace}">
                  <option value="LOCAL">{{measurementSpaceLabel.replace('测量坐标空间','')||'测量'}}：局部</option><option value="GLOBAL">{{measurementSpaceLabel.replace('测量坐标空间','')||'测量'}}：世界</option>
                </select>
              </label>
              <label v-if="display==='edit'&&(showFaceNormalLength||showVertexNormalLength||showSplitNormalLength)" class="pivot-menu"
                title="顶点、分裂、面法线共用世界长度（Blender单位）；仅网页显示，不保存；草稿期间暂停">法线长度
                <input :aria-label="normalLengthLabel" type="number" :min="FACE_NORMAL_LENGTH_MIN" :max="FACE_NORMAL_LENGTH_MAX" step="any"
                  :value="faceNormalLength" :disabled="busy||!!numericTransform" @change="changeFaceNormalLength" style="width:4.8em">
              </label>
              <button v-if="display==='edit'" class="viewport-xray-toggle" :aria-pressed="xray" aria-label="穿透选择" title="穿透选择 Alt+Z" @click="xray=!xray"><Icon name="xray"/></button>
              <button class="shade-menu-trigger" @click="openShadeMenu($event.currentTarget)" :disabled="inCamera||previewing" aria-label="视口着色" title="视口着色饼菜单 Z">Z</button>
              <div class="viewport-shading-strip" role="group" aria-label="视口着色模式">
                <button v-for="slot in shadeSlots" :key="slot.value" type="button" class="shade-mode" :class="'shade-mode-'+slot.value.toLowerCase()"
                  :aria-label="slot.label" :aria-pressed="slot.enabled?shading===slot.value:undefined"
                  :title="slot.label+(slot.enabled?'':'（未实现）')"
                  :disabled="!slot.enabled||inCamera||previewing||busy||!!numericTransform||tool==='box'||tool==='loop'||!!vp?.hasGrab()"
                  @click="slot.enabled&&!inCamera&&!previewing&&!busy&&!numericTransform&&tool!=='box'&&tool!=='loop'&&!vp?.hasGrab()&&setShading(slot.value)">
                  <Icon :name="{WIREFRAME:'shadeWire',SOLID:'shadeSolid',MATERIAL:'shadeMaterial',RENDERED:'shadeRendered'}[slot.value]"/>
                </button>
              <DialogRoot :open="solidColorOpen" @update:open="setSolidColorOpen">
                <DialogTrigger class="square shade-settings-trigger" :disabled="!canOpenSolidColorSettings" aria-label="实心颜色设置" title="实心颜色设置（非材质渲染）"><Icon name="chevron" :size="12"/></DialogTrigger>
                <DialogPortal><DialogOverlay class="veil solid-color-veil"/>
                  <DialogContent class="help shade-list solid-color-dialog">
                    <DialogTitle>实心颜色设置</DialogTitle>
                    <DialogDescription>仅改变网页实心视口，不写入 Blender 存档。</DialogDescription>
                    <p class="solid-color-row"><label>实心颜色类型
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
              </div>
              <button @click="toggleProjection" title="透视／正交">{{projection==='persp'?'透视':'正交'}}</button>
            </div>
            <div class="canvasarea" :class="{'sidebar-visible':showViewportSidebar}" :style="{'--model-sidebar-size':viewportRegions.width+'px'}">
              <div class="view" ref="host" @pointerdown.capture="cancelMaterialSlotReadFromViewport" @keydown.capture="cancelMaterialSlotReadFromViewport" @pointermove="rememberSnapPointer" @pointerleave="clearSnapPointer"></div>
              <div v-if="shading==='MATERIAL'" class="material-preview-status" role="status" :title="materialPreviewMessage"
                style="position:absolute;left:8px;bottom:8px;max-width:75%;pointer-events:none;z-index:4;background:#282828dc;padding:3px 6px;color:#eee;font-size:11px;border-radius:3px"> {{materialPreviewMessage||'材质预览暂回退原始表面'}} </div>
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
              <ViewportInfo :view="camera" :projection="projection" :in-camera="inCamera" :camera-name="frameCamera?.name||''" :camera-type="frameCamera?.type||''"
                :local="!!localTarget" :previewing="previewing" :editing="display==='edit'" :scene-name="state?.scene||''"
                :frame="shownFrame??(state?.timeline?state.timeline.frame+(state.timeline.subframe??0):null)" :active-name="activeName||''" :active-selected="!!pickedName">
                <MeshWriteNotice :notice="meshReadonlyNotice" variant="viewport"/>
              </ViewportInfo>
              <div v-if="inCamera" class="trim-tools" aria-label="仅调整取景画框">
                <button aria-label="缩小画框" @click="vp?.filmAction(1/1.2)">−</button>
                <button aria-label="放大画框" @click="vp?.filmAction(1.2)">+</button>
                <button aria-label="重置画框" @click="vp?.filmAction('reset')">适应</button>
              </div>
              <div class="toolsdock" v-if="viewportRegions.toolbar&&!inCamera&&!previewing" aria-label="视口工具栏">
                <SelectionToolGroup :active="selectionToolActive" :enabled="selectionToolEnabled" @select="switchSelectionTool"/>
                <template v-if="display==='object'">
                  <button type="button" :disabled="!canPlaceCursor||tool!=='select'" @click="editCursorDialog" aria-label="3D 游标坐标工具" title="3D 游标：输入世界坐标（Shift+右键可放置游标）"><Icon name="cursor"/></button>
                  <button class="toolbar-group-start" type="button" :disabled="!objectGrabEligible()" :aria-pressed="tool==='move'" @click="tool='move'"
                    aria-label="移动对象（世界轴手柄）" :title="mesh?.objectGrabBlock||'移动工具：拖动世界 X/Y/Z 轴手柄，松开确认，Esc 取消；N 侧栏或属性中输入坐标'"><Icon name="move"/></button>
                  <button type="button" :disabled="!objectGrabEligible('rotate')" :aria-pressed="tool==='rotate'" @click="tool='rotate'"
                    aria-label="旋转对象（世界轴圆环）" :title="mesh?.objectRotateBlock||'旋转工具：拖动世界 X/Y/Z 或外侧视向圆环，绕物体原点，松开确认，Esc 取消；N 侧栏或属性中输入角度'"><Icon name="rotate"/></button>
                  <button type="button" :disabled="!objectGrabEligible('scale')" :aria-pressed="tool==='scale'" @click="activateObjectScaleTool"
                    aria-label="缩放对象（世界轴手柄）" :title="objectScaleToolTip"><Icon name="scale"/></button>
                  <PrimitivePlacementToolGroup :enabled="cubePlacementAvailable" :active="activePrimitivePlacement" :front-view="camera==='front'" :right-view="camera==='side'" :back-view="camera==='back'" :left-view="camera==='left'" :bottom-view="camera==='bottom'" :object-kinds="objectPrimitivePlacementKinds" @run="activateCubePlacement"/>
                </template>
                <template v-else>
                <button class="toolbar-group-start" :aria-pressed="tool==='move'" :disabled="!writable" @click="setTool('move')" aria-label="移动手柄" title="移动 G"><Icon name="move"/></button>
                <button :aria-pressed="tool==='rotate'" :disabled="!editLinearToolAvailable" @click="activateEditLinearTool('rotate')"
                  aria-label="编辑旋转（世界轴圆环）" title="先启用，再选取网格元素：拖动世界 X/Y/Z 圆环，绕选择中心或3D游标；松开确认，Esc取消。局部轴使用 R 后连续按两次轴键"><Icon name="rotate"/></button>
                <button :aria-pressed="tool==='scale'" :disabled="!editLinearToolAvailable" @click="activateEditLinearTool('scale')"
                  aria-label="编辑缩放（世界轴手柄）" title="先启用，再选取网格元素：白色中心均匀缩放，世界 X/Y/Z 手柄可跨过枢轴进行带符号缩放；支持选择中心或3D游标，松开确认。局部轴使用 S 后连续按两次轴键"><Icon name="scale"/></button>
                <ExtrudeToolGroup class="toolbar-group-start" :active="tool==='extrude'" :menu-enabled="extrudeGroupMenuEnabled"
                  :enabled="extrudeGroupEnabled" :reasons="extrudeGroupReasons" @run="runExtrudeGroup"/>
                <button :aria-pressed="tool==='inset'" :disabled="!insetToolAvailable||insetActive" @click="activateInsetTool"
                  aria-label="内插选面（向内手柄）" title="先启用，再点击单个可见严格凸平面：拖动黄色环向中心内插，松开确认，Esc取消；多面和数值使用 I 或现有菜单"><Icon name="inset"/></button>
                <button :aria-pressed="tool==='bevel'" :disabled="!bevelToolAvailable||insetActive" @click="activateBevelTool"
                  aria-label="边倒角（向外手柄）" title="先启用，再点击小型封闭连通凸网格的一条三价凸棱：拖动黄色环向外倒角，滚轮1–4段，松开确认，Esc取消。顶点倒角使用 Ctrl+Shift+B"><Icon name="bevelEdge"/></button>
                <button :aria-pressed="tool==='place'" :disabled="!writable" @click="setTool('place')" aria-label="放置顶点" title="放置顶点"><Icon name="vertex"/></button>
                <button :disabled="!writable" @click="quickCut" :aria-pressed="tool==='loop'" aria-label="环切工具" title="环切 Ctrl+R"><Icon name="cut"/></button>
                <KnifeBisectToolGroup v-if="mesh?.knifeBlock!==undefined||mesh?.bisectBlock!==undefined"
                  :active="tool==='knife'" :knife-enabled="knifeCanStart" :bisect-enabled="knifeGroupMenuEnabled&&!!bisectEligible"
                  :menu-enabled="knifeGroupMenuEnabled" :knife-label="knifeToolLabel" :knife-reason="knifeToolReason"
                  :bisect-reason="bisectGroupReason" @run="runKnifeBisectGroup"/>
                <PrimitivePlacementToolGroup :enabled="cubePlacementAvailable" :active="activePrimitivePlacement" edit-placement :front-view="camera==='front'" :right-view="camera==='side'" :back-view="camera==='back'" :left-view="camera==='left'" :bottom-view="camera==='bottom'" :edit-kinds="editPrimitivePlacementKinds" :blocked-reason="editPrimitivePlacementBlock||''" @run="activateCubePlacement"/>
                </template>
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
                  <button @click="frameSelectedMeshes(true);host?.querySelector('canvas')?.focus({preventScroll:true})" aria-label="聚焦对象" title="框入选中 Num."><Icon name="fit"/></button>
                  <button type="button" :disabled="!inCamera&&(!frameCamera?.projection||!!localTarget||!!numericTransform)" :aria-pressed="inCamera" @click="toggleSceneCamera" aria-label="场景相机取景切换" title="场景相机取景 Num0"><Icon name="camera"/></button>
                  <button type="button" :disabled="!!numericTransform" :aria-pressed="projection==='ortho'&&!inCamera" @click="toggleProjection" aria-label="切换透视正交" title="透视／正交 Num5"><Icon :name="projection==='ortho'?'orthographic':'perspective'"/></button></div>
              </div>
              <aside v-if="showViewportSidebar" class="native-viewport-sidebar" aria-label="视口侧栏">
                <header><strong>项目（Item）</strong><button title="关闭侧栏 N" aria-label="关闭视口侧栏"
                  @click="toggleViewportRegion('sidebar');host?.querySelector('canvas')?.focus()">×</button></header>
                <section v-if="sidebarTransforms.length">
                  <h4>变换 <small v-if="!canWriteObjectTransform">只读</small></h4>
                  <form novalidate @submit.prevent="transform">
                    <fieldset :disabled="!canWriteObjectTransform">
                      <div v-for="group in sidebarTransforms" :key="group.key" :data-transform-group="group.key">
                        <b>{{group.label}}</b>
                        <template v-if="group.values">
                          <label v-for="(_,i) in group.values" :key="i" class="viewport-value">
                            <span>{{'XYZ'[i]}}</span>
                            <input type="number" :step="group.step" v-model.number="group.values[i]"
                              :disabled="axisLocked(group.key,i)" :title="objectAxisTitle(group.label,group.key,i,group.values[i])"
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
                {{numericTransform.pivotMode==='CURSOR'?'3D 游标':'选点中心'}} · {{linearPointerLabel(numericTransform)}} · {{numericTransform.toolGesture?'松开左键/Enter 确认':'左键/Enter 确认'}} · 右键/Esc 取消
                <span v-if="numericStage"> · {{numericStage}}</span>
              </div>
              <button v-if="(sharpAdjustment||mirrorAdjustment||state?.lastAdd||state?.lastEdgeCrease||state?.lastEdgeBevelWeight)&&tool==='select'" class="viewcue adjust-last" :disabled="!sharpAdjustment&&!mirrorAdjustment&&(lastEditBoxAdd||!!state?.lastEdgeCrease&&!canAdjustLastEdgeCrease||!!state?.lastEdgeBevelWeight&&!canAdjustLastEdgeBevelWeight)" :title="lastEditBoxAdd&&!sharpAdjustment&&!mirrorAdjustment?'此编辑拖放暂不支持 F9 重算；撤销后重新放置':state?.lastEdgeCrease&&!canAdjustLastEdgeCrease?'F9 需要保持最后一次边折痕的原始边选区':state?.lastEdgeBevelWeight&&!canAdjustLastEdgeBevelWeight?'F9 需要保持最后一次边倒角权重的原始边选区':undefined" @click="sharpAdjustment?showSharpAdjustment():mirrorAdjustment?showMirrorAdjustment():state?.lastEdgeCrease?openLastEdgeCrease():state?.lastEdgeBevelWeight?openLastEdgeBevelWeight():configureLastAdd()">调整上一步 <kbd>F9</kbd></button>
              <div v-if="knifeScope||tool==='lasso'" class="viewcue" aria-hidden="true">{{status}}</div>
              <div v-if="tool==='place'&&display==='edit'" class="viewcue">点画布，在当前视平面创建顶点</div>
              <div v-if="tool==='loop'" class="viewcue loopcut-hud" :class="{'loopcut-invalid':slipInvalid}" aria-label="环切操作提示">
                <div class="loopcut-hud-head">
                  <strong>{{slip===null?'环切预览':'环切滑移'}}</strong>
                  <span class="loopcut-value">{{slip===null?loopCount+' 刀':slipInvalid?'无效数值':Math.round(slip*100)+'%'}}</span>
                  <small>未写入存档</small>
                </div>
                <div v-if="slip===null" class="loopcut-hud-keys">
                  <span>悬停四边面环起始边</span>
                  <span><kbd>滚轮</kbd> / <kbd>PgUp/PgDn</kbd> / <kbd>1–4</kbd> 调刀数</span>
                  <span><kbd>左键</kbd> / <kbd>Enter</kbd> {{loopCount===1?'进入滑移':'等分确认'}}</span>
                  <span><kbd>右键</kbd> / <kbd>Esc</kbd> 取消</span>
                </div>
                <div v-else class="loopcut-hud-keys">
                  <span v-if="slipInvalid">无效百分比：{{slipDigits}} · 输入 1–99</span>
                  <span v-else>{{slipDigits?'数字锁定 · Backspace 清除':'移动鼠标或键入百分比'}}</span>
                  <span v-if="!slipInvalid"><kbd>左键</kbd> / <kbd>Enter</kbd> 确认</span>
                  <span><kbd>右键</kbd> 居中确认</span>
                  <span><kbd>Esc</kbd> 放弃</span>
                </div>
              </div>
            </div>
          </div>
      </UvWorkspaceArea>
    </template>
    <template #timeline>
      <Timeline :timeline="state?.timeline" :shown="shownFrame" :pending="pendingFrame" :previewing="previewing"
        :disabled="!online||busy" @frame="previewFrame" @restore="restoreProjectFrame">
        <template #actions><button type="button" class="dock-join" :disabled="previewing" @click="mergeTimelinePanel" :title="previewing?'先回到存档帧，再合并时间线':'将时间线合并到 3D 视口'">合并到视口</button></template>
      </Timeline>
    </template>
    <template #outliner>
          <div class="outliner">
            <div class="editorbar"><EditorTypeIcon kind="outliner"/><b>大纲</b><div class="space"></div><label class="search"><Icon name="search"/><input v-model="query" placeholder="搜索" aria-label="搜索场景对象"></label></div>
            <div class="tree"><div class="treehead"><Icon name="scene"/>{{state?.scene||'Scene'}} Collection</div>
              <CollapsibleRoot v-for="[group,items] in outliner" :key="group" :open="!collapsedCollections.has(group)" @update:open="setCollectionOpen(group,$event)" class="collection">
                <CollapsibleTrigger class="treegroup"><Icon name="chevron"/><Icon name="treeCollection"/>{{group}}</CollapsibleTrigger>
                <CollapsibleContent>
                  <div v-for="o in items" :key="o.name" class="treerow-wrap"><button class="treerow" :class="{selected:objectSelection.selected.includes(o.name),active:o.name===activeName}" :data-viewport-hidden="String(!!o.hidden)" :data-select-locked="String(o.selectableInView===false&&!o.hidden)" :aria-label="'对象 '+o.name" :aria-pressed="objectSelection.selected.includes(o.name)" :data-active="o.name===activeName?'true':null"
                    :disabled="busy||!online||!canSelectObject(o)||!inLocalView(localTarget,o.name)" :title="o.selectableInView===false&&!o.hidden?o.name+' · 此视图层不可选':o.kind==='MESH'?o.name:o.name+' · 只读'" @click="outlinerPick(group,o.name,$event)">
                    <Icon :name="objectKind(o.kind)"/><span>{{o.name}}</span><small v-if="o.parent">↳ {{o.parent}}</small><small v-if="o.kind!=='MESH'">{{o.kind}}</small>
                  </button><button v-if="o.kind==='MESH'" class="eye" :class="{'view-off':o.hidden}" :disabled="!o.editable||o.viewportGloballyHidden||busy||!online||!!readOnlyObject||!!localTarget||previewing||inCamera||!!numericTransform" :aria-label="(o.viewportHidden?'显示 ':'隐藏 ')+o.name" :title="o.viewportGloballyHidden?'此对象已全局禁用视口显示':o.viewportHidden?'仅在当前视图层显示':'仅在当前视图层隐藏'" @click="eye(o)"><Icon :name="o.hidden?'treeEyeClosed':'treeEyeOpen'" :size="14"/></button><button v-if="o.kind==='MESH'" class="eye render-eye"
                    :class="{'render-off':o.renderHidden}" :aria-label="(o.renderHidden?'在渲染中启用 ':'在渲染中禁用 ')+o.name"
                    :title="o.renderHidden?'渲染禁用；不改变视口眼睛':'渲染启用；不改变视口眼睛'"
                    :disabled="!o.renderVisibilityEditable||busy||!online||!!readOnlyObject||!!localTarget||previewing||inCamera||!!numericTransform"
                    @click="renderEye(o)"><Icon :name="o.renderHidden?'treeRenderOff':'treeRenderOn'" :size="14"/></button></div>
                </CollapsibleContent>
              </CollapsibleRoot>
              <p v-if="!outliner.length" class="empty">没有匹配的对象</p>
            </div>
          </div>
    </template>
    <template #properties>
          <div class="properties">
            <div class="editorbar"><EditorTypeIcon kind="properties"/><b>属性</b><div class="space"></div><button v-if="state?.referenceManagementEnabled" type="button" :aria-pressed="referenceManagementVisible" :disabled="busy" aria-label="参考图管理" @click="toggleReferenceManagement">参考图管理</button><span class="dim ellipsis">{{activeUnselected?activeName+' · 活跃但未选':pickedName||'未选对象'}}</span></div>
            <MeshWriteNotice :notice="meshReadonlyNotice"/>
            <ReferenceManagementPanel class="content inspect-readonly" v-if="state?.referenceManagementEnabled" v-show="referenceManagementVisible"
              :live="referenceManagementLive" :commit="commitReferenceManagement" @receipt="acceptReferenceManagement" @error="referenceManagementError"/>
            <ReferenceViewportProperties v-if="activeReferenceImage&&state?.referenceViewportEnabled&&readOnlyObject?.inspection?.referenceViewport" v-show="!referenceManagementVisible"
              :live="referenceViewportLive" :commit="commitReferenceViewport" @receipt="acceptReferenceViewport" @error="referenceViewportError">
              <ReferenceImageProperties :object="readOnlyObject" :can-edit="referenceImageEditAvailable" :revision="state?.revision"
                :load-image="loadPackedReferenceImage" @edit="openReferenceImage('edit')"/>
            </ReferenceViewportProperties>
            <ReferenceImageProperties v-else-if="activeReferenceImage" v-show="!referenceManagementVisible" :object="readOnlyObject" :can-edit="referenceImageEditAvailable" :revision="state?.revision"
              :load-image="loadPackedReferenceImage" @edit="openReferenceImage('edit')"/>
            <ReadOnlyObject v-else-if="readOnlyObject" v-show="!referenceManagementVisible" :object="readOnlyObject"/>
            <TabsRoot v-else v-show="!referenceManagementVisible" class="inspector" v-model="propTab" orientation="vertical">
              <TabsList class="inspector-tabs" aria-label="属性分类"><TabsTrigger v-for="[key,icon,label] in contextTabs" :key="key" :value="key" :data-context="key" :title="label" :aria-label="label"><PropertyContextIcon :context="key"/></TabsTrigger></TabsList>
              <TabsContent value="tool" class="content">
                <h3>网格编辑 <span>{{sel.length}} {{labels[mode]}}</span></h3>
                <p v-if="display!=='edit'" class="hint">切到编辑模式使用点、边、面工具。</p>
                <p v-else-if="hiddenElementCount" class="hint">隐藏 {{mesh.hidden?.v?.length||0}} 点 · {{mesh.hidden?.e?.length||0}} 边 · {{mesh.hidden?.f?.length||0}} 面</p>
                <p v-if="display==='edit'&&activeMeshElement!==null" class="hint">活动{{labels[mode]}} #{{activeMeshElement}}</p>
                <fieldset :disabled="!writable||display!=='edit'">
                  <div class="row mesh-selection-actions"><button :aria-pressed="tool==='box'" @click="boxTool">框选 B</button><button :aria-pressed="tool==='circle'" :disabled="!canCircleSelect()" @click="startCircleSelect">刷选 C</button><button :aria-pressed="multi" @click="multi=!multi">连续多选</button><button @click="selectAll">全选</button></div>
                  <div class="row"><button :aria-pressed="tool==='lasso'" :disabled="!canLassoTool()&&tool!=='lasso'" title="穿透模式：左键套索替换；实心仅 Ctrl+右键加选、Ctrl+Shift+右键减选" @click="tool==='lasso'?cancelLassoTool():startLassoTool()">套索</button></div><div class="hint">Ctrl+右键套索加选；Ctrl+Shift+右键减选。替换需开启穿透。</div>
                  <button class="wide" :disabled="!canInvertMeshSelection" @click="invertCurrentMeshSelection">反选 Ctrl+I</button>
                  <button class="wide" :disabled="!canSelectLinked" title="Ctrl+L：扩展现有选区；L / Shift+L：实心点/边悬停相连增选/减选（无修改器，拒绝重叠）" @click="selectLinkedMesh">选择相连元素</button>
                  <button v-if="mode!=='f'" class="wide" :disabled="!shortestPathEligible||regionPending" @click="selectShortestPath">选择最短路径</button>
                  <button v-if="mode==='v'" class="wide" :disabled="!canSelectNativeVertexNormal" @click="openSimilarFaceMetric('VERT_NORMAL')">按相似法线方向选点…</button>
                  <button v-if="mode==='v'" class="wide" :disabled="!canSelectNativeVertexCount" @click="openSimilarFaceMetric('VERT_FACES')">按相邻面数量选点…</button>
                  <button v-if="mode==='v'" class="wide" title="匹配原始参考点含正权重的顶点组并集；零权重成员不计入，独立于活动顶点组" :disabled="!canSelectNativeVertexCount" @click="selectSimilarVertexGroups">按相同正权重顶点组选点</button>
                  <button v-if="mode==='v'" class="wide" :disabled="!canSelectNativeVertexCount" @click="openSimilarFaceMetric('VERT_EDGES')">按相连边数量选点…</button>
                  <button v-if="mode==='v'" class="wide" :disabled="!canSelectNativeVertexCount" @click="openSimilarFaceMetric('VERT_CREASE')">按相似点折痕权重选点…</button>
                  <button v-if="mode==='e'" class="wide" :disabled="!canSelectNativeEdgeLength" @click="openSimilarEdgeLength">按相似边长选边…</button>
                  <button v-if="mode==='e'" class="wide" :disabled="!canSelectNativeEdgeLength" @click="openSimilarEdgeDirection">按相似方向选边…</button>
                  <button v-if="mode==='e'" class="wide" :disabled="!canSelectNativeEdgeFaceCount" @click="openSimilarEdgeFaceCount">按相邻面数量选边…</button>
                  <button v-if="mode==='e'" class="wide" :disabled="!canSelectNativeEdgeLength" @click="openSimilarFaceMetric('EDGE_FACE_ANGLE')">按相似相邻面夹角选边…</button>
                  <button v-if="mode==='e'" class="wide" :disabled="!canSelectNativeEdgeAttribute" @click="openSimilarFaceMetric('EDGE_CREASE')">按相似折痕权重选边…</button>
                  <button v-if="mode==='e'" class="wide" :disabled="!canSelectNativeEdgeAttribute" @click="openSimilarFaceMetric('EDGE_BEVEL')">按相似倒角权重选边…</button>
                  <button v-if="mode==='e'" class="wide" title="匹配原始边的接缝标记状态，不是UV岛" :disabled="!canSelectNativeEdgeAttribute" @click="selectSimilarEdgeSeam">按相同接缝状态选边</button>
                  <button v-if="mode==='e'" class="wide" title="匹配原始边的锐边标记，不是面平直/平滑或夹角阈值" :disabled="!canSelectNativeEdgeAttribute" @click="selectSimilarEdgeSharpness">按相同锐边状态选边</button>
                  <button v-if="mode==='e'" class="wide" title="匹配原始Freestyle边标记状态；需要支持Freestyle的Blender构建" :disabled="!canSelectNativeEdgeFreestyle" @click="selectSimilarEdgeFreestyle">按相同Freestyle边标记选边</button>
                  <button v-if="mode==='f'" class="wide" :disabled="!canSelectNativeArea" @click="openSimilarFaceMetric('AREA')">按相似面积选面…</button>
                  <button v-if="mode==='f'" class="wide" :disabled="!canSelectNativeFaceSides" @click="openSimilarFaceMetric('SIDES')">按相似多边形边数选面…</button>
                  <button v-if="mode==='f'" class="wide" :disabled="!canSelectNativeArea" @click="openSimilarFaceMetric('PERIMETER')">按相似周长选面…</button>
                  <button v-if="mode==='f'" class="wide" :disabled="!canSelectNativeArea" @click="openSimilarFaceMetric('NORMAL')">按相似法线方向选面…</button>
                  <button v-if="mode==='f'" class="wide" :disabled="!canSelectNativeArea" @click="openSimilarFaceMetric('COPLANAR')">按相似共面选面…</button>
                  <button v-if="mode==='f'" class="wide" title="Blender 原生按网格 DATA 槽材质身份匹配，不按显示颜色或 OBJECT 覆盖" :disabled="!canSelectMaterial" @click="selectBySimilarMaterial">按相同材质选面</button>
                  <button v-if="mode==='f'" class="wide" title="匹配原始面的平直/平滑标记，独立于锐边和显示法线" :disabled="!canSelectNativeFaceSmooth" @click="selectSimilarFaceSmooth">按相同平直/平滑状态选面</button>
                  <button v-if="mode==='f'" class="wide" :disabled="!canSelectNativeFaceRegions" @click="selectSimilarFaceRegions" title="至少选两个面；按 Blender 原生网格拓扑匹配">选择相似面区域</button>
                  <button v-if="mode==='f'" class="wide" title="匹配原始Freestyle面标记状态；需要支持Freestyle的Blender构建" :disabled="!canSelectNativeFaceFreestyle" @click="selectSimilarFaceFreestyle">按相同Freestyle面标记选面</button>
                  <button class="wide" :disabled="!canSelectNativeBySides" @click="openBySides">按边数选面…</button>
                  <button class="wide" :disabled="!canSelectLoose" @click="selectLooseGeometry">选择松散几何</button>
                  <button v-if="mode==='v'||mode==='e'" class="wide" :disabled="!canSelectNonManifold" @click="selectNonManifoldEdges">选择非流形</button>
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
                  <div class="object-axis-stack mesh-move-fields">
                    <label class="object-axis-field"><span aria-hidden="true">轴</span>
                      <select aria-label="Blender 本地轴" v-model="axis"><option>X</option><option>Y</option><option>Z</option></select>
                    </label>
                    <label class="object-axis-field"><span aria-hidden="true">距离</span>
                      <input aria-label="距离" type="number" v-model.number="amount" step=".1">
                    </label>
                  </div>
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
                  <button class="wide" :disabled="!canDelete" @click="openDelete">删除 X</button>
                  <section class="mesh-normal-actions" role="group" aria-label="法线操作">
                    <h4>法线</h4>
                    <button class="wide" :disabled="!canRecalcNormals" title="仅重算完整闭合选壳的外侧法线，先预览确认（Shift+N）" @click="openRecalcNormals()">重算外侧法线 ⇧N</button>
                    <button v-if="mode==='f'" class="wide" :disabled="!canFlipNormals" title="反转所选面的顶点绕序，先预览确认" @click="openRecalcNormals(true)">翻转所选面法线</button>
                    <p v-if="faceOrientation&&canShowFaceOrientation" class="hint">面朝向检查：蓝色正面 · 红色背面</p>
                  </section>
                  <h4>加点（本地坐标）</h4>
                  <div class="object-axis-stack">
                    <label v-for="(_,i) in coord" :key="i" class="object-axis-field">
                      <span aria-hidden="true">{{ 'XYZ'[i] }}</span>
                      <input v-model.number="coord[i]" :aria-label="'新顶点 '+'XYZ'[i]" type="number" step=".1">
                    </label>
                  </div>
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
                  <h4>位置</h4>
                  <div class="object-axis-stack">
                    <label v-for="(_,i) in pos" :key="i" class="object-axis-field" :title="objectAxisTitle('位置','position',i,pos[i])">
                      <span aria-hidden="true">{{ 'XYZ'[i] }}</span>
                      <input v-model.number="pos[i]" :aria-label="'对象位置 '+'XYZ'[i]" :disabled="axisLocked('position',i)" :title="objectAxisTitle('位置','position',i,pos[i])" type="number" step=".1">
                    </label>
                  </div>
                  <h4>欧拉旋转（度）</h4>
                  <div v-if="rot" class="object-axis-stack">
                    <label v-for="(_,i) in rot" :key="i" class="object-axis-field" :title="objectAxisTitle('欧拉旋转（度）','rotation',i,rot[i])">
                      <span aria-hidden="true">{{ 'XYZ'[i] }}</span>
                      <input v-model.number="rot[i]" :aria-label="'对象旋转 '+'XYZ'[i]" :disabled="axisLocked('rotation',i)" :title="objectAxisTitle('欧拉旋转（度）','rotation',i,rot[i])" type="number" step="1">
                    </label>
                  </div>
                  <p class="hint" v-else>非欧拉旋转只读。</p>
                  <h4>缩放</h4>
                  <div class="object-axis-stack">
                    <label v-for="(_,i) in scale" :key="i" class="object-axis-field" :title="objectAxisTitle('缩放','scale',i,scale[i])">
                      <span aria-hidden="true">{{ 'XYZ'[i] }}</span>
                      <input v-model.number="scale[i]" :aria-label="'对象缩放 '+'XYZ'[i]" :disabled="axisLocked('scale',i)" :title="objectAxisTitle('缩放','scale',i,scale[i])" type="number" step=".1">
                    </label>
                  </div>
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
                  <button type="button" class="wide" :disabled="workspace==='uv'||!canOpenUv&&!uvOpen" :aria-pressed="uvOpen" @click="toggleUv">
                    {{workspace==='uv'?'UV 工作区已显示':uvOpen?'关闭 UV 视图':'打开 UV 视图'}}
                  </button>
                </div>
                <VertexGroupsPanel :key="vertexGroupDocumentEpoch" :info="mesh?.vertexGroupInfo??{groups:[],block:'当前没有可编辑网格'}"
                  :object-name="name" :revision="state?.revision??0" :disabled="!canVertexGroup"
                  :vertex-editing="vertexGroupEditing" :selected-ids="sel" :hidden-ids="mesh?.hidden?.v??[]"
                  @write="writeVertexGroup" @select="selectVertexGroup"/>
                <ShapeKeysPanel v-if="state?.shapeKeysEnabled===true" :scope="shapeKeyScope"
                  :load="loadShapeKeys" :commit="writeShapeKey" :parameters-enabled="state?.shapeParametersEnabled===true"
                  :evaluate="loadShapeEvaluation" :preview-parameters="previewShapeParameters" :show-evaluation="showShapeEvaluation" :clear-evaluation="clearShapeEvaluation"
                  :vertices-enabled="state?.shapeVerticesEnabled===true" :read-vertices="readShapeKeyVertices" :preview-vertices="previewShapeVertices"
                  :show-cage="showShapeCage" :clear-cage="clearShapeCage" :show-vertex-evaluation="showVertexEvaluation" :clear-vertex-evaluation="clearVertexEvaluation"/>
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
                <ImageInterpolationPanel v-if="state?.imageInterpolationEnabled===true" :scope="baseColorTextureScope" :load="loadImageInterpolation" :commit="commitImageInterpolation"/>
                <ImageExtensionPanel v-if="state?.imageExtensionEnabled===true" :scope="baseColorTextureScope" :load="loadImageExtension" :commit="commitImageExtension"/>
                <ImageColorSpacePanel v-if="state?.imageColorSpaceEnabled===true" :scope="baseColorTextureScope" :load="loadImageColorSpace" :commit="commitImageColorSpace"/>
                <BaseColorTexturePanel v-if="state?.baseColorTextureEnabled===true" :scope="baseColorTextureScope"
                  :load="loadBaseColorTexture" :load-content="loadBaseColorTextureContent" :commit="commitBaseColorTexture"/>
              </TabsContent>
              <TabsContent value="mods" class="content">
                <h3>修改器</h3>
                <ModifierAddMenu :state="modifierAddState" @add="acceptModifierAdd"/>
                <ModifierStackPanel :options="mesh?.modifierInfo??[]" :object-name="name" :revision="state?.revision??0"
                  :disabled="!canSolidify" :block="mesh?.modifierStackOrderBlock??(mesh?.modifierStackOrderBlock===null?null:'当前无法调整')"
                  @move="moveModifierStack"/>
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
                        <div class="row mirror-mesh-actions"><button :disabled="!canBakeMirror" @click="openBakeMirror">应用镜像到网格…</button><button v-if="mirrorId==='Web X Mirror'" @click="edit('mirror',{enabled:false})">移除镜像</button></div>
                      </div>
                    </fieldset>
                  </template>
                  <template #BOOLEAN>
                    <fieldset :disabled="!writable">
                      <h4>布尔 <small>EXACT</small></h4>
                      <p v-if="mesh?.modifierInfo?.some(m=>m.kind==='BOOLEAN'&&m.name!=='Web Boolean')" class="hint">其他原生布尔仍保留；此面板只编辑 Web Boolean。</p>
                      <p class="hint" v-if="mesh">目标：{{mesh.name}}</p>
                      <div class="boolean-operation-choices" role="radiogroup" aria-label="布尔操作">
                        <label v-for="[value,label] in [['INTERSECT','交集'],['UNION','并集'],['DIFFERENCE','差集']]" :key="value">
                          <input type="radio" name="boolean-operation" :value="value" v-model="boolOp">
                          <span>{{label}}</span>
                        </label>
                      </div>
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
