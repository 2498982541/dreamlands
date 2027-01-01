import { random } from '../../core/random.ts'

// Tiling billows for the heap clouds. Red holds the bodies, green the frayed edge.
export function vapour(side:number) {
  const rng=random('vapour'), out=new Uint8Array(side**3*2)
  function cells(n:number) {
    const p=Float32Array.from({length:n**3*3},()=>rng())
    return (x:number,y:number,z:number)=>{
      x*=n; y*=n; z*=n
      const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
      let best=9
      for(let c=-1;c<=1;c++) for(let b=-1;b<=1;b++) for(let a=-1;a<=1;a++) {
        const q=3*(((i+a+n)%n)+n*(((j+b+n)%n)+n*((k+c+n)%n)))
        const dx=i+a+p[q]-x,dy=j+b+p[q+1]-y,dz=k+c+p[q+2]-z
        best=Math.min(best,dx*dx+dy*dy+dz*dz)
      }
      return 1-Math.min(1,Math.sqrt(best))
    }
  }
  function slopes(n:number) {
    const g=Float32Array.from({length:n**3*3},()=>rng()*2-1)
    const ease=(t:number)=>t*t*t*(t*(t*6-15)+10), mix=(a:number,b:number,t:number)=>a+(b-a)*t
    return (x:number,y:number,z:number)=>{
      x*=n; y*=n; z*=n
      const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),u=x-i,v=y-j,w=z-k
      const at=(a:number,b:number,c:number)=>{
        const q=3*(((i+a)%n)+n*(((j+b)%n)+n*((k+c)%n)))
        return g[q]*(u-a)+g[q+1]*(v-b)+g[q+2]*(w-c)
      }
      const s=ease(u),t=ease(v),r=ease(w)
      return mix(mix(mix(at(0,0,0),at(1,0,0),s),mix(at(0,1,0),at(1,1,0),s),t),
        mix(mix(at(0,0,1),at(1,0,1),s),mix(at(0,1,1),at(1,1,1),s),t),r)
    }
  }
  const [a,b,c,d]=[4,8,16,24].map(cells), [e,f,g]=[4,8,16].map(slopes)
  const body=new Float32Array(side**3), torn=new Float32Array(side**3)
  let i=0
  for(let z=0;z<side;z++) for(let y=0;y<side;y++) for(let x=0;x<side;x++,i++) {
    const u=(x+.5)/side,v=(y+.5)/side,w=(z+.5)/side
    const puffs=.62*a(u,v,w)+.27*b(u,v,w)+.11*c(u,v,w)
    const smoke=.5+.55*e(u,v,w)+.3*f(u,v,w)+.15*g(u,v,w)
    body[i]=.62*puffs+.38*smoke
    torn[i]=.55*b(u,v,w)+.29*c(u,v,w)+.16*d(u,v,w)
  }
  // Even shares of every tone, so that a threshold means a share of the sky.
  for(const [k,field] of [body,torn].entries()) {
    const order=Uint32Array.from(field,(_,n)=>n).sort((p,q)=>field[p]-field[q])
    for(let n=0;n<order.length;n++) out[2*order[n]+k]=255*n/order.length
  }
  return out
}
