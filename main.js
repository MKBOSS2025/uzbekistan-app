const { app, BrowserWindow } = require('electron')
const path = require('path')
const { spawn } = require('child_process')
let serverProc=null
function startServer(){
  const env = Object.assign({}, process.env, {
    PORT:'4777',
    NODE_ENV:'production',
    JWT_SECRET:'desktop_secret_change_me',
    DATABASE_URL:'file:'+path.join(app.getPath('userData'), 'triad.sqlite'),
    ALLOWED_ORIGINS:'app://-,file://,http://localhost:5173',
    SAFE_MODE:'on'
  })
  const serverPath = path.join(__dirname, '..','server-desktop','index.js')
  serverProc = spawn(process.execPath, [serverPath], { env, stdio: 'pipe' })
  serverProc.stdout.on('data', d=>console.log('[server]', d.toString().trim()))
  serverProc.stderr.on('data', d=>console.error('[server:err]', d.toString().trim()))
}
function createWindow(){
  const win = new BrowserWindow({ width:1200, height:800, webPreferences:{ preload:path.join(__dirname,'preload.js') } })
  const distIndex = path.join(__dirname,'..','client','dist','index.html')
  if(require('fs').existsSync(distIndex)){ win.loadFile(distIndex) } else { win.loadURL('http://localhost:5173') }
}
app.whenReady().then(()=>{ startServer(); setTimeout(createWindow, 1000) })
app.on('window-all-closed', ()=>{ if(process.platform!=='darwin') app.quit() })
