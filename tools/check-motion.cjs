// Run after tools/build.cjs. Exercises the offline game with a stub renderer.
// Usage: node tools/check-motion.cjs [path/to/Petlya.html]
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const game = fs.readFileSync(process.argv[2] || path.join(__dirname,'../dist/Petlya.html'),'utf8');
const scripts = [...game.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
const THREE = vm.runInNewContext(scripts.shift()+'\n;THREE');
const app = scripts.pop();
const startup = app.indexOf('const fontsReady');
assert.ok(startup>0);
const noop = new Proxy(()=>noop,{get:(_,key)=>{
  if(key==='data')return new Uint8ClampedArray(512*512*4);
  if(key===Symbol.toPrimitive)return ()=>1;
  return key==='length'?0:noop;
}});
const elements = new Map();
function element(){
  const el={hidden:true,clientWidth:1280,clientHeight:720,style:{},classList:noop,
    getContext:()=>noop,dataset:{},children:[],elements:{hero:{}},querySelectorAll:()=>[]};
  return new Proxy(el,{get:(o,k)=>k in o?o[k]:noop});
}
global.document=global.window={createElement:element,querySelector(key){
  if(!elements.has(key))elements.set(key,element());
  return elements.get(key);
},addEventListener:noop,querySelectorAll:()=>[]};
global.addEventListener=global.requestAnimationFrame=noop;
global.matchMedia=()=>({matches:false});
global.devicePixelRatio=1;
const memory=new Map();
Object.defineProperty(global,'localStorage',{value:{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)}});
THREE.WebGLRenderer=function(){
  return new Proxy({shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},
    {get:(o,k)=>k in o?o[k]:noop});
};
// Inject assertions at startup so they use the same lexical scope as the game.
function test(){
  function checkRooms(){
    const rng=new Set();
    for(let t=0;t<150;t++){
     const ids=rollKeepsakes();assert.equal(ids.length,7);assert.equal(new Set(ids).size,7);
     ids.forEach(i=>rng.add(i));
    }
    assert.equal(rng.size,30);
    startNew('varya');assert.equal(subway.shop.id,'marel');pick(0);
    assert.equal(KEEPSAKES.length,30);
    const legacy={...S};delete legacy.relics;localStorage.setItem(SAVE,JSON.stringify(legacy));
    assert.ok(load());const plan=S.relics.join();assert.equal(load(),true);assert.equal(S.relics.join(),plan);
    const cache=new Map();
    function check(){
      const v=subway,id=v.shop.id;
      assert.ok(v.fits(v.x,v.z),id+' initial');
      subwayFrame(.03);
      let q=[[Math.round(v.x*5),Math.round(v.z*5)]],seen=new Set(),found={};
      for(let h=0;h<q.length;h++){
        const [x,z]=q[h],key=x+':'+z;
        if(seen.has(key))continue;
        seen.add(key);
        if(!v.fits(x/5,z/5))continue;
        v.x=x/5;v.z=z/5;shopPrompt(v);
        if(v.action)found[v.action]=[v.x,v.z];
        for(const [a,b] of [[0,1],[1,0],[0,-1],[-1,0]])q.push([x+a,z+b]);
      }
      for(const p of v.spots)assert.ok(found[p.key],id+' unreachable: '+p.key);
      cache.set(id,found);
    }
    function act(k){
      const v=subway;
      [v.x,v.z]=cache.get(v.shop.id)[k];shopPrompt(v);assert.equal(v.action,k);indoorAction();
    }
    function enter(id){
      closeDlg();if(subway)leaveMetro();
      const n=sites[id]||npc(id);
      assert.ok(bodyFits(n.x,n.y),id+' street entrance');
      enterShop(n);assert.equal(subway.shop.id,id);if(!cache.has(id))check();
    }
    check();act('register');assert.ok(dlgOpen);closeDlg();
    for(const [id,q] of Object.entries(WITNESSES)){
      enter(id);act('clue.'+id);pick(0);act('solve.'+id);pick((q.correct+1)%3);assert.ok(!S.f[id]);pick(0);act('solve.'+id);pick(q.correct);assert.ok(S.f[id]);
    }
    enter('marel');act('register');pick(1);assert.equal(S.f.marel,'stay');
    for(const id of ['books','cafe','flowers','chai','pysh','bulka']){
      enter(id);act('trade');assert.ok(dlgOpen);
      if(chronicle.offer(id).length){pick(0);if(id==='cafe')pick(0)}
    }
    assert.equal(S.f.iris,2);assert.equal(S.f.ticket,2);
    enter('isaak');act('candle');pick(0);act('listen');assert.equal(S.f.voice,1);
    enter('flat');act('tea');pick(0);act('radio');pick(1);assert.equal(S.f.voice,2);pick(0);act('up');
    check();act('lamp0');pick(0);act('rest');pick(0);assert.ok(whiteHour(H2()));
    for(const k of [1,0,2]){act('lamp'+k);pick(0);subwayFrame(.01)}
    assert.equal(S.f.voice,3);act('exit');assert.equal(subway.shop.id,'flat');assert.ok(subway.fits(subway.x,subway.z));
    enter('isaak');act('listen');pick(0);assert.equal(S.f.lida,'free');closeDlg();leaveMetro();
    for(const k of AK){giveArt(k);let before=JSON.stringify(S);giveArt(k);assert.equal(before,JSON.stringify(S))}
    assert.equal(curGoal().k,'end');save();load();assert.equal(S.f.lida,'free');
    assert.equal(S.relics.join(),plan);toggleJour();toggleJour();toggleMap();toggleMap();
    console.log('Stories, all interiors, migration and loot OK');
  }
  buildWorld(ctx);
  let seed=94582;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  S=fresh();S.px=S.py=40*T;
  initFolk();
  assert.equal(FOLK.length,94);
  for(let frame=0;frame<1800;frame++){
    if(frame===1100)S.t=123;
    for(const p of FOLK){
      const x=p.x,y=p.y;
      folkMove(p,.05);
      assert.ok(bodyFits(p.x,p.y,3.15),'pedestrian penetrated obstacle');
      p.idle=Math.hypot(p.x-x,p.y-y)<.025?p.idle+1||1:0;
      assert.ok(p.idle<40,'pedestrian stationary for two seconds');
    }
  }
  S=fresh();S.f.opening=false;S.wx='clear';paused=false;closeDlg();
  const destinations=[...doors,...METRO,...NPC.filter(n=>n.k==='shop'),npc('griffin'),npc('sphinx'),npc('chizhik')];
  for(const stop of destinations){
    const [x,y]=stop.door||[stop.x,stop.y];
    S.t=660;S.san=100;S.damp=0;S.wp={x,y};
    goalNow=curGoal();AUTO.on=true;ROUTE.t=0;P.vx=P.vy=0;
    for(let i=0;i<2000&&AUTO.on;i++){
      update(.05);
      assert.ok(bodyFits(S.px,S.py),'hero penetrated obstacle');
    }
    assert.ok(Math.hypot(S.px-x,S.py-y)<1.65*T,stop.n||stop.id);
    if(doors.includes(stop))assert.ok(curBest?.label.includes(stop.n),'Wrong entrance '+stop.n);
  }
  checkRooms();
  console.log('Walk simulation passed:',FOLK.length,'pedestrians,',destinations.length,'destinations');
}
const body=test.toString();
const source=scripts.join('\n')+'\n'+app.slice(0,startup)+body.slice(body.indexOf('{'))+'\n}';
new Function('THREE','ctx','assert',source)(THREE,noop,assert);
