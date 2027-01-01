import { temporary } from '../scratch.ts'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { chmodSync, mkdirSync, readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { runInNewContext } from 'node:vm'
import { resolve } from 'node:path'
import { writeReport } from '../../../electron/report.ts'
import { origin, serve } from '../../../electron/static.ts'
import { app as directory } from '../../package/runtime.ts'

const scratch = temporary('shell')
const switches = new Map<string,string>()
const hooks = new EventEmitter()
const life = new EventEmitter()
const shutdown:string[] = []
let lock = true
let relaunch:string[]
const handlers = new Map<string,Function>()
const options = new Map<string,string>()
let window: BrowserWindow

// Run the shipped entry point with the Electron boundary replaced on the socket-free build host.
export const app = {
  commandLine:{ appendSwitch:(key:string,value:string) => switches.set(key,value) },
  setName() {}, on:life.on.bind(life), disableDomainBlockingFor3DAPIs() {},
  requestSingleInstanceLock:(data:object) => {
    assert.deepEqual(data,{benchmark:process.argv.includes('--benchmark')})
    return lock
  },
  quit:() => shutdown.push('quit'), async whenReady() {}, getAppPath:() => resolve(directory), getPath:() => scratch,
  getAppMetrics:() => [{ pid:process.pid,creationTime:1000 }],
  setPath:(key:string,value:string) => options.set(key,value),
  relaunch:({args}:{args:string[]}) => { relaunch=args },
}
export const protocol = {
  registerSchemesAsPrivileged:([{privileges}]:{privileges:Record<string,boolean>}[]) =>
    assert.ok(privileges.standard && privileges.secure && privileges.supportFetchAPI && privileges.stream),
  handle:(scheme:string,fn:Function) => handlers.set(scheme,fn),
}
export const ipcMain = {
  on:(key:string,fn:Function) => handlers.set(key,fn),
  handle:(key:string,fn:Function) => handlers.set(key,fn),
}
export const session = { defaultSession:{
  flushStorageData:() => shutdown.push('flush'),
  webRequest:{ onBeforeRequest:(fn:Function) => handlers.set('request',fn) },
  setPermissionRequestHandler:(fn:Function) => handlers.set('permission',fn),
  setPermissionCheckHandler:(fn:Function) => handlers.set('check',fn),
  setDevicePermissionHandler:(fn:Function) => handlers.set('device',fn),
  on() {},
} }
export const Menu = { setApplicationMenu:(menu:unknown) => assert.equal(menu,null) }
export class BrowserWindow {
  webContents = Object.assign(hooks,{
    setWindowOpenHandler:(fn:Function) => handlers.set('popup',fn), getURL:() => this.url,
  })
  full = false
  url = ''
  closed = false
  minimized = true
  focused = false
  isMinimized() { return this.minimized }
  restore() { this.minimized = false }
  focus() { this.focused = true }
  constructor({webPreferences:p}:{webPreferences:Record<string,boolean>}) {
    assert.ok(p.sandbox && p.contextIsolation && !p.nodeIntegration && !p.backgroundThrottling)
    window = this
  }
  maximize() {}
  show() {}
  loadURL(url: string) { this.url = url }
  isFullScreen() { return this.full }
  setFullScreen(on: boolean) { this.full = on }
  close() { this.closed = true; life.emit('window-all-closed') }
}

export async function shell() {
  const intercept = registerHooks({ resolve(id,context,next) {
    if (id==='electron') return { url:import.meta.url,shortCircuit:true }
    return next(id,context)
  } })
  async function launch(name:string) {
    shutdown.length = 0
    life.removeAllListeners()
    hooks.removeAllListeners()
    await import(resolve(directory,'main.js')+'?'+name)
  }
  let desktop!: { started:number; benchmark():void; quit():void }
  runInNewContext(readFileSync(directory+'/preload.cjs','utf8'),{
    require:() => ({
      contextBridge:{ exposeInMainWorld:(name:string,api:typeof desktop) => {
        assert.equal(name,'desktop')
        desktop=api
      } },
      ipcRenderer:{ send:(key:string) => handlers.get(key)!() },
    }),
    process:{ argv:['--dream-start=1000'] },
  })
  assert.equal(desktop.started,1000)
  lock = false
  await launch('secondary')
  assert.deepEqual(shutdown,['quit'])
  assert.equal(handlers.has('dream'),false)
  lock = true
  await launch('play')
  assert.equal(window.url,origin+'index.html')
  const second = (benchmark:boolean) => life.emit('second-instance',{},[],scratch,{benchmark})
  second(false)
  assert.ok(window.focused && !window.minimized && !window.closed)
  desktop.benchmark()
  assert.ok(window.closed)
  assert.deepEqual(shutdown,['flush','quit'])
  assert.deepEqual(relaunch,['--benchmark'])
  relaunch = []
  await launch('forward')
  second(true)
  assert.deepEqual(relaunch,['--benchmark'])
  assert.deepEqual(shutdown,['flush','quit'])
  process.argv.push(...relaunch)
  await launch('benchmark')
  process.argv.pop()
  intercept.deregister()
  assert.equal(window.url,origin+'index.html?benchmark')
  assert.equal(options.get('userData'),scratch+'/Dreamlands')
  assert.equal(options.get('sessionData'),options.get('userData'))
  assert.equal(switches.get('force-color-profile'),'srgb')
  for (const flag of ['force_high_performance_gpu','disable-gpu-vsync','disable-frame-rate-limit'])
    assert.ok(switches.has(flag))
  assert.equal(handlers.get('popup')!().action,'deny')
  // location.reload() must pass, for the Bronze Gate and a lost context. Nothing else may.
  const stopped = (url:string) => {
    let prevented = false
    hooks.emit('will-frame-navigate',{ url,preventDefault() { prevented=true } })
    return prevented
  }
  assert.equal(stopped(window.url),false,'the page cannot reload itself')
  for (const url of [origin,origin+'index.html',window.url+'#x','https://example.org/']) assert.ok(stopped(url),url)
  assert.equal(handlers.get('device')!(),false)
  assert.equal(handlers.get('check')!(),false)
  handlers.get('permission')!(null,'media',(value:boolean) => assert.equal(value,false))
  for (const url of [origin,'https://example.org/','http://127.0.0.1/','file:///','dream://other/']) {
    handlers.get('request')!({url},({cancel}:{cancel:boolean}) => assert.equal(cancel,url!==origin))
  }
  const html = await handlers.get('dream')!(new Request(window.url))
  assert.equal(html.status,200)
  assert.equal(await html.text(),readFileSync(directory+'/web/index.html','utf8'))
  for (const key of ['F11','Enter']) {
    hooks.emit('before-input-event',{ preventDefault() {} },{ type:'keyDown',key,alt:key==='Enter' })
    assert.equal(window.full,key==='F11')
  }
  desktop.quit()
  assert.deepEqual(shutdown,['flush','quit'])
  assert.ok(window.closed)
  const root = directory+'/web'
  const opus = origin+'audio/ambience/breeze.opus'
  const tail = await serve(root,new Request(opus,{headers:{Range:'bytes=-8'}}))
  assert.equal(tail.status,206)
  assert.equal((await tail.arrayBuffer()).byteLength,8)
  assert.equal((await serve(root,new Request(opus,{headers:{Range:'bytes=100-50'}}))).status,416)
  const locked = scratch+'/read-only'
  mkdirSync(locked,{recursive:true})
  chmodSync(locked,0o555)
  const report = await writeReport(locked,scratch,{ AC6:false })
  assert.equal(report,scratch+'/测帧结果.json')
  assert.equal(JSON.parse(readFileSync(report,'utf8')).AC6,false)
  console.log('Packaged main under Node, single instance, preload, relaunch, flush before quit, switches, isolation, request policy, shortcuts, quit and read-only fallback passed')
}
