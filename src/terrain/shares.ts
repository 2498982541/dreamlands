import { grids } from './field.ts'

// Circles of oil and of clear shallow water, each a little wider than its paint reaches.
const special = [[1056,1744,812],[1090,1560,762],[1200,895,802]] as const

const texel = 32, turn = Math.PI/8
const { minX, minZ, width, height } = grids.surface

// In which of sixteen directions round the eye the ground needs its full program: where the
// country turns dark, and round Celephais. A block of the ring belongs to the direction of
// its middle and reaches a quarter radian over it.
export function shares(regions: Uint8Array) {
  const columns = width/4, rows = height/4, base = new Uint8Array(columns*rows)
  // printShare() begins at a tenth, 115.3 here. The map is read between its texels.
  for (let j = 0; j<rows; j++) for (let i = 0; i<columns; i++) if (regions[4*(j*columns+i)+3]<116)
    for (let b = Math.max(0,j-1); b<=Math.min(rows-1,j+1); b++) base.fill(1,b*columns+Math.max(0,i-1),b*columns+Math.min(columns,i+2))
  for (const [x,z,r] of special) for (let j = Math.floor((z-r-minZ)/texel); j<=(z+r-minZ)/texel; j++) for (let i = Math.floor((x-r-minX)/texel); i<=(x+r-minX)/texel; i++)
    if (Math.hypot(minX+(i+.5)*texel-x,minZ+(j+.5)*texel-z)<r+texel*.71) base[j*columns+i] = 1
  // Every ring asks a map in which it covers some sixteen cells.
  const maps = [{ side:texel, columns, rows, cells:base }]
  while (maps.at(-1)!.side<4096) {
    const { side, columns:n, rows:m, cells } = maps.at(-1)!, a = Math.ceil(n/2), b = Math.ceil(m/2), next = new Uint8Array(a*b)
    for (let j = 0; j<m; j++) for (let i = 0; i<n; i++) next[(j>>1)*a+(i>>1)] |= cells[j*n+i]
    maps.push({ side:2*side, columns:a, rows:b, cells:next })
  }
  return (x: number, z: number, level: number, out: Uint8Array) => {
    const { side, columns, rows, cells } = maps[Math.max(0,Math.min(maps.length-1,level-2))]
    const step = 2**level, inner = level ? 30*step : 0, outer = 66*step
    out.fill(0)
    const range = (v: number, low: number, n: number) => Math.min(n-1,Math.max(0,Math.floor((v-low)/side)))
    const left = range(x-outer,minX,columns), right = range(x+outer,minX,columns)
    for (let j = range(z-outer,minZ,rows); j<=range(z+outer,minZ,rows); j++) for (let i = left; i<=right; i++) {
      if (!cells[j*columns+i]) continue
      const dx = minX+(i+.5)*side-x, dz = minZ+(j+.5)*side-z
      if (Math.max(Math.abs(dx),Math.abs(dz))+side/2<inner) continue
      const far = Math.hypot(dx,dz)
      if (far<side) { out.fill(1); return }
      const half = Math.asin(side*.71/far)+.25, angle = Math.atan2(dz,dx)
      for (let s = Math.floor((angle-half)/turn); s<=Math.floor((angle+half)/turn); s++) out[(s+16)%16] = 1
    }
  }
}
