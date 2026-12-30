// Phones and dual-screen Android devices share a tighter GPU memory budget.
// Include iPadOS when it requests the desktop site. A touchscreen alone does
// not put a desktop or hybrid laptop into the handheld profile.
export function mobileGraphics(device) {
  return !!device && (device.userAgentData?.mobile===true ||
    /Android|iPhone|iPod|iPad/.test(device.userAgent) ||
    (device.platform==='MacIntel' && device.maxTouchPoints>1))
}
export const handheldDeck=(typeof __ANDROID_BUILD__!=='undefined' && __ANDROID_BUILD__) ||
  mobileGraphics(globalThis.navigator)
