import { strokes } from '../../../tools/bake/strokes/index.ts'
import { CylinderGeometry, PlaneGeometry, SphereGeometry } from 'three'
import { box, join, paint, pose, type City } from './stone.ts'

// Harbour lighters leave the central fairway and the galley berths open.
export function lighters(c:City) {
  const g=[paint(box(0,0,0,.16,13,.16),'timber'),paint(box(0,11,0,8.6,.13,.12),'gold')]
  for(const s of [-1,1]) {
    const sail=new PlaneGeometry(8,8,10,10)
    const p=sail.attributes.position
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i), y=p.getY(i)
      p.setXYZ(i,s*x*(.9+y*.018),y+7+.026*x*x,1.6-.09*y*y-.016*x*x+s*.014)
    }
    sail.computeVertexNormals()
    g.push(paint(sail,'marble'))
    for(let j=0;j<11;j++) {
      const oar=box(0,-.044,0,3.75,.092,.14).rotateZ(-s*.31).translate(s*2.52,.68,j-5)
      g.push(paint(oar,'gold'))
    }
    g.push(paint(new CylinderGeometry(.12,.24,3,7).rotateX(s*.5).translate(0,2,s*6.74),'gold'))
  }
  const hull=new SphereGeometry(1,20,10).scale(1.93,1.38,7.36)
  const p=hull.attributes.position
  for(let i=0;i<p.count;i++) p.setY(i,p.getY(i)+.033*p.getZ(i)**2+.29)
  hull.computeVertexNormals()
  g.push(paint(hull,0x16477a),paint(box(1.87,11.7,0,3.8,1,.06),'cloth-red'))
  c.show('lighters',strokes(join(g),{axis:[1,0,0]}).deleteAttribute('strokeUv'),[0,0,0],[
    pose(-69,0,13,.17),pose(65,0,22,.33),pose(44,0,12,-.12),pose(-41,0,21,-.13),
    pose(-82,0,91,1.15),pose(-281,0,-38,-.44),pose(-249,0,-12,.23),pose(26,0,102,.63),
  ])
}
