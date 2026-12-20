import { spawn } from 'node:child_process'
import { constants, accessSync, appendFileSync, closeSync, existsSync, mkdirSync, mkdtempSync, openSync, renameSync, rmSync, statSync } from 'node:fs'
import http from 'node:http'
import https from 'node:https'
import net from 'node:net'
import { homedir } from 'node:os'
import { basename, delimiter, dirname, isAbsolute, join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))
const [configDir, stateDir] = process.argv.slice(2)
if (!configDir || !stateDir) throw new Error('Launch via the installed EmptyEpsilon TV entry.')

mkdirSync(stateDir, { recursive: true, mode: 0o700 })
const logPath = join(stateDir, 'launcher.log')
if (existsSync(logPath) && statSync(logPath).size > 5_000_000) {
  renameSync(logPath, join(stateDir, 'launcher.previous.log'))
}
const logFile = openSync(logPath, 'a', 0o600)
function log(message) {
  const line = `[${new Date().toISOString()}] ${message}\n`
  appendFileSync(logFile, line)
  process.stderr.write(line)
}

function executable(name) {
  const candidates = isAbsolute(name) ? [name] : (process.env.PATH ?? '').split(delimiter).map(directory => join(directory, name))
  return candidates.find(candidate => {
    try {
      accessSync(candidate, constants.X_OK)
      return statSync(candidate).isFile()
    } catch { return false }
  })
}

function browserPath() {
  const requested = process.env.CHROMIUM_BIN
  const candidates = requested ? [requested] : ['chromium', 'chromium-browser', 'google-chrome-stable', 'google-chrome', '/snap/bin/chromium']
  for (const name of candidates) {
    const path = executable(name)
    if (path) return path
  }
  throw new Error('Chromium executable unavailable. Install Chromium or set CHROMIUM_BIN in .env.')
}

function auxiliaryScreens(value = '') {
  if (!value.trim()) return []
  const screens = value.split(';').map(entry => {
    const match = /^([a-zA-Z0-9_-]{1,32})(?::\s*([+-]?\d+)\s*,\s*([+-]?\d+))?$/.exec(entry.trim())
    if (!match) throw Error('AUX_SCREENS requires names with optional x,y positions, separated by semicolons.')
    const [, slot, x, y] = match
    const position = x === undefined ? null : [Number(x), Number(y)]
    if (position?.some(n => !Number.isInteger(n) || n < -2147483648 || n > 2147483647))
      throw Error('AUX_SCREENS positions must be signed integer coordinates.')
    return { slot, position }
  })
  if (screens.length > 16) throw Error('AUX_SCREENS supports up to 16 displays.')
  if (new Set(screens.map(({slot}) => slot.toLowerCase())).size !== screens.length) throw Error('AUX_SCREENS names must be unique.')
  return screens
}

function start(component, command, args) {
  const child = spawn(command, args, { cwd: root, detached: true, stdio: ['ignore', logFile, logFile] })
  let error
  child.on('error', reason => { error = reason })
  const done = new Promise(resolve => child.once('close', (code, signal) => resolve({ component, code, signal, error })))
  return { child, done }
}

function signalGroup(child, signal) {
  if (!child.pid) return
  try { process.kill(-child.pid, signal) }
  catch (error) {
    if (error.code !== 'ESRCH') log(`Unable to signal process ${child.pid}: ${error.message}`)
  }
}

async function stopChild(run, timeout) {
  if (!run) return
  signalGroup(run.child, 'SIGTERM')
  const exited = await Promise.race([run.done.then(() => true), delay(timeout, false, { ref: false })])
  if (!exited) {
    log('Process did not stop gracefully. Terminating it.')
    signalGroup(run.child, 'SIGKILL')
    await run.done
  }
}

function portInUse(host, port) {
  return new Promise(resolve => {
    const socket = net.createConnection({ host, port })
    const done = used => { socket.destroy(); resolve(used) }
    socket.once('connect', () => done(true))
    socket.once('error', () => done(false))
    socket.setTimeout(500, () => done(false))
  })
}

function healthy(url) {
  return new Promise(resolve => {
    // This local readiness request only checks the process. Chromium still
    // validates the HTTPS certificate using its normal trust configuration.
    const client = url.startsWith('https:') ? https : http
    const request = client.get(url, { rejectUnauthorized: false }, response => {
      let body = ''
      response.setEncoding('utf8')
      response.on('data', chunk => { body += chunk })
      response.on('end', () => resolve(response.statusCode === 200 && body === 'Ready'))
      response.on('error', () => resolve(false))
    })
    request.setTimeout(800, () => request.destroy())
    request.on('error', () => resolve(false))
  })
}

async function waitReady(url, signal) {
  const end = Date.now() + 30_000
  while (!signal.aborted && Date.now() < end) {
    if (await healthy(url)) return { component: 'ready' }
    await delay(250, undefined, { signal })
  }
  throw new Error('The local bridge did not become ready in 30 seconds.')
}

let requestStop
const stopping = new Promise(resolve => { requestStop = resolve })
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(signal, () => requestStop({ component: 'stop' }))
}

let server, browser, profile, shuttingDown = false
const auxiliary = new Set()
try {
  const envPath = join(configDir, '.env')
  if (existsSync(envPath)) process.loadEnvFile(envPath)
  if (!process.env.DISPLAY && !process.env.WAYLAND_DISPLAY) throw new Error('Start the game from a graphical Linux desktop session.')
  const screens = auxiliaryScreens(process.env.AUX_SCREENS)

  const port = Number(process.env.PORT || 8080)
  if (!Number.isInteger(port) || port < 1 || port > 65_535) throw new Error('PORT must be between 1 and 65535.')
  const bind = process.env.BIND || '0.0.0.0'
  if (!['0.0.0.0', '127.0.0.1', 'localhost', '::', '::1'].includes(bind)) {
    throw new Error('BIND must include loopback for the TV. Use 0.0.0.0 to allow crew access over the LAN.')
  }
  if (Boolean(process.env.TLS_CERT) !== Boolean(process.env.TLS_KEY)) throw new Error('Set both TLS_CERT and TLS_KEY for HTTPS.')
  for (const name of ['TLS_CERT', 'TLS_KEY']) {
    if (process.env[name]) {
      process.env[name] = resolve(configDir, process.env[name])
      accessSync(process.env[name], constants.R_OK)
    }
  }

  const scheme = process.env.TLS_CERT ? 'https' : 'http'
  const host = bind === '::1' ? '::1' : bind === 'localhost' ? 'localhost' : '127.0.0.1'
  const healthHost = host === '::1' ? '[::1]' : host
  const origin = `${scheme}://${healthHost}:${port}`
  const tvUrl = `${scheme}://localhost:${port}/tv`
  const binary = browserPath()
  if (await portInUse(host, port)) throw new Error(`Port ${port} is already in use. Close the other program, or change PORT in .env.`)

  log(`Starting the bridge at ${tvUrl}`)
  server = start('server', process.execPath, [join(root, 'server', 'main.js')])
  const readiness = new AbortController()
  const ready = await Promise.race([waitReady(`${origin}/health`, readiness.signal), server.done, stopping])
    .finally(() => readiness.abort())
  if (ready.component === 'server') throw new Error(`Bridge server exited (${ready.error?.message || ready.signal || ready.code}).`)
  if (ready.component === 'ready') {
    // Snap Chromium cannot access hidden XDG directories in the real home.
    const snap = binary.startsWith('/snap/') ||
      (['chromium', 'chromium-browser'].includes(basename(binary)) && existsSync('/snap/bin/chromium'))
    const profilesDir = snap ? join(homedir(), 'snap', 'chromium', 'common', 'emptyepsilon-tv') : stateDir
    mkdirSync(profilesDir, { recursive: true, mode: 0o700 })
    profile = mkdtempSync(join(profilesDir, 'browser-'))
    const flags = [
      '--no-first-run', '--no-default-browser-check', '--disable-session-crashed-bubble',
      '--password-store=basic', '--log-level=2'
    ]
    browser = start('browser', binary, [
      '--kiosk', '--autoplay-policy=no-user-gesture-required', ...flags,
      `--user-data-dir=${profile}`,
      tvUrl
    ])
    for (const {slot, position} of screens) {
      try {
        // Each receiver keeps a separate browser profile and therefore
        // retains its paired screen token through kiosk shutdowns.
        const directory = join(profilesDir, 'screen-' + slot)
        mkdirSync(directory, { recursive: true, mode: 0o700 })
        const url = `${scheme}://localhost:${port}/screen?slot=${slot}`
        const args = [
          '--kiosk', ...flags, `--user-data-dir=${directory}`,
          `--class=emptyepsilon-tv-screen-${slot}`,
          ...(position ? [`--window-position=${position.join(',')}`] : []),
          url
        ]
        log(`Starting auxiliary screen ${slot} at ${url}`)
        const run = start('screen ' + slot, binary, args)
        auxiliary.add(run)
        void run.done.then(result => {
          auxiliary.delete(run)
          if (!shuttingDown) {
            log(`Auxiliary screen ${slot} exited (${result.error?.message || result.signal || result.code}). The bridge is still running.`)
            signalGroup(run.child, 'SIGTERM')
          }
        })
      } catch (error) {
        log(`Unable to start auxiliary screen ${slot}: ${error.message}`)
      }
    }
    const result = await Promise.race([browser.done, server.done, stopping])
    if (result.component === 'server') throw new Error(`Bridge server exited while running (${result.error?.message || result.signal || result.code}).`)
    if (result.component === 'browser' && (result.error || result.code !== 0) && !result.signal) {
      throw new Error(`Chromium exited (${result.error?.message || result.code}). See ${logPath}.`)
    }
  }
} catch (error) {
  log(`Error: ${error.message}`)
  process.exitCode = 1
} finally {
  // Send SIGTERM to the Node host itself. Its shutdown handler restores WLED
  // and closes sockets before the next game or update can acquire the lock.
  shuttingDown = true
  log('Stopping the bridge and restoring session lighting.')
  await Promise.all([stopChild(browser, 4_000), stopChild(server, 12_000),
    ...[...auxiliary].map(run => stopChild(run, 4_000))])
  if (profile) rmSync(profile, { recursive: true, force: true })
  closeSync(logFile)
}
