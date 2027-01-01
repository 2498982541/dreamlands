import { build, pose, sides, tau, type P } from '../_kit-wayside/model.ts'
import { brass, lamp, oak } from '../_kit-wayside/joinery.ts'
export { inputs } from '../_kit-wayside/model.ts'

export const bake=build(w=>{
  const f=w.part('moorings')
  for(const s of sides) {
    const x=5.71*s
    f.of('oak',()=>{
      f.turn(oak,x,0,[[-.36,.37],[1.32,.27],[1.39,.35],[1.61,.31],[1.61,0]],10)
      f.tube(0xb17c48,[[x,1,0],[5.13*s,1.13,0],[4.54*s,1.66,0],[3.88*s,3,0],[3.42*s,3.61,0]],()=>.088)
    })
    w.solid(x,-.26,0,.68,1.83,.68)
    w.distant.rod(oak,[x,-.3,0],[s*3.8,3.68,0],.18)
  }
  w.actor('arbour',g=>{
    g.of('copper',()=>g.at(pose(0,0,0,0,1,1,.7),()=>{
      g.turn(0x5d9787,0,0,[[2.68,0],[2.74,2.42],[3.41,3.65],[3.49,3.95],[3.76,3.99],[3.85,3.8],[3.85,0]],26)
      g.turn(0xae864b,0,0,[[2.94,2.87],[3.08,3.16],[3.29,3.47]],26)
    }))
    g.of('oak',()=>{
      for(const s of sides){
        g.arch(oak,0,4.5,1.14*s,2.66,2.84,.24,.21,17)
        for(const t of sides)g.block(oak,t*2.78,3.82,s*1.14,.34,.72,.32)
      }
      for(let i=0;i<9;i++){
        const x=2.78*Math.cos(i*tau/16),y=4.49+2.92*Math.sin(i*tau/16)
        g.rod(oak,[x,y,-1.44],[x,y,1.44],.09)
      }
    })
    g.of('plain',()=>{
      for(let i=0;i<15;i++){
        const a=i*tau/15
        g.at(pose(3.61*Math.sin(a),3.73,2.39*Math.cos(a),a),()=>{
          const h=1.31+w.rand()*1.64
          const stem=(t:number):P=>[.23*Math.sin(t*6),-h*t,.42+.34*Math.sin(4*t)]
          g.tube(0x586637,Array.from({length:9},(_,j)=>stem(j/8)),t=>.083-.049*t)
          for(let j=0;j<8;j++){
            const [x,y,z]=stem(j/8),s=j%2?1:-1
            const leaf=j%3===0?0xb4c661:0x699648
            g.face(leaf,[x,y,z],[x+.29*s,y+.05,z+.11],[x+.56*s,y-.22,z-.04],[x+.19*s,y-.19,z-.14])
          }
        })
      }
      for(let i=0;i<69;i++){
        const t=w.rand()*3.14159,low=i%3===0
        const x=low?w.rand()*6.39-3.19:2.78*Math.cos(t)
        const y=low?3.88:4.57+3*Math.sin(t),z=low?1.04:2.66*w.rand()-1.33
        g.at(pose(x,y,z,w.rand()*tau,.7+w.rand()*.64),()=>{
          for(let j=0;j<6;j++)g.at(pose(0,0,0,j*1.047),()=>{
            g.face(j%2?0x456628:0x85ae5d,[0,0,0],[.23,.06,.32],[0,.29,.74],[-.21,.02,.41])
          })
          if(i%4===0)return
          const c=i%2?0xf4b4a2:0xda5d6c
          for(let j=0;j<5;j++)g.at(pose(0,.02,0,j*tau/5),()=>g.face(c,[0,0,0],[.152,.17,.17],[0,.34,.29],[-.17,.24,.17]))
          g.rod(brass,[0,.03,0],[0,.24,0],.12,.076)
        })
      }
    })
  })
  w.actor('light',g=>{for(const s of sides)lamp(f,g,s*5.71,2.03,0,1.17)})
  w.distant.turn(0x619489,0,0,[[2.61,0],[3.73,3.86],[3.81,0]],12)
  w.distant.tube(0x6f8e4c,Array.from({length:15},(_,i)=>[2.8*Math.cos(i*tau/28),4.23+3.19*Math.sin(i*tau/28),0]),()=>.68)
})
