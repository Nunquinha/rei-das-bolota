(() => {
'use strict';
const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const el = id => document.getElementById(id);
const shop = el('shop');
const welcome = el('welcome');
const minigames = el('minigames');
const basketCanvas = el('basketCanvas');
const basketContext = basketCanvas.getContext?.('2d');
let basketRound=null, returnToWelcome=false, basketInviteUntil=0, miniMode="catch", swipeFrom=null;
const basketWidth=320, basketHeight=300, basketFloor=270, basketHalfWidth=34;
const resetDialog = el('resetDialog');
const keys = new Set();
const W = 720, H = 850;
const player = {x:340,y:440};
const van = {x:612,y:533}, bagging = {x:323,y:482}, stall = {x:411,y:640};
const trees = [{x:166,y:260},{x:370,y:258},{x:236,y:378},{x:551,y:265},{x:100,y:477},{x:167,y:633},{x:324,y:575},{x:195,y:578},{x:375,y:333}];
const treeCapacity=30, regrowSeconds=45, seedSeconds=25;
const treeFallAt=new Map();
const pathStart = {x:687,y:780};
const snackStand={x:262,y:752};
const juiceStand={x:442,y:431};
const maps = [
 {name:'Pomar da família',ground:'#88b05f',edge:'#75a557',path:'#dcc18b',
  trees:[[166,260],[370,258],[236,378],[551,265],[100,477],[167,633],[324,575],[195,578],[375,333]],van:[612,533],bags:[323,482],stall:[411,640]},
 {name:'Feira do bairro',ground:'#a7b779',edge:'#8f9c62',path:'#efd29e',
  trees:[[119,268],[288,245],[191,410],[454,245],[96,545],[326,393],[290,654],[179,658],[329,318]],van:[615,473],bags:[291,489],stall:[412,625]},
 {name:'Pátio de distribuição',ground:'#8eb4a2',edge:'#6a9685',path:'#c9c8af',
  trees:[[121,265],[293,290],[115,432],[470,254],[271,442],[100,607],[308,598],[191,577],[319,364]],van:[594,438],bags:[335,456],stall:[435,628]},
 {name:'Central das Bolotas',ground:'#a0ba83',edge:'#6d9364',path:'#e7c4a0',
  trees:[[104,247],[247,246],[163,411],[374,247],[255,419],[96,580],[325,548],[182,670],[319,332]],van:[590,458],bags:[278,496],stall:[427,650]},
 {name:'Mercado Municipal',ground:'#b6a68c',edge:'#8d786a',path:'#e8d2a5',
  trees:[[120,245],[292,238],[115,395],[391,284],[228,411],[113,552],[234,583],[311,457],[418,374]],van:[592,528],bags:[275,476],stall:[424,654]},
 {name:'Porto das Bolotas',ground:'#8ba9a7',edge:'#577f83',path:'#d9c1a1',
  trees:[[108,250],[258,272],[131,383],[375,256],[245,396],[100,535],[264,570],[348,459],[383,338]],van:[601,501],bags:[303,485],stall:[432,638]}
];
function place(point,[x,y]){Object.assign(point,{x,y});}
function setMap(){
 const map=maps[stage()-1];
 map.trees.forEach((point,i)=>place(trees[i],point));
 place(van,map.van);place(bagging,map.bags);place(stall,map.stall);
}
const hires = [
 ['harvest','Sogra','Colhe laranjas',42,'ajudante-colheita'],
 ['pack','Vó de verde','Enche os saquinhos',58,'vo-colete-verde'],
 ['carry','Vô da camisa listrada','Leva os sacos até a van',78,'vo-transporte'],
 ['stock','Vô de jaqueta azul','Aumenta a capacidade e repõe a banca',105,'vo-jaqueta-azul'],
 ['sales','Vó dos óculos','Atende os fregueses',135,'vo-balcao'],
 ['special','Sogra fantasiada','A versão especial colhe o dobro por viagem',195,'ajudante-especial'],
 ['nails','Cirda','Colhe devagar e às vezes derruba um pé com as unhas',145,'cirda']
];
const vanPaints={
 'paint-white':{name:'Branca original',price:0,body:'#fffdf2',roof:'#fcf8e8',trim:'#d5dfde',stripe:'#83a46c'},
 'paint-orange':{name:'Laranja Bolota',price:160,body:'#ffa13d',roof:'#ffd18a',trim:'#d17b32',stripe:'#fff0b0'},
 'paint-green':{name:'Verde Pomar',price:220,body:'#68a269',roof:'#afd28e',trim:'#40754e',stripe:'#ffcd66'},
 'paint-blue':{name:'Azul da Feira',price:300,body:'#61a0c1',roof:'#acd6e4',trim:'#426d8d',stripe:'#ffdb83'},
 'paint-parking':{name:'Dourada da Garagem',price:0,body:'#db9f39',roof:'#ffdc81',trim:'#9a662a',stripe:'#fff0b8'}
};
function selectedPaint(){return state.paint||'paint-white';}
function ownsPaint(id){return id==='paint-white'||!!state.owned[id];}
const staffUpgrades = {
 'staff-harvest':['Tesoura de colheita','Sua sogra colhe mais laranjas por viagem',80,'harvest'],
 'staff-pack':['Bancada dupla','Mais sacos por rodada e menos cochilos',105,'pack'],
 'staff-carry':['Carrinho reforçado','O vô listrado carrega mais sacos por viagem',135,'carry'],
 'staff-stock':['Prateleiras da van','O vô de azul ganha espaço na van e na banca',150,'stock'],
 'staff-sales':['Caderninho de pedidos','Atendimento mais rápido e menos cochilos',165,'sales'],
 'staff-nails':['Cesta da Cirda','A Cirda traz mais laranjas por viagem',95,'nails']
};
function staffLevel(role){
 return upgradeLevel('staff-'+(role==='special'?'harvest':role));
}
function staffAvailable(role){
 return role==='harvest'?(!!state.owned.harvest||!!state.owned.special):!!state.owned[role];
}
const items = [
 ['shop','Abrir a vendinha','Receba seus primeiros fregueses',24],
 ['juicer','Espremedor de laranja','Prepare suco no Mercado Municipal e no Porto',1250],
 ['juicePack','Vó de verde no suco','A vó prepara os copos quando tem pedido',780],
 ['juiceStock','Vô de azul no suco','O vô abastece a estação com laranjas',720],
 ['snackTray','Bandeja de lanches','Leve 5 lanches no nível 1 e 8 no nível 2',190],
 ['snackClerk','Atendente da Vieiras Burguer','Seu boneco de avental atende os pedidos de lanche sozinho',320],
 ['coffee','Cafezinho da equipe','Por 60 s a equipe anda mais rápido e não começa novos cochilos',65],
 ['van','Melhorar a van','Aumenta a capacidade em 50 laranjas por nível',68],
 ['plant','Plantar laranjeira','Plante um pé novo. Primeira safra em 25 s.',36],
 ['playerSpeed','Passo do patrão','Aumenta a velocidade do seu sogro',20],
 ['teamSpeed','Ritmo da equipe','Aumenta a velocidade dos ajudantes',32],
 ['cart','Carrinho de mão','Leve até 5 sacos por viagem',1150],
 ['irrigation','Irrigação do pomar','As laranjas rebrotam em 30 segundos',1700],
 ...hires,
 ...hires.filter(([id])=>['harvest','pack','carry','sales'].includes(id)).map(([id,name,desc,price])=>['extra-'+id,'Reforço • '+name,desc,price]),
 ...Object.entries(vanPaints).map(([id,paint])=>[id,paint.name,"Pintura da van",paint.price])
];
const sprites = {};
const tint = {
 fregues: [36,18,207], freguesa:[43,15,343],
 'ajudante-colheita':[49,12,187], 'vo-jaqueta-azul':[222,48,200],
 'vo-colete-verde':[162,45,150], 'vo-transporte':[320,75,270]
};
for (const id of ['protagonista','fregues','freguesa','freguesa-roupa-verde','irmas-metralha','vendedor-burguer','vo-verde-suco','vo-azul-suco',...hires.map(h=>h[4])]) {
 const img = new Image();
 sprites[id] = img;
 img.onload = () => {
  if (!tint[id]) return;
  const layer = document.createElement('canvas');
  layer.height = 250;
  layer.width = Math.round(img.width * 250 / img.height);
  const paint = layer.getContext('2d',{willReadFrequently:true});
  paint.drawImage(img,0,0,layer.width,layer.height);
  try {
   const pixels = paint.getImageData(0,0,layer.width,layer.height);
   const [source,tolerance,target] = tint[id];
   for(let y=64;y<137;y++) for(let x=0;x<layer.width;x++){
    const i=4*(y*layer.width+x), [r,g,b]=pixels.data.subarray(i,i+3);
    const max=Math.max(r,g,b), min=Math.min(r,g,b), d=max-min;
    if(d<22 || pixels.data[i+3]<70) continue;
    const hue=((max===r?(g-b)/d:max===g?2+(b-r)/d:4+(r-g)/d)*60+360)%360;
    const gap=(hue-source+540)%360-180;
    if(Math.abs(gap)>tolerance || (hue<44 && r>b && x<layer.width*.31)) continue;
    const nh=((target+gap*.24+360)%360)/60, mid=d*(1-Math.abs(nh%2-1));
    const rgb=[[d,mid,0],[mid,d,0],[0,d,mid],[0,mid,d],[mid,0,d],[d,0,mid]][Math.floor(nh)];
    rgb.forEach((v,k)=>pixels.data[i+k]=v*.76+min*.83);
   }
   paint.putImageData(pixels,0,0);
   sprites[id]=layer;
  } catch {}
 };
 img.src = (window.gameAssets || {})[id] || 'assets/'+id+'.png'+(id==='cirda'?'?v=35':'');
}
const empty = {difficulty:"easy",snacks:0,juice:0,juiceFruit:0,cash:0,fruit:0,bags:0,stock:0,counter:0,served:0,total:0,loose:0,ready:0,owned:{}};
let state = structuredClone(empty);
try { const saved=JSON.parse(localStorage.getItem('rei-das-bolota-v1')); if(saved) state={...state,...saved}; } catch {}
let orchard = trees.map((_,i)=>{
 const saved=state.orchard?.[i];
 return saved?{...saved}:{fruit:i<3?treeCapacity:0,time:0};
});
state.orchard=orchard;
function planted(){return Math.min(maps.length,Number(state.owned.plant)||0);}
function activeTrees(){return trees.slice(0,3+planted());}
function harvest(tree,wanted){
 const patch=orchard[trees.indexOf(tree)];
 const amount=Math.min(patch.fruit,wanted);
 if(!amount)return 0;
 patch.fruit-=amount;
 if(!patch.fruit)patch.time=state.owned.irrigation?30:regrowSeconds;
 return amount;
}
function save(){try{localStorage.setItem('rei-das-bolota-v1',JSON.stringify(state));}catch{}}
const phaseUnlocks=[['harvest'],['pack','carry','stock','sales','special'],['extra-harvest','extra-pack','extra-carry','extra-sales'],[],['cart'],['irrigation']];
function phaseProgress(phase){
 const required=['van','plant','playerSpeed','teamSpeed'].map(id=>Number(state.owned[id])>=phase);
 required.push(...phaseUnlocks[phase-1].map(id=>!!state.owned[id]));
 if(phase===1)required.push(!!state.owned.shop);
 return {done:required.filter(Boolean).length,total:required.length};
}
function stage(){
 for(let phase=1;phase<maps.length;phase++){
  const progress=phaseProgress(phase);
  if(progress.done<progress.total)return phase;
 }
 return maps.length;
}
function unlockStage(id){
 if(['juicer','juicePack','juiceStock'].includes(id))return 5;
 if(id==='snackTray')return 2+Math.min(1,upgradeLevel(id));
 if(id==='nails'||id==='snackClerk')return 2;
 const index=phaseUnlocks.findIndex(roles=>roles.includes(id));
 return index<0?1:index+1;
}
const extraRoles=['harvest','pack','carry','sales'];
function hiredCount(id){
 if(id==='harvest'&&state.owned.special)return Number(!!state.owned['extra-harvest']);
 return Number(!!state.owned[id])+Number(!!state.owned['extra-'+id]);
}
const speedUpgrades=['playerSpeed','teamSpeed'];
const leveledUpgrades=['van',...speedUpgrades];
function upgradeLevel(id){return Number(state.owned[id])||0;}
const difficultyModes = {
 relaxed:{prices:[.85,1.2,1.65,2.4,2.5,2.6],patience:75,manualPay:12,autoPay:8,speed:96,workTime:.65},
 easy:{prices:[1,1.45,2.1,3,3.1,3.2],patience:50,manualPay:10,autoPay:5,speed:88,workTime:.85},
 hard:{prices:[1.15,1.9,3.15,4.25,4.35,4.45],patience:30,manualPay:8,autoPay:3,speed:72,workTime:1.2},
 ruthless:{prices:[1.4,2.45,4,5.5,5.6,5.7],patience:23,manualPay:6,autoPay:2,speed:65,workTime:1.45}
};
function difficulty(){return difficultyModes[state.difficulty]||difficultyModes.easy;}
function quote(id,base){
 const phase=stage()-1;
 const multiplier=1.35*difficulty().prices[phase]*[1.15,1.25,1.34,1.42,1.5,1.55][phase];
 if(id==='snackTray')return Math.round(base*difficulty().prices[phase]*(1+upgradeLevel(id)));
 if(id==='snackClerk')return Math.round(base*difficulty().prices[phase]);
 if(['juicer','juicePack','juiceStock'].includes(id))return Math.round(base*difficulty().prices[phase]/3);
 if(staffUpgrades[id])return Math.round(base*multiplier*(1+upgradeLevel(id)*.8));
 if(id==='plant')return Math.round((base+24*planted())*multiplier*(1.5+.2*planted()));
 if(leveledUpgrades.includes(id))return Math.round(base*1.8**Math.min(3,upgradeLevel(id))*multiplier*(1.5+.2*upgradeLevel(id)));
 return Math.round(base*(id.startsWith('extra-')?1.65*multiplier:hires.some(h=>h[0]===id)?multiplier:1));
}
function canBuy(id,base){
 if(vanPaints[id])return selectedPaint()!==id&&(ownsPaint(id)||(id!=='paint-parking'&&state.cash>=base));
 if(staffUpgrades[id])return staffAvailable(staffUpgrades[id][3])&&upgradeLevel(id)<2&&state.cash>=quote(id,base);
 if(id==='coffee')return !(state.coffee>0)&&state.cash>=base&&hires.some(([role])=>hiredCount(role)>0);
 const phase=stage();
 if(state.cash<quote(id,base)||phase<unlockStage(id))return false;
 if((id==='juicePack'||id==='juiceStock')&&!state.owned.juicer)return false;
 if(id==='snackTray')return upgradeLevel(id)<2;
 if(id==='plant')return planted()<phase;
 if(leveledUpgrades.includes(id)){
  return upgradeLevel(id)<phase&&(id!=='teamSpeed'||hires.some(([role])=>hiredCount(role)>0));
 }
 return !state.owned[id];
}
function capacity(){return 80+50*upgradeLevel('van')+30*(!!state.owned.stock)+20*staffLevel('stock');}
setMap();
const workers = {};
for (const [id] of hires) workers[id]=[0,1].map(slot=>({x:van.x-slot*26,y:van.y+slot*14,step:0,t:0,walk:false,mealClock:0,hungryAt:65+Math.random()*36}));
const customers = [];
const salesLines=['Terrivê','Nossa tá uma BOOLA'];
let nextSalesLine=28, salesLineIndex=0, speech=null;
const playerLines=['Quando vi já estava Rico','Ahhhh pela mor de Deus','Amariiiirrrdooooo.','SHALOM'];
let nextPlayerLine=10, playerLineIndex=0, playerSpeech=null;
const harvestLines=['Fica a vontadee.','Aiii que belezinhaaa.','ALEEEE'];
let nextHarvestLine=22, harvestLineIndex=0, harvestSpeech=null;
const cirdaLines=['Aiiii Ingrid','Vouu fazer unha ai ai','Vou ficar sozinha aqui, como vou lavar roupas.','Ningueeeem me entende.'];
let nextCirdaLine=25, cirdaLineIndex=0, cirdaSpeech=null;
const stockLines=['Vammooo Loé','Vaii curintia.'];
let nextStockLine=34, stockLineIndex=0, stockSpeech=null;
const packLines=['Vou na Academiaaa:','Passo Renew pra ficar novinha.'];
let nextPackLine=40, packLineIndex=0, packSpeech=null;
const carryLines=['Tá nascendo matinho bora tirar','Queeeem?????'];
let nextCarryLine=46, carryLineIndex=0, carrySpeech=null;
let recentCash=0, cashUntil=0;
let next=0, sequence=0, elapsed=0, nextSpeechAt=10+Math.random()*5, notice='', noticeAt=0, playerWalk=false, facing=1, action=0;
function speechReady(){return elapsed>=nextSpeechAt;}
function scheduleSpeech(){
 nextSpeechAt=elapsed+11+Math.random()*7;
 return elapsed+25+Math.random()*16;
}
function customerSpeech(customer,text){
 if(!speechReady()||Math.random()>=.5)return;
 scheduleSpeech();
 customer.speech={text,until:elapsed+4};
}
function say(message){notice=message;noticeAt=elapsed+2.8;}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
function move(p,target,speed,dt){
 const d=dist(p,target), step=speed*dt;
 if(d<=step){p.x=target.x;p.y=target.y;return true;}
 p.x+=(target.x-p.x)*step/d; p.y+=(target.y-p.y)*step/d; return false;
}
function earn(amount){
 state.cash+=amount;
 recentCash=(elapsed<cashUntil?recentCash:0)+amount;
 cashUntil=elapsed+2;
}
function depositReward(automatic){
 if(!state.owned.shop)return 12;
 return automatic?difficulty().autoPay:difficulty().manualPay;
}
function deposit(automatic=false){
 if(state.stock+10>capacity()) return false;
 state.stock+=10;earn(depositReward(automatic));state.total++;return true;
}
function bagLimit(){return state.owned.cart?5:3;}
function restock(){const n=Math.max(0,Math.min(state.stock,([40,40,40,60,80,100][stage()-1])+10*staffLevel('stock')-state.counter));state.stock-=n;state.counter+=n;return n;}
function customerPatience(){return difficulty().patience;}
function queuePosition(index){
 return {x:stall.x+44+index*54,y:stall.y+45+index*20};
}
function orderSize(index, served){
 const sizes=stage()===6?[40,60,75,85,90]:stage()===5?[25,40,60,55,70]:stage()===4?[15,30,45,20,50]:served>=6?[10,25,15,35,40]:served>=2?[10,15,8,20,30]:[6,8,4,10,5];
 return sizes[index%sizes.length];
}
let saleAudio;
function unlockSaleAudio(){
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!Audio)return;
 try {
  saleAudio ||= new Audio();
  if(saleAudio.state==='suspended'||saleAudio.state==='interrupted')saleAudio.resume().catch(()=>{});
 } catch {}
}
addEventListener('pointerdown',unlockSaleAudio,{passive:true});
addEventListener('pointerup',unlockSaleAudio,{capture:true,passive:true});
addEventListener('touchend',unlockSaleAudio,{capture:true,passive:true});
addEventListener('click',unlockSaleAudio,{capture:true});
addEventListener('keydown',unlockSaleAudio);
function saleChime(){
 if(saleAudio?.state!=='running')return;
 const start=saleAudio.currentTime;
 for(const [frequency,delay] of [[1047,0],[1568,.07]]){
  const at=start+delay, tone=saleAudio.createOscillator(), volume=saleAudio.createGain();
  tone.type='triangle';
  tone.frequency.value=frequency;
  volume.gain.setValueAtTime(.001,at);
  volume.gain.exponentialRampToValueAtTime(.09,at+.012);
  volume.gain.exponentialRampToValueAtTime(.001,at+.22);
  tone.connect(volume).connect(saleAudio.destination);
  tone.start(at);tone.stop(at+.23);
 }
}
function juiceOpen(){return stage()>=5&&!!state.owned.juicer;}
function availableJuiceFruit(){return state.juiceFruit+state.stock+state.counter;}
function takeJuiceFruit(amount){
 const reserve=Math.min(state.juiceFruit,amount);
 const stock=Math.min(state.stock,amount-reserve);
 state.juiceFruit-=reserve;state.stock-=stock;state.counter-=amount-reserve-stock;
}
function juiceBatch(){
 return Math.min(2,12-state.juice,Math.floor(availableJuiceFruit()/3));
}
function makeJuice(){
 const batch=juiceBatch();
 if(!juiceOpen()||batch<=0)return false;
 takeJuiceFruit(batch*3);
 state.juice+=batch;
 say(batch===1?'1 copo de suco pronto.':batch+' copos de suco prontos.');save();return true;
}
function sell(){
 const c=customers.find(v=>!v.leaving&&!v.snackTrip);
 if(!c || !c.arrived || (c.juice?state.juice:state.counter)<c.order) return false;
 if(c.juice)state.juice-=c.order;
 else state.counter-=c.order;
 state.quickSales=(c.waiting||0)<=customerPatience()*.4?(state.quickSales||0)+1:0;
 const bonus=state.quickSales>=3?15+stage()*5:0;
 if(bonus)state.quickSales=0;
 const payment=c.order*(c.juice?12:3);
 earn(payment+bonus);state.served++;c.leaving=true;
 if(c.kind==='freguesa')customerSpeech(c,'Cartaozinhooo');
 saleChime();say(bonus?'Gorjeta por 3 atendimentos rápidos! +R$ '+bonus:(c.juice?'Suco vendido!':'Pedido entregue!')+' +R$ '+payment);save();return true;
}
const grandparents=['pack','carry','stock','sales'];
const breakCorners=[{x:74,y:730},{x:654,y:323},{x:79,y:328},{x:652,y:724}];
const distracted=new Map();
let nextBreakAt=18;
function napChance(role){
 return role==='pack'||role==='sales'?[1,.6,.25][staffLevel(role)]:1;
}
function updateBreak(dt){
 for(const [worker,corner] of distracted){
  worker.walk=!move(worker,corner,82,dt);
  if(!worker.walk&&dist(player,worker)<54){
   worker.t=0;
   distracted.delete(worker);
   say('De volta ao trabalho!');
  }
 }
 if(state.coffee>0)return;
 const available=grandparents.filter(id=>hiredCount(id)>0&&!distracted.has(workers[id][0]));
 if(!available.length||!grandparents.some(id=>hiredCount(id)>0)){nextBreakAt=elapsed+18;return;}
 if(elapsed<nextBreakAt)return;
 const role=available[Math.floor(Math.random()*available.length)];
 nextBreakAt=elapsed+16+Math.random()*13;
 if(Math.random()>=napChance(role))return;
 const occupied=new Set(distracted.values());
 const free=breakCorners.filter(corner=>!occupied.has(corner));
 distracted.set(workers[role][0],free[Math.floor(Math.random()*free.length)]);
 say(hires.find(([id])=>id===role)[1]+' se distraiu. Chegue perto para chamar!');
}
function collectForTeam(tree,id){
 const patch=orchard[trees.indexOf(tree)];
 const room=80-state.loose;
 if(id==='nails'&&patch.fruit>0&&patch.fruit<=room&&Math.random()<.16){
  state.loose+=harvest(tree,patch.fruit);
  patch.time=70;patch.stump=true;treeFallAt.set(tree,elapsed);
  basketInviteUntil=elapsed+12;
  say('A Cirda derrubou um pé!');
  playerSpeech={text:'Corta essa unha Beatriz pela Mor de Deus!!',until:elapsed+4};
  nextPlayerLine=scheduleSpeech();
  harvestSpeech=cirdaSpeech=stockSpeech=packSpeech=carrySpeech=speech=null;
  if(patrol)patrol.speech=null;
  for(const customer of customers)customer.speech=null;
  save();
  return;
 }
 const yieldPerTrip=(id==='special'?20:id==='nails'?8:10)+4*staffLevel(id);
 state.loose+=harvest(tree,Math.min(room,yieldPerTrip));
}
function packHarvest(limit=8){
 const bags=Math.min(limit,8-state.ready,Math.floor(state.loose/10));
 state.loose-=10*bags;
 state.ready+=bags;
}
function takeReadyBag(){
 state.ready--;
 if(!state.owned.pack)packHarvest();
}
function clearHarvestOverflow(worker,dt){
 if(state.loose<80||!state.ready||state.stock+10>capacity()){
  worker.overflow=null;
  return false;
 }
 const delivering=worker.overflow==='van';
 const target=delivering?van:bagging;
 worker.walk=!move(worker,target,difficulty().speed+24*upgradeLevel('teamSpeed'),dt);
 if(!worker.walk){
  if(delivering){
   if(deposit(true))takeReadyBag();
   if(state.loose>=80&&state.ready<8)packHarvest();
   worker.overflow=null;
   save();
  }else worker.overflow='van';
 }
 return true;
}
const patrolLines=['Somos as irmãs Metralha','Cirda e Hirda No embate.'];
let patrol=null, nextPatrolAt=39, patrolLineIndex=0;
function updatePatrol(dt){
 if(!patrol){
  if(elapsed>=nextPatrolAt){
   patrol={x:692,y:787,step:0,route:[
    {x:622,y:707},{x:van.x-9,y:van.y+36},{x:630,y:345},
    {x:464,y:268},{x:418,y:431},{x:527,y:739},{x:692,y:787}
   ]};
  }
  return;
 }
 const destination=patrol.route[patrol.step];
 if(move(patrol,destination,118,dt)&&++patrol.step===patrol.route.length){
  patrol=null;
  nextPatrolAt=elapsed+55+Math.random()*40;
 }
}
function snackLimit(){return [3,5,8][upgradeLevel("snackTray")]??3;}
function snackPrice(){return state.difficulty==='hard'||state.difficulty==='ruthless'?18:12;}
function snackStandOpen(){return state.owned.shop||hires.some(([id])=>hiredCount(id)>0);}
function canVisitSnackStand(){return snackStandOpen()&&dist(player,snackStand)<64;}
function buySnack(){
 if(!canVisitSnackStand()||state.snacks>=snackLimit()||state.cash<snackPrice())return;
 state.cash-=snackPrice();state.snacks++;
 say('Lanche comprado. Chegue perto do ajudante com fome.');
 save();hud();
}
let nextSnackOfferAt=60;
const snackQueuePosition={x:snackStand.x+58,y:snackStand.y+34};
function updateSnackCustomer(customer,dt){
 if(!move(customer,snackQueuePosition,116,dt))return;
 customer.snackWait=(customer.snackWait||0)+dt;
 if(canVisitSnackStand()||(state.owned.snackClerk&&customer.snackWait>=2)){
  earn(snackPrice());saleChime();
  customer.snackTrip=false;customer.arrived=false;
  say('Lanche vendido! +R$ '+snackPrice());save();
 }else if(customer.snackWait>=customerPatience()){
  customer.snackTrip=false;customer.leaving=true;customer.arrived=false;
  customer.angry=true;customer.speech=null;
  say('O freguês foi embora sem o lanche!');
 }
}
function workerHunger(worker,dt){
 worker.mealClock+=dt;
 let hunger=worker.mealClock-worker.hungryAt;
 if(hunger>=0&&state.snacks&&dist(player,worker)<49){
  state.snacks--;worker.mealClock=0;worker.hungryAt=68+Math.random()*30;
  say('Lanche entregue!');save();hunger=-1;
 }
 return hunger;
}
function workPace(hunger){
 if(hunger<0)return 1;
 if(hunger<15)return .73;
 if(hunger<30)return .43;
 return 0;
}
function juiceDuty(id,worker,pace,dt){
 if(!juiceOpen())return false;
 const order=customers.find(c=>!c.leaving&&!c.snackTrip);
 if(!order?.juice||state.juice>=order.order||availableJuiceFruit()<3){
  worker.juiceTrip=false;worker.juiceWork=0;
  return false;
 }
 const speed=(difficulty().speed+24*upgradeLevel('teamSpeed'))*pace;
 if(id==='pack'&&state.owned.juicePack){
  worker.walk=!move(worker,juiceStand,speed,dt);
  if(!worker.walk){
   worker.juiceWork=(worker.juiceWork||0)+dt*pace;
   if(worker.juiceWork>=1.4){makeJuice();worker.juiceWork=0;}
  }
  return true;
 }
 if(id==='stock'&&state.owned.juiceStock&&state.juiceFruit<6&&state.stock>=3){
  const target=worker.juiceTrip?{x:juiceStand.x+45,y:juiceStand.y+12}:van;
  worker.walk=!move(worker,target,speed,dt);
  if(!worker.walk){
   if(worker.juiceTrip){
    const fruit=Math.min(6,state.stock,12-state.juiceFruit);
    state.stock-=fruit;state.juiceFruit+=fruit;save();
   }
   worker.juiceTrip=!worker.juiceTrip;
  }
  return true;
 }
 worker.juiceTrip=false;
 return false;
}
function update(dt){
 elapsed+=dt;
 if(state.coffee>0)state.coffee=Math.max(0,state.coffee-dt);
 updatePatrol(dt);
 const harvestRole=state.owned.special?'special':'harvest';
 const dialogueTurn=speechReady()?[
  ['patrol',nextPatrolAt,patrol?.step>=1&&!patrol.spoken],['player',nextPlayerLine,true],['cirda',nextCirdaLine,state.owned.nails],['harvest',nextHarvestLine,state.owned[harvestRole]],
  ['stock',nextStockLine,state.owned.stock&&!distracted.has(workers.stock[0])],['pack',nextPackLine,state.owned.pack&&!distracted.has(workers.pack[0])],
  ['carry',nextCarryLine,state.owned.carry&&!distracted.has(workers.carry[0])],['sales',nextSalesLine,state.owned.sales&&!distracted.has(workers.sales[0])]
 ].filter(([,due,active])=>active&&elapsed>=due).sort((a,b)=>a[1]-b[1])[0]?.[0]:null;
 if(dialogueTurn==='patrol'){
  patrol.spoken=true;
  patrol.speech={text:patrolLines[patrolLineIndex++%patrolLines.length],until:elapsed+4};
  scheduleSpeech();
 }
 if(dialogueTurn==='player'){
  playerSpeech={text:playerLines[playerLineIndex++%playerLines.length],until:elapsed+4};
  nextPlayerLine=scheduleSpeech();
 }
 if(dialogueTurn==='cirda'){
  cirdaSpeech={worker:workers.nails[0],text:cirdaLines[cirdaLineIndex++%cirdaLines.length],until:elapsed+4};
  nextCirdaLine=scheduleSpeech();
 }
 if(dialogueTurn==='harvest'){
  harvestSpeech={worker:workers[harvestRole][0],text:harvestLines[harvestLineIndex++%harvestLines.length],until:elapsed+4};
  nextHarvestLine=scheduleSpeech();
 }
 if(dialogueTurn==='stock'){
  stockSpeech={worker:workers.stock[0],text:stockLines[stockLineIndex++%stockLines.length],until:elapsed+4};
  nextStockLine=scheduleSpeech();
 }
 if(dialogueTurn==='pack'){
  packSpeech={worker:workers.pack[0],text:packLines[packLineIndex++%packLines.length],until:elapsed+4};
  nextPackLine=scheduleSpeech();
 }
 if(dialogueTurn==='carry'){
  carrySpeech={worker:workers.carry[0],text:carryLines[carryLineIndex++%carryLines.length],until:elapsed+4};
  nextCarryLine=scheduleSpeech();
 }
 if(dialogueTurn==='sales'){
  speech={worker:workers.sales[0],text:salesLines[salesLineIndex++%salesLines.length],until:elapsed+4};
  nextSalesLine=scheduleSpeech();
 }
 for(const patch of orchard.slice(0,3+planted())){
  if(patch.time<=0)continue;
  patch.time=Math.max(0,patch.time-dt);
  if(patch.time===0){patch.fruit=treeCapacity;delete patch.seed;delete patch.stump;}
 }
 let dx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
 let dy=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
 if(stick){dx=(stick.x-stick.sx)/40;dy=(stick.y-stick.sy)/40;}
 const mag=Math.hypot(dx,dy);
 playerWalk=mag>.09;
 if(playerWalk){
  const speed=140+40*upgradeLevel("playerSpeed");
  player.x=Math.max(38,Math.min(686,player.x+dx/Math.max(1,mag)*speed*dt));
  player.y=Math.max(168,Math.min(792,player.y+dy/Math.max(1,mag)*speed*dt));
  if(Math.abs(dx)>.09) facing=Math.sign(dx);
 }
 updateBreak(dt);
 if(!state.owned.pack&&state.loose>=10&&state.ready<8)packHarvest();
 for(const [id] of hires){
  for(let slot=0;slot<hiredCount(id);slot++){
  const a=workers[id][slot];
  const pace=workPace(workerHunger(a,dt));
  if(distracted.has(a))continue;
  if(!pace){a.walk=false;continue;}
  if(slot===0&&juiceDuty(id,a,pace,dt))continue;
  const collects=id==='harvest'||id==='special'||id==='nails';
  if(collects&&a.step===0){
   if(clearHarvestOverflow(a,dt*pace))continue;
   const available=activeTrees().filter(tree=>orchard[trees.indexOf(tree)].fruit>0);
   if(!available.length||state.loose>=80){a.walk=false;continue;}
   if(!available.includes(a.tree))a.tree=available.reduce((near,tree)=>dist(a,tree)<dist(a,near)?tree:near);
  }
  const activeTree=a.tree||trees[slot];
  const stops={harvest:[activeTree,bagging],special:[activeTree,bagging],nails:[activeTree,bagging],pack:[bagging,{x:bagging.x+40,y:bagging.y+9}],carry:[bagging,{x:van.x+33,y:van.y+34}],stock:[{x:van.x+29,y:van.y+23},{x:stall.x+15,y:stall.y-56}],sales:[{x:stall.x-82,y:stall.y-28},{x:stall.x-54,y:stall.y+15}]}[id];
  const stop=stops[a.step], target={x:stop.x-slot*25,y:stop.y+slot*13};
  a.walk=!move(a,target,(difficulty().speed+24*upgradeLevel("teamSpeed"))*(id==="nails"?.72:1)*(state.coffee>0?1.28:1)*pace,dt);
  if(a.walk){a.t=0;continue;}
  a.t+=dt*pace;
  const harvestDelay=a.step===0&&(id==='harvest'||id==='special')?2.3:0;
  if(a.t<difficulty().workTime/(id==="sales"?1+.55*staffLevel(id):1)+(id==="nails"?.9:0)+harvestDelay) continue;
  a.t=0;a.step=1-a.step;
  if(a.step!==0){
   if(collects)collectForTeam(activeTree,id);
   continue;
  }
  if(collects){
   a.tree=null;
   if(!state.owned.pack)packHarvest();
  }
  if(id==='pack')packHarvest(1+staffLevel(id));
  if(id==='carry'&&state.ready){
   let delivered=0;
   for(let bag=0;bag<1+staffLevel(id)&&state.ready&&deposit(true);bag++){
    takeReadyBag();delivered++;
   }
   if(delivered)save();
  }
  if(id==='stock') restock();
  if(id==='sales') sell();
  }
 }
 if(state.owned.shop){
  next-=dt;
  if(next<=0&&customers.filter(c=>!c.leaving).length<4){
   const people=['fregues','freguesa'];
   const juice=juiceOpen()&&sequence%5===2;
   customers.push({...pathStart,kind:people[sequence%people.length],outfit:sequence%4===3?'freguesa-roupa-verde':null,order:juice?(stage()===6?4:3):orderSize(sequence,state.served),juice,wantsSnack:!juice&&sequence%3===1,leaving:false,arrived:false});
   sequence++;next=4;
  }
  let spot=0;
  for(let i=0;i<customers.length;i++){
   const c=customers[i];
   if(c.snackTrip){updateSnackCustomer(c,dt);continue;}
   const target=c.leaving?pathStart:queuePosition(spot++);
   c.arrived=move(c,target,c.leaving?138:116,dt);
   if(!c.leaving&&c.arrived&&spot===1&&c.wantsSnack&&elapsed>=nextSnackOfferAt&&!customers.some(other=>other.snackTrip)){
    c.wantsSnack=false;c.snackTrip=true;c.arrived=false;c.speech=null;
    nextSnackOfferAt=elapsed+60+Math.random()*25;
    continue;
   }
   if(!c.leaving&&c.arrived&&spot===1&&!c.greeted){
    c.greeted=true;
    if(c.kind==='fregues')customerSpeech(c,'Da um desconto ai Sogrão');
   }
   if(!c.leaving&&c.arrived&&spot===1){
    c.waiting=(c.waiting||0)+dt;
    if(c.waiting>=customerPatience()){
     c.leaving=true;c.angry=true;c.arrived=false;c.speech=null;state.quickSales=0;
     say('O freguês cansou de esperar!');
    }
   }
   if(c.leaving&&c.arrived){customers.splice(i,1);i--;}
  }
 }
 action-=dt;
 if(action>0) return;
 const tree=activeTrees().filter(p=>dist(player,p)<63).sort((a,b)=>dist(player,a)-dist(player,b))[0];
 const patch=tree&&orchard[trees.indexOf(tree)];
 if(patch?.stump&&elapsed-(treeFallAt.get(tree)??-Infinity)>=.8){
  delete patch.stump;treeFallAt.delete(tree);patch.seed=true;patch.time=Math.min(patch.time,seedSeconds);
  say('Muda replantada!');save();action=.4;
 }else if(tree&&state.bags<bagLimit()&&harvest(tree,1)){
  state.fruit++;
  if(state.fruit===10){state.fruit=0;state.bags++;say('Saquinho cheio! Leve até a van.');save();}
  action=.13;
 }else if(dist(player,van)<75){
  if(state.bags&&deposit()){state.bags--;say('Saquinho carregado! +R$ '+depositReward(false));save();}
  else if(state.bags) say('Van cheia! Leve laranjas para a banca.');
  action=.42;
 }else if(dist(player,bagging)<47&&state.ready&&state.bags<bagLimit()){
  takeReadyBag();state.bags++;say('Saquinho recolhido.');save();action=.35;
 }else if(state.owned.shop&&dist(player,stall)<80){
  const n=restock();if(!sell()&&n) say('Banca abastecida com '+n+' laranjas.');
  if(n)save();
  action=.6;
 }
}
let stick=null, sx=1, sy=1, left=0, top=0;
function round(x,y,w,h,r,color){
 ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
}
function oval(x,y,w,h,color){
 ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();
}
function label(text,x,y,color='#fff8db'){
 ctx.font='800 15px system-ui';ctx.textAlign='center';
 const lines=text.split('\n');
 const w=Math.max(...lines.map(line=>ctx.measureText(line).width))+18;
 x=Math.max(w/2+4,Math.min(W-w/2-4,x));
 const first=y-18*(lines.length-1);
 round(x-w/2,first-18,w,25+18*(lines.length-1),8,'#142c24ef');ctx.fillStyle=color;
 lines.forEach((line,index)=>ctx.fillText(line,x,first+index*18));
}
function orange(x,y,r=6){
 oval(x,y,r,r,'#f17a19');oval(x-r*.21,y-r*.25,r*.65,r*.65,'#ff9f28');oval(x+1,y-r,r*.55,r*.21,'#3d813f');
}
function track(points,width,color){
 ctx.beginPath();ctx.moveTo(...points[0]);for(const pt of points.slice(1))ctx.lineTo(...pt);
 ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
}
function shading(y,height,light,dark){
 const gradient=ctx.createLinearGradient(0,y,0,y+height);
 gradient.addColorStop(0,light);
 gradient.addColorStop(1,dark);
 return gradient;
}
function treeArt(t){
 const {x,y}=t;
 const patch=orchard[trees.indexOf(t)];
 if(patch.stump){
  const progress=Math.min(1,Math.max(0,(elapsed-(treeFallAt.get(t)??-1))/.5));
  ctx.save();ctx.translate(x,y-6);ctx.rotate(progress*progress*Math.PI*.47);
  round(-7,-76,14,73,5,shading(-76,73,'#ad7445','#734a30'));
  oval(2,-82,30,22,'#3f7348');oval(-14,-91,26,21,'#4e8d50');
  oval(12,-103,29,25,'#5e9954');oval(-9,-109,17,16,'#75a75e');
  ctx.restore();
  oval(x,y,24,8,'#243f2955');round(x-9,y-15,18,15,4,'#845736');
  oval(x,y-15,10,5,'#deaa72');label('Replantar',x,y+23);return;
 }
 if(patch.seed){oval(x,y,28,11,'#9b7148');round(x-3,y-31,6,31,3,'#5e7c43');oval(x+8,y-28,12,6,'#4d9649');return;}
 oval(x+12,y-4,59,19,'#203d2850');
 round(x-8,y-75,16,74,6,shading(y-65,65,'#b47a4f','#6d4b32'));
 round(x-6,y-49,3,37,2,'#f1be815c');
 for(const [dx,dy,r,c] of [[-28,-67,34,'#2a6541'],[30,-68,39,'#2c7846'],[-7,-93,47,'#3f8e4c'],[14,-100,33,'#4c9c55'],[-21,-102,22,'#5cae59'],[0,-61,34,'#388546']])oval(x+dx,y+dy,r,r*.83,shading(y+dy-r,r*1.9,c,'#255b39'));
 for(const [dx,dy] of [[-40,-72],[-26,-103],[-4,-66],[16,-103],[32,-79],[39,-60],[13,-49],[-12,-85]].slice(0,Math.ceil(patch.fruit/treeCapacity*8)))orange(x+dx,y+dy,7);
 if(patch.fruit)label('🍊 '+patch.fruit,x,y+24);
}
function vanArt(){
 const {x,y}=van;
 const paint=vanPaints[selectedPaint()];
 oval(x+18,y+1,103,29,'#23372565');
 round(x-93,y-65,177,62,15,paint.trim);
 round(x-83,y-95,106,55,13,paint.roof);
 round(x-90,y-80,118,58,9,shading(y-80,58,paint.body,paint.trim));
 round(x-82,y-77,101,3,2,'#ffffff70');
 round(x-15,y-72,1.5,38,1,'#1735282c');
 round(x+26,y-68,51,32,9,paint.body);
 round(x+32,y-63,31,20,5,shading(y-63,20,'#9dcbce','#497780'));
 round(x+67,y-62,10,4,2,'#39554d');
 round(x+72,y-33,11,9,2,'#ffd873');
 round(x-89,y-34,8,10,2,'#e66353');
 for(const dx of [-57,53]){oval(x+dx,y-7,13,15,'#263735');oval(x+dx,y-7,5,6,'#b3c7c0');}
 round(x-72,y-41,95,6,2,state.owned.van&&selectedPaint()==='paint-white'?'#f5ac30':paint.stripe);
 label('Van • '+state.stock+'/'+capacity(),x,y+30);
}
function engraveWood(text,x,y,maxWidth){
 ctx.save();
 ctx.font='bold 16px Georgia, serif';
 ctx.textAlign='center';
 ctx.fillStyle='#ffc18a90';
 ctx.fillText(text,x,y+1.4,maxWidth);
 ctx.fillStyle='#4c2b1b';
 ctx.fillText(text,x,y,maxWidth);
 ctx.restore();
}
function juiceStandArt(){
 const {x,y}=juiceStand;
 oval(x,y+2,65,16,'#24392d65');
 round(x-56,y-62,112,59,8,shading(y-62,59,'#d8a56a','#946240'));
 round(x-61,y-58,122,10,4,'#efc58e');
 round(x-46,y-83,24,26,6,'#676f63');
 oval(x-34,y-84,10,5,'#ffb14b');
 for(let i=0;i<Math.min(state.juice,7);i++){
  const cupX=x-15+i*9;
  round(cupX,y-66,7,12,2,'#f59935');round(cupX,y-67,7,2,1,'#ffe5a4');
 }
 engraveWood('Suco de laranja',x,y-19,102);
 label('🥤 '+state.juice+' / 12',x,y+16);
}
function snackStandArt(){
 const {x,y}=snackStand;
 oval(x,y+1,82,19,'#24392d70');
 round(x-67,y-93,134,81,9,'#784734');
 actor({x,y:y+8},'vendedor-burguer');
 round(x-71,y-46,142,40,8,shading(y-46,40,'#e7a569','#a96b41'));
 round(x-66,y-38,132,1,1,'#6e411d45');round(x-65,y-12,130,1,1,'#6e411d45');
 round(x-76,y-52,152,10,4,'#f6bf79');
 for(let i=0;i<6;i++)round(x-75+i*25,y-120,25,18,4,i%2?'#f9cd8a':'#a85445');
 engraveWood('Vieiras Burguer',x,y-20,124);
 label('🍔 R$ '+snackPrice(),x,y+17,'#ffe5ab');
}
function stallArt(){
 const {x,y}=stall;
 oval(x+12,y-1,91,25,'#253c2a60');
 round(x-76,y-51,152,50,6,shading(y-51,50,'#c68654','#835037'));
 for(let i=1;i<6;i++)round(x-75+i*25,y-42,1,38,1,'#69452c48');
 round(x-83,y-54,166,12,5,'#e3a562');
 round(x-73,y-108,7,60,2,'#89553e');round(x+65,y-108,7,60,2,'#89553e');
 for(let i=0;i<8;i++)round(x-82+i*20.5,y-116,22,30,5,i%2?shading(y-116,30,'#fff5d8','#dfbd87'):shading(y-116,30,'#f69b63','#b85434'));
 if(state.owned.shop) for(let i=0;i<Math.min(10,state.counter);i++)orange(x-63+i*13,y-55-(i%2)*5);
 engraveWood('Rei das Bolota',x,y-19,132);
 label(state.owned.shop?'Vendinha • '+state.counter:'Vendinha fechada',x,y+24);
}
function actor(p,kind,walk=false,isPlayer=false){
 const bounce=walk?Math.abs(Math.sin(elapsed*20+p.x*.08))*5:0;
 const angle=walk?Math.sin(elapsed*17+p.y*.1)*.055:0;
 oval(p.x,p.y,22,7,'#23332a65');
 ctx.save();ctx.translate(p.x,p.y-bounce);ctx.rotate(angle);if(isPlayer&&facing<0)ctx.scale(-1,1);
 const img=sprites[kind], h=isPlayer?124:103;
 if(img&&(img.complete?!!img.naturalWidth:!!img.width)){
  const w=h*(img.naturalWidth||img.width)/(img.naturalHeight||img.height);
  ctx.drawImage(img,-w/2,-h,w,h);
 }else{
  const n=Number(kind.slice(-1))||1;
  oval(-9,-10,6,10,'#273d49');oval(9,-10,6,10,'#273d49');
  round(-17,-52,34,37,10,['#faaf62','#bf686c','#4c97ab','#9a71a9'][n]);
  oval(0,-61,17,20,['#cf956b','#b87957','#e0a976','#a7664c'][n]);
  oval(0,-72,17,10,'#40352c');oval(-6,-62,2,2,'#332a25');oval(6,-62,2,2,'#332a25');
 }
 if(isPlayer&&state.snacks&&state.owned.snackTray){
  round(-46,-36,31,5,2,'#ad7650');
  for(let i=0;i<Math.min(3,state.snacks);i++){
   const x=-40+i*9;
   oval(x,-39,5,4,'#ffbd60');round(x-4,-38,8,2,1,'#713d21');
  }
 }
 if(isPlayer&&state.bags){round(16,-45,28,29,9,'#844934');for(const [x,y] of [[22,-32],[35,-32],[29,-24]])orange(x,y,7);}
 ctx.restore();
}
function drawDestination(){
 const order=customers.find(customer=>!customer.leaving&&!customer.snackTrip);
 let target;
 const sleeping=[...distracted.keys()].filter(worker=>!worker.walk);
 if(sleeping.length)target=sleeping.reduce((nearest,worker)=>dist(player,worker)<dist(player,nearest)?worker:nearest);
 else if(state.bags&&state.stock+10<=capacity())target=van;
 else if(!state.owned.snackClerk&&customers.some(customer=>customer.snackTrip))target=snackStand;
 else if(order?.juice&&state.juice<order.order&&juiceBatch()>0)target=juiceStand;
 else if(state.owned.shop&&order&&(order.juice?state.juice:state.stock+state.counter)>=order.order)target=stall;
 else if(state.ready&&state.bags<bagLimit())target=bagging;
 else target=activeTrees().filter(tree=>orchard[trees.indexOf(tree)].fruit>0)
  .reduce((closest,tree)=>!closest||dist(player,tree)<dist(player,closest)?tree:closest,null);
 if(!target||dist(player,target)<42)return;
 ctx.save();
 ctx.strokeStyle='rgba(255,246,163,.8)';
 ctx.lineWidth=2.5;
 ctx.setLineDash([4,5]);
 ctx.beginPath();ctx.ellipse(target.x,target.y+9,34,13,0,0,Math.PI*2);ctx.stroke();
 ctx.restore();
}
function draw(){
 ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
 const width=canvas.clientWidth,height=canvas.clientHeight;
 ctx.fillStyle=shading(0,height,'#214735','#10271e');ctx.fillRect(0,0,width,height);
 ctx.translate(left,top);ctx.scale(sx,sy);
 const map=maps[stage()-1];
 round(0,0,W,H,28,map.edge);
 round(15,16,W-30,H-32,23,shading(16,H-32,map.ground,map.edge));
 for(let i=0;i<105;i++){
  const x=(i*137+31)%678+20,y=(i*223+25)%796+25;
  oval(x,y,2+i%5,2,i%3?'#83a85a':'#a7be6e');
 }
 const route=[[54,bagging.y-60],[bagging.x,bagging.y],[van.x,van.y+27]];
 const shopWalk=[[bagging.x,bagging.y],[stall.x,stall.y+42],[pathStart.x,pathStart.y]];
 track(route,85,'#73694b65');
 track(route,72,map.path);
 track(route,58,'#fff0ca35');
 if(juiceOpen())track([[bagging.x,bagging.y],[juiceStand.x,juiceStand.y+12]],32,map.path);
 track(shopWalk,59,'#69563c50');track(shopWalk,49,map.path);track(shopWalk,40,'#fff0ca35');
 if(state.owned.shop)for(let i=0;i<4;i++){const p=queuePosition(i);oval(p.x,p.y+3,21,7,'#fffce533');}
 if(stage()===5){
  round(433,214,242,112,14,'#83634f');round(443,226,222,95,10,'#e2ac73');
  for(let j=0;j<7;j++)round(431+j*35,265,36,24,4,j%2?'#ffe9bc':'#a85e45');
  label('Mercado Municipal',553,204);
 }
 if(stage()===6){
  round(652,165,53,589,14,'#508b99');
  for(let j=0;j<12;j++)round(675-(j%2)*12,184+j*46,15,2,1,'#94c2c4');
  round(443,209,209,91,8,'#ab805d');
  for(const [x,c] of [[457,'#d68c43'],[518,'#bd6659'],[579,'#588b8c']]){
   round(x,225,54,49,4,c);
   for(let j=1;j<5;j++)round(x+j*9,229,2,41,1,'#412e3033');
  }
  label('Porto das Bolotas',551,195);
 }
 if(stage()===4){
  round(427,264,242,98,11,'#aa6642');round(415,248,266,31,7,'#785344');
  for(const x of [455,522,590,655])round(x-14,294,28,60,3,'#ffdba5');
  label('Central das Bolotas',547,233);
 }
 if(stage()===3){
  round(491,290,172,70,8,'#47796b');round(479,271,196,32,7,'#335b57');
  for(const x of [518,577,633])round(x-18,313,36,47,3,'#c4d9bb');
  label('Galpão',576,258);
 }
 for(const [x,y] of [[78,185],[600,278],[675,398],[86,666],[188,755],[615,150]]){oval(x,y,24,11,'#69934f');oval(x+10,y-7,19,12,'#518448');oval(x-10,y-8,15,12,'#60984d');}
 drawDestination();
 const objects=activeTrees().map(t=>[t.y,()=>treeArt(t)]);
 if(snackStandOpen())objects.push([snackStand.y,snackStandArt]);
 if(juiceOpen())objects.push([juiceStand.y,juiceStandArt]);
 objects.push([van.y,vanArt],[stall.y,stallArt],[bagging.y,()=>{
  if(!state.owned.harvest&&!state.owned.special&&!state.owned.pack&&!state.owned.nails)return;
  round(bagging.x-29,bagging.y-34,58,31,5,'#a76840');
  for(let i=0;i<Math.min(6,state.loose);i++)orange(bagging.x-24+i*9,bagging.y-29,5);
  label('Saquinhos • '+state.ready,bagging.x,bagging.y+18);
 }],[player.y,()=>actor(player,'protagonista',playerWalk,true)]);
 for(const [id,,, ,asset] of hires){
  for(let slot=0;slot<hiredCount(id);slot++){
   const a=workers[id][slot];objects.push([a.y,()=>{
    const outfit=juiceOpen()&&((id==='pack'&&state.owned.juicePack)?'vo-verde-suco':(id==='stock'&&state.owned.juiceStock)?'vo-azul-suco':null);
    actor(a,outfit||asset,a.walk);
    if(distracted.has(a))label('💤',a.x,a.y-109,'#ffdc80');
    else if(a.mealClock>=a.hungryAt)label('🍔',a.x,a.y-109,a.mealClock-a.hungryAt>=30?'#ffa38e':'#ffdc80');
   }]);
  }
 }
 if(patrol)objects.push([patrol.y,()=>{
  actor(patrol,'irmas-metralha',true);
  label(patrol.speech&&elapsed<patrol.speech.until?patrol.speech.text:'Irmãs Metralha',patrol.x,patrol.y-111,'#ffdc80');
 }]);
 const front=customers.find(customer=>!customer.leaving&&!customer.snackTrip);
 for(const c of customers)objects.push([c.y,()=>{
  actor(c,c.outfit||c.kind,!c.arrived);
  if(c===front&&c.arrived){
   const impatient=(c.waiting||0)>=customerPatience()-8;
   label((impatient?'⌛ ':'')+(c.juice?'🥤 × ':'🍊 × ')+c.order,c.x,c.y-105,impatient?'#ffa38e':'#ffda78');
  }
  if(c.snackTrip)label('🍔',c.x,c.y-105,'#ffda78');
  if(c.angry)label('😠',Math.min(W-25,c.x),c.y-105,'#ffa38e');
  if(c.speech&&elapsed<c.speech.until)label(c.speech.text,Math.min(W-110,c.x),c.y-(c.leaving?105:134),'#ffda78');
 }]);
 objects.sort((a,b)=>a[0]-b[0]);for(const [,render] of objects)render();
 if(playerSpeech&&elapsed<playerSpeech.until){
  label(playerSpeech.text.replace("Beatriz ","Beatriz\n"),Math.max(115,Math.min(W-115,player.x)),player.y-138,'#ffdc80');
 }
 if(cirdaSpeech&&elapsed<cirdaSpeech.until){
  const {worker,text}=cirdaSpeech;
  label(text.replace('aqui, ','aqui,\n'),worker.x,worker.y-115,'#ffdc80');
 }
 if(harvestSpeech&&elapsed<harvestSpeech.until){
  const {worker,text}=harvestSpeech;
  label(text,Math.max(100,Math.min(W-100,worker.x)),worker.y-115,'#ffdc80');
 }
 if(stockSpeech&&elapsed<stockSpeech.until){
  const {worker,text}=stockSpeech;
  label(text,Math.max(100,Math.min(W-100,worker.x)),worker.y-115,'#ffdc80');
 }
 if(packSpeech&&elapsed<packSpeech.until){
  const {worker,text}=packSpeech;
  label(text,Math.max(125,Math.min(W-125,worker.x)),worker.y-115,'#ffdc80');
 }
 if(carrySpeech&&elapsed<carrySpeech.until){
  const {worker,text}=carrySpeech;
  label(text,Math.max(125,Math.min(W-125,worker.x)),worker.y-115,'#ffdc80');
 }
 if(speech&&elapsed<speech.until){
  const {worker,text}=speech;
  label(text,Math.max(100,Math.min(W-100,worker.x)),worker.y-115,'#ffdc80');
 }
 if(stick){
  ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
  oval(stick.sx,stick.sy,43,43,'#17382178');oval(stick.sx,stick.sy,37,37,'#ffedbb30');
  const dx=stick.x-stick.sx,dy=stick.y-stick.sy,d=Math.max(40,Math.hypot(dx,dy));
  oval(stick.sx+dx*37/d,stick.sy+dy*37/d,17,17,'#fff0bfc7');
 }
}
const offers=el('offers');
const allOffers=[...items,...Object.entries(staffUpgrades).map(([id,data])=>[id,...data])];
for(const [id,name,desc,price] of allOffers){
 const row=document.createElement('article'), detail=document.createElement('div');
 const title=document.createElement('strong'), subtitle=document.createElement('small'), button=document.createElement('button');
 title.textContent=name;subtitle.textContent=desc;detail.append(title,subtitle);row.append(detail,button);(staffUpgrades[id]?el("staffOffers"):offers).append(row);
 button.id='buy-'+id;button.addEventListener('click',()=>{
  if(!canBuy(id,price))return;
  if(id==='snackTray'){
   state.cash-=quote(id,price);state.owned[id]=upgradeLevel(id)+1;
   say('Agora você pode levar '+snackLimit()+' lanches.');save();hud();return;
  }
  if(id==='coffee'){
   state.cash-=price;state.coffee=60;say('Cafezinho servido!');save();hud();return;
  }
  if(staffUpgrades[id]){
   state.cash-=quote(id,price);state.owned[id]=upgradeLevel(id)+1;say(name+' melhorado!');save();hud();return;
  }
  if(vanPaints[id]){
   if(!ownsPaint(id)){state.cash-=price;state.owned[id]=true;}
   state.paint=id;save();hud();return;
  }
  const previousStage=stage();
  state.cash-=quote(id,price);
  if(id==='plant'){const patch=orchard[3+planted()];patch.time=seedSeconds;patch.seed=true;state.owned.plant=planted()+1;}
  else state.owned[id]=leveledUpgrades.includes(id)?upgradeLevel(id)+1:true;
  if(stage()!==previousStage){setMap();say('Novo cenário: '+maps[stage()-1].name+'!');}
  else say(id==='shop'?'A vendinha abriu!':name+' • melhoria adquirida');
  save();hud();
 });
}
function hud(){
 const hired=hires.reduce((sum,[id])=>sum+hiredCount(id),0);
 el('phase').textContent='Fase '+stage()+' • '+maps[stage()-1].name+(hired?' · Equipe '+hired:'');
 const progress=phaseProgress(stage());
 el('progress').textContent=progress.done===progress.total?'Todos os upgrades concluídos':progress.done+'/'+progress.total+' upgrades da fase';
 const timer=el('orchardTimer');
 const waiting=orchard.slice(0,3+planted()).filter(patch=>patch.time>0).sort((a,b)=>a.time-b.time)[0];
 timer.hidden=!waiting;
 if(waiting)timer.textContent=(waiting.seed?'Muda':'Rebrota')+' · '+Math.ceil(waiting.time)+' s';
 el('stats').textContent='R$ '+state.cash.toLocaleString('pt-BR');
 el('bagsHud').textContent=state.bags+'/'+bagLimit()+' sacos'+(state.snacks?' · 🍔 '+state.snacks+'/'+snackLimit():'');
 const gain=el('cashGain');
 gain.hidden=elapsed>=cashUntil;
 if(!gain.hidden)gain.textContent='+ R$ '+recentCash.toLocaleString('pt-BR');
 let hint='Arraste para mover ou use as setas.';
 if(state.total>0||state.fruit>0||state.bags>0){
  hint=state.bags?'Entregue os sacos na van.':state.fruit?'Colhendo • '+state.fruit+'/10 laranjas':!state.owned.shop?(state.cash>=24?'Abra a vendinha em Melhorias.':'Junte R$ 24 para abrir a vendinha.'):'Abasteça a banca e atenda os pedidos.';
 }
 if(!state.bags&&(state.owned.harvest||state.owned.special||state.owned.nails)){
  if(state.loose>=80&&state.stock+10>capacity())hint=state.owned.shop?'Mesa e van cheias. Abasteça a banca.':'Van cheia. Abra a vendinha em Melhorias.';
  else if(state.loose>=80&&state.ready)hint='A sogra está abrindo espaço na mesa.';
  else if(activeTrees().every((_,i)=>orchard[i].fruit===0))hint='Pomar sem frutas. Aguarde a rebrota.';
 }
 if(!state.owned.snackClerk&&customers.some(c=>c.snackTrip))hint='Atenda o freguês na Vieiras Burguer.';
 const juiceOrder=customers.find(customer=>!customer.leaving&&!customer.snackTrip);
 if(juiceOrder?.juice&&state.juice<juiceOrder.order)hint='Prepare suco para o freguês.';
 const juiceButton=el('makeJuice');
 juiceButton.hidden=!juiceOpen()||dist(player,juiceStand)>=61;
 juiceButton.disabled=juiceBatch()<=0;
 juiceButton.textContent=juiceBatch()>0?'Fazer suco · '+juiceBatch()*3+' 🍊':state.juice>=12?'Estoque de suco cheio':'Faltam laranjas';
 const snackButton=el('buySnack');
 snackButton.hidden=!canVisitSnackStand();
 snackButton.disabled=state.snacks>=snackLimit()||state.cash<snackPrice();
 snackButton.textContent=state.snacks>=snackLimit()?'Limite de '+snackLimit()+' lanches':'Comprar lanche · R$ '+snackPrice();
 const invite=el('basketInvite');invite.hidden=elapsed>=basketInviteUntil||!snackButton.hidden||!juiceButton.hidden;
 el('hint').hidden=!snackButton.hidden||!juiceButton.hidden||!invite.hidden;
 el('hint').textContent=elapsed<noticeAt?notice:hint;
 if(shop.open)for(const [id,,,price] of allOffers){
  const b=el('buy-'+id);b.disabled=!canBuy(id,price);
  if(id==='snackTray'){
   const level=upgradeLevel(id);
   b.textContent=level===2?'Nível máximo':stage()<unlockStage(id)?'Fase '+unlockStage(id):'Nível '+(level+1)+' · R$ '+quote(id,price);
   continue;
  }
  if(id==='coffee'){b.textContent=state.coffee>0?Math.ceil(state.coffee)+' s restantes':'R$ '+price;continue;}
  if(staffUpgrades[id]){
   const level=upgradeLevel(id);
   b.textContent=level===2?'Nível máximo':staffAvailable(staffUpgrades[id][3])?'Nível '+(level+1)+' · R$ '+quote(id,price):'Contrate primeiro';
   continue;
  }
  if(vanPaints[id]){b.textContent=selectedPaint()===id?"Em uso":ownsPaint(id)?"Usar":id==="paint-parking"?"Estacione a Van":"R$ "+price;continue;}
  if(stage()<unlockStage(id)&&!state.owned[id]){b.textContent='Fase '+unlockStage(id);continue;}
  if((id==='plant'||leveledUpgrades.includes(id))&&upgradeLevel(id)>=stage()&&upgradeLevel(id)<maps.length){b.textContent='Na próxima fase';continue;}
  if(id==='plant'){b.textContent=planted()===maps.length?'Pomar completo':'R$ '+quote(id,price)+' · '+planted()+'/'+maps.length;continue;}
  if(leveledUpgrades.includes(id)){
   const level=upgradeLevel(id);
   b.textContent=level===maps.length?'Nível máximo':id==='teamSpeed'&&!hires.some(([role])=>hiredCount(role)>0)?'Contrate primeiro':'Nível '+(level+1)+' · R$ '+quote(id,price);
   continue;
  }
  if(id.startsWith('extra-')&&stage()<3){b.textContent='Fase 3';continue;}
  if(id.startsWith('extra-')&&!state.owned[id.slice(6)]){b.textContent='Contrate primeiro';continue;}
  b.textContent=state.owned[id]?'Adquirido':'R$ '+quote(id,price);
 }
}
const mode=el('difficulty');
mode.value=Object.hasOwn(difficultyModes,state.difficulty)?state.difficulty:'easy';
mode.onchange=()=>{state.difficulty=Object.hasOwn(difficultyModes,mode.value)?mode.value:'easy';save();hud();};
el('store').onclick=()=>{keys.clear();stick=null;shop.showModal();hud();};
el('close').onclick=()=>shop.close();
el('buySnack').onclick=buySnack;
el('makeJuice').onclick=()=>{if(dist(player,juiceStand)<61){makeJuice();hud();}};
el('reset').onclick=()=>{shop.close();resetDialog.showModal();};
el('cancelReset').onclick=()=>{resetDialog.close();shop.showModal();};
el('confirmReset').onclick=()=>{
 state={...structuredClone(empty),difficulty:state.difficulty};
 save();
 window.location.reload();
};
shop.addEventListener('click',event=>{
 if(event.target!==shop)return;
 const bounds=shop.getBoundingClientRect();
 if(event.clientX<bounds.left||event.clientX>=bounds.right||event.clientY<bounds.top||event.clientY>=bounds.bottom)shop.close();
});
const controls=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'];
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(minigames.open){if(basketRound&&controls.includes(k)){e.preventDefault();keys.add(k);}return;}if(welcome.open)return;if(!shop.open&&!resetDialog.open&&k==='e'&&!e.repeat){buySnack();el('makeJuice').onclick();}if(!shop.open&&!resetDialog.open&&controls.includes(k)){e.preventDefault();keys.add(k);}});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
let touchOrigin=null, previousTap=null;
function tapsAreClose(first,second,limit){
 return Math.hypot(first.x-second.x,first.y-second.y)<=limit;
}
function onGameTouchStart(event){
 if(event.touches.length!==1||event.target.closest('select')){
  touchOrigin=previousTap=null;
  return;
 }
 const touch=event.touches[0];
 touchOrigin={x:touch.clientX,y:touch.clientY,id:touch.identifier,time:event.timeStamp};
}
function onGameTouchEnd(event){
 const origin=touchOrigin;
 touchOrigin=null;
 if(!origin||event.touches.length!==0){previousTap=null;return;}
 const touch=event.changedTouches[0];
 const tap={x:touch.clientX,y:touch.clientY,time:event.timeStamp};
 if(touch.identifier!==origin.id||tap.time-origin.time>320||!tapsAreClose(origin,tap,14)){
  previousTap=null;return;
 }
 if(previousTap&&tap.time-previousTap.time<=360&&tapsAreClose(previousTap,tap,28)){
  if(event.cancelable)event.preventDefault();
 }
 previousTap=tap;
}
addEventListener('touchstart',onGameTouchStart,{capture:true,passive:true});
addEventListener('touchend',onGameTouchEnd,{capture:true,passive:false});
addEventListener('touchcancel',()=>{touchOrigin=previousTap=null;},{capture:true,passive:true});
addEventListener('blur',()=>{keys.clear();stick=null;touchOrigin=previousTap=null;});
canvas.onpointerdown=e=>{if(stick)return;canvas.setPointerCapture(e.pointerId);stick={id:e.pointerId,sx:e.clientX,sy:e.clientY,x:e.clientX,y:e.clientY};};
canvas.onpointermove=e=>{if(stick?.id===e.pointerId){stick.x=e.clientX;stick.y=e.clientY;}};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(stick?.id===e.pointerId)stick=null;};
function resize(){
 const width=canvas.clientWidth,height=canvas.clientHeight;
 canvas.width=Math.round(width*devicePixelRatio);canvas.height=Math.round(height*devicePixelRatio);
 sx=Math.min(width/W,height/H);sy=Math.min(height/H,sx*1.48);
 left=(width-W*sx)/2;top=(height-H*sy)/2;
}
addEventListener('resize',resize);resize();
let last=0, nextHud=0;
function newBasketRound(){
 return {spawnIn:.35,x:basketWidth/2,fruit:[],caught:0,done:false,sparks:[]};
}
function moveBasket(x){
 if(basketRound)basketRound.x=Math.max(basketHalfWidth,Math.min(basketWidth-basketHalfWidth,x));
}
function basketReward(caught){
 const room=(bagLimit()-state.bags)*10-state.fruit;
 const fruit=Math.max(0,Math.min(caught,room,15));
 const count=state.fruit+fruit;
 state.bags+=Math.floor(count/10);state.fruit=count%10;
 if(fruit)save();
 return fruit;
}
function sliceFruit(from,to){
 const round=basketRound;
 if(!round||round.done||miniMode!=='slice')return;
 const dx=to.x-from.x,dy=to.y-from.y,length=dx*dx+dy*dy;
 if(length<4)return;
 round.fruit=round.fruit.filter(fruit=>{
  const fraction=Math.max(0,Math.min(1,((fruit.x-from.x)*dx+(fruit.y-from.y)*dy)/length));
  if(Math.hypot(fruit.x-from.x-dx*fraction,fruit.y-from.y-dy*fraction)>(fruit.radius??10)+3)return true;
  round.caught++;
  round.sparks.push({x:fruit.x,y:fruit.y,radius:fruit.radius??10,time:.32});
  return false;
 });
}
function updateBasket(dt){
 const round=basketRound;
 if(!round||round.done)return;
 if(miniMode==='parking'||miniMode==='burger'){updateExtraMini(dt);return;}

 const direction=Number(keys.has('arrowright')||keys.has('d'))-Number(keys.has('arrowleft')||keys.has('a'));
 if(direction)moveBasket(round.x+direction*235*dt);
 round.spawnIn-=dt;
 if(round.spawnIn<=0){
  const x=23+Math.random()*(basketWidth-46);
  round.fruit.push(miniMode==='slice'?{x,y:basketHeight+12,speed:-335-Math.random()*110,vx:(basketWidth/2-x)*.55,radius:7+Math.random()*10}:{x,y:15,speed:116+Math.random()*55});
  round.spawnIn+=.58;
 }
 round.fruit=round.fruit.filter(item=>{
  item.y+=item.speed*dt;
  if(miniMode==='slice'){item.x+=item.vx*dt;item.speed+=410*dt;return item.speed<0||item.y<basketHeight+20;}
  if(item.y<basketFloor)return true;
  if(Math.abs(item.x-round.x)<=basketHalfWidth+8)round.caught++;
  return false;
 });
 round.sparks=round.sparks.filter(spark=>(spark.time-=dt)>0);
 el('basketScore').textContent=round.caught+' laranjas';
}
el('miniFinish').onclick=()=>{
 if(!basketRound||basketRound.done)return;
 basketRound.done=true;
 const reward=basketReward(basketRound.caught);
 finishExtraMini(basketRound.caught+' laranjas · '+reward+' na sua sacola');
 el('basketReaction').hidden=false;
};
function miniOrange(g,item){
 const radius=item.radius??10;
 const color=g.createRadialGradient(item.x-radius*.3,item.y-radius*.4,1,item.x,item.y,radius);
 color.addColorStop(0,'#ffe48a');color.addColorStop(.6,'#ffad38');color.addColorStop(1,'#dd6524');
 g.fillStyle=color;g.beginPath();g.arc(item.x,item.y,radius,0,Math.PI*2);g.fill();
 g.fillStyle='#a5ca72';g.beginPath();g.ellipse(item.x+3,item.y-radius,6,2.5,-.45,0,Math.PI*2);g.fill();
}
function drawBasket(){
 if(!basketContext||!minigames.open)return;
 const g=basketContext;
 if(miniMode==='parking'||miniMode==='burger'){drawExtraMini(g);return;}
 g.fillStyle='#264936';g.fillRect(0,0,basketWidth,basketHeight);
 g.fillStyle='#31583d';g.fillRect(0,250,basketWidth,50);
 const sprite=sprites.cirda;
 if(sprite?.complete&&sprite.naturalHeight){
  g.globalAlpha=.24;
  const height=224,width=height*sprite.naturalWidth/sprite.naturalHeight;
  g.drawImage(sprite,(basketWidth-width)/2,32,width,height);
  g.globalAlpha=1;
 }
 const round=basketRound;
 for(const item of round?.fruit||[])miniOrange(g,item);
 if(miniMode==='slice'){
  for(const spark of round?.sparks||[]){
   g.globalAlpha=spark.time/.32;
   g.fillStyle='#ffd170';
   const gap=3+(.32-spark.time)*25;
   for(const direction of [-1,1]){
    g.beginPath();g.arc(spark.x+direction*gap,spark.y,spark.radius,direction<0?Math.PI*.5:-Math.PI*.5,direction<0?Math.PI*1.5:Math.PI*.5);g.closePath();g.fill();
   }
   g.globalAlpha=1;
  }
  return;
 }
 const x=round?.x??basketWidth/2;
 const catcher=sprites['ajudante-colheita'];
 const sourceWidth=catcher?.naturalWidth||catcher?.width;
 const sourceHeight=catcher?.naturalHeight||catcher?.height;
 if(sourceWidth&&sourceHeight){
  const height=134,width=height*sourceWidth/sourceHeight;
  g.drawImage(catcher,x-width/2,169,width,height);
 }
 g.fillStyle='#b97543';g.beginPath();
 g.moveTo(x-basketHalfWidth,basketFloor);g.lineTo(x+basketHalfWidth,basketFloor);
 g.lineTo(x+25,292);g.lineTo(x-25,292);g.closePath();g.fill();
 for(let y=278;y<=289;y+=4){g.fillStyle='#e6a96b';g.fillRect(x-26,y,52,1.5);}
 g.fillStyle='#efb875';g.fillRect(x-basketHalfWidth,basketFloor,2*basketHalfWidth,5);
}
const miniTitles={catch:'Cesta da Cirda',slice:'Desafio das Unhas',parking:'Estacione a Van',burger:'Hambúrguer da Casa'};
const miniHelp={
 catch:'Arraste a cesta ou use as setas para pegar as laranjas.',
 slice:'Deslize sobre as laranjas no ar.',
 parking:'Arraste o volante enquanto segura Acelerar ou Ré. Pare alinhado na vaga verde.',
 burger:'Toque nos ingredientes na ordem do pedido e entregue 3 lanches.'
};
const parkingLevels=[
 {name:'Pátio aberto',start:[58,243,-Math.PI/2],bay:[244,67,-Math.PI/2],crates:[[113,58,48,104],[231,189,61,46]]},
 {name:'Garagem apertada',start:[54,222,0],bay:[252,70,0],crates:[[27,34,146,60],[118,170,48,32],[245,124,48,85]]},
 {name:'Estoque da feira',start:[50,251,-Math.PI/2],bay:[254,246,0],crates:[[25,93,90,84],[156,98,117,84],[144,222,47,63]]},
 {name:'Vaga do porto',start:[55,58,0],bay:[241,218,-Math.PI/2],crates:[[32,114,103,53],[163,54,106,74],[79,217,112,51],[268,173,30,88]]},
 {name:'Supermercado · entrada',theme:'market',start:[53,240,0],bay:[249,73,-Math.PI/2],crates:[[122,46,29,65],[175,46,29,65],[273,46,29,65],[91,154,55,31]],cars:3},
 {name:'Supermercado · carrinhos',theme:'market',start:[54,65,0],bay:[245,235,Math.PI/2],crates:[[120,112,85,36],[168,214,29,56],[271,214,28,56],[41,154,44,43]],cars:0},
 {name:'Shopping · vagas cobertas',theme:'mall',start:[52,249,0],bay:[250,68,0],crates:[[57,64,62,24],[158,44,62,24],[150,150,35,48],[270,152,31,78]],cars:2},
 {name:'Shopping · vaga em diagonal',theme:'mall',start:[47,241,-Math.PI/2],bay:[240,72,-Math.PI/4],crates:[[42,78,79,54],[159,148,73,43],[273,166,27,75]],cars:0},
 {name:'Rua do Comércio · baliza',theme:'street',start:[55,232,0],bay:[179,68,0],crates:[[27,51,70,28],[237,51,66,28],[110,172,33,72]],cars:2},
 {name:'Garagem do prédio · pilares',theme:'garage',start:[54,252,0],bay:[260,69,-Math.PI/2],crates:[[116,43,27,75],[183,43,27,75],[170,171,27,27],[57,125,45,45]],cars:2},
 {name:'Centro comercial · vaga de ré',theme:'mall',reverse:true,start:[51,216,0],bay:[243,66,Math.PI/2],crates:[[124,44,29,64],[181,44,29,64],[272,44,29,64],[126,158,53,35]],cars:3},
 {name:'Condomínio · garagem estreita',theme:'garage',reverse:true,start:[54,62,0],bay:[255,237,-Math.PI/2],crates:[[54,123,60,45],[156,102,53,62],[191,215,28,65],[282,215,21,65]],cars:0}
];
const parkingControls=new Set();
let wheelPointer=null,wheelOrigin=0,wheelSteer=0;
function setWheelSteer(value){
 wheelSteer=Math.abs(value)<.07?0:Math.max(-1,Math.min(1,value));
 el('parkingWheel').style?.setProperty('--wheel-angle',wheelSteer*100+'deg');
}
function resetParkingControls(){
 parkingControls.clear();wheelPointer=null;setWheelSteer(0);
 for(const id of ['parkingGas','parkingReverse'])el(id).setAttribute?.('aria-pressed','false');
}
function currentParkingLevel(){
 return Math.min(parkingLevels.length-1,Number(state.parkingLevel)||0);
}
function parkingIsClear(x,y,angle,crates){
 for(const offset of [-13,0,13]){
  const px=x+Math.cos(angle)*offset,py=y+Math.sin(angle)*offset;
  if(px<14||px>306||py<14||py>286)return false;
  for(const [left,top,width,height] of crates){
   const nearX=Math.max(left,Math.min(left+width,px));
   const nearY=Math.max(top,Math.min(top+height,py));
   if(Math.hypot(px-nearX,py-nearY)<10)return false;
  }
 }
 return true;
}
function updateParking(dt){
 const round=basketRound;
 const level=parkingLevels[round.level];
 const held=(key,letter,button)=>keys.has(key)||keys.has(letter)||parkingControls.has(button);
 const throttle=Number(held('arrowup','w','parkingGas'))-Number(held('arrowdown','s','parkingReverse'));
 const steer=(Number(keys.has('arrowright')||keys.has('d'))-Number(keys.has('arrowleft')||keys.has('a')))||wheelSteer;
 const target=throttle*(throttle<0?39:62);
 round.speed+=(target-round.speed)*Math.min(1,dt*(throttle?5:12));
 const angle=round.angle+steer*round.speed*.052*dt;
 const x=round.x+Math.cos(angle)*round.speed*dt;
 const y=round.y+Math.sin(angle)*round.speed*dt;
 if(parkingIsClear(x,y,angle,level.crates)){round.x=x;round.y=y;round.angle=angle;}
 else round.speed=0;
 const [bayX,bayY,bayAngle]=level.bay;
 const parked=Math.hypot(round.x-bayX,round.y-bayY)<13
    &&(level.reverse?Math.cos(round.angle-bayAngle):Math.abs(Math.cos(round.angle-bayAngle)))>.94&&Math.abs(round.speed)<9;
 round.aligned=parked?round.aligned+dt:0;
 el('basketScore').textContent='Fase '+(round.level+1)+' de '+parkingLevels.length+' · '+level.name+(level.reverse?' · De ré':'');
 if(round.aligned<.38)return;
 const first=!ownsPaint('paint-parking');
 if(first)state.owned['paint-parking']=true;
 const next=round.level+1;
 state.parkingLevel=next<parkingLevels.length?next:0;save();
 finishExtraMini(first?'Estacionou! Pintura Dourada da Garagem liberada.':next===parkingLevels.length?'Garagem completa!':'Estacionou direitinho!');
 el('basketStart').textContent=next<parkingLevels.length?'Próxima fase':'Recomeçar da fase 1';
}
const burgerRecipes=[['Pão','Carne','Queijo','Pão'],['Pão','Salada','Carne','Pão'],['Pão','Carne','Salada','Queijo','Pão']];
function finishExtraMini(message){
 basketRound.done=true;
 el('basketScore').textContent=message;
 el('basketStart').hidden=false;el('basketStart').textContent='Jogar de novo';
 el('burgerControls').hidden=true;
 el('parkingControls').hidden=true;el('miniFinish').hidden=true;resetParkingControls();
}
function addIngredient(ingredient){
 const round=basketRound;
 if(!round||round.done||miniMode!=='burger')return;
 const recipe=burgerRecipes[round.served];
 if(ingredient!==recipe[round.ingredient]){
  round.ingredient=0;round.wrong=true;
  return;
 }
 round.wrong=false;
 if(++round.ingredient<recipe.length)return;
 round.ingredient=0;
 if(++round.served<burgerRecipes.length)return;
 earn(18);
 const added=(state.snacks||0)<snackLimit();
 if(added)state.snacks=(state.snacks||0)+1;
 save();finishExtraMini(added?'3 pedidos entregues. +R$ 18 e 1 lanche!':'3 pedidos entregues. +R$ 18!');
}
function updateExtraMini(dt){
 const round=basketRound;
 if(miniMode==='parking'){updateParking(dt);return;}
 el('basketScore').textContent=round.wrong?'Confira a ordem e monte o pedido de novo.':'Pedido '+(round.served+1)+' de 3';
 const recipe=burgerRecipes[round.served].map((item,index)=>index<round.ingredient?'✓ '+item:item);
 el('burgerTicket').textContent=recipe.join(' → ');
}
function drawExtraMini(g){
 g.fillStyle='#244436';g.fillRect(0,0,basketWidth,basketHeight);
 const round=basketRound;
 if(miniMode==='parking'){
  const level=parkingLevels[round?.level??currentParkingLevel()];
  const floor={market:'#4a5354',mall:'#4b4c59',street:'#575653',garage:'#555659'}[level.theme]||'#40494b';
  g.fillStyle=floor;g.fillRect(6,6,308,288);
  if(level.theme){
   g.fillStyle=level.theme==='market'?'#5d9268':level.theme==='mall'?'#7288a7':level.theme==='street'?'#96816d':'#9d875b';
   g.fillRect(7,7,306,15);
   g.fillStyle='#f1deb994';
   for(let x=22;x<299;x+=28)g.fillRect(x,145,13,2);
   if(level.theme==='market')for(let x=24;x<87;x+=11)g.fillRect(x,110,5,23);
  }
  g.strokeStyle='#b2bdb4';g.strokeRect(9,9,302,282);
  const [bayX,bayY,bayAngle]=level.bay;
  g.save();g.translate(bayX,bayY);g.rotate(bayAngle);
  g.fillStyle='#6a994d';g.fillRect(-34,-18,68,36);
  g.strokeStyle='#dbefad';g.lineWidth=2;g.strokeRect(-34,-18,68,36);
  g.restore();
  for(const [index,[x,y,w,h]] of level.crates.entries()){
   if(index<(level.cars||0)){
    g.fillStyle='#23272d';g.fillRect(x+2,y+3,w,h);
    g.fillStyle=['#c96a57','#8cb1bf','#d2a45a'][index%3];
    g.beginPath();g.roundRect(x,y,w,h,6);g.fill();
    g.fillStyle='#344851';
    if(w>h){g.fillRect(x+w*.28,y+4,6,h-8);g.fillRect(x+w*.68,y+4,5,h-8);}
    else{g.fillRect(x+4,y+h*.27,w-8,6);g.fillRect(x+4,y+h*.68,w-8,5);}
    continue;
   }
   g.fillStyle='#263334';g.fillRect(x+3,y+4,w,h);
   g.fillStyle='#ab724b';g.fillRect(x,y,w,h);
   g.strokeStyle='#d5a477';g.strokeRect(x+3,y+3,w-6,h-6);
   g.beginPath();g.moveTo(x+4,y+4);g.lineTo(x+w-4,y+h-4);g.stroke();
  }
  const [x,y,angle]=round?[round.x,round.y,round.angle]:level.start;
  g.save();g.translate(x,y);g.rotate(angle);
  g.fillStyle='#20282b';g.fillRect(-19,-12,39,24);
  g.fillStyle='#fff0cf';g.beginPath();g.roundRect(-22,-10,44,20,5);g.fill();
  g.fillStyle='#80a9ae';g.fillRect(8,-8,8,16);
  g.fillStyle='#f4b354';g.fillRect(-17,-7,17,2);
  g.fillStyle='#fff4a8';g.fillRect(18,-7,4,3);g.fillRect(18,4,4,3);
  g.restore();return;
 }
 g.fillStyle='#d7b891';g.fillRect(0,0,basketWidth,300);
 for(let x=0;x<320;x+=40)for(let y=0;y<205;y+=32){
  g.fillStyle=(x/40+y/32)%2?'#eed9b8':'#dfc49f';g.fillRect(x,y,39,31);
 }
 g.fillStyle='#a16f4b';g.fillRect(0,203,basketWidth,97);
 g.fillStyle='#c49466';g.beginPath();g.ellipse(160,239,99,31,0,0,Math.PI*2);g.fill();
 g.fillStyle='#f4dfb8';g.beginPath();g.ellipse(160,233,93,28,0,0,Math.PI*2);g.fill();
 const recipe=burgerRecipes[round?.served??0]||burgerRecipes[2];
 const count=round?.done&&round.served===3?recipe.length:round?.ingredient??0;
 const colors={'Pão':'#e7a451','Carne':'#784039','Queijo':'#ffcb61','Salada':'#8cbf64'};
 for(let i=0;i<count;i++){
  g.beginPath();g.fillStyle=colors[recipe[i]];
  const layerY=221-i*25;
  g.ellipse(160,layerY,69+(i%2)*5,17,0,0,Math.PI*2);g.fill();
  if(recipe[i]==='Pão'){
   g.fillStyle='#fbe0a4';
   for(let seed=0;seed<9;seed++)g.fillRect(115+seed*10,layerY-7+(seed%3)*3,4,2);
  }else if(recipe[i]==='Carne'){
   g.strokeStyle='#a36145';g.lineWidth=2;
   for(let stripe=0;stripe<5;stripe++){g.beginPath();g.moveTo(110+stripe*21,layerY-5);g.lineTo(117+stripe*21,layerY+4);g.stroke();}
  }
 }
}
function chooseMiniMode(mode){
 miniMode=mode;basketRound=null;swipeFrom=null;keys.clear();
 el('basketTitle').textContent=miniTitles[mode];
 el('basketHelp').textContent=miniHelp[mode];
 for(const [id,value] of [['miniCatch','catch'],['miniSlice','slice'],['miniParking','parking'],['miniBurger','burger']]){
  el(id).setAttribute?.('aria-pressed',mode===value);
 }
 el('burgerControls').hidden=true;
 el('parkingControls').hidden=true;el('miniFinish').hidden=true;resetParkingControls();
 el('basketStart').hidden=false;
 el('basketStart').textContent='Jogar';
 el('basketScore').textContent='';
 el('basketReaction').hidden=true;
}
el('miniCatch').onclick=()=>chooseMiniMode('catch');
el('miniSlice').onclick=()=>chooseMiniMode('slice');
el('miniParking').onclick=()=>chooseMiniMode('parking');
el('miniBurger').onclick=()=>chooseMiniMode('burger');
for(const [id,ingredient] of [['ingredientBread','Pão'],['ingredientMeat','Carne'],['ingredientCheese','Queijo'],['ingredientSalad','Salada']]){
 el(id).onclick=()=>addIngredient(ingredient);
}
function openMinigames(fromWelcome=false){
 returnToWelcome=fromWelcome;
 keys.clear();stick=null;basketRound=null;
 if(welcome.open)welcome.close();
 if(shop.open)shop.close();
 chooseMiniMode('catch');
 minigames.showModal();
}
function closeMinigames(){
 keys.clear();resetParkingControls();basketRound=null;minigames.close();
 if(returnToWelcome)welcome.showModal();
}
el('welcomePlay').onclick=()=>welcome.close();
el('welcomeMini').onclick=()=>openMinigames(true);
el('shopMini').onclick=()=>openMinigames();
el('basketInvite').onclick=()=>{basketInviteUntil=0;openMinigames();};
el('basketBack').onclick=closeMinigames;
minigames.addEventListener('cancel',event=>{event.preventDefault();closeMinigames();});
el('basketStart').onclick=()=>{
  keys.clear();basketRound=newBasketRound();el('basketStart').hidden=true;el('basketReaction').hidden=true;
 if(miniMode==='parking'){
  const level=currentParkingLevel(),[x,y,angle]=parkingLevels[level].start;
  Object.assign(basketRound,{level,x,y,angle,speed:0,aligned:0});
  el('parkingControls').hidden=false;
 }else if(miniMode!=='burger')el('miniFinish').hidden=false;
 if(miniMode==='burger'){
  Object.assign(basketRound,{served:0,ingredient:0,wrong:false});
  el('burgerControls').hidden=false;
  updateExtraMini(0);
 }
};
function miniCoordinates(event){
 const bounds=basketCanvas.getBoundingClientRect();
 return {x:(event.clientX-bounds.left)*basketWidth/bounds.width,y:(event.clientY-bounds.top)*basketHeight/bounds.height};
}
basketCanvas.onpointerdown=event=>{
 if(!event.isPrimary)return;
 basketCanvas.setPointerCapture(event.pointerId);
 const point=miniCoordinates(event);
 if(miniMode==='slice')swipeFrom=point;
 else moveBasket(point.x);
};
basketCanvas.onpointermove=event=>{
 if(!basketCanvas.hasPointerCapture(event.pointerId))return;
 const point=miniCoordinates(event);
 if(miniMode==='slice'&&swipeFrom){sliceFruit(swipeFrom,point);swipeFrom=point;}
 else if(miniMode==='catch')moveBasket(point.x);
};
basketCanvas.onlostpointercapture=()=>{swipeFrom=null;};
const parkingWheel=el('parkingWheel');
parkingWheel.onpointerdown=event=>{
 if(wheelPointer!==null)return;
 wheelPointer=event.pointerId;wheelOrigin=event.clientX;
 parkingWheel.setPointerCapture(event.pointerId);
};
parkingWheel.onpointermove=event=>{
 if(event.pointerId===wheelPointer)setWheelSteer((event.clientX-wheelOrigin)/45);
};
parkingWheel.onpointerup=parkingWheel.onpointercancel=parkingWheel.onlostpointercapture=event=>{
 if(event.pointerId===wheelPointer){wheelPointer=null;setWheelSteer(0);}
};
addEventListener('blur',resetParkingControls);
for(const id of ['parkingGas','parkingReverse']){
 const button=el(id);
 button.onpointerdown=event=>{button.setPointerCapture(event.pointerId);parkingControls.add(id);button.setAttribute('aria-pressed','true');};
 button.onpointerup=button.onpointercancel=button.onlostpointercapture=()=>{parkingControls.delete(id);button.setAttribute('aria-pressed','false');};
}
welcome.showModal();
function frame(now){
 const dt=Math.min(.04,(now-(last||now))/1000);last=now;
 if(minigames.open){updateBasket(dt);drawBasket();}
 else if(!welcome.open&&!shop.open&&!resetDialog.open)update(dt);
 if(now>=nextHud){hud();nextHud=now+120;}
 draw();requestAnimationFrame(frame);
}
setInterval(save,4000);
requestAnimationFrame(frame);


})();




































































