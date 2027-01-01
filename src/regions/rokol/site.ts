import { place, view, tau } from '../_kit-west/plan.ts'
export const places=[[0,0,1,0],[-16,3,1.18,.22],[17,-1,1.03,-.28],[-9,-16,1.48,.1],
  [12,-19,1.32,-.41],[-29,-11,.92,.8],[30,-14,.94,-.65],[23,15,.9,-.4],[-24,20,.92,.4]]
export const angle=(i:number)=>(i+.5)*tau/12+(i%6===0?.105:i%6===5?-.105:0)
export const site=place('rokol',75,'camp',101,38,(x,z)=>Math.max(0,Math.hypot(x,z)-42)*.09,
  (x,z)=>Math.abs(x-1.7*Math.sin(z*.19))<2.3+.65*Math.cos(z*.45) && z>0 && z<48?'stone':'meadow',[
    view([-4,2.65,39],[1,4,-4],39),view([40,42,54],[0,2,-5]),view([1,1.9,7],[0,1.8,0]),
  ])
site.matter={marble:'alabaster',canvas:'canvas',camp:'wool'}
