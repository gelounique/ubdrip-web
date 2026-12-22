/* UBDrip – Live-Demo: dieselbe Effekt-Engine wie im Plugin (WebAssembly aus dsp/Effects.cpp), Vocal + Beat von unique. */
(function(){
  'use strict';
  var $=function(s,r){return(r||document).querySelector(s)},$$=function(s,r){return[].slice.call((r||document).querySelectorAll(s))};
  var root=$('#demo');if(!root)return;
  var SR=44100,V='1';
  var DEF={N:486621,bpm:174,grid:1.034467,words:[[.335,.7263],[.7263,.8461],[.8461,.9937],[1.0017,1.3849],[1.3849,1.5884],[1.5884,1.7919],[1.7919,2.47],[3.131,3.2766],[3.2766,3.4402],[3.4402,3.6198],[3.6198,3.7754],[3.7754,4.0987],[4.0987,4.2384],[4.2384,4.3222],[4.3222,4.5257],[4.5257,5.23],[5.501,5.65],[5.6711,5.8307],[5.8307,6.2338],[6.2338,6.3815],[6.3815,6.5172],[6.5172,6.7327],[6.7327,6.99],[7.098,7.2675],[7.2675,8.06],[8.641,8.8279],[8.8279,9.1233],[9.1233,9.3268],[9.3268,9.7379],[9.7379,9.9334],[9.9334,10.82]]};
  var START=[[0,6],[2,7],[6,15],[3,16],[7,21],[5,24],[1,25],[4,30]];
  /* Effekte 1:1 aus dem Plugin: Farbe, ersetzt das Wort?, Auswahl, großer Regler, drei kleine */
  var FX=[
   {n:'THROW',c:'#ff4b4b',r:0,mix:80,pills:['1/4','1/8','1/8D','1/16'],p:1,k:[['FEEDBACK',0,95,55,'%'],['TONE',0,100,60,'%'],['WIDTH',0,100,75,'%'],['SPACE',0,100,20,'%']]},
   {n:'REVERSE',c:'#ff6fb0',r:0,mix:90,pills:['1/4','1/2','1 BAR','2 BARS'],p:1,k:[['SPACE',0,100,55,'%'],['TONE',0,100,55,'%'],['WIDTH',0,100,60,'%'],['INTO',0,100,40,'%']],cv:[0,61]},
   {n:'RISER',c:'#e255ff',r:0,mix:90,pills:['1/2 BAR','1 BAR','2 BARS','4 BARS'],p:1,k:[['SIZE',0,100,70,'%'],['PITCH',0,12,0,'st'],['FILTER',0,100,45,'%'],['INTO',0,100,40,'%']],cv:[0,34]},
   {n:'STUTTER',c:'#ffd23f',r:0,mix:100,pills:['1/4','1/8','1/16','1/32','BUILD'],p:2,k:[['REPEATS',0,5,3,['1x','2x','3x','4x','6x','8x']],['GATE',20,100,80,'%'],['PAN',0,100,20,'%'],['PITCH',0,12,0,'st']],cv:[45,0]},
   {n:'TAPE',c:'#ff8a3d',r:1,mix:100,pills:['STOP','START','HALF'],p:0,k:[['LENGTH',10,100,100,'%'],['CURVE',0,100,50,'%'],['WOBBLE',0,100,15,'%'],['LOFI',0,100,20,'%']]},
   {n:'DEMON',c:'#a04bff',r:1,mix:100,pills:['-5','-7','-12','-19'],p:2,k:[['GRIT',0,100,35,'%'],['TONE',0,100,45,'%'],['BLEND',0,100,20,'%'],['WIDTH',0,100,40,'%']]},
   {n:'DOUBLER',c:'#2ee6c5',r:0,mix:70,pills:['TIGHT','WIDE','CHOIR'],p:1,k:[['WIDTH',0,100,80,'%'],['DETUNE',0,40,12,'ct'],['DELAY',5,45,18,'ms'],['TONE',0,100,55,'%']]},
   {n:'PHONE',c:'#b6ff3b',r:1,mix:100,pills:['PHONE','RADIO','MEGA'],p:0,k:[['TONE',0,100,50,'%'],['DRIVE',0,100,35,'%'],['NOISE',0,100,15,'%'],['CRUSH',0,100,10,'%']]}];
  var MODS=[['PHONE',['TONE',0,100,50,'%'],['DRIVE',0,100,40,'%']],['TREMOLO',['RATE',0,4,2,['1/4','1/8','1/16','1/32','1/8T']],['DEPTH',0,100,80,'%']],['AUTOPAN',['RATE',0,3,1,['1/2','1/4','1/8','1/16']],['WIDTH',0,100,80,'%']],['CHORUS',['DEPTH',0,100,50,'%'],['MIX',0,100,50,'%']],['FILTER',['SWEEP',-100,100,-60,'sw'],['RESO',0,100,30,'%']],['SPACE',['SIZE',0,100,50,'%'],['MIX',0,100,35,'%']]];
  var P=FX.map(function(f){return{on:1,mix:f.mix,pill:f.p,k:f.k.map(function(k){return k[3]}),cv:f.cv?f.cv.slice():[0,0],m:MODS.map(function(m){return{on:0,a:m[1][3],b:m[2][3]}})}});

  var S={N:DEF.N,bpm:DEF.bpm,grid:DEF.grid,words:null,own:false},regs=[],hist=[],nid=1,brush=3,sel=0,tab=0;
  var dry=null,beat=null,peaks=[],mix=null,clips=[],cache={},eng=null,ready=false,loading=null;
  var ctx=null,out=null,an=null,voices={},t0=0,off=0,playing=false,wetOn=true,beatOn=true,stopT=0,previewTo=0;
  var say=function(t){$('#dStat').textContent=t};
  function hexA(h,a){var n=parseInt(h.slice(1),16);return'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+','+a+')'}
  function fmt(k,v){if(Array.isArray(k[4]))return k[4][Math.round(v)];if(k[4]==='st')return(v>.05?'+':'')+v.toFixed(1)+' st';if(k[4]==='sw'){v=Math.round(v);return!v?'OFF':v<0?'LP '+-v+' %':'HP '+v+' %'}if(k[4]==='sh'){v=Math.round(v);return!v?'LINEAR':v<0?'EARLY '+-v:'LATE '+v}return Math.round(v)+(k[4]==='%'?' %':' '+k[4])}
  function vcurve(x,s,sh){s/=100;return s+(1-s)*Math.pow(x,Math.pow(4,sh/100))}

  /* ---------- Laden: Engine + Vocal + Beat (erst wenn die Demo in die Nähe kommt) ---------- */
  function decode(buf){var o=new(window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,1,SR);return new Promise(function(r,j){var p=o.decodeAudioData(buf,r,j);if(p&&p.catch)p.catch(j)})}
  function cut(b,N){ /* MP3-Vorlauf ausgleichen, damit Wörter und Beat samplegenau sitzen */
    var x=b.length-N,s=x>500?Math.min(1105,x):0,L=new Float32Array(N),R=new Float32Array(N),l=b.getChannelData(0),r=b.numberOfChannels>1?b.getChannelData(1):l;
    L.set(l.subarray(s,s+N));R.set(r.subarray(s,s+N));return[L,R]}
  function get(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()})}
  function load(){
    if(loading)return loading;say('Lädt …');
    loading=Promise.all([window.UBDripEngine({locateFile:function(f){return'js/'+f+'?v='+V}}),get('assets/audio/vocal.mp3?v='+V).then(decode),get('assets/audio/beat.mp3?v='+V).then(decode)]).then(function(a){
      eng=a[0];useDefault(cut(a[1],DEF.N),cut(a[2],DEF.N));ready=true;root.classList.add('is-ready');say('Bereit');
    }).catch(function(){loading=null;say('Laden hat nicht geklappt – Seite neu laden')});
    return loading}
  var defDry,defBeat;
  function useDefault(d,b){if(d){defDry=d;defBeat=b}S={N:DEF.N,bpm:DEF.bpm,grid:DEF.grid,words:DEF.words.map(function(w){return[Math.round(w[0]*SR),Math.round(w[1]*SR)]}),own:false};dry=defDry;beat=defBeat;setSource();preset()}
  function setSource(){peaks=pk(dry);cache={};hist=[];$('#dBpm').value=S.bpm;$('#dBpm').readOnly=!S.own;root.classList.toggle('is-own',S.own);$('#dOwnT').textContent=S.own?'Zurück zur Vocal von unique':'Eigene Vocal laden'}
  function pk(d){var n=Math.ceil(S.N/256),o=new Float32Array(n),i,m;for(i=0;i<S.N;i++){m=Math.abs(d[0][i]);if(Math.abs(d[1][i])>m)m=Math.abs(d[1][i]);if(m>o[i>>8])o[i>>8]=m}return o}

  /* ---------- Rendern wie im Plugin: erst ersetzende Effekte, dann die, die obendrauf kommen ---------- */
  function feed(d){var n=S.N+SR*2,p=eng._src_alloc(n,SR,S.bpm)>>2,q=eng._src_right()>>2,H=eng.HEAPF32;H.set(d[0],p);H.set(d[1],q);H.set(d[0].subarray(0,Math.min(S.N,SR*2)),p+S.N);H.set(d[1].subarray(0,Math.min(S.N,SR*2)),q+S.N)}
  function parr(fx){var q=P[fx],a=[q.mix/100,q.pill].concat(q.k,q.cv);q.m.forEach(function(m){a.push(m.on,m.a,m.b)});return a}
  var pptr=0;
  function clip(r){var a=parr(r.fx);if(!pptr)pptr=eng._malloc(256);eng.HEAPF32.set(a,pptr>>2);var n=eng._render(r.fx,r.s,r.e,pptr);if(!n)return null;
    var H=eng.HEAPF32,l=eng._outL()>>2,q=eng._outR()>>2,c={id:r.id,fx:r.fx,s:r.s,e:r.e,st:eng._outStart(),n:n,L:H.slice(l,l+n),R:H.slice(q,q+n),mask:eng._outMask(),fade:eng._outFade()};
    c.pk=new Float32Array(Math.ceil(n/256));for(var i=0;i<n;i++){var m=Math.max(Math.abs(c.L[i]),Math.abs(c.R[i]));if(m>c.pk[i>>8])c.pk[i>>8]=m}return c}
  function add(o,c){var N=S.N,k=((c.st%N)+N)%N;for(var i=0;i<c.n;i++){o[0][k]+=c.L[i];o[1][k]+=c.R[i];if(++k>=N)k=0}}
  function build(list){
    var o=[dry[0].slice(),dry[1].slice()],cl=[],rep='',fed='',base=null;
    list.forEach(function(r){if(!FX[r.fx].r||!P[r.fx].on)return;var key=[r.fx,r.s,r.e,parr(r.fx)].join(),c=cache[key];if(!c){if(fed!=='d'){feed(dry);fed='d'}c=cache[key]=clip(r)}if(!c)return;c.id=r.id;cl.push(c);rep+=key+'#';
      for(var i=r.s;i<r.e;i++){var g=1-c.mask*Math.min(1,Math.min(i-r.s,r.e-1-i)/Math.max(1,c.fade));o[0][i]*=g;o[1][i]*=g}add(o,c)});
    base=rep?[o[0].slice(),o[1].slice()]:dry;fed=fed==='d'&&!rep?'c':'';
    list.forEach(function(r){if(FX[r.fx].r||!P[r.fx].on)return;var key=[r.fx,r.s,r.e,parr(r.fx),rep].join(),c=cache[key];if(!c){if(fed!=='c'){feed(base);fed='c'}c=cache[key]=clip(r)}if(!c)return;c.id=r.id;cl.push(c);add(o,c)});
    if(Object.keys(cache).length>160)cache={};
    return{mix:o,clips:cl}}
  var bt=0;
  function refresh(now){clearTimeout(bt);var f=function(){if(!eng)return;var b=build(regs);mix=b.mix;clips=b.clips;if(playing)swap()};if(now)f();else bt=setTimeout(f,40);cards()}

  /* ---------- Wiedergabe: trocken, Drip und Beat laufen synchron, Änderungen werden weich übergeblendet ---------- */
  function ac(){if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)({sampleRate:SR,latencyHint:'interactive'});out=ctx.createGain();out.gain.value=.8;var l=ctx.createDynamicsCompressor();l.threshold.value=-2;l.knee.value=0;l.ratio.value=20;l.attack.value=.002;l.release.value=.08;an=ctx.createAnalyser();an.fftSize=1024;out.connect(l);l.connect(ctx.destination)}if(ctx.state!=='running')ctx.resume()}
  function voice(d,vol,at,o,loop){var b=ctx.createBuffer(2,d[0].length,SR);b.copyToChannel(d[0],0);b.copyToChannel(d[1],1);var s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.loop=loop!==false;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+.012);s.connect(g);g.connect(out);s.start(at,o);return{s:s,g:g}}
  function kill(v,t){if(!v)return;t=t||ctx.currentTime;v.g.gain.cancelScheduledValues(t);v.g.gain.setValueAtTime(v.g.gain.value,t);v.g.gain.linearRampToValueAtTime(0,t+.02);try{v.s.stop(t+.05)}catch(e){}}
  function dur(){return S.N/SR}
  function pos(){if(!playing)return off;var p=(ctx.currentTime-t0+off)%dur();return p<0?p+dur():p}
  function play(from,to){ac();halt(true);if(!mix)refresh(true);var d=dur(),at=ctx.currentTime+.03;off=((from%d)+d)%d;t0=at;playing=true;previewTo=to?at+(to-from):0;
    voices.w=voice(mix,wetOn?1:0,at,off);voices.d=voice(dry,wetOn?0:1,at,off);voices.w.g.connect(an);if(beat&&!S.own)voices.b=voice(beat,beatOn&&!to?.62:0,at,off);
    root.classList.add('is-playing');$('#dPlayT').textContent='Stopp';$('#dPlay').setAttribute('aria-pressed','true')}
  function halt(quiet){if(!playing)return;off=pos();playing=false;['w','d','b'].forEach(function(k){kill(voices[k]);voices[k]=null});if(!quiet){root.classList.remove('is-playing');$('#dPlayT').textContent='Abspielen';$('#dPlay').setAttribute('aria-pressed','false');window.UBDripLevel=0}}
  function swap(){var at=ctx.currentTime+.03,o=(at-t0+off)%dur();var v=voice(mix,wetOn?1:0,at,o);v.g.connect(an);kill(voices.w,at);voices.w=v}
  function vol(v,x){if(v){var t=ctx.currentTime;v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(x,t,.012)}}
  function audition(r){ /* frisch gemaltes Wort kurz vorspielen */
    if(playing&&!previewTo)return;var c=clips.filter(function(c){return c.id===r.id})[0];if(!c)return;
    var pre=Math.min(1.6*SR,Math.max(.22*SR,r.s-c.st+.12*SR)),post=Math.min(1.6*SR,Math.max(.35*SR,c.st+c.n-r.e));play((r.s-pre)/SR,(r.e+post)/SR)}

  /* ---------- Malen ---------- */
  function push(){hist.push(JSON.stringify(regs));if(hist.length>40)hist.shift()}
  function undo(){if(!hist.length)return;regs=JSON.parse(hist.pop());sel=0;refresh()}
  function paint(fx,s,e){s=Math.max(0,Math.round(s));e=Math.min(S.N,Math.round(e));if(e-s<900)return null;
    regs=regs.filter(function(r){var hit=r.s<e&&r.e>s;return!(hit&&(r.fx===fx||(FX[fx].r&&FX[r.fx].r)))});
    var r={id:nid++,fx:fx,s:s,e:e};regs.push(r);sel=r.id;return r}
  function preset(){regs=[];if(S.words)START.forEach(function(a){var w=S.words[a[1]];paint(a[0],w[0],w[1])});sel=0;refresh(true)}
  function dice(){push();regs=[];var w=S.words||own();if(!w.length)return;var bag=[0,1,2,3,4,5,6,7].sort(function(){return Math.random()-.5}),pool=w.filter(function(x){return x[1]-x[0]>.13*SR});for(var i=0;i<6&&pool.length;i++){var x=pool.splice(Math.random()*pool.length|0,1)[0];paint(bag[i],x[0],x[1])}sel=0;refresh();if(!playing||previewTo)play(0)}
  function wordAt(t){var w=S.words,i,b=null,bd=.12*SR;if(w){for(i=0;i<w.length;i++){if(t>=w[i][0]&&t<w[i][1])return w[i];var d=t<w[i][0]?w[i][0]-t:t-w[i][1];if(d<bd){bd=d;b=w[i]}}return b}return detect(t)}
  function detect(t){ /* Worterkennung wie im Plugin */
    var k=t>>8,n=peaks.length,m=0,i,W=1.5*SR/256|0;for(i=Math.max(0,k-W);i<Math.min(n,k+W);i++)if(peaks[i]>m)m=peaks[i];if(m<.003)return null;var th=Math.max(.006,m*.12),c=-1;
    for(i=0;i<.15*SR/256&&c<0;i++){if(peaks[k+i]>th)c=k+i;else if(peaks[k-i]>th)c=k-i}if(c<0)return null;var gap=.06*SR/256,mx=3*SR/256,a=c,la=c,b=c,lb=c;
    while(a>c-mx&&a>0){a--;if(peaks[a]>th)la=a;else if(la-a>gap)break}while(b<c+mx&&b<n){b++;if(peaks[b]>th)lb=b;else if(b-lb>gap)break}
    var o=la*256;for(i=Math.max(0,o-512);i<o+512;i++)if(Math.abs(dry[0][i])>th*.35){o=i;break}var s=Math.max(0,o-.004*SR),e=Math.min(S.N,(lb+1)*256+.03*SR);return e-s>.03*SR?[s|0,e|0]:null}
  function own(){var o=[],t=0,w;while(t<S.N){w=detect(t);if(w&&w[1]>t){if(!o.length||w[0]>=o[o.length-1][1]-900)o.push(w);t=w[1]+600}else t+=.1*SR}return o}
  function snap(t){var g=60/S.bpm/2*SR,o=S.grid*SR;return Math.max(0,Math.min(S.N,Math.round((t-o)/g)*g+o))}

  var tl=$('#dTl'),wrap=$('#dScroll'),g2=tl.getContext('2d'),TW=0,TH=0,DPR=1,hover=null,drag=null,RUL=26,TAB=16;
  function fit(){var w=tl.clientWidth,h=tl.clientHeight;DPR=Math.min(2,devicePixelRatio||1);if(w!==TW||h!==TH||tl.width!==Math.round(w*DPR)){TW=w;TH=h;tl.width=Math.round(w*DPR);tl.height=Math.round(h*DPR)}}
  function xt(t){return t/S.N*TW}function tx(x){return x/TW*S.N}
  function lay(){ /* gestapelte Reiter bei Überlappung */
    var a=regs.slice().sort(function(a,b){return a.s-b.s||a.id-b.id}),rows=[];a.forEach(function(r){var i=0;while(rows[i]!==undefined&&rows[i]>r.s)i++;rows[i]=r.e;r.row=i});return a}
  function hit(x,y){var a=lay().reverse(),i,r;for(i=0;i<a.length;i++){r=a[i];var ty=RUL+r.row*(TAB+3);if(y>=ty-2&&y<=ty+TAB+4&&x>=xt(r.s)-5&&x<=Math.max(xt(r.e),xt(r.s)+16)+5)return{r:r,k:'tab'}}
    r=regs.filter(function(r){return r.id===sel})[0];if(r&&y>RUL){if(Math.abs(x-xt(r.s))<6)return{r:r,k:'l'};if(Math.abs(x-xt(r.e))<6)return{r:r,k:'r'}}return null}
  function at(e){var b=tl.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]}
  tl.addEventListener('pointermove',function(e){if(!ready)return;var q=at(e);
    if(drag){var d=tx(q[0])-drag.t;if(Math.abs(q[0]-drag.x)>5)drag.m=1;if(!drag.m)return;
      if(drag.k==='new'){var a=snap(Math.min(drag.t,tx(q[0]))),b=snap(Math.max(drag.t,tx(q[0])));drag.range=[a,Math.max(b,a+60/S.bpm/2*SR)]}
      else{var r=drag.r,L=drag.e-drag.s;if(drag.k==='tab'){r.s=Math.max(0,Math.min(S.N-L,drag.s+d));var w=S.words&&S.words.filter(function(w){return Math.abs(w[0]-r.s)<.05*SR})[0];if(w)r.s=w[0];r.s=Math.round(r.s);r.e=r.s+L}else if(drag.k==='l')r.s=Math.round(Math.max(0,Math.min(r.e-2000,drag.s+d)));else r.e=Math.round(Math.min(S.N,Math.max(r.s+2000,drag.e+d)));refresh()}
      return}
    var h=hit(q[0],q[1]);hover=h?null:q[1]>RUL?wordAt(tx(q[0])|0):null;tl.style.cursor=h?(h.k==='tab'?'grab':'ew-resize'):hover?'pointer':'crosshair'});
  tl.addEventListener('pointerleave',function(){hover=null});
  tl.addEventListener('pointerdown',function(e){if(!ready){load();return}if(e.button)return;var q=at(e),h=hit(q[0],q[1]);
    if(q[1]<=RUL-2){var was=playing&&!previewTo;off=tx(q[0])/SR;if(was)play(off);return}
    drag={x:q[0],t:tx(q[0]),k:h?h.k:'new',r:h&&h.r,s:h&&h.r.s,e:h&&h.r.e,snap:JSON.stringify(regs),touch:e.pointerType==='touch'};
    if(h){sel=h.r.id;setBrush(h.r.fx)}
    if(!drag.touch||h&&h.k!=='tab'){try{tl.setPointerCapture(e.pointerId)}catch(x){}}});
  tl.addEventListener('pointercancel',function(){drag=null});
  tl.addEventListener('pointerup',function(e){if(!drag)return;var d=drag;drag=null;
    if(d.k!=='new'){if(d.m){hist.push(d.snap);var r=d.r;regs=regs.filter(function(q){return q===r||!(q.s<r.e&&q.e>r.s&&(q.fx===r.fx||(FX[q.fx].r&&FX[r.fx].r)))});refresh(true);audition(r)}else audition(d.r);return}
    var z=d.m&&d.range&&!d.touch?d.range:wordAt(d.t|0);if(!z){say('Kein Wort hier – klick auf die Wellenform');return}
    push();var same=!d.m&&regs.filter(function(r){return r.fx===brush&&r.s<z[1]-400&&r.e>z[0]+400})[0];
    if(same){regs=regs.filter(function(r){return r!==same});sel=0;refresh(true);return}
    var n=paint(brush,z[0],z[1]);refresh(true);if(n)audition(n);root.classList.add('is-touched')});
  function del(e){var q=at(e),h=hit(q[0],q[1]),r=h&&h.r;if(!r){var t=tx(q[0]);r=regs.filter(function(r){return t>=r.s&&t<r.e}).pop()}if(r){push();regs=regs.filter(function(x){return x!==r});sel=0;refresh(true)}}
  tl.addEventListener('contextmenu',function(e){e.preventDefault();if(ready)del(e)});
  root.addEventListener('keydown',function(e){if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
    if(e.code==='Space'&&e.target.tagName!=='BUTTON'&&!e.target.closest('[role=slider]')){e.preventDefault();toggle()}
    if((e.key==='Delete'||e.key==='Backspace')&&sel){push();regs=regs.filter(function(r){return r.id!==sel});sel=0;refresh(true);e.preventDefault()}
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo()}});

  /* ---------- Zeichnen ---------- */
  var parts=[],lvl=0,wavePre=null,scope=$('#dScope'),sg=scope.getContext('2d'),tb=new Float32Array(1024);
  function bar(pk,i0,i1){var m=0;for(var i=i0;i<i1;i++){var v=pk[i];if(v>m)m=v}return m}
  function shape(v,h){return Math.min(h,Math.pow(Math.min(1,v*1.15),.72)*h)}
  function draw(ms){
    fit();if(!TW)return;var g=g2,W=TW,H=TH,mid=RUL+(H-RUL)/2+4,hh=(H-RUL)/2-14,i,x;g.setTransform(DPR,0,0,DPR,0,0);g.clearRect(0,0,W,H);
    var beatS=60/S.bpm*SR,b0=S.grid*SR-Math.ceil(S.grid*SR/beatS)*beatS,n=-Math.ceil(S.grid*SR/beatS);
    g.font='600 11px "Instrument Sans",sans-serif';g.textBaseline='middle';
    for(var t=b0;t<S.N;t+=beatS,n++){x=xt(t);if(x<0)continue;var bar4=((n%4)+4)%4===0;g.fillStyle=bar4?'rgba(127,178,255,.16)':'rgba(127,178,255,.055)';g.fillRect(x,RUL,1,H-RUL);if(bar4){g.fillStyle='rgba(244,244,246,.5)';g.fillText(String(n/4+1),x+5,RUL/2)}}
    g.fillStyle='rgba(127,178,255,.12)';g.fillRect(0,RUL-1,W,1);
    if(!dry){g.fillStyle='rgba(127,178,255,.5)';for(x=0;x<W;x+=4){var q=(.25+.2*Math.sin(x*.05+ms*.002)+.15*Math.sin(x*.013-ms*.001))*hh*.6;g.fillRect(x,mid-q,2,q*2)}return}
    var L=lay();
    L.forEach(function(r){var c=FX[r.fx].c,a=xt(r.s),b=xt(r.e),on=P[r.fx].on;g.fillStyle=hexA(c,on?(r.id===sel?.22:.13):.05);g.fillRect(a,RUL,b-a,H-RUL)});
    if(hover&&!drag){g.fillStyle=hexA(FX[brush].c,.2);g.fillRect(xt(hover[0]),RUL,xt(hover[1])-xt(hover[0]),H-RUL)}
    if(drag&&drag.k==='new'&&drag.range&&!drag.touch){g.fillStyle=hexA(FX[brush].c,.28);g.fillRect(xt(drag.range[0]),RUL,xt(drag.range[1])-xt(drag.range[0]),H-RUL)}
    var gr=g.createLinearGradient(0,mid-hh,0,mid+hh);gr.addColorStop(0,'#2a3fff');gr.addColorStop(.32,'#3b6cff');gr.addColorStop(.5,'#cfeaff');gr.addColorStop(.68,'#3b6cff');gr.addColorStop(1,'#2a3fff');
    var k=S.N/256/W,step=3;g.fillStyle=gr;
    var cov=L.filter(function(r){return FX[r.fx].r&&P[r.fx].on&&wetOn});
    for(x=0;x<W;x+=step){var v=shape(bar(peaks,x*k|0,Math.max((x*k|0)+1,(x+step)*k|0)),hh),tt=tx(x+1),dim=false;for(i=0;i<cov.length;i++)if(tt>=cov[i].s&&tt<cov[i].e)dim=true;g.globalAlpha=dim?.16:wetOn?.92:1;v=Math.max(.7,v);g.fillRect(x,mid-v,2,v*2)}
    g.globalAlpha=1;
    if(wetOn)clips.forEach(function(c){var col=FX[c.fx].c,z=c.id===sel;g.fillStyle=hexA(col,z?.95:.78);var N=S.N,off0=c.st;for(var w=-1;w<=1;w++){var s=off0+w*N,x0=Math.max(0,xt(s)),x1=Math.min(W,xt(s+c.n));if(x1<=x0)continue;x0=Math.ceil(x0/step)*step;for(x=x0;x<x1;x+=step){var j=(tx(x)-s)/256|0,v=bar(c.pk,j,Math.max(j+1,(tx(x+step)-s)/256|0));if(v<.004)continue;v=shape(v,hh);g.fillRect(x,mid-v,2,v*2)}}});
    var p=pos()*SR,act=null,av=-1;
    L.forEach(function(r){var f=FX[r.fx],c=f.c,a=xt(r.s),b=xt(r.e),w=Math.max(b-a,14),y=RUL+r.row*(TAB+3),z=r.id===sel;
      g.fillStyle=hexA(c,z?.9:.5);g.fillRect(a,RUL,z?2:1,H-RUL);g.fillRect(b-(z?2:1),RUL,z?2:1,H-RUL);
      var cl=clips.filter(function(q){return q.id===r.id})[0],on=playing&&wetOn&&cl&&((p>=cl.st&&p<cl.st+cl.n)||(p-S.N>=cl.st)||(p+S.N<cl.st+cl.n));if(on){var cj=p-cl.st;if(cj<0)cj+=S.N;else if(cj>=cl.n)cj-=S.N;var cv=cl.pk[cj>>8]||0;if(!act||cv>av){act=r;av=cv}}
      g.fillStyle=P[r.fx].on?c:hexA(c,.35);g.beginPath();var rr=5;g.moveTo(a,y);g.lineTo(a+w,y);g.lineTo(a+w,y+TAB-rr);g.quadraticCurveTo(a+w,y+TAB,a+w-rr,y+TAB);g.lineTo(a+rr,y+TAB);g.quadraticCurveTo(a,y+TAB,a,y+TAB-rr);g.closePath();
      var dx=a+Math.min(w*.62,w-5),u=on?((ms/900+r.id*.37)%1):.5,dl=7+(on?9*Math.min(1,u*1.6):4)*(u>.62&&on?1-(u-.62)/.38:1);g.rect(dx-1.3,y+TAB-1,2.6,dl);g.moveTo(dx+2.8,y+TAB+dl);g.arc(dx,y+TAB+dl,2.8,0,7);g.fill();
      if(on&&u>.62){var fy=(u-.62)*150;g.globalAlpha=Math.max(0,1-fy/52);g.beginPath();g.arc(dx,y+TAB+18+fy,2.4,0,7);g.fill();g.globalAlpha=1}
      if(w>g.measureText(f.n).width*.86+12){g.fillStyle='rgba(5,5,6,.85)';g.font='700 9.5px "Instrument Sans",sans-serif';g.fillText(f.n,a+6,y+TAB/2+.5)}
      if(z){g.fillStyle='#fff';g.beginPath();[a,b].forEach(function(q){g.rect(q-2.5,mid-12,5,24)});g.fill()}});
    if(playing||off){x=xt(p);var pc=act&&wetOn?FX[act.fx].c:'#cfeaff';if(playing){var tr=g.createLinearGradient(x-46,0,x,0);tr.addColorStop(0,hexA(act?pc:'#3b6cff',0));tr.addColorStop(1,hexA(act?pc:'#3b6cff',.28));g.fillStyle=tr;g.fillRect(x-46,RUL,46,H-RUL)}g.fillStyle='#fff';g.fillRect(x-.75,RUL-4,1.5,H-RUL+4);g.beginPath();g.moveTo(x-5,RUL-9);g.lineTo(x+5,RUL-9);g.lineTo(x,RUL-1);g.fill();
      if(playing&&act&&parts.length<46&&lvl>.03&&Math.random()<.5)parts.push([x-Math.random()*8,mid+(Math.random()-.5)*hh*1.5*Math.min(1,lvl*3),.3+Math.random(),1.2+Math.random()*2.2,1,pc])}
    parts=parts.filter(function(q){q[2]+=.16;q[1]+=q[2];q[4]-=.02;if(q[4]<=0||q[1]>H)return false;g.globalAlpha=q[4];g.fillStyle=q[5];g.beginPath();g.moveTo(q[0],q[1]-q[3]*2.4);g.quadraticCurveTo(q[0]+q[3]*1.1,q[1]-q[3]*.4,q[0]+q[3],q[1]);g.arc(q[0],q[1],q[3],0,Math.PI);g.quadraticCurveTo(q[0]-q[3]*1.1,q[1]-q[3]*.4,q[0],q[1]-q[3]*2.4);g.fill();return true});g.globalAlpha=1;
    /* Output-Display */
    var sw=scope.clientWidth,sh=scope.clientHeight;if(sw){if(scope.width!==Math.round(sw*DPR)){scope.width=Math.round(sw*DPR);scope.height=Math.round(sh*DPR)}sg.setTransform(DPR,0,0,DPR,0,0);sg.clearRect(0,0,sw,sh);var col=act&&wetOn?FX[act.fx].c:'#7fb2ff';sg.fillStyle=col;lvl*=.9;if(playing&&an){an.getFloatTimeDomainData(tb);var m=0;for(x=0;x<sw;x+=3){var a0=x/sw*1000|0,v2=0;for(i=0;i<10;i++){var q2=Math.abs(tb[a0+i]||0);if(q2>v2)v2=q2}if(v2>m)m=v2;var hq=Math.max(.7,Math.min(1,v2*1.2)*sh/2);sg.fillRect(x,sh/2-hq,2,hq*2)}lvl=Math.max(lvl,m)}else{sg.globalAlpha=.45;for(x=0;x<sw;x+=3)sg.fillRect(x,sh/2-.7,2,1.4);sg.globalAlpha=1}
      window.UBDripLevel=playing?lvl:0;var nm=act&&wetOn?FX[act.fx].n:'DRY',el=$('#dNow');if(el.textContent!==nm){el.textContent=nm;el.style.color=nm==='DRY'?'':col}}
    $$('.fxc').forEach(function(c,i){c.classList.toggle('live',!!act&&playing&&wetOn&&act.fx===i)});
    if(playing&&previewTo&&ctx.currentTime>=previewTo){var bk=off;halt();off=0}
    if(playing&&!drag&&wrap.scrollWidth>wrap.clientWidth+4&&!previewTo){var px=xt(p),v3=wrap.scrollLeft;if(px<v3||px>v3+wrap.clientWidth-30)wrap.scrollLeft=px-20}
  }

  /* ---------- Effekt-Karten + Regler ---------- */
  var grid=$('#dFx'),ed=$('#dEd');
  FX.forEach(function(f,i){var b=document.createElement('button');b.type='button';b.className='fxc notranslate';b.style.setProperty('--c',f.c);b.innerHTML='<i></i><b>'+f.n+'</b><em></em>';b.addEventListener('click',function(){setBrush(i)});grid.appendChild(b)});
  function cards(){$$('.fxc').forEach(function(b,i){var n=regs.filter(function(r){return r.fx===i}).length,m=P[i].m.filter(function(m){return m.on}).length;b.classList.toggle('on',i===brush);b.setAttribute('aria-pressed',i===brush);b.classList.toggle('off',!P[i].on);$('em',b).textContent=(n?n+'×':'–')+(m?' · +'+m+' FX':'')})}
  function setBrush(i){if(i!==brush){brush=i;if(tab===1&&!FX[i].cv)tab=0;editor()}var s=regs.filter(function(r){return r.id===sel})[0];if(s&&s.fx!==i)sel=0;cards();root.style.setProperty('--c',FX[i].c);$('#dBrush').textContent=FX[i].n}
  function knob(def,val,big,cb){ /* Drehregler: ziehen, Pfeiltasten, Doppelklick = zurück */
    var el=document.createElement('div'),st=Array.isArray(def[4])?1:def[4]==='st'?.5:1;el.className='kn'+(big?' big':'');el.tabIndex=0;el.setAttribute('role','slider');el.setAttribute('aria-label',def[0]);el.setAttribute('aria-valuemin',def[1]);el.setAttribute('aria-valuemax',def[2]);
    el.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="t" cx="50" cy="50" r="43" pathLength="360"/><circle class="v" cx="50" cy="50" r="43" pathLength="360"/><circle class="c" cx="50" cy="50" r="31"/><g><path d="M50 27V37"/></g></svg><b></b><span class="notranslate">'+def[0]+'</span>';
    function show(){var u=(val-def[1])/(def[2]-def[1]);$('.v',el).style.strokeDasharray=(u*270).toFixed(1)+' 360';$('g',el).style.transform='rotate('+(-135+u*270)+'deg)';$('b',el).textContent=fmt(def,val);el.setAttribute('aria-valuenow',val);el.setAttribute('aria-valuetext',fmt(def,val))}
    function set(v){v=Math.max(def[1],Math.min(def[2],Math.round(v/st)*st));if(v!==val){val=v;show();cb(v)}}
    var y0,x0,v0,acc;el.addEventListener('pointerdown',function(e){el.setPointerCapture(e.pointerId);y0=e.clientY;x0=e.clientX;v0=val;acc=1;el.focus({preventScroll:true});e.preventDefault()});
    el.addEventListener('pointermove',function(e){if(acc)set(v0+((y0-e.clientY)+(e.clientX-x0)*.6)/150*(def[2]-def[1]))});['pointerup','pointercancel'].forEach(function(n){el.addEventListener(n,function(){acc=0})});
    el.addEventListener('dblclick',function(){set(def[3])});el.addEventListener('keydown',function(e){var d={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1,PageUp:10,PageDown:-10}[e.key];if(d){e.preventDefault();set(val+d*st*(Array.isArray(def[4])?Math.sign(d)/d:1))}});
    show();return el}
  function editor(){var f=FX[brush],p=P[brush],T=['SOUND','CURVE','FX'];ed.style.setProperty('--c',f.c);ed.innerHTML='<div class="ed-h notranslate"><b>'+f.n+'</b><button type="button" class="sw" role="switch" aria-label="'+f.n+'" aria-checked="'+!!p.on+'"><i></i></button></div><p class="ed-p">'+HINT[brush]+'</p><div class="ed-t notranslate" role="tablist"></div><div class="ed-b"></div>';
    $('.sw',ed).addEventListener('click',function(){p.on=p.on?0:1;this.setAttribute('aria-checked',!!p.on);refresh()});
    T.forEach(function(n,i){if(i===1&&!f.cv)return;var b=document.createElement('button');b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',i===tab);b.textContent=n;b.addEventListener('click',function(){tab=i;editor()});$('.ed-t',ed).appendChild(b)});
    var B=$('.ed-b',ed);
    if(tab===0){var s=document.createElement('div');s.className='pills2 notranslate';f.pills.forEach(function(n,i){var b=document.createElement('button');b.type='button';b.textContent=n;b.className=i===p.pill?'on':'';b.setAttribute('aria-pressed',i===p.pill);b.addEventListener('click',function(){p.pill=i;$$('button',s).forEach(function(q,j){q.className=j===i?'on':'';q.setAttribute('aria-pressed',j===i)});refresh()});s.appendChild(b)});B.appendChild(s);
      var r=document.createElement('div');r.className='kns';f.k.forEach(function(k,i){r.appendChild(knob(k,p.k[i],!i,function(v){p.k[i]=v;refresh()}))});r.appendChild(knob(['MIX',0,100,f.mix,'%'],p.mix,0,function(v){p.mix=v;refresh()}));B.appendChild(r)}
    else if(tab===1){var c=document.createElement('canvas');c.className='cvv';B.appendChild(c);var r2=document.createElement('div');r2.className='kns two';var dc=function(){var w=c.clientWidth,h=c.clientHeight,d=DPR||1;if(!w)return;c.width=w*d;c.height=h*d;var g=c.getContext('2d');g.scale(d,d);var n=brush===3?[1,2,3,4,6,8][p.k[0]]:40,q=w/n;for(var i=0;i<n;i++){var v=vcurve(n>1?i/(n-1):1,p.cv[0],p.cv[1]),y=v*(h-14);var gg=g.createLinearGradient(0,h-y,0,h);gg.addColorStop(0,f.c);gg.addColorStop(1,hexA(f.c,.18));g.fillStyle=gg;g.fillRect(i*q+(n<10?3:.5),h-y,q-(n<10?6:1),y)}};
      r2.appendChild(knob(['START',0,100,f.cv[0],'%'],p.cv[0],0,function(v){p.cv[0]=v;dc();refresh()}));r2.appendChild(knob(['SHAPE',-100,100,f.cv[1],'sh'],p.cv[1],0,function(v){p.cv[1]=v;dc();refresh()}));B.appendChild(r2);requestAnimationFrame(dc)}
    else{var m=document.createElement('div');m.className='mods notranslate';MODS.forEach(function(M,i){var q=p.m[i],d=document.createElement('div');d.className='md'+(q.on?' on':'');var b=document.createElement('button');b.type='button';b.textContent=M[0];b.setAttribute('aria-pressed',!!q.on);b.addEventListener('click',function(){q.on=q.on?0:1;d.className='md'+(q.on?' on':'');b.setAttribute('aria-pressed',!!q.on);refresh()});d.appendChild(b);d.appendChild(knob(M[1],q.a,0,function(v){q.a=v;refresh()}));d.appendChild(knob(M[2],q.b,0,function(v){q.b=v;refresh()}));m.appendChild(d)});B.appendChild(m)}
  }
  var HINT=['Echo-Wurf fürs Zeilenende.','Rückwärts-Hall, der ins Wort zieht.','Riser aus deiner eigenen Stimme.','Stottert ins Wort rein: w-w-Wort.','Tape-Stop, Tape-Start oder Halftime.','Tiefe Dämonenstimme auf dem Wort.','Doppelt das Wort, das Original bleibt.','Telefon, Radio oder Megafon.'];

  /* ---------- Bedienung ---------- */
  function toggle(){if(!ready){ac();load().then(function(){if(ready)play(0)});return}if(playing&&!previewTo)halt();else play(previewTo?0:off)}
  $('#dPlay').addEventListener('click',toggle);
  $$('#dAB button').forEach(function(b){b.addEventListener('click',function(){wetOn=b.dataset.ab==='1';$$('#dAB button').forEach(function(q){var o=q===b;q.classList.toggle('on',o);q.setAttribute('aria-pressed',o)});if(playing){vol(voices.w,wetOn?1:0);vol(voices.d,wetOn?0:1)}})});
  $('#dBeat').addEventListener('click',function(){beatOn=!beatOn;this.setAttribute('aria-pressed',beatOn);if(playing&&!previewTo)vol(voices.b,beatOn?.62:0)});
  $('#dUndo').addEventListener('click',undo);$('#dClear').addEventListener('click',function(){if(regs.length){push();regs=[];sel=0;refresh(true)}});
  $('#dDice').addEventListener('click',function(){if(ready)dice();else{ac();load().then(function(){if(ready)dice()})}});
  $('#dReset').addEventListener('click',function(){if(!ready)return;push();if(S.words)preset();else dice()});
  function ownFile(f){if(!f)return;load().then(function(){say('Lese Datei …');return f.arrayBuffer()}).then(decode).then(function(b){halt();var n=Math.min(b.length,SR*30),br=240/S.bpm*SR;S={N:n,bpm:+$('#dBpm').value||140,grid:0,words:null,own:true};dry=cut({length:n,numberOfChannels:b.numberOfChannels,getChannelData:function(i){return b.getChannelData(i)}},n);beat=null;off=0;regs=[];sel=0;setSource();refresh(true);wrap.scrollLeft=0;say('Deine Vocal ist drin – sie bleibt nur in deinem Browser')}).catch(function(){say('Diese Datei konnte der Browser nicht lesen')})}
  var file=$('#dFile');$('#dOwn').addEventListener('click',function(){if(S.own){halt();off=0;useDefault();say('Bereit')}else file.click()});file.addEventListener('change',function(){ownFile(file.files[0]);file.value=''});
  ['dragover','drop'].forEach(function(n){root.querySelector('.dd').addEventListener(n,function(e){if(!e.dataTransfer||[].indexOf.call(e.dataTransfer.types,'Files')<0)return;e.preventDefault();if(n==='drop')ownFile(e.dataTransfer.files[0])})});
  $('#dBpm').addEventListener('change',function(){if(!S.own)return;S.bpm=Math.max(50,Math.min(240,+this.value||140));this.value=S.bpm;cache={};refresh(true)});
  /* "Anhören" in der Effekt-Übersicht: ein Wort, ein Effekt */
  $$('[data-hear]').forEach(function(b){b.addEventListener('click',function(){var i=+b.dataset.hear;ac();load().then(function(){if(!ready)return;if(S.own)useDefault();var w=S.words[START.filter(function(a){return a[0]===i})[0][1]],r={id:-1,fx:i,s:w[0],e:w[1]},o=P[i].on;P[i].on=1;var q=build([r]);P[i].on=o;var keep=[mix,clips,wetOn];halt();mix=q.mix;clips=q.clips;wetOn=true;audition(r);mix=keep[0];clips=keep[1];wetOn=keep[2];
      $$('[data-hear]').forEach(function(x){x.classList.toggle('on',x===b)});clearTimeout(stopT);stopT=setTimeout(function(){b.classList.remove('on')},Math.max(300,(previewTo-ctx.currentTime)*1000))})})});

  editor();setBrush(3);cards();
  var vis=false,io=new IntersectionObserver(function(e){vis=e[0].isIntersecting;if(vis&&!loading)load()},{rootMargin:'500px'});io.observe(root);
  (function loop(ms){requestAnimationFrame(loop);if(vis||(playing&&previewTo))draw(ms)})(0);
  document.addEventListener('visibilitychange',function(){if(document.hidden&&playing)halt()});
  window.UBDripDemo={state:function(){return{ready:ready,playing:playing,regs:regs.length,clips:clips.length,pos:pos(),level:lvl,mix:mix}},_build:build};
})();
