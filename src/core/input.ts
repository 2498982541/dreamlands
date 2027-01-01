export function input(canvas: HTMLCanvasElement) {
  const keys = new Set<string>()
  const controller = new AbortController()
  const { signal } = controller
  let dx = 0, dy = 0
  window.addEventListener('keydown', e => keys.add(e.code), { signal })
  window.addEventListener('keyup', e => keys.delete(e.code), { signal })
  window.addEventListener('blur', () => keys.clear(), { signal })
  canvas.addEventListener('pointerdown', e => canvas.setPointerCapture(e.pointerId), { signal })
  canvas.addEventListener('pointermove', e => {
    if (e.buttons & 1) { dx += e.movementX; dy += e.movementY }
  }, { signal })
  return {
    keys,
    axis: (positive: string, negative: string) => Number(keys.has(positive)) - Number(keys.has(negative)),
    look() {
      const delta = [dx, dy]
      dx = dy = 0
      return delta
    },
    dispose: () => controller.abort(),
  }
}
