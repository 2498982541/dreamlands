import { MathUtils } from 'three'
import { createRenderer } from '../render/targets.ts'
import { image } from './image.ts'
import type { Grade, Shot } from './shots.ts'
import { world, type Jitter } from './world.ts'

export interface Setup { grade: Grade; final?: boolean; lod?: number; samples?: number; label?: string }
declare global {
  interface Window { film: typeof openShot; __ERROR__?: string }
}

// Radical inverse: the same spread of samples for every frame and every machine.
function halton(i: number, base: number) {
  let f = 1, r = 0
  for (; i>0; i = Math.floor(i/base)) r += (f /= base)*(i%base)
  return r
}
function disc(a: number, b: number) {
  const r = Math.sqrt(a), turn = 2*Math.PI*b
  return [r*Math.cos(turn), r*Math.sin(turn)] as const
}
function jitters(count: number) {
  return Array.from({length:count}, (_,i): Jitter & {time:number} => {
    const n = i+1
    const [lensX,lensY] = disc(halton(n,5),halton(n,7)), [sunX,sunY] = disc(halton(n,11),halton(n,13))
    return { x:halton(n,2)-.5, y:halton(n,3)-.5, lensX, lensY, sunX:sunX/2, sunY:sunY/2,
      // A half-turn shutter, centred on the frame.
      time: ((i+.5)/count-.5)/2 }
  })
}

async function fonts() {
  const faces = ['book','song'].map((file,i)=>new FontFace(['Book','Song'][i],`url('/audio/${file}.woff2')`))
  await Promise.all(faces.map(async face=>document.fonts.add(await face.load())))
}
function lettering(width: number, height: number, lines: string[] = [], label?: string) {
  const canvas = Object.assign(document.createElement('canvas'),{width,height})
  const pen = canvas.getContext('2d')!
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  pen.fillStyle = '#e9dfc6'
  // Two lines are the name of the film, and its English stands large.
  const name = lines.length===2, size = height/(name ? 11 : 26)
  let y = height/2-(name ? .1 : (lines.length-1)*.85)*size
  for (const line of lines) {
    const latin = /^[\x20-\x7e]*$/.test(line), scale = name && !latin ? .5 : 1
    pen.font = `${Math.round(size*scale)}px Book, Song, "Noto Serif CJK SC", serif`
    pen.letterSpacing = name ? `${Math.round(size*(latin ? .16 : .3))}px` : '0px'
    pen.fillText(line,width/2+(name ? size*.08 : 0),y)
    y += size*(name ? 1.05 : 1.7)
  }
  pen.letterSpacing = '0px'
  if (label) {
    pen.textAlign = 'left'
    pen.font = `${Math.round(height/22)}px monospace`
    pen.lineWidth = 3
    pen.strokeText(label,height/40,height-height/22)
    pen.fillText(label,height/40,height-height/22)
  }
  return canvas
}

async function openShot(shot: Shot, setup: Setup) {
  const canvas = document.querySelector('canvas')!, renderer = createRenderer(canvas)
  const width = innerWidth, height = innerHeight
  await fonts()
  const final = !!setup.final
  const stage = shot.black ? undefined : await world(shot,final,setup.lod??3,renderer)
  if (!stage) renderer.setSize(width,height,false)
  const picture = image(renderer,width,height,setup.grade,final ? .012 : 0,lettering(width,height,shot.title,setup.label))
  const release = stage?.graph.gpu.queue.reserve('targets',picture.bytes)
  if (stage) stage.graph.probe.linear = frame => picture.accumulate(frame)
  const samples = final ? jitters(setup.samples??16) : []
  const look = (t: number, frame: number) => {
    const e = shot.exposure??0, [i,o] = shot.fade??[0,0]
    return { frame, exposure: typeof e==='number' ? e : MathUtils.lerp(...e,t/shot.seconds),
      fade: MathUtils.clamp(Math.min(i ? t/i : 1, o ? (shot.seconds-t)/o : 1),0,1) }
  }
  async function exposed(t: number, fps: number) {
    picture.reset()
    if (!stage) return
    if (!final) return stage.sample(t)
    for (const jitter of samples) await stage.sample(t+jitter.time/fps,jitter)
  }
  const png = () => new Promise<Blob>(done=>canvas.toBlob(blob=>done(blob!)))

  async function still(t: number) {
    await exposed(t,24)
    picture.show(look(t,Math.round(t*24)))
    return png()
  }

  /** The whole shot as VP9 in an IVF file, for the animatic. */
  async function clip(fps: number) {
    const count = Math.round(shot.seconds*fps), chunks: ArrayBuffer[] = []
    const head = new DataView(new ArrayBuffer(32))
    for (const [i,c] of [...'DKIF'].entries()) head.setUint8(i,c.charCodeAt(0))
    head.setUint16(6,32,true)
    for (const [i,c] of [...'VP90'].entries()) head.setUint8(8+i,c.charCodeAt(0))
    head.setUint16(12,width,true); head.setUint16(14,height,true)
    head.setUint32(16,fps,true); head.setUint32(20,1,true); head.setUint32(24,count,true)
    chunks.push(head.buffer)
    const encoder = new VideoEncoder({ error: e=>{ window.__ERROR__ = String(e) }, output: chunk=>{
      const data = new Uint8Array(12+chunk.byteLength), view = new DataView(data.buffer)
      view.setUint32(0,chunk.byteLength,true)
      view.setBigUint64(4,BigInt(Math.round(chunk.timestamp*fps/1e6)),true)
      chunk.copyTo(data.subarray(12))
      chunks.push(data.buffer)
    } })
    encoder.configure({ codec:'vp09.00.31.08', width, height, framerate:fps, bitrate:2_500_000 })
    for (let i=0;i<count;i++) {
      await exposed(i/fps,fps)
      picture.show(look(i/fps,i))
      const frame = new VideoFrame(canvas,{timestamp:Math.round(i*1e6/fps)})
      encoder.encode(frame,{keyFrame:i%(fps*2)===0})
      frame.close()
    }
    await encoder.flush()
    encoder.close()
    return new Blob(chunks)
  }

  let encoder: VideoEncoder | undefined, chunks: Uint8Array<ArrayBuffer>[] = []
  const hashes: string[] = [], times: number[] = [], kept = new Map<number,Blob>()
  const count = Math.round(shot.seconds*24)
  async function hevc() {
    const config = { codec:'hvc1.2.4.L153.B0', width, height, framerate:24, bitrate:100_000_000,
      bitrateMode:'variable', hardwareAcceleration:'prefer-hardware', hevc:{format:'annexb'} } as VideoEncoderConfig
    if (!(await VideoEncoder.isConfigSupported(config)).supported) throw Error('No 10 bit HEVC encoder here')
    const made = new VideoEncoder({ error: e=>{ window.__ERROR__ = String(e) }, output: chunk=>{
      const data = new Uint8Array(chunk.byteLength)
      chunk.copyTo(data)
      chunks.push(data)
    } })
    made.configure(config)
    return made
  }
  /**
   * Frames [from,to) at 4K. With `sink` each frame's planes are posted there for the machine's own
   * encoder; without, they come back as an Annex B stream to be appended to the pieces before.
   */
  async function render(from: number, to: number, sink?: string) {
    if (!sink) encoder ??= await hevc()
    for (let i=from;i<to;i++) {
      const began = performance.now()
      await exposed(i/24,24)
      const state = look(i/24,i), planes = picture.planar(state)
      times.push((performance.now()-began)/1000)
      hashes.push([...new Uint8Array(await crypto.subtle.digest('SHA-256',planes))].map(b=>b.toString(16).padStart(2,'0')).join(''))
      if (i===count>>1) {
        picture.show(state)
        kept.set(i,await new Promise<Blob>(done=>canvas.toBlob(blob=>done(blob!),'image/jpeg',.88)))
      }
      if (sink) {
        // Chrome takes two seconds to send 25 MB from a typed array, and thirty milliseconds from a Blob.
        const answer = await fetch(sink,{method:'POST',body:new Blob([planes])})
        if (!answer.ok) throw Error('encoder '+answer.status)
        // Sent frames wait for the collector, which does not see their size; past 2 GB Chrome refuses new ones.
        if (i%24===23) (globalThis as { gc?: ()=>void }).gc?.()
        continue
      }
      const frame = new VideoFrame(planes,{ format:'I420P10' as VideoPixelFormat, codedWidth:width, codedHeight:height,
        timestamp:Math.round(i*1e6/24), colorSpace:{primaries:'bt709',transfer:'bt709',matrix:'bt709',fullRange:false} })
      encoder!.encode(frame,{keyFrame:i===from || i%48===0})
      frame.close()
      while (encoder!.encodeQueueSize>4) await new Promise(go=>setTimeout(go,5))
      if (window.__ERROR__) throw Error(window.__ERROR__)
    }
    await encoder?.flush()
    const made = new Blob(chunks)
    chunks = []
    return made
  }

  Object.assign(window,{ still, clip, render, kept:(i:number)=>kept.get(i),
    report:()=>({ hashes, times, memory:stage?.graph.gpu.queue.peak }),
    close:()=>release?.() })
  return { memory:stage?.graph.gpu.queue.peak }
}
window.film = openShot
