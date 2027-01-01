import { random } from '../../core/random.ts'
import { tau, v, Wood } from '../../flora/limb.ts'

const { sin,cos,max,PI,round }=Math

// Small, brown and slippery. No beast of the waking world has this shape. Faces +z.
export function zoog(level: number) {
  const w=new Wood(), rng=random('zoog'), k=[1,.5,.28][level]
  const fur=(cx: number,cy: number,cz: number,rx: number,ry: number,rz: number,n: number,tilt=0)=> {
    w.sheet(max(6,round(n*k)),max(4,round(n*.6*k)),(u,t)=> {
      const q=u*tau, a=t*PI, lump=1+.02*sin(q*9+a*7)
      const y=cos(a)*ry*lump, z=cos(q)*sin(a)*rz*lump
      return v(cx+sin(q)*sin(a)*rx*lump,cy+y*cos(tilt)-z*sin(tilt),cz+z*cos(tilt)+y*sin(tilt))
    },(u,t,_p,n)=>({tone:.42+.35*max(0,n.y),curve:.45*sin(u*70+t*25),ink:0,flow:v(0,-.35,-1)}),[tau*(rx+rz)/2,PI*ry])
  }
  fur(0,.215,-.06,.135,.15,.215,34,-.12)
  fur(0,.27,.155,.098,.098,.125,28,.1)
  fur(0,.232,.262,.045,.04,.055,14)
  for (const s of [-1,1]) {
    w.sheet(max(6,round(14*k)),max(3,round(8*k)),(u,t)=> { const q=u*tau, a=t*PI; return v(s*.068+sin(q)*sin(a)*.034,.302+cos(a)*.036,.224+cos(q)*sin(a)*.03) },
      ()=>({tone:1,ink:2,glow:-.95,flow:v(1,0,0)}),[.2,.1])
    if (level<2) w.sheet(6,3,(u,t)=> { const q=u*tau; return v(s*(.085+.028*t)+cos(q)*.026*sin(t*2.6+.3),.36+.045*t,.1+sin(q)*.034*sin(t*2.6+.3)) },()=>({tone:.4,ink:0,flow:v(0,1,0)}),[.2,.1],s>0)
    for (const [z,long] of [[.1,.16],[-.16,.19]]) w.limb([v(s*.075,long,z),v(s*.125,long*.55,z+.045),v(s*.13,.018,z+.02),v(s*.135,.008,z+.09)],
      {radius:t=>.03-.016*t,sides:max(4,round(7*k)),rings:max(3,round(8*k)),tone:.45})
  }
  // The feelers round the mouth never quite keep still.
  if (!level) for (let i=0;i<13;i++) {
    const a=(i/12-.5)*2.5, l=.05+.03*rng()
    w.limb([v(sin(a)*.035,.215,.298),v(sin(a)*.055,.19,.32),v(sin(a)*.06,.19-l,.315+.01*cos(a))],{radius:t=>.0042-.0025*t,sides:4,rings:4,tone:.95})
  }
  w.limb([v(0,.2,-.25),v(.02,.13,-.34),v(-.01,.1,-.42)],{radius:t=>.035*(1-t)+.006,sides:max(4,round(7*k)),rings:4,tone:.4})
  return w
}
