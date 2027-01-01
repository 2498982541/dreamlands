import { Matrix4, Vector3 } from 'three'

export interface Capture {
  width: number
  height: number
  ids: Uint32Array
  z: Float32Array
  tone: Float32Array
  world: Matrix4
  projection: Matrix4
}

export function measure(a: Capture,b: Capture) {
  const { width:w, height:h } = a
  const transform = b.world.clone().invert().multiply(a.world)
  const m=a.projection.elements
  const p = new Vector3()
  const taps = [0,-1,1,-w,w]
  let count = 0, mean = 0, squares = 0, energy = 0, motion = 0
  // The trace-weighted normal flow is observable even on a single family
  // of lines, where the two-dimensional optical flow system is singular.
  for (let row=1; row<h-1; row+=16) for (let col=1; col<w-1; col+=16) {
    let xx = 0, yy = 0, xy = 0, xt = 0, yt = 0
    for (let y=row; y<Math.min(h-1,row+16); y++) for (let x=col; x<Math.min(w-1,col+16); x++) {
      const i = x+w*y, id = a.ids[i], d = a.z[i]
      if (!id || taps.some(k => a.ids[i+k]!==id)) continue
      p.set(((x+.5)*2/w-1+m[8])*d/m[0],((y+.5)*2/h-1+m[9])*d/m[5],-d).applyMatrix4(transform)
      const depth = -p.z
      p.applyMatrix4(b.projection)
      const u = (p.x+1)*w/2-.5, v = (p.y+1)*h/2-.5
      if (u<1 || v<1 || u>=w-2 || v>=h-2) continue
      const l = Math.floor(u), t = Math.floor(v), j = l+w*t
      const s = u-l, r = v-t
      function sample(field: Float32Array,k: number) {
        return (1-r)*((1-s)*field[k]+s*field[k+1])+r*((1-s)*field[k+w]+s*field[k+w+1])
      }
      if (taps.some(k => b.ids[j+k]!==id || b.ids[j+w+1+k]!==id)) continue
      if (Math.abs(sample(b.z,j)-depth)>.002+.005*depth) continue
      const delta = sample(b.tone,j)-a.tone[i]
      const dx = .25*(a.tone[i+1]-a.tone[i-1]+sample(b.tone,j+1)-sample(b.tone,j-1))
      const dy = .25*(a.tone[i+w]-a.tone[i-w]+sample(b.tone,j+w)-sample(b.tone,j-w))
      xx += dx*dx
      yy += dy*dy
      xy += dx*dy
      xt += dx*delta
      yt += dy*delta
      mean += delta
      squares += delta*delta
      count++
    }
    if (xx+yy===0) continue
    const angle = .5*Math.atan2(2*xy,xx-yy)
    const lambda = .5*(xx+yy+Math.hypot(xx-yy,2*xy))
    const normal = (xt*Math.cos(angle)+yt*Math.sin(angle))/lambda
    motion += normal*normal*lambda
    energy += lambda
  }
  return { count, displacement: Math.sqrt(motion/energy), contrast: Math.sqrt(squares/count),
    drift: Math.abs(mean/count)*100 }
}
