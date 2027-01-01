import { Matrix4, Vector3, type BufferGeometry } from 'three'
import type { Bake, BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { garden } from '../../flora/index.ts'
import { bakedTerrain } from '../../../tools/world/runtime.ts'
import { localToFrame } from '../../core/coordinates.ts'
import { horizon } from '../_kit-coast/form.ts'
import { Body } from '../_kit-oukranos/stone.ts'
import { mending, patches } from '../sunset-city/mend.ts'
import { Reed, abs, ashlar, bronze, chalk, clay, cos, cream, dressed, gilt, glass, glaze, levels, lime, mix, oak, ochre, papyrus, paving, pi, pose, sand, scrolls, sides, sin, tau, turquoise, water, wood, type P } from './parts.ts'
import { houses, plots } from './houses.ts'
import { bookcase, bookcases, building, chair, cloister, desk, endless, gate, ivy, library, roof, shafts, sheet, stool, tableFrom, tableTo, turning } from './library.ts'
import { back, court, crown, edge, face, front, hall, lane, laneHalf, level, lift, poolHalf, pools, port, quay, reading, run, square, stairHalf, upper } from './plan.ts'
import { alcoves, holders, seats } from './people.ts'

export const inputs=['src/regions/_kit-oukranos/stone.ts','src/regions/_kit-coast/form.ts','src/regions/sunset-city/mend.ts','src/flora/*.ts','src/terrain/decks.ts','build/world-patches.json']

export const bake:Bake=async raw=>{
  const ctx:BakeContext=mending(raw), body=new Body(), rng=random('Zakarion: too wise to be born'), plants=garden(patches(ctx))
  const {sample}=bakedTerrain('build/assets/world')
  const land=(x:number,z:number)=>{ const [u,,v]=localToFrame(port,[x,0,z]); return sample('surface',u,v).height }
  const placed=new Map<string,Matrix4[]>()
  const put=(name:string,m:Matrix4)=>{ if(!placed.has(name)) placed.set(name,[]); placed.get(name)!.push(m) }
  const still=(name:string,geometry:BufferGeometry)=>ctx.mesh({name,geometry,position:[0,0,0],ink:0,tone:1})
  const show=(name:string,make:()=>Reed,cellSize=48)=>{
    const list=placed.get(name)
    if(!list) throw Error(name)
    ctx.mesh({name,...levels(make),position:[0,0,0],ink:0,tone:1},{repeated:true,cellSize})
    ctx.place(name,list)
    const {panes}=make()
    for(const m of list) lights(panes,m)
  }
  // One piece each: these have light of their own, see paint.ts.
  const own=(name:string,geometry:BufferGeometry,at:P=[0,0,0])=>{
    ctx.mesh({name,geometry:geometry.translate(-at[0],-at[1],-at[2]),position:at,ink:0,tone:1},{repeated:true,authored:true})
    ctx.place(name,[pose(...at)])
  }
  const lit=new Reed('lights')
  const lights=(panes:Reed['panes'],m:Matrix4)=>{ for(const {rim,lamp} of panes) { const [a,b,c,d]=rim.map(p=>new Vector3(...p).applyMatrix4(m).toArray() as P); lit.of(glass,()=>lit.face((Math.floor(rng()*255)<<16)|(lamp?0x80ff:0xffff),a,b,c,d)) } }

  // --- floors and the walls that hold them
  const ground=new Reed('ground')
  const floor=(x0:number,x1:number,z0:number,z1:number,y:number,ink=paving,c=0xf6ddb0,thick=.6)=>{
    // Cut into squares so that light and colour vary over a wide place.
    ground.of(ink,()=>{ const n=Math.ceil((x1-x0)/14),m=Math.ceil((z1-z0)/14); for(let i=0;i<n;i++) for(let j=0;j<m;j++) { const a=mix(x0,x1,i/n),b=mix(x0,x1,(i+1)/n),p=mix(z0,z1,j/m),q=mix(z0,z1,(j+1)/m); ground.face(c,[a,y,q],[b,y,q],[b,y,p],[a,y,p]) } })
    body.box((x0+x1)/2,y-thick,(z0+z1)/2,x1-x0,thick,z1-z0)
  }
  // The open ends of a stairwell and its two cheeks.
  const cheek=(x:number,s:number,z:number,y:number,rise:number,long:number)=>{
    ground.of(ashlar,()=>{ const p:P[]=[[x,y-.5,z],[x,y-.5,z-long],[x,y+rise,z-long],[x,y+rise,z]]; if(s<0) ground.face(sand,p[0],p[1],p[2],p[3]); else ground.face(sand,p[1],p[0],p[3],p[2]) })
    body.box(x+s*.3,y-.5,z-long/2,.6,rise+.5,long)
  }
  const parapet=(a:[number,number],b:[number,number],y:number,knobs=true)=>{
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),yaw=Math.atan2(a[1]-b[1],b[0]-a[0]),n=Math.max(1,Math.round(l/3.2))
    if(l<.5) return
    const at=pose((a[0]+b[0])/2,y,(a[1]+b[1])/2,yaw)
    ground.at(at,()=>{ ground.block(ashlar,sand,0,-.05,0,l,.86,.44,.05); ground.block(dressed,cream,0,.8,0,l+.1,.18,.62,.05) })
    body.box(0,0,0,l,.98,.5,at)
    if(knobs) for(let i=0;i<=n;i++) put('knob',pose(mix(a[0],b[0],i/n),y+.96,mix(a[1],b[1],i/n),yaw))
  }
  const steps=(x:number,z:number,y:number,rise:number,half:number,long:number,name:string)=>{
    const n=Math.round(rise/.18), h=rise/n, t=long/n
    for(let i=0;i<n;i++) put(name,pose(x,y+i*h,z-(i+.5)*t))
    // The feet ride the line of the nosings.
    body.face([[x-half,y+.06,z],[x+half,y+.06,z],[x+half,y+rise+.02,z-long],[x-half,y+rise+.02,z-long]])
  }
  const openings=[[-lane,laneHalf],[0,stairHalf],[lane,laneHalf]] as const
  for(let i=0;i<3;i++) {
    const y=level(i), z=face(i+1), top=y+lift
    // Terrace i runs from its own edge back to the wall of the next, with bays let into the hill for the stairs.
    if(i) floor(-edge,edge,z,face(i)-run,y)
    let x=-edge
    for(const [c,h] of [...openings,[edge+1,1]] as const) {
      const end=c-h, n=Math.max(1,Math.round((end-x)/6)), w=(end-x)/n
      if(end-x>1) {
        // Each bay of the wall is a case for books.
        for(let k=0;k<n;k++) put('bay',new Matrix4().makeScale(w/6,1,1).setPosition(x+(k+.5)*w,y,z))
        body.box((x+end)/2,y-1,z-.9,end-x,lift+1,1.8)
        parapet([x+.2,z-.25],[end-.2,z-.25],top)
        if(i<2) floor(x,end,z-run,z,top)
      }
      x=c+h
    }
    for(const [c,h] of openings) {
      steps(c,z,y,lift,h,run,c?'step-lane':'step-great')
      for(const s of sides) { cheek(c+s*h,s,z,y,lift,run); if(!c) parapet([c+s*(h+.3),z-.6],[c+s*(h+.3),z-run+.3],top) }
      if(c===0) for(const s of sides) { put('lamp',pose(s*(h+1.6),y,z+1.3)); body.post(s*(h+1.6),y,z+1.3,.4,3.4) }
      else put('lamp',pose(c+h+1.1,y,z+1.2))
      ground.block(dressed,cream,c,y-.14,z+.5,2*h+1.6,.16,1.1)
      // The street of the terrace goes on over the lane, on an arch.
      if(c) {
        const w=4.6,m=z-.2-w/2
        ground.block(ashlar,sand,c,top-.62,m,2*h+.8,.56,w,.05)
        ground.of(paving,()=>ground.slab(0xf6ddb0,c,top-.06,m,2*h+.8,.07,w,.02))
        body.box(c,top-.62,m,2*h+.8,.63,w)
        for(const e of [z-.25,z-.2-w]) { parapet([c-h-.4,e],[c+h+.4,e],top,false); ground.at(pose(c,top-2.2,e+(e>m?.02:-.02),e>m?0:pi),()=>{ ground.of(dressed,()=>ground.mould(cream,h-.28,.05,1.5,.26,.05,14)); ground.block(glaze,turquoise,0,1.72,.02,2*h+.6,.2,.12) }) }
        for(const s of sides) parapet([c+s*(h+.3),m-w/2],[c+s*(h+.3),z-run+.3],top,false)
      }
    }
  }
  floor(-edge,edge,face(1),front,quay)
  const holes=openings.map(([c,h])=>[c-h,c+h])
  let west=-edge
  for(const [a,b] of [...holes,[edge,edge]]) { floor(west,a,face(3)-run,face(3),square); west=b }
  // The square, laid round the two pools.
  const z=face(3)-run
  floor(-edge,-poolHalf,back,z,square); floor(poolHalf,reading.x0,back,z,square)
  floor(reading.x1,edge,back,z,square); floor(reading.x0,reading.x1,reading.z1,z,square); floor(reading.x0,reading.x1,back,reading.z0,square)
  floor(-poolHalf,poolHalf,pools[0][1],z,square); floor(-poolHalf,poolHalf,pools[1][1],pools[0][0],square); floor(-poolHalf,poolHalf,back,pools[1][0],square)
  // The end walls of the terraces, down into the hill.
  for(const s of sides) for(let i=0;i<3;i++) {
    const y=level(i),a=face(i+1),b=i?face(i):front
    ground.block(ashlar,sand,s*(edge+.1),y-9,(a+b)/2,.9,9.02,b-a,.05)
    parapet([s*(edge-.1),a+.3],[s*(edge-.1),b-.3],y,false)
    body.box(s*(edge+.1),y-9,(a+b)/2,.9,9,b-a)
  }
  ground.block(ashlar,sand,0,-8,front-.3,2*edge+1,8+quay+.02,1.2,.08)
  ground.block(dressed,cream,0,quay-.16,front-.1,2*edge+1.2,.2,1.5,.06)
  body.box(0,-8,front-.3,2*edge+1,8+quay,1.4)
  for(let x=-111;x<=111;x+=14.8) if(abs(x)>4) { put('bollard',pose(x,quay,front-1.1)); body.post(x,quay,front-1.1,.35,.9) }

  // --- the upper garden and the terrace of the library
  const u=upper
  for(const s of sides) {
    const a=s<0?-u.half:u.stairHalf,b=s<0?-u.stairHalf:u.half,mid=(a+b)/2,w=b-a
    for(const [z,y,h] of [[u.foot,square,6],[u.front,u.garden,crown-u.garden]] as const) {
      const n=Math.round(w/6)
      for(let k=0;k<n;k++) put('bay',new Matrix4().makeScale(w/n/6,h/lift,1).setPosition(a+(k+.5)*w/n,y,z))
      body.box(mid,y-1,z-.9,w,h+1,1.8)
      parapet([a+.2,z-.25],[b-.2,z-.25],y+h)
    }
    floor(a,b,back+u.foot-back,back,square)
    floor(a,b,u.front,u.foot,u.garden,paving)
    // Beds of cypress and rose between two rows of books.
    for(let i=0;i<9;i++) { const x=mix(a+3,b-3,(i+.5)/9); plants.add('cypress',x,u.garden-.1,u.foot-13-rng()*2,rng()*tau,1.05+.5*rng()); if(i%2) plants.add('rose',x+2,u.garden,u.foot-3.5-rng()*3,rng()*tau,1.1) }
    for(const e of [a,b]) if(abs(e)>20) { ground.block(ashlar,sand,e,square-6,(u.front+u.foot)/2,.9,u.garden-square+6.9,u.foot-u.front,.05); body.box(e,square-6,(u.front+u.foot)/2,.9,u.garden-square+6.9,u.foot-u.front) }
    ground.block(ashlar,sand,s*(u.half+.1),square-8,(u.front+u.back)/2,1,crown-square+7.98,u.front-u.back,.06)
    body.box(s*(u.half+.1),square-8,(u.front+u.back)/2,1,crown-square+8,u.front-u.back)
    parapet([s*(u.half-.1),u.front-.3],[s*(u.half-.1),u.back+22],crown)
    parapet([s*(u.stairHalf+.3),u.front-.3],[s*(u.stairHalf+.3),u.front-.9],crown,false)
    // The wings beside the hall stand against the hill.
    parapet([s*(hall.half+2),u.back+.4],[s*(u.half-.3),u.back+.4],crown,false)
    // A raking wall along the stair, from the lower floor to the upper.
    ground.of(dressed,()=>{ const l=s*u.stairHalf,q=s*(u.stairHalf+.55),o=1.05; const p:P[]=[[l,square+o,back+.2],[q,square+o,back+.2],[q,crown+o,u.front],[l,crown+o,u.front]]; ground.face(cream,...(s>0?p:[p[1],p[0],p[3],p[2]]) as [P,P,P,P]) })
    ground.of(ashlar,()=>{ for(const x of [u.stairHalf,u.stairHalf+.55]) ground.face(sand,[s*x,square-.3,back+.2],[s*x,square-.3,u.front],[s*x,crown+1.05,u.front],[s*x,square+1.05,back+.2]) })
    body.face([[s*u.stairHalf,square,back+.2],[s*u.stairHalf,square,u.front],[s*u.stairHalf,crown+1.05,u.front],[s*u.stairHalf,square+1.05,back+.2]])
    put('lamp',pose(s*(u.stairHalf+1.7),square,back+1.4)); put('lamp',pose(s*(u.stairHalf+1.6),crown,u.front-2.4))
  }
  floor(-u.half,u.half,u.back,u.front,crown)
  steps(0,back,square,crown-square,u.stairHalf,back-u.front,'step-upper')
  still('ground',ground.geometry())

  // --- the library
  const lib=pose(0,crown,0)
  const built=building()
  lights(built.panes,lib)
  const yard=cloister()
  lights(yard.panes,lib)
  own('library-hall',built.geometry().applyMatrix4(lib))
  own('library-roof',roof().geometry().applyMatrix4(lib))
  own('library-shafts',shafts().geometry())
  own('library-page',turning().geometry().applyMatrix4(lib),[0,crown,-84])
  own('library-gate',gate().geometry().applyMatrix4(lib))
  own('library-court',yard.geometry().applyMatrix4(lib))
  for(const m of bookcases(body)) put('library-case',m)
  show('library-case',bookcase,28)
  const walls=(x:number,z:number,w:number,h:number,d:number)=>body.box(x,crown-1,z,w,h+1,d)
  for(const s of sides) {
    walls(s*(hall.half),(hall.front+hall.back)/2,1.4,17,hall.front-hall.back)
    walls(s*20,hall.front,24,17,2.4); walls(s*17.3,hall.back,29.4,17,1.6)
    for(const x of library.porch) body.post(s*x,crown,-91.4,1.75,16,10)
    for(const z of library.columns) body.post(s*hall.nave,crown,z,1.35,16,10)
    walls(s*(court.half+.6),(hall.back+court.wall)/2,1.2,10,hall.back-court.wall)
  }
  walls(0,court.wall,2*court.half+3,10,1.6)
  body.box(0,crown,court.wall+.3,4.6,4,1.7)
  body.box(0,crown,(tableFrom+tableTo)/2,2.1,.8,tableFrom-tableTo)
  for(let z=tableFrom-2.1;z>tableTo+1;z-=4.2) put('library-desk',pose(0,crown,z))
  for(const {x,z,yaw} of seats) put('library-stool',pose(x,crown,z,yaw))
  const papers=endless()
  for(const [x,y,z,yaw] of holders) papers.at(new Matrix4().makeRotationY(yaw).multiply(new Matrix4().makeRotationX(.42)).setPosition(x+.44*sin(yaw),y+.86,z+.44*cos(yaw)),()=>sheet(papers))
  own('papyrus-long',papers.geometry())
  for(let i=0;i<9;i++) { const z=tableFrom-3.1-i*4.2; for(const s of sides) if((i+(s>0?1:0))%2) { put('library-chair',pose(s*1.65,crown,z,-s*pi/2)); body.box(s*1.65,crown,z,.55,1.4,.55) } }
  for(const {x,z,yaw} of alcoves) { put('library-desk-small',pose(x+.95*sin(yaw),crown,z+.95*cos(yaw),yaw+pi/2)); body.box(x+.95*sin(yaw),crown,z+.95*cos(yaw),1.6,.8,1.6); put('library-chair',pose(x+1.9*cos(yaw),crown,z-1.9*sin(yaw)+.3,yaw)) }
  show('library-desk',desk); show('library-stool',stool); show('library-chair',chair);
  show('library-desk-small',()=>{ const m=new Reed('small desk'); m.block(oak,wood,0,.7,0,1.1,.09,1.9,.03); for(const s of sides) for(const t of sides) m.block(oak,wood,s*.42,0,t*.8,.1,.7,.1,.02); m.at(pose(0,.79,0,pi/2),()=>m.roll(.62,-.1,.07,0,.4,cream,chalk,8)); return m })
  for(let i=0;i<9;i++) for(let j=0;j<4;j++) { const x=-court.half+1.5+i*3.2,y=crown+1.4+j*2.7; if(abs(x)<3.4&&y<crown+4.6) continue; put('ivy',pose(x+rng(),y,court.wall+.86+.1*rng(),(rng()-.5)*.1,1.1)) }
  for(const s of sides) for(let i=0;i<4;i++) for(let j=0;j<3;j++) if(rng()<.8) put('ivy',pose(s*court.half,crown+2+j*2.7,court.wall+1.6+i*3,-s*pi/2,1.05))
  for(const s of sides) put('ivy',pose(s*2.95,crown+2.0,court.wall+.95,0,.95))
  put('ivy',pose(0,crown+4.9,court.wall+1.05,0,1.15))
  ctx.mesh({name:'ivy',geometry:ivy().geometry(),coarse:[ivy(2),ivy(5),ivy(14)].map(m=>m.geometry()),position:[0,0,0],ink:0,tone:1},{repeated:true,cellSize:24}); ctx.place('ivy',placed.get('ivy')!)

  // --- towers like reeds in a bundle, no two alike and none opposite another
  const towers:[string,number,number,number,number,number[],number][]=[
    ['tower-great',47,-126,crown,5,[118,96,84,101,72,90,78],.3],['tower-second',-50,-112,crown,3.3,[41,33,36,28,38,30],.9],
    ['tower-square',-96,-34,square,2.9,[35,27,31,24,29,33],.1],['tower-lane',101,16,square,2.6,[26,20,23,18,22],.6],
    ['tower-lower',-105,64,level(2),2.3,[25,18,21,16,20],.2],['tower-quay',107,112,quay,2.4,[23,17,14,19,15],1.1],
  ]
  for(const [name,x,z,y,r,tops,seed] of towers) {
    put(name,pose(x,y-1,z)); show(name,()=>{ const m=new Reed(name); m.sheaf(0,0,r,0,tops,seed); return m },96)
    body.post(x,y-1,z,r*3,Math.min(...tops),14)
  }

  // --- houses
  const taken:[number,number,number,number][]=towers.map(([,x,z,,r])=>[x,z,r*3.2,r*3.2])
  const free=(x:number,z:number,w:number,d:number)=>!taken.some(([a,b,p,q])=>abs(a-x)<p+w/2&&abs(b-z)<q+d/2)
  const kinds=Object.keys(plots), counts:Record<string,number>={}
  let turn=2
  const build=(kind:string,x:number,y:number,z:number,yaw:number)=>{
    const [w,d,h]=plots[kind], quarter=abs(sin(yaw))>.7, m=pose(x,y,z,yaw)
    const cx=x-sin(yaw)*d/2,cz=z-cos(yaw)*d/2
    if(!free(cx,cz,quarter?d:w,quarter?w:d)) return false
    taken.push([cx,cz,(quarter?d:w)/2,(quarter?w:d)/2])
    put('house-'+kind,m); counts[kind]=(counts[kind]??0)+1
    body.box(0,-2,-d/2,w,h+2,d,m); if(kind==='scroll') for(const s of sides) body.box(s*(w/2-.3),0,2.4,.6,4,.6,m)
    return true
  }
  const street=(from:P,to:P,yaw:number,order:number[])=>{
    const l=Math.hypot(to[0]-from[0],to[2]-from[2])
    for(let s=0,k=0;s<l;k++) {
      const kind=kinds[order[(k+turn)%order.length]],w=plots[kind][0]
      if(s+w>l+.4) break
      const t=(s+w/2)/l
      build(kind,mix(from[0],to[0],t),from[1],mix(from[2],to[2],t),yaw)
      s+=w+.5+rng()*1.5
    }
    turn++
  }
  // Rows across the hill look at the sea. Each terrace has its own mixture.
  for(const [i,z] of [[1,face(1)-9.4],[2,face(2)-9.4]] as const) for(const s of sides) for(const [a,b] of [[stairHalf+2.6,lane-laneHalf-2],[lane+laneHalf+2,edge-1.5]])
    street([s>0?a:-b,level(i),z],[s>0?b:-a,level(i),z],0,i===1?[3,1,0,5,2,4]:[2,4,0,3,1,5])
  for(const [a,b] of [[-58,-33.5],[33.5,58],[70,96],[-114,-70]]) street([a,square,42],[b,square,42],0,[0,4,2,5,1,3])
  // Two streets run from the sea to the hill, one before the pools and one behind.
  for(const s of sides) {
    for(const [a,b] of [[27,6],[-6,-47]]) {
      street([s*34.5,square,a],[s*34.5,square,b],-s*pi/2,[1,2,3,0,4,5])
      street([s*54.5,square,a],[s*54.5,square,b],s*pi/2,[4,0,5,2,1])
      if(s<0||a>0) street([s*66.5,square,a],[s*66.5,square,b],-s*pi/2,[2,5,3,1,0])
    }
    street([s*88,square,s>0?27:30],[s*88,square,6],-s*pi/2,[3,0,1,2])
    if(s<0) street([-88,square,-6],[-88,square,-22],pi/2,[1,2,0])
  }
  // Some have climbed into the hill beside the library.
  let hill=0
  for(let i=0;i<900&&hill<20;i++) {
    const s=i%2?1:-1,x=s*(76+rng()*88),z=-60-rng()*150,kind=kinds[Math.floor(rng()*6)],[w,d]=plots[kind]
    const y=land(x,z),drop=Math.max(...[[-w/2,0],[w/2,0],[-w/2,-d],[w/2,-d]].map(([a,b])=>abs(land(x+a,z+b)-y)))
    if(drop>4.5||!free(x,z-d/2,w+4,d+6)) continue
    if(build(kind,x,y+.3,z,s*-.25)) hill++
  }
  console.log(Object.values(counts).reduce((a,b)=>a+b,0),'houses',JSON.stringify(counts))
  for(const kind of kinds) show('house-'+kind,houses[kind],46)

  // --- furniture of the streets
  show('bay',()=>{
    const m=new Reed('bay')
    m.at(pose(0,0,-.55),()=>m.of(ashlar,()=>m.arch(sand,3,2.05,2.7,2.05,lift,1.1,16)))
    m.of(dressed,()=>m.mould(cream,2.05,2.7,2.05,.26,.07,16))
    m.shelves(4.1,.42,4.75,-1.12,.42)
    m.block(dressed,cream,0,0,-.62,4.1,.42,.9)
    for(const s of sides) m.bundle(s*3,0,.12,.27,lift-.5,7)
    m.block(dressed,cream,0,lift-.52,.12,6,.34,.95,.05)
    m.block(glaze,turquoise,0,lift-.86,.03,6,.32,.14)
    m.block(dressed,cream,0,-.02,.1,6,.36,.5,.05)
    return m
  },56)
  const tread=(half:number)=>()=>{
    const m=new Reed('step'),h=.1784,t=run/37
    m.of(paving,()=>m.slab(0xffe9c2,0,h-.075,.02,2*half,.075,t+.05,.02))
    m.of(oak,()=>m.face(0x4a3018,[-half,-.03,t/2-.1],[half,-.03,t/2-.1],[half,h-.07,t/2-.1],[-half,h-.07,t/2-.1]))
    m.of(scrolls,()=>{ const n=Math.floor(half*2/.125); for(let i=0;i<n;i++) if(m.rand()>.06) m.end(-half+.07+i*.125,.042,t/2-.03-.05*m.rand(),.05,[0xf4e2b4,0xe9cf93,0xdcb978,0xcfa566,0xf7ead0,0x53b7ad][Math.floor(m.rand()**1.4*6)]) })
    m.of(paving,()=>m.box(0xe6cc9c,0,-.3,-.05,2*half,.27+.04,t))
    return m
  }
  const far=(half:number,long:number,n:number,rise:number)=>()=>{ const m=new Reed('far step'); m.of(paving,()=>m.slab(0xf2d7a4,0,-.3,0,2*half,.3+rise/n,long/n+.01,.02)); return m }
  for(const [name,half,long,n,rise] of [['step-great',stairHalf,run,37,lift],['step-lane',laneHalf,run,37,lift],['step-upper',u.stairHalf,back-u.front,67,crown-square]] as const) {
    const near=name==='step-upper'?far(half,long,n,rise):tread(half), away=far(half,long,n,rise)
    ctx.mesh({name,geometry:near().geometry(),coarse:[away().geometry(),away().geometry(),away().geometry()],position:[0,0,0],ink:0,tone:1},{repeated:true,cellSize:20})
    ctx.place(name,placed.get(name)!)
  }
  show('knob',()=>{ const m=new Reed('knob'); m.drum(dressed,cream,0,0,[[0,.2],[.08,.22],[.14,.12],[.24,.16],[.38,.2],[.5,.15],[.56,.18],[.6,.12],[.6,.01]],10); return m },64)
  show('bollard',()=>{ const m=new Reed('bollard'); m.drum(lime,sand,0,0,[[0,.34],[.5,.27],[.56,.36],[.78,.38],[.86,.3],[.86,.01]],12); m.drum(bronze,gilt,0,0,[[.3,.31],[.32,.35],[.4,.35],[.42,.3]],12); return m },64)
  show('lamp',()=>{
    const m=new Reed('lamp')
    m.bundle(0,0,0,.14,2.7,6)
    m.drum(bronze,gilt,0,0,[[2.7,.1],[2.76,.36],[2.84,.36],[2.86,.2]],8)
    m.lantern(0,2.88,0,.2,.52)
    for(let i=0;i<4;i++) { const a=i*pi/2+pi/4; m.of(bronze,()=>m.rod(gilt,[.27*cos(a),2.84,.27*sin(a)],[.27*cos(a),3.42,.27*sin(a)],.022,.022,4)) }
    m.drum(bronze,gilt,0,0,[[3.4,.36],[3.48,.34],[3.66,.16],[3.8,.05],[3.95,.01]],8)
    return m
  },64)

  // --- pools, papyrus and trees
  const basin=new Reed('basin'),still2=new Reed('water')
  const pool=(x0:number,x1:number,z0:number,z1:number,y:number)=>{
    const w=x1-x0,d=z1-z0,x=(x0+x1)/2,z=(z0+z1)/2
    for(const [a,b,p,q] of [[x,z0+.3,w,.6],[x,z1-.3,w,.6],[x0+.3,z,.6,d-1.2],[x1-.3,z,.6,d-1.2]]) { basin.block(dressed,cream,a,y-.9,b,p,1.32,q,.07); body.box(a,y-.9,b,p,1.32,q) }
    basin.of(glaze,()=>basin.face(0x3aa39c,[x0,y-.7,z1],[x1,y-.7,z1],[x1,y-.7,z0],[x0,y-.7,z0]))
    body.box(x,y-1.2,z,w,.5,d)
    still2.of(water,()=>still2.face(0xffffff,[x0+.5,y+.18,z1-.5],[x1-.5,y+.18,z1-.5],[x1-.5,y+.18,z0+.5],[x0+.5,y+.18,z0+.5]))
  }
  for(const [a,b] of pools) {
    pool(-poolHalf,poolHalf,a,b,square)
    for(let z=a+2;z<b-1.5;z+=1.25) for(const s of sides) if(rng()<.74&&abs(((z+100)%11)-5.5)>1.6) plants.add('reeds',s*(poolHalf-1.2-1.3*rng()**2),square+.05,z+rng(),rng()*tau,1.05+.65*rng())
    for(let z=a+4;z<b;z+=8.6) for(const s of sides) { put('bench',pose(s*(poolHalf+3.2),square,z,-s*pi/2)); body.box(s*(poolHalf+3.2),square,z,.6,.45,2.4) }
  }
  for(const s of sides) for(const z of [31,3.8,-3.8,-45]) { put('lamp',pose(s*(poolHalf+1.3),square,z)); body.post(s*(poolHalf+1.3),square,z,.25,3) }
  show('bench',()=>{ const m=new Reed('bench'); m.block(dressed,cream,0,.33,0,2.4,.12,.62,.04); for(const s of sides) m.block(ashlar,sand,s*.8,0,0,.34,.33,.5,.04); return m },64)
  const tree=(kind:'gold-ginkgo'|'olive'|'orange'|'cypress'|'pine'|'magnolia-tree',x:number,z:number,y:number,k:number)=>plants.add(kind,x,y,z,rng()*tau,k)
  for(const s of sides) for(const z of [21,11,-13,-23,-33]) { tree('gold-ginkgo',s*17.6,z,square,.85+.25*rng()); put('ring',pose(s*17.6,square,z)) }
  for(let i=1;i<3;i++) for(const s of sides) for(const x of [stairHalf+3.4,40,57,74,113]) { tree('cypress',s*x,face(i)-1.5,level(i),.7+.25*rng()); put('ring',pose(s*x,level(i),face(i)-1.5,0,.62)) }
  for(const s of sides) for(const x of [16,26,46]) { tree('cypress',s*x,face(3)-2.6,square,.8+.3*rng()); put('ring',pose(s*x,square,face(3)-2.6,0,.7)) }
  for(const s of sides) for(const x of [14,24,40,52]) { tree(x===24?'magnolia-tree':'cypress',s*x,u.front-6,crown,1+.4*rng()); put('ring',pose(s*x,crown,u.front-6,0,.8)) }
  // The pools lie in a cloister of bound reeds. One walks behind it in the shade and sees the water between the stems.
  for(const s of sides) for(const [a,b] of [[27.4,6.4],[-6.4,-47]]) {
    const n=Math.round((a-b)/4.7), t=(a-b)/n, x=s*23.4
    for(let i=0;i<=n;i++) { put('stem',pose(x,square,a-i*t)); body.post(x,square,a-i*t,.42,5) }
    for(let i=0;i<n;i++) put('beam',new Matrix4().makeRotationY(pi/2).scale(new Vector3(t/4.7,1,1)).setPosition(x,square+5.3,a-(i+.5)*t))
  }
  show('stem',()=>{ const m=new Reed('stem'); m.bundle(0,0,0,.36,5.4,8); return m },64)
  show('beam',()=>{ const m=new Reed('beam'); m.block(dressed,cream,0,0,0,4.7,.44,.95,.04); m.block(glaze,turquoise,0,.44,0,4.7,.3,.82,.02); m.block(dressed,cream,0,.74,0,4.7,.3,1.3,.06); return m },64)
  // Work left standing in the lanes: jars, bales and lecterns.
  for(const s of sides) for(const [x,yaw] of [[33.2,-pi/2],[55.9,pi/2],[65.2,-pi/2]]) for(let z=25;z>-46;z-=5.5+4*rng()) {
    if(abs(z)<6||rng()<.25) continue
    const k=rng()
    if(k<.4) for(let i=0;i<2+rng()*2;i++) put('jar',pose(s*x,square,z+i*.85,rng()*tau,.7+.4*rng()))
    else if(k<.75) put('bale',pose(s*x,square,z,rng()*.4,.9))
    else { put('lectern',pose(s*(x+(x===55.9?.8:-.8)),square,z,s*yaw)); body.box(s*(x+(x===55.9?.8:-.8)),square,z,.6,1.2,.6) }
  }
  show('lectern',()=>{ const m=new Reed('lectern'); m.bundle(0,0,0,.11,1.12,6,oak,wood); m.at(new Matrix4().makeRotationX(.5).setPosition(0,1.15,0),()=>{ m.block(oak,wood,0,0,0,.86,.06,.62,.02); m.block(oak,wood,0,.04,.3,.86,.07,.05,.01); m.of(chalk,()=>m.patch(papyrus,6,1,(u,v)=>[(u-.5)*.66,.075+.025*sin(u*tau),(.5-v)*.46])) }); return m },64)
  show('ring',()=>{ const m=new Reed('ring'); m.drum(dressed,cream,0,0,[[0,1.15],[.36,1.15],[.42,1.08],[.42,.85],[.3,.82],[.3,.01]],18); return m },64)
  // Between the pools a round of glaze and bronze is let into the floor. All ways are counted from it.
  const rose=new Reed('rose')
  for(const [ink,c,a,b,y] of [[glaze,turquoise,0,1.5,.03],[bronze,gilt,1.5,1.72,.045],[lime,cream,1.72,2.3,.03],[bronze,gilt,2.3,2.4,.04]] as const) rose.of(ink,()=>rose.patch(c,1,40,(u,v)=>[mix(b,a,1-u)*sin(tau*v),square+y,-mix(b,a,1-u)*cos(tau*v)]))
  own('rose',rose.geometry(),[0,square,0])
  // The court where they read out of doors: rings of steps round a bowl of water.
  const r=reading,cx=(r.x0+r.x1)/2,cz=(r.z0+r.z1)/2,sunk=new Reed('sunk')
  for(let k=0;k<5;k++) {
    const y=square-k*.42, w=r.x1-r.x0-k*3.2,d=r.z1-r.z0-k*3.2,q=1.6
    for(const [x,z,a,b] of [[cx,cz+d/2-q/2,w,q],[cx,cz-d/2+q/2,w,q],[cx+w/2-q/2,cz,q,d-2*q],[cx-w/2+q/2,cz,q,d-2*q]]) { sunk.block(k%2?lime:dressed,k%2?sand:cream,x,y-.7,z,a,.7+(k?-.02:0),b,.05); body.box(x,y-.7,z,a,.7,b) }
    if(k===4) { sunk.of(paving,()=>sunk.face(0xf6ddb0,[cx-w/2,y-.42,cz+d/2],[cx+w/2,y-.42,cz+d/2],[cx+w/2,y-.42,cz-d/2],[cx-w/2,y-.42,cz-d/2])); body.box(cx,y-1.0,cz,w,.58,d) }
  }
  // Those who do not climb go down here by half steps.
  for(const s of sides) for(let k=0;k<5;k++) { const y=square-k*.42-.42,x=cx+s*((r.x1-r.x0)/2-1.6*(k+1)-.3); sunk.block(dressed,cream,x,y-.1,cz,.6,.31,4.4,.03); body.box(x,y-.1,cz,.6,.31,4.4) }
  pool(cx-3,cx+3,cz-3,cz+3,square-2.1)
  for(const [x,z] of [[r.x0+1.2,r.z0+1.2],[r.x1-1.2,r.z0+1.2],[r.x1-1.2,r.z1-1.2]]) tree('gold-ginkgo',x,z,square-.1,1.15)
  for(let i=0;i<6;i++) { const x=r.x0-1+i*6.6; if(i===2||i===5) { tree('cypress',x,r.z1+3.4,square,.75+.2*rng()); put('ring',pose(x,square,r.z1+3.4,0,.62)) } }
  for(const [x,z] of [[r.x0-3.2,r.z0+6],[r.x0-3.2,r.z0+12],[r.x0-3.2,r.z0+24]]) { put('bench',pose(x,square,z,pi/2)); body.box(x,square,z,.6,.45,2.4); put('lectern',pose(x+1.3,square,z,-pi/2)) }
  for(let i=0;i<7;i++) plants.add('reeds',cx-1.6+3.2*rng(),square-2.1,cz-1.6+3.2*rng(),rng()*tau,1)
  still('basins',basin.geometry()); still('sunk',sunk.geometry()); own('water',still2.geometry())

  // --- on the quay: jars, bales, coils of papyrus brought for copying
  for(let i=0;i<26;i++) { const x=(rng()<.5?-1:1)*(13+rng()*88),z=front-4.5-rng()*3.4; for(let k=0;k<2+rng()*3;k++) put(rng()<.55?'jar':'bale',pose(x+(k%3)*1.05,quay,z+(k>2?1.1:0)+rng()*.3,rng()*tau,.8+.35*rng())); body.box(x+.9,quay,z+.4,2.8,1,1.6) }
  show('jar',()=>{ const m=new Reed('jar'); m.drum(clay,0xd98a52,0,0,[[0,.2],[.1,.26],[.45,.42],[.75,.36],[.95,.17],[1.05,.19],[1.12,.24],[1.12,.12],[.9,.1]],14); return m },64)
  show('bale',()=>{ const m=new Reed('bale'); for(const [x,y] of [[-.3,.27],[.3,.27],[0,.77]]) { m.of(chalk,()=>m.rod(papyrus,[x,y,-.75],[x,y,.75],.27,.27,12)); for(const z of [-.45,.45]) m.of(bronze,()=>m.rod(gilt,[x,y,z],[x,y,z+.06],.285,.285,12)) } return m },64)
  for(let i=0;i<120;i++) { const s=rng()<.5?-1:1,x=s*(edge+10+rng()*80),z=60-rng()*280,y=land(x,z); if(y<3||!free(x,z,5,5)) continue; tree(rng()<.45?'cypress':rng()<.6?'olive':'pine',x,z,y-.15,.8+.6*rng()) }
  for(let i=0;i<70;i++) { const x=(rng()-.5)*230,z=-178-rng()*70,y=land(x,z); tree(rng()<.6?'cypress':'pine',x,z,y-.2,1+.7*rng()) }
  own('lights',lit.geometry())
  plants.bake()
  body.bake(ctx)

  const outline=new Reed('outline')
  for(let i=0;i<3;i++) outline.box(ochre,0,-6,mix(face(i+1),face(i),.5)-8,2*edge,6+level(i)+(i?9:0),20)
  outline.box(ochre,0,0,-10,2*edge,square+6,84); outline.box(sand,0,0,-122,2*hall.half,crown+20,58)
  for(const [,x,z,y,r,tops] of towers) outline.turn(sand,x,z,[[y-4,r*3],[y+Math.min(...tops),r*3],[y+tops[0],r*.9]],7)
  outline.patch(papyrus,4,4,(a,b)=>[-46+92*a,crown+20+9*abs(sin(a*tau))+15*b,mix(-90,-154,b)])
  outline.patch(papyrus,5,3,(a,b)=>[-24*a*a*(1.5-b),crown+20+15*b+44*a*(.4+.6*b),mix(-90,-150,b)])
  horizon(ctx,outline)
}
