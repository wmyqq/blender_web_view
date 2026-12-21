// Read ownership only: the shortcut router decides whether to consume events.
const textRoles=new Set(['textbox','searchbox','spinbutton']);
const controls=new Set(['button','checkbox','combobox','grid','link','option','radio','radiogroup','scrollbar','separator','slider','switch','tab','tablist','tree','treeitem']);
const popups=new Set(['alertdialog','dialog','listbox','menu','menubar']);
const inputText=new Set(['email','number','password','search','tel','text','url']);
function parentPath(node){
  const path=[],seen=new Set();
  while(node&&!seen.has(node)){
    seen.add(node);path.push(node);
    node=node.assignedSlot??node.parentNode??node.host;
  }
  return path;
}
function activeTarget(doc){
  let node=doc?.activeElement;
  const seen=new Set();
  while(node?.shadowRoot?.activeElement&&!seen.has(node)){
    seen.add(node);node=node.shadowRoot.activeElement;
  }
  return node;
}
function elements(event,doc){
  let path=event?.composedPath?.();
  if(!path?.length)path=parentPath(event?.target);
  const first=path.find(node=>node?.nodeType===1);
  if(!first||first===doc?.body||first===doc?.documentElement){
    const target=activeTarget(doc);
    if(target&&target!==doc?.body&&target!==doc?.documentElement) path=parentPath(target);
  }
  return path.filter(n=>n?.nodeType===1);
}
function focusKind(node,tag,roles){
  if(tag==='textarea')return 'text';
  if(tag==='input')return inputText.has((node.type??node.getAttribute('type')??'text').toLowerCase())?'text':'control';
  if(['select','button','summary'].includes(tag)||(['a','area'].includes(tag)&&node.getAttribute('href')!==null))return 'control';
  if(roles.some(r=>textRoles.has(r)))return 'text';
  if(roles.some(r=>controls.has(r)))return 'control';
  return null;
}
export function getKeyboardContext(event,options={}){
  const {mode,modal,document:doc=event?.target?.ownerDocument??globalThis.document}=options;
  let region=null,focus=null,popup=false,editableBlocked=false;
  for(const node of elements(event,doc)){
    const attr=n=>node.getAttribute(n);
    region??=attr('data-ui-region')?.trim()||attr('data-dock-area')?.trim()||null;
    const roles=(attr('role')??'').trim().toLowerCase().split(/\s+/);
    const tag=node.localName?.toLowerCase();
    // Portals opt into a region explicitly; never infer it from the pointer.
    popup||=tag==='dialog'||attr('data-ui-popup')!==null||attr('popover')!==null||roles.some(r=>popups.has(r));
    if(focus)continue;
    focus=focusKind(node,tag,roles);
    if(focus)continue;
    const editable=attr('contenteditable')?.toLowerCase();
    if(editable==='false')editableBlocked=true;
    if(!editableBlocked&&(node.isContentEditable||['','true','plaintext-only'].includes(editable)))focus='text';
  }
  return {region,focus:popup?'popup':focus??(region?'region':'none'),mode,modal};
}
