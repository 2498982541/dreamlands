import type { SaveState } from '../core/save.ts'
import type { Destination } from '../app/controls.ts'
import type { Simulation } from '../travel/simulation.ts'
import { sailingTime } from './guide.ts'
import type { Passage, Player } from '../audio/types.ts'
import type { Journey } from './discovery.ts'
import { mapPoint,crest, places, sheetOf, words, type Language, type Point, type Place, type Sheet } from './world.ts'
import { dreamer, emblem, link, mount, ship, star } from './marks.ts'
import { x,y,width } from './engrave.ts'
import { centre } from './discovery.ts'
import type { sheets } from './sheets.ts'
import { landmarks } from '../routes/places.ts'
import { placements } from '../stream/registry.ts'
import { site as boston } from '../regions/old-boston/plan.ts'

export function placeName(p:Place, lang:Language) {
  return lang==='zh' ? p.zh+'<small>'+p.en+'</small>' : p.en
}

export function stepFocus(menu:HTMLElement,delta:number) {
  const list=[...menu.querySelectorAll<HTMLButtonElement>('button:not([hidden])')]
  const index=list.findIndex(b=>b===document.activeElement)
  list[(Math.max(index,delta<0?0:-1)+list.length+delta)%list.length]?.focus({preventScroll:true})
}

const find=landmarks([],placements)
type Press=ReturnType<typeof sheets>
// What is heard on a way is pinned where the way begins.
const departures:Record<string,string>={'route:celephais-serannian':'celephais','route:kadath':'kadath'}
const ownerOf=(p:Passage)=>departures[p.owner] ?? p.owner

function pins(sheet:Sheet,state:SaveState) {
  const ids=new Set(state.settings.travel.free?places.keys():state.visited)
  ids.delete('bronze-gate')
  return [...ids].map(id=>places.get(id)!).filter(l=>sheetOf(l)===sheet)
    .map(place=>({place,point:place.u===null?mapPoint(sheet,find(place.id)):[place.u,place.v!] as Point}))
}

function fit(points:{point:Point}[],here:Point) {
  let left=x(here[0]),right=left,top=y(here[1]),bottom=top
  for(const {point:[u,v]} of points) {
    left=Math.min(left,x(u))
    right=Math.max(right,x(u))
    top=Math.min(top,y(v))
    bottom=Math.max(bottom,y(v))
  }
  // A narrow window has no room left beside the titles.
  const k=Math.min(1,Math.max(.1,innerWidth/innerHeight-.57)*720/(right-left),455/(bottom-top))
  return {cx:(left+right)/2,cy:(top+bottom)/2,level:Math.max(-7,Math.floor(Math.log(k)/Math.log(1.3)))}
}

function plate(press:Press,sheet:Sheet,cx:number,cy:number,level:number,w:number,show:(b:ImageBitmap)=>void) {
  const scale=innerHeight/720*1.3**level
  const h=Math.round(.78*innerHeight)
  const a=Math.floor((cx*scale-w/2)/128)*128,b=Math.floor((cy*scale-h/2)/128)*128
  const rect={scale,a,b,w,h,left:w/2-cx*scale,top:h/2-cy*scale}
  return {...rect,load:()=>press.request(sheet,scale,a,b,w+128,h+128,show)}
}

export function prepare(press:Press,sheet:Sheet,position:Point,state:SaveState) {
  // Minimised: there is nothing to print for.
  if(!innerWidth || !innerHeight) return
  const {cx,cy,level}=fit(pins(sheet,state),position)
  plate(press,sheet,cx,cy,level,Math.max(1,Math.round(innerWidth-.42*innerHeight)),()=>{}).load()
}

function bearing(player:Player,sheet:Sheet,lang:Language,locate:typeof find) {
  const [x,y,z]=player.position
  let best=Infinity,nearest:Place|undefined,angle=0
  for(const p of places.values()) {
    if(p.id==='bronze-gate'||sheetOf(p)!==sheet && !(sheet==='clouds' && p.layer==='surface')) continue
    const [a,h,b]=locate(p.id),d=Math.hypot(a-x,b-z,h-y)
    if(d<best) {
      best=d
      nearest=p
      angle=Math.atan2(a-x,z-b)
    }
  }
  const compass=lang==='zh'?['北','东北','东','东南','南','西南','西','西北']:
    ['N','NE','E','SE','S','SW','W','NW']
  const direction=best<1?(lang==='zh'?'此地':'Here'):compass[(Math.round(angle*4/Math.PI)+8)%8]
  return nearest?direction+' · '+(lang==='zh'?nearest.zh+' · ':'')+nearest.en:''
}

export function chart(parent:HTMLElement, book:Journey, current:Sheet, player:Player, state:SaveState,
  press:Press,passages:Passage[], replay:(id:string)=>void, close:(course?:Destination)=>void,fly:(id:string)=>void,sim?:Simulation) {
  const {language:lang}=state.settings, t=words[lang]
  const position=mapPoint(current,player.position),forward=player.camera.forward
  // Home again: the bed stands in the sunset city's frame, high over it, and its sheet is not where one is.
  const awake=player.frame==='sunset' && player.position[1]>boston.origin[1]-200
  const title=(k:Sheet)=>t[awake && k==='sunset' ? 'boston' : k]
  const ports=sim?.destinations(state.visited)??[]
  const portName=lang==='zh'?'各港航程':'Harbours'
  const setCourse=lang==='zh'?'启航':'Set course'
  const page=document.createElement('section')
  parent.append(page)
  page.id='chart'
  const free=state.settings.travel.free
  const sheets:Sheet[]=free?['surface','underworld','clouds','seabed','threshold','moon','void','sunset']:Object.keys(book.tracks) as Sheet[]
  let opening=0, generation=0, animation=0,level=0
  let sheet=current, scale=1, cx=0, cy=0
  let layout:()=>void
  let panel:HTMLElement|undefined
  function echo(p:Passage) {
    return p.owner==='bronze-gate'||(!free&&!state.visited.has(ownerOf(p)))||!sheets.includes(sheetOf(places.get(ownerOf(p))!))
  }
  function detail(place?:Place,harbours=false) {
    const choices=harbours?ports:ports.filter(p=>p.id===place?.id)
    const list=harbours?[]:passages.filter(p=>state.heard.has(p.id)&&(place?ownerOf(p)===place.id:echo(p)))
    const courses=choices.map(p=>{
      const port=places.get(p.id)!,time=sailingTime(p,lang)
      const name=!harbours?setCourse+' · '+time:lang==='zh'?
        port.zh+' · '+time+'<small>'+port.en+'</small>':port.en+'<small>'+time+'</small>'
      return '<button data-course="'+p.id+'">'+name+'</button>'
    }).join('')
    panel?.remove()
    panel=document.createElement('aside')
    panel.innerHTML='<h2>'+(place?placeName(place,lang):harbours?portName:t.memories)+'</h2>'+
      (harbours?'<div class="ports">'+courses+'</div>':courses)+list.map(p=>
      '<button data-play="'+p.id+'" aria-label="'+t.play+' · '+p.lines[0][lang].replaceAll('"','&quot;')+'">'+p.lines[0][lang]+'</button>').join('')+
      '<button>'+t.back+'</button>'
    page.append(panel)
    layout()
    panel.onclick=e=>{
      const b=(e.target as Element).closest('button')
      if(!b) return
      if(b.dataset.course) return close(ports.find(p=>p.id===b.dataset.course))
      if(b.dataset.play) replay(b.dataset.play)
      dismiss()
    }
    panel.querySelector('button')!.focus()
  }
  function dismiss() {
    panel!.remove()
    panel=undefined
    layout()
  }
  function open(id:Sheet) {
    if(panel) dismiss()
    sheet=id
    const trail=book.tracks[id]??[]
    const here=id===current
    const points=pins(id,state)
    const map=document.createElement('canvas')
    let inked=book.inked[id]??0
    delete page.dataset.inked
    const active=here?position:trail.length?centre(trail.at(-1)!):points[0]?.point??[.5,.5]
    const initial=fit(points,active)
    cx=initial.cx
    cy=initial.cy
    level=initial.level
    let laid=''
    const hint=(key:string,pad:string,s:string)=>'<span><b>'+key+'</b><b>'+pad+'</b>'+s+'</span>'
    const memories=passages.some(p=>state.heard.has(p.id)&&echo(p))
    page.innerHTML='<div class="atlas"><div class="ground"></div></div><div class="rose">'+star+'<b>'+t.chart+'</b><div>'+title(id)+'</div>'+(free?'<small>'+t.flyTo+'</small>':'')+'</div>'+
      '<div class="bearing">'+(awake ? (lang==='zh'?'此地 · ':'Here · ')+t.boston : bearing(player,current,lang,sim?.world.find??find))+'</div>'+
      '<nav>'+(ports.length?'<button data-ports>'+portName+'</button>':'')+sheets.filter(k=>k!==id).map(k=>'<button data-sheet="'+k+'">'+link(k,book.links[k]!)+title(k)+'</button>').join('')+
      (memories?'<button data-echo>'+t.memories+'</button>':'')+'</nav>'+
      '<footer>'+hint('W A S D',lang==='zh'?'方向键':'D-pad',t.pan)+hint('− +','LT RT',t.zoom)+
      hint('Tab','LB RB',t.select)+'<button>'+hint('M','Back',t.close)+'</button></footer>'
    const atlas=page.querySelector<HTMLElement>('.atlas')!
    page.prepend(press.paper)
    const leaders=document.createElementNS('http://www.w3.org/2000/svg','svg')
    const ground=atlas.querySelector<HTMLElement>('.ground')!
    ground.append(map,leaders)
    const markers=points.map(({point,place})=>{
      const pin=document.createElement('button')
      pin.className='pin'+(id==='underworld'||point[1]<.38||['dylath-leen','enchanted-wood'].includes(place.id)?' dark':'')
      pin.dataset.place=place.id
      pin.innerHTML=emblem(place)+'<span>'+placeName(place,lang)+'</span>'
      ground.append(pin)
      pin.onclick=()=>free?fly(place.id):detail(place)
      const [u,v]=point
      pin.onfocus=()=>{
        if(pin.matches(':focus-visible')) {
          cx=x(u)
          cy=y(v)
          layout()
        }
      }
      return {pin,label:pin.querySelector('span')!,u,v}
    })
    const scenes=markers.map(({pin})=>passages.filter(p=>ownerOf(p)===pin.dataset.place).length)
    const order=markers.map((_,i)=>i).sort((a,b)=>scenes[b]-scenes[a])
    const vessel=document.createElement('div')
    if(id==='surface'&&(free||trail.some(i=>{const [u,v]=centre(i);return Math.hypot(u-.564,v-.773)<.044}))) {
      vessel.className='galleon'
      vessel.innerHTML=ship
      ground.append(vessel)
    }
    const leftBehind:{el:HTMLElement;point:Point}[]=[]
    for(const v of sim?.vehicles??[]) {
      if(v===sim!.vehicle || !book.ridden.includes(v.id) || sim!.ride.unavailable(v)) continue
      const p=v.position.toArray()
      const layer=v.frame==='surface'&&p[1]>=3000?'clouds':v.frame
      if(layer!==id) continue
      const el=document.createElement('div')
      el.className='steed'
      el.dataset.vehicle=v.id
      el.innerHTML=v.mode==='aboard'?ship:mount
      ground.append(el)
      leftBehind.push({el,point:mapPoint(id,p)})
    }
    const token=document.createElement('div')
    if(here) {
      token.className='me'
      token.innerHTML=dreamer
      token.querySelector('svg')!.style.rotate=Math.atan2(forward[0],-forward[2])+'rad'
      ground.append(token)
    }
    page.querySelectorAll<HTMLButtonElement>('nav button').forEach(b=>{
      b.onclick=()=>b.dataset.sheet?open(b.dataset.sheet as Sheet):detail(undefined,b.hasAttribute('data-ports'))
    })
    page.querySelector<HTMLButtonElement>('footer button')!.onclick=()=>close()
    const context=map.getContext('2d',{willReadFrequently:true})!
    const opened=performance.now(),mine=++opening
    layout=()=>{
      const current=++generation
      cancelAnimationFrame(animation)
      delete page.dataset.ready
      const view=plate(press,id,cx,cy,level,atlas.clientWidth,paint)
      function paint(bitmap:ImageBitmap) {
        // A tile knows where on the sheet it lies, so one that arrives behind a drag is still right.
        if(mine!==opening) return
        cancelAnimationFrame(animation)
        if(map.width!==w+128||map.height!==h+128) {
          map.width=w+128
          map.height=h+128
        }
        // Each worker tile lives in the same sheet coordinates as the pins, even after another zoom.
        map.style.transform='translate('+a/scale+'px,'+b/scale+'px) scale('+1/scale+')'
        map.dataset.tile=[a,b,scale].join(',')
        const spread=()=>{
          const progress=free||inked===trail.length?1:Math.min(1,.22+(performance.now()-opened)/820)
          press.reveal(context,bitmap,trail,inked,scale,a,b,Math.sin(progress*Math.PI/2),free)
          if(current===generation) page.dataset.ready='true'
          if(progress<1) animation=requestAnimationFrame(spread)
          else if(bitmap!==press.overview && current===generation) {
            if(!free) book.inked[id]=inked=trail.length
            page.dataset.inked='true'
          }
        }
        spread()
      }
      const {w,h,left,top,a,b}=view
      scale=view.scale
      ground.style.transform='translate('+left+'px,'+top+'px) scale('+scale+')'
      view.load()
      if(id==='surface'&&!map.hasAttribute('width')) paint(press.overview)
      // Marks and names are laid out on the sheet itself, once for each size: dragging moves only the ground.
      const key=scale+','+w+','+h
      if(key!==laid) {
        laid=key
        arrange(w,h)
      }
    }
    // Positions here are sheet pixels at this scale, whatever part of the sheet is in view.
    function arrange(w:number,h:number) {
      const move=(el:HTMLElement,px:number,py:number)=>{
        el.style.transform='translate('+px+'px,'+py+'px) scale('+1/scale+') translate(-50%,-50%)'
      }
      leaders.style.transform='scale('+1/scale+')'
      const labelAt=(label:HTMLElement,x:number,y:number)=>{
        label.style.left=x+'px'
        label.style.top=y+'px'
      }
      // What the chart first shows: a name of a place in it stays inside it.
      const west=initial.cx*scale-w/2,north=initial.cy*scale-h/2
      const dense=markers.length>30&&level<=initial.level+3
      atlas.classList.toggle('dense',dense)
      const radius=innerHeight*(dense?.014:.025)
      const boxes:number[][]=[]
      const taken=(a:number,b:number,r:number,s:number)=>boxes.some(([x,y,u,v])=>Math.abs(x-a)<u+r&&Math.abs(y-b)<s+v)
      const sizes=markers.map(({label})=>[label.offsetWidth,label.offsetHeight])
      const reserve=(el:HTMLElement,[u,v]:Point)=>{
        const px=x(u)*scale,py=y(v)*scale
        move(el,x(u),y(v))
        const extent=el===token?innerHeight*.025:radius
        boxes.push([px,py,extent,extent])
      }
      if(here) reserve(token,position)
      for(const {pin,u,v} of markers) reserve(pin,[u,v])
      const lines:string[]=[]
      for(const {el,point:[u,v]} of leftBehind) {
        const px=x(u)*scale,py=y(v)*scale,r=innerHeight*.023
        let bx=px,by=py
        while(taken(bx,by,r,r)) {
          bx=px+(px<west+w/2?1:-1)*r*2.3
          by+=py<north+h/2?r:-r
        }
        move(el,bx/scale,by/scale)
        boxes.push([bx,by,r,r])
        if(bx!==px) lines.push('M'+px+' '+py+'L'+bx+' '+by)
      }
      const rim=press.surface.rim!
      const edge=(a:number)=>id==='surface'?y(crest(rim,(a/scale-x(0))/width))*scale:0
      // A name stands beside its place or not at all: on a crowded sheet the greater scenes come first,
      // the others are read by pointing at them or by looking closer.
      for(const i of order) {
        const reach=markers.length>30?radius*(4+Math.min(4,scenes[i])):h
        const {label,u,v}=markers[i]
        const px=x(u)*scale,py=y(v)*scale
        const [lw,lh]=sizes[i],r=lw/2+4,s=lh/2+2
        const shown=px>=west&&px<=west+w&&py>=north&&py<=north+h
        const place=(m:number,n:number)=>{
          if(shown&&(m-r<west+2||m+r>west+w-2||n-s<north+2||n+s>north+h-2)||taken(m,n,r,s)) return false
          if(id==='surface') {
            if(n-s<Math.max(edge(m-r),edge(m+r))+2) return false
            for(const [u,v] of rim) if(Math.abs(x(u)*scale-m)<r&&n-s<y(v)*scale+2) return false
          }
          boxes.push([m,n,r,s])
          labelAt(label,m-px+radius,n-py+radius)
          if(Math.hypot(m-px,n-py)>radius*2.6) lines.push('M'+px+' '+py+'L'+m+' '+n)
          return true
        }
        let found=place(px,py+radius+s)||place(px,py-radius-s)||place(px+r+radius,py)||place(px-r-radius,py)
        for(let d=radius*2.2;!found&&d<reach;d+=radius*.72)
          for(let j=0;!found&&j<24;j++) found=place(px+d*Math.sin(j*Math.PI/12),py+d*Math.cos(j*Math.PI/12))
        if(!found) labelAt(label,radius,2*radius+s)
        label.classList.toggle('kept',!found)
      }
      leaders.innerHTML='<path d="'+lines.join('')+'"/>'
      const sx=x(.564)*scale,sy=y(.773)*scale
      move(vessel,x(.564),y(.773))
      vessel.hidden=dense||taken(sx,sy,radius*2.6,radius*2.1)
    }
    layout()
    atlas.onwheel=e=>zoom(e.deltaY<0?1:-1)
    atlas.onpointerdown=e=>{
      if(e.target===atlas||e.target===map||e.target===ground) atlas.setPointerCapture(e.pointerId)
    }
    atlas.onpointermove=e=>{
      if(atlas.hasPointerCapture(e.pointerId)) pan(-e.movementX,-e.movementY)
    }
  }
  function zoom(n:number) {
    level=Math.max(-7,Math.min(6,level+n))
    layout()
  }
  function pan(a:number,b:number) {
    cx=Math.max(x(-.15),Math.min(x(1.15),cx+a/scale))
    cy=Math.max(y(-.16),Math.min(y(1.12),cy+b/scale))
    layout()
  }
  function key(code:string,shift:boolean) {
    if(!code) return
    if(code==='KeyM') return close()
    if(code==='Escape') return panel?dismiss():close()
    if(code==='Enter'||code==='Space') return (document.activeElement as HTMLElement).click()
    if(panel) {
      stepFocus(panel,shift||code==='ArrowUp'?-1:1)
      document.activeElement!.scrollIntoView({block:'nearest'})
      return
    }
    switch(code) {
      case 'Tab': return stepFocus(page,shift?-1:1)
      case 'PageDown': case 'PageUp':return open(sheets[(sheets.indexOf(sheet)+sheets.length+(code==='PageUp'?-1:1))%sheets.length])
      case 'Equal': case 'NumpadAdd':return zoom(1)
      case 'Minus': case 'NumpadSubtract':return zoom(-1)
      case 'KeyA': case 'ArrowLeft':return pan(-80,0)
      case 'KeyD': case 'ArrowRight':return pan(80,0)
      case 'KeyW': case 'ArrowUp':return pan(0,-80)
      case 'KeyS': case 'ArrowDown':return pan(0,80)
    }
  }
  open(current)
  return {key,resize:()=>{ if(innerWidth && innerHeight) layout() },dispose(){opening++;cancelAnimationFrame(animation);page.remove()}}
}
