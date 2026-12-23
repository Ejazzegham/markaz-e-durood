// Adds a Back button, hides scrollbars and decorates the empty sides of the
// book and durood reading pages, then uploads them to R2.
// Run: node scripts/update-reader-pages.js D:\markaz-backup
const fs = require('fs')
const path = require('path')
require('dotenv').config({ path: ['.env.local', '.env'] })
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3')

const START = '<!--markaz-ui-->'
const END = '<!--/markaz-ui-->'

// Runs inside each reading page.
function ui(listPage) {
  const style = document.createElement('style')
  style.textContent =
    '*{scrollbar-width:none!important}*::-webkit-scrollbar{display:none!important}' +
    '.mz-side{background-color:#06281c!important;background-image:' +
    'linear-gradient(45deg,transparent 46%,rgba(212,175,55,.14) 47% 53%,transparent 54%),' +
    'linear-gradient(-45deg,transparent 46%,rgba(212,175,55,.14) 47% 53%,transparent 54%),' +
    'radial-gradient(circle,rgba(212,175,55,.25) 3px,transparent 4px)!important;' +
    'background-size:48px 48px!important}' +
    '#mz-back{position:fixed;left:10px;top:50%;z-index:99999;padding:10px 16px;border-radius:999px;' +
    'border:1px solid #d4af37;background:#06281c;color:#f3d77a;font:600 14px sans-serif;cursor:pointer}' +
    '@media print{#mz-back{display:none}}'
  document.head.appendChild(style)

  // Large white areas behind the pages get the pattern (the pages stay as they are).
  function decorate() {
    document.querySelectorAll('html,body,body *').forEach(function (el) {
      if (el.offsetWidth < innerWidth * 0.9 || el.offsetHeight < innerHeight * 0.5) return
      const c = getComputedStyle(el).backgroundColor.match(/[\d.]+/g).map(Number)
      const white = c[0] > 235 && c[1] > 235 && c[2] > 225 && c[3] !== 0
      if (white || el === document.body) el.classList.add('mz-side')
    })
  }
  decorate()
  addEventListener('load', decorate)

  if (window.top !== window) return // inside the website's own frame
  const back = document.createElement('button')
  back.id = 'mz-back'
  back.textContent = '← Back'
  back.onclick = function () {
    if (document.referrer.indexOf(location.origin) === 0) history.back()
    else location.href = listPage
  }
  document.body.appendChild(back)
}

async function main() {
  const root = process.argv[2]
  if (!root) throw new Error('Give the backup folder, e.g. D:\\markaz-backup')
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME } = process.env
  const client = new S3Client({
    region: 'auto',
    endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
  })
  for (const [folder, listPage] of [['books', '/resources/books'], ['duroods', '/resources/durood']]) {
    for (const name of fs.readdirSync(path.join(root, folder))) {
      if (!name.endsWith('.html')) continue
      const file = path.join(root, folder, name)
      let html = fs.readFileSync(file, 'utf8')
      const old = html.indexOf(START)
      if (old >= 0) html = html.slice(0, old) + html.slice(html.indexOf(END) + END.length)
      const block = `${START}<script>(${ui})('${listPage}')</script>${END}`
      const at = html.lastIndexOf('</body>')
      html = at < 0 ? html + block : html.slice(0, at) + block + html.slice(at)
      fs.writeFileSync(file, html)
      await client.send(new PutObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: `${folder}/${name}`,
        Body: Buffer.from(html),
        ContentType: 'text/html; charset=utf-8',
      }))
      console.log('Updated', `${folder}/${name}`)
    }
  }
  console.log('All reading pages updated.')
}

main().catch((error) => {
  console.error('Failed:', error.message)
  process.exit(1)
})
