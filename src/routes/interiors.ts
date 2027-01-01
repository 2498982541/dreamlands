import type { FrameId, Vec3 } from '../core/frames.ts'
import { plus, type Places } from './path.ts'

interface Interior {
  frame: FrameId
  entry: Vec3
  exit: Vec3
  width: number
  height: number
}

export function interiors(find: Places): Record<string,Interior> {
  const port = find('dylath-leen')
  const tower = find('koth')
  return {
    'dylath-inn': {
      frame:'surface',entry:plus(port,-12,0,5),exit:plus(port,-12,0,-5),width:4.6,height:4.9,
    },
    'tower-of-koth': {
      frame:'underworld',entry:plus(tower,0,0,19),exit:tower,width:10,height:14,
    },
  }
}
