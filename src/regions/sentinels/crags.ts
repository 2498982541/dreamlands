import { DodecahedronGeometry, BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../core/random.ts'
import type { BakeContext } from '../../core/site.ts'
import type { Vec3 } from '../../core/frames.ts'
import { step } from '../../core/mesh.ts'
import { hew } from './stone.ts'
import type { Bed } from './survey.ts'
import { arc, plainGrid, spur } from './range.ts'

const { sin,cos,PI } = Math
export const zero: Vec3 = [0,0,0]

function peak(rng: () => number, n: number, rings: number) {
  const xyz: number[] = [], faces: number[] = []
  const folds = Array.from({length:n},() => .65+rng()*.55)
  const dx = rng()-.5, dz = rng()-.5
  for (let j=0; j<=rings; j++) {
    const h=j/rings, band=.1*(rng()-.5)
    for (let i=0; i<n; i++) {
      const a=i*2*PI/n+.1*h
      const r=(.07+(1-h)**1.6+band+.09*(rng()-.5))*folds[i]
      const y=h*1.12-.15+(.04*sin(a*4)+.085*(rng()-.5))*(.2+h)
      xyz.push(dx*h+r*cos(a),y,dz*h+r*sin(a))
      const k=j*n+i, next=j*n+(i+1)%n
      if (j<rings) faces.push(k,k+n,next,next,k+n,next+n)
      if (j===0 && i>0 && i<n-1) faces.push(0,k,next)
      if (j===rings && i>0 && i<n-1) faces.push(n*rings,next,k)
    }
  }
  const g = new BufferGeometry().setAttribute('position',new Float32BufferAttribute(xyz,3))
  g.setIndex(faces)
  return g
}

export function crags(ctx: BakeContext,bed:Bed) {
  const rng=random('foreland')
  const stride=16, cols=84, rows=112
  const width=cols*stride
  function height(x:number,z:number) {
    const n=sin(.021*x+.013*z)+.64*cos(.049*x-.044*z)+.31*cos(.123*z+.082*x)
    let h=-600, foot=-600
    for(const [i,s] of arc.entries()) {
      const a=x-s.x, b=z-s.z
      const distance=Math.hypot(a,.78*(b-34))
      foot=Math.max(foot,s.y+155-1.47*Math.max(0,distance-303*s.scale))
      for(const side of [-1,1]) {
        const v=b-side*158
        const u=a-side*181+.34*v+32*n
        // Low spoil in front, so nothing stands before the laps.
        const rise=side>0 ? 132+61*cos(i*14) : 292
        h=Math.max(h,s.y+rise-1.46*Math.hypot(u,v*.78))
      }
      const d=Math.abs(a-142+.28*b+27*n)
      h=Math.max(h,s.y+148-d*.94-Math.abs(b-240)*.91)
    }
    const strata=.029*h+.63*n-.016*x
    const notch=Math.max(0,1-Math.abs(x+856-.23*z)/412)
    const folds=234-Math.abs(x+329-.42*(z-289)+26*n)*1.24-1.05*Math.abs(z-289)-1.56*Math.max(0,z-485)
    const shoulder=Math.max(foot,folds,h-notch*232)+24*n+10*sin(strata)+7*sin(strata*2.01)
    const limit=Math.min((Math.hypot(x,z)-94)/135,(1000-z)/200,(z+792)/180,(x+3664)/180,(1712-x)/160)
    const soil=Math.min(bed(x,z)-48,-510)
    const road=Math.max(0,Math.min(1,(x-100)/100,(890-x)/176,(z-704)/110))
    const rock=soil+Math.min(1,Math.max(0,limit))*(1-road)*Math.max(0,shoulder-soil)
    if(z<0) return rock
    // The southern spur is a natural ramp up to the cairn. Its crest meets
    // the desert under the sand and the level landing beneath the bird.
    const edge=Math.max(0,Math.abs(x)-21)
    const tongue=spur(z)-edge*(1.49+.24*n)
    const valley=Math.max(0,Math.min(1,(z-93)/181))*Math.max(0,Math.min(1,(391-Math.abs(x))/188))
    // Let the plain run under the spoils before it reaches the desert.
    const apron=Math.min(1,Math.max(0,(z-548)/128))
    if(Math.abs(x)<21) return tongue
    return Math.max(tongue,rock-valley*(185+248*apron))
  }
  // Keep the preview ground at intersections, omit it deep inside the ridge.
  const grid=plainGrid(ctx.site.id)
  const buried=new Uint8Array(grid.cols*grid.rows*4)
  for(const [j,z] of grid.z.entries()) for(const [i,x] of grid.x.entries())
    if(height(x,z)>bed(x,z)+52) buried[4*(j*grid.cols+i)]=1
  ctx.texture('buried',grid.cols,grid.rows,buried)
  // The buried parts of the seated figures extend well below the scree.
  const w=4*cols+1
  const scree=new Uint8Array(w*(rows+1)*4)
  const hull:number[]=[], triangles:number[]=[]
  for(let k=0;k<4;k++) {
    const x0=k*width-3664
    const xyz:number[]=[], faces:number[]=[]
    for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
      const dx=i && i<cols ? (rng()-.5)*9 : 0
      const z=1000-j*stride+(i && i<cols ? (rng()-.5)*7 : 0)
      const x=x0+stride*i+dx, y=height(x,z)
      xyz.push((x-x0)/16,y/16,z/16)
      const m=j*(cols+1)+i
      if(i && j) faces.push(m-cols-2,m-cols-1,m-1,m-1,m-cols-1,m)
      if(i || !k) {
        const v=j*w+k*cols+i
        scree[v*4]=Math.max(0,Math.floor((Math.max(y,bed(x,z))+600)/6))
        hull[v*3]=x
        hull[v*3+1]=y
        hull[v*3+2]=z
        if(j && (k || i)) triangles.push(v-w-1,v-w,v-1,v-1,v-w,v)
      }
    }
    const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(xyz,3))
    g.setIndex(faces)
    const name='ridge-'+k
    const mat=new Matrix4().makeScale(16,16,16).setPosition(x0,0,0)
    const geometry=hew(g,{strata:[-.13,1,.42]},16)
    ctx.mesh({name,geometry,position:zero,tone:1,ink:1},{repeated:true})
    ctx.place(name,[mat])
  }
  // Close only the outside rim. Internal skirts would catch a flying capsule.
  ctx.texture('scree',w,rows+1,scree)
  const rim=[]
  for(let i=0;i<w-1;i++) rim.push(i)
  for(let j=0;j<rows;j++) rim.push(j*w+w-1)
  for(let i=w-1;i>0;i--) rim.push(rows*w+i)
  for(let j=rows;j>0;j--) rim.push(j*w)
  const start=hull.length/3
  for(const i of rim) hull.push(hull[3*i],-850,hull[3*i+2])
  const centre=hull.length/3
  hull.push(-1000,-850,0)
  for(let i=0;i<rim.length;i++) {
    const j=(i+1)%rim.length
    triangles.push(rim[i],start+i,rim[j],rim[j],start+i,start+j,centre,start+j,start+i)
  }
  const wall=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(hull,3))
  wall.setIndex(triangles)
  ctx.collider('ridge',wall)
}
export function gravel(ctx: BakeContext,bed:Bed,desert:boolean) {
  const rng=random('scree/'+ctx.site.id)
  const geometry=hew(peak(rng,7,3),{strata:[0,1,0]})
  ctx.mesh({name:'shingle',geometry,position:zero,tone:.79,ink:1},{repeated:true})
  const blocks=[]
  const grit=desert ? [[20,48],[2,2]] : [[-1890,1870],[-955,1186],[-19,28],[16,-26],[-110,628]]
  for(const [cx,cz] of grit) for(let i=0;i<145;i++) {
    const x=cx+110*(rng()-.5), z=cz+100*(rng()-.5)
    const scale=.07+rng()**5*(cz>1000 ? 2.8 : .72)
    const y=Math.min(bed(x,z),bed(x+scale,z),bed(x-scale,z),bed(x,z+scale),bed(x,z-scale))
    blocks.push(new Matrix4().makeRotationY(rng()*PI*2).scale(new Vector3(1.67*scale,.6*scale,scale)).setPosition(x,y,z))
  }
  ctx.place('shingle',blocks)
}

export function cairn(ctx: BakeContext) {
  const rng = random('tumbled cairn')
  const parts: BufferGeometry[]=[]
  for (let i=0; i<6; i++) {
    const r=1.49-i*.201
    parts.push(new DodecahedronGeometry(1).rotateY(rng()*PI).scale(1.3*r,.37,r)
      .rotateZ(.13*(rng()-.5)).translate(5+.41*rng(),.47*i+.2,1+.39*rng()))
  }
  const g=mergeGeometries(parts)
  g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
  ctx.mesh({name:'cairn',geometry:hew(g,{strata:[0,1,0]}),position:zero,tone:1,ink:1})
  ctx.collider('cairn',g)
}

export function desertRocks(ctx: BakeContext,bed:Bed) {
  const rng=random('shadows in the sand')
  const parts: BufferGeometry[]=[]
  for(let j=0;j<6;j++) {
    const r=j===0 ? 1 : .24+.56*rng()
    parts.push(peak(rng,13,8).scale(4*r,21*r,6*r).translate(-7+10*rng(),0,2+10*rng()))
  }
  const g=mergeGeometries(parts), name='split-stone'
  const geometry=hew(g,{axis:[.08,1,.14]})
  ctx.mesh({name,geometry,position:zero,tone:.88,ink:1},{repeated:true})
  const solids: BufferGeometry[]=[], matrices: Matrix4[]=[]
  function place(x:number,z:number,width:number,height:number) {
    const matrix=new Matrix4().makeRotationY(rng()*6.28)
    const y=bed(x,z), r=14*width
    if(z+r>24 && x+r> -165) return
    if(Math.abs(bed(x+r,z)-y)+Math.abs(bed(x-r,z)-y)+Math.abs(bed(x,z+r)-y)+Math.abs(bed(x,z-r)-y)>height*5) return
    matrix.scale(new Vector3(width,height,width)).setPosition(x,y,z)
    matrices.push(matrix)
    solids.push(...parts.map(p=>p.clone().applyMatrix4(matrix)))
  }
  for (const [x,z,w,h] of [[3,48,.53,.24],[34,28,1.43,2.5],[-24,17,1.28,1.6],
    [10,-25,.78,1.23],[-45,-37,2,.81],[-51,9,1,1.35],[20,52,.25,.09]]) place(x,z,w,h)
  for (let j=0;j<21;j++) place(j*35-420,-124-rng()*321,1.3+3.2*rng(),.66+1.91*rng())
  for(let i=0;i<89;i++) {
    const x=i ? 2320*rng()-1100 : -11, z=i ? 1190*rng()-485 : 0
    const scale=i ? .19+1.8*rng()**2 : 1
    if (i && Math.hypot(x,z)<58) continue
    place(x,z,scale,.55*scale+.92*rng())
  }
  ctx.place(name,matrices)
  ctx.collider(name,mergeGeometries(solids))
  ctx.silhouette({name:'lost',geometry,position:[-11,0,0],tone:.45,ink:0})
}

export function skyline(ctx: BakeContext,bed:Bed) {
  const xyz:number[]=[], faces:number[]=[]
  function fan(points:number[][],z:number) {
    const j=xyz.length/3
    for(const [x,y] of points) xyz.push(x,y,z)
    for(let i=2;i<points.length;i++) faces.push(j,j+i-1,j+i)
  }
  const mitres=[[-52,1000,55],[52,1000,55]], half=270
  const spans=(ends:number[])=>{
    const snap=(x:number)=>Math.round(x/step)*step
    const low=snap(Math.min(...ends)), span=snap(Math.max(...ends))-low, n=Math.ceil(span/(65534*step))
    return Array.from({length:n-1},(_,i)=>snap(low+span*(i+1)/n))
  }
  // The bake cuts everything at a 128 m lattice. Columns that already end
  // there keep the bodies within the silhouette's triangles.
  const across=spans(arc.flatMap(s=>[s.x-half*s.scale,s.x+half*s.scale]))
  const bodies=arc.map(s=>{
    const l=s.x-half*s.scale, r=s.x+half*s.scale
    const xs=[l,...across.filter(x=>x>l+2 && x<r-2),r]
    const columns=xs.slice(1).map((b,i)=>{
      const a=xs[i]
      let base=Math.min(s.y,bed(b,s.z)-16)
      for(let x=a;x<b;x+=4) base=Math.min(base,bed(x,s.z)-16)
      return {a,b,base}
    })
    return {...s,columns}
  })
  const up=spans(bodies.flatMap(s=>[...s.columns.map(c=>c.base),s.y+1000*s.scale]))
  for (const s of bodies) {
    const top=(x:number)=>{
      const u=Math.abs(x-s.x)/s.scale
      return s.y+s.scale*(u<92 ? 880 : 880-2.9*(u-92))
    }
    for(const {a,b,base} of s.columns) {
      const ta=top(a),tb=top(b)
      let y=base
      for(const h of up.filter(h=>h>base+2 && h<Math.min(ta,tb)-2)) {
        fan([[a,y],[b,y],[b,h],[a,h]],s.z)
        y=h
      }
      fan([[a,y],[b,y],[b,tb],[a,ta]],s.z)
    }
    for (const [x,y,w] of mitres) fan([[x-w*1.25,y-210],[x+w*1.25,y-210],[x,y]]
      .map(([u,h])=>[s.x+u*s.scale,s.y+h*s.scale]),s.z-x*Math.sin(s.yaw))
  }
  const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(xyz,3))
  g.setIndex(faces)
  ctx.silhouette({name:'horizon',geometry:hew(g,{axis:[0,1,0]}),position:zero,tone:.29,ink:0})
}
