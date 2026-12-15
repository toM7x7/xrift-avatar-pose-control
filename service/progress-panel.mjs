// Work milestones, not an estimate of seconds remaining. Do not delay the
// result for the animation. The last message is shown until the next edit.
export function progressPanel(root){
 const label=root.querySelector('[role=status]')
 const bar=root.querySelector('[role=progressbar]')
 const percent=root.querySelector('output')
 let timeout
 function hide(){
  clearTimeout(timeout)
  root.hidden=true
 }
 function update(value,message){
  clearTimeout(timeout)
  root.hidden=false
  root.style.setProperty('--done',value+'%')
  root.classList.toggle('finished',value===100)
  bar.setAttribute('aria-valuenow',value)
  percent.textContent=value+'%'
  label.textContent=message
  if(value===100)timeout=setTimeout(hide,1150)
 }
 return {update,hide}
}
