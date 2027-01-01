import { Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import { random } from '../../core/random.ts'
import type { Bake } from '../../core/site.ts'
import { bakedTerrain } from '../../../tools/world/runtime.ts'
import { boulders, drop, pebbles, pick, scatter, seat, slabs, stones, type Bed as Rocks, type Rock } from '../_kit-rock/rocks.ts'
import { apron, at, board, Cut, flame, fur, horn, lit, post, ring, shale, slab, soot, stone, straw, tau, tile } from './stone.ts'
import { bend, hearth, huts, trail } from './site.ts'

export const inputs=['build/world-patches.json']

function hovel(g:Cut,w:number,h:number,rng:()=>number) {
  const n=14,d=tau/n,high=h/7
  const point=(a:number,y:number,r:number):Vec3=>[r*Math.sin(a),y,r*Math.cos(a)]
  const rim=(y:number,r:number)=>ring(n,a=>point(a-d/2,y,r))
  g.loft([rim(-1.5,w*.91),rim(h,w*.76)],soot)
  for(let i=0;i<n;i++) {
    const a=i*d
    const stonework=(l:number,r:number,lo:number,hi:number)=>{
      const outer=w*(.99-.05*lo)+rng()*.103
      const row=(y:number,radius:number)=>[point(l,y,radius),point(r,y,radius),
        point(r,y,w*.66),point(l,y,w*.66)]
      g.loft([row(lo,outer),row(hi-.021,outer-.04)],slab,.49+.51*rng())
    }
    const start=a-.5*d,end=a+.5*d
    for(let k=0;k<7;k++) {
      const low=k ? k*high : -1.4
      if(!i && k<5) continue
      if([2,6,10,12].includes(i) && (k===3||k===4)) {
        stonework(start,a-.185*d,low,(k+1)*high)
        stonework(a+.185*d,end,low,(k+1)*high)
      } else if(rng()<.42){
        const m=a+d*(rng()-.5)*.45
        stonework(start,m,low,(k+1)*high)
        stonework(m,end,low,(k+1)*high)
      } else stonework(start,end,low,(k+1)*high)
    }
    if([2,6,10,12].includes(i)){
      const l=at(0,0,0,a),r=w*.865
      const p=(x:number,y:number,z:number)=>l(x,high*(4+y),r+z)
      for(const side of [-1,1]) for(const t of [-1,1]) {
        const x=side*w*.082
        g.face([p(x,t,.02),p(side*.023,t,.02),p(side*.023,.063*t,.02),p(x,.063*t,.02)],lit,.74+.26*rng())
      }
      g.rod(p(-.31,-1,.11),p(.31,-1,.11),.069,.081,post,.96,5)
      g.rod(p(-.32,1,.08),p(.32,1,.08),.091,.083,post,.89,5)
    }
  }
  const span=w*.422
  g.box(0,-.62,w*.915,span,high*5+.62,.14,soot)
  for(let i=0;i<6;i++) g.box((i-2.5)*span/6,-.16,w*.939,span/6-.012,5*high+.14,.084,board,.62+.38*rng())
  for(const h of [.32,1.02,1.72]) g.box(0,h*high*2.6,w*.939+.045,span-.05,.055,.03,soot,.9)
  for(const side of [-1,1]) g.box(side*span*.54,-.64,w*.979,.27,5*high+.71,.31,post,.82,.045)
  g.box(0,5*high,w*.982,span+.75,.37,.52,post,1,.068)
  const lean=(rng()-.5)*1.07,rise=w*(.38+.205*Math.sin(w*15))
  const roof=(k:number,angle:number,offset:number):Vec3=>{
    const f=k/4
    const [x,,z]=point(angle,0,w*(1.027-.91*f))
    return [x+lean*f,h-.14+rise*f+offset+.142*Math.sin(angle*3)+.087*Math.sin(angle*5),z]
  }
  for(let k=0;k<4;k++) {
    const m=[22,18,13,8][k]
    for(let i=0;i<m;i++) {
      const a=tau*i/m+.13*k,b=a+tau/m,t=.19+.13*rng()
      const layer=(v:number)=>[roof(k,a,v),roof(k,b,v),roof(k+1,b,v+.055),roof(k+1,a,v+.055)]
      g.loft([layer(-.091),layer(t)],tile,.59+.41*rng())
    }
  }
  const top=h+rise
  g.loft([ring(9,a=>[lean+.67*Math.sin(a),top-.13,.67*Math.cos(a)]),
    ring(9,a=>[lean+.44*Math.sin(a),top+.26,.44*Math.cos(a)])],stone,.87)
  return top
}

function dancer(g:Cut) {
  const rows=[[.77,.18,.13,0],[.92,.161,.13,0],[1.05,.147,.119,-.04],[1.26,.246,.158,-.052],
    [1.36,.253,.125,-.01],[1.42,.147,.096,.06],[1.51,.089,.079,.13]]
  g.loft(rows.map(([y,w,d,z])=>ring(12,a=>[w*Math.sin(a),y,z+d*Math.cos(a)])),fur,.82)
  g.oval(0,1.542,.152,.153,.18,.135,fur,.95,12)
  g.oval(0,1.504,.246,.15,.084,.084,horn,.51)
  g.rod([-.134,1.506,.286],[.134,1.506,.286],.022,.023,soot)
  g.rod([0,.89,-.085],[0,.75,-.286],.066,.043,fur)
  g.rod([0,.75,-.286],[.047,.66,-.281],.045,.023,fur)
  for(const s of [-1,1]){
    g.oval(.069*s,1.584,.269,.027,.019,.021,horn)
    g.rod([.118*s,1.568,.129],[.229*s,1.61,.094],.04,.014,horn,.53)
    const line=(arr:number[][],kind:number)=>{
      for(let i=1;i<arr.length;i++){
        const [a,b,c,r]=arr[i-1],[x,y,z,t]=arr[i]
        g.rod([a*s,b,c],[x*s,y,z],r,t,kind,.96,7)
      }
    }
    line([[.09,1.65,.138,.065],[.211,1.744,.05,.05],[.238,1.846,.095,.033],[.197,1.918,.21,.006]],horn)
    const y=s>0 ? 1.72 : 1.07
    line([[.18,1.32,0,.094],[.438,y,.084,.066],[.56,y+.21,.217,.048],[.64,y+.28,.21,.049]],fur)
    for(let f=0;f<3;f++) g.rod([s*.621,y+.26,.215],[s*(.67+.047*f),y+.408-.039*f,.19+f*.008],.023,.009,horn,.7,5)
    line([[.09,.84,0,.128],[.213,.53,.137,.09],[.246,.286,-.024,.067],[.267,.108,.036,.052]],fur)
    for(const toe of [-1,1]) g.rod([s*.265,.128,.053],[s*.267+toe*.054,.006,.109],.056,.062,horn,.55,6)
    for(let i=0;i<5;i++) {
      const x=.109+.027*i
      g.rod([s*x,1.35,.038],[s*(x+.112),1.16+.026*i,.036],.064,.012,fur,.73,5)
    }
  }
}

// What the wind left on the shelf: gravel in drifts, a few split blocks, dead grass
// round their feet and along the walls.
function litter(ctx:Parameters<Bake>[0],bed:(x:number,z:number)=>number) {
  const rng=random('drift of Leng'),beds:Rocks={},tufts:Matrix4[]=[]
  const wall=(x:number,z:number)=>Math.min(...huts.map(([u,v,,w])=>Math.hypot(x-u,z-v)-w))
  const straws=(x:number,z:number,n:number,spread:number)=>{
    for(let i=0;i<n;i++) {
      const a=x+(rng()-.5)*spread,b=z+(rng()-.5)*spread,s=.55+.8*rng()
      if(wall(a,b)>.12 && !trail(bend,a,b)) tufts.push(new Matrix4().makeRotationY(rng()*tau).scale(new Vector3(s,s*(.7+.6*rng()),s)).setPosition(a,bed(a,b),b))
    }
  }
  for(let i=0;i<4300;i++) {
    const x=(2*rng()-1)*58,z=(2*rng()-1)*58,road=trail(bend,x,z),d=wall(x,z)
    if(Math.hypot(x,z+19)<4.4 || d<.3) continue
    const drift=Math.abs(Math.sin(.28*x-.53*z))
    let w=.035+.11*rng()**2
    let list:readonly Rock[]=pebbles
    if(!road && rng()<.17*drift+.03) { w=.10+.16*rng(); list=stones }
    if(!road && d>1.2 && rng()<.022) { w=.32+.55*rng()**2; list=rng()<.5?slabs:boulders }
    if(road && rng()<.45) continue
    const name=pick(list,rng)
    drop(beds,name,seat(name,x,bed(x,z),z,w,rng))
    if(w>.3) straws(x,z,9,w*3.4)
  }
  for(const [x,z,,w] of huts) for(let i=0;i<26;i++) {
    const a=rng()*tau,r=w+.18+.5*rng()**2
    straws(x+r*Math.sin(a),z+r*Math.cos(a),1,.2)
  }
  for(let i=0;i<420;i++) straws((2*rng()-1)*56,(2*rng()-1)*56,1+Math.floor(3*rng()),1.1)
  scatter(ctx,beds,{prefix:'scree-',cellSize:24,solid:.36,tint:.34})
  const tuft=new Cut()
  for(let i=0;i<17;i++) {
    const a=i*2.4,r=.09*Math.sqrt(rng()),h=.13+.24*rng(),lean=.05+.17*rng(),w=.0045+.004*rng()
    const x=r*Math.sin(a),z=r*Math.cos(a),u=Math.cos(a+.6),v=-Math.sin(a+.6)
    const at=(t:number,s:number):Vec3=>[x+Math.sin(a)*lean*t*t+u*w*s,h*t-.02,z+Math.cos(a)*lean*t*t+v*w*s]
    tuft.face([at(0,-1.4),at(0,1.4),at(.55,1),at(.55,-1)],straw,.6+.4*rng())
    tuft.face([at(.55,-1),at(.55,1),at(1,0)],straw,.8+.2*rng())
  }
  const geometry=tuft.geometry()
  geometry.deleteAttribute('inkTone')
  const blade=geometry.attributes.position,colour:number[]=[]
  for(let i=0;i<blade.count;i++) { const t=Math.min(1,blade.getY(i)*3.4); colour.push(.13+.22*t,.095+.17*t,.045+.09*t) }
  geometry.setAttribute('color',new Float32BufferAttribute(colour,3))
  // Thin blades take the light of the ground they stand on.
  const n=geometry.attributes.normal,v=new Vector3()
  for(let i=0;i<n.count;i++) { v.fromBufferAttribute(n,i).multiplyScalar(.35); if(v.y>-.07) v.y+=1; v.normalize().toArray(n.array,3*i) }
  ctx.mesh({name:'scree-straw',geometry,coarse:[geometry,geometry,geometry],position:[0,0,0],ink:1,tone:1},{repeated:true,cellSize:24})
  ctx.place('scree-straw',tufts)
}

export const bake:Bake=async ctx=>{
  const rng=random('plateau of Leng')
  const [east,y,south]=ctx.site.origin
  const terrain=bakedTerrain('build/assets/world',['leng'])
  const bed=(x:number,z:number)=>terrain.sample('surface',east+x,south+z).height-y
  const houses=new Cut(),body=new Cut(),horizon=new Cut()
  const outliers=[[-210,12],[-279,-299],[-135,-106],[343,-117],[96,-142],[-183,248]]
  for(const [x,z,a,w] of huts) {
    const height=bed(x,z),h=3.13+.88*rng()
    body.map=houses.map=horizon.map=at(x,height,z,a)
    const top=hovel(houses,w,h,rng)
    body.loft([[-1.3,1],[h,.86],[top+.23,.17]].map(([v,r])=>ring(14,t=>[w*r*Math.sin(t),v,w*r*Math.cos(t)])),stone)
    horizon.loft([[-2,1],[h,.94],[top+.25,.09]].map(([v,r])=>ring(8,t=>[w*r*Math.sin(t),v,w*r*Math.cos(t)])),stone)
  }
  houses.emit(ctx,'granite')
  horizon.emit(ctx,'far-huts')
  horizon.silhouette(ctx)
  const fire=new Cut(),sparks=new Cut()
  const [x,z]=hearth
  fire.map=at(x,bed(x,z)+.04,z)
  for(let i=0;i<13;i++) {
    const a=i*2.4,r=.61+.28*rng()
    fire.oval(1.04*Math.cos(a),.105,1.04*Math.sin(a),.23,.16,.19,stone,.58,6)
    fire.rod([Math.sin(a)*r,.09,Math.cos(a)*r],[-.24*Math.sin(a),.62,-.17*Math.cos(a)],.11,.076,soot)
  }
  function blaze(c:Cut,h:number,n:number) {
    for(let i=0;i<n;i++){
      const a=i*2.4,r=rng()*.58,top=h*(1.-r)*(.52+.57*rng())
      c.loft([0,.27,.61,1].map(f=>ring(6,t=>{
        const w=.03+.26*Math.sin((.67+f*.33)*Math.PI)
        return [r*Math.sin(a)+w*Math.sin(t)+.24*Math.sin(7*f+a)*f,.21+top*f,r*Math.cos(a)+w*Math.cos(t)]
      })),flame,1-r*1.6)
    }
  }
  // Embers only. The runtime lets the flames stand on them.
  for(let i=0;i<14;i++) fire.oval(.55*Math.sqrt(rng())*Math.cos(i*2.4),.1,.55*Math.sqrt(rng())*Math.sin(i*2.4),.14,.08,.12,flame,.3*rng(),6)
  fire.emit(ctx,'coals')
  for(const [i,[u,v]] of outliers.entries()) {
    const k=bed(u,v)
    sparks.map=at(u,k,v)
    blaze(sparks,3.62,7)
    if(i!==1 && i!==3) continue
    const a=rng()*tau
    body.map=sparks.map=at(u-9,bed(u-9,v-7),v-7,a)
    hovel(sparks,3.2,3.36,rng)
    body.rod([0,-1,0],[0,4,0],3.2,2.36,stone)
  }
  sparks.emit(ctx,'distant')
  ctx.collider('hovels',body.geometry())
  const figure=new Cut()
  dancer(figure)
  figure.emit(ctx,'horned',Array.from({length:7},(_,i)=>new Matrix4().setPosition(
    new Vector3(hearth[0]+3*Math.sin(i*tau/7),-1.33,hearth[1]+3*Math.cos(i*tau/7)))))
  apron(ctx,bed,60,shale)
  litter(ctx,bed)
}
