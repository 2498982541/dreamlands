import type { Matrix4, BufferGeometry } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { Stone, sources, pose, type P } from '../_kit-oukranos/stone.ts'
import { tau, polar } from '../_kit-west/plan.ts'

export { Body, pose, type P } from '../_kit-oukranos/stone.ts'
export { tau, sides, polar } from '../_kit-west/plan.ts'

export const snow=0xfffcf9, milk=0xfff8ed, lilac=0xe8e6fa, rose=0xffe6de, pearl=0xeee7de
export const gilt=0xffbc3a, sun=0xffe081, rim=0xb36a24, glass=0x393045, lamp=0xffbc63
export const floor=0xddd6d0, granite=0x9e8594, jade=0x41959d, wood=0xab6745, oak=0x644337
export const ruby=0xbb2139, lapis=0x29528e, sea=0x288986, saffron=0xf7ae47, linen=0xffefd3
export const stonework=['alabaster','bronze','plain','plain','marble','porphyry','turquoise','oak','silk','trim','plain','canvas'] as const
const keys=new Map([
  [gilt,1],[sun,1],[rim,1],[glass,2],[lamp,3],[floor,4],[granite,5],[jade,6],
  [wood,7],[oak,7],[ruby,8],[lapis,8],[sea,8],[saffron,8],[pearl,9],[linen,11],
])
export const range=<T>(n:number,f:(i:number)=>T)=>Array.from({length:n},(_,i)=>f(i))

export class Pearl extends Stone {
  level:number
  constructor(level=0) { super('Ivory coast'); this.level=level }

  override patch(...a:Parameters<Stone['patch']>) {
    const k=typeof a[0]==='number'?keys.get(a[0]):undefined
    if(k) this.inlay(k,()=>super.patch(...a))
    else super.patch(...a)
  }

  // Separate charts at the lips keep the shadow of the undercut sharp.
  band(c:number,y:number,r:number,h:number,n:number) {
    this.turn(c,0,0,[[y,r*.89],[y+h*.28,r],[y+h*.78,r],[y+h,r*.9]],n)
  }

  around(n:number,r:number,y:number,draw:(i:number)=>void) {
    for(let i=0;i<n;i++) {
      const a=i*tau/n
      this.at(pose(...polar(r,a,y),a),()=>draw(i))
    }
  }

  // A raised edge follows a pointed petal to its tip.
  petal(c:number,x:number,y:number,z:number,w:number,h:number,d:number) {
    this.patch(c,2,4,(u,v)=>{
      const b=.04+Math.sin(Math.PI*v)**.73
      return [x+(u-.5)*b*w,y+h*v,z+(u===.5?b*d:0)]
    },.72)
  }

  // Profiles run from the hollow to the outside, in the plane of the face.
  reveal(r:number,sy:number,h:number,n:number,profile:number[][],lean=0) {
    const ring=(w:number,d:number):P[]=>{
      const arch=range<P>(n+1,i=>{
        const a=i*Math.PI/n,y=sy+(h+w)*Math.sin(a)
        return [-(r+w)*Math.cos(a),y,d-lean*y]
      })
      return sy?[[ -r-w,0,d],...arch,[r+w,0,d]]:arch
    }
    let p=ring(profile[0][0],profile[0][1])
    for(const [w,d,c] of profile.slice(1)) {
      const q=ring(w,d)
      this.patch(c,p.length-1,1,(u,v)=>(v?q:p)[Math.round(u*(p.length-1))],.36)
      p=q
    }
  }

  light(c:number,r:number,h:number,head:number,n:number,z=0) {
    this.patch(c,n,1,(u,v)=>[-r*Math.cos(Math.PI*u),v*(h+head*Math.sin(Math.PI*u)),z])
  }

  balusters(r:number,y:number,n:number,h:number) {
    this.around(n,r,y,()=>{
      if(!this.level) this.turn(snow,0,0,[[0,.12],[.2*h,.14],[.68*h,.07],[h,.12]],6)
      else this.rod(milk,[0,0,0],[0,h,0],.107,.09,4)
    })
    this.turn(milk,0,0,[[y+h,r-.14],[y+h,r+.16],[y+h+.17,r+.16],[y+h+.17,r-.14],[y+h,r-.14]],n)
  }
}

export function fixed(ctx:BakeContext,name:string,geometry:BufferGeometry,position:P) {
  const [x,y,z]=position
  ctx.mesh({name,position,geometry:geometry.translate(-x,-y,-z),ink:0,tone:1},{repeated:true,authored:true})
  ctx.place(name,[pose(x,y,z)])
}

// One set of placements for every level. The detail of each building
// changes independently of its neighbours on the same street.
export function copies(ctx:BakeContext,name:string,places:Matrix4[],build:(m:Pearl)=>void,levels=[0,1,2,3]) {
  for(const l of levels) {
    const m=new Pearl(l)
    build(m)
    if(!l) sources(ctx,name,m,places)
    else fixed(ctx,name+'/'+l,m.geometry(),[0,0,0])
  }
}
