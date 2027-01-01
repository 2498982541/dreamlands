import { Matrix4, Vector3 } from 'three'
import { random } from '../../core/random.ts'
import type { Vec3 } from '../../core/frames.ts'
import type { BakeContext } from '../../core/site.ts'
import { centre, court, gate, quay, streets, wharf } from './site.ts'
import { circle, pose, sides, Stone, tau } from './masonry.ts'
import { sculpture } from './sculpture.ts'
import { scree } from './crags.ts'

function shaft(i:number,h:number) {
  const g=new Stone(),rng=random('shaft '+i)
  g.block(0,-1.26,0,2.86,1.66,2.86,.7,.16)
  g.turn([[1.31,.38],[1.31,.61],[1.25,.72],[1.08,.74],[1,.93],[1.02,1.02],
    [1.14,1.1],[1.05,1.29],[.952,1.34]],.86,16)
  const ribs=12,n=ribs*4
  const top=Array.from({length:n},(_,j)=>{
    const a=tau*j/n
    const cut=i===0?0:Math.sin(a+i)*.47+.24*Math.cos(3*a)+rng()*.32
    return h+cut
  })
  const rows=[0,.07,.89,1].map((t,k)=>top.map((y,j)=>{
    const groove=j%4===0 || j%4===3 ? .051 : -.034
    const r=.94-.116*t+groove*(k?1:0)-(k===3?.074:0)
    return circle(tau*j/n,r,1.245+(y-1.245)*t)
  }))
  g.strip(rows,.79)
  for(let k=0;k<n;k++) g.face([rows[3][k],rows[3][(k+1)%n],[0,h-.142,0]],.86)
  if(!i) {
    g.frame=pose(0,h-.18,0)
    g.turn([[.9,-.12],[1.02,.04],[.94,.23],[1.14,.81],[1.54,1.04],[1.53,1.29],[1.41,1.34]],.86)
    g.block(0,1.29,0,3.11,.47,3.11,.84,.13)
    for(let j=0;j<12;j++){
      const a=tau*j/12
      g.frame=pose(0,h,0,a).multiply(pose(0,0,.91)).multiply(new Matrix4().makeRotationX(.54))
      g.turn([[.09,-.05],[.24,.52],[.19,.89],[.049,1.17]],.86,6)
    }
  }
  return g
}

function lintel(g:Stone,b:Stone) {
  g.arch(4.45,5.64,4.48,1.56,3.02,.76)
  g.arch(4.41,5.64,4.43,.36,3.54,.94)
  for(const s of sides) {
    g.block(s*5.7,-1,0,2.6,6.93,3.5,.71,.23)
    g.block(s*5.7,-1,0,3.52,2.12,4.31,.72,.17)
    g.block(s*5.7,5.16,0,3.13,.81,3.94,.78,.13)
    g.block(s*6.84,5.77,0,2.18,6.45,3.1,.76,.19)
    g.block(s*4.61,9.1,0,2.49,3.27,2.88,.62)
    b.block(s*6.14,-2,0,3.92,14.54,3.83)
  }
  g.block(0,11.32,0,14,1.58,3.71,.72,.14)
  g.block(0,12.66,0,16.38,.53,4.34,.88,.15)
  g.block(0,13.12,0,7.41,.86,8.26,.79,.19)
  b.block(0,8.55,0,9,4.6,3.08)
}

export function avenues(ctx:BakeContext,body:Stone,sky:Stone,bed:(x:number,z:number)=>number) {
  const rng=random('bleached before man')
  const lengths=[11.26,7.82,5.14,2.49]
  const columns=lengths.map(()=>[] as Matrix4[])
  const debris:Vec3[]=[],caps:Matrix4[]=[],crowns:Matrix4[]=[],pots:Matrix4[]=[]
  const roads=new Stone(),walls=new Stone()
  const position=(a:number,r:number,u=0)=>{
    const [x,,z]=circle(a,r)
    return pose(centre+x,court(r,a),z,a).multiply(pose(u,0,0))
  }
  const column=(m:Matrix4,i:number)=>{
    columns[i].push(m)
    body.frame=m
    body.block(0,-1.08,0,2.72,1.46,2.72)
    body.turn([[1,.24],[.87,lengths[i]]],1,8)
  }
  for(const [i,[a,d]] of streets.entries()){
    const g=new Stone()
    const m=position(a,d)
    g.frame=body.frame=m
    lintel(g,body)
    for(const s of sides) {
      sky.frame=m.clone().multiply(pose(s*5.68,0,0))
      sky.turn([[2.22,-2],[2,13]],.76,5)
      g.frame=body.frame=m
      const u=10+2.4*rng()
      const h=7.6+5.71*rng()
      g.block(s*u,-2.1,0,6.28,h,2.5,.67,.21)
      g.block(s*(u+.24),h-2.34,0,5.86,.71,3.02,.82,.14)
      body.block(s*u,-2.1,0,6.29,h,2.61)
      const lateral=m.clone().multiply(pose(s*(u+6.52),0,0,s<0?Math.PI:0))
      g.frame=body.frame=lateral
      g.arch(3.34,4.53,3.04,.97,2.18,.74,i%3===0?0:.2+.76*rng())
      if((s+i)%3!==0) {
        g.block(3.67,-1.9,0,1.64,6.51,2.41,.77,.131)
        body.block(3.67,-1.9,0,1.64,6.51,2.41)
      }
    }
    g.emit(ctx,gate(i))
    sky.frame=m
    sky.turn([[7.63,11],[7.63,13],[3,14],[2.46,20]],.75,6)
    const size=1.37+.12*(i%3)
    crowns.push(m.clone().multiply(pose(0,13.98,0,Math.PI+.32*(rng()-.5))).scale(new Vector3().setScalar(size)))
    const end=i?d+15:57
    const jamb=i===1?6.74:8.35
    // Short courses expose the earth at the shoulders of the road.
    for(let r=45;r<end;r+=4) {
      const stop=Math.min(r+4,end)
      const h=court(r,a),slope=court(stop,a)-h
      roads.frame=body.frame=position(a,r)
      const tile:Vec3[][]=[[[5.25,0,0],[-5.25,0,0]],[[5.25,slope,stop-r],[-5.25,slope,stop-r]]]
      for(const g of [roads,body]) g.strip(tile,.52,false)
    }
    for(const s of sides){
      for(let j=0;j<12;j++) {
        const r=26+j*6.83
        if(Math.abs(r-d)<5.5 || r>d+12 || i===3 && s===1 && r<34) continue
        const u=s*(j?jamb:jamb+2.6)
        const frame=position(a,r,u)
        let k=Math.floor(rng()*4)
        if(i===1 && (j===1 || j===2)) k=0
        if(i===1 && j===3) k=s===1?3:2
        if(i===0 && r>57) k=s===1 && j%2?1:2
        if(j===0 && i!==1) k=3
        column(frame,k)
        if(k && j%3===1){
          const fallen=position(a,r,u+s*4.4).multiply(pose(0,.77,-.52,rng()*1.5))
            .multiply(new Matrix4().makeRotationX(Math.PI*.5))
          caps.push(fallen)
          body.frame=fallen
          body.turn([[.87,0],[.92,3.8],[1.42,4.22],[1.39,4.86]],1,9)
        }
        if(j>2 && j%3===0) pots.push(position(a,r-3.05,u*.86))
        for(let k=0;k<2;k++){
          const x=u+s*(rng()*3.5-1.13)
          const [px,,pz]=new Vector3(x,0,0).applyMatrix4(position(a,r+1.67)).toArray()
          debris.push([px,bed(px,pz)-.04,pz])
        }
      }
      // Disjoint screens, arcades and surviving garden walls outside the double rows.
      for(let j=0;j<4;j++) {
        const r=49+j*11
        const m=position(a,r,s*(16.2+1.25*rng()))
        const h=1.6+rng()*5.07
        walls.frame=body.frame=m
        walls.block(0,-2,0,1.71,h+2,8.4,.66,.18)
        walls.block(0,h-.25,0,1.96,.58,7.96,.8,.12)
        body.block(0,-2,0,1.73,h+2.22,8.4)
        if(j===0 || j===2){
          walls.frame=m.clone().multiply(pose(0,0,6.2,Math.PI/2))
          walls.arch(2.41,h*.61,2.44,.89,1.68,.74,0,.7+rng())
        }
      }
    }
  }
  for(const [i,h] of lengths.entries()) shaft(i,h).emit(ctx,'architecture-lichenMarble-pillar-'+i,columns[i],160)
  const capital=new Stone()
  capital.turn([[.81,-.32],[.94,0],[.94,3.08],[1.071,3.28],[.98,3.52],[1.47,4.16],[1.51,4.38]],.8,20)
  capital.block(0,4.34,0,3.12,.58,3.12,.81,.12)
  capital.emit(ctx,'architecture-lichenMarble-fallen',caps)
  const urn=new Stone()
  urn.turn([[.74,-.49],[.74,.18],[.54,.33],[.66,.48],[1.13,.89],[1.21,1.17],[1.06,1.33],
    [.96,1.31],[.93,1.11],[.6,.63]],.74,16)
  urn.emit(ctx,'architecture-trim-basins',pots)
  const beam=new Stone()
  beam.frame=position(streets[1][0],32.83).multiply(pose(0,12.72,0))
  beam.block(0,0,0,16.3,1.41,2.87,.83,.21)
  beam.block(0,1.19,0,16.88,.66,3.28,.74,.14)
  beam.emit(ctx,'architecture-lichenMarble-lintel')
  walls.emit(ctx,'architecture-monastery')
  roads.emit(ctx,'architecture-flagstones-roads')
  scree(ctx,debris)
  sculpture(ctx,crowns)
}

export function harbour(ctx:BakeContext,body:Stone) {
  const granite=new Stone(),slabs=new Stone()
  const g=pose(centre,0,0,wharf)
  for(const s of sides) {
    const frame=g.clone().multiply(pose(s*18,-11.875,quay-63))
    granite.frame=body.frame=frame
    for(const b of [body,granite]) b.block(0,-8,0,25.11,8,17.8,.66,.32)
  }
  const f=g.clone().multiply(pose(0,-11.875,quay-64))
  slabs.frame=body.frame=f
  for(const b of [body,slabs]) b.block(0,-3,-2.11,11.46,3,10.4,.73,.24)
  const path=Array.from({length:24},(_,j):Vec3[]=>{
    const r=126-j*3
    const h=court(r,wharf)
    return [[-5.6,h,r],[5.6,h,r]]
  })
  body.frame=slabs.frame=g
  body.strip(path,1,false)
  slabs.strip(path,.64,false)
  for(const s of sides) {
    const edge=path.map(row=>row[s>0?1:0])
    slabs.strip([edge,edge.map(([x,y,z])=>[x,y-.83,z])],.51,false)
  }
  granite.emit(ctx,'architecture-basalt-quays')
  slabs.emit(ctx,'architecture-basaltPaving')
  const cliff=new Stone()
  cliff.frame=body.frame=pose(-14.9,0,-16,.08)
  for(const s of sides) {
    cliff.block(s*4.79,-1,0,2.23,6.13,3.12,.74,.24)
    cliff.block(s*4.79,4.71,0,2.55,.87,3.51,.82,.16)
    body.block(s*4.79,-1,0,2.36,6.48,3.31)
  }
  cliff.arch(3.69,5.17,3.36,1.83,3.25,.86)
  cliff.arch(3.54,5.17,3.27,.45,3.83,.89)
  body.block(0,7.45,0,8.17,2.15,3.11)
  cliff.emit(ctx,'architecture-basalt-slide')
}
