import { Float32BufferAttribute, BufferGeometry } from 'three'
import { MeshoptSimplifier } from 'meshoptimizer'
import { step } from '../../core/mesh.ts'
import type { BakeContext } from '../../core/site.ts'
import { slant } from '../onyx-path/stone.ts'
import { join } from '../onyx-path/track.ts'
import { contour, normal } from './contour.ts'
import { behind, corner, distance, grid, inside, levels, paved, relief, size, stair, tint, unit, wanted, weathered } from './pit.ts'

// The torn cloud stands low in the west-south-west. The shader knows its bearing too.
const elevation=.36, azimuth=2.83

const tile=96, smooth=(a:number,b:number,x:number)=>{
  x=Math.min(1,Math.max(0,(x-a)/(b-a)))
  return x*x*(3-2*x)
}

// What the sky still reaches. Horizons are walked over the finished rock.
function daylight(xyz:number[],index:number[]) {
  const cell=2.4, wide=Math.ceil(2048*unit/cell)+1
  const top=new Float32Array(wide*wide)
  for(let j=0;j<wide;j++) for(let i=0;i<wide;i++) {
    const x=corner[0]+i*cell, z=corner[2]+j*cell
    top[j*wide+i]=inside(x,z) ? -500 : grid(relief,x,z)
  }
  for(let t=0;t<index.length;t+=3) {
    const [a,b,c]=[3*index[t],3*index[t+1],3*index[t+2]]
    for(const [u,v] of [[1/3,1/3],[.1,.1],[.8,.1],[.1,.8],[.45,.45],[.1,.45],[.45,.1]]) {
      const w=1-u-v, x=xyz[a]*w+xyz[b]*u+xyz[c]*v, y=xyz[a+1]*w+xyz[b+1]*u+xyz[c+1]*v, z=xyz[a+2]*w+xyz[b+2]*u+xyz[c+2]*v
      const o=Math.round((z-corner[2])/cell)*wide+Math.round((x-corner[0])/cell)
      if(inside(x,z,9)) top[o]=Math.max(top[o],y)
    }
  }
  const rays:number[][]=[]
  for(let i=0;i<14;i++) for(const el of [.22,.62,1.12]) {
    const a=(i+el)/14*2*Math.PI
    rays.push([Math.cos(el)*Math.cos(a),Math.sin(el),Math.cos(el)*Math.sin(a),Math.cos(el)])
  }
  function open(x:number,y:number,z:number,d:readonly number[],flat:number,soft:number) {
    let clear=1
    for(let t=3.2;t<760;t*=1.34) {
      const u=x+d[0]/flat*t, v=z+d[2]/flat*t, h=y+d[1]/flat*t
      if(h>150) break
      const i=Math.round((u-corner[0])/cell), j=Math.round((v-corner[2])/cell)
      if(i<0 || j<0 || i>=wide || j>=wide) break
      clear=Math.min(clear,.5+(h-top[j*wide+i])/(soft*t+1.2))
      if(clear<=0) return 0
    }
    return clear
  }
  return (x:number,y:number,z:number,n:readonly number[])=>{
    let light=0, sum=0
    x+=n[0]*2.2; y+=n[1]*1.1+.4; z+=n[2]*2.2
    for(const d of rays) {
      const f=Math.max(0,d[0]*n[0]+d[1]*n[1]+d[2]*n[2])
      if(f<.02) continue
      sum+=f
      light+=f*open(x,y,z,d,d[3],.12)
    }
    let sun=0
    for(const s of [-.09,0,.09]) {
      const a=azimuth+s, c=Math.cos(elevation+s*.4)
      sun+=open(x,y,z,[c*Math.cos(a),Math.sin(elevation+s*.4),c*Math.sin(a)],c,.05)/3
    }
    return [sun,sum ? light/sum : 0] as const
  }
}

export function rock(ctx:BakeContext,quarry:boolean) {
  const mine=(z:number,r=0)=>quarry ? z<join+r : z>join-r
  const {xyz,index}=contour(weathered,corner,unit,levels,size,(x,y,z,r)=>mine(z,r+9) && wanted(x,y,z,r))
  for(let i=0;i<xyz.length;i++) xyz[i]=Math.round(xyz[i]/step)*step
  const light=daylight(xyz,index)
  const count=xyz.length/3
  // sun, sky, bend, tint, normal
  const data=new Float32Array(count*7)
  for(let i=0;i<count;i++) {
    const [x,y,z]=[xyz[3*i],xyz[3*i+1],xyz[3*i+2]]
    const away=distance(x,y,z), r=away<7.5 ? .5 : away<28 ? 1.3 : 2.6
    const n=normal(weathered,x,y,z,r*.5)
    const d=weathered(x,y,z)
    const bend=(weathered(x+r,y,z)+weathered(x-r,y,z)+weathered(x,y+r,z)+weathered(x,y-r,z)+weathered(x,y,z+r)+weathered(x,y,z-r)-6*d)/(3*r)
    const [sun,sky]=light(x,y,z,n)
    data.set([sun,sky,Math.min(1,Math.max(-1,bend)),tint(x,y,z),...n],7*i)
  }
  const tiles=new Map<string,number[]>()
  for(let t=0;t<index.length;t+=3) {
    const [a,b,c]=[index[t],index[t+1],index[t+2]]
    const at=(k:number)=>(xyz[3*a+k]+xyz[3*b+k]+xyz[3*c+k])/3
    const [x,y,z]=[at(0),at(1),at(2)]
    if(!mine(z) || paved(x,y,z)) continue
    const steps=x>stair.lo[0] && x<stair.hi[0] && z>stair.lo[2] && z<stair.hi[2] && y>stair.lo[1] && y<stair.hi[1]
    const d=distance(x,y,z), band=behind(x,z) || z>join && x<-60 && d>46 ? 3 : d<9 ? 0 : d<34 ? 1 : 2
    const name=!quarry && band===3 ? 'flank' : !quarry || x>-3 && inside(-20,z) ? 'sable' : !inside(x,z,3) ? 'crown' : steps ? 'stair' : 'delvings'
    const key=[name,Math.floor(x/tile),Math.floor(z/tile),band].join('/')
    if(!tiles.has(key)) tiles.set(key,[])
    tiles.get(key)!.push(a,b,c)
  }
  const parts=new Map<string,{faces:number[],middle:number[]}>()
  for(const [key,faces] of tiles) {
    const remap=new Map<number,number>(), used:number[]=[]
    const local=Uint32Array.from(faces,i=>{
      if(!remap.has(i)) { remap.set(i,used.length); used.push(i) }
      return remap.get(i)!
    })
    const p=new Float32Array(used.flatMap(i=>[xyz[3*i],xyz[3*i+1],xyz[3*i+2]]))
    const attrs=new Float32Array(used.length*7)
    used.forEach((i,j)=>attrs.set(data.subarray(7*i,7*i+7),7*j))
    const near=distance(p[0],p[1],p[2]), scale=[1.8,4.2,4.2+8*smooth(40,420,near),15][+key.at(-1)!]
    const [kept]=MeshoptSimplifier.simplifyWithAttributes(local,p,3,attrs,7,[.3,.3,.14,.03,.17,.17,.17],
      null,3,.075*scale,['LockBorder','ErrorAbsolute'])
    const [name,i,j]=key.split('/')
    if(!parts.has(name)) parts.set(name,{faces:[],middle:[]})
    const {faces:list,middle}=parts.get(name)!
    for(let t=0;t<kept.length;t+=3) {
      const face=[used[kept[t]],used[kept[t+1]],used[kept[t+2]]]
      if(sliver(xyz,face)) continue
      list.push(...face)
      middle.push((+i+.5)*tile,(+j+.5)*tile)
    }
  }
  const report:Record<string,number>={raw:index.length/3}
  const vertices=Array.from(data)
  // What the near cliffs hide is drawn last and rejected by depth.
  for(const [name,part] of [...parts].sort((a,b)=>+(a[0]==='flank')-+(b[0]==='flank'))) {
    const {faces,middle}=cut(xyz,vertices,part)
    ctx.mesh({name,geometry:skin(xyz,vertices,faces,middle),position:[0,0,0],ink:1,tone:1})
    report[name]=faces.length/3
  }
  console.log(ctx.site.id,JSON.stringify(report))
}

function sliver(xyz:number[],[a,b,c]:number[]) {
  const u=[0,1,2].map(k=>xyz[3*b+k]-xyz[3*a+k]), v=[0,1,2].map(k=>xyz[3*c+k]-xyz[3*a+k])
  const area=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])
  return area<.012*Math.max(Math.hypot(...u),Math.hypot(...v),Math.hypot(u[0]-v[0],u[1]-v[1],u[2]-v[2]))
}

// The bake divides every mesh into boxes of 128 m. Cut along the same planes
// first, so that no sliver appears after the normals are known.
function cut(xyz:number[],data:number[],{faces,middle}:{faces:number[],middle:number[]}) {
  for(let axis=0;axis<3;axis++) {
    const all=faces.reduce(([a,b],i)=>[Math.min(a,xyz[3*i+axis]),Math.max(b,xyz[3*i+axis])],[Infinity,-Infinity])
    const count=Math.ceil((all[1]-all[0])/(65534*step))
    for(let n=1;n<count;n++) {
      const at=Math.round((all[0]+(all[1]-all[0])*n/count)/step)*step, made=new Map<string,number>()
      const side=(i:number)=>Math.round((xyz[3*i+axis]-at)/step)
      const next:number[]=[], home:number[]=[]
      const keep=(t:number,...face:number[])=>{
        if(sliver(xyz,face)) return
        next.push(...face)
        home.push(middle[t/3*2],middle[t/3*2+1])
      }
      for(let t=0;t<faces.length;t+=3) {
        const face=faces.slice(t,t+3), d=face.map(side)
        if(Math.max(...d)<=0 || Math.min(...d)>=0) { keep(t,...face); continue }
        const halves:number[][]=[[],[]]
        for(let k=0;k<3;k++) {
          const a=face[k], b=face[(k+1)%3], u=d[k], v=d[(k+1)%3]
          if(u<=0) halves[0].push(a)
          if(u>=0) halves[1].push(a)
          if(u*v>=0) continue
          const [lo,hi]=a<b ? [a,b] : [b,a], key=lo+'/'+hi
          if(!made.has(key)) {
            const f=(at-xyz[3*lo+axis])/(xyz[3*hi+axis]-xyz[3*lo+axis]), i=xyz.length/3
            made.set(key,i)
            for(let c=0;c<3;c++) xyz.push(c===axis ? at : Math.round((xyz[3*lo+c]+f*(xyz[3*hi+c]-xyz[3*lo+c]))/step)*step)
            for(let c=0;c<7;c++) data.push(data[7*lo+c]+f*(data[7*hi+c]-data[7*lo+c]))
          }
          for(const h of halves) h.push(made.get(key)!)
        }
        for(const h of halves) for(let k=2;k<h.length;k++) keep(t,h[0],h[k-1],h[k])
      }
      faces=next
      middle=home
    }
  }
  return {faces,middle}
}

// One normal at each vertex keeps the rock light and lets the distant levels
// collapse. The shader takes the face itself wherever a break is near.
function skin(xyz:number[],data:number[],faces:number[],middle:number[]) {
  const flat=new Float32Array(faces.length), sums=new Map<number,number[]>()
  for(let t=0;t<faces.length;t+=3) {
    const [a,b,c]=[3*faces[t],3*faces[t+1],3*faces[t+2]]
    const u=[0,1,2].map(k=>xyz[b+k]-xyz[a+k]), v=[0,1,2].map(k=>xyz[c+k]-xyz[a+k])
    // Weighted by area. Slivers must not tilt a wall.
    flat.set([u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],t)
    for(let k=0;k<3;k++) {
      const i=faces[t+k], sum=sums.get(i) ?? [0,0,0]
      for(let a=0;a<3;a++) sum[a]+=flat[t+a]
      sums.set(i,sum)
    }
  }
  const p:number[]=[], n:number[]=[], colour:number[]=[], flow:number[]=[], tone:number[]=[], chart:number[]=[], index:number[]=[]
  const known=new Map<string,number>()
  for(let t=0;t<faces.length;t+=3) {
    const own=[flat[t],flat[t+1],flat[t+2]], cx=middle[t/3*2], cz=middle[t/3*2+1]
    // A thin fin can lean against its shared normals.
    const fin=[0,1,2].some(k=>sums.get(faces[t+k])!.reduce((d,v,a)=>d+v*own[a],0)<=.1*Math.hypot(...own)*Math.hypot(...sums.get(faces[t+k])!))
    for(let k=0;k<3;k++) {
      const i=faces[t+k], sum=fin ? own : sums.get(i)!, key=[i,cx,cz,fin ? t : 0].join('/')
      if(!known.has(key)) {
        known.set(key,p.length/3)
        const m=Math.hypot(...sum), [sun,sky,bend,tint]=data.slice(7*i,7*i+4)
        p.push(xyz[3*i],xyz[3*i+1],xyz[3*i+2])
        n.push(sum[0]/m,sum[1]/m,sum[2]/m)
        colour.push(sun,sky,1)
        flow.push(0,1,0,bend)
        chart.push(...slant(xyz[3*i]-cx,xyz[3*i+1],xyz[3*i+2]-cz))
        tone.push(1,tint)
      }
      index.push(known.get(key)!)
    }
  }
  const g=new BufferGeometry()
  for(const [name,list,size] of [['position',p,3],['normal',n,3],['color',colour,3],['flow',flow,4],['inkTone',tone,2],['strokeUv',chart,2]] as const)
    g.setAttribute(name,new Float32BufferAttribute(list,size))
  g.setAttribute('uv',new Float32BufferAttribute(new Float32Array(p.length/3*2),2))
  return g.setIndex(index)
}
