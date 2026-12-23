// Book and durood reading pages come from R2 through this site's own /books and
// /duroods links, so the website can style them without re-uploading anything.
export const readerLink = (url: string) =>
  /^\/(books|duroods)\/[\w-]+\.html$/.test(url) ? `/read?src=${url}` : url

// Only the scrollbars are hidden. Page colours stay exactly as in the original.
export function styleReader(frame: HTMLIFrameElement) {
  const doc = frame.contentDocument
  if (!doc?.body) return
  const style = doc.createElement('style')
  style.textContent = '*{scrollbar-width:none!important}*::-webkit-scrollbar{display:none!important}'
  doc.head.appendChild(style)
  // Removes the pattern from reading pages that were updated on R2 earlier.
  doc.querySelectorAll('.mz-side').forEach((el) => el.classList.remove('mz-side'))
}
