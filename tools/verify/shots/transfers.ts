interface Transfer { buffers: number; textures: number }
declare global {
  interface Window { startup: Transfer; transfers: Transfer[] }
}

// Inject before three obtains the context. Shot mode steps frames explicitly.
export function instrument() {
  const gl = WebGL2RenderingContext.prototype
  // The frame graph reads the preceding presentation before it submits this one.
  gl.getBufferSubData=new Proxy(gl.getBufferSubData,{
    apply(call,context,args) {
      performance.mark('wait-start')
      Reflect.apply(call,context,args)
      performance.mark('wait-end')
    },
  })
  window.startup = { buffers: 0, textures: 0 }
  window.transfers = [{ buffers: 0, textures: 0 }]
  for (const key of ['bufferData','bufferSubData','texImage2D','texSubImage2D','texImage3D','texSubImage3D',
    'compressedTexImage2D','compressedTexSubImage2D','compressedTexImage3D','compressedTexSubImage3D'] as const) {
    const kind = key.startsWith('buffer') ? 'buffers' : 'textures'
    Object.defineProperty(gl,key,{ value: new Proxy(gl[key], {
      apply(target, context, args) {
        const frame = window.__READY__ ? window.transfers.at(-1)! : window.startup
        const i = args.findIndex(ArrayBuffer.isView)
        // A few rows of a larger array go up by their rectangle; the array stays whole.
        if (key === 'texSubImage2D' && i === 8 && args[6] === context.RGBA && args.length === 9)
          frame.textures += args[4] * args[5] * 4 * args[i].BYTES_PER_ELEMENT
        else if (i !== -1) {
          const array = args[i]
          const stride = array.BYTES_PER_ELEMENT
          const offsetIndex = key === 'bufferData' ? 3 : i+1
          const offset = args[offsetIndex] ?? 0
          frame[kind] += args[offsetIndex+1] ? args[offsetIndex+1]*stride : array.byteLength-offset*stride
        } else if (key === 'bufferData') frame.buffers += args[1]
        else if (kind === 'textures') {
          const image = args.at(-1)
          if (image?.width) frame.textures += image.width * image.height * 4
        }
        return Reflect.apply(target,context,args)
      },
    }) })
  }
}
