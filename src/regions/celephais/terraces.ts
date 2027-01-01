import { Matrix4, PlaneGeometry, Vector3, type BufferGeometry } from 'three'
import { terraces, type Quarter, type Terrace } from './plan.ts'
import { box, paint, pose } from './stone.ts'

const all=Object.values(terraces).flat()

// Faces between adjacent platforms have no exposed stone. Cut each wall at
// the changes in its neighbour's height, including those in another site.
export function facing(id:Quarter,covered:Terrace[],stairways:Terrace[]) {
  const surfaces:BufferGeometry[]=[], bays:Matrix4[]=[]
  function pave(x0:number,z0:number,x1:number,z1:number,y:number) {
    const under=covered.find(([l,b,r,f,h])=>h===y&&x0<r&&x1>l&&z0<f&&z1>b)
    if(!under) {
      const g=new PlaneGeometry(x1-x0,z1-z0).rotateX(-Math.PI/2)
      surfaces.push(paint(g.translate((x0+x1)/2,y,(z0+z1)/2),y===5?0xe9d8bf:0x35496f))
      return
    }
    const [l,b,r,f]=under
    if (l>x0) pave(x0,z0,l,z1,y)
    if (r<x1) pave(r,z0,x1,z1,y)
    if (b>z0) pave(Math.max(x0,l),z0,Math.min(x1,r),b,y)
    if (f<z1) pave(Math.max(x0,l),f,Math.min(x1,r),z1,y)
  }
  for(const [l,b,r,f,y] of terraces[id]) {
    const cutsX=new Set([l,r]), cutsZ=new Set([b,f])
    for(const [a,c,e,g] of all) {
      if(a>r||c>f||e<l||g<b) continue
      for(const x of [a,e]) if(x>l&&x<r) cutsX.add(x)
      for(const z of [c,g]) if(z>b&&z<f) cutsZ.add(z)
    }
    const x=[...cutsX].sort((a,b)=>a-b),z=[...cutsZ].sort((a,b)=>a-b)
    for(let i=1;i<x.length;i++) for(let j=1;j<z.length;j++) {
      const u=(x[i-1]+x[i])/2,v=(z[j-1]+z[j])/2
      if (all.some(([a,c,e,g,h])=>h>y&&u>a&&u<e&&v>c&&v<g)) continue
      pave(x[i-1],z[j-1],x[i],z[j],y)
    }
    function face(edges:number[],fixed:number,horizontal:boolean,sign:number) {
      for(let i=1;i<edges.length;i++) {
        const mid=(edges[i]+edges[i-1])/2, length=edges[i]-edges[i-1]
        const u=horizontal?mid:fixed+sign*.1, v=horizontal?fixed+sign*.1:mid
        const base=Math.max(-2,...all.filter(([a,c,e,g])=>a<u&&u<e&&c<v&&v<g).map(t=>t[4]))
        if(base>=y) continue
        const angle=horizontal?(sign>0?0:Math.PI):sign*Math.PI/2
        // Blind arches down to the street or the tide line, clear of the stairs.
        const n=y-base>8 ? Math.floor(length/8) : 0
        for(let j=0;j<n;j++) {
          const at=mid+(j+.5-n/2)*length/n
          const x=horizontal?at:fixed, z=horizontal?fixed:at
          if(stairways.some(([l,b,r,f])=>x>l-3.6&&x<r+3.6&&z>b-3.6&&z<f+3.6)) continue
          bays.push(pose(x,base,z,angle).scale(new Vector3(length/n/8,(y-base-1.3)/16.7,1)))
        }
        let upper=y
        for(const [h,tint] of [[.4,0xfff6df],[.16,0xffbc42],[.74,0x17a6a9],[y-base-1.3,0xe7d7c9]] as const) {
          const g=new PlaneGeometry(length,h).rotateY(angle).translate(horizontal?mid:fixed,upper-h/2,horizontal?fixed:mid)
          surfaces.push(paint(g,tint))
          upper-=h
        }
        if(length>16) surfaces.push(paint(box(horizontal?mid:fixed,y-.3,horizontal?fixed:mid,
          horizontal?length:.52,.3,horizontal?.52:length),'marble'))
      }
    }
    face(x,f,true,1)
    face(x,b,true,-1)
    face(z,l,false,-1)
    face(z,r,false,1)
  }
  return {surfaces,bays}
}
