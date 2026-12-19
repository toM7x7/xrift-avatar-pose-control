// Preview only. Tail and hair chains simulated in world coordinates can
// cross the torso during a rapid inversion. Author-specified centres win.
// Switching space must discard velocity from the old coordinate system.
export function springPreview(vrm){
 const manager=vrm.springBoneManager
 const hips=manager&&vrm.humanoid.getRawBoneNode('hips')
 const joints=[...manager?.joints??[]]
 if(!hips||!joints.length||joints.some(j=>j.center||j.bone===hips))return
 let active=false
 return on=>{
  if(active===on)return
  active=on
  for(const j of joints)j.center=on?hips:null
  vrm.scene.updateMatrixWorld(true)
  manager.reset()
 }
}
