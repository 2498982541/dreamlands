import type { Vec3 } from '../../core/frames.ts'
import { random } from '../../core/random.ts'
import type { BakeContext } from '../../core/site.ts'
import { Paint, tau } from '../hatheg-kla/paint.ts'
import { garden } from '../../flora/index.ts'
import { drop, pebbles, pick, scatter, seat, stones, type Bed } from '../_kit-rock/rocks.ts'
import { water } from './plan.ts'

export const inputs=['build/world-patches.json','src/regions/hatheg-kla/{paint,ground}.ts',
  'src/flora/*.ts','src/regions/sarnath/{reeds,plan}.ts','src/regions/_kit-rock/rocks.ts','src/regions/akurion/{stone,site}.ts']

export function tuft(seed:string,rush:boolean,n:number) {
  const rng=random(seed),g=new Paint()
  for(let i=0;i<n;i++){
    const a=tau*rng(),x=Math.sin(a),z=Math.cos(a),s=.051+rng()*.34
    const h=(1.43-s)*(.74+.58*rng()),spread=.08+rng()*.37
    if(rush&&i%6===1){
      const y=h*1.31
      g.rod([s*x,-.21,s*z],[x*(s+.17),y,z*(s+.17)],.025,.016,0x90713d,3)
      g.rod([x*(s+.155),y-.13,z*(s+.155)],[x*(s+.19),y+.15,z*(s+.19)],.043,.032,0x915e38,4)
    }
    const col=rng()<.32?0xe6c780:rng()<.55?0xac9d57:0x788849
    const p=(t:number,k:number):Vec3=>{
      const r=s+spread*t*t*1.46,w=(1-t*.76)*k*(rush?.053:.046)
      return [r*x+z*w,-.32+(h+.32)*t-.29*t*t*t*spread,r*z-x*w]
    }
    const l=p(0,-1),r=p(0,1),b=p(.62,1),c=p(.62,-1),d=p(1,0)
    g.quad(l,r,b,c,col,.86)
    g.tri(c,b,d,col,1.16)
    g.quad(r,l,c,b,col,.73)
    g.tri(b,c,d,col,.93)
  }
  return g
}

export function fringe(ctx:BakeContext,bed:(x:number,z:number)=>number,bounds:number[]){
  const rng=random(ctx.site.id+'/shoals')
  const plants=garden(ctx)
  const [a,b,c,d]=bounds
  const h=water-ctx.site.origin[1]
  const loose:Bed={}
  for(let i=0;i<(c-a)*(d-b)*.38;i++){
    const x=a+rng()*(c-a),z=b+rng()*(d-b),y=bed(x,z)
    const level=y-h
    if(level<-.63 || level>4.7) continue
    const island=Math.sin(.26*x+.17*z+.7*Math.cos(z*.37))+Math.cos(z*.48-x*.21)+.48*Math.sin(.54*x+z*.32)
    const open=ctx.site.id==='sarnath'&&x< -57&&z>85&&z<107
    const face=ctx.site.id==='sarnath' && Math.hypot(x+5,(z+3)*.6)<3.6
    const scale=.71+rng()*.64
    const yaw=rng()*tau
    if(level<.39 && !open && !face && island>.14){
      if(rng()<.55) plants.add('reeds',x,y-.1,z,yaw,scale*(.78+.18*island))
    } else if(level>-.1){
      if(rng()<.21) for(let k=0;k<3;k++) {
        const u=x+(rng()-.5)*1.7, v=z+(rng()-.5)*1.7, half=.05+.24*rng()**4
        const name=pick(half>.13 ? stones : pebbles,rng)
        drop(loose,name,seat(name,u,bed(u,v),v,half,rng))
      }
      if(island>-.2 && !face && rng()<.3) plants.add('sedge',x,y-.04,z,yaw,scale*(.8+.2*island))
    }
  }
  plants.bake()
  scatter(ctx,loose,{cellSize:48,tint:.9})
}
