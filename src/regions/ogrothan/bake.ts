import { Shell } from '../_kit-ulthar/shell.ts'
import { readFileSync } from 'node:fs'
import { Color, type SkinnedMesh, type MeshStandardMaterial, type BufferGeometry,Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { Bake } from '../../core/site.ts'
import { build,pose,inputs as kit,Shape } from '../_kit-middle/model.ts'
import { houses,goods } from '../_kit-middle/houses.ts'
import { sides } from '../_kit-middle/plan.ts'
import { arcade,tufts } from '../_kit-middle/stone.ts'
import { blocks,lots,pier } from './site.ts'
import { inputs as yard,furnish,landOf,paved,strewn,wall } from '../_kit-west/yard.ts'
export const inputs=[...kit,...yard,'build/models/{people,dreamer}.glb']

// Keep the hood and its actual shadow. Compress the relief behind the plane of polish.
async function portrait(file:string,who:string,cut:number) {
  const {scene}=await new GLTFLoader().parseAsync(readFileSync('build/models/'+file+'.glb').buffer,'')
  scene.updateMatrixWorld()
  const bust=new Shell(who)
  for(const mesh of scene.getObjectByName(who)!.children as SkinnedMesh<BufferGeometry,MeshStandardMaterial>[]) {
    const g=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
    const {position,color}=g.attributes
    const points=Array.from({length:position.count},(_,i)=>new Vector3().fromBufferAttribute(position,i))
    const ix=g.index!.array
    for(let j=0;j<ix.length;j+=3) {
      const a=points[ix[j]],b=points[ix[j+1]],c=points[ix[j+2]]
      if(Math.min(a.y,b.y,c.y)<cut) continue
      const paint=mesh.material.color.clone()
      if(color) paint.multiply(new Color().fromBufferAttribute(color,ix[j]))
      if(mesh.material.name==='shadow') paint.setHex(0x090813)
      else paint.lerp(new Color(0x7997c0),.28)
      bust.poly([a.toArray(),b.toArray(),c.toArray()],paint.getHex())
    }
  }
  return bust.geometry()
}

export const bake:Bake=async ctx=>{
  for(const [file,who,cut] of [['dreamer','dreamer',1.38]] as const) {
    const geometry=await portrait(file,who,cut)
    ctx.mesh({name:who,geometry,position:[0,0,0],ink:0,tone:1},{repeated:true,authored:true})
    ctx.place(who,[pose(0,0,0)])
  }
  await build(w=>{
    houses(w,'warehouse',lots)
    const black=w.part('market-onyx'),skids=new Shape('carriages')
    const carriages=[]
    for(const [x,z] of blocks) {
      black.block(0x282337,x,.32,z,2.5,2.37,4.26,.135)
      w.solid(x,.08,z,2.5,2.61,4.26)
      carriages.push(pose(x,0,z))
    }
    for(const k of sides) skids.block(0x6b4632,0,-.16,k*1.43,3.6,.5,.45)
    w.repeat('skids-oak',skids,carriages)
    arcade(w,0x4a3543,'exchange-onyx',29,13,7,5.7,3.4)
    const roofs=w.part('shed-slate'),posts=w.part('shed-oak')
    for(const k of sides) {
      for(const z of [-21,-9,3,15]) {
        const x=k*10.56
        posts.rod(0x6d4a37,[x,-.4,z],[x,6.75,z],.48,.33,9)
        posts.rod(0x6d4a37,[x,4,z],[k*7.3,6.07,z],.24)
        w.solid(x,-.32,z,.82,6.9,.82)
      }
      const beam=pose(8.4*k,6.18,-3).multiply(pose(0,0,0).makeRotationZ(k*.17))
      roofs.at(beam,()=>roofs.block(0x473948,0,0,0,10.1,.39,48))
      posts.at(beam,()=>{
        for(const x of [-4.88,4.88]) posts.block(0x877058,x,-.41,0,.32,.43,48)
        for(let i=-4;i<=4;i++) posts.block(0x7b5341,0,-.37,i*5.81,10.57,.4,.33)
      })
      w.distant.box(0x473948,8.4*k,6,-3,10.1,.55,48)
    }
    goods(w,'crate',[-10,-8.6,-9.4,10,11,13,14].map((x,i)=>pose(x,0,23+(i%2)*1.42,i*.24,1.51)))
    const level=landOf(w.ctx)
    paved(w.ctx,'paving-market',level,[[0,pier.end+2],[-1.2,76],[1.6,54],[0,34],[0,-30]],6,0x9c8f84)
    for(const k of sides) paved(w.ctx,'paving-'+(k>0?'east':'west'),level,[[k*14.6,31],[k*14.9,-29]],2.6,0x8f8378)
    furnish(w.ctx,level,[['cart',-12.4,41.5,.3],['cart',13.6,-34,1.5],['cart',7,64,2.7],['well',13.4,37],['barrel',-13.6,10],['barrel',-13.9,11],['barrel',16.6,17.4],['sacks',-13.4,-9,1.2],['sacks',12.8,-17.6,.3],['bench',-8.4,40.5,2],
      ['stall',-16,36,.6],['tub',4.9,32.6],['tub',-4.9,32.6],['punt',18,80,1.2,1.25],['nets',13,84,.4],...wall([-26,28],[-26,40]),...wall([28,20],[28,34]),...wall([-7,52],[-10,72])])
    strewn(w.ctx,level,w.rand,40,()=>[sides[+(w.rand()<.5)]*(12+26*w.rand()),46+46*w.rand()],(x,z)=>level(x,z)>-17,.6)
    tufts(w,'sedge',Array.from({length:87},(_,i)=>{
      const z=w.rand()*49+46,x=sides[i%2]*(7+w.rand()*18)
      return pose(x,level(x,z),z,i,1.66)
    }),([['ash',-32,30,.9],['ash',31,41,.85],['willow',-22,62,.9],['elm',30,-42,.8],['elm',-31,-31,.85],['birch',-17,47,.9],['birch',19,55,.9],['hawthorn',10,46,1],['hawthorn',12,47,1],['hawthorn',-24,47,1]] as const)
      .map(([kind,x,z,size])=>[kind,x,level(x,z),z,size] as const))
  })(ctx)
}
