import {spawnSync} from 'node:child_process'
import {accessSync,constants} from 'node:fs'
import {fileURLToPath} from 'node:url'

export function supportedNode(version){
  const m=/^v?(\d+)\.(\d+)\.(\d+)(?:\+[\w.-]+)?$/.exec(version??'')
  return !!m&&(Number(m[1])>22||Number(m[1])===22&&Number(m[2])>=12)
}
export function readBlenderVersion(banner){
  return String(banner??'').split(/\r?\n/).map(x=>x.trim())
    .map(x=>/^Blender\s+(\d+\.\d+\.\d+)(?:\s.*)?$/.exec(x)?.[1])
    .find(Boolean)||null
}
export function blenderMatch(version){
  return version==='4.3.2'?'matched':'unverified'
}
export function runPreflight(){
  if(!supportedNode(process.version)){
    console.error(`Node.js 22.12 or newer is required. Found ${process.version}.`)
    return 1
  }
  for(const file of ['../dist/index.html','./worker.py']){
    try{accessSync(fileURLToPath(new URL(file,import.meta.url)),constants.R_OK)}
    catch{console.error('Missing release files. Extract all the ZIP contents before starting Blender Link.');return 1}
  }
  const command=process.env.BLENDER_BIN||'blender'
  const found=spawnSync(command,['--version'],{encoding:'utf8',timeout:10000,maxBuffer:262144,windowsHide:true})
  const version=found.status===0?readBlenderVersion(found.stdout):null
  if(!version){
    console.error('Could not run Blender --version. Set BLENDER_BIN to the Blender executable, then retry.')
    return 1
  }
  console.log(`Node.js ${process.version} | Blender ${version}`)
  if(blenderMatch(version)==='unverified')console.warn('Compatibility with this Blender version has not been verified. The tested reference is Blender 4.3.2.')
  else console.log('Detected the tested Blender runtime version (4.3.2).')
  return 0
}
