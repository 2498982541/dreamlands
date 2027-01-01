import { Matrix4, Quaternion, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { Bake } from '../../core/site.ts'
import { road } from '../onyx-path/road.ts'
import { boulder, scatter } from '../onyx-path/stone.ts'
import { axis, end, join } from '../onyx-path/track.ts'
import { distance, grid, relief, rng, weathered, west } from './pit.ts'
import { rock } from './rock.ts'

export const inputs=['build/world-patches.json','src/regions/onyx-path/{stone,track,road}.ts']

export const bake:Bake=async ctx=>{
  const profile=road(ctx,true)
  rock(ctx,true)
  const spoil:Matrix4[]=[], turn=new Quaternion()
  while(spoil.length<3600) {
    const x=west+rng()*880, z=end+rng()*(join-end)
    let y=40
    for(let n=0,d=9;n<120 && y>-330 && d>.1;n++) y-=Math.max(.08,.75*(d=weathered(x,y,z)))
    if(y<-325 || y>20 || distance(x,y,z)<9) continue
    // Two thirds lie in drifts where a corner came down.
    const many=rng()<.4 ? 9 : 1, size=.7+rng()**3*4.6
    for(let n=0;n<many;n++) {
      const u=x+(rng()+rng()-1)*13*Math.sqrt(many-1), v=z+(rng()+rng()-1)*13*Math.sqrt(many-1), s=size*(.35+.7*rng())
      let h=y+9
      for(let k=0,d=9;k<60 && h>y-14 && d>.1;k++) h-=Math.max(.08,.75*(d=weathered(u,h,v)))
      if(h<y-13 || distance(u,h,v)<8) continue
      turn.set(rng()-.5,rng()*3,rng()-.5,rng()).normalize()
      spoil.push(new Matrix4().compose(new Vector3(u,h+s*.16,v),turn,new Vector3(s*(.7+.6*rng()),s*(.5+.4*rng()),s)))
    }
  }
  scatter(ctx,'talus',boulder(rng,12,.62),spoil,160)
  // From beyond the horizon only the torn rim and the cliff stand up.
  const rim:Vec3[]=[]
  for(let x=-30;x>west;x-=126) rim.push([x,0,join])
  for(let z=join;z>end;z-=126) rim.push([west,0,z])
  for(let x=west;x<-40;x+=126) rim.push([x,0,end])
  const line=([x,,z]:Vec3)=>{
    const u=x===west ? -1 : 0, v=z===join ? 1 : z===end ? -1 : 0, reach=v<0 ? 22 : 150
    const at=(d:number,y?:number):Vec3=>[x+u*d,y ?? grid(relief,x+u*d,z+v*d)-6,z+v*d]
    return [at(0,-40),at(v<0 ? 9 : 38),at(reach)]
  }
  for(let i=1;i<rim.length;i++) {
    const a=line(rim[i-1]), b=line(rim[i])
    for(let k=1;k<a.length;k++) profile.quad(a[k-1],b[k-1],b[k],a[k],.5)
  }
  for(let z=end+72;z<join;z+=72) {
    const at=(z:number,d:number):Vec3=>[axis(z)+d,grid(relief,axis(z)+d,z)-3,z]
    profile.quad(at(z-72,8),at(z,8),at(z,30),at(z-72,30),.5)
  }
  ctx.silhouette({name:'teeth',geometry:profile.geometry(),ink:0,tone:.54,position:[0,0,0]})
}
