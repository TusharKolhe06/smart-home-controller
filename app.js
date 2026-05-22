function nowDateTime(){ return new Date().toLocaleString(); }

function notify(msg){
  if(!("Notification" in window)) return;
  if(Notification.permission==="granted") new Notification("Smart Home",{body:msg});
  else Notification.requestPermission();
}

function log(msg){
  const el=document.getElementById('log');
  const t=document.createElement('p');
  t.textContent=`[${new Date().toLocaleTimeString()}] ${msg}`;
  el.appendChild(t);
  el.scrollTop=el.scrollHeight;
}

// ★★★ CCTV CAMERA CODE ★★★
let camStream=null;

async function startCCTV(){
  try{
    camStream = await navigator.mediaDevices.getUserMedia({
      video:{facingMode:"environment"},
      audio:false
    });
    document.getElementById("cctvView").srcObject = camStream;
    log("CCTV Started at " + nowDateTime());
    notify("CCTV Started");
  }catch(err){
    log("CCTV Error: " + err.message);
  }
}

function stopCCTV(){
  if(camStream){
    camStream.getTracks().forEach(t=>t.stop());
    document.getElementById("cctvView").srcObject=null;
    log("CCTV Stopped at " + nowDateTime());
    notify("CCTV Stopped");
  }
}

document.getElementById("camStart").onclick = startCCTV;
document.getElementById("camStop").onclick = stopCCTV;

// ★★★ DEVICE CLASS (unchanged) ★★★
class Appliance{
  constructor(name,watts){this.name=name;this.watts=watts;this.state=false;this.timer=null;this.endsAt=null;this.onChange=()=>{};}

  turnOn(){if(!this.state){this.state=true;log(`${this.name} ON at ${nowDateTime()}`);notify(`${this.name} ON`);}this._notify();}
  turnOff(auto=false){if(this.state){this.state=false;log(`${this.name} OFF at ${nowDateTime()}`);notify(`${this.name} OFF`);}this.clearTimer();this._notify();}
  setTimer(sec){sec=Number(sec)||0;if(sec<=0)return;this.clearTimer();this.endsAt=Date.now()+sec*1000;log(`${this.name} will OFF in ${sec}s`);this.timer=setTimeout(()=>this.turnOff(true),sec*1000);}
  clearTimer(){if(this.timer)clearTimeout(this.timer);this.timer=null;this.endsAt=null;}
  remaining(){return this.endsAt?Math.ceil((this.endsAt-Date.now())/1000):0;}
  _notify(){this.onChange(this);updateVisual(this.name,this.state);updateLiveBar();}
}

// ★★★ Device creation (unchanged) ★★★
const defaults=[
  {name:'Light',watts:12},
  {name:'Fan',watts:45},
  {name:'Air Conditioner',watts:1200},
  {name:'Heater',watts:1000}
];

const grid=document.getElementById('deviceGrid');
const tpl=document.getElementById('deviceTpl');
const devices=new Map();

defaults.forEach(d=>{
  const a=new Appliance(d.name,d.watts);
  const n=tpl.content.firstElementChild.cloneNode(true);
  n.querySelector('.title').textContent=d.name;

  const dot=n.querySelector('.status-dot');
  const txt=n.querySelector('.status-text');
  const time=n.querySelector('.timer-left');
  const sec=n.querySelector('.seconds');

  n.querySelector('.btn-on').onclick=()=>a.turnOn();
  n.querySelector('.btn-off').onclick=()=>a.turnOff();
  n.querySelector('.set-timer').onclick=()=>a.setTimer(sec.value);

  a.onChange=()=>{
    dot.style.background=a.state?'var(--good)':'var(--bad)';
    txt.textContent=a.state?'ON':'OFF';
    time.textContent=a.endsAt?`Timer: ${a.remaining()}s left`:"Timer: none";
  };

  setInterval(()=>{if(a.endsAt)a.onChange();},1000);
  grid.appendChild(n);
  devices.set(d.name,a);
});

// ★★★ Live Bar Update ★★★
function updateLiveBar(){
  let on=0,p=0;
  devices.forEach(d=>{if(d.state){on++;p+=d.watts;}});
  document.getElementById("liveDevices").textContent=on;
  document.getElementById("livePower").textContent=p;
}

// ★★★ Update Visual ★★★
function updateVisual(name,on){
  if(name==='Light')document.getElementById('bulb').classList.toggle('on',on);
  if(name==='Fan')document.querySelectorAll('#fan .blade').forEach(b=>b.classList.toggle('spin',on));
  if(name==='Air Conditioner')document.getElementById('acAir').classList.toggle('off',!on);
  if(name==='Heater')document.getElementById('heaterBox').classList.toggle('on',on);
}

// Torch
let streamTrack=null;
async function turnTorch(on){
  try{
    if(!streamTrack){
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}});
      streamTrack=stream.getVideoTracks()[0];
    }
    await streamTrack.applyConstraints({advanced:[{torch:on}]});
    log(`Torch ${on?"ON":"OFF"} at ${nowDateTime()}`);
  }catch(err){log("Torch Error: "+err.message);}
}
document.getElementById("torchOn").onclick=()=>turnTorch(true);
document.getElementById("torchOff").onclick=()=>turnTorch(false);

// Clock & Temp Simulation
setInterval(()=>document.getElementById('liveClock').textContent=new Date().toLocaleTimeString(),1000);
setInterval(()=>{
  document.getElementById('liveTemp').textContent=(20+Math.random()*10).toFixed(1)+' °C';
  document.getElementById('liveHumid').textContent=(40+Math.random()*20).toFixed(1)+' %';
},3000);

