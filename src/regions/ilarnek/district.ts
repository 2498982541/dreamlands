import { lane, type Town } from './plan.ts'

export function district(id:Town){
  const houses=[]
  for(const side of [-1,1]){
    const row=side===1?[-44,-30,-17,-7,8,21,35,48]:[-45,-31,-19,19,31,44]
    for(const [i,z] of row.entries()){
      const kind=(i+(side===1?2:1)+(id==='thraa'?2:id==='ilarnek'?1:0))%4
      const market=Math.abs(z)<13
      const court=side===-1&&Math.abs(z)===19
      const offset=10.9+1.23*Math.cos(.86*z)+(id==='thraa'?2.76:0)
      const setback=id==='thraa'?25:id==='ilarnek'?20:16
      const x=lane(id,z)+side*(market?22: court?setback:offset)
      const yaw=-side*Math.PI/2+(lane(id,z+1)-lane(id,z-1))*.5
      houses.push({x,z,yaw,kind,market})
    }
  }
  for(const [i,x] of [-38,-40,30,36].entries()){
    const side=i%2===0?1:-1
    const z=side*(i===1?23:18)
    houses.push({x,z,yaw:side===1?Math.PI:0,kind:i,market:true})
  }
  return houses
}
