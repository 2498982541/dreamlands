import { materialSide } from '../../../src/render/material-layout.ts'

const light = Float32Array.from({length:256},(_,i)=>{
  const x=i/255
  return x<=.04045 ? x/12.92 : ((x+.055)/1.055)**2.4
})
const srgb = Uint8Array.from({length:65536},(_,i)=>{
  const x=i/65535
  return Math.round(255*(x<=.0031308 ? 12.92*x : 1.055*x**(1/2.4)-.055))
})

export function mipmaps(colour: Uint8Array, relief: Uint8Array) {
  const levels = [[colour],[relief]]
  for (let n=materialSide/2;n>=1;n/=2) {
    const c=new Uint8Array(4*n*n), r=new Uint8Array(c.length)
    for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
      const out=4*(y*n+x)
      let red=0,green=0,blue=0,height=0,nx=0,ny=0,nz=0,rough=0,cavity=0
      for (let k=0;k<4;k++) {
        const i=4*((2*y+(k>>1))*2*n+2*x+(k&1))
        red+=light[colour[i]]
        green+=light[colour[i+1]]
        blue+=light[colour[i+2]]
        height+=colour[i+3]
        const u=relief[i]/127.5-1,v=relief[i+1]/127.5-1
        nx+=u
        ny+=v
        nz+=Math.sqrt(Math.max(0,1-u*u-v*v))
        rough+=(relief[i+2]/255)**2
        cavity+=relief[i+3]
      }
      c[out]=srgb[Math.round(red*16383.75)]
      c[out+1]=srgb[Math.round(green*16383.75)]
      c[out+2]=srgb[Math.round(blue*16383.75)]
      c[out+3]=Math.round(height/4)
      // The length lost in filtering records unresolved slope variance.
      const length=Math.sqrt(nx*nx+ny*ny+nz*nz)
      r[out]=Math.round(127.5*(1+nx/length))
      r[out+1]=Math.round(127.5*(1+ny/length))
      r[out+2]=Math.round(255*Math.sqrt(Math.min(1,rough/4+1-length/4)))
      r[out+3]=Math.round(cavity/4)
    }
    levels[0].push(c)
    levels[1].push(r)
    colour=c
    relief=r
  }
  return levels
}
