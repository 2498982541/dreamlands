import { Vector3, type PerspectiveCamera } from 'three'

export const far = 60000
export function nearPlane(reversed: boolean, altitude: number) {
  return reversed ? .2 : Math.max(.2, altitude / 1000)
}

export function clipRange(reversed: boolean) {
  return reversed ? [1, 0] as const : [-1, 1] as const
}

export function viewDistance(depth: number, near: number, far: number, reversed: boolean) {
  return near * far / (near + (reversed ? depth : 1-depth) * (far-near))
}

// Like the GLSL function, UV is bottom-left based and the result is in view space.
export function fromDepth(camera: PerspectiveCamera, u: number, v: number, depth: number) {
  const z = camera.reversedDepth ? depth : 2*depth - 1
  return new Vector3(2*u-1, 2*v-1, z).applyMatrix4(camera.projectionMatrixInverse)
}

export function configureCamera(camera: PerspectiveCamera, reversed: boolean, altitude: number) {
  // r188 sets this at first draw, after frustum extraction. Initialise it before culling.
  Object.assign(camera, { _reversedDepth: reversed })
  camera.near = nearPlane(reversed, altitude)
  camera.far = far
  camera.updateProjectionMatrix()
}

export function depthGLSL(reversed: boolean) {
  return `
    uniform vec2 uNearFar;
    uniform mat4 uInvProjection;
    float viewDistance(float depth) {
      float n = uNearFar.x, f = uNearFar.y;
      return n*f / (n + ${reversed ? 'depth' : '(1.0-depth)'}*(f-n));
    }
    vec3 fromDepth(vec2 uv, float depth) {
      float ndc = ${reversed ? 'depth' : 'depth*2.0-1.0'};
      vec4 p = uInvProjection * vec4(uv*2.0-1.0, ndc, 1.0);
      return p.xyz / p.w;
    }
  `
}
