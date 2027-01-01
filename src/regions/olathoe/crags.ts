import { Float32BufferAttribute, Matrix4 } from 'three'
import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { mix, smooth } from '../../terrain/field.ts'
import { ground } from '../hatheg-kla/ground.ts'
import { Paint } from '../hatheg-kla/paint.ts'
import { Mass } from '../_kit-rock/mass.ts'
import { boulders, drop, pick, scatter, seat, splinters, stones as pieces, type Bed } from '../_kit-rock/rocks.ts'
import { slate, tau, white } from './stone.ts'

export const inputs=['src/regions/olathoe/{crags,stone,range}.ts','src/regions/hatheg-kla/{paint,ground}.ts',
  'src/regions/_kit-rock/{mass,rocks}.ts','src/regions/celephais/kit/model.ts','build/world-patches.json']

const lattice=(i:number,j:number)=>{
  const h=Math.imul(i*374761393+j*668265263^0x5bd1e995,1274126177)
  return ((h^h>>>15)>>>0)/2**32
}
function noise(x:number,z:number) {
  const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,s=u*u*(3-2*u),t=v*v*(3-2*v)
  return mix(mix(lattice(i,j),lattice(i+1,j),s),mix(lattice(i,j+1),lattice(i+1,j+1),s),t)
}
const ridged=(x:number,z:number)=>1-Math.abs(2*noise(x,z)-1)

// Frost leaves aretes between gullies. Both run down from the horn, split on the
// way and are crossed by beds that stand out as ledges. Returns height, the snow that fills
// a gully, and how narrow and dark its bottom is.
function relief(bed:(x:number,z:number)=>number,reach:number,west:boolean) {
  const seed=west?3.7:41.3
  // The faces of the horn lean against each other, none as steep as the next.
  const faces=(west?[.3,1.75,2.7,4.1,5.3]:[.9,2.2,3.6,5.5]).map((a,i)=>[Math.cos(a),Math.sin(a),[1.25,.85,1.05,1.4,.95][i]])
  return (x:number,z:number)=>{
    const r=Math.hypot(x,z)+.001,c=x/r,s=z/r
    const u=x+7*noise(x/31+seed,z/31),v=z+7*noise(x/31,z/31+seed)
    const great=ridged(c*1.7+seed,s*1.7+r*.0035),lesser=ridged(c*4.6+seed+r*.004,s*4.6)
    const open=smooth((r-4)/30)*smooth((reach-r)/(reach*.36))
    const small=ridged(u/15,v/15+seed),tooth=ridged(u/6.3+seed,v/6.3),chip=ridged(x/2.7+seed,z/2.7)
    const base=bed(x,z)
    let y=base+open*(32*great**2+16*lesser**2+9*small+4.2*tooth-15)
    const horn=(west?15:11)-Math.max(...faces.map(([a,b,k])=>k*(a*(x-1.5)+b*(z+1))))*(.8+.4*small)+2.6*tooth
    y=Math.max(y,base+Math.max(0,Math.min(horn,west?14:10)))
    // Beds break off in walls two men high and leave a ledge at their foot.
    const lie=(y+.13*x-.09*z+5*noise(x/40+seed,z/40))/6.2,f=lie-Math.floor(lie),broken=.45+.55*noise(x/19,z/19+seed)
    const near=smooth((reach-r)/60)
    y+=near*broken*6.2*(smooth((f-.42)/.30)-f)+near*1.3*(chip-.5)
    // The snow of a couloir fills it to a smooth floor, clear of the coarse rings of the open land.
    const floor=base+(4.5+2.2*noise(x/23,z/23+seed)+1.1*noise(x/7,z/7))*smooth((reach-r)/40)*smooth((r-7)/16),k=4,t=smooth((y-floor+k)/(2*k))
    y=mix(floor,y,t)+k*t*(1-t)*.5-34*smooth((r/reach-.88)/.12)
    return {y,fill:1-t,cleft:open*smooth((.40-lesser)/.26)*smooth((.62-small)/.3)*(1-smooth((r-90)/80))}
  }
}

export const summit:Bake=async ctx=>{
  const {site}=ctx,bed=ground(ctx,1250,251)
  const rng=random(site.id+' aretes')
  const west=site.id==='mt-noton',reach=west?247:301
  const at=relief(bed,reach,west)
  // Rings close up towards the horn, where one stands beside the rock.
  const radius=(v:number)=>reach*(.14*v+.86*v**2.1)
  const skin=(u:number,v:number)=>{
    const r=radius(v),x=r*Math.sin(u*tau),z=r*Math.cos(u*tau)
    return [x,at(x,z).y,z] as [number,number,number]
  }
  const mass=new Mass(),solid=new Mass()
  mass.patch(276,88,(u,v)=>skin(1-u,v))
  solid.patch(132,46,(u,v)=>skin(1-u,v))
  const scale=8,name=site.owns[site.id],geometry=mass.geometry(scale)
  const p=geometry.attributes.position,colour=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i)*scale,z=p.getZ(i)*scale,{fill,cleft}=at(x,z)
    colour.set([cleft,fill,.5],3*i)
  }
  geometry.setAttribute('color',new Float32BufferAttribute(colour,3))
  ctx.mesh({name,geometry,position:[0,0,0],ink:0,tone:1},{repeated:true,authored:true})
  ctx.place(name,[new Matrix4().makeScale(scale,scale,scale)])
  ctx.collider('aretes',solid.geometry())

  // Blocks that broke from the hanging ice are wedged where the gullies hold them.
  const ice:Bed={},stones:Bed={}
  const slope=(x:number,z:number,e:number)=>{
    const n=[at(x-e,z).y-at(x+e,z).y,2*e,at(x,z-e).y-at(x,z+e).y],l=Math.hypot(...n)
    return n.map(k=>k/l)
  }
  for(let j=0,found=0;j<9000&&found<(west?7:8);j++) {
    const a=rng()*tau,r=14+90*rng()**1.3,x=r*Math.sin(a),z=r*Math.cos(a)
    if(at(x,z).cleft<.72) continue
    found++
    for(let i=0,n=4+rng()*6;i<n;i++) {
      const u=x+5.5*(rng()-.5)+Math.sin(a)*i*.5,v=z+5.5*(rng()-.5),half=.45+1.9*rng()**1.7
      if(at(u,v).cleft<.35) continue
      const kind=pick(rng()<.3?splinters:boulders,rng)
      drop(ice,kind,seat(kind,u,at(u,v).y-.55*half,v,half,rng,slope(u,v,1.5)))
    }
  }
  // Needles of rock along the ribs, set edge to edge as the frost has split them.
  for(let j=0,found=0;j<9000&&found<(west?12:14);j++) {
    const a=rng()*tau,r=12+75*rng()**1.2,x=r*Math.sin(a),z=r*Math.cos(a),{y,fill}=at(x,z)
    if(fill>.1||y<at(x+4*Math.cos(a),z-4*Math.sin(a)).y+2.6||y<at(x-4*Math.cos(a),z+4*Math.sin(a)).y+2.6) continue
    found++
    const n=2+Math.floor(4*rng()),tall=1.1+1.5*rng()
    for(let i=0;i<n;i++) {
      const d=(i-(n-1)/2)*tall*.62,u=x+d*Math.sin(a),v=z+d*Math.cos(a),half=tall*(.5+.6*rng())
      const kind=pick(['splinter-2','boulder-3','splinter-2','block-1'] as const,rng)
      drop(stones,kind,seat(kind,u,at(u,v).y-.5*half,v,half,rng,[.3*Math.sin(a),1,.3*Math.cos(a)]))
    }
  }
  for(let j=0;j<96;j++) {
    const a=rng()*tau,r=5+70*rng(),x=r*Math.sin(a),z=r*Math.cos(a),{y,fill}=at(x,z)
    if(fill>.6) continue
    const kind=pick(pieces,rng),half=.12+.7*rng()**3.4
    drop(stones,kind,seat(kind,x,y-.2*half,z,half,rng,slope(x,z,.8)))
  }
  scatter(ctx,ice,{prefix:'ice-',cellSize:86})
  scatter(ctx,stones,{prefix:'frost-',cellSize:86,tint:.7})

  const proxy=new Paint(),n=26,rows=[0,.22,.42,.62,.86]
  for(let i=0;i<n;i++) for(let j=1;j<rows.length;j++) {
    const a=skin(i/n,rows[j-1]),b=skin((i+1)/n,rows[j-1]),c=skin((i+1)/n,rows[j]),d=skin(i/n,rows[j])
    const tint=(i+j)%3?slate:white
    proxy.tri(a,c,b,tint)
    proxy.tri(a,d,c,tint)
  }
  ctx.silhouette(proxy.surface('snow-cap'))
}
