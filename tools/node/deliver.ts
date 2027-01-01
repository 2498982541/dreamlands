// node tools/node/deliver.ts <file.zip> <title>   Puts a package into the inbox of the render node. The client opens it, or not.
const [file, title] = process.argv.slice(2), base = process.env.NODE_LOCAL ?? 'http://127.0.0.1:41891'
const { id } = await (await fetch(base + '/submit', { method: 'POST',
  body: JSON.stringify({ type: 'deliver', title, files: [{ path: 'dreamlands.zip', source: file }], timeoutSeconds: 1800 }) })).json()
for (;;) {
  const { status, error, node } = await (await fetch(`${base}/jobs/${id}?wait=50`)).json()
  if (['queued', 'running'].includes(status)) continue
  console.log(id, status, node, error ?? '')
  process.exitCode = status === 'done' ? 0 : 1
  break
}
export {}
