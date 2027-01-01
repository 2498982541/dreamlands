import { clamp,place,view } from '../_kit-west/plan.ts'

export function well(x:number,z:number) {
  const r=Math.max(Math.abs(x),Math.abs(z)), lane=Math.min(Math.abs(x),Math.abs(z))
  const t=(r-13)/8,n=Math.floor(t+.5)
  const slope=clamp((lane-4.5)/2.5)
  const ledge=n+clamp(8*(t-n)-3.5)
  // Set the thin paving above the channel. An exact match to an old river vertex inherits its bank smoothing.
  return .02+48*clamp((t+slope*(ledge-t))/12)
}
// Follow the bend of the river beyond the north gallery and keep its current below the paving.
export const site=place('myngar',27.5,'twelve-floors',176,46,well,'sand',[
  view([2,50.3,111],[0,17,-14],48),view([44,163,62],[0,14,0],57),view([5.6,2.1,5.9],[0,.15,-.6],46),
],.166)
