import { homedir } from 'node:os'
import { posix, win32 } from 'node:path'

export function dataDirectory({ platform = process.platform, env = process.env, home = homedir() } = {}) {
  if (env.EMPTYEPSILON_TV_DATA_DIR) return env.EMPTYEPSILON_TV_DATA_DIR
  if (platform === 'win32') {
    const local = env.LOCALAPPDATA || win32.join(home, 'AppData', 'Local')
    return win32.join(local, 'EmptyEpsilon TV')
  }
  return posix.join(home, 'Library', 'Application Support', 'EmptyEpsilon TV')
}

export function chromiumExecutables({ platform = process.platform, env = process.env, home = homedir() } = {}) {
  if (platform === 'win32') {
    const local = env.LOCALAPPDATA || win32.join(home, 'AppData', 'Local')
    const directories = [...new Set([env.ProgramFiles, env['ProgramFiles(x86)'], env.ProgramW6432, local].filter(Boolean))]
    const names = ['Microsoft/Edge/Application/msedge.exe', 'Google/Chrome/Application/chrome.exe', 'Chromium/Application/chrome.exe']
    return directories.flatMap(directory => names.map(name => win32.join(directory, name)))
  }
  const directories = ['/Applications', posix.join(home, 'Applications')]
  const names = ['Google Chrome.app/Contents/MacOS/Google Chrome', 'Microsoft Edge.app/Contents/MacOS/Microsoft Edge', 'Chromium.app/Contents/MacOS/Chromium']
  return directories.flatMap(directory => names.map(name => posix.join(directory, name)))
}
