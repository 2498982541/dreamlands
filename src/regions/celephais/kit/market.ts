import { Vector3, type Matrix4 } from 'three'
import type { Vec3 } from '../../../core/frames.ts'
import type { Arc } from '../../_kit-oukranos/jet.ts'
import { blue, brass, gilt, ivory, sides, tau, Model } from './model.ts'
import { fan, rail, spike, steps } from './ornament.ts'
import type { Material, PartName } from './parts.ts'

const { sin, cos, PI } = Math

export function awning(b: Model, w: number, d: number, h: number, m: Material) {
  const n = Math.round(w/.41)
  for (let i=0;i<n;i++) {
    const silk = i%2 && m!=='cloth-blue' ? ivory : m
    const x = (v: number) => w*((i+v)/n-.5)
    const fall = (v: number) => .29*h-.054*sin(PI*v)
    const edge = (v: number) => h*.089*(1-sin(PI*v))
    for (const s of sides) {
      const side = (t: number) => s>0 ? t : 1-t
      b.patch(silk,4,4,(u,t) => {
        const v=side(t)
        return [x(v),h+(fall(v)-h)*u-.17*h*sin(PI*u),d*(u-.5)]
      })
      b.patch(silk,1,4,(u,t) => {
        const v=side(t)
        return [x(v),fall(v)*(1-u)+edge(v)*u,d/2]
      })
    }
    b.patch(gilt,1,4,(u,v) => [x(v),edge(v)+.044*(1-u),d/2+.006])
  }
  for (const s of sides) b.rod(brass,[s*w*.49,.04,-d*.47],[s*w*.49,h*.27,d*.5],.044,6)
  b.rod(gilt,[-w*.5,h*.27,d*.5],[w*.5,h*.27,d*.5],.045,8)
}

function stall(b: Model, name: PartName) {
  const fish = name==='stall-fish', fruit = name==='stall-fruit'
  b.at(0,1.93,0,0,() => awning(b,3.4,2.55,1.07,fruit ? 'cloth-saffron' : fish ? 'cloth-blue' : 'cloth-red'))
  for (const s of sides) {
    b.box('timber',s*1.51,1.48,-1.13,.14,2.96,.16)
    b.box('timber',s*1.51,1.09,1.12,.14,2.18,.16)
    b.rod(brass,[s*1.51,2.98,-1.13],[s*1.51,2.19,1.17],.062)
  }
  b.box('timber',0,.51,.4,3.2,.98,1.4)
  b.box(brass,0,1,.4,3.29,.13,1.48)
  for (let i=-1;i<=1;i++) {
    const x = i*1.02
    b.box('cloth-red',x,.59,1.14,.99,.81,.06,fish ? 0x286098 : 0xce3437)
    b.repeat(fan,x,.26,1.18,.7)
    b.box('timber',x,1.09,.49,.98,.1,1.27)
    if (fruit) {
      for (let j=-1;j<=1;j++) for (let k=-1;k<=1;k++)
        b.oval('blossom',x+.298*j,1.27+.14*(1-Math.abs(j)),.41+.34*k,.16,.167,.176,8,[0xee1329,0xffb100,0x8ac42f][i+1])
    } else if (fish) {
      for (let j=-1;j<=1;j++) {
        const a = x+j*.28
        b.oval('glass',a,1.22,.51,.123,.11,.43,10,0x6cb2d2)
        b.rod('glass',[a,1.2,.19],[a,1.18,-.073],.028,4,.125)
        b.oval(brass,a+.023,1.283,.83,.034,.034,.034,5)
      }
    } else for (let j=0;j<5;j++) {
      const y = 1.28+.29*Math.floor(j/3), z = .41+.36*(j%3)
      b.rod((['cloth-red','cloth-blue','cloth-saffron'] as const)[(j+i+1)%3],[x-.42,y,z],[x+.42,y,z],.17,9)
      for (const s of sides) b.oval(gilt,x+s*.42,y,z,.024,.129,.13,6)
    }
  }
}

function pot(b: Model, x: number, z: number, r: number, h: number, m: Material) {
  b.turn(m,x,z,[[0,.58],[.08,.62],[.14,.46],[.4,.9],[.66,1],[.82,.63],[.89,.53],[.98,.61],[1,.48],[.94,.43],[.82,.41],[.77,0]]
    .map(([v,w]) => [v*h,w*r]),14)
  for (const [v,w] of [[.065,.63],[.655,1.02],[.97,.62]])
    b.turn(gilt,x,z,[[v*h,w*r],[(v+.03)*h,w*r]],14)
}

export function garland(b: Model, x: number, y: number, z: number, r: number, n: number) {
  for (let i=0;i<n;i++) {
    const a = i*2.4, d = r*Math.sqrt(b.rand())
    const u = x+sin(a)*d, v = y+.15*b.rand()-.35*d, w = z+cos(a)*d
    b.at(u,v,w,a,() => {
      const green = i%3 ? 0x185335 : 0x7fad34
      b.patch('leaf',3,2,(s,t) => [(.024+.2*sin(PI*s))*(t-.5),.32*s-.18+.079*sin(PI*t),s*.13],green)
      b.patch('leaf',3,2,(s,t) => [(.024+.2*sin(PI*s))*(.5-t),.32*s-.18+.079*sin(PI*t),s*.13],green)
      if (i%2) {
        const tint = [0xff2451,0xff7459,0xffeeee,0xed0d32][Math.floor(b.rand()*4)]
        for (let j=0;j<5;j++) b.patch('blossom',2,2,(s,t) => {
          const angle=(j+t)*tau/5, radius=.025+.109*s
          return [sin(angle)*radius,.14+s*(.064+.08*sin(t*PI)),cos(angle)*radius+.052]
        },tint)
        b.oval(gilt,0,.21,.042,.043,.047,.041,4)
      }
    })
  }
}

function fountain(b: Model) {
  b.turn(ivory,0,0,[[0,4.5],[.24,4.5],[.37,4.12],[.86,4.33],[1,4.24],[1,3.95],[.5,3.93]],36)
  b.disc(blue,0,.62,0,4,.08,32)
  b.turn(ivory,0,0,[[.67,1.1],[1,.96],[1.26,.51],[2.4,.31],[2.71,1.46],[3.23,2.21],[3.5,2.22],[3.46,1.93],[3.09,.3],[4.42,.21]],32)
  b.turn(gilt,0,0,[[4.12,.23],[4.34,.42],[4.63,1],[4.72,1.03],[4.76,.81],[4.52,.1]],22)
  b.repeat(spike,0,4.53,0,1.47)
  for (let i=0;i<14;i++) b.at(0,0,0,i*tau/14,() => {
    b.repeat(fan,0,.34,4.3,.59)
  })
}

// The water of the fountain at one placement: a jet from the upper bowl above every second fan.
export function fountainJets(m: Matrix4): Arc[] {
  return Array.from({length:14},(_,i) => ({radius:.045,path:(t: number): Vec3 => {
    const u = t*.995, r = 2.14+1.34*u, a = i*tau/14
    return new Vector3(r*sin(a),3.46+u*1.64-4.42*u*u,r*cos(a)).applyMatrix4(m).toArray()
  }}))
}

function cargo(b: Model) {
  for (const [x,y,z] of [[-.6,0,-.5],[.6,0,-.5],[-.6,0,.5],[.6,0,.5],[-.34,.9,0]]) {
    for (let j=0;j<5;j++) b.box('timber',x,y+.09+j*.18,z,1.16,.173,.96,0xad6329)
    for (const s of sides) {
      b.box(brass,x+s*.39,y+.45,z,.074,.9,1)
      b.rod('timber',[x-.47,y+.06,z+s*.475],[x+.47,y+.83,z+s*.466],.074,4)
    }
  }
}

export function market(b: Model, name: PartName) {
  switch (name) {
    case 'fountain': return fountain(b)
    case 'steps-12': return steps(b,12,3,6,18)
    case 'balustrade-6':
      rail(b,6,0,0,1.2,15)
      for (const s of sides) b.box(ivory,2.76*s,.6,0,.48,1.2,.6)
      return
    case 'planter':
      pot(b,0,0,.9,1.64,ivory)
      return garland(b,0,1.858,0,.705,45)
    case 'urn':
      pot(b,0,0,.6,1.9,blue)
      for (let i=0;i<8;i++) b.at(0,.6,0,i*PI/4,() => b.repeat(fan,0,0,.555,.47))
      return
    case 'lamp':
      b.turn(brass,0,0,[[0,.4],[.14,.4],[.27,.27],[.56,.2],[.74,.092],[2.82,.071],[2.97,.16],[3.15,.35]],12)
      b.turn('glass',0,0,[[3.15,.31],[3.69,.37]],8,0xffde77)
      b.turn(gilt,0,0,[[3.69,.4],[3.78,.39],[4.01,.11],[4.2,0]],12)
      for (let i=0;i<8;i++) b.at(0,0,0,i*PI/4,() => b.rod(gilt,[0,3.1,.32],[0,3.72,.38],.023))
      return
    case 'bench':
      b.box(ivory,0,.46,0,2.4,.16,.8)
      for (const s of sides) {
        b.turn(ivory,s*.89,0,[[0,.31],[.09,.3],[.21,.16],[.4,.3]],17)
        b.rod(brass,[s*1.09,.41,-.29],[s*1.09,.87,-.34],.06)
        b.repeat(fan,s*.87,.53,-.19,.41)
      }
      b.box(blue,0,.69,-.28,2.4,.42,.15)
      b.box(gilt,0,.87,-.27,2.4,.06,.18)
      return
    case 'awning-3': return awning(b,3,1.76,1.2,'cloth-red')
    case 'awning-6': return awning(b,6,2.36,1.5,'cloth-red')
    case 'banner':
      b.disc(brass,-.61,0,0,.085,6.49,10)
      b.repeat(spike,-.61,6.36,0,.64)
      for (const s of sides) b.patch('cloth-red',8,12,(u,v) => {
        const f = s>0 ? v : 1-v
        return [-.61+1.31*f,6.24-u*(2.72-.52*f)+.19*sin(8*f),f*.2*cos(9*f-3*u)]
      })
      return
    case 'crates': return cargo(b)
    case 'jars':
      pot(b,-.525,-.29,.475,1.5,blue)
      pot(b,.47,-.27,.53,1.29,brass)
      return pot(b,.01,.45,.35,1,ivory)
    case 'vine':
      for (let i=0;i<14;i++) {
        const x = 1.31*sin(i*.45), t = .14+i*.414
        b.rod('leaf',[x,t,0],[1.31*sin((i+1)*.45),t+.414,0],.039)
        garland(b,x,t+.06,0,.06,4)
        const side = i%2 ? 1 : -1
        b.rod('leaf',[x,t,0],[x,t+.24,.24*side],.017,4,.007)
      }
      return
    default: return stall(b,name)
  }
}
