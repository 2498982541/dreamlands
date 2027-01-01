import { Matrix4, Quaternion, Vector3 } from 'three'
import { build, inputs as rim, type P } from '../_kit-rim/model.ts'
import { pi } from '../_kit-rim/plan.ts'
import { Mass, Talus, inputs as rocks } from '../_kit-rock/mass.ts'
import { pick } from '../_kit-rock/rocks.ts'
import { Crags } from '../kadath-pass/crags.ts'
import { hills } from './site.ts'

export const inputs=[...rocks,...rim,'src/regions/kadath-pass/crags.ts','src/regions/kadath/{figures,stone}.ts']
export const bake=build(w=>{
  const paper=w.part('architecture-paper-chalk')
  // Only the fold itself is paper. Its edges roll into the snow.
  const fold=(x:number,z:number):P=>[x,.13+(6+.08*z)*Math.cos(x*pi/14),z]
  for(let i=-14;i<14;i++) {
    const x=i*.5,a=fold(x,-6),b=fold(x,6),c=fold(x+.5,6),d=fold(x+.5,-6)
    const lower=([x,y,z]:P):P=>[x,y-.33,z]
    paper.band(0xe0d6b9,[lower(a),lower(b),lower(c),lower(d)],[a,b,c,d])
    w.body.quad(a,b,c,d)
  }
  const ground=(x:number,z:number)=>w.ctx.site.terrain!.sample(x,z,0).height
  const mass=new Mass(),talus=new Talus(w.rng,ground)
  // Black ribs stand out of the snow, split rock set edge to edge, all of it along the wind.
  const ribs=new Crags(3), turned=new Quaternion(), tipped=new Quaternion(), up=new Vector3(0,1,0)
  for(const [index,[x,z,a,b,h]] of hills.entries()) {
    const turn=.42+.5*Math.sin(index*2.3), c=Math.cos(turn), q=Math.sin(turn), long=a*1.1, n=Math.round(7+a*.28)
    for(let i=0;i<n;i++) {
      const u=(i+.5+.5*(w.rng()-.5))/n, k=(2*u-1)*long, bend=.13*long*Math.sin(u*5+index)+b*.16*(w.rng()-.5)
      const px=x+k*c-bend*q, pz=z+k*q+bend*c
      if(!index && px>-34 && Math.abs(pz+8)<6) continue
      const tall=h*Math.max(.16,Math.sin(Math.PI*u))**.7*(.45+.75*w.rng()**1.4), name=pick(['splinter-1','splinter-2','splinter-2','block-1','boulder-3'] as const,w.rng)
      const wide=long/n*(name[0]==='s' ? 3.1 : 1.35)*(.8+.5*w.rng()), foot=ground(px,pz)-2-.12*tall
      tipped.setFromAxisAngle(new Vector3(c,0,q),.16+.30*w.rng())
      turned.setFromAxisAngle(up,-turn+(w.rng()-.5)*.8).premultiply(tipped)
      const reach=name==='splinter-1' ? 1.38 : name==='splinter-2' ? 1.12 : name==='block-1' ? .62 : .92
      ribs.raise(name,new Matrix4().compose(new Vector3(px,(foot+tall)/2,pz),turned,new Vector3(wide,(tall-foot)/2/reach,wide*(.55+.5*w.rng()))))
    }
    w.sky.face(0x46444c,[[x-long*c,0,z-long*q],[x+long*c,0,z+long*q],[x+.2*long*c,h*.8,z+.2*long*q]])
    w.sky.face(0x46444c,[[x+long*c,0,z+long*q],[x-long*c,0,z-long*q],[x+.2*long*c,h*.8,z+.2*long*q]])
    for(let k=0;k<5;k++) {
      const u=(2*w.rng()-1)*long, k0=(w.rng()<.5 ? -1 : 1)*b*(.22+.45*w.rng()), px=x+u*c-k0*q, pz=z+u*q+k0*c
      if(Math.hypot(px,pz)>9 && Math.abs(pz+8)>4 && !(Math.abs(px)<4 && Math.abs(pz)<44)) talus.stone(px,pz,.12+w.rng()**3*.95)
    }
  }
  ribs.emit(w.ctx,'ribs')
  // Leaves of the land itself. They rise out of the plain, turn over, and there they end.
  for(const [n,[x,z,way,wide,long,thick]] of ([[-47,-44,.5,34,58,2.6],[66,-52,-2.5,26,47,2.1],[-88,71,1.9,40,66,3.1],[25,87,-.6,22,38,1.7],[126,30,-2.9,38,62,2.8]] as const).entries()) {
    const steps=60, line:[number,number,number][]=[[0,0,0]]
    for(let i=1;i<=steps;i++) {
      const [d,y]=line[i-1], t=i/steps, a=.10+3.75*t**1.75
      line.push([d+Math.cos(a)/steps,y+Math.sin(a)/steps,a])
    }
    const c=Math.cos(way), q=Math.sin(way)
    mass.patch(24,44,(u,v)=>{
      const back=v>.5, t=back ? 2-2*v : 2*v, k=u-.5
      const reach=long*(1-(.13*Math.abs(Math.sin(u*7+n))+.07*Math.abs(Math.sin(u*17+2*n)))*Math.max(0,t-.72)*3.5)
      const [d,y,a]=line[Math.round(t*steps)], leaf=thick*(1-.86*t**1.3)*(back ? -1 : 0)
      const along=(d-.18)*reach-Math.sin(a)*leaf, up=y*reach+Math.cos(a)*leaf-.5*(1-t)*(back ? 3 : 1), over=k*wide*(1+.10*Math.sin(t*4+n))+2.2*t*Math.sin(u*4+n)
      return [x+along*q+over*c,up,z+along*c-over*q]
    })
    for(let i=0;i<8;i++) {
      const at=(k:number,j:number):P=>{ const [d,y]=line[j]; return [x+(d-.18)*long*q+k*wide*c,y*long,z+(d-.18)*long*c-k*wide*q] }
      const p=at(-.48,i*7),m=at(.48,i*7),r=at(.48,i*7+7),s=at(-.48,i*7+7)
      w.body.quad(p,m,r,s)
      w.body.quad(m,p,s,r)
      w.sky.face(0x8f8d95,[p,m,r,s])
    }
  }
  mass.emit(w.ctx,'folds')
  talus.emit(w.ctx)
})
