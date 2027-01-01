import { random } from '../core/random.ts'
import type { ChartData, Point, Sheet } from './world.ts'

type Pen = OffscreenCanvasRenderingContext2D
export const width = 2600, height = 1870
const black = '#242928', paper = '#ede3bf', blue = '#22606c'
export const x = (u: number) => 260 + u*width
export const y = (v: number) => 187 + v*height

function rule(c: Pen, colour: string, weight: number, ...p: number[]) {
  c.beginPath()
  for (let i=0; i<p.length; i+=2) c.lineTo(p[i],p[i+1])
  c.strokeStyle = colour
  c.lineWidth = weight
  c.stroke()
}

function canvas(w: number, h: number) {
  return new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true})!
}

export function ragPaper() {
  const c=canvas(520,520), r=random('rag')
  const pixels=c.createImageData(520,520)
  for (let i=0; i<pixels.data.length; i+=4) {
    const n=11*(r()+r()-1)
    pixels.data.set([236+n,225+n,193+n,255],i)
  }
  c.putImageData(pixels,0,0)
  for (let i=0; i<9000; i++) {
    const a=r()*520,b=r()*520
    rule(c,r()<.3?'#56391d16':'#ffffe54c',.2+r()*.7,a,b,a+r()*6,b+r()*3-1.5)
  }
  return c.canvas.transferToImageBitmap()
}

function waves(dark: boolean,scale:number) {
  const c=canvas(360*scale,180*scale), r=random('soundings')
  c.scale(scale,scale)
  c.fillStyle=dark?'#414842':'#91c5c4'
  c.fillRect(0,0,360,180)
  for (let i=0; i<15; i++) for (let j=0; j<9; j++) {
    const a=j*40+(i%2)*19, b=i*12+3*r(), h=5+6*r(), n=1+Math.floor(r()*3)
    for (const dx of [a,a-360]) for (const dy of [b,b+180]) {
      for (let k=0; k<n; k++) {
        const v=dy+3*k
        c.beginPath()
        c.moveTo(dx+r()*4,v)
        c.quadraticCurveTo(dx+13,v,dx+23+k*2,v-h+2*k)
        c.quadraticCurveTo(dx+22,v+1,dx+42-r()*6,v+1)
        c.strokeStyle=dark?'#d6e69c70':k===0?'#1f5259ab':'#fcf5cdba'
        c.lineWidth=.45+r()*.96
        c.stroke()
      }
    }
  }
  return c.canvas
}

function peak(c: Pen, a: number,b: number,h: number, dark: boolean,r: ()=>number) {
  c.save()
  c.translate(a,b)
  c.transform(h/32,0,(r()-.5)*.52,h/40,0,0)
  c.beginPath()
  c.moveTo(-37,1)
  for (let i=-10;i<=10;i++) c.lineTo(i*3.5, -40+4*Math.abs(i)+r()*8)
  c.lineTo(39,2)
  c.fillStyle=dark?black:paper
  c.fill()
  c.lineWidth=1.7
  c.strokeStyle=black
  c.stroke()
  for(let i=0;i<18;i++) {
    const v=-37+1.95*i
    rule(c,dark?'#eae0bb':'#523e31',.3+r()*.4,-i*.3,v,-9-i*.72,v+13,-18-i*.8,v+20+r()*7)
    rule(c,dark?'#9ba45e':'#2e5563',.4+r()*1.4,-1,v,6+.84*i,v+11,13+i,v+23)
  }
  c.restore()
}

export function draw(sheet:Sheet,data:ChartData,scale:number,left:number,top:number,w:number,h:number) {
  const c=canvas(w,h)
  c.setTransform(scale,0,0,scale,-left,-top)
  const r=random(sheet)
  const outside=(a:number,b:number)=>a*scale<left-75*scale||a*scale>left+w+75*scale||
    b*scale<top-75*scale||b*scale>top+h+75*scale
  const dark=sheet!=='surface' && sheet!=='clouds' && sheet!=='sunset'
  const path=(line:Point[],closed:boolean) => {
    const p=new Path2D()
    p.moveTo(x(line[0][0]),y(line[0][1]))
    function cut(a:number,b:number,u:number,v:number) {
      const d=Math.hypot(a-u,b-v)
      if(d<4) {p.lineTo(u,v); return}
      const m=(a+u)/2+(r()-.5)*Math.min(28,d*.45)
      const n=(b+v)/2+(r()-.5)*Math.min(28,d*.45)
      cut(a,b,m,n)
      cut(m,n,u,v)
    }
    for(let i=1;i<line.length+Number(closed);i++) {
      const [a,b]=line[i-1], [u,v]=line[i%line.length]
      cut(x(a),y(b),x(u),y(v))
    }
    return p
  }
  const land=data.land.map(line=>path(line,true))
  const detail=Math.ceil(scale)
  const sea=c.createPattern(waves(dark,detail),'repeat')!
  sea.setTransform(new DOMMatrix().scale(1/detail))
  c.fillStyle=sea
  c.fillRect(left/scale,top/scale,w/scale,h/scale)
  const tile=canvas(320*detail,280*detail)
  tile.scale(detail,detail)
  tile.fillStyle=dark?'#30332c':'#f9efcd'
  tile.fillRect(0,0,320,280)
  const grain=random('grain')
  for(let i=0;i<230;i++) {
    const a=grain()*320,b=grain()*280
    rule(tile,dark?'#cfd5a67c':'#9c702644',1.5,a,b,a+grain()*11,b-grain()*5)
  }
  const hatch=c.createPattern(tile.canvas,'repeat')!
  hatch.setTransform(new DOMMatrix().scale(1/detail))
  const outline=new Path2D()
  c.lineJoin='round'
  for (const p of land) {
    outline.addPath(p)
    for(let i=5;i>=0;i--) {
      c.lineWidth=i*4+2
      c.strokeStyle=i%2?paper:i===0?black:'#45868a'
      c.stroke(p)
    }
    c.fillStyle=hatch
    c.fill(p)
    c.lineWidth=3
    c.strokeStyle=black
    c.stroke(p)
  }
  if (dark&&land.length) {
    c.save()
    c.clip(outline)
    for(let row=0;row<290;row++) {
      const level=row*7
      c.beginPath()
      for(let a=210;a<2850;a+=6) {
        const u=a+.6*level
        const b=level+36*Math.sin(.016*u)+19*Math.sin(.038*a+.022*level)+6*Math.sin(.07*a)+r()*2
        c.lineTo(a,150+b)
      }
      c.strokeStyle=row%4?'#b9cb774d':'#b9cb77a6'
      c.lineWidth=1+r()*2
      c.stroke()
    }
    c.restore()
  }
  for(let i=0;i<3100;i++) {
    const a=230+r()*width,b=142+r()*height
    const colour=dark||b<y(.35)?'#9eaf4b18':r()<.5?'#dd873215':'#f1ca491a'
    const weight=1+r()*14,m=a+r()*58,n=b-r()*11
    if(!outside(a,b)) rule(c,colour,weight,a,b,m,n)
  }
  for(const line of data.rivers) {
    const p=path(line,false)
    c.lineWidth=5
    c.strokeStyle=dark?'#b9cb77':blue
    c.stroke(p)
    c.lineWidth=2
    c.strokeStyle=paper
    c.stroke(p)
  }
  const peaks=new Map<number,OffscreenCanvas>()
  for(const line of data.ridges) {
    const group: Point[]=[]
    for(let i=1;i<line.length;i++) {
      const [a,b]=line[i-1], [u,v]=line[i]
      const n=Math.hypot(width*(u-a),height*(v-b))/14
      for(let j=0;j<n;j++) group.push([x(a+j*(u-a)/n)+r()*19,y(b+j*(v-b)/n)+r()*54-27])
    }
    for(const [a,b] of group.sort((p,q)=>p[1]-q[1])) {
      const size=9+r()*36,variant=Math.floor(r()*12)+(dark||b<y(.34)?12:0)
      if(outside(a,b)) continue
      let image=peaks.get(variant)
      if(!image) {
        const tile=canvas(144*detail,84*detail)
        tile.scale(detail,detail)
        peak(tile,72,55,45,variant>=12,random('crag'+variant))
        image=tile.canvas
        peaks.set(variant,image)
      }
      const k=size/45
      c.drawImage(image,a-72*k,b-55*k,144*k,84*k)
    }
  }
  for(const [u,v] of data.woods) for(let i=0;i<58;i++) {
    const a=x(u)+(r()+r()-1)*78,b=y(v)+i*.96-26
    if(outside(a,b)) continue
    rule(c,black,2,a,b,a,b-18)
    for(let j=0;j<4;j++) rule(c,j%2?'#49704c':black,1.4,a-3-j,b-12+j*3,a,b-20+j*3,a+3+j,b-13+j*3)
  }
  if(data.rim&&top<y(.3)*scale) heavens(c,data.rim,r,left/scale,top/scale,w/scale)
  const bitmap=c.canvas.transferToImageBitmap()
  return bitmap
}

function heavens(c:Pen,rim:Point[],r:()=>number,left:number,top:number,w:number) {
  const edge=new Path2D()
  edge.moveTo(left-1,top-1)
  edge.lineTo(left-1,y(rim[0][1]))
  const teeth:Point[]=[]
  for(let i=1;i<rim.length;i++) {
    const [u,v]=rim[i-1],[a,b]=rim[i]
    const n=Math.ceil(width*(a-u)/9)
    for(let j=0;j<n;j++) {
      const px=x(u+(a-u)*j/n),py=y(v+(b-v)*j/n)-r()*19
      edge.lineTo(px,py)
      teeth.push([px,py])
    }
  }
  edge.lineTo(left+w+1,y(rim.at(-1)![1]))
  edge.lineTo(left+w+1,top-1)
  c.fillStyle='#10171d'
  c.fill(edge)
  c.save()
  c.clip(edge)
  for(let i=0;i<3600;i++) {
    const a=r()*3300,b=r()*970-280,s=i%22?.5+r():2.3+r()*3
    rule(c,paper,1.2,a-s,b,a+s,b)
    rule(c,paper,1.2,a,b-1.5*s,a,b+1.5*s)
    if(s>3) {
      rule(c,'#eebf69',.8,a-s*.6,b-s*.6,a+s*.6,b+s*.6)
      rule(c,'#eebf69',.8,a+s*.6,b-s*.6,a-s*.6,b+s*.6)
    }
  }
  function planet(a:number,b:number,size:number,colour:string) {
    c.save()
    c.translate(x(a),y(b))
    c.rotate(-.28)
    for(let i=2;i>=0;i--) {
      c.beginPath()
      c.arc(0,0,size+3*i,0,Math.PI*2)
      c.lineWidth=i===0?1.65:.62
      c.strokeStyle=colour
      c.stroke()
    }
    c.clip()
    c.fillStyle=colour
    c.fill()
    c.strokeStyle='#10171d'
    for(let i=-size;i<size;i+=2.1) {
      const d=Math.sqrt(size*size-i*i)
      c.beginPath()
      c.moveTo(i,-d)
      c.quadraticCurveTo(i*.72,0,i,d)
      c.lineWidth=.38+1.72*((i+size)/(size*2))**1.8
      c.stroke()
    }
    for(let i=0;i<size*.6;i++) {
      const u=(r()-.5)*size*1.7,v=(r()-.5)*size*1.65,crater=1+r()**3*size*.14
      c.beginPath()
      c.ellipse(u,v,crater,crater*.73,0,.16,3.7)
      c.lineWidth=.56+crater*.16
      c.strokeStyle='#1a2427'
      c.stroke()
      c.beginPath()
      c.ellipse(u,v+.6,crater,crater*.69,0,2.8,5.7)
      c.strokeStyle='#fff2c7'
      c.stroke()
    }
    c.restore()
  }
  planet(.551,-.039,62,'#fae4a6')
  planet(.643,.011,14,'#e58a53')
  planet(.495,-.005,19,'#97cabe')
  planet(.36,-.025,35,'#b9cdc0')
  planet(.817,.027,32,'#f4c88e')
  c.restore()
  for(const [a,b] of teeth) {
    peak(c,a,b+21,15+21*r(),true,r)
  }
}
