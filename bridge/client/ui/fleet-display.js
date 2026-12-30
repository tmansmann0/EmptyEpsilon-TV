import {byId,notice} from './receiver-page.js'
import {prettyCrewCode} from '../fleet-invite.js'
import {factionBy} from '../peoples/catalog.js'
import {esc} from './shared.js'

function identity(form,faction,name) {
  const head=form.querySelector('header'), flag=factionBy(faction)
  head.style.backgroundImage=flag?`linear-gradient(90deg,#0a1323f7,#0a13234d),url("${flag.banner}")`:''
  head.querySelector('small').textContent=[faction,name].filter(Boolean).join(' · ')
}

export function fleetDisplay(send,reenter) {
  const picker=byId('fleet-picker'), invite=byId('fleet-crew-invite')
  let ready
  const reset=()=>{
    ready=null
    picker.hidden=invite.hidden=true
  }
  picker.addEventListener('submit',event=>{
    event.preventDefault()
    const form=event.target
    const data=new FormData(form)
    for(const button of picker.querySelectorAll('button'))button.disabled=true
    send({type:'screenFleet',...(form.id==='fleet-display-pick'?{shipId:data.get('ship'),access:data.get('access')??undefined}:
      {template:data.get('template'),faction:data.get('faction')})})
  })
  function offer(data) {
    if (!Array.isArray(data?.ships) || !Array.isArray(data.templates) || !Array.isArray(data.factions))return
    const selected=picker.querySelector('select[name=ship]')?.value
    const choice=data.ships.find(ship=>!ship.unavailable&&ship.id===selected)??data.ships.find(ship=>!ship.unavailable)
    const template=picker.querySelector('[name=template]')?.value
    const faction=picker.querySelector('[name=faction]')?.value
    ready=null
    invite.hidden=true
    notice(data.title||'Join multiplayer',
      choice?'Choose a ship for this main screen.':data.templates.length?'Add a ship for this main screen.':'All main screens are assigned.')
    picker.hidden=false
    picker.innerHTML=`
      ${data.ships.length?`<form id="fleet-display-pick">
        <header><h2>Existing ship</h2><small></small></header>
        <label>Ship<select name="ship" required${choice?'':' disabled'}>
          ${data.ships.map(ship=>`<option value="${esc(ship.id)}"${ship.unavailable?' disabled':''}${ship.id===(choice??data.ships[0]).id?' selected':''}>
            ${esc(ship.name)} · ${esc(ship.faction)}${ship.unavailable?' · '+esc(ship.unavailable):''}</option>`).join('')}
        </select></label>
        <label data-fleet-access hidden>Ship control code<input type="password" name="access" autocomplete="off" maxlength="120"></label>
        ${choice?'<button type="submit">Open main screen</button>':'<p>Every existing ship already has a main screen.</p>'}
      </form>`:''}
      ${data.templates.length?`<form id="fleet-display-add">
        <header><h2>Add a ship</h2><small></small></header>
        <label>Ship class<select name="template">${data.templates.map(item=>`<option value="${esc(item.id)}"${item.id===template?' selected':''}>${esc(item.label||item.id)}</option>`).join('')}</select></label>
        <label>Faction<select name="faction">${data.factions.map(name=>`<option${name===faction?' selected':''}>${esc(name)}</option>`).join('')}</select></label>
        <button type="submit">Add ship and open main screen</button>
      </form>`:''}`
    const ship=picker.querySelector('select[name=ship]')
    if(ship) {
      const access=picker.querySelector('[data-fleet-access]')
      const sync=()=>{
        const selected=data.ships.find(item=>item.id===ship.value)??data.ships[0]
        identity(ship.form,selected.faction,selected.template)
        const locked=!!choice&&!!selected.locked
        access.hidden=!locked
        access.querySelector('input').required=locked
        access.querySelector('input').value=''
      }
      ship.addEventListener('change',sync)
      sync()
    }
    const add=picker.querySelector('#fleet-display-add')
    if (add) {
      const sync=()=>identity(add,add.elements.faction.value,add.elements.template.selectedOptions[0]?.textContent)
      add.addEventListener('change',sync)
      sync()
    }
  }
  return {reset,
    receive(packet) {
      if(packet.type==='fleetDisplayOffer')offer(packet.offer)
      else if(packet.type==='fleetUnavailable') {
        reset()
        reenter('This multiplayer code is no longer available. Ask the host for the current code.')
      } else if(packet.type==='fleetDisplayReady') {
        ready=packet
        picker.hidden=true
        notice(packet.name,document.body.dataset.handheld?'Join this ship in Controls. Other crew can use this code.':'Share this code with your crew. This screen goes live when the host starts the mission.',prettyCrewCode(packet.invite?.code??''))
        if(packet.invite?.url) {
          invite.href=packet.invite.url
          invite.hidden=false
        }
      } else if(packet.type==='error'&&!picker.hidden) {
        byId('hint').textContent=packet.message
        for(const button of picker.querySelectorAll('button'))button.disabled=false
      } else return false
      return true
    },
    waiting(state) {return !!ready&&state.status==='lobby'},
  }
}
