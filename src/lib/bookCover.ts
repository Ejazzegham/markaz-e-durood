// Draws a cover from the title, for books without an uploaded cover image.
export function bookCover(title: string) {
  const lines: string[] = []
  for (const word of title.split(' ')) {
    const last = lines[lines.length - 1]
    if (last && (last + word).length < 14) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  const text = lines.map((l, i) =>
    `<text x="150" y="${230 + (i - (lines.length - 1) / 2) * 64}">${l.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 440"><rect width="300" height="440" fill="#0b3d2a"/><g fill="none" stroke="#d4af37"><rect x="14" y="14" width="272" height="412" stroke-width="3"/><rect x="23" y="23" width="254" height="394"/><path d="M150 55l14 24 24 14-24 14-14 24-14-24-24-14 24-14z"/></g><g fill="#f3e3a6" font-size="34" text-anchor="middle" direction="rtl" font-family="'Jameel Noori Nastaleeq','Noto Nastaliq Urdu',serif">${text}</g><text x="150" y="390" fill="#d4af37" font-size="15" text-anchor="middle">Markaz e Durood</text></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
