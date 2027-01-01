import type { Vec3 } from '../../core/frames.ts'

// Pavilions that stand outside the courts. Each has a cloud of its own under its foot,
// see render/clouds/sea.ts. The last two numbers belong to the needle behind it.
export const pavilions:[...Vec3,scale:number,needle?:number,tall?:number][]=[
  [142,4.95,-168.2,2.11,.81,.83],[135.05,4.82,-165.91,2.15],[114.88,12.16,-135.8,1.73],[83.47,13.41,-95.62,1.4,.84,1.06],
  [-83.47,3.74,-120.69,1.81],[-114.88,12.27,-118.15,1.35],[-135.05,14.09,-151.23,1.94,1.24,1.27],[-142,1.12,-154.19,2.36],
  [-135.05,24.41,-210.01,1.98],[-114.88,7.62,-230.72,2.23,1.3,1.93],[-83.47,4.83,-217.19,2.03],
  [83.47,12.9,-240.37,1.31],[114.88,17.36,-203.93,2.38,1.18,1.48],[135.05,13.24,-191.57,2.28],
]
export const needles:Vec3[]=[
  ...[-181.9,-178.9,-179.6].map((z,i):Vec3=>[-26-24*i,24,z]),
  ...[-172.4,-170.5,-181.8].map((z,i):Vec3=>[26+24*i,24,z]),
]

// Top of the cloud and its reach. A needle's foot goes 14 m down, a pavilion's 4 to 10.
export const perches:[...Vec3,reach:number][]=[
  ...pavilions.map(([x,y,z,s,needle]):[number,number,number,number]=>[x,y-(needle ? 4.9 : 3.9)*s,z-(needle ? 4 : 0),9.6*s+(needle ? 5 : 0)]),
  ...needles.map(([x,y,z]):[number,number,number,number]=>[x,y-10,z,11]),
  [85,16,-143,14],[-85,16,-143,14],
]
