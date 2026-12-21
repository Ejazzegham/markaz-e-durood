// Usage: node scripts/upload-tajweed.js "C:/path/to/Quran-Book-Final/pages"
require('dotenv').config({ path: ['.env.local', '.env'] })
const fs = require('fs')
const path = require('path')
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3')

async function main() {
  const dir = process.argv[2]
  if (!dir) throw new Error('Give the path of the pages folder.')
  const s3 = new S3Client({
    region: 'auto',
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY },
  })
  const files = fs.readdirSync(dir).filter((f) => /^\d{3}\.webp$/.test(f)).sort()
  if (files.length !== 559) throw new Error(`Expected 559 pages, found ${files.length}.`)
  let done = 0
  const worker = async () => {
    let f
    while ((f = files.shift())) {
      await s3.send(new PutObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME,
        Key: `tajweed-16/${f}`,
        Body: fs.readFileSync(path.join(dir, f)),
        ContentType: 'image/webp',
        CacheControl: 'public, max-age=31536000, immutable',
      }))
      process.stdout.write(`\rUploaded ${++done}/559`)
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
  console.log('\nDone.')
}

main().catch((e) => { console.error(e.message); process.exit(1) })
