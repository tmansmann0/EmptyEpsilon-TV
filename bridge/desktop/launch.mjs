import { spawn } from 'node:child_process'
import { accessSync, appendFileSync, chmodSync, closeSync, constants, copyFileSync, existsSync, mkdirSync, mkdtempSync, openSync, renameSync, rmSync, statSync } from 'node:fs'
import { dirname, isAbsolute, join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { dataDirectory, chromiumExecutables } from './platform.mjs'

const root = dirname(fileURLToPath(import.meta.url))
const windows = process.platform === 'win32'
const dataDir = dataDirectory()
const headless = process.argv.includes('--headless')
const managed = process.argv.includes('--managed')

function executable(path) {
  try {
    accessSync(path, windows ? constants.F_OK : constants.X_OK)
    return statSync(path).isFile()
  } catch { return false }
}

function browserPath() {
  const requested = process.env.CHROMIUM_BIN
  if (requested) {
    if (!isAbsolute(requested) || !executable(requested)) throw Error('CHROMIUM_BIN must be an absolute path to an installed Chromium executable.')
    return requested
  }
  return chromiumExecutables().find(executable)
}

function auxiliaryScreens(value = '') {
  if (!value.trim()) return []
  const screens = value.split(';').map(entry => {
    const match = /^([a-zA-Z0-9_-]{1,32})(?::\s*([+-]?\d+)\s*,\s*([+-]?\d+))?$/.exec(entry.trim())
    if (!match) throw Error('AUX_SCREENS requires names with optional x,y positions, separated by semicolons.')
    const [, slot, x, y] = match
    const position = x === undefined ? null : [Number(x), Number(y)]
    if (position?.some(n => !Number.isInteger(n) || n < -2147483648 || n > 2147483647)) throw Error('AUX_SCREENS positions must be signed integer coordinates.')
    return { slot, position }
  })
  if (screens.length > 16) throw Error('AUX_SCREENS supports up to 16 displays.')
  if (new Set(screens.map(({slot}) => slot.toLowerCase())).size !== screens.length) throw Error('AUX_SCREENS names must be unique.')
  return screens
}

let logFile
function log(message) {
  const line = `[${new Date().toISOString()}] ${message}\n`
  if (logFile !== undefined) {
    try { appendFileSync(logFile, line) }
    catch {} // A full log disk must not interrupt graceful bridge shutdown.
  }
  process.stderr.write(line)
}

function startBrowser(binary, directory, url, extraFlags = []) {
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const child = spawn(binary, [
    '--kiosk', '--autoplay-policy=no-user-gesture-required', '--no-first-run',
    '--no-default-browser-check', '--disable-session-crashed-bubble', '--disable-background-mode',
    '--log-level=2', `--user-data-dir=${directory}`, ...extraFlags, url
  ], { cwd: root, detached: !windows, windowsHide: true, stdio: ['ignore', logFile, logFile] })
  let error
  child.on('error', reason => { error = reason })
  const done = new Promise(resolve => child.once('close', (code, signal) => resolve({ code, signal, error })))
  return {child, done}
}

async function openDefaultBrowser(url) {
  // The URL is assembled from localhost and a validated integer port only.
  // explorer.exe accepts a URL and delegates it to the registered browser.
  const command = windows ? join(process.env.SystemRoot || 'C:\\Windows', 'explorer.exe') : '/usr/bin/open'
  const child = spawn(command, [url], { windowsHide: true, stdio: 'ignore' })
  await new Promise((ok, no) => {
    child.once('error', no)
    child.once('close', code => {
      // Windows Explorer may report code 1 when forwarding to an existing process.
      if (code === 0 || (windows && code === 1)) ok()
      else no(Error(`Unable to open the default browser (${code}).`))
    })
  })
}

async function stopBrowser(run) {
  if (!run || !run.child.pid || run.child.exitCode !== null || run.child.signalCode !== null) return
  try {
    if (windows) {
      // Target only the private Chromium process tree started by this app.
      const taskkill = join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'taskkill.exe')
      const killer = spawn(taskkill, ['/PID', String(run.child.pid), '/T'], { windowsHide: true, stdio: 'ignore' })
      killer.on('error', () => {})
    } else process.kill(-run.child.pid, 'SIGTERM')
  } catch (error) {
    if (error.code !== 'ESRCH') log(`Unable to stop the browser: ${error.message}`)
  }
  if (await Promise.race([run.done.then(() => true), delay(4000, false)])) return
  try {
    if (windows) {
      const taskkill = join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'taskkill.exe')
      const killer = spawn(taskkill, ['/PID', String(run.child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' })
      killer.on('error', () => run.child.kill())
      await Promise.race([run.done, delay(2000)])
      if (run.child.exitCode === null && run.child.signalCode === null) run.child.kill()
    } else process.kill(-run.child.pid, 'SIGKILL')
  } catch {}
  await Promise.race([run.done, delay(2000)])
}

let stopRequested = false
let notifyStop
const stopping = new Promise(resolve => { notifyStop = resolve })
function requestStop() {
  stopRequested = true
  notifyStop()
}
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => requestStop())
if (managed) {
  // The native launcher's pipe closes on Quit or if the launcher itself exits.
  // This works on Windows too, where sending SIGTERM cannot shut down Node cleanly.
  process.stdin.on('end', requestStop)
  process.stdin.on('error', requestStop)
  process.stdin.resume()
}

let bridge, browser, profile
let exitCode = 0
const auxiliary = new Set()
try {
  if (!headless && !managed) throw Error('Launch using the EmptyEpsilon TV application.')
  if (!isAbsolute(dataDir)) throw Error('EMPTYEPSILON_TV_DATA_DIR must be an absolute path.')
  if (!windows) process.umask(0o077)
  mkdirSync(dataDir, { recursive: true, mode: 0o700 })
  const logPath = join(dataDir, 'launcher.log')
  if (existsSync(logPath) && statSync(logPath).size > 5_000_000) {
    const previous = join(dataDir, 'launcher.previous.log')
    rmSync(previous, { force: true })
    renameSync(logPath, previous)
  }
  logFile = openSync(logPath, 'a', 0o600)
  const envPath = join(dataDir, '.env')
  try {
    copyFileSync(join(root, 'config.env'), envPath, constants.COPYFILE_EXCL)
    if (!windows) chmodSync(envPath, 0o600)
  }
  catch (error) { if (error.code !== 'EEXIST') throw error }
  process.loadEnvFile(envPath)
  const bind = process.env.BIND || '0.0.0.0'
  if (!['0.0.0.0', '127.0.0.1', 'localhost', '::', '::1'].includes(bind)) {
    throw Error('BIND must include loopback for the TV. Use 0.0.0.0 to allow crew access over the LAN.')
  }
  for (const name of ['TLS_CERT', 'TLS_KEY']) {
    if (process.env[name]) process.env[name] = resolve(dataDir, process.env[name])
  }
  process.env.SAVE_DIR = resolve(dataDir, process.env.SAVE_DIR || 'recordings')
  mkdirSync(process.env.SAVE_DIR, { recursive: true, mode: 0o700 })
  accessSync(process.env.SAVE_DIR, constants.W_OK)

  const { configuration } = await import('./server/lan.js')
  const { host } = await import('./server/main.js')
  const config = configuration()
  const binary = headless ? undefined : browserPath()
  const screens = auxiliaryScreens(process.env.AUX_SCREENS)
  const scheme = config.tls ? 'https' : 'http'
  // Capture server diagnostics (mDNS and recording storage) in the local log.
  console.warn = console.error = (...args) => log(args.map(String).join(' '))
  const origin = `${scheme}://localhost:${config.port}`
  log(`Starting the bridge at ${origin}/tv`)
  try { bridge = await host(config) }
  catch (error) {
    if (error.code === 'EADDRINUSE') throw Error(`Port ${config.port} is already in use. Stop the other program or change PORT in .env.`)
    throw error
  }
  log(`TV ${origin}/tv`)
  log(`Crew ${bridge.room.invite.url}`)

  if (headless || stopRequested) await stopping
  else if (!binary) {
    log('Opening the installed default browser. Use Stop Host in the launcher to end the game.')
    await Promise.race([openDefaultBrowser(`${origin}/tv`), stopping])
    if (screens.length) log('Auxiliary kiosk windows require a Chromium browser. Pair additional browsers using /screen.')
    await stopping
  } else {
    const profiles = join(dataDir, 'profiles')
    mkdirSync(profiles, { recursive: true, mode: 0o700 })
    profile = mkdtempSync(join(profiles, 'tv-'))
    browser = startBrowser(binary, profile, `${origin}/tv`)
    for (const {slot, position} of screens) {
      const flags = position ? [`--window-position=${position.join(',')}`] : []
      const run = startBrowser(binary, join(profiles, `screen-${slot}`), `${origin}/screen?slot=${slot}`, flags)
      auxiliary.add(run)
      void run.done.then(result => {
        auxiliary.delete(run)
        if (result.error || result.code) log(`Auxiliary screen ${slot} exited. See the browser diagnostics.`)
      })
    }
    const result = await Promise.race([browser.done, stopping])
    if (result?.error || result?.code) throw Error(`Browser exited (${result.error?.message || result.code}). See the local log.`)
  }
} catch (error) {
  log(`Error: ${error.message}`)
  exitCode = 1
} finally {
  if (bridge) {
    log('Stopping the bridge and restoring session lighting.')
    try { await bridge.close() }
    catch (error) { log(`Shutdown error: ${error.message}`); exitCode = 1 }
  }
  await Promise.all([stopBrowser(browser), ...[...auxiliary].map(stopBrowser)])
  if (profile) {
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 4, retryDelay: 200 }) }
    catch (error) { log(`Unable to remove the temporary browser profile: ${error.message}`) }
  }
  if (logFile !== undefined) closeSync(logFile)
  process.exit(exitCode)
}
