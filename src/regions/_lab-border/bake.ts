import { BoxGeometry, type BufferGeometry } from 'three'
import type { Bake } from '../../core/site.ts'
import { colour, join, sheet, studio, turn } from '../_lab-carved/kit.ts'

export const inputs = ['src/regions/_lab-carved/kit.ts']
const { sin, cos, PI } = Math
export const bake: Bake = async ctx => {
  const { show, profile } = studio(ctx)
  const shafts: BufferGeometry[] = [], trim = [], arch = [], caps = []
  for (let i=-4; i<=4; i++) {
    const x = i*24
    shafts.push(turn([[-5,3.7],[3,3.7],[4,3],[6,2.9],[7,2.36],[32,2.09],[34,3.4],[36,3.9]],24).translate(x,0,0))
    trim.push(turn([[4,3.2],[5,3.2],[5.4,2.8],[6,2.8],[6.6,2.62]],24).translate(x,0,0))
    trim.push(turn([[31,2.19],[31.7,2.48],[32,2.2],[33,2.86],[34,3.59],[36,4.1]],24).translate(x,0,0))
    shafts.push(new BoxGeometry(7.6,6.7,7.6).translate(x,54,0))
    const height = i%2===0 ? 12 : 7
    caps.push(turn([[57,4.2],[58,4.6],[61,4.2],[63,3.6],[61+height,.12]],24).translate(x,0,0))
    trim.push(turn([[61+height,.42],[64+height,.87],[65+height,.33],[70+height,.06]],12).translate(x,0,0))
    if (i===4) continue
    arch.push(sheet(38,4,(u,v) => [x+12-11*cos(PI*u),35+11*sin(PI*u)+v*(13-11*sin(PI*u)),2.93]))
    trim.push(sheet(38,2,(u,v) => [x+12-(11+v)*cos(PI*u),35+(11+v)*sin(PI*u),3]))
  }
  show('architecture-pillars',join(shafts),{axis:[0,1,0]})
  show('crowns',join(caps),{axis:[0,1,0]},1,2)
  show('gilt',join(trim),{strata:[0,1,0]},1,1)
  show('arcade',join(arch),'curvature')
  show('entablature',new BoxGeometry(200,4,7).translate(0,49,0),{axis:[1,0,0]})
  const sea = sheet(90,75,(u,v) => [224*(u-.5),.19*sin(109*u+15*v)+.38*sin(185*v),129-250*v])
  show('pool',colour(sea,0x64bbe2),{axis:[1,0,0]})
  profile(new BoxGeometry(200,4,7).translate(0,49,0))
}
