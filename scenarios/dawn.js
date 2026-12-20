import { recordings } from './recordings.js';
import { performances } from './delivery.js';
import { diplomacyLines, diplomacyOptions, diplomacyReply, passengerLine, witnessLine } from './diplomacy.js';

const roleVoice = {
  crown: ['Marshal Ilyr Voss', 'voss'],
  lantern: ['Navigator Nera Tal', 'nera'],
  hearthline: ['Warden Sela Orr', 'sela'],
};

const greetings = {
  crown: 'You have arrived at a sacred tide. Turn your ship away, and I will permit the refuge ferry to depart. Veyra owes my people a debt of breath.',
  lantern: 'Keep this channel narrow. I have the return-flow records. The marshal has told our people that Veyra has stolen their water. It has not.',
  hearthline: 'Epsilon, this is Sela Orr. I have a city under the clouds and a ferry full of children. The air is thinning. Please tell me you came to help.',
};

const collectors = [
  { id: 'west', name: 'Collector First Salt', x: -65, y: 65, finding: 'The return pipe is sealed by an Osari command lock. The cut-off was deliberate.' },
  { id: 'north', name: 'Collector High Reed', x: 0, y: 126, finding: 'The mist nets are producing twice the natural concentration of nursery-grade ions. Both communities have been living off the same circuit.' },
  { id: 'east', name: 'Collector Last Rain', x: 67, y: 66, finding: 'The return regulator carries Voss’s personal design signature. He designed the shared circuit before ordering it sealed.' },
];

const routes = [
  { name: 'Low cloud', x: -39, y: 25, requirement: 'shields', power: 120 },
  { name: 'Ion shoal', x: 8, y: -18, requirement: 'engines', power: 120 },
  { name: 'Open water', x: 60, y: -47, requirement: 'sensors', power: 120 },
];

const option = (id, label) => ({ id, label });
const line = (speaker, text) => ({ speaker, text });
const clock = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const storyTime = engine => engine.state.time - engine.story.since;
const contact = (engine, id) => engine.story.contacts.includes(id);
const known = (engine, id) => engine.story.evidence.includes(id);

function tell(engine, id, text, options = [], open = false) {
  if (!engine.getObject(id)) return;
  const [speaker, voice] = roleVoice[id];
  const old = engine.state.hail?.id === id ? engine.state.hail.lines.filter(item => item.speaker !== engine.getObject(id).name) : [];
  engine.setHail(id, {
    name: speaker, portrait: `../client/assets/portraits/${voice}.gif`,
    lines: [...old.slice(-7), { ...line(speaker, text), ...(open && { announcement: true }) }], options,
    ...(open && engine.state.hail?.id !== id ? { ringing: true } : {}),
  });
}

function incoming(engine, id, text, options) {
  if (!engine.getObject(id)) return;
  engine.log(`Incoming transmission · ${roleVoice[id][0]}`);
  tell(engine, id, text, options, true);
}

function setAct(engine, key, duration, title, objective, guidance) {
  const story = engine.story;
  story.act = key;
  story.since = engine.state.time;
  story.duration = duration;
  story.milestones = [];
  story.objective = objective;
  engine.state.choices = [];
  engine.setPhase(title, objective, guidance);
}

function once(engine, seconds, action) {
  if (storyTime(engine) >= seconds && !engine.story.milestones.includes(seconds)) {
    engine.story.milestones.push(seconds);
    action();
  }
}

function markContact(e, id) {
  if (!contact(e, id)) e.story.contacts.push(id);
}

function markEvidence(e, id, finding) {
  const object = e.getObject(id);
  if (object) object.description = finding;
  if (known(e, id)) return;
  e.story.evidence.push(id);
  e.log(`Science report · ${finding}`);
}

function addPatrol(e, id, name, x, y, target = 'player') {
  if (e.getObject(id)) return;
  e.addObject({ id, name, kind: 'ship', model: 'patrol', faction: 'Osari blockade', relation: 'hostile', x, y,
    uncrewed: true, heading: 180, hull: 56, shields: 28, speed: 1.45, fireRange: 24, damage: 3.5, aggression: 55,
    order: 'attack', description: 'Uncrewed Osari customs drone. Carries short-range arc emitters.' });
  e.setOrder(id, 'attack', target);
  e.story.activePatrol = id;
  e.log(`${name} spooling its arc emitters. Intercept or evade.`);
}

function removePatrol(e) {
  const id = e.story.activePatrol;
  if (id && e.getObject(id)) {
    e.removeObject(id);
    e.log('Blockade drone withdraws to recharge.');
  }
  e.story.activePatrol = null;
}

function setup(e) {
  e.story = { act: '', evidence: [], contacts: [], diplomacy: {}, stance: 'investigate', mode: 'tune', tuned: [], isolated: [],
    destroyed: [], clampCut: [], permissions: [], collected: 0, leg: 0, escaped: [], publicProof: false,
    protectedProof: false, neraTrust: false, identityExposed: false, warned: false, crownLost: false, rescue: 0, finalChoice: null };
  e.addObject({ id: 'veyra', name: 'Veyra', kind: 'planet', model: 'veyra', faction: 'Cloud Haven Refuge', relation: 'ally', x: 0, y: 77,
    description: 'A storm-veiled ochre ocean world with a blue atmospheric limb. Coastal mist nets support a city of 18,000 migrant settlers.' });
  e.addObject({ id: 'hearthline', name: 'Hearthline', kind: 'ship', model: 'hearthline', faction: 'Cloud Haven Refuge', relation: 'ally', x: -21, y: 49,
    hull: 100, shields: 40, order: 'hold', portrait: '../client/assets/portraits/sela.gif', voice: 'sela',
    description: 'A planetary ferry with 600 civilian passengers. Under command of Warden Sela Orr.',
    agent: { name: roleVoice.hearthline[0], goal: 'Keep passengers alive and keep the colony supplied with air.', persona: 'Human refuge warden, direct and compassionate under pressure. You have quietly sent ion-rich mist-net runoff to Osari nurseries for years. A blue-painted return tin from a nursery child still rattles beside your radio. You do not know her name until told. Answer questions honestly. Help the crew protect and escort civilians. The crew may opt into a validated decoy transmitter using a Science probe through scripted dialogue only. Never invent casualties or maneuver away from the scripted corridor.' } });
  e.addObject({ id: 'crown', name: 'Crown of Cinders', kind: 'ship', model: 'crown', faction: 'Osari Tide Guard', relation: 'neutral', x: 23, y: 56,
    hull: 100, shields: 100, aggression: 0, order: 'hold', portrait: '../client/assets/portraits/voss.gif', voice: 'voss', damage: 5,
    description: 'Heavy Osari command ship. The Tide Guard claims stewardship of the upper atmosphere.',
    agent: { name: roleVoice.crown[0], goal: 'Secure the Osari nursery fleet’s access to ion-rich water and retain command.', persona: 'Proud, deliberate Osari marshal. Speak in clipped maritime metaphors. Your migratory people depend on ion tides to hatch their young; years of famine have left you fearful. You remember nursery children painting the empty Veyran relief tins blue and counting bubbles in their cradle tanks. You can release an old civilian relief squawk through scripted dialogue; Tal must verify it. You believe the blockade is lawful leverage. Conceal your deliberate sealing of the return valves unless the crew presents independent evidence. You can accept independently verified shared flow, or surrender under pressure. Do not name future events.' } });
  e.addObject({ id: 'lantern', name: 'Lantern of Silt', kind: 'ship', model: 'lantern', faction: 'Osari Tide Guard', relation: 'neutral', x: -47, y: 91,
    hull: 78, shields: 40, aggression: 0, order: 'hold', portrait: '../client/assets/portraits/nera.gif', voice: 'nera',
    description: 'Light Osari navigator’s cutter. Narrow-band transmitter flickers intermittently.',
    agent: { name: roleVoice.lantern[0], goal: 'Save both peoples and make the shared circuit function again.', persona: 'Cautious, technical, courageous Osari dissident. You once flew relief loads from Veyra. Your niece Enri painted the empty tins blue as a child and now keeps a nursery watch. You have the return-flow records and know the collectors can be reopened. Help the crew find independent scans rather than demanding belief. The old civilian relief squawk can be verified from a scan of your ship via scripted dialogue; an expendable probe could help the civilian escort. The marshal can exile you if your name becomes public. Your first priority is getting air and ion water to the two populations.' } });
  for (const c of collectors) {
    e.addObject({ id: c.id, name: c.name, kind: 'station', model: 'collector', faction: 'Osari Tide Guard', relation: 'neutral',
      x: c.x, y: c.y, hull: 100, shields: 0, order: 'hold', aggression: 0,
      description: 'Orbital ion collector with a sealed atmospheric return gate. Remote maintenance port available.' });
  }
  setAct(e, 'arrival', 240, 'I · A city without air', 'Answer the distress call and establish the facts before the Tide Guard’s ultimatum.', {
    captain: 'Assess the civilian emergency. Set yellow alert, solicit station reports and decide your initial approach.',
    helm: 'Navigate to Hearthline or Veyra. Stay inside science range for the first survey.',
    weapons: 'Keep shields ready; the blockade ships are holding fire. Identify the Crown of Cinders.',
    engineering: 'Balance power for transit and scanning. Warp saves time but drains reserves.',
    science: 'Scan Veyra and the ferry. Compare atmospheric conditions with the distress report.',
    comms: 'Put Warden Orr on screen. Ask for the casualty report and Voss’s demands.',
  });
  e.state.choices = [option('investigate', 'Investigate before committing'), option('protect', 'Declare protection of the refuge'), option('negotiate', 'Parley with the Tide Guard')];
  incoming(e, 'hearthline', greetings.hearthline, selaOptions(e));
}

function selaOptions(e) {
  return diplomacyOptions(e, 'hearthline', selaPrimaryOptions(e));
}

function selaPrimaryOptions(e) {
  if (e.story.act === 'collector' && e.story.collected === 2 && e.story.anonymousRequested &&
      !e.story.permissions.includes('east') && !e.story.isolated.includes('east')) {
    return [option('blind-attest', 'Transmit an anonymous emergency manifest key'), option('manifest', 'Request passenger manifest')];
  }
  if (e.story.act === 'escort') return [option('escort-clear', 'Signal escort readiness'), option('manifest', 'Request passenger manifest')];
  return [option('casualties', 'Request the air and casualty report'), option('manifest', 'Request passenger manifest'), option('mistnets', 'Ask about the mist nets')];
}

function vossOptions(e) {
  return diplomacyOptions(e, 'crown', vossPrimaryOptions(e));
}

function vossPrimaryOptions(e) {
  if (e.story.act === 'hearing' || e.story.act === 'finale') {
    return [option('show-records', 'Present the scanned return-flow records'), option('shared-water', 'Propose independently monitored flow'), option('withdraw-voss', 'Demand the marshal stand down'), option('offer-bargain', 'Ask the terms of safe passage')];
  }
  return [option('osari-claim', 'Ask why the tides are sacred'), option('desist', 'Demand restoration of the atmosphere'), option('offer-bargain', 'Ask terms of the blockade')];
}

function neraOptions(e) {
  const options = [option('nera-records', 'Request the return-flow records'), option('protect-nera', 'Offer safe harbor for testimony')];
  if (e.story.act === 'collector') {
    const id = collectors[e.story.collected].id;
    if (!e.story.permissions.includes(id) && !e.story.isolated.includes(id)) {
      if (e.story.collected < 2) options.push(option('authorize', 'Request the collector maintenance key'));
      else options.push(option('signed-key', 'Use Tal’s signed key and identify her to the Tide Guard'), option('anonymous-key', 'Arrange an anonymous manifest key with Warden Orr'));
    }
  }
  if (e.story.act === 'finale' && !e.getObject('crown')) options.push(option('broadcast', 'Relay the evidence directly to the nursery fleet'));
  return diplomacyOptions(e, 'lantern', options);
}

function onHail(e, id) {
  if (!(id in roleVoice)) return;
  const first = !contact(e, id);
  markContact(e, id);
  if (id === 'hearthline') tell(e, id, first ? greetings[id] : recordings.sela.standing, selaOptions(e));
  if (id === 'crown') tell(e, id, first ? greetings[id] : recordings.voss.channel, vossOptions(e));
  if (id === 'lantern') tell(e, id, first ? greetings[id] : recordings.nera.standby, neraOptions(e));
}

function onScan(e, id) {
  if (id === 'veyra') markEvidence(e, id, 'Atmospheric oxygen is being lifted into three active orbital collectors; this is an engineered depletion event.');
  if (id === 'hearthline') markEvidence(e, id, 'Hearthline carries 600 civilians and its auxiliary air recycler is at maximum output.');
  if (id === 'lantern') markEvidence(e, id, 'Archived maintenance pulses show an unbroken return-flow circuit until the new blockade order. Its transponder waveform matches the old civilian rescue band.');
  const collector = collectors.find(c => c.id === id);
  if (collector) {
    markEvidence(e, id, collector.finding);
    const object = e.getObject(id);
    if (e.story.tuned.includes(id)) object.description += ' The return circuit is flowing.';
    else if (e.story.isolated.includes(id)) object.description += ' The extractor is shut down; this return leg is unavailable.';
    else if (e.story.act === 'collector' && collectors[e.story.collected].id === id) {
      object.description += ' The exposed maintenance clamp is marked for a precision beam.';
      e.log(`Science report · ${collector.name} maintenance clamp identified for Weapons.`);
    }
  }
  if (id === 'crown') markEvidence(e, id, 'Crown broadcasts a nursery fleet alert and is using a military override on the collectors.');
}

function arrival(e) {
  once(e, 65, () => incoming(e, 'crown', greetings.crown, vossOptions(e)));
  once(e, 145, () => {
    e.log('Civilian ground report · emergency reserves can hold for one orbital tide. All three collectors will reach maximum draw in forty minutes.');
    incoming(e, 'hearthline', recordings.sela.storm, selaOptions(e));
  });
  if (storyTime(e) >= e.story.duration) {
    setAct(e, 'investigation', 360, 'II · The missing return', 'Collect independent data before the first collector service window opens.', {
      captain: 'Hear the Osari account, then give Science time to independently verify it.',
      helm: 'Visit each of the three collectors; navigate to Lantern of Silt and stop within 35 km for scanning.',
      weapons: 'Track the Crown and the collectors. Hold fire while identifying the actual threat.',
      engineering: 'Allocate sensor power for faster surveys; save energy by dropping warp between targets.',
      science: 'Scan all three collectors and Lantern. Each records a different part of the return circuit.',
      comms: 'Contact Navigator Tal privately. Ask for the records and offer safe harbor.',
    });
    const lantern = e.getObject('lantern');
    if (lantern) lantern.relation = 'ally';
    if (e.story.stance === 'protect') {
      const ferry = e.getObject('hearthline');
      if (ferry) ferry.shields = 75;
      e.log('Sela accepts the protection pledge and brings emergency transponder shielding online. The Tide Guard declares your presence an intervention.');
    } else if (e.story.stance === 'negotiate') {
      e.log('Voss has granted a longer initial service window under the captain’s parley flag. The Guard will delay its first intervention.');
    } else e.log('The refuge and Tide Guard await the results of an independent investigation.');
    incoming(e, 'lantern', greetings.lantern, neraOptions(e));
  }
}

function investigation(e) {
  once(e, 120, () => {
    e.log('Science window · the collector return regulators are active now. Each has a distinct record; inspect First Salt, High Reed and Last Rain.');
    incoming(e, 'lantern', recordings.nera.hatch, neraOptions(e));
  });
  once(e, 245, () => incoming(e, 'crown', recordings.voss.dry, vossOptions(e)));
  if (storyTime(e) >= e.story.duration) startCollector(e, 0);
}

function resolvedCollectorGuidance(e, c, result) {
  e.story.objective = result === 'tuned'
    ? `${c.name} is returning oxygen and nursery water. Prepare for the next tide window.`
    : `${c.name} is isolated. Its return circuit is unavailable; preserve the remaining circuits.`;
  e.state.choices = [];
  e.state.guidance = {
    captain: 'Review the result and prepare the next operation. The current tide window will advance on schedule.',
    helm: 'Reposition toward the next collector, or toward Hearthline after Last Rain.',
    weapons: 'Cease fire on this collector. Defend the ship from any remaining patrol.',
    engineering: 'Repair damaged systems and recover energy for the next operation.',
    science: e.getObject(c.id) ? 'Preserve the survey record and use spare time to scan any unsurveyed contact.' : 'This collector is lost; survey surviving contacts for independent evidence.',
    comms: 'Discuss the evidence and remaining service windows with Tal or Orr.',
  };
}

function isolationGuidance(e, c) {
  e.story.objective = `Isolate ${c.name} before the service window closes. This stops the siphon but sacrifices its return leg.`;
  Object.assign(e.state.guidance, {
    helm: `Return to ${c.name} and bring its hull into weapon range.`,
    weapons: 'Reduce the collector hull below 25%. Cease fire as soon as its shutdown is logged.',
    engineering: 'Balance weapons, engines and shields to disable the extractor; there is no tuning power requirement.',
    science: 'Scan this collector if its independent evidence has not been recovered.',
    comms: 'The maintenance key is no longer required for an isolation attempt.',
  });
}

function tuningUnavailable(e, c, reason) {
  e.story.tuningUnavailable = true;
  e.state.choices = [option('isolate', 'Disable the extractor by force')];
  isolationGuidance(e, c);
  e.state.guidance.captain = `${reason} Cooperative tuning cannot continue at this collector; authorize isolation or let the window expire.`;
}

function tuningGuidance(e, c) {
  const story = e.story;
  e.story.objective = `Reopen the return circuit at ${c.name} before its service window closes.`;
  Object.assign(e.state.guidance, {
    helm: story.collected === 1 && story.inverted
      ? 'Navigate to Tal’s grounding beacon. Hold within 12 km to continue tuning.'
      : `Navigate to ${c.name}; stay within 18 km and drop warp.`,
    weapons: story.clampCut.includes(c.id) ? 'The clamp is cut. Cease fire on the collector and defend the ship.'
      : 'After the fresh scan, fire one precision beam at the exposed clamp.',
    engineering: story.inverted
      ? 'Return gate polarity inverted. Keep Sensors at 105% or higher and Shields at 145%.'
      : 'Raise Sensors to 125% and Shields to 105%. Keep shields raised during tuning.',
    science: story.collected === 1 && story.inverted
      ? 'Scan Tal’s grounding beacon to divert the discharge.'
      : `Run a fresh scan of ${c.name} to identify the maintenance clamp.`,
    comms: story.collected === 2
      ? 'Hail Tal for her signed key or request an anonymous key and Orr’s uninterrupted 30-second attestation.'
      : 'Hail Tal and request the collector maintenance key.',
  });
}

function startCollector(e, index) {
  removePatrol(e);
  e.removeObject('grounding');
  const story = e.story;
  story.collected = index;
  story.mode = 'tune';
  story.calibration = 0;
  story.inverted = false;
  story.tuningUnavailable = false;
  story.anonymousRequested = false;
  story.attesting = false;
  story.attestProgress = 0;
  story.attestSession = null;
  const c = collectors[index];
  setAct(e, 'collector', 300, `III · ${c.name}`, 'Reopen the return circuit or isolate this collector before its service window closes.', {
    captain: 'Choose shared-flow tuning or forcible isolation. A working collector benefits both communities.',
    helm: `Navigate to ${c.name}; stay within 18 km to work the maintenance port.`,
    weapons: `After Science scans ${c.name}, fire a precision BEAM at its exposed clamp. Torpedoes risk destroying the return pipe.`,
    engineering: 'For tuning, raise Sensors to 125% and Shields to 105%. Keep the ship powered through the discharge pulses.',
    science: `Run a fresh scan of ${c.name} now the service port is exposed. Identify the maintenance clamp and report its range.`,
    comms: 'Hail Lantern of Silt. Request the maintenance key for this collector.',
  });
  const obj = e.getObject(c.id);
  if (story.tuned.includes(c.id) || story.isolated.includes(c.id)) {
    resolvedCollectorGuidance(e, c, story.tuned.includes(c.id) ? 'tuned' : 'isolated');
    return;
  }
  if (obj) {
    obj.relation = 'hostile';
    obj.scanned = false;
    obj.description = 'Maintenance port exposed for the service window. Scan again to obtain current clamp targeting data.';
  }
  e.state.choices = [option('tune', 'Reopen and tune the shared return'), option('isolate', 'Disable the extractor by force')];
  if (!e.getObject('lantern')) {
    tuningUnavailable(e, c, 'Tal’s cutter is lost and the maintenance key is unavailable.');
    return;
  }
  if (index === 1) {
    e.state.guidance.helm = 'Start within 18 km of High Reed. When its tide polarity inverts, navigate to Tal’s grounding beacon and hold there.';
    e.state.guidance.science = 'Scan High Reed to identify its clamp. At polarity inversion, scan the new grounding beacon before tuning can resume.';
    incoming(e, 'lantern', recordings.nera.load, neraOptions(e));
  } else if (index === 2) {
    e.state.guidance.comms = 'Last Rain’s guard lock requires a signed key. Expose Tal with her key, or request an anonymous key and arrange Warden Orr’s attestation. The anonymous path needs fresh Last Rain data and a 30-second uninterrupted channel.';
    incoming(e, 'lantern', recordings.nera.exposure, neraOptions(e));
  } else incoming(e, 'lantern', recordings.nera.window0, neraOptions(e));
}

function resultCollector(e, c, result) {
  const story = e.story;
  if (story.tuned.includes(c.id) || story.isolated.includes(c.id)) return;
  story[result].push(c.id);
  const obj = e.getObject(c.id);
  if (obj) {
    obj.relation = result === 'tuned' ? 'ally' : 'neutral';
    const status = result === 'tuned' ? 'Return circuit flowing to the Osari nursery fleet and Veyra.' : 'Extractor shut down. The tide is no longer siphoned through this collector.';
    obj.description = known(e, c.id) ? `${status} ${c.finding}` : status;
  }
  e.log(result === 'tuned' ? `${c.name} tuned. Oxygen returns to Veyra; Osari nursery reserves rise.` : `${c.name} isolated. Its oxygen loss stops; this leg of the ion-water circuit is unavailable.`);
  if (story.act === 'collector' && collectors[story.collected].id === c.id) resolvedCollectorGuidance(e, c, result);
}

function collector(e, dt) {
  const story = e.story;
  const c = collectors[story.collected];
  const obj = e.getObject(c.id);
  const player = e.state.player;
  const done = story.tuned.includes(c.id) || story.isolated.includes(c.id);
  if (!obj && !done) resultCollector(e, c, 'isolated');
  if (obj && !done && obj.hull <= 24) resultCollector(e, c, 'isolated');
  if (story.collected === 2 && story.attesting && !story.permissions.includes(c.id)) {
    const channel = e.state.hail;
    const connected = channel?.id === 'hearthline' && e.distance('hearthline') <= 100 && player.systems.sensors.power >= 105;
    if (!connected || story.attestSession !== channel.session) {
      story.attestProgress = 0;
      story.attestSession = connected ? channel.session : null;
    }
    if (connected) {
      story.attestProgress = Math.min(30, story.attestProgress + dt);
      if (story.attestProgress >= 30) {
        story.permissions.push(c.id);
        story.attesting = false;
        tell(e, 'hearthline', recordings.sela.attested, selaOptions(e), true);
        e.log('Anonymous key verified by a civilian witness. Tal’s record is still protected.');
      }
    }
  }
  const grounding = e.getObject('grounding');
  const positionReady = story.collected === 1 && story.inverted
    ? grounding?.scanned && e.distance('grounding') <= 12
    : e.distance(c.id) <= 18;
  const sensorPower = story.inverted ? 105 : 125;
  const shieldPower = story.inverted ? 145 : 105;
  const ready = obj && !done && story.mode === 'tune' && story.permissions.includes(c.id) && story.clampCut.includes(c.id)
    && obj.scanned && positionReady && !player.warp && player.systems.sensors.power >= sensorPower
    && player.systems.shields.power >= shieldPower && player.shieldsUp && player.energy >= 15;
  if (ready && storyTime(e) >= 45) {
    story.calibration = Math.min(100, story.calibration + dt * 100 / 110);
    if (!story.inverted && story.calibration >= 50) {
      story.inverted = true;
      e.state.guidance.engineering = 'Return gate polarity inverted. Lower Sensors to 105% or above and raise Shields to 145%. Keep both powered until tuning completes.';
      e.log('Science report · Tide polarity inverted. Sensors may return to 105%; Shields require 145% to stabilize the open return gate.');
      if (story.collected === 1) {
        e.addObject({ id: 'grounding', name: 'Tal’s grounding beacon', kind: 'beacon', model: 'collector', faction: 'Osari navigator', relation: 'ally', x: c.x + 27, y: c.y + 6, description: 'Discharge sink for High Reed’s surplus ion current.' });
        e.state.guidance.helm = 'Polarity inverted. Navigate to Tal’s grounding beacon. Hold within 12 km of the beacon to continue the return tuning.';
        e.state.guidance.science = 'Scan the new grounding beacon so the return current can be transferred outside the ship.';
        e.state.guidance.weapons = 'Defend the ship but preserve Tal’s grounding beacon. Your beam clamp operation is already complete.';
        incoming(e, 'lantern', recordings.nera.surplus, neraOptions(e));
      } else if (story.collected === 2) {
        incoming(e, 'crown', story.identityExposed ? recordings.voss.exile : recordings.voss.witness, vossOptions(e));
      }
    }
    if (story.calibration >= 100) resultCollector(e, c, 'tuned');
  }
  const droneArrival = story.collected === 0 && story.stance === 'negotiate' ? 120 : story.collected === 0 && story.stance === 'protect' ? 60 : 80;
  once(e, droneArrival, () => addPatrol(e, `patrol-${c.id}`, `Tide Guard relay drone · ${story.collected + 1}`, c.x + 16, c.y + 25));
  once(e, droneArrival + 64, () => removePatrol(e));
  for (const second of [55, 110, 165, 220, 275]) once(e, second, () => {
    if (!obj || e.distance(c.id) > 25) return;
    const protectedShip = player.shieldsUp && player.systems.shields.power >= 105;
    e.damage('player', protectedShip ? 2 : 10, 'environment', 'ion surge');
    e.log(protectedShip ? 'Ion crest dispersed across the raised shield grid.' : 'Ion crest struck the ship. Raise shields and reinforce power.');
  });
  once(e, 190, () => {
    if (story.tuned.includes(c.id)) incoming(e, 'lantern', recordings.nera.oxygen, neraOptions(e));
    else if (!story.isolated.includes(c.id) && !(story.collected === 2 && story.attesting)) incoming(e, 'lantern', recordings.nera.closing, neraOptions(e));
  });
  // Give the crew the remainder of each tide window for repair, diplomacy and moving to the next orbit.
  if (storyTime(e) >= story.duration) {
    if (!story.tuned.includes(c.id) && !story.isolated.includes(c.id)) e.log(`${c.name} sealed its maintenance port again; the blockade continues at this node.`);
    if (story.collected < collectors.length - 1) startCollector(e, story.collected + 1);
    else startEscort(e, 0);
  }
}

function lostFerryGuidance(e) {
  e.story.objective = 'Hearthline was lost. Preserve the remaining evidence and prepare the final settlement.';
  e.state.guidance = {
    captain: 'Account for the completed transfers and preserve the remaining city rescue prospects.',
    helm: 'Reposition toward the Crown or Lantern for the final hearing.',
    weapons: 'Defend Epsilon and preserve the surviving witnesses.',
    engineering: 'Repair systems and recover energy before the final tide.',
    science: 'Complete any missing regulator evidence.',
    comms: 'Coordinate with surviving contacts. The ferry transfer cannot continue.',
  };
}

function startEscort(e, index) {
  removePatrol(e);
  const story = e.story;
  story.leg = index;
  story.escortReady = false;
  story.escortProgress = 0;
  story.reefShifted = false;
  const route = routes[index];
  e.removeObject('corridor');
  e.addObject({ id: 'corridor', name: `Corridor beacon · ${route.name}`, kind: 'beacon', model: 'collector', faction: 'Cloud Haven Refuge',
    relation: 'ally', x: route.x, y: route.y, description: 'Planned safe-water rendezvous for the civilian ferry.' });
  setAct(e, 'escort', 240, `IV · ${route.name}`, 'Escort Hearthline along the temporary safe-water corridor and keep the evacuation moving.', {
    captain: 'The ferry carries six hundred passengers. Coordinate the escort; stay until their signal is secure.',
    helm: 'Help Science survey the corridor beacon first, then navigate to Hearthline and follow her within 26 km. Reacquire navigation as she moves.',
    weapons: 'Keep shields raised. Intercept uncrewed blockade drones if they threaten the ferry.',
    engineering: `Raise ${route.requirement} to ${route.power}% for this corridor segment. Manage remaining power and repair damage.`,
    science: 'Scan the corridor beacon before the ferry moves. If it is out of range, ask Comms for a probe.',
    comms: 'Hail Warden Orr and signal escort readiness. Use Relay to place a probe if Science requests one.',
  });
  if (!e.getObject('hearthline')) {
    lostFerryGuidance(e);
    return;
  }
  if (story.diplomacy.decoyCalibrated && !story.diplomacy.decoyChoice && index < 2) {
    e.state.guidance.comms += ' Orr can also authorize the optional rescue-signal decoy before the Ion shoal hunter launches.';
  }
  if (index === 1) {
    const decoy = story.diplomacy.decoyChoice === 'deploy';
    e.state.guidance.weapons = decoy ? 'The rescue-signal decoy will draw the hunter to Epsilon. Shield the ship and keep the drone away from the ferry.'
      : 'A hardliner drone will target the civilian ferry in the Ion shoal. Intercept the drone while maintaining raised shields.';
    e.state.guidance.helm = 'Survey the corridor beacon first, then follow Hearthline within 26 km. Help Weapons intercept the drone.';
    incoming(e, 'hearthline', recordings.sela.picket, selaOptions(e));
  } else if (index === 2) {
    e.state.guidance.science = 'Scan the corridor beacon directly or with a probe, then scan it again after the storm changes the safe path.';
    incoming(e, 'hearthline', recordings.sela.corridor, selaOptions(e));
  } else incoming(e, 'hearthline', recordings.sela.shadow0, selaOptions(e));
}

function escort(e, dt) {
  const story = e.story;
  const route = routes[story.leg];
  const ferry = e.getObject('hearthline');
  const beacon = e.getObject('corridor');
  const player = e.state.player;
  const ready = ferry && beacon?.scanned && story.escortReady && e.distance('hearthline') <= 26
    && player.shieldsUp && player.energy > 10 && player.systems[route.requirement].power >= route.power;
  if (ready && !story.escaped.includes(story.leg)) {
    const dx = route.x - ferry.x;
    const dy = route.y - ferry.y;
    const remaining = Math.hypot(dx, dy);
    if (remaining > 0.2) {
      const step = Math.min(remaining, 0.56 * dt);
      ferry.x += dx / remaining * step;
      ferry.y += dy / remaining * step;
      ferry.heading = ((Math.atan2(dx, dy) * 180 / Math.PI) + 360) % 360;
    }
    story.escortProgress = Math.min(100, story.escortProgress + dt * 100 / 100);
    if (story.escortProgress >= 100 && remaining <= 1 && (story.leg !== 2 || story.reefShifted)) {
      story.escaped.push(story.leg);
      e.log(`Hearthline reached ${route.name}. Emergency air and passengers transferred safely.`);
    }
  }
  once(e, 70, () => {
    if (!ferry) return;
    if (story.leg === 1) {
      const decoy = story.diplomacy.decoyChoice === 'deploy';
      addPatrol(e, `escort-${story.leg}`, 'Hardliner ferry hunter', ferry.x + 16, ferry.y + 12, decoy ? 'player' : 'hearthline');
      if (decoy) {
        story.diplomacy.hunterDiverted = true;
        e.log('The copied rescue signature draws the hardliner hunter toward Epsilon. Hearthline is no longer its target.');
      }
    }
    else if (story.tuned.length < 3) addPatrol(e, `escort-${story.leg}`, `Blockade picket · ${story.leg + 1}`, ferry.x + 22, ferry.y + 18);
    else e.log('The returning water circuit is disrupting the blockade drones. This corridor is clear.');
  });
  once(e, 140, () => {
    if (story.leg !== 2 || !beacon || !e.getObject('hearthline')) return;
    story.reefShifted = true;
    beacon.scanned = false;
    beacon.description = 'Storm shear has shifted. A fresh scan is required to validate the open-water exit.';
    e.state.guidance.science = 'The storm front has shifted. Scan the corridor beacon again to reopen the route.';
    incoming(e, 'hearthline', recordings.sela.front, selaOptions(e));
  });
  once(e, 132, () => removePatrol(e));
  for (const second of [60, 125, 190]) once(e, second, () => {
    if (!ferry || story.escaped.includes(story.leg)) return;
    if (e.distance('hearthline') > 26 || !player.shieldsUp) {
      e.damage('hearthline', 10, 'environment', 'ion surge');
      e.log('Ion surge struck the civilian ferry while she was outside your shield shadow.');
    } else e.log('Hearthline confirms shelter in the escort shield shadow.');
  });
  if (storyTime(e) >= story.duration) {
    if (!story.escaped.includes(story.leg)) e.log(`${route.name} transit incomplete. The ferry must attempt the next tide shadow with fewer reserves.`);
    if (story.leg < routes.length - 1) startEscort(e, story.leg + 1);
    else startHearing(e);
  }
}

function startHearing(e) {
  removePatrol(e);
  e.removeObject('corridor');
  setAct(e, 'hearing', 180, 'V · The debt of breath', 'Choose what to do with the evidence and the surviving tide circuit.', {
    captain: 'Decide between public testimony, protected testimony, enforced shutdown, or the marshal’s evacuation bargain.',
    helm: 'Approach Crown of Cinders or Lantern of Silt and maintain a defensive stand-off.',
    weapons: 'Hold fire for negotiation, or be ready to disable the Crown if the captain chooses enforcement.',
    engineering: 'Restore ship systems and energy before the final tide crest.',
    science: 'Public testimony needs at least two regulator records and Tal’s consent. Protected testimony needs all three records and two working return circuits.',
    comms: 'Present the records to Voss, propose monitored flow, and ask Tal about the cost of testimony.',
  });
  e.state.choices = [option('public', 'Publish signed evidence to the entire Osari fleet'), option('protected', 'Offer verified telemetry and protected testimony'), option('force', 'Enforce the blockade shutdown'), option('bargain', 'Accept evacuation and cede the tide')];
  incoming(e, 'crown', known(e, 'east') ? diplomacyLines.voss.hearing : recordings.voss.currents, vossOptions(e));
  if (known(e, 'east')) e.log('Science confirms Voss designed the return circuit. His mark is on the Last Rain plate.');
  else if (e.getObject('east')) e.log('The Last Rain regulator still holds an unread design record. A survey could establish who built the joint.');
  hearingChoices(e);
}

function hearingChoices(e) {
  const crown = e.getObject('crown'), cutter = e.getObject('lantern'), ferry = e.getObject('hearthline');
  e.state.choices = e.state.choices.filter(({ id }) => {
    if (id === 'bargain') return crown && ferry;
    if (id === 'public') return (crown || cutter) && (cutter || e.story.neraTrust);
    return id === 'force' || crown || cutter;
  });
  if (!e.state.choices.some(c => c.id === e.story.finalChoice)) e.story.finalChoice = null;
  if (!crown || !cutter || !ferry) {
    e.state.guidance.captain = 'Review the surviving witnesses. Only settlements the crew can still attempt are listed.';
    e.state.guidance.helm = crown ? 'Maintain a defensive stand-off near Crown of Cinders.' :
      cutter ? 'Return to Lantern of Silt to prepare a direct transmission.' : 'Locate any active extractors and prepare to disable them.';
    e.state.guidance.comms = crown ? 'Present the available evidence to Voss.' :
      cutter ? 'Only Tal can still relay evidence directly to the fleet.' : 'Both Osari transmitters are lost. No settlement can be relayed.';
  }
}

function hearing(e) {
  once(e, 70, () => incoming(e, 'lantern', witnessLine(e) ?? recordings.nera.signature, neraOptions(e)));
  once(e, 135, () => incoming(e, 'hearthline', e.story.diplomacy.selaTin || e.story.diplomacy.hunterDiverted ? passengerLine(e) : recordings.sela.arrangement, selaOptions(e)));
  if (storyTime(e) >= e.story.duration) startFinale(e);
}

function startFinale(e) {
  const story = e.story;
  if (!story.finalChoice) {
    // Silence never authorizes a settlement or the use of force.
    story.finalChoice = 'abstain';
    setAct(e, 'finale', 300, 'VI · The borrowed dawn', 'The hearing closed without a mandate. Hold the line until the tide crests.', {
      captain: 'No settlement was authorized. Protect surviving contacts and preserve what you restored.',
      helm: 'Remain clear of active extractors. Stay within rescue range of surviving allies.',
      weapons: 'Keep shields ready for the final tide. Protect the surviving ships.',
      engineering: 'Maintain Shields at 105% or higher and repair damaged systems.',
      science: 'Recover any remaining regulator records before the tide closes.',
      comms: 'Check in with the survivors. The hearing is closed.',
    });
    e.log('The hearing closed without a captain’s decision. Existing repairs and rescues still count.');
    return;
  }
  story.finalHold = 0;
  story.authorized = false;
  const choice = story.finalChoice;
  const finalObjective = {
    public: 'Sustain a public transmission of the collector evidence until the Osari nursery fleet can verify it.',
    protected: 'Hold position near Lantern to relay independently verified return water readings without identifying the witness.',
    force: 'Disable Crown of Cinders and every remaining extractor. Preserve the surviving ferry.',
    bargain: 'Shelter the ferry and receive temporary safe passage. Veyra will be relinquished to the Tide Guard.',
  }[choice];
  setAct(e, 'finale', 300, 'VI · The borrowed dawn', finalObjective, {
    captain: 'The final tide crest approaches. Follow through on the decision and coordinate station priorities.',
    helm: choice === 'force' ? 'Bring the Crown and remaining collectors into beam range.' : choice === 'bargain' ? 'Stay within 25 km of Hearthline; drop warp.' : 'Navigate to Lantern of Silt (or Veyra if Lantern is lost). Hold within 25 km and drop warp.',
    weapons: choice === 'force' ? 'Disable the Crown below 25% hull, then cease fire if it stands down. Disable unresolved collectors.' : 'Keep shields raised during the tide crest; repel drones without attacking your own witnesses.',
    engineering: choice === 'force' ? 'Balance weapons, engines and shields for the final engagement.' : 'Increase Sensors to 125% and Shields to 105% for the broadcast or emergency relay.',
    science: 'Observe the evidence in the mission report. If data is missing, scan the surviving collectors now.',
    comms: {
      force: 'The Crown must surrender or be defeated. A hail is optional.',
      public: 'Hail Voss and present the scanned records with Tal’s consent. If the Crown is lost, ask Tal to broadcast them directly.',
      protected: 'Hail Voss and propose independently monitored flow after all three scans and two tuned collectors. If the Crown is lost, ask Tal to relay the evidence directly.',
      bargain: 'Hail Voss and request safe passage, then shelter Hearthline.',
    }[choice],
  });
  if (choice === 'force') {
    const crown = e.getObject('crown');
    if (crown) {
      crown.relation = 'hostile';
      crown.aggression = 70;
      e.setOrder('crown', 'attack', 'player');
    }
    for (const c of collectors) if (!story.tuned.includes(c.id) && !story.isolated.includes(c.id)) {
      const obj = e.getObject(c.id);
      if (obj) obj.relation = 'hostile';
    }
  }
  incoming(e, 'crown', choice === 'force' ? recordings.voss.force : recordings.voss.listen, vossOptions(e));
  relayStatus(e);
}

function relayStatus(e) {
  const s = e.story;
  if (s.finalChoice === 'force' || s.finalChoice === 'abstain' || s.finalHold >= 100) return;
  const crown = e.getObject('crown'), cutter = e.getObject('lantern');
  const lost = s.finalChoice === 'bargain' ? (!e.getObject('hearthline') || (!crown && !s.authorized)) :
    (!s.authorized && ((!crown && !cutter) || (s.finalChoice === 'public' && !cutter && !s.neraTrust)));
  if (lost) {
    s.relayLost = true;
    s.objective = 'The chosen settlement can no longer be completed. Defend the surviving ships through the final crest.';
    e.state.guidance.comms = 'The required witness or transmitter is lost. Account for the survivors.';
    e.state.guidance.helm = 'Maintain a defensive position near surviving allies.';
    e.log('Emergency channel unavailable. Existing repairs and transfers will determine the outcome.');
  } else if (!cutter && s.finalChoice !== 'bargain') {
    s.objective = 'Hold within 25 km of Veyra to relay the verified evidence. Lantern is lost.';
    e.state.guidance.helm = 'Navigate to Veyra. Hold within 25 km and drop warp.';
  } else if (!crown && !s.authorized) e.state.guidance.comms = 'Hail Lantern of Silt and ask Tal to relay the evidence to the fleet.';
}

function finale(e, dt) {
  const story = e.story;
  const player = e.state.player;
  const choice = story.finalChoice;
  const anchor = choice === 'bargain' ? 'hearthline' : e.getObject('lantern') ? 'lantern' : 'veyra';
  const crown = e.getObject('crown');
  if (choice === 'force') {
    if (crown && crown.hull <= 24 && !story.authorized) {
      story.authorized = true;
      crown.relation = 'neutral';
      crown.aggression = 0;
      e.setOrder('crown', 'hold');
      incoming(e, 'crown', recordings.voss.surrender, []);
    }
    for (const c of collectors) {
      const obj = e.getObject(c.id);
      if (obj && obj.hull <= 24) resultCollector(e, c, 'isolated');
    }
  }
  if (choice !== 'force' && story.authorized && e.getObject(anchor) && e.distance(anchor) <= 25
      && !player.warp && player.systems.sensors.power >= 125 && player.systems.shields.power >= 105 && player.shieldsUp && player.energy >= 15) {
    story.finalHold = Math.min(100, story.finalHold + dt * 100 / 125);
  }
  once(e, 48, () => {
    if (['public', 'protected'].includes(choice) && story.tuned.length < 3) {
      const p = e.getObject(anchor);
      if (p) addPatrol(e, 'last-patrol', 'Hardliner relay drone', p.x + 18, p.y + 20);
    }
  });
  once(e, 112, () => removePatrol(e));
  for (const second of [60, 120, 180, 240]) once(e, second, () => {
    const safe = player.shieldsUp && player.systems.shields.power >= 105;
    e.damage('player', safe ? 2 : 9, 'environment', 'tide crest');
    if (!safe) e.log('Final tide crest penetrates weak shields. Engineering must reinforce them.');
  });
  once(e, 200, () => e.log('The final crest will close the emergency channel in one minute, forty seconds.'));
  if (storyTime(e) >= story.duration) conclude(e);
}

function conclude(e) {
  removePatrol(e);
  const s = e.story;
  const evidence = collectors.filter(c => known(e, c.id)).length;
  const repaired = s.tuned.length;
  const stopped = s.tuned.length + s.isolated.length;
  const ferry = Boolean(e.getObject('hearthline'));
  const escorted = s.escaped.length;
  const choice = s.finalChoice;
  const rescue = escorted * 200;
  const report = ` ${repaired}/3 return circuits restored. ${stopped}/3 siphons stopped. ${rescue}/600 ferry passengers transferred in safety.${ferry ? '' : ' Hearthline was lost. The remaining emergency capsules are still calling for rescue.'}${s.diplomacy.hunterDiverted ? ' The crew spent a Science probe to draw the hunter away from the civilian ferry.' : ''}`;
  if (choice === 'public' && s.finalHold >= 100 && evidence >= 2 && s.publicProof && s.neraTrust && repaired >= 1 && stopped >= 2) {
    const command = s.crownLost ? 'The Osari fleet verifies the signed orders and repudiates Voss’s blockade after his command ship was lost.' : 'The Osari fleet verifies the signed orders and removes Voss from command.';
    const witness = e.getObject('lantern') ? 'Nera cannot return to her clan; she accepts a berth with the refuge.' : 'Tal’s testimony survives in the records, but her cutter was lost.';
    e.setOutcome({ title: 'A dawn belonging to both', success: true, text: `${command} ${witness} Independent monitors now share the tide.${report}` });
  } else if (choice === 'protected' && s.finalHold >= 100 && evidence === 3 && s.protectedProof && repaired >= 2 && stopped >= 2) {
    const command = s.crownLost ? 'The nursery captains accept the verified flow and lift the blockade.' : 'Voss stands down on the strength of the independently verified flow.';
    const witness = s.identityExposed
      ? (e.getObject('lantern') ? 'Tal’s earlier signed key exposed her identity; the refuge grants her sanctuary.' : 'Tal’s earlier signed key exposed her identity, and her cutter was lost.')
      : 'Tal’s name stays sealed.';
    const refuge = ferry ? 'Warden Orr' : 'Veyra’s surviving representatives';
    e.setOutcome({ title: 'A tide held in trust', success: true, text: `Two working circuits corroborate the measurements. ${command} The nursery captains and ${refuge} agree on shared stewardship. ${witness}${report}` });
  } else if (choice === 'force' && stopped === 3 && (s.authorized || s.crownLost)) {
    e.setOutcome({ title: 'The blockade is broken', success: true, text: `Veyra has its air. ${s.crownLost ? 'Voss’s ship was lost in the engagement.' : 'Voss has surrendered the collector orders.'} The Osari nursery fleet will need outside assistance wherever the shared circuit was destroyed.${report}` });
  } else if (choice === 'bargain' && s.authorized && s.finalHold >= 100 && ferry) {
    e.setOutcome({ title: 'The price of passage', success: false, text: `Voss grants sanctuary aboard the refugee fleet, but the city below must abandon Veyra. The crew buys time for an evacuation and leaves the sacred tide in the marshal’s hands.${report}` });
  } else if (stopped >= 2) {
    e.setOutcome({ title: 'An unfinished tide', success: true, text: `The siphon weakens enough to reopen the city's shelters. No durable agreement survives today's crest. External relief will be needed before the remaining collector or nursery reserves fail.${report}` });
  } else {
    e.setOutcome({ title: 'The tide closes', success: false, text: `The blockade remains too strong. Veyra seals the last occupied shelters while relief ships turn toward the system. The unfinished rescue will cost the refuge dearly.${report}` });
  }
}

function onDamage(e, id, damage, fromId, weapon) {
  if (fromId !== 'player') return;
  const obj = e.getObject(id);
  if (!obj) return;
  const c = collectors.find(item => item.id === id);
  if (c && e.story.act === 'collector' && c.id === collectors[e.story.collected].id
      && obj.scanned && weapon === 'beam' && obj.hull > 24 && !e.story.clampCut.includes(id)) {
    e.story.clampCut.push(id);
    e.log(`Weapons report · ${c.name} maintenance clamp cut. Return gate remains intact. Cease fire for tuning.`);
  }
  if (c && obj.hull <= 24) {
    e.story.tuned = e.story.tuned.filter(key => key !== id);
    resultCollector(e, c, 'isolated');
  }
  if (id === 'crown' && e.story.act !== 'finale' && !e.story.warned) {
    e.story.warned = true;
    incoming(e, 'crown', recordings.voss.judgment, vossOptions(e));
  }
}

function onDestroy(e, id) {
  if (Object.hasOwn(roleVoice, id)) {
    if (e.story.act === 'hearing') hearingChoices(e);
    if (e.story.act === 'finale' && !e.story.relayLost) relayStatus(e);
  }
  if (collectors.some(c => c.id === id)) {
    if (!e.story.destroyed.includes(id)) e.story.destroyed.push(id);
    e.story.tuned = e.story.tuned.filter(key => key !== id);
    resultCollector(e, collectors.find(c => c.id === id), 'isolated');
  }
  if (id === 'crown') { e.story.crownLost = true; e.log('The Osari command ship is lost. The nursery fleet will have no marshal to accept the agreement.'); }
  if (id === 'grounding' && e.story.act === 'collector' && e.story.collected === 1 && !e.story.tuned.includes('north') && !e.story.isolated.includes('north')) {
    tuningUnavailable(e, collectors[1], 'The grounding beacon was destroyed.');
    e.log('High Reed cannot be tuned without Tal’s grounding beacon. The remaining option is extractor isolation.');
  }
  if (id === 'hearthline') {
    e.log('Hearthline is lost. Emergency capsules are broadcasting; the planned ferry transfer is no longer possible.');
    if (e.story.act === 'escort') lostFerryGuidance(e);
    if (e.story.act === 'collector' && e.story.collected === 2 && !e.story.permissions.includes('east') && !e.story.isolated.includes('east')) {
      e.story.attesting = false;
      e.story.attestProgress = 0;
      if (e.getObject('lantern')) e.state.guidance.comms = 'Orr’s witness channel is lost. A signed key from Tal is the only remaining tuning option; isolation is also possible.';
      else tuningUnavailable(e, collectors[2], 'Both maintenance witnesses are lost.');
    }
  }
  if (id === 'lantern') {
    e.log('Lantern of Silt is lost. The independent readings are all that remain of Tal’s testimony.');
    if (e.story.act === 'collector') {
      const c = collectors[e.story.collected];
      if (!e.story.permissions.includes(c.id) && !e.story.isolated.includes(c.id)) {
        if (c.id === 'east' && e.story.anonymousRequested && e.getObject('hearthline')) {
          e.state.guidance.comms = 'Tal’s cutter is lost, but Orr can still attest the requested anonymous key if the scans are complete.';
        } else tuningUnavailable(e, c, 'Tal’s cutter was lost before the maintenance key was secured.');
      }
    }
  }
}

function onAction(e, role, action) {
  const story = e.story;
  if (role === 'captain' && action.type === 'choose') {
    if (story.act === 'arrival') story.stance = action.id;
    if (story.act === 'collector') {
      story.mode = action.id;
      e.log(action.id === 'isolate' ? 'Captain authorizes extractor isolation. Reduce collector hull below 25%; avoid further fire after shutdown.' : 'Captain authorizes cooperative tuning. Cut the clamp; preserve the return circuit.');
      const collector = collectors[story.collected];
      if (story.mode === 'isolate') isolationGuidance(e, collector);
      else tuningGuidance(e, collector);
    }
    if (story.act === 'hearing') story.finalChoice = action.id;
    return;
  }
  if (role !== 'comms' || action.type !== 'reply') return;
  const id = e.state.hail?.id;
  if (!(id in roleVoice)) {
    const object = e.getObject(id);
    if (object) e.addLine(id, object.npc?.name ?? object.name, action.id === 'identity' ? object.description : `Hull integrity ${Math.round(object.hull)}%.`);
    return;
  }
  markContact(e, id);
  const mainOptions = { hearthline: selaOptions, lantern: neraOptions, crown: vossOptions }[id];
  const diplomatic = diplomacyReply(e, id, action.id, () => mainOptions(e));
  if (diplomatic) {
    tell(e, id, diplomatic.text, diplomatic.options);
    return;
  }
  if (id === 'hearthline') {
    let response;
    if (action.id === 'casualties') response = recordings.sela.casualties;
    if (action.id === 'blind-attest' && story.act === 'collector' && story.collected === 2 && story.anonymousRequested) {
      if (collectors.every(c => known(e, c.id)) && e.getObject('east')?.scanned) {
        story.attesting = true;
        story.attestProgress = 0;
        story.attestSession = e.state.hail.session;
        response = recordings.sela.attest;
      } else response = recordings.sela.missing;
    }
    if (action.id === 'manifest') response = recordings.sela.manifest;
    if (action.id === 'mistnets') response = recordings.sela.mistnets;
    if (action.id === 'escort-clear') { story.escortReady = true; response = recordings.sela.escort; }
    if (response) tell(e, id, response, selaOptions(e));
  }
  if (id === 'lantern') {
    let response;
    if (action.id === 'nera-records') response = recordings.nera.records;
    if (action.id === 'protect-nera') {
      story.neraTrust = true;
      response = recordings.nera.trust;
    }
    if (action.id === 'signed-key' && story.act === 'collector' && story.collected === 2) {
      if (!story.permissions.includes('east')) story.permissions.push('east');
      story.identityExposed = true;
      story.neraTrust = true;
      story.attesting = false;
      response = recordings.nera.publicKey;
      e.log('Tal’s signed key has unsealed Last Rain and identified her to the Tide Guard. Her testimony can no longer be anonymous.');
    }
    if (action.id === 'anonymous-key' && story.act === 'collector' && story.collected === 2) {
      story.anonymousRequested = true;
      response = recordings.nera.blind;
    }
    if (action.id === 'authorize' && story.act === 'collector') {
      const c = collectors[story.collected];
      if (!story.permissions.includes(c.id)) story.permissions.push(c.id);
      response = recordings.nera[`maintenance${story.collected}`];
    }
    if (action.id === 'broadcast' && story.act === 'finale' && !e.getObject('crown')) {
      story.publicProof = collectors.filter(c => known(e, c.id)).length >= 2 && story.neraTrust;
      story.protectedProof = collectors.every(c => known(e, c.id)) && story.tuned.length >= 2;
      story.authorized = (story.finalChoice === 'public' && story.publicProof) || (story.finalChoice === 'protected' && story.protectedProof);
      response = story.authorized ? recordings.nera.relay
        : story.finalChoice === 'public' ? recordings.nera.scans
        : story.finalChoice === 'protected' ? recordings.nera.incomplete
        : recordings.nera.different;
    }
    if (response) tell(e, id, response, neraOptions(e));
  }
  if (id === 'crown') {
    let response;
    if (action.id === 'osari-claim') response = recordings.voss.claim;
    if (action.id === 'desist') response = recordings.voss.pledge;
    if (action.id === 'offer-bargain') {
      response = recordings.voss.bargain;
      if (story.act === 'finale' && story.finalChoice === 'bargain') story.authorized = true;
    }
    if (action.id === 'show-records') {
      const records = collectors.filter(c => known(e, c.id)).length;
      story.publicProof = records >= 2 && story.neraTrust;
      response = story.publicProof ? recordings.voss.authentic
        : records < 2 ? recordings.voss.partial
        : e.getObject('lantern') ? recordings.voss.consent
        : recordings.voss.lost;
      if (story.act === 'finale' && story.finalChoice === 'public' && story.publicProof) story.authorized = true;
    }
    if (action.id === 'shared-water') {
      story.protectedProof = collectors.every(c => known(e, c.id)) && story.tuned.length >= 2;
      response = story.protectedProof ? recordings.voss.stewardship : recordings.voss.proof;
      if (story.act === 'finale' && story.finalChoice === 'protected' && story.protectedProof) story.authorized = true;
    }
    if (action.id === 'withdraw-voss') response = recordings.voss.stand;
    if (response) tell(e, id, response, vossOptions(e));
  }
}

function updateStatus(e) {
  const s = e.story;
  const remaining = Math.max(0, Math.ceil(s.duration - storyTime(e)));
  let detail = `Tide window ${clock(remaining)} · ${s.tuned.length} tuned / ${s.isolated.length} isolated`;
  if (s.act === 'collector') {
    const id = collectors[s.collected].id;
    if (s.tuned.includes(id)) detail += ' · Return restored';
    else if (s.isolated.includes(id)) detail += ' · Extractor isolated';
    else if (s.mode === 'isolate' || s.tuningUnavailable) detail += ` · Collector hull ${Math.ceil(e.getObject(id)?.hull ?? 0)}% (below 25% stops siphon)`;
    else detail += ` · ${e.getObject(id)?.scanned ? 'Scan ✓' : 'Scan —'} · ${s.permissions.includes(id) ? 'Key ✓' : 'Key —'} · ${s.clampCut.includes(id) ? 'Clamp ✓' : 'Clamp —'} · Tuning ${Math.floor(s.calibration)}%${s.inverted && s.calibration < 100 ? ' (Shields 145%)' : ''}`;
  }
  if (s.act === 'collector' && s.mode === 'tune' && !s.tuningUnavailable && !s.isolated.includes('east') && s.collected === 2 && s.anonymousRequested && !s.permissions.includes('east')) detail += ` · Blind key ${Math.floor(s.attestProgress)}/30s`;
  if (s.act === 'collector' && s.mode === 'tune' && !s.tuningUnavailable && !s.isolated.includes('north') && s.collected === 1 && s.inverted && s.calibration < 100) detail += ` · Grounding beacon ${!e.getObject('grounding') ? 'lost' : e.getObject('grounding').scanned ? 'scanned' : 'unscanned'}`;
  if (s.act === 'escort') {
    detail += e.getObject('hearthline') ? ` · Escort ${Math.floor(s.escortProgress)}% · ${Math.round(e.distance('hearthline', 'corridor'))} km to corridor` : ' · Hearthline lost';
    detail += ` · ${s.escaped.length * 200} transferred`;
    if (e.getObject('hearthline') && s.leg === 2 && !e.getObject('corridor')?.scanned) detail += ' · Scan corridor';
  }
  if (s.act === 'hearing' || (s.act === 'finale' && ['public','protected'].includes(s.finalChoice))) {
    detail += ` · ${collectors.filter(c => known(e,c.id)).length}/3 regulator records · Tal’s consent ${s.neraTrust ? '✓' : '—'}`;
  }
  if (s.act === 'finale' && !['force', 'abstain'].includes(s.finalChoice) && !s.relayLost) detail += ` · ${s.authorized ? 'Relay authorized' : 'Awaiting comms authorization'} · Relay ${Math.floor(s.finalHold)}%`;
  e.state.objective = `${s.objective} ${detail}.`;
}

function tick(e, dt) {
  if (e.state.outcome) return;
  const handlers = { arrival, investigation, collector, escort, hearing, finale };
  handlers[e.story.act](e, dt);
  if (!e.state.outcome) updateStatus(e);
}

export default {
  id: 'dawn', title: 'The Borrowed Dawn', description: 'Veyra is running out of air. An alien commander demands its sacred tides, and an unlikely witness knows how both peoples might survive.', duration: '45–50 min',
  ai: {
    text: true, gm: true, ships: true, decisions: true, voice: true, duplex: true, assist: false,
    anchored: ['hearthline', 'lantern'],
    scriptedOrders: ['hearthline', 'lantern', 'crown'],
    reinforcements: { acts: ['collector', 'escort', 'finale'], count: 1, damage: 3, aggression: 60, seconds: 65 },
    requiredHail(e, id) {
      const { act } = e.story;
      return (act === 'collector' && ['lantern', 'hearthline'].includes(id)) ||
        (act === 'escort' && id === 'hearthline') ||
        (['hearing', 'finale'].includes(act) && Object.hasOwn(roleVoice, id));
    },
    brief(e, id) {
      const stage = {
        arrival: 'The blockade is at a standstill. Make the immediate human or nursery cost concrete. No ultimatum has expired.',
        investigation: 'Independent surveys are underway. Speak from your own duty and the records already raised in this conversation.',
        collector: 'A maintenance window is open. Keep exchanges brief. Acknowledge only operations the ship has actually completed.',
        escort: 'The ferry is crossing a dangerous corridor. Give clear reports and leave time for the crew to coordinate.',
        hearing: 'The emergency hearing is in progress. Explain the cost to your own people, then listen. The captain decides.',
        finale: 'The last tide has arrived. React to the crew’s chosen course. Do not announce a settlement before the fleet verifies it.',
      }[e.story.act];
      return stage + (Object.hasOwn(roleVoice, id) ? ' Your route and standing orders belong to this scene. Resolve offers through the current dialogue options.' : '');
    },
    protected: ['hearthline', 'lantern', 'west', 'north', 'east', 'crown'],
    acts: {
      arrival: 'Open with an intimate emergency, then widen to a territorial dispute. Sela speaks for endangered people rather than statistics alone; Voss presents an apparently reasonable ultimatum. Let the crew choose how to enter. Probe or bargain without opening war automatically. An early hostile decision should have a plausible diplomatic cost.',
      investigation: 'Let physical evidence gradually change the moral problem. Each collector holds a different fact. Tal is a witness with a stake, not a narrator who solves the mystery for the crew. Keep Voss’s claim intelligible; his fear of nursery famine is sincere. Questions and scans earn revelations. A missed survey is a meaningful loss of certainty.',
      collector: 'The solution is now technically possible and politically dangerous. First Salt teaches careful clamp surgery and shared loads. High Reed introduces the grounding beacon and a new navigation/science handoff. Last Rain confronts Comms with a signed key that exposes Tal or an anonymous attestation that takes time and independent data. Refer to the current node and progress before adapting encounters; preserve missed windows and real damage. Allow quiet crew coordination during the maintenance operation and use reactions from Sela/Tal/Voss to make success or failure visible. If the crew chooses disablement, honor that tactic and the lost nursery-water capacity.',
      escort: 'Pay off the earlier engineering decisions in human terms. Low cloud stresses the shield shadow. The Ion shoal puts a hardliner drone against the civilian ferry and rewards interception. Open water introduces a shifted corridor scan. The ship is carrying real people; congratulate individual actions through NPC reaction when appropriate. Never manufacture civilian destruction. Allow failed transfers to stand and maintain prior recorded transfers.',
      hearing: 'Slow the pace for the moral climax. Voss admits the shared-circuit design while defending the lock as a means of survival. Tal offers her testimony and articulates the personal risk. Sela wants durable stewardship. Give each plan a coherent benefit and price. Do not preach the correct choice, steer the captain, manufacture evidence or erase earlier failures.',
      finale: 'Pay off the choice actually made: public signed evidence, protected telemetry, enforced shutdown, or the evacuation bargain. The tide crest is the clock; actors can respond to sustained verification, combat and escort. The final decision belongs to the players and can fail. Reflect real scans, return circuits, transfers and signatures. Do not guarantee success or override the scripted verdict. Allow a short, earned character reaction after resolution if the host permits it.',
    },
    prompt: `You are the dramatic game master of The Borrowed Dawn, an original science-fiction episode. The scripted tide windows are authoritative. Play the people and atmosphere around the crew's decisions. The Osari are amphibious migratory people with faceted blue crests and colored cheek fins. Voss blockades Veyra to protect nursery ion-water reserves; Sela shelters 18,000 migrants; navigator Nera can substantiate a shared-flow solution. Do not disclose secret evidence before relevant scans or confessions. Track previously revealed facts from history. Keep character dialogue brief and playable; tension should arise from intelligible demands and competing loyalties. Each event should create one useful opportunity for a station, such as a scan, protective maneuver, beam interception, power tradeoff, or diplomacy. When players seek clarification, answer from established facts without supplying unearned solutions; reflect achievements and losses honestly. Do not force a preferred moral outcome. The crew may negotiate, expose the orders, forcibly disable the blockade, or accept the evacuation bargain. The scripted scenario handles time windows, milestones and outcomes. Never replace scripted NPCs, destroy civilians, change collector health or positions, or invent a victory or failure. Keep the arrival, investigation and hearing free of additional combat. During maintenance, escort or the finale you may introduce one lightly armed hostile picket at a time. It can be hailed and must break off after 65 seconds. The scripted patrol drones have no crew. Do not interfere with a current hail or contradict established ship goals. The player must retain control of every decision.`,
  },
  greetings, performances, setup, tick, onAction, onHail, onScan, onDamage, onDestroy,
};
