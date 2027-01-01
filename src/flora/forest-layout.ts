import { farCards, individuals, kindNames } from './kinds.ts'

export const count=kindNames.length*individuals
export const words={head:count*4,sizes:count*2,steps:count*65,far:count*farCards*12}
export const bodyStart=4*(words.head+words.sizes+words.steps+words.far)

// Positions in centimetres and less, everything else in bytes.
const unit=1/800
export function packed(n:number,buffer:ArrayBuffer,offset=0) {
  const position=new Int16Array(buffer,offset,n*4), centre=new Int16Array(buffer,offset+8*n,n*4)
  const uv=new Float32Array(buffer,offset+16*n,n*2), normal=new Int8Array(buffer,offset+24*n,n*4), look=new Uint8Array(buffer,offset+28*n,n*4)
  const byte=(x:number)=>Math.round(255*Math.min(1,Math.max(0,x)))
  return {buffer,position,centre,uv,normal,look,write(i:number,v:Float32Array) {
    for(let k=0;k<3;k++) {
      position[4*i+k]=v[k]/unit
      centre[4*i+k]=v[8+k]/unit
      normal[4*i+k]=v[3+k]*127
    }
    uv.set([v[6],v[7]],2*i)
    look.set([byte(v[11]),byte(v[12]),byte(v[13]),byte(v[14])],4*i)
  }}
}
packed.stride=32
packed.unit=unit
