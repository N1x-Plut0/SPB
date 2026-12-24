// Blender character hierarchies with shared geometry for pedestrians. Local +Z faces forward.
// Each vertex stores xyz in 0.05 mm units (3 little-endian int16 values),
// a normalized signed byte normal and an unsigned byte RGB color.
const castGeometry=new Map();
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
  if(crowd)material.color.setHSL(Math.random(),.12,.88);
  function bytes(encoded){
    const raw=atob(encoded),data=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)data[i]=raw.charCodeAt(i);
    return data;
  }
  for(const [name,[parent,position,data,faces]] of Object.entries(parts)){
    const pivot=joints[name]=new THREE.Group();
    pivot.name=name;
    pivot.position.fromArray(position);
    if(parent)joints[parent].add(pivot);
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
  root.userData={
    legs:sides.map(k=>({th:joints['Thigh'+k],kn:joints['Shin'+k]})),
    arms:sides.map(k=>({sh:joints['UpperArm'+k],el:joints['Forearm'+k]})),
    hips:joints.Hips,torso:joints.Body,head:joints.Head,eyes:joints.Eyes,
    actor:id,umb,sway,ph:hero?0:Math.random()*6,hold:['street3','street7','street9'].includes(id),
    canUmb:look.umbOK!==false,stoop:!!look.stoop,gait:look.gait||1,
    customVarya:id==='varya',float:!!look.ghost
  };
  return root;
}
