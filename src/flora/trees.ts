import { Vector4, type Vector3 } from 'three'
import { Brush, radial, tau, v } from './brush.ts'
import { bloom } from './flowers.ts'

const leaves = {
  'gold-ginkgo': [0xc9761b,0xffb00d,0xffd52a,0xffec85],
  ginkgo: [0x386448,0x719830,0xacc838,0xd3dc55],
  olive: [0x374d48,0x68805e,0x94a478,0xc2c191],
  orange: [0x153f42,0x28703d,0x5c982b,0x96bc3c],
  pine: [0x143f41,0x205c44,0x3b7d44,0x7fa34b],
  birch: [0x355c44,0x72933e,0xa9ba3e,0xf3cd47],
}
export type Tree = keyof typeof leaves | 'cypress' | 'oak' | 'ancient-oak' | 'dead' | 'magnolia-tree'

function spire(b: Brush) {
  const r=b.rng
  b.branch([v(0,-.2),v(0,2),v(.06,9)],[.27,.14,.03],0x5b4841,6)
  for (let j=0;j<6;j++) {
    const y=2.2+j*1.37, w=.94-j*j*.023
    b.layer=0
    b.mass(v(.05*Math.sin(j),y),w,1.85,w,0x174442,5)
    for (let k=0;k<12;k++) {
      const p=radial(k*2.4,w*.62,y+r()-.6)
      b.layer=1+k%3
      b.mass(p,w*.47,1.1+r()*.56,w*.42,k%2 ? 0x225849 : 0x1a383b,4)
      b.layer=3
      for (let i=0;i<5;i++) {
        const q=p.clone().add(radial(k*2.4+r()-.5,w*.33,r()*1.62-.65))
        b.blade(q,q.clone().add(radial(k*2.4,.06,.38+r()*.58)),.055,i%2 ? 0x446d42 : 0x286353)
      }
    }
  }
}

// Quadratic spans share a tangent at each midpoint, including the taper.
function sweep(b:Brush, points:Vector3[], radii:number[], ink:number, sides:number, steps:number, twist=.16) {
  const last=points.length-1
  const controls=points.map((p,i)=>new Vector4(p.x,p.y,p.z,radii[i]))
  const path:Vector3[]=[], widths:number[]=[]
  for (let j=0;j<=steps;j++) {
    const t=j*(last-1)/steps, i=Math.min(Math.floor(t)+1,last-1), f=t-(i-1)
    const a=(1-f)**2*(i===1 ? 1 : .5), c=f*f*(i===last-1 ? 1 : .5)
    const q=controls[i].clone().multiplyScalar(1-a-c).addScaledVector(controls[i-1],a).addScaledVector(controls[i+1],c)
    path.push(v(q.x,q.y,q.z))
    widths.push(q.w)
  }
  b.branch(path,widths,ink,sides,twist,last/steps)
  return path
}

function twisted(b: Brush, dead: boolean) {
  const wood=dead ? 0x8b7561 : 0x695142
  const spine=[v(0,-.5),v(.3,.9,.12),v(-.4,2,.27),v(-.42,3,-.27),v(.41,4),v(.96,4.58)]
  const limb=(points:Vector3[],widths:number[],sides:number,steps:number,ink=wood,twist=.16)=>{
    if (!dead) return sweep(b,points,widths,ink,sides,steps,twist)
    b.branch(points,widths,ink,sides,twist)
    return points
  }
  limb(spine,[1.55,1.19,1,.92,.86,.65],dead ? 12 : 14,20,wood,.28)
  const along=(path:Vector3[],t:number)=>{
    const x=t*(path.length-1), i=Math.floor(x)
    return path[i].clone().lerp(path[i+1],x-i)
  }
  for (let j=0;j<9;j++) {
    const a=j*2.4, reach=6+b.rng()*3
    const at=(t:number)=>radial(a+.13*Math.sin(t*8),reach*t,4+2.9*t+Math.sin(t*8+a)*(.32+.46*t))
      .addScaledVector(v(.47,0),1-t)
    b.layer=j<4 ? 0 : 1
    const branch=limb([at(0),at(.34),at(.7),at(1)],[.77,.64,.38,.062],7,11)
    b.layer=j<4 ? 1 : 2
    limb([spine[1],radial(a,1.48,.65),radial(a+.29,2.46,.54),radial(a,4,-.22)],
      [.74,.55,.3,.074],7,9)
    for (let i=0;i<4;i++) {
      const t=.23+.16*i, s=i%2 ? 1 : -1
      const q=at(t).add(radial(a+s*.7,1.56,1.24))
      b.layer=2+i%2
      const fork=limb([dead ? at(t) : along(branch,t),q,q.clone().add(radial(a+s*1.3,2.38,dead ? 2 : .35))],
        [.33,.21,.027],5,4)
      b.layer=3
      const m=q.clone().add(radial(a-s*.5,1.24,1))
      limb([along(fork,.5),m,m.clone().add(radial(a,1,.33))],[.15,.082,.016],dead ? 4 : 3,3)
    }
    if (!dead && j>=7) continue
    b.layer=3
    const ridge=spine.map((p,i)=>p.clone().add(radial(a+.51*i,dead ? 1.23-i*.117 : [1.25,1.08,.93,.85,.78,.44][i])))
    limb(ridge,[.42,.26,.19,.16,.2,dead ? .14 : .045],5,11,0x463f38)
  }
}

function blossom(b: Brush) {
  b.branch([v(0,-.3),v(.07,.77),v(-.25,1.8),v(.32,2.6),v(.96,3.05)],[.37,.27,.23,.18,.12],0x654035,9)
  for (let j=0;j<7;j++) {
    const a=j*2.4, p=v(.27,2.53)
    const m=p.clone().add(radial(a,1,.6))
    const q=m.clone().add(radial(a+.4,1.36,b.rng()*1.25))
    b.layer=0
    b.branch([p,m,q],[.16,.11,.021],0x714337,5)
    for (let i=0;i<10;i++) {
      b.layer=1+Math.floor(i*.3)
      const u=m.clone().lerp(q,i/10)
      const f=u.clone().add(radial(a+i*1.57,.33+b.rng()*.33,b.rng()*.63))
      b.branch([u,f],[.035,.008],0x844a32,3)
      b.blade(u,u.clone().add(radial(a+i,.48,.22)),.13,0x688942)
      b.blade(f,f.clone().add(radial(a-i,.38,.19)),.09,0x43603b)
      if (i===4 || i===8) {
        b.layer=0
        b.blade(u,f,.2,0xffe6e0)
        b.layer=2
      }
      bloom(b,f,i*2.4,.22+b.rng()*.083,'magnolia')
    }
  }
}

export function tree(b: Brush,kind: Tree) {
  if (kind==='cypress') return spire(b)
  if (kind==='magnolia-tree') return blossom(b)
  if (kind==='oak' || kind==='ancient-oak' || kind==='dead') return twisted(b,kind==='dead')
  const birch=kind==='birch', pine=kind==='pine', fruit=kind==='orange', olive=kind==='olive'
  const h=birch ? 12 : pine ? 10 : fruit ? 4.5 : olive ? 5.7 : 9
  const w=birch ? 1.61 : pine ? 4.43 : fruit ? 2.12 : 3.18
  const wood=birch ? 0xfff4da : olive ? 0x8f7355 : 0x734530
  const r=b.rng, palette=leaves[kind]
  const at=(t:number)=>v((olive ? .48 : .14)*Math.sin(t*9),h*t,.24*t)
  const thickness=birch ? .16 : olive ? .39 : .27
  b.branch([at(-.03),at(.22),at(.43),at(.64),at(.9)],[thickness*1.35,thickness,.19,.15,.055],wood,8)
  for (let j=0;j<13;j++) {
    const a=j*2.4, level=j/13, l=pine ? .9+.054*r() : .43+level*.5
    const length=w*(pine ? j===12 ? 0 : .74 : .77-.58*level*level)
    const p=at(l-.24), m=at(l-.09).add(radial(a,length*.42))
    const q=at(l).add(radial(a+.17,length))
    const size=w*(.42+r()*.22)*(pine ? .93 : 1-.27*level)
    const height=pine ? .89 : birch ? 1.77 : size*.94
    b.layer=j%2 ? 1 : 0
    if (b.layer===0) b.branch([p,q],[.12,.044],wood,4)
    else b.branch([p,m,q],[.16,.09,.024],wood,5)
    if (birch) {
      const y=j*.36
      b.layer=2
      const u=at(y/h).add(radial(a,.16))
      b.blade(u,u.clone().add(radial(a+1.54,.28,.044)),.032,0x503839)
    }
    // Keep the dark part behind the sprays, with a little light spilling over the top.
    b.layer=j%3===1 ? 1 : 0
    b.globe(q,size*.94,height*.9,7,[palette[0],palette[0],palette[1],palette[2],palette[2]],a)
    const sprays=fruit ? 49 : 48, count=fruit ? 3 : 4
    const inclination=birch ? -.86 : pine ? .07 : .34
    const growth=q.clone().sub(m).normalize()
    for (let i=0;i<sprays;i++) {
      // More strokes below the bough. Skip most of the face turned into the trunk.
      const t=a+.17+((i*.61803)%1-.5)*(length<size*.55 ? tau : 5.14)
      const y=2*Math.pow(((i*13)%sprays+r())/sprays,1.21)-1
      const out=radial(t,Math.sqrt(1-y*y),y)
      const distance=.91+.113*r()
      const f=q.clone().addScaledVector(out,size*distance)
      f.y=q.y+y*height*(distance-.035)
      const light=y+.45*r()
      const shoot=growth.clone().multiplyScalar(.55).add(out)
      shoot.y=inclination+.36*y
      for(let k=0;k<count;k++) {
        b.layer=k===count-1 ? 3 : 2
        if (k===0 && i%2===0) b.layer=i%14===0 ? 0 : 1
        const u=f.clone().add(radial(t+k*2.4,.036+.136*r(),.23*(r()-.46)))
        const axis=shoot.clone().add(radial(t+k*2.4,.33+.46*r(),r()-.5))
        const n=out.clone().add(radial(t+k*2.4,.69,.14+r()*.76)).normalize()
        const len=.08+.27*Math.pow(r(),.43)
        const tone=Math.max(0,Math.min(3,Math.floor(1.4+light*1.4+r()*1.28)))
        b.leaf(u,axis,n,len,len*(olive ? .37 : .48+.34*r()),palette[tone])
      }
    }
    if (fruit) for(let i=0;i<2;i++) {
      b.layer=2
      const t=a+.17+(i ? 1 : -1)*(.22+r()*1.16)
      const y=r()*.87-.62, radius=.094+.026*r()
      const centre=q.clone().add(radial(t,Math.sqrt(1-y*y)*size*1.07,y*height-.06))
      b.globe(centre,radius,radius*.98,8,[0xc44111,0xf95607,0xff8206,0xffb125,0xffde72],t)
    }
  }
}
