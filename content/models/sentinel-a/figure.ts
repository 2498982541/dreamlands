// The sculpture without its rock. Metres; x to the viewer's right, y up, z towards the viewer. Read from the sheet.
import { HEAD_X, ball, evaluate, line, planes, tube, type Form, type Look, type Op, type P } from './field.ts'
import { random } from './noise.ts'

export const ops: Op[] = []
let look: Required<Look> = { rock: 1, plate: 1, part: 'body' }, head = 0
const put = (mode: Op['mode'], k: number, depth: number, dist: Form, own: Look = {}) => { ops.push({ ...look, ...own, mode, k, depth, head, dist }) }
const add = (k: number, dist: Form, own?: Look) => put('add', k, 0, dist, own)
const cut = (k: number, dist: Form, own?: Look) => put('cut', k, 0, dist, own)
/** A groove of the given half width and depth. */
const stroke = (width: number, depth: number, points: P[], along?: 'x' | 'z', from?: number) => put('stroke', width, depth, line(points, along, from))
/** How far one gets from a point inside the figure before one stands in the open. */
function out(made: Op[], [x, y, z]: P, [u, v, w]: P) {
  let far = 0
  for (let i = 0; i < 40; i++) { const d = evaluate(made, x + u * far, y + v * far, z + w * far); if (d > -0.2) break; far -= d }
  return far
}

// ---- Back and trunk: one leaning cliff from the necks to the plain ----
add(1, tube([[0, 752, -16, 104, 66], [0, 735, -23, 122, 78], [0, 700, -36, 158, 92], [0, 650, -48, 178, 134], [0, 590, -44, 200, 164], [0, 530, -45, 202, 196], [0, 480, -56, 194, 192], [0, 410, -110, 194, 178], [0, 320, -145, 200, 172], [0, 220, -160, 205, 165], [0, 110, -165, 218, 165], [0, -40, -165, 240, 178]]))
// Breast and belly, narrower than the back, in the shade of the mantle.
add(36, tube([[0, 522, 84, 134, 104], [-4, 450, 66, 112, 90], [-8, 380, 38, 88, 80], [-10, 300, -10, 80, 70]]))
// Shoulders.
add(40, tube([[176, 624, -36, 62, 80], [188, 570, -10, 76, 98], [188, 510, 8, 77, 90]]))
add(40, tube([[-176, 616, -52, 66, 84], [-226, 545, -72, 84, 88]]))

const trunk = ops.length
// The back seen from behind is a mountain: buttresses run down it, gullies part them.
const buttress = (x0: number, y0: number, z0: number, x1: number, z1: number, top: number, foot: number) =>
  add(28, tube([[x0, y0, z0, top], [x0 + 0.42 * (x1 - x0), y0 * 0.52, z0 + 0.62 * (z1 - z0), (top + foot) / 2], [x1, -30, z1, foot]], { section: 'hewn' }))
const gully = (x0: number, y0: number, z0: number, x1: number, z1: number, wide: number) =>
  cut(22, tube([[x0, y0, z0, wide * 0.4], [x0 + 0.5 * (x1 - x0), y0 * 0.5, z0 + 0.6 * (z1 - z0), wide * 0.8], [x1, -30, z1, wide * 1.3]], { section: 'blade' }))
buttress(24, 650, -120, 52, -372, 46, 62)
buttress(-104, 560, -160, -196, -352, 48, 62)
buttress(150, 570, -140, 216, -342, 50, 64)
gully(-44, 560, -232, -66, -396, 46)
gully(92, 520, -240, 138, -392, 44)
gully(-226, 380, -226, -300, -338, 40)
gully(262, 340, -190, 322, -300, 38)

// ---- Legs ----
add(50, tube([[-150, 240, -190, 132], [-192, 288, -70, 114], [-186, 328, 72, 96, 92]]))
add(24, tube([[-185, 332, 80, 92, 98], [-177, 260, 74, 84, 90], [-172, 190, 62, 75, 80], [-168, 90, 56, 84, 78], [-165, -40, 60, 110, 100]], { section: 'hewn' }), { plate: 0.2 })
add(44, tube([[140, 250, -190, 128], [192, 290, -80, 98], [216, 306, 26, 79]]))
add(26, tube([[216, 302, 26, 74, 78], [204, 205, 12, 54, 62], [204, 120, -5, 60, 60], [210, -30, 0, 95, 95]]))
// The lap: the beds fall into it from both knees and rise again.
add(50, tube([[-14, 262, -92, 92], [-14, 150, -34, 84], [-14, 40, 10, 90], [-14, -30, 46, 96]]))

// ---- The foot of the mountain: flanks that lean outwards ----
look = { rock: 0.9, plate: 1, part: 'body' }
add(50, tube([[-196, 130, -230, 112], [-208, 130, -80, 98], [-200, 100, 30, 88]]))
add(40, tube([[-215, 5, -225, 128], [-238, 0, -80, 124], [-234, -8, -10, 106]]))
add(40, tube([[-150, -34, 30, 84], [-40, -34, 50, 84], [90, -40, 40, 90]]))
// Two prows run out from the shins, so that the beds break in chevrons there.
add(16, tube([[-172, 200, 44, 66, 62], [-168, 110, 42, 106, 94], [-166, 45, 42, 148, 136], [-165, -30, 42, 188, 184]], { section: 'blade' }), { plate: 0.5 })
add(16, tube([[208, 190, -4, 56, 58], [212, 90, -2, 96, 88], [215, -30, 0, 140, 132]], { section: 'blade' }))
add(40, tube([[176, 90, -220, 104], [196, 80, -60, 62]]))
add(30, tube([[215, 0, -230, 118], [228, -10, -60, 100], [196, -24, 40, 84]]))

// ---- Left arm, planted ----
look = { rock: 0.36, plate: 0.5, part: 'body' }
add(14, tube([[180, 545, 14, 66, 70], [176, 470, 50, 60, 62], [168, 400, 86, 64, 60], [154, 325, 110, 63, 55], [142, 260, 124, 59, 50], [130, 200, 138, 53, 45], [118, 150, 154, 55, 42], [114, 122, 166, 57, 34]]))

// ---- Right arm, raised ----
add(24, tube([[-186, 592, -50, 86], [-246, 520, -86, 86], [-272, 455, -92, 84]]), { rock: 0.4, plate: 0.7 })
add(14, tube([[-273, 452, -92, 80, 82], [-268, 490, -52, 84, 82], [-259, 535, -6, 78, 72], [-248, 580, 32, 66, 54], [-242, 616, 50, 60, 40]]), { rock: 0.2 })

/**
 * A finger of hewn stones, one to each joint; `joints` run [x, y, z, half width, half thickness] from root to tip.
 * The stones swell above their lower edge and are parted by deep joints.
 */
function finger(k: number, joints: P[], up: P) {
  const nodes: P[] = []
  const last = joints.length - 2
  for (let i = 0; i <= last; i++) {
    const a = joints[i], b = joints[i + 1]
    for (const [f, wide, thick] of i < last ? [[0, 0.9, 0.82], [0.08, 1.08, 1], [0.4, 1.11, 1.05], [0.92, 1.08, 0.97]] : [[0, 0.9, 0.82], [0.08, 1.08, 1], [0.4, 1.11, 1.04], [0.66, 1.07, 0.98], [0.8, 0.93, 0.87], [0.88, 0.76, 0.7], [0.93, 0.5, 0.46]])
      nodes.push(a.map((v, n) => (v + (b[n] - v) * f) * (n === 3 ? wide : n === 4 ? thick : 1)))
  }
  add(k, tube(nodes, { up, section: 'hewn', cuts: 1 }), { plate: 0 })
}
/** A nail on the last joint, on the side that `back` points to, arched at its root. */
function nail(root: P, tip: P, back: P) {
  const d = [0, 1, 2].map(i => tip[i] - root[i]), l = Math.hypot(...d), t = d.map(v => v / l), along = back[0] * t[0] + back[1] * t[1] + back[2] * t[2]
  const n = back.map((v, i) => v - along * t[i]), m = Math.hypot(...n)
  add(1, tube([[0.4, 0.4, 1.04], [0.44, 0.75, 1.03], [0.53, 0.96, 1.01], [0.66, 1, 0.98], [0.77, 0.95, 0.9], [0.84, 0.8, 0.79]].map(([f, wide, thick]) => {
    const deep = (root[4] + (tip[4] - root[4]) * f) * thick - 1
    return [...[0, 1, 2].map(i => root[i] + d[i] * f + n[i] / m * deep), root[3] * 0.62 * wide, 3.4]
  }), { up: n, section: 'square', cuts: 1 }))
}

// ---- Right hand: palm to the viewer ----
look = { rock: 0, plate: 0.4, part: 'hand-right' }
add(8, tube([[-242, 592, 52, 44, 26], [-243, 612, 53, 58, 34], [-242, 650, 52, 71, 33], [-246, 695, 49, 71, 29], [-247, 722, 48, 67, 25]], { section: 'hewn', cuts: 1 }))
// Heel, ball of the little finger, ball of the thumb.
add(7, ball([-284, 640, 66], [27, 46, 24], [0, 0, 6]))
add(9, tube([[-206, 612, 66, 26, 26], [-192, 645, 78, 34, 31], [-170, 684, 90, 27, 25], [-158, 706, 95, 20, 20]]))
// The bar under the fingers, broken off below.
add(4, tube([[-303, 708, 58, 13, 17], [-262, 718, 63, 15, 17], [-228, 724, 65, 15, 17], [-191, 722, 65, 13, 17]], { up: [0, 0, 1], section: 'hewn', cuts: 1 }))
// The back of the hand and its bones.
add(4, tube([[-242, 600, 40, 50, 19], [-243, 650, 40, 69, 22], [-246, 722, 42, 67, 20]], { section: 'hewn', cuts: 1 }), { plate: 0 })
for (const x of [-298, -262, -228, -193]) add(5, tube([[-240 + (x + 240) * 0.55, 614, 32, 13, 12], [-240 + (x + 240) * 0.8, 662, 31, 14, 14], [x, 714, 36, 14.5, 16], [x, 726, 40, 13, 14]], { section: 'hewn', cuts: 1 }), { plate: 0 })
{
  const f = (joints: P[]) => finger(2.5, joints, [0, 0, 1])
  // Root, first joint, second joint, tip.
  f([[-298, 718, 48, 15, 18], [-297.5, 767, 48, 14.6, 18], [-296, 805, 49, 14, 17], [-292, 853, 54, 12, 14]])
  f([[-262.5, 732, 52, 15.6, 19], [-262, 789, 54, 15.6, 18.5], [-261, 840, 57, 15.4, 18], [-258, 892, 62, 14, 15]])
  f([[-227.5, 740, 55, 15.8, 19], [-227, 800, 59, 15.8, 19], [-226, 854, 64, 15.6, 18], [-224, 911, 71, 14.5, 15]])
  f([[-193, 736, 57, 15.4, 19], [-193, 793, 61, 15.4, 18.5], [-193, 840, 66, 15.2, 18], [-194, 892, 73, 13.8, 15]])
  f([[-160, 694, 97, 20, 18], [-150, 723, 101, 18.5, 17], [-146, 779, 104, 15, 14]])
  nail([-226, 854, 64, 15.6, 18], [-224, 911, 71, 14.5, 15], [0, 0, -1])
  nail([-296, 805, 49, 14, 17], [-292, 853, 54, 12, 14], [0, 0, -1])
  nail([-261, 840, 57, 15.4, 18], [-258, 892, 62, 14, 15], [0, 0, -1])
  nail([-193, 840, 66, 15.2, 18], [-194, 892, 73, 13.8, 15], [0, 0, -1])
}
// Lines of the palm: under the bar, across, and round the ball of the thumb.
for (const points of [
  [[-318, 688], [-282, 697], [-240, 705], [-205, 712], [-172, 716]],
  [[-300, 652], [-268, 660], [-238, 681], [-205, 700], [-172, 708]],
  [[-176, 706], [-205, 696], [-224, 676], [-234, 645], [-236, 596]],
]) stroke(7, 6, points.map(p => [...p, 0]), 'z', 50)

// ---- Left hand: planted on the ground ----
look = { rock: 0, plate: 0, part: 'hand-left' }
add(10, tube([[116, 132, 166, 55, 36], [120, 112, 184, 58, 30], [127, 92, 212, 56, 22], [131, 80, 230, 52, 16]], { up: [0, 1, 0.5], section: 'hewn', cuts: 2 }))
{
  const f = (joints: P[]) => { finger(4, joints, [0, 1, 0.45]); nail(joints.at(-2)!, joints.at(-1)!, [0, 0.45, 1]) }
  // Each begins at the wrist with the bone of the back of the hand.
  f([[88, 124, 160, 20, 22], [70, 104, 176, 22, 22], [53, 76, 208, 20, 20], [43, 44, 238, 19.5, 20], [38, -8, 264, 18, 14]])
  f([[103, 130, 184, 15, 17], [96, 88, 224, 18, 19.5], [96, 64, 266, 17, 19], [97, 36, 298, 16.5, 18], [97, -10, 316, 16, 14]])
  f([[118, 133, 188, 15, 17], [127, 91, 232, 18, 19.5], [142, 66, 282, 17, 19], [147, 37, 324, 16.5, 18], [149, -10, 344, 16, 14]])
  f([[133, 130, 186, 15, 17], [157, 87, 226, 17.5, 19.5], [178, 63, 268, 16.5, 18.5], [192, 35, 306, 16, 17.5], [199, -10, 326, 15.5, 14]])
  f([[146, 122, 180, 14, 16], [178, 82, 210, 16, 18], [205, 58, 244, 14.5, 16], [224, 32, 274, 14, 15.5], [234, -10, 291, 13.5, 12]])
}

// ---- Heads: x is measured from the axis of each ----
for (head of [-1, 1]) {
  look = { rock: 0, plate: 0.12, part: 'heads' }
  // Neck, broad under the ruff and drawn in at the throat.
  add(24, tube([[0, 815, 36, 58, 62], [0, 780, 30, 70, 70], [0, 740, 26, 80, 74], [0, 700, 27, 89, 80], [0, 650, 36, 96, 80], [0, 600, 48, 100, 80], [0, 550, 62, 92, 80]]))
  look = { rock: 0, plate: 0, part: 'heads' }
  // Skull and brow: two ridges with a dip between them hang forward over the sockets like a shelf.
  add(5, planes([
    [40, 0, 828, 30, 824, 49, 805, 53, 785, 51, 768, 0, 762],
    [80, 0, 824, 26, 823, 45, 807, 52, 791, 49, 778, 0, 768],
    [104, 0, 817, 22, 818, 42, 809, 50, 799, 46, 789, 0, 776],
    [122, 0, 807, 18, 810, 36, 804, 44, 795, 39, 785, 0, 775],
    [136, 0, 793, 14, 798, 27, 795, 33, 787, 28, 777, 0, 771],
    [147, 0, 780, 10, 785, 18, 782, 21, 776, 17, 769, 0, 768],
    [153, 0, 773, 7, 777, 11, 775, 13, 772, 10, 767, 0, 767],
  ], 2))
  // Upper jaw, cheek and the bridge of the nose.
  add(4, planes([
    [40, 0, 790, 22, 789, 46, 782, 53, 764, 50, 732, 46, 706, 36, 692, 0, 688],
    [80, 0, 790, 20, 788, 42, 779, 53, 762, 44, 738, 45, 712, 38, 693, 0, 690],
    [105, 0, 786, 16, 784, 32, 770, 47, 758, 36, 740, 41, 718, 37, 697, 0, 694],
    [122, 0, 780, 13, 778, 23, 764, 38, 752, 32, 738, 37, 716, 36, 700, 0, 696],
    [140, 0, 772, 11, 771, 17, 759, 29, 745, 30, 731, 35, 712, 34, 696, 0, 692],
    [160, 0, 761, 12, 760, 18, 749, 26, 736, 28, 724, 33, 706, 32, 687, 0, 685],
    [180, 0, 748, 13, 747, 18, 738, 24, 728, 27, 716, 32, 702, 30, 682, 0, 682],
    [196, 0, 736, 13, 735, 17, 728, 22, 719, 26, 710, 30, 699, 28, 681, 0, 683],
    [207, 0, 727, 9, 726, 13, 721, 17, 714, 22, 706, 26, 697, 24, 681, 0, 685],
    [214, 0, 720, 6, 719, 8, 716, 10, 711, 15, 703, 18, 696, 17, 684, 0, 687],
  ], 2))
  // Lower jaw, drawn up tight behind the lips.
  add(2, planes([
    [70, 0, 700, 36, 698, 39, 688, 35, 672, 22, 660, 0, 656],
    [105, 0, 699, 35, 698, 37, 689, 33, 677, 20, 669, 0, 666],
    [130, 0, 701, 34, 700, 34, 690, 29, 678, 16, 671, 0, 670],
    [150, 0, 695, 30, 694, 31, 686, 25, 677, 14, 673, 0, 672],
    [165, 0, 688, 27, 687, 27, 679, 21, 671, 12, 668, 0, 667],
    [180, 0, 683, 26, 682, 25, 673, 19, 665, 11, 662, 0, 661],
    [192, 0, 684, 22, 683, 21, 674, 16, 667, 9, 664, 0, 663],
    [201, 0, 685, 15, 684, 14, 677, 10, 671, 5, 668, 0, 668],
  ], 2))
  // What stands between the lips.
  add(2, tube([[0, 692, 100, 33, 10], [0, 696, 134, 30, 9], [0, 689, 156, 27, 9], [0, 682, 178, 24, 8], [0, 683, 192, 17, 8], [0, 685, 202, 7, 6]], { up: [0, 1, 0] }))
  // Cheek bone, and the muscle that shuts the jaw.
  add(7, tube([[24, 752, 126, 4, 4], [37, 756, 114, 9, 7], [48, 761, 96, 10, 8], [53, 770, 72, 9, 8]], { section: 'hewn' }))
  add(8, ball([38, 716, 88], [13, 28, 20], [-14, 0, 0]))
  // Sockets: slanting, deep, empty.
  cut(3, tube([[17, 768, 146, 5, 4], [26, 772, 132, 11, 9], [36, 778, 118, 13, 11], [45, 785, 102, 8, 7]], { up: [0, 1, 0] }))
  cut(4, tube([[35, 775, 126, 13, 11], [28, 775, 104, 12, 9], [22, 774, 88, 7, 6]], { up: [0, 1, 0] }))
  // Nose: a broad pad set on the muzzle, its wings, the nostrils.
  stroke(4, 3, [[0, 740, 197], [12, 737, 197], [20, 726, 196], [22, 716, 198], [18, 706, 203]])
  add(1, planes([
    [197, 0, 729, 14, 728, 18, 719, 16, 708, 8, 703, 0, 703],
    [202, 0, 732, 15, 731, 21, 721, 19, 708, 9, 700, 0, 699],
    [212, 0, 730, 15, 729, 21.5, 720, 20, 708, 8, 699, 0, 698],
    [220, 0, 725, 12, 724, 18, 717, 16.5, 707, 7, 699, 0, 698],
    [225, 0, 719, 7, 718, 11, 713, 10, 706, 5, 701, 0, 700],
  ], 2))
  cut(1.5, tube([[9.5, 710, 230, 4.6, 4.2], [11, 711, 219, 5.2, 4.8], [16, 714, 212, 4, 4], [24, 718, 208, 2.6, 2]], { up: [0, 1, 0] }))
  stroke(4, 4, [[0, 700, 224], [0, 694, 217], [0, 686, 209]])
  // The mouth: a long tight line, drawn down at the corner.
  stroke(4, 4.5, [[0, 683, 200], [0, 681.5, 188], [0, 681, 176], [0, 686, 160], [0, 694, 148], [0, 699.5, 134], [0, 699, 122], [0, 692, 111]], 'x')
  // The furrow between the brows.
  cut(1.5, tube([[0, 771, 157, 3.5, 4], [0, 786, 146, 3.5, 4], [0, 803, 129, 1.5, 2]]))
}
head = 0

// ---- Manes: rows of pointed locks, each with a keel, that part from the face, fall and spread over the necks ----
{
  const r = random(11), bare = ops.filter((op, i) => i < trunk || op.part === 'heads'), { sin, cos } = Math
  look = { rock: 0, plate: 0, part: 'heads' }
  /** Down to where the locks hang: a V upon the breast, up to the shoulders. */
  const hem = (x: number) => 576 + 0.4 * Math.abs(x) + 30 * r()
  for (const side of [-1, 1]) for (const way of [-1, 1]) for (const [high, from, to, count, long, wide] of [
    // Height of the roots, turn of the first and of the last lock from the front in degrees, locks, length, half width.
    [628, 4, 60, 6, 60, 12], [664, 6, 100, 9, 84, 13], [698, 26, 112, 8, 88, 13], [730, 50, 124, 7, 90, 13], [768, 60, 126, 6, 86, 12], [806, 56, 126, 7, 78, 11],
  ]) for (let i = 0; i < count; i++) {
    const turn = (from + (i + 0.35 * r()) * (to - from) / count) * Math.PI / 180, half = wide * (0.8 + 0.4 * r()), y0 = high + 22 * (r() - 0.5)
    const length = Math.min(long * (0.8 + 0.4 * r()), y0 - hem(side * HEAD_X + way * 105 * sin(turn * 1.2)))
    const points = [[0, 0.5, -4], [0.2, 0.9, 0], [0.45, 1, 3], [0.74, 0.72, 4], [1, 0.12, 2]].map(([t, w, lift]) => {
      const a = way * (turn * (1 + 0.16 * t) + 0.16 * t), y = y0 - length * t, far = lift + out(bare, [side * HEAD_X, y, 28], [sin(a), 0, cos(a)]), x = HEAD_X + side * far * sin(a)
      // Where the manes of the two heads meet, the locks turn and run down along the seam.
      const seam = x < 20 ? 5 + 15 * Math.exp((x - 20) / 15) : x
      return [side * seam, y, x < 20 ? 28 + lift + out(bare, [side * seam, y, 28], [0, 0, 1]) : 28 + far * cos(a), half * w, 8.5 * w + 1]
    })
    if (length > 26 && (y0 < 690 || points.every(p => p[0] * side >= 20))) add(2, tube(points, { up: [sin(way * turn), 0, cos(turn)], section: 'blade', cuts: 3 }))
  }
}
