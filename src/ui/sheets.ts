import { random } from '../core/random.ts'
import { centre } from './discovery.ts'
import { x,y } from './engrave.ts'
import { below,type Sheet,type ChartData } from './world.ts'

function stain() {
  const stamp=new OffscreenCanvas(240,240)
  const c=stamp.getContext('2d',{willReadFrequently:true})!,r=random('capillaries'),ink=c.createImageData(240,240)
  for(let j=0;j<240;j++) for(let i=0;i<240;i++){
    const d=Math.hypot(i-120,j-120)+6*Math.sin(i*.15+j*.09)+3*Math.sin(j*.32-i*.24)+8*r()
    ink.data[4*(240*j+i)+3]=(112-d)*7
  }
  c.putImageData(ink,0,0)
  return stamp
}

export function sheets(surface:ChartData) {
  const worker=new Worker(new URL('./sheets.worker.ts',import.meta.url),{type:'module'})
  const pending=new Map<string,(bitmap:ImageBitmap)=>void>()
  const cache=new Map<string,ImageBitmap>()
  const paper=document.createElement('canvas')
  paper.className='paper'
  const stamp=stain(),mask=new OffscreenCanvas(1,1)
  // Cover the field, including the folded northern flight and the radius of the stain.
  const margin=320
  const ready=Promise.withResolvers<void>()
  let overview:ImageBitmap
  worker.postMessage({id:'overview',sheet:'surface',map:surface,args:[1,-margin,-margin,3760,2800]})
  worker.onmessage=({data}:{data:{bitmap:ImageBitmap;id:string}})=>{
    const {bitmap,id}=data
    if(id==='paper') {
      paper.width=2080
      paper.height=1040
      const c=paper.getContext('2d',{willReadFrequently:true})!
      c.fillStyle=c.createPattern(bitmap,'repeat')!
      c.fillRect(0,0,paper.width,paper.height)
      bitmap.close()
      return
    }
    if(id==='overview') {
      overview=bitmap
      ready.resolve()
      return
    }
    if(cache.size===5) {
      const first=cache.keys().next().value!
      cache.get(first)!.close()
      cache.delete(first)
    }
    cache.set(id,bitmap)
    pending.get(id)?.(bitmap)
    pending.delete(id)
  }
  function request(sheet:Sheet,scale:number,a:number,b:number,w:number,h:number,show:(bitmap:ImageBitmap)=>void) {
    const args=[scale,a,b,w,h]
    const id=sheet+'/'+args.join('/')
    const bitmap=cache.get(id)
    if(bitmap) return show(bitmap)
    if(!pending.has(id)) {
      const map=sheet==='surface'?surface:sheet==='underworld'?below:{land:[],rivers:[],ridges:[],woods:[]}
      worker.postMessage({id,sheet,map,args})
    }
    pending.set(id,show)
  }
  function reveal(c:CanvasRenderingContext2D,base:ImageBitmap,trail:number[],inked:number,
    scale:number,a:number,b:number,progress:number,full:boolean) {
    const {width:w,height:h}=c.canvas
    c.globalCompositeOperation='copy'
    if(base===overview) c.drawImage(base,margin+a/scale,margin+b/scale,w/scale,h/scale,0,0,w,h)
    else c.drawImage(base,0,0)
    if(full) return
    if(mask.width!==Math.ceil(w/4)||mask.height!==Math.ceil(h/4)) { mask.width=Math.ceil(w/4);mask.height=Math.ceil(h/4) }
    const pen=mask.getContext('2d',{willReadFrequently:true})!
    pen.clearRect(0,0,mask.width,mask.height)
    for(let i=0;i<trail.length;i++) {
      const [u,v]=centre(trail[i])
      const radius=200*scale*(i<inked?1:progress)
      const px=x(u)*scale-a,py=y(v)*scale-b
      if(px+radius<0||py+radius<0||px-radius>w||py-radius>h) continue
      pen.drawImage(stamp,(px-radius)/4,(py-radius)/4,radius/2,radius/2)
    }
    c.globalCompositeOperation='destination-in'
    c.drawImage(mask,0,0,w,h)
  }
  function dispose() {
    worker.terminate()
    overview.close()
    for(const sheet of cache.values()) sheet.close()
  }
  return {paper,request,reveal,surface,dispose,ready:ready.promise,get overview(){return overview}}
}
