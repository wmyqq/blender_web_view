// External runtime is detected separately; this is the pinned source used to
// compare the web implementation, not a claim about the binary's own build.
export const blenderReference=Object.freeze({
  version:'4.3.2',
  commit:'32f5fdce0a0a571a39198edf8d7b5d719bf59f2c'
})
export const blenderSourceLink='https://github.com/blender/blender/tree/'+blenderReference.commit
export function runtimeSummary(reportedVersion,connected){
  if(!connected||typeof reportedVersion!=='string'||!reportedVersion.trim())
    return {version:null,label:'后端未连接，暂不能核实运行版本'}
  const version=reportedVersion.trim()
  return {version,label:version===blenderReference.version?'与当前对照版本一致':'与当前对照版本不同，兼容性未验证'}
}

export function runtimeBuildSummary(reportedHash,connected){
  if(!connected)return {hash:null,label:'后端未连接，无法核实构建提交'}
  const hash=typeof reportedHash==='string'?reportedHash.trim().toLowerCase():''
  if(!/^[0-9a-f]{7,40}$/.test(hash))return {hash:null,label:'后端未报告构建提交，无法核实源码是否一致'}
  if(hash===blenderReference.commit)return {hash,label:hash+' · 自报提交与对照源码一致'}
  if(!blenderReference.commit.startsWith(hash))return {hash,label:hash+' · 自报提交与对照源码不同'}
  if(hash.length<12)return {hash,label:hash+' · 前缀过短，不作为一致性证据'}
  return {hash,label:hash+' · 自报前缀匹配，未核实完整提交'}
}
