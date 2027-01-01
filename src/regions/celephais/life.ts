import type { Vec3 } from '../../core/frames.ts'
import type { Group } from '../../life/data.ts'
import { random } from '../../core/random.ts'
import { furniture, type Spot } from './places.ts'
import { offset, type Quarter } from './plan.ts'

const half=Math.PI/2
const row=(x0:number,x1:number,step:number,z:number)=>
  Array.from({length:Math.floor((x1-x0)/step+1.001)},(_,i)=>[x0+i*step,z])

type Stall = { x:number; y:number; z:number; yaw:number }
export const marketStalls:Stall[]=[], fishStalls:Stall[]=[]
for(const side of [-1,1]) {
  for(let i=0;i<6;i++) marketStalls.push({x:side*(12+4.3*i),y:23,z:-70+Math.sin(i)*1.8,yaw:-side*.19})
  for(let i=0;i<5;i++) fishStalls.push({x:side*(18+4.75*i),y:5,z:-16,yaw:0})
}
export const priests=Array.from({length:80},(_,i)=>{
  const row=Math.floor(i/10), side=i%10<5?-1:1
  return {position:[60+side*(2.4+1.46*(i%5)),47.15,-145-2.63*row] as Vec3,yaw:-side*.42}
})
export const walkers:Vec3[][]=[
  [[-2,23,-176],[-2,23,-160],[-2,23,-104],[-2,23,-76],[-2,23,-55],[2,23,-55],[2,23,-76],[2,23,-138],[2,23,-176]],
  [[-36,23,-64.1],[-18,23,-64.1],[-10,23,-64.1],[-9,23,-57],[-10,23,-51],[-36,23,-51],[-39,23,-55],[-39,23,-62]],
  [[-206,23,-88],[-226,23,-88],[-352,23,-88],[-372,23,-88],[-372,23,-83],[-352,23,-83],[-226,23,-83],[-206,23,-83]],
  [[-82,5,-8],[-56,5,-8],[55,5,-8],[82,5,-8],[82,5,-4],[55,5,-4],[-56,5,-4],[-82,5,-4]],
  [[-3,44,-236],[27,44,-236],[63,44,-236],[77,44,-236],[77,44,-249],[54,44,-249],[-3,44,-249]],
  [[-104,23,-74.9],[-96,23,-73.5],[-60,23,-73.4],[-14,23,-73.5],[14,23,-73.6],[42,23,-73.4],[60,23,-73.2],[88,23,-73.4],[90,23,-72.6],[86,23,-71.8],[60,23,-71.7],[42,23,-72.4],[14,23,-72.8],[-14,23,-72.8],[-60,23,-72.4],[-90,23,-72.8]],
  [[-42.5,23,-61.6],[-62,23,-61.8],[-80,23,-61.6],[-82.5,23,-60.3],[-80,23,-59.2],[-62,23,-59],[-42.5,23,-59.4],[-41,23,-60.5]],
  [[113,23,-83.4],[140,23,-83.6],[166,23,-83.4],[169,23,-82],[166,23,-80.6],[140,23,-80.8],[113,23,-80.6],[111,23,-82]],
]
export const berths:Vec3[]=[[-81,0,20],[14,0,22],[30,0,20],[81,0,20],[91,0,72]]

type Townsman='merchant'|'sailor'|'woman-with-jar'|'child'|'camel-driver'|'gardener'|'noblewoman'
type Clip='walk'|'stand'|'talk'|'carry'|'sit'|'sweep'
// The bakers are up at six, the lamps gather the last guests until midnight.
const day=[6.3,20.6] as const, evening=[7.5,23.4] as const, market=[6.8,19.8] as const, night=[20.6,6.3] as const
const folk:Townsman[]=['merchant','woman-with-jar','noblewoman','camel-driver','sailor','woman-with-jar','merchant','gardener']

function who(kind:Townsman,action:Clip,x:number,y:number,z:number,yaw=0,awake:readonly [number,number]=day,count=1):Group {
  return {kind,action,yaw,awake,count,path:[[x,y,z]]}
}
function beside([x,z,yaw=0]:Spot,right:number,front:number):[number,number] {
  const c=Math.cos(yaw),s=Math.sin(yaw)
  return [x+c*right+s*front,z-s*right+c*front]
}

function keepers(stalls:Stall[]):Group[] {
  return stalls.map(({x,y,z,yaw},i)=>({
    kind:i%3?'merchant':'woman-with-jar',action:i%2?'stand':'talk',yaw,awake:market,
    path:[[x-.77*Math.sin(yaw),y,z-.77*Math.cos(yaw)]],
  }))
}

// One keeper behind each counter and, before most, somebody haggling or a
// pair who came to look. Seats at the boards and carpets are taken.
function trade(id:Quarter):Group[] {
  const out:Group[]=[]
  const rng=random(id+' customers')
  const stalls:{y:number;spot:Spot;fresh:boolean}[]=[]
  for(const {y,...parts} of furniture[id]) for(const [name,spots] of Object.entries(parts)) for(const spot of spots as readonly Spot[]) {
    const yaw=spot[2]??0
    if(name.startsWith('stall-')) stalls.push({y,spot,fresh:true})
    if(name==='game-table') for(const s of [-1,1]) {
      const [x,z]=beside(spot,0,1.02*s)
      out.push(who(folk[Math.floor(rng()*8)],'sit',x,y,z,yaw+(s>0?Math.PI:0),evening))
      if(s>0 && rng()<.7) { const [u,v]=beside(spot,-1.15,.2); out.push(who(folk[Math.floor(rng()*8)],'stand',u,y,v,yaw+half,evening)) }
    }
    if(name==='carpet') for(const [r,f,turn] of [[-1.35,-.62,1.1],[1.3,-.7,-1.2],[.05,1.05,Math.PI]]) {
      const [x,z]=beside(spot,r,f)
      out.push(who(folk[Math.floor(rng()*8)],'sit',x,y,z,yaw+turn,evening))
    }
    if(name==='cart') { const [x,z]=beside(spot,-1.5,.3); out.push(who('merchant','talk',x,y,z,yaw-half,market)) }
  }
  const old=id==='celephais'?marketStalls:id==='celephais-quays'?fishStalls:[]
  for(const {x,y,z,yaw} of old) stalls.push({y,spot:[x,z,yaw],fresh:false})
  for(const {y,spot,fresh} of stalls) {
    const yaw=spot[2]??0
    if(fresh) {
      const [x,z]=beside(spot,.2*rng()-.1,-.77)
      out.push(who(rng()<.6?'merchant':'camel-driver',rng()<.6?'talk':'stand',x,y,z,yaw,market))
    }
    const visitors=rng()<.28?0:rng()<.55?1:2
    for(let i=0;i<visitors;i++) {
      const [x,z]=beside(spot,-.7+1.25*i+.4*rng(),1.75+.35*rng())
      out.push(who(folk[Math.floor(rng()*8)],i?'stand':'talk',x,y,z,yaw+Math.PI+(rng()-.5)*.7,market))
    }
  }
  return out
}

const town:Group[]=[
  ...keepers(marketStalls),
  ...trade('celephais'),
  ...priests.map(({position,yaw}):Group=>({kind:'priest',action:'bow',hour:8,yaw,path:[position]})),
  // Out of the bronze gate, down the onyx pavement and round the market.
  {kind:'woman-with-jar',action:'walk',path:walkers[0],count:8,awake:day},
  {kind:'merchant',action:'carry',path:walkers[0],count:5,phase:.193,awake:day},
  {kind:'noblewoman',action:'walk',path:walkers[0],count:4,phase:.07,awake:evening},
  {kind:'camel',action:'walk',path:walkers[0],count:2,phase:.515,awake:day},
  {kind:'camel-driver',action:'walk',path:walkers[0],count:2,phase:.527,awake:day},
  {kind:'camel',action:'walk',path:walkers[0],count:1,phase:.86,awake:day},
  {kind:'child',action:'walk',path:walkers[1],count:4,awake:day},
  {kind:'noblewoman',action:'walk',path:walkers[1],count:3,phase:.21,awake:evening},
  {kind:'merchant',action:'walk',path:walkers[1],phase:.6,awake:night},
  {kind:'woman-with-jar',action:'walk',path:walkers[5],count:5,awake:day},
  {kind:'merchant',action:'carry',path:walkers[5],count:4,phase:.11,awake:day},
  {kind:'noblewoman',action:'walk',path:walkers[5],count:2,phase:.31,awake:evening},
  {kind:'sailor',action:'walk',path:walkers[6],count:5,awake:evening},
  {kind:'child',action:'walk',path:walkers[6],count:3,phase:.13,awake:day},
  {kind:'woman-with-jar',action:'talk',path:[[-4,23,-79]],count:3,awake:day},
  {kind:'merchant',action:'talk',path:[[16,23,-61]],count:4,awake:day},
  {kind:'noblewoman',action:'talk',path:[[32,23,-58]],count:2,awake:evening},
  {kind:'woman-with-jar',action:'talk',path:[[26,23,-65.5]],count:3,awake:day},
  {kind:'child',action:'stand',path:[[20,23,-58]],yaw:1.6,awake:day},
  {kind:'child',action:'stand',path:[[-19,23,-60.5]],yaw:-1.3,awake:day},
  {kind:'child',action:'talk',path:[[-29.6,23,-61]],count:3,awake:day},
  who('woman-with-jar','stand',-22,23,-53.8,Math.PI),who('woman-with-jar','talk',-26,23,-53.7,2.9),
  who('woman-with-jar','stand',26.6,23,-53.9,Math.PI),
  // Evening round the lamps of the pillared street, two watchmen at night.
  {kind:'noblewoman',action:'talk',path:[[3.9,23,-140]],count:2,awake:evening},
  {kind:'merchant',action:'talk',path:[[-4.3,23,-121]],count:3,awake:evening},
  {kind:'camel-driver',action:'talk',path:[[4.2,23,-102]],count:2,awake:day},
  {kind:'merchant',action:'stand',path:[[-5.9,23,-85.6]],yaw:.4,awake:night},
  {kind:'sailor',action:'stand',path:[[5.6,23,-137]],yaw:-1.2,awake:night},
  who('gardener','sweep',-4.4,23,-133,1.1,[6,9.5]),who('gardener','sweep',7,23,-57,.6,[6,10]),
  who('gardener','sweep',-40,23,-57,2.1),who('gardener','sweep',62,23,-70.5,-1,[6,12]),
  // The temple stair, where people sit in the sun above the fountains.
  ...[[51.9,23.42,-74.5,.2],[53,24.3,-76.4,-.3],[67.4,23.85,-75.5,.1],[66.3,26.1,-80,-.2],[52.3,28.1,-84,.4],[54.6,32.3,-93.8,.3],[66.8,34.4,-97.9,-.4],[56.2,36.2,-102.2,.1],[63.9,24.8,-77.8,.3],[55.3,29.3,-87,-.2],[64.6,38.6,-107.8,.2]]
    .map(([x,y,z,yaw],i)=>who(folk[(i*3+2)%8],'stand',x,y,z,yaw,evening)),
  // The wall over the harbour.
  ...row(-82.2,-33,7.2,-45.9).map(([x,z],i)=>who(folk[(i*5+1)%8],i%3?'stand':'talk',x,35.46,z,i%4?.15:-.4,evening)),
  ...row(28,78,8.4,-45.2).map(([x,z],i)=>who(folk[(i*3)%8],'stand',x,35.46,z,.2-.1*i,evening)),
  {kind:'camel-driver',action:'talk',path:[[39,23,-60]],count:2,awake:day},
  {kind:'camel',action:'stand',path:[[41,23,-59]],yaw:-1.2},
  {kind:'camel',action:'kneel',path:[[44,23,-59]],yaw:-.55,hour:15},
  {kind:'camel',action:'stand',path:[[-88.4,23,-65.5]],yaw:1.4},
  {kind:'camel',action:'stand',path:[[-33,23,-56]],yaw:1.32},
  {kind:'camel',action:'stand',path:[[-88.2,23,-55]],yaw:1.9},
  {kind:'cat-grey',action:'sit',path:[[29.1,24,-59]],yaw:1},
  {kind:'cat-black',action:'watch',path:[[-4,23,-113]],yaw:2.1},
  {kind:'cat-white',action:'sit',path:[[-28.1,24,-59]],yaw:-1},
  {kind:'cat-black',action:'sit',path:[[-7.1,23,-150]],yaw:1.4},{kind:'cat-grey',action:'watch',path:[[7.2,23,-97]],yaw:-1.4},
  {kind:'cat-grey',action:'sit',path:[[-12,23.54,-65]],yaw:.4},{kind:'cat-white',action:'watch',path:[[-58,23,-63.4]],yaw:.6},
  {kind:'cat-black',action:'walk',path:[[-80,23,-61],[-66,23,-60],[-50,23,-61.4],[-66,23,-62]],count:2},
  {kind:'gardener',action:'sweep',path:[[45,44,-119]],hour:6},
]

const residents:Record<Quarter,Group[]>={
  celephais:town,
  'celephais-gardens':[
    ...trade('celephais-gardens'),
    {kind:'gardener',action:'walk',path:walkers[4],count:3,awake:day},
    {kind:'woman-with-jar',action:'walk',path:walkers[4],count:4,phase:.14,awake:day},
    {kind:'noblewoman',action:'walk',path:walkers[4],count:3,phase:.3,awake:evening},
    {kind:'noblewoman',action:'talk',path:[[-65,65,-296]],count:2,awake:evening},
    {kind:'noblewoman',action:'talk',path:[[-89,65,-298.6]],count:3,awake:evening},
    {kind:'child',action:'talk',path:[[-40,65,-298.7]],count:3,awake:day},
    {kind:'gardener',action:'sweep',path:[[-79,65,-303.6]],yaw:.6,awake:day},
    {kind:'gardener',action:'sweep',path:[[14,65,-297]],yaw:2,awake:day},
    {kind:'merchant',action:'talk',path:[[27,44,-238.2]],count:3,awake:day},
    {kind:'noblewoman',action:'talk',path:[[-82.5,44,-241]],count:3,awake:evening},
    {kind:'woman-with-jar',action:'talk',path:[[118.5,44,-242]],count:2,awake:day},
    {kind:'child',action:'stand',path:[[129,44,-241]],yaw:-1.7,awake:day},
    {kind:'camel-driver',action:'talk',path:[[-131,44,-238]],count:3,awake:day},
    {kind:'cat-white',action:'sit',path:[[145,87.42,-292.4]]},
    {kind:'cat-black',action:'sit',path:[[-52,65,-299]],yaw:.4},{kind:'cat-grey',action:'watch',path:[[36.9,44,-245]],yaw:.8},
  ],
  'celephais-east':[
    ...trade('celephais-east'),
    {kind:'merchant',action:'talk',path:[[142,23,-79.6]],count:3,awake:day},
    {kind:'woman-with-jar',action:'talk',path:[[137.3,23,-86.2]],count:2,awake:day},
    {kind:'woman-with-jar',action:'walk',path:walkers[7],count:5,awake:day},
    {kind:'merchant',action:'carry',path:walkers[7],count:3,phase:.12,awake:day},
    {kind:'child',action:'walk',path:walkers[7],count:3,phase:.41,awake:day},
    {kind:'camel',action:'walk',path:walkers[7],count:1,phase:.72,awake:day},
    {kind:'gardener',action:'sweep',path:[[152,23,-86.4]],yaw:1.2,awake:day},
    {kind:'cat-grey',action:'sit',path:[[128,23,-87.5]],yaw:.4},{kind:'cat-black',action:'walk',path:[[121,23,-78],[139,23,-79.4],[149,23,-79]]},
  ],
  'celephais-orchards':[
    ...trade('celephais-orchards'),
    {kind:'merchant',action:'walk',path:walkers[2],count:5,awake:day},
    {kind:'woman-with-jar',action:'walk',path:walkers[2],count:5,phase:.05,awake:day},
    {kind:'gardener',action:'carry',path:walkers[2],count:4,phase:.17,awake:day},
    {kind:'camel',action:'walk',path:walkers[2],count:3,phase:.12,awake:day},
    {kind:'camel',action:'walk',path:walkers[2],count:2,phase:.255,awake:day},
    {kind:'camel-driver',action:'walk',path:walkers[2],count:2,phase:.264,awake:day},
    {kind:'noblewoman',action:'walk',path:walkers[2],count:2,phase:.41,awake:evening},
    // The parapet above the ships.
    ...row(-338,-226,9.3,-79.2).map(([x,z],i)=>who(folk[(i*3+1)%8],i%3?'stand':'talk',x,23,z,i%2?.2:-.3,evening)),
    {kind:'child',action:'talk',path:[[-262,23,-91.4]],count:3,awake:day},
    {kind:'sailor',action:'talk',path:[[-300,23,-91.6]],count:3,awake:evening},
    {kind:'merchant',action:'talk',path:[[-152,23,-88.3]],count:3,awake:day},
    {kind:'woman-with-jar',action:'talk',path:[[-161,23,-88]],count:2,awake:day},
    {kind:'camel',action:'stand',path:[[-189.5,23,-81]],yaw:2.4},
    {kind:'camel-driver',action:'stand',path:[[-187.4,23,-81.6]],yaw:-1.2,awake:day},
    {kind:'cat-white',action:'sit',path:[[-131,23,-90]],yaw:.3},{kind:'cat-grey',action:'watch',path:[[-244,23.6,-92.8]],yaw:.2},
  ],
  'celephais-quays':[
    ...keepers(fishStalls),
    ...trade('celephais-quays'),
    {kind:'sailor',action:'carry',path:walkers[3],count:12,awake:day},
    {kind:'woman-with-jar',action:'walk',path:walkers[3],count:7,phase:.16,awake:day},
    {kind:'merchant',action:'walk',path:walkers[3],count:4,phase:.07,awake:evening},
    {kind:'camel',action:'walk',path:walkers[3],count:1,phase:.335,awake:day},
    {kind:'camel-driver',action:'walk',path:walkers[3],count:1,phase:.344,awake:day},
    {kind:'sailor',action:'walk',path:walkers[3],phase:.5,awake:night},
    {kind:'sailor',action:'talk',path:[[-48,5,-5]],count:3},
    {kind:'sailor',action:'talk',path:[[55,5,8]],count:4,awake:evening},
    {kind:'sailor',action:'talk',path:[[-55,5,32]],count:3,awake:day},
    {kind:'sailor',action:'stand',path:[[-58.6,5,26]],yaw:-1.57},
    {kind:'merchant',action:'talk',path:[[-53,5,22]],count:2,awake:day},
    {kind:'merchant',action:'talk',path:[[-23,5,-13.5]],count:3,awake:day},
    // Mending, loading, and the ones who only came to see the galleys.
    ...[-37,34.5,86.5].flatMap(x=>[who('sailor','talk',x-.9,5,-3.9,2.9),who('sailor','stand',x+.8,5,-3.8,-2.8)]),
    ...[-93,-76,-30.5,-19,12.5,28.5,45,66,91].map((x,i)=>who(folk[(i*3+4)%8],i%3?'stand':'talk',x,5,-1.5,i%2?.3:-.25,evening)),
    // Along both arms of the harbour, under the cranes.
    ...[-1,1].flatMap(s=>[{kind:'sailor',action:'talk',path:[[s*113.9,5,14]],count:3,awake:day} as Group,
      {kind:'merchant',action:'talk',path:[[s*114.3,5,43]],count:3,awake:day} as Group,
      who('sailor','carry',s*113.6,5,22,-s*half),who('woman-with-jar','stand',s*111.4,5,38,-s*half,evening),
      who('child','stand',s*111.3,5,26,-s*half),who('sailor','stand',s*116.4,7,84,s*2,evening),who('noblewoman','stand',s*113.2,7,99,-s*1.4,evening)]),
    who('child','stand',-20.2,5,-1.4,.1),who('child','stand',13.6,5,-1.6,-.2),who('child','talk',29.5,5,-1.5,-1.2),
    {kind:'noblewoman',action:'talk',path:[[9.6,5,-9.4]],count:2,awake:evening},
    {kind:'woman-with-jar',action:'talk',path:[[-10,5,-8.9]],count:3,awake:day},
    {kind:'gardener',action:'sweep',path:[[-32,5,-11]],yaw:.8,awake:[6,11]},
    // The harbour steps, on either side of the way up.
    ...[[-7.4,8,.2],[-6.2,8,-.1],[7.1,14,-.2],[7.8,21,.1],[-7.2,27,.3],[-7.9,35,-.2],[6.9,38,.2]]
      .map(([x,k,yaw],i)=>who(folk[(i*5+2)%8],i%3===1?'talk':'stand',x,5+.3*(k+1),-10-(k+.45)*.55,yaw,evening)),
    {kind:'camel',action:'stand',path:[[-49.5,5,-15]],yaw:1.2},
    {kind:'camel',action:'kneel',path:[[65,5,-20.8]],yaw:-1.5,hour:15},
    {kind:'cat-grey',action:'sit',path:[[-30,5,-13]]},
    {kind:'cat-white',action:'watch',path:[[35,5,-14]]},
    {kind:'cat-black',action:'sit',path:[[22.4,5,-13.6]],yaw:3},{kind:'cat-grey',action:'watch',path:[[-25,5,-3.6]],yaw:2},
    {kind:'cat-white',action:'walk',path:[[17,5,-12.6],[27,5,-13],[36,5,-12.4],[27,5,-11.9]],count:2},
    {kind:'gull',action:'glide',path:[[-93,14,24],[-24,23,3],[81,18,38],[12,8,51]],count:13},
    {kind:'gull',action:'glide',path:[[-52,23,139],[46,9,109],[85,11,33],[-24,14,61]],count:9},
  ],
}

export function population(id:Quarter) {
  const [ox,,oz]=offset(id)
  return residents[id].map(g=>({...g,path:g.path.map(([x,y,z]):Vec3=>[x-ox,y,z-oz])}))
}
