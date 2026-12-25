// Blender character hierarchies with shared geometry for pedestrians. Local +Z faces forward.
// Each vertex stores xyz in 0.05 mm units (3 little-endian int16 values),
// a normalized signed byte normal and an unsigned byte RGB color.
const castGeometry=new Map();
// A sole can land on the toe or on the heel. Keep just the vertices that
// support the boot at some point in its walking/running arc.
const bootProfiles=new WeakMap();
function bootProfile(geometry){
  if(bootProfiles.has(geometry))return bootProfiles.get(geometry);
  const p=geometry.attributes.position,ids=new Set();
  for(let j=-32;j<=32;j++){
    const c=Math.cos(j*.05),s=Math.sin(j*.05);
    let low=Infinity,index=0;
    for(let i=0;i<p.count;i++){
      const h=c*p.getY(i)-s*p.getZ(i);
      if(h<low){low=h;index=i}
    }
    ids.add(index);
  }
  const profile=Array.from(ids,i=>[p.getY(i),p.getZ(i)]);
  bootProfiles.set(geometry,profile);
  return profile;
}
function makeActor(THREE,tailor,id,look){
  const parts=id==='varya'?VARYA_PARTS:CITY_CAST[id];
  const crowd=id.startsWith('street');
  const hero=!!look.hero;
  const joints={};
  const material=look.ghost?new THREE.MeshBasicMaterial({
    vertexColors:true,color:look.ghost,transparent:true,opacity:.66,depthWrite:false
  }):new THREE.MeshPhongMaterial({
    vertexColors:true, specular:0x101018, shininess:19, side:THREE.DoubleSide
  });
  const detail=[];
  function bytes(encoded){
    const raw=atob(encoded),data=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)data[i]=raw.charCodeAt(i);
    return data;
  }
  for(const [name,[parent,position,data,faces]] of Object.entries(parts)){
    const far=name.startsWith('Far');
    const pivot=far?joints[name.slice(3)]:joints[name]=new THREE.Group();
    if(!far){
      pivot.name=name;
      pivot.position.fromArray(position);
      if(parent)joints[parent].add(pivot);
    }
    if(!data)continue;
    const cacheKey=id+'/'+name;
    let geo=castGeometry.get(cacheKey);
    if(!geo){
    const view=new DataView(bytes(data).buffer),n=view.byteLength/12;
    const pos=new Float32Array(3*n),normal=new Int8Array(3*n),color=new Uint8Array(3*n);
    for(let i=0;i<n;i++){
      for(let k=0;k<3;k++){
        pos[3*i+k]=view.getInt16(12*i+2*k,true)/20000;
        normal[3*i+k]=view.getInt8(12*i+6+k);
        color[3*i+k]=view.getUint8(12*i+9+k);
      }
    }
    geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    geo.setAttribute('normal',new THREE.BufferAttribute(normal,3,true));
    geo.setAttribute('color',new THREE.BufferAttribute(color,3,true));
    geo.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(faces).buffer),1));
    if(crowd)castGeometry.set(cacheKey,geo);
    }
    if(far){
      const mesh=pivot.children.find(o=>o.isMesh);
      detail.push({mesh,near:mesh.geometry,far:geo});
      continue;
    }
    const mesh=new THREE.Mesh(geo,material);
    mesh.castShadow=!look.ghost;
    mesh.receiveShadow=true;
    pivot.add(mesh);
  }
  const root=joints.Varya||joints.Root,umb=new THREE.Group();
  root.scale.setScalar((hero?.92:.83)*(look.h||1));
  if(look.umbOK!==false&&(hero||crowd)){
    tailor.umbrella(umb,look.umb||'#28333c',hero);
    umb.position.x=.024;
    const grip=new THREE.Mesh(new THREE.CylinderGeometry(.014,.018,.234,10),
      new THREE.MeshPhongMaterial({color:0x623624}));
    grip.position.y=-1.02;
    umb.add(grip);
  }
  umb.visible=false;
  root.add(umb);
  const sides=['L','R'];
  // Let the hem follow the forward knee without moving the belt or camera.
  const hem=joints.Body.children.find(o=>o.isMesh).geometry.attributes.position;
  const lower=[];
  if(hero)for(let i=0;i<hem.count;i++){
    const y=hem.getY(i),z=hem.getZ(i);
    if(y>-.15||z<-.05)continue;
    const side=Math.max(-1,Math.min(1,hem.getX(i)*6));
    lower.push({i,side,z,weight:Math.min(1,(-y-.15)/.265)*Math.min(1,(z+.05)/.14)});
  }
  let lastStride=0;
  function sway(stride){
    if(Math.abs(stride-lastStride)<.001)return;
    lastStride=stride;
    const spread=Math.abs(stride)*.124;
    for(const v of lower){
      hem.setZ(v.i,v.z+v.weight*(spread-stride*.077*v.side));
    }
    hem.needsUpdate=true;
  }
  let distant=false;
  function faceDetail(distanceSquared){
    const next=distanceSquared>(distant?14*14:17*17);
    if(next===distant)return;
    distant=next;
    for(const d of detail)d.mesh.geometry=distant?d.far:d.near;
  }
  const legs=sides.map(k=>{
    const th=joints['Thigh'+k],kn=joints['Shin'+k];
    return {th,kn,sole:bootProfile(kn.children.find(o=>o.isMesh).geometry)};
  });
  function supportHeight(){
    let low=Infinity;
    for(const {th,kn,sole} of legs){
      const a=th.rotation.x,b=a+kn.rotation.x;
      const knee=th.position.y+Math.cos(a)*kn.position.y-Math.sin(a)*kn.position.z;
      const c=Math.cos(b),s=Math.sin(b);
      for(const [y,z] of sole)low=Math.min(low,knee+c*y-s*z);
    }
    return .001-low;
  }
  root.userData={
    legs,supportHeight,
    arms:sides.map(k=>({sh:joints['UpperArm'+k],el:joints['Forearm'+k]})),
    hips:joints.Hips,torso:joints.Body,head:joints.Head,eyes:joints.Eyes,
    actor:id,umb,sway,faceDetail,ph:hero?0:Math.random()*6,hold:['street3','street7','street9'].includes(id),
    canUmb:look.umbOK!==false,stoop:!!look.stoop,gait:look.gait||1,
    customVarya:id==='varya',float:!!look.ghost
  };
  return root;
}
