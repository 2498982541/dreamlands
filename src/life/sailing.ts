import { CatmullRomCurve3, Vector3 } from 'three'

type Point=[number,number]
function circuit(kind:'gold'|'fishing'|'black',points:Point[],speed:number,hour:number) {
  const curve=new CatmullRomCurve3(points.map(([x,z])=>new Vector3(x,0,z)),true)
  curve.arcLengthDivisions=640
  const length=curve.getLength()
  const at=(metres:number)=>curve.getPointAt((metres/length%1+1)%1)
  function pose(m:number) {
    const p=at(m), tangent=at(m+6).sub(at(m-6)).normalize()
    return {p,tangent,yaw:Math.atan2(-tangent.x,-tangent.z)}
  }
  return {kind,at,pose,length,speed,hour}
}

// Wide, separate tacks, turning outside the player's channel at each harbour.
export const sailings={
  baharna:circuit('gold',[
    [-713,5189],[-478,5508],[210,6400],[1022,7438],[1400,7825],[1445,7812],[1462,7769],
    [1173,7371],[453,6407],[-396,5412],[-684,5106],[-729,5135],
  ],8.7,15.75),
  rinar:circuit('gold',[
    [1034,1952],[1260,2167],[1581,2443],[2201,2482],[2618,2443],[2636,2482],
    [2562,2526],[2130,2580],[1532,2517],[1227,2269],[959,1997],[970,1959],
  ],7.8,10.2),
  nets:circuit('fishing',[
    [-3027,9281],[-3560,9186],[-4291,9116],[-4939,8987],[-5204,8805],[-5172,8777],
    [-4923,8921],[-4304,9010],[-3635,9068],[-3010,9241],
  ],4.4,16.80),
  xura:circuit('fishing',[
    [-9000,9080],[-8990,9354],[-8700,9485],[-7780,9567],[-7000,9570],[-6875,9240],
    [-6890,8726],[-6885,8420],[-6945,8350],[-6972,8524],[-7002,9242],
    [-7119,9444],[-7880,9422],[-8650,9385],[-8904,9354],[-8965,9096],
  ],4.8,7.34),
  south:circuit('black',[
    [-105,11200],[2481,11153],[4010,11226],[4366,11763],[2891,12438],
    [-729,12609],[-4359,12083],[-5130,11530],[-3365,11234],
  ],14.4,16.84),
}
