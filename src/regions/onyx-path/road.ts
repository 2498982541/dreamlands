import { BufferGeometry, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three'
import { random } from '../../core/random.ts'
import type { BakeContext } from '../../core/site.ts'
import type { Vec3 } from '../../core/frames.ts'
import { noise } from '../giant-quarry/pit.ts'
import { axis, end, height, join, last, lip, point, smooth, width } from './track.ts'
import { attributes, boulder, scatter, Stone } from './stone.ts'

// Old falls from the cliff: where, how long, how deep. Low enough to walk over.
const falls=[[318,5,.3],[261,7,.42],[214,4,.27],[157,6,.4],[-196,6,.38],[-283,4,.3],[-371,8,.46],[-468,5,.33],[-577,7,.42],[-689,5,.36],[-771,4,.25]]
const bend=(z:number)=>Math.hypot(1,(axis(z+1)-axis(z-1))*.5)

export function rubble(x:number,z:number) {
  let h=0
  for(const [at,long,deep] of falls) {
    const t=(z-at)/long
    if(Math.abs(t)>1) continue
    const side=at<join || at%2 ? 1 : -1, off=(x-axis(z))*side/width(z,side)
    h+=deep*(1-t*t)**2*(.16+.84*smooth((off+1.1)/2))*(.62+.76*noise(x/1.5,4,z/1.5))
  }
  return h
}
// Sledges heavier than anything known went this way until the stone gave in.
function worn(x:number,z:number) {
  const a=(x-axis(z))/bend(z)+.13*Math.sin(z*.071)+.08*Math.sin(z*.31), side=Math.abs(Math.abs(a)-.62)
  const rut=(1-smooth((side-.06)/.15))*(.35+.65*smooth(noise(z/9,1,a>0 ? 3 : 8)*2.4-.6))
  const plate=noise(x/1.9,2,z/2.6)*.045+noise(x/.7,5,z/.7)*.018
  return {depth:.006+plate+.085*rut,rut}
}

function wall(ctx:BakeContext,rows:number[],side:number) {
  const hull=new Stone()
  const section=(z:number)=>{
    const a=axis(z)+side*width(z,side), b=a+side*3, y=height(z)
    return [[a,y-.44,z],[a,y+23,z],[b,y+23,z],[b,y-.44,z]] as Vec3[]
  }
  let prev=section(rows[0])
  hull.quad(prev[3],prev[2],prev[1],prev[0],1)
  for(const z of rows.slice(1)) {
    const next=section(z)
    for(let i=0;i<4;i++) hull.quad(prev[i],prev[(i+1)%4],next[(i+1)%4],next[i],1)
    prev=next
  }
  hull.quad(prev[0],prev[1],prev[2],prev[3],1)
  ctx.collider(side<0 ? 'west' : 'east',hull.geometry())
}
function footing(ctx:BakeContext,rows:number[]) {
  const hull=new Stone(), parts=7
  const section=(z:number)=>{
    const l=lip(z), r=axis(z)+width(z,1), y=height(z)
    const line:Vec3[]=[[l,y-1.5,z]]
    for(let i=0;i<=parts;i++) {
      const x=l+(r-l)*i/parts
      line.push([x,y+rubble(x,z),z])
    }
    return [...line,[r,y-1.5,z]] as Vec3[]
  }
  let prev=section(rows[0])
  const cap=(s:Vec3[],front:boolean)=>{
    for(let i=1;i<s.length-1;i++) if(front) hull.tri(s[0],s[i+1],s[i],1); else hull.tri(s[0],s[i],s[i+1],1)
  }
  cap(prev,true)
  for(const z of rows.slice(1)) {
    const next=section(z), n=next.length
    for(let i=0;i<n;i++) hull.quad(prev[i],prev[(i+1)%n],next[(i+1)%n],next[i],1)
    prev=next
  }
  cap(prev,false)
  ctx.collider('footing',hull.geometry())
}

function pavement(ctx:BakeContext,start:number,stop:number) {
  const p:number[]=[], colour:number[]=[], flow:number[]=[], tone:number[]=[], index:number[]=[]
  const inner=[-.92,-.8,-.69,-.55,-.42,0,.42,.55,.69,.8,.92], count=inner.length+6
  const rows=Math.round((stop-start)*1.25)
  for(let j=0;j<=rows;j++) {
    const z=start+(stop-start)*j/rows, k=bend(z), l=z>join ? lip(z)-1.1*k : lip(z)+.1, r=axis(z)+width(z,1)+1.1*k
    const mid=inner.map(o=>Math.min(r,Math.max(l,axis(z)+o*k)))
    const xs=[l,l+(mid[0]-l)*.4,l+(mid[0]-l)*.75,...mid,r-(r-mid.at(-1)!)*.7,r-(r-mid.at(-1)!)*.35,r]
    const open=smooth((26-z)/40)
    for(const x of xs) {
      const {depth,rut}=worn(x,z), h=rubble(x,z)
      p.push(x,height(z)-depth*(z>last ? .4 : 1)+h,z)
      colour.push(.85*open,.3+.5*open,1)
      flow.push(0,0,1,.32*rut*(1-rut)*4-.2*rut)
      tone.push(1,.42+.4*noise(x/2.3,8,z/3.1))
    }
    if(!j) continue
    const o=j*count
    for(let i=1;i<count;i++) for(const [a,b,c] of [[o-count+i-1,o+i-1,o+i],[o-count+i-1,o+i,o-count+i]])
      if((p[3*b]-p[3*a])*(p[3*c+2]-p[3*a+2])-(p[3*b+2]-p[3*a+2])*(p[3*c]-p[3*a])<-1e-5) index.push(a,b,c)
  }
  const g=new BufferGeometry()
  for(const [name,list,size] of [['position',p,3],['color',colour,3],['flow',flow,4],['inkTone',tone,2]] as const)
    g.setAttribute(name,new Float32BufferAttribute(list,size))
  g.setAttribute('uv',new Float32BufferAttribute(new Float32Array(p.length/3*2),2))
  g.setIndex(index).computeVertexNormals()
  ctx.mesh({name:'shale',geometry:attributes(g),position:[0,0,0],ink:1,tone:1})
}

export function road(ctx:BakeContext,ledge:boolean) {
  const rng=random(ctx.site.id+'/shale')
  const start=ledge ? end-3 : join, stop=ledge ? join : 646
  const rows=Array.from({length:stop-start+1},(_,i)=>start+i)
  for(const side of ledge ? [1] : [-1,1]) wall(ctx,rows,side)
  footing(ctx,rows)
  pavement(ctx,start,stop)
  const chips:Matrix4[]=[], blocks:Matrix4[]=[], up=new Vector3(), turn=new Quaternion()
  function drop(list:Matrix4[],x:number,z:number,size:number,sunk:number) {
    up.set(rng()-.5,2.1,rng()-.5).normalize()
    turn.setFromUnitVectors(new Vector3(0,1,0),up).multiply(new Quaternion().setFromAxisAngle(new Vector3(0,1,0),rng()*6.3))
    const y=height(z)+rubble(x,z)-worn(x,z).depth+size*(.5-sunk)
    list.push(new Matrix4().compose(new Vector3(x,y,z),turn,new Vector3(size*(.7+.6*rng()),size*(.5+.4*rng()),size*(.7+.6*rng()))))
  }
  for(const z of rows.slice(1)) {
    const amount=1.5*bend(z)*(.4+1.5*noise(z/13,6,2))
    for(let n=0;n<amount;n++) {
      // Feet and runners keep the middle clear. Splinters gather at the walls.
      const t=z-rng(), side=ledge ? (rng()<.8 ? 1 : -1) : rng()<.5 ? -1 : 1, u=.55+.46*rng()**.6
      drop(chips,axis(t)+side*u*width(t,side),t,.05+rng()**3*(side<0 && ledge ? .12 : .34),.22)
    }
  }
  for(const [at,long,deep] of falls) if(ledge===(at<join)) for(let n=0;n<long*17;n++) {
    const z=at+(rng()+rng()-1)*long*1.05, side=at<join || at%2 ? 1 : -1, off=1-1.9*rng()**1.9
    const size=.08+rng()**2.6*(off>.6 ? .95 : .26)*(.6+deep)
    drop(size>.3 ? blocks : chips,axis(z)+side*off*width(z,side),z,size,.3)
  }
  scatter(ctx,'gravel',boulder(rng,9,ledge ? .95 : .5),chips)
  scatter(ctx,'boulders',boulder(rng,13,ledge ? .95 : .5),blocks,64)
  const profile=new Stone()
  for(let z=start+24;z<=stop;z+=24) profile.quad(point(z-24,0,-40),point(z,0,-40),point(z,9,36),point(z-24,9,36),.47)
  return profile
}
