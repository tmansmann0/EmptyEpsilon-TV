// The Thor's lower display is an Android Presentation. Chromium's native
// SelectPopup requests an application window, which Android rejects there.
// Keep the real form control and its existing input/change handlers.
export function bindHandheldPicker() {
  let dialog
  function open(select) {
    if (dialog?.open || select.matches(':disabled')) return
    const panel=dialog=document.createElement('dialog')
    panel.className='handheld-picker'
    const header=document.createElement('header')
    const title=document.createElement('strong')
    const label=select.labels?.[0]?.cloneNode(true)
    label?.querySelectorAll('select,small,button').forEach(node=>node.remove())
    title.textContent=select.getAttribute('aria-label') || label?.textContent.trim() || select.title || 'Choose an option'
    panel.setAttribute('aria-label',title.textContent)
    const close=document.createElement('button')
    close.type='button'
    close.dataset.act='close'
    close.textContent='Cancel'
    header.append(title,close)
    const list=document.createElement('div')
    panel.append(header,list)
    let selected
    for(const option of select.options) {
      if(option.hidden || option.closest('optgroup[hidden]'))continue
      const button=document.createElement('button')
      button.type='button'
      button.textContent=option.label
      button.disabled=option.matches(':disabled')
      button.setAttribute('aria-pressed',String(option.selected))
      if(option.selected&&!button.disabled)selected=button
      button.onclick=()=>{
        panel.close()
        // A live mission can change the list while the picker is open.
        if(!select.isConnected || !select.contains(option) || select.matches(':disabled') ||
            option.matches(':disabled') || option.selected)return
        select.selectedIndex=option.index
        select.dispatchEvent(new Event('input',{bubbles:true}))
        select.dispatchEvent(new Event('change',{bubbles:true}))
      }
      list.append(button)
    }
    panel.onclick=e=>{
      e.stopPropagation()
      if(e.target===panel || e.target===close)panel.close()
    }
    panel.onclose=()=>panel.remove()
    // Put the active dialog first for gamepad focus, even over Settings.
    document.body.prepend(panel)
    panel.showModal()
    selected?.focus({preventScroll:true})
    selected?.scrollIntoView({block:'nearest'})
  }
  function intercept(event) {
    const select=event.target.closest?.('select')
    if(!select || select.multiple || select.size>1)return
    if(event.type==='keydown' && !['Enter',' ','ArrowUp','ArrowDown','F4'].includes(event.key))return
    event.preventDefault()
    event.stopPropagation()
    // Suppress native mouse-down activation, then use click for touch,
    // keyboard assist and the controller's confirm action.
    if(event.type!=='mousedown')open(select)
  }
  for(const type of ['mousedown','click','keydown'])document.addEventListener(type,intercept,true)
}
