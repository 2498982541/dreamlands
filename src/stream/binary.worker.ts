self.onmessage = ({ data }: MessageEvent<{ id: number; bytes: ArrayBuffer }>) => {
  const { id } = data
  const stream = new Response(data.bytes).body!.pipeThrough(new DecompressionStream('gzip'))
  new Response(stream).arrayBuffer().then(
    bytes => self.postMessage({ id, bytes }, { transfer: [bytes] }),
    error => self.postMessage({ id, error }),
  )
}
