import {originals,boards,aliases,shipyard,bridgeNames,extras} from './catalog.js'

const el=id=>document.getElementById(id)
const canonical=name=>aliases.get(name)??name
const picks=['epsilon','Phobos M3P','Player Fighter','carapace','MP52 Hornet','needle']
const names=[...aliases.keys()].sort((a,b)=>a.localeCompare(b))
const modes=Array.from(document.querySelectorAll('[data-board]'))
const compact=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
export function directory({title,roster,show,view}){
  const initial=location.hash.slice(1)
  let mode=modes.some(b=>b.dataset.board===initial)?initial:
    location.pathname.endsWith('/Fleet-explorer.html')?'base':'visitors'
  for(const extra of [false,true]){
    const list=document.createElement('optgroup')
    list.label=extra?'Model library':'Base game'
    for(const category of boards.keys())if(shipyard.has(category)===extra)list.append(new Option(category))
    el('group').append(list)
  }
  function options(select,value,exclude=[]){
    const group=document.createElement('optgroup')
    group.label='Visitors'
    const base=document.createElement('optgroup')
    base.label='Base game'
    const library=document.createElement('optgroup')
    library.label='Models without a template'
    for(const item of [...roster,...names]){
      const stock=aliases.has(item)
      const option=new Option(stock?item:title(item),item)
      const id=canonical(item)
      if(exclude.includes(id))option.disabled=true
      ;(extras.has(item)?library:stock?base:group).append(option)
    }
    select.replaceChildren(group,base,library)
    if(value)select.value=value
  }
  function compare(){
    el('picks').replaceChildren()
    picks.forEach((name,i)=>{
      const select=document.createElement('select')
      options(select,name,picks.filter((_,n)=>i!==n).map(canonical))
      select.setAttribute('aria-label','Compared ship '+(i+1))
      if(picks.length>2)select.add(new Option('Remove ship',''),0)
      select.value=name
      select.onchange=()=>{
        if(!select.value)picks.splice(i,1)
        else picks[i]=select.value
        rebuild()
      }
      el('picks').append(select)
    })
    el('add').disabled=picks.length===6
  }
  function rebuild(){
    for(const b of modes)b.setAttribute('aria-pressed',b.dataset.board===mode)
    el('catalog').hidden=mode==='visitors'
    el('crown').hidden=mode!=='visitors'
    el('group-label').hidden=el('search').hidden=el('legend').hidden=mode!=='base'
    el('add').hidden=el('picks').hidden=mode!=='compare'
    el('matches').hidden=true
    el('query').value=''
    if(mode==='compare')compare()
    if(mode==='base'){
      const ids=boards.get(el('group').value)
      const group=el('group').value,bridge=group==='Bridge picks'
      el('legend').textContent=shipyard.has(group)?'Model library · Includes unassigned hulls and paint':'Shared models appear once per group'
      show(mode,ids.map(id=>bridge&&bridgeNames.has(id)?bridgeNames.get(id):originals.get(id).name))
    }else show(mode,mode==='compare'?picks.slice():roster)
  }
  for(const b of modes)b.onclick=()=>{mode=b.dataset.board;rebuild()}
  el('group').onchange=rebuild
  el('add').onclick=()=>{
    if(picks.length>=6)return
    const entry=[...roster.slice(1),...names].find(name=>!picks.map(canonical).includes(canonical(name)))
    picks.push(entry)
    rebuild()
  }
  const matches=el('matches'),query=el('query')
  const aliasesByCallSign={'Phobos M3P':'Skylark','Benedict':'Halcyon'}
  function find(){
    const terms=compact(query.value)
    matches.replaceChildren()
    const found=names.filter(n=>compact(n+' '+(aliasesByCallSign[n]??'')).includes(terms)||compact(originals.get(canonical(n)).model).includes(terms))
    found.sort((a,b)=>Number(compact(b)===terms)-Number(compact(a)===terms))
    for(const name of found){
      const b=document.createElement('button')
      b.textContent=aliasesByCallSign[name]?name+' · '+aliasesByCallSign[name]:name
      b.onmousedown=e=>e.preventDefault()
      b.onclick=()=>{
        const id=canonical(name)
        matches.hidden=true
        query.value=name
        el('group').value=originals.get(id).group
        const choices=boards.get(el('group').value)
        el('legend').textContent=originals.get(id).unassigned?'Model library · No assigned template':'Shared models appear once per group'
        show('base',choices.map(k=>k===id?name:originals.get(k).name),name)
      }
      matches.append(b)
    }
    if(!found.length)matches.textContent='No matching ship or model'
    matches.hidden=false
    matches.scrollTop=0
  }
  query.onfocus=find
  query.oninput=find
  query.onkeydown=e=>{
    if(e.key==='Escape')matches.hidden=true
    if(e.key==='Enter'){
      e.preventDefault()
      if(matches.hidden)find()
      matches.querySelector('button')?.click()
    }
    if(e.key==='ArrowDown'){e.preventDefault();matches.querySelector('button')?.focus()}
  }
  document.addEventListener('pointerdown',e=>{if(!el('search').contains(e.target))matches.hidden=true})
  el('search').addEventListener('focusout',e=>{
    if(!el('search').contains(e.relatedTarget))matches.hidden=true
  })
  options(el('select'))
  el('select').onchange=e=>view(e.target.value)
  return {rebuild,canonical}
}
