// VRM 1.0 humanoid bone → bone of the built-in test body. The fixture's thumb has three segments named like
// VRM 0.x (Proximal/Intermediate/Distal); VRM 1.0 calls them Metacarpal/Proximal/Distal.
const CENTER=['hips','spine','chest','upperChest','neck','head']
const LIMB=['Shoulder','UpperArm','LowerArm','Hand','UpperLeg','LowerLeg','Foot','Toes']
const FINGER={Thumb:[['Metacarpal','Proximal'],['Proximal','Intermediate'],['Distal','Distal']]}
for(const f of ['Index','Middle','Ring','Little'])FINGER[f]=[['Proximal','Proximal'],['Intermediate','Intermediate'],['Distal','Distal']]
export const MAP=[...CENTER.map(n=>[n,n])]
for(const s of ['left','right']){for(const p of LIMB)MAP.push([s+p,s+p]);for(const [f,segs] of Object.entries(FINGER))for(const [vrm,fix] of segs)MAP.push([s+f+vrm,s+f+fix])}
