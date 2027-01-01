import { Vector3, type BufferGeometry, type Matrix4 } from 'three'
import { way } from './ruins.ts'

// A single incident direction through the ceiling. Each texel holds the
// highest stone both along that ray and vertically, for contact darkening.
export function lightMap() {
  const n=496,data=new Uint8Array(n*n*4)
  for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
    const x=(i+.5)*.6-149,z=(j+.5)*.6-115
    data[4*(j*n+i)+2]=Math.round(255*way(x,z))
  }
  function raster(g:BufferGeometry,m:Matrix4) {
    const p=g.attributes.position,indices=g.index!.array
    const points=Array.from({length:p.count},(_,i)=>new Vector3().fromBufferAttribute(p,i).applyMatrix4(m))
    for(let pass=0;pass<2;pass++) {
      for(const v of points) {
        if(pass===0) {
          v.x=(v.x+149)/.6-.5
          v.z=(v.z+115)/.6-.5
        } else {
          v.x+=v.y*.54/.6
          v.z+=v.y*.27/.6
        }
      }
      for(let i=0;i<indices.length;i+=3) {
        const a=points[indices[i]],b=points[indices[i+1]],c=points[indices[i+2]]
        const u=b.x-a.x,v=b.z-a.z,s=c.x-a.x,t=c.z-a.z,d=u*t-v*s
        if(Math.abs(d)<.001) continue
        const top=Math.max(0,Math.ceil(Math.min(a.z,b.z,c.z))),bot=Math.min(n-1,Math.max(a.z,b.z,c.z))
        const l=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x))),r=Math.min(n-1,Math.max(a.x,b.x,c.x))
        for(let z=top;z<=bot;z++) for(let x=l;x<=r;x++) {
          const f=((x-a.x)*t-(z-a.z)*s)/d,h=((z-a.z)*u-(x-a.x)*v)/d
          if(f<0||h<0||f+h>1) continue
          const y=a.y+f*(b.y-a.y)+h*(c.y-a.y)
          const at=4*(z*n+x)+pass
          data[at]=Math.min(255,Math.max(data[at],Math.round(7*y)))
        }
      }
    }
  }
  return {raster,data,n}
}
