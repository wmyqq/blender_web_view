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
import ScrewPanel from './modules/mod-18/ScrewPanel.vue'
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
import ImageInterpolationPanel from './modules/mat-22/ImageInterpolationPanel.vue'
import {interpolationReceipt} from './modules/mat-22/image-interpolation-contract.mjs'
import ImageExtensionPanel from './modules/mat-23/ImageExtensionPanel.vue'
import {extensionReceipt} from './modules/mat-23/image-extension-contract.mjs'
import ImageColorSpacePanel from './modules/mat-24/ImageColorSpacePanel.vue'
import {colorSpaceReceipt} from './modules/mat-24/image-color-space-contract.mjs'
import TransformToolGroup from './modules/ui-transform-tool-group/TransformToolGroup.vue'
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
const screwModifiers=computed(()=>mesh.value?.modifierInfo?.filter(m=>m.kind==='SCREW')??[])
function writeScrewModifier(modifier,settings){
  if(!canSolidify.value||vp?.hasGrab())return
  return edit('screw_modifier',modifier?{method:'update',modifier,settings}:{method:'add'})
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
    TRIANGULATE:()=>writeTriangulate(),WELD:()=>writeWeldModifier(),SCREW:()=>writeScrewModifier()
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
  !mesh.value?.objectHidden&&!numericTransform.value&&!insetDialog.value&&!weldDialog.value&&!deleteDialog.value&&!vertexCreaseOpen.value&&!dissolveDialog.value&&!dissolveFacesDialog.value&&!snapDialog.value&&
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
const imageInterpolationEnabled=computed(()=>state.value?.imageInterpolationEnabled===true)
const imageExtensionEnabled=computed(()=>state.value?.imageExtensionEnabled===true)
const imageColorSpaceEnabled=computed(()=>state.value?.imageColorSpaceEnabled===true)
const imageSamplerScope=computed(()=>baseColorTextureScope.value&&
  (imageInterpolationEnabled.value||imageExtensionEnabled.value||imageColorSpaceEnabled.value)?baseColorTextureScope.value:null)
function imageSamplerQuery(scope){
  return new URLSearchParams({object:scope.object,revision:String(scope.revision)})
}
async function loadImageInterpolation(scope,signal){
  if(scope.id!==imageSamplerScope.value?.id)throw Error('图像插值读取范围已变化')
  return api('/api/image-interpolation?'+imageSamplerQuery(scope),{headers:{'X-Modeler-Token':auth},signal:AbortSignal.any([signal,AbortSignal.timeout(32000)])})
}
async function loadImageExtension(scope,signal){
  if(scope.id!==imageSamplerScope.value?.id)throw Error('图像延展读取范围已变化')
  return api('/api/image-extension?'+imageSamplerQuery(scope),{headers:{'X-Modeler-Token':auth},signal:AbortSignal.any([signal,AbortSignal.timeout(32000)])})
}
async function loadImageColorSpace(scope,signal){
  if(scope.id!==imageSamplerScope.value?.id)throw Error('图像色彩空间读取范围已变化')
  return api('/api/image-color-space?'+imageSamplerQuery(scope),{headers:{'X-Modeler-Token':auth},signal:AbortSignal.any([signal,AbortSignal.timeout(32000)])})
}
async function commitImageSampler(scope,command,before,op,receipt,success){
  const live=imageSamplerScope.value
  if(!live?.canWrite||live.id!==scope.id||!scope.material||!Number.isSafeInteger(scope.index)||vp?.hasGrab())return false
  busy.value=true;err.value='';status.value='正在写入原生图像采样器…'
  try{
    const out=await api('/api/edit',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},
      body:JSON.stringify({op,object:scope.object,revision:scope.revision,data:command})})
    if(imageSamplerScope.value?.id!==scope.id||!receipt(out,scope,command,before)){
      try{await refresh()}catch{}
      err.value='原生图像采样器回执无法确认；请核对存档后重试';status.value='图像采样器需核验'
      return false
    }
    accept(out,false,[...sel.value]);status.value=success
    return true
  }catch(e){
    err.value=e?.message??'原生图像采样器提交未获确认';status.value='图像采样器未确认'
    if(e?.code===409||e?.code===403){try{await refresh()}catch{}}
    return false
  }finally{busy.value=false}
}
async function commitImageInterpolation(scope,command,before){
  return commitImageSampler(scope,command,before,'material_image_interpolation',interpolationReceipt,'原生图像插值已写入')
}
async function commitImageExtension(scope,command,before){
  return commitImageSampler(scope,command,before,'material_image_extension',extensionReceipt,'原生图像延展已写入')
}
async function commitImageColorSpace(scope,command,before){
  return commitImageSampler(scope,command,before,'material_image_color_space',colorSpaceReceipt,'原生图像色彩空间已写入')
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

const desc={bridge_edge_loops_native:'原生桥接循环边',subdivide_mesh:'原生网格细分',subdivide_wire:'细分独立裸边',extrude_vertex_wire:'挤出独立顶点',delete_edge_loop:'删除边循环',collapse_wire:'塌陷独立线链',delete_mesh_object:'删除单个网格对象',delete_mesh_object_preserve_material:'删除对象并保留材质（Fake User）',outset_faces:'外插邻面',spin_wire:'旋绕',solidify_faces:'面实体化',dissolve_degenerate:'退化溶解',delete_loose:'删除松散元素',split_nonplanar_faces:'拆分非平面',planarize_faces:'面平面化',extrude_along_normals:'沿法线挤出',to_sphere:'球形化',bisect_mesh:'平分网格',shrink_fatten:'法向缩放',inset_individual_faces:'内插各个面',extrude_individual_faces:'挤出各个面',vertex_bevel:'顶点倒角',grid_fill:'网格填充',material_slot_create_bind:'在活动空槽新建材质',proportional_move:'比例移动顶点',knife_folded_path:'有限折面切割',knife_path:'多面共面直线切割',knife_segment:'单面切割',material_slot_bind:'绑定已有材质到活动空槽',material_slot_add_empty:'添加空材质槽',material_slot_link_mode:'更改活动材质槽链接',material_slot_move:'重排活动材质槽',material_slot_rename:'重命名活动材质',material_slot_remove:'移除未使用的活动材质槽',material_slot_attach:'追加已有材质',material_slot_color:'修改纯色材质',material_slot_create:'新建纯色材质',material_slot_assign:'分配面材质',material_slot_activate:'设置活动材质槽',edge_bevel_weight:'设置边倒角权重',vertex_group:'编辑顶点组',uv_reset:'重置所选面 UV',uv_pin:'设置 UV 固定点',uv_rename:'重命名 UV 图层',uv_average:'统一活动 UV 岛比例',uv_pack:'打包整个活动 UV 图层',uv_activate:'设置活动编辑 UV 图层',uv_create:'新建 UV 图层',uv_lightmap_pack:'光照贴图打包',uv_follow_active_quads:'沿活动四边面展开',uv_project_from_view:'从视角投影',uv_transform_selected:'编辑选中 UV 角点',uv_unwrap:'展开所选面 UV',uv_smart_project:'智能 UV 投影',uv_native_projection:'原生几何 UV 投影',edge_seam:'设置 UV 接缝',edge_sharp:'设置锐边标记',face_shading:'设置面着色',vertex_crease:'设置顶点折痕',edge_crease:'设置边折痕',smooth_vertices:'平滑顶点',poke_faces:'面中心细分',rotate_edge:'旋转选中边',planar_decimate_modifier:'平面简化修改器',edge_split_modifier:'拆边修改器',weld_modifier:'焊接修改器',cube:'创建立方体',empty:'创建空网格',add:'添加顶点',make:'建边／面',move:'移动',mesh_linear:'网格旋转／缩放',cursor_place:'放置 3D 游标',cursor_to_world_origin:'3D 游标重置到世界原点',cursor_to_grid:'3D 游标原生单位栅格吸附',cursor_to_objects_selected:'3D 游标原生吸附到所选对象',viewport_pose:'保存 Blender 视角',selection_to_cursor:'选区吸附到游标',selection_to_cursor_individual:'所选顶点逐个吸附到游标',selection_to_cursor_keep_offset:'选区原生保留偏移吸附到游标',selection_to_grid:'所选顶点原生逐个吸附到单位栅格',selection_to_active:'所选顶点吸附到活动元素',cursor_to_edit_active:'3D 游标吸附到活动元素',cursor_to_edit_selected:'3D 游标原生吸附到所选网格元素',item_center:'设置选区中心坐标',objects_to_cursor:'物体组吸附到游标',objects_to_active:'选中项吸附到活动项',objects_to_cursor_individual:'选中项逐个吸附到游标',objects_to_cursor_keep_offset:'选中项原生保留偏移吸附到游标',objects_to_grid:'物体原生逐个吸附到单位栅格',delete:'删除',extrude:'挤出',duplicate_elements:'复制网格选区',split_faces:'原地拆分选面',bridge_rims:'桥接边界环',fill_rim:'填充开口为面',triangulate_faces:'三角化选面',join_tri_pair:'三角对转四边面',inset_face:'面内插',bevel_edge:'边倒角',weld_distance:'按距离合并',merge_target:'合并到目标',vertex_slide:'顶点滑移',dissolve_edge:'溶解边',connect_vertex_path:'连接顶点路径',dissolve_vertices:'溶解顶点',limited_dissolve:'有限溶解',symmetrize:'对称化',normals:'重算法线',mirror:'更新镜像',undo:'撤销',redo:'重做',history:'恢复存档',object_transform:'对象变换',object_grab_move:'物体 G 移动',object_grab_rotate:'物体 R 旋转',object_grab_scale:'物体 S 缩放',object_dimensions:'调整对象尺寸',primitive:'添加几何体',adjust_primitive:'调整几何体',boolean:'布尔',boolean_pair_difference:'快速差集修改器',boolean_pair_operation:'快速布尔修改器',boolean_bake:'应用原生布尔至网格',boolean_visibility:'布尔显示开关',mirror_visibility:'镜像显示开关',solidify:'实体化修改器',bevel_modifier:'倒角修改器',mirror_bake:'应用原生镜像至网格',loopcut:'环切',object_hide_selected:'隐藏所选对象',object_reveal_hidden:'显示隐藏对象',object_hide_unselected:'隐藏未选网格',mesh_visibility:'更新网格可见性',separate_islands:'分离所选部件',join_meshes:'合并为活动对象',duplicate_mesh:'独立复制对象',duplicate_linked_mesh:'创建共享网格副本',make_single_user_mesh:'解除选中对象的网格共享',rename_mesh:'重命名对象',apply_mesh_transform:'应用对象变换',origin_to_cursor:'设置原点到 3D 游标',origin_to_geometry:'设置原点到几何体',geometry_to_origin:'移动几何体到原点',origin_to_surface:'设置原点到表面质心',origin_to_volume:'设置原点到体积质心',visibility:'切换对象可见性',render_visibility:'切换对象渲染可见性',modifier_stack_move:'调整修改器栈顺序',mirror_reorder:'移动所选镜像',reorder_pair:'调整镜像与布尔顺序'}
Object.assign(desc,{shape_key_create:'创建原生形态键',shape_key_rename:'重命名原生形态键',shape_key_parameters:'更新原生形态键参数',shape_key_vertices:'更新指定原生形态键顶点'})
async function edit(op,data={},objectName=name.value,knifeSource=null,gHistoryScope=null){
  if(vertexCreaseOpen.value){status.value='请先确认或取消顶点折痕；未写入存档';return false}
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
  try {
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
    vertexCreaseOpen.value||fillHolesOpen.value||sharpnessAngleOpen.value||offsetLoopsOpen.value||unsubdivideOpen.value||edgeCreaseOpen.value||dissolveVerticesOpen.value||symmetrizeOpen.value||limitedDissolveOpen.value||sharpDialog.value||mirrorDialog.value||snapDialog.value||insetDialog.value||cursorDialog.value||weldDialog.value||dissolveDialog.value||dissolveFacesDialog.value||deleteDialog.value||boolPreviewDialog.value||
    vp?.isLassoSelecting?.()||vp?.isCircleSelecting?.()
  } catch(error) {
    if(error instanceof ReferenceError && /before initialization/.test(error.message))return false
    throw error
  }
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
  status.value=(key==='sidebar'?'视口侧栏':'视口工具栏')+(now?'已显示':'已隐藏')+' · 未写入存档'
  return true
}
const objectLocks=computed(()=>mesh.value?.transformLocks||{})
const axisLocked=(channel,i)=>!!objectLocks.value[channel]?.[i]
const objectAxisTitle=(label,channel,i,value)=>label+' '+'XYZ'[i]+'：'+String(value??'')+
  (axisLocked(channel,i)?'（Blender 轴已锁定）':'')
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
      status.value='物体框选只支持实心视图、完整普通可见网格；复杂、缺失或非网格对象暂未接入'
      return false
    }
    objectBoxIntent=Object.freeze({state:state.value,selection:objectSelection.value,names:objectBoxNames.value,
      workspace:workspace.value,camera:camera.value,projection:projection.value,host:host.value,xray:xray.value})
    tool.value='box';status.value='物体框选：左键拖选，Shift 左键或中键拖减，按住 Space 平移选框，Esc 取消';return true
  }
  if(!writable.value||display.value!=='edit')return
  tool.value=tool.value==='box'?'select':'box'
  if(tool.value==='box')status.value='框选：左键拖选，中键或 Ctrl 左键拖减，按住 Space 平移选框，Esc 取消'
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
  status.value='已选择 '+sel.value.length+' '+labels[mode.value]+(xray.value?' · 穿透':'')
  tool.value='select'
}
function cancelBox(){objectBoxIntent=null;tool.value='select';status.value='框选已取消'}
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
  status.value='持续框选：左键点击普通选择，拖框按顶栏模式，Shift 加选，Ctrl 减选；松开后保留工具 · 未写入存档'
  host.value?.querySelector('canvas')?.focus({preventScroll:true})
}
function activateSelectionTool(){selectBoxTool.value=false;selectCircleTool.value=false;selectLassoTool.value=false;if(tool.value==='box')cancelBox();else tool.value='select'}
watch(tool,value=>{if(value!=='select'&&value!=='box')selectBoxTool.value=false},{flush:'sync'})
watch([display,workspace],()=>{selectBoxTool.value=false},{flush:'sync'})
function beginPersistentBox(){
  if(!selectBoxTool.value||tool.value!=='select'||!canSelectBoxTool.value)return false
  boxTool()
  if(tool.value!=='box')return false
  status.value='持续框选：左键拖框，Shift 加选，Ctrl 减选；按住 Space 平移选框 · 未写入存档'
  return true
}
function finishPersistentBoxClick(scope){
  if(!selectBoxTool.value||tool.value!=='box'||!canSelectBoxTool.value||
     (display.value==='object'&&scope!==objectBoxScope())){cancelBox();return false}
  objectBoxIntent=null;tool.value='select'
  status.value='持续框选：点击选择或拖框 · 未写入存档'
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
const lastEditBoxAdd=computed(()=>state.value?.lastAdd?.geometryMode==='edit'&&(state.value.lastAdd.f9Disabled===true||state.value.lastAdd.kind==='cube'&&state.value.lastAdd.params?.width!==undefined))
function configureLastAdd(){
  if(numericTransform.value||!state.value?.lastAdd||busy.value)return
  if(lastEditBoxAdd.value){status.value='此编辑拖放暂不支持 F9 重算；可撤销后重新放置';return}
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
function runTransformToolGroup(id){
  if(id==='move'){tool.value='move';return}
  if(id==='rotate'){tool.value='rotate';return}
  activateObjectScaleTool()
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
    vp?.setMesh(state.value.mesh,false,state.value.context||[])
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
function gltfExportLive(){
  return {enabled:online.value&&state.value?.gltfExportEnabled===true&&!busy.value&&!previewing.value&&pendingFrame.value===null,
    revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value,objects:objectSelection.value.selected}
}
const gltfExportMenuAvailable=computed(()=>!gltfExportState.value.open&&!!captureGltfExportScope(gltfExportLive()))
const gltfExportController=createGltfExportController({
  getLive:gltfExportLive,
  request:(data,{signal})=>fetch('/api/export-gltf',{method:'POST',cache:'no-store',signal,
    headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(data)}),
  download:result=>{downloadGltfExport(result);status.value='已请求下载 '+result.filename+' · 未修改项目'},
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
  download:result=>{downloadMeshFormatExport(result);status.value='已请求下载 '+result.filename+' · 未修改项目'},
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
  namedBlendDraft.value=history?'历史存档':'model-r'+state.value.revision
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
  status.value='已请求下载 '+namedBlendSafe.value+' · 未修改项目'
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
const primitiveHeightName=computed(()=>(primitiveHeightDraft.value?.scope??cubePlacementIntent.value)?.independentCylinder?'圆柱体':'长方体')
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
const primitivePlacementLabels={cube:'立方体',uv_sphere:'UV 球体',cylinder:'圆柱体',cone:'圆锥体',ico_sphere:'棱角球'}
const activePrimitivePlacement=computed(()=>Object.keys(primitivePlacementTools).find(k=>primitivePlacementTools[k]===tool.value)??null)
const cardinalObjectBoxPlacement={
  front:{label:'前视',plane:'XZ',axis:1,sign:-1,marker:'FRONT_ORTHO_OBJECT_BOX',rotation:[90,-90,0],worldKeys:['depth','height','width']},
  side:{label:'右视',plane:'YZ',axis:0,sign:1,marker:'RIGHT_ORTHO_OBJECT_BOX',rotation:[90,0,90],worldKeys:['height','width','depth']},
  back:{label:'后视',plane:'XZ',axis:1,sign:1,marker:'BACK_ORTHO_OBJECT_BOX',rotation:[-90,-90,0],worldKeys:['depth','height','width']},
  left:{label:'左视',plane:'YZ',axis:0,sign:-1,marker:'LEFT_ORTHO_OBJECT_BOX',rotation:[-90,0,90],worldKeys:['height','width','depth']},
  bottom:{label:'底视',plane:'XY',axis:2,sign:-1,marker:'BOTTOM_ORTHO_OBJECT_BOX',rotation:[180,0,0],worldKeys:['width','depth','height']}
}
const oppositePlacementView={front:'back',back:'front',side:'left',left:'side',bottom:'top',top:'bottom'}
function awayPlacementRotation(view,towards){
  return view==='bottom'?[0,0,0]:towards[oppositePlacementView[view]].rotation
}
const cardinalEditBoxPlacement={
  top:{label:'顶视',plane:'XY',axis:2,sign:1,marker:'TOP_ORTHO_EDIT_BOX',rotation:[0,0,0],worldKeys:['width','depth','height']},
  front:{...cardinalObjectBoxPlacement.front,marker:'FRONT_ORTHO_EDIT_BOX'},
  side:{...cardinalObjectBoxPlacement.side,marker:'RIGHT_ORTHO_EDIT_BOX'},
  back:{...cardinalObjectBoxPlacement.back,marker:'BACK_ORTHO_EDIT_BOX'},
  left:{...cardinalObjectBoxPlacement.left,marker:'LEFT_ORTHO_EDIT_BOX'},
  bottom:{...cardinalObjectBoxPlacement.bottom,marker:'BOTTOM_ORTHO_EDIT_BOX'}
}
const cardinalObjectSpherePlacement={
  front:{label:'前视',plane:'XZ',axis:1,sign:-1,marker:'FRONT_ORTHO_OBJECT_UV_SPHERE',rotation:[90,-90,0]},
  side:{label:'右视',plane:'YZ',axis:0,sign:1,marker:'RIGHT_ORTHO_OBJECT_UV_SPHERE',rotation:[90,0,90]},
  back:{label:'后视',plane:'XZ',axis:1,sign:1,marker:'BACK_ORTHO_OBJECT_UV_SPHERE',rotation:[-90,-90,0]},
  left:{label:'左视',plane:'YZ',axis:0,sign:-1,marker:'LEFT_ORTHO_OBJECT_UV_SPHERE',rotation:[-90,0,90]},
  bottom:{label:'底视',plane:'XY',axis:2,sign:-1,marker:'BOTTOM_ORTHO_OBJECT_UV_SPHERE',rotation:[180,0,0]}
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
  top:{label:'顶视',plane:'XY',axis:2,sign:1,marker:'TOP_ORTHO_EDIT_CYLINDER_DEPTH',rotation:[0,0,0]},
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
  top:{label:'顶视',plane:'XY',axis:2,sign:1,marker:'TOP_ORTHO_EDIT_CONE_DEPTH',rotation:[0,0,0]},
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
  if(!writable.value||!mesh.value||mesh.value.objectGrabBlock!==null)return mesh.value?.objectGrabBlock||'请选择普通、可写、单个本地独占网格'
  const cardinal=Object.hasOwn(cardinalEditCubePlacement,camera.value)
  if((camera.value!=='top'&&!cardinal)||projection.value!=='ortho'||shading.value!=='SOLID')return '按 Num7 进入顶视正交实心视图，或其它标准正交视角使用平移或旋转＋正均匀缩放对象的固定立方体'
  if(!editPrimitivePlacementKinds.value.length)return cardinal?'非顶正交编辑拖放仅支持平移或旋转＋正均匀缩放，不支持非均匀、负缩放或剪切':'编辑拖放不支持非均匀缩放、负缩放或剪切；五种基础几何体可用旋转与正均匀缩放'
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
function cancelCubePlacement(message='几何体放置已取消'){
  if(!cubePlacementIntent.value)return
  cubePlacementIntent.value=null;primitiveHeightDraft.value=null;vp?.clearCubePlacement()
  if(activePrimitivePlacement.value)tool.value='select'
  status.value=message+' · 未写入存档'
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
  status.value=editConeDepth?'标准'+editConeDepth.label+'正交编辑圆锥体：游标 '+'XYZ'[editConeDepth.axis]+' 平面拖圆形底，释放锁定，向屏幕右上定顶尖朝 '+(editConeDepth.sign>0?'+':'−')+'XYZ'[editConeDepth.axis]+' 深度；再次按左键原生追加并选择新元素，Esc取消 · 未写入存档':editCylinderDepth?'标准'+editCylinderDepth.label+'正交编辑圆柱体：游标 '+'XYZ'[editCylinderDepth.axis]+' 平面拖圆形底，释放锁定，向屏幕右上定朝 '+(editCylinderDepth.sign>0?'+':'−')+'XYZ'[editCylinderDepth.axis]+' 深度；再次按左键原生追加并选择新元素，Esc取消 · 未写入存档':editBoxCardinal?'标准'+editBoxCardinal.label+'正交编辑长方体：游标 '+'XYZ'[editBoxCardinal.axis]+' 平面拖独立 '+editBoxCardinal.plane+' 矩形，释放锁定，向屏幕右上定朝 '+(editBoxCardinal.sign>0?'+':'−')+'XYZ'[editBoxCardinal.axis]+' 深度；再次按左键原生追加并选择新元素，Esc取消 · 未写入存档':coneCardinal&&cubePlacementIntent.value.mouseDepth?'标准'+coneCardinal.label+'正交圆锥体：在游标 '+'XYZ'[coneCardinal.axis]+' 平面拖圆形底，释放锁定，再向屏幕右上移动鼠标定顶尖朝 '+(coneCardinal.sign>0?'+':'−')+'XYZ'[coneCardinal.axis]+' 深度；再次按左键原生创建，Esc取消 · 未写入存档':cylinderCardinal&&cubePlacementIntent.value.mouseDepth?'标准'+cylinderCardinal.label+'正交圆柱体：在游标 '+'XYZ'[cylinderCardinal.axis]+' 平面拖圆形底，释放锁定，再向屏幕右上移动鼠标定 '+(cylinderCardinal.sign>0?'+':'−')+'XYZ'[cylinderCardinal.axis]+' 深度；再次按左键原生创建，Esc取消 · 未写入存档':boxCardinal?'标准'+boxCardinal.label+'正交长方体：在游标 '+'XYZ'[boxCardinal.axis]+' 平面拖独立 '+boxCardinal.plane+' 矩形，释放锁定，再向屏幕右上移动鼠标定 '+(boxCardinal.sign>0?'+':'−')+'XYZ'[boxCardinal.axis]+' 深度；再次按左键原生创建，Esc取消 · 未写入存档':editConeCardinal?'标准'+editConeCardinal.label+'正交编辑网格圆锥体：游标 '+'XYZ'[editConeCardinal.axis]+' 平面拖 '+editConeCardinal.plane+' 圆形底，顶尖朝 '+(editConeCardinal.sign>0?'+':'−')+'XYZ'[editConeCardinal.axis]+' 延伸底直径；顶半径0、32边、NGON，松开原生追加并选择新元素，Esc取消 · 未写入存档':editCylinderCardinal?'标准'+editCylinderCardinal.label+'正交编辑网格圆柱体：游标 '+'XYZ'[editCylinderCardinal.axis]+' 平面拖 '+editCylinderCardinal.plane+' 圆形底，朝 '+(editCylinderCardinal.sign>0?'+':'−')+'XYZ'[editCylinderCardinal.axis]+' 延伸直径；32边、NGON，松开原生追加并选择新元素，Esc取消 · 未写入存档':editIcoCardinal?'标准'+editIcoCardinal.label+'正交编辑网格棱角球：游标 '+'XYZ'[editIcoCardinal.axis]+' 平面拖 '+editIcoCardinal.plane+' 名义圆形，朝 '+(editIcoCardinal.sign>0?'+':'−')+'XYZ'[editIcoCardinal.axis]+' 偏移半径；细分2，非实际多边形轮廓，松开原生追加并选择新元素，Esc取消 · 未写入存档':editSphereCardinal?'标准'+editSphereCardinal.label+'正交编辑网格 UV 球体：游标 '+'XYZ'[editSphereCardinal.axis]+' 平面拖 '+editSphereCardinal.plane+' 圆形，朝 '+(editSphereCardinal.sign>0?'+':'−')+'XYZ'[editSphereCardinal.axis]+' 偏移半径，固定32×16；松开原生追加并选择新元素，Esc取消 · 未写入存档':editCardinal?'标准'+editCardinal.label+'正交编辑网格固定立方体：游标 '+'XYZ'[editCardinal.axis]+' 平面拖 '+editCardinal.plane+' 方形，朝 '+(editCardinal.sign>0?'+':'−')+'XYZ'[editCardinal.axis]+' 延伸同长度；松开原生追加并选择新元素，Esc取消 · 未写入存档':icoCardinal?'标准'+icoCardinal.label+'正交棱角球：游标 '+'XYZ'[icoCardinal.axis]+' 平面拖 '+icoCardinal.plane+' 名义圆形，朝 '+(icoCardinal.sign>0?'+':'−')+'XYZ'[icoCardinal.axis]+' 偏移半径；细分2，非实际多边形轮廓，松开原生创建，Esc取消 · 未写入存档':coneCardinal?'标准'+coneCardinal.label+'正交固定圆锥体：游标 '+'XYZ'[coneCardinal.axis]+' 平面拖 '+coneCardinal.plane+' 圆形底，顶尖朝 '+(coneCardinal.sign>0?'+':'−')+'XYZ'[coneCardinal.axis]+' 延伸底直径；顶半径0、32边、NGON，松开原生创建，Esc取消 · 未写入存档':cylinderCardinal?'标准'+cylinderCardinal.label+'正交固定圆柱体：游标 '+'XYZ'[cylinderCardinal.axis]+' 平面拖 '+cylinderCardinal.plane+' 圆形底，朝 '+(cylinderCardinal.sign>0?'+':'−')+'XYZ'[cylinderCardinal.axis]+' 延伸直径长度；32边、NGON、松开原生创建，Esc取消 · 未写入存档':sphereCardinal?'标准'+sphereCardinal.label+'正交 UV 球体：游标 '+cardinalAxis+' 平面拖 '+sphereCardinal.plane+' 圆形，朝 '+(sphereCardinal.sign>0?'+':'−')+cardinalAxis+' 偏移半径，固定32×16；松开原生创建，Esc取消 · 未写入存档':bottomFixed?'标准底视正交固定立方体：游标 Z 平面拖 XY 方形，朝视图（−Z）延伸同长度；松开原生创建，Esc取消 · 未写入存档':leftFixed?'标准左视正交固定立方体：游标 X 平面拖 YZ 方形，朝视图（−X）延伸同长度；松开原生创建，Esc取消 · 未写入存档':backFixed?'标准后视正交固定立方体：游标 Y 平面拖 XZ 方形，朝视图（+Y）延伸同长度；松开原生创建，Esc取消 · 未写入存档':rightFixed?'标准右视正交固定立方体：游标 X 平面拖 YZ 方形，朝视图（+X）延伸同长度；松开原生创建，Esc取消 · 未写入存档':frontFixed?'标准前视正交固定立方体：游标 Y 平面拖 XZ 方形，朝视图（−Y）延伸同长度；松开原生创建，Esc取消 · 未写入存档':display.value==='edit'?'编辑网格固定'+primitivePlacementLabels[kind]+'：顶视正交游标 Z 平面拖动，松开原生追加到当前网格并选择新元素，Esc取消 · 未写入存档':cubePlacementIntent.value.mouseDepth?'顶视正交'+(kind==='cube'?'长方体':primitivePlacementLabels[kind])+'：拖底面，释放锁定，'+(kind==='cone'?'向屏幕右上定 +Z／左下定 −Z 顶尖':'向屏幕右上定 +Z／左下定 −Z 深度')+'，再次按左键确认；Esc取消 · 未写入存档':cubePlacementIntent.value.rectangle?'顶视正交长方体：拖出独立宽度 X 与深度 Y，松开后输入高度 Z 并确认 · 未写入存档':cubePlacementIntent.value.independentCylinder?'顶视正交圆柱体：拖出圆形底面半径，松开后输入独立高度 Z 并确认 · 未写入存档':'顶视正交固定比例'+primitivePlacementLabels[kind]+(kind==='cylinder'?'（高=直径）':kind==='cone'?'（高=底直径，顶半径0）':kind==='ico_sphere'?'（细分2，名义直径引导）':'')+'：在游标 Z 平面拖动对角，松开原生创建，Esc取消 · 未写入存档'
  host.value?.querySelector('canvas')?.focus({preventScroll:true})
}
function cubePlacementPreview(spec){
  const scope=cubePlacementScope()
  if(!scope)return
  const circularCardinal=scope.mouseDepth?(scope.kind==='cylinder'?(scope.display==='edit'?cardinalEditCylinderDepthPlacement:cardinalObjectCylinderPlacement)[scope.view]:scope.kind==='cone'?(scope.display==='edit'?cardinalEditConeDepthPlacement:cardinalObjectConePlacement)[scope.view]:null):null
  if(circularCardinal){
    const direction=(circularCardinal.sign*(spec?.height<0?-1:1)>0?'+':'−')+'XYZ'[circularCardinal.axis]
    const farDirection=(circularCardinal.sign>0?'−':'+')+'XYZ'[circularCardinal.axis]
    const centeredRound=scope.display==='object'&&(scope.kind==='cylinder'||scope.kind==='cone')
    status.value=spec?.stage==='depth'?(spec.height===null?'圆形底面已锁定 · 向屏幕右上定 '+direction+(scope.display==='object'||scope.display==='edit'?'／左下定 '+farDirection:'')+' 深度'+(centeredRound?' · Alt临时居中':'')+' · Esc取消 · 未写入存档':'斜投影定深 '+direction+' '+Math.abs(spec.height).toFixed(4)+(spec.centered?' · 居中定深（总高）':'')+' · 再次按左键原生创建，Esc取消 · 未写入存档'):(spec?primitivePlacementLabels[scope.kind]+'底面半径 '+spec.radius.toFixed(4)+(spec.baseCentered?' · 起点居中':'')+' · 松开锁定，鼠标定深 · 未写入存档':'拖出有效圆形底面 · 未写入存档')
    return
  }
  const boxCardinal=scope.kind==='cube'&&scope.mouseDepth?(scope.display==='edit'?cardinalEditBoxPlacement:cardinalObjectBoxPlacement)[scope.view]:null
  if(boxCardinal){
    const direction=(boxCardinal.sign*(spec?.height<0?-1:1)>0?'+':'−')+'XYZ'[boxCardinal.axis]
    const farDirection=(boxCardinal.sign>0?'−':'+')+'XYZ'[boxCardinal.axis]
    status.value=spec?.stage==='depth'?(spec.height===null?'底面已锁定 · 向屏幕右上定 '+direction+(scope.display==='object'||scope.display==='edit'?'／左下定 '+farDirection:'')+' 深度'+(scope.display==='object'||scope.display==='edit'?' · Alt居中／Shift定比（可组合）':'')+' · Esc取消 · 未写入存档':'斜投影定深 '+direction+' '+Math.abs(spec.height).toFixed(4)+(spec.centered?(spec.fixedAspect?' · 居中固定比例深度':' · 居中定深（总高）'):spec.fixedAspect?' · 固定比例深度':'')+' · 再次按左键原生创建，Esc取消 · 未写入存档'):(spec?'长方体底面 '+[0,1,2].filter(i=>i!==boxCardinal.axis).map(i=>'XYZ'[i]+' '+spec[boxCardinal.worldKeys[i]].toFixed(4)).join(' × ')+(spec.baseCentered?(spec.baseFixed?' · 起点居中正方形':' · 起点居中'):spec.baseFixed?' · 固定正方形底面':'')+' · 松开锁定，鼠标定深 · 未写入存档':'拖出有效矩形底面 · 未写入存档')
    return
  }
  if(scope.mouseDepth&&(scope.rectangle||scope.kind==='cylinder'||scope.kind==='cone')&&scope.display==='object'&&scope.view==='top'&&spec?.stage==='depth'){
    status.value=spec.height===null?'底面已锁定 · 向屏幕右上定 +Z／左下定 −Z 深度'+(scope.kind==='cube'?' · Alt临时居中／Shift固定比例（可组合）':(scope.kind==='cylinder'||scope.kind==='cone')?' · Alt临时居中':'')+'，Esc取消 · 未写入存档':
      '斜投影定深 '+(spec.height<0?'−Z ':'+Z ')+Math.abs(spec.height).toFixed(4)+(spec.centered?(spec.fixedAspect?' · 居中固定比例深度':' · 居中定深（总高）'):spec.fixedAspect?' · 固定比例深度':'')+' · 再次按左键原生创建，Esc取消 · 未写入存档'
    return
  }
  if(scope.mouseDepth&&spec?.stage==='depth'){
    status.value=spec.height===null?(scope.rectangle?'长方体':primitivePlacementLabels[scope.kind])+'底面已锁定 · 向屏幕右上移动鼠标定正 Z 高 · Esc取消 · 未写入存档':
      '斜投影定高 Z '+spec.height.toFixed(4)+' · 再次按左键原生创建，Esc取消 · 未写入存档'
    return
  }
  if(scope.mouseDepth){
    status.value=scope.rectangle?(spec?'长方体底面 X '+spec.width.toFixed(4)+' × Y '+spec.depth.toFixed(4)+(spec.baseCentered?(spec.baseFixed?' · 起点居中正方形':' · 起点居中'):spec.baseFixed?' · 固定正方形底面':'')+' · 松开锁定，鼠标定高 · 未写入存档':'拖出有效矩形底面 · 未写入存档'):(spec?primitivePlacementLabels[scope.kind]+'底面半径 '+spec.radius.toFixed(4)+(spec.baseCentered?' · 起点居中':'')+' · 松开锁定，鼠标定高 · 未写入存档':'拖出有效圆形底面 · 未写入存档')
    return
  }
  if(scope.independentCylinder){
    status.value=spec?'圆柱体底面半径 '+spec.radius.toFixed(4)+' · 直径 '+(spec.radius*2).toFixed(4)+' · 松开后输入独立高度 Z · 未写入存档':'拖出有效圆形底面 · 未写入存档'
    return
  }
  if(scope.rectangle){
    status.value=spec?'长方体底面 X '+spec.width.toFixed(4)+' × Y '+spec.depth.toFixed(4)+' · 松开后输入高度 Z · 未写入存档':'拖出有效矩形底面 · 未写入存档'
    return
  }
  const sphere=scope.kind==='uv_sphere',ico=scope.kind==='ico_sphere',cylinder=scope.kind==='cylinder',cone=scope.kind==='cone'
  status.value=spec?(sphere?'UV 球体半径 '+spec.radius.toFixed(4):ico?'棱角球名义半径 '+spec.radius.toFixed(4)+' · 高 '+(spec.radius*2).toFixed(4)+'（直径） · 细分 2':cylinder?'圆柱体半径 '+spec.radius.toFixed(4)+' · 高 '+spec.depth.toFixed(4)+'（直径）':cone?'圆锥体底半径 '+spec.radius.toFixed(4)+' · 高 '+spec.depth.toFixed(4)+'（底直径） · 顶半径 0':'立方体边长 '+spec.size.toFixed(4))+
    ' · 中心 '+spec.at.map(v=>v.toFixed(3)).join(' / ')+' · 松开原生创建 · 未写入存档':
    '拖出有效'+(sphere||ico||cylinder||cone?'圆形':'方形')+'范围 · 未写入存档'
}
function cancelPrimitiveHeight(){cancelCubePlacement(primitiveHeightName.value+'放置已取消')}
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
    if(!valid){cancelCubePlacement(editConeDepth.label+'正交编辑圆锥体放置已失效');return}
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
    if(!valid){cancelCubePlacement('正交编辑网格圆锥体放置已失效');return}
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
    if(!valid){cancelCubePlacement(editCylinderDepth.label+'正交编辑圆柱体放置已失效');return}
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
    if(!valid){cancelCubePlacement('正交编辑网格圆柱体放置已失效');return}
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
    if(!valid){cancelCubePlacement('正交编辑网格棱角球放置已失效');return}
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
    if(!valid){cancelCubePlacement('正交编辑网格 UV 球体放置已失效');return}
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
    if(!valid){cancelCubePlacement(editBoxCardinal.label+'正交编辑长方体放置已失效');return}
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
    if(!valid){cancelCubePlacement('正交编辑网格立方体放置已失效');return}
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
    if(!valid){cancelCubePlacement('正交棱角球放置已失效');return}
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
    if(!valid){cancelCubePlacement('正交圆锥体放置已失效');return}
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
    if(!valid){cancelCubePlacement('正交圆柱体放置已失效');return}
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
    if(!valid){cancelCubePlacement('正交 UV 球体放置已失效');return}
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
    if(!valid){cancelCubePlacement(boxCardinal.label+'正交长方体放置已失效');return}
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
    if(!valid){cancelCubePlacement('底视正交立方体放置已失效');return}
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
    if(!valid){cancelCubePlacement('左视正交立方体放置已失效');return}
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
    if(!valid){cancelCubePlacement('后视正交立方体放置已失效');return}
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
    if(!valid){cancelCubePlacement('右视正交立方体放置已失效');return}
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
    if(!valid){cancelCubePlacement('前视正交立方体放置已失效');return}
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
    if(!valid){cancelCubePlacement('编辑网格几何体放置已失效');return}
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
    if(!valid){cancelCubePlacement('几何体定高已失效');return}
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
    status.value='请输入'+primitiveHeightName.value+'高度 Z 并确认 · 未写入存档'
    return
  }
  const sphere=scope?.kind==='uv_sphere',ico=scope?.kind==='ico_sphere',cylinder=scope?.kind==='cylinder',cone=scope?.kind==='cone',round=sphere||ico||cylinder||cone,amount=round?spec?.radius:spec?.size
  if(scope!==cubePlacementScope()||!Object.hasOwn(primitivePlacementTools,scope?.kind)||!Number.isFinite(amount)||amount<.0001||amount>1000||
      (cylinder||cone)&&(spec.depth!==amount*2||spec.depth>1000)||
      !Array.isArray(spec.at)||spec.at.length!==3||!spec.at.every(n=>Number.isFinite(n)&&Math.abs(n)<=10000)||
      spec.at[2]!==Math.fround(scope.baseZ+(round?amount:amount/2))||modePieModalPresent()){
    cancelCubePlacement('几何体放置范围已失效');return
  }
  const params=sphere?{radius:amount,segments:32,ring_count:16,uv:true}:
    ico?{radius:amount,subdivisions:2,uv:true}:
    cylinder?{radius:amount,depth:spec.depth,vertices:32,end_fill_type:'NGON',uv:true}:
    cone?{radius1:amount,radius2:0,depth:spec.depth,vertices:32,end_fill_type:'NGON',uv:true}:{size:amount,uv:true}
  cubePlacementIntent.value=null;tool.value='select'
  void edit('primitive',{kind:scope.kind,geometryMode:'object',selectMode:mode.value,params,at:spec.at,rotation:[0,0,0]})
}
watch([cubePlacementAvailable,camera,state,workspace,objectSelection,host,cursorWorld,tool,display,mode,sel],()=>{
  if(cubePlacementIntent.value&&!cubePlacementScope())cancelCubePlacement('放置视图或对象已变化')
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
  if(state.value.revision!==cursorDraftRevision){cursorDialog.value=false;status.value='场景已变化，请重新打开游标坐标';return}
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
  if(!eligible.scope){status.value=eligible.reason??'当前无法智能 UV 投影';return false}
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
  if(!eligible.scope){status.value=eligible.reason??'当前无法投影 UV';return false}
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
  if(!eligible.scope){status.value=eligible.reason??'当前无法光照贴图打包';return false}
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
  if(!eligible.scope){status.value=eligible.reason??'当前无法沿活动四边面展开';return false}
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
  if(!eligible.scope){status.value=eligible.reason??'当前无法从视角投影';return false}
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
  status.value='面内插工具：点击选中单个可见凸平面，再拖动黄色环向中心内插；松开确认，Esc取消 · 未写入存档'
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
  status.value='倒角工具：点击小型封闭凸壳的单条三价凸棱；再拖动黄色环向外增加偏移量，滚轮改段数1–4 · 未写入存档'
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
    ? (result.modifiersOmitted?'原网格预览 · 修改器确认后更新 · 未写入':'预览就绪 · 未写入存档')
    : error?.message||'无法预览当前选择'
  // Drag-release may precede the last native preview. Only that exact,
  // still-current thickness is allowed to submit, or Esc retires it.
  if(insetToolRelease){
    const pending=insetToolRelease
    if(pending.scope!==insetDraft.value?.toolScope||pending.thickness!==Number(insetThickness.value)||
       pending.segments!==Number(bevelSegments.value)||!sameInsetToolScope(pending.scope)){cancelInset();return}
    if(insetApproved.value)applyInset()
    else cancelInset((bevelDraft.value?'倒角':'内插')+'未确认：'+insetStage.value+' · 未写入存档')
  }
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
    else if(!sameInsetToolScope(scope)||!validInset.value)cancelInset((bevelDraft.value?'倒角释放偏移量/段数':'内插释放厚度')+'无效，未写入存档')
    else if(insetApproved.value)applyInset()
    else if(insetStage.value==='正在计算预览…'){
      insetToolRelease={scope,thickness:Number(insetThickness.value),segments:Number(bevelSegments.value)}
      status.value=(bevelDraft.value?'等待此偏移量与段数':'等待此厚度')+'的原生预览 · Esc 可以取消 · 未写入存档'
    }else cancelInset((bevelDraft.value?'倒角':'内插')+'未确认：'+insetStage.value+' · 未写入存档')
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
  status.value='面内插手柄 · 向中心拖动，松开确认，Esc取消 · 未写入存档'
  return true
}
function startBevelTool(scope,drag){
  if(!sameInsetToolScope(scope)||!canOpenInset('bevel_edge')||typeof drag!=='function')return false
  insetTrigger=null;insetTyped=null;insetToolRelease=null;bevelWheel=bevelWheelSteps()
  bevelSegments.value='1';insetThickness.value='0'
  insetDraft.value={object:scope.object,revision:scope.revision,ids:scope.ids,op:'bevel_edge',toolScope:scope}
  insetGesture.value=drag
  status.value='单边倒角手柄 · 向外拖动，滚轮改段数，松开确认，Esc取消 · 未写入存档'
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
  return {object:d.object,kind:d.kind}
})
const originQueue=latestQueue(()=>state.value?.revision,({kind,...job})=>api(kind==='volume'?'/api/preview-origin-to-volume':kind==='surface'?'/api/preview-origin-to-surface':kind==='geometry-origin'?'/api/preview-geometry-to-origin':kind==='geometry'?'/api/preview-origin-to-geometry':'/api/preview-origin-to-cursor',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(r,error)=>{
  const current=originParams.value
  if(!current)return
  originResult.value=r?.object===current.object&&(current.kind==='cursor'||(current.kind==='volume'?r.center==='VOLUME'&&Number.isFinite(r.localVolume)&&r.localVolume>0:current.kind==='surface'?r.center==='SURFACE':['BOUNDS','MEDIAN'].includes(r.center)))&&(current.kind!=='geometry-origin'||(Array.isArray(r?.worldShift)&&r.worldShift.length===3&&r.worldShift.every(Number.isFinite)))?r:null
  originStage.value=originResult.value?'预览就绪 · 未写入存档':error?.message||'无法设置当前对象的原点'
})
watch(originParams,params=>{
  originQueue.invalidate();originResult.value=null
  if(!params){if(originDialog.value)originDialog.value=false;return}
  originStage.value='正在读取 Blender 原点…'
  originQueue.submit(params)
},{flush:'sync'})
function canOriginToGeometry(){
  if(!canApplyTransform.value)return false
  const m=mesh.value,rows=state.value?.objects??[],active=name.value,row=rows.find(o=>o.name===active)
  return !!(row?.kind==='MESH'&&canSelectObject(row)&&row.parent===null&&!rows.some(o=>o.parent===active)&&
    m?.name===active&&!m.objectHidden&&Array.isArray(m.count)&&m.count[0]>0&&
    Array.isArray(m.modifiers)&&m.modifiers.length===0&&Array.isArray(m.transformLocks?.position)&&
    m.transformLocks.position.every(v=>v===false)&&Array.isArray(m.rotation)&&m.rotation.every(Number.isFinite)&&
    Array.isArray(m.scale)&&m.scale.length===3&&m.scale.every(v=>Number.isFinite(v)&&v>=1e-5&&v<=10000))
}
function canOriginToSurface(){return canOriginToGeometry()&&mesh.value?.count?.[2]>0}
function canOriginToVolume(){return canOriginToSurface()&&mesh.value.count[0]>=4&&mesh.value.count[0]<=256&&mesh.value.count[2]>=4&&mesh.value.count[2]<=512&&mesh.value.count[0]*mesh.value.count[2]<=65536}
function openOriginToCursor(){return openOrigin('cursor')}
function openOriginToSurface(){return openOrigin('surface')}
function openOriginToVolume(){return openOrigin('volume')}
function openOriginToGeometry(){return openOrigin('geometry')}
function openGeometryToOrigin(){return openOrigin('geometry-origin')}
function openOrigin(kind){
  if(!canApplyTransform.value||(kind!=='cursor'&&!canOriginToGeometry())||(kind==='surface'&&!canOriginToSurface())||(kind==='volume'&&!canOriginToVolume())||originDialog.value||applyTransformDialog.value||duplicateDialog.value||
      renameDialog.value||joinDialog.value||boolPreviewDialog.value||cursorDialog.value||snapDialog.value||
      viewSaveOpen.value||opSearchOpen.value||shadeMenu.value||vp?.hasGrab())return false
  originDraft.value={object:name.value,revision:state.value.revision,kind}
  originDialog.value=true
  return true
}
function commitOriginToCursor(){
  const params=originParams.value
  if(!params||!originResult.value)return
  originDialog.value=false
  return edit(params.kind==='volume'?'origin_to_volume':params.kind==='surface'?'origin_to_surface':params.kind==='geometry-origin'?'geometry_to_origin':params.kind==='geometry'?'origin_to_geometry':'origin_to_cursor',{},params.object)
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
let extrudeTyped=null,extrudeToolRelease=null
// Blender's active tool can be chosen before selecting its target. Activation
// alone never creates a gesture or expands the supported native face scope.
const extrudeToolAvailable=computed(()=>{
  const m=mesh.value
  return !!(writable.value&&!modelLocked.value&&display.value==='edit'&&mode.value==='f'&&!m?.objectHidden&&
    !proportionalOn.value&&!numericTransform.value&&!localTarget.value&&!insetActive.value&&
    ['select','move','rotate','scale','extrude','inset','bevel'].includes(tool.value)&&!vp?.hasGrab()&&
    objectSelection.value.selected.length===1&&objectSelection.value.active===name.value&&m?.faces?.length)
})
const extrudeToolEnabled=computed(()=>{
  const m=mesh.value,face=sel.value.length===1&&m?.faces?.[sel.value[0]]
  return !!(extrudeToolAvailable.value&&Array.isArray(face)&&face.length>=3&&new Set(face).size===face.length&&
    !m.hidden?.f?.includes(sel.value[0])&&face.every(i=>m.vertices[i]&&!m.hidden?.v?.includes(i)))
})
const canExtrude=computed(()=>(canTopologyPreview.value||tool.value==='extrude'&&writable.value&&!modelLocked.value&&!numericTransform.value&&display.value==='edit'&&!vp?.hasGrab())&&['e','f'].includes(mode.value)&&sel.value.length>0)
function extrudeToolScope(){
  if(tool.value!=='extrude'||!extrudeToolEnabled.value||extrudeActive.value)return null
  return {epoch:vertexGroupDocumentEpoch.value,revision:state.value.revision,workspace:workspace.value,
    object:name.value,mesh:mesh.value,mode:'f',ids:[...sel.value]}
}
function sameExtrudeToolScope(scope){
  return !!scope&&extrudeToolEnabled.value&&tool.value==='extrude'&&scope.epoch===vertexGroupDocumentEpoch.value&&
    scope.revision===state.value?.revision&&scope.workspace===workspace.value&&scope.object===name.value&&scope.mesh===mesh.value&&
    scope.ids.length===sel.value.length&&scope.ids.every((id,i)=>id===sel.value[i])
}
function activateExtrudeTool(){
  if(!extrudeToolAvailable.value||extrudeActive.value)return
  tool.value='extrude'
  status.value='挤出工具：点击选中单个可见平面，再拖动黄色＋沿法线；正对法线时请旋转视角或使用 E 数值 · 未写入存档'
}
// Blender's native toolbar group contains five slots. Only Region has
// an actual mouse tool here; the supported normal/individual operators
// are offered as explicit numeric commands using their existing guards.
const extrudeGroupMenuEnabled=computed(()=>writable.value&&display.value==='edit'&&!modelLocked.value&&
  !numericTransform.value&&!extrudeActive.value&&!insetActive.value&&!vp?.hasGrab()&&
  !individualExtrudeOpen.value&&!extrudeNormalsOpen.value&&!individualInsetOpen.value&&!checkerOpen.value&&
  !shrinkFattenOpen.value&&!bisectOpen.value&&!sphereOpen.value&&!splitNonplanarOpen.value&&!deleteLooseOpen.value&&
  !degenerateDissolveOpen.value&&!solidifyFacesOpen.value&&!spinWireOpen.value&&!outsetOpen.value&&
  !gridFillOpen.value&&!vertexBevelOpen.value&&!duplicatePlacement.value&&!duplicateElementsActive.value&&
  !knifeScope.value&&!proportionalSession.value&&!slideVertexActive.value&&pendingFrame.value===null&&
  ['select','move','rotate','scale','extrude','inset','bevel'].includes(tool.value))
const extrudeGroupNormals=computed(()=>extrudeNormalsEligibility(extrudeNormalsLiveState(true)))
const extrudeGroupIndividual=computed(()=>individualExtrudeEligibility(individualExtrudeLiveState(true)))
const extrudeGroupEnabled=computed(()=>({
  region:extrudeGroupMenuEnabled.value&&extrudeToolAvailable.value,
  manifold:false,normals:extrudeGroupMenuEnabled.value&&!!extrudeGroupNormals.value.scope,
  individual:extrudeGroupMenuEnabled.value&&!!extrudeGroupIndividual.value.scope,cursor:false,
}))
const extrudeGroupReasons=computed(()=>({
  region:'单个有效平面的持久鼠标法线手柄；多面、边、顶点使用 E 或菜单',
  manifold:'流形挤出尚未接入',normals:extrudeGroupNormals.value.reason??'原生数值操作，确认才写入',
  individual:extrudeGroupIndividual.value.reason??'原生数值操作，确认才写入',
  cursor:'挤出到游标尚未接入',
}))
function runExtrudeGroup(id){
  if(!extrudeGroupEnabled.value[id]||knifeModalPresent())return
  if(id==='region'){
    activateExtrudeTool()
    host.value?.querySelector('canvas')?.focus({preventScroll:true})
    return
  }
  // Leave idle Region only after a genuinely eligible command was chosen.
  // Both original openers recheck the live scope in normal Select state.
  const previous=tool.value
  if(previous==='extrude')tool.value='select'
  const opened=id==='normals'?openExtrudeNormals():id==='individual'?openIndividualExtrude():false
  if(!opened&&previous==='extrude'&&tool.value==='select')tool.value='extrude'
}
const extrudeMatching=computed(()=>{
  const d=extrudeDraft.value
  return !!d&&canExtrude.value&&(!d.toolScope||sameExtrudeToolScope(d.toolScope))&&name.value===d.object&&mode.value===d.mode&&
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
  // A drag release is a single confirmation intent. Wait for the exact
  // latest native preview if it was still running at mouseup.
  if(extrudeToolRelease){
    const pending=extrudeToolRelease
    if(pending.scope!==extrudeDraft.value?.toolScope||pending.distance!==Number(extrudeDistance.value)||
        !sameExtrudeToolScope(pending.scope)){cancelExtrude();return}
    if(extrudeResult.value)applyExtrude()
    else {const message=extrudeStage.value;closeExtrude();status.value='挤出未确认：'+message+' · 未写入存档'}
  }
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
function canOpenExtrude(){
  return !(wirePreviewOwner.value||!canExtrude.value||extrudeActive.value||individualExtrudeOpen.value||individualInsetOpen.value||checkerOpen.value||shrinkFattenOpen.value||bisectOpen.value||sphereOpen.value||extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value||insetActive.value||cursorDialog.value||snapDialog.value||
     weldDialog.value||deleteDialog.value||dissolveDialog.value||dissolveFacesDialog.value||separateDialog.value||slideVertexOpen.value)
}
function openExtrude(preferPointer=false){
  if(!canOpenExtrude())return false
  extrudeDraft.value={object:name.value,mode:mode.value,ids:[...sel.value],revision:state.value.revision}
  extrudeDirection.value=mode.value==='f'?'NORMAL':'Z'
  extrudeTyped=null
  const drag=preferPointer===true&&mode.value==='f'?vp?.extrusionBasis():null
  extrudeDistance.value=drag?0:.5
  if(drag)extrudeGesture.value=drag
  else extrudeDialog.value=true
  return true
}
function startExtrudeTool(scope,drag){
  if(!sameExtrudeToolScope(scope)||!canOpenExtrude()||typeof drag!=='function')return false
  extrudeDraft.value={object:scope.object,mode:'f',ids:scope.ids,revision:scope.revision,toolScope:scope}
  extrudeDirection.value='NORMAL';extrudeTyped=null;extrudeToolRelease=null;extrudeDistance.value=0
  extrudeGesture.value=drag
  status.value='沿面法线挤出手柄 · 松开确认，Esc取消 · 未写入存档'
  return true
}
function closeExtrude(){
  if(extrudeDraft.value?.toolScope)vp?.releaseEditLinearPointer()
  extrudeToolRelease=null
  extrudeGesture.value=null;extrudeDialog.value=false;extrudeTyped=null
}
function cancelExtrude(){
  closeExtrude()
  status.value='挤出已取消，未写入存档'
}
function extrudePointerEvent(action,point,precision=false){
  if(!extrudeGesture.value)return false
  if(action==='cancel'){cancelExtrude();return true}
  if(extrudeToolRelease)return true
  if(point&&extrudeTyped===null){
    const distance=extrudeGesture.value(point,precision)
    extrudeDistance.value=distance===null?NaN:Math.round(distance*10000)/10000
  }
  if(action==='confirm'){
    const scope=extrudeDraft.value?.toolScope
    if(!scope)applyExtrude()
    else{
      const distance=Number(extrudeDistance.value)
      if(!sameExtrudeToolScope(scope)||!Number.isFinite(distance)||Math.abs(distance)<1e-6||Math.abs(distance)>1000){
        cancelExtrude();return true
      }
      if(extrudeResult.value)applyExtrude()
      else if(extrudeStage.value==='正在预览挤出后的拓扑…'){
        extrudeToolRelease={scope,distance}
        status.value='等待此距离的原生预览 · Esc 可以取消 · 未写入存档'
      }else{const message=extrudeStage.value;closeExtrude();status.value='挤出未确认：'+message+' · 未写入存档'}
    }
  }
  return true
}
function extrudeKey(e){
  if(e.code==='Escape'){cancelExtrude();return}
  if(extrudeToolRelease)return
  if(e.code==='Enter'||e.code==='NumpadEnter'){
    if(!e.repeat){
      if(extrudeDraft.value?.toolScope){vp?.releaseEditLinearPointer();extrudePointerEvent('confirm',null)}
      else applyExtrude()
    }
    return
  }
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
     deleteDialog.value||dissolveDialog.value||dissolveFacesDialog.value||weldDialog.value)return false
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
// MESH82: original-cage POINT/FLOAT attribute, one absolute confirmed write.
const vertexCrease=useVertexCrease(()=>({
  enabled:state.value?.vertexCreaseEnabled===true&&writable.value&&!modelLocked.value&&!numericTransform.value&&
    display.value==='edit'&&tool.value==='select'&&!vp?.hasGrab()&&!localTarget.value&&
    pendingFrame.value===null&&!vp?.isQuadView?.(),
  display:display.value,mode:mode.value,mesh:mesh.value,object:name.value,ids:sel.value,
  revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value
}),(op,data,object)=>{
  if(modePieModalPresent(false,'vertex-crease',true)||vp?.hasGrab()||vp?.isQuadView?.())return false
  return edit(op,data,object)
})
watch(()=>vertexCrease.isOpen,open=>{vertexCreaseOpen.value=open},{flush:'sync'})
const canVertexCrease=computed(()=>vertexCrease.available)
function openVertexCrease(){
  if(vertexCreaseOpen.value||modePieModalPresent(false,'vertex-crease',true)||vp?.hasGrab()||vp?.isQuadView?.())return false
  return vertexCrease.open()
}
const edgeCreaseOpen=ref(false),edgeCreaseValue=ref(1),edgeCreaseDraft=shallowRef(null)
const canEdgeCrease=computed(()=>canTopologyPreview.value&&mode.value==='e'&&sel.value.length>0&&sel.value.length<=2000)
const edgeCreaseF9Live=()=>({enabled:canEdgeCrease.value,display:display.value,mode:mode.value,object:name.value,
  ids:sel.value,revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value,last:state.value?.lastEdgeBevelWeight?null:state.value?.lastEdgeCrease})
const edgeBevelWeightF9Live=()=>({...edgeCreaseF9Live(),last:state.value?.lastEdgeCrease?null:state.value?.lastEdgeBevelWeight})
const canAdjustLastEdgeBevelWeight=computed(()=>!!edgeBevelWeightF9Scope(edgeBevelWeightF9Live()))
const canAdjustLastEdgeCrease=computed(()=>!!edgeCreaseF9Scope(edgeCreaseF9Live()))
const edgeCreaseF9Dialog=computed(()=>['adjust_edge_crease','adjust_edge_bevel_weight'].includes(edgeCreaseDraft.value?.op))
const edgeCreaseValid=computed(()=>typeof edgeCreaseValue.value==='number'&&Number.isFinite(edgeCreaseValue.value)&&edgeCreaseValue.value>=0&&edgeCreaseValue.value<=1&&
  (!edgeCreaseF9Dialog.value||Math.fround(edgeCreaseValue.value)!==Math.fround(edgeCreaseDraft.value?.f9Scope?.value)))
const edgeCreaseMatching=computed(()=>{
  const d=edgeCreaseDraft.value
  return !!d&&canEdgeCrease.value&&d.revision===state.value?.revision&&d.object===name.value&&
    d.ids.length===sel.value.length&&d.ids.every((i,n)=>i===sel.value[n])&&
    (!edgeCreaseF9Dialog.value||(d.op==='adjust_edge_bevel_weight'?sameEdgeBevelWeightF9Scope(d.f9Scope,edgeBevelWeightF9Scope(edgeBevelWeightF9Live())):sameEdgeCreaseF9Scope(d.f9Scope,edgeCreaseF9Scope(edgeCreaseF9Live()))))
})
const bevelWeightDialog=computed(()=>['edge_bevel_weight','adjust_edge_bevel_weight'].includes(edgeCreaseDraft.value?.op))
function openLastEdgeCrease(){
  const scope=edgeCreaseF9Scope(edgeCreaseF9Live())
  if(!scope||edgeCreaseOpen.value||modePieModalPresent(false,'edge-crease-f9',true)||vp?.hasGrab()){
    status.value='F9 仅支持当前最后一次边折痕及原始边选区。';return false
  }
  edgeCreaseDraft.value={object:scope.object,revision:scope.revision,ids:[...scope.ids],op:'adjust_edge_crease',f9Scope:scope}
  edgeCreaseValue.value=scope.value;edgeCreaseOpen.value=true;return true
}
function openLastEdgeBevelWeight(){
  const scope=edgeBevelWeightF9Scope(edgeBevelWeightF9Live())
  if(!scope||edgeCreaseOpen.value||modePieModalPresent(false,'edge-crease-f9',true)||vp?.hasGrab()){
    status.value='F9 仅支持当前最后一次边倒角权重及原始边选区。';return false
  }
  edgeCreaseDraft.value={object:scope.object,revision:scope.revision,ids:[...scope.ids],op:'adjust_edge_bevel_weight',f9Scope:scope}
  edgeCreaseValue.value=scope.value;edgeCreaseOpen.value=true;return true
}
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
  if(edgeCreaseF9Dialog.value){
    const command=d.op==='adjust_edge_bevel_weight'?edgeBevelWeightF9Command(d.f9Scope,edgeBevelWeightF9Live(),edgeCreaseValue.value):edgeCreaseF9Command(d.f9Scope,edgeCreaseF9Live(),edgeCreaseValue.value)
    if(!command||vp?.hasGrab())return false
    edgeCreaseOpen.value=false
    return edit(command.op,command.data,command.object)
  }
  edgeCreaseOpen.value=false
  return edit(d.op,{mode:'e',ids:d.ids,value:edgeCreaseValue.value},d.object)
}
const canEdgeSharp=computed(()=>canTopologyPreview.value&&mode.value==='e'&&sel.value.length>0&&sel.value.length<=2000)
function runEdgeSeam(seam){
  if(!canEdgeSharp.value||vp?.hasGrab())return false
  void edit('edge_seam_native',{mode:'e',ids:[...sel.value],clear:!seam})
  return true
}
function runEdgeSharp(sharp){
  if(!canEdgeSharp.value||vp?.hasGrab())return false
  void edit('edge_sharp_native',{mode:'e',ids:[...sel.value],clear:!sharp})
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
const canSmoothLaplacian=computed(()=>state.value?.smoothLaplacianEnabled===true&&canTopologyPreview.value&&mode.value==='v'&&sel.value.length===mesh.value?.vertices?.length&&sel.value.length>0)
function runSmoothLaplacian(){if(!canSmoothLaplacian.value||vp?.hasGrab())return false;void edit('smooth_laplacian',{mode:'v',ids:[...sel.value],repeat:1,lambda_factor:.5,lambda_border:.5,use_x:true,use_y:true,use_z:true,preserve_volume:false});return true}
const canIntersectBoolean=computed(()=>state.value?.intersectBooleanEnabled===true&&canTopologyPreview.value&&mode.value==='f'&&sel.value.length===6&&sel.value.every((id,i)=>id===i))
function runIntersectBoolean(){if(!canIntersectBoolean.value||vp?.hasGrab())return false;void edit('intersect_boolean',{mode:'f',ids:[0,1,2,3,4,5],operation:'INTERSECT',use_swap:false,use_self:false,threshold:1e-6,solver:'EXACT'});return true}
const canWireframe=computed(()=>state.value?.wireframeEnabled===true&&canTopologyPreview.value&&mode.value==='f'&&sel.value.length===mesh.value?.faces?.length&&sel.value.length>0)
function runWireframe(){if(!canWireframe.value||vp?.hasGrab())return false;void edit('wireframe',{mode:'f',ids:[...sel.value],use_boundary:true,use_even_offset:true,use_relative_offset:false,use_replace:false,thickness:.1,offset:0,use_crease:false,crease_weight:0});return true}
const canScrew=computed(()=>state.value?.screwEnabled===true&&canTopologyPreview.value&&mode.value==='e'&&sel.value.length===mesh.value?.edges?.length&&sel.value.length>0)
function runScrew(){if(!canScrew.value||vp?.hasGrab())return false;void edit('screw',{mode:'e',ids:[...sel.value],steps:16,turns:1,center:[0,0,0],axis:[0,0,1]});return true}
const canBlendShape=computed(()=>state.value?.blendShapeEnabled===true&&canTopologyPreview.value&&mode.value==='v'&&sel.value.length===mesh.value?.vertices?.length&&sel.value.length>0&&mesh.value?.shapeKeysEnabled===true)
function runBlendShape(){if(!canBlendShape.value||vp?.hasGrab())return false;void edit('blend_shape',{mode:'v',ids:[...sel.value],shape:'Smile',blend:.5,add:false});return true}
const canEdgeSplit=computed(()=>state.value?.edgeSplitEnabled===true&&canTopologyPreview.value&&mode.value==='e'&&sel.value.length===mesh.value?.edges?.length&&sel.value.length>0)
function runEdgeSplit(){if(!canEdgeSplit.value||vp?.hasGrab())return false;void edit('edge_split',{mode:'e',ids:[...sel.value],type:'EDGE'});return true}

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
  if(!canLimitedDissolve.value||dissolveFacesDialog.value||limitedDissolveOpen.value||insetActive.value||vp?.hasGrab())return false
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
const canDissolveEdges=computed(()=>canTopologyPreview.value&&mode.value==='e'&&sel.value.length>=1&&sel.value.length<=8&&!mesh.value?.objectHidden)
const dissolveDialog=ref(false),dissolveStage=ref(''),dissolveDraft=shallowRef(null),dissolveResult=shallowRef(null)
const dissolveMatching=computed(()=>{
  const d=dissolveDraft.value
  return !!d&&canDissolveEdges.value&&d.revision===state.value?.revision&&d.object===name.value&&
    d.ids.length===sel.value.length&&d.ids.every((id,i)=>id===sel.value[i])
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
  dissolveQueue.submit({object:d.object,dissolve:{mode:'e',ids:d.ids}})
},{flush:'sync'})
function openDissolve(){
  if(!canDissolveEdges.value||dissolveDialog.value||dissolveFacesDialog.value||weldDialog.value||insetActive.value||cursorDialog.value||snapDialog.value)return false
  dissolveDraft.value={object:name.value,revision:state.value.revision,ids:[...sel.value]}
  dissolveDialog.value=true
  return true
}
function applyDissolve(){
  if(!dissolveDialog.value||!dissolveMatching.value||!dissolveResult.value)return
  const d=dissolveDraft.value
  dissolveDialog.value=false
  return edit('dissolve_edge',{mode:'e',ids:d.ids},d.object)
}
const canDissolveFaces=computed(()=>canTopologyPreview.value&&mode.value==='f'&&sel.value.length>=2&&sel.value.length<=8&&!mesh.value?.objectHidden)
const dissolveFacesDialog=ref(false),dissolveFacesStage=ref(''),dissolveFacesDraft=shallowRef(null),dissolveFacesResult=shallowRef(null)
const dissolveFacesMatching=computed(()=>{
  const d=dissolveFacesDraft.value
  return !!d&&canDissolveFaces.value&&d.revision===state.value?.revision&&d.object===name.value&&d.ids.length===sel.value.length&&d.ids.every((id,i)=>id===sel.value[i])
})
const dissolveFacesQueue=latestQueue(()=>state.value?.revision,job=>api('/api/preview-dissolve-faces',{
  method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(job)
}),(result,error)=>{
  if(!dissolveFacesDialog.value||!dissolveFacesMatching.value)return
  dissolveFacesResult.value=result?.object===dissolveFacesDraft.value.object?result:null
  if(dissolveFacesResult.value)vp?.insetPreview({object:result.object,spokes:result.removed,inner:result.boundary},false,0xef916c)
  dissolveFacesStage.value=dissolveFacesResult.value?'预览就绪 · 未写入存档':error?.message||'无法预览溶解面'
})
watch([dissolveFacesDialog,dissolveFacesMatching],()=>{
  dissolveFacesQueue.invalidate();dissolveFacesResult.value=null
  if(!dissolveFacesDialog.value){if(!insetActive.value)vp?.insetPreview(null);return}
  if(!dissolveFacesMatching.value){dissolveFacesDialog.value=false;status.value='场景或选择已变化，未溶解面';return}
  const d=dissolveFacesDraft.value;dissolveFacesStage.value='正在检查原面和边界…'
  dissolveFacesQueue.submit({object:d.object,revision:d.revision,dissolve:{mode:'f',ids:d.ids}})
},{flush:'sync'})
function openDissolveFaces(){
  // Check live refs, not portal DOM: the X/Delete dialog may just have handed off.
  if(!canDissolveFaces.value||modePieModalPresent(false,'dissolve-faces',true))return false
  dissolveFacesDraft.value={object:name.value,revision:state.value.revision,ids:[...sel.value]};dissolveFacesDialog.value=true;return true
}
function applyDissolveFaces(){
  if(!dissolveFacesDialog.value||!dissolveFacesMatching.value||!dissolveFacesResult.value)return
  const d=dissolveFacesDraft.value;dissolveFacesDialog.value=false
  return edit('dissolve_faces',{mode:'f',ids:d.ids},d.object)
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
  if(!scope||wirePreviewOwner.value||deleteLoopBusy.value||deleteDialog.value||dissolveDialog.value||dissolveFacesDialog.value||cursorDialog.value||snapDialog.value||weldDialog.value||insetActive.value||vp?.hasGrab()||
      kind&&!deleteChoices[scope.mode]?.some(([key])=>key===kind))return false
  deleteDraft.value=scope
  deleteKind.value=kind
  deleteDialog.value=true
  return true
}
function openDeleteDissolve(){
  if(!deleteMatching.value||!canDissolveEdges.value)return
  deleteDialog.value=false
  openDissolve()
}
function openDeleteDissolveFaces(){
  if(!deleteMatching.value||!canDissolveFaces.value)return
  deleteDialog.value=false
  openDissolveFaces()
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
const originAvailable=computed(()=>canPlaceCursor.value&&state.value?.cursorOriginSnapAvailable===true)
const unitGridScopeAvailable=computed(()=>canPlaceCursor.value&&projection.value==='persp'&&grid.value===true&&!localTarget.value&&
  state.value?.cursorGridSnapStep===VIEWPORT_GRID_UNIT)
const cursorGridAvailable=computed(()=>unitGridScopeAvailable.value&&cursorWorld.value?.some(x=>!Number.isInteger(x/VIEWPORT_GRID_UNIT)))
function openSnap(){
  if(!canPlaceCursor.value||cursorDialog.value||tool.value!=='select')return false
  const selection=display.value==='edit'
    ? objectPicked.value&&!readOnlyObject.value&&sel.value.length
      ? {target:'EDIT_SELECTION',object:name.value,mode:mode.value,ids:[...sel.value]} : null
    : objectSelection.value.selected.length
      ? {target:'OBJECT_SELECTION',objects:[...objectSelection.value.selected]} : null
  snapDraft.value={revision:state.value.revision,selection,display:display.value,active:display.value==='object'?pickedName.value:null,sourceState:state.value,sourceSelection:objectSelection.value,sourceMesh:mesh.value,sourceIds:sel.value,sourceHistory:meshPickHistory.value,editHistory:[...meshPickHistory.value],editActive:activeMeshElement.value}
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
  if(toSelection&&!draft.selection||!toSelection&&!originAvailable.value)return
  if(toSelection&&(draft.display==='object'?!snapObjectsCursorSelectedAvailable():!snapEditIndividualScope()))return
  const pending=toSelection?(draft.display==='object'?
    edit('cursor_to_objects_selected',{objects:[...draft.selection.objects]}):
    edit('cursor_to_edit_selected',{mode:draft.selection.mode,ids:[...draft.selection.ids]},draft.selection.object)):
    edit('cursor_to_world_origin',{})
  snapDialog.value=false
  if(await pending)status.value=toSelection?'3D 游标已原生吸附到选中项':'3D 游标已原生重置位置和旋转到世界原点'
}
async function snapCursorToGrid(){
  const draft=snapDraft.value
  if(!draft||!cursorGridAvailable.value||draft.sourceState!==state.value||draft.revision!==state.value?.revision||
     draft.display!==display.value)return false
  const pending=edit('cursor_to_grid',{})
  snapDialog.value=false
  if(await pending)status.value='3D 游标已原生吸附到透视单位栅格'
  return true
}
function snapObjectsCursorSelectedAvailable(){
  const draft=snapDraft.value
  return draft?.display==='object'&&display.value==='object'&&!localTarget.value&&
    draft.sourceState===state.value&&draft.sourceSelection===objectSelection.value&&draft.revision===state.value?.revision&&
    objectCursorToSelectedAvailable(objectSelection.value,state.value?.objects,state.value?.transformPivot?.mode,
      state.value?.cursorObjectSelectedAvailable)
}
function snapObjectsGridAvailable(){
  const draft=snapDraft.value
  return unitGridScopeAvailable.value&&draft?.display==='object'&&display.value==='object'&&
    draft.sourceState===state.value&&draft.sourceSelection===objectSelection.value&&
    draft.revision===state.value?.revision&&draft.active===objectSelection.value.active&&
    objectSnapToGridAvailable(objectSelection.value,state.value?.objects)
}
async function snapObjectsToGrid(){
  if(!snapObjectsGridAvailable())return false
  const draft=snapDraft.value
  const pending=edit('objects_to_grid',{objects:[...draft.selection.objects],active:draft.active})
  snapDialog.value=false
  if(await pending)status.value='选中物体已原生逐个吸附到单位栅格'
  return true
}
function snapObjectsKeepOffsetAvailable(){
  return snapObjectsOriginAvailable(false)&&objectSnapKeepOffsetAvailable(objectSelection.value,state.value?.objects,
    state.value?.transformPivot?.mode,state.value?.cursorObjectSelectedAvailable)
}
async function snapObjectsToCursor(){
  const draft=snapDraft.value
  if(!canPlaceCursor.value||!snapObjectsKeepOffsetAvailable())return false
  const targets=draft.selection.objects
  const pending=edit('objects_to_cursor_keep_offset',{objects:[...targets],active:draft.active})
  snapDialog.value=false
  if(await pending)status.value=targets.length+' 个选中对象已按原生枢轴整体移动到 3D 游标（保留偏移）'
  return true
}
function snapEditGridAvailable(){
  if(!unitGridScopeAvailable.value||!snapEditIndividualScope())return false
  const selection=snapDraft.value.selection,m=mesh.value,flags=m?.editGridSnapNeedsMove
  if(!Array.isArray(flags)||flags.length!==m.vertices?.length)return false
  const domain=selection.mode==='e'?m.edges:selection.mode==='f'?m.faces:null
  const selectedVertices=new Set()
  for(const id of selection.ids){
    const row=selection.mode==='v'?[id]:domain?.[id]
    if(!Array.isArray(row)||row.length===0||!row.every(v=>Number.isInteger(v)&&v>=0&&v<flags.length))return false
    for(const v of row)selectedVertices.add(v)
  }
  const known=[...selectedVertices].map(v=>flags[v])
  return known.every(v=>typeof v==='boolean')&&known.some(v=>v===true)
}
async function snapEditToGrid(){
  if(!snapEditGridAvailable())return false
  const selection=snapDraft.value.selection
  const pending=edit('selection_to_grid',{mode:selection.mode,ids:[...selection.ids]},selection.object)
  snapDialog.value=false
  if(await pending)status.value='所选顶点已原生逐个吸附到单位栅格（未焊接）'
  return true
}
function snapEditKeepOffsetAvailable(){
  const pivot=state.value?.transformPivot?.mode
  return snapEditToCursorIndividualAvailable()&&
    ['BOUNDING_BOX_CENTER','MEDIAN_POINT','INDIVIDUAL_ORIGINS','ACTIVE_ELEMENT','CURSOR'].includes(pivot)&&
    (pivot!=='ACTIVE_ELEMENT'||snapEditToActiveAvailable())
}
async function snapSelectionToCursor(){
  const draft=snapDraft.value,selection=draft?.selection
  if(!canPlaceCursor.value||!snapEditKeepOffsetAvailable())return false
  const data={mode:selection.mode,ids:[...selection.ids]}
  if(state.value.transformPivot.mode==='ACTIVE_ELEMENT'){
    data.history=[...draft.editHistory];data.active=draft.editActive
  }
  const pending=edit('selection_to_cursor_keep_offset',data,selection.object)
  snapDialog.value=false
  if(await pending)status.value='选区已按原生枢轴整体吸附到 3D 游标（保留偏移）'
  return true
}
function snapObjectsOriginAvailable(toActive){
  const draft=snapDraft.value
  return draft?.display==='object'&&display.value==='object'&&!localTarget.value&&
    draft.sourceState===state.value&&draft.sourceSelection===objectSelection.value&&
    draft.revision===state.value?.revision&&draft.active===objectSelection.value.active&&
    (toActive?objectSnapToActiveAvailable:objectSnapToCursorIndividualAvailable)(objectSelection.value,state.value?.objects)&&
    (toActive||Array.isArray(cursorWorld.value)&&cursorWorld.value.length===3&&cursorWorld.value.every(v=>Number.isFinite(v)&&Math.abs(v)<=10000))
}
function snapObjectsToActiveAvailable(){return snapObjectsOriginAvailable(true)}
async function snapObjectsToActive(){
  const draft=snapDraft.value
  if(!canPlaceCursor.value||!snapObjectsToActiveAvailable())return false
  const pending=edit('objects_to_active',{objects:[...draft.selection.objects],active:draft.active})
  snapDialog.value=false
  if(await pending)status.value='选中对象原点已逐个吸附到活动项 '+draft.active
  return true
}
async function snapObjectsToCursorIndividual(){
  const draft=snapDraft.value
  if(!canPlaceCursor.value||!snapObjectsOriginAvailable(false))return false
  const pending=edit('objects_to_cursor_individual',{objects:[...draft.selection.objects],active:draft.active})
  snapDialog.value=false
  if(await pending)status.value='选中对象原点已逐个吸附到 3D 游标（不保留偏移）'
  return true
}
function snapEditIndividualScope(){
  const draft=snapDraft.value,selection=draft?.selection
  return display.value==='edit'&&draft?.display==='edit'&&selection?.target==='EDIT_SELECTION'&&writable.value&&
    draft.sourceState===state.value&&draft.sourceSelection===objectSelection.value&&draft.sourceMesh===mesh.value&&
    draft.sourceIds===sel.value&&draft.revision===state.value?.revision&&selection.object===name.value&&
    selection.mode===mode.value&&selection.ids.length>0&&selection.ids.length===sel.value.length&&
    selection.ids.every((id,i)=>id===sel.value[i])&&mesh.value?.editSnapCursorBlock===null
}
function snapEditToCursorIndividualAvailable(){
  return snapEditIndividualScope()&&Array.isArray(cursorWorld.value)&&cursorWorld.value.length===3&&cursorWorld.value.every(v=>Number.isFinite(v)&&Math.abs(v)<=10000)
}
async function snapEditToCursorIndividual(){
  if(!canPlaceCursor.value||!snapEditToCursorIndividualAvailable())return false
  const selection=snapDraft.value.selection
  const pending=edit('selection_to_cursor_individual',{mode:selection.mode,ids:[...selection.ids]},selection.object)
  snapDialog.value=false
  if(await pending)status.value='所选顶点已逐个汇合到 3D 游标（未焊接）'
  return true
}
function snapEditToActiveAvailable(){
  const draft=snapDraft.value,ids=draft?.selection?.ids,history=draft?.editHistory
  return snapEditIndividualScope()&&draft.sourceHistory===meshPickHistory.value&&
    draft.editActive===activeMeshElement.value&&history.length===ids.length&&
    history.length>0&&new Set(history).size===history.length&&history.every(id=>ids.includes(id))&&
    history.at(-1)===draft.editActive
}
async function snapEditToActive(){
  if(!canPlaceCursor.value||!snapEditToActiveAvailable())return false
  const draft=snapDraft.value,selection=draft.selection
  const pending=edit('selection_to_active',{mode:selection.mode,ids:[...selection.ids],
    history:[...draft.editHistory],active:draft.editActive},selection.object)
  snapDialog.value=false
  if(await pending)status.value='所选顶点已原生汇合到活动元素 #'+draft.editActive+'（未焊接）'
  return true
}
async function snapEditCursorToActive(){
  if(!canPlaceCursor.value||!snapEditToActiveAvailable())return false
  const draft=snapDraft.value,selection=draft.selection
  const pending=edit('cursor_to_edit_active',{mode:selection.mode,ids:[...selection.ids],
    history:[...draft.editHistory],active:draft.editActive},selection.object)
  snapDialog.value=false
  if(await pending)status.value='3D 游标已原生吸附到活动元素 #'+draft.editActive
  return true
}
const snapImplemented=new Set(['cursor-selection','cursor-origin','cursor-grid','selection-grid','selection-cursor-offset','cursor-active','selection-active','selection-cursor'])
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
  if(id==='cursor-selection')return snapDraft.value?.display==='object'?snapObjectsCursorSelectedAvailable():snapEditIndividualScope()
  if(id==='cursor-origin')return originAvailable.value
  if(id==='cursor-grid')return cursorGridAvailable.value
  if(id==='selection-grid')return snapDraft.value?.display==='edit'?snapEditGridAvailable():snapObjectsGridAvailable()
  if(id==='cursor-active')return snapDraft.value?.display==='edit'?snapEditToActiveAvailable():!!activeSnapTarget.value
  if(id==='selection-active')return snapDraft.value?.display==='edit'?snapEditToActiveAvailable():snapObjectsToActiveAvailable()
  if(id==='selection-cursor')return snapDraft.value?.display==='edit'?snapEditToCursorIndividualAvailable():snapObjectsOriginAvailable(false)
  return snapDraft.value?.display==='edit'?snapEditKeepOffsetAvailable():snapObjectsKeepOffsetAvailable()
}
function chooseSnap(id){
  if(!availableSnap(id))return
  if(id==='cursor-selection')return snapCursor(true)
  if(id==='cursor-origin')return snapCursor(false)
  if(id==='cursor-grid')return snapCursorToGrid()
  if(id==='selection-grid')return snapDraft.value?.display==='edit'?snapEditToGrid():snapObjectsToGrid()
  if(id==='cursor-active')return snapDraft.value?.display==='edit'?snapEditCursorToActive():snapCursorToActive()
  if(id==='selection-active')return snapDraft.value?.display==='edit'?snapEditToActive():snapObjectsToActive()
  if(id==='selection-cursor')return snapDraft.value?.display==='edit'?snapEditToCursorIndividual():snapObjectsToCursorIndividual()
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
// As with Move, R/S can be activated before picking. The native linear
// scope remains unchanged: only a visible eligible selection with a pivot.
const editLinearToolAvailable=computed(()=>{
  const m=mesh.value,seq=mode.value==='v'?m?.vertices:mode.value==='e'?m?.edges:mode.value==='f'?m?.faces:null
  return !!(writable.value&&!modelLocked.value&&display.value==='edit'&&!m?.objectHidden&&!proportionalOn.value&&
      !numericTransform.value&&!insetActive.value&&!extrudeActive.value&&!localTarget.value&&
      ['select','move','rotate','scale','extrude','inset','bevel'].includes(tool.value)&&!vp?.hasGrab()&&
      objectSelection.value.selected.length===1&&objectSelection.value.active===name.value&&Array.isArray(seq)&&seq.length)
})
const editLinearToolEnabled=computed(()=>{
  const m=mesh.value,ids=sel.value
  if(!editLinearToolAvailable.value||!ids.length)return false
  const seq=mode.value==='v'?m.vertices:mode.value==='e'?m.edges:mode.value==='f'?m.faces:null
  if(!Array.isArray(seq)||new Set(ids).size!==ids.length||ids.some(i=>!Number.isInteger(i)||i<0||i>=seq.length||
      m.hidden?.[mode.value]?.includes(i)))return false
  const vs=mode.value==='v'?ids:[...new Set(ids.flatMap(i=>seq[i]))]
  return vs.length>0&&(vs.length>1||pivotMode.value==='CURSOR')&&vs.every(i=>m.vertices[i]&&!m.hidden?.v?.includes(i))
})
function activateEditLinearTool(kind){
  if(!['rotate','scale'].includes(kind)||!editLinearToolAvailable.value)return
  setTool(kind)
  if(tool.value===kind)status.value=(kind==='rotate'?'旋转':'缩放')+'工具：先选取网格元素；选择中心需至少两顶点，或使用3D游标枢轴，再拖动手柄 · 未写入存档'
}
function editLinearToolScope(){
  if(!['rotate','scale'].includes(tool.value)||!editLinearToolEnabled.value)return null
  return {kind:tool.value,epoch:vertexGroupDocumentEpoch.value,revision:state.value.revision,workspace:workspace.value,
    object:name.value,mesh:mesh.value,mode:mode.value,ids:[...sel.value],pivotMode:pivotMode.value,
    worldPivot:pivotMode.value==='CURSOR'?[...cursorWorld.value]:null}
}
function sameEditLinearScope(scope){
  return !!scope&&scope.epoch===vertexGroupDocumentEpoch.value&&scope.revision===state.value?.revision&&
    scope.mesh===mesh.value&&scope.workspace===workspace.value&&scope.object===name.value&&writable.value&&!modelLocked.value&&
    display.value==='edit'&&tool.value===scope.kind&&['rotate','scale'].includes(scope.kind)&&scope.mode===mode.value&&scope.pivotMode===pivotMode.value&&
    scope.ids.length===sel.value.length&&scope.ids.every((id,i)=>id===sel.value[i])&&
    (!scope.worldPivot||scope.worldPivot.every((v,i)=>v===cursorWorld.value?.[i]))
}
function startEditLinearTool(scope,handle,pointer,start){
  const kind=scope.kind,scale=kind==='scale',axis=handle==='XYZ'&&scale?null:handle
  const supported=scale?['X','Y','Z','XYZ']:['X','Y','Z']
  const good=!!pointer?.pivot&&(scale?
    (!axis||!!pointer.axes?.[axis]&&axisScaleProjection(pointer.pivot,pointer.axes[axis],start,start)!==null):
    !!pointer.rotations?.[axis]&&pointer.rotations[axis](start,start)!==null)
  if(!sameEditLinearScope(scope)||!editLinearToolEnabled.value||!supported.includes(handle)||!good){
    status.value=scale?'当前缩放轴接近视线或选区已变化；请调整视角，或使用 S 数值输入 · 未写入存档':
      '当前圆环与视线平面平行或选区已变化；请调整视角，或使用 R 数值输入 · 未写入存档'
    return false
  }
  // A center press may have zero radius; use the same dead zone and
  // radial reference establishment as the existing unconstrained S.
  const anchor=scale&&!axis&&Math.hypot(start[0]-pointer.pivot[0],start[1]-pointer.pivot[1])<8?null:start
  numericTransform.value={kind,axis,space:'GLOBAL',text:'',typed:false,mouse:scale?1:0,pivot:pointer.pivot,
    axes:pointer.axes,rotations:pointer.rotations,start:anchor,pivotMode:scope.pivotMode,worldPivot:scope.worldPivot,
    revision:scope.revision,object:scope.object,mode:scope.mode,ids:scope.ids,view:vp?.viewAxis()||[0,0,1],toolGesture:scope}
  status.value=(scale?'编辑缩放手柄：':'编辑旋转手柄：')+(axis?'世界 '+axis:'均匀')+' · 松开确认，Esc 取消 · 未写入存档'
  return true
}
watch([pivotMode,cursorWorld],()=>{if(display.value==='edit'&&['rotate','scale'].includes(tool.value))syncViewport()},{flush:'post'})
watch(()=>!!numericTransform.value?.toolGesture,active=>{if(!active)vp?.releaseEditLinearPointer()})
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
  if(numericTransform.value.toolGesture&&!sameEditLinearScope(numericTransform.value.toolGesture)){cancelNumericTransform();return}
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
  // Blender's unconstrained numerical R uses the negative view axis;
  // our backend stores right-handed mathematical degrees and job.view
  // points towards the viewer. Only translate this keyboard angle.
  // Constrained numerical input and direct pointer gestures already
  // express the correct mathematical rotation around their chosen axis.
  const angle=job.kind==='rotate'&&job.typed&&!job.axis&&!job.toolGesture?-value:value
  return {kind:job.kind,axis:job.axis||(job.kind==='rotate'?job.view:'ALL'),value:angle,space:job.space,mode:job.mode,ids:job.ids,pivot:job.pivotMode}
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
  if(numericTransform.value?.toolGesture)vp?.releaseEditLinearPointer()
  resetNumericPreview()
  numericTransform.value=null
  status.value='已取消变换'
}
function confirmNumericTransform(){
  const job=numericTransform.value
  if(!job)return
  if(job.toolGesture&&!sameEditLinearScope(job.toolGesture)){cancelNumericTransform();status.value='编辑变换范围已变化，未写入存档';return}
  const transform=numericPayload(job)
  if(!transform){status.value='请输入范围内的数值再确认';return}
  if(job.toolGesture)vp?.releaseEditLinearPointer()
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
  if(j.toolGesture&&!sameEditLinearScope(j.toolGesture)){cancelNumericTransform();return true}
  if(action==='cancel'){cancelNumericTransform();return true}
  const direction=scaleDirection(j), rotate=rotationGesture(j)
  if(point&&!j.typed&&(!j.axis||direction||rotate)&&j.pivot){
    if(!j.start){
      const good=rotate?rotate(point,point)!==null:direction?axisScaleProjection(j.pivot,direction,point,point)!==null:
        Math.hypot(point[0]-j.pivot[0],point[1]-j.pivot[1])>=8
      if(good)numericTransform.value={...j,start:point}
    }else{
      const value=rotate?rotate(j.start,point):direction?axisScaleProjection(j.pivot,direction,j.start,point):pointerTransform(j.kind,j.pivot,j.start,point)
      if(j.toolGesture&&value===null){
        if(action==='confirm'){cancelNumericTransform();status.value=j.kind==='scale'?'缩放释放位置无有效倍数，未写入存档':'圆环释放位置无有效角度，未写入存档'}
        else{numericTransform.value={...j,mouse:null};resetNumericPreview()}
        return true
      }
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
      if(j.toolGesture){status.value='当前手柄锁定'+(j.axis?'世界 '+j.axis:'均匀缩放')+'；局部轴请用 '+(j.kind==='scale'?'S':'R')+' 再连续按两次轴键 · 未写入存档';return true}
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
const canOpenQuadView=computed(()=>quadActive.value||workspace.value!=='uv'&&!uvPanelVisible.value&&online.value&&!busy.value&&!previewing.value&&!inCamera.value&&!localTarget.value&&
 display.value==='object'&&projection.value==='persp'&&shading.value==='SOLID'&&tool.value==='select'&&!showViewportSidebar.value&&
 !numericTransform.value&&!insetActive.value&&!wirePreviewOwner.value&&!deleteLoopBusy.value)
function quadChanged(active){
 quadActive.value=active===true
 status.value=quadActive.value?'四视图 · 仅导航，未写入存档 · Ctrl+Alt+Q 恢复单视口':'已恢复单视口 · 未写入存档'
}
function toggleQuadView(){
 if(vp?.isQuadView?.())return vp.exitQuadView()
 if(shapeCageOwner||shapeEvaluationOwner){status.value='请先取消或确认形态键预览，再进入四视图；未写入存档';return false}
 if(!canOpenQuadView.value||!canChangeDock()||modePieModalPresent(false,'view',true))return false
 return vp?.enterQuadView?.()===true
}
watch([()=>state.value?.revision,display,workspace,uvPanelVisible,previewing,inCamera,localTarget,tool,shading],()=>{
 if(vp?.isQuadView?.())vp.exitQuadView(false)
},{flush:'sync'})
const opSearchOpen=ref(false),opSearchQuery=ref(''),opSearchIndex=ref(0),opSearchInput=ref(null)
const modelingMenu=ref('')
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
// M47 uses the general native operator; the M45 independent wire entry remains available.
const subdivideMeshGeneration=ref(0)
function subdivideMeshLive(){
  return {enabled:state.value?.subdivideMeshEnabled===true&&canTopologyPreview.value&&!mesh.value?.objectHidden&&!localTarget.value&&pendingFrame.value===null,
    mesh:mesh.value,object:name.value,revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,
    workspace:workspace.value,generation:subdivideMeshGeneration.value,mode:mode.value,ids:sel.value}
}
const subdivideMeshBase=computed(()=>captureSubdivideScope(subdivideMeshLive()))
const subdivideMeshEligible=computed(()=>subdivideEligibility(subdivideMeshLive(),subdivideMeshDraft.value))
const subdivideMeshMenuAvailable=computed(()=>!wirePreviewOwner.value&&!!subdivideMeshBase.value)
const subdivideMeshOpen=computed(()=>!!subdivideMeshScope.value&&subdivideMeshState.value.phase!=='committing')
const subdivideMeshCanPreview=computed(()=>subdivideMeshState.value.phase==='idle'&&sameSubdivideBase(subdivideMeshScope.value,subdivideMeshBase.value)&&!!subdivideMeshEligible.value)
const subdivideMeshCanApply=computed(()=>subdivideMeshState.value.phase==='ready'&&sameSubdivideScope(subdivideMeshState.value.scope,subdivideMeshEligible.value))
const subdivideMeshController=createSubdivideController({
  getLive:subdivideMeshLive,getDraft:()=>subdivideMeshDraft.value,blocked:()=>wireEditBlocked('subdivide-mesh'),
  preview:cmd=>collapsePost('/api/preview-subdivide-mesh',cmd),cancel:cmd=>collapsePost('/api/cancel-subdivide-mesh',cmd),
  commit:(cmd,receipt)=>edit(cmd.op,cmd.data,cmd.object,receipt),
  onState:next=>{
    const previous=subdivideMeshState.value;subdivideMeshState.value=next
    if(next.phase==='ready')vp?.weldPreview(subdivideOverlay(next.preview))
    else if(previous.phase==='ready')vp?.weldPreview(null)
    if(next.phase==='idle'&&previous.phase==='committing'){subdivideMeshScope.value=null;subdivideMeshDraft.value=null}
  },
  onCommitError:()=>{err.value='原生细分提交状态无法确认，请核对当前存档，不要重复提交。';status.value='原生细分结果需核验'}
})
function openSubdivideMesh(){
  if(!subdivideMeshMenuAvailable.value||wireEditBlocked('subdivide-mesh'))return false
  subdivideMeshDraft.value=subdivideDefaults();subdivideMeshScope.value=subdivideMeshBase.value;return true
}
function setSubdivideMeshDraft(draft){if(subdivideMeshState.value.phase==='idle'&&subdivideMeshScope.value)subdivideMeshDraft.value=draft}
function closeSubdivideMesh(){
  if(subdivideMeshState.value.phase==='committing')return false
  const active=!!subdivideMeshScope.value
  subdivideMeshScope.value=null;subdivideMeshDraft.value=null
  return subdivideMeshController.cancel()||active
}
function setSubdivideMeshDialog(open){if(!open)closeSubdivideMesh()}
function previewSubdivideMesh(){return subdivideMeshCanPreview.value&&subdivideMeshController.open()}
function discardSubdivideMesh(){return subdivideMeshController.cancel()}
function applySubdivideMesh(captured){return subdivideMeshController.apply(captured,true)}
function interruptSubdivideMesh(){
  if(subdivideMeshState.value.phase==='committing')return
  subdivideMeshGeneration.value++
  if(subdivideMeshScope.value)closeSubdivideMesh()
  else subdivideMeshController.observe()
}
// M49 native bridge; retain the legacy restricted rim entry.
const bridgeEdgeLoopsGeneration=ref(0)
function bridgeEdgeLoopsLive(){
  return {enabled:state.value?.bridgeEdgeLoopsEnabled===true&&canTopologyPreview.value&&!mesh.value?.objectHidden&&!localTarget.value&&pendingFrame.value===null,
    mesh:mesh.value,object:name.value,revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,
    workspace:workspace.value,generation:bridgeEdgeLoopsGeneration.value,mode:mode.value,ids:sel.value}
}
const bridgeEdgeLoopsBase=computed(()=>captureBridgeEdgeLoopsScope(bridgeEdgeLoopsLive()))
const bridgeEdgeLoopsEligible=computed(()=>bridgeEdgeLoopsEligibility(bridgeEdgeLoopsLive(),bridgeEdgeLoopsDraft.value))
const bridgeEdgeLoopsMenuAvailable=computed(()=>!wirePreviewOwner.value&&!!bridgeEdgeLoopsBase.value)
const bridgeEdgeLoopsOpen=computed(()=>!!bridgeEdgeLoopsScope.value&&bridgeEdgeLoopsState.value.phase!=='committing')
const bridgeEdgeLoopsCanPreview=computed(()=>bridgeEdgeLoopsState.value.phase==='idle'&&sameBridgeEdgeLoopsBase(bridgeEdgeLoopsScope.value,bridgeEdgeLoopsBase.value)&&!!bridgeEdgeLoopsEligible.value)
const bridgeEdgeLoopsCanApply=computed(()=>bridgeEdgeLoopsState.value.phase==='ready'&&sameBridgeEdgeLoopsScope(bridgeEdgeLoopsState.value.scope,bridgeEdgeLoopsEligible.value))
const bridgeEdgeLoopsController=createBridgeEdgeLoopsController({
  getLive:bridgeEdgeLoopsLive,getDraft:()=>bridgeEdgeLoopsDraft.value,blocked:()=>wireEditBlocked('bridge-edge-loops'),
  preview:cmd=>collapsePost('/api/preview-bridge-edge-loops',cmd),cancel:cmd=>collapsePost('/api/cancel-bridge-edge-loops',cmd),
  commit:(cmd,receipt)=>edit(cmd.op,cmd.data,cmd.object,receipt),
  onState:next=>{
    const previous=bridgeEdgeLoopsState.value;bridgeEdgeLoopsState.value=next
    if(next.phase==='ready')vp?.weldPreview(bridgeEdgeLoopsOverlay(next.preview))
    else if(previous.phase==='ready')vp?.weldPreview(null)
    if(next.phase==='idle'&&previous.phase==='committing'){bridgeEdgeLoopsScope.value=null;bridgeEdgeLoopsDraft.value=null}
  },
  onCommitError:()=>{err.value='原生桥接提交状态无法确认，请核对当前存档，不要重复提交。';status.value='原生桥接结果需核验'}
})
function openBridgeEdgeLoops(){
  if(!bridgeEdgeLoopsMenuAvailable.value||wireEditBlocked('bridge-edge-loops'))return false
  bridgeEdgeLoopsDraft.value=bridgeEdgeLoopsDefaults();bridgeEdgeLoopsScope.value=bridgeEdgeLoopsBase.value;return true
}
function setBridgeEdgeLoopsDraft(draft){if(bridgeEdgeLoopsState.value.phase==='idle'&&bridgeEdgeLoopsScope.value)bridgeEdgeLoopsDraft.value=draft}
function closeBridgeEdgeLoops(){
  if(bridgeEdgeLoopsState.value.phase==='committing')return false
  const active=!!bridgeEdgeLoopsScope.value
  bridgeEdgeLoopsScope.value=null;bridgeEdgeLoopsDraft.value=null
  return bridgeEdgeLoopsController.cancel()||active
}
function setBridgeEdgeLoopsDialog(open){if(!open)closeBridgeEdgeLoops()}
function previewBridgeEdgeLoops(){return bridgeEdgeLoopsCanPreview.value&&bridgeEdgeLoopsController.open()}
function discardBridgeEdgeLoops(){return bridgeEdgeLoopsController.cancel()}
function applyBridgeEdgeLoops(captured){return bridgeEdgeLoopsController.apply(captured,true)}
function interruptBridgeEdgeLoops(){
  if(bridgeEdgeLoopsState.value.phase==='committing')return
  bridgeEdgeLoopsGeneration.value++
  if(bridgeEdgeLoopsScope.value)closeBridgeEdgeLoops()
  else bridgeEdgeLoopsController.observe()
}
function interruptWirePreviews(){interruptSubdivideWire();interruptExtrudeVertex();interruptSubdivideMesh();interruptBridgeEdgeLoops()}

// REF01: original image data is uploaded only on explicit confirm and packed by Blender.
function referenceImageLive(skipBlock=false){
  return {enabled:state.value?.referenceImageEnabled===true&&online.value&&!busy.value&&!previewing.value&&!inCamera.value&&
    !numericTransform.value&&!localTarget.value&&pendingFrame.value===null&&tool.value==='select',
    blocked:!skipBlock&&(!!modePieModalPresent(false,'reference-image',true)||!!vp?.hasGrab()),
    display:display.value,revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value,
    active:objectSelection.value.active,selected:[...objectSelection.value.selected],target:readOnlyObject.value}
}
const referenceImageAddAvailable=computed(()=>!!captureReferenceScope(referenceImageLive(true),'add')&&!refImageDialog.value.open)
const referenceImageEditAvailable=computed(()=>!!captureReferenceScope(referenceImageLive(true),'edit')&&!refImageDialog.value.open)
const activeReferenceImage=computed(()=>state.value?.referenceImageEnabled===true?referenceState(readOnlyObject.value):null)
const refImageController=createReferenceImageController({
  getLive:referenceImageLive,onState:value=>{refImageDialog.value=value},
  async commit(intent){
    const request=intent.action==='add'?referenceUploadRequest(intent,auth):{url:'/api/edit',init:{method:'POST',
      headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(intent.request)}}
    if(!request)throw Error('无效参考图像参数')
    busy.value=true;err.value='';status.value='Blender 正在写入参考图像…'
    try{return await api(request.url,request.init)}finally{busy.value=false}
  },
  onReceipt(reply,intent){
    accept(reply,false,[])
    if(intent.action==='add'){
      const n=reply.referenceImage.name
      objectSelection.value={active:n,selected:[n]};outlinerAnchor.value=null;syncViewport()
    }
    status.value=intent.action==='add'?'已创建原生参考图像并打包':'参考图像属性已保存'
  },
  onError(e){err.value=e?.message||'参考图像回执无法核验，请同步并检查存档，不要重复提交';status.value='参考图像提交需核验'}
})
function openReferenceImage(action='add',kind='REFERENCE'){
  if(refImageDialog.value.open||referenceImageLive().blocked)return false
  menubarValue.value=''
  if(!refImageController.open(action))return false
  if(action==='add'&&kind==='BACKGROUND')refImageController.configure({...refImageDialog.value.draft,kind})
  return true
}
function closeReferenceImage(){return refImageController.close()}
function applyReferenceImage(captured){return refImageController.apply(captured,true)}
function loadPackedReferenceImage(reference,revision,signal){
  const request=referenceContentRequest(reference,revision,auth,signal)
  if(!request)return Promise.reject(Error('无效参考图像'))
  return api(request.url,request.init)
}
const referenceImageCanApply=computed(()=>{void refImageDialog.value;return refImageController.canApply()})

// REF02 reads actual packed native Image Empties. No arbitrary image URL enters
// the Three scene. Native archive revision and document epoch fence async loads.
function syncReferenceImages(){
  const source=framePreview.value||state.value
  const entries=state.value?.referenceViewportEnabled===true?(source?.objects||[]).flatMap(o=>{
    const viewport=o.inspection?.referenceViewport
    if(!viewport)return []
    return [{...viewport,hideSelect:o.inspection?.referenceManagement?.hideSelect??o.selectableInView===false,
      selectable:o.selectableInView!==false,hidden:!!o.hidden}]
  }):[]
  vp?.setReferenceImages(entries,state.value?.revision,vertexGroupDocumentEpoch.value,state.value?.referenceManagementEnabled===true)
}
watch([state,framePreview,vertexGroupDocumentEpoch],syncReferenceImages,{flush:'post'})
const referenceViewportLive=computed(()=>{
  const original=referenceImageLive(true)
  return {...original,enabled:original.enabled&&state.value?.referenceViewportEnabled===true,
    blocked:refImageDialog.value.open||!!modePieModalPresent(false,'reference-viewport',true)||!!vp?.hasGrab()}
})
async function commitReferenceViewport(request){
  if(!request||request.op!=='reference_viewport_update'||request.revision!==state.value?.revision)
    throw Object.assign(new Error('参考图视口版本或操作失效'),{code:409})
  busy.value=true;err.value='';status.value='Blender 正在写入参考图视口属性…'
  try{return await api('/api/edit',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(request)})}
  finally{busy.value=false}
}
function acceptReferenceViewport(reply,request){accept(reply,false,[]);status.value='参考图视口属性已保存'}
function referenceViewportError(e){err.value=e?.message||'参考图视口回执无法核验，请同步并检查存档';status.value='参考图视口提交需核验'}

// REF03 management target is independent of object-mode selection: locked and
// hidden reference images must remain recoverable by exact name.
const referenceManagementVisible=computed(()=>referenceManagementOpen.value&&state.value?.referenceManagementEnabled===true)
const referenceManagementLive=computed(()=>{
  const original=referenceImageLive(true)
  return {...original,enabled:original.enabled&&referenceManagementVisible.value,
    blocked:refImageDialog.value.open||!!modePieModalPresent(false,'reference-management',true)||!!vp?.hasGrab(),
    objects:state.value?.objects||[],target:readOnlyObject.value}
})
async function commitReferenceManagement(request){
  if(!request||request.op!=='reference_manage'||request.revision!==state.value?.revision||
     !state.value?.objects?.some(o=>o.name===request.object&&o.inspection?.referenceManagement))
    throw Object.assign(new Error('参考图管理目标或版本失效'),{code:409})
  busy.value=true;err.value='';status.value='Blender 正在管理参考图对象…'
  try{return await api('/api/edit',{method:'POST',headers:{'Content-Type':'application/json','X-Modeler-Token':auth},body:JSON.stringify(request)})}
  finally{busy.value=false}
}
function acceptReferenceManagement(reply,request){
  accept(reply,false,[])
  const eligible=new Set((reply.objects||[]).filter(canSelectObject).map(o=>o.name))
  const selected=objectSelection.value.selected.filter(n=>eligible.has(n))
  const active=eligible.has(objectSelection.value.active)?objectSelection.value.active:null
  objectSelection.value={active,selected};outlinerAnchor.value=null
  syncViewport();status.value='参考图管理属性已保存'
}
function referenceManagementError(e){err.value=e?.message||'参考图管理回执无法核验，请同步并检查存档';status.value='参考图管理提交需核验'}
function toggleReferenceManagement(){
  if(state.value?.referenceManagementEnabled!==true||busy.value||refImageDialog.value.open)return false
  referenceManagementOpen.value=!referenceManagementOpen.value;return true
}

function openOperatorSearch(){
  if(gltfExportOpen.value||meshFormatExportOpen.value||refImageDialog.value.open||objectDeleteOpen.value||wirePreviewOwner.value||deleteLoopBusy.value||individualInsetOpen.value||checkerOpen.value||shrinkFattenOpen.value||bisectOpen.value||sphereOpen.value||extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value||busy.value||!online.value||previewing.value||inCamera.value||numericTransform.value||insetActive.value||
      vertexCreaseOpen.value||intersectFacesOpen.value||fillHolesOpen.value||sharpnessAngleOpen.value||offsetLoopsOpen.value||unsubdivideOpen.value||edgeCreaseOpen.value||dissolveVerticesOpen.value||symmetrizeOpen.value||limitedDissolveOpen.value||weldDialog.value||deleteDialog.value||dissolveDialog.value||dissolveFacesDialog.value||boolPreviewDialog.value||snapDialog.value||cursorDialog.value||
      addDialog.value||primitiveHeightDraft.value||vp?.hasGrab()||tool.value!=='select')return false
  opSearchQuery.value='';opSearchIndex.value=0;opSearchOpen.value=true
  return true
}
function launchOperator(id){
  const item=opCatalog.value.find(row=>row.id===id&&row.enabled)
  if(!opSearchOpen.value||!item||busy.value)return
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
    if(activeOp.value)launchOperator(activeOp.value.id)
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
  const dialog='[role="dialog"][data-state="open"]'+(excludeCollapse?':not(.collapse-wire-dialog)':'')+(excludeDeleteLoop?':not(.delete-edge-loop-dialog)':'')+(wireOwner==='subdivide-mesh'?':not(.subdivide-mesh-dialog)':wireOwner==='bridge-edge-loops'?':not(.bridge-edge-loops-dialog)':wireOwner==='subdivide-wire'?':not(.subdivide-wire-dialog)':wireOwner==='extrude-vertex'?':not(.extrude-vertex-dialog)':'')
  const menu='[role="menu"][data-state="open"]'+(excludeEdge?':not(.edge-pointer-popup)':'')+(excludeFace?':not(.face-pointer-popup)':'')+(excludeVertex?':not(.vertex-pointer-popup)':'')+(wireOwner==='object-context'?':not(.object-context-popup)':'')+(wireOwner==='uv'?':not(.uv-pointer-popup)':'')
  return !!globalThis.document?.querySelector(dialog+',[role="alertdialog"][data-state="open"],'+menu)
}
// Shared pointer menus never dispatch across another live intent. Evaluate at
// call time, after the later setup refs are initialized (avoid watcher TDZ).
function pointerMenuConflict(owner){
  return vertexCreaseOpen.value||gltfExportOpen.value||meshFormatExportOpen.value||owner!=='reference-image'&&refImageDialog.value.open||primitiveHeightDraft.value||objectDeleteOpen.value||owner!=='uv'&&uvPointerRequest.value||owner!=='object-context'&&objectContextRequest.value||!!wirePreviewOwner.value&&owner!==wirePreviewOwner.value||owner!=='delete-loop'&&deleteLoopBusy.value||owner!=='vertex'&&vertexMenuRequest.value||owner!=='edge'&&edgeMenuRequest.value||owner!=='face'&&faceMenuRequest.value||owner!=='add'&&(pointerAddRequest.value||pointerAddMenu.value?.isOpen())||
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
      vp?.hasGrab()||kind==='empty'&&intent.mode==='edit')return false
  if(['reference-image','background-image'].includes(kind))
    return intent.mode==='object'&&referenceImageAddAvailable.value&&openReferenceImage('add',kind==='background-image'?'BACKGROUND':'REFERENCE')
  if(!primitives.some(([key])=>key===kind))return false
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
  pointerAddRequest.value||viewPieRequest.value||cursorDialog.value||snapDialog.value||deleteDialog.value||dissolveDialog.value||dissolveFacesDialog.value)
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
  dissolveEdges:canDissolveEdges.value,dissolveFaces:canDissolveFaces.value,limitedDissolve:canLimitedDissolve.value,edgeLoops:deleteLoopMenuAvailable.value}))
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
  if(kind==='dissolve-faces')return openDissolveFaces()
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
const similarMenuAllowed=computed(()=>similarAllowed(similarScope.value,{vertexNormal:canSelectNativeVertexNormal.value,vertexFaces:canSelectNativeVertexCount.value,vertexEdges:canSelectNativeVertexCount.value,vertexCrease:canSelectNativeVertexCount.value,vertexGroups:canSelectNativeVertexCount.value,edgeMetric:canSelectNativeEdgeLength.value,edgeLength:canSelectNativeEdgeLength.value,
  edgeFaceCount:canSelectNativeEdgeFaceCount.value,edgeFaceAngle:canSelectNativeEdgeLength.value,edgeCrease:canSelectNativeEdgeAttribute.value,edgeBevel:canSelectNativeEdgeAttribute.value,edgeSeam:canSelectNativeEdgeAttribute.value,edgeSharp:canSelectNativeEdgeAttribute.value,edgeFreestyle:canSelectNativeEdgeFreestyle.value,faceMetric:canSelectNativeArea.value,faceArea:canSelectNativeArea.value,faceSides:canSelectNativeFaceSides.value,facePerimeter:canSelectNativeArea.value,faceMaterial:canSelectMaterial.value,faceSmooth:canSelectNativeFaceSmooth.value,faceFreestyle:canSelectNativeFaceFreestyle.value,faceRegions:canSelectNativeFaceRegions.value,faceCoplanar:canSelectNativeArea.value}))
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
  if(kind==='EDGE_FACE_ANGLE')return openSimilarFaceMetric('EDGE_FACE_ANGLE')
  if(kind==='EDGE_CREASE')return openSimilarFaceMetric('EDGE_CREASE')
  if(kind==='EDGE_BEVEL')return openSimilarFaceMetric('EDGE_BEVEL')
  if(kind==='EDGE_SEAM')return selectSimilarEdgeSeam()
  if(kind==='EDGE_SHARP')return selectSimilarEdgeSharpness()
  if(kind==='EDGE_FREESTYLE')return selectSimilarEdgeFreestyle()
  if(kind==='VERT_NORMAL')return openSimilarFaceMetric('VERT_NORMAL')
  if(kind==='VERT_FACES')return openSimilarFaceMetric('VERT_FACES')
  if(kind==='VERT_EDGES')return openSimilarFaceMetric('VERT_EDGES')
  if(kind==='VERT_CREASE')return openSimilarFaceMetric('VERT_CREASE')
  if(kind==='VERT_GROUPS')return selectSimilarVertexGroups()
  if(kind==='FACE_MATERIAL')return selectBySimilarMaterial()
  if(kind==='FACE_SMOOTH')return selectSimilarFaceSmooth()
  if(kind==='FACE_REGIONS')return selectSimilarFaceRegions()
  if(kind==='FACE_FREESTYLE')return selectSimilarFaceFreestyle()
  if(kind==='FACE_AREA')return openSimilarFaceMetric('AREA')
  if(kind==='FACE_SIDES')return openSimilarFaceMetric('SIDES')
  if(kind==='FACE_PERIMETER')return openSimilarFaceMetric('PERIMETER')
  if(kind==='FACE_NORMAL')return openSimilarFaceMetric('NORMAL')
  if(kind==='FACE_COPLANAR')return openSimilarFaceMetric('COPLANAR')
  return false
}

const meshContextOpen=ref(false),meshContextPoint=shallowRef(null)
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
// The native toolbar groups Knife and Bisect. Bisect's existing operator
// only exposes a local-axis numeric command, not a viewport drag gesture.
const knifeGroupMenuEnabled=computed(()=>bisectLiveState().enabled&&!bisectOpen.value)
const knifeToolLabel=computed(()=>mesh.value?.knifeFoldedPathBlock===null||mesh.value?.knifePathBlock===null?'切割 Knife（K）':'单面切割 Knife（K）')
const knifeToolReason=computed(()=>mesh.value?.knifeBlock??(mesh.value?.knifeFoldedPathBlock===null?'Knife：同面、共面或受限折面 · K':
  mesh.value?.knifePathBlock===null?'Knife：两个可见边界点，单面或 2–8 个连续共面凸面 · K':
  '单面切割 Knife：同一可见严格凸平面的两个边界点 · K'))
const bisectGroupReason=computed(()=>bisectEligible.value?'原生局部轴平分：数值确认才写入，暂无拖线预览':mesh.value?.bisectBlock??'在面模式全选单一凸闭壳后可平分')
function runKnifeBisectGroup(id){
  if(knifeModalPresent())return
  if(id==='knife'&&knifeCanStart.value)return startKnife()
  if(id==='bisect'&&knifeGroupMenuEnabled.value&&bisectEligible.value)return openBisect()
}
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
  if(gltfExportOpen.value||meshFormatExportOpen.value||vp?.isQuadView?.())return
  if(shapeCageOwner&&e.target===host.value?.querySelector('canvas')){
    if(e.code==='Escape'){e.preventDefault();stopShapeCage();return}
    if((e.ctrlKey||e.metaKey)&&['KeyZ','KeyY'].includes(e.code))stopShapeCage()
    else if(!e.code.startsWith('Numpad')){e.preventDefault();status.value='形态键原始笼：点选原始索引后在属性中输入局部坐标，Esc 退出';return}
  }
  if(vertexCreaseOpen.value||collapseOpen.value||deleteLoopBusy.value||wirePreviewOwner.value)return
  if(e.defaultPrevented||e.isComposing||e.keyCode===229||uvPointerRequest.value||objectDeleteOpen.value||pointerAddMenu.value?.isOpen()||viewPieRequest.value||pivotPieRequest.value||mergeMenuRequest.value||deleteMenuRequest.value||similarMenuRequest.value||edgeMenuRequest.value||faceMenuRequest.value||vertexMenuRequest.value||objectContextRequest.value)return
  const keyContext=getKeyboardContext(e)
  if(keyContext.region==='uv-plane')return
  if(['text','control','popup'].includes(keyContext.focus))return
  if(cubePlacementIntent.value&&e.target===host.value?.querySelector('canvas')){
    e.preventDefault()
    if(e.code==='Escape')cancelCubePlacement()
    return
  }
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
  if(areaDialog.value||edgeLengthDialog.value||edgeDirectionDialog.value||edgeFaceCountDialog.value||modelingMenu.value||meshContextOpen.value||dimensionDialog.value||itemCenterDialog.value||bySidesDialog.value||uvSmartOpen.value||uvProjectionOpen.value||uvLightmapOpen.value||uvViewProjectOpen.value||uvFollowOpen.value||uvUnwrapOpen.value||uvCreateOpen.value||uvActivateOpen.value||uvPackOpen.value||uvAverageOpen.value||uvRenameOpen.value||uvPinOpen.value||uvResetOpen.value||materialCreateOpen.value||materialColorOpen.value||materialAttachOpen.value||materialCreateBindOpen.value||materialBindOpen.value||materialRemoveOpen.value||materialRenameOpen.value||materialLinkModeOpen.value)return
  if(duplicatePlacement.value){e.preventDefault();duplicatePlacementKey(e);return}
  if(extrudeGesture.value){e.preventDefault();extrudeKey(e);return}
  if(insetGesture.value){e.preventDefault();insetKey(e);return}
  if(slideVertexGesture.value){
    e.preventDefault()
    if(e.code==='Escape')cancelVertexSlide()
    if((e.code==='Enter'||e.code==='NumpadEnter')&&!e.repeat)applySlideVertex()
    return
  }
  if(bisectOpen.value||stackPairOpen.value||namedBlendOpen.value||meshFormatExportOpen.value||gltfExportOpen.value||opSearchOpen.value||viewSaveOpen.value||slideVertexOpen.value||separateDialog.value||joinDialog.value||duplicateDialog.value||renameDialog.value||applyTransformDialog.value||originDialog.value||singleUserDialog.value||normalsDialog.value||splitDialog.value||bridgeDialog.value||fillDialog.value||gridFillOpen.value||vertexBevelOpen.value||individualExtrudeOpen.value||individualInsetOpen.value||checkerOpen.value||shrinkFattenOpen.value||triangulateDialog.value||triPairDialog.value||bakeBooleanDialog.value||bakeMirrorDialog.value||extrudeDialog.value||duplicateElementsDialog.value||shadeMenu.value||solidColorOpen.value||sphereOpen.value||extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value)return
  if(e.code==='F3'&&!e.shiftKey&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&
      !e.target.closest('input,select,textarea,[role="dialog"]')&&openOperatorSearch()){
    e.preventDefault();return
  }
  if(vertexCreaseOpen.value||intersectFacesOpen.value||fillHolesOpen.value||sharpnessAngleOpen.value||offsetLoopsOpen.value||unsubdivideOpen.value||edgeCreaseOpen.value||dissolveVerticesOpen.value||symmetrizeOpen.value||limitedDissolveOpen.value||sharpDialog.value||mirrorDialog.value||snapDialog.value||insetDialog.value||cursorDialog.value||weldDialog.value||dissolveDialog.value||dissolveFacesDialog.value||deleteDialog.value||boolPreviewDialog.value)return
  if(numericTransform.value&&!e.target.closest('input,select,textarea,[role="menu"],[role="dialog"]')){if(numericTransformKey(e))e.preventDefault();return}
  const keypadPan=e.target.matches('canvas')&&e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey&&
    ['Numpad2','Numpad4','Numpad6','Numpad8'].includes(e.code)
  const keypadRoll=e.target.matches('canvas')&&e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&
    ['Numpad4','Numpad6'].includes(e.code)
  if(e.repeat&&e.target.matches('canvas')&&['KeyS','KeyO'].includes(e.code)&&e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();return}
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
  if(e.code==='Escape'&&vp?.cancelTransformDrag()){e.preventDefault();return}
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
  if(e.code==='KeyU'&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey){
    if(openUvPointerMenu(e))e.preventDefault()
    return
  }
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
  if(e.shiftKey&&k==='s'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.target.matches('canvas')&&openSnap()){e.preventDefault();return}
  if(e.code==='KeyR'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&display.value==='object'&&
      e.target===host.value?.querySelector('canvas')&&e.target.ownerDocument?.activeElement===e.target){
    e.preventDefault();startObjectGrab('rotate');return
  }
  if(e.code==='KeyS'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&display.value==='object'&&
      e.target===host.value?.querySelector('canvas')&&e.target.ownerDocument?.activeElement===e.target){
    e.preventDefault();startObjectGrab('scale');return
  }
  if((k==='r'||k==='s')&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&e.target.matches('canvas')&&startNumericTransform(k==='r'?'rotate':'scale')){e.preventDefault();return}
  if(e.code==='F9'&&sharpAdjustment.value){e.preventDefault();showSharpAdjustment();return}
  if(e.code==='F9'&&mirrorAdjustment.value){e.preventDefault();showMirrorAdjustment();return}
  if(e.code==='F9'&&state.value?.lastEdgeCrease&&!e.ctrlKey&&!e.altKey&&!e.shiftKey&&!e.metaKey&&!e.repeat){e.preventDefault();openLastEdgeCrease();return}
  if(e.code==='F9'&&state.value?.lastEdgeBevelWeight&&!e.ctrlKey&&!e.altKey&&!e.shiftKey&&!e.metaKey&&!e.repeat){e.preventDefault();openLastEdgeBevelWeight();return}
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
  if(e.code==='KeyG'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&display.value==='object'){
    e.preventDefault();startObjectGrab();return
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
  if(e.code==='KeyC'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&e.target.matches('canvas')){e.preventDefault();if(!startCircleSelect())status.value='刷选 C 仅支持普通网格、实心视图和完整场景范围';return}
  if(k==='b'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.target.matches('canvas')){e.preventDefault();boxTool();return}
  if(e.code==='KeyR'&&e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey&&
      e.target===host.value?.querySelector('canvas')&&e.target.ownerDocument?.activeElement===e.target){
    // Do not reload the web app from its viewport, but never auto-enter edit mode.
    e.preventDefault()
    if(!quickCut())status.value='环切需要可写的编辑模式网格'
    return
  }
  if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();edit(e.shiftKey?'redo':'undo');return}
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

const objectCircleRows=computed(()=>objectCircleOrigins(state.value))
function circleSelectionState(){
  if(display.value==='object'){
    if(!online.value||busy.value||previewing.value||inCamera.value||localTarget.value||numericTransform.value||
      objectDeleteOpen.value||!['select','circle'].includes(tool.value)||shading.value!=='SOLID'||vp?.hasGrab()||
      !objectCircleRows.value)return null
    return {epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,object:name.value,mode:'object',
      xray:xray.value,active:objectSelection.value.active,workspace:workspace.value,origins:objectCircleRows.value}
  }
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
// The toolbar operator is a distinct wait_for_input=false stroke. C is
// still the existing modal, with its own radius and Shift/MMB subtraction.
function activateSelectCircle(){
  if(!canCircleSelect())return
  selectBoxTool.value=false;selectLassoTool.value=false;selectCircleTool.value=true
  status.value='持续圈选：左键按顶栏模式，Shift 加选，Ctrl 减选；松开结束本笔，工具保留 · 未写入存档'
  host.value?.querySelector('canvas')?.focus({preventScroll:true})
}
watch(tool,value=>{if(value!=='select'&&value!=='circle')selectCircleTool.value=false},{flush:'sync'})
watch([display,workspace],()=>{selectCircleTool.value=false},{flush:'sync'})
function changeCircleToolRadius(value){
  if(!Number.isSafeInteger(value)||value<1||value>CIRCLE_RADIUS_MAX)return false
  circleToolRadius.value=value;return true
}
function persistentCircleOptions(){
  return selectCircleTool.value&&canCircleSelect()?{persistent:true,radius:circleToolRadius.value,mode:selectionToolModes.value.circle}:null
}
function beginPersistentCircle(center){
  const options=persistentCircleOptions()
  if(!options||!vp)return false
  tool.value='circle'
  if(!vp.beginCircleSelect({...options,center})){tool.value='select';status.value='当前网格或视角不能开始持续圈选';return false}
  status.value='持续圈选：当前笔划 · 未写入存档'
  return true
}
function startCircleSelect(){
  if(!canCircleSelect())return false
  tool.value='circle'
  if(!vp?.beginCircleSelect()){tool.value='select';status.value='当前网格或视角不能开始刷选 C';return false}
  status.value=(display.value==='object'?'物体刷选 C（原点）：':'刷选 C：')+'左键加，Shift 左键或中键减，滚轮调半径，Esc/右键/Enter结束 · 未写入存档'
  return true
}
function acceptCircleSelection(result){
  const scope=circleSelectionState()
  if(tool.value!=='circle'||!scope)return
  if(scope.mode==='object'){
    const current=objectSelection.value
    const allowed=new Set([...scope.origins.map(o=>o.name),...current.selected])
    if(!Array.isArray(result?.selected)||new Set(result.selected).size!==result.selected.length||
      !result.selected.every(n=>allowed.has(n)))return
    // Native C does not change the active object; no native archive write.
    void applyObjectSelection({active:current.active,selected:result.selected})
    status.value='物体刷选 · 已选 '+result.selected.length+' 个对象 · 未写入存档'
    return
  }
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
  status.value=(reason==='stroke-end'?'圈选本笔已结束，工具保留':reason==='scope-changed'?'视口、对象或编辑状态已变化，刷选已结束':'刷选已结束')+' · 原选区保留 · 未写入存档'
}
function circleOutside(e){
  if(vp?.isCircleSelecting()&&e.target!==host.value?.querySelector('canvas'))vp.finishCircleSelect()
}
function circleBlur(){vp?.finishCircleSelect()}
watch([state,display,mode,tool,shading,xray,busy,localTarget,workspace,objectSelection,gridFillOpen,vertexBevelOpen,individualExtrudeOpen,individualInsetOpen,checkerOpen,shrinkFattenOpen,bisectOpen,sphereOpen,extrudeNormalsOpen,splitNonplanarOpen,deleteLooseOpen,degenerateDissolveOpen,solidifyFacesOpen,spinWireOpen,outsetOpen],()=>{vp?.checkCircleSelect()},{flush:'sync'})

onMounted(async()=>{
  try{vp=viewport(host.value,{quadChanged,toggleQuadView,loadReferenceImage:loadPackedReferenceImage,materialTextureScope,loadMaterialTexture,materialTextureStatus:value=>{materialPreviewMessage.value=value},projectionViewChanged:()=>{uvViewProjectionRevision.value++},cubePlacementScope,cubePlacementPreview,commitCubePlacement,
    cancelCubePlacement:(scope,reason)=>{if(scope===cubePlacementIntent.value)cancelCubePlacement(reason)},select:choose,edgeSelect:chooseEdges,add,move:shift,object:openObject,cut:cutAt,cancelCut,cutCount:n=>{loopCount.value=n},grabPreview:(axis,d,space,unavailable)=>{status.value=unavailable?'局部轴不可用：对象矩阵存在剪切或不可逆 · Esc 取消':'移动'+(axis?' '+(space==='LOCAL'?'局部 ':'世界 ')+axis.toUpperCase():'')+' · '+d.map(v=>v.toFixed(3)).join(' / ')+' · Enter 确认，Esc 取消'},
    objectGrabPreview:(axis,d,valid)=>{status.value=valid?'物体移动 '+(axis?'世界 '+axis.toUpperCase():'视平面')+
      ' · '+d.map(v=>v.toFixed(3)).join(' / ')+' · X/Y/Z 约束，左键 / Enter 确认，Esc 取消 · 未写入存档':
      '移动超出范围，Esc 取消或重新移动'},
    objectToolMoveScope,
    objectToolMovePreview:(axis,d,valid)=>{status.value=valid?'物体移动手柄 '+(axis?'世界 '+axis:'视平面')+
      ' · '+d.map(v=>v.toFixed(3)).join(' / ')+' · 松开鼠标确认，Esc 取消 · 未写入存档':
      '移动超出范围，Esc 取消或拖回范围内'},
    objectGrabCommit:commitObjectGrab,
    objectRotatePreview:(axis,angle,valid)=>{const direction=axis?'世界 '+axis.toUpperCase():'视角'
      status.value=valid?'物体旋转 '+direction+' · '+angle.toFixed(2)+'° · X/Y/Z 约束，左键 / Enter 确认，Esc 取消 · 未写入存档':
      '物体旋转 '+direction+' · 移动鼠标离开原点或输入角度（轴接近平行视线平面时请直接输入） · 未写入存档'},
    objectToolRotateScope,
    objectToolRotatePreview:(axis,angle,valid)=>{const direction=axis==='E'?'视向':'世界 '+axis
      status.value=valid?'物体旋转手柄 '+direction+' · '+angle.toFixed(2)+'° · 松开鼠标确认，Esc 取消 · 未写入存档':
      '物体旋转手柄 '+direction+' · 当前角度无效，拖回或 Esc 取消 · 未写入存档'},
    objectRotateCommit:commitObjectRotate,
    objectRotateCanceled:()=>{status.value='旋转已取消或角度为零 · 未写入存档'},
    objectScalePreview:(axis,factor,valid,reason)=>{
      status.value=valid?'物体缩放 '+(axis?'世界 '+axis:'均匀')+' · '+factor.toFixed(4)+' 倍 · X/Y/Z 约束，左键 / Enter 确认，Esc 取消 · 未写入存档':
        '物体缩放 '+(axis?'世界 '+axis:'均匀')+' · '+reason+' · 未写入存档'},
    editLinearToolScope,startEditLinearTool,extrudeToolScope,startExtrudeTool,insetToolScope,startInsetTool,bevelToolScope,startBevelTool,
    objectToolScaleScope,
    objectToolScalePreview:(axis,factor,valid)=>{const direction=axis==='XYZ'?'均匀':'世界 '+axis
      status.value=valid?'物体缩放手柄 '+direction+' · '+factor.toFixed(4)+' 倍 · 松开鼠标确认，Esc 取消 · 未写入存档':
        '物体缩放手柄 '+direction+' · 请从中心外侧拖动，保持正倍数（0.0001–1000） · 未写入存档'},
    objectScaleCommit:commitObjectScale,
    objectScaleCanceled:()=>{status.value='缩放已取消或倍数为 1 · 未写入存档'},
    lassoScope:()=>!knifeModalPresent()?lassoSelectionState():null,persistentLassoAvailable,
    persistentSelectionMode:effectiveSelectionMode,persistentSelectionCombine:selectionCombineAllowed,
    lassoSelection:()=>display.value==='object'?{selected:objectSelection.value.selected,history:[]}:{selected:sel.value,history:meshPickHistory.value},
    lassoApply:acceptLassoSelection,lassoFinish:finishLassoSelection,
    circleScope:()=>tool.value==='circle'?circleSelectionState():null,persistentCircleOptions,beginPersistentCircle,circleToolRadiusChanged:changeCircleToolRadius,circleSelection:()=>display.value==='object'?{selected:objectSelection.value.selected,history:[]}:{selected:sel.value,history:meshPickHistory.value},
    circleApply:acceptCircleSelection,circleFinish:finishCircleSelection,circleBudget:message=>{status.value=message},
    proportionalActive:()=>!!proportionalSession.value,
    proportionalReady:()=>proportionalSession.value?.phase==='READY',
    proportionalWheel,proportionalCancel:reason=>proportionalController.cancel(reason||'escape'),
    proportionalDelta:d=>proportionalController.move(d),proportionalCommit:()=>void proportionalController.confirm(),
    knifeFeedback:text=>{status.value=text},knifeCanceled:stopKnife,knifeCommit:writeKnife,contextMenu:openMeshContext,objectContextMenu:openObjectContext,placeCursor:placeCursorFromView,canPlaceCursor:()=>canPlaceCursor.value&&!cursorDialog.value&&!snapDialog.value&&!insetActive.value,linearPointer:(a,p,shift)=>duplicatePlacement.value?duplicatePlacementPointer(a,p,shift):extrudeGesture.value?extrudePointerEvent(a,p,shift):slideVertexGesture.value?slideVertexPointer(a,p):insetGesture.value?insetPointerEvent(a,p):linearPointer(a,p),linearActive:()=>!!numericTransform.value||!!insetGesture.value||!!slideVertexGesture.value||!!extrudeGesture.value||!!duplicatePlacement.value,linearWheel:insetWheel,grabCanceled:()=>{status.value='移动已取消或距离为零'},box:boxSelection,cancelBox,objectBoxScope,objectBoxApply,beginPersistentBox,finishPersistentBoxClick,slide:slideCut,orbitStarted:(p,key='iso')=>{camera.value=key;projection.value=p},gizmo:a=>{gizmo.value=a}})}catch(e){err.value='无法启动 WebGL 2：'+e.message}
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
     addDialog.value||primitiveHeightDraft.value||menubarValue.value||pointerAddRequest.value||viewPieRequest.value||mergeMenuRequest.value||
     modelingMenu.value||meshContextOpen.value||dimensionDialog.value||itemCenterDialog.value||bySidesDialog.value||
     uvSmartOpen.value||uvProjectionOpen.value||uvLightmapOpen.value||uvViewProjectOpen.value||uvFollowOpen.value||uvUnwrapOpen.value||uvCreateOpen.value||uvActivateOpen.value||uvPackOpen.value||uvAverageOpen.value||
     uvRenameOpen.value||uvPinOpen.value||uvResetOpen.value||materialCreateOpen.value||materialColorOpen.value||
     materialAttachOpen.value||materialCreateBindOpen.value||materialBindOpen.value||materialRemoveOpen.value||
     materialRenameOpen.value||materialLinkModeOpen.value||bisectOpen.value||stackPairOpen.value||namedBlendOpen.value||meshFormatExportOpen.value||gltfExportOpen.value||
     opSearchOpen.value||viewSaveOpen.value||slideVertexOpen.value||separateDialog.value||joinDialog.value||
     duplicateDialog.value||renameDialog.value||applyTransformDialog.value||originDialog.value||singleUserDialog.value||
     normalsDialog.value||splitDialog.value||bridgeDialog.value||fillDialog.value||gridFillOpen.value||
     vertexBevelOpen.value||individualExtrudeOpen.value||individualInsetOpen.value||checkerOpen.value||
     shrinkFattenOpen.value||triangulateDialog.value||triPairDialog.value||bakeBooleanDialog.value||
     bakeMirrorDialog.value||extrudeDialog.value||duplicateElementsDialog.value||shadeMenu.value||solidColorOpen.value||
     sphereOpen.value||extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||
     degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value||
     vertexCreaseOpen.value||intersectFacesOpen.value||fillHolesOpen.value||sharpnessAngleOpen.value||offsetLoopsOpen.value||unsubdivideOpen.value||edgeCreaseOpen.value||dissolveVerticesOpen.value||symmetrizeOpen.value||limitedDissolveOpen.value||
     sharpDialog.value||mirrorDialog.value||snapDialog.value||insetDialog.value||cursorDialog.value||
     weldDialog.value||dissolveDialog.value||dissolveFacesDialog.value||deleteDialog.value||boolPreviewDialog.value)return null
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
const canConnectVertexPairs=computed(()=>state.value?.connectVertexPairsEnabled===true&&
  canTopologyPreview.value&&mode.value==='v'&&!localTarget.value&&pendingFrame.value===null&&
  connectVertexPairsPreflight(mesh.value,sel.value))
function runConnectVertexPairs(){
  const scope=vertexMenuScope.value
  if(!canConnectVertexPairs.value||!scope)return false
  // Defer one tick so a selection/tool change before dispatch retires the intent.
  nextTick(()=>{if(sameDeleteScope(scope,vertexMenuScope.value)&&canConnectVertexPairs.value)
    edit('connect_vertex_pairs',{mode:'v',ids:[...scope.ids]},scope.object)})
  return true
}
const vertexMenuActions=computed(()=>vertexMenuAllowed(vertexMenuScope.value,{bevel:!!vertexBevelEligible.value.scope,
  connect:canConnectVertexPath.value,slide:canSlideVertex.value,smooth:canSmoothVertices.value,smoothLaplacian:canSmoothLaplacian.value,extrude:extrudeVertexMenuAvailable.value,crease:canVertexCrease.value,connectPairs:canConnectVertexPairs.value,blendShape:canBlendShape.value}))
function vertexMenuModalPresent(){return modePieModalPresent(false,'vertex')||vp?.hasGrab()}
function cancelVertexMenu(intent){if(vertexMenuRequest.value===intent)vertexMenuRequest.value=null}
// Connectivity diagnostics are computed lazily only while opening/using the
// Vertex menu, not on every ordinary edit-mode selection when it is closed.
watch([vertexMenuScope,vertexBevelEligible,canConnectVertexPath,canSlideVertex,canSmoothVertices,canSmoothLaplacian,extrudeVertexMenuAvailable,canVertexCrease,canConnectVertexPairs,vertexMenuModalPresent,camera,projection],()=>{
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
  if(kind==='BLEND_SHAPE')return runBlendShape()
  if(kind==='SCREW')return runScrew()
  if(kind==='EDGE_SPLIT')return runEdgeSplit()
  if(kind==='WIREFRAME')return runWireframe()
  if(kind==='INTERSECT_BOOLEAN')return runIntersectBoolean()
  if(kind==='SMOOTH_LAPLACIAN')return runSmoothLaplacian()
  if(kind==='SMOOTH')return runSmoothVertices()
  if(kind==='CREASE')return openVertexCrease()
  if(kind==='CONNECT_PAIRS')return runConnectVertexPairs()
  return false
}


// UI18: native Edge menu, deliberately scoped to a current explicit Edge selection.
const fillHolesOpen=ref(false),fillHolesSides=ref(1000),fillHolesDraft=shallowRef(null)
const canFillHoles=computed(()=>state.value?.fillHolesEnabled===true&&canTopologyPreview.value&&mode.value==='e'&&fillHolesPreflight(mesh.value,sel.value))
const fillHolesMatching=computed(()=>{const d=fillHolesDraft.value;return !!d&&canFillHoles.value&&d.revision===state.value?.revision&&d.object===name.value&&d.ids.length===sel.value.length&&d.ids.every((id,i)=>id===sel.value[i])})
function openFillHoles(){if(!canFillHoles.value||fillHolesOpen.value||modePieModalPresent(false,'fill-holes',true)||vp?.hasGrab())return false;fillHolesDraft.value={object:name.value,revision:state.value.revision,ids:[...sel.value]};fillHolesSides.value=1000;fillHolesOpen.value=true;return true}
function cancelFillHoles(){fillHolesOpen.value=false;fillHolesDraft.value=null}
function applyFillHoles(){if(!fillHolesMatching.value||!Number.isInteger(fillHolesSides.value)||fillHolesSides.value<3||fillHolesSides.value>1000){cancelFillHoles();return false}const d=fillHolesDraft.value,n=fillHolesSides.value;cancelFillHoles();return edit('fill_holes',{mode:'e',ids:[...d.ids],sides:n},d.object)}
watch(fillHolesMatching,ok=>{if(fillHolesOpen.value&&!ok)cancelFillHoles()},{flush:'sync'})




const sharpnessAngleOpen=ref(false),sharpnessAngle=ref(Math.PI/2),sharpnessExtend=ref(false),sharpnessDraft=shallowRef(null)
const canSharpnessAngle=computed(()=>state.value?.sharpnessByAngleEnabled===true&&canTopologyPreview.value&&mode.value==='e'&&sharpnessAnglePreflight(mesh.value,sel.value))
const sharpnessMatching=computed(()=>{const d=sharpnessDraft.value;return !!d&&canSharpnessAngle.value&&d.revision===state.value?.revision&&d.object===name.value&&d.ids.length===sel.value.length&&d.ids.every((id,i)=>id===sel.value[i])})
function openSharpnessAngle(){if(!canSharpnessAngle.value||sharpnessAngleOpen.value||modePieModalPresent(false,'sharpness-angle',true)||vp?.hasGrab())return false;sharpnessDraft.value={object:name.value,revision:state.value.revision,ids:[...sel.value]};sharpnessAngleOpen.value=true;return true}
function cancelSharpnessAngle(){sharpnessAngleOpen.value=false;sharpnessDraft.value=null}
function applySharpnessAngle(){if(!sharpnessMatching.value||!Number.isFinite(sharpnessAngle.value)||sharpnessAngle.value<0||sharpnessAngle.value>Math.PI){cancelSharpnessAngle();return false}const d=sharpnessDraft.value,a=sharpnessAngle.value,e=sharpnessExtend.value;cancelSharpnessAngle();return edit('sharpness_by_angle',{mode:'e',ids:[...d.ids],angle:a,extend:e},d.object)}
watch(sharpnessMatching,ok=>{if(sharpnessAngleOpen.value&&!ok)cancelSharpnessAngle()},{flush:'sync'})
const offsetLoopsOpen=ref(false),offsetCapEndpoint=ref(false),offsetLoopsDraft=shallowRef(null)
const canOffsetLoops=computed(()=>state.value?.offsetEdgeLoopsEnabled===true&&canTopologyPreview.value&&mode.value==='e'&&offsetEdgeLoopsPreflight(mesh.value,sel.value))
const offsetLoopsMatching=computed(()=>{const d=offsetLoopsDraft.value;return !!d&&canOffsetLoops.value&&d.revision===state.value?.revision&&d.object===name.value&&d.ids.length===sel.value.length&&d.ids.every((id,i)=>id===sel.value[i])})
function openOffsetLoops(){if(!canOffsetLoops.value||offsetLoopsOpen.value||modePieModalPresent(false,'offset-loops',true)||vp?.hasGrab())return false;offsetLoopsDraft.value={object:name.value,revision:state.value.revision,ids:[...sel.value]};offsetCapEndpoint.value=false;offsetLoopsOpen.value=true;return true}
function cancelOffsetLoops(){offsetLoopsOpen.value=false;offsetLoopsDraft.value=null}
function applyOffsetLoops(){if(!offsetLoopsMatching.value){cancelOffsetLoops();return false}const d=offsetLoopsDraft.value,c=offsetCapEndpoint.value;cancelOffsetLoops();return edit('offset_edge_loops',{mode:'e',ids:[...d.ids],capEndpoint:c},d.object)}
watch(offsetLoopsMatching,ok=>{if(offsetLoopsOpen.value&&!ok)cancelOffsetLoops()},{flush:'sync'})
const unsubdivideOpen=ref(false),unsubdivideIterations=ref(1),unsubdivideDraft=shallowRef(null)
const canUnsubdivide=computed(()=>state.value?.unsubdivideEnabled===true&&canTopologyPreview.value&&mode.value==='e'&&
  !localTarget.value&&pendingFrame.value===null&&unsubdividePreflight(mesh.value,sel.value))
const unsubdivideMatching=computed(()=>{const d=unsubdivideDraft.value
  return !!d&&canUnsubdivide.value&&d.revision===state.value?.revision&&d.object===name.value&&
    d.ids.length===sel.value.length&&d.ids.every((id,i)=>id===sel.value[i])})
watch(unsubdivideMatching,ok=>{if(unsubdivideOpen.value&&!ok){unsubdivideOpen.value=false;unsubdivideDraft.value=null;status.value='场景或选区已变化，未反细分'}},{flush:'sync'})
function openUnsubdivide(){
  if(!canUnsubdivide.value||unsubdivideOpen.value||modePieModalPresent(false,'unsubdivide',true)||vp?.hasGrab())return false
  unsubdivideDraft.value={object:name.value,revision:state.value.revision,ids:[...sel.value]}
  unsubdivideIterations.value=1;unsubdivideOpen.value=true;return true
}
function cancelUnsubdivide(){unsubdivideOpen.value=false;unsubdivideDraft.value=null}
function applyUnsubdivide(){
  if(!unsubdivideOpen.value||!unsubdivideMatching.value||![1,2].includes(unsubdivideIterations.value)){cancelUnsubdivide();return false}
  const d=unsubdivideDraft.value;cancelUnsubdivide()
  return edit('unsubdivide',{mode:'e',ids:[...d.ids],iterations:unsubdivideIterations.value},d.object)
}
const edgeMenu=ref(null),edgeMenuButton=shallowRef(null)
const edgeMenuScope=computed(()=>captureDeleteScope({enabled:canTopologyPreview.value&&mode.value==='e'&&
  !mesh.value?.objectHidden&&!localTarget.value&&pendingFrame.value===null,mesh:mesh.value,object:name.value,
  revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value,localTarget:localTarget.value,
  objectSelection:objectSelection.value,mode:mode.value,ids:sel.value}))
const edgeMenuActions=computed(()=>edgeMenuAllowed(edgeMenuScope.value,{extrude:canExtrude.value,bevel:canBevel.value,
  bridge:bridgeEdgeLoopsMenuAvailable.value||canBridgeRims.value,screw:canScrew.value,edgeSplit:canEdgeSplit.value,rotate:canRotateSelectedEdge.value,loop:!!loopContext.value,attribute:canEdgeCrease.value,flags:canEdgeSharp.value,unsubdivide:canUnsubdivide.value,sharpnessAngle:canSharpnessAngle.value,offsetLoops:canOffsetLoops.value,fillHoles:canFillHoles.value,freestyleEdge:freestyleEdgePreflight(mesh.value,sel.value),edgeCollapse:edgeCollapsePreflight(mesh.value,sel.value),subdivide:subdivideWireMenuAvailable.value,subdivideNative:subdivideMeshMenuAvailable.value}))
function edgeMenuModalPresent(){return modePieModalPresent(false,'edge')||vp?.hasGrab()}
function cancelEdgeMenu(intent){if(edgeMenuRequest.value===intent)edgeMenuRequest.value=null}
watch([edgeMenuScope,edgeMenuActions,canUnsubdivide,canSharpnessAngle,canOffsetLoops,canFillHoles,edgeMenuModalPresent,camera,projection],([scope,allowed,blocked,view,proj])=>{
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
  if(kind==='SUBDIVIDE')return subdivideMeshMenuAvailable.value?openSubdivideMesh():openSubdivideWire()
  if(kind==='EXTRUDE')return openExtrude()
  if(kind==='BEVEL')return openInset(host.value?.querySelector('canvas'),false,'bevel_edge')
  if(kind==='BRIDGE')return bridgeEdgeLoopsMenuAvailable.value?openBridgeEdgeLoops():openBridgeRims()
  if(kind==='SCREW')return runScrew()
  if(kind==='EDGE_SPLIT')return runEdgeSplit()
  if(kind==='ROTATE_CW'||kind==='ROTATE_CCW')return runRotateSelectedEdge(kind==='ROTATE_CCW')
  if(kind==='LOOP_CUT')return quickCut()
  if(kind==='MARK_FREESTYLE'||kind==='CLEAR_FREESTYLE'){
    if(!freestyleEdgePreflight(mesh.value,sel.value))return false
    return edit('freestyle_edge',{mode:'e',ids:[...sel.value],clear:kind==='CLEAR_FREESTYLE'},name.value)
  }
  if(kind==='EDGE_COLLAPSE'){
    if(!edgeCollapsePreflight(mesh.value,sel.value))return false
    return edit('edge_collapse',{mode:'e',ids:[...sel.value]},name.value)
  }
  if(kind==='BEVEL_WEIGHT')return openEdgeBevelWeight()
  if(kind==='CREASE')return openEdgeCrease()
  if(kind==='UNSUBDIVIDE')return openUnsubdivide()
  if(kind==='SHARPNESS_ANGLE')return openSharpnessAngle()
  if(kind==='OFFSET_LOOPS')return openOffsetLoops()
  if(kind==='FILL_HOLES')return openFillHoles()
  if(kind==='MARK_SEAM'||kind==='CLEAR_SEAM')return runEdgeSeam(kind==='MARK_SEAM')
  if(kind==='MARK_SHARP'||kind==='CLEAR_SHARP')return runEdgeSharp(kind==='MARK_SHARP')
  return false
}

// UI19: exact native Face menu order, existing validated routes only.
const intersectFacesOpen=ref(false),intersectSeparateMode=ref('ALL'),intersectThreshold=ref(0.0001),intersectSolver=ref('FAST'),intersectDraft=shallowRef(null)
// Ctrl+F may belong to the browser; face-domain header fallback shares the scope.
const faceMenu=ref(null),faceMenuButton=shallowRef(null)
const faceMenuScope=computed(()=>captureDeleteScope({enabled:canTopologyPreview.value&&mode.value==='f'&&
  !mesh.value?.objectHidden&&!localTarget.value&&pendingFrame.value===null,mesh:mesh.value,object:name.value,
  revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,workspace:workspace.value,localTarget:localTarget.value,
  objectSelection:objectSelection.value,mode:mode.value,ids:sel.value}))
const canConvexHull=computed(()=>state.value?.convexHullEnabled===true&&canTopologyPreview.value&&mode.value==='v'&&convexHullPreflight(mesh.value,sel.value))
function runConvexHull(){const scope={object:name.value,revision:state.value?.revision,ids:[...sel.value],mesh:mesh.value};if(!canConvexHull.value)return false;nextTick(()=>{if(canConvexHull.value&&scope.revision===state.value?.revision&&scope.object===name.value&&scope.mesh===mesh.value&&scope.ids.length===sel.value.length&&scope.ids.every((id,i)=>id===sel.value[i]))edit('convex_hull',{mode:'v',ids:[...scope.ids]},scope.object)});return true}
const canIntersectFaces=computed(()=>state.value?.intersectFacesEnabled===true&&canTopologyPreview.value&&mode.value==='f'&&intersectFacesPreflight(mesh.value,sel.value))
const intersectMatching=computed(()=>{const d=intersectDraft.value;return !!d&&canIntersectFaces.value&&d.revision===state.value?.revision&&d.object===name.value&&d.ids.length===sel.value.length&&d.ids.every((id,i)=>id===sel.value[i])})
function openIntersectFaces(){if(!canIntersectFaces.value||intersectFacesOpen.value||modePieModalPresent(false,'intersect-faces',true)||vp?.hasGrab())return false;intersectDraft.value={object:name.value,revision:state.value.revision,ids:[...sel.value]};intersectSeparateMode.value='ALL';intersectThreshold.value=0.0001;intersectSolver.value='FAST';intersectFacesOpen.value=true;return true}
function cancelIntersectFaces(){intersectFacesOpen.value=false;intersectDraft.value=null}
function applyIntersectFaces(){if(!intersectMatching.value||!['ALL','CUT','NONE'].includes(intersectSeparateMode.value)||!['FAST','EXACT'].includes(intersectSolver.value)||!Number.isFinite(intersectThreshold.value)||intersectThreshold.value<0||intersectThreshold.value>1){cancelIntersectFaces();return false}const d=intersectDraft.value,data={mode:'f',ids:[...d.ids],separate_mode:intersectSeparateMode.value,threshold:intersectThreshold.value,solver:intersectSolver.value};cancelIntersectFaces();return edit('intersect_faces',data,d.object)}
watch(intersectMatching,ok=>{if(intersectFacesOpen.value&&!ok)cancelIntersectFaces()},{flush:'sync'})
const canBeautifyFaces=computed(()=>state.value?.beautifyFacesEnabled===true&&
  canTopologyPreview.value&&mode.value==='f'&&!localTarget.value&&pendingFrame.value===null&&
  beautifyFacesPreflight(mesh.value,sel.value))
function runBeautifyFaces(){
  const scope=faceMenuScope.value
  if(!canBeautifyFaces.value||!scope)return false
  nextTick(()=>{if(sameDeleteScope(scope,faceMenuScope.value)&&canBeautifyFaces.value)
    edit('beautify_faces',{mode:'f',ids:[...scope.ids]},scope.object)})
  return true
}
const faceMenuActions=computed(()=>faceMenuAllowed(faceMenuScope.value,{extrude:canExtrude.value,
  extrudeNormals:!!extrudeNormalsEligible.value.scope,individualExtrude:!!individualExtrudeEligible.value.scope,
  inset:canInset.value,poke:canPokeFaces.value,triangulate:canTriangulateFaces.value,triPair:canJoinTriPair.value,beautify:canBeautifyFaces.value,
  solidify:!!solidifyFacesEligible.value.scope,shade:canFaceShading.value,intersect:canIntersectFaces.value,wireframe:canWireframe.value,intersectBoolean:canIntersectBoolean.value,gridFill:!!gridFillEligible.value.scope,convexHull:false,freestyleFace:freestyleFacePreflight(mesh.value,sel.value),averageNormals:averageNormalsPreflight(mesh.value,sel.value)}))
function faceMenuModalPresent(){return modePieModalPresent(false,'face')||vp?.hasGrab()}
function cancelFaceMenu(intent){if(faceMenuRequest.value===intent)faceMenuRequest.value=null}
watch([faceMenuScope,faceMenuActions,canBeautifyFaces,canIntersectFaces,faceMenuModalPresent,camera,projection],([scope,allowed,blocked,view,proj])=>{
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
  if(kind==='WIREFRAME')return runWireframe()
  if(kind==='INTERSECT_BOOLEAN')return runIntersectBoolean()
  if(kind==='BEAUTIFY_FILL')return runBeautifyFaces()
  if(kind==='INTERSECT')return openIntersectFaces()
  if(kind==='CONVEX_HULL')return runConvexHull()
  if(kind==='TRIANGULATE')return openTriangulateFaces()
  if(kind==='TRIS_TO_QUADS')return openJoinTriPair()
  if(kind==='SOLIDIFY')return openSolidifyFaces()
  if(kind==='FILL_GRID')return openGridFill()
  if(kind==='MARK_FREESTYLE_FACE'||kind==='CLEAR_FREESTYLE_FACE'){
    if(!freestyleFacePreflight(mesh.value,sel.value))return false
    return edit('freestyle_face',{mode:'f',ids:[...sel.value],clear:kind==='CLEAR_FREESTYLE_FACE'},name.value)
  }
  if(kind==='AVERAGE_NORMALS'){
    if(!averageNormalsPreflight(mesh.value,sel.value))return false
    return edit('average_normals',{mode:'f',ids:[...sel.value],averageType:'CUSTOM_NORMAL',weight:50,threshold:.01},name.value)
  }
  if(kind==='SHADE_SMOOTH'||kind==='SHADE_FLAT')return runFaceShading(kind==='SHADE_SMOOTH')
  return false
}

// CORE13 explicit object-delete confirmation; CORE14 material preserve uses a separate proof and explicit policy.
// Material-preserve capability is withheld when either kill switch is active.
// Separate from mesh-element X menu.
const objectDeleteSession=shallowRef(null),objectDeleteProof=shallowRef(null),objectDeleteStage=ref('')
const objectDeleteGeneration=ref(0),objectDeleteSequence=ref(0)
let objectDeleteReceiptGeneration=0
function objectDeleteCompeting(allowSearch=false,allowObjectContext=false){
  return collapseOpen.value||deleteLoopBusy.value||!!wirePreviewOwner.value||(!allowObjectContext&&objectContextRequest.value)||pointerAddRequest.value||pointerAddMenu.value?.isOpen()||viewPieRequest.value||pivotPieRequest.value||mergeMenuRequest.value||
    deleteMenuRequest.value||similarMenuRequest.value||edgeMenuRequest.value||faceMenuRequest.value||vertexMenuRequest.value||areaDialog.value||edgeLengthDialog.value||edgeDirectionDialog.value||edgeFaceCountDialog.value||
    addDialog.value||primitiveHeightDraft.value||regionPending.value||modelingMenu.value||meshContextOpen.value||dimensionDialog.value||itemCenterDialog.value||bySidesDialog.value||
    uvSmartOpen.value||uvProjectionOpen.value||uvLightmapOpen.value||uvViewProjectOpen.value||uvFollowOpen.value||uvUnwrapOpen.value||uvCreateOpen.value||uvActivateOpen.value||uvPackOpen.value||uvAverageOpen.value||uvRenameOpen.value||uvPinOpen.value||uvResetOpen.value||
    materialCreateOpen.value||materialColorOpen.value||materialAttachOpen.value||materialCreateBindOpen.value||materialBindOpen.value||materialRemoveOpen.value||materialRenameOpen.value||materialLinkModeOpen.value||
    duplicatePlacement.value||extrudeGesture.value||insetGesture.value||slideVertexGesture.value||proportionalSession.value||knifeScope.value||
    insetActive.value||extrudeActive.value||slideVertexActive.value||duplicateElementsActive.value||
    bisectOpen.value||stackPairOpen.value||namedBlendOpen.value||meshFormatExportOpen.value||gltfExportOpen.value||(!allowSearch&&opSearchOpen.value)||viewSaveOpen.value||slideVertexOpen.value||separateDialog.value||joinDialog.value||
    duplicateDialog.value||renameDialog.value||applyTransformDialog.value||originDialog.value||singleUserDialog.value||normalsDialog.value||splitDialog.value||bridgeDialog.value||fillDialog.value||
    gridFillOpen.value||vertexBevelOpen.value||individualExtrudeOpen.value||individualInsetOpen.value||checkerOpen.value||shrinkFattenOpen.value||triangulateDialog.value||triPairDialog.value||
    bakeBooleanDialog.value||bakeMirrorDialog.value||extrudeDialog.value||duplicateElementsDialog.value||shadeMenu.value||solidColorOpen.value||sphereOpen.value||
    extrudeNormalsOpen.value||splitNonplanarOpen.value||deleteLooseOpen.value||degenerateDissolveOpen.value||solidifyFacesOpen.value||spinWireOpen.value||outsetOpen.value||
    vertexCreaseOpen.value||intersectFacesOpen.value||fillHolesOpen.value||sharpnessAngleOpen.value||offsetLoopsOpen.value||unsubdivideOpen.value||edgeCreaseOpen.value||dissolveVerticesOpen.value||symmetrizeOpen.value||limitedDissolveOpen.value||sharpDialog.value||mirrorDialog.value||snapDialog.value||insetDialog.value||cursorDialog.value||weldDialog.value||dissolveDialog.value||dissolveFacesDialog.value||deleteDialog.value||boolPreviewDialog.value||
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
watch(()=>[state.value?.revision,vertexGroupDocumentEpoch.value,workspace.value,display.value,objectSelection.value,readOnlyObject.value,online.value,busy.value,previewing.value,inCamera.value,numericTransform.value,localTarget.value,pendingFrame.value,tool.value],()=>refImageController.observe(),{flush:'sync'})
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
watchWireScope('subdivideMeshEnabled',interruptSubdivideMesh)
watchWirePeer('subdivide-mesh',interruptSubdivideMesh)
watchWireScope('bridgeEdgeLoopsEnabled',interruptBridgeEdgeLoops)
watchWirePeer('bridge-edge-loops',interruptBridgeEdgeLoops)
watchWireScope('subdivideWireEnabled',interruptSubdivideWire)
watchWireScope('extrudeVertexEnabled',interruptExtrudeVertex)
watchWirePeer('subdivide-wire',interruptSubdivideWire)
watchWirePeer('extrude-vertex',interruptExtrudeVertex)
watch([extrudeVertexAxis,extrudeVertexDistance],()=>{if(extrudeVertexState.value.phase!=='idle')interruptExtrudeVertex()},{flush:'sync'})
watch(busy,()=>{bridgeEdgeLoopsController.observe();subdivideWireController.observe();extrudeVertexController.observe();subdivideMeshController.observe()},{flush:'sync'})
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
  interruptWirePreviews();closeSubdivideWire();closeExtrudeVertex();closeBridgeEdgeLoops();closeSubdivideMesh()
  window.removeEventListener('blur',interruptDeleteLoop)
  window.removeEventListener('resize',interruptDeleteLoop)
  deleteLoopGeneration.value++;closeDeleteLoop()
  window.removeEventListener('blur',interruptCollapse)
  window.removeEventListener('resize',interruptCollapse)
  collapseGeneration.value++;closeCollapse()
})

function lassoSelectionState({menu=false}={}){
  if(display.value==='object'){
    if(!online.value||busy.value||previewing.value||inCamera.value||localTarget.value||numericTransform.value||
      objectDeleteOpen.value||!['select','lasso'].includes(tool.value)||shading.value!=='SOLID'||vp?.hasGrab()||
      vp?.isCircleSelecting()||(!menu&&(opSearchOpen.value||menubarValue.value))||shadeMenu.value||
      snapDialog.value||cursorDialog.value||!objectCircleRows.value)return null
    return {epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,object:name.value,mode:'object',
      xray:xray.value,workspace:workspace.value,tool:tool.value,active:objectSelection.value.active,origins:objectCircleRows.value}
  }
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
function canLassoTool(){return (display.value==='object'||xray.value)&&tool.value==='select'&&!!lassoSelectionState({menu:true})}
// Blender's persistent tool is CLICK_DRAG, not the menu's one-shot Lasso.
// Full SET/ADD/SUB is supported only for ordinary object origins and X-Ray
// edit geometry; the existing SOLID edit Ctrl+RMB shortcut stays separate.
function activateSelectLasso(){
  if(!canLassoTool())return
  selectBoxTool.value=false;selectCircleTool.value=false;selectLassoTool.value=true
  status.value=(display.value==='object'?'持续原点套索':'持续穿透套索')+'：单击普通选择，左键拖出闭合路径按顶栏模式，Shift 加选，Ctrl 减选；松开后保留工具 · 未写入存档'
  host.value?.querySelector('canvas')?.focus({preventScroll:true})
}
function persistentLassoAvailable(){return selectLassoTool.value&&canLassoTool()}
const selectionToolActive=computed(()=>selectBoxTool.value&&['select','box'].includes(tool.value)?'box':
  selectCircleTool.value&&['select','circle'].includes(tool.value)?'circle':
  selectLassoTool.value&&['select','lasso'].includes(tool.value)?'lasso':tool.value==='select'?'select':null)
const selectionToolEnabled=computed(()=>({select:true,box:canSelectBoxTool.value,circle:canCircleSelect(),lasso:canLassoTool()}))
// Native X-Ray point and face iterators skip clipped/hidden elements.
// Edge AND has a different first-pass/partial-fallback contract, and the
// earlier Solid picking isn't a complete native visibility ID proof.
function selectionCombineAllowed(){
  return display.value==='object'||display.value==='edit'&&xray.value&&shading.value==='SOLID'&&
    ['v','f'].includes(mode.value)&&!mesh.value?.modifierInfo?.length&&
    [mesh.value?.vertices?.length,mesh.value?.edges?.length,mesh.value?.faces?.length].every(n=>Number.isSafeInteger(n)&&n<=8000)&&
    Number.isSafeInteger(mesh.value?.tri?.length)&&mesh.value.tri.length<=12000
}
function effectiveSelectionMode(id){
  const value=selectionToolModes.value[id]
  return COMBINE_MODES.includes(value)&&!selectionCombineAllowed()?'SET':value
}
function changeSelectionToolMode(value){
  const id=selectionToolActive.value
  if(!['box','circle','lasso'].includes(id)||tool.value!=='select'||!selectionToolEnabled.value[id]||!(SELECTION_MODES.includes(value)||id!=='circle'&&selectionCombineAllowed()&&COMBINE_MODES.includes(value)))return
  selectionToolModes.value[id]=value
  host.value?.querySelector('canvas')?.focus({preventScroll:true})
}
function switchSelectionTool(id){
  if(!selectionToolEnabled.value[id])return
  const actions={select:activateSelectionTool,box:activateSelectBox,circle:activateSelectCircle,lasso:activateSelectLasso}
  actions[id]?.()
  host.value?.querySelector('canvas')?.focus({preventScroll:true})
}
watch(tool,value=>{if(value!=='select'&&value!=='lasso')selectLassoTool.value=false},{flush:'sync'})
watch([display,workspace],()=>{selectLassoTool.value=false},{flush:'sync'})
watch(xray,value=>{if(display.value==='edit'&&!value)selectLassoTool.value=false},{flush:'sync'})
function startLassoTool(){
  if(!canLassoTool())return false
  tool.value='lasso'
  host.value?.querySelector('canvas')?.focus({preventScroll:true})
  status.value=(display.value==='object'?'物体原点套索：左键替换，Shift左键加，Ctrl左键减':'穿透套索替换：左键拖出简单闭合路径')+'，松开确认，Esc 取消 · 未写入存档'
  return true
}
function acceptLassoSelection(result,detail){
  const scope=lassoSelectionState()
  if(!scope||knifeModalPresent())return
  if(scope.mode==='object'){
    const current=objectSelection.value,allowed=new Set([...scope.origins.map(o=>o.name),...current.selected])
    if(!Array.isArray(result?.selected)||new Set(result.selected).size!==result.selected.length||
      !result.selected.every(n=>allowed.has(n)))return
    void applyObjectSelection({active:current.active,selected:result.selected})
    status.value='物体套索 · 已选 '+result.selected.length+' 个对象 · 未写入存档'
    return
  }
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
watch(()=>[lassoSelectionState(),[...sel.value],[...meshPickHistory.value],objectSelection.value],()=>{
  vp?.checkLassoSelect()
  if(tool.value==='lasso'&&!lassoSelectionState())cancelLassoTool()
},{flush:'sync'})


// UI21: source-aligned Object context menu. Plain RMB retains existing
// selection; all enabled rows route to the original preview/confirm paths.
const objectContextMenu=ref(null)
function objectContextBlocked(reactiveOnly=false,topSnap=false){
  return !!((topSnap?!['object','ov-compact'].includes(menubarValue.value)||objectContextRequest.value:menubarValue.value)||
    modePieModalPresent(false,'object-context',reactiveOnly)||vp?.hasGrab())
}
function objectContextRoutePredicates(){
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
  const originGeometry=base&&canApplyTransform.value&&Array.isArray(m.rotation)&&m.rotation.every(Number.isFinite)&&
    Array.isArray(m.scale)&&m.scale.length===3&&m.scale.every(v=>Number.isFinite(v)&&v>=1e-5&&v<=10000)
  const origin=originGeometry&&originMoved
  // The real native Cursor to Selected accepts the explicit current scene pivot.
  // The browser synthetic pivot fallback is not evidence.
  const snap=target&&!localTarget.value&&canPlaceCursor.value&&
    Array.isArray(cursor)&&cursor.length===3&&cursor.every(v=>Number.isFinite(v)&&Math.abs(v)<=10000)
  return {JOIN:!!join,DUPLICATE:!!duplicate,DUPLICATE_LINKED:!!duplicate,
    RENAME:!!(single&&canRename.value&&!readOnlyObject.value&&!modelLocked.value),ORIGIN_CURSOR:!!origin,ORIGIN_GEOMETRY:!!originGeometry,GEOMETRY_ORIGIN:!!originGeometry,ORIGIN_CENTER_OF_MASS:!!(originGeometry&&m.count[2]>0),ORIGIN_CENTER_OF_VOLUME:!!(originGeometry&&canOriginToVolume()),
    DELETE:!!captureObjectDeleteScope(objectDeleteLiveState(false,false,true)),
    SNAP_CURSOR_ORIGIN:!!(!localTarget.value&&originAvailable.value),SNAP_CURSOR_GRID:!!cursorGridAvailable.value,
    SNAP_SELECTION_GRID:!!(unitGridScopeAvailable.value&&objectSnapToGridAvailable(selection,rows)),
    SNAP_CURSOR_SELECTED:!!(!localTarget.value&&canPlaceCursor.value&&objectCursorToSelectedAvailable(selection,rows,
      state.value?.transformPivot?.mode,state.value?.cursorObjectSelectedAvailable)),SNAP_CURSOR_ACTIVE:!!snap,
    SNAP_SELECTION_ACTIVE:!!(target&&!localTarget.value&&canPlaceCursor.value&&objectSnapToActiveAvailable(selection,rows)),
    SNAP_SELECTION_CURSOR:!!(snap&&objectSnapToCursorIndividualAvailable(selection,rows)),
    SNAP_SELECTION_CURSOR_OFFSET:!!(snap&&objectSnapKeepOffsetAvailable(selection,rows,state.value?.transformPivot?.mode,state.value?.cursorObjectSelectedAvailable))}
}
function captureObjectContextScope(topSnap=false){
  return captureObjectContext({enabled:!!(state.value&&online.value&&!busy.value&&
    !previewing.value&&pendingFrame.value===null&&!inCamera.value&&!numericTransform.value&&!objectContextBlocked(true,topSnap)),
    display:display.value,tool:tool.value,revision:state.value?.revision,epoch:vertexGroupDocumentEpoch.value,
    workspace:workspace.value,camera:camera.value,projection:projection.value,localTarget:localTarget.value,
    selection:objectSelection.value,objects:state.value?.objects,allowed:objectContextRoutePredicates(),
    nativePivotMode:state.value?.transformPivot?.mode})
}
const objectContextScope=computed(()=>captureObjectContextScope())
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
async function acceptObjectContext(kind,intent){
  if(!intent||objectContextRequest.value!==intent)return false
  await nextTick()
  if(objectContextRequest.value!==intent)return false
  // Re-capture at call time, even if shallow source metadata was replaced
  // in place; a cached computed scope is not sufficient write authority.
  const scope=captureObjectContextScope()
  const childRoutes=['ORIGIN_CURSOR','ORIGIN_GEOMETRY','GEOMETRY_ORIGIN','ORIGIN_CENTER_OF_MASS','ORIGIN_CENTER_OF_VOLUME'].includes(kind)?objectContextOriginAllowed:
    ['SNAP_CURSOR_ORIGIN','SNAP_CURSOR_GRID','SNAP_SELECTION_GRID','SNAP_CURSOR_SELECTED','SNAP_CURSOR_ACTIVE','SNAP_SELECTION_ACTIVE','SNAP_SELECTION_CURSOR','SNAP_SELECTION_CURSOR_OFFSET'].includes(kind)?objectContextSnapAllowed:objectContextAllowed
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
  if(kind==='ORIGIN_CURSOR')return openOriginToCursor()
  if(kind==='ORIGIN_GEOMETRY')return openOriginToGeometry()
  if(kind==='GEOMETRY_ORIGIN')return openGeometryToOrigin()
  if(kind==='ORIGIN_CENTER_OF_MASS')return openOriginToSurface()
  if(kind==='ORIGIN_CENTER_OF_VOLUME')return openOriginToVolume()
  if(kind==='DELETE')return openObjectDelete()
  // SNAP is a parent, never a command. Only a verified child commits
  // existing cursor_place targets using the exact frozen selection.
  return writeObjectSnap(kind,intent.scope)
}
function writeObjectSnap(kind,scope){
  if(kind==='SNAP_CURSOR_ORIGIN')return edit('cursor_to_world_origin',{})
  if(kind==='SNAP_CURSOR_GRID')return edit('cursor_to_grid',{})
  if(kind==='SNAP_SELECTION_GRID')return edit('objects_to_grid',{objects:[...scope.selected],active:scope.active})
  if(kind==='SNAP_CURSOR_SELECTED')return edit('cursor_to_objects_selected',{objects:[...scope.selected]})
  if(kind==='SNAP_CURSOR_ACTIVE')return edit('cursor_place',{target:'OBJECT_ACTIVE',active:scope.active,objects:[...scope.selected]})
  if(kind==='SNAP_SELECTION_ACTIVE')return edit('objects_to_active',{objects:[...scope.selected],active:scope.active})
  if(kind==='SNAP_SELECTION_CURSOR')return edit('objects_to_cursor_individual',{objects:[...scope.selected],active:scope.active})
  if(kind==='SNAP_SELECTION_CURSOR_OFFSET')return edit('objects_to_cursor_keep_offset',{objects:[...scope.selected],active:scope.active})
  return false
}

// Object → Snap uses the same native-checked scope and dispatch as RMB.
// Only the currently opened Object menu and its own submenu are exempt
// from the competing-menu guard. Closing/replacing the scope retires it.
const topSnapIntent=shallowRef(null)
let topSnapReturnFocus=null
function returnTopSnapFocus(event){
  const canvas=topSnapReturnFocus
  topSnapReturnFocus=null
  if(!canvas?.isConnected)return
  event.preventDefault()
  canvas.focus({preventScroll:true})
}
function updateTopSnap(open){
  topSnapIntent.value=null
  if(!open)return
  const scope=captureObjectContextScope(true),canvas=host.value?.querySelector('canvas')
  if(!scope||!canvas)return
  topSnapIntent.value=Object.freeze({scope,canvas,state:state.value,mesh:mesh.value,selection:objectSelection.value,
    name:name.value,scene:state.value?.scene,frame:state.value?.frame})
}
const topSnapAllowed=computed(()=>objectContextSnapAllowed(topSnapIntent.value?.scope))
watch(()=>topSnapIntent.value?[captureObjectContextScope(true),state.value,mesh.value,objectSelection.value,name.value,host.value]:null,live=>{
  if(topSnapIntent.value&&!sameObjectContextIntent(topSnapIntent.value,live?.[0]??null))topSnapIntent.value=null
},{flush:'sync'})
function chooseTopSnap(kind){
  const intent=topSnapIntent.value,scope=captureObjectContextScope(true)
  const competing=globalThis.document?.querySelector('[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"],[role="menu"][data-state="open"]:not(.object-menubar-menu):not(.object-menubar-snap):not(.object-viewport-compact)')
  const valid=!!(intent&&!competing&&sameObjectContextIntent(intent,scope)&&
    objectContextSnapAllowed(intent.scope).includes(kind)&&objectContextSnapAllowed(scope).includes(kind))
  topSnapIntent.value=null
  if(!valid)return false
  topSnapReturnFocus=intent.canvas
  menubarValue.value=''
  return writeObjectSnap(kind,scope)
}


// Two actual Reka menubars, one exclusive menu owner. Closing a hidden
// root never clears an active menu in the other root.
const objectViewportMenuKeys=new Set(['ov-view','ov-select','ov-add','object','ov-compact'])
const globalMenubarModel=computed({
  get:()=>objectViewportMenuKeys.has(menubarValue.value)?'':menubarValue.value,
  set:value=>{if(value||!objectViewportMenuKeys.has(menubarValue.value))menubarValue.value=value||''}
})
const objectViewportMenubarModel=computed({
  get:()=>objectViewportMenuKeys.has(menubarValue.value)?menubarValue.value:'',
  set:value=>{if(value||objectViewportMenuKeys.has(menubarValue.value))menubarValue.value=value||''}
})
watch(display,()=>{menubarValue.value=''})
// Blender 4.3.2 VIEW3D_MT_editor_menus: common View, and the existing
// mesh-add list (direct in Edit Mesh, nested under Add → Mesh in Object mode).
const viewportMenuRow=(id,label,enabled,run,shortcut='',focus=true)=>({id,label,enabled:!!enabled,run,shortcut,focus})
const viewportMenuSep=id=>({id,separator:true})
const viewportMenuBranch=(id,label,children,extra={})=>({id,label,children,...extra})
const viewportPrimitiveRows=computed(()=>{
  const editing=display.value==='edit'
  const allowed=online.value&&!busy.value&&!previewing.value&&!modelLocked.value&&(!editing||writable.value)
  return primitives.filter(([kind])=>!editing||kind!=='empty').flatMap(([kind,label])=>{
    const item=viewportMenuRow('add-'+kind,label,allowed,()=>shape(kind))
    return kind==='grid'||kind==='empty'?[viewportMenuSep('add-sep-'+kind),item]:[item]
  })
})
const viewportViewRows=computed(()=>[
    viewportMenuRow('show-toolbar',viewportRegions.value.toolbar?'隐藏视口工具栏':'显示视口工具栏',canToggleViewportRegions.value,()=>toggleViewportRegion('toolbar'),'T'),
    viewportMenuRow('show-sidebar',showViewportSidebar.value?'隐藏视口侧栏':'显示视口侧栏',canToggleViewportRegions.value,()=>toggleViewportRegion('sidebar'),'N'),
    viewportMenuSep('view-sep-1'),
    viewportMenuRow('frame-selected','框入选中',canFrameViewport.value,()=>frameSelectedMeshes(),'Num.'),
    viewportMenuRow('frame-all','框入可见网格',canFrameViewport.value,frameAllMeshes,'Home'),
    viewportMenuRow('projection','透视／正交',true,toggleProjection,'Num5'),
    viewportMenuRow('local-view',localTarget.value?'退出局部视图':'切换局部视图',!!localTarget.value||localEligible.value,toggleLocalView,'Num/'),
    viewportMenuSep('view-sep-2'),
    viewportMenuBranch('cameras','相机',[viewportMenuRow('camera-toggle',inCamera.value?'返回原视口':'场景相机取景',inCamera.value||!!frameCamera.value&&!localTarget.value&&!numericTransform.value,toggleSceneCamera,'Num0')]),
    viewportMenuBranch('viewpoint','视角',axisViewGroups.flatMap((pair,i)=>[...(i?[viewportMenuSep('view-axis-sep-'+i)]:[]),...pair.map(([key,label,_aliases,shortcut])=>viewportMenuRow('view-'+key,label,!numericTransform.value,()=>setCam(key),shortcut))])),
    viewportMenuRow('view-iso','45° 用户视角',!numericTransform.value,()=>setCam('iso')),
    viewportMenuSep('view-sep-3'),
    viewportMenuRow('quad-view','四视图 · 仅导航',canOpenQuadView.value,toggleQuadView,'Ctrl+Alt+Q'),
    viewportMenuRow('maximize',maxViewport.value?'恢复分栏':'最大化 3D 视口',canMaximizeView.value,toggleMaxViewport,'Ctrl+Space'),
    viewportMenuRow('reset-panels',panels.value.source?'恢复 Blender 原始分栏':'重置网页分栏',true,resetPanels),
    viewportMenuRow('restore-native','恢复 Blender 原生视角',true,restoreNative),
    viewportMenuRow('save-view','保存当前视角到 Blender',canSaveView.value,openViewSave,'',false)
  ])

const objectViewportGroups=computed(()=>{
  const row=viewportMenuRow,sep=viewportMenuSep,branch=viewportMenuBranch
  const disabled=(id,label)=>({id,label,enabled:false,unimplemented:true})
  const primitivesRows=viewportPrimitiveRows.value
  const viewRows=viewportViewRows.value
  const selectTypeRows=[
    ...objectSelectTypeRows.map((item,i)=>item===null?sep('select-type-sep-'+i):
      objectSelectTypeSupported(item[0])?row('select-type-'+item[0],item[1],canSelectObjectType(item[0]),()=>selectObjectType(item[0])):
      disabled('select-type-'+item[0],item[1])),
    sep('select-type-extend-divider'),
    row('select-type-extend-label','扩展选区（网页附加）',false),
    ...objectSelectTypeRows.filter(item=>item&&objectSelectTypeSupported(item[0])).map(([kind,label])=>
      row('select-type-extend-'+kind,'扩展 · '+label,canSelectObjectType(kind),()=>selectObjectType(kind,true)))
  ]
  const selectGroupedRows=[
    ...groupedRows.map(([kind,label])=>groupedTypeSupported(kind)?
      row('select-grouped-'+kind,label,canSelectObjectGrouped(kind),()=>selectObjectGrouped(kind)):
      disabled('select-grouped-'+kind,label)),
    sep('select-grouped-extend-divider'),row('select-grouped-extend-label','扩展选区（网页附加）',false),
    ...groupedRows.filter(([kind])=>groupedTypeSupported(kind)).map(([kind,label])=>
      row('select-grouped-extend-'+kind,'扩展 · '+label,canSelectObjectGrouped(kind),()=>selectObjectGrouped(kind,true)))
  ]
  const selectLinkedRows=[
    row('select-linked-data','物体数据',canSelectLinkedData(),()=>selectObjectLinkedData()),
    row('select-linked-material','材质',canSelectLinkedMaterial(),()=>selectObjectLinkedMaterial()),disabled('select-linked-collection','集合'),
    disabled('select-linked-particle','粒子系统'),disabled('select-linked-library','库'),
    disabled('select-linked-library-data','库（物体数据）'),
    sep('select-linked-extend-divider'),row('select-linked-extend-label','扩展选区（网页附加）',false),
    row('select-linked-extend-data','扩展 · 物体数据',canSelectLinkedData(),()=>selectObjectLinkedData(true)),
    row('select-linked-extend-material','扩展 · 材质',canSelectLinkedMaterial(),()=>selectObjectLinkedMaterial(true))
  ]
  const selectRows=[
    row('select-all','全选',canInvertObjectSelection.value,selectAll,'A'),
    row('select-none','取消全选',canInvertObjectSelection.value,deselectAll,'Alt+A'),
    row('select-invert','反选',canInvertObjectSelection.value,invertCurrentObjectSelection,'Ctrl+I'),
    sep('select-sep-1'),row('select-box','框选',canObjectBox.value,boxTool,'B'),row('select-circle','刷选',canCircleSelect(),startCircleSelect,'C'),row('select-lasso','套索选择',canLassoTool(),startLassoTool,'Ctrl+右键'),
    sep('select-sep-2'),{...row('select-camera','选择活动相机',!!cameraSelectionTarget(),chooseActiveCamera),title:cameraSelectionTarget()?.name||'当前参考视口没有可见、可选的原生相机'},{...row('select-mirror','镜像选择',canSelectObjectMirror(),()=>chooseObjectMirror()),title:'按原生左右名称和编号选择，不按空间位置'},row('select-mirror-extend','扩展 · 镜像选择（网页附加）',canSelectObjectMirror(),()=>chooseObjectMirror(true)),disabled('select-random','随机选择'),
    sep('select-sep-3'),disabled('select-more-less','扩大／缩小选择'),sep('select-sep-4'),
    branch('select-type','按类型全选',selectTypeRows,{contentClass:'object-select-type-menu',ariaLabel:'按类型全选 Select by Type'}),branch('select-grouped','成组选择',selectGroupedRows,{contentClass:'object-select-grouped-menu',ariaLabel:'成组选择 Select Grouped'}),branch('select-linked','相连选择',selectLinkedRows,{ariaLabel:'相连选择 Select Linked',contentClass:'object-select-linked-menu'}),row('select-pattern','按模式选择…',canSelectObjectPattern(),openObjectPattern,'',false)
  ]
  const objectRows=[
    branch('transform','变换',[row('move','移动',objectGrabEligible(),()=>launchObjectGrabFromMenu('move'),'G',false),
      row('rotate','旋转',objectGrabEligible('rotate'),()=>launchObjectGrabFromMenu('rotate'),'R',false),
      row('scale','缩放',objectGrabEligible('scale'),()=>launchObjectGrabFromMenu('scale'),'S',false)]),
    branch('origin','设置原点',objectContextOriginRows.map(item=>({...row(item.kind,item.label,item.kind==='ORIGIN_CENTER_OF_VOLUME'?canOriginToVolume():item.kind==='ORIGIN_CENTER_OF_MASS'?canOriginToSurface():['ORIGIN_GEOMETRY','GEOMETRY_ORIGIN'].includes(item.kind)?canOriginToGeometry():item.kind==='ORIGIN_CURSOR'?canApplyTransform.value:false,item.kind==='ORIGIN_CENTER_OF_VOLUME'?openOriginToVolume:item.kind==='ORIGIN_CENTER_OF_MASS'?openOriginToSurface:item.kind==='GEOMETRY_ORIGIN'?openGeometryToOrigin:item.kind==='ORIGIN_GEOMETRY'?openOriginToGeometry:openOriginToCursor,'',false),title:item.english,unimplemented:!item.route})),{ariaLabel:'设置原点 Set Origin'}),
    branch('snap','吸附',objectContextSnapRows.flatMap(item=>[
      ...(item.separator?[sep('object-snap-sep')]:[]),
      {...row(item.kind,item.label,topSnapAllowed.value.includes(item.kind),()=>chooseTopSnap(item.kind),'',false),title:item.english,unimplemented:!item.route}
    ]),{contentClass:'object-menubar-snap',ariaLabel:'吸附 Snap'}),
    sep('object-sep-1'),
    row('duplicate','独立复制对象',canDuplicate.value&&!localTarget.value,()=>openDuplicate(),'Shift+D',false),
    row('duplicate-linked','创建共享网格副本',canDuplicate.value&&!localTarget.value,()=>openDuplicate(true),'Alt+D',false),
    row('join','合并为活动对象',!!joinPair.value,openJoin,'Ctrl+J',false),
    row('apply','应用对象变换',canApplyTransform.value,openApplyTransform,'Ctrl+A',false),
    row('rename','重命名对象',canRename.value,openRename,'F2',false),
    sep('object-sep-2'),
    row('single-user','解除选中对象的网格共享',canMakeSingleUser.value,openSingleUserMesh,'',false),
    row('boolean','快速布尔（两个所选网格）',!!quickBoolPair.value,()=>openQuickDifference(),'',false),
    sep('object-sep-3'),
    branch('showhide','显示／隐藏',[
      row('hide-selected','隐藏所选对象',canHideObjects.value,hideSelectedObjects,'H'),
      row('hide-unselected','隐藏未选网格',canHideUnselectedObjects.value,hideUnselectedObjects,'Shift+H'),
      row('reveal','显示隐藏对象',canRevealObjects.value,revealHiddenObjects,'Alt+H')]),
    ...(state.value?.objectDeleteEnabled===true?[row('delete-object',objectDeleteScope.value?.material?'删除对象并保留材质（Fake User）…':'删除对象…',!!objectDeleteScope.value,launchObjectDeleteFromMenu,'X / Delete',false)]:[])
  ]
  return [
    {id:'ov-view',label:'视图',items:viewRows},
    {id:'ov-select',label:'选择',items:selectRows},
    {id:'ov-add',label:'添加',items:[branch('mesh-add','网格',primitivesRows),disabled('add-curve','曲线'),disabled('add-surface','曲面'),disabled('add-metaball','融球'),disabled('add-text','文本'),disabled('add-volume','体积'),disabled('add-grease-pencil','蜡笔'),sep('add-sep-types'),disabled('add-armature','骨架'),disabled('add-lattice','晶格'),disabled('add-empty-object','空物体'),branch('add-image','图像',[row('add-reference-image','参考',referenceImageAddAvailable.value,()=>openReferenceImage('add','REFERENCE'),' ',false),row('add-background-image','背景',referenceImageAddAvailable.value,()=>openReferenceImage('add','BACKGROUND'),' ',false)]),disabled('add-light','灯光'),disabled('add-camera','相机')]},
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

const opCatalog=computed(()=>{
  const rows=[]
  function add(id,label,aliases,path,enabled,run,shortcut='',help=''){
    rows.push({id,label,aliases,path,enabled,run,shortcut,help})
  }
  const editMesh=canTopologyPreview.value
  if(display.value==='object'){
    add('select-object-mirror','镜像选择',['Select Mirror','Mirror Object Selection'],'选择',canSelectObjectMirror(),()=>chooseObjectMirror())
    add('select-object-mirror-extend','扩展镜像选择',['Extend Select Mirror'],'选择',canSelectObjectMirror(),()=>chooseObjectMirror(true))
    add('select-active-camera','选择活动相机',['Select Active Camera','Select Camera'],'选择',!!cameraSelectionTarget(),chooseActiveCamera)
    add('select-object-pattern','按模式选择…',['Select Pattern','Pattern','名称模式'],'选择',canSelectObjectPattern(),openObjectPattern)
    add('move-object','移动物体',['Move Object','Translate Object'],'物体 › 变换',objectGrabEligible(),startObjectGrab,'G',
      mesh.value?.objectGrabBlock||'鼠标预览，X/Y/Z 世界轴约束，确认后由 Blender 原生移动。')
    add('rotate-object','旋转物体',['Rotate Object'],'物体 › 变换',objectGrabEligible('rotate'),()=>startObjectGrab('rotate'),'R',
      mesh.value?.objectRotateBlock||'绕物体原点，视角轴或世界 X/Y/Z，鼠标或角度预览，确认后 Blender 原生旋转。')
    add('scale-object','缩放物体',['Scale Object','Resize Object'],'物体 › 变换',objectGrabEligible('scale'),()=>startObjectGrab('scale'),'S',
      mesh.value?.objectScaleBlock||'绕物体原点均匀缩放，或选择与局部轴对齐的世界轴；鼠标或正倍数预览。')
  }
  add('uv-view','查看 UV',['UV Editor','UV Viewer','UV 图层'],'UV',canOpenUv.value,openUv,'','只读查看原始 UV 图层，3D 面选高亮；不写入存档。')
  add('uv-reset','重置所选面 UV…',['Reset UV','UV Reset'],'UV',canUvReset.value,openUvReset,'','以每个面默认原生UV覆盖明确所选面，可能重叠；不重新展开、打包，不移动真固定点。')
  add('uv-pin','固定所选面 UV…',['Pin UV','Pin UV Corners'],'UV',canUvPin.value,()=>openUvPin(true),'','仅设置明确3D选面的全部活动UV角点固定标记，不移动UV。')
  add('uv-unpin','取消固定所选面 UV…',['Unpin UV','Clear UV Pins'],'UV',canUvPin.value,()=>openUvPin(false),'','仅清除明确3D选面的活动UV角点固定标记，不改变未选面。')
  add('uv-rename','重命名 UV 图层…',['Rename UV Map','Rename UV Layer','UV 重命名'],'UV',canUvRename.value,openUvRename,'','显式重命名当前查看图层；查看器关闭时重命名活动编辑图层。不改变UV坐标或任何角色身份。')
  add('uv-average','统一活动 UV 岛比例…',['Average Islands Scale','Average UV Islands Scale','平均岛屿比例'],'UV',canUvAverage.value,openUvAverage,'','整张原生活动UV依据原始网格3D面积统一相对密度，仅均匀缩放，不自动打包。')
  add('uv-pack','打包整个活动 UV 图层…',['Pack Islands','UV Pack','打包UV'],'UV',canUvPack.value,openUvPack,'','整张现有活动 UV 包围盒打包到 0–1，不创建或重新展开。')
  add('uv-activate','设置活动编辑 UV 图层…',['Activate UV Map','Set Active UV Map'],'UV',canUvActivateChoose.value,()=>openUvActivate('CHOOSE'),'','显式切换原生活动编辑地图，不改变渲染／克隆及UV坐标。')
  add('uv-create','新建 UV 图层…',['New UV Map','Add UV Map','Create UV Layer'],'UV',canUvCreate.value,openUvCreate,'','显式新建空白图层或复制原生活动图层坐标，并将新图层设为活动。')
  add('uv-smart-project','智能 UV 投影…',['Smart UV Project','智能 UV 投影'],'UV',canUvSmartProject.value,openUvSmartProject,'','原生活动 UV 图层的面角度投影。')
  for(const choice of UV_PROJECTION_CHOICES)add(choice.id,choice.label+'…',[choice.english,choice.label],'UV',canUvProjection.value,()=>openUvProjection(choice.projection),'','原生活动 UV 图层的几何投影。')
  add('uv-lightmap-pack','光照贴图打包…',['Lightmap Pack','光照贴图打包'],'UV',canUvLightmap.value,openUvLightmap,'','原生 Lightmap Pack 参数和活动 UV 图层。')
  add('uv-follow-active-quads','沿活动四边面展开…',['Follow Active Quads','沿活动四边面展开'],'UV',canUvFollow.value,openUvFollow,'',uvFollowEligible.value.reason??'以明确的原生活动四边面为种子展开连通选面。')
  add('uv-project-view','从视角投影…',['Project from View','从视角投影'],'UV',canUvViewProject.value,()=>openUvViewProject(false),'',uvViewProjectEligible.value.reason??'从真实网页视口矩阵投影。')
  add('uv-project-view-bounds','从视角投影（边界）…',['Project from View Bounds','从视角投影（边界）'],'UV',canUvViewProject.value,()=>openUvViewProject(true),'',uvViewProjectEligible.value.reason??'从真实网页视口矩阵投影并缩放至边界。')
  add('uv-unwrap','展开所选面…',['Unwrap','UV Unwrap','UV 展开'],'UV',canUvUnwrap.value,openUvUnwrap,'','原生展开已有活动 UV 图层的明确所选面；保留固定点和其他区域。')
  add('to-sphere','球形化',['To Sphere','球体化'],'网格 › 变换',!!sphereEligible.value,openSphere,'Shift+Alt+S',
    '全部选中 3–64 顶点的凸平面或闭合凸壳，使用当前中点／游标枢轴。')
  add('loop','环切',['Loop Cut','Ctrl+R'],'网格 › 边',editMesh,quickCut,'Ctrl+R')
  add('fill-holes','填充孔洞…',['Fill Holes','填充孔洞'],'网格 › 边',canFillHoles.value,openFillHoles,'','仅支持精确选择全部边界边，边数上限 3–1000。')
  add('sharpness-by-angle','按角度设置锐边…',['Set Sharpness by Angle','按角度设置锐边'],'网格 › 边',canSharpnessAngle.value,openSharpnessAngle,'','原生按角度设置锐边，角度范围 0–π，支持 Extend。')
  add('offset-edge-loops','偏移边循环…',['Offset Edge Loops','偏移边循环'],'网格 › 边',canOffsetLoops.value,openOffsetLoops,'','原生偏移边循环，支持封端端点。')
  add('unsubdivide-edges','反细分边…',['Un-Subdivide','反细分'],'网格 › 边',canUnsubdivide.value,openUnsubdivide,'','仅支持全选、封闭、完全可见的四边面网格；确认时选择 1 或 2 次迭代。')
  add('edge-bevel-weight','边倒角权重…',['Edge Bevel Weight','Bevel Weight','设置边倒角权重'],'网格 › 边',canEdgeCrease.value,openEdgeBevelWeight,'','Edge Bevel Weight：设置绝对边权重，供权重限制的倒角修改器使用，不直接倒角。')
  add('convex-hull','凸包…',['Convex Hull','凸包'],'网格 › 顶点',canConvexHull.value,runConvexHull,'','仅支持全部可见顶点、无活动修改器、自定义法线或形态键。')
  add('blend-shape','从形态混合',['Blend from Shape','从形态混合'],'网格 › 顶点',canBlendShape.value,runBlendShape)
  add('screw','螺旋',['Screw','螺旋'],'网格 › 边',canScrew.value,runScrew)
  add('edge-split','拆边',['Edge Split','拆边'],'网格 › 边',canEdgeSplit.value,runEdgeSplit)
  add('wireframe','线框化',['Wireframe','线框化'],'网格 › 面',canWireframe.value,runWireframe)
  add('intersect-boolean','相交（布尔）',['Intersect (Boolean)','相交（布尔）'],'网格 › 面',canIntersectBoolean.value,runIntersectBoolean)
  add('intersect-faces','相交（刀切）…',['Intersect (Knife)','相交（刀切）'],'网格 › 面',canIntersectFaces.value,openIntersectFaces,'','仅支持两个重叠共面三角面；可设置 Separate Mode、Threshold 与 Solver。')
  add('beautify-faces','优化填充面…',['Beautify Faces','优化填充'],'网格 › 面',canBeautifyFaces.value,runBeautifyFaces,'','仅支持两个共享一条边的可见三角面，先通过原生预检。')
  add('connect-vertex-pairs','连接顶点对…',['Connect Vertex Pairs','连接顶点对'],'网格 › 顶点',canConnectVertexPairs.value,runConnectVertexPairs,'','仅支持 2–8 组互不相交、可见凸四边面对角；先通过原生预检。')
  add('vertex-crease','顶点折痕…',['Vertex Crease','设置顶点折痕'],'网格 › 顶点',canVertexCrease.value,openVertexCrease,'','设置所选原始顶点绝对折痕，不改变边折痕。')
  add('edge-crease','边折痕…',['Edge Crease','设置边折痕'],'网格 › 边',canEdgeCrease.value,openEdgeCrease)
  add('mark-seam','标记接缝',['Mark Seam','标记 UV 接缝'],'网格 › 边',canEdgeSharp.value,()=>runEdgeSeam(true),'','Mark Seam：只标记接缝，不重新展开，也不拆分现有 UV。')
  add('clear-seam','清除接缝',['Clear Seam','清除 UV 接缝'],'网格 › 边',canEdgeSharp.value,()=>runEdgeSeam(false),'','Clear Seam：只清除接缝标记，不重新展开，也不拼接现有 UV。')
  add('mark-sharp','标记锐边',['Mark Sharp','设置锐边'],'网格 › 边',canEdgeSharp.value,()=>runEdgeSharp(true))
  add('clear-sharp','清除锐边',['Clear Sharp','取消锐边'],'网格 › 边',canEdgeSharp.value,()=>runEdgeSharp(false))
  add('mark-freestyle-face','标记 Freestyle 面',['Mark Freestyle Face','Freestyle Face'],'网格 › 面',freestyleFacePreflight(mesh.value,sel.value),()=>edit('freestyle_face',{mode:'f',ids:[...sel.value],clear:false},name.value))
  add('average-normals','平均法线',['Average Normals','平均法线'],'网格 › 面',averageNormalsPreflight(mesh.value,sel.value),()=>edit('average_normals',{mode:'f',ids:[...sel.value],averageType:'CUSTOM_NORMAL',weight:50,threshold:.01},name.value))
  add('clear-freestyle-face','清除 Freestyle 面',['Clear Freestyle Face','Freestyle Face'],'网格 › 面',freestyleFacePreflight(mesh.value,sel.value),()=>edit('freestyle_face',{mode:'f',ids:[...sel.value],clear:true},name.value))
  add('shade-smooth-faces','平滑着色',['Shade Smooth','Smooth Faces','面平滑着色'],'网格 › 面',canFaceShading.value,()=>runFaceShading(true))
  add('shade-flat-faces','平直着色',['Shade Flat','Flat Faces','面平直着色'],'网格 › 面',canFaceShading.value,()=>runFaceShading(false))
  add('smooth-laplacian','拉普拉斯平滑顶点',['Smooth Vertices (Laplacian)','拉普拉斯平滑顶点'],'网格 › 顶点',canSmoothLaplacian.value,runSmoothLaplacian)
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
  add('subdivide-mesh','细分…',['Subdivide','Subdivide Edges','Subdivide Faces','Subdivide Vertices'],'网格',subdivideMeshMenuAvailable.value,openSubdivideMesh,'','原生点／边／面细分，支持切数、平滑度及角类型等参数。')
  add('subdivide-wire','细分独立裸边…',['Subdivide','Subdivide Edges','Subdivide Independent Wire'],'网格 › 边',subdivideWireMenuAvailable.value,openSubdivideWire,'','仅独立单裸边，固定一次等分、零平滑；原生预览，确认才写入。')
  add('extrude','挤出选中边／面',['Extrude Region','Extrude Edges','Extrude'],'网格 › 挤出',canExtrude.value,openExtrude,'E')
  add('shrink-fatten','法向缩放…',['Shrink/Fatten','Shrink Fatten','收缩／膨胀','法向移动'],'网格 › 变换',!!shrinkFattenEligible.value.scope,openShrinkFatten,'Alt+S','全选一个凸闭壳，按原生法线正值膨胀或负值收缩；确认才写入。')
  add('bisect','平分网格…',['Bisect','平分'],'网格',!!bisectEligible.value,openBisect,'','全选凸平面闭壳，局部轴切面，原生操作。')
  add('extrude-normals','沿法线挤出…',['Extrude Faces Along Normals','Extrude Along Normals'],'网格 › 挤出',!!extrudeNormalsEligible.value.scope,openExtrudeNormals,'','原生区域挤出并沿法线移动；支持单面、多面和均匀厚度。')
  add('split-nonplanar','拆分非平面…',['Split Non-Planar Faces','Split Nonplanar Faces','连接非平面面顶点'],'网格 › 面',!!splitNonplanarEligible.value.scope,openSplitNonplanar,'','Blender 原生按角度拆分所选非平面多边面，包括相邻面；不移动顶点，无实际拆分不写入。')
  add('solidify-faces','面实体化',['Solidify Faces','Edit Mesh Solidify'],'网格 › 面',!!solidifyFacesEligible.value.scope,openSolidifyFaces,'',
    solidifyFacesEligible.value.reason||'对所选面执行原生有符号厚度实体化，保留原始面；不是修改器。')
  add('planarize-faces','面平面化',['Make Planar Faces','Flatten Faces','Planarize Faces'],'网格 › 面',!!planarizeFacesEligible.value.scope,makeFacesPlanar,'','对所选原始面执行 Blender 原生平面化，不改变拓扑。')
  add('delete-loose','删除松散元素…',['Delete Loose','Loose','清理松散'],'网格 › 清理',!!deleteLooseEligible.value.scope,openDeleteLoose,'','仅清理选区中孤立点、松散边；孤立面必须明确启用。')
  add('degenerate-dissolve','退化溶解…',['Degenerate Dissolve','Dissolve Degenerate','退化边溶解'],'网格 › 清理',!!degenerateDissolveEligible.value.scope,openDegenerateDissolve,'','原生处理所选网格退化几何，确认才写入。')
  add('spin-wire','旋绕…',['Spin','旋转成面'],'网格 › 边',!!spinWireEligible.value.scope,openSpinWire,'','原生 Blender 旋绕所选点或边，含正负角、全圆及首尾合并；无预览，新表面需另行UV展开。')
  add('outset','外插邻面…',['Outset','Inset Outset','外插'],'网格 › 面',!!outsetEligible.value,openOutset,'','原生 Outset：从未选邻面分出外侧条带；支持相邻的多个选面及非规则网格。')
  add('individual-extrude','挤出各个面…',['Extrude Individual Faces','Individual Faces','独立面挤出'],'网格 › 面',!!individualExtrudeEligible.value.scope,openIndividualExtrude,'','沿各自法线原生独立挤出2–16个分离开放四边面，无预览，确认才写入。')
  add('inset','面内插',['Inset Faces'],'网格 › 面',canInset.value,
    ()=>openInset(host.value.querySelector('canvas')),'I')
  add('individual-inset','内插各个面…',['Inset Individual Faces','Individual Inset','独立面内插'],'网格 › 面',!!individualInsetEligible.value.scope,openIndividualInset,'','原生独立内插 2–16 个分离开放四边面，或共面凸条带的一对相邻面；保留原有边界，深度为 0，确认才写入。')
  add('rename','重命名对象',['Rename Object','Rename'],'编辑 › 对象',canRename.value,openRename,'F2')
  add('join-tri-pair','三角对转四边面',['Tris to Quads','Join Triangles','Alt+J'],'编辑 › 面',canJoinTriPair.value,openJoinTriPair,'Alt+J')
  add('triangulate-faces','三角化选面',['Triangulate Faces','Triangulate','Ctrl+T'],'编辑 › 面',canTriangulateFaces.value,openTriangulateFaces,'Ctrl+T')
  add('grid-fill','网格填充…',['Grid Fill','网格四边面填充'],'网格 › 面',!!gridFillEligible.value.scope,openGridFill,'','原生闭合偶数凸环填充；无预览，明确确认才写入。')
  add('fill-rim','填充开口为面',['Fill Boundary','Cap Hole','Fill Hole'],'编辑 › 网格',canFillRim.value,openFillRim)
  add('bridge-edge-loops','桥接循环边…',['Bridge Edge Loops'],'编辑 › 网格',bridgeEdgeLoopsMenuAvailable.value,openBridgeEdgeLoops,'','原生点／边／面桥接，支持环类型、合并及插值等参数。')
  add('bridge-rims','桥接独立边界环',['Bridge Rims'],'编辑 › 网格',canBridgeRims.value,openBridgeRims)
  add('split-faces','原地拆分选面',['Split Faces','Split Selection','Split Mesh'],'编辑 › 网格',canSplitFaces.value,openSplitFaces,'Y')
  add('duplicate-elements','复制网格选区',['Duplicate Mesh Selection','Duplicate Geometry','Duplicate'],'编辑 › 网格',canDuplicateElements.value,openDuplicateElements,'Shift+D')
  add('duplicate','独立复制对象',['Duplicate Objects','Duplicate'],'编辑 › 对象',canDuplicate.value&&!localTarget.value,()=>openDuplicate(),'Shift+D')
  add('duplicate-linked','创建共享网格副本',['Duplicate Linked','Linked Duplicate'],'编辑 › 对象',canDuplicate.value&&!localTarget.value,()=>openDuplicate(true),'Alt+D')
  add('apply-transform','应用对象变换',['Apply Transform','Apply Rotation','Apply Scale'],'编辑 › 对象',canApplyTransform.value,openApplyTransform,'Ctrl+A')
  add('make-single-user','解除选中对象的网格共享',['Make Single User','Single User Mesh'],'物体 › 网格数据',canMakeSingleUser.value,openSingleUserMesh)
  add('face-orientation','面朝向检查',['Face Orientation','Face Orientation Overlay'],'视图 › 覆盖',canShowFaceOrientation.value,toggleFaceOrientation)
  add('normals-flip','翻转所选面法线',['Flip Normals','Flip Face Normals'],'网格 › 法线',canFlipNormals.value,()=>openRecalcNormals(true))
  add('normals-outside','重算所选壳外侧法线',['Recalculate Outside','Recalculate Normals'],'网格 › 法线',canRecalcNormals.value,openRecalcNormals,'Shift+N')
  add('origin-to-volume','原点到质心（体积）',['Origin to Center of Mass (Volume)','Volume Centroid'],'物体 › 设置原点',canOriginToVolume(),openOriginToVolume)
  add('origin-to-surface','原点到质心（表面）',['Origin to Center of Mass (Surface)','Surface Centroid'],'物体 › 设置原点',canOriginToSurface(),openOriginToSurface)
  add('geometry-to-origin','几何体到原点',['Geometry to Origin'],'物体 › 设置原点',canOriginToGeometry(),openGeometryToOrigin)
  add('origin-to-geometry','原点到几何体',['Origin to Geometry'],'物体 › 设置原点',canOriginToGeometry(),openOriginToGeometry)
  add('origin-to-cursor','原点到 3D 游标',['Origin to 3D Cursor','Set Origin'],'物体 › 设置原点',canApplyTransform.value,openOriginToCursor)
  add('join','合并为活动对象',['Join Objects','Join'],'编辑 › 对象',!!joinPair.value,openJoin,'Ctrl+J')
  add('separate','分离所选部件',['Separate Selection','Separate'],'网格 › 分离',canSeparate.value,openSeparate,'P')
  add('select-similar-vert-normal','按相似法线方向选点',['Select Similar Vertex Normal','Vertex Normal'],'选择 › 选择相似',canSelectNativeVertexNormal.value,()=>openSimilarFaceMetric('VERT_NORMAL'))
  add('select-similar-vert-faces','按相邻面数量选点',['Select Similar Vertex Faces','Amount of Adjacent Faces'],'选择 › 选择相似',canSelectNativeVertexCount.value,()=>openSimilarFaceMetric('VERT_FACES'))
  add('select-similar-vert-groups','按相同正权重顶点组选点',['Select Similar Vertex Groups','Vertex Groups Similar'],'选择 › 选择相似',canSelectNativeVertexCount.value,selectSimilarVertexGroups)
  add('select-similar-vert-crease','按相似点折痕权重选点',['Select Similar Vertex Crease','Vertex Crease Similar'],'选择 › 选择相似',canSelectNativeVertexCount.value,()=>openSimilarFaceMetric('VERT_CREASE'))
  add('select-similar-vert-edges','按相连边数量选点',['Select Similar Vertex Edges','Amount of Connecting Edges'],'选择 › 选择相似',canSelectNativeVertexCount.value,()=>openSimilarFaceMetric('VERT_EDGES'))
  add('select-similar-face-sides','按相似多边形边数选面',['Select Similar Polygon Sides','Face Sides'],'选择 › 选择相似',canSelectNativeFaceSides.value,()=>openSimilarFaceMetric('SIDES'))
  add('select-similar-area','按相似面积选面',['Select Similar Area','Face Area'],'选择 › 选择相似',canSelectNativeArea.value,()=>openSimilarFaceMetric('AREA'))
  add('select-similar-edge-length','按相似边长选边',['Select Similar Edge Length','Edge Length'],'选择 › 选择相似',canSelectNativeEdgeLength.value,openSimilarEdgeLength)
  add('select-similar-edge-direction','按相似方向选边',['Select Similar Edge Direction','Edge Direction'],'选择 › 选择相似',canSelectNativeEdgeLength.value,openSimilarEdgeDirection)
  add('select-similar-edge-freestyle','按相同Freestyle边标记选边',['Select Similar Freestyle Edge Marks'],'选择 › 选择相似',canSelectNativeEdgeFreestyle.value,selectSimilarEdgeFreestyle)
  add('select-similar-edge-sharpness','按相同锐边状态选边',['Select Similar Sharpness','Edge Sharpness'],'选择 › 选择相似',canSelectNativeEdgeAttribute.value,selectSimilarEdgeSharpness)
  add('select-similar-edge-seam','按相同接缝状态选边',['Select Similar Seam','Edge Seam'],'选择 › 选择相似',canSelectNativeEdgeAttribute.value,selectSimilarEdgeSeam)
  add('select-similar-edge-bevel','按相似倒角权重选边',['Select Similar Bevel Weight','Edge Bevel Similar'],'选择 › 选择相似',canSelectNativeEdgeAttribute.value,()=>openSimilarFaceMetric('EDGE_BEVEL'))
  add('select-similar-edge-crease','按相似折痕权重选边',['Select Similar Crease','Edge Crease Similar'],'选择 › 选择相似',canSelectNativeEdgeAttribute.value,()=>openSimilarFaceMetric('EDGE_CREASE'))
  add('select-similar-edge-angle','按相似相邻面夹角选边',['Select Similar Face Angles','Edge Face Angle'],'选择 › 选择相似',canSelectNativeEdgeLength.value,()=>openSimilarFaceMetric('EDGE_FACE_ANGLE'))
  add('select-similar-edge-face-count','按相邻面数量选边',['Select Similar Edge Face Count','Amount of Faces Around an Edge'],'选择 › 选择相似',canSelectNativeEdgeFaceCount.value,openSimilarEdgeFaceCount)
  add('select-similar-face-regions','选择相似面区域',['Face Regions','Select Similar Face Regions'],'选择 › 选择相似',canSelectNativeFaceRegions.value,selectSimilarFaceRegions)
  add('select-similar-face-freestyle','按相同Freestyle面标记选面',['Select Similar Freestyle Face Marks'],'选择 › 选择相似',canSelectNativeFaceFreestyle.value,selectSimilarFaceFreestyle)
  add('select-similar-face-smooth','按相同平直/平滑状态选面',['Select Similar Flat Smooth','Face Smooth'],'选择 › 选择相似',canSelectNativeFaceSmooth.value,selectSimilarFaceSmooth)
  add('select-similar-material','按相同材质选面',['Select Similar Material','Face Material'],'选择 › 选择相似',canSelectMaterial.value,selectBySimilarMaterial)
  add('select-similar-coplanar','按相似共面选面',['Select Similar Coplanar','Face Coplanar'],'选择 › 选择相似',canSelectNativeArea.value,()=>openSimilarFaceMetric('COPLANAR'))
  add('select-similar-normal','按相似法线方向选面',['Select Similar Normal','Face Normals'],'选择 › 选择相似',canSelectNativeArea.value,()=>openSimilarFaceMetric('NORMAL'))
  add('select-similar-perimeter','按相似周长选面',['Select Similar Perimeter','Face Perimeter'],'选择 › 选择相似',canSelectNativeArea.value,()=>openSimilarFaceMetric('PERIMETER'))
  add('select-faces-by-sides','按边数选面',['Select Faces by Sides','Select by Face Sides'],'选择 › 按特征全选',canSelectNativeBySides.value,openBySides)
  add('select-interior-faces','选择内部面',['Select Interior Faces','Interior Faces'],'选择 › 按特征全选',canSelectInteriorFaces.value,selectInteriorFaces)
  add('select-loose-extend','扩展 · 松散几何（网页附加）',['Select Loose Geometry Extend','Select Loose Extend'],'选择 › 按特征全选',canSelectLoose.value,extendLooseGeometry)
  add('select-loose','选择松散几何',['Select Loose Geometry','Select Loose'],'选择 › 按特征全选',canSelectLoose.value,selectLooseGeometry)
  add('select-non-manifold','选择非流形',['Select Non-Manifold','Non Manifold'],'选择 › 按特征全选',canSelectNonManifold.value,selectNonManifoldEdges)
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
  add('edge-collapse','塌陷边',['Collapse Edge','Edge Collapse'],'网格 › 边',edgeCollapsePreflight(mesh.value,sel.value),()=>edit('edge_collapse',{mode:'e',ids:[...sel.value]},name.value),'','Blender 原生单边塌陷；仅支持一个可见边。')
  add('dissolve','溶解边',['Dissolve Edges'],'网格 › 边',canDissolveEdges.value,openDissolve)
  add('dissolve-faces','溶解面',['Dissolve Faces','溶解选面'],'网格 › 面',canDissolveFaces.value,openDissolveFaces,'','仅支持连续共面三／四边面，先原生预览，确认才写入。')
  add('slide','顶点滑移',['Vertex Slide','Slide Vertices'],'网格 › 点',canSlideVertex.value,openSlideVertex,'Shift+V')
  add('weld','按距离合并',['Merge by Distance','Weld'],'网格 › 点',canWeld.value,()=>openWeld(true),'','M 打开合并方式菜单；此项直接进入距离预览。')
  add('ring','选边环',['Select Edge Ring'],'选择 › 边',edgeSelectionSeed.value!==null,
    ()=>chooseEdges(edgeSelectionSeed.value,'ring'),'Ctrl+Alt+左键')
  add('loopselect','选边循环',['Select Edge Loop'],'选择 › 边',edgeSelectionSeed.value!==null,
    ()=>chooseEdges(edgeSelectionSeed.value,'loop'),'Alt+左键')
  add('quad-view','四视图',['Quad View','Toggle Quad View','Ctrl+Alt+Q'],'视图',canOpenQuadView.value,toggleQuadView,'Ctrl+Alt+Q','首版仅普通工作区、关闭 UV 查看器后的对象模式透视实心导航；恢复单视口后编辑。')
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
  if(display.value==='object'){
    add('reference-management','参考图管理…',['Reference Image Management','Manage Reference Images'],'属性 › 图像',state.value?.referenceManagementEnabled===true&&!busy.value,toggleReferenceManagement)
    add('reference-image','添加参考图像…',['Add Reference Image','Reference Image','Add Image Empty'],'添加 › 图像',referenceImageAddAvailable.value,()=>openReferenceImage('add','REFERENCE'))
    add('background-image','添加背景图像…',['Add Background Image','Background Image'],'添加 › 图像',referenceImageAddAvailable.value,()=>openReferenceImage('add','BACKGROUND'))
    add('reference-image-properties','调整参考图像属性…',['Reference Image Properties','Image Empty Properties'],'属性 › 图像',referenceImageEditAvailable.value,()=>openReferenceImage('edit'))
  }
  for(const [key,label] of primitives){
    const allowed=online.value&&!busy.value&&!previewing.value&&!modelLocked.value&&
      (display.value==='object'||(key!=='empty'&&writable.value))
    add('add-'+key,key==='empty'?'新建空网格':'添加'+label,[label,'Add '+key.replaceAll('_',' '),...(key==='monkey'?['猴头','Suzanne','Monkey']:[])],'添加',allowed,()=>shape(key))
  }
  return rows
})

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


// Blender 4.3.2 VIEW3D_MT_editor_menus: Mesh, Vertex, Edge, Face, UV.
// Show only mapped operations and keep the F3 catalog as the single action registry.
const modelingGroups=[
  ['vertex','顶点',['connect-vertex-path','vertex-bevel','slide','weld']],
  ['edge','边',['extrude','subdivide-mesh','spin-wire','bevel','bridge-edge-loops','bridge-rims','rotate-edge-cw','rotate-edge-ccw','loop','dissolve','select-boundary']],
  ['face','面',['extrude','extrude-normals','individual-extrude','inset','poke-faces','outset','individual-inset','split-nonplanar','solidify-faces','triangulate-faces','planarize-faces','join-tri-pair','fill-rim','grid-fill']]
]
const viewportSelectMenu=computed(()=>viewportSelectTree(opCatalog.value))
let returnViewportFocus=false
let pendingMeshMenu=null
let closingMeshMenu=false
function restoreViewportFocusOnClose(event){
  // Reka may deliver close-auto-focus after the one-shot command was already
  // consumed. Suppress that old trigger restore, not a future Escape/outside.
  if(closingMeshMenu){closingMeshMenu=false;event.preventDefault();return}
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
// UI-06: map the same live catalogue in the wide and compact Mesh menus.
// Do not treat the menu itself as a competing modal when showing availability.
const meshMenuInputs=computed(()=>{
  const allowed=mergeAllowed(weldScope.value)
  const domain={v:'vertices',e:'edges',f:'faces'}[mode.value]
  const items=mesh.value?.[domain],hidden=mesh.value?.hidden?.[mode.value]
  const unavailable=new Set([...(Array.isArray(hidden)?hidden:[]),...sel.value])
  const hideUnselected=canHideMesh.value&&Array.isArray(items)&&Array.isArray(hidden)&&
    items.some((_,i)=>!unavailable.has(i))
  return {catalog:[...opCatalog.value,
    {id:'knife',enabled:knifeCanStart.value,run:startKnife},
    {id:'collapse',enabled:collapseMenuAvailable.value&&mergePointerAllowed(weldScope.value).includes('COLLAPSE'),run:openCollapse}],
    selectionMode:mode.value,mergeTargets:{FIRST:allowed.includes('FIRST'),LAST:allowed.includes('LAST'),
      CENTER:allowed.includes('CENTER'),CURSOR:allowed.includes('CURSOR')},hideUnselected}
})
const liveMeshMenuScope=()=>({display:display.value,epoch:vertexGroupDocumentEpoch.value,revision:state.value?.revision,
  object:name.value,mode:mode.value,ids:sel.value,history:meshPickHistory.value})
const meshMenuViewportContext=()=>[host.value?.querySelector('canvas'),mesh.value,objectSelection.value,
  paneKey.value,maxViewport.value,localTarget.value,camera.value,projection.value,shading.value,xray.value,tool.value]
function sameMeshMenuViewport(captured){
  return meshMenuViewportContext().every((value,i)=>value===captured[i])
}
function meshMenuCanDispatch(){
  return !menubarValue.value&&!modelingMenu.value&&!objectContextRequest.value&&!wirePreviewOwner.value&&
    !pointerMenuConflict('mesh-menu')&&!modePieModalPresent(false,'mesh-menu')&&!vp?.hasGrab()
}
function runMeshMenu(action){
  if(pendingMeshMenu||!['mesh','compact'].includes(modelingMenu.value)||pointerMenuConflict('mesh-menu'))return
  const intent=captureMeshMenuIntent(liveMeshMenuScope(),meshMenuInputs.value,action)
  const context=meshMenuViewportContext(),canvas=context[0]
  if(!intent||!canvas?.isConnected)return
  const pending={intent,context}
  pendingMeshMenu=pending
  closingMeshMenu=true
  returnViewportFocus=false
  modelingMenu.value=''
  nextTick(()=>{
    if(pendingMeshMenu!==pending)return
    try{
      if(!canvas.isConnected||!sameMeshMenuViewport(context)||!meshMenuCanDispatch())return
      canvas.focus({preventScroll:true})
      // Synchronous focus callbacks may change the edit domain, selection,
      // object, document version, menu owner or even replace the canvas.
      if(pendingMeshMenu!==pending||canvas.ownerDocument?.activeElement!==canvas||
          !sameMeshMenuViewport(context)||!meshMenuCanDispatch()||
          !canDispatchMeshMenuIntent(intent,liveMeshMenuScope(),meshMenuInputs.value))return
      pendingMeshMenu=null
      const {id,kind}=intent.action
      if(id==='merge-target'){openWeld(true,kind);return}
      if(id==='delete'){openDeletePreview(kind);return}
      if(id==='hide-unselected-mesh'){meshVisibility('ISOLATE');return}
      meshMenuInputs.value.catalog.find(item=>item.id===id&&item.enabled===true)?.run()
    }finally{if(pendingMeshMenu===pending)pendingMeshMenu=null}
  })
}
// Closing or replacing the containing editor invalidates in-flight menu
// intents. Other top-bar groups keep their own existing dispatch paths.
watch([display,mode,workspace,localTarget,paneKey,maxViewport,host,mesh,objectSelection,name,
    vertexGroupDocumentEpoch,()=>state.value?.revision,camera,projection,shading,xray,tool,sel,meshPickHistory],()=>{
  pendingMeshMenu=null
  if(['mesh','compact'].includes(modelingMenu.value))modelingMenu.value=''
},{flush:'sync'})
watch(modelingMenu,value=>{if(value)closingMeshMenu=false},{flush:'sync'})
onUnmounted(()=>{pendingMeshMenu=null;closingMeshMenu=false})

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
  // Immediate Poke/Rotate Edge edits don't open another dialog. Keep the
  // canvas focused instead of letting Reka focus the menu trigger.
  if(['poke-faces','rotate-edge-cw','rotate-edge-ccw'].includes(id))returnViewportFocus=true
  modelingMenu.value=''
  nextTick(()=>{
    if(display.value!=='edit')return
    host.value?.querySelector('canvas')?.focus({preventScroll:true})
    find()?.run()
  })
}
// In Blender VIEW3D_MT_edit_mesh_context_menu the current selection domain
// decides the visible column. Like the native menu, opening it is not a pick.
const meshContextGroups={
  v:['bridge-edge-loops','subdivide-mesh','spin-wire','slide','vertex-bevel','weld','separate','hide-mesh','reveal-mesh','delete'],
  e:['subdivide-mesh','spin-wire','extrude','bevel','bridge-edge-loops','bridge-rims','loop','dissolve','select-boundary','hide-mesh','reveal-mesh','delete'],
  f:['bridge-edge-loops','subdivide-mesh','extrude','extrude-normals','individual-extrude','inset','individual-inset','split-nonplanar','solidify-faces','triangulate-faces','join-tri-pair','split-faces','normals-outside','normals-flip','hide-mesh','reveal-mesh','delete']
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



watch([shortestPathEligible,vertexGroupDocumentEpoch,meshContextOpen,modelingMenu,opSearchOpen],()=>{
  shortestPathEpoch++
},{flush:'sync'})
onUnmounted(()=>{shortestPathEpoch++})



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

  <DialogRoot v-model:open="dissolveFacesDialog">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>溶解面 Dissolve Faces</DialogTitle>
        <DialogDescription>按 Blender 原生规则溶解连续共面的 {{dissolveFacesDraft?.ids.length}} 个三／四边面。UV、材质不一致、非连续或带标记内部边会拒绝。</DialogDescription>
        <p class="inset-stage" role="status">{{dissolveFacesStage}}</p>
        <p v-if="dissolveFacesResult">点／边／面 {{dissolveFacesResult.before.join('／')}} → {{dissolveFacesResult.after.join('／')}}</p>
        <div class="dialog-actions"><DialogClose as-child><button type="button">取消</button></DialogClose><button class="apply" type="button" :disabled="!dissolveFacesMatching||!dissolveFacesResult" @click="applyDissolveFaces">确认溶解面</button></div>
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
            <button v-if="deleteDraft?.mode==='e'" :disabled="!canDissolveEdges" type="button" @click="openDeleteDissolve">溶解边</button>
            <button v-if="deleteDraft?.mode==='f'" :disabled="!canDissolveFaces" type="button" @click="openDeleteDissolveFaces">溶解面</button>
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

  <DialogRoot v-model:open="intersectFacesOpen"><DialogPortal><DialogOverlay class="veil inset-veil"/><DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}"><DialogTitle>相交（刀切）</DialogTitle><DialogDescription>使用 Blender 原生 Intersect (Knife)，仅对当前两个重叠共面三角面执行。确认前不写入存档。</DialogDescription><form @submit.prevent="applyIntersectFaces"><label>Separate Mode<select v-model="intersectSeparateMode"><option value="ALL">ALL</option><option value="CUT">CUT</option><option value="NONE">NONE</option></select></label><label>Threshold（0–1）<input v-model.number="intersectThreshold" type="number" min="0" max="1" step="any" required/></label><label>Solver<select v-model="intersectSolver"><option value="FAST">FAST</option><option value="EXACT">EXACT</option></select></label><div class="dialog-actions"><button type="button" @click="cancelIntersectFaces">取消</button><button class="apply" type="submit" :disabled="!intersectMatching">应用</button></div></form></DialogContent></DialogPortal></DialogRoot>
  <DialogRoot v-model:open="fillHolesOpen"><DialogPortal><DialogOverlay class="veil inset-veil"/><DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}"><DialogTitle>填充孔洞</DialogTitle><DialogDescription>使用 Blender 原生 Fill Holes，当前选区必须是全部边界边。确认前不写入存档。</DialogDescription><form @submit.prevent="applyFillHoles"><label>边数上限（3–1000）<input v-model.number="fillHolesSides" type="number" min="3" max="1000" step="1" required aria-label="填充孔洞边数上限"/></label><div class="dialog-actions"><button type="button" @click="cancelFillHoles">取消</button><button class="apply" type="submit" :disabled="!fillHolesMatching||!Number.isInteger(fillHolesSides)||fillHolesSides<3||fillHolesSides>1000">应用</button></div></form></DialogContent></DialogPortal></DialogRoot>
  <DialogRoot v-model:open="sharpnessAngleOpen"><DialogPortal><DialogOverlay class="veil inset-veil"/><DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}"><DialogTitle>按角度设置锐边</DialogTitle><DialogDescription>将当前全选边按 Blender 原生角度规则设置锐边。确认前不写入存档。</DialogDescription><form @submit.prevent="applySharpnessAngle"><label>角度（0–π 弧度）<input v-model.number="sharpnessAngle" type="number" min="0" max="3.141592653589793" step="any" required aria-label="锐边角度"/></label><label><input v-model="sharpnessExtend" type="checkbox"/> Extend（保留已有锐边）</label><div class="dialog-actions"><button type="button" @click="cancelSharpnessAngle">取消</button><button class="apply" type="submit" :disabled="!sharpnessMatching||!Number.isFinite(sharpnessAngle)||sharpnessAngle<0||sharpnessAngle>Math.PI">应用</button></div></form></DialogContent></DialogPortal></DialogRoot>
  <DialogRoot v-model:open="offsetLoopsOpen"><DialogPortal><DialogOverlay class="veil inset-veil"/><DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}"><DialogTitle>偏移边循环</DialogTitle><DialogDescription>使用 Blender 原生 Offset Edge Loops。确认前不写入存档。</DialogDescription><label><input v-model="offsetCapEndpoint" type="checkbox"/> 封端端点（Cap Endpoint）</label><div class="dialog-actions"><button type="button" @click="cancelOffsetLoops">取消</button><button class="apply" type="button" :disabled="!offsetLoopsMatching" @click="applyOffsetLoops">应用</button></div></DialogContent></DialogPortal></DialogRoot>
  <DialogRoot v-model:open="unsubdivideOpen">
    <DialogPortal><DialogOverlay class="veil inset-veil"/>
      <DialogContent class="help inset-help" @close-auto-focus="e=>{e.preventDefault();host?.querySelector('canvas')?.focus()}">
        <DialogTitle>反细分</DialogTitle>
        <DialogDescription>仅对当前全选的封闭四边面网格执行 Blender 原生 Un-Subdivide。确认前不写入存档。</DialogDescription>
        <form @submit.prevent="applyUnsubdivide">
          <label>迭代次数（1–2）
            <input v-model.number="unsubdivideIterations" type="number" min="1" max="2" step="1" required aria-label="反细分迭代次数"/>
          </label>
          <p v-if="!unsubdivideMatching" class="inset-stage" role="status">场景或选区已变化，请关闭后重试。</p>
          <div class="dialog-actions"><button type="button" @click="cancelUnsubdivide">取消</button>
            <button class="apply" type="submit" :disabled="!unsubdivideMatching||![1,2].includes(unsubdivideIterations)">应用反细分</button></div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <VertexCreaseDialog :controller="vertexCrease" @restore-focus="host?.querySelector('canvas')?.focus()"/>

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
        <DialogDescription>移除 1–8 条彼此独立的共平面内边，各自合并两侧面。橙线将移除，青线保留，不会挖洞。</DialogDescription>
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
                  <TransformToolGroup class="toolbar-group-start"
                    :active="tool==='move'?'move':tool==='rotate'?'rotate':tool==='scale'?'scale':null"
                    :enabled="{move:objectGrabEligible(),rotate:objectGrabEligible('rotate'),scale:objectGrabEligible('scale')}"
                    @run="runTransformToolGroup"/>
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
                  <button v-if="mode==='e'" class="wide" :disabled="!canDissolveEdges" @click="openDissolve">溶解边</button>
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
                <BaseColorTexturePanel v-if="state?.baseColorTextureEnabled===true" :scope="baseColorTextureScope"
                  :load="loadBaseColorTexture" :load-content="loadBaseColorTextureContent" :commit="commitBaseColorTexture"/>
                <ImageInterpolationPanel v-if="state?.imageInterpolationEnabled===true" :scope="imageSamplerScope"
                  :load="loadImageInterpolation" :commit="commitImageInterpolation"/>
                <ImageExtensionPanel v-if="state?.imageExtensionEnabled===true" :scope="imageSamplerScope"
                  :load="loadImageExtension" :commit="commitImageExtension"/>
                <ImageColorSpacePanel v-if="state?.imageColorSpaceEnabled===true" :scope="imageSamplerScope"
                  :load="loadImageColorSpace" :commit="commitImageColorSpace"/>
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
                  <template #SCREW>
                    <ScrewPanel :options="screwModifiers" :object-name="name" :revision="state?.revision??0"
                      :disabled="!canSolidify" :preview-block="mesh?.screwPreviewBlock" @add="writeScrewModifier()" @update="writeScrewModifier"/>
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
