import { BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import { materials, type MaterialName } from '../../render/material-layout.ts'
import type { Vec3 } from '../../core/frames.ts'
import type { BakeContext } from '../../core/site.ts'

export const tau=2*Math.PI
export const origin:Vec3=[0,0,0]
export const pose=(x:number,y:number,z:number,yaw=0,size=1,h=size)=>
  new Matrix4().makeRotationY(yaw).scale(new Vector3(size,h,size)).setPosition(x,y,z)

type Ring=readonly Vec3[]
type Profile=readonly (readonly [number,number])[]
export type Knot=readonly [number,number,number,number]
export const circle=(n:number,point:(angle:number,k:number)=>Vec3)=>
  Array.from({length:n},(_,i)=>point(i*tau/n,i))

// Unroll in metres, cutting the chart at the back of a closed course.
export class Form {
  points:number[]=[]
  indices:number[]=[]
  chart:number[]=[]
  ink:number[]=[]
  colour:number[]=[]
  uv:number[]=[]
  axes:number[]=[]
  mark=0
  faceted=false

  private point(p:Vec3,u:number,v:number,tangent:Vector3,stone:MaterialName,tone:number,bend:number) {
    this.points.push(...p)
    this.axes.push(tangent.x,tangent.y,tangent.z,bend)
    this.chart.push(u,v)
    this.ink.push(materials[stone].layer,Math.min(1,tone))
    this.colour.push(1,1,1)
    this.uv.push(this.mark,0)
  }

  skin(stone:MaterialName,tone:number,rows:readonly Ring[],bend=0,closed=true) {
    const n=rows[0].length, count=n+Number(closed)
    const along=new Vector3(), start=new Vector3(), delta=new Vector3()
    let v=0
    for(const [j,row] of rows.entries()) {
      const base=this.points.length/3
      if(j) {
        let step=0
        for(let i=0;i<n;i++) step+=delta.set(...row[i]).distanceTo(start.set(...rows[j-1][i]))
        v+=step/n
      }
      let u=0
      for(let k=0;k<count;k++) {
        const p=row[k%n],a=row[k===0&&!closed?0:(k+n-1)%n],b=row[k===n-1&&!closed?k:(k+1)%n]
        along.set(...b).sub(start.set(...a)).normalize()
        if(k) u+=delta.set(...p).distanceTo(start)
        this.point(p,u,v,along,stone,tone,bend)
        if(j&&k) {
          const i=base+k
          this.indices.push(i-count-1,i-count,i,i-count-1,i,i-1)
        }
      }
    }
  }

  cap(stone:MaterialName,tone:number,row:Ring) {
    const base=this.points.length/3, u=new Vector3(1,0,0)
    const centre=new Vector3()
    for(const p of row) centre.add(new Vector3(...p))
    centre.multiplyScalar(1/row.length)
    this.point(centre.toArray(),centre.x,centre.z,u,stone,tone,0)
    for(const p of row) this.point(p,p[0],p[2],u,stone,tone,0)
    for(let i=0;i<row.length;i++) this.indices.push(base,base+1+i,base+1+(i+1)%row.length)
  }

  turn(stone:MaterialName,tone:number,x:number,z:number,profile:Profile,n=12) {
    const rings=profile.map(([y,r])=>circle(n,a=>[x+r*Math.sin(a),y,z+r*Math.cos(a)]))
    this.skin(stone,tone,rings,.25)
    this.cap(stone,tone,rings.at(-1)!)
    this.cap(stone,tone,rings[0].slice().reverse())
  }

  tube(stone:MaterialName,tone:number,path:readonly Knot[],n=7) {
    const dir=new Vector3(), u=new Vector3(1,0,0), v=new Vector3(), q=new Vector3()
    const rings=path.map(([x,y,z,r],j)=>{
      dir.fromArray(path[Math.min(j+1,path.length-1)]).sub(q.fromArray(path[Math.max(0,j-1)])).normalize()
      if(!j && Math.abs(dir.x)>.84) u.set(0,0,1)
      u.projectOnPlane(dir).normalize()
      v.crossVectors(dir,u)
      return circle(n,a=>q.set(x,y,z).addScaledVector(u,r*Math.cos(a)).addScaledVector(v,r*Math.sin(a)).toArray())
    })
    this.skin(stone,tone,rings,.34)
  }

  bulb(stone:MaterialName,tone:number,x:number,y:number,z:number,w:number,h:number,d:number,n=12) {
    const rows=Array.from({length:Math.ceil(n/2)+1},(_,i)=>{
      const b=(i/Math.ceil(n/2)-.5)*2.68
      return circle(n,a=>[x+w*Math.cos(b)*Math.sin(a),y+h*Math.sin(b),z+d*Math.cos(b)*Math.cos(a)])
    })
    this.skin(stone,tone,rows,.31)
    this.cap(stone,tone,rows.at(-1)!)
    this.cap(stone,tone,rows[0].slice().reverse())
  }

  block(stone:MaterialName,tone:number,x:number,y:number,z:number,w:number,h:number,d:number,cut=.08) {
    const b=Math.min(cut,w*.19,h*.19,d*.19)
    function course(level:number,t:number):Vec3[] {
      const a=w*.5-t, c=d*.5-t, r=b-.5*t
      return [[-a+r,c],[a-r,c],[a,c-r],[a,r-c],[a-r,-c],[r-a,-c],[-a,r-c],[-a,c-r]]
        .map(([dx,dz])=>[x+dx,y+level,z+dz])
    }
    const rings=[course(0,b),course(b,0),course(h-b,0),course(h,b)]
    this.skin(stone,tone,rings,.18)
    this.cap(stone,tone,rings[3])
    this.cap(stone,tone,rings[0].slice().reverse())
  }

  geometry() {
    const g=new BufferGeometry()
    for(const [name,array,n] of [['position',this.points,3],['strokeUv',this.chart,2],['flow',this.axes,4],
      ['inkTone',this.ink,2],['color',this.colour,3],['uv',this.uv,2]] as const) g.setAttribute(name,new Float32BufferAttribute(array,n))
    g.setIndex(this.indices)
    if(this.faceted) {
      const flat=g.toNonIndexed()
      flat.computeVertexNormals()
      return flat
    }
    g.computeVertexNormals()
    return g
  }
}

export function surface(geometry:BufferGeometry,name:string,position:Vec3=origin) {
  return {name,geometry,position,ink:0,tone:1}
}

export function unique(ctx:BakeContext,name:string,model:Form,position:Vec3=origin) {
  ctx.mesh(surface(model.geometry(),name,position),{repeated:true,authored:true})
  ctx.place(name,[new Matrix4()])
}

export function instances(ctx:BakeContext,name:string,models:BufferGeometry[],list:Matrix4[]) {
  for(const [i,g] of models.entries()) {
    const id=i?name+'-'+i:name
    ctx.mesh(surface(g,id),{repeated:true,authored:true})
    ctx.place(id,list)
  }
  // A row holds thirty transforms. Zero matrices only occupy the tail of the last row.
  const h=Math.ceil(list.length/30)
  const data=new Float32Array(480*h)
  list.forEach((m,i)=>m.toArray(data,i*16))
  ctx.texture('poses-'+name,480,h,new Uint8Array(data.buffer))
}
