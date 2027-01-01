import { NodeIO, type Primitive } from '@gltf-transform/core'
import { BufferGeometry, Color, Float32BufferAttribute, Matrix4, SphereGeometry, Vector3 } from 'three'
import { strokes } from '../../../tools/bake/strokes/index.ts'
import { step } from '../../core/mesh.ts'
import { box, join, paint, type City } from './stone.ts'

function surface(name:string, p:Primitive) {
  const material=p.getMaterial()!
  const rgb=new Color().fromArray(material.getBaseColorFactor())
  const g=new BufferGeometry()
  const pos=new Float32BufferAttribute(p.getAttribute('POSITION')!.getArray()!,3)
  const normals=new Float32BufferAttribute(p.getAttribute('NORMAL')!.getArray()!,3)
  const tint=p.getAttribute('COLOR_0')!, colours=[]
  const gold=material.getName()==='gold'
  for(let i=0;i<pos.count;i++) {
    let x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i)
    if (name==='porch-roof' && z<21.61) {
      // The ridge is hidden behind the raking cornice. Close the roof against the
      // attic deck before the drum, leaving the whole ring visible above it.
      const back=Math.sqrt(Math.max(0,12.07**2-x*x))-4.52
      const depth=Math.max(0,Math.min(1,(21.6-z)/(21.6-back)))
      y=Math.min(y,22.94-.4095*Math.abs(x))
      y+=(Math.min(y,17.77)-y)*depth**2
      z=Math.max(back,z)
    }
    pos.setXYZ(i,Math.round(x/step)*step,Math.round(y/step)*step,Math.round(z/step)*step)
    const value=tint.getElement(i,[])[0]
    const scale=name==='shell-field'?.79+.12*value:value
    colours.push(rgb.r*scale,rgb.g*scale,rgb.b*scale)
  }
  g.setAttribute('position',pos).setAttribute('normal',normals)
    .setAttribute('color',new Float32BufferAttribute(colours,3))
  const faces=p.getIndices()!.getArray()!
  // Hairline relief below the packing lattice can turn inside out on rounding.
  const indices=[], a=new Vector3(), b=new Vector3(), c=new Vector3(), n=new Vector3()
  const count=name==='shell-field'&&gold ? 11*3*6 : faces.length
  for(let i=0;i<count;i+=3) {
    const u=faces[i],v=faces[i+1],w=faces[i+2]
    a.fromBufferAttribute(pos,u)
    b.fromBufferAttribute(pos,v).sub(a)
    c.fromBufferAttribute(pos,w).sub(a)
    b.cross(c)
    if (b.lengthSq() && [u,v,w].some(j=>n.fromBufferAttribute(normals,j).dot(b)>0)) indices.push(u,v,w)
  }
  return g.setIndex(indices)
}

export async function temple({show,solid,horizon}:City) {
  const root=(await new NodeIO().read('build/models/temple.glb')).getRoot()
  const x=60,y=44,z=-151
  for(const mesh of root.listMeshes()) {
    const name=mesh.getName()
    const parts=mesh.listPrimitives().map(p=>surface(name,p))
    if(name==='column-capital') parts.push(paint(box(0,10.91,0,2.94,.24,2.94),'marble'))
    const matrices=root.listNodes().filter(node=>node.getMesh()===mesh)
      .map(n=>new Matrix4().fromArray(n.getWorldMatrix()))
    const geo=join(parts)
    const field=strokes(geo,{axis:[0,1,0]})
    // Tiny embossed leaves need the packer's face-plane cuts. A relaxed chart
    // across their tips can collapse at the 1/512 m packing step.
    field.deleteAttribute('strokeUv')
    show(name==='column-capital'?'capital':name,field,[x,y,z],matrices)
  }
  horizon.push(paint(box(x,y,z,28,18,45),'turquoise'),
    paint(new SphereGeometry(11.5,10,4).translate(x,y+18,z-4.52),'tile'))
  solid.push(box(x,y,z-4,28.5,3.15,42.4),box(x,y,z+19.1,25.5,3.15,4.1),
    box(x,y+3.15,z-23.5,26,13,2.1),box(x,y+3.15,z-20,7,2,5))
  for(const s of [-1,1]) {
    solid.push(box(x+s*8.3,y+3.15,z+14.7,9.9,11,1.4),box(x+s*2.53,y+3.15,z+12.8,.28,6,3.36,-s*Math.PI/6))
    for(let j=-2;j<=3;j++) solid.push(box(x+s*12.35,y+3.15,z-8.188+j*7.336,2.1,11,3.28))
    for(const a of [2.6,6.8,11.05]) solid.push(box(x+s*a,y+3.15,z+19.92,1.88,11,1.88))
  }
  for(let i=0;i<12;i++) solid.push(box(x,y,z+25.3-(i+.5)*4.15/12,22.1,3.15*(i+1)/12,4.15/12))
}
