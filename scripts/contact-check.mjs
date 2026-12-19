export function hasContact(recipe){
 return !!recipe&&(recipe.plan?.split('-').includes('bonk')||
  Object.keys(recipe).some(k=>/^impact[1-6]$/.test(k)&&!!recipe[k]))
}
