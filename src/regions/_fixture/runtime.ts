import type { Attach } from '../../core/site.ts'

export const attach: Attach = ({ site, root, events }) => {
  const orbit = root.getObjectByName('orbit')!
  const signal = (name: string) => events.emit('event', { site: site.id, name })
  signal('wound')
  orbit.rotation.set(.35, -.3, .42)
  const stop = events.on('tick', ({ seconds }) => { orbit.rotation.z += seconds * .35 })
  signal('turning')
  events.emit('sound', { site: site.id, name: 'chime' })
  return stop
}
