import { grove } from '../../../src/regions/cuppar-nombo/site.ts'
import { wagons } from '../../../src/regions/nomad-lands/site.ts'
import { places } from '../../../src/regions/rokol/site.ts'
import { banks } from '../../../src/regions/jaren/site.ts'
import { site as sinara, street as benches } from '../../../src/regions/sinara/site.ts'
import { hill,street as plaster } from '../../../src/regions/golthoth/site.ts'
import { basins } from '../../../src/regions/dothur/site.ts'
import { blocks } from '../../../src/regions/teloth/site.ts'
import { houses as bowlHouses,bowl } from '../../../src/regions/oonai/site.ts'
import { roofs,port,landing } from '../../../src/regions/theelys/site.ts'
import { mills } from '../../../src/regions/stethelos/site.ts'
import { pods,port as tree,landing as treePier } from '../../../src/regions/ennon/site.ts'
import { golden,port as zenig,wharf } from '../../../src/regions/aphorat/site.ts'
import type { House } from '../../../src/regions/_kit-west/houses.ts'
import { road,turns } from '../../../src/regions/mt-thorin/site.ts'
import type { Vec3 } from '../../../src/core/frames.ts'

function entries(houses:House[],ground?:(x:number,z:number)=>number) {
  return houses.filter(h=>h.type!==4).map(({x,y,z,a,type})=>{
    function at(d:number):Vec3 {
      const u=x+d*Math.sin(a),v=z+d*Math.cos(a)
      return [u,ground?ground(u,v):y,v]
    }
    const depth=type===1?5:4
    return [at(depth+2.5),at(depth+.58)]
  })
}

export const courses:Record<string,Vec3[][]>={
  rokol:[[[0,0,39],[0,0,-10]],[[-3,0,11],[-15,0,8],[-17,0,-4]],
    ...places.map(([x,z,s,a])=>[6*s,0,-6*s].map((r):Vec3=>[x+r*Math.sin(a),0,z+r*Math.cos(a)])),
  ],
  dothur:[[[0,0,42],[0,0,5],[13,0,1],[13,6,-29],[9,6,-40],[8,12,-64]],
    ...basins.map(([x,z,r,y])=>{
      const a=.2+Math.PI/Math.round(r*.96)
      const at=(d:number,h:number):Vec3=>[x+d*Math.sin(a),h,z+d*Math.cos(a)]
      return [at(r+2.6,y),at(r,y+.6),at(0,y+.4)]
    }),
  ],
  implan:[[[0,0,32],[0,0,-24]],[[-20,0,21],[-10,0,17],[-3,0,-10]]],
  bnazic:[[[0,0,45],[0,0,-53]],[[-3,0,3],[-3,0,-2]]],
  sydathria:[[[0,0,60],[0,0,3],[3,0,3],[3,0,-3],[0,0,-3],[0,0,-60]],[[60,0,0],[3,0,0],[3,0,3],[-3,0,3],[-3,0,0],[-60,0,0]]],
  jaren:[
    ...Array.from({length:9},(_,i):Vec3[]=>[[-16,17,11*(i-4)],[16,17,11*(i-4)]]),
    [[16,17,-51],[16,17,51]],[[-16,17,-51],[-16,17,51]],
    ...entries(banks),
    [[16,17,0],[34,17,0]],[[0,0,47],[0,0,-48]],
  ],
  sinara:[
    [[0,-6,52],[0,6,-48]],
    ...[-17.5,17.5].map((x):Vec3[]=>[[x,-6,51],[x,6,-47]]),
    ...entries(benches,(x,z)=>sinara.terrain!.sample(x,z,0).height),
    ...[-31.8,-8.5,0,22,45].map((z,i):Vec3[]=>[[-33,[6,1.25,0,-2,-6][i],z],[33,[6,1.25,0,-2,-6][i],z]]),
  ],
  narthos:[[[0,0,58],[0,0,-2],[0,0,8],[-9,0,8],[-9,0,-10],[0,0,-10],[0,0,-50]],[[-9,0,8],[10,0,8]]],
  liranian:[[[0,.4,73],[0,2.16,-73]],[[-69,.26,0],[69,.26,0]]],
  'mt-sidrak':[[[0,31.46,280],[0,0,0],[0,-50.5,-280]]],
  'cuppar-nombo':[[[0,.5,53],[0,0,-27]],[[38,0,6.2],[28,.4,6.2],[12.9,4.86,6.2]],
    ...grove.map(([x,z])=>[7,3.6].map((d):Vec3=>{
      const f=1-d/Math.hypot(x,z)
      return [x*f,0,z*f]
    })),
  ],
  golthoth:[[[0,-5,52],[0,5,-49]],
    ...[-18.5,18.5].map((x):Vec3[]=>[[x,-5,50],[x,5,-49]]),
    ...entries(plaster,hill),
    ...[-30,-6,0,19,44].map((z,i):Vec3[]=>[[-36,[5,0,0,0,-5][i],z],[36,[5,0,0,0,-5][i],z]]),
  ],
  oonai:[[[0,bowl(0,74),74],[0,0,-34]], [[18,0,0],[-18,0,0]],[
    [0,0,18],[14,0,13],[18,0,0],[13,0,-13],[0,0,-18],[-13,0,-13],[-18,0,0],[-13,0,13],[0,0,18],
  ],...entries(bowlHouses)],
  teloth:[[[0,0,42],[0,-3.5,-13.81]],
    ...entries(blocks),
    ...[-40,-20,20,40].map((x):Vec3[]=>[[x,0,42],[x,0,-42]]),
    ...[-40,-20,0,20,40].map((z):Vec3[]=>[[-42,0,z],[42,0,z]]),
  ],
  'mt-thorin':[[...Array.from({length:367},(_,i)=>road(turns*(366-i)/366)),[0,0,2]]],
  theelys:[
    [[0,-6.6,port.distance-4.2],[0,-6.6,port.distance-7],[0,.15,landing],[0,.4,landing-4],[0,.4,-41]],
    ...[-31,-10,11,32].flatMap(z=>[-1,1].map((s):Vec3[]=>[[0,.4,z],[s*8,.4,z]])),
    ...[-23.5,23.5].map((x):Vec3[]=>[[x,.4,-36],[x,.4,37]]),
    [[0,.4,-10],[23.5,.4,-10]],...entries(roofs.map(h=>({...h,y:.4}))),
  ],
  'bleak-mountains':[[[0,0,146],[0,0,-11]], [[-95,0,52],[103,0,52]]],
  ossaran:[[[2,0,92],[2,0,-94]],[[-70,0,-6],[60,0,-6]]],
  'ayell-tzarthica':[[[0,0,124],[0,0,-124]]],
  'nomad-lands':[
    [[0,0,36],[0,0,4],[2,0,0],[0,0,-4],[0,0,-32]],
    [[-9,0,7],[6,0,7],[4,0,-13],[-6,0,-13],[-8,0,-1]],
    ...wagons.map(([x,z,a])=>[7.3,4.85].map((d):Vec3=>[x+d*Math.sin(a),0,z+d*Math.cos(a)])),
  ],
  myngar:[
    [[0,48,117],[0,0,9],[0,0,-9],[0,48,-117]],
    [[117,48,0],[9,0,0],[-9,0,0],[-117,48,0]],
    ...Array.from({length:12},(_,j):Vec3[]=>{
      const y=j*4,r=13+j*8
      const side=[[0,r],[7.8,r],[7.8,r-2],[r-2,r-2],[r-2,7.8],[r,7.8]]
      const loop=[...side,...side.map(([x,z])=>[z,-x]),...side.map(([x,z])=>[-x,-z]),...side.map(([x,z])=>[-z,x]),[0,r]]
      return loop.map(([x,z])=>[x,y,z])
    }),
  ],
  stethelos:[
    [[10,0,55],[10,0,-37],[-10,0,-37],[-10,0,55]],
    ...[-27,-5,17,42].map((z):Vec3[]=>[[-26,0,z],[0,.4,z],[26,0,z]]),
    ...[-26,26].map((x):Vec3[]=>[[x,0,43],[x,0,-27]]),
    [[26,0,10],[42,0,10]],...entries(mills),
  ],
  zais:[[[0,0,72],[0,0,-41],[0,-4.5,-62]],[[10,0,72],[10,0,-66]]],
  ennon:[
    [[0,-41.85,tree.distance-4.2],[0,-37.2,treePier],[0,-37.25,252],[0,0,82],[0,.4,73.6],[0,8,35],[0,8,-33]],
    ...[-8,8].map((x):Vec3[]=>[[x,8,33],[x,8,-32]]),
    [[-8,8,0],[23,8,0]],...entries(pods),
  ],
  aphorat:[
    [[0,-7.85,zenig.distance-4.2],[0,-7.875,wharf],[0,-7.875,38],[0,0,18],
      [4,0,8],[4,0,-6],[0,0,-15],[0,14,-81]],
    ...entries(golden),
    ...[[59,-7.875],[41,-7.875],[17,0],[8.5,0],[-15,0],[-34,7],[-48,7],[-64,13.21],[-82,14]].map(
      ([z,y]):Vec3[]=>[[-40,y,z],[40,y,z]]),
    ...[-7,7,-24,24].map((x):Vec3[]=>[[x,-7.875,56],[x,14,-84]]),
  ],
}
