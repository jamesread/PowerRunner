// Electron entry point for the PowerRunner desktop build.
//
// The web build uses root-relative URLs (/assets/..., /audio/...), which break
// under file://. Serve it from a privileged app:// scheme instead, so the page
// behaves as it does on a web server and fetch()/audio decoding still work.
const { app, BrowserWindow, Menu, net, protocol, shell } = require('electron')
const path = require('path')
const { pathToFileURL } = require('url')

const SCHEME = 'app'
const HOST = 'powerrunner'
const appRoot = path.join(__dirname, 'app')

protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }
])

function resolveAppFile (requestUrl) {
  const { pathname } = new URL(requestUrl)
  const relative = decodeURIComponent(pathname === '/' ? '/index.html' : pathname)
  const filePath = path.normalize(path.join(appRoot, relative))

  // Never serve anything outside the packaged web build.
  if (filePath !== appRoot && !filePath.startsWith(appRoot + path.sep)) {
    return null
  }

  return filePath
}

function createWindow () {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: '#000000',
    title: 'PowerRunner',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  // Open external links in the user's browser, not in the game window.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) {
      shell.openExternal(url)
    }

    return { action: 'deny' }
  })

  win.loadURL(`${SCHEME}://${HOST}/index.html`)
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null)

  protocol.handle(SCHEME, (request) => {
    const filePath = resolveAppFile(request.url)

    if (!filePath) {
      return new Response('Not found', { status: 404 })
    }

    return net.fetch(pathToFileURL(filePath).toString())
  })

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  app.quit()
})
