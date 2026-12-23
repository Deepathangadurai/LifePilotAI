// Usage: APP_URL=https://your.domain node set-url.mjs
import { readFileSync, writeFileSync } from 'node:fs'
const url = process.env.APP_URL
if (!url?.startsWith('https://')) throw new Error('APP_URL must start with https://')
const config = JSON.parse(readFileSync('capacitor.config.json'))
writeFileSync('capacitor.config.json', JSON.stringify({ ...config, server: { url } }, null, 2))
