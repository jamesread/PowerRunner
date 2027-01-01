// Copies the web build (../dist) into ./app so electron-builder can package it.
const fs = require('fs')
const path = require('path')

const src = path.join(__dirname, '..', 'dist')
const dest = path.join(__dirname, 'app')

if (!fs.existsSync(path.join(src, 'index.html'))) {
  console.error('No web build found in ../dist. Run `npm run build` in the repo root first.')
  process.exit(1)
}

fs.rmSync(dest, { recursive: true, force: true })
fs.cpSync(src, dest, { recursive: true })
console.log(`Copied ${src} -> ${dest}`)
