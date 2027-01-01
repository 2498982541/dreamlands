import { loadBinary } from '../../stream/binary.ts'
import { DataTexture, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import type { AssetManifest } from '../../core/assets.ts'
import { geometryOf } from '../../core/mesh.ts'
import type { SiteDef } from '../../core/site.ts'
import type { Resources } from '../../render/resources.ts'
import { flyFrames, plumage, restFrames, seat } from './clip.ts'
import { aviary } from './model.ts'

// A journey can resume in the void, with the sentinel site entirely unloaded.
export async function shantaks(gpu:Resources,site:SiteDef) {
  const base='/sites/sentinels/'
  const manifest:AssetManifest=await (await fetch(base+'manifest.json')).json()
  const read=(path:string)=>loadBinary(base+path)
  const textures=new Map<string,DataTexture>()
  const seats=new Float32Array(await read(manifest.textures.find(t=>t.name==='saddle')!.path))
  await Promise.all(manifest.textures.filter(t=>t.name.startsWith(plumage)).map(async t=>{
    const image=new DataTexture(new Uint8Array(await read(t.path)),t.width,t.height)
    textures.set(t.name,image)
    await gpu.texture(image,t.bytes)
  }))
  const spawn=await aviary({async use(name,factory) {
    const group=new Group()
    const chunks=manifest.meshes.find(m=>m.name===name)!.lods[0]
    for(const chunk of chunks) {
      const mesh=new Mesh(geometryOf(chunk,await read(chunk.path)),new MeshBasicMaterial())
      await gpu.mesh(mesh,{site,chunk:{...chunk,name:'shantak'},textures,factory})
      group.add(mesh)
    }
    return group
  }})
  function create() {
    const bird=spawn('shantak'), root=new Group(), saddle=new Vector3()
    root.add(bird.root)
    const scale=(seat+.86)/seats[3*flyFrames+1]
    bird.root.scale.setScalar(scale)
    bird.root.rotation.y=Math.PI
    bird.root.position.z=scale*seats[3*flyFrames+2]
    const air=new Vector3(), next=new Vector3()
    function sample(point:Vector3,start:number,count:number,phase:number) {
      const f=(phase%1)*count, j=Math.floor(f)
      point.fromArray(seats,3*(start+j)).lerp(next.fromArray(seats,3*(start+(j+1)%count)),f-j)
    }
    return {root,saddle,animate(time:number,spread:number) {
      bird.animate(time,spread,root.position.length())
      sample(air,0,flyFrames,time/2.4)
      sample(saddle,flyFrames,restFrames,time/4)
      saddle.lerp(air,spread).multiplyScalar(scale).applyQuaternion(bird.root.quaternion).add(bird.root.position)
    }}
  }
  return {create,dispose(){ for (const image of textures.values()) image.dispose() }}
}
