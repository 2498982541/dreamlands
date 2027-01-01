import { CatmullRomCurve3, MathUtils, Sphere, Vector3 } from 'three'
import { localToFrame } from '../core/coordinates.ts'
import { random } from '../core/random.ts'
import type { SiteDef } from '../core/site.ts'
import type { Family, Group, Model } from './data.ts'

export function actor(model:Model,family:Family) {
  return {
    model,family,x:0,y:0,z:0,yaw:0,pitch:0,bank:0,size:1,tint:0,seconds:0,distance:0,
    action:'stand',frame:'surface' as SiteDef['frame'],visible:true,
  }
}
export type Actor=ReturnType<typeof actor>
export interface Motion {
  body:Actor
  move(t:number):void
  updated?:number
  still?:boolean
  group?:{area:Sphere; awake:Group['awake']; count:number}
}

const tau=Math.PI*2
export function group(site:SiteDef,data:Group,model:Model,family:Family):Motion[] {
  const {kind,path,action,count=1,yaw=0,hour,awake}=data
  const rng=random(site.id+'/'+kind+'/'+path[0].join('/'))
  const flying=action==='flap' || action==='glide'
  const points=path.map(p=>new Vector3(...localToFrame(site,p)))
  const curve=points.length>1 ? new CatmullRomCurve3(points,true) : null
  const length=curve?.getLength() ?? 0
  const table=curve?.getSpacedPoints(256)
  const speed=flying ? 6.4 : family==='cat' ? .78 : action==='gallop' ? 14 : action==='trot' ? 4 :
    family==='camel' ? 1.2 : 1.3
  const radius=count===1 || curve ? 0 : Math.max(.6,count*.18)
  const area=new Sphere().setFromPoints(table ?? points)
  area.radius+=radius+(flying ? 2.5 : 0)
  const members:Motion[]=Array.from({length:count},(_,j)=>{
    const b=actor(model,family)
    b.frame=site.frame
    const angle=tau*j/count
    const phase=(data.phase ?? rng())*model.clips[action].seconds
    const offset=(data.phase ?? 0)+j/count
    const spread=flying ? (rng()-.5)*3 : 0
    b.size=family==='people' ? 1 : .96+rng()*.08
    b.tint=(rng()-.5)*.68
    // Ten and more says grey hair to the shader, which takes it off again.
    if(data.old) b.tint+=10
    b.x=points[0].x+Math.sin(angle)*radius
    b.y=points[0].y
    b.z=points[0].z+Math.cos(angle)*radius
    b.yaw=site.yaw+yaw+(count>1 ? angle+Math.PI : 0)
    return {body:b,still:!table,move(t:number){
      b.seconds=t+phase
      b.action=action
      if (hour!==undefined) {
        const elapsed=(t+2880-hour*120)%2880
        if (elapsed<model.clips[action].seconds) b.seconds=elapsed
        else b.action='stand'
      }
      if (!table) return
      const f=((t*speed/length+offset)%1)*256
      const i=Math.floor(f), p=table[i], q=table[i+1], next=table[(i+3)%256]
      const s=f-i
      b.x=p.x+s*(q.x-p.x)
      b.y=p.y+s*(q.y-p.y)
      b.z=p.z+s*(q.z-p.z)
      b.yaw=Math.atan2(next.x-p.x,next.z-p.z)
      if (flying) {
        b.y+=spread+.24*Math.sin(t*2+angle)
        b.x+=Math.cos(b.yaw)*spread
        b.z-=Math.sin(b.yaw)*spread
        b.bank=.38*Math.sin(angle+t*1.3)
        b.action=Math.sin(1.36*t+phase)>.32 ? 'flap' : 'glide'
      }
    }}
  })
  // Members stay contiguous in the family batch.
  members[0].group={area,awake,count}
  return members
}

export function write(b:Actor,pose:Float32Array,k:number,level:number,eye:readonly number[],focus:Vector3) {
  const {model,x,y,z,yaw}=b
  const clip=model.clips[b.action], lod=model.levels[level]
  const f=b.seconds%clip.seconds/clip.seconds*clip.length
  const a=Math.floor(f), next=(a+1)%clip.length
  pose[k]=x-eye[0]
  pose[k+1]=y-eye[1]
  pose[k+2]=z-eye[2]
  pose[k+3]=yaw
  pose[k+4]=clip.start+a*model.vertices
  pose[k+5]=clip.start+next*model.vertices
  pose[k+6]=f-a
  pose[k+7]=lod.offset
  pose[k+8]=lod.count
  pose[k+9]=b.size
  pose[k+10]=b.tint
  pose[k+11]=b.bank
  pose[k+12]=b.pitch
  pose[k+15]=0
  const beast=b.family==='camel' || b.family==='zebra'
  if (!(b.family==='people' || b.action==='watch' || beast && b.action==='walk')) return
  const dx=focus.x-x,dz=focus.z-z
  if (dx*dx+dz*dz>25 || dx*dx+dz*dz<.05) return
  const d=Math.sqrt(dx*dx+dz*dz)
  const angle=Math.atan2(dx,dz)-yaw
  pose[k+13]=MathUtils.lerp(clip.head[a][0],clip.head[next][0],f-a)
  pose[k+14]=MathUtils.lerp(clip.head[a][2],clip.head[next][2],f-a)
  pose[k+15]=Math.sin(angle)*(1-MathUtils.smoothstep(d,2,5))*(beast?.62:1.08)
}
