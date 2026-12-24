import assert from 'node:assert/strict';
import test from 'node:test';
import {buildMeshMenu, canRunMeshMenuAction, meshMenuAction} from '../../../src/modules/ui-06/mesh-menu.mjs';

const catalog = ['weld','extrude','symmetrize','delete','limited-dissolve','split-faces',
  'separate','normals-outside','normals-flip','duplicate-elements','hide-mesh','reveal-mesh','dissolve-vertices','dissolve']
  .map(id=>({id,enabled:true}));
const inputs = (selectionMode,extra={}) => ({selectionMode,catalog,
  mergeTargets:{FIRST:true,LAST:true,CENTER:true,CURSOR:true},hideUnselected:true,...extra});

test('verified native group order, Merge order, and M only on Merge parent',()=>{
  const root=buildMeshMenu(inputs('v'));
  assert.deepEqual(root.map(row=>row.separator ? '|' : row.id),[
    'transform','mirror','snap','|','duplicate-elements','extrude','|','merge','split','separate-group','|',
    'bisect','knife-project','knife','convex-hull','|','symmetrize','symmetry-snap','|',
    'normals','shading','weights','set-attribute','sort-elements','|','show-hide','clean-up','|','delete-group',
  ]);
  const merge=root.find(row=>row.id==='merge');
  assert.equal(merge.shortcut,'M');
  assert.deepEqual(merge.children.map(row=>row.separator ? '|' : row.id),
    ['merge-center','merge-cursor','merge-collapse','merge-first','merge-last','|','weld']);
  assert.equal(merge.children.at(-1).shortcut,undefined);
  assert.deepEqual(meshMenuAction(root,'weld'),{id:'weld'});
  assert.deepEqual(meshMenuAction(root,'clean-weld'),{id:'weld'});
  assert.equal(meshMenuAction(root,'merge'),null);
  assert.equal(meshMenuAction(root,'merge-collapse'),null);
});

test('vertex, edge and face each get only app-compatible subset',()=>{
  const expected = {
    v:['weld','merge-first','separate','delete-vertices'],
    e:['extrude-edges','delete-edges','delete-edges-faces'],
    f:['extrude-faces','normals-flip','normals-outside','split-faces','symmetrize','delete-faces','delete-only-faces'],
  };
  const all=Object.values(expected).flat();
  for (const [mode, ids] of Object.entries(expected)) {
    const tree=buildMeshMenu(inputs(mode));
    for(const id of all) assert.equal(Boolean(meshMenuAction(tree,id)),ids.includes(id),mode+' / '+id);
  }
  assert.deepEqual(meshMenuAction(buildMeshMenu(inputs('e')),'delete-edges-faces'),
    {id:'delete',kind:'only_edges_faces'});
  assert.deepEqual(meshMenuAction(buildMeshMenu(inputs('f')),'symmetrize'),{id:'symmetrize'});
  assert.deepEqual(meshMenuAction(buildMeshMenu(inputs('v')),'merge-first'),{id:'merge-target',kind:'FIRST'});
});

test('existing catalogue guards (including ordered merge) fail closed',()=>{
  const disabled=buildMeshMenu(inputs('v',{catalog:[{id:'weld',enabled:false},{id:'hide-mesh',enabled:'yes'}]}));
  for (const id of ['merge-first','merge-center','weld','hide-mesh','hide-unselected-mesh']) {
    assert.equal(meshMenuAction(disabled,id),null);
  }
  const unordered=buildMeshMenu(inputs('v',{mergeTargets:{CENTER:true,CURSOR:true},hideUnselected:false}));
  assert.equal(meshMenuAction(unordered,'merge-first'),null);
  assert.equal(meshMenuAction(unordered,'merge-last'),null);
  assert.equal(meshMenuAction(unordered,'hide-unselected-mesh'),null);
  assert.deepEqual(meshMenuAction(unordered,'merge-center'),{id:'merge-target',kind:'CENTER'});
  assert.deepEqual(meshMenuAction(unordered,'weld'),{id:'weld'});
  assert.equal(meshMenuAction(buildMeshMenu(inputs('object')),'duplicate-elements'),null);
});

test('post-close live recheck rejects stale domains, invalid kinds and lost capability',()=>{
  const request={id:'merge-target',kind:'FIRST'};
  assert.equal(canRunMeshMenuAction(inputs('v'),request),true);
  assert.equal(canRunMeshMenuAction(inputs('e'),request),false);
  assert.equal(canRunMeshMenuAction(inputs('v',{mergeTargets:{FIRST:false}}),request),false);
  assert.equal(canRunMeshMenuAction(inputs('v'),{id:'merge-target',kind:'COLLAPSE'}),false);
  assert.equal(canRunMeshMenuAction(inputs('f'),{id:'delete',kind:'only_edges_faces'}),false);
  assert.equal(canRunMeshMenuAction(inputs('f'),{id:'delete',kind:'only_faces'}),true);
  assert.equal(canRunMeshMenuAction(inputs('v'),{id:'hide-unselected-mesh'}),true);
  assert.equal(canRunMeshMenuAction(inputs('v'),{id:'weld',kind:'FIRST'}),false);
});

test('native Shading order and face actions fail closed without a live face catalogue',()=>{
  const absent = buildMeshMenu({selectionMode:'f'});
  const shading = absent.find(row=>row.id==='shading');
  assert.deepEqual(shading.children.map(row=>row.separator ? '|' : row.id),[
    'shade-smooth-faces','shade-flat-faces','|','shade-smooth-edges','shade-sharp-edges',
    '|','shade-smooth-vertices','shade-sharp-vertices',
  ]);
  assert.equal(meshMenuAction(absent,'shading'),null);
  for(const id of ['shade-smooth-faces','shade-flat-faces']) {
    const payload={id};
    assert.equal(meshMenuAction(absent,id),null);
    assert.equal(canRunMeshMenuAction(inputs('f'),payload),false);
    const liveCatalog=[{id,enabled:true}];
    assert.deepEqual(meshMenuAction(buildMeshMenu(inputs('f',{catalog:liveCatalog})),id),payload);
    assert.equal(canRunMeshMenuAction(inputs('f',{catalog:liveCatalog}),payload),true);
    for(const mode of ['v','e']) assert.equal(canRunMeshMenuAction(inputs(mode,{catalog:liveCatalog}),payload),false);
    assert.equal(canRunMeshMenuAction(inputs('f',{catalog:[{id,enabled:false}]}),payload),false);
  }
});

test('edge shading maps only to its respective live mark or clear command in edge mode',()=>{
  const mapping = [['shade-smooth-edges','clear-sharp'],['shade-sharp-edges','mark-sharp']];
  for(const [row,id] of mapping) {
    const payload={id};
    const opposite=mapping.find(([,candidate])=>candidate!==id)[1];
    const live=[{id,enabled:true}];
    assert.equal(meshMenuAction(buildMeshMenu({selectionMode:'e'}),row),null);
    assert.equal(canRunMeshMenuAction(inputs('e'),payload),false);
    assert.deepEqual(meshMenuAction(buildMeshMenu(inputs('e',{catalog:live})),row),payload);
    assert.equal(canRunMeshMenuAction(inputs('e',{catalog:live}),payload),true);
    for(const catalog of [[{id,enabled:false}],[{id:opposite,enabled:true}],[{id:row,enabled:true}]]) {
      assert.equal(meshMenuAction(buildMeshMenu(inputs('e',{catalog})),row),null);
      assert.equal(canRunMeshMenuAction(inputs('e',{catalog}),payload),false);
    }
    for(const mode of ['v','f']) {
      assert.equal(meshMenuAction(buildMeshMenu(inputs(mode,{catalog:live})),row),null);
      assert.equal(canRunMeshMenuAction(inputs(mode,{catalog:live}),payload),false);
    }
  }
});

test('vertex shading placeholders never invoke a geometry smoothing command',()=>{
  const ids=['shade-smooth-vertices','shade-sharp-vertices'];
  const unexpected=[...ids,'smooth-vertices'].map(id=>({id,enabled:true}));
  for(const mode of ['v','e','f']) {
    const live=inputs(mode,{catalog:unexpected});
    const tree=buildMeshMenu(live);
    const shading=tree.find(row=>row.id==='shading');
    for(const id of ids) {
      assert.equal(shading.children.find(row=>row.id===id).unimplemented,true);
      assert.equal(meshMenuAction(tree,id),null);
      assert.equal(canRunMeshMenuAction(live,{id}),false);
    }
    assert.equal(canRunMeshMenuAction(live,{id:'smooth-vertices'}),false);
  }
});

test('Knife K is mapped only when the native modal starter is provided and enabled',()=>{
  for(const mode of ['v','e','f']){
    const denied=[[],[{id:'knife',enabled:false}],[{id:'knife',enabled:1}],
      [{id:'knife_segment',enabled:true}],[{id:'knife_path',enabled:true}]];
    for(const catalog of denied){
      const live=inputs(mode,{catalog});
      const root=buildMeshMenu(live);
      assert.equal(root.find(row=>row.id==='knife').shortcut,'K');
      assert.equal(meshMenuAction(root,'knife'),null);
      assert.equal(canRunMeshMenuAction(live,{id:'knife'}),false);
    }
    const live=inputs(mode,{catalog:[{id:'knife',enabled:true}]});
    assert.deepEqual(meshMenuAction(buildMeshMenu(live),'knife'),{id:'knife'});
    assert.equal(canRunMeshMenuAction(live,{id:'knife'}),true);
    for(const id of ['knife-project','bisect','knife_segment','knife_path']){
      assert.equal(meshMenuAction(buildMeshMenu(live),id),null);
      assert.equal(canRunMeshMenuAction(live,{id}),false);
    }
  }
  assert.equal(canRunMeshMenuAction(inputs('object',{catalog:[{id:'knife',enabled:true}]}),{id:'knife'}),false);
});

test('individual face extrusion only opens its existing face-mode command',()=>{
  const row='extrude-individual-faces',action={id:'individual-extrude'};
  for(const mode of ['v','e','f','object']){
    for(const catalog of [[],[{id:'individual-extrude',enabled:false}],
      [{id:'individual-extrude',enabled:1}],[{id:'extrude_individual_faces',enabled:true}],
      [{id:'extrude',enabled:true}],[{id:'individual-extrude',enabled:true}]]){
      const live=inputs(mode,{catalog}),root=buildMeshMenu(live);
      const expected=mode==='f'&&catalog.some(x=>x.id==='individual-extrude'&&x.enabled===true);
      const child=root.find(x=>x.id==='extrude').children.find(x=>x.id===row);
      assert.equal(child.shortcut,undefined);
      assert.deepEqual(meshMenuAction(root,row),expected?action:null);
      assert.equal(canRunMeshMenuAction(live,action),expected);
      assert.equal(canRunMeshMenuAction(live,{id:'extrude_individual_faces'}),false);
      assert.equal(canRunMeshMenuAction(live,{...action,kind:'apply'}),false);
    }
  }
  const base=inputs('f',{catalog:[{id:'extrude',enabled:true},{id:'individual-extrude',enabled:true}]});
  assert.deepEqual(meshMenuAction(buildMeshMenu(base),'extrude-faces'),{id:'extrude'});
  assert.deepEqual(meshMenuAction(buildMeshMenu(base),row),action);
});

test('native Transform order and exact menu intent, including unavailable operations',()=>{
  const tree=buildMeshMenu(inputs('v',{catalog:[{id:'to-sphere',enabled:true},{id:'shrink-fatten',enabled:true}]}));
  const transform=tree.find(row=>row.id==='transform');
  assert.deepEqual(transform.children.map(row=>row.separator ? '|' : row.id),[
    'transform-translate','transform-rotate','transform-scale','|','to-sphere','transform-shear',
    'transform-bend','transform-push-pull','|','transform-to-circle','transform-flatten','shrink-fatten',
    'transform-space-edge-loops','transform-relax-edge-loops','transform-curve-edge-loops',
    'transform-fit-edge-loops','transform-skin-resize','transform-warp','transform-randomize',
  ]);
  assert.equal(transform.children.find(row=>row.id==='to-sphere').shortcut,'Shift+Alt+S');
  assert.equal(transform.children.find(row=>row.id==='shrink-fatten').shortcut,'Alt+S');
  assert.equal(meshMenuAction(tree,'transform'),null);
  const placeholders=transform.children.filter(row=>row.unimplemented).map(row=>row.id);
  assert.equal(placeholders.length,15);
  const injected=inputs('v',{catalog:placeholders.map(id=>({id,enabled:true}))});
  for(const id of placeholders){
    assert.equal(meshMenuAction(buildMeshMenu(injected),id),null);
    assert.equal(canRunMeshMenuAction(injected,{id}),false);
  }
});

test('To Sphere, Shrink/Fatten and root Bisect use exact enabled catalogue rows and eligible modes',()=>{
  const modes={'to-sphere':['v'],'shrink-fatten':['v','e','f'],bisect:['f']};
  for(const [id,allowed] of Object.entries(modes)){
    const request={id};
    const live=[{id,enabled:true}];
    assert.equal(meshMenuAction(buildMeshMenu({selectionMode:allowed[0]}),id),null);
    for(const mode of ['v','e','f','object']){
      const expected=allowed.includes(mode);
      const input=inputs(mode,{catalog:live});
      assert.deepEqual(meshMenuAction(buildMeshMenu(input),id),expected?request:null);
      assert.equal(canRunMeshMenuAction(input,request),expected);
      assert.equal(canRunMeshMenuAction(inputs(mode,{catalog:[{id,enabled:false}]}),request),false);
      assert.equal(canRunMeshMenuAction(inputs(mode,{catalog:[{id,enabled:'true'}]}),request),false);
      assert.equal(canRunMeshMenuAction(input,{id,kind:'fake'}),false);
    }
    const backendId=id==='bisect'?'bisect_mesh':id.replaceAll('-','_');
    assert.equal(canRunMeshMenuAction(inputs(allowed[0],{catalog:[{id:backendId,enabled:true}]}),request),false);
  }
  const root=buildMeshMenu(inputs('f',{catalog:[{id:'bisect',enabled:true}]}));
  const position=root.findIndex(row=>row.id==='bisect');
  assert.equal(root[position-1].id,'parts-end');
  assert.equal(root[position+1].id,'knife-project');
  assert.equal(root[position].shortcut,undefined);
});

test('native Extrude and Clean Up keep ordered existing rows, with no added keyboard hints',()=>{
  const tree=buildMeshMenu(inputs('f'));
  assert.deepEqual(tree.find(row=>row.id==='extrude').children.map(row=>row.separator?'|':row.id),[
    'extrude-faces','extrude-along-normals','extrude-individual-faces','extrude-manifold',
    'extrude-edges','extrude-vertices','|','extrude-repeat','spin',
  ]);
  const cleanup=tree.find(row=>row.id==='clean-up');
  assert.deepEqual(cleanup.children.map(row=>row.separator?'|':row.id),[
    'delete-loose','|','decimate','dissolve-degenerate','clean-limited-dissolve','make-planar',
    '|','connect-nonplanar','connect-concave','clean-weld','fill-holes',
  ]);
  for(const row of [...tree.find(row=>row.id==='extrude').children,...cleanup.children]){
    if(['extrude-along-normals','spin','delete-loose','dissolve-degenerate','make-planar','connect-nonplanar'].includes(row.id)){
      assert.equal(row.shortcut,undefined);
    }
  }
  for(const row of ['solidify-faces','individual-inset','outset','merge-collapse',
    'extrude-manifold','extrude-repeat','decimate','connect-concave','fill-holes']){
    const injected=inputs('f',{catalog:[{id:row,enabled:true}]});
    assert.equal(canRunMeshMenuAction(injected,{id:row}),false);
    assert.equal(meshMenuAction(buildMeshMenu(injected),row),null);
  }
});

test('new Extrude and Clean Up actions are legal only in their original live modes',()=>{
  const cases=[
    {row:'extrude-along-normals',id:'extrude-normals',backend:'extrude_along_normals',modes:['f']},
    {row:'spin',id:'spin-wire',backend:'spin_wire',modes:['v','e']},
    {row:'delete-loose',id:'delete-loose',backend:'delete_loose',modes:['v','e','f']},
    {row:'dissolve-degenerate',id:'degenerate-dissolve',backend:'dissolve_degenerate',modes:['v','e']},
    {row:'make-planar',id:'planarize-faces',backend:'planarize_faces',modes:['f']},
    {row:'connect-nonplanar',id:'split-nonplanar',backend:'split_nonplanar_faces',modes:['f']},
  ];
  for(const {row,id,backend,modes} of cases){
    const payload={id};
    const liveCatalog=[{id,enabled:true}];
    assert.equal(meshMenuAction(buildMeshMenu({selectionMode:modes[0]}),row),null);
    for(const mode of ['v','e','f','object']){
      const expected=modes.includes(mode);
      const live=inputs(mode,{catalog:liveCatalog});
      assert.deepEqual(meshMenuAction(buildMeshMenu(live),row),expected?payload:null,row+' / '+mode);
      assert.equal(canRunMeshMenuAction(live,payload),expected);
      for(const bad of [[],[{id,enabled:false}],[{id,enabled:1}],[{id:backend,enabled:true}]]){
        const lost=inputs(mode,{catalog:bad});
        assert.equal(meshMenuAction(buildMeshMenu(lost),row),null);
        assert.equal(canRunMeshMenuAction(lost,payload),false);
      }
      assert.equal(canRunMeshMenuAction(live,{id,kind:'unexpected'}),false);
      if(row!==id) assert.equal(canRunMeshMenuAction(live,{id:row}),false);
    }
  }
});

test('Collapse remains the third Merge enum item and is a distinct vertex-only live command',()=>{
  const row='merge-collapse',payload={id:'collapse'};
  const liveCatalog=[...catalog,{id:'collapse',enabled:true}];
  const live=inputs('v',{catalog:liveCatalog});
  const tree=buildMeshMenu(live);
  const group=tree.find(item=>item.id==='merge');
  assert.deepEqual(group.children.map(row=>row.separator?'|':row.id),[
    'merge-center','merge-cursor','merge-collapse','merge-first','merge-last','|','weld',
  ]);
  assert.equal(group.shortcut,'M');
  assert.equal(group.children.find(item=>item.id===row).shortcut,undefined);
  assert.equal(group.children.find(item=>item.id==='weld').shortcut,undefined);
  assert.deepEqual(meshMenuAction(tree,row),payload);
  assert.equal(canRunMeshMenuAction(live,payload),true);
  assert.deepEqual(meshMenuAction(tree,'merge-center'),{id:'merge-target',kind:'CENTER'});
  assert.equal(canRunMeshMenuAction(live,{id:'merge-target',kind:'CENTER'}),true);
  assert.deepEqual(meshMenuAction(tree,'weld'),{id:'weld'});
  for(const mode of ['e','f','object']) {
    const wrong=inputs(mode,{catalog:liveCatalog});
    assert.equal(meshMenuAction(buildMeshMenu(wrong),row),null);
    assert.equal(canRunMeshMenuAction(wrong,payload),false);
  }
  for(const forged of [
    {id:'merge-target',kind:'COLLAPSE'},{id:'merge-target',kind:'collapse'},
    {id:'collapse_wire'},{id:'merge-collapse'},{id:'collapse',kind:'CENTER'},
    {id:'collapse',kind:'COLLAPSE'},
  ]) assert.equal(canRunMeshMenuAction(live,forged),false);
});

test('Collapse requires the host live native capability and pointer eligibility projection',()=>{
  const row='merge-collapse',payload={id:'collapse'};
  // The existing host API already folds native capability, idle phase and
  // geometric eligibility together before supplying its synthetic catalogue.
  // Neither legacy weld nor per-target permission is a Collapse substitute.
  for(const collapseCatalog of [
    [],[{id:'collapse',enabled:false}],[{id:'collapse',enabled:1}],
    [{id:'collapse_wire',enabled:true}],[{id:'merge-collapse',enabled:true}],
  ]){
    const live=inputs('v',{catalog:[...catalog,...collapseCatalog],
      mergeTargets:{CENTER:true,CURSOR:true,COLLAPSE:true,FIRST:true,LAST:true}});
    assert.equal(meshMenuAction(buildMeshMenu(live),row),null);
    assert.equal(canRunMeshMenuAction(live,payload),false);
    assert.equal(canRunMeshMenuAction(live,{id:'merge-target',kind:'CENTER'}),true);
  }
  const live=inputs('v',{catalog:[...catalog,{id:'collapse',enabled:true}]});
  assert.equal(canRunMeshMenuAction(live,payload),true);
  const closedWithLostEligibility=inputs('v',{catalog:[...catalog,{id:'collapse',enabled:false}]});
  assert.equal(canRunMeshMenuAction(closedWithLostEligibility,payload),false);
});

test('native Delete Edge Loops entry keeps its row order and only emits the singular live command',()=>{
  const row='delete-edge-loops',id='delete-edge-loop',payload={id};
  const liveCatalog=[...catalog,{id,enabled:true}];
  const tree=buildMeshMenu(inputs('e',{catalog:liveCatalog}));
  const menu=tree.find(item=>item.id==='delete-group');
  assert.equal(menu.shortcut,'X');
  assert.deepEqual(menu.children.map(item=>item.separator?'|':item.id),[
    'delete-vertices','delete-edges','delete-faces','delete-edges-faces','delete-only-faces','|',
    'dissolve-vertices','dissolve','dissolve-faces','|','limited-dissolve','|',
    'edge-collapse','delete-edge-loops',
  ]);
  assert.equal(menu.children.at(-1).shortcut,undefined);
  assert.equal(meshMenuAction(tree,'edge-collapse'),null);
  assert.equal(meshMenuAction(tree,'delete-group'),null);
  assert.deepEqual(meshMenuAction(tree,row),payload);
  assert.equal(canRunMeshMenuAction(inputs('e',{catalog:liveCatalog}),payload),true);
  assert.deepEqual(meshMenuAction(tree,'delete-edges'),{id:'delete',kind:'edges'});
  assert.deepEqual(meshMenuAction(tree,'dissolve'),{id:'dissolve'});
  for(const mode of ['v','f','object']){
    const wrong=inputs(mode,{catalog:liveCatalog});
    assert.equal(meshMenuAction(buildMeshMenu(wrong),row),null);
    assert.equal(canRunMeshMenuAction(wrong,payload),false);
  }
});

test('edge loop deletion fails closed for absent or disallowed host capability and forged intents',()=>{
  const row='delete-edge-loops',id='delete-edge-loop',payload={id};
  // The host's existing menu availability folds backend capability, idle
  // state and exact native candidate geometry into the live catalogue bit.
  assert.equal(meshMenuAction(buildMeshMenu({selectionMode:'e'}),row),null);
  for(const loopCatalog of [
    [],[{id,enabled:false}],[{id,enabled:'true'}],[{id,enabled:1}],
    [{id:row,enabled:true}],[{id:'delete_edge_loop',enabled:true}],
    [{id:'delete_edgeloop',enabled:true}],[{id:'edge-collapse',enabled:true}],
  ]){
    const denied=inputs('e',{catalog:[...catalog,...loopCatalog]});
    assert.equal(meshMenuAction(buildMeshMenu(denied),row),null);
    assert.equal(canRunMeshMenuAction(denied,payload),false);
    assert.deepEqual(meshMenuAction(buildMeshMenu(denied),'dissolve'),{id:'dissolve'});
  }
  const live=inputs('e',{catalog:[...catalog,{id,enabled:true}]});
  for(const forged of [
    {id:row},{id:'edge-loops'},{id:'delete_edge_loop'},{id:'delete_edgeloop'},
    {id,kind:'edge-loops'},{id:'delete',kind:'edge-loops'},
  ]) assert.equal(canRunMeshMenuAction(live,forged),false);
  const lostAfterMenu=inputs('e',{catalog:[...catalog,{id,enabled:false}]});
  assert.equal(canRunMeshMenuAction(live,payload),true);
  assert.equal(canRunMeshMenuAction(lostAfterMenu,payload),false);
});

test('Extrude Vertices has its native menu position and contextual web E cue, not region extrude',()=>{
  const row='extrude-vertices',id='extrude-vertex-wire',payload={id};
  const liveCatalog=[...catalog,{id,enabled:true}];
  const tree=buildMeshMenu(inputs('v',{catalog:liveCatalog}));
  const group=tree.find(item=>item.id==='extrude');
  assert.deepEqual(group.children.map(item=>item.separator?'|':item.id),[
    'extrude-faces','extrude-along-normals','extrude-individual-faces','extrude-manifold',
    'extrude-edges','extrude-vertices','|','extrude-repeat','spin',
  ]);
  assert.equal(group.children.find(item=>item.id===row).shortcut,'E');
  assert.deepEqual(meshMenuAction(tree,row),payload);
  assert.equal(canRunMeshMenuAction(inputs('v',{catalog:liveCatalog}),payload),true);
  assert.equal(meshMenuAction(tree,'extrude-edges'),null);
  assert.equal(meshMenuAction(tree,'extrude-faces'),null);
  for(const [mode,regionRow] of [['e','extrude-edges'],['f','extrude-faces']]){
    const live=inputs(mode,{catalog:liveCatalog}),otherTree=buildMeshMenu(live);
    assert.equal(meshMenuAction(otherTree,row),null);
    assert.equal(canRunMeshMenuAction(live,payload),false);
    assert.deepEqual(meshMenuAction(otherTree,regionRow),{id:'extrude'});
    assert.equal(group.children.find(item=>item.id===regionRow).shortcut,'E');
  }
  assert.equal(canRunMeshMenuAction(inputs('object',{catalog:liveCatalog}),payload),false);
});

test('Extrude Vertices requires its own native capability and live eligibility; no aliases or fake kinds',()=>{
  const row='extrude-vertices',id='extrude-vertex-wire',payload={id};
  assert.equal(meshMenuAction(buildMeshMenu({selectionMode:'v'}),row),null);
  for(const vertexCatalog of [
    [],[{id,enabled:false}],[{id,enabled:1}],[{id,enabled:'true'}],
    [{id:row,enabled:true}],[{id:'extrude_vertex_wire',enabled:true}],
    [{id:'extrude_vertices_move',enabled:true}],
  ]){
    // Even when the generic region Extrude is present, a missing/denied
    // vertex capability in the host's projected catalogue stays unavailable.
    const denied=inputs('v',{catalog:[...catalog,...vertexCatalog]});
    assert.equal(meshMenuAction(buildMeshMenu(denied),row),null);
    assert.equal(canRunMeshMenuAction(denied,payload),false);
  }
  const live=inputs('v',{catalog:[...catalog,{id,enabled:true}]});
  for(const request of [{id:row},{id:'extrude_vertex_wire'},{id:'extrude_vertices_move'},
      {id,kind:'region'},{id,kind:'VERTEX'},{id:'extrude',kind:'VERTEX'}]){
    assert.equal(canRunMeshMenuAction(live,request),false);
  }
  assert.equal(canRunMeshMenuAction(live,payload),true);
  const lostAfterMenu=inputs('v',{catalog:[...catalog,{id,enabled:false}]});
  assert.equal(canRunMeshMenuAction(lostAfterMenu,payload),false);
});
