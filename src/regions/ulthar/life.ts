import { Sphere, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import { localToFrame } from '../../core/coordinates.ts'
import type { SiteRuntime } from '../../core/site.ts'
import { life } from '../../render/extensions/life.ts'
import type { Group, Model } from '../../life/data.ts'
import { actor, group, type Motion } from '../../life/motion.ts'
import { random } from '../../core/random.ts'
import { tower } from '../_kit-ulthar/temple.ts'
import { edge, ground, paving, places, streets } from './plan.ts'
import { inn } from './town.ts'

type Cat='cat-black'|'cat-grey'|'cat-white'
// Tints above one are coats of their own: ginger and brown tabby over the white fur.
const coats:[Cat,number][]=[['cat-black',0],['cat-grey',0],['cat-white',0],['cat-white',1.2],['cat-white',1.8],['cat-black',0],['cat-white',1.2],['cat-grey',0]]

// They all look the same way, to where the moon will stand over the northern hills.
const north=Math.PI
export function cats(rt:SiteRuntime,perches:Float32Array) {
  const {site,gpu}=rt, rng=random('cats of ulthar'), {uDreamer,uWorldEye,uMoon}=gpu.frame
  const spots:[number,number,number,number][]=[]
  for(let i=0;i+3<perches.length;i+=4) if(perches[i]||perches[i+2]) spots.push([perches[i],perches[i+1],perches[i+2],perches[i+3]])
  // A high crest, long enough to run along, close before the balcony of the inn.
  const crest=(p:readonly number[])=>spots.filter(q=>!q[3]&&Math.hypot(q[0]-p[0],q[2]-p[2])<7&&Math.abs(q[1]-p[1])<.4)
  const seen=([x,y,z]:readonly number[])=>y-.08*Math.hypot(x+21,z-53)
  const stage=spots.filter(p=>!p[3]&&p[0]>-12&&p[0]<26&&p[2]>16&&p[2]<62&&crest(p).length>4).reduce((a,b)=>seen(b)>seen(a)?b:a)
  const ridge=crest(stage)
  const from=ridge.reduce((a,b)=>Math.hypot(a[0]-stage[0],a[2]-stage[2])>Math.hypot(b[0]-stage[0],b[2]-stage[2])?a:b)
  const street:[number,number][]=[]
  for(let i=0;i<4000&&street.length<84;i++) {
    const x=-70+180*rng(),z=-60+185*rng(),d=paving(x,z)
    if(d>-.35||d<-2.6||edge(x,z)>-4||Math.hypot(x-places[1][0],z-places[1][1])<9) continue
    const alone=street.every(([u,v])=>Math.hypot(u-x,v-z)>.62), company=street.some(([u,v])=>Math.hypot(u-x,v-z)<2.4)
    if(alone && (company||rng()<.2)) street.push([x,z])
  }
  const dreamer=new Vector3()
  function place(x:number,y:number,z:number) { return localToFrame(site,[x,y,z]) }

  function sitter(models:Record<string,Model>,[x,y,z,kind]:[number,number,number,number],night:boolean):Motion {
    const [coat,tint]=coats[Math.floor(rng()*coats.length)], b=actor(models[coat],'cat'), phase=rng()*9
    const at=place(x,y-(kind?0:.02),z)
    Object.assign(b,{frame:site.frame,x:at[0],y:at[1],z:at[2],yaw:north+(rng()-.5)*.12,size:kind?1.35+.2*rng():1.6+.35*rng(),tint:tint+10})
    return {body:b,still:true,group:{area:around(at),awake:night?[4,23]:undefined,count:1},
      move(t) { b.seconds=t+phase; b.action=kind===2?'watch':'sit' }}
  }
  // In the streets they give room, a stride or so, and come back when one has passed.
  function walker(models:Record<string,Model>,[x,z]:[number,number]):Motion {
    const [coat,tint]=coats[Math.floor(rng()*coats.length)], b=actor(models[coat],'cat'), phase=rng()*9, home=place(x,0,z)
    Object.assign(b,{frame:site.frame,x:home[0],y:site.origin[1]+ground(x,z),z:home[2],yaw:north+(rng()-.5)*.3,size:1.3+.25*rng(),tint})
    let u=x,v=z,last=-1,wait=0
    const rest=b.yaw, bold=.8+rng()*.9
    return {body:b,group:{area:around([home[0],b.y,home[2]],3),awake:undefined,count:1},move(t) {
      const dt=Math.min(.05,Math.max(0,t-last))
      last=t
      const c=Math.cos(site.yaw),s=Math.sin(site.yaw)
      const px=dreamer.x-site.origin[0],pz=dreamer.z-site.origin[2], mx=px*c-pz*s,mz=px*s+pz*c
      const away=Math.hypot(u-mx,v-mz)
      let gx=x,gz=z
      if(away<1.5+bold) {
        const l=Math.hypot(x-mx,z-mz)||1
        gx=mx+(x-mx)/l*(1.7+bold)
        gz=mz+(z-mz)/l*(1.7+bold)
        wait=1.2+bold
      } else if(wait>0) { wait-=dt; gx=u; gz=v }
      const dx=gx-u,dz=gz-v,d=Math.hypot(dx,dz)
      b.seconds=t+phase
      if(d<.06) {
        b.action=away<7?'watch':'sit'
        const turn=Math.atan2(Math.sin(rest-b.yaw),Math.cos(rest-b.yaw))
        b.yaw+=turn*Math.min(1,dt*2)
        return
      }
      const pace=Math.min(d,dt*(away<2.4?2.3:.8))
      const nu=u+dx/d*pace,nv=v+dz/d*pace
      if(paving(nu,nv)<.15) { u=nu; v=nv }
      b.action='walk'
      b.seconds=(t+phase)*(away<2.4?2.1:1)
      const p=place(u,0,v), heading=Math.atan2(p[0]-b.x,p[2]-b.z)
      b.yaw+=Math.atan2(Math.sin(heading-b.yaw),Math.cos(heading-b.yaw))*Math.min(1,dt*9)
      b.x=p[0]; b.z=p[2]; b.y=site.origin[1]+ground(u,v)
    }}
  }
  // Late at night, one after another, up the tiles, along the crest and away to the moon.
  const round=54, count=30, a=new Vector3(...place(from[0],from[1],from[2])), e=new Vector3(...place(stage[0],stage[1],stage[2]))
  const along=e.clone().sub(a).setY(0).normalize(), foot=a.clone().addScaledVector(new Vector3(-along.z,0,along.x),2.6).setY(a.y-3.3)
  const legs:[Vector3,Vector3,number][]=[[foot,a,foot.distanceTo(a)/.7],[a,e,a.distanceTo(e)/.78]]
  function leaper(models:Record<string,Model>,i:number):Motion {
    const [coat,tint]=coats[i%coats.length], b=actor(models[coat],'cat')
    b.frame=site.frame
    b.tint=tint+10
    return {body:b,group:{area:around(e.toArray(),130),awake:[23,4],count:1},move(t) {
      let s=((t/round+i/count)%1)*round
      b.visible=true
      b.pitch=0
      b.size=1.6
      for(const [p,q,time] of legs) {
        if(s<time) {
          const f=s/time
          b.x=p.x+(q.x-p.x)*f; b.y=p.y+(q.y-p.y)*f; b.z=p.z+(q.z-p.z)*f
          b.yaw=Math.atan2(q.x-p.x,q.z-p.z)
          b.pitch=-Math.atan2(q.y-p.y,Math.hypot(q.x-p.x,q.z-p.z))
          b.action='walk'
          b.seconds=t
          return
        }
        s-=time
      }
      const moon=uMoon.value
      if(s<1.4) {
        Object.assign(b,{x:e.x,y:e.y,z:e.z,action:'sit',seconds:t,yaw:Math.atan2(moon.x,moon.z)})
        return
      }
      s-=1.4
      const far=5*s+2.6*s*s
      b.visible=s<9
      b.x=e.x+moon.x*far
      b.y=e.y+moon.y*far+3.2*s*Math.exp(-s*.7)
      b.z=e.z+moon.z*far
      b.yaw=Math.atan2(moon.x,moon.z)
      b.pitch=-.42
      b.size=1.6*Math.max(.05,1-s/9.6)
      b.action='leap'
      b.seconds=.42+.12*Math.sin(s*2)
    }}
  }
  const list=life(gpu).add(site,'cat',models=>{
    const out:Motion[]=[]
    const seats=spots.filter(([x,,z,k])=>rng()<(k?.85:Math.hypot(x-10,z-46)<34?.8:.36) && Math.hypot(x-stage[0],z-stage[2])>3)
    for(const s of seats) out.push(sitter(models,s,s[3]===0&&rng()<.6))
    for(const p of street) out.push(walker(models,p))
    for(let i=0;i<count;i++) out.push(leaper(models,i))
    return out
  })
  return {list,watch() {
    const d=uDreamer.value,w=uWorldEye.value
    if(d.w>0) dreamer.set(d.x+w.x,d.y+w.y,d.z+w.z)
    else dreamer.copy(w)
  }}
}
const around=(at:readonly number[],radius=.4)=>new Sphere(new Vector3(at[0],at[1],at[2]),radius)

// Weavers, farmers and their wives, in the plain clothes of the valley.
export function people(rt:SiteRuntime) {
  const groups=folk()
  return life(rt.gpu).add(rt.site,'people',models=>groups.flatMap(g=>{
    const members=group(rt.site,g,models[g.kind],'people')
    for(const m of members) m.body.tint+=2
    return members
  }))
}
function folk():Group[] {
  const at=(x:number,z:number,up=0):Vec3=>[x,ground(x,z)+up,z]
  const out:Group[]=[], day=[5.6,21.6] as const
  function loop(kind:'merchant'|'woman-with-jar'|'gardener'|'camel-driver'|'child'|'priest',action:'walk'|'carry',names:string[],shift:number,count:number) {
    const line=names.flatMap(n=>{ const back=n.startsWith('-'),nodes=streets.find(s=>s.name===n.replace('-',''))!.nodes; return back?[...nodes].reverse():nodes })
    const dense:[number,number][]=[]
    for(let i=1;i<line.length;i++) {
      const [ax,az]=line[i-1],[bx,bz]=line[i],l=Math.hypot(bx-ax,bz-az)
      if(l<.5) continue
      for(let k=0;k<Math.ceil(l/4);k++) dense.push([ax+(bx-ax)*k/Math.ceil(l/4),az+(bz-az)*k/Math.ceil(l/4)])
    }
    const side=(sign:number)=>dense.map(([x,z],i)=>{
      const [a,b]=dense[Math.max(0,i-1)],[c,d]=dense[Math.min(dense.length-1,i+1)],l=Math.hypot(c-a,d-b)||1
      return at(x-(d-b)/l*sign*shift,z+(c-a)/l*sign*shift)
    })
    const path=[...side(1),...side(-1).reverse()]
    out.push({kind,action,path,count,awake:day} as Group)
  }
  loop('merchant','walk',['high'],1.5,5)
  loop('woman-with-jar','carry',['high'],2.2,5)
  loop('gardener','walk',['weavers'],1.3,3)
  loop('merchant','walk',['ropewalk'],1.2,3)
  loop('woman-with-jar','carry',['cobblers'],1.1,3)
  loop('camel-driver','walk',['dyers'],1.1,2)
  loop('child','walk',['weavers'],.7,2)
  loop('priest','walk',['inn'],1,2)
  loop('gardener','walk',['hatheg'],1.7,2)
  const talk=(kind:'merchant'|'woman-with-jar'|'gardener'|'camel-driver'|'child',x:number,z:number,count:number,yaw=0)=>
    out.push({kind,action:'talk',path:[at(x,z)],count,yaw,awake:[7,20.5]} as Group)
  talk('gardener',11.2,-5.1,1); talk('merchant',17,-6.2,1); talk('woman-with-jar',25.8,-3.6,1,-.7)
  talk('gardener',12.6,18,1,Math.PI); talk('merchant',18.4,18.9,1,Math.PI); talk('woman-with-jar',26.5,14.5,1,Math.PI+.8)
  talk('merchant',12,1.6,2); talk('camel-driver',22.6,8.2,3); talk('woman-with-jar',8.6,6.6,2); talk('child',13.4,9.8,4)
  talk('gardener',75,-55,2); talk('woman-with-jar',74.8,-64,2); talk('merchant',57.4,12,2); talk('gardener',-4,113,2)
  const [tx,tz,,ty]=places[1]
  out.push({kind:'priest',action:'sit',path:[[tx,ty+tower.floor+.42,tz-.12]],yaw:0})
  out.push({kind:'priest',action:'bow',path:[[tx+2.9,ty+tower.floor,tz+1.4]],yaw:-2,hour:18})
  out.push({kind:'priest',action:'bow',path:[[tx-1.2,ty+tower.floor,tz+3.4]],yaw:2.9,hour:18})
  out.push({kind:'priest',action:'stand',path:[[tx-2.1,ty+.05,tz-.4]],yaw:1.2})
  out.push({kind:'gardener',action:'stand',path:[[inn.x+.6*Math.sin(inn.yaw)+.1,inn.y+.05,inn.z+.6*Math.cos(inn.yaw)-1.2]],yaw:inn.yaw})
  return out
}
