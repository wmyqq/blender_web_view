import {createApp,ref,h} from 'vue'
import Dialog from '../../../../src/modules/uv-11/UvSmartProjectDialog.vue'
import {DEFAULT_SMART_PROJECT,smartProjectCommand} from '../../../../src/modules/uv-11/smart-project.mjs'
import {uvUnwrapEligibility} from '../../../../src/modules/uv-02/uv-unwrap.mjs'
const state={display:'edit',mode:'f',enabled:true,epoch:1,revision:4,object:'Cube',
  uvInfo:{block:null,active:'UVMap',maps:['UVMap']},viewerOpen:false,faces:[[0,1,2],[2,3,4]],ids:[0,1]}
const scope=uvUnwrapEligibility(state).scope
createApp({setup(){
  const open=ref(false),settings=ref({...DEFAULT_SMART_PROJECT}),stale=ref(false),sent=ref([])
  return ()=>h('main',[
    h('button',{onClick:()=>{settings.value={...DEFAULT_SMART_PROJECT};stale.value=false;open.value=true}},'打开智能投影'),
    h('output',{id:'requests'},JSON.stringify(sent.value)),
    h('button',{id:'expire',onClick:()=>stale.value=true},'使选区失效'),
    h(Dialog,{open:open.value,session:scope,settings:settings.value,stale:stale.value,
      'onUpdate:open':v=>open.value=v,'onUpdate:settings':v=>settings.value=v,
      onConfirm:()=>{const cmd=smartProjectCommand({scope,settings:settings.value,invalidated:stale.value},state)
        if(cmd){sent.value.push(cmd);open.value=false}}
    })
  ])
}}).mount('#app')
