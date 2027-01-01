import { Box3, DoubleSide, Line3, MathUtils, Ray, Vector3, type Vector3Like } from 'three'
import type { ExtendedTriangle, MeshBVH } from 'three-mesh-bvh'
import type { Placement } from '../core/coordinates.ts'
import type { FrameId, Vec3 } from '../core/frames.ts'
import { gangway } from '../vehicles/galley.ts'
import type { Hull } from '../vehicles/yard.ts'
import type { Vehicle } from './vehicles.ts'
import { afloat } from './navigation.ts'
import { deckBody, plankHeight } from '../terrain/decks.ts'
import { site as serannian } from '../regions/serannian/site.ts'
import type { Actor } from '../life/motion.ts'
import type { Terrain } from '../terrain/index.ts'

export interface Solid extends Placement {
  frame: FrameId
  radius: number
  colliders: MeshBVH[]
  stream?: { collisionReady: boolean }
}

const radius = .31
const stature = 1.96 // the dreamer's 1.85 m and the hood
const maxStep = .5
export const wade = 1.15

function heel(frame:FrameId,p:Vector3) {
  return radius+Math.max(p.y,plankHeight(frame,p.x,p.y,p.z,radius)+.001)
}

export function transferPoint(p:Vector3,from:Vector3Like,goal:Vector3Like,t:number,lip?:Vector3Like) {
  if (!lip) {
    p.lerpVectors(from,goal,MathUtils.smoothstep(t,0,1))
    // A hop into a low saddle. The shantak's flank is climbed.
    p.y += .37*Math.sin(Math.PI*t)*(1-MathUtils.smoothstep(Math.abs(goal.y-from.y),1.5,4))
    return p
  }
  const u = Math.abs(2*t-1)
  const end = t<.5 ? from : goal
  p.lerpVectors(lip,end,u)
  p.y = lip.y+(end.y-lip.y)*u**1.35+.10*(1-u)
  return p
}

export class Contact {
  terrain: Terrain
  solids: Solid[]
  cameraSolids: Solid[]
  bodies: Actor[]=[]
  // Pushes a body out of the trunks and boulders of the open land, which have no triangles.
  fend?: (frame: FrameId,p: Vector3,girth: number) => void
  grounded = false
  holds = 0
  held = false
  private moored = new Map<Vehicle,Solid>()
  private changed = false
  private clearance = radius
  private girth = radius
  private stature = stature
  private offset = new Vector3()
  private bow = new Vector3()
  private stern = new Vector3()
  private box = new Box3()
  private segment = new Line3()
  private ray = new Ray()
  private a = new Vector3()
  private b = new Vector3()
  private old = new Vector3()
  private target = new Vector3()
  private lifted = new Vector3()
  private normal = new Vector3()
  private wall = false
  private lip = 0
  private localY = 0
  private probe = false
  private blocked = false
  private callbacks = {
    intersectsBounds: (box: Box3) => this.box.intersectsBox(box),
    intersectsTriangle: (tri: ExtendedTriangle) => {
      const d = tri.closestPointToSegment(this.segment,this.a,this.b)
      if (d>=this.clearance-1e-7) return false
      if (this.probe) return true
      this.changed = true
      const n = this.normal.subVectors(this.b,this.a).normalize()
      if (n.y>.65) this.grounded = true
      else if (n.y>-.6) {
        // A ramp edge is already walkable. Its highest vertex may be many metres away.
        const y = Math.abs(tri.getNormal(this.offset).y)
        if (y<.65 || y>.9999) {
          this.wall = true
          this.lip = Math.max(this.lip,Math.max(tri.a.y,tri.b.y,tri.c.y)+this.localY)
        }
      }
      this.segment.start.addScaledVector(n,this.clearance-d)
      this.segment.end.addScaledVector(n,this.clearance-d)
      return false
    },
  }

  constructor(terrain: Terrain,solids: Solid[]) {
    this.terrain = terrain
    this.cameraSolids = this.solids = solids.slice()
  }

  // Stationary decks use the rig pivot. The travelling deck has its own local Contact.
  moor(v:Vehicle,near:boolean) {
    const solid=this.moored.get(v)
    if (near && !solid) {
      const deck={frame:v.frame,origin:v.position.toArray(),yaw:v.yaw,radius:27,colliders:[gangway(v.kind).collider]}
      this.moored.set(v,deck)
      this.solids.push(deck)
      if (this.cameraSolids!==this.solids) this.cameraSolids.push(deck)
    } else if (!near && solid) {
      this.moored.delete(v)
      this.solids.splice(this.solids.indexOf(solid),1)
      if (this.cameraSolids!==this.solids) this.cameraSolids.splice(this.cameraSolids.indexOf(solid),1)
    }
  }

  ground(frame: FrameId,p: Vector3) {
    const g = this.terrain.sample(frame,p.x,p.z)
    const y = plankHeight(frame,p.x,p.y,p.z)
    return y>g.height ? { ...g,height:y,ground:'planks',normal:[0,1,0] as const } : g
  }

  private cast(frame: FrameId,p: Vector3,to?: Vector3,clearance=to ? radius : this.girth,tunnel?: MeshBVH[],solids=this.solids) {
    this.clearance = clearance
    this.wall = this.blocked = false
    this.probe = !!to
    this.lip = -Infinity
    const { start,end } = this.segment
    if (tunnel) {
      start.copy(p)
      end.copy(to!)
      this.box.makeEmpty().expandByPoint(start).expandByPoint(end).expandByScalar(radius)
      for (let i=0; i<tunnel.length; i++) {
        if (tunnel[i].shapecast(this.callbacks)) { this.blocked = true; break }
      }
      return
    }
    const deck = deckBody(frame)
    if (deck) {
      this.changed = false
      this.localY = 0
      start.copy(p)
      if (to) end.copy(to)
      else {
        end.copy(p).y += this.stature-clearance
        start.y = heel(frame,p)-radius+clearance
      }
      this.box.makeEmpty().expandByPoint(start).expandByPoint(end).expandByScalar(clearance)
      this.blocked = deck.shapecast(this.callbacks)
      if (this.blocked) return
      if (this.changed) p.set(start.x,end.y-this.stature+clearance,start.z)
    }
    for (let i=0; i<solids.length; i++) {
      const s = solids[i]
      if (frame!==s.frame || !s.colliders.length) continue
      const x = p.x-s.origin[0], z = p.z-s.origin[2], reach = s.radius+(to ? p.distanceTo(to) : 0)+clearance
      if (x*x+z*z>reach*reach) continue
      const c = Math.cos(s.yaw), sn = Math.sin(s.yaw)
      this.changed = false
      this.localY = s.origin[1]
      start.set(x*c-z*sn,p.y-s.origin[1],x*sn+z*c)
      if (to) {
        const dx = to.x-s.origin[0], dz = to.z-s.origin[2]
        end.set(dx*c-dz*sn,to.y-s.origin[1],dx*sn+dz*c)
      } else {
        start.y += clearance
        end.copy(start).y += this.stature-2*clearance
      }
      this.box.makeEmpty().expandByPoint(start).expandByPoint(end).expandByScalar(clearance)
      for (let j=0; j<s.colliders.length; j++) {
        if (s.colliders[j].shapecast(this.callbacks)) {
          this.blocked = true
          return
        }
      }
      if (this.changed) p.set(s.origin[0]+start.x*c+start.z*sn,s.origin[1]+start.y-clearance,s.origin[2]+start.z*c-start.x*sn)
    }
  }

  // On a slope the bottom sphere touches off-axis. Cast from above the exit
  // so a rider can step onto a higher landing or a mesh replacing the field.
  floor(frame:FrameId,p:Vector3,rise:number,drop:number,heel=radius,solids:Iterable<Solid>=this.solids) {
    const {ray}=this
    ray.direction.set(0,-1,0)
    let top=-Infinity
    for (const solid of solids) {
      if (solid.frame!==frame || !solid.colliders.length) continue
      const x=p.x-solid.origin[0], z=p.z-solid.origin[2]
      if (x*x+z*z>solid.radius*solid.radius) continue
      const c=Math.cos(solid.yaw), s=Math.sin(solid.yaw)
      ray.origin.set(x*c-z*s,p.y+rise-solid.origin[1],x*s+z*c)
      for (const tree of solid.colliders) {
        const depth=rise+drop+heel
        const hit=tree.raycastFirst(ray,DoubleSide,0,depth)
        if (!hit) continue
        const up=Math.abs(hit.face!.normal.y)
        if (up>.65) top=Math.max(top,p.y+rise-hit.distance+heel*(1/up-1))
        // At overlapping landings a steep ramp end can hide the horizontal paving.
        else for (const h of tree.raycast(ray,DoubleSide,hit.distance,depth)) {
          const y=Math.abs(h.face!.normal.y)
          if (y>.65) top=Math.max(top,p.y+rise-h.distance+heel*(1/y-1))
        }
      }
    }
    return top
  }

  surface(frame:FrameId,p:Vector3) {
    const g=this.ground(frame,p)
    const planks=this.floor(frame,p,.4,.6,0,this.moored.values())
    if (planks>g.height || g.ground==='planks') return 'planks'
    return this.floor(frame,p,.4,.6,0)>g.height+.03 || g.excluded ? 'stone' : g.ground
  }

  // Ray from the eye's column, so a bridge or a roof wins over the land below.
  below(frame:FrameId,p:Vector3) {
    const q=p.clone(), g=this.ground(frame,p)
    q.y=Math.max(g.excluded ? -Infinity : g.height,this.floor(frame,p,.01,60000))
    if (Number.isFinite(q.y) && this.clear(frame,q) && !this.enclosed(frame,q,false,true)) return q
  }

  stepBack(frame:FrameId,p:Vector3,v:Vector3) {
    const away=new Vector3(-v.x,0,-v.z).normalize()
    const q=new Vector3(), start=p.clone().setY(p.y+1)
    for (const d of [.84,.56,.28,0]) {
      q.copy(p).addScaledVector(away,d)
      const g=this.ground(frame,q)
      q.y=Math.max(g.excluded ? -Infinity : g.height,this.floor(frame,q,.5,.5)+.001)
      if (Math.abs(p.y-q.y)<=.5 && this.clear(frame,q) && !this.enclosed(frame,q,false,true) &&
          !this.occluded(frame,start,this.offset.copy(q).setY(q.y+1))) return q.toArray()
    }
  }

  support(frame:FrameId,p:Vector3) {
    const g=this.ground(frame,p)
    return Math.max(g.excluded ? -Infinity : g.height,this.floor(frame,p,1.5,1.5))
  }

  // Remove only the inward component. Preserve speed for the instant the BVH arrives.
  private slide(frame: FrameId,p: Vector3,old: Vector3,margin: number) {
    for (let i=0; i<this.solids.length; i++) {
      const s = this.solids[i]
      if (!s.stream || s.stream.collisionReady || s.frame!==frame) continue
      const x = old.x-s.origin[0], z = old.z-s.origin[2], r = s.radius+margin
      const dx = p.x-s.origin[0], dz = p.z-s.origin[2]
      if (dx*dx+dz*dz>=r*r) continue
      const d = Math.hypot(x,z)
      if (!d) continue
      const inward = (dx*x+dz*z)/d
      if (inward>=d) continue
      const scale = (Math.min(r,d)-inward)/d
      p.x += x*scale
      p.z += z*scale
      this.held = true
    }
  }

  crossing(v:Vehicle,shore:Vector3) {
    if (v.mode!=='aboard') return
    const {gangway:[x,y,z],hull} = gangway(v.kind)
    const c = Math.cos(v.yaw), s = Math.sin(v.yaw)
    const lateral=(shore.x-v.position.x)*c-(shore.z-v.position.z)*s
    if (Math.abs(lateral)<hull.beam) return
    const side = lateral>0 ? x : -x
    return new Vector3(side*c+z*s,y,z*c-side*s).add(v.position)
  }

  clear(frame:FrameId,p:Vector3) {
    const g=this.ground(frame,p)
    if (!g.excluded && p.y<g.height-1e-6) return false
    this.cast(frame,this.offset.copy(p).setY(heel(frame,p)),this.lifted.copy(p).setY(p.y+stature-radius))
    return !this.blocked
  }

  transfer(frame:FrameId,from:Vector3,goal:Vector3,lip?:Vector3) {
    const length = lip ? 2*Math.max(from.distanceTo(lip),goal.distanceTo(lip)) : from.distanceTo(goal)
    const n = 2*Math.max(1,Math.ceil(length/.08))
    for (let i=0; i<=n; i++) {
      const q = transferPoint(this.target,from,goal,i/n,lip)
      if (!this.clear(frame,q)) return false
    }
    return true
  }

  sail(p: Vector3,v: Vector3,dt: number,yaw: number,heading: number,hull:Hull) {
    const {bow,stern,beam}=hull
    const reach=Math.max(bow,stern)
    const n = Math.ceil((v.length()*dt+reach*Math.abs(heading-yaw))/.4)
    this.held = false
    for (let i=1; i<=n; i++) {
      const a = yaw+(heading-yaw)*i/n, sin = Math.sin(a), cos = Math.cos(a)
      const q = this.target.copy(p).addScaledVector(v,dt/n)
      this.slide('surface',q,p,reach)
      const axis = this.offset.set(sin,0,cos)
      const water = this.terrain.water('surface',q.x,q.z)
      this.bow.copy(q).setY(q.y+.64).addScaledVector(axis,beam-bow)
      this.stern.copy(q).setY(q.y+.64).addScaledVector(axis,stern-beam)
      this.cast('surface',this.bow,this.stern,beam)
      if (this.blocked || !water || !afloat(this.terrain,q.x,q.z,sin,cos,hull)) {
        v.setScalar(0)
        return yaw+(heading-yaw)*(i-1)/n
      }
      p.copy(q).y = water.level
    }
    if (this.held) this.holds++
    return heading
  }

  occluded(frame:FrameId,origin:Vector3,target:Vector3) {
    const {ray} = this
    const length = origin.distanceTo(target)
    ray.origin.copy(origin)
    ray.direction.subVectors(target,origin).normalize()
    if (deckBody(frame)?.raycastFirst(ray,DoubleSide,0,length)) return true
    for (const solid of this.solids) {
      if (solid.frame!==frame) continue
      const [x,y,z] = solid.origin
      const a = origin.x-x, b = origin.z-z, reach = solid.radius+length
      if (a*a+b*b>reach*reach) continue
      const c = Math.cos(solid.yaw), s = Math.sin(solid.yaw)
      ray.origin.set(a*c-b*s,origin.y-y,a*s+b*c)
      const dx = target.x-origin.x, dz = target.z-origin.z
      ray.direction.set(dx*c-dz*s,target.y-origin.y,dx*s+dz*c).normalize()
      for (const tree of solid.colliders) if (tree.raycastFirst(ray,DoubleSide,0,length)) return true
    }
    return false
  }

  boom(frame: FrameId,origin: Vector3,dir: Vector3,length: number,tunnel?: MeshBVH[]) {
    const q = this.target
    if (!tunnel) for (let i=.35; i<=length+.35; i+=.35) {
      q.copy(origin).addScaledVector(dir,Math.min(i,length))
      const g = this.ground(frame,q)
      if (!g.excluded && q.y<g.height+radius) { length = Math.max(.3,i-.35); break }
    }
    this.cast(frame,origin,q.copy(origin).addScaledVector(dir,length),radius,tunnel,this.cameraSolids)
    if (!this.blocked) return length
    // Pressed into a corner the body lies a little deeper than its radius. A thinner ray still finds the way out.
    this.cast(frame,origin,q.copy(origin),radius,tunnel,this.cameraSolids)
    const girth = this.blocked ? .22 : radius
    let lo = 0, hi = length
    for (let i=0; i<9; i++) {
      const mid = (hi+lo)*.5
      this.cast(frame,origin,q.copy(origin).addScaledVector(dir,mid),girth,tunnel,this.cameraSolids)
      if (this.blocked) hi = mid
      else lo = mid
    }
    return lo
  }

  private depth(frame:FrameId,x:number,z:number) {
    return frame==='surface' ? this.terrain.depth(x,z) : this.terrain.water(frame,x,z)?.depth ?? -Infinity
  }

  // Dry terrain may be inside masonry. Stand on the paving and check the whole hood.
  private landing(frame:FrameId,p:Vector3) {
    const g=this.ground(frame,p)
    const top=this.floor(frame,p,stature,stature)
    p.y=Math.max(g.excluded ? -Infinity : g.height,top)
    if (!Number.isFinite(p.y) || (this.terrain.water(frame,p.x,p.z)?.level ?? -Infinity)>p.y) return false
    return this.clear(frame,p)
  }

  openFooting(frame:FrameId,p:Vector3,openSky:boolean) {
    if (!this.landing(frame,p)) return false
    const g=this.ground(frame,p)
    if (!g.excluded && p.y<=g.height+.05 && g.normal[1]<.86) return false
    const eye=p.clone().add(new Vector3(0,1.2,0))
    const end=eye.clone()
    if (openSky && this.occluded(frame,eye,end.add(new Vector3(0,12,0)))) return false
    let exits=0
    for (const [x,z] of [[3,0],[-3,0],[0,3],[0,-3]]) {
      end.copy(p).add(new Vector3(x,0,z))
      if (!this.landing(frame,end) || Math.abs(end.y-p.y)>1) continue
      end.y+=1.2
      if (!this.occluded(frame,eye,end) && ++exits===2) return true
    }
    return false
  }

  retreat(frame:FrameId,p:Vector3,v:Vector3,last?:Vec3) {
    const q=new Vector3()
    if (last && q.set(...last).distanceToSquared(p)<16**2 &&
        this.clear(frame,q) && !this.enclosed(frame,q,false,true)) return q
    // A save already inside a pocket has no approach to retrace.
    const heading=Math.atan2(v.x,v.z)
    for (let r=0;r<=6;r++) {
      const count=Math.max(1,r*8)
      for(let i=0;i<count;i++) {
        const a=heading+i*2*Math.PI/count
        q.set(p.x+r*Math.sin(a),p.y,p.z+r*Math.cos(a))
        if (this.landing(frame,q) && Math.abs(q.y-p.y)<=stature && !this.enclosed(frame,q,false,true)) return q
      }
    }
  }

  shore(frame:FrameId,{x,z}:Vector3,refuge:Vec3) {
    const safe = new Vector3(...refuge)
    this.landing(frame,safe)
    const candidate = new Vector3()
    let best = Math.hypot(safe.x-x,safe.z-z)
    const inland=this.depth(frame,x,z)<=-.1
    // Search out along each bearing only as far as the nearest known dry foothold.
    for (let i=0; i<64; i++) {
      const a = i*Math.PI/32, dx = Math.sin(a), dz = Math.cos(a)
      const dry = (d:number) => {
        const depth = this.depth(frame,x+dx*d,z+dz*d)
        return Number.isFinite(depth) && depth<=-.1
      }
      let lo = 0
      while (lo<best) {
        let hi = Math.min(best,lo+Math.max(1,lo/12))
        if (dry(hi)===inland) { lo = hi; continue }
        while (hi-lo>.1) {
          const mid = (lo+hi)/2
          if (dry(mid)!==inland) hi = mid
          else lo = mid
        }
        const d=inland ? lo : hi
        const u = x+d*dx, v = z+d*dz
        const g = this.terrain.sample(frame,u,v)
        if (g.normal[1]>=.86 && !g.excluded && this.landing(frame,candidate.set(u,g.height,v))) {
          safe.copy(candidate)
          best = d
          break
        }
        if (inland) break
        lo = hi+1
      }
    }
    return safe
  }

  enclosed(frame:FrameId,p:Vector3,air:boolean,walking:boolean,body?:{radius:number;height:number}) {
    const probe = new Contact(this.terrain,this.solids)
    const q = new Vector3(), v = new Vector3()
    for (let i=0; i<(air ? 10 : 8); i++) {
      const a = Math.PI*i/4
      q.copy(p)
      probe.grounded = this.grounded
      for (let k=0; k<24; k++) {
        if (i<8) v.set(3.2*Math.sin(a),air ? 0 : -.16,3.2*Math.cos(a))
        else v.set(0,i===8 ? 3.2 : -3.2,0)
        probe.move(frame,q,v,1/60,air,walking,body)
        if (q.distanceToSquared(p)>.25) return false
      }
    }
    return true
  }

  move(frame: FrameId,p: Vector3,velocity: Vector3,dt: number,air: boolean,walking=false,body={ radius,height:stature },jumping=false) {
    this.girth = body.radius
    this.stature = body.height
    this.held = false
    // Less than a radius per advance, including a terminal-speed fall.
    const steps = Math.max(1,Math.ceil(velocity.length()*dt/.19))
    const h = dt/steps
    for (let i=0; i<steps; i++) {
      const supported = this.grounded && !air
      this.grounded = false
      const old = this.old.copy(p)
      p.addScaledVector(velocity,h)
      this.fend?.(frame,p,body.radius)
      this.slide(frame,p,old,radius)
      let g = this.ground(frame,p)
      if (supported && !g.excluded && p.y-g.height<.36 && g.normal[1]<.86) {
        // Average over the stance so an 8 m diagonal cannot flip the slide each tick.
        const y = (x: number,z: number) => this.ground(frame,this.offset.set(x,p.y,z)).height
        const x = y(p.x-.5,p.z)-y(p.x+.5,p.z), z = y(p.x,p.z-.5)-y(p.x,p.z+.5)
        const grade = Math.hypot(x,z)
        if (grade>Math.tan(40*Math.PI/180) && Number.isFinite(grade)) {
          const along = (velocity.x*x+velocity.z*z)/grade
          const slide = Math.max(0,Math.min(3,(grade-.83)*8)-along)/grade
          p.x += x*slide*h
          p.z += z*slide*h
          g = this.ground(frame,p)
        }
      }
      if (walking && supported && g.height>=p.y-.36) {
        const water = this.terrain.water(frame,p.x,p.z)
        if (water && water.level-g.height>wade) {
          const {x,z} = old
          const a = this.depth(frame,x+.25,z)-this.depth(frame,x-.25,z)
          const b = this.depth(frame,x,z+.25)-this.depth(frame,x,z-.25)
          const d = Math.hypot(a,b)
          if (d>0) {
            const nx = a/d, nz = b/d
            const inward = Math.max(0,velocity.x*nx+velocity.z*nz)
            velocity.x -= inward*nx
            velocity.z -= inward*nz
            // Keep the tangential motion, with a millimetre of room on a curved bank.
            p.x = x+velocity.x*h-.001*nx
            p.z = z+velocity.z*h-.001*nz
          }
          if (!d || this.depth(frame,p.x,p.z)>wade) { p.x=x; p.z=z }
          g = this.ground(frame,p)
        }
      }
      const rise = g.height-old.y
      // Where a ramp runs out on the ground, the foot stays on the ramp until its end.
      const over = supported && walking && g.height<p.y-.03 && g.height>=p.y-.36 &&
        this.floor(frame,p,.12,p.y-g.height)>g.height+.01
      if (!g.excluded && !over && g.height>=p.y-(supported ? .36 : 0)) {
        const d = Math.hypot(p.x-old.x,p.z-old.z)
        let steep = rise>maxStep || (air && rise>d*1.12)
        if (supported && frame!=='threshold' && d>0 && rise>d*1.12 && !steep) {
          // A step levels off beyond its lip. A steep hillside continues rising.
          const k = .5/d
          steep = this.terrain.sample(frame,p.x+(p.x-old.x)*k,p.z+(p.z-old.z)*k).height>old.y+maxStep
        }
        if (steep && supported && walking) {
          // At a crease, the averaged downhill direction can itself point uphill.
          // Keep the part of the stride that leads to level or lower ground.
          const x=this.ground(frame,this.offset.set(p.x,old.y,old.z))
          const z=this.ground(frame,this.offset.set(old.x,old.y,p.z))
          if (Math.min(x.height,z.height)<=old.y && Math.min(x.height,z.height)>=old.y-.36) {
            if (x.height<z.height) p.z=old.z
            else p.x=old.x
            g=x.height<z.height ? x : z
            steep=false
          }
        }
        if (steep) {
          p.x = old.x
          p.z = old.z
          const retained = this.ground(frame,p)
          if (!retained.excluded && p.y<=retained.height) {
            p.y = retained.height
            this.grounded = true
          }
        } else {
          p.y = g.height
          this.grounded = true
        }
      }
      this.target.copy(p)
      this.cast(frame,p)
      if (supported && this.wall && this.lip-old.y<=maxStep+1e-6 && this.lip>old.y) {
        const q = this.lifted.copy(this.target)
        const lip = this.lip
        q.y = lip
        this.cast(frame,q)
        if (!this.wall && Math.abs(q.y-lip)<1e-6) {
          p.copy(q)
          this.grounded = true
        }
      }
      const sky=walking && frame===serannian.frame && Math.abs(old.y-serannian.origin[1])<serannian.radius &&
        (old.x-serannian.origin[0])**2+(old.z-serannian.origin[2])**2<serannian.radius**2
      if (supported && walking && !this.grounded && velocity.y<=0) {
        // Start above the join so a ramp flush with the landing stays under the heel.
        const y=this.floor(frame,p,.04,maxStep)
        if (y<=old.y+.035 && y>old.y-maxStep) {
          // A rounded heel still resting on the lip should lower vertically,
          // without a sideways impulse from the riser.
          const foot=this.bow.copy(p).setY(y)
          if (this.clear(frame,foot)) p.y=y
          else {
            let low=y
            for (let k=0;k<6;k++) {
              foot.y=(low+p.y)*.5
              if (this.clear(frame,foot)) p.y=foot.y
              else low=foot.y
            }
          }
          this.grounded=true
        }
      }
      // A quay side can slide the capsule back onto a higher part of the bank.
      if (!p.equals(this.target)) {
        const floor = this.ground(frame,p)
        if (!floor.excluded && p.y<floor.height-1e-6) {
          if (p.y<this.target.y-1e-7 || floor.height-old.y>maxStep) p.copy(old)
          else {
            p.y = floor.height
            this.grounded = true
          }
        }
      }
      // The rounded heel still touches a lip after its centre has gone over.
      // Require support under every walking substep, including the open gangways.
      if (sky && !jumping && this.floor(frame,p,maxStep,maxStep)<p.y-maxStep &&
          (supported || this.floor(frame,old,maxStep,maxStep)>=old.y-maxStep) &&
          this.floor(frame,p,maxStep,stature,radius,this.moored.values())===-Infinity) {
        // Keep the tangential component at the long marble edges, including parapet tops.
        const {x,z}=p
        p.copy(old)
        for (const axis of ['x','z'] as const) {
          p[axis]=axis==='x' ? x : z
          if (p[axis]!==old[axis] && this.floor(frame,p,maxStep,maxStep)>=p.y-maxStep && this.clear(frame,p)) break
          p[axis]=old[axis]
        }
        this.grounded=true
      }
      if ((this.grounded && velocity.y<0) || (p.y<this.target.y-1e-7 && velocity.y>0)) velocity.y = 0
      // On a steep face the heel can arrest a fall without a walkable normal.
      else if (walking && velocity.y<0 && p.y>this.target.y+1e-7) velocity.y=Math.min(0,(p.y-old.y)/h)
    }
    if (this.held) this.holds++
  }
}
