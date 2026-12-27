// Replays and late joiners need the whole result right away. Live
// approaches advance the same iterators during the ground crew's shift.
export function complete(steps){
  let result
  do result=steps.next()
  while(!result.done)
  return result.value
}
