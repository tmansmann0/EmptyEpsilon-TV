const option = (id, label) => ({ id, label });
const instructor = 'Instructor Sela Orr';
const instructorId = 'academy';
const beaconId = 'survey';
const droneId = 'drone';
const torpedoId = 'target';

function guide(e, text, label = 'Acknowledge instructions', onScreen = e.state.hail?.id === instructorId && !!e.state.hail.onScreen) {
  const last = e.state.hail?.id === instructorId ? e.state.hail.lines : [];
  e.setHail(instructorId, {
    name: instructor, portrait: '../client/assets/portraits/sela.gif', onScreen,
    ringing: e.state.hail?.id !== instructorId,
    lines: [...last.slice(-5), { speaker: instructor, text }],
    options: [option('ack', label)],
  });
}

function phase(e, key, title, objective, guidance) {
  e.story.lesson = key;
  e.story.completed = [];
  e.setPhase(title, objective, guidance);
  e.state.choices = [option('skip', 'Move on to the next exercise')];
}

function pass(e, key) {
  if (!e.story.completed.includes(key)) {
    e.story.completed.push(key);
    e.log(`Training check passed · ${key}`);
  }
}

function checks(e, ...keys) {
  return keys.every(key => e.story.completed.includes(key));
}

function setup(e) {
  e.story = { lesson: 'bridge', completed: [], skipped: 0 };
  e.addObject({ id: instructorId, name: 'Bridge Academy', kind: 'station', model: 'hearthline', faction: 'Training Command', relation: 'ally', x: -8, y: 18,
    hull: 100, shields: 100, order: 'hold', portrait: '../client/assets/portraits/sela.gif', description: 'Your bridge instructor, aboard a simulation control vessel.' });
  e.addObject({ id: beaconId, name: 'Survey beacon', kind: 'beacon', model: 'collector', faction: 'Training Command', relation: 'ally', x: 50, y: 35,
    description: 'An inert survey target with a simulated telemetry fault.' });
  phase(e, 'bridge', '01 · Take your stations', 'Captain sets yellow alert and selects Tactical view; Comms hails the academy and acknowledges the briefing.', {
    captain: 'Set Alert to Yellow and select the Tactical view. These commands change the shared ship and main viewscreen.',
    helm: 'Inspect the heading, throttle and navigation controls. Stand by for permission to move.',
    weapons: 'Inspect tactical contacts, shields and weapon controls. Hold fire in the training sector.',
    engineering: 'Inspect power and system health. Power can be redistributed between engines, shields, weapons and sensors.',
    science: 'Inspect the system map and nearby contact list. A scan reveals additional information about a contact.',
    comms: 'Hail Bridge Academy. Put the instructor on the main screen and acknowledge the instructions.',
  });
  e.log('Training sector online. The instructor will guide every station through its controls.');
}

function navigation(e) {
  phase(e, 'helm', '02 · Plot a course', 'Helm sets a compass course and positive throttle, tests warp, then navigates within 12 km of the Survey beacon.', {
    captain: 'Ask Helm for a course and arrival call. Use Tactical view to monitor the transit.',
    helm: 'Set any compass course, set a positive throttle, and then choose Navigate on the Survey beacon. The autopilot slows near the target. Toggle Warp on once to test it; Navigate will disengage it before arrival.',
    weapons: 'Watch the range to Survey beacon. Maintain weapons safety.',
    engineering: 'Watch energy and heat while the ship moves. High power and warp affect your reserves.',
    science: 'Identify the Survey beacon. It must be within 35 km before scanning.',
    comms: 'Keep the instructor channel available. You can hang up and hail the Academy again.',
  });
  guide(e, 'Helm, the compass is measured clockwise from galactic north. Practice manual heading, positive throttle and a short warp test, then select the beacon and engage Navigate. You will stop just outside the beacon.');
}

function survey(e) {
  // Simulated sensor damage is safe and repairable in training.
  e.state.player.systems.sensors.health = Math.min(65, e.state.player.systems.sensors.health);
  e.getObject(beaconId).scanned = false;
  phase(e, 'survey', '03 · Survey and repair', 'Engineering raises sensor power to 130% and repairs the sensors; Science completes the Survey beacon scan.', {
    captain: 'Ask Engineering and Science to report when ready. Coordinate the scan with improved sensor power.',
    helm: 'Stay within 35 km of Survey beacon. Navigate again if you drifted out of range.',
    weapons: 'Keep weapons safe. The sensor exercise does not require firing.',
    engineering: 'Lower an unused system by 30 points if needed, then raise Sensors to 130% or higher. Select Repair on Sensors to address the simulated fault.',
    science: 'Select Survey beacon and activate Scan once within 35 km. Keep the ship close until the scan completes.',
    comms: 'Read the instructor’s update on screen. You can close the channel, then hail again for instructions.',
  });
  guide(e, 'I have introduced a simulated sensor fault. Engineering, redirect power and assign a repair crew. Science, scan the beacon. The scan reveals which contact information is trustworthy.');
}

function weapons(e) {
  const p = e.state.player;
  e.addObject({ id: droneId, name: 'Beam practice drone', kind: 'ship', model: 'patrol', faction: 'Training Command', relation: 'hostile', x: p.x + 14, y: p.y + 6,
    hull: 100, shields: 10, aggression: 0, order: 'hold', description: 'An uncrewed target with disabled return fire.' });
  e.addObject({ id: torpedoId, name: 'Torpedo practice drone', kind: 'ship', model: 'patrol', faction: 'Training Command', relation: 'hostile', x: p.x - 13, y: p.y + 20,
    hull: 100, shields: 10, aggression: 0, order: 'hold', description: 'An uncrewed target with disabled return fire.' });
  p.torpedoes = Math.max(3, p.torpedoes);
  phase(e, 'weapons', '04 · Defensive systems', 'Set red alert, raise shields and hit each practice drone with its designated weapon.', {
    captain: 'Set red alert. Authorize simulated fire on the designated practice drones.',
    helm: 'Keep the beam drone within 20 km and the torpedo drone within 55 km. Use Navigate for a close approach.',
    weapons: 'Raise shields. Target Beam practice drone and fire a beam. Next target Torpedo practice drone and fire a torpedo. Wait for cooldown if needed.',
    engineering: 'Restore weapons power if lowered during the sensor exercise. Reinforce shields if needed.',
    science: 'Scan the practice contacts; the range and classification help Weapons choose appropriate fire.',
    comms: 'Maintain a channel with the academy. The drones have no return fire.',
  });
  guide(e, 'Weapons, raise shields before engagement and select a contact. A beam hits only nearby targets and needs recharge time. Torpedoes have longer range, but their ammunition is limited. Use each on its announced practice drone.');
}

function integrated(e) {
  e.removeObject(droneId);
  e.removeObject(torpedoId);
  const p = e.state.player;
  e.removeObject(beaconId);
  e.addObject({ id: beaconId, name: 'Recovery beacon', kind: 'beacon', model: 'collector', faction: 'Training Command', relation: 'ally', x: p.x + 35, y: p.y - 24,
    description: 'Integrated exercise target transmitting a training distress signal.' });
  phase(e, 'integrated', '05 · All stations together', 'Reach and scan Recovery beacon with shields raised, restore a balanced engineering allocation, and report completion to the instructor.', {
    captain: 'Coordinate all stations. After the checks pass, select Certify crew.',
    helm: 'Navigate to Recovery beacon and hold within 12 km of it.',
    weapons: 'Maintain shields during the approach. No fire is required.',
    engineering: 'Return all four systems near baseline, between 85% and 115%, for general readiness.',
    science: 'Scan Recovery beacon after the helm enters range.',
    comms: 'Hail Bridge Academy and use Report exercise completion when the crew is in position.',
  });
  guide(e, 'A training distress signal just appeared. Take the ship to Recovery beacon, scan it, keep shields ready, restore balanced power and report in. Captain, certify the crew after all checks are complete.', 'Report exercise completion');
}

function ready(e) {
  e.story.lesson = 'ready';
  e.state.choices = [option('certify', 'Certify crew')];
  e.setPhase('06 · Bridge certified', 'All exercises complete. The Captain can certify the crew.', {
    captain: 'Select Certify crew to finish the tutorial.', helm: 'Course complete. Stand by.', weapons: 'Training engagement complete. Stand down.',
    engineering: 'Power allocation checks passed.', science: 'Recovery scan complete.', comms: 'The academy has your report.',
  });
  guide(e, 'Excellent. You have completed the integrated exercise. Captain, certify your bridge crew.');
}

function advance(e, skip = false) {
  if (skip) e.story.skipped += 1;
  const current = e.story.lesson;
  if (current === 'bridge') navigation(e);
  if (current === 'helm') survey(e);
  if (current === 'survey') weapons(e);
  if (current === 'weapons') integrated(e);
  if (current === 'integrated') ready(e);
}

function onAction(e, role, action) {
  const lesson = e.story.lesson;
  if (role === 'captain' && action.type === 'choose') {
    if (action.id === 'skip') advance(e, true);
    if (action.id === 'certify' && lesson === 'ready') {
      const skipped = e.story.skipped;
      e.setOutcome({ title: skipped ? 'Training ended' : 'Bridge crew certified', success: true,
        text: skipped ? `Crew exercise completed with ${skipped} exercise${skipped === 1 ? '' : 's'} skipped by the captain. You can repeat training at any time.` : 'All six stations have completed their training objectives. Your crew can now launch a mission.' });
    }
    return;
  }
  if (lesson === 'bridge') {
    if (role === 'captain' && action.type === 'alert' && action.level === 'yellow') pass(e, 'yellow alert');
    if (role === 'captain' && action.type === 'view' && action.view === 'tactical') pass(e, 'tactical view');
    if (role === 'comms' && action.type === 'reply' && action.id === 'ack') pass(e, 'instructor acknowledged');
  }
  if (lesson === 'helm') {
    if (role === 'helm' && action.type === 'course') pass(e, 'manual course');
    if (role === 'helm' && action.type === 'throttle' && action.value > 0) pass(e, 'positive throttle');
    if (role === 'helm' && action.type === 'warp' && action.enabled) pass(e, 'warp tested');
    if (role === 'helm' && action.type === 'navigate' && action.id === beaconId) pass(e, 'navigation engaged');
  }
  if (lesson === 'weapons' && role === 'captain' && action.type === 'alert' && action.level === 'red') pass(e, 'combat alert');
  if (lesson === 'survey' && role === 'engineering' && action.type === 'repair' && action.system === 'sensors') pass(e, 'sensor repair assigned');
  if (lesson === 'integrated' && role === 'comms' && action.type === 'reply' && action.id === 'ack') pass(e, 'exercise reported');
}

function onHail(e, id) {
  if (id !== instructorId) return;
  if (e.story.lesson === 'bridge') {
    guide(e, 'Welcome to the bridge academy. Captain, set yellow alert and Tactical view. Communications, use the on-screen switch to share our transmissions, then acknowledge.', 'Acknowledge instructions', false);
  } else if (e.story.lesson === 'integrated') {
    guide(e, 'Bridge Academy copy. Signal me once your crew has completed the recovery exercise.', 'Report exercise completion');
  } else guide(e, 'Instructor standing by. Use the active station guidance to complete this lesson.');
}

function onDamage(e, id, damage, fromId, weapon) {
  if (e.story.lesson !== 'weapons' || fromId !== 'player') return;
  if (id === droneId && weapon === 'beam') pass(e, 'beam hit');
  if (id === torpedoId && weapon === 'torpedo') pass(e, 'torpedo hit');
}

function onDestroy(e, id, object) {
  // Training contacts can be reset if accidentally destroyed before their exercise.
  if (id === instructorId || id === beaconId || (e.story.lesson === 'weapons' && [droneId, torpedoId].includes(id))) {
    if (id === droneId && checks(e, 'beam hit')) return;
    if (id === torpedoId && checks(e, 'torpedo hit')) return;
    e.addObject({ ...object, id, scanned: false, hull: 100, shields: 10, order: 'hold' });
    e.log(`${object.name} reset by the instructor.`);
  }
}

function tick(e) {
  const lesson = e.story.lesson;
  const p = e.state.player;
  if (lesson === 'bridge') {
    if (e.state.hail?.id === instructorId && e.state.hail.onScreen) pass(e, 'main-screen hail');
    if (checks(e, 'yellow alert', 'tactical view', 'main-screen hail', 'instructor acknowledged')) advance(e);
  }
  if (lesson === 'helm') {
    if (e.distance(beaconId) <= 12 && !p.warp) pass(e, 'arrived at beacon');
    if (checks(e, 'manual course', 'positive throttle', 'warp tested', 'navigation engaged', 'arrived at beacon')) advance(e);
  }
  if (lesson === 'survey') {
    if (p.systems.sensors.power >= 130) pass(e, 'sensor power increased');
    if (e.getObject(beaconId)?.scanned) pass(e, 'completed scan');
    if (p.systems.sensors.health >= 90) pass(e, 'sensor health restored');
    if (checks(e, 'sensor power increased', 'sensor repair assigned', 'sensor health restored', 'completed scan')) advance(e);
  }
  if (lesson === 'weapons') {
    if (p.shieldsUp) pass(e, 'shields raised');
    if (checks(e, 'combat alert', 'shields raised', 'beam hit', 'torpedo hit')) advance(e);
  }
  if (lesson === 'integrated') {
    if (e.getObject(beaconId)?.scanned) pass(e, 'recovery scan');
    if (p.shieldsUp && e.distance(beaconId) <= 12 && !p.warp) pass(e, 'protected approach');
    if (Object.values(p.systems).every(system => system.power >= 85 && system.power <= 115)) pass(e, 'power balanced');
    if (checks(e, 'recovery scan', 'protected approach', 'power balanced', 'exercise reported')) advance(e);
  }
}

export default {
  id: 'tutorial', title: 'Bridge Certification', description: 'Learn the controls at all six bridge stations, from navigation and engineering to tactical fire and on-screen hails.', duration: '8–12 min',
  ai: { text: false, gm: false, ships: false, voice: false, duplex: false, assist: false, prompt: '' },
  setup, tick, onAction, onHail, onDamage, onDestroy,
};
