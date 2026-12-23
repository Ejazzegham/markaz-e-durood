// Book and durood reading pages come from R2 through this site's own /books and
// /duroods links, so the website can style them without re-uploading anything.
export const readerLink = (url: string) =>
  /^\/(books|duroods)\/[\w-]+\.html$/.test(url) ? `/read?src=${url}` : url

export function styleReader(frame: HTMLIFrameElement) {
  const doc = frame.contentDocument
  const win = frame.contentWindow
  if (!doc?.body || !win) return
  const style = doc.createElement('style')
  style.textContent =
    '*{scrollbar-width:none!important}*::-webkit-scrollbar{display:none!important}' +
    '.mz-side{background-color:#06281c!important;background-image:' +
    'linear-gradient(45deg,transparent 46%,rgba(212,175,55,.14) 47% 53%,transparent 54%),' +
    'linear-gradient(-45deg,transparent 46%,rgba(212,175,55,.14) 47% 53%,transparent 54%)!important;' +
    'background-size:48px 48px!important}'
  doc.head.appendChild(style)
  // Large white areas around the pages get the pattern.
  doc.querySelectorAll<HTMLElement>('body, body *').forEach((el) => {
    if (el.offsetWidth < win.innerWidth * 0.9 || el.offsetHeight < win.innerHeight * 0.5) return
    const c = (win.getComputedStyle(el).backgroundColor.match(/[\d.]+/g) || []).map(Number)
    if (el === doc.body || (c[0] > 235 && c[1] > 235 && c[2] > 225 && c[3] !== 0)) el.classList.add('mz-side')
  })
}
