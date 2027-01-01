import { Matrix4, SphereGeometry, type BufferGeometry } from 'three'
import { strokes } from '../../../tools/bake/strokes/index.ts'
import type { Vec3 } from '../../core/frames.ts'
import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { court, columns, tau, temple, square } from './plan.ts'
import { box, drum, joinSolids, patina, place, sides, slate, stone, Work } from './stone.ts'
import { canopy, pillar, sphinx, templeSteps } from './temple.ts'
import { arcade, banks, outskirts, rocks, ruin, seabed, shoal, squarePaving, stump, wrack } from './ruins.ts'
import { enclosure, monolith, porthole, sailor, turret } from './court.ts'
import { air, bubbles, dolphin, fish, schools } from './life.ts'
import { lightMap } from './light.ts'

export const bake:Bake=async ctx=>{
  const light=lightMap(),solids:BufferGeometry[]=[]
  const zero:Vec3=[0,0,0]
  function emit(name:string,w:Work,at:Vec3,poses:Matrix4[],casts=true) {
    const g=w.join()
    const offset=new Matrix4().makeTranslation(...at)
    for(const m of poses) {
      const local=offset.clone().multiply(m)
      if(casts) light.raster(g,local)
      for(const part of w.solids) solids.push(part.clone().applyMatrix4(local))
    }
    const geometry=strokes(g,{axis:name==='processional-way'?[0,0,1]:[0,1,0]})
    ctx.mesh({name,position:at,geometry,ink:0,tone:1},{repeated:true,authored:true})
    ctx.place(name,poses)
  }
  function single(name:string,w:Work,at:Vec3) {
    emit(name,w,at,[new Matrix4()])
  }
  function batch(name:string,model:(near:boolean)=>Work,list:Matrix4[],casts=true) {
    emit(name,model(true),zero,list,casts)
    const far=model(false)
    far.solids=[]
    emit(name+'-far',far,zero,list,false)
    instances(name,list)
  }
  function instances(name:string,list:Matrix4[]) {
    const data=new Float32Array(16*list.length)
    list.forEach((m,i)=>m.toArray(data,16*i))
    ctx.texture('poses-'+name,16,list.length,new Uint8Array(data.buffer))
  }
  function moving(name:string,model:Work,list:Matrix4[]) {
    emit(name,model,zero,list,false)
    instances(name,list)
  }

  single('processional-way',seabed(),zero)
  single('temple-stairs',templeSteps(),temple)
  single('dome',canopy(),temple)
  single('square',squarePaving(),square)
  const ring=[]
  for(let i=0;i<columns;i++) {
    const a=tau*(i+.5)/columns
    ring.push(place(temple[0]+12.72*Math.sin(a),1.8,temple[2]+12.72*Math.cos(a),a))
  }
  const gallery=[]
  for(const z of [-54,-44,-34,-24,-14]) {
    if(z!==-44) gallery.push(place(17,0,z,0,.81,1.28+z*.011,.81))
    if(z!==-34&&z!==-44) gallery.push(place(5,0,z,0,.81,1.4+.32*Math.cos(z),.81))
  }
  batch('drowned-colonnade',pillar,[...ring,...gallery])
  const watch=[],arches=[]
  for(const s of sides) {
    for(const z of [-23,-14,-5,4,13]) watch.push(place(-24+s*9.32,0,z,-s*Math.PI/2,z===-23?1.08:1))
    for(const z of [23,45]) arches.push(place(-24+s*17.5,0,z,Math.PI/2))
    for(const x of [-34,-14]) arches.push(place(x,0,34+s*17))
  }
  batch('sphinx',sphinx,watch)
  batch('arcades',arcade,arches)
  const {homes,plants,chips,shafts}=outskirts()
  homes.forEach((list,i)=>batch('street-'+i,near=>ruin(i,near),list))
  batch('stumps',stump,shafts)
  batch('wrack',wrack,plants,false)
  batch('spalls',shoal,chips,false)
  moving('banks',rocks(),banks())

  single('cloister',enclosure(),court)
  single('monolith',monolith(),court)
  single('oriab',sailor(),[13,24.65,124.67])
  const windows=[],towers=[],lights=[],kelp=[]
  const rng=random('the windows of the lone building')
  for(let i=0;i<4;i++) {
    const a=i*tau/4,base=place(...court,a)
    towers.push(base.clone().multiply(place(18,0,18)))
    for(const s of sides) for(let j=0;j<4;j++) {
      const m=base.clone().multiply(place(s*(4.625+3.25*j),0,18))
      windows.push(m)
      for(let k=0;k<5;k++)
        lights.push(m.clone().multiply(place(rng()-.5,1.88+.7*rng(),rng()-.5,k%2*Math.PI,.83+.56*rng())))
      for(let k=0;k<6;k++) {
        const x=3.1*(rng()-.5),h=rng()>.4?0:4.43
        kelp.push(m.clone().multiply(place(x,h,(k%2?1:-1)*1.57,rng()*tau,h?.59:1.15)))
      }
    }
  }
  batch('round-window',porthole,windows)
  batch('corner-tower',turret,towers)
  moving('algae',wrack(false),kelp)
  moving('lantern-fish',fish(false),lights)
  moving('dolphins',dolphin(true),[place(-11,13,-15),place(-7.4,10.3,-11,.02,.73),place(-23,12,34,0,.9)])
  batch('school',fish,schools(),false)
  moving('air',air(),bubbles())
  ctx.texture('light',light.n,light.n,light.data)
  ctx.collider('walls',joinSolids(solids))

  const w=new Work()
  w.add(new SphereGeometry(13.7,16,6,0,tau,0,Math.PI/2).scale(1,.78,1).translate(-24,16,-48),patina)
  w.add(drum(14.31,13.5,16.5,24).translate(-24,0,-48),stone)
  for(const m of ring) w.add(box(0,0,0,1.41,12,1.41).applyMatrix4(m),stone)
  for(const m of watch) w.add(box(0,0,0,3.75,4,7.5).applyMatrix4(m),slate)
  for(const m of towers) w.add(drum(2.36,0,11,6).applyMatrix4(m),stone)
  for(let i=0;i<4;i++) w.add(box(0,0,18,36,4.6,3).applyMatrix4(place(...court,i*tau/4)),slate)
  w.add(box(13,13.5,126,3,12,3),slate)
  ctx.silhouette({name:'drowned-city',position:zero,geometry:strokes(w.join()),ink:0,tone:1})
}
