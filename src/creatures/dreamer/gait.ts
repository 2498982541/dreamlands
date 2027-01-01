// Clip time is measured in cycles. Both the fixed tick and the skinner use these contacts.
export const gaits = {
  walk: { speed:1.6, seconds:1.05, stance:.605, reach:.46 },
  stride: { speed:3.2, seconds:.94, stance:.34, reach:.41 },
  run: { speed:7.8, seconds:.78, stance:.125, reach:.14 },
}
export const plants = [0,.5] as const
export const gait = (speed:number) => speed<2.3 ? 'walk' : speed<4.2 ? 'stride' : 'run'
