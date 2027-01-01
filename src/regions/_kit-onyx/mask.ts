import { Onyx, wall, trim, ink, shadow, gold, light, ivory, sides, range, tau, type Pt, type P } from './carving.ts'

const {sin,cos,PI,abs,sqrt}=Math
export function god(m:Onyx) {
  const bead=m.oval.bind(m),bow=m.bow.bind(m),leaf=m.leaf.bind(m)
  // The ears hang below the narrow jaw. The hood rises in three overlapping leaves.
  const grey=ivory
  bead(ink,0,.157,-.064,.713,.844,.389,16)
  if(m.level<2) for(let j=-3;j<=3;j++){
    const a=j*.39,dx=.867*sin(a),dy=.806*cos(a)
    leaf(0,.158,dx,dy,.092,.385,undefined,trim)
    for(const sign of sides)
      bow([0,.158],[.58*dx-.22*sign*dy,.158+.58*dy+.22*sign*dx],[.82*dx-.121*sign*dy,.158+.82*dy+.121*sign*dx],[dx,.158+dy],.147,.026)
  }
  const outline=[
    [-.661,.014,.261],[-.606,.133,.335],[-.533,.239,.358],[-.398,.353,.394],
    [-.296,.413,.421],[-.162,.477,.454],[-.065,.493,.475],[.09,.491,.478],
    [.19,.481,.461],[.343,.442,.409],[.47,.365,.288],[.555,.21,.153]
  ]
  function form(y:number) {
    let i=1
    while(i<outline.length-1&&outline[i][0]<y)i++
    const [y0,x0,z0]=outline[i-1],[y1,x1,z1]=outline[i], t=(y-y0)/(y1-y0)
    return [x0+(x1-x0)*t,z0+(z1-z0)*t]
  }
  const bell=(u:number)=>Math.exp(-u*u)
  function relief(x:number,y:number) {
    const u=abs(x)
    return .045*bell((u-.278)/.146)*bell((y+.161)/.116)
       -.047*bell((u-.208)/.171)*bell((y-.012)/.086)
       +.03*bell((u-.196)/.191)*bell((y-.1)/.06)
       +.135*bell(u/.06)*bell((y+.148)/.207)
       +.076*bell(u/.071)*bell((y+.224)/.041)
       +.057*bell((u-.074)/.041)*bell((y+.225)/.042)
       +.028*bell(u/.133)*bell((y+.357)/.089)
       +.028*bell(u/.132)*bell((y+.535)/.08)
  }
  const n=[30,18,10,7][m.level]
  m.patch(grey,n,n,(u,v)=>{
    const y=-.657+1.207*v,[w,d]=form(y)
    const a=(u-.5)*PI,x=w*sin(a)
    return [x,y,d*cos(a)+relief(x,y)]
  },.42)
  for(const s of sides) {
    bead(wall,.522*s,-.105,.036,.159,.382,.168)
    bead(trim,.498*s,-.17,.076,.111,.353,.152)
    bow([s*.549,.158],[s*.677,.068],[s*.59,-.218],[s*.53,-.442],.187,.033)
    leaf(s*.536,-.388,s*.014,.358,.216,.043)
    bead(wall,.526*s,-.459,.111,.064,.165,.084)
    if(m.level===3) continue
    const loop=range<Pt>(25,i=>[s*(.55+.085*cos(tau*i/24)),-.599+.164*sin(tau*i/24)])
    m.line(loop,.204,.028,light)
    bead(gold,s*.53,-.439,.195,.051,.051,.051)
    bead(gold,s*.55,-.767,.212,.037,.079,.044)
    const cheeks=(x:number,y:number,z:number):P=>{
      const [w,d]=form(y)
      return [s*x,y,d*sqrt(Math.max(0,1-x*x/w/w))+relief(x,y)+z]
    }
    const stroke=(a:Pt,b:Pt,c:Pt,d:Pt,w:number,v:number,col:number)=>bow(a,b,c,d,v,t=>.004+w*sin(PI*t)**.81,cheeks,m.level?6:13,col,s<0)
    stroke([.063,.056],[.163,.19],[.304,.094],[.422,.177],.061,.009,ink)
    stroke([.076,-.038],[.164,-.107],[.301,-.029],[.39,.032],.042,.028,shadow)
    stroke([.076,-.025],[.158,.038],[.26,.051],[.39,.032],.079,.012,ivory)
    stroke([.093,-.061],[.169,-.128],[.304,-.047],[.39,.024],.028,.009,trim)
    stroke([.041,-.243],[.045,-.228],[.084,-.228],[.101,-.24],.021,.013,ink)
    stroke([0,-.341],[.057,-.315],[.074,-.368],[.148,-.329],.042,.011,trim)
    stroke([0,-.379],[.049,-.393],[.089,-.363],[.149,-.339],.041,.009,grey)
    stroke([0,-.353],[.049,-.346],[.079,-.364],[.149,-.337],.017,.024,shadow)
    const crest=(x:number,y:number,d:number):P=>[x*s,y,d+.25-.93*x*x]
    bow([0,.23],[.112,.45],[.459,.14],[.564,-.002],.225,t=>.047+.046*sin(PI*t),crest,10,gold,s<0)
    bow([0,.27],[.112,.54],[.459,.22],[.571,.021],.22,.027,crest,10,gold,s<0)
    if(m.level<2) for(let i=0;i<3;i++) {
      const x=s*(.58-i*.155), y=.29+i*.19
      leaf(s*.304,.17,x-.17*s,y,.14,.28,undefined,ivory)
      bow([s*.304,.17],[s*.48,.28],[s*.34+x,y+.07],[s*.134+x,y+.17],.222,.033)
      bow([s*.304,.17],[s*.274,.36],[s*.17+x,y+.15],[s*.134+x,y+.17],.225,.028)
    }
  }
  bead(gold,0,-.679,.187,.059,.104,.047)
  m.lotus(0,.358,.4,.672)
  bead(gold,0,.36,.465,.125,.193,.054)
  bead(shadow,0,.36,.495,.087,.141,.055)
  bead(light,0,.35,.555,.042,.076,.036)
  bead(gold,0,.162,.51,.037,.066,.025)
}
