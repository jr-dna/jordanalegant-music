// Cut from WeatherGen v7.2 by build.py; change build.py, not this file.
var isHost=false,remoteVoices={},peerConns={},sleepSilenced=false,vizPulse=0,vizRipples=[];
function flashDot(){} function updatePD(){} function updateUI(){} function vizLightning(){} function broadcastToAll(){} function vizBellPulse(){vizPulse=1}
var ORIG_BELL=null;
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
const ZIPS=['89032','44101','02115','11101','45701','39320','02908','48103','96706','19934','90210','10001','60614','30301','98101','33101','78201','85001','97201','80202','96815','99501','05401','87501','29401','37203'];
const MN={sunny:'Sunny',night:'Night',partlycloudy:'Partly Cloudy',cloudy:'Cloudy',rain:'Rain',lightstorm:'Storm',heavystorm:'Heavy Storm',snow:'Snow',fog:'Fog'};
const MK={sunny:'C major',night:'C minor',partlycloudy:'C major',cloudy:'C minor',rain:'C minor',lightstorm:'C minor',heavystorm:'C minor',snow:'D Lydian',fog:'D Dorian'};
const MB={sunny:'badge-sunny',night:'badge-night',partlycloudy:'badge-partlycloudy',cloudy:'badge-cloudy',rain:'badge-rain',lightstorm:'badge-storm',heavystorm:'badge-storm',snow:'badge-snow',fog:'badge-fog'};
let actx=null,S={playing:false,drifting:false,shaped:false,weather:{temperature:72,humidity:50,windspeed:8,pressure:30,direction:180,conditionCode:32,conditionText:'sunny',utcOffset:null},mode:'sunny',forceMode:'auto',vol:{bell:.65,pad:.55,bass:.45,tex:.4,perc:.3,fx:.35,master:.7},chordIdx:0,melPhrase:[],melPP:[],melPI:0,timeOfDay:'day',bpm:40};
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
class AudioBus{
  constructor(){
    actx=new(window.AudioContext||window.webkitAudioContext)();unlockAudio(actx);var c=this.c=actx;
    // Shared buses
    this.dry=c.createGain();this.dry.gain.value=0.55;
    this.revSend=c.createGain();this.revSend.gain.value=0.55;
    this.delaySend=c.createGain();this.delaySend.gain.value=0.3;
    // Reverb
    var rlen=c.sampleRate*5;var rbuf=c.createBuffer(2,rlen,c.sampleRate);
    for(var ch=0;ch<2;ch++){var d=rbuf.getChannelData(ch);for(var i=0;i<rlen;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/rlen,2.5)}
    this.rev=c.createConvolver();this.rev.buffer=rbuf;this.rw=c.createGain();this.rw.gain.value=0.55;
    this.revSend.connect(this.rev);this.rev.connect(this.rw);
    // Delay
    var del=c.createDelay(2);del.delayTime.value=0.5;var dfb=c.createGain();dfb.gain.value=0.25;
    var dfl=c.createBiquadFilter();dfl.type='lowpass';dfl.frequency.value=2000;
    del.connect(dfl);dfl.connect(dfb);dfb.connect(del);del.connect(this.dry);this.delaySend.connect(del);
    // Master
    this.mg=c.createGain();this.mg.gain.value=0.7;this.dry.connect(this.mg);this.rw.connect(this.mg);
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
    this.tapeNoise.connect(this.tapeNoiseG);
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
  setTape(mode){var T=TAPE[mode]||TAPE.off;var t=this.c.currentTime+0.3;
    this.tapeWowG.gain.linearRampToValueAtTime(T.wow*0.0001,t);
    this.tapeFlutG.gain.linearRampToValueAtTime(T.flutter*0.00001,t);
    this.tapeNoiseG.gain.linearRampToValueAtTime(T.noise,t);
    this.tapeLPF.frequency.linearRampToValueAtTime(T.lp,t)}
  engageSnow(){if(this.snowActive)return;this.snowActive=true;var t=this.c.currentTime;this.snowLP.frequency.linearRampToValueAtTime(1950,t+2);this.revSend.gain.linearRampToValueAtTime(0.75,t+1);this.delaySend.gain.linearRampToValueAtTime(0.45,t+1);this.delNode.delayTime.linearRampToValueAtTime(0.35,t+0.5);this.delFb.gain.linearRampToValueAtTime(0.35,t+0.5);
    if(!this._snowWind){var c=this.c;var wBuf=c.createBuffer(1,c.sampleRate*4,c.sampleRate);var wd=wBuf.getChannelData(0);var last=0;for(var i=0;i<wd.length;i++){var w=last+(Math.random()*2-1)*0.02;if(w>1)w=1;if(w<-1)w=-1;wd[i]=w;last=w;}this._snowWindSrc=c.createBufferSource();this._snowWindSrc.buffer=wBuf;this._snowWindSrc.loop=true;this._snowWindFilt=c.createBiquadFilter();this._snowWindFilt.type='bandpass';this._snowWindFilt.frequency.value=350;this._snowWindFilt.Q.value=0.5;this._snowWindG=c.createGain();this._snowWindG.gain.value=0;this._snowWindSrc.connect(this._snowWindFilt);this._snowWindFilt.connect(this._snowWindG);this._snowWindG.connect(this.dry);this._snowWindSrc.start();this._snowWind=true;}
    this._snowWindG.gain.linearRampToValueAtTime(0.04,t+3);}
  disengageSnow(){if(!this.snowActive)return;this.snowActive=false;var t=this.c.currentTime;this.snowLP.frequency.linearRampToValueAtTime(20000,t+2);this.revSend.gain.linearRampToValueAtTime(0.55,t+1);this.delaySend.gain.linearRampToValueAtTime(0.3,t+1);this.delNode.delayTime.linearRampToValueAtTime(0.5,t+0.5);this.delFb.gain.linearRampToValueAtTime(0.25,t+0.5);if(this._snowWindG)this._snowWindG.gain.linearRampToValueAtTime(0,t+2);}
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
        src.connect(bp);bp.connect(g);g.connect(pan);pan.connect(self.dry);
        src.start();lfo.start();panLfo.start();
        self._fogFuzz.push({src:src,gain:g,baseG:L.g});
      });
      var NUM_P=10;var CENTER=250;var SIGMA=1.2;
      this._rissetGain=c.createGain();this._rissetGain.gain.value=0;this._rissetGain.connect(this.dry);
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
  disengageFog(){if(!this.fogActive)return;this.fogActive=false;var t=this.c.currentTime;
    this.snowLP.frequency.linearRampToValueAtTime(20000,t+2);this.snowLP.Q.linearRampToValueAtTime(0.7,t+1);
    this.revSend.gain.linearRampToValueAtTime(0.55,t+1);
    if(this._fogFuzz)this._fogFuzz.forEach(function(f){f.gain.gain.linearRampToValueAtTime(0,t+2);});
    if(this._rissetGain)this._rissetGain.gain.linearRampToValueAtTime(0,t+2);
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
    this.vinylCrackleG.gain.setValueAtTime(1,this.c.currentTime);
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
    var c=this.c;var vol=this.local?1:0.55;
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
      if(m==='snow'&&!this.bus.snowActive)this.bus.engageSnow();else if(m!=='snow'&&this.bus.snowActive)this.bus.disengageSnow();
      if(m==='fog'&&!this.bus.fogActive)this.bus.engageFog();else if(m!=='fog'&&this.bus.fogActive)this.bus.disengageFog();
      // Cancel canvas holds if mode changed away from them mid-hold
      if(m!=='cloudy')try{stopCloudRoll()}catch(e){}
      if(m!=='fog')try{stopFogStutter()}catch(e){}
    }
    if(modeChanged&&this.ng){if(this.local)ngRetimbreAll(this);this.ng.reset(m);this.ng.applyChord(true)}
  }
  start(){if(this.c.state==='suspended')this.c.resume();unlockAudio(this.c);this.playing=true;
    if(sleepSilenced){sleepSilenced=false;var sm=this.bus.mg.gain,sn=this.c.currentTime;sm.cancelScheduledValues(sn);sm.setValueAtTime(0,sn);sm.linearRampToValueAtTime(S.vol.master,sn+0.3)}
    var vol=this.local?1:0.55;var t=this.c.currentTime+0.1;
    this.bg.gain.linearRampToValueAtTime(0.65*vol,t);this.pg.gain.linearRampToValueAtTime(0.55*vol,t);
    this.bsg.gain.linearRampToValueAtTime(0.45*vol,t);this.tg.gain.linearRampToValueAtTime(0.4*vol,t);
    this.rg.gain.linearRampToValueAtTime(0.3*vol,t);this.fg.gain.linearRampToValueAtTime(0.35*vol,t);
    this.um();
    if(this.ng){this.ng.stop();this.ng=null}
    if(NG.on){this.ng=new NGVoice(this);this.ng.start()}else{this.xb();this.xp();this.xbs();this.xt();this.xc()}
    this.xr();this.xf();this.xg();this.xsn();if(this.local)updateUI()}
  restartEngine(){var self=this;['_bt','_pt','_bst','_tt','_ct'].forEach(function(k){clearTimeout(self[k])});if(this.ng){this.ng.stop();this.ng=null}
    if(NG.on){fadeHandles([].concat(this._padHs||[],this._padPrev||[],this._bassHs||[],this._bassPrev||[]),2.5);this._padHs=this._padPrev=this._bassHs=this._bassPrev=null}
    if(NG.on){this.ng=new NGVoice(this);this.ng.start()}else{this.xb();this.xp();this.xbs();this.xt();this.xc()}}
  stop(){this.playing=false;['_bt','_pt','_bst','_tt','_rt','_ft','_ct','_gt','_snt'].forEach(function(k){clearTimeout(this[k])}.bind(this));if(this.ng){this.ng.stop();this.ng=null}
    var t=this.c.currentTime+0.5;
    [this.bg,this.pg,this.bsg,this.tg,this.rg,this.fg].forEach(function(g){g.gain.linearRampToValueAtTime(0,t)});
    if(this.local)updateUI()}
  dispose(){var self=this;[this.bg,this.pg,this.bsg,this.tg,this.rg,this.fg].forEach(function(g){try{g.disconnect()}catch(e){}});}
  fadeOut(dur){var self=this;var t=this.c.currentTime+dur;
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
  sv(){var t=this.c.currentTime+0.2;this.bg.gain.linearRampToValueAtTime(S.vol.bell*(this.local?1:0.55),t);
    this.pg.gain.linearRampToValueAtTime(S.vol.pad*(this.local?1:0.55),t);
    this.bsg.gain.linearRampToValueAtTime(S.vol.bass*(this.local?1:0.55),t);
    this.tg.gain.linearRampToValueAtTime(S.vol.tex*(this.local?1:0.55),t);
    this.rg.gain.linearRampToValueAtTime(S.vol.perc*(this.local?1:0.55),t);
    this.fg.gain.linearRampToValueAtTime(S.vol.fx*(this.local?1:0.55),t);
    this.bus.mg.gain.linearRampToValueAtTime(S.vol.master,t)}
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
NGVoice.prototype.fireBell=function(at,midi,vel,dur,tag,link){var v=this.v,c=this.c,self=this;var delay=Math.max(0,at-c.currentTime)+FALL;if(!self.running)return;var flake=onFall(midi,vel,c.currentTime+delay,tag);
  var go=function(){if(!self.running){flake.dead=true;return}playBell(c,midi,vel,dur,v.pd.next()/100,v.bg);if(NG.shadow)NG.shadow.cast(midi,c.currentTime,dur,tag==='resp'?shadowFX():shadowT());
    var e=scoreEv('bell',midi,dur,tag,link,scoreColorFor(v));onNote('bell',midi,vel,dur);if(v.local){flashDot('actBell');updatePD(v.melPP,v.melPI);S.melPP=v.melPP;S.melPI=v.melPI}self.trackRun(e)};
  setTimeout(go,delay*1000)};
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
    notes.forEach(function(m,i){sched(at+i*space,function(){playTexture(c,m,NG.D.gain*0.7*tbm(),2.5+Math.random()*1.5,v.pd.next()/100,v.tg);scoreEv('texture',m,2.5,'resp',run[i],col);onNote('answer',m,0.35,2.5);if(v.local)flashDot('actTexture')})});done()}
  else if(who==='self'){var at2=c.currentTime+(NG.D.delay+1.5)*bl;var kind=Math.random()<0.5?'retro':'invert';var src=run.map(function(r){return r.midi});
    var n2=kind==='retro'?src.slice().reverse():[src[0],snapToScale(src[0]-iv[0]-v.tr,sc)+v.tr,snapToScale(src[0]-iv[0]-iv[1]-v.tr,sc)+v.tr];
    n2.forEach(function(m,i){sched(at2+i*space*1.15,function(){self.fireBell(c.currentTime,m,NG.D.gain*0.55*tbm(),1.4+Math.random(),'resp',run[kind==='retro'?2-i:i])})});done(1.5*bl)}
  else{if(!v.curChord){this.answering=false;return}var b=v.curChord.b+v.tr;var at3=c.currentTime+NG.D.delay*bl;var mv=Math.random()<0.5?b+7:b-5;
    sched(at3,function(){self.keepBass(playBass(c,mv,0.32*tbm(),bl*1.6,v.bsg));scoreEv('bass',mv,bl*1.6,'resp',run[0],col);onNote('bass',mv,0.34,bl*1.6)});sched(at3+bl*1.4,function(){self.keepBass(playBass(c,b,0.36*tbm(),bl*3,v.bsg));scoreEv('bass',b,bl*3,'',null,col);onNote('bass',b,0.38,bl*3);if(v.local)flashDot('actBass')});done(bl*2)}};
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
  if(b===0&&v.local&&Math.random()<0.35+P*0.45&&v.curChord){var bn=v.curChord.b+v.tr,bd=bl*NG.F.bar*1.6;setTimeout(function(){if(!self.running)return;self.keepBass(playBass(self.c,bn,(0.35+Math.random()*0.15)*tbm(),bd,v.bsg));scoreEv('bass',bn,bd,'',null,col);onNote('bass',bn,0.4,bd);if(v.local)flashDot('actBass')},Math.max(0,t+hum(bl)*0.3-this.c.currentTime)*1000)}
  if(b===0&&this.motif&&this.c.currentTime-this.lastMotif>NG.C.every*(0.8+Math.random()*0.4)){this.recallMotif(t,bl);return}
  var w0=[1.0,0.45,0.75,0.5,0.6,0.4,0.55][b]||0.5;var w=0.65+(w0-0.65)*(0.3+P*0.7);var base=0.42*S.density*(0.85+wn*0.45)*(28/NG.pulse.bpm)*dm;
  var act=0.4+0.6*(v.bo.next()/127);// slow activity tide: scales, never silences
  for(var s=0;s<sub;s++){var ws=s===0?w:w*0.5;if(Math.random()<base*ws*act){var midi=this.pickBell();this.fireBell(t+s*bl/sub+hum(bl),midi,v.bv.next()/127,(0.8+Math.random()*2.2)*v.ndm)}}
  if(b%2===1&&Math.random()<0.45*S.density*dm&&v.curChord){var note=v.curChord.notes[Math.floor(Math.random()*v.curChord.notes.length)]+v.tr+(Math.random()<0.3?12:0),d2=3+Math.random()*4;setTimeout(function(){if(!self.running)return;playTexture(self.c,note,(0.3+Math.random()*0.3)*tbm(),d2,v.pd.next()/100,v.tg);scoreEv('texture',note,d2,'',null,col);if(v.local)flashDot('actTexture')},Math.max(0,t+bl*0.5+hum(bl)-this.c.currentTime)*1000)}};
NGVoice.prototype.advanceChord=function(){var v=this.v,prog=CHORDS[v.gm()]||CHORDS.sunny;v.chordIdx=(v.chordIdx+1)%prog.length;v.curChord=prog[v.chordIdx];if(v.local)S.chordIdx=v.chordIdx};
NGVoice.prototype.applyChord=function(first){var v=this.v;if(!v.curChord){var prog=CHORDS[v.gm()]||CHORDS.sunny;v.curChord=prog[v.chordIdx%prog.length]}var ch=v.curChord;var col=scoreColorFor(v);
  var notes=this.pad.moveTo(ch,NG.A.glide,NG.A.maxStep,v.tr);notes.forEach(function(m){if(m!=null)scoreEv('pad',m,NG.A.glide,'',null,col)});
  if(v.local){flashDot('actPad');S.chordName=ch.n;onChord(ch)}};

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
function getLocalVoice(){return voices[0]||null}
function ensureBus(){
  if(!audioBus)audioBus=new AudioBus();
  // Unlock AudioContext on iOS by playing a silent buffer
  if(audioBus.c.state==='suspended'){
    audioBus.c.resume();
    var b=audioBus.c.createBuffer(1,1,22050);
    var s=audioBus.c.createBufferSource();
    s.buffer=b;s.connect(audioBus.c.destination);s.start(0);
  }
  return audioBus;
}



function drawV(){var r=vc.getBoundingClientRect(),w=r.width,h=r.height;if(scoreView){drawScore(w,h);drawRipples();requestAnimationFrame(drawV);return}paintSky(vx,w,h);
  var m=S.forceMode==='auto'?S.mode:S.forceMode;
  var cols={sunny:['200,160,80','200,120,88'],night:['136,104,200','88,88,168'],partlycloudy:['107,159,216','88,184,136'],cloudy:['90,88,112','107,159,216'],rain:['88,168,184','107,159,216'],lightstorm:['200,120,88','136,104,200'],heavystorm:['200,120,88','200,160,80'],snow:['232,240,250','150,182,222'],fog:['196,204,206','140,156,164']};
  var cc=cols[m]||cols.sunny;var c1=cc[0],c2=cc[1];var wf=1+(S.weather.windspeed/50);var dr=(S.weather.direction||0)*Math.PI/180;var t=Date.now()*.0005;
  vizPulse*=0.96;
  var targetCount=12+Math.round(Math.min(1,(S.weather.windspeed||10)/70)*18);
  while(vp.length<targetCount)vp.push({x:Math.random()*w,y:Math.random()*h,vx:(Math.random()-.5)*.08,vy:(Math.random()-.5)*.05,r:12+Math.random()*30,a:.02+Math.random()*.03,ph:Math.random()*Math.PI*2});
  while(vp.length>targetCount+5)vp.pop();
  vp.forEach(function(p){p.ph+=.001;if(S.playing){p.vx+=Math.cos(dr)*.001*wf;p.vy+=Math.sin(dr)*.0008*wf;p.vx+=Math.sin(t+p.ph)*.0005;p.vy+=Math.cos(t*.7+p.ph)*.0003}
    p.vx*=.992;p.vy*=.992;p.x+=p.vx;p.y+=p.vy;if(p.x<-40)p.x=w+40;if(p.x>w+40)p.x=-40;if(p.y<-40)p.y=h+40;if(p.y>h+40)p.y=-40;
    var br=.5+.5*Math.sin(t*.4+p.ph);var pulseBr=1+vizPulse*2;var col=p.ph%.2<.1?c1:c2;
    var grd=vx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r+br*8+vizPulse*12);
    grd.addColorStop(0,'rgba('+col+','+(Math.min(.5,p.a*(S.playing?11:6)*br*pulseBr))+')');grd.addColorStop(1,'rgba('+col+',0)');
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

S.density=2.6;S.timeOfDay='day';
