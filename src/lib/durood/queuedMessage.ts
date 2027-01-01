export function queuedMessage(reason: 'offline' | 'busy' | 'server') {
  if (reason === 'busy') return 'Saved on this device. The server is busy, so it will be sent automatically in a moment.'
  if (reason === 'server') return 'Saved on this device. The server could not save it just now. It will try again automatically.'
  return 'Saved on this device. It will be sent automatically when internet is available.'
}
