const reserved=/^(CON|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³]|CONIN\$|CONOUT\$)$/iu
const invalid=/[<>:"/\\|?*\p{Cc}\p{Cf}\p{Cs}]/u
const utf8=new TextEncoder()
export function blendDownloadName(input){
  if(typeof input!=='string'||input.length>300)return null
  const clean=input.trim().normalize('NFC')
  if(!clean||invalid.test(input)||clean.startsWith('.'))return null
  const dot=clean.lastIndexOf('.')
  if(dot>=0&&!clean.toLowerCase().endsWith('.blend'))return null
  const stem=dot===-1?clean:clean.slice(0,dot)
  if(!stem||stem.endsWith('.')||/\s$/u.test(stem)||reserved.test(stem.split('.')[0].trimEnd()))return null
  const output=stem+'.blend'
  if(utf8.encode(output).length>180)return null
  return output
}
export function blendDisposition(name,revision){
  const fallback='attachment; filename="model-r'+revision+'.blend"'
  if(!name)return fallback
  return fallback+"; filename*=UTF-8''"+encodeURIComponent(name).replace(/['()*]/g,x=>'%'+x.charCodeAt(0).toString(16).toUpperCase())
}
