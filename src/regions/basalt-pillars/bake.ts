import { Matrix4 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import { random } from '../../core/random.ts'
import type { Bake } from '../../core/site.ts'
import { Stone } from './stone.ts'
import { banks, bed, scale } from './range.ts'

const neighbours=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]]
const step=Math.PI/3

// Shares a joint all the way up to the lower fracture. Only the exposed
// stretch gets a skin, so a whole bank costs about one layer of rock.
function massif(k:number,near:boolean) {
  const [,,r,h,angle]=banks[k]
  const roll=random('western joints '+k)
  const rock=new Stone()
  const cells=new Map<number,number>()
  for(let a=-2;a<=2;a++) for(let b=-2;b<=2;b++) {
    const ring=Math.max(Math.abs(a),Math.abs(b),Math.abs(a+b))
    if(ring>2 || ring===2 && roll()<.22) continue
    const rise=ring===0 ? 1 : ring===1 ? .29+roll()*.65 : .015+roll()**2*.38
    cells.set(16*a+b,Math.max(r*.45,h*rise))
  }
  const c=Math.cos(angle),s=Math.sin(angle)
  const position=(x:number,y:number,z:number):Vec3=>[r*(x*c-z*s),y,r*(z*c+x*s)]
  for(let a=-2;a<=2;a++) for(let b=-2;b<=2;b++) {
    const key=16*a+b, top=cells.get(key)
    if(!top) continue
    const x=1.5*a,z=Math.sqrt(3)*(b+.5*a)
    const tint=.39+.56*roll()
    const slope=roll()*.22-.11
    const breaks=Array.from({length:6},()=>roll()*.105+.026)
    const crown=position(x+.14,top+.015*r,z-.07)
    const point=(i:number,y:number,inset=0)=>position(x+(1-inset)*Math.cos(i*step),y,z+(1-inset)*Math.sin(i*step))
    const head=(i:number)=>point(i,top+r*(slope*Math.cos(i*step)-breaks[i%6]*.52),breaks[i%6])
    for(let i=0;i<6;i++) {
      const [da,db]=neighbours[i]
      const lower=cells.get(key+16*da+db)
      const j=i+1
      const p=head(i),q=head(j)
      rock.tri(crown,q,p,tint,1,[.02,.24,.28])
      const skirt=top-r*.21
      const u=point(i,skirt),v=point(j,skirt)
      rock.quad(u,p,q,v,.94,2,[.01,.42,.38,.02])
      if(lower && lower>=top) continue
      const base=lower ? lower-.21*r : -3000
      const lo=point(i,base),hi=point(j,base)
      const tone=tint*(.75+.25*roll())
      if(!near || skirt-base<r*.3) {
        rock.quad(lo,u,v,hi,tone)
        continue
      }
      // Each long face has two narrow spalls along the arris. They widen
      // at a transverse break, then die into the upper course.
      const split=base<0 ? Math.min(4,skirt*.32) : base+(skirt-base)*.36
      const strata=[base,split,split+(skirt-split)*.41,skirt]
      let prev:Vec3[]=[]
      for(const [m,y] of strata.entries()) {
        const row=[0,.056,.16,.91,1].map((f,n)=>{
          const tooth=m===0||m===3||!n||n===4 ? 0 : (n===1?.034:n===3?.014:-.009)
          const t=i*step
          return position(x+Math.cos(t)*(1-f)+Math.cos(t+step)*f+tooth*Math.cos(t+.5),
            y+(m===1||m===2?Math.min(r,skirt-split)*.05*f:0),
            z+Math.sin(t)*(1-f)+Math.sin(t+step)*f+tooth*Math.sin(t+.5))
        })
        if(m) for(let n=0;n<4;n++) {
          const bright=n===0?.29:n===3?.12:0
          rock.quad(prev[n],row[n],row[n+1],prev[n+1],tone,0,[bright,bright,0,0])
        }
        prev=row
      }
    }
  }
  return rock.geometry()
}

export const bake:Bake=async ctx=>{
  const silhouette=new Stone()
  banks.forEach(([x,z,r,h],i)=>{
    for(const near of [true,false]) {
      const name=i===0 && near ? 'colonnade' : 'bank-'+i+(near?'':'-far')
      const g=massif(i,near)
      if(near) ctx.collider(name,g.clone().translate(x,0,z))
      g.scale(1/scale,1/scale,1/scale)
      const at=new Matrix4().makeScale(scale,scale,scale).setPosition(x,0,z)
      ctx.mesh({name,geometry:g,position:[0,bed,0],ink:0,tone:1},{repeated:true,authored:true})
      ctx.place(name,[at])
    }
    if(h>800) {
      const w=Math.min(58,r)
      const joint=(j:number,y:number):Vec3=>[x+w*Math.cos(j*step),y,z+w*Math.sin(j*step)]
      for(let y=-7;y<410;y+=110) for(let j=0;j<6;j++)
        silhouette.quad(joint(j,y),joint(j,y+110),joint(j+1,y+110),joint(j+1,y),.38)
    }
  })
  ctx.silhouette({name:'shrouded',geometry:silhouette.geometry(),position:[0,0,0],ink:0,tone:1})
}
