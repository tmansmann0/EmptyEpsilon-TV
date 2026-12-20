// Exact dialogue strings shared by the scripted and performed editions.
// The speaker keys match the character voice IDs.
export const diplomacyLines = {
  voss: {
    watch: 'On the nursery rafts, every watch began by counting the bubbles in the cradle tanks. Then we counted the sleeping children.',
    tins: 'Cloud Haven sent us water in white tins. The children painted the empties blue. We hung them near the pumps as watch bells.',
    code: 'Our older patrol craft use a relief squawk to track ferries through the spray. Take the code. Tal can tell you if it still works.',
    codeAfterFire: 'My deck is still repairing your hits. But rescue codes have always been public property. Here is the old relief squawk. Check it with Tal.',
    plate: 'I drew that joint on the back of a ration label. Orr found sealant that would hold at pressure. Yes, the plate is mine.',
    hearing: 'The Last Rain plate bears my mark. Orr found the sealant. Tal flew the fittings up. I remember every shift that built it. I was afraid our people would run dry again.',
    back: 'Very well. To business.',
  },
  nera: {
    crossings: 'I flew the old relief runs when I could barely reach the cutter controls. Every empty tin had to go back the next day.',
    tin: 'A tin with a crooked thumbprint? That was Enri, my niece. She had to stand on the pump housing to paint it. She keeps a nursery watch of her own now.',
    needCode: 'The patrol transponders were built from civilian rescue sets. Ask the marshal for the old relief squawk. I know what to do with it.',
    needScan: 'Send Science my transponder readings. I want the live waveform before I ask you to trust an old code.',
    decoy: 'That squawk still works. Fit one of your Science probes with a copy of the ferry signature. A hunter would follow your ship instead of hers. Ask Orr if she agrees.',
    lock: 'I was on the maintenance watch when that order came down. I kept expecting a countermand. My next shift came and the lock was still there.',
    tanksFlowing: 'Enri sends me a picture of the intake gauge every watch now. She wants to catch me miscounting the bubbles.',
    tanksDry: 'Enri used to send me sketches. Now she sends gauge readings. Her watch is pooling the smaller cradles around one pump.',
    lampsExposed: 'My clan sent my duty sash back with the seal cut off. Enri tucked a drawing into the fold. My signature is already public. A protected settlement could still save the circuit.',
    lampsProtected: 'I still have my duty sash. Orr kept my name off the key. If the circuits hold, the fleet can accept the readings without naming me. Ask me if you need my signature.',
    lampsPending: 'I have packed my duty sash in case they strike my name. I keep finding reasons to unpack it.',
    back: 'Switching back to the operations channel.',
  },
  sela: {
    tin: 'There is a blue tin tied to my radio. One of the nursery runners sent it back empty after a winter delivery. It rattles when we change course.',
    child: 'There is a thumbprint where the paint dried. Tal told me the child would paint anything she could reach. Ask her if she remembers.',
    childKnown: 'Enri. So that is her name. I will write it on the bottom of the tin. We have kept it all these years.',
    needPlan: 'We will fly in your shield shadow. If Tal can find a way to keep a hunter off the ferry, I will make room for it.',
    wait: 'Bring that plan to our escort. Count your probes first. The open-water corridor will need fresh bearings.',
    offer: 'Tal says a decoy can make your ship look like Hearthline. It will cost you a Science probe and draw their guns. We still need to survey the last corridor.',
    accepted: 'I have sent our signature to your deck. When a hunter comes, your stern will look like Hearthline. I will ask the passengers to leave the viewports.',
    declined: 'Understood. Keep the probe. We will stay as close to your shields as we can.',
    noProbe: 'Your Science locker is empty. There is nothing left to fit the transmitter to.',
    tooLate: 'We are past the point where a decoy can move the hunter. Save the probes for the next survey.',
    diverted: 'A girl saw the hunter follow your signal and asked if the little dot was you. I told her what you did. Give us a city to go back to.',
    passengersTransferred: 'I sent the blue tin ashore on the first boat. A girl promised to bring it back to my radio when we can sail home.',
    passengersWaiting: 'The tin is still beside the radio. A girl has been counting its rattles between the surges. I asked her to count with me.',
    back: 'Go ahead. I am listening.',
  },
};

const option = (id, label) => ({ id, label });
const topic = 'diplomacy-topics';
const back = option('diplomacy-back', 'Back to main topics');
const decoyTopic = option('diplomacy-decoy', 'Discuss the rescue-signal decoy');
const validate = option('diplomacy-validate', 'Have Tal validate the rescue code');
const topics = {
  crown: 'Ask about the old nursery watches',
  lantern: 'Ask about the old relief runs',
  hearthline: 'Ask about the blue tin by the radio',
};

function hasReading(e, id) {
  return e.story.evidence.includes(id);
}

function hunterWindow(e) {
  return e.story.act === 'escort' && (e.story.leg === 0 || e.story.leg === 1 && e.state.time - e.story.since < 70);
}

function beforeHunter(e) {
  return ['arrival', 'investigation', 'collector'].includes(e.story.act) || hunterWindow(e);
}

export function diplomacyOptions(e, id, primary) {
  const d = e.story.diplomacy;
  const extra = [option(topic, topics[id])];
  if (id === 'lantern' && d.reliefCode && !d.decoyCalibrated && beforeHunter(e)) extra.push(validate);
  if (id === 'hearthline' && d.decoyCalibrated && !d.decoyChoice && beforeHunter(e)) extra.push(decoyTopic);
  return [...primary, ...extra];
}

function subtopics(e, id) {
  const d = e.story.diplomacy;
  if (id === 'crown') return [
    option('diplomacy-voss-tins', 'Ask about Veyra’s old deliveries'),
    ...(beforeHunter(e) && !d.reliefCode ? [option('diplomacy-relief-code', 'Ask for the old ferry rescue code')] : []),
    ...(hasReading(e, 'east') ? [option('diplomacy-plate', 'Ask about his mark on Last Rain')] : []),
  ];
  if (id === 'lantern') return [
    option('diplomacy-nera-child', 'Ask about the child who painted the blue tin'),
    ...(beforeHunter(e) && !d.decoyCalibrated ? [validate] : []),
    ...(hasReading(e, 'west') ? [option('diplomacy-lock', 'Ask about the night the lock was installed')] : []),
    ...(['collector', 'escort', 'hearing', 'finale'].includes(e.story.act) ? [option('diplomacy-watch', 'Ask after Enri’s nursery watch')] : []),
    ...(['hearing', 'finale'].includes(e.story.act) ? [option('diplomacy-sash', 'Ask what Tal’s clan has said')] : []),
  ];
  return [
    option('diplomacy-sela-child', 'Ask who painted the tin'),
    ...(beforeHunter(e) && !d.decoyChoice ? [decoyTopic] : []),
    ...(['escort', 'hearing', 'finale'].includes(e.story.act) ? [option('diplomacy-passengers', 'Ask how the children are holding up')] : []),
  ];
}

export function witnessLine(e) {
  if (e.story.identityExposed) return diplomacyLines.nera.lampsExposed;
  if (e.story.anonymousRequested && e.story.permissions.includes('east')) return diplomacyLines.nera.lampsProtected;
  return null;
}

export function passengerLine(e) {
  if (e.story.diplomacy.hunterDiverted) return diplomacyLines.sela.diverted;
  if (e.story.escaped.length) return diplomacyLines.sela.passengersTransferred;
  return diplomacyLines.sela.passengersWaiting;
}

export function diplomacyReply(e, id, actionId, mainOptions) {
  if (!actionId.startsWith('diplomacy-')) return null;
  const d = e.story.diplomacy;
  const speaker = { crown: 'voss', lantern: 'nera', hearthline: 'sela' }[id];
  const lines = diplomacyLines[speaker];
  const main = text => ({ text, options: mainOptions() });
  // Keep the act's operational choices in view when moving through a branch.
  const branch = (text, extra = []) => {
    const choices = [...mainOptions().filter(item => item.id !== topic), ...subtopics(e, id), ...extra, back];
    return { text, options: [...new Map(choices.map(item => [item.id, item])).values()] };
  };

  if (actionId === 'diplomacy-back') return main(lines.back);
  if (actionId === topic) {
    if (id === 'crown') return branch(lines.watch);
    if (id === 'lantern') return branch(lines.crossings);
    d.selaTin = true;
    return branch(lines.tin);
  }

  if (id === 'crown') {
    if (actionId === 'diplomacy-voss-tins') return branch(lines.tins);
    if (actionId === 'diplomacy-plate' && hasReading(e, 'east')) return branch(lines.plate);
    if (actionId === 'diplomacy-relief-code') {
      d.reliefCode = true;
      e.log('Voss releases the old civilian rescue squawk. Tal can validate it against an independent scan of Lantern of Silt.');
      return branch(e.story.warned ? lines.codeAfterFire : lines.code);
    }
  }

  if (id === 'lantern') {
    if (actionId === 'diplomacy-nera-child') {
      d.enriNamed = true;
      return branch(lines.tin);
    }
    if (actionId === 'diplomacy-lock') return branch(lines.lock);
    if (actionId === 'diplomacy-watch') return branch(e.story.tuned.length ? lines.tanksFlowing : lines.tanksDry);
    if (actionId === 'diplomacy-sash') return branch(witnessLine(e) ?? lines.lampsPending);
    if (actionId === 'diplomacy-validate') {
      if (!d.reliefCode) return branch(lines.needCode);
      if (!hasReading(e, 'lantern')) return branch(lines.needScan);
      d.decoyCalibrated = true;
      e.log('Tal confirms the civilian rescue signature. Orr can approve a Science probe as a decoy transmitter during the escort.');
      return branch(lines.decoy);
    }
  }

  if (id === 'hearthline') {
    if (actionId === 'diplomacy-sela-child') return branch(d.enriNamed ? lines.childKnown : lines.child);
    if (actionId === 'diplomacy-passengers') return branch(passengerLine(e));
    if (actionId === 'diplomacy-decoy') {
      if (!d.decoyCalibrated) return branch(lines.needPlan);
      if (!beforeHunter(e)) return branch(lines.tooLate);
      if (!hunterWindow(e)) return branch(lines.wait);
      if (!e.state.player.probes) return branch(lines.noProbe);
      return branch(lines.offer, [option('diplomacy-deploy', 'Spend one Science probe; draw the hunter to Epsilon'), option('diplomacy-decline', 'Keep the probe; escort as planned')]);
    }
    if (actionId === 'diplomacy-deploy') {
      if (d.decoyChoice || !hunterWindow(e)) return branch(lines.tooLate);
      if (!d.decoyCalibrated) return branch(lines.needPlan);
      if (!e.state.player.probes) return branch(lines.noProbe);
      e.state.player.probes--;
      d.decoyChoice = 'deploy';
      if (e.story.leg === 1) {
        e.state.guidance.weapons = 'The rescue-signal decoy will draw the hunter to Epsilon. Shield the ship and keep the drone away from the ferry.';
      }
      e.log('Joint relief signal armed. One Science probe spent as a decoy. The Ion shoal hunter will target Epsilon instead of Hearthline.');
      return branch(lines.accepted);
    }
    if (actionId === 'diplomacy-decline') {
      if (d.decoyChoice || !hunterWindow(e)) return branch(lines.tooLate);
      d.decoyChoice = 'decline';
      e.log('The crew retains its Science probe. Hearthline will follow the original escort plan.');
      return branch(lines.declined);
    }
  }
  return null;
}
