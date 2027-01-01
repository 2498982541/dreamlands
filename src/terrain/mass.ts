import { BufferAttribute, BufferGeometry } from 'three'

// A profile is a succession of (elevation, radius) pairs, bottom to top.
export class Mass {
  positions: number[] = []
  bed?: (x:number,z:number)=>number

  shape(x: number, z: number, sides: number, profile: number[], lean = 0, stretch = 1, angle = 0) {
    const vertices: number[][] = []
    for (let i = 0; i < profile.length; i += 2) {
      const y = profile[i], r = profile[i + 1]
      for (let j = 0; j < sides; j++) {
        const theta = angle + Math.PI * 2 * (j + .5) / sides
        vertices.push([x + (y - profile[0]) * lean + Math.sin(theta) * r, y, z + Math.cos(theta) * r * stretch])
      }
    }
    // Leave roofs and crowns on their supports. A planted ring must reach
    // the slope along its whole perimeter, even on the downhill side.
    if (this.bed && profile[0]<=this.bed(x,z)) {
      for (let i=0;i<sides;i++) {
        const a=vertices[i], b=vertices[(i+1)%sides]
        const n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])*2)
        let base=profile[0]
        for(let j=0;j<=n;j++) {
          const t=j/n
          base=Math.min(base,this.bed(a[0]+(b[0]-a[0])*t,a[2]+(b[2]-a[2])*t)-3)
        }
        a[1]=Math.min(a[1],base)
        b[1]=Math.min(b[1],base)
      }
    }
    for (let i = sides; i < vertices.length; i++) {
      const j = i + 1 - (i % sides === sides - 1 ? sides : 0)
      const k = 2 * Math.floor(i / sides)
      if (profile[k - 1]) this.positions.push(...vertices[i - sides], ...vertices[j - sides], ...vertices[i])
      if (profile[k + 1]) this.positions.push(...vertices[i], ...vertices[j - sides], ...vertices[j])
    }
    if (profile.at(-1)) {
      const n = vertices.length - sides
      for (let j = 1; j < sides - 1; j++) this.positions.push(...vertices[n], ...vertices[n + j], ...vertices[n + j + 1])
    }
  }

  geometry() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3))
    geometry.computeVertexNormals()
    geometry.computeBoundingBox()
    return geometry
  }
}
