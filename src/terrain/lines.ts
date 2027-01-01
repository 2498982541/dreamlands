import { random } from '../core/random.ts'

export function inlets(ring: number[]) {
  const rng = random('coast/' + ring[0] + '/' + ring[1])
  const points: number[] = []
  function divide(x: number, z: number, u: number, v: number) {
    const dx = u - x, dz = v - z, d = Math.hypot(dx, dz)
    if (d < 3) {
      points.push(x, z)
      return
    }
    const f = (rng() - .5) * Math.min(.36, 10 / d)
    const a = (x + u) / 2 + dz * f, b = (z + v) / 2 - dx * f
    divide(x, z, a, b)
    divide(a, b, u, v)
  }
  for (let i = 0; i < ring.length; i += 2) {
    const k = (i + 2) % ring.length
    divide(ring[i], ring[i + 1], ring[k], ring[k + 1])
  }
  return points
}

// The channel carve and the ribbon use the same meanders and grades.
export function channel(line: number[]) {
  const points: number[] = []
  for (let i = 0; i < line.length - 3; i += 3) {
    const dx = line[i + 3] - line[i], dz = line[i + 4] - line[i + 1]
    const d = Math.hypot(dx, dz)
    const n = Math.ceil(d / 3)
    for (let j = 0; j < n; j++) {
      const t = j / n
      const f = Math.sin(2 * Math.PI * t) * Math.sin(Math.PI * t) * Math.min(.065, 4 / d)
      points.push(line[i] + t * dx + dz * f, line[i + 1] + t * dz - dx * f, line[i + 2] + t * (line[i + 5] - line[i + 2]))
    }
  }
  return points.concat(line.slice(-3))
}

// Round corners without swinging the road out into the river.
export function road(line: number[]) {
  const path = line.slice(0,2)
  for (let i=2; i<line.length-2; i+=2) {
    const x = line[i], z = line[i+1]
    const a = line[i-2]-x, b = line[i-1]-z, c = line[i+2]-x, d = line[i+3]-z
    const left = Math.min(.22,2/Math.hypot(a,b)), right = Math.min(.22,2/Math.hypot(c,d))
    for (let j=0; j<=6; j++) {
      const u = left*(1-j/6)**2, v = right*(j/6)**2
      path.push(x+a*u+c*v,z+b*u+d*v)
    }
  }
  return path.concat(line.slice(-2))
}
