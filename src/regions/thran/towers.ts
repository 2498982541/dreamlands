import { CylinderGeometry,type Matrix4 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { Body, Pearl, copies, snow, gilt, milk, pose, polar, tau, lamp, glass } from '../_kit-pearl/stone.ts'
import { face, frontage, loggia, drum, bridge } from '../_kit-pearl/gallery.ts'
import type { P } from '../_kit-coast/form.ts'
import { roof, pinnacle } from '../_kit-pearl/roofs.ts'
import { districts, avenues } from './plan.ts'

function lantern(m:Pearl) {
  const l=m.level,n=l===3?8:12
  m.turn(snow,0,0,[[0,7.07],[1,7.72],[3,5.86],[13,5.86],[14,7.16],[15,7.16],[15,0]],n)
  m.around(l===3?8:10,5.9,3.8,i=>{
    m.light(i%2?glass:lamp,1.08,6.67,1.71,l===3?2:l===2?3:6)
    if(l>1) return
    m.rod(milk,[1.79,-1.66,0],[1.79,9.78,0],.41,.31,6)
    m.reveal(1.08,6.67,1.71,6,[[0,0],[.12,.31,snow],[.35,0,milk]])
  })
  if(l<2) m.balusters(7.29,1,32,1.2)
  m.at(pose(0,14.91,0),()=>roof(m,7.89,27))
}

const milks=[0xf4ecec,0xe3d9e4,0xfaf1e4,0xd9d0dc,0xeee2da]
export function towers(ctx:BakeContext,body:Body,outline:Pearl) {
  const all=districts().filter(p=>!p.open)
  const spires:Matrix4[]=[],drums:Matrix4[]=[],shoulders:Matrix4[]=[],bridges:Matrix4[]=[]
  const rng=random('high lights')
  for(let k=0;k<3;k++) {
    const low:Matrix4[]=[],bays:Matrix4[]=[]
    for(const {x,y,z,a,width:w,height:h,tilt,ring,i,peak} of all.filter(p=>p.kind===k)) {
      const turn=a+tilt
      const foot=pose(x,y,z,turn,w,1,w)
      low.push(foot)
      for(let j=0;j<8;j++) {
        const b=j*tau/8
        bays.push(foot.clone().multiply(pose(...polar(face,b),b)))
      }
      body.add(new CylinderGeometry(7.72,7.72,18,8).translate(0,9,0).rotateY(tau/16),foot)
      const count=Math.max(1,Math.round((h-18)/37)),step=(h-17.5)/count
      const breadth=peak?1.42:.66+.43*rng()
      for(let j=0;j<count;j++) {
        const wj=w*(1+(breadth-1)*(j+1)/count)
        const base=y+17.4+j*step
        drums.push(pose(x,base,z,turn+j*.26,wj,(step+.13)/32,wj))
        body.post(x,base,z,6.91*wj,step,12)
      }
      const radius=breadth*w,top=y+h,scale=peak?1.33:.69+.66*rng()
      spires.push(pose(x,top-.29,z,turn,radius,scale,radius))
      for(let j=0;j<7;j++) {
        const az=turn+j*tau/7
        const t=.35+.63*rng(), spread=w*(1+(breadth-1)*t)
        const [u,,v]=polar(6.54*spread,az)
        const length=Math.min(h-19,21+42*rng()),wide=spread*(.84+.48*rng())
        shoulders.push(pose(x+u,y+18+t*(h-18-length*.66),z+v,az,wide,length/40,wide))
      }
      const next=all.find(p=>p.ring===ring&&p.i===(i+1)%avenues[ring][1])
      if(next&&rng()<.44) {
        const dx=next.x-x,dz=next.z-z,b=y+12+Math.min(h,next.height)*rng()*.5
        const link=pose(x+dx*.5,b,z+dz*.5,Math.atan2(-dz,dx),Math.hypot(dx,dz)/31,1,1)
        bridges.push(link)
        body.box(0,8.75,0,31,.83,4.56,link)
      }
      // From the hills a crowd of towers counts, not their detail: three sides each, dark between the houses,
      // no two of one white.
      if(ring<2&&i%4||ring===2&&i%3||ring===3&&i%3===1) continue
      const light=milks[(i*5+ring*3)%milks.length]
      const base=62+(169-Math.hypot(x,z))*.5,eaves=top+13*scale,tip:P=[x,top+42*scale,z]
      for(let j=0;j<3;j++) {
        const corner=(k:number,r:number,h:number):P=>{ const [u,,v]=polar(r,turn+k*tau/3); return [x+u,h,z+v] }
        outline.face(j?light:0xc9bccb,corner(j,14,base),corner(j+1,14,base),corner(j+1,10.5*radius,eaves),corner(j,10.5*radius,eaves))
        outline.face(gilt,corner(j,14*radius,eaves),corner(j+1,14*radius,eaves),tip)
      }
    }
    copies(ctx,'house-marble-'+k,low,m=>frontage(m,k))
    copies(ctx,'near-loggia-'+k,bays,m=>loggia(m,k))
  }
  copies(ctx,'tower-marble',drums,drum)
  copies(ctx,'spire-gold',spires,lantern)
  copies(ctx,'shoulder-gold',shoulders,pinnacle)
  copies(ctx,'flying-bridges',bridges,bridge,[0,2])
}
