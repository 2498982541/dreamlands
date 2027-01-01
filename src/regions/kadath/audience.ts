import { MathUtils, Vector3 } from 'three'
import { round } from './plan.ts'

const smooth=MathUtils.smoothstep
const begin=13, dawnAt=10.8, enter=17
// Two passages of 26.8 and 21.5 s with the pause of the narrator between them.
export const silent=75, patience=130, linger=9
const cues:[seconds:number,name:string,sound:string,gain:number][]=[
  [0,'first-blast','daemon-trumpet',1.5],[3.7,'second-blast','daemon-trumpet',1.5],[7.4,'third-blast','daemon-trumpet',1.5],
  [dawnAt+1.6,'fanfare','ethereal-fanfare',1.2],
]
// What the narrator is doing with his two passages.
export interface Words { speaking:boolean; said:boolean; able:boolean }
const mute:Words={speaking:false,said:false,able:false}
// He comes once, to whoever stands alone in the middle of the hall. After the
// ride into the void he has nothing more to say.
export class Audience {
  time=-1
  spoken=-1
  gone=0
  given=-1
  readonly at=new Vector3(3.4,round,-58)
  yaw=0
  stride=0
  pace=0
  arm=0
  // Where head and eyes turn, against the shoulders and against the head.
  readonly head={yaw:0,pitch:0}
  readonly eyes={yaw:0,pitch:0}
  private beat=0
  private ended=0
  private begun=false
  private goal=new Vector3()

  lit(i:number) {
    const t=this.time-13-(i>>1)*1.05
    return this.time<0 ? 0 : smooth(t,0,.7)*(1-this.gone)
  }

  step(dt:number,feet:Vector3,free:boolean,signal:(name:string)=>void,sound:(name:string,gain:number)=>void,words=mute) {
    const inHall=Math.hypot(feet.x,feet.z)<54 && Math.abs(feet.y-round)<3
    if(this.time<0) {
      if(!free || Math.hypot(feet.x,feet.z)>begin || Math.abs(feet.y-round)>2) return
      this.time=0
    }
    const before=this.time
    this.time+=dt
    for(const [t,name,tone,gain] of cues) if(before<=t && this.time>t) { signal(name); sound(tone,gain) }
    const pulse=Math.floor((this.time-12.8)/1.05)
    if(pulse>this.beat && this.time<enter+30 && this.spoken<0) {
      this.beat=pulse
      if(pulse===1) signal('torches')
      sound('throne-drum',.9)
    }
    if(before<=enter && this.time>enter) signal('herald')
    if(this.time<enter) return
    this.goal.copy(feet).sub(this.at).setY(0)
    const distance=this.goal.length(), way=Math.atan2(this.goal.x,this.goal.z)
    let pace=0
    if(this.spoken<0) {
      // Down the lane, then to a place beside the way: the traveller must not stand before
      // him in the picture, and his right arm shall find the arch.
      const north=this.at.z<feet.z ? -1 : 1, open=this.at.z<-8
      const x=open ? 3.4-this.at.x : feet.x+2.05-this.at.x, z=open ? 1+Math.abs(feet.z-this.at.z) : feet.z+2.75*north-this.at.z
      const l=Math.hypot(x,z)
      if(inHall || this.at.z<-9) {
        pace=1.75*smooth(this.time,enter,enter+1.4)*(open ? 1 : .12+.88*smooth(l,.1,1.5))
        this.at.x+=x/l*pace*dt
        this.at.z+=z/l*pace*dt
        this.stride+=pace*dt
      }
      if(!open && l<.25) { this.spoken=0; signal('speech') }
    } else {
      this.spoken+=dt
      // Nobody is hurried. The gift waits for the last word, or as long as the words would have taken.
      this.begun||=words.speaking
      this.ended=words.said && !words.speaking ? this.ended+dt : 0
      const due=words.speaking ? false : words.able ? this.ended>1.6 || this.spoken>(this.begun ? patience : silent) : this.spoken>silent
      if(this.given<0 && due) { this.given=0; signal('gift') }
      if(this.given>=0) {
        const was=this.given
        this.given+=dt
        if(was<1.4 && this.given>=1.4) sound('wing-rush',1.3)
      }
      this.arm=this.given<0 ? 0 : smooth(this.given,0,2.6)*(1-smooth(this.given,15,19))
      if(this.given>linger && (distance>34 || !free)) this.gone=Math.min(1,this.gone+dt*.55)
    }
    this.pace+=(pace/1.75-this.pace)*Math.min(1,dt*3.5)
    // The shoulders follow late, the head sooner, the eyes at once.
    const off=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
    const behind=off(way-this.yaw)
    if(this.spoken<0) this.yaw+=behind*Math.min(1,dt*2.4)
    else if(Math.abs(behind)>.42) this.yaw+=(behind-Math.sign(behind)*.42)*Math.min(1,dt*1.1)
    // Between the two speeches he looks along the empty seats, and at the gift to the arch behind him.
    const idle=this.spoken>0 && !words.speaking && this.given<0 ? smooth(this.spoken,30,33)*(1-smooth(this.spoken,43,47)) : 0
    const glance=.72*idle*Math.sin((this.spoken-30)*.42)-.55*this.arm*(1-smooth(this.given,5,7))
    const wish=MathUtils.clamp(off(way-this.yaw)*(1-Math.min(1,Math.abs(glance)))+glance,-.85,.85)
    const down=MathUtils.clamp(Math.atan2(.78,Math.max(1.4,distance)),0,.42)
    this.head.yaw+=(wish-this.head.yaw)*Math.min(1,dt*1.3)
    this.head.pitch+=(.55*down-.05-this.head.pitch)*Math.min(1,dt*1.1)
    this.eyes.yaw=MathUtils.clamp(off(way-this.yaw)-this.head.yaw+glance*.4,-.5,.5)
    this.eyes.pitch=MathUtils.clamp(down-this.head.pitch,-.2,.3)
  }
  dawn(out:{set(x:number,y:number,z:number,w:number):unknown}) {
    const t=this.time
    if(t<0) return void out.set(0,0,0,0)
    const c=(k:number)=>.55+.45*Math.sin(t*.47+k)
    out.set(c(0),c(2.4)*.8,c(4.3),smooth(t,dawnAt,dawnAt+5)*(.30-.16*smooth(this.spoken,0,6))*(1-this.gone))
  }
  get blast() {
    let v=0
    for(const [t] of cues.slice(0,3)) { const s=this.time-t; if(s>0 && s<3.6) v=Math.max(v,smooth(s,0,.12)*(1-smooth(s,1.6,3.4))*(.7+.3*Math.sin(s*47))) }
    return v
  }
}
