<script setup>
import {onMounted,onBeforeUnmount,ref} from 'vue';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
const host=ref(null);
let clean=()=>{};
onMounted(()=>{
  let renderer;
  try{renderer=new T.WebGLRenderer({antialias:true});}catch{return;}
  const e=host.value;
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));e.append(renderer.domElement);
  const scene=new T.Scene();scene.background=new T.Color('#343536');
  const camera=new T.PerspectiveCamera(42,1,.1,150);camera.position.set(6,4.5,7);
  const controls=new OrbitControls(camera,renderer.domElement);controls.target.y=.6;controls.update();
  const grid=new T.GridHelper(40,40,0x737373,0x484849);scene.add(grid);
  const axis=(positions,color)=>scene.add(new T.Line(new T.BufferGeometry().setFromPoints(positions.map(p=>new T.Vector3(...p))),new T.LineBasicMaterial({color})));
  axis([[-20,.006,0],[20,.006,0]],0xa04d49);axis([[0,.006,-20],[0,.006,20]],0x55935b);
  const box=new T.BoxGeometry(1.8,1.8,1.8),cube=new T.Mesh(box,new T.MeshStandardMaterial({color:0x93969c,roughness:1}));
  cube.position.y=.9;scene.add(cube);
  cube.add(new T.LineSegments(new T.EdgesGeometry(box),new T.LineBasicMaterial({color:0xff9d41})));
  scene.add(new T.HemisphereLight(0xf0f4ff,0x73747c,2.25));
  const light=new T.DirectionalLight(0xffffff,2.4);light.position.set(-3,7,5);scene.add(light);
  const render=()=>renderer.render(scene,camera);
  controls.addEventListener('change',render);
  const size=new ResizeObserver(()=>{if(e.clientWidth&&e.clientHeight){camera.aspect=e.clientWidth/e.clientHeight;camera.updateProjectionMatrix();renderer.setSize(e.clientWidth,e.clientHeight,false);render();}});size.observe(e);
  clean=()=>{size.disconnect();controls.dispose();const geometries=new Set(),materials=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();renderer.domElement.remove();};
});
onBeforeUnmount(()=>clean());
</script>
<template><div class="preview-scene" ref="host" aria-label="可旋转的测试立方体视口"></div></template>
<style scoped>.preview-scene{position:absolute;inset:0;background:#343536}.preview-scene :deep(canvas){display:block;width:100%;height:100%}</style>
