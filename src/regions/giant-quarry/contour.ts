
export type Field=(x:number,y:number,z:number)=>number
type Vec3=[number,number,number]
export interface Skin { xyz:number[]; index:number[] }

// Dual contouring of an adaptive octree. Every sharp arris gets a vertex of
// its own, and cells of different sizes meet without cracks.
export function contour(field:Field,root:readonly number[],unit:number,levels:number,size:(x:number,y:number,z:number)=>number,
  wanted:(x:number,y:number,z:number,r:number)=>boolean):Skin {
  const child:number[]=[0], leaves:number[]=[] // x, y, z, size, vertex, marked in child by -1-leaf
  const [ox,oy,oz]=root
  const at=(i:number,j:number,k:number)=>field(ox+i*unit,oy+j*unit,oz+k*unit)
  function grow(node:number,i:number,j:number,k:number,s:number) {
    const h=s/2, x=ox+(i+h)*unit, y=oy+(j+h)*unit, z=oz+(k+h)*unit
    if(!wanted(x,y,z,h*unit)) return
    if(h*unit<6 && Math.abs(field(x,y,z))>h*unit*1.9+(h*unit>1 ? 4 : 2.6)) return
    if(s===1 || s*unit<=size(x,y,z)) {
      child[node]=-1-leaves.length/5
      leaves.push(i,j,k,s,-1)
      return
    }
    const first=child.length
    for(let n=0;n<8;n++) child.push(0)
    child[node]=first
    for(let n=0;n<8;n++) grow(first+n,i+(n&1)*h,j+(n>>1&1)*h,k+(n>>2)*h,h)
  }
  grow(0,0,0,0,1<<levels)
  // Doubled coordinates, always odd between two lattice planes.
  function find(i:number,j:number,k:number) {
    let node=0, x=0, y=0, z=0
    for(let h=1<<levels;;h/=2) {
      const c=child[node]
      if(c<=0) return -1-c
      const a=+(i>x+h), b=+(j>y+h), d=+(k>z+h)
      node=c+a+2*b+4*d
      x+=a*h
      y+=b*h
      z+=d*h
    }
  }
  const xyz:number[]=[], index:number[]=[]
  const corners=new Float64Array(8), hits:number[]=[]
  function cross(p:Vec3,axis:number,length:number,a:number,b:number) {
    let lo=0, hi=1
    const q:Vec3=[...p]
    let t=a/(a-b)
    for(let n=0;n<4;n++) {
      q[axis]=p[axis]+t*length
      const d=field(...q)
      if(Math.abs(d)<.004) break
      if((d<0)===(a<0)) { lo=t; a=d } else { hi=t; b=d }
      t=lo+(hi-lo)*Math.min(.92,Math.max(.08,a/(a-b)))
    }
    q[axis]=p[axis]+t*length
    return q
  }
  function vertex(leaf:number) {
    const o=leaf*5, s=leaves[o+3]
    for(let n=0;n<8;n++) corners[n]=at(leaves[o]+(n&1)*s,leaves[o+1]+(n>>1&1)*s,leaves[o+2]+(n>>2)*s)
    hits.length=0
    const min:Vec3=[ox+leaves[o]*unit,oy+leaves[o+1]*unit,oz+leaves[o+2]*unit], e=s*unit
    for(let axis=0;axis<3;axis++) for(let n=0;n<8;n++) {
      if(n>>axis&1) continue
      const m=n|1<<axis
      if((corners[n]<0)===(corners[m]<0)) continue
      const p:Vec3=[min[0]+(n&1)*e,min[1]+(n>>1&1)*e,min[2]+(n>>2)*e]
      const [x,y,z]=cross(p,axis,e,corners[n],corners[m])
      hits.push(x,y,z,...normal(field,x,y,z,Math.min(.2,e*.12)))
    }
    if(!hits.length) return -1
    const count=hits.length/6, p:Vec3=[0,0,0]
    for(let i=0;i<hits.length;i+=6) for(let a=0;a<3;a++) p[a]+=hits[i+a]/count
    // Slide the mean along the tangent planes until it rests in their corner.
    for(let n=0;n<26;n++) {
      let fx=0, fy=0, fz=0
      for(let i=0;i<hits.length;i+=6) {
        const [x,y,z]=[hits[i+3],hits[i+4],hits[i+5]]
        const d=x*(hits[i]-p[0])+y*(hits[i+1]-p[1])+z*(hits[i+2]-p[2])
        fx+=d*x; fy+=d*y; fz+=d*z
      }
      p[0]+=1.4*fx/count; p[1]+=1.4*fy/count; p[2]+=1.4*fz/count
    }
    for(let a=0;a<3;a++) p[a]=Math.min(min[a]+e,Math.max(min[a],p[a]))
    xyz.push(...p)
    return leaves[o+4]=xyz.length/3-1
  }
  const total=leaves.length/5
  for(let i=0;i<total;i++) vertex(i)
  const start:Vec3=[0,0,0], ring=[0,0,0,0], mid:Vec3=[0,0,0]
  for(let i=0;i<total;i++) {
    if(leaves[i*5+4]<0) continue
    const s=leaves[i*5+3]
    for(let axis=0;axis<3;axis++) for(let n=0;n<4;n++) {
      const b=(axis+1)%3, c=(axis+2)%3
      start[axis]=leaves[i*5+axis]
      start[b]=leaves[i*5+b]+(n&1)*s
      start[c]=leaves[i*5+c]+(n>>1)*s
      let mine=true
      for(let q=0;q<4 && mine;q++) {
        mid[axis]=2*start[axis]+s
        mid[b]=2*start[b]+(q===1||q===2 ? 1 : -1)
        mid[c]=2*start[c]+(q>1 ? 1 : -1)
        const leaf=ring[q]=find(...mid)
        if(leaf<0 || leaves[leaf*5+3]<s || leaves[leaf*5+3]===s && leaf<i) mine=false
      }
      if(!mine) continue
      const a=at(...start), end:Vec3=[...start]
      end[axis]+=s
      const z=at(...end)
      if((a<0)===(z<0)) continue
      const v=ring.map(leaf=>{
        if(leaves[leaf*5+4]<0) {
          xyz.push(...cross([ox+start[0]*unit,oy+start[1]*unit,oz+start[2]*unit],axis,s*unit,a,z))
          leaves[leaf*5+4]=xyz.length/3-1
        }
        return leaves[leaf*5+4]
      })
      if(a>=0) v.reverse()
      const long=(p:number,q:number)=>Math.hypot(xyz[3*p]-xyz[3*q],xyz[3*p+1]-xyz[3*q+1],xyz[3*p+2]-xyz[3*q+2])
      const faces=long(v[0],v[2])<long(v[1],v[3]) ? [[0,1,2],[0,2,3]] : [[1,2,3],[1,3,0]]
      for(const [p,q,r] of faces) if(v[p]!==v[q] && v[q]!==v[r] && v[r]!==v[p]) index.push(v[p],v[q],v[r])
    }
  }
  return {xyz,index}
}

export function normal(field:Field,x:number,y:number,z:number,h:number):Vec3 {
  const a=field(x+h,y-h,z-h), b=field(x-h,y-h,z+h), c=field(x-h,y+h,z-h), d=field(x+h,y+h,z+h)
  const u=a-b-c+d, v=c+d-a-b, w=b+d-a-c, l=Math.hypot(u,v,w) || 1
  return [u/l,v/l,w/l]
}
