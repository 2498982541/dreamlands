// Dual contouring: turns the distance field into a mesh whose vertices sit on the edges and corners of the rock.
import { availableParallelism } from 'node:os'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { ops } from './figure.ts'
import { place, solid, strew } from './rock.ts'

const N = 16
const LOW = [-410, -8, -470], HIGH = [410, 925, 372]
export const plates = strew(ops, LOW, HIGH)
/** What the workers are told: the step of the grid and the box to be carved. */
interface Task { step: number; low: number[]; high: number[] }
const grid = ({ step, low, high }: Task) => low.map((v, i) => Math.ceil((high[i] - v) / step / N))

function block(task: Task, bx: number, by: number, bz: number) {
  const { step, low } = task, [nx, ny] = grid(task).map(n => n * N), M = N + 1, half = N * step / 2
  const x0 = low[0] + bx * N * step, y0 = low[1] + by * N * step, z0 = low[2] + bz * N * step
  const local = place(ops, plates, x0 + half, y0 + half, z0 + half, half * 1.75)
  if (Math.abs(solid(local, x0 + half, y0 + half, z0 + half)) > half * 1.75 * 1.4 + 40) return
  const d = new Float32Array(M ** 3)
  let inside = 0
  for (let k = 0, n = 0; k < M; k++) for (let j = 0; j < M; j++) for (let i = 0; i < M; i++, n++)
    if ((d[n] = solid(local, x0 + i * step, y0 + j * step, z0 + k * step)) < 0) inside++
  if (!inside || inside === M ** 3) return
  const stride = [1, M, M * M], sums = new Map<number, Float64Array>(), quads: number[] = []
  const cellId = (i: number, j: number, k: number) => (bx * N + i) + nx * ((by * N + j) + ny * (bz * N + k))
  const p = [0, 0, 0], e = 0.08
  for (let k = 0, n = 0; k < M; k++) for (let j = 0; j < M; j++) for (let i = 0; i < M; i++, n++) for (let a = 0; a < 3; a++) {
    const c = [i, j, k]
    if (c[a] === N || d[n] < 0 === d[n + stride[a]] < 0) continue
    // Where the edge pierces the rock, by false position kept away from the ends.
    p[0] = x0 + i * step; p[1] = y0 + j * step; p[2] = z0 + k * step
    const from = p[a]
    let t0 = 0, t1 = 1, d0 = d[n], d1 = d[n + stride[a]]
    for (let s = 0; s < 5; s++) {
      const t = t0 + (t1 - t0) * Math.max(0.15, Math.min(0.85, d0 / (d0 - d1)))
      p[a] = from + t * step
      const v = solid(local, p[0], p[1], p[2])
      if (v < 0 === d0 < 0) { t0 = t; d0 = v } else { t1 = t; d1 = v }
    }
    p[a] = from + (t0 + (t1 - t0) * d0 / (d0 - d1)) * step
    const [x, y, z] = p
    const g1 = solid(local, x + e, y - e, z - e), g2 = solid(local, x - e, y - e, z + e), g3 = solid(local, x - e, y + e, z - e), g4 = solid(local, x + e, y + e, z + e)
    let gx = g1 - g2 - g3 + g4, gy = -g1 - g2 + g3 + g4, gz = -g1 + g2 - g3 + g4
    const l = Math.hypot(gx, gy, gz) || 1
    gx /= l; gy /= l; gz /= l
    const b = (a + 1) % 3, f = (a + 2) % 3, w = gx * x + gy * y + gz * z
    for (const [u, v] of [[-1, -1], [0, -1], [0, 0], [-1, 0]]) {
      const q = [...c]
      q[b] += u; q[f] += v
      if (q[b] < 0 || q[f] < 0 || q[b] === N || q[f] === N) continue
      const id = q[0] + N * (q[1] + N * q[2])
      let s = sums.get(id)
      if (!s) sums.set(id, s = new Float64Array(16))
      s[0] += gx * gx; s[1] += gx * gy; s[2] += gx * gz; s[3] += gy * gy; s[4] += gy * gz; s[5] += gz * gz
      s[6] += gx * w; s[7] += gy * w; s[8] += gz * w; s[9] += x; s[10] += y; s[11] += z; s[12]++
      s[13] += gx; s[14] += gy; s[15] += gz
    }
    if (c[b] === N || c[f] === N || [bx, by, bz][b] * N + c[b] === 0 || [bx, by, bz][f] * N + c[f] === 0) continue
    const around = [[-1, -1], [0, -1], [0, 0], [-1, 0]].map(([u, v]) => { const q = [...c]; q[b] += u; q[f] += v; return cellId(q[0], q[1], q[2]) })
    if (d[n] >= 0) around.reverse()
    quads.push(...around)
  }
  const ids = new Float64Array(sums.size), points = new Float32Array(sums.size * 3), sharp = new Float32Array(sums.size)
  let n = 0
  for (const [id, s] of sums) {
    const i = id % N, j = Math.floor(id / N) % N, k = Math.floor(id / N / N), m = [s[9] / s[12], s[10] / s[12], s[11] / s[12]], soft = 0.03 * s[12]
    // Least squares for the point on all tangent planes, held softly to the mean of the crossings.
    const A = s[0] + soft, B = s[1], C = s[2], D = s[3] + soft, E = s[4], F = s[5] + soft
    const r = [s[6] + soft * m[0], s[7] + soft * m[1], s[8] + soft * m[2]]
    const c0 = D * F - E * E, c1 = C * E - B * F, c2 = B * E - C * D, det = A * c0 + B * c1 + C * c2
    const v = [
      (c0 * r[0] + c1 * r[1] + c2 * r[2]) / det,
      (c1 * r[0] + (A * F - C * C) * r[1] + (B * C - A * E) * r[2]) / det,
      (c2 * r[0] + (B * C - A * E) * r[1] + (A * D - B * B) * r[2]) / det,
    ]
    const corner = [x0 + i * step, y0 + j * step, z0 + k * step]
    ids[n] = cellId(i, j, k)
    sharp[n] = 1 - Math.hypot(s[13], s[14], s[15]) / s[12]
    // A solution outside its cell is drawn back towards the mean until it lies inside.
    let reach = 1
    for (let a = 0; a < 3; a++) if (v[a] > corner[a] + step) reach = Math.min(reach, (corner[a] + step - m[a]) / (v[a] - m[a])); else if (v[a] < corner[a]) reach = Math.min(reach, (corner[a] - m[a]) / (v[a] - m[a]))
    for (let a = 0; a < 3; a++) points[n * 3 + a] = m[a] + (v[a] - m[a]) * reach
    n++
  }
  return { ids, points, sharp, quads: Float64Array.from(quads) }
}
type Piece = NonNullable<ReturnType<typeof block>>

if (!isMainThread) parentPort!.on('message', ([bx, by, bz]) => parentPort!.postMessage(block(workerData, bx, by, bz)))

export async function contour(step: number, low = LOW, high = HIGH) {
  const task: Task = { step, low, high }, [nx, ny, nz] = grid(task), jobs: number[][] = []
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) jobs.push([i, j, k])
  const pieces: (Piece | undefined)[] = new Array(jobs.length)
  let next = 0
  await Promise.all(Array.from({ length: Math.min(3, availableParallelism()) }, () => new Promise<void>((done, fail) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: task })
    let mine = -1
    const more = () => { if (next < jobs.length) worker.postMessage(jobs[mine = next++]); else { void worker.terminate(); done() } }
    worker.on('message', piece => { pieces[mine] = piece; more() })
    worker.on('error', fail)
    more()
  })))
  const vertex = new Map<number, number>(), position: number[] = [], sharp: number[] = [], index: number[] = []
  for (const piece of pieces) if (piece) for (let i = 0; i < piece.ids.length; i++) {
    vertex.set(piece.ids[i], position.length / 3)
    sharp.push(piece.sharp[i])
    position.push(piece.points[i * 3], piece.points[i * 3 + 1], piece.points[i * 3 + 2])
  }
  const apart = (a: number, b: number) => (position[a * 3] - position[b * 3]) ** 2 + (position[a * 3 + 1] - position[b * 3 + 1]) ** 2 + (position[a * 3 + 2] - position[b * 3 + 2]) ** 2
  for (const piece of pieces) if (piece) for (let i = 0; i < piece.quads.length; i += 4) {
    const [a, b, c, d] = [0, 1, 2, 3].map(k => vertex.get(piece.quads[i + k])!)
    if (a === undefined || b === undefined || c === undefined || d === undefined) continue
    // Fold the quad along the edge of the rock, or else along its shorter diagonal.
    const edge = sharp[a] + sharp[c] - sharp[b] - sharp[d]
    if (Math.abs(edge) > 0.03 ? edge > 0 : apart(a, c) < apart(b, d)) index.push(a, b, c, a, c, d)
    else index.push(a, b, d, b, c, d)
  }
  return { position: new Float32Array(position), index: new Uint32Array(index) }
}
