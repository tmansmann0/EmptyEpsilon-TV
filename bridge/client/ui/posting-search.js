import {icon} from './icons.js'
import {esc} from './shared.js'

// A ship selector for large sectors. Keep drafts in the editor and ask only
// for the matching page while the simulation continues on the host.
export function postingSearch({target,total,request,choose}) {
  const trigger=document.createElement('button')
  trigger.className='posting-search'
  trigger.type='button'
  trigger.setAttribute('aria-haspopup','dialog')
  const label=target.closest('label')
  label.hidden=true
  label.after(trigger)
  const picker=document.createElement('dialog')
  picker.className='npc-editor posting-picker'
  picker.setAttribute('aria-label','Choose a posting')
  picker.innerHTML=`<header><h2>Choose a posting</h2><button type="button" aria-label="Close">${icon('close')}</button></header>
    <input type="search" placeholder="Ship, faction or officer" aria-label="Find ship, faction or officer" maxlength="80">
    <button class="new-vessel">New ship ${icon('right')}</button>
    <div class="npc-roster" role="group" aria-label="Available postings"></div>
    <footer><button disabled>Previous</button><span role="status"></span><button disabled>Next</button></footer>`
  label.closest('dialog').after(picker)
  const find=s=>picker.querySelector(s)
  const search=find('input'), list=find('.npc-roster'), status=find('[role=status]')
  const back=find('footer button'), next=find('footer button:last-child')
  let timer,query='',offset=0,page=[],previous=[]
  function select(contact) {
    choose(contact)
    trigger.textContent=contact?.name||'New ship · Find vessel'
    picker.close()
  }
  function load(at) {
    clearTimeout(timer)
    offset=at
    page=[]
    back.disabled=next.disabled=true
    status.textContent='Searching…'
    list.replaceChildren()
    request(query,offset)
  }
  function receive(packet) {
    if (!picker.open || packet.contactSearch!==query || packet.contactsOffset!==offset) return
    clearTimeout(timer)
    page=packet.contacts
    total=packet.totalContacts
    back.disabled=!previous.length
    next.disabled=!packet.contactsMore || !page.length
    status.textContent=page.length ? `${offset+1}–${offset+page.length} of ${total}` : 'No matches'
    list.innerHTML=page.map((c,i)=>`<button data-contact="${i}" aria-pressed="${c.id===target.value}">
      <span>${esc(c.name)}<small>${esc([c.faction,c.npc?.name].filter(Boolean).join(' · '))}</small></span>
      ${icon(c.id===target.value?'check':'right')}</button>`).join('')
    list.scrollTop=0
  }
  trigger.textContent='New ship · Find vessel ('+total+')'
  trigger.onclick=()=>{
    search.value=query=''
    previous=[]
    picker.showModal()
    load(0)
  }
  picker.onclose=()=>clearTimeout(timer)
  picker.onkeydown=event=>event.stopPropagation()
  find('header button').onclick=()=>picker.close()
  find('.new-vessel').onclick=()=>select(null)
  search.oninput=()=>{
    clearTimeout(timer)
    query=search.value.trim()
    previous=[]
    back.disabled=next.disabled=true
    status.textContent='Searching…'
    list.replaceChildren()
    timer=setTimeout(()=>load(0),180)
  }
  list.onclick=event=>{
    const row=event.target.closest('[data-contact]')
    if (row && page[row.dataset.contact]) select(page[row.dataset.contact])
  }
  back.onclick=()=>load(previous.pop()??0)
  next.onclick=()=>{previous.push(offset);load(offset+page.length)}
  return {receive,dispose(){ clearTimeout(timer);picker.close();picker.remove() }}
}
