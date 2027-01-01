import type { Vec3 } from '../../core/frames.ts'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { Paint, pose, tau } from '../hatheg-kla/paint.ts'

const marble=0xd6cbb7, shadow=0x645351, onyx=0x1f222e, bronze=0xb67232, gold=0xf3bb5d
const stone=[0x399264,0xde6144,0x347aca,0xb05283,0xd99333,0xacabc4,0x188e9a,0xffe4ab]

export const temples=[
  [-727,-134,248,29],[-597,-72,258,33],[-581,-166,326,40],[-425,-67,242,33],
  [-394,-169,378,46],[-270,-69,273,35],[-3,-154,336,38],[-115,-63,265,28],
  [-213,-164,450,63],[125,-98,352,41],[201,-56,282,30],[316,-166,324,41],
  [349,-52,301,30],[463,-89,237,30],[596,-162,376,44],[649,-84,279,37],[799,-165,335,39],
]

class City extends Paint {
  override tri(...args:Parameters<Paint['tri']>){
    const i=this.uv.length
    super.tri(...args)
    this.uv.fill(0,i)
  }
  // Encode the number of bays in the horizontal chart. Each kind of opening
  // gets its own interval so a whole district fits in a single draw.
  panel(a:Vec3,b:Vec3,c:Vec3,d:Vec3,rgb:number,kind:number,bays=1,start=Math.floor(a[0]*.74+a[1]*.29+a[2]*.64)){
    const i=this.uv.length,end=start+bays
    this.quad(a,b,c,d,rgb)
    this.uv.splice(i,12,start,kind,end,kind,end,kind+1,end,kind+1,start,kind+1,start,kind)
  }
  band(x:number,z:number,y:number,h:number,r:number,top:number,n:number,col:number,kind=0,bays=1){
    const point=(j:number,v:number):Vec3=>{
      const a=(j-.5)*tau/n,w=v?top:r
      return [x+w*Math.sin(a),y+v*h,z+w*Math.cos(a)]
    }
    for(let j=0;j<n;j++)
      this.panel(point(j,0),point(j+1,0),point(j+1,1),point(j,1),col,kind,bays)
  }
}

function temple(g:City,[x,z,h,r]:number[],i:number) {
  const hue=stone[i===8?7:(i*3+1)%7], n=[8,10,6,8][i%4]
  const base=102, levels=3+(h>260?1:0)+(h>340?1:0)+(h>400?1:0)
  let y=base
  const shaft=(h-base)*.79
  for(let j=0;j<levels;j++){
    const s=j/levels,w=r*(1-.58*s),height=shaft/levels*(1.29-.58*j/(levels-1))
    g.band(x,z,y,height*.8,w,w*.92,n,hue,2,j===0?2:1)
    y+=height*.8
    g.band(x,z,y,height*.052,w*.92,w*1.04,n,shadow)
    g.band(x,z,y+height*.052,height*.086,w*1.04,w*1.04,n,j%2?hue:marble)
    g.band(x,z,y+height*.138,height*.062,w*1.04,w*.76,n,gold)
    y+=height*.2
    if(j<4) for(let k=0;k<n;k++){
      const a=(k+.5)*tau/n,u=x+Math.sin(a)*w*.95,v=z+Math.cos(a)*w*.95
      g.band(u,v,y-height,height,w*.097,w*.078,4,marble)
      g.band(u,v,y,height*.26,w*.086,0,4,gold)
    }
  }
  const crown=h-y
  g.band(x,z,y,crown*.1,r*.41,r*.47,n,bronze)
  g.band(x,z,y+crown*.1,crown*.29,r*.47,r*.27,n,hue,2)
  g.band(x,z,y+crown*.39,crown*.23,r*.32,r*.09,n,gold)
  g.band(x,z,y+crown*.62,crown*.38,r*.105,0,6,gold)
  g.band(x,z,y+crown*.69,crown*.053,r*.17,r*.14,6,gold)
}

function gates(g:City,count:number,spacing:number){
  for(let i=0;i<count;i++){
    const x=(i-(count-1)*.5)*spacing
    const p=new City(),w=spacing
    const high=i===count/2||i===count/2-1
    p.box(0,0,0,w,135,33.75,marble)
    p.box(0,3,16,w,13,6,0x356052)
    p.box(0,53,17,w,6,5,bronze)
    p.box(0,113,17,w,5,6,shadow)
    p.box(0,128,16,w,4,10,gold)
    p.box(-w*.47,0,17,w*.17,141,12,0xb3a999)
    p.box(-w*.47,119,18,w*.24,8,15,marble)
    p.box(-w*.47,137,16,w*.23,8,18,bronze)
    const gate=w*(high?.44:.32), height=high?94:53
    p.panel([-gate,0,24],[gate,0,24],[gate,height,24],[-gate,height,24],bronze,6)
    if(!high) p.panel([-.377*w,60,18],[.389*w,60,18],[.389*w,112,18],[-.377*w,112,18],0xdeb987,4,1,i)
    p.panel([-.39*w,16,19],[.4*w,16,19],[.4*w,52,19],[-.39*w,52,19],marble,2,2)
    g.add(p,pose(x,0,0))
  }
}

function guardians(g:City,x:number,s:number,elephant:boolean){
  const col=elephant?0x968b7d:0xb7a37f
  const h=elephant?18:12
  g.box(x,0,43,18,6,22,marble)
  g.oval(x,h+5,42,8,h*.62,11,col,7,4)
  g.oval(x,h+9,49,7,7.5,8,col,8,5)
  for(const a of [-1,1]){
    g.rod([x+a*4,6,49],[x+a*4,h+6,48],2.6,3.2,col,5)
    if(elephant)g.oval(x+a*7,h+10,47,4,7,2,0xd6aa75)
    else g.oval(x+a*4,h+14,50,3,5,4,gold)
  }
  if(elephant)g.rod([x,h+10,55],[x-4*s,10,58],3,2,col)
  else g.oval(x,h+8,55,4,3,4,bronze)
}

function palace(g:City,rng:()=>number){
  for(let i=-15;i<=15;i++){
    const p=new City(),gate=i%6===0
    const width=i===0?79:62
    const height=gate?112:86+12*rng()
    p.box(0,0,6,width,height,50,marble)
    p.box(0,1,32,width,10,9,0x356052)
    p.box(0,12,32,width,3,10,gold)
    p.box(0,height-9,32,width,5,11,shadow)
    p.box(0,height-4,32,width+1,7,14,marble)
    p.box(0,height+3,32,width+2,3,15,gold)
    if(gate){
      const w=width*.33
      p.panel([-w,1,37],[w,1,37],[w,height-9,37],[-w,height-9,37],bronze,6)
      for(const s of [-1,1]){
        guardians(p,s*(w+8),s,s<0)
        p.box(s*(w+4),0,30,9,height+7,18,marble)
      }
    }else{
      const n=i%3===0?2:1
      p.panel([-27,16,35],[27,16,35],[27,height-10,35],[-27,height-10,35],0xe4c699,4,n,i*3+51)
      p.box(-29,8,32,8,height+1,16,0xbfb5a2)
      p.box(-29,height-13,32,11,6,19,marble)
      p.box(-29,height+6,32,12,8,20,bronze)
    }
    g.add(p,pose(i*62+Math.sign(i)*8.5,0,-52-15*Math.cos(i*1.8)))
  }
}

function garden(g:City){
  const x=-12,z=29,r=105
  g.band(x,z,93,25,r,r,24,0x48705b,2,3)
  g.band(x,z,118,7,r*1.03,r*1.03,32,gold)
  const point=(i:number,j:number):Vec3=>{
    const a=tau*i/28,b=Math.PI*j/24
    return [x+r*Math.cos(b)*Math.sin(a),125+73*Math.sin(b),z+r*Math.cos(b)*Math.cos(a)]
  }
  for(let i=0;i<28;i++) for(let j=0;j<12;j++){
    const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1)
    g.panel(a,b,c,d,0x9fbf8e,8)
    g.rod(a,d,1.36,1.36,bronze,4)
    if(j%4===0) g.rod(a,b,1.4,1.4,bronze,4)
  }
  g.band(x,z,197,12,12,3,12,gold)
}

export function feast(ctx:BakeContext){
  const g=new City(),rng=random('the oil of Dothur')

  g.box(0,0,-462,1880,28,630,onyx)
  for(let i=0;i<50;i++) {
    g.box(37*i-906,28,-462,6,1,630,0x333444)
    g.box(0,28,-146-13*i,1880,1.3,4,0x292631)
  }
  const landward=new City()
  gates(landward,50,38)
  g.add(landward,pose(0,0,-145))
  const flank=new City()
  gates(flank,25,26)
  for(const side of [-1,1]) g.add(flank,pose(side*950,0,-455,side*tau/4))
  for(let j=0;j<3;j++) for(let i=-18;i<=18;i++) {
    const x=i*51+j*11,z=-198-115*j-rng()*29,y=117+rng()*45
    const col=stone[Math.floor(7*rng())]
    g.box(x,28,z,43,y-28,39,col)
    g.panel([x-20,y-35,z+20],[x+20,y-35,z+20],[x+20,y,z+20],[x-20,y,z+20],col,2,3)
    g.band(x,z,y,6,26,24,8,marble)
    g.band(x,z,y+6,10,21,17,8,col)
    g.band(x,z,y+16,9,17,3,8,bronze)
  }
  palace(g,rng)
  temples.forEach((p,i)=>temple(g,p,i))
  garden(g)
  g.authored(ctx,'feast',16)
}
