import { readdir, mkdir, writeFile } from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

const rootDir = path.dirname(fileURLToPath(import.meta.url))
const publicDir = path.join(rootDir, '..', 'public')
const outputDir = path.join(rootDir, '..', 'src', 'generated')
const outputFile = path.join(outputDir, 'audioAssets.json')

async function walkAudioFiles (dir) {
  const entries = await readdir(dir, { withFileTypes: true })
  const files = []

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name)

    if (entry.isDirectory()) {
      files.push(...await walkAudioFiles(fullPath))
      continue
    }

    if (entry.isFile() && entry.name.toLowerCase().endsWith('.mp3')) {
      files.push(path.relative(publicDir, fullPath).replace(/\\/g, '/'))
    }
  }

  return files.sort()
}

const files = await walkAudioFiles(publicDir)
await mkdir(outputDir, { recursive: true })
await writeFile(outputFile, `${JSON.stringify(files, null, 2)}\n`)

console.log(`Synced ${files.length} audio asset(s) to src/generated/audioAssets.json`)
