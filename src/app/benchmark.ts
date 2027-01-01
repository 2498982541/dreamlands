import type { Adapter } from '../../electron/adapters.ts'
import type { DreamClock } from '../core/clock.ts'
import { load } from '../core/save.ts'
import type { Recording } from '../travel/benchmark.ts'
import { dt } from '../travel/simulation.ts'
import type { startGame } from './game.ts'
import { pace } from './pace.ts'

declare global {
  interface Window {
    desktop?: {
      started: number
      benchmark(): void
      quit(): void
      adapters(): Promise<Adapter[]>
      details(): Promise<{ packageBytes:number; electron:string; gpu:object; features:object }>
      report(result: object): Promise<string>
    }
  }
}

export async function recording(): Promise<Recording> {
  return (await fetch('/flight.json')).json()
}

const say = (zh: string, en: string) => load()?.settings.language==='en' ? en : zh

function panel(title: string, body: string) {
  const page = document.createElement('section')
  page.id = 'result'
  page.style.cssText = 'position:fixed;inset:0;overflow:auto;display:grid;place-items:center;background:#101921;color:#f4e5be;font:clamp(16px,2.35vh,28px)/1.65 Book,Song,Extra,serif;text-align:center'
  page.innerHTML = `<div style="width:min(86vw,36em);padding:2em 0">
    <h1 style="font-weight:400;letter-spacing:.2em;color:#edcd8a">${title}</h1>
    ${body}<button style="font:inherit;background:transparent;color:#edcd8a;padding:.2em 2em;border:1px solid;cursor:pointer;margin-top:1.5em">${window.desktop?say('退出','Quit'):say('返回','Back')}</button></div>`
  page.querySelector('button')!.onclick = () => window.desktop ? window.desktop.quit() : location.assign('/')
  document.body.replaceChildren(page)
  return page
}

export function rendererName(gl: WebGL2RenderingContext): string {
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  return gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
}

export function checkGraphics(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2',{ alpha:true,antialias:false,powerPreference:'high-performance' })
  function unavailable(reason: string): never {
    panel(say('无法启动幻梦境','Dreamlands cannot start'),reason+say('。<br>请更新显卡驱动，并在 Windows 图形设置中为幻梦境选择高性能显卡。',
      '.<br>Update the graphics driver, and choose the high-performance card for Dreamlands in the graphics settings of Windows.'))
    throw new Error(reason)
  }
  if (!gl) return unavailable(say('此设备未启用 WebGL 2','WebGL 2 is not available on this device'))
  if (!gl.getExtension('EXT_color_buffer_float')) unavailable(say('缺少图形扩展 EXT_color_buffer_float','The graphics extension EXT_color_buffer_float is missing'))
  if (window.desktop && /swiftshader|llvmpipe|software|basic render|\bwarp\b/i.test(rendererName(gl)))
    unavailable(say('正在使用软件渲染','The picture would be drawn by software, without a graphics card'))
}

const average = (ms: number[]) => 1000*ms.length/ms.reduce((sum,t) => sum+t,0)
const slowest = (ms: number[]) => average(ms.toSorted((a,b) => b-a).slice(0,Math.ceil(ms.length/100)))
const pass = (ok: boolean) => ok ? say('达标','passed') : say('未达标','not reached')

async function finish(path: Recording, gl: WebGL2RenderingContext, readyMs: number, startupMs: number, intervalsMs: number[], cpuMs:number[], stalls:object[], graphics:object) {
  // Without vertical sync two pictures are queued and the third waits. The intervals of the processor
  // then alternate, 9 26 9 26, while the pictures reach the screen evenly. A person sees the mean of two.
  const pairs = intervalsMs.slice(1).map((ms,i) => (ms+intervalsMs[i])/2)
  const fps = average(intervalsMs), raw = slowest(intervalsMs), low = slowest(pairs)
  const { drawingBufferWidth:width,drawingBufferHeight:height } = gl
  const details = await window.desktop?.details()
  const checks = {
    resolution:width===2560 && height===1440, average:fps>=60, low:low>=45,
    startup:startupMs<=15000, size:details ? details.packageBytes<=2e9 : null,
  }
  const AC6 = checks.resolution && checks.average && checks.low
  const AC7 = checks.size===null ? null : checks.size && checks.startup
  const result = {
    path:path.seed, version:path.version, settings:path.settings, start:path.start, steps:path.samples.length,
    width,height,renderer:rendererName(gl),...details,...graphics,intervalsMs,averageFps:fps,low1PercentFps:low,low1PercentRawFps:raw,
    readyMs,startupMs,checks,AC6,AC7,stalls,
    cpu:{max:Math.max(...cpuMs),p99:cpuMs.sort((a,b)=>b-a)[Math.floor(cpuMs.length/100)]},
  }
  const file = await window.desktop?.report(result)
  const page = panel(say('幻梦境 · 测帧结果','Dreamlands · Benchmark'),`
    <div style="border-block:1px solid #75654c;padding:.8em 0;font-variant-numeric:tabular-nums">
      ${say('平均帧率','Average')} ${fps.toFixed(1)} fps · ${say('最慢 1% 帧率','Slowest 1%')} ${low.toFixed(1)} fps<br>
      ${say('启动用时','Start')} ${(startupMs/1000).toFixed(1)} s · ${say('分辨率','Resolution')} ${width} × ${height}
      <div style="font-size:.8em;overflow-wrap:anywhere;margin-top:1em" id="renderer"></div>
    </div>
    <p>${say('帧率','Frame rate')} ${pass(AC6)}${AC7===null?'':` · ${say('启动与体积','Start and size')} ${pass(AC7)}`}</p>
    <small style="display:block;overflow-wrap:anywhere" id="file"></small>`)
  page.querySelector('#renderer')!.textContent = result.renderer
  page.querySelector('#file')!.textContent = file ?? say('浏览器测试仅供参考','A browser gives a rough idea only')
  return result
}

export async function measure(game: Awaited<ReturnType<typeof startGame>>, gl: WebGL2RenderingContext,
  clock: DreamClock, draw: (seconds: number) => {cpu:{prepare:number;simulation:number};renderMs:number;uploaded:number},
  graphics:()=>object) {
  const player = game.benchmark.player!
  const intervals: number[] = [], cpuMs:number[]=[]
  const elapsed = () => performance.timeOrigin+performance.now()-(window.desktop?.started ?? performance.timeOrigin)
  const ready = elapsed()
  // Include the first completed GPU frame, chart worker and shader warmup in launch time.
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
  await new Promise(requestAnimationFrame)
  const startup = elapsed()
  let previous = performance.now()
  // Without vertical sync nothing holds the CPU back: it would queue frames until the driver blocks for hundreds of milliseconds.
  const flight: WebGLSync[] = []
  const stalls:{time:number;frame:number;drawMs:number;cpuMs:number;uploaded:number}[]=[]
  async function render(seconds: number,catchUp=0) {
    const {cpu,renderMs,uploaded}=draw(seconds)
    const submitted=performance.now()
    cpuMs.push(catchUp+cpu.simulation+cpu.prepare+renderMs)
    flight.push(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)!)
    gl.flush()
    do {
      await new Promise(requestAnimationFrame)
      // A lost context never signals its fences.
      if (gl.isContextLost()) {
        panel(say('测帧中断','The benchmark stopped'),say('图形设备丢失。','The graphics device was lost.'))
        throw new Error('Context lost')
      }
    } while (flight.length>1 && gl.getSyncParameter(flight[0],gl.SYNC_STATUS)!==gl.SIGNALED)
    if (flight.length>1) gl.deleteSync(flight.shift()!)
    const frame=performance.now()-previous
    if (frame>25) stalls.push({time:game.sim.time,frame,drawMs:submitted-previous,cpuMs:cpuMs.at(-1)!,uploaded})
  }
  const even=pace()
  await render(0)
  do {
    const now = performance.now()
    intervals.push(now-previous)
    let seconds = even(now-previous)/1000
    previous = now
    // Interactive play caps catch-up at five ticks. Retain elapsed time on slow GPUs.
    const begin=performance.now()
    while (seconds>5*dt && !player.done) {
      clock.step(game.advance(5*dt))
      seconds -= 5*dt
    }
    await render(seconds,performance.now()-begin)
  } while (!player.done)
  return finish(player.path,gl,ready,startup,intervals,cpuMs,stalls,graphics())
}
