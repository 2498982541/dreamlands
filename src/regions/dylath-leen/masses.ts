import { hash, Lattice, wave } from '../_kit-basalt/lattice.ts'
import { along, atInn, climb, east, indoors, inn, level, lighthouse, lookout, mainStreet, mix, moleAt, room, smooth, stair, streets,
  summit, taverns, town, front, west, type Front } from './plan.ts'

const bell=(t:number)=>Math.exp(-t*t)
// The ranks climb like the pipes of an organ on both sides of the street,
// low above the harbour and behind the gate, highest over the middle.
function rank(x:number,z:number) {
  const pipes=112*bell((x+33)/21)*bell((z-62)/40)+82*bell((x-27)/17)*bell((z-78)/38)+
    58*bell((x-104)/22)*bell((z-62)/44)+56*bell((x+96)/20)*bell((z-48)/34)
  return 21+pipes*(.3+.7*smooth((150-z)/52))
}

const pitch=10.5
function cluster(x:number,z:number) {
  const i=Math.floor(x/pitch), j=Math.floor(z/pitch)
  let first={ d:Infinity,i:0,j:0,x:0,z:0 }, second=Infinity
  for(let m=i-1;m<=i+1;m++) for(let n=j-1;n<=j+1;n++) {
    const u=(m+.15+.7*hash(m,n,31))*pitch, v=(n+.15+.7*hash(m,n,32))*pitch
    const d=Math.hypot(x-u,z-v)
    if(d<first.d) { second=first.d; first={ d,i:m,j:n,x:u,z:v } }
    else if(d<second) second=d
  }
  return { ...first, margin:second-first.d }
}

function building(x:number,z:number,gap:number,chance:number) {
  const c=cluster(x,z), pick=hash(c.i,c.j,33), grade=hash(c.i,c.j,34)
  const envelope=rank(c.x,c.z)
  const main=along(mainStreet,x,z).gap
  let h=7.5+9*grade+.1*envelope+(chance-.5)*2.2
  // Shoulders of a house step down to the cleft between it and the next.
  h*=.66+.34*smooth(c.margin/3)
  if(main<7) h=Math.max(h,13+8*wave(x,z,8,40)+3*chance)
  const r=2.3+2.7*hash(c.i,c.j,35)
  const slim=pick<.17+.42*smooth((envelope-40)/60)
  if(slim) {
    const tall=envelope*(.62+.55*grade), t=c.d/r
    if(t<1) h=Math.max(h,tall*(1-.42*t**1.7)*(.9+.17*chance))
    else h=Math.max(h,tall*.46*Math.exp(-(c.d-r)/1.7)*(.7+.6*chance))
  }
  // Nothing leans over the lanes higher than their neighbours allow.
  if(gap<1.3) h=Math.min(h,main<3 ? 34 : 19)*(.8+.3*chance)
  return h
}

export const bridges=[{ z:15.5, half:2.4, rise:9.4, thick:3.2 },{ z:58, half:2.5, rise:13.5, thick:5 }]
const inRoom=(x:number,z:number)=>{
  for(const t of taverns) {
    const [u,v]=indoors(t,x,z)
    if(Math.abs(u)<5.6 && v>-room.depth-1.8 && v<3) return { t,u,v }
  }
}
export function doorstep(t:Front) { return level(t.z) }

export function lattice() {
  const town=columns()
  town.drain(c=>stair(c.x,c.z).distance<climb.half+.35 || (c.open ? c.floor<=level(c.z)+3.2 : [0,1,2,3,4,5].some(k=>!town.neighbour(c,k))))
  return town
}

const columns=()=>new Lattice([-150,-60,168,330],(x,z,seed)=>{
  const chance=seed(1)
  const m=moleAt(x,z), open=streets(x,z)
  if(z>front-9 && x<-66 && m.gap<9 && (open>=-.15 || m.gap<-.2)) {
    if(m.head<9 && m.gap<.4) {
      const d=Math.hypot(x-lighthouse.x,z-lighthouse.z)
      if(d<6.6) return { floor:m.height,open:false,spans:[[-9,d<3.3 ? 33 : d<4.8 ? mix(27,12,(d-3.3)/1.5)+5*chance : 5+6*chance]] }
    }
    // A parapet towards the open sea, a bare edge to the harbour.
    const outer=m.seaward && z>front+1
    if(m.gap<-.2) return { floor:m.height,open:true,spans:[[-9,m.height+.05*(chance-.5)]] }
    if(m.gap<1.5) return { floor:m.height,open:!outer,spans:[[-9,m.height+(outer ? 1.25+.5*chance : .02)]] }
    if(m.gap>8*wave(x,z,7,41)+1.5) return
    return { floor:m.height,open:false,spans:[[-9,m.height-.6-(m.gap-1.4)*(.75+.5*chance)]] }
  }
  const out=town(x,z), floor=level(z)
  const wet=z>front-7 ? -9 : floor-4
  const s=stair(x,z), rim=Math.hypot(x-lookout.x,z-lookout.z)
  const paved=()=>({ floor,open:true,spans:[[wet,floor+.07*(chance-.5)]] as [number,number][] })

  const [u,v]=atInn(x,z)
  // One low door. Whoever comes by the road should see the gate, not the inn.
  if(Math.abs(u)<1.9 && v>-7.9 && v<=-inn.depth-.2) return { floor,open:true,spans:[[floor-4,floor+.03*(chance-.5)],[floor+2.9+.5*chance,floor+9+5*chance]] }
  if(Math.abs(u)<inn.half+.6 && v>-inn.depth-.2 && v<inn.depth+.3) return { floor,open:false,spans:[[floor-4,floor-.12],[floor+inn.height+.4,floor+12+5*chance]] }
  if((u>-11 && u<6.4 && v>-inn.depth-.5 || Math.abs(u)<4.2 && v>-7.6) && v<inn.depth+3) return { floor,open:false,spans:[[floor-4,floor+9+6*chance]] }

  if(open<-.15 || z>front-3 && x>west-1 && x<east+1 && open<.75) {
    const bridge=bridges.find(b=>Math.abs(z-b.z)<b.half+.4*chance)
    const cell=paved()
    const half=along(mainStreet,x,z)
    if(bridge && half.gap<.5) {
      const u=half.distance/6.6
      cell.spans.push([floor+bridge.rise-3.6*u*u+1.3*chance,floor+bridge.rise+bridge.thick+2*seed(2)])
    }
    return cell
  }
  const tavern=inRoom(x,z)
  if(tavern) {
    const { t,u,v }=tavern, f=doorstep(t)
    const roof=f+room.height
    if(v>.15 && Math.abs(u)<3.8) return { floor:f,open:true,spans:[[f-3,f+.04*(chance-.5)]] }
    if(v<=.15 && v>-room.depth && Math.abs(u)<room.half+.25)
      return { floor:f,open:true,spans:[[f-3,f+.03*(chance-.5)],[roof+.45*chance+(v>-1.2 ? .9 : 0),f+8.6+3.4*chance]] }
    if(v<=.4) return { floor:f,open:false,spans:[[f-4,f+7.4+5*seed(3)]] }
  }
  if(rim<lookout.r) {
    // A step in the middle, for looking over the broken rim.
    const y=summit+(rim<2.9 ? .4 : 0)
    return { floor:y,open:true,spans:[[floor,y+.05*(chance-.5)]] }
  }
  // The turning off the lane, before the first tread.
  if(s.distance<climb.half+.35 && s.height<climb.foot+.1) return paved()
  if(s.distance<climb.half+.35) return { floor:s.height,open:false,spans:[[floor-1,s.height-.55]] }
  if(s.distance<climb.half+2.1 || rim<lookout.r+1.5) {
    // Broken columns for a parapet, and the old tower rising within the turn.
    const y=rim<lookout.r+1.5 ? summit : s.height
    const inside=rim<13 && s.distance<climb.half+2.1 && rim>lookout.r+1.5 && y<summit-9
    return { floor:y,open:false,spans:[[floor-1,y+(inside ? 3+6*chance : rim<lookout.r+1.5 ? .6+.4*chance : 1.05+.4*chance)]] }
  }
  if(rim<15) return { floor,open:false,spans:[[floor-1,Math.max(12,summit-7-4*(rim-lookout.r-1.5)-3*chance)]] }

  if(out<0) {
    let h=building(x,z,open,chance)
    // From the stair and the broken tower the roofs must lie below the eye.
    const view=smooth((z-92)/18)*smooth((20-x)/20)
    h=mix(h,Math.min(h,12+4*chance),view)
    const b=bridges.find(b=>Math.abs(z-b.z)<b.half+1 && Math.abs(x)<12)
    if(b) h=Math.max(h,b.rise+b.thick+6+9*chance)
    // The rock itself breaks off in steps towards the fields.
    h*=mix(.3,1,smooth((-out)/11+.3*(chance-.5)))
    return { floor,open:false,spans:[[wet,floor+Math.max(1.6,h)]] }
  }
  // Living columns come up through the turf round the walls.
  const reach=15*wave(x,z,13,42)
  if(out>reach || open<1.5 || z>front-4) return
  const h=(reach-out)*.62*(.35+chance)-.9
  return { floor:floor-1,open:false,spans:[[floor-9,floor-1+h]] }
})
