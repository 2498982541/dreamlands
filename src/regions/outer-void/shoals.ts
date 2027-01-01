import { Matrix4, Vector3 } from 'three'
import { random } from '../../core/random.ts'

export const names=['lurker','caperer','blind-hand']
export const brush=[-959,101.4,-24.2] as const

// Southwest is downstage when travelling west. Leave the vertical
// approaches from Kadath and the moon clear through the middle.
export function shoals() {
  const roll=random('shoals in the aether')
  const near=[
    [1890,1470,201,5],[1560,866,474,13],[1221,723,147,4],
    [946,378,391,12],[697,360,-216,7],[214,279,226,8],
    [-167,81,149,4],[-594,233,250,9],[-771,10,-362,12],
    [-1481,88,310,11],[-1930,64,135,4],[-2453,114,267,7],
    [-187,14,-120,6],[-162,-861,1220,4],[-272,-2148,2201,8],
    [-212,-8,501,7],[335,-331,932,9],[185,122,-453,12],
  ]
  // The last hooks pass the near gunwale at y 83, z -2.55.
  const hand=new Matrix4().makeRotationX(.65).multiply(new Matrix4().makeRotationY(Math.PI))
  const forms:Matrix4[][]=[[],[],[hand.setPosition(...brush)]]
  near.forEach(([x,y,z,r],i)=>{
    const m=new Matrix4().makeRotationX(roll()*5).multiply(new Matrix4().makeRotationY(roll()*6))
    m.scale(new Vector3(r,r*(.58+roll()),r)).setPosition(x,y,z)
    forms[i%2].push(m)
  })
  return forms
}
