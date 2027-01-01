import { Cut, at, type Frame, type Point, mural, pit, slab, stone } from '../leng/stone.ts'
import { deck } from './site.ts'
import { cell, hallWay, ways } from './plan.ts'

const reach=3.02, spacing=3.75

export function maze(walls:Cut,body:Cut) {
  const exits=new Map<number,Set<number>>()
  for(const path of ways) for(const [i,id] of path.entries()) {
    if(!exits.has(id)) exits.set(id,new Set())
    if(i) exits.get(id)!.add(path[i-1]-id)
    if(i+1<path.length) exits.get(id)!.add(path[i+1]-id)
  }
  exits.get(20)!.add(-1)
  exits.get(4)!.add(-10)
  const faces:Record<number,number>={
    20:0,10:1,0:1,1:3,2:3,11:1,12:1,13:2,3:0,21:2,22:2,30:2,31:2,
    40:2,41:3,42:3,43:3,44:4,32:3,33:3,23:4,34:4,24:4,14:4,4:4,
  }
  function stoneWall(l:Frame,width:number,scene:number){
    walls.map=body.map=l
    body.box(0,0,-.16,width,4.83,.32)
    walls.box(0,0,-.16,width,4.86,.29,stone,.45)
    walls.face([[-width/2,.42,0],[width/2,.42,0],[width/2,3.82,0],[-width/2,3.82,0]],mural+scene,1)
    for(const [y,h,d] of [[0,.32,.23],[.32,.103,.16],[3.81,.15,.16],[3.96,.62,.11],[4.56,.22,.25]])
      walls.box(0,y,0,width,h,d,slab,.81,.026)
  }
  const piers=new Set<string>()
  const chapters:Record<number,number>={20:1,10:-1,40:-1,41:10,24:1}
  const links=[[6,7,8],[7,6,8],[8,10,6],[9,8,10],[10,9,8],[10,8,9]]
  function tile([x,z]:Point,open:Set<number>,panel:number,main:number){
    for(const [side,angle] of [[-1,0],[1,Math.PI],[-10,Math.PI/2],[10,-Math.PI/2]]){
      const a=at(x,0,z,angle)
      if(!open.has(side)){
        const index=Math.abs(Math.round((x+z)/7.5)+(side<0?1:0)+(Math.abs(side)===10?1:0))
        stoneWall(at(...a(0,0,-reach),angle),reach*2,side===main ? panel : links[panel][index%3])
      } else {
        for(const sign of [-1,1]){
          const [u,,v]=a(sign*spacing,0,-spacing)
          const key=Math.round(4*u)+'/'+Math.round(4*v)
          if(piers.has(key)) continue
          piers.add(key)
          walls.map=body.map=at(u,0,v)
          body.box(0,0,0,1.46,4.84,1.46)
          for(let j=0;j<7;j++) walls.box(0,j*.67,0,1.48,.665,1.48,slab,.69+.26*((j+2)%3)/2,.035)
          for(const [y,h] of [[.02,.23],[.25,.14],[3.83,.16],[3.99,.24]])
            walls.box(0,y,0,1.69,h,1.69,slab,.79,.037)
        }
      }
    }
  }
  for(const [id,open] of exits) tile(cell(id),open,faces[id],chapters[id])
  tile(hallWay[1],new Set([-10,10]),4,0)
  tile(hallWay[2],new Set([10,-1]),5,-10)
  // Return faces in the thickness of the low portal.
  for(const s of [-1,1]){
    const l=at(21+2.54*s,0,-19.1,-s*Math.PI/2)
    stoneWall(l,3.84,s>0?6:7)
    walls.map=body.map=at(21,0,0)
    body.box(2.94*s,0,-17.74,.81,4.72,.31)
    walls.box(2.94*s,0,-17.73,.83,4.72,.31,slab,.66)
    walls.box(2.75*s,0,-19,1.12,4.7,2.45,stone,.53)
    body.box(2.75*s,0,-19,1.12,4.7,2.45)
  }
  // The throat seen from the slide entry recedes into darkness before F.
  walls.map=body.map=at(6,deck,0)
  for(let k=0;k<9;k++) {
    const a=Math.PI*(k+.5)/9
    const l=at(6+2.21*Math.cos(a),1.02+2.21*Math.sin(a),2.81)
    const rib=(u:number,v:number,w:number)=>l(-Math.sin(a)*u+Math.cos(a)*v,Math.cos(a)*u+Math.sin(a)*v,w)
    walls.map=rib
    walls.box(0,0,0,.84,.56,.52,slab,.87,.053)
  }
  walls.map=at(6,deck,0)
  walls.box(0,0,2.88,4.53,1.1,.16,pit)
  walls.oval(0,1.05,2.86,2.23,2.19,.14,pit)
  for(const s of [-1,1]) walls.box(s*2.46,0,2.76,.58,1.21,.58,slab,.83,.04)
}

export function ceiling(g:Cut,body:Cut) {
  g.map=body.map=at(0,0,0)
  for(const [x,z,w,d] of [[21.9,0,37.2,40.8],[-9.4,-16,25.4,9.2],[-9.4,16,25.4,9.2],
    [-21.08,0,2.05,23]]) {
    body.box(x,4.64,z,w,.64,d)
    g.box(x,4.66,z,w,.54,d,stone,.57)
  }
  for(const k of new Set(ways.flat())) {
    const [x,z]=cell(k)
    for(let i=0;i<5;i++) g.box(x-3+1.5*i,4.56,z,1.48,.21,7.48,slab,.61,.032)
  }
}
