// Apply the saved mode before paint. The palette is shared by all accounts.
(() => {
  const key = 'app_appearance_v1'
  const media = matchMedia('(prefers-color-scheme: dark)')
  const listeners = new Set()
  let current
  function read() {
    try { return JSON.parse(localStorage.getItem(key)) || {} } catch { return {} }
  }
  function apply(mode, persist = false) {
    if (!['dark','light','system'].includes(mode)) mode = 'light'
    const dark = mode === 'system' ? media.matches : mode === 'dark'
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    current = {mode, dark}
    if (persist) {
      try { localStorage.setItem(key, JSON.stringify({...read(), mode})) } catch {}
    }
    listeners.forEach(fn => fn())
  }
  apply(read().mode)
  media.addEventListener('change', () => { if (current.mode === 'system') apply('system') })
  window.addEventListener('storage', e => { if (!e.key || e.key === key) apply(read().mode) })
  window.expenseAppearance = {
    get: () => current,
    set: ({mode}) => apply(mode, true),
    reset: () => apply('light', true),
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) }
  }
})()
