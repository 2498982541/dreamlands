import harbours from '../../../content/world/harbours.json' with { type: 'json' }
import { at } from './plan.ts'

export function harbour(name:keyof typeof harbours) {
  const [x,,z]=at(name),[i,j]=harbours[name]
  return {yaw:Math.atan2(i-x,j-z),distance:Math.hypot(i-x,j-z)}
}
