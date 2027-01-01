import {
  AnimationMixer, Box3, Color, DirectionalLight, DoubleSide, HemisphereLight, Mesh, MeshStandardMaterial, OrthographicCamera,
  PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene, Vector3, WebGLRenderer,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import all from './views.json' with { type: 'json' }

interface View {
  name: string; clip?: string; time?: number; ortho?: boolean; dir?: number[]; at?: number[]; zoom?: number
  node?: string; span?: number; eye?: number[]; fov?: number
}
const query = new URLSearchParams(location.search)
const spec: { size: number; views: View[] } = query.has('spec') ? await (await fetch('/' + query.get('spec'))).json() : all[query.get('asset') as keyof typeof all]
const size = spec.size
const [width, height] = [960, 720]
const renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
renderer.setSize(width, height)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFShadowMap
document.body.append(renderer.domElement)

const { scene: model, animations } = await new GLTFLoader().loadAsync('/' + query.get('file'))
const scene = new Scene()
scene.background = new Color('#f4f1ea')
scene.add(model, new HemisphereLight('#ffffff', '#8f8a80', 1.5))
const sun = new DirectionalLight('#fff6e8', 3)
sun.castShadow = true
sun.shadow.mapSize.set(4096, 4096)
Object.assign(sun.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0, far: size * 6 })
sun.shadow.normalBias = size / 1500
scene.add(sun, sun.target)
const floor = new Mesh(new PlaneGeometry(size * 40, size * 40).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: '#e9e4da', roughness: 1 }))
floor.receiveShadow = true
scene.add(floor)

const clay = new MeshStandardMaterial({ color: '#8d8a86', roughness: 0.95, side: DoubleSide })
const own = new Map<Mesh, Mesh['material']>()
model.traverse(o => {
  if (!(o instanceof Mesh)) return
  o.castShadow = o.receiveShadow = true
  o.frustumCulled = false
  own.set(o, o.material)
})
const mixer = new AnimationMixer(model)

function draw(view: View, colour: boolean) {
  own.forEach((material, mesh) => { mesh.material = colour ? material : clay })
  mixer.stopAllAction()
  floor.visible = view.clip !== 'fly'
  if (view.clip) {
    const clip = animations.find(c => c.name === view.clip)!
    mixer.clipAction(clip).play()
    mixer.setTime(clip.duration * (view.time ?? 0))
  }
  model.updateMatrixWorld(true)
  const box = new Box3().setFromObject(model, true)
  const centre = box.getCenter(new Vector3())
  if (view.at) centre.fromArray(view.at).multiplyScalar(size)
  if (view.node) new Box3().setFromObject(model.getObjectByName(view.node)!, true).getCenter(centre)
  const aspect = width / height
  let camera: OrthographicCamera | PerspectiveCamera
  const toSun = new Vector3(-0.55, 0.75, 0.6)
  if (view.ortho) {
    const dir = new Vector3(...view.dir!).normalize()
    camera = new OrthographicCamera(-1, 1, 1, -1, 0.001 * size, 20 * size)
    camera.position.copy(centre).addScaledVector(dir, 8 * size)
    camera.lookAt(centre)
    camera.updateMatrixWorld()
    let half = (view.span ?? 0) / 2
    if (!half) {
      const corner = new Vector3()
      for (let i = 0; i < 8; i++) {
        corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(camera.matrixWorldInverse)
        half = Math.max(half, Math.abs(corner.x) / aspect, Math.abs(corner.y))
      }
      half *= view.at ? 1 / view.zoom! : 1.06
    }
    Object.assign(camera, { left: -half * aspect, right: half * aspect, top: half, bottom: -half })
    if (dir.z < -0.2) toSun.z *= -1
  } else {
    camera = new PerspectiveCamera(view.fov, aspect, size / 2000, size * 40)
    camera.position.fromArray(view.eye!).multiplyScalar(size)
    camera.lookAt(centre)
  }
  camera.updateProjectionMatrix()
  sun.position.copy(centre).addScaledVector(toSun.normalize(), size * 3)
  sun.target.position.copy(centre)
  renderer.render(scene, camera)
}
declare global { interface Window { draw: typeof draw; views: View[]; __READY__: boolean } }
window.draw = draw
window.views = spec.views
window.__READY__ = true
