import { defineConfig } from 'vite'
import path from 'path'
import { fileURLToPath } from 'url'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

function audioCacheHeadersMiddleware (req, res, next) {
  if (req.url?.startsWith('/audio/')) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
  }

  next()
}

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(rootDir, 'src')
    }
  },
  server: {
    headers: {
      'Cache-Control': 'no-cache'
    }
  },
  preview: {
    headers: {
      'Cache-Control': 'no-cache'
    }
  },
  plugins: [
    {
      name: 'powerrunner-audio-cache',
      configureServer (server) {
        server.middlewares.use(audioCacheHeadersMiddleware)
      },
      configurePreviewServer (server) {
        server.middlewares.use(audioCacheHeadersMiddleware)
      }
    }
  ],
  build: {
    // Phaser alone is ~1.4 MB minified and can't be split further; it gets its
    // own chunk (below) so game-code changes don't invalidate its cache.
    chunkSizeWarningLimit: 1600,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'phaser', test: /node_modules[\\/]phaser[\\/]/ }
          ]
        }
      }
    }
  }
})
