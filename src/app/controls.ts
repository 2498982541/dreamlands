import { shipArm } from '../travel/camera.ts'
import type { SaveState } from '../core/save.ts'
import { Controls, dt, type Simulation } from '../travel/simulation.ts'

function gamepadsAllowed() {
  try {
    navigator.getGamepads()
    return true
  } catch (error) {
    if (error instanceof DOMException && error.name==='SecurityError') return false
    throw error
  }
}

function axis(x: number) {
  return Math.abs(x)<.15 ? 0 : Math.sign(x)*(Math.abs(x)-.15)/.85
}

const menuKeys=['Enter','Escape','','','Tab','Tab','Minus','Equal','KeyM','Escape','','','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
const travelKeys=['Space','KeyC','KeyF','KeyH','','KeyN','','','KeyM','Escape','','','KeyG']
export type Destination=ReturnType<Simulation['nextHarbour']>

export async function controls(state:SaveState,signal:AbortSignal,
  playing:()=>boolean,action:(code:string,shift:boolean)=>void,unlock:()=>void) {
  const c=new Controls(), keys=new Set<string>()
  const canvas=document.querySelector('body > canvas')
  // Chromium logs a policy violation even when the request rejection is handled.
  const policy=canvas && !window.desktop && (await fetch(location.pathname)).headers.get('content-security-policy')
  const sandbox=policy && policy.split(';').find(d=>d.trim().startsWith('sandbox'))
  const blocked=sandbox && !sandbox.includes('allow-pointer-lock')
  let dx=0,dy=0,wheel=0,held=0,pad:Gamepad|undefined,gamepad=false,running=false
  let locking=false,releasing=false
  let choice:Destination|undefined,step=0,confirm=false,until=0,recall=false
  function clear() {
    keys.clear()
    dx=dy=wheel=step=0
    running=confirm=recall=false
    choice=undefined
    c.consume()
  }

  async function lock(raw=true):Promise<void> {
    if (blocked || !canvas || !playing() || locking || releasing || document.pointerLockElement) return
    locking=true
    let retry=false
    try {
      await canvas.requestPointerLock({unadjustedMovement:raw})
    } catch (error) {
      if (!(error instanceof DOMException)) throw error
      if (raw && error.name==='NotSupportedError') retry=true
      // A gamepad or a synthetic key may not grant activation, nor a window in the background. A click retries.
      else if (!['NotAllowedError','SecurityError','AbortError','WrongDocumentError'].includes(error.name)) throw error
    } finally {
      locking=false
    }
    if(retry) await lock(false)
  }
  function release() {
    if(!releasing && document.pointerLockElement) {
      releasing=true
      document.exitPointerLock()
    }
  }
  // Coalesce rapid menu changes before starting an asynchronous unlock.
  function syncPointer() {
    queueMicrotask(()=>playing()?void lock():release())
  }
  function pause() {
    if(playing()) action('Escape',false)
  }
  document.addEventListener('pointerlockchange',()=>{
    if(document.pointerLockElement) {
      if(!playing()) release()
    } else if(releasing) {
      releasing=false
      if(playing()) void lock()
    } else pause()
  },{signal})
  signal.addEventListener('abort',release)
  window.addEventListener('blur',pause,{signal})
  document.addEventListener('visibilitychange',()=>{if(document.hidden) pause()},{signal})

  function travel(code:string,shift:boolean) {
    switch(code) {
      case 'KeyF': c.act=true; break
      case 'KeyR': c.wake=true; break
      case 'KeyT': c.unstick=true; break
      case 'Space': c.jump=true; break
      case 'KeyH': step+=shift?-1:1; break
      case 'Enter': confirm=true; break
      case 'KeyG': state.settings.travel.free=!state.settings.travel.free; break
      // The story's key on to the next chapter.
      case 'KeyN': action(code,false); break
    }
  }
  window.addEventListener('keydown',e=>{
    gamepad=false
    if(!e.repeat) unlock()
    if(!playing()||e.code==='KeyM'||e.code==='Escape') {
      e.preventDefault()
      if(!e.repeat||/Arrow|Key[WASD]|Equal|Minus/.test(e.code)) action(e.code,e.shiftKey)
      return
    }
    if(!e.repeat) travel(e.code,e.shiftKey)
    keys.add(e.code)
  },{signal})
  window.addEventListener('keyup',e=>keys.delete(e.code),{signal})
  window.addEventListener('pointerdown',e=>{
    gamepad=false
    unlock()
    if(e.target===canvas) void lock()
  },{signal})
  window.addEventListener('pointermove',e=>{
    if(!e.movementX && !e.movementY) return
    gamepad=false
    if(playing() && (document.pointerLockElement || e.target===canvas)) {
      dx+=e.movementX
      dy+=e.movementY
    }
  },{signal})
  function zoom(sim:Simulation,delta:number) {
    const travel=state.settings.travel
    if (sim.mode==='aboard' || sim.journey?.route.mode==='aboard')
      travel.shipArm=Math.min(shipArm.far,Math.max(shipArm.near,(travel.shipArm ?? shipArm.near)*Math.exp(delta*.48)))
    else travel.arm=Math.min(8,Math.max(3.5,(travel.arm ?? 4.5)+delta))
  }
  window.addEventListener('wheel',e=>{
    if(playing()) wheel+=e.deltaY*(e.deltaMode ? .12 : .004)
  },{signal})

  const axes=[0,0,0,0]
  function poll() {
    // Windows does not always give the pad in the hand the first slot.
    const device=navigator.getGamepads().find(d=>d?.mapping==='standard'&&d.buttons.length>=16&&d.axes.length>=4)
    if(!device) {
      held=0
      running=false
      pad=undefined
      return
    }
    pad=device
    let mask=0
    for(let i=0;i<16;i++) if(device.buttons[i].pressed) mask|=1<<i
    const pressed=mask&~held
    held=mask
    for(let i=0;i<4;i++) {
      const value=axis(device.axes[i])
      if(value && (!axes[i]||Math.abs(value-axes[i])>.04)) gamepad=true
      axes[i]=value
    }
    if(!axes[0]&&!axes[1]) running=false
    if(!pressed) return
    gamepad=true
    unlock()
    for(let i=0;i<16;i++) if(pressed&1<<i) {
      if(!playing()||i===8||i===9) {
        // A button that no page reads is still "any key" on the title.
        action(menuKeys[i],i===4)
        return
      }
      if(i===10) running=true
      else travel(travelKeys[i],device.buttons[4].pressed)
    }
  }

  function course(port:Destination) {
    if(port.passage) c.depart=true
    else c.harbour=port.id
    choice=undefined
  }
  const key=(code:string)=>Number(keys.has(code))
  function read(sim:Simulation) {
    const {speed,invert}=state.settings.controls!
    c.forward=key('KeyW')-key('KeyS')
    c.right=key('KeyD')-key('KeyA')
    c.rise=Number(keys.has('KeyE')||keys.has('Space'))-Number(keys.has('KeyQ')||keys.has('KeyC'))
    c.sprint=keys.has('ShiftLeft')||keys.has('ShiftRight')
    c.yaw=-dx*.00003*speed+dt*2*(key('ArrowLeft')-key('ArrowRight'))
    c.pitch=-dy*.00003*speed+dt*1.55*(key('ArrowUp')-key('ArrowDown'))
    dx=dy=0
    if(wheel) { zoom(sim,wheel); wheel=0 }
    if(pad&&playing()) {
      c.right+=axes[0]
      c.forward-=axes[1]
      c.yaw-=axes[2]*2.75*dt
      if(pad.buttons[11].pressed) zoom(sim,axes[3]*dt*3)
      else c.pitch-=axes[3]*2.2*dt
      c.rise+=Number(pad.buttons[0].pressed)-Number(pad.buttons[1].pressed)
      c.sprint||=running||pad.buttons[4].pressed
    }
    if(invert) c.pitch*=-1
    if(state.settings.travel.free || sim.mode!=='walk'&&sim.mode!=='run') c.jump=false
    if(step && sim.destination) recall=true
    else if(step && sim.sailing) {
      choice=sim.nextHarbour(state.visited,choice?.id??'',step)
      until=sim.time+2
    }
    step=0
    if(!sim.sailing || c.wake || (c.forward || c.right) && !(c.act && choice?.passage)) choice=undefined
    if(choice && (confirm || sim.time+1e-8>=until || c.act && choice.passage)) {
      course(choice)
      c.act=false
    }
    if(c.act) {
      choice=undefined
      if(sim.interaction()?.kind==='passage') {
        c.act=false
        c.depart=true
      }
    }
    confirm=false
    return c
  }
  return {clear,poll:gamepadsAllowed()?poll:()=>{},read,syncPointer,course,
    get gamepad(){return gamepad},get choice(){return choice},
    recalled(){const value=recall; recall=false; return value}}
}
