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
Object.defineProperty(global,'localStorage',{value:{getItem:()=>null,setItem(){}}});
THREE.WebGLRenderer=function(){
  return new Proxy({shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},
    {get:(o,k)=>k in o?o[k]:noop});
};
// Inject assertions at startup so they use the same lexical scope as the game.
function test(){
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
  const destinations=[...METRO,...NPC.filter(n=>n.k==='shop')];
  for(const stop of destinations){
    const [x,y]=stop.door||[stop.x,stop.y];
    S.t=660;S.san=100;S.damp=0;S.wp={x,y};
    goalNow=curGoal();AUTO.on=true;ROUTE.t=0;P.vx=P.vy=0;
    for(let i=0;i<2000&&AUTO.on;i++){
      update(.05);
      assert.ok(bodyFits(S.px,S.py),'hero penetrated obstacle');
    }
    assert.ok(Math.hypot(S.px-x,S.py-y)<1.65*T,stop.n||stop.id);
  }
  console.log('Walk simulation passed:',FOLK.length,'pedestrians,',destinations.length,'destinations');
}
const body=test.toString();
const source=scripts.join('\n')+'\n'+app.slice(0,startup)+body.slice(body.indexOf('{'))+'\n}';
new Function('THREE','ctx','assert',source)(THREE,noop,assert);
