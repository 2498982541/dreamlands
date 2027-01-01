// The gilded scroll of the stern: two rolls that wind into one eye, leaves fanning between them, and the staff of the streamer.
import { Shape, ball, both, curve, lathe, lerp, move, smooth, sweep, circle, table, along, type P, type V } from './kit.ts'
import { hull, scrollCrop, sheet } from './measures.ts'

const wide = 0.52
/** Both rolls in the enlarged stern of the sheet, from the hull to the eye, with their half thickness there. */
const outer: P[] = [[440, 850], [330, 822], [230, 762], [165, 680], [143, 570], [155, 460], [210, 360], [300, 293], [420, 262], [530, 285], [612, 345], [645, 430], [622, 512], [560, 555], [490, 545], [445, 500], [448, 450], [482, 425]]
const inner: P[] = [[545, 640], [470, 595], [408, 530], [388, 455], [425, 390], [495, 368], [560, 398], [580, 450], [555, 495], [515, 490]]

/** The scroll stands on the flanks of the hull and leaves them where it is wider. */
const face = (z: number, y: number) => {
  const { sheer } = hull.sheer(z), x = y < sheer[1] + 0.02 && z > sheet(158, 0)[0] ? hull.half(z, y) : 0
  return Math.max(wide, x) + 0.06 * Math.exp(-(((x - wide) / 0.12) ** 2))
}

/** Place on the lower or upper wale, where a roll leaves the hull. */
const wale = (x: number, depth: number): P => { const { keel, sheer, band, length } = hull.sheer(sheet(x, 0)[0]), t = depth * band / length; return [lerp(sheer[0], keel[0], t), lerp(sheer[1], keel[1], t)] }

function roll(points: P[], depth: number, from: number, to: number, out: number) {
  const line = curve([wale(238, depth), wale(212, depth), ...points.map(p => scrollCrop(...p))], 2), n = line.length - 1, thick = table([[0, 0.05], [5, from], [n, to]])
  return sweep('gold', line.map(([z, y], i): V => [face(z, y) + out - 0.075 * (1 - smooth(0, 5, i)), y, z]), i => circle(8, thick(i)), () => [1, 0, 0], { crease: 70 })
}

/** Leaf of the fan between the rolls: hollow, with a raised rim. */
function lobe(root: P, tip: P, width: number) {
  const shape = Object.assign(new Shape(), { crease: 50 }), [a, b] = [scrollCrop(...root), scrollCrop(...tip)], l = Math.hypot(b[0] - a[0], b[1] - a[1])
  const d: P = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], outline = table([[0, 0.12], [0.35, 0.5], [0.7, 0.98], [0.86, 0.9], [0.96, 0.5], [1, 0.15]])
  const spots = [0, 0.4, 0.72, 0.88, 0.97, 1], across = [-1, -0.62, 0, 0.62, 1], heights = [0, 0.085, 0.03, 0.085, 0]
  const rows = spots.map(t => across.map((s, i): V => {
    const w = outline(t) * width / 2 * s, z = a[0] + d[0] * l * t - d[1] * w, y = a[1] + d[1] * l * t + d[0] * w
    return [face(z, y) + (t === 1 ? 0.02 : heights[i]) + 0.015 * t, y, z]
  }))
  return shape.grid('gold', rows, { vertexTint: (_, i) => [0.6, 1, 0.8, 1, 0.6][i] })
}

export function stern() {
  const side = new Shape(), rim = curve(outer.slice(0, 14).map(p => scrollCrop(...p)), 2)
  const plate = [...rim, scrollCrop(700, 640), scrollCrop(620, 800)] as P[]
  // The side of the core, dark behind the leaves; the mirrored side follows from it.
  side.plate('gold', plate, ([z, y]) => [wide - 0.02, y, z], 0.42, true)
  side.add(roll(outer, 0.855, 0.135, 0.055, 0.02), roll(inner, 0.307, 0.085, 0.075, 0.035))
  const fan: [P, P, number][] = [
    [[500, 655], [305, 770], 0.36], [[470, 650], [240, 685], 0.4], [[450, 630], [203, 590], 0.42], [[420, 590], [210, 485], 0.42], [[385, 540], [250, 405], 0.4],
    [[365, 480], [312, 340], 0.36], [[370, 420], [405, 308], 0.33], [[420, 365], [500, 322], 0.26],
  ]
  for (const [root, tip, width] of fan) side.add(lobe(root, tip, width))
  const eye = scrollCrop(510, 455)
  side.add(ball('gold', 0.15, 0.09, 10, 4).place(along([wide + 0.08, eye[1], eye[0]], [1, 0, 0])))
  const shape = both(side)
  // Back of the scroll: a hollow between the rolls with the line of the keel in it.
  const back = curve(outer.slice(0, 15).map(p => scrollCrop(...p)), 2), hollow: P[] = [[wide, 0.08], [0.3, 0.01], [0.12, 0], [0, 0.1], [-0.12, 0], [-0.3, 0.01], [-wide, 0.08]]
  shape.add(sweep('gold', back.map(([z, y]): V => [0, y, z]), () => hollow, () => [1, 0, 0], { closed: false, crease: 60, tint: (_, i) => i === 0 || i === 5 ? 0.6 : 0.9 }))
  const staff = lathe('gold', [[0.16, -0.12], [0.16, 0], [0.12, 0.05], [0.12, 0.22], [0.17, 0.26], [0.17, 0.32], [0.1, 0.36], [0.085, 1.0], [0.13, 1.04], [0.13, 1.12], [0.06, 1.16]], 10)
    .add(ball('gold', 0.17, 0.17, 10, 6).place(move(0, 1.3, 0)))
  return shape.add(staff.place(move(0, staffFoot[1], staffFoot[0])))
}
export const staffFoot = sheet(191, 262)
