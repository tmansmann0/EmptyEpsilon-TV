import {voiceBy} from '../npc.js'
import {castVoiceDirection} from './voices.js'

// Match a Live voice to the existing audition profile. The call's custom
// voice setting can still replace the starting voice on the host.
const liveVoices={
  voss:'vesper',nera:'willow',sela:'gleam',
  flint:'stone',reed:'meridian',kite:'ripple',lake:'pearl',vale:'halo',lark:'gleam',
  shoal:'stone',brine:'willow',basalt:'stone',cinder:'halo',caper:'ripple',vespa:'halo',
  flintwing:'stone',chitin:'vesper',parity:'quartz',cache:'marin',
  corona:'marin',halo:'pearl',tavi:'gleam',loren:'stone'
}

const speciesDelivery={
  human:'Use a natural human speaking rhythm with audible breaths where they fit. Let stress and pitch move with the character’s feelings, especially when a quiet thought becomes urgent.',
  osari:'Keep the cast register and put a weathered reed grain at the edges of sustained vowels, like a low vibration behind the voice. Put weight on the stressed syllable and let the roughness linger at the ends of phrases.',
  kraylor:'Make the gravel unmistakable from the first vowel. Use a forward, coarse growl in the cast register, broad sustained vowels and sibilants that taper to a low hiss. Use a deliberate pause before a challenge.',
  exuari:'Keep a dry throat rasp, reedy resonance and darting changes in pitch. Run amused phrases together, then land each word of a warning sharply. Keep the rough edge audible on bright or playful lines.',
  ktlitan:'Use a dry, gravelly resonance and speak in clipped pulses. Separate phrase groups with a short click or a sharply cut pause. When alarmed, tighten that rhythm and keep the words easy to understand.',
  arlenian:'Sound like a resonant voice projected into the room. Use ringing, connected vowels with a faint metallic edge and unhurried spaces between phrases. Under pressure sharpen the timing while keeping the resonance steady.',
  ghost:'Sound unmistakably robotic from the first word. Hold pitches in narrow, level bands, space syllables with mechanical precision and cut pauses cleanly. Speak without audible inhalations. Show urgency by shortening the intervals and distress by briefly catching on a syllable. Keep the synthetic cadence through emotional lines.',
  skandar:'Keep a warm, husky grain under the lilting vowels. Give asides a nimble, intimate swing and leave a small beat before a punch line. Let surprise catch in the throat before the rhythm resumes.'
}

export function labVoiceFor(npc) {
  const reference=voiceBy(npc.voice)
  const trait=reference?.label.split(' · ')[1]
  const casting=castVoiceDirection[npc.voice] || reference?.direction || (trait && `Keep the delivery ${trait}.`)
  const sex=reference?.sex ?? npc.sex
  const voice=liveVoices[npc.voice] || (sex==='male'?'stone':sex==='female'?'pearl':'marin')
  const direction=[casting,speciesDelivery[npc.species] || speciesDelivery.human,
    'Use this voice on the opening greeting and carry it through pauses, interruptions and changes in emotion. Act those moments aloud with the character’s words and timing.'
  ].filter(Boolean).join(' ')
  return {voice,direction}
}
