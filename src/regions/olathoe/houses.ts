import { ash, dark, half, shade, shell, sides, slate, Stone, tau, white } from './stone.ts'

function opening(m:Stone,w:number,h:number,door:boolean,detail:boolean,lit:boolean) {
  const r=w*(door?.33:.22), sill=door?0:h*.23, spring=h-r-.69
  const depth=door?.85:.42
  const glow=lit?0xffe0b9:dark
  if(!detail) {
    m.face([-w/2,0,0],[w/2,0,0],[w/2,h,0],[-w/2,h,0],shell)
    m.patch(shade,6,1,(u,v)=>{
      const a=u*Math.PI
      return [-r*Math.cos(a),v?spring+r*Math.sin(a):sill,.052]
    },door?slate:glow)
    if(!door) m.block(0,sill-.19,0,2*r+.61,.21,.56)
    return
  }
  m.block(0,sill,-depth*.48,w-.14,h-sill-.46,.12,glow)
  m.arch(w,spring,r,h,depth,8)
  if(sill) m.block(0,0,0,w,sill,depth,shell)
  for(const s of sides) {
    m.block(s*(w/2+r)/2,sill,0,w/2-r,spring-sill,depth,shell)
    m.block(s*(r+.11),sill,depth/2,.21,spring-sill,.23)
  }
  m.at(0,0,depth/2-.02,0,()=>m.archivolt(r,spring,.22,10,.19))
  if(door) {
    for(const s of sides) {
      m.block(s*r*.5,0,-.31,r-.045,spring,.12,slate)
      m.block(s*r*.5,.36,-.245,r-.25,spring-.66,.055,dark)
      m.block(s*r*.5,.48,-.212,r-.43,spring-.92,.025,slate)
      m.block(s*(r+.42),0,.54,.39,h,.69)
    }
    m.block(0,spring,0,r*2,.22,.94,ash)
    m.block(0,h-.32,.49,w,.33,1.22)
  } else {
    m.block(0,sill-.14,.16,2*r+.78,.22,.62)
    if(w>4.1) m.block(0,sill,.05,.14,spring-sill,.24,ash)
  }
}

function storey(m:Stone,y:number,w:number,d:number,h:number,entry:boolean,detail:boolean) {
  m.block(0,y,0,w-.84,h,d-.84,ash)
  for(let i=0;i<4;i++) {
    const span=i%2?d:w,depth=i%2?w:d
    const count=entry&&!(i%2)?3:Math.round((span-1.6)/4.25)
    const pitch=(span-1.6)/count
    m.at(0,y,0,i*half,()=>{
      for(let j=0;j<count;j++) {
        const door=entry && i%2===0 && j===1
        const lit=!door && (j+3*i+Math.round(y))%5===2
        m.at((j+.5-count/2)*pitch,0,depth/2-.21,0,()=>opening(m,pitch,h,door,detail,lit))
      }
      for(const s of sides) m.block(s*(span/2-.39),0,depth/2-.34,.84,h,.83,white)
      if(detail) {
        m.block(0,h-.47,depth/2,span,.26,.19,ash)
        m.block(0,h-.19,depth/2,span+.51,.22,.51)
      }
    })
  }
  m.block(0,y+h-.09,0,w+.69,.36,d+.69)
}

export function dwelling(m:Stone,k:number,detail:boolean) {
  const tall=k===1||k===4, drum=k===2||k===4
  const w=16,d=18
  storey(m,0,w,d,5.65,true,detail)
  const ledge=k%2?1.21:.34
  storey(m,5.9,w-2*ledge,d-2*ledge,4.63,false,detail)
  let y=10.8
  if(tall) {
    storey(m,y,12,13,5.61,false,detail)
    y+=5.88
  }
  if(drum) {
    const r=k===2?5.67:4.8
    m.drum(y,r,4.5,12,k===2,detail)
    m.dome(y+4.5,r,r*.73,24,detail)
  } else {
    m.block(0,y,0,12,.64,12,ash)
    if(k===3) {
      m.at(0,0,-1,0,()=>m.dome(y+.63,5,3.72,24,detail))
      for(const s of sides) m.at(5.32*s,0,5.8,0,()=>{
        m.lathe([[y,1.67],[y+3.1,1.49],[y+3.25,1.69],[y+3.54,1.58],[y+5.7,.12]],8)
      })
    } else {
      m.at(k===0?1.8:-2,y+.62,1.4,0,()=>{
        m.block(0,0,0,7,1.47,7,shell)
        m.block(0,1.39,0,7.5,.28,7.5)
        if(k) m.lathe([[1.64,3.5],[2.24,3.5],[2.7,2.9],[2.86,0]],12,shell)
      })
      if(detail) for(const s of sides) m.block(s*5.37,y+.55,0,.54,1.09,12)
    }
  }
}

export function turret(m:Stone,detail:boolean) {
  m.block(0,-1,0,7.5,4,7.5,ash)
  m.block(0,3,0,7.18,.57,7.18)
  m.block(0,3.57,0,6.5,14.3,6.5,shell)
  for(let i=0;i<4;i++) m.at(0,0,0,i*half,()=>{
    for(const s of sides) {
      m.block(2.92*s,3.57,3.18,.66,14.28,.65)
      m.block(1.1*s,12.4,3.26,.57,3.95,.08,slate)
      if(detail) {
        m.block(1.1*s,12.42,3.34,.31,3.69,.11,dark)
        m.at(1.1*s,0,3.25,0,()=>m.archivolt(.225,16.17,.23,6,.25))
      }
    }
  })
  m.block(0,17.49,0,7.48,.72,7.48)
  m.drum(18.19,3.35,5.1,8,false,detail)
  m.dome(23.29,3.35,4,18,detail)
}

export function battlement(m:Stone,detail:boolean) {
  m.block(0,-1,0,12,3.52,4.16,ash)
  m.block(0,2.52,0,12,5.37,3.65,shell)
  m.block(0,7.88,0,12,.41,4.1)
  for(let i=0;i<4;i++) m.at(i*3-4.5,0,0,0,()=>{
    if(detail) {
      m.arch(3,10.18,1,11.6,2.04,7)
      for(const s of sides) m.block(1.25*s,8.29,0,.5,1.89,2.04)
    } else m.block(1.5,8.29,0,.92,3.31,1.9)
  })
  m.block(0,detail?11.6:10.93,0,12,detail?.45:1.12,2.57)
  m.block(0,0,1.76,1.22,12.25,1.32,white)
  m.block(0,12.25,1.76,1.67,.39,1.81,shell)
}

export function gatehouse(m:Stone,w:number) {
  m.arch(w,9.1,6.5,17.4,6.6,24)
  for(const s of sides) {
    m.block(s*(w/2+6.5)/2,-.57,0,w/2-6.5,9.67,6.6,shell)
    m.at(0,0,3.28*s,s===1?0:Math.PI,()=>{
      for(const k of sides) {
        m.block(k*7.38,0,.3,1.7,9.1,.94)
        m.block(k*7.38,8.65,.6,2.22,.48,1.54)
        m.block(k*7.38,0,.57,2.13,.96,1.4,ash)
      }
      m.archivolt(6.51,9.1,1.63,24,.56)
      m.archivolt(6.74,9.1,.21,24,.74)
      m.archivolt(7.96,9.1,.31,24,.72)
      m.block(0,15.54,.64,.82,2.17,.71)
    })
  }
  m.block(0,17.38,0,w+.26,.6,7.85)
  for(let j=-5;j<=5;j++) {
    m.at(1.69*j,17.98,0,0,()=>{
      m.block(.71,0,0,.39,1.36,2.23)
      m.arch(1.69,1.34,.64,2.28,2.26,6)
    })
  }
  m.block(0,20.26,0,w+.35,.31,3.17)
}

export function coronet(m:Stone,r:number,y:number,n:number) {
  for(let i=0;i<n;i++) m.at(r*Math.sin(i*tau/n),y,r*Math.cos(i*tau/n),i*tau/n,()=>{
    m.lathe([[0,.63],[.32,.63],[.54,.43],[1.9,.43],[2.18,.66],[2.62,.4],[3.66,.054],[3.67,0]],8)
  })
}
