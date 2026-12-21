// Pure selection: event ownership is separate from browser cancellation.
const modifiers=['ctrlKey','altKey','shiftKey','metaKey'];
const nativeFocus=new Set(['text','control','popup']);
const nativeKeys=new Set(['Tab','Dead','Process','Unidentified']);
const pass=Object.freeze({owner:'none',action:null,preventDefault:false});
const foldKey=key=>typeof key==='string'&&/^[A-Z]$/.test(key)?key.toLowerCase():key;

function matches(binding,owner,stroke,context) {
  if (!binding||binding.owner!==owner||typeof binding.action!=='string'||!binding.action) return false;
  const key=typeof binding.key==='string'&&binding.key.length>0;
  const code=typeof binding.code==='string'&&binding.code.length>0;
  if ((!key&&!code)||(key&&foldKey(stroke.key)!==foldKey(binding.key))||(code&&stroke.code!==binding.code)) return false;
  return ['region','mode','modal','focus'].every(k=>binding[k]===undefined||binding[k]===context[k])
    && modifiers.every(k=>(binding[k]===true)===(stroke[k]===true));
}
export function routeShortcut(stroke,context={},bindings=[]) {
  if (!stroke||stroke.defaultPrevented||stroke.isComposing||stroke.keyCode===229||nativeKeys.has(stroke.key)) return pass;
  const {modal,region,focus}=context;
  const protect=nativeFocus.has(focus);
  if (protect&&!modal) return pass;
  const owners=modal?['modal']:region?['region','global']:['global'];
  for(const owner of owners){
    const b=bindings.find(b=>matches(b,owner,stroke,context)&&(!protect||b.focus===focus));
    if(b) return {owner,action:stroke.repeat&&b.repeat!==true?null:b.action,preventDefault:b.preventDefault!==false};
  }
  return modal&&!protect?{owner:'modal',action:null,preventDefault:false}:pass;
}
