// Textures for the walkable interiors. Sizes are in metres. Draw once on
// entering, then dispose them together with the room.
function decorateSalon(T,id,kit,owned){
 const {world,w,d,B,C,L,orb,post,shadow,accent,walnut,cream,gold,ink,PI}=kit;
 const museum=id==='hermitage',hotel=id==='marel',flat=id==='flat',kids=id==='library';
 const bakery=['pysh','cafe','chai','bulka'].includes(id);
 const day={value:1};
 let state=941;
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 function cloth(width,height,paint){
   const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
   const ctx=canvas.getContext('2d');paint(ctx,width,height);
   const texture=new T.CanvasTexture(canvas);texture.anisotropy=8;owned.add(texture);
   return texture;
 }
 function panel(map,x,y,z,a,b,angle=0,horizontal=false,shine=0x101010){
   const m=new T.MeshPhongMaterial({map,specular:shine,shininess:32});
   const mesh=new T.Mesh(new T.PlaneGeometry(a,b),m);
   mesh.position.set(x,y,z);mesh.rotation.set(horizontal?-PI/2:0,angle,0);
   mesh.receiveShadow=true;world.add(mesh);return m;
 }
 // Two perpendicular staves share a diagonal. Use grain along each individual
 // piece, including the short end cuts, instead of a sine across the room.
 function parquet(c,W,H){
   c.fillStyle='#35241e';c.fillRect(0,0,W,H);
   const count=32,s=W/count;
   const colors=flat?['#927054','#81664e','#957b5f','#97785b']:museum?
    ['#a8693e','#ac7748','#75412c','#bd925f','#c68a53']:['#935e3b','#815231','#9e6845','#774a31','#996843'];
   function stave(x,z,turn,len){
     c.save();c.translate(x*s,z*s);if(turn)c.rotate(PI/2);
     c.fillStyle=colors[Math.floor(random()*colors.length)];c.fillRect(.6,.55,len*s-1.2,s-1.1);
     for(let k=0;k<59;k++){
       c.fillStyle=random()>.5?'rgba(255,207,136,.084)':'rgba(31,13,12,.104)';
       const start=random()*len*s;
       c.fillRect(start,random()*(s-2)+1,random()*(len*s-start),.32+random()*1.21);
     }
     c.fillStyle='#ffe5b346';c.fillRect(1,1,len*s-2,.84);
     c.restore();
   }
   for(let j=-4;j<count;j++){
     if(flat){for(let i=-1;i<4;i++)stave(i*8+j%3*2,j,false,8);continue}
     for(let i=j-4*8;i<count+4;i+=8){stave(i,j,false,4);stave(i,j,true,4)}
   }
 }
 function rug(c,W,H){
   c.fillStyle=flat?'#6a372b':accent;c.fillRect(0,0,W,H);
   const brass='#d5ad70',dark='#30222b';
   for(const k of [6,10,24,58,66,72]){
     c.lineWidth=k===24?19:3;c.strokeStyle=k===24?dark:brass;
     c.strokeRect(k,k,W-k*2,H-k*2);
   }
   function flower(x,y,r){
     c.save();c.translate(x,y);
     for(let j=0;j<8;j++){
       c.rotate(PI/4);
       c.fillStyle=j%2?brass:'#eddbaf';
       c.beginPath();c.moveTo(0,0);c.lineTo(-r*.204,r*.56);c.lineTo(0,r);c.lineTo(r*.204,r*.56);c.fill();
     }
     c.restore();
   }
   for(let i=0;i<12;i++)for(let j=0;j<24;j++){
     if(!i||!j||i===11||j===23)flower(42+i*39,42+j*41,13);
     else if((i+j)%2===0)flower(42+i*39,42+j*41,6);
   }
   for(const y of [239,512,785]){
     c.save();c.translate(256,y);c.rotate(PI/4);
     for(const [k,color] of [[103,brass],[98,dark],[82,brass],[76,accent],[62,dark]]){
       c.fillStyle=color;c.fillRect(-k,-k,2*k,2*k);
     }
     flower(0,0,78);c.restore();
   }
   for(let j=0;j<H;j+=2){c.fillStyle='rgba(25,12,21,.17)';c.fillRect(0,j,W,1)}
 }
 function wall(c,W,H){
   c.fillStyle=museum?'#768f8c':hotel?'#c8b697':kids?'#cddccf':flat?'#b1ab89':bakery?'#d4bfa4':'#b5b59f';
   c.fillRect(0,0,W,H);
   c.strokeStyle=museum?'#516e6e66':'#513c2d37';c.lineWidth=1.5;
   for(let i=-1;i<=7;i++)for(let j=0;j<6;j++){
     const x=(j+.5)*W/6,y=(i+(j%2)*.5)*H/6;
     for(const a of [-1,1]){
       c.beginPath();c.moveTo(x,y-41);c.bezierCurveTo(x+43*a,y-22,x+43*a,y+23,x,y+41);c.stroke();
       for(let k=0;k<3;k++){
         c.beginPath();c.ellipse(x+a*(k+1)*4,y-14+k*11,3,9,a*.56,0,2*PI);c.stroke();
       }
     }
   }
   const grad=c.createLinearGradient(0,0,0,H);
   for(const [t,color]of [[0,'#23170d8a'],[.17,'#23170d00'],[.78,'#23170d00'],[1,'#23170d6a']])grad.addColorStop(t,color);
   c.fillStyle=grad;c.fillRect(0,0,W,H);
 }
 const oak=cloth(1024,1024,parquet);
 oak.wrapS=oak.wrapT=T.RepeatWrapping;oak.repeat.set(2,2.5);
 const floor=panel(oak,0,0,0,w*2,d*2,0,true,0x352b22);
 floor.bumpMap=oak;floor.bumpScale=.008;
 const floors=[floor];
 if(!museum&&!bakery)floors.push(panel(cloth(512,1024,rug),0,.011,1.29,2.05,3.89,0,true,0x030303));
 for(const m of floors){
   m.customProgramCacheKey=()=>'indoor-bounce';
   m.onBeforeCompile=s=>{
     s.uniforms.windowLight=day;
     s.vertexShader='varying vec3 floorP;\n'+s.vertexShader.replace('#include <begin_vertex>',
       '#include <begin_vertex>\nfloorP=(modelMatrix*vec4(position,1.)).xyz;');
     s.fragmentShader='varying vec3 floorP;uniform float windowLight;\n'+s.fragmentShader.replace('#include <envmap_fragment>',`
       #include <envmap_fragment>
       vec2 p=floorP.xz;
       vec2 edge=vec2(3.49,4.39)-abs(p);
       outgoingLight*=.55+.45*smoothstep(.0,.82,min(edge.x,edge.y));
       float pane=abs(p.x+(4.39-p.y)*.39);
       float light=smoothstep(.79,.97,pane)*(1.-smoothstep(2.67,2.87,pane));
       float mullion=smoothstep(.0,.116,abs(fract((pane-.90)/.56+.5)-.5));
       light*=mullion*smoothstep(-1.3,-.78,p.y)*(1.-smoothstep(2.9,3.28,p.y));
       light*=smoothstep(.016,.19,abs(p.y-.11));
       outgoingLight+=windowLight*light*(.32*diffuseColor.rgb+vec3(.047,.039,.025));
     `);
   };
 }
 const paper=cloth(512,512,wall);paper.wrapS=T.RepeatWrapping;paper.repeat.x=3;
 const wallPanels=hotel||museum||flat||kids;
 panel(paper,0,2.245,-d+.064,2*w,2.37);
 for(const a of [-1,1]){
   const x=a*(w-.068);
   panel(paper,x,2.245,0,8.8,2.37,-a*PI/2);
   for(const y of [.17,.91,1.105,3.32,3.463,3.59,3.621]){
     const color=y<1?walnut:y===1.105||y===3.32?gold:cream;
     B(color,x-a*.066,y,0,.058,.032,8.78);
     B(color,0,y,-d+.131,6.89,.032,.058);
   }
   for(let i=-3;i<=3;i++){
     const z=i*1.222;
     for(const b of [-1,1]){
       B(walnut,x-.051*a,.54,z+b*.548,.043,.72,.036);
       B(walnut,x-.051*a,.54+b*.344,z,.043,.031,1.11);
       if(wallPanels){
         B(cream,x-.021*a,2.22,z+b*.528,.036,1.924,.028);
         B(cream,x-.021*a,2.22+b*.949,z,.036,.028,1.071);
       }
     }
     if(wallPanels&&Math.abs(i)===2){
       B(walnut,x-a*.06,2.19,z,.067,.38,.129);
       B(gold,x-a*.16,2.14,z,.19,.026,.032);
       post(gold,x-a*.244,2.237,z,.027,.197);
       L('#ffdfaa',x-a*.244,2.39,z,.163,.205,.16);
       post(gold,x-a*.244,2.281,z,.126,.038);
     }
   }
   // Ceiling coving and corner mitres stay above the accessible room.
   for(const y of [3.627,3.659]){
     const t=y>3.64?.33:.23;
     B(cream,a*(w-t/2),y,0,t,.04,2*d);B(cream,0,y,a*(d-t/2),w*2,.04,t);
   }
   if(museum){
     for(const x of [1.11,2.31,3.13])B(gold,x*a,3.665,0,.048,.044,8.63);
     for(let i=0;i<4;i++)B(gold,0,3.665,a*(i+1)*1.054,6.79,.044,.048);
   }
 }
 // Plaster medallions, moulded pendants, brass sockets and opal diffusers.
 for(const [x,z] of [[-2.15,-.69],[0,-.69],[2.15,-.69],[0,2.04]]){
   for(const [r,y,c] of [[.42,3.659,cream],[.37,3.635,gold],[.35,3.622,cream],[.126,3.606,walnut]])
     post(c,x,y,z,r,.029);
   if(museum||hotel)for(let j=0;j<10;j++){
     const a=j*PI/5,u=x+Math.sin(a)*.304,v=z+Math.cos(a)*.304;
     post(gold,u,2.806,v,.014,.18);orb('#e8cead',u,2.68,v,.026,.065,.026);
   }
 }
 // A small series of river landscapes painted in canvas coordinates for
 // the in-world gilded frames. Each view has a different skyline and light.
 function river(k){
   return cloth(384,512,(c,W,H)=>{
     const sky=c.createLinearGradient(0,0,0,H);
     const palette=[['#254265','#839dac','#c8d9d7','#556e89','#142236'],['#657286','#e49461','#fac782','#98655d','#4b3033'],
       ['#727a88','#edbb85','#fac782','#687582','#263746'],['#433358','#93718b','#fda478','#61577a','#272542']];
     palette[k].forEach((v,i)=>sky.addColorStop([0,.43,.55,.58,1][i],v));
     c.fillStyle=sky;c.fillRect(0,0,W,H);
     c.fillStyle='#ffdfa0';c.beginPath();c.arc(91+72*k,188,41,0,PI*2);c.fill();
     for(let j=0;j<960;j++){
       c.fillStyle=j%2?'#fff3db12':'#41263108';c.fillRect(random()*W,random()*267,random()*96,random()*12);
     }
     for(let j=0;j<19;j++){
       const x=j*22,h=16+random()*46;
       c.fillStyle=j%3?'#383747':'#554751';c.fillRect(x,302-h,26,h);
       for(let p=0;p<5;p++){c.fillStyle='#d1884b';c.fillRect(x+random()*18,306-h+random()*h*.65,3,4)}
     }
     const tx=[218,265,110,185][k];
     c.fillStyle='#263344';c.fillRect(tx-31,208,62,79);c.beginPath();c.arc(tx,208,30,PI,PI*2);c.fill();
     c.beginPath();c.moveTo(tx-9,186);c.lineTo(tx,k===2?65:147);c.lineTo(tx+9,186);c.fill();
     if(k===0||k===3){
       c.fillStyle='#1e2a38';c.fillRect(0,264,W,14);
       for(let i=0;i<5;i++)c.fillRect(i*93,274,16,31);
       for(let i=0;i<9;i++)c.fillRect(i*49,235,3,34);
     }
     for(let j=0;j<1710;j++){
       c.fillStyle=j%2?'#ffc37e28':'#1e29364a';c.fillRect(random()*W,300+random()*211,random()*44,random()*4);
     }
     for(let j=0;j<7500;j++){
       c.fillStyle=j%2?'#15151a16':'#dfcead12';c.fillRect(random()*W,random()*H,1+random()*6,1+random()*3);
     }
   });
 }
 if(museum){
   for(const a of [-1,1])panel(river(a+1),a*2.18,1.62,-4.149,1.147,1.74);
   // Two states of the same canvas. Leave the freestanding frame empty
   // so the journal clue and the guest book resolve in the actual room.
   function sitting(empty){
     return cloth(512,512,c=>{
       const oval=(x,y,w,h,r,col)=>{
         c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,r,0,2*PI);c.fill();
       };
       const backdrop=c.createRadialGradient(208,157,17,210,211,376);
       backdrop.addColorStop(0,'#988874');backdrop.addColorStop(1,'#171d23');
       c.fillStyle=backdrop;c.fillRect(0,0,512,512);
       for(let i=0;i<7;i++)oval(410+25*i,129,29,362,.125,i%2?'#482633':'#572832');
       oval(132,315,127,213,0,'#ab7843');oval(132,315,118,205,0,'#452429');
       oval(160,401,139,52,0,'#712f31');
       for(let i=0;i<4;i++)for(let j=0;j<5;j++)oval(48+i*55,191+j*45,4,4,0,'#a47751');
       if(!empty){
         oval(157,352,111,165,-.16,'#1e2631');oval(177,480,149,109,.24,'#19212c');
         oval(149,174,55,49,0,'#311f24');oval(122,123,46,38,0,'#25191f');
         oval(177,139,54,72,-.24,'#362229');
         oval(192,157,39,53,-.29,'#c48361');oval(206,151,26,41,-.18,'#e3a47d');
         oval(163,118,53,28,-.68,'#281b20');oval(200,103,29,15,.57,'#25191f');
         oval(213,147,9,2,.23,'#41212a');oval(231,162,4,10,-.43,'#e6ad81');
         oval(219,181,8,2,-.18,'#8d4139');oval(159,164,5,8,0,'#edc487');
         for(let j=0;j<20;j++)oval(99+j*7,208+14*Math.sin(j*.156),11,14,-.3,'#dbbf92');
         oval(179,232,31,28,0,'#813740');oval(187,231,10,14,0,'#d8934f');
         oval(148,288,39,78,-.64,'#33303b');oval(229,313,78,25,-.26,'#2f2935');
         oval(281,295,14,27,-.31,'#d7b584');oval(311,278,33,12,-.51,'#df9e79');
         for(let j=0;j<4;j++)oval(340,252+j*5,22-j*2,2.8,-.43+j*.13,'#eeb78d');
       }
       c.fillStyle='#eed09b';c.font='italic 600 31px Cormorant,serif';c.fillText('Анна',387,474);
       for(let j=0;j<25000;j++){
         c.fillStyle=j%2?'#100a0f17':'#f1c69415';c.fillRect(random()*512,random()*512,2,random()*8);
       }
     });
   }
   const anna=sitting(false),chair=sitting(true),portrait=panel(anna,0,1.6,-4.125,1.91,1.84);
   day.story=flags=>{portrait.map=flags.hermitage?chair:anna};
 }
 if(hotel||bakery||flat||kids){
   for(const a of [-1,1]){
     const x=a*(w-.137),z=0;
     B(walnut,x,2.23,z,.067,1.32,.975);
     panel(river(a+1),x-a*.038,2.23,z,.825,1.158,-a*PI/2);
     for(const b of [-1,1]){
       B(gold,x-a*.042,2.23,z+b*.44,.021,1.212,.021);
       B(gold,x-a*.042,2.23+b*.6,z,.021,.021,.9);
     }
   }
 }
 if(hotel){
   // Key cabinet and inset panels on the reception desk.
   for(const a of [-1,1]){
     const x=a*2.535;
     B(walnut,x,1.74,-4.25,1.3,2.92,.15);
     panel(river(a+1),x,1.917,-4.168,1.116,1.638);
     for(const b of [-1,1]){
       B(gold,x+b*.569,1.925,-4.16,.019,1.7,.03);
       B(gold,x,1.925+b*.848,-4.16,1.155,.021,.03);
     }
     for(const i of [1,2]){
       const u=a*(i===1?.49:1.47);
       for(const b of [-1,1]){
         B(walnut,u+b*.413,.51,-1.836,.037,.702,.034);
         B(walnut,u,.51+b*.342,-1.836,.85,.024,.034);
       }
     }
   }
   for(const y of [.082,.867,.968])B(y===.867?gold:walnut,0,y,-1.817,4.47,.056,.078);
   for(const j of [-1,0,1])for(const i of [-3,-2,-1,0,1,2,3]){
     const x=i*.45,y=1.68+j*.47;
     B(cream,x,y+.154,-4.066,.125,.048,.015);
     for(let k=0;k<3;k++)B(ink,x-.028+.025*k,y+.154,-4.057,.01,.023,.005);
   }
 }
 if(kids||id==='singer'||id==='editions'){
   for(const a of [-1,1]){
     const x=a*2.28;
     B(walnut,x,1.34,-4.24,1.77,2.62,.134);
     for(let j=0;j<5;j++){
       const y=.232+j*.455;
       B(walnut,x,y,-4.06,1.77,.052,.343);
       for(let i=-8;i<=8;i++)kit.volume(x+i*.097,y+.026,-4.011);
     }
   }
 }
 return day;
}
