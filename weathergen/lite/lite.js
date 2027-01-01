// ========== NIXIE CLOCK INTERACTION ==========
var clockHoldTimer=null;var clockIsHeld=false;var clockIsSnapped=false;
var clockIsDragging=false;var clockStartX=0;var clockStartY=0;var clockDragDir=null;
var clockCurrentPct=100;var CLOCK_HOLD_DELAY=300;var CLOCK_SNAP_THRESHOLD=90;var CLOCK_MAX_BAR=210;

function getClockXY(e){var t=e.touches?e.touches[0]:e;return{x:t.clientX,y:t.clientY};}

function clockAddDetents(){
  var track=document.getElementById('tlTrack');
  track.querySelectorAll('.tl-detent').forEach(function(d){d.remove();});
  var n=weatherHistory.length;
  if(n<2)return;
  for(var i=0;i<n;i++){
    var pct=(i/(n-1))*100;
    var det=document.createElement('div');det.className='tl-detent';det.style.left=pct+'%';
    track.appendChild(det);
  }
}

function clockHighlightDetent(pct){
  var track=document.getElementById('tlTrack');
  var dets=track.querySelectorAll('.tl-detent');
  var n=weatherHistory.length;if(n<2)return;
  var nearest=Math.round((pct/100)*(n-1));
  dets.forEach(function(d,i){d.classList.toggle('current',i===nearest);});
}

function clockSetTimeTraveling(pct){
  clockCurrentPct=pct;
  document.getElementById('tlFill').style.width=pct+'%';
  document.getElementById('tlThumb').style.left=pct+'%';
  clockHighlightDetent(pct);
  clockUpdateBarSquish(pct);
  timeTravelTo(pct/100);
  var nixie=document.getElementById('nixieClock');
  if(pct>=98){nixie.classList.remove('traveling');}
  else{nixie.classList.add('traveling');}
}

function clockUpdateBarSquish(pct){
  if(!clockIsSnapped)return;
  var bar=document.getElementById('tlBar');
  if(pct>85){
    var sq=(pct-85)/15;
    bar.style.width=CLOCK_MAX_BAR*(1-sq*0.45)+'px';
    if(sq>0.6)document.getElementById('tlAge').classList.remove('visible');
    else document.getElementById('tlAge').classList.add('visible');
  }else{
    bar.style.width=CLOCK_MAX_BAR+'px';
    document.getElementById('tlAge').classList.add('visible');
  }
}

function clockSnapOpen(){
  clockIsSnapped=true;
  var bar=document.getElementById('tlBar');
  bar.style.width=CLOCK_MAX_BAR+'px';bar.classList.add('visible');
  document.getElementById('tlAge').classList.add('visible');
  document.getElementById('tlVinyl').classList.add('visible');
  document.getElementById('nixieClock').classList.remove('held');
  document.getElementById('dragHintLeft').classList.remove('visible');
  document.getElementById('dragHintUp').classList.remove('visible');
  clockAddDetents();
}

function clockSquishCollapse(){
  clockIsSnapped=false;clockIsDragging=false;clockIsHeld=false;
  var nixie=document.getElementById('nixieClock');
  nixie.classList.remove('held','traveling');
  document.getElementById('dragHintLeft').classList.remove('visible');
  document.getElementById('dragHintUp').classList.remove('visible');
  document.getElementById('tlVinyl').classList.remove('spinning');
  var bar=document.getElementById('tlBar');
  var startW=parseFloat(bar.style.width)||CLOCK_MAX_BAR;
  var startT=performance.now();
  function anim(now){
    var t=Math.min(1,(now-startT)/350);
    var e=t<0.5?2*t*t:1-Math.pow(-2*t+2,3)/2;
    var w=startW*(1-e);bar.style.width=Math.max(0,w)+'px';
    if(w<60){document.getElementById('tlAge').classList.remove('visible');document.getElementById('tlVinyl').classList.remove('visible');}
    if(w<20)bar.classList.remove('visible');
    if(t<1)requestAnimationFrame(anim);
    else{bar.style.width='0';bar.classList.remove('visible');
      document.getElementById('tlAge').classList.remove('visible');
      document.getElementById('tlVinyl').classList.remove('visible');
      document.getElementById('tlFill').style.width='100%';
      document.getElementById('tlThumb').style.left='100%';
      document.getElementById('tlAge').textContent='now';clockCurrentPct=100;
    }
  }
  requestAnimationFrame(anim);goLive();// not after the animation: a hidden tab has none
}

function onClockDown(e){
  e.preventDefault();
  var picker=document.getElementById('sleepPicker');
  if(picker.classList.contains('open')){squishCloseSleepPicker();return;}
  var p=getClockXY(e);clockStartX=p.x;clockStartY=p.y;clockDragDir=null;
  if(clockIsSnapped){clockSquishCollapse();return;}
  clockHoldTimer=setTimeout(function(){
    clockIsHeld=true;
    document.getElementById('nixieClock').classList.add('held');
    if(weatherHistory.length>=2)document.getElementById('dragHintLeft').classList.add('visible');
    document.getElementById('dragHintUp').classList.add('visible');
  },CLOCK_HOLD_DELAY);
  document.addEventListener('mousemove',onClockMove);
  document.addEventListener('mouseup',onClockUp);
  document.addEventListener('touchmove',onClockMove,{passive:false});
  document.addEventListener('touchend',onClockUp);document.addEventListener('touchcancel',onClockUp);
}

function onClockMove(e){
  e.preventDefault();
  if(!clockIsHeld){
    var p2=getClockXY(e);
    if(Math.abs(p2.x-clockStartX)>8||Math.abs(p2.y-clockStartY)>8){clearTimeout(clockHoldTimer);}
    return;
  }
  var p=getClockXY(e);var dx=clockStartX-p.x;var dy=clockStartY-p.y;
  if(!clockDragDir&&(Math.abs(dx)>20||Math.abs(dy)>20)){
    clockDragDir=dy>dx?'up':'left';
    document.getElementById('nixieClock').classList.remove('held');
  }
  if(clockDragDir==='up'&&dy>20){
    document.getElementById('sleepPicker').classList.add('open');
    document.getElementById('dragHintLeft').classList.remove('visible');
    document.getElementById('dragHintUp').classList.remove('visible');
  }
  if(clockDragDir==='left'&&dx>8&&weatherHistory.length>=2){
    clockIsDragging=true;
    document.getElementById('dragHintLeft').classList.remove('visible');
    document.getElementById('dragHintUp').classList.remove('visible');
    if(!clockIsSnapped){
      var w=Math.min(CLOCK_MAX_BAR,Math.max(0,dx*1.2));
      var bar=document.getElementById('tlBar');bar.style.width=w+'px';bar.classList.add('visible');
      if(w/CLOCK_MAX_BAR>0.2)document.getElementById('tlVinyl').classList.add('visible');
      if(w/CLOCK_MAX_BAR>0.35)document.getElementById('tlAge').classList.add('visible');
      if(w>=CLOCK_SNAP_THRESHOLD){
        clockSnapOpen();
        var tr=document.getElementById('tlTrack').getBoundingClientRect();
        if(tr.width>0){var ov=dx*1.2-CLOCK_SNAP_THRESHOLD;var pct=Math.max(0,Math.min(100,100-(ov/tr.width)*100));clockSetTimeTraveling(pct);}
      }
    }else{
      var tr2=document.getElementById('tlTrack').getBoundingClientRect();
      var tx=p.x-tr2.left;var pct2=Math.max(0,Math.min(100,(tx/tr2.width)*100));
      clockSetTimeTraveling(pct2);
    }
  }
}

function onClockUp(){
  clearTimeout(clockHoldTimer);
  document.getElementById('nixieClock').classList.remove('held');
  document.getElementById('dragHintLeft').classList.remove('visible');
  var picker=document.getElementById('sleepPicker');
  if(!picker.classList.contains('open'))document.getElementById('dragHintUp').classList.remove('visible');
  document.removeEventListener('mousemove',onClockMove);
  document.removeEventListener('mouseup',onClockUp);
  document.removeEventListener('touchmove',onClockMove);
  document.removeEventListener('touchend',onClockUp);document.removeEventListener('touchcancel',onClockUp);
  if(!clockIsSnapped){if(clockDragDir!=='up')clockSquishCollapse();}
  else if(clockCurrentPct>=98){clockSquishCollapse();}
  clockIsHeld=false;clockDragDir=null;clockIsDragging=false;
}

function onTlTrackDown(e){
  e.preventDefault();e.stopPropagation();if(!clockIsSnapped)return;clockIsDragging=true;
  clockUpdateFromEvent(e);
  document.addEventListener('mousemove',onTlTrackMove);
  document.addEventListener('mouseup',onTlTrackUp);
  document.addEventListener('touchmove',onTlTrackMove,{passive:false});
  document.addEventListener('touchend',onTlTrackUp);document.addEventListener('touchcancel',onTlTrackUp);
}
function onTlTrackMove(e){e.preventDefault();clockUpdateFromEvent(e);}
function onTlTrackUp(){
  document.removeEventListener('mousemove',onTlTrackMove);
  document.removeEventListener('mouseup',onTlTrackUp);
  document.removeEventListener('touchmove',onTlTrackMove);
  document.removeEventListener('touchend',onTlTrackUp);document.removeEventListener('touchcancel',onTlTrackUp);
  clockIsDragging=false;
  if(clockCurrentPct>=98)clockSquishCollapse();
}
function clockUpdateFromEvent(e){
  if(!clockIsSnapped)return;// closing already
  var r=document.getElementById('tlTrack').getBoundingClientRect();
  var x=(e.touches?e.touches[0].clientX:e.clientX);
  var pct=Math.max(0,Math.min(100,((x-r.left)/r.width)*100));
  clockSetTimeTraveling(pct);
}

// ========== SLEEP PICKER FROM CLOCK ==========
function squishCloseSleepPicker(cb){
  var p=document.getElementById('sleepPicker');
  p.classList.remove('open');p.classList.add('squishing');
  document.getElementById('dragHintUp').classList.remove('visible');
  setTimeout(function(){p.classList.remove('squishing');if(cb)cb();},280);
}

function updateSleepGlow(){
  var nixie=document.getElementById('nixieClock');
  if(sleepEnd<=0){nixie.classList.remove('sleep-full','sleep-half','sleep-dying','sleep-active');return;}
  nixie.classList.add('sleep-active');
  var remaining=Math.max(0,sleepEnd-Date.now());
  var total=sleepEnd-sleepStartTime;
  var pct=total>0?remaining/total:0;
  nixie.classList.remove('sleep-full','sleep-half','sleep-dying');
  if(pct>0.5)nixie.classList.add('sleep-full');
  else if(pct>0.15)nixie.classList.add('sleep-half');
  else nixie.classList.add('sleep-dying');
}
var sleepStartTime=0;
var sleepGlowInterval=null;

function initClockInteraction(){
  var nixie=document.getElementById('nixieClock');
  var track=document.getElementById('tlTrack');
  var thumb=document.getElementById('tlThumb');
  nixie.addEventListener('mousedown',onClockDown);
  nixie.addEventListener('touchstart',onClockDown,{passive:false});
  track.addEventListener('mousedown',onTlTrackDown);
  track.addEventListener('touchstart',onTlTrackDown,{passive:false});
  thumb.addEventListener('mousedown',onTlTrackDown);
  thumb.addEventListener('touchstart',onTlTrackDown,{passive:false});

  // Sleep picker buttons
  document.querySelectorAll('[data-slp]').forEach(function(btn){
    btn.addEventListener('click',function(){
      var dur=parseInt(this.dataset.slp);
      document.querySelectorAll('[data-slp]').forEach(function(b){b.classList.remove('active');});
      this.classList.add('active');
      // Sync with existing sleep timer + mix tab buttons
      startSleepTimer(dur);
      sleepStartTime=Date.now();
      // Sync mix tab buttons
      document.querySelectorAll('[data-sleep]').forEach(function(b){b.classList.remove('active');});
      var matchBtn=document.querySelector('[data-sleep="'+dur+'"]');
      if(matchBtn)matchBtn.classList.add('active');
      else document.querySelector('[data-sleep="0"]').classList.add('active');
      if(dur>0){
        clearInterval(sleepGlowInterval);
        updateSleepGlow();
        sleepGlowInterval=setInterval(updateSleepGlow,10000);
      }else{
        clearInterval(sleepGlowInterval);
        updateSleepGlow();
      }
      setTimeout(function(){squishCloseSleepPicker();},300);
    });
  });

  // Click outside to dismiss picker
  document.addEventListener('mousedown',function(e){
    var p=document.getElementById('sleepPicker');
    if(!p.classList.contains('open'))return;
    if(p.contains(e.target)||nixie.contains(e.target))return;
    squishCloseSleepPicker();
  });
  document.addEventListener('touchstart',function(e){
    var p=document.getElementById('sleepPicker');
    if(!p.classList.contains('open'))return;
    if(p.contains(e.target)||nixie.contains(e.target))return;
    squishCloseSleepPicker();
  },{passive:true});
}

const CHORDS={
  sunny:[{n:'Imaj7',notes:[60,64,67,71],b:48},{n:'vim7',notes:[69,72,76,79],b:45},{n:'IVmaj7',notes:[65,69,72,76],b:53},{n:'V7',notes:[67,71,74,77],b:43},{n:'iii7',notes:[64,67,71,74],b:52}],
  night:[{n:'im9',notes:[60,63,67,70,74],b:48},{n:'bVImaj7',notes:[68,72,75,79],b:44},{n:'bIII',notes:[63,67,70,75],b:51},{n:'bVII7',notes:[70,74,77,81],b:46},{n:'iv7',notes:[65,68,72,75],b:53}],
  partlycloudy:[{n:'Imaj9',notes:[60,64,67,71,74],b:48},{n:'IVmaj7',notes:[65,69,72,76],b:53},{n:'vim9',notes:[69,72,76,79],b:45},{n:'ii7',notes:[62,65,69,72],b:50},{n:'Vsus',notes:[67,72,74,77],b:43}],
  cloudy:[{n:'im7',notes:[60,63,67,70],b:48},{n:'bVII',notes:[70,74,77,82],b:46},{n:'bVI',notes:[68,72,75,80],b:44},{n:'iv',notes:[65,68,72,77],b:53}],
  rain:[{n:'im9',notes:[60,63,67,70,74],b:48},{n:'bIImaj7',notes:[61,65,68,72],b:49},{n:'bVII9',notes:[70,74,77,81],b:46},{n:'iv9',notes:[65,68,72,75],b:53}],
  lightstorm:[{n:'im',notes:[60,63,67,72],b:48},{n:'bII',notes:[61,65,68,73],b:49},{n:'bVII',notes:[70,73,77,82],b:46},{n:'iv',notes:[65,68,72,77],b:53}],
  heavystorm:[{n:'i',notes:[60,63,67],b:48},{n:'bII',notes:[61,64,68],b:49},{n:'v',notes:[67,70,74],b:43},{n:'bVII',notes:[70,73,77],b:46}],snow:[{n:'Imaj7',notes:[62,66,69,73],b:50},{n:'#IVdim',notes:[68,71,74,78],b:56},{n:'ii7',notes:[64,68,71,73],b:52},{n:'Vsus',notes:[69,74,76,78],b:45},{n:'vi',notes:[71,74,78,81],b:47}],fog:[{n:'isus2',notes:[62,64,69,74],b:50},{n:'ivsus4',notes:[67,72,74,77],b:55},{n:'v9',notes:[69,72,76,79,83],b:45},{n:'bVIIadd9',notes:[72,76,79,74],b:48},{n:'iiisus',notes:[65,69,72,76],b:53},{n:'vi9',notes:[71,74,77,81,64],b:47}]};
const SCALES={sunny:[60,62,64,67,69,71,72,74,76,79,81,83,84],night:[60,63,65,67,68,70,72,75,77,79,80,82,84],partlycloudy:[60,62,64,67,69,71,72,74,76,79,81,83],cloudy:[60,63,65,67,68,70,72,75,77,79,80,82,84],rain:[60,63,65,67,68,70,72,75,77,79,80,82,84],lightstorm:[60,61,63,65,67,68,70,72,73,75,77,79,80],heavystorm:[60,61,63,65,67,68,70,72,73,75,77,79],snow:[62,64,66,68,69,71,73,74,76,78,80,81,83,85],fog:[62,64,65,67,69,71,72,74,76,77,79,81,83,84,86]};
const C2M={};[32,34,36].forEach(c=>C2M[c]='sunny');[27,31,33].forEach(c=>C2M[c]='night');[29,30,44].forEach(c=>C2M[c]='partlycloudy');[20,19].forEach(c=>C2M[c]='fog');[26,28,21,22].forEach(c=>C2M[c]='cloudy');[9,10,11,12,35,40,5,6,7,8,13,15,18].forEach(c=>C2M[c]='rain');[14,16,17].forEach(c=>C2M[c]='snow');[37,38,39,47,23,24,25].forEach(c=>C2M[c]='lightstorm');[0,1,2,3,4,45,46].forEach(c=>C2M[c]='heavystorm');[41,42,43].forEach(c=>C2M[c]='snow');for(let i=0;i<48;i++)if(!C2M[i])C2M[i]='cloudy';
const ZIPS=['89032','44101','02115','11101','45701','39320','02908','48103','96706','19934','90210','10001','60614','30301','98101','33101','78201','85001','97201','80202','96815','99501','05401','87501','29401','37203',
  'Reykjavík, Iceland','London, United Kingdom','Paris, France','Lisbon, Portugal','Bergen, Norway','Helsinki, Finland','Berlin, Germany','Rome, Italy','Athens, Greece','Istanbul, Turkey','Cairo, Egypt','Nairobi, Kenya','Cape Town, South Africa','Dakar, Senegal','Dubai, United Arab Emirates','Mumbai, India','Kathmandu, Nepal','Bangkok, Thailand','Singapore, Singapore','Hanoi, Vietnam','Tokyo, Japan','Sapporo, Japan','Seoul, South Korea','Sydney, Australia','Wellington, New Zealand','Lima, Peru','Buenos Aires, Argentina','Ushuaia, Argentina','Mexico City, Mexico','Vancouver, BC','Montréal, QC'];
const MN={sunny:'Sunny',night:'Night',partlycloudy:'Partly Cloudy',cloudy:'Cloudy',rain:'Rain',lightstorm:'Storm',heavystorm:'Heavy Storm',snow:'Snow',fog:'Fog'};
const MK={sunny:'C major',night:'C minor',partlycloudy:'C major',cloudy:'C minor',rain:'C minor',lightstorm:'C minor',heavystorm:'C minor',snow:'D Lydian',fog:'D Dorian'};
const MB={sunny:'badge-sunny',night:'badge-night',partlycloudy:'badge-partlycloudy',cloudy:'badge-cloudy',rain:'badge-rain',lightstorm:'badge-storm',heavystorm:'badge-storm',snow:'badge-snow',fog:'badge-fog'};
let actx=null,S={playing:false,stopped:false,drifting:false,shaped:false,weather:{temperature:72,humidity:50,windspeed:8,pressure:30,direction:180,conditionCode:32,conditionText:'sunny',utcOffset:null},mode:'sunny',forceMode:'auto',vol:{bell:.65,pad:.55,bass:.45,tex:.4,perc:.3,fx:.35,master:.7},chordIdx:0,melPhrase:[],melPP:[],melPI:0,timeOfDay:'day',bpm:40};
function tod(){const h=new Date().getHours();return h>=5&&h<8?'dawn':h>=8&&h<17?'day':h>=17&&h<21?'evening':'night'}
function tdm(){if(typeof NG!=='undefined'&&NG&&NG.on)return 1;return{night:.5,dawn:.65,evening:.75,day:1}[S.timeOfDay]||1}
function tbm(){if(typeof NG!=='undefined'&&NG&&NG.on)return 1;return{night:.6,dawn:.8,evening:.85,day:1}[S.timeOfDay]||1}
function m2f(m){return 440*Math.pow(2,(m-69)/12)}
function quantize(midi,cn){if(Math.random()>.3||!cn.length)return midi;let best=cn[0],bd=999;cn.forEach(c=>{for(let o=-2;o<=2;o++){const n=c+o*12,d=Math.abs(n-midi);if(d<bd){bd=d;best=n}}});return best}
class Brown{constructor(mn,mx,sc){this.mn=mn;this.mx=mx;this.sc=sc;this.v=mn+Math.random()*(mx-mn)}next(){this.v+=(Math.random()-.5)*2*this.sc;this.v=Math.max(this.mn,Math.min(this.mx,this.v));return this.v}ni(){return Math.round(this.next())}ss(s){this.sc=s}}
function genP(sc,len){const b=new Brown(0,sc.length-1,2);const p=[];for(let i=0;i<len;i++)p.push(sc[b.ni()]);return p}
function snapToScale(n,sc){if(!sc||!sc.length||sc.indexOf(n)>=0)return n;var best=sc[0],bd=Math.abs(n-sc[0]);for(var i=1;i<sc.length;i++){var d=Math.abs(n-sc[i]);if(d<bd||(d===bd&&sc[i]>best)){bd=d;best=sc[i]}}return best}
function procP(p,sc){if(p.length<4)return[...p];const ss=Math.max(1,Math.floor(p.length/4));const sg=[];for(let i=0;i<4;i++)sg.push(p.slice(i*ss,i===3?p.length:(i+1)*ss));const r=Math.random();if(r<.45)return[...p];if(r<.6)return[...p].reverse();if(r<.75)return sg.map(s=>[...s].reverse()).flat();if(r<.88)return[...sg].sort(()=>Math.random()-.5).flat();const c=p.reduce((a,b)=>a+b,0)/p.length;return p.map(n=>snapToScale(Math.round(2*c-n),sc))}
// Output level (v7.2)
var OUT_LIFT=Math.pow(10,18/20);
function guardCurve(){var N=4097,a=new Float32Array(N),k=0.7,top=0.8414;for(var i=0;i<N;i++){var x=2*i/(N-1)-1,m=Math.abs(x);a[i]=m<=k?x:(x<0?-1:1)*(k+(top-k)*Math.tanh((m-k)/(top-k)))}return a}
function unlockAudio(c){const b=c.createBuffer(1,1,c.sampleRate);const s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start(0);if(c.state==='suspended')c.resume()}
function playBell(c,midi,vel,dur,pan,dest){if(typeof vizBellPulse==="function")vizBellPulse();var T=getT().bell;var n=c.currentTime,f=m2f(midi+(T.oct||0)),v=vel*0.15*tbm();var car=c.createOscillator();car.type='sine';car.frequency.value=f;var mod=c.createOscillator();mod.type='sine';mod.frequency.value=f*(T.ratio+Math.random()*0.02);var mg=c.createGain();mg.gain.setValueAtTime(f*T.depth,n);mg.gain.exponentialRampToValueAtTime(Math.max(f*0.03,1),n+dur*T.decay);mod.connect(mg);mg.connect(car.frequency);var sub=c.createOscillator();sub.type='sine';sub.frequency.value=f*0.5;var sg=c.createGain();sg.gain.setValueAtTime(v*T.sub,n);sg.gain.linearRampToValueAtTime(v*0.1,n+dur*0.3);sg.gain.exponentialRampToValueAtTime(0.0001,n+dur);var env=c.createGain();var atk=Math.min(T.atkMn+Math.random()*(T.atkMx-T.atkMn),dur*0.6);env.gain.setValueAtTime(0,n);env.gain.linearRampToValueAtTime(v,n+atk);env.gain.setValueAtTime(v,n+Math.max(atk,dur*0.35));env.gain.exponentialRampToValueAtTime(0.0001,n+dur);var fl=c.createBiquadFilter();fl.type='lowpass';fl.frequency.setValueAtTime(Math.min(f*T.filtMul*tbm(),12000),n);fl.frequency.exponentialRampToValueAtTime(Math.max(f*1.2,100),n+dur*T.filtDec);fl.Q.value=0.7;var pn=c.createStereoPanner();pn.pan.value=Math.max(-1,Math.min(1,pan));car.connect(fl);sub.connect(sg);sg.connect(fl);if(T.formant){var bf1=c.createBiquadFilter();bf1.type='bandpass';bf1.frequency.value=T.f1;bf1.Q.value=T.f1Q;var bf2=c.createBiquadFilter();bf2.type='bandpass';bf2.frequency.value=T.f2;bf2.Q.value=T.f2Q;var dryG=c.createGain();dryG.gain.value=0.5;var fmix=c.createGain();fmix.gain.value=0.5;fl.connect(dryG);fl.connect(bf1);fl.connect(bf2);bf1.connect(fmix);bf2.connect(fmix);dryG.connect(env);fmix.connect(env)}else{fl.connect(env)}env.connect(pn);pn.connect(dest);car.start(n);mod.start(n);sub.start(n);car.stop(n+dur+0.1);mod.stop(n+dur+0.1);sub.stop(n+dur+0.1)}
function playPad(c,notes,vel,dur,dest){const n=c.currentTime,v=vel*.07,atk=2.5+Math.random()*2;var hs=[];notes.forEach((midi,i)=>{var PT=getT().pad;var f=m2f(midi);var osc=c.createOscillator();osc.type=PT.wave||'sine';osc.frequency.value=f;osc.detune.value=(Math.random()-0.5)*PT.det;var lfo=c.createOscillator();lfo.frequency.value=PT.lfoR+Math.random()*0.05;var lg=c.createGain();lg.gain.value=v*PT.lfoD;lfo.connect(lg);const env=c.createGain();env.gain.setValueAtTime(0,n);env.gain.linearRampToValueAtTime(v,n+atk);env.gain.setValueAtTime(v,n+Math.max(dur-atk,atk+.1));env.gain.linearRampToValueAtTime(0,n+dur);lg.connect(env.gain);var fl=c.createBiquadFilter();fl.type='lowpass';fl.frequency.value=PT.filtB+i*PT.filtS;fl.Q.value=.5;const pn=c.createStereoPanner();pn.pan.value=(i/(notes.length-1||1))*.5-.25;osc.connect(fl);fl.connect(env);env.connect(pn);pn.connect(dest);osc.start(n);lfo.start(n);osc.stop(n+dur+.1);lfo.stop(n+dur+.1);hs.push({g:env,o:osc,l:lfo})});return hs}
function playBass(c,midi,vel,dur,dest){const n=c.currentTime,f=m2f(midi),v=vel*.1;const osc=c.createOscillator();osc.type='sine';osc.frequency.value=f;const env=c.createGain();env.gain.setValueAtTime(0,n);env.gain.linearRampToValueAtTime(v,n+3);env.gain.setValueAtTime(v,n+Math.max(dur-3,3.1));env.gain.linearRampToValueAtTime(0,n+dur);const fl=c.createBiquadFilter();fl.type='lowpass';fl.frequency.value=200;fl.Q.value=.5;osc.connect(fl);fl.connect(env);env.connect(dest);osc.start(n);osc.stop(n+dur+.1);return {g:env,o:osc}}
function playTexture(c,midi,vel,dur,pan,dest){const n=c.currentTime,f=m2f(midi),v=vel*.04*tbm();for(let g=0;g<3;g++){const off=Math.random()*dur*.3,gd=1+Math.random()*2,gf=f*(1+(Math.random()-.5)*.02);const o1=c.createOscillator();o1.type='sine';o1.frequency.value=gf;const o2=c.createOscillator();o2.type='sine';o2.frequency.value=gf*2.002;const env=c.createGain();env.gain.setValueAtTime(0,n+off);env.gain.linearRampToValueAtTime(v,n+off+gd*.4);env.gain.linearRampToValueAtTime(0,n+off+gd);const fl=c.createBiquadFilter();fl.type='bandpass';fl.frequency.value=gf*2;fl.Q.value=2;const pn=c.createStereoPanner();pn.pan.value=Math.max(-1,Math.min(1,pan+(Math.random()-.5)*.4));o1.connect(fl);o2.connect(fl);fl.connect(env);env.connect(pn);pn.connect(dest);o1.start(n+off);o2.start(n+off);o1.stop(n+off+gd+.1);o2.stop(n+off+gd+.1)}}
function playPerc(c,type,vel,dest){const n=c.currentTime,v=vel*0.25;const pn=c.createStereoPanner();pn.pan.value=(Math.random()-.5)*.8;if(type==='woodtap'){const buf=c.createBuffer(1,c.sampleRate*0.12,c.sampleRate);const d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);const src=c.createBufferSource();src.buffer=buf;const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=800+Math.random()*600;bp.Q.value=3;const env=c.createGain();env.gain.setValueAtTime(v,n);env.gain.exponentialRampToValueAtTime(0.0001,n+0.15);src.connect(bp);bp.connect(env);env.connect(pn);pn.connect(dest);src.start(n)}else if(type==='brush'){const dur=.15+Math.random()*.1;const buf=c.createBuffer(1,c.sampleRate*dur,c.sampleRate);const d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*.3;const src=c.createBufferSource();src.buffer=buf;const hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=3000;const env=c.createGain();env.gain.setValueAtTime(0,n);env.gain.linearRampToValueAtTime(v*0.6,n+0.02);env.gain.exponentialRampToValueAtTime(.0001,n+dur);src.connect(hp);hp.connect(env);env.connect(pn);pn.connect(dest);src.start(n)}else{const f=1200+Math.random()*2000;const osc=c.createOscillator();osc.type='sine';osc.frequency.value=f;const env=c.createGain();env.gain.setValueAtTime(v*0.7,n);env.gain.exponentialRampToValueAtTime(0.0001,n+0.8);osc.connect(env);env.connect(pn);pn.connect(dest);osc.start(n);osc.stop(n+.7)}}
function playField(c,type,vel,dest){const n=c.currentTime;if(type==='rain'){const dur=4+Math.random()*6;const buf=c.createBuffer(2,c.sampleRate*dur,c.sampleRate);for(let ch=0;ch<2;ch++){const d=buf.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}const src=c.createBufferSource();src.buffer=buf;const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=2500+Math.random()*2000;bp.Q.value=.3;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=4000;const env=c.createGain();env.gain.setValueAtTime(0,n);env.gain.linearRampToValueAtTime(vel*.06,n+1.5);env.gain.setValueAtTime(vel*.06,n+dur-2);env.gain.linearRampToValueAtTime(0,n+dur);src.connect(bp);bp.connect(lp);lp.connect(env);env.connect(dest);src.start(n)}else if(type==='wind'){const dur=6+Math.random()*8;const buf=c.createBuffer(2,c.sampleRate*dur,c.sampleRate);for(let ch=0;ch<2;ch++){const d=buf.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}const src=c.createBufferSource();src.buffer=buf;const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.setValueAtTime(200,n);bp.frequency.exponentialRampToValueAtTime(500+Math.random()*300,n+dur*.5);bp.frequency.exponentialRampToValueAtTime(150,n+dur);bp.Q.value=4;const env=c.createGain();env.gain.setValueAtTime(0,n);env.gain.linearRampToValueAtTime(vel*.04,n+dur*.3);env.gain.linearRampToValueAtTime(0,n+dur);src.connect(bp);bp.connect(env);env.connect(dest);src.start(n)}else if(type==='cloud'){const dur=8+Math.random()*10;const osc=c.createOscillator();osc.type='sine';osc.frequency.value=50+Math.random()*80;const fl=c.createBiquadFilter();fl.type='lowpass';fl.frequency.value=200;const env=c.createGain();env.gain.setValueAtTime(0,n);env.gain.linearRampToValueAtTime(vel*.04,n+3);env.gain.setValueAtTime(vel*.04,n+dur-3);env.gain.linearRampToValueAtTime(0,n+dur);osc.connect(fl);fl.connect(env);env.connect(dest);osc.start(n);osc.stop(n+dur)}else if(type==='thunder'){const dur=3+Math.random()*4;const buf=c.createBuffer(2,c.sampleRate*dur,c.sampleRate);for(let ch=0;ch<2;ch++){const d=buf.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}const src=c.createBufferSource();src.buffer=buf;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=80+Math.random()*60;const env=c.createGain();env.gain.setValueAtTime(0,n);env.gain.linearRampToValueAtTime(vel*.12,n+.1+Math.random()*.3);env.gain.exponentialRampToValueAtTime(.0001,n+dur);src.connect(lp);lp.connect(env);env.connect(dest);src.start(n)}}
var TIMBRES={
  warm:{bell:{ratio:2,depth:0.7,decay:0.7,sub:0.25,atkMn:0.3,atkMx:0.7,filtMul:4,filtDec:0.6,oct:0,formant:false},pad:{det:6,lfoR:0.06,lfoD:0.12,filtB:700,filtS:80},perc:['woodtap','woodtap','brush','ping'],percP:1},
  mellow:{bell:{ratio:1.002,depth:0.15,decay:0.9,sub:0.4,atkMn:0.5,atkMx:1.0,filtMul:2.5,filtDec:0.8,oct:0,formant:true,f1:500,f2:1200,f1Q:8,f2Q:6},pad:{det:10,lfoR:0.04,lfoD:0.18,filtB:500,filtS:50},perc:['brush','brush','woodtap'],percP:0.7},
  dark:{bell:{ratio:1.5,depth:0.4,decay:0.5,sub:0.5,atkMn:0.4,atkMx:0.8,filtMul:2,filtDec:0.4,oct:-12,formant:false},pad:{det:8,lfoR:0.03,lfoD:0.2,filtB:400,filtS:40},perc:['woodtap','woodtap','woodtap'],percP:0.6},
  ethereal:{bell:{ratio:3.001,depth:0.3,decay:0.85,sub:0.1,atkMn:0.6,atkMx:1.2,filtMul:6,filtDec:0.7,oct:12,formant:false},pad:{det:14,lfoR:0.08,lfoD:0.1,filtB:900,filtS:120},perc:['brush','ping','ping'],percP:0.5},
  crystal:{bell:{ratio:3.01,depth:0.15,decay:0.3,sub:0.15,atkMn:0.005,atkMx:0.01,filtMul:3,filtDec:0.6,oct:12,formant:false},pad:{det:4,lfoR:0.03,lfoD:0.06,filtB:500,filtS:40},perc:['brush'],percP:0},
  foggy:{bell:{ratio:1.003,depth:0.2,decay:0.6,sub:0.3,atkMn:0.15,atkMx:0.4,filtMul:2.5,filtDec:0.5,oct:0,formant:false},pad:{det:10,lfoR:0.04,lfoD:0.12,filtB:500,filtS:50,wave:'triangle'},perc:['brush'],percP:0.2}
};
var curTimbre='auto';
var TIMBRE_MAP={sunny:'warm',night:'dark',partlycloudy:'mellow',cloudy:'mellow',rain:'ethereal',lightstorm:'dark',heavystorm:'dark',snow:'crystal',fog:'foggy'};
function getT(){var t=curTimbre;if(t==='auto'){t=TIMBRE_MAP[S.forceMode==='auto'?S.mode:S.forceMode]||'warm'}return TIMBRES[t]||TIMBRES.warm}
var TAPE={off:{wow:0,flutter:0,noise:0,lp:20000},subtle:{wow:0.6,flutter:1.5,noise:0.0005,lp:14000},medium:{wow:1.2,flutter:3,noise:0.002,lp:10000},heavy:{wow:2.5,flutter:5,noise:0.006,lp:7000}};
var curTape='off';
function fadeHandles(hs,sec){if(!hs)return;hs.forEach(function(h){if(!h||!h.g)return;try{var t=h.g.context.currentTime;h.g.gain.cancelScheduledValues(t);h.g.gain.setValueAtTime(h.g.gain.value,t);h.g.gain.linearRampToValueAtTime(0,t+sec);h.o.stop(t+sec+0.05);if(h.l)h.l.stop(t+sec+0.05)}catch(e){}})}
function playCrunch(c,vel,dest,delaySend){var t=c.currentTime;var dur=0.02+Math.random()*0.04;var bufLen=Math.floor(c.sampleRate*dur);var buf=c.createBuffer(1,bufLen,c.sampleRate);var data=buf.getChannelData(0);for(var i=0;i<bufLen;i++)data[i]=(Math.random()*2-1)*(1-i/bufLen);var src=c.createBufferSource();src.buffer=buf;var bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=2000+Math.random()*4000;bp.Q.value=2+Math.random()*4;var pn=c.createStereoPanner();pn.pan.value=(Math.random()-.5)*1.6;var g=c.createGain();g.gain.value=vel*(0.12+Math.random()*0.12);src.connect(bp);bp.connect(g);g.connect(pn);pn.connect(dest);g.connect(delaySend);src.start(t);src.stop(t+dur+0.1);}
function playGlitch(c,intensity,dest){
  var n=c.currentTime;
  var sliceLen=0.03+Math.random()*0.05;
  var repeats=3+Math.floor(Math.random()*4);
  var totalDur=sliceLen*repeats;
  var buf=c.createBuffer(1,Math.floor(c.sampleRate*sliceLen),c.sampleRate);
  var d=buf.getChannelData(0);
  for(var i=0;i<d.length;i++){d[i]=(Math.random()*2-1)*0.7}
  for(var r=0;r<repeats;r++){
    var src=c.createBufferSource();src.buffer=buf;
    var bp=c.createBiquadFilter();bp.type='bandpass';
    bp.frequency.value=300+Math.random()*2000;
    bp.Q.value=5+Math.random()*10;
    var env=c.createGain();
    var t0=n+r*sliceLen;
    var decay=1-(r/repeats)*0.6;
    env.gain.setValueAtTime(0,t0);
    env.gain.linearRampToValueAtTime(intensity*0.4*decay,t0+0.003);
    env.gain.setValueAtTime(intensity*0.4*decay,t0+sliceLen*0.7);
    env.gain.linearRampToValueAtTime(0,t0+sliceLen);
    var pn=c.createStereoPanner();
    pn.pan.value=(Math.random()-0.5)*1.4;
    src.connect(bp);bp.connect(env);env.connect(pn);pn.connect(dest);
    src.start(t0);
  }
}

// ========== AUDIO BUS (singleton - shared effects) ==========
// Fades a noise out for good, also when its slower fade in is still running
function rampOff(p,t){p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);p.linearRampToValueAtTime(0,t+2)}
class AudioBus{
  constructor(){
    actx=new(window.AudioContext||window.webkitAudioContext)();unlockAudio(actx);var c=this.c=actx;
    // Shared buses
    this.dry=c.createGain();this.dry.gain.value=0.55;
    this.revSend=c.createGain();this.revSend.gain.value=0.55;
    this.delaySend=c.createGain();this.delaySend.gain.value=document.getElementById('delayWet').value/100;
    // Snow wind, fog and tape hiss pass these two gates, open only while the visitor's own voice plays
    this.bed=c.createGain();this.bed.gain.value=0;this.bed.connect(this.dry);
    this.hiss=c.createGain();this.hiss.gain.value=0;
    // Reverb
    var rlen=c.sampleRate*5;var rbuf=c.createBuffer(2,rlen,c.sampleRate);
    for(var ch=0;ch<2;ch++){var d=rbuf.getChannelData(ch);for(var i=0;i<rlen;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/rlen,2.5)}
    this.rev=c.createConvolver();this.rev.buffer=rbuf;this.rw=c.createGain();this.rw.gain.value=document.getElementById('reverbWet').value/100;
    this.revSend.connect(this.rev);this.rev.connect(this.rw);
    // Delay
    var del=c.createDelay(2);del.delayTime.value=0.5;var dfb=c.createGain();dfb.gain.value=0.25;
    var dfl=c.createBiquadFilter();dfl.type='lowpass';dfl.frequency.value=2000;
    del.connect(dfl);dfl.connect(dfb);dfb.connect(del);del.connect(this.dry);this.delaySend.connect(del);
    // Master
    this.mg=c.createGain();this.mg.gain.value=S.vol.master;this.dry.connect(this.mg);this.rw.connect(this.mg);
    // Snow LP
    this.snowLP=c.createBiquadFilter();this.snowLP.type='lowpass';this.snowLP.frequency.value=20000;this.snowLP.Q.value=0.7;this.snowActive=false;this.fogActive=false;this.delNode=del;this.delFb=dfb;
    this.shadow=new ShadowChain(c,6);this.shadow.output.connect(this.dry);this.shadow.output.connect(this.revSend);NG.shadow=this.shadow;
    // Compressor
    var comp=c.createDynamicsCompressor();comp.threshold.value=-12;comp.knee.value=20;comp.ratio.value=3;
    this._comp=comp;this.mg.connect(this.snowLP);this.snowLP.connect(comp);
    // Tape
    this.tapeIn=c.createGain();this.tapeIn.gain.value=1;
    this.tapeDel=c.createDelay(0.1);this.tapeDel.delayTime.value=0.01;
    this.tapeWow=c.createOscillator();this.tapeWow.type='sine';this.tapeWow.frequency.value=0.4;
    this.tapeWowG=c.createGain();this.tapeWowG.gain.value=0;
    this.tapeFlut=c.createOscillator();this.tapeFlut.type='sine';this.tapeFlut.frequency.value=6;
    this.tapeFlutG=c.createGain();this.tapeFlutG.gain.value=0;
    this.tapeWow.connect(this.tapeWowG);this.tapeFlut.connect(this.tapeFlutG);
    this.tapeWowG.connect(this.tapeDel.delayTime);this.tapeFlutG.connect(this.tapeDel.delayTime);
    this.tapeLPF=c.createBiquadFilter();this.tapeLPF.type='lowpass';this.tapeLPF.frequency.value=20000;
    this.tapeNoiseG=c.createGain();this.tapeNoiseG.gain.value=0;
    var tnLen=c.sampleRate*2;var tnBuf=c.createBuffer(1,tnLen,c.sampleRate);var tnD=tnBuf.getChannelData(0);for(var ti=0;ti<tnLen;ti++)tnD[ti]=(Math.random()*2-1);
    this.tapeNoise=c.createBufferSource();this.tapeNoise.buffer=tnBuf;this.tapeNoise.loop=true;
    this.tapeNoise.connect(this.hiss);this.hiss.connect(this.tapeNoiseG);
    comp.connect(this.tapeIn);this.tapeIn.connect(this.tapeDel);this.tapeDel.connect(this.tapeLPF);this.vinylLP=c.createBiquadFilter();this.vinylLP.type='lowpass';this.vinylLP.frequency.value=20000;
    this.vinylLP.Q.value=0.7;
    this.vinylHP=c.createBiquadFilter();this.vinylHP.type='highpass';this.vinylHP.frequency.value=20;this.vinylHP.Q.value=0.5;
    this.tapeLPF.connect(this.vinylHP);this.tapeNoiseG.connect(this.vinylHP);
    this.vinylHP.connect(this.vinylLP);
    this.vinylDropG=c.createGain();this.vinylDropG.gain.value=1;
    this.vinylLP.connect(this.vinylDropG);
    // Output (v7.2): lift, limiter, then a guard that lets nothing past -1.5 dBFS
    this.out=c.createGain();this.out.gain.value=OUT_LIFT;
    this.lim=c.createDynamicsCompressor();this.lim.threshold.value=-6;this.lim.knee.value=0;this.lim.ratio.value=20;this.lim.attack.value=0.001;this.lim.release.value=0.15;
    this.limTrim=c.createGain();this.limTrim.gain.value=Math.pow(10,-0.6*(6-6/20)/20);// undo the compressor's built-in makeup gain
    this.guard=c.createWaveShaper();this.guard.curve=guardCurve();
    this.out.connect(this.lim);this.lim.connect(this.limTrim);this.limTrim.connect(this.guard);this.guard.connect(c.destination);
    this.vinylDropG.connect(this.out);
    this.vinylCrackleG=c.createGain();this.vinylCrackleG.gain.value=0;
    this.vinylCrackleLP=c.createBiquadFilter();this.vinylCrackleLP.type='lowpass';this.vinylCrackleLP.frequency.value=6500;this.vinylCrackleLP.Q.value=0.5;
    this.vinylCrackleG.connect(this.vinylCrackleLP);
    this.vinylCrackleLP.connect(this.out);
    this.vinylActive=false;this.vinylCrackleTimer=null;
    this.vinylDel=null;this.vinylWob=null;this.vinylWobG=null;this.vinylDropTimer=null;
    this.tapeWow.start(0);this.tapeFlut.start(0);this.tapeNoise.start(0);
    // AirPlay
    try{var msd=c.createMediaStreamDestination();this.guard.connect(msd);var ael=document.getElementById('airplayAudio');ael.srcObject=msd.stream;ael.play().catch(function(){})}catch(e){}
  }
  noise(on){var t=this.c.currentTime;[this.bed,this.hiss].forEach(function(g){g.gain.setTargetAtTime(on?1:0,t,on?0.1:0.5)})}
  setTape(mode){var T=TAPE[mode]||TAPE.off;var t=this.c.currentTime+0.3;
    this.tapeWowG.gain.linearRampToValueAtTime(T.wow*0.0001,t);
    this.tapeFlutG.gain.linearRampToValueAtTime(T.flutter*0.00001,t);
    this.tapeNoiseG.gain.linearRampToValueAtTime(T.noise,t);
    this.tapeLPF.frequency.linearRampToValueAtTime(T.lp,t)}
  engageSnow(){if(this.snowActive)return;this.snowActive=true;var t=this.c.currentTime;this.snowLP.frequency.linearRampToValueAtTime(1950,t+2);this.revSend.gain.linearRampToValueAtTime(0.75,t+1);this.delaySend.gain.linearRampToValueAtTime(0.45,t+1);this.delNode.delayTime.linearRampToValueAtTime(0.35,t+0.5);this.delFb.gain.linearRampToValueAtTime(0.35,t+0.5);
    if(!this._snowWind){var c=this.c;var wBuf=c.createBuffer(1,c.sampleRate*4,c.sampleRate);var wd=wBuf.getChannelData(0);var last=0;for(var i=0;i<wd.length;i++){var w=last+(Math.random()*2-1)*0.02;if(w>1)w=1;if(w<-1)w=-1;wd[i]=w;last=w;}this._snowWindSrc=c.createBufferSource();this._snowWindSrc.buffer=wBuf;this._snowWindSrc.loop=true;this._snowWindFilt=c.createBiquadFilter();this._snowWindFilt.type='bandpass';this._snowWindFilt.frequency.value=350;this._snowWindFilt.Q.value=0.5;this._snowWindG=c.createGain();this._snowWindG.gain.value=0;this._snowWindSrc.connect(this._snowWindFilt);this._snowWindFilt.connect(this._snowWindG);this._snowWindG.connect(this.bed);this._snowWindSrc.start();this._snowWind=true;}
    this._snowWindG.gain.linearRampToValueAtTime(0.04,t+3);}
  // Fog right after snow, or the other way round (swap): the filter and the reverb already belong to the new one
  disengageSnow(swap){if(!this.snowActive)return;this.snowActive=false;var t=this.c.currentTime;if(!swap){this.snowLP.frequency.linearRampToValueAtTime(20000,t+2);this.revSend.gain.linearRampToValueAtTime(0.55,t+1)}this.delaySend.gain.linearRampToValueAtTime(0.3,t+1);this.delNode.delayTime.linearRampToValueAtTime(0.5,t+0.5);this.delFb.gain.linearRampToValueAtTime(0.25,t+0.5);if(this._snowWindG)rampOff(this._snowWindG.gain,t);}
  engageFog(){if(this.fogActive)return;this.fogActive=true;var c=this.c;var t=c.currentTime;
    this.snowLP.frequency.linearRampToValueAtTime(2400,t+2);this.snowLP.Q.linearRampToValueAtTime(1.5,t+1);
    this.revSend.gain.linearRampToValueAtTime(0.7,t+1);
    if(!this._fogFuzz){
      this._fogFuzz=[];this._fogRisset=[];
      var fLayers=[{bpF:150,bpQ:0.3,lfoR:0.08,lfoRng:80,g:0.018},{bpF:400,bpQ:0.5,lfoR:0.3,lfoRng:200,g:0.008},{bpF:3500,bpQ:0.6,lfoR:0.7,lfoRng:1200,g:0.005}];
      var self=this;
      fLayers.forEach(function(L){
        var bufLen=c.sampleRate*6;var buf=c.createBuffer(2,bufLen,c.sampleRate);
        for(var ch=0;ch<2;ch++){var d=buf.getChannelData(ch);var last=0;for(var i=0;i<bufLen;i++){var w=last+(Math.random()*2-1)*0.04;if(w>1)w=1;if(w<-1)w=-1;d[i]=w;last=w;}}
        var src=c.createBufferSource();src.buffer=buf;src.loop=true;
        var bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=L.bpF;bp.Q.value=L.bpQ;
        var lfo=c.createOscillator();lfo.type='sine';lfo.frequency.value=L.lfoR;
        var lfoG=c.createGain();lfoG.gain.value=L.lfoRng;lfo.connect(lfoG);lfoG.connect(bp.frequency);
        var g=c.createGain();g.gain.value=0;
        var pan=c.createStereoPanner();pan.pan.value=(Math.random()-0.5)*0.8;
        var panLfo=c.createOscillator();panLfo.type='sine';panLfo.frequency.value=0.03+Math.random()*0.05;
        var panLfoG=c.createGain();panLfoG.gain.value=0.4;panLfo.connect(panLfoG);panLfoG.connect(pan.pan);
        src.connect(bp);bp.connect(g);g.connect(pan);pan.connect(self.bed);
        src.start();lfo.start();panLfo.start();
        self._fogFuzz.push({src:src,gain:g,baseG:L.g});
      });
      var NUM_P=10;var CENTER=250;var SIGMA=1.2;
      this._rissetGain=c.createGain();this._rissetGain.gain.value=0;this._rissetGain.connect(this.bed);
      for(var i=0;i<NUM_P;i++){
        var osc=c.createOscillator();osc.type='sine';var g=c.createGain();g.gain.value=0;
        var pan=c.createStereoPanner();pan.pan.value=((i/(NUM_P-1))-0.5)*1.8;
        osc.connect(g);g.connect(pan);pan.connect(this._rissetGain);osc.start();
        this._fogRisset.push({osc:osc,gain:g,pos:i/NUM_P,center:CENTER,sigma:SIGMA});
      }
      this._rissetRate=-0.15;this._rissetLast=performance.now();
      var bus=this;function tickRisset(){
        if(!bus._fogRisset)return;
        if(!bus.fogActive){bus._rissetTicking=false;return;}
        var now=performance.now();var dt=(now-bus._rissetLast)/1000;bus._rissetLast=now;
        var rate=bus._rissetRate;if(bus._fogStutterInt)rate*=(1+bus._fogStutterInt*3);
        var LOW=-4;var HIGH=2;var RANGE=HIGH-LOW;var ct=c.currentTime;
        bus._fogRisset.forEach(function(p){
          p.pos+=rate*dt/RANGE;while(p.pos<0)p.pos+=1;while(p.pos>=1)p.pos-=1;
          var oct=LOW+p.pos*RANGE;var freq=p.center*Math.pow(2,oct);
          var amp=Math.exp(-(oct*oct)/(2*p.sigma*p.sigma));
          p.osc.frequency.linearRampToValueAtTime(Math.max(20,Math.min(freq,16000)),ct+0.05);
          p.gain.gain.linearRampToValueAtTime(amp,ct+0.05);
        });requestAnimationFrame(tickRisset);}
      this._tickRisset=tickRisset;
    }
    this._rissetLast=performance.now();
    if(!this._rissetTicking){this._rissetTicking=true;this._tickRisset();}
    this._fogFuzz.forEach(function(f){f.gain.gain.linearRampToValueAtTime(f.baseG*2,t+3);});
    this._rissetGain.gain.value=0;
    this._fogStutterInt=0;
    // Risset drift scheduler: occasionally peaks through
    var bus=this;
    function scheduleRissetDrift(){
      if(!bus.fogActive)return;
      var ct=bus.c.currentTime;
      // Fade in over 3-4s, hold 8-12s, fade out over 3-4s
      var fadeIn=3+Math.random();var hold=8+Math.random()*4;var fadeOut=3+Math.random();
      bus._rissetGain.gain.setValueAtTime(0,ct);
      bus._rissetGain.gain.linearRampToValueAtTime(0.008,ct+fadeIn);
      bus._rissetGain.gain.setValueAtTime(0.008,ct+fadeIn+hold);
      bus._rissetGain.gain.linearRampToValueAtTime(0,ct+fadeIn+hold+fadeOut);
      var total=(fadeIn+hold+fadeOut)*1000;
      var gap=15000+Math.random()*25000;
      bus._rissetDriftTimer=setTimeout(function(){scheduleRissetDrift()},total+gap);
    }
    // First appearance after a short delay
    this._rissetDriftTimer=setTimeout(function(){scheduleRissetDrift()},5000+Math.random()*8000);}
  disengageFog(swap){if(!this.fogActive)return;this.fogActive=false;var t=this.c.currentTime;this.snowLP.Q.linearRampToValueAtTime(0.7,t+1);
    if(!swap){this.snowLP.frequency.linearRampToValueAtTime(20000,t+2);this.revSend.gain.linearRampToValueAtTime(0.55,t+1)}
    if(this._fogFuzz)this._fogFuzz.forEach(function(f){rampOff(f.gain.gain,t);});
    if(this._rissetGain)rampOff(this._rissetGain.gain,t);
    if(this._rissetDriftTimer){clearTimeout(this._rissetDriftTimer);this._rissetDriftTimer=null;}
    this._fogStutterInt=0;}

  engageVinyl(){
    if(this.vinylActive)return;
    this.vinylActive=true;
    var c=this.c;var t=c.currentTime;
    if(!this.vinylDel){
      this.vinylDel=c.createDelay(0.1);this.vinylDel.delayTime.value=0.01;
      this.vinylWob=c.createOscillator();this.vinylWob.type='sine';this.vinylWob.frequency.value=0.15;
      this.vinylWobG=c.createGain();this.vinylWobG.gain.value=0;
      this.vinylWob.connect(this.vinylWobG);this.vinylWobG.connect(this.vinylDel.delayTime);
      this.vinylWob.start();
      this.tapeLPF.disconnect(this.vinylHP);this.tapeNoiseG.disconnect(this.vinylHP);
      this.tapeLPF.connect(this.vinylDel);this.tapeNoiseG.connect(this.vinylDel);
      this.vinylDel.connect(this.vinylHP);
    }else{
      this.vinylDel.delayTime.setValueAtTime(0.01,c.currentTime);
    }
    this.vinylLP.frequency.cancelScheduledValues(t);
    this.vinylLP.frequency.setValueAtTime(this.vinylLP.frequency.value,t);
    this.vinylLP.frequency.linearRampToValueAtTime(2200,t+2);
    this.vinylHP.frequency.cancelScheduledValues(t);
    this.vinylHP.frequency.setValueAtTime(this.vinylHP.frequency.value,t);
    this.vinylHP.frequency.linearRampToValueAtTime(150,t+2);
    this.vinylLP.Q.setValueAtTime(3.5,t);
    this.vinylWobG.gain.linearRampToValueAtTime(0.003,t+2);
    this.startCrackle();
    this.startDropouts();
  }
  disengageVinyl(){
    if(!this.vinylActive)return;
    this.vinylActive=false;
    var t=this.c.currentTime;
    this.vinylLP.frequency.cancelScheduledValues(t);
    this.vinylLP.frequency.setValueAtTime(this.vinylLP.frequency.value,t);
    this.vinylLP.frequency.linearRampToValueAtTime(20000,t+1.5);
    this.vinylHP.frequency.cancelScheduledValues(t);
    this.vinylHP.frequency.setValueAtTime(this.vinylHP.frequency.value,t);
    this.vinylHP.frequency.linearRampToValueAtTime(20,t+1.5);
    this.vinylLP.Q.linearRampToValueAtTime(0.7,t+1.5);
    this.stopCrackle();
    this.stopDropouts();
    var self=this;
    setTimeout(function(){
      if(self.vinylActive)return;
      if(self.vinylWobG)self.vinylWobG.gain.setValueAtTime(0,self.c.currentTime);
      if(self.vinylDel)self.vinylDel.delayTime.setValueAtTime(0,self.c.currentTime);
    },1600);
  }
  startDropouts(){
    var self=this;
    function dropout(){
      if(!self.vinylActive)return;
      var c=self.c;var t=c.currentTime;
      var isSlow=Math.random()<0.4;
      if(isSlow){
        var dur=0.4+Math.random()*0.8;
        var depth=0.01+Math.random()*0.05;
        self.vinylDropG.gain.setValueAtTime(1,t);
        self.vinylDropG.gain.linearRampToValueAtTime(depth,t+dur*0.4);
        self.vinylDropG.gain.linearRampToValueAtTime(1,t+dur);
      }else{
        var dur=0.08+Math.random()*0.15;
        self.vinylDropG.gain.setValueAtTime(1,t);
        self.vinylDropG.gain.setValueAtTime(0.02,t+0.005);
        self.vinylDropG.gain.linearRampToValueAtTime(1,t+dur);
      }
      self.vinylDropTimer=setTimeout(dropout,5000+Math.random()*10000);
    }
    self.vinylDropTimer=setTimeout(dropout,3000+Math.random()*5000);
  }
  stopDropouts(){
    if(this.vinylDropTimer){clearTimeout(this.vinylDropTimer);this.vinylDropTimer=null}
    this.vinylDropG.gain.cancelScheduledValues(this.c.currentTime);
    this.vinylDropG.gain.setValueAtTime(1,this.c.currentTime);
  }
  startCrackle(){
    var self=this;
    function pop(){
      if(!self.vinylActive)return;
      var c=self.c;var t=c.currentTime;
      var bufLen=Math.floor(c.sampleRate*0.003);
      var buf=c.createBuffer(1,bufLen,c.sampleRate);
      var data=buf.getChannelData(0);
      for(var i=0;i<bufLen;i++){
        data[i]=(Math.random()*2-1)*Math.pow(Math.random(),3);
      }
      var src=c.createBufferSource();src.buffer=buf;
      var isPop=Math.random()<0.12;
      var vol=isPop?(0.06+Math.random()*0.05):(0.015+Math.random()*0.02);
      var dur=isPop?0.06:0.03;
      var g=c.createGain();
      g.gain.setValueAtTime(vol,t);
      g.gain.exponentialRampToValueAtTime(0.001,t+dur);
      var pan=c.createStereoPanner();
      pan.pan.value=(Math.random()-0.5)*1.6;
      src.connect(g);g.connect(pan);pan.connect(self.vinylCrackleG);
      src.start(t);src.stop(t+0.05);
      self.vinylCrackleTimer=setTimeout(pop,500+Math.random()*1500);
    }
    this.vinylCrackleG.gain.cancelScheduledValues(this.c.currentTime);this.vinylCrackleG.gain.setValueAtTime(1,this.c.currentTime);
    pop();
  }
  stopCrackle(){
    if(this.vinylCrackleTimer){clearTimeout(this.vinylCrackleTimer);this.vinylCrackleTimer=null}
    var t=this.c.currentTime;
    this.vinylCrackleG.gain.setValueAtTime(this.vinylCrackleG.gain.value,t);
    this.vinylCrackleG.gain.linearRampToValueAtTime(0,t+1);
  }
}

// ========== VOICE (per-participant audio engine) ==========
class Voice{
  constructor(bus,slot){
    this.bus=bus;this.c=bus.c;this.slot=slot;this.local=slot===0;
    // Per-voice gain nodes
    // Its own level: 1 for the visitor, the slider in its row for a layer or a guest, 0 when muted
    var c=this.c;var vol=this.lv=this.local?1:0.55;
    this.bg=c.createGain();this.bg.gain.value=0.65*vol;
    this.pg=c.createGain();this.pg.gain.value=0.55*vol;
    this.bsg=c.createGain();this.bsg.gain.value=0.45*vol;
    this.tg=c.createGain();this.tg.gain.value=0.4*vol;
    this.rg=c.createGain();this.rg.gain.value=0.3*vol;
    this.fg=c.createGain();this.fg.gain.value=0.35*vol;
    // Connect to shared buses
    var self=this;
    [this.bg,this.rg,this.fg].forEach(function(g){g.connect(bus.dry);g.connect(bus.revSend)});
    [this.pg,this.tg,this.bsg].forEach(function(g){g.connect(bus.shadow.input)});
    this.bg.connect(bus.delaySend);this.tg.connect(bus.delaySend);this.ng=null;
    // Per-voice state
    this.weather={temperature:72,humidity:50,windspeed:8,pressure:30,direction:0,conditionCode:32,conditionText:'Clear',utcOffset:null};
    this.mode='sunny';this.forceMode='auto';this.bpm=40;this.ndm=1;this.tr=0;
    this.melPhrase=genP(SCALES.sunny,12);this.melPP=[...this.melPhrase];this.melPI=0;
    this.chordIdx=0;this.curChord=null;this.playing=false;
    // Brownians
    this.bp=new Brown(0,127,8);this.bo=new Brown(0,127,15);this.bv=new Brown(40,100,10);
    this.po=new Brown(0,127,10);this.pd=new Brown(-60,60,3);
    this._lm=null;
  }
  gm(){return this.forceMode==='auto'?this.mode:this.forceMode}
  um(){var w=this.weather,m=this.gm(),modeChanged=false;
    this.bp.ss(3+Math.max(0,Math.min(1,(w.temperature-30)/80))*10);
    this.bpm=Math.round(30+Math.max(0,Math.min(1,w.windspeed/40))*30);
    this.ndm=0.6+Math.max(0,Math.min(1,(w.pressure-27)/4))*0.8;
    this.tr=Math.round((w.direction/360)*7);this.pd.ss(1+Math.min(1,w.windspeed/40)*4);
    var sc=SCALES[m]||SCALES.sunny;
    if(!this.melPhrase.length||this._lm!==m){this.melPhrase=genP(sc,12);this.melPP=procP(this.melPhrase,sc);this.melPI=0;this.chordIdx=0;this._lm=m;modeChanged=true}
    this.curChord=(CHORDS[m]||CHORDS.sunny)[this.chordIdx%(CHORDS[m]||CHORDS.sunny).length];
    if(this.local){
      S.weather=w;S.mode=this.mode;S.forceMode=this.forceMode;S.bpm=this.bpm;
      S.melPhrase=this.melPhrase;S.melPP=this.melPP;S.melPI=this.melPI;
      S.chordIdx=this.chordIdx;
      // Update reverb based on local humidity
      if(m!=='snow'&&m!=='fog')this.bus.revSend.gain.linearRampToValueAtTime(0.3+(w.humidity/100)*0.4,this.c.currentTime+0.5);
      if(m==='snow'&&!this.bus.snowActive)this.bus.engageSnow();else if(m!=='snow'&&this.bus.snowActive)this.bus.disengageSnow(m==='fog');
      if(m==='fog'&&!this.bus.fogActive)this.bus.engageFog();else if(m!=='fog'&&this.bus.fogActive)this.bus.disengageFog(m==='snow');
      // Cancel canvas holds if mode changed away from them mid-hold
      if(m!=='cloudy')try{stopCloudRoll()}catch(e){}
      if(m!=='fog')try{stopFogStutter()}catch(e){}
    }
    if(modeChanged&&this.ng){if(this.local)ngRetimbreAll(this);this.ng.reset(m);this.ng.applyChord(true)}
  }
  start(){if(this.c.state==='suspended')this.c.resume();unlockAudio(this.c);this.playing=true;this.hushed=false;
    if(sleepSilenced){sleepSilenced=false;if(!sleepEnd)document.getElementById('sleepStatus').textContent='';var sm=this.bus.mg.gain,sn=this.c.currentTime;sm.cancelScheduledValues(sn);sm.setValueAtTime(0,sn);sm.linearRampToValueAtTime(S.vol.master,sn+0.3)}
    var n=this.c.currentTime;[this.bg,this.pg,this.bsg,this.tg,this.rg,this.fg].forEach(function(g){var x=g.gain.value;g.gain.cancelScheduledValues(n);g.gain.setValueAtTime(x,n)});// a Stop may still be fading
    this.levels(0.1);
    this.um();
    if(this.ng){this.ng.stop();this.ng=null}
    if(NG.on){this.ng=new NGVoice(this);this.ng.start()}else{this.xb();this.xp();this.xbs();this.xt();this.xc()}
    this.xr();this.xf();this.xg();this.xsn();if(this.local){this.bus.noise(true);if(isTimeTraveling)this.bus.engageVinyl();updateUI()}}
  restartEngine(){var self=this;['_bt','_pt','_bst','_tt','_ct'].forEach(function(k){clearTimeout(self[k])});if(this.ng){this.ng.stop();this.ng=null}
    if(NG.on){fadeHandles([].concat(this._padHs||[],this._padPrev||[],this._bassHs||[],this._bassPrev||[]),2.5);this._padHs=this._padPrev=this._bassHs=this._bassPrev=null}
    if(NG.on){this.ng=new NGVoice(this);this.ng.start()}else{this.xb();this.xp();this.xbs();this.xt();this.xc()}}
  stop(){this.playing=false;this.hushed=true;['_bt','_pt','_bst','_tt','_rt','_ft','_ct','_gt','_snt'].forEach(function(k){clearTimeout(this[k])}.bind(this));if(this.ng){this.ng.stop();this.ng=null}
    var t=this.c.currentTime+0.5;
    [this.bg,this.pg,this.bsg,this.tg,this.rg,this.fg].forEach(function(g){g.gain.linearRampToValueAtTime(0,t)});
    if(this.local){this.bus.noise(false);updateUI()}}
  dispose(){if(this.playing)this.stop();[this.bg,this.pg,this.bsg,this.tg,this.rg,this.fg].forEach(function(g){try{g.disconnect()}catch(e){}});}
  fadeOut(dur){this.lv=0;var self=this;var t=this.c.currentTime+dur;
    [this.bg,this.pg,this.bsg,this.tg,this.rg,this.fg].forEach(function(g){g.gain.linearRampToValueAtTime(0,t)});
    setTimeout(function(){self.stop()},dur*1000)}
  xb(){if(!this.playing)return;var m=this.gm(),sc=SCALES[m]||SCALES.sunny,dm=tdm(),wn=Math.min(1,this.weather.windspeed/40);
    if(this.bo.next()>50-wn*20-dm*10){var midi;if(this.melPP.length){midi=this.melPP[this.melPI%this.melPP.length];this.melPI++;
      if(this.melPI>=this.melPP.length){this.melPP=procP(this.melPhrase,sc);this.melPI=0;if(Math.random()<0.2){this.melPhrase=genP(sc,12);this.melPP=procP(this.melPhrase,sc)}}}
    else{midi=sc[Math.round((this.bp.ni()/127)*(sc.length-1))]}midi+=this.tr;
    if(this.curChord)midi=quantize(midi,this.curChord.notes);
    var bdur=(0.8+Math.random()*2.2)*this.ndm;playBell(this.c,midi,this.bv.next()/127,bdur,this.pd.next()/100,this.bg);scoreEv('bell',midi,bdur,'',null,scoreColorFor(this));
    if(this.local){flashDot('actBell');updatePD(this.melPP,this.melPI);S.melPP=this.melPP;S.melPI=this.melPI}}
    var self=this;this._bt=setTimeout(function(){self.xb()},(2000+Math.random()*6000)/dm*(1-wn*0.3)/S.density);
    }
  xp(){if(!this.playing)return;var prog=CHORDS[this.gm()]||CHORDS.sunny;var ch=prog[this.chordIdx%prog.length];
    var notes=ch.notes.map(function(n){return n+this.tr}.bind(this));var dur=18+Math.random()*15;
    this._padPrev=this._padHs;this._padHs=playPad(this.c,notes,(0.4+Math.random()*0.3)*tbm(),dur,this.pg);var pcol=scoreColorFor(this);notes.forEach(function(n){scoreEv('pad',n,dur,'',null,pcol)});
    if(this.local){flashDot('actPad');this.curChord=ch;S.chordName=ch.n;document.getElementById('chordDisplay').textContent=ch.n;document.getElementById('vizChord').textContent=ch.n}
    var self=this;this._pt=setTimeout(function(){self.xp()},(dur-3)*1000/S.density)}
  xbs(){if(!this.playing)return;var prog=CHORDS[this.gm()]||CHORDS.sunny;var ch=prog[this.chordIdx%prog.length];
    if(this.local){var bsd=20+Math.random()*10;this._bassPrev=this._bassHs;this._bassHs=[playBass(this.c,ch.b+this.tr,(0.3+Math.random()*0.2)*tbm(),bsd,this.bsg)];scoreEv('bass',ch.b+this.tr,bsd,'',null,null);flashDot('actBass')}
    var self=this;this._bst=setTimeout(function(){self.xbs()},(18000+Math.random()*12000)/S.density)}
  xt(){if(!this.playing)return;var dm=tdm();
    if(Math.random()<0.6*dm&&this.curChord){var note=this.curChord.notes[Math.floor(Math.random()*this.curChord.notes.length)]+this.tr;
    var tn=note+(Math.random()<0.3?12:0),tdur=3+Math.random()*4;playTexture(this.c,tn,(0.3+Math.random()*0.3)*tbm(),tdur,this.pd.next()/100,this.tg);scoreEv('texture',tn,tdur,'',null,scoreColorFor(this));if(this.local)flashDot('actTexture')}
    var self=this;this._tt=setTimeout(function(){self.xt()},(4000+Math.random()*8000)/dm/S.density)}
  xr(){if(!this.playing)return;if(this.gm()==='snow'){var self=this;this._rt=setTimeout(function(){self.xr()},10000);return;}if(this.gm()==='fog'&&Math.random()<0.7){var self=this;this._rt=setTimeout(function(){self.xr()},8000);return;}var dm=tdm(),wn=Math.min(1,this.weather.windspeed/40);
    var tp=getT().percP||1;
    if(this.po.next()>60-wn*15&&Math.random()<tp){var types=getT().perc;
    playPerc(this.c,types[Math.floor(Math.random()*types.length)],0.5+Math.random()*0.3,this.rg);if(this.local)flashDot('actPerc')}
    var self=this;this._rt=setTimeout(function(){self.xr()},(3000+Math.random()*5000)/dm/S.density)}
  xf(){if(!this.playing)return;var m=this.gm(),wn=Math.min(1,this.weather.windspeed/40);
    var fx={sunny:[],night:[],partlycloudy:['cloud'],cloudy:['cloud','wind'],rain:['rain','rain'],lightstorm:['rain','wind','thunder'],heavystorm:['rain','rain','thunder','wind'],snow:['wind'],fog:['wind','cloud']};
    var t=fx[m]||[];if(t.length&&Math.random()<0.5){playField(this.c,t[Math.floor(Math.random()*t.length)],0.5+Math.random()*0.3,this.fg);if(this.local)flashDot('actFX')}
    if(wn>0.3&&Math.random()<0.2)playField(this.c,'wind',0.3,this.fg);
    var self=this;this._ft=setTimeout(function(){self.xf()},(5000+Math.random()*12000)/S.density)}
  xc(){if(!this.playing)return;var prog=CHORDS[this.gm()]||CHORDS.sunny;this.chordIdx=(this.chordIdx+1)%prog.length;
    this.curChord=prog[this.chordIdx];if(this.local)S.chordIdx=this.chordIdx;
    var self=this;this._ct=setTimeout(function(){self.xc()},(20000+Math.random()*20000)/S.density)}
  xg(){if(!this.playing)return;var m=this.gm();var self=this;
    if(m==='lightstorm'||m==='heavystorm'){
      var chance=m==='heavystorm'?0.4:0.2;
      if(Math.random()<chance){var intensity=0.5+Math.random()*0.4;playGlitch(this.c,intensity,this.fg);if(this.local){flashDot('actFX');vizLightning()}}}
    this._gt=setTimeout(function(){self.xg()},(8000+Math.random()*20000)/S.density)}
  xsn(){if(!this.playing)return;var m=this.gm();var self=this;if(m==='snow'&&Math.random()<0.4){var count=1+Math.floor(Math.random()*3);for(var i=0;i<count;i++){(function(delay){setTimeout(function(){if(self.playing&&self.gm()==='snow'){playCrunch(self.c,0.5+Math.random()*0.3,self.fg,self.bus.delaySend);if(self.local)flashDot('actFX')}},delay)})(i*(40+Math.random()*120))}}this._snt=setTimeout(function(){self.xsn()},(4000+Math.random()*10000)/S.density)}
  levels(sec){if(this.hushed)return;// after a Stop the last notes still ring: it counts at the next start
    var t=this.c.currentTime+sec,k=this.lv,V=S.vol;
    [[this.bg,V.bell],[this.pg,V.pad],[this.bsg,V.bass],[this.tg,V.tex],[this.rg,V.perc],[this.fg,V.fx]].forEach(function(x){x[0].gain.linearRampToValueAtTime(x[1]*k,t)})}
  setWeather(w,mode){this.weather=w;this.mode=mode;this.um()}
}


// ========== FOG STUTTER ENGINE ==========
var fogStutterActive=false,fogStutterStart=0,fogStutterRAF=null;
var fogStutterBits=16,fogStutterReduction=1;
// ScriptProcessor for bitcrush
var fogCrushNode=null;
function ensureFogCrush(){
  if(fogCrushNode||!audioBus)return;
  var c=audioBus.c;fogCrushNode=c.createScriptProcessor(4096,1,1);
  fogCrushNode._bits=16;fogCrushNode._red=1;var lastS=0,cnt=0;
  fogCrushNode.onaudioprocess=function(e){
    var inp=e.inputBuffer.getChannelData(0);var out=e.outputBuffer.getChannelData(0);
    var step=Math.pow(0.5,fogCrushNode._bits);
    for(var i=0;i<4096;i++){cnt++;if(cnt>=fogCrushNode._red){cnt=0;lastS=step*Math.floor(inp[i]/step+0.5);}out[i]=lastS;}
  };
  // Insert between snowLP and compressor: snowLP → crush → comp
  // We need to find comp. Reconnect:
  audioBus.snowLP.disconnect();
  // Find the compressor - it's connected after snowLP
  // Actually let's just insert it inline
  fogCrushNode.connect(audioBus._comp);
  audioBus.snowLP.connect(fogCrushNode);
}
function startFogStutter(){
  if(!S.playing||fogStutterActive||(S.forceMode==='auto'?S.mode:S.forceMode)!=='fog')return;
  ensureFogCrush();fogStutterActive=true;fogStutterStart=performance.now();
  updateFogStutter();
}
function updateFogStutter(){
  if(!fogStutterActive||!audioBus)return;
  var elapsed=(performance.now()-fogStutterStart)/1000;
  var pct=Math.min(1,elapsed/3);// 0→1 over 3 seconds
  var t=audioBus.c.currentTime;
  var cutBase=2400;
  if(audioBus)audioBus._fogStutterInt=pct;
  if(pct<0.3){
    if(fogCrushNode){fogCrushNode._bits=16;fogCrushNode._red=1;}
    audioBus.snowLP.frequency.linearRampToValueAtTime(cutBase,t+0.1);
    audioBus.mg.gain.linearRampToValueAtTime(S.vol.master,t+0.1);
  }else if(pct<0.6){
    var p2=(pct-0.3)/0.3;
    if(fogCrushNode){fogCrushNode._bits=Math.round(16-p2*4);fogCrushNode._red=1+Math.floor(p2*2);}
    audioBus.snowLP.frequency.linearRampToValueAtTime(cutBase-p2*(cutBase-1200),t+0.1);
  }else{
    var p3=(pct-0.6)/0.4;
    if(fogCrushNode){fogCrushNode._bits=Math.round(12-p3*5);fogCrushNode._red=Math.floor(3+p3*6);}
    audioBus.snowLP.frequency.linearRampToValueAtTime(1200-p3*600,t+0.1);
    audioBus.mg.gain.linearRampToValueAtTime(S.vol.master*(1-p3*0.25),t+0.1);
  }
  fogStutterRAF=requestAnimationFrame(updateFogStutter);
}
function stopFogStutter(){
  if(!fogStutterActive)return;fogStutterActive=false;cancelAnimationFrame(fogStutterRAF);
  if(!audioBus)return;var t=audioBus.c.currentTime;var tg=lpTargetsForMode();
  audioBus.snowLP.frequency.linearRampToValueAtTime(tg.f,t+2.5);
  audioBus.snowLP.Q.linearRampToValueAtTime(tg.q,t+2);
  audioBus.mg.gain.linearRampToValueAtTime(S.vol.master,t+2);
  audioBus._fogStutterInt=0;
  // Ease out bitcrush
  var crushStart=performance.now();var startBits=fogCrushNode?fogCrushNode._bits:16;var startRed=fogCrushNode?fogCrushNode._red:1;
  function easeOut(){var el=(performance.now()-crushStart)/1000;var p=Math.min(1,el/1.8);var ease=1-Math.pow(1-p,2);
    if(fogCrushNode){fogCrushNode._bits=Math.round(startBits+(16-startBits)*ease);fogCrushNode._red=Math.max(1,Math.round(startRed+(1-startRed)*ease));}
    if(p<1)requestAnimationFrame(easeOut);}
  easeOut();
}

// ========== CLOUDY ROLL ENGINE ==========
var cloudRollActive=false,cloudRollStart=0,cloudRollRAF=null;
function startCloudRoll(){
  if(!S.playing||cloudRollActive||(S.forceMode==='auto'?S.mode:S.forceMode)!=='cloudy')return;
  if(!audioBus)return;cloudRollActive=true;cloudRollStart=performance.now();
  updateCloudRoll();
}
function updateCloudRoll(){
  if(!cloudRollActive||!audioBus)return;
  var elapsed=(performance.now()-cloudRollStart)/1000;
  var pct=Math.min(1,elapsed/4);// 0→1 over 4 seconds
  var t=audioBus.c.currentTime;
  // Roll from 20kHz down to 500Hz
  var cutoff=20000*Math.pow(500/20000,pct);
  audioBus.snowLP.frequency.linearRampToValueAtTime(cutoff,t+0.08);
  // Slight Q bump as it rolls down for warmth
  var q=0.7+pct*1.2;
  audioBus.snowLP.Q.linearRampToValueAtTime(q,t+0.08);
  cloudRollRAF=requestAnimationFrame(updateCloudRoll);
}
// Mode-aware LP restore: hold effects must release to the CURRENT mode's baseline,
// not a hardcoded value — mode can change mid-hold (auto-refresh, force buttons).
function lpTargetsForMode(){
  var m=S.forceMode==='auto'?S.mode:S.forceMode;
  if(m==='snow')return{f:1950,q:0.7};
  if(m==='fog')return{f:2400,q:1.5};
  return{f:20000,q:0.7};
}
function stopCloudRoll(){
  if(!cloudRollActive)return;cloudRollActive=false;cancelAnimationFrame(cloudRollRAF);
  if(!audioBus)return;var t=audioBus.c.currentTime;var tg=lpTargetsForMode();
  audioBus.snowLP.frequency.linearRampToValueAtTime(tg.f,t+2.5);
  audioBus.snowLP.Q.linearRampToValueAtTime(tg.q,t+2);
}

// ========== NEXT-GEN ENGINE (v7.0) ==========
// A voice-led pad bank · C motif memory · D call & response (texture / self / bass / room peers)
// F shared pulse with drifting presence · S spectral shadow (event-scheduled dynamic EQ)
var NG={on:true,
  A:{maxStep:4,glide:1.8},C:{len:4,every:240},D:{delay:1.0,oct:12,gain:0.5},
  F:{bar:4,subdiv:2,drift:1},S:{depth:3,q:4,rel:1.2,fxDepth:10,fxQ:2.5},
  pulse:null,shadow:null};
// ---- score view state ----
var scoreView=false,scoreEvents=[],scorePulse=[],scoreShadows=[],SCORE_SECS=64;
var SCORE_LAYER_COL='150,146,140';
var SCORE_COL={bell:'200,160,80',texture:'88,184,136',pad:'107,159,216',bass:'136,104,200',motif:'232,216,160',resp:'88,168,184'};
function scoreEv(voice,midi,dur,tag,link,color){if(!audioBus)return null;var e={t:audioBus.c.currentTime,voice:voice,midi:midi,dur:dur||1,tag:tag||'',link:link||null,color:color||null};scoreEvents.push(e);if(scoreEvents.length>700)scoreEvents.shift();return e}
function scoreColorFor(v){if(!v||v.local)return null;for(var id in remoteVoices){if(remoteVoices[id].voice===v){var c=remoteVoices[id].color||'';var m=/^#?([0-9a-f]{6})$/i.exec(c);if(m){var h=m[1];return parseInt(h.substr(0,2),16)+','+parseInt(h.substr(2,2),16)+','+parseInt(h.substr(4,2),16)}return null}}return SCORE_LAYER_COL}

// ---- S: spectral shadow chain (sits on the sustained bus: pads, texture, bass) ----
function ShadowChain(c,slots){this.c=c;this.input=c.createGain();this.output=c.createGain();this.f=[];this.busy=[];this.fx=[];var prev=this.input;
  for(var i=0;i<slots;i++){var pk=c.createBiquadFilter();pk.type='peaking';pk.frequency.value=440;pk.Q.value=4;pk.gain.value=0;prev.connect(pk);prev=pk;this.f.push(pk);this.busy.push(0);this.fx.push(false)}
  prev.connect(this.output);this.i=0}
ShadowChain.prototype.pick=function(at){var free=-1,plain=-1,any=-1;for(var i=0;i<this.f.length;i++){if(this.busy[i]<=at){free=i;break}if(!this.fx[i]&&(plain<0||this.busy[i]<this.busy[plain]))plain=i;if(any<0||this.busy[i]<this.busy[any])any=i}return free>=0?free:(plain>=0?plain:any)};
ShadowChain.prototype.cast=function(midi,at,hold,o){if(!NG.on)return;var si=this.pick(at),pk=this.f[si];var f=Math.max(30,Math.min(m2f(midi),16000));var atk=o.atk||0.03;var rel=Math.max(0.15,hold*o.rel);this.busy[si]=at+atk+hold*0.5+rel;this.fx[si]=o.depth>NG.S.depth;
  var g=pk.gain;g.cancelScheduledValues(at);g.setValueAtTime(0,at);pk.frequency.setValueAtTime(f,at);pk.Q.setValueAtTime(o.q,at);
  g.linearRampToValueAtTime(-o.depth,at+atk);g.setValueAtTime(-o.depth,at+atk+hold*0.5);g.linearRampToValueAtTime(0,at+atk+hold*0.5+rel);
  scoreShadows.push({t:at,midi:midi,dur:atk+hold*0.5+rel,depth:o.depth,q:o.q});if(scoreShadows.length>240)scoreShadows.shift()};
function shadowT(){return{depth:NG.S.depth,q:NG.S.q,rel:NG.S.rel}}
function shadowFX(){return{depth:NG.S.fxDepth,q:NG.S.fxQ,rel:NG.S.rel*1.6,atk:0.06}}

// ---- A: voice leading ----
function leadVoicing(prev,chordNotes,maxStep){
  var pcs=[];chordNotes.forEach(function(n){var pc=n%12;if(pcs.indexOf(pc)<0)pcs.push(pc)});
  var n=Math.max(prev.length,pcs.length);var out=[];var used={};
  prev.forEach(function(p,i){if(p==null)return;var pc=p%12;if(pcs.indexOf(pc)>=0&&!used[pc]){out[i]=p;used[pc]=true}});
  prev.forEach(function(p,i){if(out[i]!=null||p==null)return;var best=null,bd=99;
    pcs.forEach(function(pc){if(used[pc])return;for(var o=-1;o<=1;o++){var cand=Math.floor(p/12)*12+pc+o*12;var d=Math.abs(cand-p);if(d<bd){bd=d;best=cand}}});
    if(best==null||bd>maxStep){pcs.forEach(function(pc){for(var o=-1;o<=1;o++){var cand=Math.floor(p/12)*12+pc+o*12;var d=Math.abs(cand-p);if(d<bd){bd=d;best=cand}}})}
    out[i]=best;used[best%12]=true});
  pcs.forEach(function(pc){if(used[pc])return;var ref=chordNotes.filter(function(x){return x%12===pc})[0];for(var i=0;i<n;i++)if(out[i]==null){out[i]=ref;used[pc]=true;return}out.push(ref);used[pc]=true});
  return out}
function PadBank(c,out){this.c=c;this.out=out;this.voices=[];this.notes=[];this.hist=[];this.active=false}
var PADBANK_LEVEL=0.043,PADBANK_TREM=0.12/0.055;// level matched to Classic pads; tremolo depth as tuned in the lab
PadBank.prototype.ensure=function(n){var PT=getT().pad;while(this.voices.length<n){var c=this.c,k=this.voices.length;var o=c.createOscillator();o.type=PT.wave||'sine';var fl=c.createBiquadFilter();fl.type='lowpass';fl.frequency.value=PT.filtB+k*PT.filtS;fl.Q.value=.5;
  var trem=c.createGain();trem.gain.value=1;var lfo=c.createOscillator();lfo.frequency.value=PT.lfoR+Math.random()*0.04;var lg=c.createGain();lg.gain.value=PADBANK_TREM*PT.lfoD;lfo.connect(lg);lg.connect(trem.gain);
  var g=c.createGain();g.gain.value=0;var pn=c.createStereoPanner();pn.pan.value=(k/4)*0.6-0.3;o.detune.value=(Math.random()-0.5)*PT.det;
  o.connect(fl);fl.connect(trem);trem.connect(g);g.connect(pn);pn.connect(this.out);o.start();lfo.start();this.voices.push({o:o,g:g,fl:fl,trem:trem,lg:lg,pn:pn,lfo:lfo,midi:null,wave:o.type})}};
// timbre change: same waveform -> retune filters/tremolo smoothly; new waveform -> crossfade to a fresh bank
PadBank.prototype.retimbre=function(){var PT=getT().pad,t=this.c.currentTime,w=PT.wave||'sine',glide=(typeof NG!=='undefined'?NG.A.glide:1.8);
  if(this.voices.some(function(v){return v.wave!==w})){var old=this.voices;this.voices=[];this.notes=[];old.forEach(function(v){v.g.gain.cancelScheduledValues(t);v.g.gain.setValueAtTime(v.g.gain.value,t);v.g.gain.linearRampToValueAtTime(0,t+glide*1.5)});
    setTimeout(function(){old.forEach(function(v){try{v.o.stop();v.lfo.stop();v.pn.disconnect()}catch(e){}})},(glide*1.5+0.5)*1000);return 'xfade'}
  this.voices.forEach(function(v,k){v.fl.frequency.setTargetAtTime(PT.filtB+k*PT.filtS,t,0.8);v.lg.gain.setTargetAtTime(PADBANK_TREM*PT.lfoD,t,0.8);v.lfo.frequency.setTargetAtTime(PT.lfoR+Math.random()*0.04,t,0.8)});return 'tuned'};
PadBank.prototype.moveTo=function(chord,glide,maxStep,tr){var cn=chord.notes.map(function(n){return n+(tr||0)});
  var target=this.notes.length?leadVoicing(this.notes,cn,maxStep):cn.slice();this.ensure(target.length);var t=this.c.currentTime;var v=PADBANK_LEVEL*tbm();var self=this;
  target.forEach(function(m,i){var vc=self.voices[i];if(m==null){vc.g.gain.linearRampToValueAtTime(0,t+glide);vc.midi=null;return}
    var f=m2f(m);if(vc.midi==null){vc.o.frequency.setValueAtTime(f,t);vc.g.gain.setValueAtTime(0,t);vc.g.gain.linearRampToValueAtTime(v,t+glide*1.5)}
    else{vc.o.frequency.setValueAtTime(m2f(vc.midi),t);vc.o.frequency.exponentialRampToValueAtTime(f,t+glide);if(m!==vc.midi){vc.g.gain.setValueAtTime(vc.g.gain.value,t);vc.g.gain.linearRampToValueAtTime(v*0.55,t+glide*0.5);vc.g.gain.linearRampToValueAtTime(v,t+glide*1.3)}}
    vc.midi=m});
  for(var i=target.length;i<this.voices.length;i++){this.voices[i].g.gain.linearRampToValueAtTime(0,t+glide);this.voices[i].midi=null}
  this.notes=target;this.hist.push({t:t,notes:target.slice()});if(this.hist.length>12)this.hist.shift();this.active=true;return target};
PadBank.prototype.release=function(){var t=this.c.currentTime;this.voices.forEach(function(v){v.g.gain.cancelScheduledValues(t);v.g.gain.setValueAtTime(v.g.gain.value,t);v.g.gain.linearRampToValueAtTime(0,t+3);v.midi=null});this.notes=[];this.active=false};
PadBank.prototype.dispose=function(){this.release();var self=this;setTimeout(function(){self.voices.forEach(function(v){try{v.o.stop();v.lfo.stop();v.pn.disconnect()}catch(e){}});self.voices=[]},3500)};

// ---- F: shared pulse with drifting presence ----
function Pulse(c){this.c=c;this.nextBeat=0;this.beat=0;this.bar=0;this.timer=null;this.listeners=[];this.pres=new Brown(0.15,0.85,0.05);this.P=0.45;this.bpm=26;this.jitter=40}
Pulse.prototype.start=function(){this.nextBeat=this.c.currentTime+0.1;this.beat=0;this.bar=0;this.updatePresence();var s=this;this.timer=setInterval(function(){s.tick()},25)};
Pulse.prototype.stop=function(){clearInterval(this.timer);this.timer=null};
Pulse.prototype.beatLen=function(){return 60/this.bpm};
Pulse.prototype.updatePresence=function(){var wn=Math.min(1,(S.weather.windspeed||0)/40);this.pres.ss(0.05*NG.F.drift);var P=0.65*this.pres.next()+0.35*wn;this.P=P;this.bpm=18+P*18;this.jitter=75-P*60};
Pulse.prototype.tick=function(){var look=0.12;var ct=this.c.currentTime,bl=this.beatLen();if(this.nextBeat<ct-2*bl){var missed=Math.floor((ct-this.nextBeat)/bl);this.beat=(this.beat+missed)%NG.F.bar;this.nextBeat+=missed*bl;this.skipped=(this.skipped||0)+missed}while(this.nextBeat<this.c.currentTime+look){var t=this.nextBeat,b=this.beat,bar=this.bar;scorePulse.push({t:t,beat:b});if(scorePulse.length>220)scorePulse.shift();
  this.listeners.slice().forEach(function(l){try{l(t,b,bar)}catch(e){console.warn("[WG] pulse listener error",e)}});
  this.beat=(this.beat+1)%NG.F.bar;if(this.beat===0){this.bar++;this.updatePresence()}this.nextBeat+=this.beatLen()}};
function hum(bl){return (Math.random()-0.5)*bl*0.5*(NG.pulse.jitter/100)}
function ensurePulse(c){if(!NG.pulse){NG.pulse=new Pulse(c);NG.pulse.start()}return NG.pulse}

// ---- per-voice next-gen driver ----
function NGVoice(v){this.v=v;this.c=v.c;this.motif=null;this.motifDeg=[];this.lastMotif=this.c.currentTime;this.recentRun=[];this.answering=false;this.chordBars=2;this.barsSinceChord=0;this._lm=null;
  this.pad=new PadBank(this.c,v.pg);this.onBeatFn=null;this.running=false}
NGVoice.prototype.start=function(){var self=this;this.running=true;var p=ensurePulse(this.c);this.onBeatFn=function(t,b,bar){self.onBeat(t,b,bar)};p.listeners.push(this.onBeatFn);this.reset(this.v.gm());this.applyChord(true)};
NGVoice.prototype.keepBass=function(h){this._bass=(this._bass||[]).slice(-3);this._bass.push(h)};
NGVoice.prototype.stop=function(){this.running=false;fadeHandles(this._bass,2.5);this._bass=[];if(NG.pulse){var i=NG.pulse.listeners.indexOf(this.onBeatFn);if(i>=0)NG.pulse.listeners.splice(i,1);if(!NG.pulse.listeners.length){NG.pulse.stop();NG.pulse=null}}this.pad.dispose()};
NGVoice.prototype.reset=function(m){if(this._lm===m)return;this._lm=m;this.motif=null;this.motifDeg=[];this.recentRun=[];this.lastMotif=this.c.currentTime;this.pad.notes=[];if(this.v.local)document.getElementById('ngMotif')&&(document.getElementById('ngMotif').textContent='listening…')};
NGVoice.prototype.sc=function(){return SCALES[this.v.gm()]||SCALES.sunny};
NGVoice.prototype.pickBell=function(){var v=this.v,sc=this.sc();var midi;
  if(v.melPP.length){midi=v.melPP[v.melPI%v.melPP.length];v.melPI++;if(v.melPI>=v.melPP.length){v.melPP=procP(v.melPhrase,sc);v.melPI=0;if(Math.random()<0.2){v.melPhrase=genP(sc,12);v.melPP=procP(v.melPhrase,sc)}}}
  else midi=sc[Math.round((v.bp.ni()/127)*(sc.length-1))];midi+=v.tr;if(v.curChord)midi=quantize(midi,v.curChord.notes);return midi};
NGVoice.prototype.fireBell=function(at,midi,vel,dur,tag,link){var v=this.v,c=this.c,self=this;var delay=Math.max(0,at-c.currentTime);
  var go=function(){if(!self.running)return;playBell(c,midi,vel,dur,v.pd.next()/100,v.bg);if(NG.shadow)NG.shadow.cast(midi,c.currentTime,dur,tag==='resp'?shadowFX():shadowT());
    var e=scoreEv('bell',midi,dur,tag,link,scoreColorFor(v));if(v.local){flashDot('actBell');updatePD(v.melPP,v.melPI);S.melPP=v.melPP;S.melPI=v.melPI}self.trackRun(e)};
  if(delay<0.02)go();else setTimeout(go,delay*1000)};
NGVoice.prototype.trackRun=function(e){if(!e||e.tag)return;var sc=this.sc();
  if(!this.motif){this.motifDeg.push(Math.max(0,sc.indexOf(snapToScale(e.midi-this.v.tr,sc))));if(this.motifDeg.length>=NG.C.len){this.motif=this.motifDeg.slice();this.lastMotif=this.c.currentTime;if(this.v.local){var el=document.getElementById('ngMotif');if(el)el.textContent=this.motif.map(function(d){return sc[d]}).join(' ')}}}
  var bl=NG.pulse?NG.pulse.beatLen():2.3;this.recentRun.push(e);var now=this.c.currentTime;this.recentRun=this.recentRun.filter(function(x){return now-x.t<bl*2.2});
  if(this.recentRun.length>=3&&!this.answering){this.scheduleResponse(this.recentRun.slice(-3));this.recentRun=[]}};
NGVoice.prototype.scheduleResponse=function(run){var self=this,v=this.v,c=this.c;var pool=['texture','texture','self'];if(v.local)pool.push('bass');if(v.local&&Object.keys(peerConns).length)pool.push('peer','peer');
  var who=pool[Math.floor(Math.random()*pool.length)];var bl=NG.pulse?NG.pulse.beatLen():2.3;var sc=this.sc();var iv=[run[1].midi-run[0].midi,run[2].midi-run[1].midi];var space=Math.max(0.35,run[1].t-run[0].t);
  this.answering=true;var done=function(extra){setTimeout(function(){self.answering=false},((NG.D.delay*bl)+3*space+1+(extra||0))*1000)};
  var sched=function(when,fn){setTimeout(function(){if(self.running)fn()},Math.max(0,when-c.currentTime)*1000)};var col=scoreColorFor(v);
  if(who==='peer'){sendRoom({type:'call',run:run.map(function(r){return r.midi}),space:space});done();return}
  if(who==='texture'){var at=c.currentTime+NG.D.delay*bl;var ct=v.curChord?v.curChord.notes[Math.floor(Math.random()*v.curChord.notes.length)]+v.tr:run[0].midi;var st=ct+NG.D.oct;
    var notes=[st,snapToScale(st+iv[0]-v.tr,sc)+v.tr,snapToScale(st+iv[0]+iv[1]-v.tr,sc)+v.tr];
    notes.forEach(function(m,i){if(NG.shadow)NG.shadow.cast(m,at+i*space-0.08,2.5,shadowFX())});
    notes.forEach(function(m,i){sched(at+i*space,function(){playTexture(c,m,NG.D.gain*0.7*tbm(),2.5+Math.random()*1.5,v.pd.next()/100,v.tg);scoreEv('texture',m,2.5,'resp',run[i],col);if(v.local)flashDot('actTexture')})});done()}
  else if(who==='self'){var at2=c.currentTime+(NG.D.delay+1.5)*bl;var kind=Math.random()<0.5?'retro':'invert';var src=run.map(function(r){return r.midi});
    var n2=kind==='retro'?src.slice().reverse():[src[0],snapToScale(src[0]-iv[0]-v.tr,sc)+v.tr,snapToScale(src[0]-iv[0]-iv[1]-v.tr,sc)+v.tr];
    n2.forEach(function(m,i){sched(at2+i*space*1.15,function(){self.fireBell(c.currentTime,m,NG.D.gain*0.55*tbm(),1.4+Math.random(),'resp',run[kind==='retro'?2-i:i])})});done(1.5*bl)}
  else{if(!v.curChord){this.answering=false;return}var b=v.curChord.b+v.tr;var at3=c.currentTime+NG.D.delay*bl;var mv=Math.random()<0.5?b+7:b-5;
    sched(at3,function(){self.keepBass(playBass(c,mv,0.32*tbm(),bl*1.6,v.bsg));scoreEv('bass',mv,bl*1.6,'resp',run[0],col)});sched(at3+bl*1.4,function(){self.keepBass(playBass(c,b,0.36*tbm(),bl*3,v.bsg));scoreEv('bass',b,bl*3,'',null,col);if(v.local)flashDot('actBass')});done(bl*2)}};
// answer a call that arrived from a room peer, on THIS voice; returns the notes so they can be broadcast
NGVoice.prototype.answerCall=function(run,space,fromColor){var v=this.v,c=this.c,self=this;if(this.answering||!this.running)return null;var sc=this.sc();var iv=[run[1]-run[0],run[2]-run[1]];var bl=NG.pulse?NG.pulse.beatLen():2.3;
  var ct=v.curChord?v.curChord.notes[Math.floor(Math.random()*v.curChord.notes.length)]+v.tr:run[0];var st=ct+(Math.random()<0.5?12:0);
  var notes=[st,snapToScale(st+iv[0]-v.tr,sc)+v.tr,snapToScale(st+iv[0]+iv[1]-v.tr,sc)+v.tr];var at=c.currentTime+(NG.D.delay+0.5)*bl;this.answering=true;
  var link={t:c.currentTime-space*2,midi:run[0]};notes.forEach(function(m,i){setTimeout(function(){if(!self.running)return;self.fireBell(c.currentTime,m,NG.D.gain*0.5*tbm(),1.6+Math.random(),'resp',{t:link.t+i*space,midi:run[i]})},Math.max(0,at+i*space-c.currentTime)*1000)});
  setTimeout(function(){self.answering=false},((NG.D.delay+0.5)*bl+3*space+1)*1000);return {notes:notes,space:space,delay:(NG.D.delay+0.5)*bl}};
NGVoice.prototype.recallMotif=function(at,bl){var sc=this.sc(),v=this.v,self=this;var shift=[-3,-2,-1,1,2,3][Math.floor(Math.random()*6)];var aug=Math.random()<0.4;var space=bl*(aug?1:0.5);this.lastMotif=this.c.currentTime;
  this.motif.forEach(function(d,i){var di=Math.max(0,Math.min(sc.length-1,d+shift));self.fireBell(at+i*space+hum(bl)*0.3,sc[di]+v.tr,(0.55+Math.random()*0.2)*tbm(),(aug?2.6:1.6)+Math.random(),'motif')})};
NGVoice.prototype.onBeat=function(t,b,bar){var v=this.v;if(!this.running||!v.playing)return;var P=NG.pulse.P,bl=NG.pulse.beatLen(),dm=tdm(),wn=Math.min(1,(v.weather.windspeed||0)/40),sub=NG.F.subdiv,self=this,col=scoreColorFor(v);
  if(b===0){this.barsSinceChord++;if(this.barsSinceChord>=this.chordBars){this.barsSinceChord=0;this.chordBars=2+Math.floor(Math.random()*2);this.advanceChord();this.applyChord()}}
  if(b===0&&v.local&&Math.random()<0.35+P*0.45&&v.curChord){var bn=v.curChord.b+v.tr,bd=bl*NG.F.bar*1.6;setTimeout(function(){if(!self.running)return;self.keepBass(playBass(self.c,bn,(0.35+Math.random()*0.15)*tbm(),bd,v.bsg));scoreEv('bass',bn,bd,'',null,col);if(v.local)flashDot('actBass')},Math.max(0,t+hum(bl)*0.3-this.c.currentTime)*1000)}
  if(b===0&&this.motif&&this.c.currentTime-this.lastMotif>NG.C.every*(0.8+Math.random()*0.4)){this.recallMotif(t,bl);return}
  var w0=[1.0,0.45,0.75,0.5,0.6,0.4,0.55][b]||0.5;var w=0.65+(w0-0.65)*(0.3+P*0.7);var base=0.42*S.density*(0.85+wn*0.45)*(28/NG.pulse.bpm)*dm;
  var act=0.4+0.6*(v.bo.next()/127);// slow activity tide: scales, never silences
  for(var s=0;s<sub;s++){var ws=s===0?w:w*0.5;if(Math.random()<base*ws*act){var midi=this.pickBell();this.fireBell(t+s*bl/sub+hum(bl),midi,v.bv.next()/127,(0.8+Math.random()*2.2)*v.ndm)}}
  if(b%2===1&&Math.random()<0.45*S.density*dm&&v.curChord){var note=v.curChord.notes[Math.floor(Math.random()*v.curChord.notes.length)]+v.tr+(Math.random()<0.3?12:0),d2=3+Math.random()*4;setTimeout(function(){if(!self.running)return;playTexture(self.c,note,(0.3+Math.random()*0.3)*tbm(),d2,v.pd.next()/100,v.tg);scoreEv('texture',note,d2,'',null,col);if(v.local)flashDot('actTexture')},Math.max(0,t+bl*0.5+hum(bl)-this.c.currentTime)*1000)}};
NGVoice.prototype.advanceChord=function(){var v=this.v,prog=CHORDS[v.gm()]||CHORDS.sunny;v.chordIdx=(v.chordIdx+1)%prog.length;v.curChord=prog[v.chordIdx];if(v.local)S.chordIdx=v.chordIdx};
NGVoice.prototype.applyChord=function(first){var v=this.v;if(!v.curChord){var prog=CHORDS[v.gm()]||CHORDS.sunny;v.curChord=prog[v.chordIdx%prog.length]}var ch=v.curChord;var col=scoreColorFor(v);
  var notes=this.pad.moveTo(ch,NG.A.glide,NG.A.maxStep,v.tr);notes.forEach(function(m){if(m!=null)scoreEv('pad',m,NG.A.glide,'',null,col)});
  if(v.local){flashDot('actPad');S.chordName=ch.n;document.getElementById('chordDisplay').textContent=ch.n;document.getElementById('vizChord').textContent=ch.n}};

// ---- room call & response transport ----
function sendRoom(msg){if(isHost)broadcastToAll(Object.assign({},msg,{type:'peer_'+msg.type,peerId:'host'}));else if(peerConns['host']){try{peerConns['host'].conn.send(msg)}catch(e){}}}
function ngCleanNotes(a){if(!Array.isArray(a)||a.length<3)return null;var out=[];for(var i=0;i<3;i++){var x=Number(a[i]);if(!isFinite(x))return null;out.push(Math.max(24,Math.min(108,Math.round(x))))}return out}
function ngCleanSpace(s){s=Number(s);return isFinite(s)?Math.max(0.2,Math.min(3,s)):0.6}
var ngLastResp={};
function ngHandleCall(fromId,data){if(!NG.on||!data)return;var run=ngCleanNotes(data.run);if(!run)return;var lv=getLocalVoice();if(!lv||!lv.ng||!S.playing)return;if(Math.random()>0.6)return;
  var r=lv.ng.answerCall(run,ngCleanSpace(data.space));if(r)sendRoom({type:'response',notes:r.notes,space:r.space,delay:r.delay,toCall:run})}
function ngHandleResponse(fromId,data){if(!NG.on||!data)return;var notes=ngCleanNotes(data.notes);if(!notes)return;var now=Date.now();if(ngLastResp[fromId]&&now-ngLastResp[fromId]<1500)return;ngLastResp[fromId]=now;
  var rv=remoteVoices[fromId];if(!rv||!rv.voice.ng||!rv.voice.playing)return;var ng=rv.voice.ng,c=ng.c;var at=c.currentTime+0.15,sp=ngCleanSpace(data.space);
  notes.forEach(function(m,i){setTimeout(function(){ng.fireBell(c.currentTime,m,NG.D.gain*0.5*tbm(),1.6+Math.random(),'resp',null)},Math.max(0,at+i*sp-c.currentTime)*1000)})}

// ---- engine switch ----
function ngRetimbreAll(except){voices.forEach(function(v){if(!v.ng||!v.ng.running)return;var r=v.ng.pad.retimbre();if(r==='xfade'&&v!==except)v.ng.applyChord(true)})}
function setEngine(on){NG.on=!!on;try{localStorage.setItem('wg_engine',NG.on?'nextgen':'classic')}catch(e){}
  document.querySelectorAll('.eng-btn').forEach(function(b){b.classList.toggle('active',(b.dataset.eng==='nextgen')===NG.on)});
  var st=document.getElementById('ngStatus');if(st)st.style.display=NG.on?'':'none';
  voices.forEach(function(v){if(v.playing)v.restartEngine()})}

// ---- score view drawing ----
function drawScore(w,h){var now=audioBus?audioBus.c.currentTime:0;vx.fillStyle='rgba(6,6,9,1)';vx.fillRect(0,0,w,h);
  var x0=w-18,pxs=(w-30)/SCORE_SECS,lo=36,hi=96;var py=function(m){return h-14-((m-lo)/(hi-lo))*(h-28)};
  vx.strokeStyle='rgba(255,255,255,.035)';vx.lineWidth=1;for(var m=lo;m<=hi;m+=12){vx.beginPath();vx.moveTo(0,py(m));vx.lineTo(w,py(m));vx.stroke()}
  if(NG.on&&NG.pulse){scorePulse.forEach(function(p){var x=x0-(now-p.t)*pxs;if(x<0)return;vx.strokeStyle=p.beat===0?'rgba(216,214,208,.14)':'rgba(216,214,208,.045)';vx.beginPath();vx.moveTo(x,8);vx.lineTo(x,h-8);vx.stroke()})}
  if(NG.on){scoreShadows.forEach(function(s){var x=x0-(now-s.t)*pxs;if(x<-30)return;var y=py(s.midi),len=Math.max(4,s.dur*pxs),hh=Math.max(3,26/s.q);var g=vx.createLinearGradient(x,0,x+len,0);g.addColorStop(0,'rgba(232,216,160,'+(0.05+s.depth/60)+')');g.addColorStop(1,'rgba(232,216,160,0)');vx.fillStyle=g;vx.fillRect(x,y-hh,len,hh*2);
    vx.strokeStyle='rgba(232,216,160,'+(0.15+s.depth/40)+')';vx.setLineDash([2,4]);vx.beginPath();vx.moveTo(x,y-hh);vx.lineTo(x+len*0.6,y-hh);vx.moveTo(x,y+hh);vx.lineTo(x+len*0.6,y+hh);vx.stroke();vx.setLineDash([])})}
  scoreEvents.forEach(function(e){var x=x0-(now-e.t)*pxs;if(x<-20)return;var y=py(e.midi),len=Math.max(3,e.dur*pxs);var col=e.color||SCORE_COL[e.voice]||'216,214,208';if(e.tag==='motif')col=SCORE_COL.motif;if(e.tag==='resp'&&!e.color)col=SCORE_COL.resp;
    vx.globalAlpha=e.voice==='pad'?0.55:0.9;vx.fillStyle='rgb('+col+')';
    if(e.voice==='pad'){vx.fillRect(x,y-2,len,4)}else{vx.beginPath();vx.arc(x,y,e.voice==='bass'?4:3,0,Math.PI*2);vx.fill();vx.globalAlpha=.25;vx.fillRect(x,y-1.5,len,3)}
    if(e.tag==='motif'){vx.globalAlpha=.8;vx.strokeStyle='rgb('+col+')';vx.lineWidth=1;vx.beginPath();vx.arc(x,y,6,0,Math.PI*2);vx.stroke()}
    if(e.link){var lx=x0-(now-e.link.t)*pxs,ly=py(e.link.midi);vx.globalAlpha=.35;vx.strokeStyle='rgb('+SCORE_COL.resp+')';vx.setLineDash([3,3]);vx.beginPath();vx.moveTo(lx,ly);vx.lineTo(x,y);vx.stroke();vx.setLineDash([])}
    vx.globalAlpha=1});
  if(NG.on){voices.forEach(function(v){if(!v.ng)return;var hist=v.ng.pad.hist;var col=scoreColorFor(v)||SCORE_COL.pad;hist.forEach(function(hp,i){if(i===0)return;var prev=hist[i-1];var x1=x0-(now-prev.t)*pxs,x2=x0-(now-hp.t)*pxs;if(x2<0)return;vx.strokeStyle='rgb('+col+')';vx.globalAlpha=.5;vx.lineWidth=1.2;for(var k=0;k<hp.notes.length;k++){if(prev.notes[k]==null||hp.notes[k]==null)continue;vx.beginPath();vx.moveTo(x1,py(prev.notes[k]));vx.lineTo(x2,py(hp.notes[k]));vx.stroke()}vx.globalAlpha=1})})}
  vx.strokeStyle='rgba(216,214,208,.3)';vx.beginPath();vx.moveTo(x0,0);vx.lineTo(x0,h);vx.stroke()}
function setScoreView(on){scoreView=!!on;var b=document.getElementById('vizToggle');if(b)b.textContent=scoreView?'sky':'score';try{localStorage.setItem('wg_scoreview',scoreView?'1':'0')}catch(e){}}

// ========== ORCHESTRATOR ==========
var audioBus=null;
var voices=[];
// The visitor's own voice. Null until Play or a room makes it, even if there are layers already
function getLocalVoice(){return voices.find(function(v){return v.local})||null}
function makeLocalVoice(bus){if(getLocalVoice())return;var v=new Voice(bus,0);v.weather=S.weather;v.mode=S.mode;v.forceMode=S.forceMode;voices.unshift(v);v.um()}
function ensureBus(){
  if(!audioBus){audioBus=new AudioBus();if(curTape!=='off')audioBus.setTape(curTape)}// chosen before the first sound
  // Unlock AudioContext on iOS by playing a silent buffer
  if(audioBus.c.state==='suspended'){
    audioBus.c.resume();
    var b=audioBus.c.createBuffer(1,1,22050);
    var s=audioBus.c.createBufferSource();
    s.buffer=b;s.connect(audioBus.c.destination);s.start(0);
  }
  return audioBus;
}


// ========== PLACES (built-in lists: GeoNames cities, US Census ZIP codes) ==========
var listCache={};
function loadList(f){return listCache[f]||(listCache[f]=fetch(f).then(function(r){if(!r.ok)throw new Error('The city list did not load');return r.text()}).then(function(t){return t.split('\n')}).catch(function(e){delete listCache[f];throw navigator.onLine===false?new Error('offline'):e}))}
var PROVINCES={'01':'AB','02':'BC','03':'MB','04':'NB','05':'NL','07':'NS','08':'ON','09':'PE','10':'QC','11':'SK','12':'YT','13':'NT','14':'NU'};
var STATES={alabama:'AL',alaska:'AK',arizona:'AZ',arkansas:'AR',california:'CA',colorado:'CO',connecticut:'CT',delaware:'DE',florida:'FL',georgia:'GA',hawaii:'HI',idaho:'ID',illinois:'IL',indiana:'IN',iowa:'IA',kansas:'KS',kentucky:'KY',louisiana:'LA',maine:'ME',maryland:'MD',massachusetts:'MA',michigan:'MI',minnesota:'MN',mississippi:'MS',missouri:'MO',montana:'MT',nebraska:'NE',nevada:'NV','new hampshire':'NH','new jersey':'NJ','new mexico':'NM','new york':'NY','north carolina':'NC','north dakota':'ND',ohio:'OH',oklahoma:'OK',oregon:'OR',pennsylvania:'PA','rhode island':'RI','south carolina':'SC','south dakota':'SD',tennessee:'TN',texas:'TX',utah:'UT',vermont:'VT',virginia:'VA',washington:'WA','west virginia':'WV',wisconsin:'WI',wyoming:'WY','district of columbia':'DC',
  alberta:'AB','british columbia':'BC',manitoba:'MB','new brunswick':'NB','newfoundland and labrador':'NL','nova scotia':'NS',ontario:'ON','prince edward island':'PE',quebec:'QC',saskatchewan:'SK'};
var countryNames=null;try{countryNames=new Intl.DisplayNames(['en'],{type:'region'})}catch(e){}
function countryName(cc){try{return countryNames?countryNames.of(cc):cc}catch(e){return cc}}
function plain(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[.'’]/g,'').replace(/-/g,' ').replace(/\s+/g,' ').trim()}
function readCity(line){var p=line.split('|');var reg=p[1]==='CA'?(PROVINCES[p[2]]||''):p[2];return{name:p[0]+', '+(reg||countryName(p[1])),city:p[0],cc:p[1],reg:reg,lat:+p[3],lon:+p[4]}}
function inRegion(c,r){if(!r)return true;var u=r.toUpperCase();if(c.reg&&(c.reg===u||c.reg===STATES[r]))return true;
  return c.cc===u||plain(countryName(c.cc))===r||(c.cc==='US'&&(r==='usa'||r==='united states of america'))||(c.cc==='TR'&&r==='turkey')||(c.cc==='GB'&&['uk','england','scotland','wales','northern ireland'].indexOf(r)>=0)}
// The list runs from the largest city down, so the first match is the one most people mean
function searchCity(lines,name,region){var starts=null;
  for(var i=0;i<lines.length;i++){var n=plain(lines[i].slice(0,lines[i].indexOf('|')));if(n===name||(!starts&&name.length>2&&n.indexOf(name)===0)){var c=readCity(lines[i]);if(!inRegion(c,region))continue;if(n===name)return c;starts=c}}
  return starts}
function nearestCity(lines,lat,lon){var best=null,bd=1e9,k=Math.cos(lat*Math.PI/180);
  for(var i=0;i<lines.length;i++){var p=lines[i].split('|'),dx=Math.abs(p[4]-lon);if(dx>180)dx=360-dx;var d=(p[3]-lat)*(p[3]-lat)+dx*dx*k*k;if(d<bd){bd=d;best=lines[i]}}
  return bd<1?readCity(best).name:lat.toFixed(1)+', '+lon.toFixed(1)}
function findPlace(q){q=q.trim();
  if(/^\d+$/.test(q)){var zip=q.length<5?('0000'+q).slice(-5):q;return Promise.all([loadList('zips.txt'),loadList('cities.txt')]).then(function(l){
    var hit=l[0].find(function(z){return z.slice(0,5)===zip});
    // PO box ZIP codes have no area of their own: take the closest number in the same district
    if(!hit)hit=l[0].filter(function(z){return z.slice(0,3)===zip.slice(0,3)}).sort(function(a,b){return Math.abs(a.slice(0,5)-zip)-Math.abs(b.slice(0,5)-zip)})[0];
    if(!hit)throw new Error('ZIP code not found');
    var p=hit.split(' ');return{name:nearestCity(l[1],+p[1],+p[2]),lat:+p[1],lon:+p[2]}})}
  return loadList('cities.txt').then(function(lines){
    var cut=q.lastIndexOf(','),hit=cut>0?searchCity(lines,plain(q.slice(0,cut)),plain(q.slice(cut+1))):searchCity(lines,plain(q),'');
    if(!hit&&cut<0){var w=plain(q).split(' ');for(var i=w.length-1;i>0&&!hit;i--)hit=searchCity(lines,w.slice(0,i).join(' '),w.slice(i).join(' '))}
    if(!hit)throw new Error('City not found');return hit})}

// ========== WEATHER (MET Norway, api.met.no) ==========
// Their terms: at most 4 decimals, no extra headers from a browser, and no repeat before Expires
var metCache={};
function metData(lat,lon){var key=lat+','+lon,hit=metCache[key];if(hit&&Date.now()<hit.until)return Promise.resolve(hit.d);
  return timedFetch('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat='+lat+'&lon='+lon,10000).then(function(r){
    if(!r.ok)throw new Error(r.status===429?'too many visitors at once, try again in a minute':'the weather service answered '+r.status);
    var exp=Date.parse(r.headers.get('expires')||'');if(!(exp>Date.now()))exp=Date.now()+1800000;
    return r.json().then(function(d){metCache[key]={until:exp+Math.random()*60000,d:d};return d})
  }).catch(function(e){if(hit)return hit.d;throw e.name==='AbortError'?new Error('the weather service is slow, try again'):e instanceof TypeError?new Error(navigator.onLine===false?'offline':'can’t reach the weather service'):e})}
function skyFrom(symbol){var night=/_night$/.test(symbol),s=symbol.replace(/_.*/,''),light=/^light/.test(s),heavy=/^heavy/.test(s);
  if(s.indexOf('thunder')>=0)return heavy?[3,'Heavy thunderstorm']:[37,'Thunderstorm'];
  if(s.indexOf('sleet')>=0)return[6,'Sleet'];
  if(s.indexOf('snow')>=0)return light?[14,'Light snow']:heavy?[41,'Heavy snow']:[16,'Snow'];
  if(s.indexOf('rain')>=0)return light?[9,'Light rain']:heavy?[40,'Heavy rain']:[11,'Rain'];
  if(s==='fog')return[20,'Fog'];if(s==='cloudy')return[26,'Cloudy'];
  if(s==='partlycloudy')return[night?27:30,'Partly cloudy'];if(s==='fair')return[night?33:34,'Fair'];
  return[night?31:32,'Clear sky']}
function offsetAt(lat,lon){try{var now=new Date();now.setSeconds(0,0);var p={};new Intl.DateTimeFormat('en-US',{timeZone:tzlookup(lat,lon),hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}).formatToParts(now).forEach(function(x){p[x.type]=+x.value});
  return(Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-now.getTime())/3600000}catch(e){return null}}
function fetchWeather(lat,lon,name){lat=+lat.toFixed(2);lon=+lon.toFixed(2);
  return metData(lat,lon).then(function(d){
    // The forecast hour nearest to now
    var ts=d.properties.timeseries,now=Date.now(),e=ts.reduce(function(a,b){return Math.abs(Date.parse(b.time)-now)<Math.abs(Date.parse(a.time)-now)?b:a});
    var v=e.data.instant.details,next=e.data.next_1_hours||e.data.next_6_hours||e.data.next_12_hours,sky=skyFrom(next?next.summary.symbol_code:'cloudy');
    return{city:name,lat:lat,lon:lon,weather:{temperature:Math.round(v.air_temperature*9/5+32),humidity:Math.round(v.relative_humidity),windspeed:Math.round(v.wind_speed*2.23694),
      pressure:+(v.air_pressure_at_sea_level*0.02953).toFixed(2),direction:Math.round(v.wind_from_direction),conditionCode:sky[0],conditionText:sky[1],utcOffset:offsetAt(lat,lon)}}})}
function placeWeather(q){return findPlace(q).then(function(p){return fetchWeather(p.lat,p.lon,p.name)})}

function applyWeather(result){
  var mode=C2M[result.weather.conditionCode]||'cloudy';S.city=result.city;
  if(live){live={weather:Object.assign({},result.weather),mode:mode,force:S.forceMode,found:true};if(!S.shaped)showPast()}// it waits until the clock is let go
  else{Object.assign(S.weather,result.weather);S.mode=mode;if(!weatherHistory.length)recordWeatherSnapshot();
    var lv=getLocalVoice();if(lv){lv.weather=S.weather;lv.mode=S.mode;lv.um();}
    updateWD();updateTransportClock();}
  broadcastWeather();
  startAutoRefresh(result.lat,result.lon,result.city);
  return result.city;
}
function timedFetch(url,ms){
  var ctrl=new AbortController();
  var t=setTimeout(function(){ctrl.abort()},ms||10000);
  return fetch(url,{signal:ctrl.signal}).then(function(r){clearTimeout(t);return r}).catch(function(e){clearTimeout(t);throw e});
}
function resetForceMode(){
  S.forceMode='auto';
  document.querySelectorAll('.mode-btn').forEach(function(x){x.classList.remove('active')});
  document.querySelector('[data-mode="auto"]').classList.add('active');
  var lv=getLocalVoice();if(lv){lv.forceMode='auto'}
}
var askCount=0;// only the newest request may change the weather
var asked='';// a search sent off and not answered yet
function follow(btnId,wait,get){var mine=++askCount,btn=document.getElementById(btnId),det=document.getElementById('transportDetail');
  resetForceMode();S.shaped=false;
  ['pollBtn','locBtn'].forEach(function(id){document.getElementById(id).classList.remove('polling','loc-active')});
  btn.classList.add('polling');det.textContent=wait;
  return get().then(function(result){if(mine!==askCount)return;
    var waiting=det.textContent===wait,city=applyWeather(result);document.getElementById('zipInput').value=city;asked='';
    if(!live)det.textContent=transportText(S.weather.conditionText,city);else if(waiting)det.textContent='Slide to now for '+city;
    btn.classList.remove('polling');if(btnId==='locBtn')btn.classList.add('loc-active');
  }).catch(function(e){if(mine!==askCount)return;btn.classList.remove('polling');det.textContent='Weather unavailable: '+(e.message||'offline');
    var lv=getLocalVoice();if(lv)lv.um();broadcastWeather()})}// a chosen condition is taken back, here and in the room
function fetchW(q){
  if(!q||q.trim().length<2){document.getElementById('transportDetail').textContent='Enter a city or ZIP';return}
  follow('pollBtn','Fetching '+q+'...',function(){return placeWeather(q)});
}
function followMe(){
  follow('locBtn','Detecting location...',function(){return new Promise(function(ok,no){
    if(!navigator.geolocation)return no(new Error('no location here, enter a city'));
    navigator.geolocation.getCurrentPosition(ok,function(err){no(new Error(err.code===1?'location is blocked for this site, allow it or enter a city':'no location found, enter a city'))},{enableHighAccuracy:false,timeout:15000,maximumAge:600000});
  }).then(function(pos){var lat=+pos.coords.latitude.toFixed(2),lon=+pos.coords.longitude.toFixed(2);
    return loadList('cities.txt').then(function(l){return nearestCity(l,lat,lon)},function(){return'My location'}).then(function(n){return fetchWeather(lat,lon,n)})})})}
var driftTimer=null;
function startDrift(later){S.drifting=true;document.getElementById('driftBtn').classList.add('on');if(later)driftSoon();else driftNext()}
function pauseDrift(){S.drifting=false;clearTimeout(driftTimer);document.getElementById('driftBtn').classList.remove('on')}
// A drift stops at a place just searched for, or else where it is. Text only typed in the box doesn't count
function stopDrift(){pauseDrift();var zi=asked||S.city;if(zi&&S.playing)fetchW(zi)}
function driftNext(){if(!S.drifting)return;fetchW(ZIPS[Math.floor(Math.random()*ZIPS.length)]);driftSoon()}
function driftSoon(){driftTimer=setTimeout(driftNext,45000+Math.random()*45000)}
// Look again every 5 minutes: a new hour of the same forecast, or a new forecast once the old one expires.
// Always for the place that plays: a search only ends the look once its own answer is here
var autoRefreshTimer=null;
function startAutoRefresh(lat,lon,city){clearInterval(autoRefreshTimer);
  var me=autoRefreshTimer=setInterval(function(){if(S.drifting||isTimeTraveling)return;var mine=askCount;
    fetchWeather(lat,lon,city).then(function(result){if(me!==autoRefreshTimer||mine!==askCount||isTimeTraveling)return;applyWeather(result);
      document.getElementById('transportDetail').textContent=transportText(S.weather.conditionText,city)}).catch(function(){})},300000)}

function updateTimbreIndicator(){
  var autoBtn=document.querySelector('[data-timbre="auto"]');
  if(!autoBtn)return;
  if(curTimbre==='auto'){
    var resolved=TIMBRE_MAP[S.forceMode==='auto'?S.mode:S.forceMode]||'warm';

    document.querySelectorAll('.timbre-btn').forEach(function(b){b.classList.remove('auto-resolved')});
    var resolvedBtn=document.querySelector('[data-timbre="'+resolved+'"]');
    if(resolvedBtn)resolvedBtn.classList.add('auto-resolved');
  }else{

    document.querySelectorAll('.timbre-btn').forEach(function(b){b.classList.remove('auto-resolved')});
  }
}
function transportText(cond,city,suffix){var t=cond+' \u00b7 '+city;if(suffix)t+=' ('+suffix+')';if(S.shaped)t+=' \u00b7 Shaped';return t}
function updateWD(){var w=S.weather;document.getElementById('wxTemp').textContent=w.temperature+'\u00b0F';document.getElementById('wxHumid').textContent=w.humidity+'%';
  document.getElementById('wxWind').textContent=w.windspeed+' mph';document.getElementById('wxPressure').textContent=w.pressure+'"';document.getElementById('wxCond').textContent=w.conditionText;
  var m=S.forceMode==='auto'?S.mode:S.forceMode;document.getElementById('vizKey').textContent=MK[m]||'C major';
  var b=document.getElementById('modeBadge');b.textContent=MN[m]||m;b.className='mode-badge '+(MB[m]||'');
  document.getElementById('transportMode').textContent=MN[m]||m;document.getElementById('timeBadge').textContent=S.timeOfDay;
  sfill('fillTemp','valTemp',w.temperature,0,110,'\u00b0F');sfill('fillHumid','valHumid',w.humidity,0,100,'%');
  sfill('fillWind','valWind',w.windspeed,0,70,'mph');sfill('fillPressure','valPressure',w.pressure,27,31,'"');updateTimbreIndicator();
  var autoBtn=document.querySelector('[data-mode="auto"]');document.querySelectorAll('.mode-btn').forEach(function(x){x.classList.remove('auto-resolved')});if(autoBtn&&S.forceMode==='auto'){var resolved=S.mode;var bc=MB[resolved]||'';var colMap={sunny:'var(--gold)',night:'var(--purple)',partlycloudy:'var(--accent)',cloudy:'var(--dim)',rain:'var(--cyan)',lightstorm:'var(--warm)',heavystorm:'var(--warm)',snow:'#a8c4e0',fog:'#8a8478'};autoBtn.style.borderColor=colMap[resolved]||'var(--accent)';autoBtn.style.color=colMap[resolved]||'var(--accent)';var resolvedBtn=document.querySelector('[data-mode="'+resolved+'"]');if(resolvedBtn)resolvedBtn.classList.add('auto-resolved')}else if(autoBtn&&S.forceMode!=='auto'){autoBtn.style.borderColor='';autoBtn.style.color=''}}
function sfill(f,v,val,mn,mx,su){document.getElementById(f).style.width=Math.max(0,Math.min(100,((val-mn)/(mx-mn))*100))+'%';document.getElementById(v).textContent=Math.round(val)+su}
function updatePD(phrase,idx){var el=document.getElementById('melPhrase');if(!phrase.length)return;
  var mn=Math.min.apply(null,phrase),mx=Math.max.apply(null,phrase),rng=mx-mn||1;var m=S.forceMode==='auto'?S.mode:S.forceMode;
  var col={sunny:'var(--gold)',night:'var(--purple)',partlycloudy:'var(--accent)',cloudy:'var(--dim)',rain:'var(--cyan)',lightstorm:'var(--warm)',heavystorm:'var(--warm)',snow:'#a8c4e0',fog:'#8a8478'}[m]||'var(--accent)';
  var h='';var n=Math.min(phrase.length,12);for(var i=0;i<n;i++){var ht=4+((phrase[i]-mn)/rng)*28;var a=i===((idx-1+n)%n);
  h+='<div class="phrase-bar'+(a?' active':'')+'" style="height:'+ht+'px;background:'+col+';opacity:'+(a?1:.25)+'"></div>'}el.innerHTML=h}
function flashDot(id){var el=document.getElementById(id);if(!el)return;el.style.background=el.style.color;el.classList.add('on');setTimeout(function(){el.style.background='var(--border)';el.classList.remove('on')},400)}
function updateUI(){var b=document.getElementById('transportBtn'),p=document.getElementById('playIcon'),s=document.getElementById('stopIcon');if(S.playing)b.classList.remove('invite');
  if(S.playing){b.classList.add('playing');p.style.display='none';s.style.display='block'}else{b.classList.remove('playing');p.style.display='block';s.style.display='none'}}
var vc=document.getElementById('vizCanvas'),vx=vc.getContext('2d');var vp=[];
function initV(){var dpr=window.devicePixelRatio||1;var r=vc.getBoundingClientRect();vc.width=r.width*dpr;vc.height=r.height*dpr;vx.scale(dpr,dpr);
  vp=[];for(var i=0;i<20;i++)vp.push({x:Math.random()*r.width,y:Math.random()*r.height,vx:(Math.random()-.5)*.08,vy:(Math.random()-.5)*.05,r:12+Math.random()*30,a:.02+Math.random()*.03,ph:Math.random()*Math.PI*2});if(!drawing){drawing=true;drawV()}}
var drawing=false;
var vizPulse=0;
function vizBellPulse(){vizPulse=1}

// ========== CANVAS TOUCH INTERACTION ==========

function handleRemoteRipple(senderId,nx,ny){
  var rect=vc.getBoundingClientRect();
  var rx=nx*rect.width;var ry=ny*rect.height;
  var color='107,159,216';
  if(remoteVoices[senderId]){
    var hex=remoteVoices[senderId].color||'#6b9fd8';
    var r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);
    color=r+','+g+','+b;
  }
  vizRipples.push({x:rx,y:ry,r:5,maxR:60+Math.random()*30,a:0.4,color:color});
  if(S.playing){
    var lv=getLocalVoice();
    if(lv){
      var m=S.forceMode==='auto'?S.mode:S.forceMode;
      var fxList=touchFXMap[m]||['wind'];
      var fx=fxList[Math.floor(Math.random()*fxList.length)];
      if(fx==='bell'&&lv.curChord){
        var notes=lv.curChord.notes;
        var midi=notes[Math.floor(Math.random()*notes.length)]+lv.tr;
        playBell(lv.c,midi,0.2+Math.random()*0.15,(2+Math.random()*2)*lv.ndm,(nx-0.5)*0.8,lv.bg);
      }else if(fx!=='bell'){
        playField(lv.c,fx,0.15+Math.random()*0.15,lv.fg);
      }
    }
  }
}

var vizRipples=[];var lastTouchFX=0;var TOUCH_COOLDOWN=500;

var touchFXMap={sunny:['bell'],night:['bell'],partlycloudy:['cloud','wind'],cloudy:['wind','cloud'],rain:['rain'],lightstorm:['thunder'],heavystorm:['thunder','rain','glitch'],snow:['wind'],fog:['wind']};

function handleCanvasTouch(e){
  try{
  if(e.type==='touchstart')e.preventDefault();
  var now=Date.now();if(now-lastTouchFX<TOUCH_COOLDOWN)return;
  lastTouchFX=now;
  var rect=vc.getBoundingClientRect();
  var touches=e.touches||[{clientX:e.clientX,clientY:e.clientY}];
  for(var i=0;i<Math.min(touches.length,3);i++){
    var tx=touches[i].clientX-rect.left;
    var ty=touches[i].clientY-rect.top;
    var m=S.forceMode==='auto'?S.mode:S.forceMode;
    var cc=(({sunny:['200,160,80'],night:['136,104,200'],partlycloudy:['107,159,216'],cloudy:['90,88,112'],rain:['88,168,184'],lightstorm:['200,120,88'],heavystorm:['200,120,88'],snow:['168,196,224'],fog:['138,132,120']})[m]||['200,160,80'])[0];
    vizRipples.push({x:tx,y:ty,r:5,maxR:80+Math.random()*40,a:0.6,color:cc});
    if(S.playing){
      var bus=ensureBus();
      var fxList=touchFXMap[m]||['wind'];
      var fx=fxList[Math.floor(Math.random()*fxList.length)];
      if(fx==='bell'){
        var lv=getLocalVoice();
        if(lv&&lv.curChord){
          var notes=lv.curChord.notes;
          var midi=notes[Math.floor(Math.random()*notes.length)]+lv.tr;
          playBell(lv.c,midi,0.5+Math.random()*0.3,(2+Math.random()*2)*lv.ndm,(tx/rect.width-0.5)*0.8,lv.bg);
        }
      }else if(fx==='glitch'){
        var lv=getLocalVoice();
        if(lv){playGlitch(lv.c,0.6+Math.random()*0.4,lv.fg);vizLightning();}
      }else{
        var lv=getLocalVoice();
        if(lv)playField(lv.c,fx,0.4+Math.random()*0.3,lv.fg);
      }
      flashDot('actFX');
      // Hold effects: fog stutter, cloudy roll — touchstart ONLY.
      // 'click' fires after release (pointerup/touchend), so triggering there
      // would start a hold with no release coming → stuck effect.
      if(e.type==='touchstart'){
        if(m==='fog')startFogStutter();
        if(m==='cloudy')startCloudRoll();
      }
    }
    if(Object.keys(peerConns).length)broadcastToAll({type:'ripple',x:tx/rect.width,y:ty/rect.height});
    if(peerConns['host'])try{peerConns['host'].conn.send({type:'ripple',x:tx/rect.width,y:ty/rect.height})}catch(e){}
  }
  }catch(ex){console.warn('canvasTouch error:',ex)}
}

function vizLightning(){
  var r=vc.getBoundingClientRect(),w=r.width,h=r.height;
  vx.fillStyle='rgba(255,255,255,0.95)';
  vx.fillRect(0,0,w,h);
  var app=document.querySelector('.app');
  app.style.transition='none';
  app.style.transform='translate('+(Math.random()*6-3)+'px,'+(Math.random()*4-2)+'px)';
  setTimeout(function(){
    vx.fillStyle='rgba(255,255,255,0.5)';
    vx.fillRect(0,0,w,h);
    app.style.transform='translate('+(Math.random()*4-2)+'px,'+(Math.random()*3-1.5)+'px)';
  },50);
  setTimeout(function(){
    app.style.transform='';
    vx.fillStyle='rgba(200,180,255,0.3)';
    vx.fillRect(0,0,w,h);
  },120);
  setTimeout(function(){
    if(Math.random()<0.6){
      vx.fillStyle='rgba(255,255,255,0.7)';
      vx.fillRect(0,0,w,h);
      app.style.transform='translate('+(Math.random()*3-1.5)+'px,0)';
      setTimeout(function(){app.style.transform='';},60);
    }
  },200);
  setTimeout(function(){
    if(Math.random()<0.35){
      vx.fillStyle='rgba(200,180,255,0.4)';
      vx.fillRect(0,0,w,h);
    }
  },350);
}
function drawV(){var r=vc.getBoundingClientRect(),w=r.width,h=r.height;if(scoreView){drawScore(w,h);drawRipples();requestAnimationFrame(drawV);return}vx.fillStyle='rgba(6,6,9,0.04)';vx.fillRect(0,0,w,h);
  var m=S.forceMode==='auto'?S.mode:S.forceMode;
  var cols={sunny:['200,160,80','200,120,88'],night:['136,104,200','88,88,168'],partlycloudy:['107,159,216','88,184,136'],cloudy:['90,88,112','107,159,216'],rain:['88,168,184','107,159,216'],lightstorm:['200,120,88','136,104,200'],heavystorm:['200,120,88','200,160,80']};
  var cc=cols[m]||cols.sunny;var c1=cc[0],c2=cc[1];var wf=1+(S.weather.windspeed/50);var dr=(S.weather.direction||0)*Math.PI/180;var t=Date.now()*.0005;
  vizPulse*=0.96;
  var targetCount=12+Math.round(Math.min(1,(S.weather.windspeed||10)/70)*18);
  while(vp.length<targetCount)vp.push({x:Math.random()*w,y:Math.random()*h,vx:(Math.random()-.5)*.08,vy:(Math.random()-.5)*.05,r:12+Math.random()*30,a:.02+Math.random()*.03,ph:Math.random()*Math.PI*2});
  while(vp.length>targetCount+5)vp.pop();
  vp.forEach(function(p){p.ph+=.001;if(S.playing){p.vx+=Math.cos(dr)*.001*wf;p.vy+=Math.sin(dr)*.0008*wf;p.vx+=Math.sin(t+p.ph)*.0005;p.vy+=Math.cos(t*.7+p.ph)*.0003}
    p.vx*=.992;p.vy*=.992;p.x+=p.vx;p.y+=p.vy;if(p.x<-40)p.x=w+40;if(p.x>w+40)p.x=-40;if(p.y<-40)p.y=h+40;if(p.y>h+40)p.y=-40;
    var br=.5+.5*Math.sin(t*.4+p.ph);var pulseBr=1+vizPulse*2;var col=Math.random()<.5?c1:c2;
    var grd=vx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r+br*8+vizPulse*12);
    grd.addColorStop(0,'rgba('+col+','+(Math.min(1,p.a*(S.playing?0.6:0.1)*br*pulseBr))+')');grd.addColorStop(1,'rgba('+col+',0)');
    vx.fillStyle=grd;vx.fillRect(p.x-p.r-10,p.y-p.r-10,(p.r+10)*2,(p.r+10)*2)});
  drawRipples();
  requestAnimationFrame(drawV)}
function drawRipples(){
  for(var ri=vizRipples.length-1;ri>=0;ri--){
    var rp=vizRipples[ri];
    rp.r+=(rp.maxR-rp.r)*0.08;
    rp.a*=0.95;
    if(rp.a<0.01){vizRipples.splice(ri,1);continue}
    vx.beginPath();
    vx.arc(rp.x,rp.y,rp.r,0,Math.PI*2);
    vx.strokeStyle='rgba('+rp.color+','+rp.a+')';
    vx.lineWidth=2;
    vx.stroke();
    vx.beginPath();
    vx.arc(rp.x,rp.y,rp.r*0.3,0,Math.PI*2);
    vx.fillStyle='rgba('+rp.color+','+(rp.a*0.3)+')';
    vx.fill();
  }}
// Events
// ========== EVENT HANDLERS ==========


// ========== SLEEP TIMER ==========
var sleepSilenced=false;// the timer faded the master to 0: the next start brings it back (v7.2)
var sleepTimeout=null;var sleepFadeTimeout=null;var sleepEnd=0;var sleepStatusInterval=null;

function startSleepTimer(minutes){
  clearTimeout(sleepTimeout);clearTimeout(sleepFadeTimeout);clearInterval(sleepStatusInterval);
  var statusEl=document.getElementById('sleepStatus');
  // A fade that has begun (the last two minutes) is taken back, whatever is chosen
  if(audioBus&&sleepEnd&&sleepEnd-Date.now()<120000){var g=audioBus.mg.gain,n=audioBus.c.currentTime,x=g.value;g.cancelScheduledValues(n);g.setValueAtTime(x,n);g.linearRampToValueAtTime(S.vol.master,n+1)}
  if(minutes===0){statusEl.textContent='';sleepEnd=0;return}
  sleepEnd=Date.now()+minutes*60000;
  updateSleepStatus();
  sleepStatusInterval=setInterval(updateSleepStatus,15000);
  var fadeStartMs=Math.max(0,(minutes*60-120)*1000);
  sleepFadeTimeout=setTimeout(function(){
    if(!audioBus)return;
    audioBus.mg.gain.cancelScheduledValues(audioBus.c.currentTime);
    audioBus.mg.gain.setValueAtTime(audioBus.mg.gain.value,audioBus.c.currentTime);
    audioBus.mg.gain.linearRampToValueAtTime(0,audioBus.c.currentTime+120);
  },fadeStartMs);
  sleepTimeout=setTimeout(function(){
    sleepSilenced=true;S.playing=false;S.stopped=true;voices.forEach(function(v){v.stop()});if(audioBus&&audioBus.vinylActive)audioBus.disengageVinyl();updateUI();
    clearInterval(sleepStatusInterval);
    document.getElementById('sleepStatus').textContent='Stopped — tap play to resume';
    document.querySelectorAll('[data-sleep]').forEach(function(b){b.classList.remove('active')});
    document.querySelector('[data-sleep="0"]').classList.add('active');
    sleepEnd=0;
  },minutes*60000);
}

function updateSleepStatus(){
  var remaining=Math.max(0,sleepEnd-Date.now());
  var el=document.getElementById('sleepStatus');
  if(remaining<=0){el.textContent='';clearInterval(sleepStatusInterval);return;}
  var mins=Math.ceil(remaining/60000);
  if(mins>60){var hrs=Math.floor(mins/60);el.textContent=hrs+'h '+((mins%60)||'')+'m remaining';}
  else{el.textContent=mins+'m remaining';}
}





// ========== DENSITY CONTROL ==========
S.density=1.0;
// ========== TRANSPORT CLOCK ==========
function formatTimeAtOffset(offset){
  if(offset===null||offset===undefined)return formatLocalTime();
  var now=new Date();
  var utcMs=now.getTime()+now.getTimezoneOffset()*60000;
  var remote=new Date(utcMs+offset*3600000);
  var h=remote.getHours();var m=remote.getMinutes();
  var ap=h>=12?'PM':'AM';h=h%12||12;
  return h+':'+(m<10?'0':'')+m+' '+ap;
}
function formatLocalTime(){
  var d=new Date();var h=d.getHours();var m=d.getMinutes();
  var ap=h>=12?'PM':'AM';h=h%12||12;
  return h+':'+(m<10?'0':'')+m+' '+ap;
}
function updateTransportClock(){
  var str=formatTimeAtOffset(S.weather.utcOffset);
  var parts=str.split(' ');var time=parts[0];var ap=parts[1]||'';
  var bits=time.split(':');var h=bits[0];var m=bits[1];
  if(h.length===1){document.getElementById('nH1').style.display='none';flipNixie('nH2',h);}
  else{document.getElementById('nH1').style.display='';flipNixie('nH1',h[0]);flipNixie('nH2',h[1]);}
  flipNixie('nM1',m[0]);flipNixie('nM2',m[1]);
  document.getElementById('nPeriod').textContent=ap;
}
function flipNixie(id,val){
  var el=document.getElementById(id);if(!el)return;
  var v=el.querySelector('.val');
  if(v.textContent!==val){v.textContent=val;el.classList.remove('flipping');void el.offsetWidth;el.classList.add('flipping');}
}

// ========== WEATHER TIME-TRAVEL ==========
var weatherHistory=[];var HISTORY_INTERVAL=30000;var MAX_HISTORY=600;
var historyTimer=null;var isTimeTraveling=false;var wasDriftingBeforeTravel=false;
var live=null;// while the clock is pulled back: the weather now, to come back to and for the room
var past=null;// and the memory it stands on: the page shows, plays and names that one
function shownLine(){var city=past?past.city:document.getElementById('zipInput').value.trim(),age=document.getElementById('tlAge').textContent;
  if(past||city)document.getElementById('transportDetail').textContent=transportText(S.weather.conditionText,city,past&&age!=='now'?age:null)}
function keepLive(){live={weather:Object.assign({},S.weather),mode:S.mode,force:S.forceMode}}
// The weather now, also while the past plays. A condition chosen meanwhile counts for now too
function present(){if(!live)return S;var f=S.forceMode;return{weather:live.weather,mode:f==='auto'||f===live.force?live.mode:f}}

function startWeatherRecording(){
  if(historyTimer)clearInterval(historyTimer);
  recordWeatherSnapshot();
  historyTimer=setInterval(recordWeatherSnapshot,HISTORY_INTERVAL);
}

function recordWeatherSnapshot(){
  if(!S.city&&!S.shaped&&!weatherHistory.length)return;// nothing looked up or shaped yet
  var now=present(),w=now.weather;var city=S.city||'';
  weatherHistory.push({
    t:Date.now(),
    w:{temperature:w.temperature,humidity:w.humidity,windspeed:w.windspeed,
       pressure:w.pressure,direction:w.direction,conditionCode:w.conditionCode,
       conditionText:w.conditionText,utcOffset:w.utcOffset},
    mode:now.mode,city:city
  });
  if(weatherHistory.length>MAX_HISTORY)weatherHistory.shift();
  updateTimelineUI();
}

function updateTimelineUI(){
  // Old timeline removed — clock-pull interaction handles time machine display
}

function timeTravelTo(pct){
  if(weatherHistory.length<2)return;
  var idx=Math.round(pct*(weatherHistory.length-1));
  idx=Math.max(0,Math.min(weatherHistory.length-1,idx));
  past=weatherHistory[idx];
  
  if(!isTimeTraveling){
    isTimeTraveling=true;keepLive();
    if(audioBus&&S.playing)audioBus.engageVinyl();
    wasDriftingBeforeTravel=S.drifting;
    if(S.drifting)pauseDrift();// stopDrift would fetch the present
  }
  showPast();
}

function showPast(){var snap=past;
  S.weather.temperature=snap.w.temperature;
  S.weather.humidity=snap.w.humidity;
  S.weather.windspeed=snap.w.windspeed;
  S.weather.pressure=snap.w.pressure;
  S.weather.direction=snap.w.direction;
  S.weather.conditionCode=snap.w.conditionCode;
  S.weather.conditionText=snap.w.conditionText;
  S.weather.utcOffset=snap.w.utcOffset!==undefined?snap.w.utcOffset:null;
  S.mode=snap.mode;
  
  var lv=getLocalVoice();
  if(lv){lv.weather=S.weather;lv.mode=S.mode;lv.um();}
  updateWD();
  
  var ago=Math.round((Date.now()-snap.t)/60000);
  var label=ago<=0?'now':ago+'m ago';
  document.getElementById('tlAge').textContent=label;
  shownLine();
}

function goLive(){
  if(audioBus&&audioBus.vinylActive)audioBus.disengageVinyl();
  if(audioBus){audioBus.stopCrackle();audioBus.stopDropouts();}
  isTimeTraveling=false;past=null;
  
  // A drift goes on: at once, or a while later if a place was found or asked for meanwhile
  if(wasDriftingBeforeTravel){startDrift(live.found||document.querySelector('.polling'));wasDriftingBeforeTravel=false;}
  
  if(live){
    var now=present();live=null;Object.assign(S.weather,now.weather);S.mode=now.mode;
    var lv=getLocalVoice();if(lv){lv.weather=S.weather;lv.mode=S.mode;lv.um();}
    updateWD();updateTransportClock();
    document.getElementById('transportDetail').textContent=transportText(S.weather.conditionText,S.city||'');
    broadcastWeather();
  }
}

function initTimeline(){
  // Old timeline removed — clock-pull interaction in initClockInteraction handles everything
}

// ========== LOCAL LAYERS ==========
var localLayers=[];var MAX_LOCAL_LAYERS=5;
// The slider and the mute button in the row of a layer or a guest
function setLevel(x,sec){x.voice.lv=x.muted?0:x.vol/100;x.voice.levels(sec)}

function addLocalLayer(){
  if(localLayers.length>=MAX_LOCAL_LAYERS)return;
  var bus=ensureBus();
  var slot=localLayers.length+1;
  var v=new Voice(bus,slot);
  var layer={id:'layer-'+Date.now(),voice:v,city:'',vol:55,muted:false,drifting:false,driftTimer:null};
  localLayers.push(layer);
  voices.push(v);
  updateLocalLayerList();
  if(localLayers.length>=MAX_LOCAL_LAYERS){
    document.getElementById('addLocalLayerBtn').style.display='none';
  }
}

function removeLocalLayer(layerId){
  var idx=localLayers.findIndex(function(l){return l.id===layerId});
  if(idx<0)return;
  var layer=localLayers[idx];
  if(layer.driftTimer)clearTimeout(layer.driftTimer);
  layer.voice.fadeOut(3);
  setTimeout(function(){
    var vi=voices.indexOf(layer.voice);
    if(vi>-1)voices.splice(vi,1);
    layer.voice.dispose();
  },3500);
  localLayers.splice(idx,1);
  document.getElementById('addLocalLayerBtn').style.display='';
  updateLocalLayerList();
}

function pollLocalLayer(layerId,q){
  var layer=localLayers.find(function(l){return l.id===layerId});
  if(!layer)return;
  placeWeather(q).then(function(result){if(localLayers.indexOf(layer)<0)return;// removed meanwhile
    Object.assign(layer.voice.weather,result.weather);
    layer.voice.mode=C2M[result.weather.conditionCode]||'cloudy';
    layer.voice.um();layer.city=result.city;
    if(S.playing&&!layer.voice.playing)layer.voice.start();
    updateLocalLayerList();
  }).catch(function(e){
    var el=document.querySelector('[data-layer-zip="'+layerId+'"]');
    if(el){el.value='';el.placeholder=e.message||'Weather unavailable'}
  });
}

function driftLocalLayer(layerId){
  var layer=localLayers.find(function(l){return l.id===layerId});
  if(!layer)return;
  if(layer.drifting){
    layer.drifting=false;
    if(layer.driftTimer)clearTimeout(layer.driftTimer);
    layer.driftTimer=null;
    updateLocalLayerList();
    return;
  }
  layer.drifting=true;
  updateLocalLayerList();
  function driftStep(){
    if(!layer.drifting)return;
    var z=ZIPS[Math.floor(Math.random()*ZIPS.length)];
    pollLocalLayer(layer.id,z);
    layer.driftTimer=setTimeout(driftStep,45000+Math.random()*45000);
  }
  driftStep();
}

function layerName(l){var o=l.voice.weather.utcOffset;return(l.city||'No city')+(o!==null?' \u00b7 '+formatTimeAtOffset(o):'')}
function updateLayerTimes(){localLayers.forEach(function(l){document.querySelector('[data-layer="'+l.id+'"] .pd-name').textContent=layerName(l)})}
function updateLocalLayerList(){
  var el=document.getElementById('localLayerList');
  if(!localLayers.length){el.innerHTML='<div style="font-size:9px;color:var(--dim);opacity:0.4;text-align:center;padding:4px">No layers yet. Add one to blend multiple cities.</div>';return}
  var html='';
  localLayers.forEach(function(layer){
    var cond=layer.voice?layer.voice.mode:'\u2014';
    html+='<div class="peer-row" data-layer="'+layer.id+'">';
    html+='<div class="pd-circle" style="background:var(--accent);color:var(--accent)"></div>';
    html+='<span class="pd-name">'+layerName(layer)+'</span>';
    html+='<span class="pd-condition">'+cond+'</span>';
    html+='<input type="range" class="pd-vol" min="0" max="100" value="'+layer.vol+'" data-layer-vol="'+layer.id+'">';
    html+='<button class="pd-mute'+(layer.muted?' muted':'')+'" data-layer-mute="'+layer.id+'">'+(layer.muted?'unmute':'mute')+'</button>';
    html+='<button class="pd-mute'+(layer.drifting?' muted':'')+'" data-layer-drift="'+layer.id+'" style="color:'+(layer.drifting?'var(--green)':'var(--dim)')+'">drift</button>';
    html+='<button class="pd-mute" data-layer-remove="'+layer.id+'" style="opacity:0.4">\u2715</button>';
    html+='</div>';
    // Input row for ZIP
    if(!layer.city){
      html+='<div style="display:flex;gap:4px;margin:0 0 6px 18px">';
      html+='<input class="zip-input" type="text" maxlength="40" placeholder="City or ZIP" data-layer-zip="'+layer.id+'" style="font-size:10px;flex:1">';
      html+='<button class="btn primary" data-layer-poll="'+layer.id+'" style="font-size:9px;padding:3px 8px">Poll</button>';
      html+='<button class="btn" data-layer-random="'+layer.id+'" style="font-size:9px;padding:3px 6px">Rnd</button>';
      html+='</div>';
    }
  });
  // A box that is being typed in is kept as it is
  var boxes=el.querySelectorAll('[data-layer-zip]'),at=document.activeElement;
  el.innerHTML=html;
  boxes.forEach(function(b){var n=el.querySelector('[data-layer-zip="'+b.dataset.layerZip+'"]');if(n&&(b.value||b===at)){n.replaceWith(b);if(b===at)b.focus({preventScroll:true})}});

  // Bind handlers
  el.querySelectorAll('[data-layer-vol]').forEach(function(s){
    s.addEventListener('input',function(){
      var lid=this.getAttribute('data-layer-vol');
      var layer=localLayers.find(function(l){return l.id===lid});
      if(!layer||!layer.voice)return;
      layer.vol=parseInt(this.value);setLevel(layer,0.1);
    });
  });
  el.querySelectorAll('[data-layer-mute]').forEach(function(b){
    b.addEventListener('click',function(){
      var lid=this.getAttribute('data-layer-mute');
      var layer=localLayers.find(function(l){return l.id===lid});
      if(!layer||!layer.voice)return;
      layer.muted=!layer.muted;setLevel(layer,0.3);
      updateLocalLayerList();
    });
  });
  el.querySelectorAll('[data-layer-drift]').forEach(function(b){
    b.addEventListener('click',function(){driftLocalLayer(this.getAttribute('data-layer-drift'))});
  });
  el.querySelectorAll('[data-layer-remove]').forEach(function(b){
    b.addEventListener('click',function(){removeLocalLayer(this.getAttribute('data-layer-remove'))});
  });
  el.querySelectorAll('[data-layer-poll]').forEach(function(b){
    b.addEventListener('click',function(){
      var lid=this.getAttribute('data-layer-poll');
      var zipEl=el.querySelector('[data-layer-zip="'+lid+'"]');
      if(zipEl&&zipEl.value.trim().length>=2)pollLocalLayer(lid,zipEl.value.trim());
    });
  });
  el.querySelectorAll('[data-layer-random]').forEach(function(b){
    b.addEventListener('click',function(){
      var lid=this.getAttribute('data-layer-random');
      var z=ZIPS[Math.floor(Math.random()*ZIPS.length)];
      var zipEl=el.querySelector('[data-layer-zip="'+lid+'"]');
      if(zipEl)zipEl.value=z;
      pollLocalLayer(lid,z);
    });
  });
}

// ========== PEERJS LOADER ==========
var peerJSLoaded=false;var peerJSLoading=false;
function loadPeerJS(cb){
  if(peerJSLoaded){if(cb)cb();return}
  if(peerJSLoading){setTimeout(function(){loadPeerJS(cb)},200);return}
  peerJSLoading=true;
  var s=document.createElement('script');
  s.src='peerjs.min.js';
  s.onload=function(){peerJSLoaded=true;peerJSLoading=false;if(cb)cb()};
  s.onerror=function(){
    peerJSLoading=false;document.getElementById('roomStatus').textContent='Rooms did not load. Check your connection.';
  };
  document.head.appendChild(s);
}

// ========== ROOM NETWORKING (PeerJS) ==========
var peerObj=null;var isHost=false;var myRoomCode=null;var remoteVoices={};var peerConns={};
var COLORS=['#e8654a','#5b8def','#4ad89c','#e8b84a','#9b6bef','#4ad8d8','#ef6b9b','#8def5b'];
var colorIdx=0;

// How two visitors find a path to each other. The turn: lines are the relay, for when there is no direct path
var ROOM_ICE=[
    {urls:'stun:stun.l.google.com:19302'},
    {urls:'stun:stun.relay.metered.ca:80'},
    {urls:'turn:standard.relay.metered.ca:80',username:'e7e1b87cda5ab4f5e3c4bd17',credential:'lUL4SaAHssKCDfj/'},
    {urls:'turn:standard.relay.metered.ca:80?transport=tcp',username:'e7e1b87cda5ab4f5e3c4bd17',credential:'lUL4SaAHssKCDfj/'},
    {urls:'turn:standard.relay.metered.ca:443',username:'e7e1b87cda5ab4f5e3c4bd17',credential:'lUL4SaAHssKCDfj/'},
    {urls:'turns:standard.relay.metered.ca:443?transport=tcp',username:'e7e1b87cda5ab4f5e3c4bd17',credential:'lUL4SaAHssKCDfj/'}
];

// Ends one try at a room and says why. Does nothing if the visitor has moved on to another room
function roomFailed(me,msg){if(peerObj!==me)return;disconnectRoom();document.getElementById('roomStatus').textContent=msg}

function genRoomCode(){
  var chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';var code='WG';
  for(var i=0;i<4;i++)code+=chars[Math.floor(Math.random()*chars.length)];
  return code;
}

// The place by its found name. Never the search box: what someone types there is nobody else's business
function getMyWeatherMsg(){
  var now=present(),f=S.forceMode;// a chosen condition stays until it is taken back
  return{type:'weather',weather:now.weather,mode:f==='auto'?now.mode:f,city:S.city||'Unknown'};
}

function createRoom(){
  if(peerObj)disconnectRoom();// one room at a time
  document.getElementById('roomStatus').textContent='Loading PeerJS...';
  loadPeerJS(function(){
    myRoomCode=genRoomCode();isHost=true;colorIdx=1;
    document.getElementById('roomStatus').textContent='Connecting to signaling server...';
    var me=peerObj=new Peer(myRoomCode,{debug:1,serialization:'json',config:{iceServers:ROOM_ICE}});
    me.on('open',function(id){
      if(peerObj!==me)return;
      document.getElementById('roomDisconnected').style.display='none';
      document.getElementById('roomConnected').style.display='block';
      document.getElementById('roomCodeDisplay').textContent=myRoomCode;
      document.getElementById('roomStatus').textContent='Hosting — share the code!';
      updatePeerList();
    });
    me.on('connection',function(conn){handleHostConnection(conn)});
    me.on('error',function(err){
      if(peerObj!==me)return;// an error from a room already left
      if(err.type==='unavailable-id')roomFailed(me,'That code is taken. Try again.');
      else{document.getElementById('roomStatus').textContent='Error: '+err.type;console.log('Peer error:',err)}
    });
    me.on('disconnected',function(){
      if(peerObj!==me)return;
      document.getElementById('roomStatus').textContent='Reconnecting...';
      setTimeout(function(){if(peerObj===me&&!me.destroyed){try{me.reconnect()}catch(e){}}},2000);
    });
  });
}

function handleHostConnection(conn){
  var peerId=conn.peer;
  var color=COLORS[colorIdx%COLORS.length];colorIdx++;
  conn.on('open',function(){
    var peerList=[];
    Object.keys(remoteVoices).forEach(function(id){
      var rv=remoteVoices[id];
      peerList.push({peerId:id,name:rv.name,color:rv.color,weather:rv.voice?rv.voice.weather:{},mode:rv.voice?rv.voice.mode:'sunny',city:rv.city});
    });
    conn.send({type:'welcome',color:color,peers:peerList,hostWeather:getMyWeatherMsg()});
    peerConns[peerId]={conn:conn,color:color};
    broadcastToAll({type:'peer_joined',peerId:peerId,name:'Peer',color:color,weather:{}},peerId);
    document.getElementById('roomStatus').textContent='Hosting — '+Object.keys(peerConns).length+' peer(s)';
  });
  conn.on('data',function(data){
    console.log('[WG] Host received:',data.type,'from',peerId,data.city||'');
    if(data.type==='weather'){
      if(!remoteVoices[peerId]){
        spawnRemoteVoice(peerId,data.city||'Peer',color,data.weather,data.mode);
      }else{
        var rv=remoteVoices[peerId];
        rv.voice.weather=wgWeather(data.weather,rv.voice.weather);rv.voice.mode=wgMode(data.mode);rv.voice.um();
        rv.city=wgName(data.city,rv.city);rv.name=wgName(data.city,rv.name);
      }
      broadcastToAll({type:'peer_weather',peerId:peerId,weather:data.weather,mode:data.mode,city:data.city},peerId);
      updatePeerList();
    }
    if(data.type==='ripple'){
      handleRemoteRipple(peerId,data.x,data.y);
      broadcastToAll({type:'peer_ripple',peerId:peerId,x:data.x,y:data.y},peerId);
    }
    if(data.type==='call'){var cr=ngCleanNotes(data.run);if(cr){ngHandleCall(peerId,data);broadcastToAll({type:'peer_call',peerId:peerId,run:cr,space:ngCleanSpace(data.space)},peerId);}}
    if(data.type==='response'){var cn=ngCleanNotes(data.notes);if(cn){ngHandleResponse(peerId,data);broadcastToAll({type:'peer_response',peerId:peerId,notes:cn,space:ngCleanSpace(data.space)},peerId);}}
  });
  conn.on('close',function(){
    var leftName=remoteVoices[peerId]?remoteVoices[peerId].city:'Peer';
    removeRemoteVoice(peerId);delete peerConns[peerId];
    broadcastToAll({type:'peer_left',peerId:peerId});
    updatePeerList();
    document.getElementById('roomStatus').textContent='Hosting — '+Object.keys(peerConns).length+' peer(s)';
    showToast(leftName+' left');
  });
}

function broadcastToAll(msg,excludeId){
  Object.keys(peerConns).forEach(function(id){
    if(id!==excludeId){try{peerConns[id].conn.send(msg)}catch(e){}}
  });
}

function joinRoom(roomCode){
  if(peerObj)disconnectRoom();// one room at a time
  document.getElementById('roomStatus').textContent='Loading PeerJS...';
  loadPeerJS(function(){
    roomCode=roomCode.toUpperCase().trim();
    isHost=false;myRoomCode=roomCode;
    document.getElementById('roomStatus').textContent='Connecting to signaling...';
    var me=peerObj=new Peer(undefined,{debug:1,serialization:'json',config:{iceServers:ROOM_ICE}});
    // Without a path between the two networks nothing ever answers, so stop waiting after a while
    var noPath='Could not connect to room '+roomCode+'. Some networks block rooms: try both on the same Wi-Fi.';
    var opened=false;setTimeout(function(){if(!opened)roomFailed(me,noPath)},20000);
    me.on('open',function(myId){
      if(peerObj!==me||opened)return;
      document.getElementById('roomStatus').textContent='Finding room '+roomCode+'...';
      var conn=me.connect(roomCode,{reliable:true,serialization:'json'});
      conn.on('open',function(){
        if(peerObj!==me)return;
        opened=true;
        document.getElementById('roomStatus').textContent='Connected! Syncing weather...';
        peerConns['host']={conn:conn};
        conn.send(getMyWeatherMsg());
      });
      conn.on('error',function(err){if(!opened)roomFailed(me,noPath);else if(peerObj===me)document.getElementById('roomStatus').textContent='Connection error: '+err});
      conn.on('data',function(data){
        if(data.type==='welcome'){
          console.log('[WG] Guest received welcome. Host weather:',data.hostWeather?data.hostWeather.city:'none','Peers:',data.peers?data.peers.length:0);
          document.getElementById('roomDisconnected').style.display='none';
          document.getElementById('roomConnected').style.display='block';
          document.getElementById('roomCodeDisplay').textContent=roomCode;
          document.getElementById('roomStatus').textContent='Connected';
          if(data.hostWeather&&data.hostWeather.weather){
            spawnRemoteVoice('host',data.hostWeather.city||'Host','#4ad89c',data.hostWeather.weather,data.hostWeather.mode);
          }
          if(data.peers){data.peers.forEach(function(p){
            spawnRemoteVoice(p.peerId,p.name||p.city||'Peer',p.color,p.weather,p.mode);
          })}
          updatePeerList();
        }
        else if(data.type==='peer_joined'){showToast('Peer joined')}
        else if(data.type==='peer_weather'){
          if(!remoteVoices[data.peerId]){
            spawnRemoteVoice(data.peerId,data.city||'Peer',COLORS[Object.keys(remoteVoices).length%COLORS.length],data.weather,data.mode);
          }else{
            var rv=remoteVoices[data.peerId];
            rv.voice.weather=wgWeather(data.weather,rv.voice.weather);rv.voice.mode=wgMode(data.mode);rv.voice.um();
            rv.city=wgName(data.city,rv.city);rv.name=wgName(data.city,rv.name);
          }
          updatePeerList();
        }
        else if(data.type==='peer_left'){var ln2=remoteVoices[data.peerId]?remoteVoices[data.peerId].city:'Peer';removeRemoteVoice(data.peerId);updatePeerList();showToast(ln2+' left')}
        if(data.type==='peer_ripple'){handleRemoteRipple(data.peerId,data.x,data.y);}
        if(data.type==='peer_call'){ngHandleCall(data.peerId,data);}
        if(data.type==='peer_response'){ngHandleResponse(data.peerId,data);}
        if(data.type==='ripple'){handleRemoteRipple('host',data.x,data.y);}
        else if(data.type==='host_weather'){
          if(!remoteVoices['host']){
            spawnRemoteVoice('host',data.city||'Host','#4ad89c',data.weather,data.mode);
          }else{
            var rhv=remoteVoices['host'];
            rhv.voice.weather=wgWeather(data.weather,rhv.voice.weather);rhv.voice.mode=wgMode(data.mode);rhv.voice.um();
            rhv.city=wgName(data.city,rhv.city);
          }
          updatePeerList();
        }
      });
      conn.on('close',function(){roomFailed(me,opened?'Host disconnected':noPath)});
    });
    me.on('error',function(err){
      if(peerObj!==me)return;// an error from a room already left
      if(err.type==='peer-unavailable')roomFailed(me,'Room not found: '+roomCode);
      else{document.getElementById('roomStatus').textContent='Error: '+err.type;console.log('Peer error:',err)}
    });
  });
}

function spawnRemoteVoice(peerId,name,color,weather,mode){
  // A peer's id, name, colour and weather arrive over the room: take only the shapes expected.
  if(!wgId(peerId)||Object.prototype.hasOwnProperty.call(remoteVoices,peerId))return;
  name=wgName(name,'Peer');color=wgColor(color);
  if(!weather||typeof weather!=='object'||Array.isArray(weather))weather=null;
  if(typeof mode!=='string'||!/^[a-z_-]{1,24}$/i.test(mode))mode=null;
  var bus=ensureBus();
  var v=new Voice(bus,Object.keys(remoteVoices).length+2);
  if(weather){v.weather=weather}
  v.mode=mode||C2M[v.weather.conditionCode]||'cloudy';
  v.um();
  console.log('[WG] Spawning remote voice:',peerId,name,'mode:',v.mode,'playing:',S.playing,'weather:',JSON.stringify(v.weather));
  console.log('[WG] AudioContext state:',bus.c.state);
  if(bus.c.state==='suspended'){bus.c.resume().then(function(){console.log('[WG] AudioContext resumed')}).catch(function(e){console.log('[WG] Resume failed:',e)})}
  remoteVoices[peerId]={voice:v,name:name,color:color,city:name,vol:55};
  makeLocalVoice(bus);
  // The first guest starts the music, layers too, but never after a Stop or the sleep timer: from then on only Play does
  if(S.playing||!S.stopped){var rest=S.playing?[]:voices;S.playing=true;
    [v].concat(rest).forEach(function(o){o.start()});
    updateUI();
    console.log('[WG] Remote voice auto-started, total voices:',voices.length+1);}
  voices.push(v);
  document.getElementById('roomStatus').textContent=(isHost?'Hosting':'Connected')+' · '+Object.keys(remoteVoices).length+' voice(s) layered';
}

function removeRemoteVoice(peerId){
  var rv=remoteVoices[peerId];if(!rv)return;
  rv.voice.fadeOut(3);
  setTimeout(function(){var idx=voices.indexOf(rv.voice);if(idx>-1)voices.splice(idx,1);rv.voice.dispose()},3500);
  delete remoteVoices[peerId];
}

function disconnectRoom(){
  Object.keys(remoteVoices).forEach(function(id){removeRemoteVoice(id)});
  Object.keys(peerConns).forEach(function(id){try{peerConns[id].conn.close()}catch(e){}});
  peerConns={};
  if(peerObj){try{peerObj.destroy()}catch(e){}}
  peerObj=null;isHost=false;myRoomCode=null;
  document.getElementById('roomDisconnected').style.display='block';
  document.getElementById('roomConnected').style.display='none';
  document.getElementById('roomStatus').textContent='';
}

var _bcTimer=null;
function broadcastWeatherThrottled(){if(isTimeTraveling)return;
  if(_bcTimer)return;
  _bcTimer=setTimeout(function(){_bcTimer=null;broadcastWeather()},300);
}
function broadcastWeather(){
  var msg=getMyWeatherMsg();
  if(isHost){broadcastToAll({type:'host_weather',weather:msg.weather,mode:msg.mode,city:msg.city})}
  else if(peerConns['host']){try{peerConns['host'].conn.send(msg)}catch(e){}}
}


function showToast(msg){}
// Everything a room peer sends is text from a stranger. It goes into the page
// only through these: wgEsc for anything written as HTML, wgColor and wgId for
// values that land inside attributes.
function wgEsc(v){
  return String(v==null?'':v).slice(0,80).replace(/[&<>"'`]/g,function(c){return'&#'+c.charCodeAt(0)+';'});
}
function wgColor(v){return typeof v==='string'&&/^#[0-9a-fA-F]{3,8}$/.test(v)?v:'#4ad89c'}
function wgId(v){return typeof v==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(v)&&v!=='__proto__'&&v!=='constructor'&&v!=='prototype'}
function wgName(v,fallback){return typeof v==='string'&&v.trim()?v.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,60):fallback}
function wgWeather(v,old){return v&&typeof v==='object'&&!Array.isArray(v)?v:old}
function wgMode(v){return typeof v==='string'&&/^[a-z_-]{1,24}$/i.test(v)?v:'sunny'}
function updatePeerList(){
  var el=document.getElementById('peerList');
  var city=S.city||'';
  var lv=getLocalVoice(),now=present();
  var localCond=lv?getMyWeatherMsg().mode:'—';
  var html='<div class="peer-row"><div class="pd-circle" style="background:var(--green)"></div><span class="pd-name">You'+(isHost?' (host)':'')+'</span><span class="pd-condition">'+wgEsc(city)+' · '+wgEsc(localCond)+(now.weather.utcOffset!==null?' · '+wgEsc(formatTimeAtOffset(now.weather.utcOffset)):'')+'</span></div>';
  Object.keys(remoteVoices).forEach(function(id){
    if(!wgId(id))return;
    var rv=remoteVoices[id];
    var cond=rv.voice?rv.voice.mode:'—';
    var peerCity=rv.city||rv.name||'Peer';
    var peerCondText=rv.voice&&rv.voice.weather&&rv.voice.weather.conditionText?rv.voice.weather.conditionText:cond;
    var peerTZ=rv.voice&&rv.voice.weather&&typeof rv.voice.weather.utcOffset==='number'&&isFinite(rv.voice.weather.utcOffset)?' \u00b7 '+formatTimeAtOffset(rv.voice.weather.utcOffset):'';
    var peerColor=wgColor(rv.color);
    html+='<div class="peer-row" data-peer="'+id+'"><div class="pd-circle" id="dot-'+id+'" style="background:'+peerColor+';color:'+peerColor+'"></div><span class="pd-name">'+wgEsc(peerCity)+wgEsc(peerTZ)+'</span><span class="pd-condition">'+wgEsc(peerCondText)+'</span><input type="range" class="pd-vol" min="0" max="100" value="'+rv.vol+'" data-peer-vol="'+id+'"><button class="pd-mute'+(rv.muted?' muted':'')+'" data-peer-mute="'+id+'">'+(rv.muted?'unmute':'mute')+'</button></div>';
  });
  el.innerHTML=html;
  // Bind volume sliders
  el.querySelectorAll('[data-peer-vol]').forEach(function(s){
    s.addEventListener('input',function(){
      var pid=this.getAttribute('data-peer-vol');
      var rv=remoteVoices[pid];if(!rv||!rv.voice)return;
      rv.vol=parseInt(this.value);setLevel(rv,0.1);
    });
  });
  // Bind mute buttons
  el.querySelectorAll('[data-peer-mute]').forEach(function(b){
    b.addEventListener('click',function(){
      var pid=this.getAttribute('data-peer-mute');
      var rv=remoteVoices[pid];if(!rv||!rv.voice)return;
      rv.muted=!rv.muted;setLevel(rv,0.3);
      updatePeerList();
    });
  });
}

document.getElementById('helpBtn').addEventListener('click',function(){document.getElementById('helpOverlay').classList.add('open');document.getElementById('helpSheet').classList.add('open')});
function closeH(){document.getElementById('helpOverlay').classList.remove('open');document.getElementById('helpSheet').classList.remove('open')}
document.getElementById('helpClose').addEventListener('click',closeH);
document.getElementById('helpOverlay').addEventListener('click',closeH);
document.querySelectorAll('.tab').forEach(function(t){t.addEventListener('click',function(){document.querySelectorAll('.tab').forEach(function(t2){t2.classList.remove('active')});document.querySelectorAll('.panel').forEach(function(p){p.classList.remove('active')});t.classList.add('active');document.getElementById('panel-'+t.dataset.panel).classList.add('active')})});
document.getElementById('transportBtn').addEventListener('click',function(){
  var bus=ensureBus();
  makeLocalVoice(bus);
  if(S.playing){S.playing=false;S.stopped=true;voices.forEach(function(v){v.stop()});if(audioBus&&audioBus.vinylActive)audioBus.disengageVinyl();updateUI()}
  else{S.playing=true;voices.forEach(function(v){v.start()});updateUI()}
});
document.getElementById('pollBtn').addEventListener('click',function(){var z=document.getElementById('zipInput').value.trim();if(z.length>=3){asked=z;fetchW(z)}});
document.getElementById('zipInput').addEventListener('keydown',function(e){if(e.key==='Enter')document.getElementById('pollBtn').click()});
document.getElementById('zipInput').addEventListener('focus',function(){this.select()});
document.getElementById('locBtn').addEventListener('click',function(){if(live){wasDriftingBeforeTravel=false;pauseDrift()}else if(S.drifting){S.drifting=false;stopDrift()}followMe()});
document.getElementById('randomBtn').addEventListener('click',function(){fetchW(ZIPS[Math.floor(Math.random()*ZIPS.length)])});
document.getElementById('driftBtn').addEventListener('click',function(){
  if(live){wasDriftingBeforeTravel=this.classList.toggle('on');// in the past it only waits for the clock to be let go
    if(wasDriftingBeforeTravel){live.found=false;document.getElementById('transportDetail').textContent='Slide to now to drift'}else shownLine()}
  else if(S.drifting)stopDrift();else startDrift()});
document.querySelectorAll('.slider-track').forEach(function(tr){function h(e){e.preventDefault();S.shaped=true;var r=tr.getBoundingClientRect();var cx=e.touches?e.touches[0].clientX:e.clientX;var pct=Math.max(0,Math.min(1,(cx-r.left)/r.width));var mn=parseFloat(tr.dataset.min),mx=parseFloat(tr.dataset.max);S.weather[tr.dataset.param]=Math.round((mn+pct*(mx-mn))*100)/100;if(S.forceMode==='auto'){var w=S.weather;if(w.windspeed>35)S.mode='lightstorm';else if(w.humidity>80)S.mode='rain';else if(w.humidity>60||w.temperature<45)S.mode='cloudy';else if(w.temperature>85)S.mode='sunny';else S.mode='partlycloudy'}var lv4=getLocalVoice();if(lv4){lv4.weather=S.weather;lv4.mode=S.mode;lv4.forceMode=S.forceMode;lv4.um();}updateWD();shownLine();broadcastWeatherThrottled()}tr.addEventListener('touchstart',h,{passive:false});tr.addEventListener('touchmove',h,{passive:false});tr.addEventListener('mousedown',function(e){h(e);var mv=function(ev){h(ev)};var up=function(){document.removeEventListener('mousemove',mv);document.removeEventListener('mouseup',up)};document.addEventListener('mousemove',mv);document.addEventListener('mouseup',up)})});
document.querySelectorAll('.mode-btn').forEach(function(b){b.addEventListener('click',function(){document.querySelectorAll('.mode-btn').forEach(function(x){x.classList.remove('active');x.classList.remove('auto-resolved')});b.classList.add('active');S.forceMode=b.dataset.mode;if(S.forceMode!=='auto'){S.mode=S.forceMode;S.shaped=true}else{S.shaped=false}var lv3=getLocalVoice();if(lv3){lv3.forceMode=S.forceMode;if(S.forceMode!=='auto')lv3.mode=S.forceMode;lv3.um();}updateWD();shownLine();broadcastWeather()})});
var vm={volBell:'bell',volPad:'pad',volBass:'bass',volTexture:'tex',volPerc:'perc',volFX:'fx',volMaster:'master'};
Object.keys(vm).forEach(function(id){document.getElementById(id).addEventListener('input',function(e){S.vol[vm[id]]=e.target.value/100;voices.forEach(function(v){v.levels(0.2)});if(audioBus)audioBus.mg.gain.linearRampToValueAtTime(S.vol.master,audioBus.c.currentTime+0.2)})});
document.getElementById('densitySlider').addEventListener('input',function(e){S.density=0.5*Math.pow(4,e.target.value/100);document.getElementById('densityVal').textContent=S.density.toFixed(1)+'x'});
  document.getElementById('reverbWet').addEventListener('input',function(e){if(audioBus)audioBus.rw.gain.linearRampToValueAtTime(e.target.value/100,audioBus.c.currentTime+0.2)});
document.getElementById('delayWet').addEventListener('input',function(e){if(audioBus)audioBus.delaySend.gain.linearRampToValueAtTime(e.target.value/100,audioBus.c.currentTime+0.2)});

// ========== WINDOW ONLOAD ==========
window.addEventListener('load',function(){
  S.timeOfDay=tod();initV();updateWD();
  initTimeline();startWeatherRecording();
  vc.addEventListener('touchstart',handleCanvasTouch,{passive:false});
  vc.addEventListener('click',handleCanvasTouch);
  // Fog stutter & cloudy roll: hold canvas (backup triggers — primary in handleCanvasTouch)
  vc.addEventListener('pointerdown',function(e){try{var m=S.forceMode==='auto'?S.mode:S.forceMode;if(m==='fog'&&S.playing)startFogStutter();if(m==='cloudy'&&S.playing)startCloudRoll();}catch(ex){}});
  window.addEventListener('pointerup',function(){try{stopFogStutter();stopCloudRoll();}catch(ex){}});
  window.addEventListener('pointercancel',function(){try{stopFogStutter();stopCloudRoll();}catch(ex){}});
  window.addEventListener('touchend',function(){try{stopFogStutter();stopCloudRoll();}catch(ex){}});
  document.querySelectorAll('.eng-btn').forEach(function(b){b.addEventListener('click',function(){setEngine(b.dataset.eng==='nextgen')})});
  document.getElementById('vizToggle').addEventListener('click',function(e){e.stopPropagation();setScoreView(!scoreView)});
  try{if(localStorage.getItem('wg_engine')==='classic')setEngine(false);if(localStorage.getItem('wg_scoreview')==='1')setScoreView(true)}catch(e){}
  setInterval(function(){var p=document.getElementById('ngPulse');if(p&&NG.pulse)p.textContent=Math.round(NG.pulse.bpm)+' bpm · presence '+Math.round(NG.pulse.P*100)+'%'},2000);
  updateTransportClock();setInterval(function(){updateTransportClock();updateLayerTimes();if(document.getElementById("peerList").innerHTML)updatePeerList()},15000);
  S.melPhrase=genP(SCALES.sunny,12);S.melPP=[...S.melPhrase];updatePD(S.melPP,-1);
  document.getElementById('randomBtn').click();
  initClockInteraction();

  // Tape buttons
  document.querySelectorAll('[data-tape]').forEach(function(b){b.addEventListener('click',function(){
    document.querySelectorAll('[data-tape]').forEach(function(x){x.classList.remove('active')});
    this.classList.add('active');curTape=this.getAttribute('data-tape');
    if(audioBus)audioBus.setTape(curTape);
  })});

  // Timbre buttons
  document.querySelectorAll('[data-timbre]').forEach(function(b){b.addEventListener('click',function(){
    document.querySelectorAll('[data-timbre]').forEach(function(x){x.classList.remove('active')});
    this.classList.add('active');curTimbre=this.getAttribute('data-timbre');updateTimbreIndicator();ngRetimbreAll(null);
  })});

  // Room buttons
  document.getElementById('createRoomBtn').addEventListener('click',function(){
    var bus=ensureBus();
    makeLocalVoice(bus);
    document.getElementById('roomStatus').textContent='Creating room...';
    createRoom();
  });
  document.getElementById('joinRoomBtn').addEventListener('click',function(){
    var code=document.getElementById('roomCodeInput').value.trim();
    if(code.length<2){document.getElementById('roomStatus').textContent='Enter a room code first';return}
    var bus=ensureBus();
    makeLocalVoice(bus);
    document.getElementById('roomStatus').textContent='Joining '+code.toUpperCase()+'...';
    joinRoom(code);
  });
  document.getElementById('leaveRoomBtn').addEventListener('click',function(){disconnectRoom()});

  // Local layers
  document.getElementById('addLocalLayerBtn').addEventListener('click',function(){addLocalLayer()});
  document.querySelectorAll('[data-sleep]').forEach(function(b){
    b.addEventListener('click',function(){
      document.querySelectorAll('[data-sleep]').forEach(function(x){x.classList.remove('active')});
      // Sync clock picker
      var dur=parseInt(this.dataset.sleep);
      document.querySelectorAll('[data-slp]').forEach(function(x){x.classList.remove('active')});
      var m=document.querySelector('[data-slp="'+dur+'"]');
      if(m)m.classList.add('active');else document.querySelector('[data-slp="0"]').classList.add('active');
      sleepStartTime=Date.now();
      clearInterval(sleepGlowInterval);
      if(dur>0){updateSleepGlow();sleepGlowInterval=setInterval(updateSleepGlow,10000);}
      else{updateSleepGlow();}
      this.classList.add('active');
      startSleepTimer(parseInt(this.dataset.sleep));
    });
  });


  updateLocalLayerList();
  // Share button
  document.getElementById('shareRoomBtn').addEventListener('click',function(){
    if(!myRoomCode)return;
    var url=window.location.origin+window.location.pathname+'?room='+myRoomCode;
    if(navigator.share){
      navigator.share({title:'WeatherGen Room',text:'Join my WeatherGen room: '+myRoomCode,url:url}).catch(function(){});
    }else if(navigator.clipboard){
      navigator.clipboard.writeText(url).then(function(){document.getElementById('roomStatus').textContent='Link copied'});
    }else{
      prompt('Share this link:',url);
    }
  });

  // A link with ?room= fills in the code and waits: joining is always the visitor's own tap,
  // so nobody is connected to a stranger's room just by opening a link.
  var urlRoom=new URLSearchParams(window.location.search).get('room');
  if(urlRoom&&/^WG[A-Z0-9]{4}$/i.test(urlRoom.trim())){
    document.getElementById('roomCodeInput').value=urlRoom.trim().toUpperCase();
    document.getElementById('roomStatus').textContent='Room '+urlRoom.trim().toUpperCase()+' is filled in. Tap Join to connect.';
  }


  // Layer 2 buttons

});
window.addEventListener('resize',initV);
// Offline support (v7.2): sw.js sits beside the page in the web-app build; elsewhere this does nothing
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0)navigator.serviceWorker.register('sw.js').catch(function(){});
