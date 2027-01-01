import { app, BrowserWindow, ipcMain, Menu, protocol, session } from 'electron'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { origin, serve } from './static.ts'
import { displays, registry, type Device } from './adapters.ts'
import { folderBytes, writeReport } from './report.ts'

const benchmark = process.argv.includes('--benchmark')
app.setName('幻梦境')
const saves = join(app.getPath('appData'),'Dreamlands')
mkdirSync(saves,{ recursive:true })
app.setPath('userData',saves)
app.setPath('sessionData',saves)
app.commandLine.appendSwitch('force_high_performance_gpu')
// Chromium would otherwise keep WebGL from the reloaded page after the card was reset.
app.disableDomainBlockingFor3DAPIs()
app.commandLine.appendSwitch('force-color-profile','srgb')
app.commandLine.appendSwitch('disable-background-networking')
app.commandLine.appendSwitch('disable-component-update')
if (benchmark) {
  app.commandLine.appendSwitch('disable-gpu-vsync')
  app.commandLine.appendSwitch('disable-frame-rate-limit')
}
protocol.registerSchemesAsPrivileged([{ scheme:'dream',privileges:{
  standard:true, secure:true, supportFetchAPI:true, corsEnabled:true, stream:true,
} }])

if (!app.requestSingleInstanceLock({ benchmark })) app.quit()
else void app.whenReady().then(start)

async function start() {
  const output=process.platform==='win32' ? registry() : ''
  ipcMain.handle('adapters',async ()=>{
    const {gpuDevice}=await app.getGPUInfo('basic') as {gpuDevice:Device[]}
    return displays(gpuDevice,await output)
  })
  const started = app.getAppMetrics().find(m => m.pid===process.pid)!.creationTime
  const root = app.getAppPath()
  const folder = dirname(process.execPath)
  const world = session.defaultSession
  world.webRequest.onBeforeRequest(({url},reply) => reply({ cancel:!url.startsWith(origin) }))
  world.setPermissionRequestHandler((contents,permission,reply) => reply(contents===page && permission==='pointerLock'))
  world.setPermissionCheckHandler((contents,permission) => contents===page && permission==='pointerLock')
  world.setDevicePermissionHandler(() => false)
  world.on('will-download',event => event.preventDefault())
  protocol.handle('dream',request => serve(join(root,'web'),request))

  Menu.setApplicationMenu(null)
  const win = new BrowserWindow({
    title:'幻梦境', backgroundColor:'#101921', show:false,
    webPreferences:{
      preload:join(root,'preload.cjs'), additionalArguments:['--dream-start='+started],
      sandbox:true, contextIsolation:true, nodeIntegration:false, backgroundThrottling:false,
      devTools:false, spellcheck:false,
    },
  })
  const page = win.webContents
  page.setWindowOpenHandler(() => ({ action:'deny' }))
  // The page reloads itself after the Bronze Gate and after a lost WebGL context.
  page.on('will-frame-navigate',event => { if (event.url!==page.getURL()) event.preventDefault() })
  page.on('will-redirect',event => event.preventDefault())
  page.on('before-input-event',(event,input) => {
    if (input.key==='F11' || (input.alt && input.key==='Enter')) {
      event.preventDefault()
      if (input.type==='keyDown' && !input.isAutoRepeat) win.setFullScreen(!win.isFullScreen())
    }
  })

  ipcMain.on('quit',() => win.close())
  function benchmarkLaunch() {
    app.relaunch({ args:['--benchmark'] })
    win.close()
  }
  ipcMain.on('benchmark',benchmarkLaunch)
  app.on('second-instance',(_event,_args,_dir,data) => {
    if (win.isMinimized()) win.restore()
    win.focus()
    if (!benchmark && (data as { benchmark:boolean }).benchmark) benchmarkLaunch()
  })
  if (benchmark) {
    ipcMain.handle('details',async () => ({
      packageBytes:folderBytes(folder), electron:process.versions.electron,
      gpu:await app.getGPUInfo('complete'), features:app.getGPUFeatureStatus(),
    }))
    ipcMain.handle('report',(_event,result) => writeReport(folder,app.getPath('desktop'),result))
  }
  app.on('window-all-closed',() => {
    world.flushStorageData()
    app.quit()
  })
  win.maximize()
  win.show()
  await win.loadURL(origin+'index.html'+(benchmark ? '?benchmark' : ''))
}
