import { random } from '../../core/random.ts'
import { styles, type House, type Style } from '../_kit-ulthar/house.ts'
import { edge, ground, paving, places, streets } from './plan.ts'

// Ground that belongs to something else [x,z,radius].
export const reserved=[[-53,37,20],[-29,51.5,9.5],[-24,54,6],[88,-62,19],[0,-52,7.6],[15,7,14.5]] as const
export const inn={x:-33.4,z:50,y:12.75,yaw:Math.atan2(-.936,-.351)}

type Plot={x:number;z:number;w:number;d:number;yaw:number}
function corners({x,z,w,d,yaw}:Plot,grow=0) {
  const c=Math.cos(yaw),s=Math.sin(yaw),h=w/2+grow
  return [[-h,grow],[h,grow],[h,-d-grow],[-h,-d-grow]].map(([a,b])=>[x+a*c+b*s,z-a*s+b*c])
}
export function overlap(a:Plot,b:Plot,gap:number) {
  const p=corners(a,gap/2),q=corners(b,gap/2)
  for(const yaw of [a.yaw,b.yaw]) for(const [u,v] of [[Math.cos(yaw),-Math.sin(yaw)],[Math.sin(yaw),Math.cos(yaw)]]) {
    const i=p.map(([x,z])=>x*u+z*v),j=q.map(([x,z])=>x*u+z*v)
    if(Math.max(...i)<=Math.min(...j) || Math.max(...j)<=Math.min(...i)) return false
  }
  return true
}

const moods:Record<string,Style[]>={
  high:['timber','ochre','pink','stone','shutters','timber','gallery','green'],
  hatheg:['stone','timber','green','ochre'], inn:['stone','pink','shingle','timber','shutters'],
  steps:['stone'], weavers:['green','shutters','timber','pink','gallery'], dyers:['shingle','ochre','shutters','stone','pink'],
  cobblers:['timber','shingle','green','ochre','stone'], dylath:['timber','green','stone','shutters'], ropewalk:['shutters','stone','shingle','green','pink'], market:styles,
}

export function settle() {
  const houses:House[]=[], rng=random('ulthar plots')
  const free=(p:Plot,gap:number)=>{
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
    for(let i=0;i<=4;i++) for(let j=0;j<=4;j++) {
      const a=(i/4-.5)*p.w,b=.5-j/4*(p.d+.5), x=p.x+a*c+b*s, z=p.z-a*s+b*c
      if(paving(x,z)<(j?.35:.1) || edge(x,z)>-1.5) return false
      if(reserved.some(([u,v,r])=>Math.hypot(x-u,z-v)<r)) return false
    }
    return !houses.some(h=>Math.abs(h.x-p.x)+Math.abs(h.z-p.z)<34 && overlap(h,p,gap))
  }
  function build(p:Plot,street:string,grand:number) {
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
    const at=(a:number,b:number)=>ground(p.x+a*c+b*s,p.z-a*s+b*c)
    const near=[-.3,0,.3].map(a=>at(a*p.w,.5))
    const y=Math.max(...near)*.6+Math.min(...near)*.4+.52
    const low=Math.min(at(-p.w/2,-p.d),at(p.w/2,-p.d),at(0,-p.d/2),...near)
    // The hilltop belongs to the tower: from the bridge nothing stands before it.
    if(street==='steps' && y>13) return false
    const list=moods[street], last=houses.at(-1)?.style
    let style=list[Math.floor(rng()*list.length)]
    if(style===last) style=list[(list.indexOf(style)+1)%list.length]
    const storeys=rng()<grand?3:2
    const fronted=p.w<6.2 ? rng()<.8 : rng()<.34
    const pitch=1.22+.38*rng()-(fronted?0:Math.max(0,p.d-7.5)*.05)
    const half=(fronted?p.w:p.d)/2, top=y+2.7+(storeys-1)*2.55+half*pitch
    // Nothing may stand before the balcony of the inn.
    if(p.x>-26 && p.x<6 && p.z>36 && p.z<72 && top>10.6) return false
    houses.push({...p,y,storeys,style,fronted,pitch,jetty:style==='stone'?0:.32+.2*rng(),lean:(rng()-.5)*.034,seed:rng()*6,open:[false,false],drop:y-low+1,pend:0})
    return true
  }
  const [mx,mz,mr]=places[0]
  for(let i=0;i<120;i++) {
    const a=i*2*Math.PI/120, w=5.2+3*rng(), d=7+2.4*rng(), r=mr+.5
    const p={x:mx+r*Math.sin(a),z:mz+r*Math.cos(a),w,d,yaw:a+Math.PI}
    if(free(p,.12)) build(p,'market',.85)
  }
  for(const {name,width,nodes} of streets.filter(s=>moods[s.name])) for(const side of [-1,1]) for(let i=1;i<nodes.length;i++) {
    const [ax,az]=nodes[i-1],[bx,bz]=nodes[i], length=Math.hypot(bx-ax,bz-az), dx=(bx-ax)/length,dz=(bz-az)/length
    let s=0, gap=0
    while(s<length) {
      const w=name==='high'?5+3.2*rng():4.6+2.8*rng(), d=6.6+2.6*rng()
      let done=false
      for(const [f,g] of [[1,1],[.85,.8],[.72,.62]]) {
        const u=s+w*f/2+gap, off=width/2+.42+.4*rng()
        const p={x:ax+dx*u-dz*side*off,z:az+dz*u+dx*side*off,w:w*f,d:d*g,yaw:Math.atan2(dz*side,-dx*side)+(rng()-.5)*.05}
        if(u+w*f/2>length+2 || !free(p,.1) || !build(p,name,name==='high'?.75:name==='dylath'?.3:name==='ropewalk'?.2:.5)) continue
        s=u+w*f/2
        gap=rng()<.16?1.6+rng():.12+.2*rng()
        done=true
        break
      }
      if(!done) s+=.6
    }
  }
  // Behind the rows: cottages and lofts wherever a yard is wide enough.
  for(let i=0;i<1500;i++) {
    const x=-80+200*rng(),z=-70+200*rng()
    const lane=paving(x,z)
    if(lane<2.4 || lane>17 || edge(x,z)>-4) continue
    const e=.5, gx=paving(x+e,z)-paving(x-e,z), gz=paving(x,z+e)-paving(x,z-e)
    const p={x,z,w:4.6+1.8*rng(),d:5.4+1.6*rng(),yaw:Math.atan2(-gx,-gz)+Math.round(rng()*1.2)*Math.PI/2}
    if(free(p,1.5)) build(p,rng()<.5?'dyers':'cobblers',.12)
  }
  for(const h of houses) for(const [i,k] of [-1,1].entries()) {
    const a=k*(h.w/2+1.2), c=Math.cos(h.yaw), s=Math.sin(h.yaw)
    const beside={x:h.x+a*c-s,z:h.z-a*s-c,w:1.7,d:h.d-2.4,yaw:h.yaw}
    h.open[i]=!houses.some(o=>o!==h && Math.abs(o.x-h.x)+Math.abs(o.z-h.z)<34 && overlap(o,beside,0))
  }
  return passages(houses)
}

// Rows of houses close up round their yards. Each yard gets an arched passage under one of them,
// so that nobody who comes down over the roofs has to stay there.
const e=.5, x0=-90,z0=-80, w=440,d=440
function passages(houses:House[]) {
  const room=new Int32Array(w*d)
  for(const h of houses) {
    const c=Math.cos(h.yaw),s=Math.sin(h.yaw),near=.45,r=Math.hypot(h.w,h.d)+1
    for(let i=Math.floor((h.x-r-x0)/e);i<(h.x+r-x0)/e;i++) for(let j=Math.floor((h.z-r-z0)/e);j<(h.z+r-z0)/e;j++) {
      const u=x0+i*e-h.x,v=z0+j*e-h.z,a=u*c-v*s,b=u*s+v*c
      if(Math.abs(a)<h.w/2+near&&b<near&&b>-h.d-near) room[j*w+i]=-1
    }
  }
  // The outer world is yard number one.
  let yards=0
  const size=[0]
  for(let k=0;k<w*d;k++) if(!room[k]) {
    const cells=[k]
    room[k]=++yards
    for(const a of cells) for(const b of [a-1,a+1,a-w,a+w]) if(b>=0&&b<w*d&&!room[b]) { room[b]=yards; cells.push(b) }
    size.push(cells.length)
  }
  const open=new Set([1])
  const at=(h:House,a:number,b:number)=>{
    const c=Math.cos(h.yaw),s=Math.sin(h.yaw),x=h.x+a*c+b*s,z=h.z-a*s+b*c
    return {yard:room[Math.round((z-z0)/e)*w+Math.round((x-x0)/e)],y:ground(x,z)-h.y}
  }
  for(let more=true,round=0;more;round++) {
    more=false
    // The first round adds short cuts here and there, the others only what is needed.
    for(const [i,h] of houses.entries()) for(const side of h.w<5.2?[0]:[-1,1]) {
      if(h.pend) continue
      const x=side*(h.w/2-1.15), f=at(h,x,.85), b=at(h,x,-h.d-.85), mid=at(h,x,-h.d/2)
      if(!(f.yard>0&&b.yard>0) || open.has(f.yard)===open.has(b.yard)&&(round||i%5||!open.has(b.yard)) || Math.max(f.y,b.y,mid.y)>.45 || Math.abs(f.y-b.y)>.45*h.d) continue
      h.pend=side||2
      open.add(f.yard).add(b.yard)
      more=true
    }
  }
  const closed=size.flatMap((n,i)=>i&&n>5&&!open.has(i)?[i]:[])
  // Where no wall lends itself to an arch, the yard loses its smallest house.
  for(const yard of closed) {
    const round=houses.filter(h=>[[0,.85],[0,-h.d-.85],[h.w/2+.85,-h.d/2],[-h.w/2-.85,-h.d/2]].some(([a,b])=>at(h,a,b).yard===yard)
      && [[0,.85],[0,-h.d-.85],[h.w/2+.85,-h.d/2],[-h.w/2-.85,-h.d/2]].some(([a,b])=>open.has(at(h,a,b).yard)))
    if(round.length) houses.splice(houses.indexOf(round.reduce((a,b)=>a.w*a.d<b.w*b.d?a:b)),1)
    else console.log('closed yard',size[yard])
  }
  console.log(houses.length,'houses,',yards,'yards,',houses.filter(h=>h.pend).length,'passages,',closed.length,'opened')
  return houses
}
