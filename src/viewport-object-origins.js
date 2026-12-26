import './viewport-object-origins.css'

// Non-interactive screen overlay for actual visible object origins.
// Marker coordinates and active/selected states are supplied by the viewport.
export function createObjectOriginOverlay(host){
  const layer=document.createElement('div')
  layer.className='object-origin-overlays'
  layer.setAttribute('aria-hidden','true')
  layer.hidden=true
  host.appendChild(layer)
  const markers=new Map()
  return {
    update(entries){
      const visible=new Set()
      for(const {name,x,y,active} of entries){
        visible.add(name)
        let marker=markers.get(name)
        if(!marker){
          marker=document.createElement('span')
          marker.className='object-origin-marker'
          marker.dataset.object=name
          markers.set(name,marker)
          layer.appendChild(marker)
        }
        marker.style.left=x+'px'
        marker.style.top=y+'px'
        marker.dataset.active=String(active)
      }
      for(const [name,marker] of markers){
        if(!visible.has(name)){marker.remove();markers.delete(name)}
      }
      layer.hidden=visible.size===0
    },
    close(){markers.clear();layer.remove()}
  }
}
