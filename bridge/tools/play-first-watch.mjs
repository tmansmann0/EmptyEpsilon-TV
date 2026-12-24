// Keep the original CLI while sharing the stock Atlantis flight and scoring.
process.argv.push('--first-watch')
await import('./play-atlantis.mjs')
