import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {VRMHumanoid} from '@pixiv/three-vrm'
import {createDetailedPoseFixture} from '../src/vendor/detailed-fixture.mjs'

// The preview robot shares joint positions with the bake rig. All pieces are
// attached to the raw bones, so it follows the exact same VRMA path as a VRM.
export function robot(){
 const f=createDetailedPoseFixture(),b=f.bones,scene=new T.Group()
 scene.add(b.hips)
 f.dispose()
 const human={}
 for(const [key,node] of Object.entries(b)){
  if(key.endsWith('Tip'))continue
  const role=key.replace('ThumbProximal','ThumbMetacarpal').replace('ThumbIntermediate','ThumbProximal')
  human[role]={node}
 }
 scene.updateMatrixWorld(true)
 const humanoid=new VRMHumanoid(human)
 scene.add(humanoid.normalizedHumanBonesRoot)
 const paint=color=>new T.MeshStandardMaterial({color,roughness:.44})
 const shell=paint(0xf3f6ff),ink=paint(0x192842),blue=paint(0x2753ed),orange=paint(0xff6932)
 const light=new T.MeshBasicMaterial({color:0x63faff})
 function part(name,mat,size,x=0,y=0,z=0,r=.04){
  const geo=typeof size==='number'?new T.SphereGeometry(size,24,16):new RoundedBoxGeometry(...size,4,r)
  const m=new T.Mesh(geo,mat)
  m.castShadow=true;m.position.set(x,y,z);b[name].add(m)
 }
 part('head',shell,[.386,.316,.324],0,.092,0,.115)
 part('head',ink,[.33,.20,.15],0,.094,.106,.075)
 part('neck',ink,.078,0,.025)
 part('upperChest',orange,[.34,.085,.251],0,.081,0,.04)
 part('chest',shell,[.336,.25,.23],0,.062,0,.089)
 part('chest',blue,[.088,.041,.025],0,.093,.114)
 part('spine',ink,[.235,.202,.18],0,.016)
 part('hips',blue,[.307,.187,.217],0,-.005,0,.078)
 for(const s of [1,-1]){
  const n=s===1?'left':'right'
  part('head',light,[.032,.079,.018],s*.072,.094,.182)
  part('head',blue,[.065,.143,.144],s*.19,.097,0,.031)
  part(n+'UpperArm',blue,.083)
  part(n+'UpperArm',shell,[.215,.122,.13],s*.149)
  part(n+'LowerArm',ink,.058)
  part(n+'LowerArm',shell,[.211,.118,.125],s*.124)
  part(n+'LowerArm',blue,[.038,.123,.128],s*.202)
  part(n+'Hand',ink,[.121,.075,.115],s*.04)
  for(const finger of ['Thumb','Index','Middle','Ring','Little']){
   for(const seg of ['Proximal','Intermediate','Distal']){
    const key=n+finger+seg,p=b[key].children[0].position
    part(key,ink,[Math.abs(p.x)+.009,.021,.021],p.x/2,0,p.z/2)
   }
  }
  part(n+'UpperLeg',ink,.078)
  part(n+'UpperLeg',shell,[.146,.34,.158],0,-.201,0,.068)
  part(n+'LowerLeg',ink,.073)
  part(n+'LowerLeg',blue,[.122,.12,.063],0,-.004,.047)
  part(n+'LowerLeg',shell,[.138,.336,.145],0,-.205,0,.058)
  part(n+'Foot',ink,[.135,.097,.232],0,-.013,.051)
  part(n+'Foot',blue,[.145,.048,.249],0,-.046,.054)
 }
 return {scene,humanoid,meta:{metaVersion:'1'},update:()=>humanoid.update()}
}
