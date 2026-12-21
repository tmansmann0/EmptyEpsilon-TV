// Used by local filters and the host's older pages, including AI radio in Comms.
export function matchesLog(entry, category, query) {
  const kind = entry.category || 'ship'
  if (category !== 'all' && category !== kind && !(category === 'comms' && kind === 'ai')) return false
  return !query || [entry.text, entry.speaker, entry.channel].some(value =>
    value?.toLowerCase().includes(query.toLowerCase()))
}
