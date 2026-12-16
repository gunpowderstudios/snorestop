/* SnoreStop — deterministic laboratory model, not a physical ANC driver. MIT. */
(function(root){
  'use strict';
  const RATE=8000;
  function synthetic(seconds=8){
    const a=new Float32Array(RATE*seconds);let state=123456, lp=0;
    for(let i=0;i<a.length;i++){
      const t=i/RATE, phase=t%2.35, env=phase<1.45?Math.pow(Math.sin(Math.PI*phase/1.45),1.3):0.015;
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      lp=.86*lp+.14*(state/4294967296*2-1);
      const f=2*Math.PI*(112*t+8*Math.sin(t*2));
      a[i]=env*(.44*Math.sin(f)+.22*Math.sin(2*f)+.11*Math.sin(3*f)+.17*lp);
    }return a;
  }
  function resample(a, from, to=RATE){
    const b=new Float32Array(Math.floor(a.length*to/from));
    for(let i=0;i<b.length;i++){
      // Box averaging when downsampling to reduce aliasing.
      const start=i*from/to,end=(i+1)*from/to;
      if(from>to){let v=0,w=0;for(let j=Math.floor(start);j<Math.ceil(end);j++){const k=Math.max(0,Math.min(end,j+1)-Math.max(start,j));v+=(a[j]||0)*k;w+=k;}b[i]=v/(w||1);}
      else {const j=Math.floor(start),f=start-j;b[i]=(a[j]||0)*(1-f)+(a[j+1]||0)*f;}
    }return b;
  }
  function rms(a,start=0){let s=0;for(let i=start;i<a.length;i++)s+=a[i]*a[i];return Math.sqrt(s/Math.max(1,a.length-start));}
  function simulate(x,{lead=4,latency=1, mismatch=0, adapt=.12}={}){
    const n=x.length,L=96, D=Math.round(lead*RATE/1000), S=Math.round(latency*RATE/1000);
    const before=new Float32Array(n), after=new Float32Array(n), control=new Float32Array(n), filtered=new Float32Array(n), w=new Float64Array(L);
    const get=(a,i)=>i<0||i>=a.length?0:a[i];
    const secondary=[.72,.23,.08], estimated=[.72,.23,.08];
    // A shift in the physical secondary path represents movement or unmodelled latency.
    const shift=Math.round(mismatch*RATE/1000);
    let norm=1e-6, limited=0;
    for(let i=0;i<n;i++){
      before[i]=.82*get(x,i-D)+.13*get(x,i-D-4);
      let f=0;for(let k=0;k<estimated.length;k++)f+=estimated[k]*get(x,i-S-k);
      filtered[i]=f;
      let u=0;for(let k=0;k<L;k++)u+=w[k]*get(x,i-k);
      if(Math.abs(u)>1){u=Math.sign(u);limited++;}
      control[i]=u;
      let y=0;for(let k=0;k<secondary.length;k++)y+=secondary[k]*get(control,i-S-shift-k);
      const e=before[i]+y;after[i]=e;
      norm+=f*f-get(filtered,i-L)**2;norm=Math.max(norm,1e-6);
      const step=adapt*e/(norm+0.003);
      for(let k=0;k<L;k++)w[k]=Math.max(-2,Math.min(2,w[k]*.999998-step*get(filtered,i-k)));
    }
    const b=rms(before),a=rms(after),db=b>1e-8?20*Math.log10(b/Math.max(a,1e-10)):null;
    return {before,after,db,b,a,limited,rate:RATE};
  }
  const api={RATE,synthetic,resample,rms,simulate};
  if(typeof module!=='undefined')module.exports=api;else root.SnoreDSP=api;
})(globalThis);
