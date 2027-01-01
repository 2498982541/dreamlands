import { Matrix4, Vector3 } from 'three'
import { random } from '../../core/random.ts'
import type { Bake } from '../../core/site.ts'
import { phosphor, tau, v, Wood, type Lamp } from '../../flora/limb.ts'
import { bore, hollowOak, steps, tendrils, treadway } from '../../routes/threshold/passage.ts'
import { door, flight, gate, rim, stair } from '../../routes/threshold/way.ts'

export const inputs=['src/flora/{limb,oaks,fungi}.ts','src/routes/threshold/*.ts']
const { sin,cos,min,max,abs,PI }=Math
// The paving lies in its own plan, not in rings.
function planed(w: Wood,from: number) {
  for (let i=from;i<w.tone.length/2;i++) { w.chart[2*i]=w.xyz[3*i]; w.chart[2*i+1]=-w.xyz[3*i+2] }
}

// Ribs, not masonry: grown or carved, nobody has said which.
function leaves() {
  const w=new Wood(), swing=.2
  for (const s of [-1,1]) {
    // Each leaf turns on its outer edge, away from whoever comes down.
    const hinge=v(s*12.2,0,door), turn=(x: number,y: number,z: number)=> {
      const a=-s*swing, dx=x-hinge.x, dz=z
      return v(hinge.x+dx*cos(a)-dz*sin(a),y,hinge.z+s*(dx*sin(a))*s+dz*cos(a))
    }
    const lip=(y: number)=>s*(1.95+.16*sin(y*.09)+2.8*max(0,(y-24)/12)**2)
    const edge: Vector3[]=[]
    for (let i=0;i<=9;i++) edge.push(turn(lip(i*4.1),i*4.1-.8,0))
    w.limb(edge,{radius:t=>.62-.2*t,sides:20,rings:90,strands:5,depth:.2,twist:.05,tone:.95,knots:.03})
    // The panel behind the ribs is fluted like the inside of a shell.
    for (const face of [0,1]) w.sheet(84,20,(u,t)=> {
      const y=t*33-.4, wide=(1-u)*(10*Math.sqrt(max(.02,1-(y/36)**2)))
      return turn(lip(y)+s*wide,y,.28+.24*abs(sin(u*62))+.5*u*(1-u)+face*.14)
    },(u)=>({tone:.5+.45*abs(sin(u*62)),curve:abs(sin(u*62))-.5,flow:v(0,1,0)}),[11,33],(s<0)!==(face>0),true)
    for (let k=0;k<7;k++) {
      const y=2.2+k*3.9, out=11.6*Math.sqrt(max(.05,1-((y*.8)/36)**2))
      const path=[turn(lip(y+3.4),y+3.4,-.1),turn(s*(1.8+out*.25),y+4.4+k*.12,-.55),turn(s*(1+out*.62),y+3.1,-.95),turn(s*(1+out*.86),y-.4,-.8),turn(s*(1+out),max(-.6,y-6.4),-.35)]
      w.limb(path,{radius:t=>.3+.34*sin(PI*min(1,t*.9+.12)),sides:16,rings:46,strands:4,depth:.22,twist:.1,phase:k,tone:.8})
    }
  }
  return w
}

function frame() {
  const w=new Wood()
  for (const s of [-1,1]) {
    for (let k=0;k<5;k++) {
      const x=12.6+k*3.6, h=39-k*6.2, z=door-.8-k*1.1
      w.limb([v(s*(x+3.2+k),-1.6,z-1.6),v(s*(x+1.1),h*.2,z-.5),v(s*x,h*.45,z),v(s*(x*.78),h*.76,z+.5),v(s*(x*.36),h*.97,z+.9),v(s*.4,h*1.06,z+1)],
        {radius:t=>(1.5-k*.17)*(1.25-.75*t),sides:26,rings:74,strands:7,depth:.2,twist:.045*s,phase:k*2,tone:.85,knots:.05})
      // Struts leave oval openings between one rib and the next.
      if (k<4) for (let i=0;i<4;i++) {
        const t=.14+i*.2, a=v(s*(x+1.6-(x*.5)*t*t),h*t,z), b=v(s*(x+4.4-(x*.42)*t*t),h*(t-.09),z-1.1)
        w.limb([a,a.clone().lerp(b,.4).add(v(0,.9,-.5)),a.clone().lerp(b,.72).add(v(0,.4,-.6)),b],{radius:u=>.36+.5*abs(u-.5)**1.4*2,sides:12,rings:20,strands:4,depth:.18,twist:.3,phase:i+k,tone:.7})
      }
    }
  }
  return w
}

export const bake: Bake=async ctx=> {
  const home=new Matrix4().makeTranslation(-gate[0],-gate[1],-gate[2])
  const g=v(...gate)
  const lamps: Lamp[]=[]
  // The gap itself is a tall window on the light below. It falls in a wedge on the landing.
  for (let i=0;i<7;i++) lamps.push({at:v(0,1.2+i*4,door+1.6).add(v(0,gate[1],0)),ink:[.42,.92,.66],power:i<3 ? 15 : 9,reach:30,size:3})
  const from=stair.along(rim-6).p
  lamps.push({at:from.clone().add(v(-1,5,0)),ink:phosphor,power:46,reach:62,size:9})
  const still=(name: string,w: Wood,lights: Lamp[],pivot=g)=>ctx.mesh({name,position:pivot.clone().sub(g).toArray(),ink:0,tone:1,
    geometry:w.shade(lights).geometry(pivot)})

  const doors=leaves()
  doors.graft(frame(),new Matrix4())
  for (let i=1;i<doors.xyz.length;i+=3) doors.xyz[i]+=gate[1]
  still('gate',doors,lamps)

  const terrace=new Wood()
  const slab=(u: number,t: number)=> {
    const q=u*tau, r=t*17.3*(1+.012*sin(q*9)+.02*sin(q*4)), p=v(cos(q)*r,gate[1]-.02+.012*t*sin(q*23+t*30),300+sin(q)*r)
    return p
  }
  terrace.sheet(120,40,slab,()=>({tone:.85,ink:1,flow:v(1,0,0)}),[tau*9,17])
  planed(terrace,0)
  terrace.sheet(120,4,(u,t)=>slab(u,1).add(v(0,-3.2*t-(t ? 1.4*abs(sin(u*31))+.8*sin(u*9) : 0),0)).lerp(v(0,gate[1]-6,300),t*.18),()=>({tone:.7,curve:.1}),[108,4])
  // The threshold is carried through the gate to the head of the last stair.
  terrace.sheet(24,8,(u,t)=>v((u*2-1)*3.7,gate[1]-.01+.01*sin(u*30+t*9),316+t*2.3),()=>({tone:.7}),[7.4,2.3],true)
  terrace.shade(lamps.slice(0,3).map(l=>({...l,power:130,reach:26})))
  // What the leaves leave of it: a wedge that widens towards whoever stands before them.
  for (let i=0;i<terrace.colour.length;i++) {
    const k=i-i%3, z=door-terrace.xyz[k+2], off=abs(terrace.xyz[k])-(1.3+max(0,z)*.3), e=terrace.colour[i]
    terrace.colour[i]=e*(z<0 ? .5 : .06+.94*(1-min(1,max(0,off/(1.1+z*.09)))))
  }
  ctx.mesh({name:'terrace',position:[0,0,0],ink:0,tone:1,geometry:terrace.geometry(g)})
  // The air in the gap. It thins out as one walks into it.
  const air=new Wood()
  for (const face of [0,1]) air.sheet(8,30,(u,t)=>v((u*2-1)*(1.9+3*max(0,t-.72)),gate[1]+t*36,door+2.6+face*.02),(u,t)=>({tone:1-abs(u*2-1)**2,glow:(1-t)**.8}),[3.8,36],face>0,true)
  still('lightfall',air,[])

  const down=steps(stair,0,stair.length,random('last flight'),false)
  const tree=hollowOak(rim-3,stair.length+1.2,true), roots=tendrils()
  still('last-steps',down,[...lamps,...tree.lamps],stair.along(40).p)
  tree.inner.graft(tree.glow,new Matrix4())
  still('hollow-inside',tree.inner,[...tree.lamps,...lamps.slice(-1)],stair.along(rim).p)
  still('hollow-oak',tree.shell,[...tree.lamps,...lamps.slice(-1)],stair.along(rim).p)
  still('roots',roots,[...tree.lamps,...lamps.slice(-1)],stair.along(rim-15).p)
  // The flight to the cavern belongs to the gate, whose light runs out along it.
  still('steps',steps(flight,0,flight.length,random('seven hundred')),[...lamps,{at:v(0,9,14),ink:[1,.42,.1],power:60,reach:80,size:9}],flight.along(150).p)

  // From below, the cavern is a gate in the face of a mountain, and firelight stands in it.
  const face=new Wood()
  const portal=(u:number)=>{ const a=u*tau, s=sin(a); return [5.3*cos(a),s>0?.2+8.5*s**.85:.2+1.6*s] as const }
  const cliff=(u:number,t:number)=>{
    const [x,y]=portal(u), l=Math.hypot(x,y-2), k=t<.08?0:((t-.08)/.92)**1.7*175
    const a=u*tau, wide=k*(1+.16*sin(a*5+1)+.09*sin(a*11)), px=x+x/l*wide, py=y+(y-2)/l*wide*(y>2?1.05:.95)
    // The throat, then a swollen lip, then buttresses that stand farther out the lower they reach.
    if(t<.08) return v(px,py,24.6+t/.08*6.2)
    // A second, greater arch of rock stands before the first and takes the firelight on its inner side.
    const lip=2.6*Math.exp(-(((k-2.4)/2.2)**2))+10*Math.exp(-(((k-19-2*sin(a*9))/4.6)**2))*min(1,max(0,(py+7)/12)), grow=min(1,k/7)
    const split=abs(sin(px*.115+1.7*sin(py*.043)+.5*sin(py*.13+px*.05))), fine=abs(sin(px*.41+py*.09+2*sin(py*.11)))
    const bed=sin(py*.33+.05*px)*.5+sin(py*.87+px*.1)*.25
    return v(px,py,30.8+lip+grow*(9*split**.6-4.5+2.2*fine**.7+1.1*bed)+max(0,-py)*.30-max(0,py)*.10+.0016*px*px*grow)
  }
  const seam=.13
  const strike=(p:Vector3)=>{
    // Far from the gate the mountain is only a thicker darkness.
    const dark=min(1,max(0,(Math.hypot(p.x*.8,p.y+6)-26)/62))
    return {tone:.8*(1-dark),curve:(.7*abs(sin(p.x*.115+1.7*sin(p.y*.043)+.5*sin(p.y*.13+p.x*.05)))**.6-.35)*(1-dark)-dark,flow:v(0,1,0)}
  }
  face.sheet(120,10,(u,t)=>cliff(u,t*seam),(_u,_t,p)=>strike(p),[30,9],true)
  const first=face.xyz.length/3
  face.sheet(220,72,(u,t)=>cliff(u,seam+(1-seam)*t),(_u,_t,p)=>strike(p),[1,1],true)
  // Beds run level across the whole front, so it takes its chart from there and not from the rays.
  for(let k=first;k<face.xyz.length/3;k++) { face.chart[2*k]=face.xyz[3*k+1]; face.chart[2*k+1]=face.xyz[3*k] }
  const fire=[1,.40,.09] as const
  // Packed at a quarter of its size, since the front is wider than one piece may be.
  const half=face.shade([{at:v(0,5,27),ink:fire,power:46,reach:34,size:5},{at:v(0,8,41),ink:fire,power:210,reach:62,size:60}]).geometry(v(0,0,30)).scale(.25,.25,.25)
  const rows=half.attributes.strokeUv.array
  for(let i=0;i<rows.length;i++) rows[i]/=4
  ctx.mesh({name:'rock',position:[0,0,0],ink:0,tone:1,geometry:half},{repeated:true})
  ctx.place('rock',[new Matrix4().makeScale(4,4,4).setPosition(-gate[0],-gate[1],30-gate[2])])

  ctx.collider('terrace',terrace.geometry().applyMatrix4(home))
  ctx.collider('kerbs',treadway(flight,2,flight.length-14,1.1).applyMatrix4(home))
  ctx.collider('last-stair',treadway(stair,0,rim-3,1.1).applyMatrix4(home))
  ctx.collider('hollow',treadway(stair,rim-3,stair.length+3,bore-.6).applyMatrix4(home))
  const wall=new Wood()
  // The slit is the only way through; the ribs close the terrace on both hands.
  for (const s of [-1,1]) {
    wall.sheet(1,1,(u,t)=>v(s*(1.45+t*16),-1+u*22,door-300+.6),()=>({tone:1}),undefined,s<0)
    wall.sheet(1,1,(u,t)=>v(s*(1.45+t*16),-1+u*22,door-300+1.9),()=>({tone:1}),undefined,s>0)
    wall.sheet(1,1,(u,t)=>v(s*1.45,-1+u*22,door-300+.6+t*3.2),()=>({tone:1}),undefined,s<0)
  }
  ctx.collider('leaves',wall.geometry())
  const far=new Wood()
  for (const s of [-1,1]) far.limb([v(s*17,-1,door-300),v(s*13,18,door-300),v(s*1,40,door-300)],{radius:()=>2,sides:6,rings:6,tone:.6})
  ctx.silhouette({name:'outline',position:[0,0,0],geometry:far.geometry(),ink:0,tone:.5})
}
