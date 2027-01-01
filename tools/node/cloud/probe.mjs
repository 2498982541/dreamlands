import { chromium } from 'playwright-core'
const [chrome, ...args] = process.argv.slice(2)
const browser = await chromium.launch({ executablePath: chrome, args, ignoreDefaultArgs: ['--use-angle=swiftshader-webgl'] })
const page = await browser.newPage()
console.log(await page.evaluate(() => {
  const gl = document.createElement('canvas').getContext('webgl2')
  if (!gl) return 'no WebGL 2'
  const all = gl.getSupportedExtensions()
  return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL) + ' missing: ' +
    ['EXT_clip_control', 'EXT_color_buffer_float', 'WEBGL_multi_draw', 'EXT_disjoint_timer_query_webgl2', 'EXT_texture_filter_anisotropic', 'OES_texture_float_linear'].filter(x => !all.includes(x))
}), browser.version())
await browser.close()
