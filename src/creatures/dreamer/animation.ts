import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import { gait } from './gait.ts'
import type { Model } from './data.ts'

export type Jump = 'takeoff'|'air'|'land'|'takeoffRun'|'airRun'|'landRun'
export type Gesture=Jump|'idle'|'walk'|'run'|'climb'|'ride'|'rail'|'fall'|'wake'|'glide'
export function clipName(action:Gesture,speed:number) {
  return action==='idle' ? 'stand' : action==='walk' ? gait(speed) : action
}

export type Floor=(x:number,z:number)=>number
const one=new Vector3(1,1,1)
const pitch=new Vector3(1,0,0), roll=new Vector3(0,0,1)
const {clamp,smoothstep}=MathUtils

export function animator(model:Model,keys:Float32Array) {
  const joints=model.bones.map(({name,offset,parent})=>({
    name,parent,offset:new Vector3(...offset),rest:new Vector3(),frame:new Matrix4(),skin:new Matrix4(),
    pose:new Quaternion(),rotation:new Quaternion(),from:new Quaternion(),
  }))
  for(const b of joints) {
    b.rest.copy(b.offset)
    if (b.parent>=0) b.rest.add(joints[b.parent].rest)
  }
  const bone=(name:string)=>joints.find(b=>b.name===name)!
  const spine=bone('spine'),left=bone('arm_L'),right=bone('arm_R')
  const cloth=joints.filter(b=>b.name.startsWith('cloak') || b.name.startsWith('hood')).map(b=>({
    b,depth:Number(b.name.at(-1)),hood:b.name.startsWith('hood'),
  }))
  const feet=['L','R'].map(side=>{
    const foot=bone('foot_'+side), toes=bone('toes_'+side), shin=bone('shin_'+side)
    const heel=foot.rest.clone().setY(0)
    heel.z+=.1
    const ball=toes.rest.clone().setY(0)
    return {foot,toes,shin,thigh:bone('thigh_'+side),heel,ball}
  })
  const heel=new Vector3(), ball=new Vector3(), tilt=new Matrix4(), ankle=new Vector3(), shift=new Vector3()
  const hip=new Vector3(), knee=new Vector3(), bent=new Vector3(), target=new Vector3()
  const axis=new Vector3(), bend=new Vector3(), aim=new Vector3()
  // A high tread shortens the leg enough to require a bent knee. Preserve both bone lengths.
  function climb({thigh,shin,foot}:typeof feet[number]) {
    hip.setFromMatrixPosition(thigh.frame)
    knee.setFromMatrixPosition(shin.frame)
    target.copy(ankle).applyMatrix4(tilt)
    axis.subVectors(target,hip)
    const d=axis.length(), a=shin.offset.lengthSq(), b=foot.offset.lengthSq()
    const along=(d*d+a-b)/(2*d)
    axis.normalize()
    bend.set(0,0,-1).projectOnPlane(axis).normalize()
    bent.copy(hip).addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,a-along*along)))
    q.setFromUnitVectors(axis.subVectors(knee,hip).normalize(),aim.subVectors(bent,hip).normalize())
    tilt.makeRotationFromQuaternion(q)
    tilt.setPosition(shift.copy(hip).applyMatrix4(tilt).negate().add(hip))
    thigh.skin.premultiply(tilt)
    q.setFromUnitVectors(axis.subVectors(ankle,knee).normalize(),aim.subVectors(target,bent).normalize())
    tilt.makeRotationFromQuaternion(q)
    tilt.setPosition(shift.copy(knee).applyMatrix4(tilt).negate().add(bent))
    shin.skin.premultiply(tilt)
  }
  function support(floor:Floor) {
    for(let i=0;i<2;i++) {
      const leg=feet[i], {foot,toes,shin}=leg
      heel.copy(leg.heel).applyMatrix4(foot.skin)
      ball.copy(leg.ball).applyMatrix4(toes.skin)
      const sole=heel.y<ball.y ? heel : ball
      const a=floor(heel.x,heel.z), b=floor(ball.x,ball.z)
      const rise=b-a, run=heel.z-ball.z
      const swing=sole.y*smoothstep(sole.y,.01,.04)
      // On a riser, plant on the higher tread. Else pitch about the loaded
      // end of the boot to preserve the artist's heel strike and toe-off.
      const lift=Math.max(a-heel.y,b-ball.y)+swing
      if(Math.abs(lift)>.62) continue
      ankle.copy(foot.rest).applyMatrix4(foot.skin)
      if(run>.1 && Math.abs(rise)<.8*run) {
        const angle=Math.atan(rise/run), y=(sole===heel ? a : b)+swing
        tilt.makeRotationX(angle)
        shift.copy(sole).applyMatrix4(tilt)
        tilt.setPosition(0,y-shift.y,sole.z-shift.z)
      } else tilt.makeTranslation(0,lift,0)
      foot.skin.premultiply(tilt)
      toes.skin.premultiply(tilt)
      if (lift>=.25) {
        climb(leg)
        continue
      }
      // Taper the ankle offset to zero at the knee.
      shift.copy(ankle).applyMatrix4(tilt).sub(ankle).divideScalar(foot.rest.y-shin.rest.y)
      const m=shin.skin.elements
      m[5]+=shift.y
      m[6]+=shift.z
      m[13]-=shift.y*shin.rest.y
      m[14]-=shift.z*shin.rest.y
    }
  }

  const matrices=new Float32Array(joints.length*16)
  const width=3+4*joints.length
  const q=new Quaternion(), move=new Vector3(), hips=new Vector3(), from=new Vector3()
  let seated=0, fromSeat=0
  let phase=0, last='', then=0, heading=0, elapsed=0, sway=0, billow=0, tip=0
  function animate(action:Gesture,time:number,metres:number,speed:number,wind:number,wake:number,
    facing=0,floor?:Floor,cycle?:number) {
    const name=clipName(action,speed), clip=model.clips[name]
    const dt=clamp(time-then,0,.25), delta=facing-heading
    then=time
    heading=facing
    if(name!==last) {
      if (!clip.stride || name==='climb' || last==='climb') phase=0
      elapsed=last ? 0 : .2
      fromSeat=seated
      from.copy(hips)
      for(let i=0;i<joints.length;i++) joints[i].from.copy(joints[i].pose)
      last=name
    }
    elapsed+=dt
    const takeoff=name.startsWith('takeoff'), landing=name.startsWith('land')
    const jump=takeoff || landing || name.startsWith('air')
    const fade=smoothstep(elapsed,0,takeoff ? .036 : landing ? .052 : jump ? .085 : .17)
    seated=MathUtils.lerp(fromSeat,Number(action==='ride'),fade)
    if (clip.stride && cycle!==undefined) phase=cycle
    else phase+=clip.stride ? metres/clip.stride : dt/clip.seconds
    phase-=Math.floor(phase)
    const f=(name==='wake' ? 1-wake : jump ? clamp((cycle ?? elapsed)/clip.seconds,0,1) : phase)*clip.frames
    const k=Math.min(clip.frames-1,Math.floor(f)), a=clip.start+k*width, b=a+width, u=f-k
    hips.fromArray(keys,a).lerp(move.fromArray(keys,b),u).lerp(from,1-fade)
    for(let i=0;i<joints.length;i++) {
      const j=3+i*4, bone=joints[i]
      bone.pose.fromArray(keys,a+j).slerp(q.fromArray(keys,b+j),u)
      if(fade<1) bone.pose.slerp(bone.from,1-fade)
      bone.rotation.copy(bone.pose)
    }

    if (name==='run') {
      const run=fade*smoothstep(speed,4.2,7.8)
      spine.rotation.premultiply(q.setFromAxisAngle(pitch,-.076*run))
      left.rotation.premultiply(q.setFromAxisAngle(roll,.22*run))
      right.rotation.premultiply(q.setFromAxisAngle(roll,-.22*run))
    }

    const turn=dt ? clamp(Math.atan2(Math.sin(delta),Math.cos(delta))/dt,-5,5) : 0
    sway=MathUtils.damp(sway,clamp(wind,-.24,.24)-.022*turn,8,dt)
    const gust=.016*Math.sin(2.8*time)+.01*Math.sin(5.3*time)
    billow=MathUtils.damp(billow,clamp((speed-clip.stride/clip.seconds)*.009,-.018,.066)+gust,6,dt)
    tip=MathUtils.damp(tip,sway,4,dt)
    for(let i=0;i<cloth.length;i++) {
      const {b,depth,hood}=cloth[i]
      const strength=hood ? depth*.43 : depth*.19
      b.rotation.multiply(q.setFromAxisAngle(pitch,-strength*billow))
      b.rotation.multiply(q.setFromAxisAngle(roll,strength*(hood ? tip : sway)))
    }

    for(let i=0;i<joints.length;i++) {
      const bone=joints[i]
      bone.frame.compose(i ? bone.offset : hips,bone.rotation,one)
      if(i) bone.frame.premultiply(joints[bone.parent].frame)
      bone.skin.copy(bone.frame).setPosition(move.copy(bone.rest).negate().applyMatrix4(bone.frame))
    }
    if(floor) support(floor)
    for(let i=0;i<joints.length;i++) joints[i].skin.toArray(matrices,16*i)
    return seated
  }
  return {animate,matrices,bone,feet}
}
