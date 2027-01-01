// The deck loader also runs in the browser, so resolve Node modules only on the host.
export function readBinary(path: string) {
  const bytes = process.getBuiltinModule('fs').readFileSync(path)
  return process.getBuiltinModule('zlib').gunzipSync(bytes)
}

export function compress(data: NodeJS.ArrayBufferView) {
  return process.getBuiltinModule('zlib').gzipSync(data, { level: 6 })
}

export function writeBinary(path: string, data: NodeJS.ArrayBufferView) {
  process.getBuiltinModule('fs').writeFileSync(path, compress(data))
}
