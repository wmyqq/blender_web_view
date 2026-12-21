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
const testedVersions=['4.3.2','5.3.1']
export function blenderMatch(version){
  return testedVersions.includes(version)?'matched':'unverified'
}
export function testedBlenderBanner(banner,version=readBlenderVersion(banner)){
  const line=String(banner??'').split(/\r?\n/).map(s=>s.trim()).find(s=>/^Blender\s+\d+\.\d+\.\d+(?:\s.*)?$/.test(s))
  return blenderMatch(version)==='matched'&&line===`Blender ${version}`
}
export function runPreflight(){
  if(!supportedNode(process.version)){
    console.error(`Node.js 22.12 or newer is required. Found ${process.version}.`)
    return 1
  }
  for(const file of ['../dist/index.html','./worker.py']){
    try{accessSync(fileURLToPath(new URL(file,import.meta.url)),constants.R_OK)}
    catch{console.error('Missing build files. From a source checkout, run npm ci and npm run build; for a release ZIP, extract all contents.');return 1}
  }
  const command=process.env.BLENDER_BIN||'blender'
  const found=spawnSync(command,['--version'],{encoding:'utf8',timeout:10000,maxBuffer:262144,windowsHide:true})
  const version=found.status===0?readBlenderVersion(found.stdout):null
  if(!version){
    console.error('Could not run Blender --version. Set BLENDER_BIN to the Blender executable, then retry.')
    return 1
  }
  console.log(`Node.js ${process.version} | Blender ${version}`)
  if(!testedBlenderBanner(found.stdout,version))console.warn(`This Blender build has not been verified. Tested backend versions: ${testedVersions.join(', ')}.`)
  else console.log(`Detected tested Blender backend version ${version}; this does not verify the operating system or hardware.`)
  return 0
}
