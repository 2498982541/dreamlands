import type { BakeContext } from '../../core/site.ts'
import type { Matrix4 } from 'three'
import { copies, gold, light, trim, wall, pose, range, tau, polar } from './carving.ts'

export function fountains(ctx:BakeContext,poses:Matrix4[]) {
  copies(ctx,'fish-pools',poses,m=>{
    m.turn(trim,0,0,[[-.19,3.661],[.13,3.675],[.22,3.541],[.32,3.333],[.638,3.414],[.71,3.536],
      [.823,3.531],[.889,3.41],[.889,3.074],[.763,3.012],[.11,3.019],[.11,0]],32)
    m.ring(gold,0,.456,0,3.397,.117,32)
    m.turn(0x498a9c,0,0,[[.682,3.051],[.682,0]],32)
    m.turn(wall,0,0,[[.12,.962],[.88,.861],[.99,.633],[1.22,.425],[1.575,.286],[1.764,.567],
      [1.873,1.12],[2.093,1.635],[2.32,1.778],[2.488,1.881],[2.563,1.863],[2.598,.401],
      [2.74,.323],[3.245,.249],[3.544,.493],[3.74,.918],[3.91,.968],[4.035,.601],[4.22,.244]],24)
    m.ring(light,0,2.388,0,1.926,.143,24)
    m.ring(gold,0,3.763,0,1.018,.184,24)
    m.point(0,4.168,0,.607)
    for(let i=0;i<12;i++) {
      const a=tau*i/12
      m.at(pose(0,0,0,a),()=>{
        if(m.level<2) m.lotus(0,1.831,0,.668,(x,y)=>[x,y,1.228+1.255*(y-1.831)])
        m.oval(i%3?light:0x7bffef,0,.709,2.037+.397*Math.cos(a*6.32),.22,.047,.059,6)
        m.oval(light,-.19,.697,2.037+.397*Math.cos(a*6.32),.075,.032,.111,5)
      })
    }
  },32)
  copies(ctx,'runlets',poses,m=>{
    for(let j=0;j<16;j++) m.tube(0xb9ede9,range(10,i=>{
      const t=i/9,a=tau*j/16
      return j%2?polar(1.861+t*.87,a,2.517+.774*t-2.611*t*t):
        polar(.994+t*.62,a,3.914+.477*t-1.83*t*t)
    }),t=>.053-.018*t,m.level<2?5:3)
  },32)
}
