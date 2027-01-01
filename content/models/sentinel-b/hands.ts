import { join, sat, limb, oval, mix } from './stone.ts'
import { fracture } from './rock.ts'

const digits=[
  [-212,532,614,11,4,-1],
  [-186.5,538,642,11.7,2,1],
  [-160,542,657,12,1,2],
  [-134,543,643,11.6,-1,0]
]
const thumb=limb([-141,467,111,23],[-119,495,118,17],[-106,522,116,15],[-100,555,108,14])
const thenar=limb([-156,461,114,21],[-144,478,119,24],[-126,495,117,17])
const heel=limb([-197,461,106,23],[-209,486,104,17],[-213,514,102,14])
const pads=limb([-208,522,106,15],[-159,531,108,17],[-135,531,106,15])
const groove=(d:number,w:number)=>sat(1-Math.abs(d)/w)

function menace(x:number,y:number,z:number){
  let d=Infinity
  for(const [base,lo,hi,r,lean,dz] of digits){
    if(Math.abs(x-base)>28) continue
    const t=sat((y-lo)/(hi-lo))
    const u=x-base-t*lean, v=y-mix(lo,hi,t), w=z-94-dz-6*t*(1-t)+4*t
    const crease=Math.max(groove(t-.374-.002*u,.061),groove(t-.717+.001*u,.052))
    const curve=Math.sqrt(Math.sqrt(u**4+v**4+(.86*w)**4))-r
    const round=Math.sqrt(u*u+v*v+(.86*w)**2)-r
    const relief=(1.15+1.75*sat(w/7))*crease+1.15*t-.42*Math.sin(8*t)
    d=Math.min(d,mix(round,curve,.49)+relief)
  }
  const plane=(Math.sqrt(Math.sqrt(((x+172)/52)**4+((y-488-.13*(x+172))/56)**4+((z-94)/23)**4))-1)*25
  let palm=join(plane,heel(x,y,z),8)
  palm=join(palm,pads(x,y,z),6)
  palm+=2.1*groove(((x+148)/25-Math.round((x+148)/25))*25,6)*sat((y-511)/13)
  palm=join(palm,thenar(x,y,z),6)
  palm=join(palm,thumb(x,y,z)+2.7*groove(y-530+.21*(x+108),6),6)
  if(z>103){
    const head=y-504-.32*(x+176)+7
    const life=x+174-.007*(y-459)**2+1
    const heart=y-513-.19*(x+174)
    const rift=4*Math.max(groove(head,6),1.6*groove(life,5)*sat((520-y)/13)*sat((y-444)/18),groove(heart,4)*sat((x+211)/29))
    palm+=rift*sat((z-103)/12)
  }
  return join(d,palm,4)
}

const knuckles=[
  [66,169,41,203,31,235,13],
  [80,186,77,222,80,247,13],
  [103,182,112,222,116,248,13],
  [126,176,145,216,153,241,12],
  [140,166,172,202,185,224,10]
].map(([x,z,a,b,u,v,r])=>({
  finger:limb([x,62,z,r+6],[a,43,b,r+3],[u,8.5,v,r]),
  u,v,r,a,b
}))

function bearing(x:number,y:number,z:number){
  const palm=oval(x-99,y-60+(z-171)*.38,z-171,60,35,47)
  let digits=Infinity
  for(const {finger,u,v,r,a,b} of knuckles){
    const s=z-v, t=x-u+(v-z)*(u-a)/(v-b)
    const creases=groove(z-b-.37*(y-48)+6,6)+groove(s-.56*(b-v)-.61*(y-25),6)
    const nailY=(y-10)/10
    const q=Math.sqrt(Math.sqrt((t/(r*.64))**4+nailY**4))
    const face=s+.33*(y-10)-r*.71
    const nail=groove(q-1,.34)*3.7-1.3*sat(1-q)
    const d=Math.max(finger(x,y,z)+3.2*creases,face+nail)
    digits=Math.min(digits,d)
  }
  return join(palm,digits,12)
}

export function hands(x:number,y:number,z:number){
  const d=y<130?bearing(x,y,z):menace(x+4,y,z-5)
  return d+fracture(x/12,y/13,z/13)*1.44
}
