import type { BakeContext } from '../../core/site.ts'
import { tau } from '../leng/stone.ts'
import { pages } from './plan.ts'

const black=0x180f16, red=0x963326, rust=0xdc572d, gold=0xe4a640, bone=0xffe8a4, blue=0x476665, plum=0x793c80
const width=500,height=248

// The design is drawn on the plaster from the top down. Each knot is joined
// to the next by its reflection, including across corners of the corridor.
class Brush {
  bits=new Uint8Array(width*height*4)
  x=0
  y=0
  sx=1
  sy=1
  place(x=0,y=0,s=1,sign=1) {
    this.x=x; this.y=y; this.sx=sign*s; this.sy=s
  }
  shape(ink:number,...p:number[]) {
    const a=[],b=[]
    for(let i=0;i<p.length;i+=2) {
      a.push(this.x+p[i]*this.sx)
      b.push(this.y+p[i+1]*this.sy)
    }
    const end=Math.min(height,Math.ceil(Math.max(...b)))
    for(let y=Math.max(0,Math.floor(Math.min(...b)));y<end;y++) {
      const cuts=[]
      for(let i=0,j=a.length-1;i<a.length;j=i++) {
        if((b[i]>y)!==(b[j]>y)) cuts.push(a[i]+(a[j]-a[i])*(y-b[i])/(b[j]-b[i]))
      }
      cuts.sort((a,b)=>a-b)
      for(let i=0;i<cuts.length;i+=2) for(let x=Math.max(0,Math.round(cuts[i]));x<Math.min(width,Math.round(cuts[i+1]));x++) {
        const k=((height-1-y)*width+x)*4
        this.bits[k]=ink>>16
        this.bits[k+1]=ink>>8
        this.bits[k+2]=ink
        this.bits[k+3]=255
      }
    }
  }
  disc(ink:number,x:number,y:number,w:number,h=w){
    const p=[]
    for(let i=0;i<40;i++) p.push(x+w*Math.cos(i*tau/40),y+h*Math.sin(i*tau/40))
    this.shape(ink,...p)
  }
  box(ink:number,x:number,y:number,w:number,h:number) {
    this.shape(ink,x,y,x+w,y,x+w,y+h,x,y+h)
  }
  line(ink:number,w:number,...p:number[]) {
    for(let i=2;i<p.length;i+=2) {
      const [a,b,x,y]=p.slice(i-2,i+2)
      const d=w*.5/Math.hypot(x-a,y-b),u=d*(y-b),v=d*(a-x)
      this.shape(ink,a-u,b-v,a+u,b+v,x+u,y+v,x-u,y-v)
      if(i>2) this.disc(ink,a,b,w*.52)
    }
  }
  edge(ink:number,...p:number[]) {
    this.shape(ink,...p)
    this.line(black,2,...p,p[0],p[1])
  }
}

function man(b:Brush,x:number,y:number,s:number,sign:number,bow=false) {
  b.place(x,y,s,sign)
  const limb=(...p:number[])=>{
    b.line(black,10,...p)
    b.line(bone,5,...p)
  }
  limb(-4,-44,-23,-24,-29,-4)
  limb(3,-44,18,-24,13,-4)
  for(const i of [-29,13]) b.shape(black,i-5,-8,i+5,-7,i+10,0,i-7,0)
  const a=bow?22:1
  limb(a,-69,a-17,-61,a-31,-81)
  limb(a,-69,a+24,-57,a+37,bow?-78:-92)
  b.edge(gold,-12,-38,a-9,-73,a+12,-72,8,-46,17,-36)
  b.line(black,3,-7,-48,-20,-39,-25,-43)
  for(let i=0;i<4;i++) b.line(red,2,a-7-i*a*.2,-67+i*5,a+7-i*a*.2,-65+i*5)
  b.disc(black,a,-83,12,13)
  b.disc(bone,a,-82,9,10)
  b.shape(black,a-7,-89,a-18,-104,a-15,-113,a-10,-100,a,-94,a+12,-100,a+15,-109,a+15,-96,a+6,-89)
  b.disc(black,a+4,-85,2.5)
  b.line(black,3,a-6,-81,a+10,-79)
}

function spider(b:Brush) {
  b.place(245,126)
  for(const s of [-1,1]) for(let i=0;i<4;i++) {
    const p=[s*8,12,s*(34+i*14),-29+i*18,s*(69+i*13),-55+i*21,s*(105+i*5),-7+i*31]
    b.line(black,11,...p)
    b.line(plum,7,...p)
    b.line(bone,1.6,...p)
  }
  b.disc(black,0,-22,54,60)
  b.disc(plum,0,-22,49,56)
  for(let i=-3;i<=3;i++) {
    b.line(gold,2,i*6,-71,i*11,-47,i*9,-18)
    b.disc(black,i*11,-42,4)
  }
  b.disc(black,0,18,38,32)
  for(let i=0;i<8;i++) b.disc(i%3?gold:bone,(i%4-1.5)*12,8+12*Math.floor(i/4),4.5)
  for(const s of [-1,1]) b.edge(bone,6*s,32,24*s,31,28*s,49,8*s,70,15*s,45)
  for(const s of [-1,1]) {
    man(b,250+s*161,208,1.03,-s)
    b.place()
    b.line(black,6,250+s*186,172,250+s*56,96)
    b.line(bone,2,250+s*186,172,250+s*56,96)
    b.shape(gold,250+s*43,87,250+s*71,94,250+s*60,109)
    man(b,250+s*219,197,.76,-s)
  }
}

function galley(b:Brush) {
  b.place()
  b.disc(bone,319,89,48)
  b.disc(red,303,79,42)
  b.edge(black,76,112,47,79,71,65,69,80,115,113,355,128,414,107,434,66,442,63,446,84,425,129,370,165,174,165,103,149)
  b.line(bone,3,91,111,119,121,352,137,413,118,431,96)
  for(const x of [146,250,352]) {
    const h=x===250?33:58
    b.line(black,6,x,143,x,h)
    b.line(gold,2,x+1,134,x+1,h)
    b.edge(black,x-43,h+8,x+47,h+2,x+33,h+33,x+44,121,x-41,111,x-50,h+25)
    for(let k=0;k<4;k++) b.line(blue,3,x-31+15*k,h+10,x-35+15*k,h+28,x-26+15*k,109)
    b.line(bone,2,x-43,h+8,x+46,h+2)
    b.shape(rust,x,h,x+65,h-6,x+47,h+1)
  }
  for(let i=0;i<13;i++) {
    b.disc(rust,134+19*i,133+i*1.1,4.8)
    b.line(gold,3,133+19*i,141+i,92+19*i,185)
  }
  for(let i=0;i<3;i++) for(let x=-30;x<510;x+=54) {
    b.place(x+i*9,175+i*15)
    b.shape(blue,0,6,18,4,41,-9,34,3,54,9,54,17,0,17)
    b.line(bone,2,0,6,18,4,41,-9,34,3,54,7)
  }
}
function homage(b:Brush) {
  for(const s of [-1,1]) {
    for(let i=0;i<3;i++) man(b,250+s*(119+i*55),205-i*13,.87-i*.09,-s,true)
  }
  b.place(250,117)
  b.edge(black,-110,93,-82,51,86,51,110,93)
  b.disc(black,0,4,78,64)
  b.disc(bone,0,4,74,61)
  for(const s of [-1,1]) {
    b.disc(black,s*54,29,37,26)
    b.disc(gold,s*54,29,34,23)
    b.line(black,17,s*43,-21,s*68,18,s*30,39,s*39,59)
    b.line(bone,12,s*43,-21,s*68,18,s*30,39,s*39,59)
    for(let k=0;k<4;k++) b.line(black,2,s*(34+k*4),56,s*(38+k*5),68)
  }
  b.disc(black,0,-28,45,40)
  b.disc(bone,0,-28,41,36)
  for(let i=-4;i<=4;i++){
    const a=i*8
    const p=[a,-41,a*1.8,-28,a*1.3,8+8*Math.cos(i*2),a*.84+8,24+8*Math.sin(i)]
    b.line(black,8,...p)
    b.line(rust,4,...p)
  }
}
function lion(b:Brush,s:number) {
  b.place(250+s*31,194,1,-s)
  b.edge(gold,-8,0,-16,-51,-94,-46,-113,-29,-107,-7,-126,-4,-127,3,-64,3,-60,-8,-75,-14,-50,-24,-48,0)
  b.edge(blue,-44,-36,-104,-62,-145,-125,-93,-112,-55,-79,-18,-63)
  for(let i=0;i<6;i++) b.line(bone,3,-43,-48-i*3,-90-i*4,-74-i*5,-107-i*6,-89-i*6)
  b.line(black,6,-104,-27,-144,-22,-153,-39,-143,-52,-131,-41)
  b.disc(black,-28,-51,33)
  b.disc(gold,-28,-51,29)
  for(let i=0;i<18;i++) {
    const a=i*tau/18
    b.line(black,2,-28+17*Math.cos(a),-51+17*Math.sin(a),-28+28*Math.cos(a+.18),-51+28*Math.sin(a+.18))
  }
  b.edge(bone,-35,-67,-13,-71,0,-64,4,-55,15,-48,12,-41,1,-40,6,-32,-17,-32,-35,-48)
  b.disc(black,-9,-57,3)
  b.line(black,3,-12,-46,4,-40)
  for(let i=0;i<2;i++){
    const x=-25*i
    b.edge(gold,x-18,-31,x-7,-32,x,-7,x+8,-4,x+8,2,x-21,2)
  }
}
function town(b:Brush) {
  b.place()
  for(let i=0;i<13;i++){
    const x=10+i*39,h=54+Math.abs(i-6)*6+12*Math.sin(i*17)
    b.box(black,x,h,36,125)
    b.edge(blue,x-2,h,x+17,h-21,x+38,h)
    for(let k=0;k<4;k++){
      b.box(bone,x+3+k*8,h+5,4,78)
      b.box(gold,x+1+k*8,h+4,8,5)
    }
    b.box(gold,x,h,36,2)
  }
}
function entering(b:Brush) {
  b.place()
  b.edge(blue,35,81,89,44,378,44,470,85)
  for(let i=0;i<6;i++) {
    const y=83+i*19
    b.box(black,46,y,405,19)
    for(let k=0;k<9;k++) b.box(gold,46+k*48-(i%2)*17,y,45,17)
  }
  b.disc(black,250,128,53)
  b.box(black,197,128,106,78)
  for(const s of [-1,1]) for(let i=0;i<3;i++) {
    const x=250+s*(117+i*53)
    b.edge(blue,x-22,192,x-15,76-i*25,x+11,62-i*12,x+20,191)
    b.line(bone,3,x-14,186,x-11,81-i*23,x+8,69-i*12)
  }
  b.edge(bone,215,191,237,131,232,115,243,100,256,99,269,114,264,137,286,188,261,196,246,189,233,197)
  b.shape(black,220,188,240,131,236,116,247,102,260,107,265,121,257,135,279,185,256,191,240,187)
  b.line(gold,2,238,124,251,131,263,124)
  for(let i=0;i<4;i++) b.line(blue,2,241+5*i,137,228+14*i,180)
  b.line(gold,5,265,141,286,151)
  b.disc(rust,289,148,9)
  b.disc(bone,289,147,5)
  b.box(gold,281,154,17,5)
  b.line(black,7,244,187,240,204)
  b.line(black,8,260,186,264,209)
}

function procession(b:Brush,panel:number){
  if(panel===6 || panel===9){
    const bound=panel===9
    for(let i=0;i<7;i++){
      const x=42+i*69,y=200-7*(i%2)
      man(b,x,y,1.18,(bound?-1:1),bound)
      b.place()
      if(bound) b.line(black,5,x-70,y-77,x-33,y-70,x-15,y-77)
      else {
        b.line(black,7,x+11,185,x+39,67)
        b.line(bone,2,x+11,185,x+39,67)
        b.edge(gold,x+29,74,x+43,46,x+44,76)
      }
    }
  }
  if(panel===7){
    for(let i=0;i<5;i++){
      const x=i*125,y=i%2?161:77
      for(let j=0;j<10;j++){
        const p=(r:number,a:number)=>[x+r*Math.sin(a*tau/10),y+r*Math.cos(a*tau/10)]
        b.line(black,4,...p(0,j),...p(98,j))
        for(const r of [31,48,65,82]) b.line(gold,2,...p(r,j),...p(r-6,j+.5),...p(r,j+1))
      }
      b.disc(black,x,y,24,21)
      b.disc(plum,x,y,19,17)
      for(const s of [-1,1]) b.disc(bone,x+8*s,y,4)
    }
  }
  if(panel===8){
    b.disc(bone,249,109,66)
    b.disc(red,228,91,52)
    b.box(blue,0,149,width,65)
    for(let j=0;j<3;j++) for(let i=-1;i<10;i++){
      b.place(i*56+j*11,171+j*15)
      b.edge(gold,0,5,28,-6,44,-16,38,-4,57,4,29,0,11,8)
    }
  }
  if(panel===10){
    town(b)
    b.box(blue,0,151,width,60)
    for(let i=0;i<14;i++){
      const x=i*39
      b.line(gold,3,x,168,x+19,157,x+32,170,x+45,165)
      b.line(bone,2,x,191,x+27,179,x+42,192)
    }
  }
}

export function annals(ctx:BakeContext) {
  for(let panel=0;panel<pages;panel++){
    const b=new Brush()
    b.box(red,0,0,width,height)
    for(let i=0;i<23;i++) {
      const x=i*24-8
      b.shape(0x74222a,x-30,162,x+13,45+32*Math.sin(i*2),x+60,162)
      b.line(rust,2,x,160,x+13,60+32*Math.sin(i*2))
    }
    b.box(0x531e21,0,182,width,30)
    if(panel===0){
      town(b)
      b.box(red,0,121,width,76)
      for(const s of [-1,1]) for(let i=0;i<3;i++) man(b,250+s*(78+i*73),204,.98,-s)
      b.place(250,194)
      b.edge(gold,-17,0,-44,-69,-22,-44,-9,-128,11,-60,31,-88,21,-29,37,-38,15,0)
      b.shape(bone,-10,0,-16,-40,-6,-26,-7,-69,11,-26,5,0)
    }
    if(panel===1) spider(b)
    if(panel===2) galley(b)
    if(panel===3) homage(b)
    if(panel===4){
      town(b)
      b.box(blue,0,151,width,60)
      b.shape(black,191,207,250,119,309,207)
      for(let i=0;i<9;i++) b.box(gold,250-i*6,131+i*9,12*i,3)
      lion(b,1); lion(b,-1)
    }
    if(panel===5) entering(b)
    if(panel>=6) procession(b,panel)
    b.place()
    for(const y of [0,211]){
      b.box(black,0,y,width,37)
      b.box(gold,0,y+3,width,3)
      b.box(rust,0,y+9,width,19)
      b.box(gold,0,y+31,width,3)
      for(let i=0;i<20;i++){
        const x=i*25
        b.line(bone,3,x,y+18,x+12,y+9,x+25,y+18,x+12,y+27,x,y+18)
        b.disc(black,x+12,y+18,4)
      }
    }
    ctx.texture('annals-'+panel,width,height,b.bits)
  }
}
