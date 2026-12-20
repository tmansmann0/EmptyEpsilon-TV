import assert from 'node:assert/strict'
import test from 'node:test'
import { chromiumExecutables, dataDirectory } from './platform.mjs'

const win = { platform: 'win32', home: 'C:\\Users\\Crew Member', env: {
  LOCALAPPDATA: 'C:\\Users\\Crew Member\\AppData\\Local',
  ProgramFiles: 'C:\\Program Files', 'ProgramFiles(x86)': 'C:\\Program Files (x86)', ProgramW6432: 'C:\\Program Files'
} }

test('Windows saves configuration and recordings outside the extracted app', () => {
  assert.equal(dataDirectory(win), 'C:\\Users\\Crew Member\\AppData\\Local\\EmptyEpsilon TV')
  assert.equal(dataDirectory({...win, env:{}}), 'C:\\Users\\Crew Member\\AppData\\Local\\EmptyEpsilon TV')
  assert.equal(dataDirectory({...win, env:{EMPTYEPSILON_TV_DATA_DIR:'D:\\Bridge Data'}}), 'D:\\Bridge Data')
})

test('Windows browser discovery includes system and per-user installations', () => {
  const candidates = chromiumExecutables(win)
  assert.ok(candidates.includes('C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'))
  assert.ok(candidates.includes('C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'))
  assert.ok(candidates.includes('C:\\Users\\Crew Member\\AppData\\Local\\Chromium\\Application\\chrome.exe'))
  assert.equal(candidates.length, new Set(candidates).size)
  assert.ok(chromiumExecutables({...win, env:{}}).includes('C:\\Users\\Crew Member\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe'))
})

test('macOS discovers Applications in both the system and home directories', () => {
  const mac = { platform: 'darwin', home: '/Users/Crew Member', env: {} }
  assert.equal(dataDirectory(mac), '/Users/Crew Member/Library/Application Support/EmptyEpsilon TV')
  assert.ok(chromiumExecutables(mac).includes('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'))
  assert.ok(chromiumExecutables(mac).includes('/Users/Crew Member/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'))
})
