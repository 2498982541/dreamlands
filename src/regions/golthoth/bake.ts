import { build, pose,Parts } from '../_kit-west/model.ts'
import { town } from '../_kit-west/houses.ts'
import { hill,street } from './site.ts'
import { sides } from '../_kit-west/plan.ts'
import { furnish,landOf,paved,planted,strewn,wall } from '../_kit-west/yard.ts'
export { inputs } from '../_kit-west/yard.ts'

const lime=0xfff8de, coal=0x2e2224
export const bake=build(b=>{
  town(b,{wall:lime,beam:coal,roof:0xbeb39d,trim:0xffecd0,top:'vault'},street)
  const ruin=new Parts(), doors=[]
  for(const k of sides) {
    ruin.box(0x171419,k*1.76,.04,.79,1.21,2.91,.17,-k*.54)
    ruin.box(0x9f744d,k*2.17,1.44,1.15,.11,.14,.21)
  }
  const vapour=new Parts()
  for(const {x,y,z,type} of street) {
    const d=type===1?5:4, w=type===2?5:4, h=type===0?0:type===3?2:1
    if(type!==4) doors.push(pose(x,y,z+d))
    for(const s of sides) {
      b.box(0xe4dac5,x+s*(w-.19),y+1.51,z,.43,1.29,2.41)
      for(let i=0;i<h;i++) {
        b.box(0xe7dcca,x+s*1.54,y+5.23+3.8*i,z+d+.03,1.62,1.66,.36)
      }
    }
    for(let i=0;i<8;i++) vapour.oval(0xfca25e,x+.4*Math.sin(2.4*i),y+.65+i*.22,z+d+.21+.087*i,.38,.122,.34,6)
  }
  b.effect('breath',vapour)
  b.repeat('leaves',ruin,doors)
  const level=landOf(b.ctx)
  paved(b.ctx,'paving-hill',hill,[[0,58],[.7,38],[-.5,20],[.6,2],[-.4,-14],[0,-30]],4,0x9d917f)
  for(const [j,z] of [-28.6,-4.5,22.4,45.6].entries()) paved(b.ctx,'paving-'+j,hill,[[-31,z],[-17,z+.7*Math.sin(j*3+1)],[-4,z-.3],[9,z+.6*Math.sin(j*2)],[21,z-.6],[31,z+(j%2?.5:-.6)]],1.7,0x978b7a)
  furnish(b.ctx,level,[['well',6.3,2.6],['cart',-22.4,29.6,.35],['barrel',13.1,-28.7],['barrel',14,-28.3],['barrel',-31.2,-6.6],['pots-3',-6.2,-7.4,.2],['pots-3',22.8,20.4,2],['pots-3',31.8,-32.6,1.4],
    ['sacks',5.4,-7.2,1],['bench',-14.7,20.2,0],['bench',14.6,45.6,Math.PI],['bench',23.2,-6.4,0],['crate',-22.4,-32.6,.2],['crate',-5.6,44.2,.7],['tub',-14.4,-27.2],['tub',5.6,19.6],
    ...wall([-38.6,-30],[-38.6,-44]),...wall([39,5],[39,-9]),...wall([-38.6,20],[-38.6,33]),...wall([22.4,51],[33,51])])
  planted(b.ctx,level,[['olive',-18.6,-23.5,.9],['cypress',18.6,-46,.9],['cypress',-18.4,-46.6,1],['olive',37.4,14,1.05],['olive',-37.5,9,1],['thorn',-34,54,1],['thorn',30,57,.9],['thorn',41,-20,1],
    ['cypress',4.8,-46,.85],['cypress',-4.8,-46.4,.9],['grass',-14,-40],['grass',15,-11],['grass',-23,16],['sedge',8,55],['sedge',-9,52],['sedge',-15,33],['grass',31,40]])
  strewn(b.ctx,level,b.rng,34,()=>{ const a=6.283*b.rng(),r=50+36*b.rng(); return [r*Math.sin(a),r*Math.cos(a)] },x=>Math.abs(x)>4,.5)
})
