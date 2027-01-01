// node content/models/_beasts/check.ts <file.glb> …   Facts about a skinned beast: triangles, faces, joints of the loops, height of the lowest point in every clip.
import { NodeIO, type Accessor, type Node } from '@gltf-transform/core'
import { Matrix4, Quaternion, Vector3 } from 'three'

for (const file of process.argv.slice(2)) {
  const root = (await new NodeIO().read(file)).getRoot(), top = root.listScenes()[0].listChildren()
  const pose = (at?: { clip: number; time: number }) => {
    const moved = new Map<Node, Record<string, number[]>>()
    if (at) for (const c of root.listAnimations()[at.clip].listChannels()) {
      const s = c.getSampler()!, input = s.getInput()!.getArray()!, out = s.getOutput()!, e = [0, 0, 0, 0].slice(0, out.getElementSize()), f = [...e]
      let i = 0
      while (i < input.length - 2 && input[i + 1] <= at.time) i++
      const t = input.length > 1 ? (at.time - input[i]) / (input[i + 1] - input[i]) : 0
      out.getElement(i, e); out.getElement(Math.min(i + 1, input.length - 1), f)
      const v = c.getTargetPath() === 'rotation' ? new Quaternion(...e).slerp(new Quaternion(...f), t).toArray() : e.map((x, k) => x + (f[k] - x) * t)
      moved.set(c.getTargetNode()!, { ...moved.get(c.getTargetNode()!), [c.getTargetPath()!]: v })
    }
    const world = new Map<Node, Matrix4>(), walk = (n: Node, m: Matrix4) => {
      const own = moved.get(n), w = m.clone().multiply(new Matrix4().compose(new Vector3(...(own?.translation ?? n.getTranslation())), new Quaternion(...(own?.rotation ?? n.getRotation())), new Vector3(...n.getScale())))
      world.set(n, w); n.listChildren().forEach(c => walk(c, w))
    }
    top.forEach(n => walk(n, new Matrix4()))
    return world
  }
  const skinned = root.listNodes().filter(n => n.getMesh() && n.getSkin())
  const points = (world: Map<Node, Matrix4>, node: Node) => {
    const skin = node.getSkin()!, inverse = skin.getInverseBindMatrices()!, bones = skin.listJoints().map((j, i) => world.get(j)!.clone().multiply(new Matrix4().fromArray(inverse.getElement(i, new Array(16).fill(0)))))
    return node.getMesh()!.listPrimitives().map(p => {
      const read = (a: Accessor, i: number) => a.getElement(i, []) as number[], [P, J, W] = ['POSITION', 'JOINTS_0', 'WEIGHTS_0'].map(k => p.getAttribute(k)!)
      return Array.from({ length: P.getCount() }, (_, i) => {
        const q = new Vector3(...read(P, i)), j = read(J, i), w = read(W, i), out = new Vector3()
        w.forEach((x, k) => { if (x) out.addScaledVector(q.clone().applyMatrix4(bones[j[k]]), x) })
        return out
      })
    })
  }
  const [node] = skinned, triangles = skinned.map(n => n.getMesh()!.listPrimitives().reduce((s, p) => s + p.getIndices()!.getCount() / 3, 0))
  let against = 0, thin = 0, open = 0
  const edges = new Map<string, number>()
  for (const p of node.getMesh()!.listPrimitives()) {
    const P = p.getAttribute('POSITION')!, N = p.getAttribute('NORMAL')!, index = p.getIndices()!.getArray()!
    for (let t = 0; t < index.length; t += 3) {
      const v = [0, 1, 2].map(k => new Vector3(...P.getElement(index[t + k], []))), n = [0, 1, 2].map(k => new Vector3(...N.getElement(index[t + k], [])))
      const face = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])), long = Math.max(...v.map((a, k) => a.distanceTo(v[(k + 1) % 3])))
      if (n.every(m => m.dot(face) < 0)) against++
      if (face.length() / long < long * 0.02) thin++
      const key = v.map(q => q.toArray().map(x => Math.round(x * 1e5)).join())
      for (let k = 0; k < 3; k++) { const [a, b] = [key[k], key[(k + 1) % 3]], e = a < b ? a + '|' + b : b + '|' + a; edges.set(e, (edges.get(e) ?? 0) + (a < b ? 1 : -1)) }
    }
  }
  for (const c of edges.values()) if (c) open++
  console.log(`${file.split('/').at(-1)}: ${triangles.join(' + ')} triangles, ${skinned[0].getSkin()!.listJoints().length} bones, ${against} faces against their normals, ${thin} needles, ${open} open edges`)
  root.listAnimations().forEach((clip, c) => {
    const end = Math.max(...clip.listSamplers().map(s => { const a = s.getInput()!.getArray()!; return a[a.length - 1] })), low: number[] = []
    let deep = { y: 0, at: '' }
    for (let i = 0; i < 50; i++) {
      const all = points(pose({ clip: c, time: i / 50 * end }), node).flat(), p = all.reduce((a, b) => a.y < b.y ? a : b)
      low.push(p.y)
      if (p.y < deep.y) deep = { y: p.y, at: ` at phase ${(i / 50).toFixed(2)}, x ${p.x.toFixed(2)}, z ${p.z.toFixed(2)}` }
    }
    const [a, b] = [0, end].map(time => points(pose({ clip: c, time }), node).flat()), gap = Math.max(...a.map((p, i) => p.distanceTo(b[i])))
    console.log(`  ${clip.getName().padEnd(7)} ${end.toFixed(2)} s, lowest point ${(Math.min(...low) * 1000).toFixed(0)} to ${(Math.max(...low) * 1000).toFixed(0)} mm${deep.at}, ends ${(gap * 1000).toFixed(1)} mm from its beginning`)
  })
  console.log('  ' + root.listNodes().filter(n => ['seat', 'lead', 'bell'].includes(n.getName())).map(n => `${n.getName()} ${pose().get(n)!.elements.slice(12, 15).map(x => x.toFixed(2)).join(' ')}`).join(', '))
}
