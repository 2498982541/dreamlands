// Proportions of the ship of the Men of Leng, after concept/art-realms/R1-worlds-edge.png. Metres, waterline 0.
import { Hull, type Knot } from '../galley/hull.ts'
import type { Look, P } from '../galley/kit.ts'

const row = (keel: P, sheer: P, half: number, full: number): Knot => ({ keel, sheer, half, full })
export const hull = new Hull([
  row([-21.9, 3.0], [-21.0, 3.8], 0.26, 0), row([-21.4, 1.85], [-20.2, 3.35], 0.6, 0.12), row([-20.4, 0.75], [-19.0, 2.92], 1.0, 0.3), row([-18.9, -0.15], [-17.4, 2.5], 1.5, 0.5),
  row([-17.0, -0.66], [-15.5, 2.12], 1.92, 0.7), row([-14.5, -0.86], [-13.0, 1.82], 2.25, 0.85), row([-10.5, -0.9], [-9.8, 1.62], 2.5, 1), row([-5, -0.9], [-5, 1.56], 2.55, 1), row([0, -0.9], [0, 1.55], 2.55, 1),
  row([5, -0.9], [5, 1.56], 2.55, 1), row([10, -0.9], [10, 1.6], 2.45, 0.95), row([14, -0.9], [13.8, 1.74], 2.12, 0.82), row([17, -0.85], [16.8, 2.04], 1.6, 0.6), row([19, -0.55], [18.8, 2.4], 1.02, 0.35),
  row([20.1, 0.1], [20.0, 2.76], 0.56, 0.15), row([20.6, 1.0], [20.6, 3.0], 0.32, 0.04), row([21.0, 2.0], [21.1, 3.28], 0.2, 0),
])
export const deck = 1.24, aft = { from: -14.8, floor: 2.06 }, wall = 0.12
/** Three banks: height of the ports, and where the first stands; each bank is set off by a third of the pitch. */
export const banks = [{ y: 0.3, from: 12.2 }, { y: 0.67, from: 12.6 }, { y: 1.04, from: 13.0 }], pitch = 1.86, perBank = 13
export const mast = { z: 0.9, top: 10.2, yard: 9.05 }
export const slope = 0.16

export const look: Look = {
  'tar': { colour: '#2b2527', metalness: 0, roughness: 0.42 },
  'wood-dark': { colour: '#493a31', metalness: 0, roughness: 0.8 },
  'wood': { colour: '#5d5046', metalness: 0, roughness: 0.85 },
  'bronze': { colour: '#5a3a28', metalness: 0.2, roughness: 0.7 },
  'rope': { colour: '#4d4436', metalness: 0, roughness: 0.95 },
  'cloth-sail': { colour: '#201b21', metalness: 0, roughness: 0.95, double: true },
  'cloth-red': { colour: '#8f0f18', metalness: 0, roughness: 0.9, double: true },
  'paint-ivory': { colour: '#c3bcae', metalness: 0, roughness: 0.45 },
  'glass': { colour: '#ff2410', metalness: 0, roughness: 0.25 },
}
