import type {Fields} from '../../flora/cover.ts'

export const lane=(z:number)=>-2+Math.sin(z*.27)*.81
export const fields:Fields={
  sample(_frame,x,z){
    const road=Math.abs(x-lane(z))<1.16 || (x>21 && x<49 && z<3 && z>-38) || x< -25 && x> -37
    const ground=road ? 'road' : x>75 || x>40 && z>4 ? 'basalt' : z< -63 ? 'forest' : 'meadow'
    return {height:0,ground,normal:[0,1,0],wetness:.36,nightfall:0,hasGround:true,excluded:false}
  },
  water:()=>null,
  realm(_frame,_zone,x,_z,result){
    result.palette=x>75 ? 2 : 16
    result.carved=x>75 ? 1 : 0
    return result
  },
}
