import { Matrix4, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import { ink, type Shell } from '../_kit-ulthar/shell.ts'
import { raise, type Yield } from '../_kit-ulthar/house.ts'
import { ground } from './plan.ts'
import { inn } from './town.ts'

export const seat=new Matrix4().makeRotationY(inn.yaw).setPosition(inn.x,inn.y,inn.z)
const oak=0x5b4232

// An archway through the house leads from the steep street to the gallery behind it.
export function tavern(s:Shell,out:Yield) {
  const c=Math.cos(inn.yaw),sn=Math.sin(inn.yaw)
  const place=(x:number,z:number)=>[inn.x+x*c+z*sn,inn.z-x*sn+z*c] as const
  const [hx,hz]=place(-1.7,0)
  raise(s,{x:hx,z:hz,y:inn.y,yaw:inn.yaw,w:9.1,d:8,storeys:3,style:'gallery',fronted:false,pitch:1.25,jetty:.3,lean:.004,seed:2,open:[true,false],drop:11,pend:0},out)
  const put=(name:string,x:number,y:number,z:number,yaw=0)=>out.put(name,seat.clone().multiply(new Matrix4().makeRotationY(yaw).setPosition(x,y,z)))
  const solid=(x:number,y:number,z:number,w:number,h:number,d:number)=>out.solid(seat,x,y,z,w,h,d)
  s.stand(seat,()=>{},()=>{
    // The wing over the arch.
    const l=2.9,r=6.3,m=(l+r)/2,w=r-l, h=3, t=5.7, plaster=0xe3d2b3
    s.quad([l,.02,.1],[r,.02,.1],[r,.02,-8],[l,.02,-8],ink.pale,'ashlar')
    s.quad([r,-11,.3],[r,-11,-8],[r,t,-8],[r,t,.3],plaster,'plaster')
    s.quad([r+.02,-11,.32],[r+.02,-11,-8.02],[r+.02,.5,-8.02],[r+.02,.5,.32],ink.stone,'rubble')
    s.quad([r-.3,0,-8],[r-.3,0,.3],[r-.3,h,.3],[r-.3,h,-8],plaster,'plaster',undefined,.8)
    s.quad([l,h,.3],[l,h,-8],[r,h,-8],[r,h,.3],oak,'timber',undefined,.5)
    s.quad([l,h,.3],[r,h,.3],[r,t,.3],[l,t,.3],plaster)
    s.quad([r,h,-8],[l,h,-8],[l,t,-8],[r,t,-8],plaster)
    s.quad([r,-11,-8.02],[l,-11,-8.02],[l,0,-8.02],[r,0,-8.02],ink.stone,'rubble')
    for(const [z,f] of [[.3,1],[-8,-1]]) for(const x of [l+.1,r-.15]) s.box(x,0,z+f*.02,.3,h,.24,oak,'timber')
    for(const [z,f] of [[.3,1],[-8,-1]]) {
      s.box(m,h-.05,z+f*.05,w+.1,.3,.2,oak,'timber')
      for(const k of [-1,1]) s.rod([m+k*(w/2-.2),h-.8,z],[m+k*(w/2-.85),h,z],.07,ink.beam,'timber',.07,5)
      s.box(m,t-.1,z+f*.03,w,.2,.12,oak,'timber')
    }
    for(let i=1;i<6;i++) s.box(m,h-.16,.3-i*1.38,w,.16,.18,oak,'timber','fbu')
    // Its own low roof, ridge along the street like the great one.
    for(const f of [1,-1]) {
      const a=f>0?.75:-8.45, p:Vec3[]=[[l-.3,t-.25,a],[r+.35,t-.25,a],[r+.35,t+2.9,-3.85],[l-.3,t+2.9,-3.85]]
      s.poly(f>0?p:[p[1],p[0],p[3],p[2]],ink.tile,'tile')
      const u:Vec3[]=[[r+.35,t-.4,a],[l-.3,t-.4,a],[l-.3,t+.05,a-f*.8],[r+.35,t+.05,a-f*.8]]
      s.poly(f>0?u:[u[1],u[0],u[3],u[2]],oak,'timber',0,.5)
      s.poly(f>0?[[l-.3,t-.4,a],[r+.35,t-.4,a],[r+.35,t-.25,a],[l-.3,t-.25,a]]:[[r+.35,t-.4,a],[l-.3,t-.4,a],[l-.3,t-.25,a],[r+.35,t-.25,a]],ink.tile)
    }
    s.poly([[r,t,.3],[r,t,-8],[r,t+2.75,-3.85]],plaster)

    // The gallery hangs over the lower town on oak posts, and runs on past the house towards the river.
    const L=-9.4,R=6.4,back=-8,F=-11.6
    const n=Math.round((R-L)/.32)
    for(let i=0;i<n;i++) s.box(L+(i+.5)*(R-L)/n,-.14,(back+F)/2,(R-L)/n-.02,.14,back-F,0x8a6c4e,'timber','tu')
    for(const [x,z,w2,d2] of [[(L+R)/2,F,R-L+.2,.2],[L,(F-4)/2-.0,.2,0]] as const) if(d2) s.box(x,-.34,z,w2,.32,d2,oak,'timber')
    s.box((L+R)/2,-.34,back-.12,R-L,.26,.16,oak,'timber','fbu')
    for(const x of [L,R]) s.box(x,-.34,(back+F)/2,.2,.32,back-F,oak,'timber')
    const posts=[L+.1,-5.4,-1.5,2.4,R-.1]
    for(const x of posts) {
      const [gx,gz]=place(x,F+.1), foot=ground(gx,gz)-inn.y-.6
      s.box(x,foot,F+.1,.26,-foot-.3,.26,oak,'timber','fblr')
      s.rod([x,-2.1,F+.1],[x,-.35,back-.05],.1,ink.beam,'timber',.1,5)
      s.box(x,0,F+.08,.2,1.16,.2,oak,'timber','fblrt')
      s.turn(x,F+.08,[[1.16,.16],[1.24,.16],[1.36,.02]],ink.beam,'timber',4,.785)
    }
    const rail=(ax:number,az:number,bx:number,bz:number)=>{
      const len=Math.hypot(bx-ax,bz-az), yaw=Math.atan2(-(bz-az),bx-ax)
      s.at(ax,0,az,yaw,()=>{
        s.box(len/2,.98,0,len,.1,.17,0x7a5c40,'timber')
        s.box(len/2,.1,0,len,.09,.1,oak,'timber')
        // Filigree: small rings and lances, wide enough apart to look through.
        for(let i=0,k=Math.round(len/.42);i<k;i++) {
          const x=(i+.5)*len/k
          s.box(x,.18,0,.06,.8,.05,ink.beam,'timber','fblr')
          for(let e=0;e<6;e++) {
            const p=(q:number,r:number):Vec3=>[x+len/k/2+r*Math.sin(q*Math.PI/3),.58+r*Math.cos(q*Math.PI/3),.02]
            const f:Vec3[]=[p(e+1,.12),p(e,.12),p(e,.17),p(e+1,.17)]
            if(i<k-1) { s.poly([f[1],f[0],f[3],f[2]],ink.beam,'timber'); s.poly(f.map(([a,b])=>[a,b,-.02]),ink.beam,'timber') }
          }
        }
      })
      out.solid(seat.clone().multiply(new Matrix4().makeRotationY(yaw).setPosition(ax,0,az)),len/2,0,0,len,1.05,.16)
    }
    rail(L,F+.08,R,F+.08)
    rail(L,back,L,F)
    rail(R,F,R,back)
    rail(-6.35,back,L,back)
    s.box((l+R)/2+.1,-.02,.12,w,.05,.5,ink.stone,'ashlar','ft')
  })
  // The gallery floor joins the passage, which lies open at both ends.
  solid(-1.5,-.3,-9.8,15.8,.3,3.8)
  solid(4.6,-11,-4,3.4,11,8.2)
  solid(6.2,0,-3.9,.24,5.6,8.3)
  solid(4.6,3,-3.9,3.5,2.6,8.3)
  out.roof(seat,4.6,5.5,-3.85,4.6,3,3.9,false)
  for(const x of [-4.4,-1.6,1.3]) put(x===-1.6?'door-green':'window-2',x,x===-1.6?.02:.95,-8.12,Math.PI)
  put('window-3',4.6,3.75,.3)
  put('window-3',4.6,3.75,-8,Math.PI)
  put('lantern',2.6,2.15,.1)
  put('lantern',2.7,2.1,-8.1,Math.PI)
  put('bench',-4.2,0,-8.8,Math.PI)
  put('tub',R0,0,-8.7)
  put('tub',-8.8,0,-8.6)
  out.perch('sill',new Vector3(-3,1.04,-11.52).applyMatrix4(seat))
  out.perch('sill',new Vector3(4.9,1.04,-11.52).applyMatrix4(seat))
}
const R0=5.7
