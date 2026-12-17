'use strict';
const $=id=>document.getElementById(id), D=SnoreDSP;
let input=D.synthetic(), result=null, ctx=null, player=null, stream=null, micCtx=null, micSource=null, analyser=null, raf=0, micEpoch=0, micPending=false, importEpoch=0;
const params=()=>({lead:+$('lead').value,latency:+$('latency').value,mismatch:+$('mismatch').value});
function canvas(id){
 const c=$(id),r=c.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);c.width=Math.max(1,Math.round(r.width*d));c.height=Math.round(r.height*d);
 const g=c.getContext('2d');g.scale(d,d);return {g,w:r.width,h:r.height};
}
function base(g,w,h){
 g.clearRect(0,0,w,h);g.strokeStyle='#29414a';g.lineWidth=1;
 for(let k=1;k<5;k++){g.beginPath();g.moveTo(0,h*k/5);g.lineTo(w,h*k/5);g.stroke();}
}
function wave(){
 const {g,w,h}=canvas('wave');base(g,w,h);if(!result)return;
 let max=.001;for(const a of [result.before,result.after])for(const v of a)max=Math.max(max,Math.abs(v));
 for(const [a,color,center] of [[result.before,'#e9ad7e',h*.25],[result.after,'#8fe2c3',h*.75]]){
  g.strokeStyle=color;g.beginPath();
  for(let px=0;px<Math.floor(w);px++){const l=Math.floor(px/w*a.length),r=Math.min(a.length,Math.ceil((px+1)/w*a.length));let lo=0,hi=0;
   for(let j=l;j<r;j++){lo=Math.min(lo,a[j]);hi=Math.max(hi,a[j]);}g.moveTo(px,center-hi/max*h*.22);g.lineTo(px,center-lo/max*h*.22);
  }g.stroke();
 }
 g.fillStyle='#a7bcbf';g.font='11px system-ui';g.fillText('0 s',8,h-5);g.fillText((result.before.length/D.RATE).toFixed(1)+' s',w-44,h-5);
}
function labels(){for(const id of ['lead','latency','mismatch'])$(id+'V').textContent=(+$ (id).value).toFixed(2)+' ms';}
function stopAudio(){if(player){try{player.stop();}catch{}player.disconnect();player=null;}$('stopAudio').disabled=true;}
function run(){stopAudio();labels();$('simStatus').textContent='Running…';$('run').disabled=$('rerun').disabled=true;
 setTimeout(()=>{try{result=D.simulate(input,params());const db=result.db;$('reduction').textContent=db===null?'No signal':db.toFixed(1)+' dB';$('reduction').className=db!==null&&db<0?'orange':'green';
 $('before').textContent=result.b.toFixed(3);$('after').textContent=result.a.toFixed(3);$('simStatus').textContent=result.limited?'Model output limited':db<0?'Model amplified noise':'Simulation complete';$('listenBefore').disabled=$('listenAfter').disabled=false;wave();
 }catch(e){$('simStatus').textContent='Simulation failed: '+e.message;}finally{$('run').disabled=$('rerun').disabled=false;}},20);
}
for(const id of ['lead','latency','mismatch'])$(id).addEventListener('input',()=>{labels();$('simStatus').textContent='Settings changed — apply & run';});
const notes={headphones:'Connect your noise-cancelling headphones normally. If available, enable their own noise cancellation. SnoreStop only plays simulated before/after clips; it does not control headphone firmware.',headband:'Future wired hardware: near-ear error mics, flat speakers and dedicated DSP. No hardware connected.',open:'Future open firmware: calibrated multichannel audio interface and DSP. No hardware connected.',pillow:'Future pillow rig: speakers and error mics need stable ear geometry. No hardware connected.'};
$('profile').addEventListener('change',()=>{$('deviceNote').textContent=(notes[$('profile').value] || notes.headphones);});
$('deviceNote').textContent=notes.headphones;
$('run').onclick=$('rerun').onclick=run;
$('sample').onclick=()=>{importEpoch++;input=D.synthetic();$('upload').value='';$('source').textContent='Source: synthetic snore · 8 seconds · 8 kHz model';run();};
$('upload').onchange=async()=>{const f=$('upload').files[0];if(!f)return;const epoch=++importEpoch;let ac;
 try{if(f.size>50*1024*1024)throw Error('Choose a file under 50 MB');$('simStatus').textContent='Decoding locally…';ac=new (window.AudioContext||window.webkitAudioContext)();const decoded=await ac.decodeAudioData(await f.arrayBuffer());if(epoch!==importEpoch)return;
 const count=Math.min(decoded.length,decoded.sampleRate*20), ch=decoded.getChannelData(0).subarray(0,count);input=D.resample(ch,decoded.sampleRate);$('source').textContent='Source: '+f.name+' · '+(input.length/D.RATE).toFixed(1)+' seconds · first channel, max 20 s';run();
 }catch(e){if(epoch===importEpoch)$('simStatus').textContent='Could not load: '+e.message;}finally{if(ac)ac.close().catch(()=>{});}
};
async function play(which){
 if(!result)return;stopAudio();stopMic();try{
 ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();await ctx.resume();
 const a=result[which],buf=ctx.createBuffer(1,a.length,D.RATE);
 // Shared peak limit preserves before/after ratio. Only residual or original; never raw control signal.
 let peak=1;for(const x of [result.before,result.after])for(const v of x)peak=Math.max(peak,Math.abs(v));
 const data=buf.getChannelData(0);for(let i=0;i<a.length;i++)data[i]=a[i]/peak;
 const p=ctx.createBufferSource(),gain=ctx.createGain();p.buffer=buf;gain.gain.value=.08;p.connect(gain);gain.connect(ctx.destination);
 player=p;p.onended=()=>{p.disconnect();gain.disconnect();if(player===p){player=null;$('stopAudio').disabled=true;}};p.start();$('stopAudio').disabled=false;
 }catch(e){$('simStatus').textContent='Audio unavailable: '+e.message;}
}
$('listenBefore').onclick=()=>play('before');$('listenAfter').onclick=()=>play('after');$('stopAudio').onclick=stopAudio;
function emptySpectrum(){const {g,w,h}=canvas('spectrum');base(g,w,h);g.fillStyle='#a7bcbf';g.font='12px system-ui';g.textAlign='center';g.fillText('Start microphone to view spectrum',w/2,h/2);}
let peakUpdate=0;
function drawMic(now){
 if(!analyser)return;const data=new Float32Array(analyser.frequencyBinCount), time=new Float32Array(analyser.fftSize);analyser.getFloatFrequencyData(data);analyser.getFloatTimeDomainData(time);
 const {g,w,h}=canvas('spectrum');base(g,w,h);const bin=micCtx.sampleRate/analyser.fftSize,lo=50,hi=2000;
 g.fillStyle='#8fe2c3';const maxBin=Math.min(data.length-1,Math.floor(hi/bin));let strongest=-Infinity,freq=0;
 for(let i=Math.max(1,Math.ceil(lo/bin));i<=maxBin;i++){const hz=i*bin,v=data[i];if(v>strongest){strongest=v;freq=hz;}const x=Math.log(hz/lo)/Math.log(hi/lo)*w;const next=Math.log((hz+bin)/lo)/Math.log(hi/lo)*w;const ht=Math.max(0,Math.min(h-20,(v+100)/85*(h-20)));g.fillRect(x,h-17-ht,Math.max(1,next-x-1),ht);}
 g.fillStyle='#a7bcbf';g.font='10px system-ui';for(const hz of [50,100,200,500,1000,2000]){const x=Math.log(hz/lo)/Math.log(hi/lo)*w;g.fillText(hz>=1000?hz/1000+'k':hz,Math.max(2,Math.min(w-20,x)),h-4);}
 if(now-peakUpdate>200){const rms=D.rms(time);$('peak').textContent=rms<.0001?'—':Math.round(freq)+' Hz';$('level').textContent=rms>0?Math.round(20*Math.log10(rms))+' dBFS':'—';peakUpdate=now;}
 raf=requestAnimationFrame(drawMic);
}
function stopMic(){micEpoch++;micPending=false;cancelAnimationFrame(raf);if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;if(micSource)micSource.disconnect();micSource=null;analyser=null;if(micCtx)micCtx.close().catch(()=>{});micCtx=null;$('micStart').disabled=false;$('micStop').disabled=true;$('micStatus').textContent='Mic off';$('peak').textContent=$('level').textContent='—';emptySpectrum();}
$('micStop').onclick=stopMic;
$('micStart').onclick=async()=>{
 if(micPending||stream)return;stopAudio();const epoch=++micEpoch;micPending=true;$('micStart').disabled=true;$('micStop').disabled=false;$('micStatus').textContent='Requesting permission…';
 try{
 if(!navigator.mediaDevices?.getUserMedia)throw Error('Microphone needs HTTPS and a supported browser');
 const local=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
 if(epoch!==micEpoch){local.getTracks().forEach(t=>t.stop());return;}stream=local;
 micCtx=new (window.AudioContext||window.webkitAudioContext)();await micCtx.resume();if(epoch!==micEpoch)return;
 micSource=micCtx.createMediaStreamSource(stream);analyser=micCtx.createAnalyser();analyser.fftSize=8192;analyser.smoothingTimeConstant=.75;micSource.connect(analyser); // deliberately never connects to audio destination
 for(const t of stream.getTracks())t.addEventListener('ended',()=>{if(epoch===micEpoch)stopMic();});
 micPending=false;$('micStatus').textContent='Listening locally';raf=requestAnimationFrame(drawMic);
 }catch(e){if(epoch===micEpoch){stopMic();$('micStatus').textContent='Unavailable: '+e.message;}}
};
window.addEventListener('pagehide',()=>{stopMic();stopAudio();});
window.addEventListener('resize',()=>{wave();if(!analyser)emptySpectrum();});
labels();emptySpectrum();run();
