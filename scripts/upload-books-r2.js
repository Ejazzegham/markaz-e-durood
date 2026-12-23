// Uploads public/books and public/duroods to Cloudflare R2.
// Run again whenever you change one of these files: node scripts/upload-books-r2.js
const fs = require('fs')
const path = require('path')
require('dotenv').config({ path: ['.env.local', '.env'] })
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3')

const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME } = process.env
const types = { '.html': 'text/html; charset=utf-8', '.pdf': 'application/pdf', '.jpg': 'image/jpeg' }

const client = new S3Client({
  region: 'auto',
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
})

async function main() {
  for (const folder of ['books', 'duroods']) {
    const dir = path.join('public', folder)
    for (const name of fs.readdirSync(dir)) {
      await client.send(new PutObjectCommand({
        Bucket: R2_BUCKET_NAME,
        Key: `${folder}/${name}`,
        Body: fs.readFileSync(path.join(dir, name)),
        ContentType: types[path.extname(name)] || 'application/octet-stream',
      }))
      console.log('Uploaded', `${folder}/${name}`)
    }
  }
  console.log('All files are on R2.')
}

main().catch((error) => {
  console.error('Upload failed:', error.message)
  process.exit(1)
})
