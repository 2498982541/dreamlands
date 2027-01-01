import { random } from '../../core/random.ts'
import { mix, smooth } from '../../terrain/field.ts'

// Longitude and latitude of the great capes. The visible hemisphere is centred on the Antilles.
const shores=[
  [-168,67,-153,72,-129,70,-111,67,-94,70,-89,62,-96,56,-83,53,-78,62,-67,59,-60,53,-55,49,
    -61,47,-66,48,-63,44,-70,43,-75,36,-81,31,-80,25,-83,27,-83,30,-90,30,-97,27,-96,20,
    -91,19,-90,22,-86,21,-88,17,-83,15,-82,10,-78,9,-79,7,-83,8,-89,14,-93,15,-101,17,
    -109,23,-114,32,-110,23,-115,27,-117,33,-124,41,-124,49,-130,53,-137,59,-149,60,-156,56,-166,59,-162,65],
  [-77,8,-73,12,-64,10,-60,9,-56,5,-50,1,-50,-2,-44,-2,-35,-6,-35,-10,-39,-16,-41,-22,
    -47,-25,-49,-29,-57,-35,-57,-38,-64,-41,-66,-48,-69,-52,-65,-55,-72,-55,-75,-48,
    -73,-37,-71,-29,-70,-18,-77,-12,-81,-5,-80,1,-77,4,-79,7],
  [-73,77,-54,82,-35,83,-16,80,-23,71,-39,65,-45,59,-52,65,-55,72],
  [-17,14,-17,21,-10,28,-6,36,4,37,11,36,19,31,31,31,35,21,43,12,51,11,42,-1,40,-13,
    32,-29,20,-35,13,-24,9,-11,12,-6,9,3,3,6,-6,4,-14,9],
  [-9,36,-9,43,-2,44,-5,49,6,54,13,55,10,58,6,61,20,69,44,70,47,39,30,40,18,37,7,43,1,41,-4,36],
  [-11,51,-7,58,-4,59,2,51],[-24,65,-15,66,-16,63],[-84,22,-79,23,-74,20,-77,20],
]
const {floor,sin,cos,exp,hypot,abs,PI}=Math

export function earth() {
  const rnd=random('that familiar globe')
  const grid=Float32Array.from({length:65536},rnd)
  function noise(u:number,v:number) {
    const i=floor(u),j=floor(v),a=smooth(u-i),b=smooth(v-j)
    const row=(z:number)=>mix(grid[(i&255)+256*(z&255)],grid[((i+1)&255)+256*(z&255)],a)
    return mix(row(j),row(j+1),b)
  }
  const storms=[[.65,.49,6,.41],[-.71,.12,-5,.39],[.38,-.34,-7,.35],[-.13,.88,7,.34],[-.42,-.63,6,.36],[.96,-.21,5,.31]]
  const texels=new Uint8Array(1000*1000)
  const angle=.12
  for(let i=0;i<texels.length;i++) {
    const x=(i%1000-499.5)/500,y=(floor(i/1000)-499.5)/500,r=hypot(x,y)
    if(r>1){texels[i]=255;continue}
    const z=Math.sqrt(1-r*r)
    const grain=noise(x*92,y*85)-.5
    const lon=Math.atan2(x,z*cos(angle)-y*sin(angle))*180/PI-65+grain*2.7+1.5*(noise(x*35,y*30)-.5)
    const lat=Math.asin(y*cos(angle)+z*sin(angle))*180/PI+grain*2+noise(x*34,y*37)
    let land=false
    for(const points of shores) for(let a=0,b=points.length-2;a<points.length;b=a,a+=2) {
      const u=points[a],v=points[a+1],w=points[b+1]
      if((v>lat)!==(w>lat) && lon<u+(lat-v)*(points[b]-u)/(w-v)) land=!land
    }
    let u=x,v=y
    for(const [cx,cy,k,width] of storms) {
      const dx=u-cx,dy=v-cy,t=.72*k*exp(-(dx*dx+dy*dy)/(width*width))
      u=cx+cos(t)*dx-sin(t)*dy
      v=cy+sin(t)*dx+cos(t)*dy
    }
    v+=.064*sin(9*u+v*3)+.073*(noise(13*u,7*v)-.5)+.013*grain
    const vapor=.41*noise(4*u,8*v)+.28*noise(10*u,22*v)+.17*noise(21*u,61*v)+.14*noise(45*u,144*v)
    const storm=smooth((vapor-.566)*6)
    const crest=.19*abs(sin(520*v+18*noise(61*u,65*v)))
    const s=lat*.7-lon*.28+8*noise(6*x,7*y)
    const earth=land?.22+.51*noise(57*x+s*.5,23*y)+.2*grain:.005
    const cuts=smooth((noise(s,3*s)+grain*.7)*3-.71)
    const light=.6+.41*z+.38*y
    const shine=smooth((r-.87)/.13)*(.27+noise(36*x,39*y)*.21)+smooth((r-.985)*80)
    const tone=earth*(.36+.85*cuts)+storm*(.61+crest+grain*.64)+shine
    texels[i]=Math.round(255*Math.min(1,tone*light))
  }
  return texels
}
