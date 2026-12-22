import {test} from 'node:test'
import assert from 'node:assert/strict'
import {attackContact, canAttack, combatReadout, contactAttitude, fireFromContact, freshCombat} from '../client/lab-combat.js'
import {LabCall} from '../client/ui/live-lab-call.js'

test('contact can hold fire, or return exactly one shot to a pending attack',()=>{
  const initial=freshCombat()
  assert.equal(fireFromContact(initial,5),null)
  const hit=attackContact(initial,10)
  assert.equal(hit.combat.contact,76)
  assert.equal(hit.combat.player,100)
  assert.equal(attackContact(hit.combat,11),null)
  assert.equal(fireFromContact(hit.combat,18),null)
  assert.ok(canAttack(hit.combat,18))

  const reply=fireFromContact(hit.combat,12)
  assert.equal(reply.damage,25)
  assert.equal(reply.target,'player')
  assert.equal(reply.combat.player,75)
  assert.equal(reply.combat.enemy,100)
  assert.equal(fireFromContact(reply.combat,13),null)
  assert.ok(canAttack(reply.combat,13))
  assert.match(combatReadout(reply.combat),/Your hull is at 76.*Epsilon’s hull is at 75/)
})

test('an enemy torpedo opens a return shot against that enemy only',()=>{
  const starting=freshCombat()
  const enemyHit=attackContact(starting,10,'enemy')
  assert.equal(enemyHit.combat.contact,76)
  assert.equal(enemyHit.combat.player,100)
  assert.equal(canAttack(enemyHit.combat,11,'epsilon'),false)
  assert.equal(fireFromContact(enemyHit.combat,18),null)
  const reply=fireFromContact(enemyHit.combat,11)
  assert.equal(reply.target,'enemy')
  assert.equal(reply.combat.enemy,75)
  assert.equal(reply.combat.player,100)
  assert.equal(fireFromContact(reply.combat,12),null)
  assert.ok(canAttack(reply.combat,12,'epsilon'))

  const epsilonHit=attackContact(starting,10,'epsilon')
  assert.equal(attackContact(epsilonHit.combat,11,'enemy'),null)
  const disabled={...starting,player:0}
  assert.equal(attackContact(disabled,11,'epsilon'),null)
  assert.equal(fireFromContact(attackContact(disabled,11,'enemy').combat,12).combat.enemy,75)
  assert.equal(attackContact({...starting,enemy:0},11,'enemy'),null)
})

test('first strike authorizes either chosen target, subject to both ships being able to fight',()=>{
  const combat=freshCombat()
  for (const target of ['player','enemy']) {
    assert.equal(fireFromContact(combat,0,target),null)
    const shot=fireFromContact(combat,0,target,true)
    assert.equal(shot.target,target)
    assert.equal(shot.reactive,false)
    assert.equal(shot.combat[target],75)
    assert.equal(fireFromContact({...combat,[target]:0},0,target,true),null)
    assert.equal(fireFromContact({...combat,contact:0},0,target,true),null)
  }
  const pending=attackContact(combat,0).combat
  assert.equal(fireFromContact(pending,1,'enemy'),null)
  assert.equal(fireFromContact(pending,1,'enemy',true).combat.returnFireTarget,null)
  assert.equal(fireFromContact(pending,1,'player').reactive,true)
  assert.equal(fireFromContact(combat,0,'contact',true),null)
})

test('hull damage changes the contact attitude and zero HP prevents either ship firing',()=>{
  let combat=freshCombat()
  const moods=[contactAttitude(combat).label]
  for (let time=0;time<40;time+=10) {
    const hit=attackContact(combat,time)
    moods.push(contactAttitude(hit.combat).label)
    combat=fireFromContact(hit.combat,time+1).combat
  }
  assert.deepEqual(moods,['Composed','Guarded','Shaken','Desperate','Desperate'])
  assert.equal(combat.player,0)
  assert.equal(contactAttitude(combat).label,'Epsilon disabled')
  assert.equal(attackContact(combat,50),null)

  combat=freshCombat()
  for (let time=0;time<40;time+=10) combat=attackContact(combat,time).combat
  const final=attackContact(combat,40)
  assert.equal(final.damage,4)
  assert.equal(final.combat.contact,0)
  assert.equal(final.combat.player,100)
  assert.equal(contactAttitude(final.combat).label,'Disabled')
  assert.equal(fireFromContact(final.combat,41),null)
  assert.equal(attackContact(final.combat,50),null)
})

test('the call returns a correlated tool result and allows one shot per delegated decision',()=>{
  const sent=[]
  const shots=[]
  const call=new LabCall({event:()=>{},fire:args=>{
    shots.push(args)
    return {ok:true,target:args.target}
  }})
  call.state='live'
  call.channel={readyState:'open',send:data=>sent.push(JSON.parse(data))}
  const args={target:'enemy',combat_revision:5}
  const tool=(id,delegation='decision')=>call.receive(JSON.stringify({type:'response.event',delegation_id:delegation,
    event:{type:'response.output_item.done',item:{type:'function_call',name:'fire_torpedo',call_id:id,arguments:JSON.stringify(args)}}}))
  tool('shot')
  assert.deepEqual(shots,[args])
  assert.equal(sent[0].type,'response.item.create')
  assert.equal(sent[0].item.call_id,'shot')
  assert.deepEqual(JSON.parse(sent[0].item.output),{ok:true,target:'enemy'})
  assert.equal(sent[1].type,'response.create')
  tool('shot')
  assert.equal(sent.length,2)
  tool('extra')
  assert.deepEqual(shots,[args])
  assert.equal(JSON.parse(sent[2].item.output).ok,false)
  call.state='closing'
  tool('late','late-decision')
  assert.equal(sent.length,4)
})
