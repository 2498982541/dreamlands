// Dimensions in metres, read off the sheet at 0.0585 m per pixel (31 m = 529.5 px; the figure 30 px = 1.75 m).
// Heights are above the ground, x is half the width, z runs towards the front.
import type { Look, P } from './kit.ts'

export const floor = 3.15
export const stairs = { count: 12, foot: 25.3, top: 21.15, half: 11.05, cheek: 12.75 }
export const podium = { half: 14.2, front: 16.65, back: -25.1, porchHalf: 12.75, porchFront: 21.15 }

/** Outer planes of the walls; corner strips and the entablature stand 0.35 m proud. */
export const body = { half: 13.25, corner: 13.6, front: 16.16, back: -24.65, strip: 0.72 }
export const porch = { half: 12.35, front: 21.22, columns: [2.6, 6.8, 11.05], axis: 19.92, responds: 16.32, wall: 14.95, recess: 10, ceiling: 14.0 }

export const entablature = { bottom: 14.08, frieze: 15.02, cornice: 15.96, top: 16.98 }
export const attic = { top: 18.1, deck: 17.75 }
/** The sheet draws the apex at 23.2 in front and at 19.9 from the side; the front decides. */
export const roof = { apex: 23.0, eave: 13.43, slope: 0.4095, front: 22.0 }

/** Arcade: five bays; the third carries the dome. */
export const bays = { pitch: 7.336, centre: -4.52, count: 5 }
export const arcade = {
  outer: 2.7, outerCentre: 10.45, hood: 3.12, string: 10.2,
  inner: 2.05, innerCentre: 9.47, archivolt: 2.4, hall: 2.48,
  impost: 9.7, tile: -0.3, jamb: -0.6, step: -1.3, depth: -1.85,
}

/** Bed joints of the outer walls above their base moulding, up to the string line of the arches. */
export const foot = floor + 0.42
export const courses = [foot, 4.98, 6.87, 8.67, arcade.string]

/** Hall: wall plane x = 11.4; the crossing square and the piers follow from the arcade, so their sides are flush with its jambs. */
export const hall = {
  wall: 11.4, square: bays.pitch + arcade.hall, pier: 2 * bays.pitch - arcade.hall, corner: 2 * bays.pitch + arcade.hall, end: 18.12,
  spring: 9.5, rise: 7.8, vault: 10.05, vaultRise: 7.95, string: 12.35, drum: 10.55, drumTop: 20.9,
}

export const drum = { base: 11.95, wall: 11.6, frieze: 18.97, cornice: 20.12, top: 20.93, folds: 32 }
/** Radius and height of the outer dome, mean of the front and side elevations. */
export const dome: P[] = [[11, 20.93], [10.95, 21.3], [10.83, 21.7], [10.6, 22.2], [10.32, 22.8], [9.95, 23.45], [9.45, 24.15], [8.8, 24.88], [8.0, 25.6], [7.0, 26.32], [5.8, 27.0], [4.4, 27.58], [2.95, 27.97], [2.3, 28.08]]
export const crown = { petals: 12, foot: 28.0, height: 1.32, radius: 2.3, tip: 31 }

export const door = { half: 3.4, top: 9.2, leaf: 3.32, height: 6.0, hinge: 14.25, frame: 4.5, frameTop: 10.71, open: 60 }

/** Metalness stays low because metals turn black where there is no environment map. */
export const look: Look = {
  marble: { colour: '#f8eee1', metalness: 0, roughness: 0.62 },
  'marble-shade': { colour: '#e0d2c0', metalness: 0, roughness: 0.7 },
  turquoise: { colour: '#62bfbd', metalness: 0, roughness: 0.28 },
  tile: { colour: '#22a3a5', metalness: 0, roughness: 0.24 },
  gold: { colour: '#f0b94c', metalness: 0.2, roughness: 0.32 },
  bronze: { colour: '#c98a4b', metalness: 0.25, roughness: 0.34 },
  floor: { colour: '#e2d5c4', metalness: 0, roughness: 0.3 },
}
