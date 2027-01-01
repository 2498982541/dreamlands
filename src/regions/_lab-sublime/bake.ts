import { BoxGeometry, Color, Matrix4, type BufferGeometry } from 'three'
import { strokes } from '../../../tools/bake/strokes/index.ts'
import { random } from '../../core/random.ts'
import type { Bake } from '../../core/site.ts'
import { colour, join, oval, sheet, stroke, studio, tau } from '../_lab-carved/kit.ts'

export const inputs = ['src/regions/_lab-carved/kit.ts']
const { abs, cos, exp, sin } = Math
const vertical = { axis: [0,1,0] } as const
const strata = { strata: [0,1,0] } as const
const gauss = (x: number) => exp(-x*x)
let rand: () => number

function relief(x: number,y: number) {
  const s = abs(x)
  const lid = y-59-.26*s+.011*(s-8)**2
  const mouth = y-39.5-.92*gauss((s-1.4)/1.34)+.067*s
  const cheek = 4.2*gauss((s-13)/7)*gauss((y-52)/5.5)
  const nose = 11.2*gauss(x/(2.6+1.4*gauss((y-47)/2)))*gauss((y-49)/11)/(1+exp((45-y)*2))
  const wings = 2.8*gauss((s-3.6)/1.55)*gauss((y-46)/2)
  const eyes = gauss((s-10)/7)*(-4.6*gauss(lid/3)+2.5*gauss((lid-4.8)/3)+
    2.6*gauss((lid-.99)/1.2)+2.1*gauss((lid+1.34)/.93))
  const lips = gauss(s/7.5)*(3.62*gauss(mouth/2.8)-1.59*gauss(mouth/.56))
  return 11+7.3*gauss(x/19)+4*gauss((y-29)/5)-.017*x*x + cheek + nose + wings + eyes + lips
}

function face() {
  const g = sheet(166,140,(u,v) => {
    const a = u*2-1, x = 29*a
    const chin = 23+abs(a)*23
    const y = chin+v*(90-chin)
    const weather = .063*sin(x*1.15+.75*sin(y*.7))+.18*sin(.46*y)*cos(.41*x)+rand()*.051
    return [x,y,relief(x,y)+weather]
  })
  const sockets: BufferGeometry[] = [], ears: BufferGeometry[] = []
  for (const s of [-1,1]) {
    sockets.push(sheet(46,4,(u,v) => {
      const x = s*10+(u-.5)*15, y = 59+.26*abs(x)-.011*(abs(x)-8)**2+sin(Math.PI*u)*(1.11*v-.46)
      return [x,y,relief(x,y)+.52]
    }))
    sockets.push(oval(0,0,0,1.54,.68,.91).rotateY(s*.43).translate(s*2.7,46.14,relief(2.7,46.14)+.18))
    ears.push(oval(s*27,45,5.4,4.1,20,4,30))
    sockets.push(oval(s*27.6,58,8.52,1.84,4.68,1.29))
    ears.push(stroke([[s*25,28,6],[s*28,28,8],[s*30,40,7],[s*31,56,8],[s*30,64,9],[s*26,65,9],[s*24.2,60,10]],1.27,14))
    ears.push(stroke([[s*27,55,9.7],[s*28,56,10.1],[s*27,59,9.89],[s*28.4,61,9.46]],.72))
  }
  sockets.push(sheet(36,3,(u,v) => {
    const x = 14*u-7, y = 39.5+.92*gauss((abs(x)-1.4)/1.34)-.067*abs(x)+(v-.5)*.53
    return [x,y,relief(x,y)+.4]
  }))
  const orient = (g: BufferGeometry) => g.rotateY(.87).translate(-24,0,11)
  return { mask: orient(g), lobes: orient(join(ears)), dark: orient(join(sockets)) }
}

function rock(x: number,y: number,z: number,w: number,h: number) {
  const a = rand()*9, taper = rand()*.53
  const g = sheet(22,16,(u,v) => {
    const t = tau*u, r = w*(1-taper*v)*(.89+.17*cos(5*t+a)+.07*sin(t*8+3*v)+.17*rand())
    return [x+r*sin(t)+v*w*.26,y+h*v+.41*w*cos(t*3)+.15*w*rand(),z+cos(t)*r]
  })
  return colour(g,({ x,y,z }) => new Color(.55+.17*cos(.28*y-.084*x+sin(z))+.21*rand(),.57+.38*rand(),.69+.25*rand()))
}

export const bake: Bake = async ctx => {
  rand = random('the last hour')
  const { show, profile } = studio(ctx)
  const { mask, lobes, dark } = face()
  colour(mask,({ x,y,z }) => {
    const weather = .54+.2*sin(.64*x+.57*y+sin(.54*z))+.31*rand()
    const frost = gauss((y-72-.21*x+.47*sin(.7*x))*.7)
    return new Color(weather,.43+.35*weather,.78+frost*.21)
  })
  show('the-idol',mask,strata,.93)
  show('ear',lobes,vertical,.77)
  show('eyes',dark,strata,.42,1)
  const wall = sheet(177,113,(u,v) => {
    const x = 91*u-82, y = v*116-19
    const split = .54*x+.09*y+sin(.27*y+.31*x)
    const step = gauss(3*sin(.22*y+.063*x+.12*sin(.5*x)))
    const under = 1/(1+exp((y-31+.18*x)*.7))
    const z = -15-.47*x+under*21 + 3*cos(.21*x+y*.04)+.97*sin(split)+step*.45+rand()*.72
    return [x,y,z]
  })
  colour(wall,({ x,y }) => {
    const seam = gauss(4*sin(.19*y-.063*x))
    return new Color(.47+.5*rand()+seam*.42,.36+.36*rand(),.61+.23*rand())
  })
  show('basalt',wall,vertical,.61)
  show('pillars',join([rock(-25,-20,26,8,44),rock(-48,-24,35,9,78),rock(-4,-12,14,11,34)]),vertical,.67)
  const rift = sheet(60,7,(u,v) => [-65+u*109,-12+.21*rand(),60-100*v])
  show('rift',rift,strata,1,2)
  for (let j=0; j<4; j++) {
    const z = 46+j*j*53
    const ridge = sheet(418,12,(u,v) => {
      const x = 2*u-1
      const h = .08*abs(sin(14*x+j))+.05*abs(cos(23*x+j*2))+.034*cos(47*x)+.022*sin(x*79)+.009*sin(x*385)
      return [x*(110+z),-16+j*4+v*(23+j*5+z*h*.42+2.1*sin(81*x+j)+.68*cos(x*279+2*j)),4*sin(x*42)+22*(1-v)+1.33*sin(61*x+13*v)+1.1*cos(351*x)*v]
    })
    const name = 'peaks-'+j
    const facets = ridge.scale(50/(110+z),.71,1).toNonIndexed()
    facets.computeVertexNormals()
    const geometry = strokes(facets,vertical)
    ctx.mesh({ name, geometry, position: [0,0,-z], ink: 0, tone: .62 },{ repeated: true })
    ctx.place(name,[new Matrix4().makeScale((110+z)/50,1/.71,1)])
  }
  show('ledge',join([rock(16,-4,82,5,33),rock(17,1,73,6,27),rock(27,0,70,7,69)]),vertical,.49)
  const flock = []
  for (let i=0; i<7; i++) {
    const w = .41+.17*rand(), x = 12+rand()*12, y = 37+rand()*8
    flock.push(sheet(12,1,(u,v) => {
      const s = 2*u-1
      return [x+w*s,y+w*(.26*sin(abs(s)*3.8)-.12*abs(s)+v*(.21-.19*abs(s))),16]
    }))
  }
  show('flight',join(flock),strata,.18,1)
  profile(join([boxCliff(),oval(-24,50,0,24,36,18,13)]))
}

function boxCliff() {
  return new BoxGeometry(72,130,30).translate(-43,25,-18)
}
