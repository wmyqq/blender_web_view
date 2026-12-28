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
const visibl