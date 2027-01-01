import { mapToFrame } from '../../core/coordinates.ts'
import type { Vec3 } from '../../core/frames.ts'
import type { LightProfile, RealmStyle } from '../../core/site.ts'
import { clamp, mix, smooth } from '../../terrain/field.ts'

// The last ledge stands on the mapped point, 480 m above the sea.
export const level = 480
export const origin: Vec3 = mapToFrame('surface',.5375,.8992,level)
export const realm: RealmStyle = {
  id:'sublime', inks:[0x8a8582,0x5a5655,0x9d9792], paper:0xe1ad89, shadowFloor:.02,
}
export const light: LightProfile = {
  name:'Ngranek', time:{mode:'clock'}, sky:true, sun:true,
  direct:0xffd2a4, ambient:0x7a7896, horizon:0xb79a94, hazeDistance:9300,
}

// The god looks west of south, into the last sun and past whoever comes round the spur.
export const face = { x:-181, z:-390, chin:-50, crown:270, fx:-.4226, fz:.9063 }

// East, height and south along the way up, from the end of the road by the ruins to the ledge.
const stations: Vec3[] = [
  [639.69,-460.4,-413.86],[700,-444,-372],[588,-404,-306],[704,-362,-240],[586,-322,-172],[690,-284,-110],[608,-248,-36],
  [566,-214,72],[470,-174,152],[350,-134,168],[230,-95,124],[122,-52,78],[44,-13,30],[13,-.5,8],[0,0,0],
].map(([x,y,z]) => [x,y,z] as Vec3)

function spline(points: Vec3[]) {
  const out: Vec3[] = []
  for (let i=1; i<points.length; i++) {
    const b=points[i-1], c=points[i], a=points[i-2] ?? b, d=points[i+1] ?? c
    const n=Math.ceil(Math.hypot(c[0]-b[0],c[2]-b[2])/4)
    for (let k=i===1 ? 0 : 1; k<=n; k++) {
      const t=k/n, u=t*t, v=u*t
      const at=(j: 0|2) => .5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*u+(3*b[j]-a[j]-3*c[j]+d[j])*v)
      out.push([at(0),b[1]+(c[1]-b[1])*t,at(2)])
    }
  }
  return out
}
export const route = spline(stations)
export const along = [0]
for (let i=1; i<route.length; i++) along.push(along[i-1]+Math.hypot(route[i][0]-route[i-1][0],route[i][2]-route[i-1][2]))
export const length = along.at(-1)!
// Short level rests between the pulls, and none of the kinks of a straight ramp.
for (const [i,p] of route.entries()) {
  const fade=smooth(along[i]/30)*smooth((length-along[i]-20)/30)
  route[i]=[p[0],p[1]+fade*(1.4*Math.sin(along[i]*.071)+.4*Math.sin(along[i]*.19)),p[2]]
}
export function way(m: number): Vec3 {
  let i=1
  while (i<along.length-1 && along[i]<m) i++
  const t=clamp((m-along[i-1])/(along[i]-along[i-1])), a=route[i-1], b=route[i]
  return [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
}
// Below this the path crosses soil, above it the bare rock is one carved mesh.
export const bare = along[route.findIndex(p => p[2]>-44 && p[0]<640)]

// Edge of the abyss. The mountain lies to the right of it.
// x, z, height of the brink, steepness of the rock above it and of the drop.
type Brink = readonly [x: number,z: number,y: number,rise: number,fall: number]
const west: Brink[] = [
  [0,-13,38,5,7],[8,-34,92,4.6,6],[20,-80,150,3.8,5],[34,-160,205,3.4,5],[34,-250,300,4,7],
  [-10,-362,330,5.4,11],[-80,-430,318,5,12],[-150,-472,305,4.2,12],[-238,-494,290,3.4,11],
  [-335,-462,262,2.6,7],[-425,-372,190,2.4,4],[-545,-270,30,2,3],[-690,-180,-210,1.5,2.4],[-840,-120,-450,1,1.6],
]
const brinks: Brink[] = [
  [900,-20,-385,.5,1.6],[742,-26,-300,.6,2.2],[654,-24,-258,1.2,3],
  ...route.filter((_,i) => along[i]>=bare && i%3===0 && length-along[i]>8).map(([x,y,z]): Brink => {
    const near=smooth((190-Math.hypot(x,z))/160)
    return [x,z,y,mix(2.5,5.4,near),mix(3.2,6,near)]
  }),
  [0,0,0,7,7],[-13,-2,0,7,7],...west,
]

const crest: Vec3[] = [[80,900,-440],[175,420,-150],[250,165,25],[420,50,52],[548,-45,4]]
export const lava: readonly (readonly [number,number])[] = [
  [-255,-300],[-190,-215],[-118,-130],[-150,-20],[-108,90],[-30,190],[96,262],[212,352],[372,344],[498,268],[640,214],
]
export const magma = -419

function lattice(x: number,z: number) {
  const n=Math.imul(x,374761393)+Math.imul(z,668265263), m=Math.imul(n^(n>>>13),1274126177)
  return ((m^(m>>>16))>>>0)/2147483648-1
}
// Value noise in -1..1.
export function grain(x: number,z: number) {
  const i=Math.floor(x), j=Math.floor(z), a=x-i, b=z-j
  const u=a*a*(3-2*a), v=b*b*(3-2*b)
  const p=lattice(i,j), q=lattice(i+1,j), r=lattice(i,j+1), s=lattice(i+1,j+1)
  return p+(q-p)*u+(r-p)*v+(p-q-r+s)*u*v
}
const wave = (x: number,z: number) => grain(x/83,z/83)+.55*grain(x/37+9,z/37)
const detail = (x: number,z: number) => .6*grain(x/17,z/17)+.35*grain(x/7,z/7+31)
export function toLine(points: readonly (readonly [number,number])[],x: number,z: number) {
  let best=Infinity
  for (let i=1; i<points.length; i++) {
    const [a,b]=points[i-1], u=points[i][0]-a, v=points[i][1]-b
    const t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v))
    best=Math.min(best,(x-a-t*u)**2+(z-b-t*v)**2)
  }
  return Math.sqrt(best)
}
const flat = route.map(([x,,z]) => [x,z] as const)
const pieces = route.slice(1).map(([x,y,z],i) => {
  const [a,h,b]=route[i], u=x-a, v=z-b
  return {a,h,b,u,v,rise:y-h,inv:1/(u*u+v*v),i}
})
const squares = new Map<number,typeof pieces>()
for (const p of pieces) for (let i=Math.floor(p.a/32)-2;i<=Math.floor(p.a/32)+2;i++) for (let j=Math.floor(p.b/32)-2;j<=Math.floor(p.b/32)+2;j++) {
  const k=i+4096*j
  if (!squares.has(k)) squares.set(k,[])
  squares.get(k)!.push(p)
}
// Nearest point of the way. Beyond some fifty metres the answer is only "far".
export function trail(x: number,z: number) {
  let best=1e6, height=0, at=0
  for (const {a,h,b,u,v,rise,inv,i} of squares.get(Math.floor(x/32)+4096*Math.floor(z/32)) ?? []) {
    const t=clamp(((x-a)*u+(z-b)*v)*inv)
    const d=(x-a-t*u)**2+(z-b-t*v)**2
    if (d<best) { best=d; height=h+t*rise; at=mix(along[i],along[i+1],t) }
  }
  return {d:Math.sqrt(best),height,at}
}

// Half the width of the shelf. It pinches at the corners and opens on the last ledge.
export function shelf(at: number) {
  return at<bare ? 1.7 : 1.95+.45*Math.sin(at*.043)+.25*Math.sin(at*.13)+2.2*smooth((at-length+50)/40)
}
export const perch = {x:-5,z:-1.5,r:10}

const edges = brinks.slice(1).map(([c,d,k,up,down],i) => {
  const [a,b,h,rise,fall]=brinks[i], u=c-a, v=d-b, l=Math.hypot(u,v)
  return {a,b,u,v,l,h,dh:k-h,rise,dr:up-rise,fall,df:down-fall,width:i>2 && i<brinks.length-west.length-1 ? 2.4 : 0}
})
const bounds = [-830,-805,870,690] as const
export function mountain(x: number,z: number,base: number) {
  const margin=Math.min(x-bounds[0],z-bounds[1],bounds[2]-x,bounds[3]-z)
  let near=Infinity, across=0, side=1, limit=Infinity, brink=-Infinity
  let wall={k:0,rise:0,fall:0}
  for (const {a,b,u,v,l,h,dh,rise,dr,fall,df,width} of edges) {
    const t=clamp(((x-a)*u+(z-b)*v)/(l*l)), dx=x-a-t*u, dz=z-b-t*v, r=Math.sqrt(dx*dx+dz*dz), y=h+dh*t
    const cross=(u*dz-v*dx)/l
    if (r<near-1e-6 || r<near+1e-6 && Math.abs(cross)>across) {
      near=r; across=Math.abs(cross); side=cross>0 ? 1 : -1
      wall={k:y,rise:rise+dr*t,fall:fall+df*t}
    }
    const e=Math.max(0,r-width)
    // Only the brink itself binds the rock. Farther in the summit rises freely.
    limit=Math.min(limit,y+(rise+dr*t)*e+.045*e*e)
    brink=Math.max(brink,y-(fall+df*t)*e)
  }
  const w=wave(x,z), g=detail(x,z)
  const px=x-crest[0][0], pz=z-crest[0][2], r=Math.hypot(px,pz), a=Math.atan2(pz,px)
  const ribs=Math.sin(a*7+.9*Math.sin(r*.011))+.5*Math.sin(a*17+r*.017)+.27*Math.sin(a*31-r*.03)
  const reach=r*(1+1.05*smooth(-pz/Math.max(1,r)*1.25)-.06*ribs)
  const cone=900-2.72*Math.min(reach,190)-1.32*clamp((reach-190)/260)*260-.98*Math.max(0,reach-450)
  let body=cone
  for (let i=1; i<crest.length; i++) {
    const [p,h,q]=crest[i-1], u=crest[i][0]-p, v=crest[i][2]-q
    const t=clamp(((x-p)*u+(z-q)*v)/(u*u+v*v)), d=Math.hypot(x-p-t*u,z-q-t*v)
    body=Math.max(body,mix(h,crest[i][1],t)-1.12*d*(1+1.4*smooth(-(z+425)/Math.max(1,r)*1.3)))
  }
  // Gullies run down from the summit between ribs that no two are alike.
  const c=px/Math.max(1,r), q=pz/Math.max(1,r), bent=.3*grain(x/110,z/110)
  const gully=Math.abs(grain(c*2.7+bent+r/900,q*2.7+bent))+.5*Math.abs(grain(c*7+2*bent,q*7+r/330+9))
  const crag=smooth(r/160+.2)*(150*gully-66+17*g)
  // The apron below the shoulder, where trees still find soil.
  const apron=Math.max(-466,-460+.567*(z+414))+5*g+1.7*Math.max(0,556-x)+.02*Math.max(0,556-x)**2+crag*smooth((536-x)/70)-.5*Math.max(0,x-716)+2.4*w
  let y: number
  const floor=mix(base,magma+9+6*w+Math.max(0,96*(grain(x/71+3,z/58)+.4*grain(x/24,z/21))-27)+
    22*smooth((x-420)/260)+5*g,smooth((margin-10)/190))
  if (side<0) y=Math.max(floor,brink+5*g)
  else {
    // Beds dip gently. Each breaks back into a tread and a riser.
    const bed=(limit<body ? limit : body)+.13*x-.09*z, tier=26+7*w
    const step=tier*(Math.floor(bed/tier)+smooth((bed/tier-Math.floor(bed/tier)-.42)/.58))
    y=Math.min(limit,mix(body,body+.72*(step-bed),smooth((near-9)/30)))+1.8*g*smooth((near-8)/20)
    y+=crag*smooth((near-16)/110)
    y=Math.min(y,apron)
  }
  const channel=toLine(lava,x,z)
  const bottom=mix(magma,Math.max(floor,magma+2.4),smooth((channel-15-3*g)/22))
  if (side<0 && y<magma+90) y=mix(magma,Math.max(y,magma+2.4),smooth((channel-15-3*g)/22))
  const raw=y
  const {d,height,at}=trail(x,z), half=shelf(at)
  y=mix(height,y,smooth((d-half)/(at<bare ? 13 : 2.6)))
  const ledge=Math.hypot(x-perch.x,z-perch.z)
  y=mix(0,y,smooth((ledge-perch.r)/2.4))
  // The mapped point keeps its level through the eight metre grid as well.
  if (Math.max(Math.abs(x),Math.abs(z))<9 && z<3 && x<9) y=ledge<perch.r+1 ? 0 : y
  // The shore of Yath and the road beside it keep their own ground.
  const shore=Math.max(smooth((-432-z)/70)*smooth((x-520)/60),smooth((x-742)/70)*smooth((-70-z)/60))
  y=mix(base,y,smooth(margin/70)*(1-shore))
  return {y,raw,d,at,channel,margin,bottom,body,out:-side*near,...wall}
}

// Ground that the carved rock replaces, as a distance inside its border.
const wall: (readonly [number,number])[] = west.slice(0,13).map(([x,z]) => [x,z])
const climb = flat.filter((_,i) => along[i]>=bare)
// The hidden side is carved up to the summit, and so is what stands before the brink.
function behind(x: number,z: number) {
  let near=Infinity, side=1
  for (let i=1; i<wall.length; i++) {
    const [a,b]=wall[i-1], u=wall[i][0]-a, v=wall[i][1]-b, t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v))
    const r=Math.hypot(x-a-t*u,z-b-t*v)
    if (r<near) { near=r; side=u*(z-b)-v*(x-a) }
  }
  return side>0 ? Math.min(236-near,210-x,x+738,z+752,8-z) : Math.max(40-near,Math.min(150-near,-14-z,x+738))
}
export function carved(x: number,z: number) {
  const u=(x-face.x)*-face.fz-(z-face.z)*-face.fx, f=(x-face.x)*face.fx+(z-face.z)*face.fz
  return Math.max(36-toLine(climb,x,z),behind(x,z),Math.min(236-Math.abs(u),112-f,f+150))
}

export function relief(x: number,z: number,base: number) {
  const {y,channel,d,at}=mountain(x,z,base)
  const high=y+22*wave(x,z)
  const excluded=carved(x,z)>17
  // Loose stones and herbs are strewn on the map of the ground. A road stays free of them.
  const ground=excluded || d<shelf(at) ? 'road' : channel<26 || z>-40 || x<520 ? high>190 ? 'snow' : 'basalt' :
    high< -340 && grain(x/12,z/9)>.08 ? 'meadow' : 'stone'
  return {height:y,ground,wetness:.2,excluded}
}
export const patch = {bounds,priority:9,feather:0,sample:relief}

// Mouths in the cliff, from the foot of the bare rock to the last ledge:
// distance along the way, height above it, radius, depth.
export const caves: readonly (readonly [number,number,number,number])[] = [
  [bare+58,5.2,2.2,15],[bare+150,3.7,2.9,20],[bare+176,13,1.7,12],[bare+268,4.4,2.5,17],
  [bare+352,9,3.1,22],[bare+398,3.9,2,14],[bare+470,5.6,3.3,24],[bare+548,12,2.2,16],
]
