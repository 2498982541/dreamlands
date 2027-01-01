import {
  DepthTexture, FloatType, HalfFloatType, NearestFilter, RedFormat, RedIntegerFormat,
  UnsignedIntType, WebGLRenderer, WebGLRenderTarget,
} from 'three'

export function createRenderer(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, reversedDepthBuffer: true })
  renderer.info.autoReset = false
  renderer.autoClear = false
  return renderer
}

export function sampleCounts(gl: WebGL2RenderingContext) {
  const counts = (format: number) =>
    Array.from<number>(gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES))
  return {
    R32UI: counts(gl.R32UI), R32F: counts(gl.R32F),
    RGBA16F: counts(gl.RGBA16F), D32F: counts(gl.DEPTH_COMPONENT32F),
  }
}

// Full-resolution live storage. Each MSAA attachment also has a resolved texture.
export function targetBytes(pixels: number, samples: number) {
  return {
    visibility: pixels * (4 + 4 + 8 + 8 + 4),
    colour: pixels * (8 + 4) * (1 + samples),
  }
}

export function targets(width: number, height: number, samples: number) {
  const depth = () => new DepthTexture(width, height, FloatType)
  const visibility = new WebGLRenderTarget(width, height, {
    count: 4, depthTexture: depth(), minFilter: NearestFilter, magFilter: NearestFilter,
  })
  const [id, distance, surface, motion] = visibility.textures
  id.format = RedIntegerFormat
  id.type = UnsignedIntType
  id.internalFormat = 'R32UI'
  distance.format = RedFormat
  distance.type = FloatType
  distance.internalFormat = 'R32F'
  surface.type = HalfFloatType
  surface.internalFormat = 'RGBA16F'
  motion.type = HalfFloatType
  motion.internalFormat = 'RGBA16F'
  const colour = new WebGLRenderTarget(width, height, {
    samples, type: HalfFloatType, depthTexture: depth(), resolveDepthBuffer: true,
  })
  return { visibility, colour, id, distance, surface, motion }
}

export type Targets = ReturnType<typeof targets>

const zeroId = new Uint32Array(4)
const zero = new Float32Array(4)

export function clearVisibility(renderer: WebGLRenderer) {
  // r188's integer clear only touches draw buffer zero in a mixed MRT.
  const gl = renderer.getContext() as WebGL2RenderingContext
  gl.clearBufferuiv(gl.COLOR, 0, zeroId)
  gl.clearBufferfv(gl.COLOR, 1, zero)
  gl.clearBufferfv(gl.COLOR, 2, zero)
  gl.clearBufferfv(gl.COLOR, 3, zero)
  renderer.clearDepth()
}
