// Every proportion of the galley, read off concept/sheets/slice/galley.png: the figure of 54 pixels is 1.75 m tall.
import { Hull, type Knot } from './hull.ts'
import type { Look, P } from './kit.ts'

export const pixel = 0.0324, draught = 0.65
/** Side elevation of the sheet to [z, y] in metres: midship of the hull at 0, waterline at 0. */
export const sheet = (x: number, y: number): P => [(x - 768) * pixel, (386 - y) * pixel - draught]
/** Coordinates in enlarged crops of the sheet, as used while measuring. */
export const bowCrop = (x: number, y: number) => sheet(1010 + x / 2, y / 2)
export const scrollCrop = (x: number, y: number) => sheet(123 + (x / 3 - 36) / 2.6, 297 - (192 - y / 3) / 2.3)

/** Plan and bow view disagree (4.1 m and 7.0 m); between them the deck has room for benches and a way in the middle. */
export const half = 2.8
const row = (k: P, s: P, b: number, full: number, band = 1): Knot => ({ keel: sheet(...k), sheer: sheet(...s), half: b * half, full, band })
export const hull = new Hull([
  row([152, 327], [158, 292.5], 0.17, 0, 1.35), row([163, 336], [167, 297.5], 0.24, 0.05, 1.4), row([175, 348], [181, 301], 0.34, 0.12, 1.4),
  row([183, 362], [202, 304], 0.45, 0.22, 1.35), row([187, 376], [230, 306.5], 0.56, 0.42, 1.25), row([200, 380], [262, 308.5], 0.67, 0.6, 1.15),
  row([240, 380], [314, 310.5], 0.82, 0.72, 1.05), row([320, 380], [373, 312], 0.91, 0.88), row([430, 380], [448, 314.5], 0.98, 1),
  row([570, 380], [580, 317], 1, 1), row([744, 380], [744, 318], 1, 1), row([930, 380], [930, 318], 1, 1),
  row([1040, 380], [1038, 314.5], 0.97, 0.97), row([1130, 380], [1110, 308], 0.875, 0.92), row([1205, 380], [1170, 301.5], 0.72, 0.8),
  row([1262, 379], [1215, 297.5], 0.54, 0.62), row([1306, 372], [1255, 292], 0.37, 0.4), row([1344, 352], [1290, 282], 0.25, 0.2),
  row([1374, 326], [1315, 272], 0.18, 0.05), row([1392, 297], [1330, 264], 0.15, 0),
])

export const deck = 0.5, aft = { from: sheet(373, 0)[0], floor: 1.12 }, fore = { from: sheet(1129, 0)[0], floor: 0.86 }
export const wall = 0.13
/** Oars from the bow to the stern, as in the sheet; the pivot lies in the thickness of the bulwark. */
export const tholes = [1046, 895, 744, 594, 437].map(x => sheet(x, 0)[0])
export const mast = { z: sheet(744, 0)[0], top: sheet(0, 34)[1], yard: sheet(0, 57)[1] }

export const look: Look = {
  'wood': { colour: '#a9713f', metalness: 0, roughness: 0.75 },
  'wood-dark': { colour: '#5f3a21', metalness: 0, roughness: 0.8 },
  'paint-blue': { colour: '#1a2f96', metalness: 0, roughness: 0.4 },
  'paint-ivory': { colour: '#f6ebd2', metalness: 0, roughness: 0.5 },
  'paint-red': { colour: '#b92619', metalness: 0, roughness: 0.5 },
  'gold': { colour: '#e2aa3c', metalness: 0.25, roughness: 0.38 },
  'bronze': { colour: '#a8713a', metalness: 0.25, roughness: 0.42 },
  'rope': { colour: '#c09a5e', metalness: 0, roughness: 0.9 },
  'cloth-sail': { colour: '#f5e9d3', metalness: 0, roughness: 0.9, double: true },
  'cloth-emblem': { colour: '#1fa3a3', metalness: 0, roughness: 0.8, double: true },
  'cloth-red': { colour: '#c1281f', metalness: 0, roughness: 0.85, double: true },
  'glass': { colour: '#ffd98a', metalness: 0, roughness: 0.2 },
}
/** Turquoise of the band as a colour over ivory paint. */
export const turquoise = [0.02, 0.42, 0.5] as const
