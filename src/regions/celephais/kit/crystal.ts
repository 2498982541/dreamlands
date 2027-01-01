import { ConstantAlphaFactor, CustomBlending, Mesh, OneMinusConstantAlphaFactor, type Object3D } from 'three'

// Transmit the darker inner cuts. The nearest face still owns depth in both passes.
export function glaze(pivot: Object3D) {
  function facet({ child }: {child: Object3D}) {
    if (child instanceof Mesh) {
      const m = child.material
      m.transparent = true
      m.blending = CustomBlending
      m.blendSrc = ConstantAlphaFactor
      m.blendDst = OneMinusConstantAlphaFactor
      m.blendAlpha = .62
    }
  }
  for (const child of pivot.children) facet({child})
  pivot.addEventListener('childadded',facet)
  return () => pivot.removeEventListener('childadded',facet)
}
