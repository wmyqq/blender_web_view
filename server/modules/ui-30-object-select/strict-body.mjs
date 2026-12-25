// UI30 only: existing modeler payload parser remains unchanged. Duplicate
// escaped/unescaped JSON keys, malformed UTF-8, trailing data and oversized
// bodies cannot silently overwrite a scoped selection request.
export const UI30_BODY_LIMIT=16384
const error=(status,message)=>Object.assign(new Error(message),{status})
const bad=()=>{throw error(400,'无效原生物体选择 JSON')}
export function parseStrictUI30JSON(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length===0)bad()
 if(bytes.length>UI30_BODY_LIMIT)throw error(413,'原生物体选择指令过长')
 if(bytes[0]===0xef&&bytes[1]===0xbb&&bytes[2]===0xbf)bad()
 let source;try{source=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{bad()}
 let at=0,nodes=0;const ws=()=>{while(at<source.length&&/[ \t\n\r]/.test(source[at]))at++}
 function string(){
  if(source[at]!=='"')bad();const start=at++
  while(at<source.length){const ch=source[at++]
   if(ch==='"'){let v;try{v=JSON.parse(source.slice(start,at))}catch{bad()}if(typeof v!=='string'||Buffer.from(v,'utf8').toString('utf8')!==v)bad();return v}
   if(ch==='\\'){if(at>=source.length)bad();const e=source[at++];if(e==='u'){if(!/^[0-9a-fA-F]{4}$/.test(source.slice(at,at+4)))bad();at+=4}else if(!'"\\/bfnrt'.includes(e))bad()}
   else if(ch.charCodeAt(0)<32)bad()
  }
  bad()
 }
 function value(depth){
  if(++nodes>512||depth>16)bad();ws();const ch=source[at]
  if(ch==='"')return string()
  if(ch==='{'){
   at++;const o=Object.create(null),seen=new Set();ws();if(source[at]==='}'){at++;return o}
   for(;;){ws();const key=string();if(seen.has(key)||['__proto__','prototype','constructor'].includes(key))bad();seen.add(key);ws();if(source[at++]!==':')bad();o[key]=value(depth+1);ws();const end=source[at++];if(end==='}')return o;if(end!==',')bad()}
  }
  if(ch==='['){at++;const out=[];ws();if(source[at]===']'){at++;return out}for(;;){out.push(value(depth+1));ws();const end=source[at++];if(end===']')return out;if(end!==',')bad()}}
  for(const [word,v] of [['true',true],['false',false],['null',null]])if(source.startsWith(word,at)){at+=word.length;return v}
  const m=/^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/.exec(source.slice(at));if(!m)bad();at+=m[0].length;const n=Number(m[0]);if(!Number.isFinite(n)||Object.is(n,-0))bad();return n
 }
 const result=value(0);ws();if(at!==source.length)bad();return result
}
export async function readUI30Body(req){
 const chunks=[];let size=0
 for await(const chunk of req){if(!(chunk instanceof Uint8Array))bad();size+=chunk.length;if(size>UI30_BODY_LIMIT)throw error(413,'原生物体选择指令过长');chunks.push(chunk)}
 return parseStrictUI30JSON(Buffer.concat(chunks,size))
}
