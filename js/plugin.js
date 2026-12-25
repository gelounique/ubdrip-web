/* UBDrip – Live-Demo: das echte Plugin (derselbe Quellcode wie die VST3, zu WebAssembly kompiliert) in einem Canvas.
   Diese Datei ist nur die "DAW" drumherum: Bild, Maus, Touch, Tastatur, Ton. Quelle: Repo ubdrip, Ordner web/ */
(function(){
  'use strict';
  var $=function(s){return document.querySelector(s)},$$=function(s){return[].slice.call(document.querySelectorAll(s))};
  var root=$('#demo'),cv=$('#plg');if(!root||!cv)return;
  var SR=44100,W=1180,H=800,V=cv.dataset.v||'1',N=486621,BPM=174,BEAT=60/BPM*SR,OFF=Math.round(BEAT);
  /* Wortgrenzen der Beispiel-Vocal in Sekunden */
  var WORDS=[[.335,.7263],[.7263,.8461],[.8461,.9937],[1.0017,1.3849],[1.3849,1.5884],[1.5884,1.7919],[1.7919,2.47],[3.131,3.2766],[3.2766,3.4402],[3.4402,3.6198],[3.6198,3.7754],[3.7754,4.0987],[4.0987,4.2384],[4.2384,4.3222],[4.3222,4.5257],[4.5257,5.23],[5.501,5.65],[5.6711,5.8307],[5.8307,6.2338],[6.2338,6.3815],[6.3815,6.5172],[6.5172,6.7327],[6.7327,6.99],[7.098,7.2675],[7.2675,8.06],[8.641,8.8279],[8.8279,9.1233],[9.1233,9.3268],[9.3268,9.7379],[9.7379,9.9334],[9.9334,10.82]].map(function(w){return[Math.round(w[0]*SR),Math.round(w[1]*SR)]});
  var START=[[0,6],[2,7],[6,15],[3,16],[7,21],[5,24],[1,25],[4,30]];
  var P=null,ready=false,loading=null,dry=null,beat=null,own=false,wet=true,beatOn=true;
  var say=function(t){$('#dStat').textContent=t};

  /* ---------- Laden ---------- */
  function decode(b){var o=new(window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,1,SR);return new Promise(function(r,j){var p=o.decodeAudioData(b,r,j);if(p&&p.catch)p.catch(j)})}
  function cut(b,n){var x=b.length-n,s=x>500?Math.min(1105,x):0,L=new Float32Array(n),R=new Float32Array(n),l=b.getChannelData(0),r=b.numberOfChannels>1?b.getChannelData(1):l;L.set(l.subarray(s,s+n));R.set(r.subarray(s,s+n));return[L,R]}
  function get(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()})}
  function put(fn,d){[0,1].forEach(function(c){var p=P[fn](c,d[c].length)>>2;P.HEAPF32.set(d[c],p)})}
  function script(){return window.UBDripPlugin?Promise.resolve():new Promise(function(r,j){var s=document.createElement('script');s.src='js/ubdrip.js?v='+V;s.onload=r;s.onerror=j;document.head.appendChild(s)})}
  function load(){
    if(loading)return loading;say('Plugin lädt …');
    loading=Promise.all([script().then(function(){return window.UBDripPlugin({locateFile:function(f){return'js/'+f+'?v='+V},onExport:save,onLoadFile:function(){$('#dFile').click()}})}),get('assets/audio/vocal.mp3?v=1').then(decode),get('assets/audio/beat.mp3?v=1').then(decode)]).then(function(a){
      P=a[0];dry=cut(a[1],N);beat=cut(a[2],N);P._web_init(SR);example();fit(true);ready=true;frame(true);root.classList.add('is-ready');say('');
    }).catch(function(e){loading=null;if(window.console)console.error(e);say('Laden hat nicht geklappt. Lade die Seite bitte neu.')});
    return loading}
  function example(){own=false;put('_web_load_buffer',dry);P._web_load(OFF,BPM);put('_web_beat_buffer',beat);P._web_beat(OFF,beatOn?.62:0);
    P._web_words_clear();WORDS.forEach(function(w){P._web_word_mark(w[0]+OFF,w[1]+OFF)});
    START.forEach(function(a){var w=WORDS[a[1]];P._web_add(a[0],w[0]+OFF,w[1]+OFF)});
    P._web_loop(1,OFF,OFF+N);P._web_view(0,OFF+N+BEAT*.5);P._web_select_fx(3);P._web_select_region(-1);root.classList.remove('is-own');$('#dOwnT').textContent='Eigene Vocal laden'}
  function ownFile(f){if(!f)return;load().then(function(){return f.arrayBuffer()}).then(decode).then(function(b){stop();own=true;var n=Math.min(b.length,SR*30);
      put('_web_load_buffer',cut({length:n,numberOfChannels:b.numberOfChannels,getChannelData:function(i){return b.getChannelData(i)}},n));P._web_load(0,140);P._web_beat(0,0);P._web_words_clear();P._web_loop(0,0,0);P._web_view(0,Math.max(n,SR*4));toast('Loaded: '+f.name);
      root.classList.add('is-own');$('#dOwnT').textContent='Zurück zur Vocal von unique';say('Deine Vocal bleibt in deinem Browser, nichts wird hochgeladen.')}).catch(function(e){if(window.console)console.error(e);say('Diese Datei konnte der Browser nicht lesen.')})}
  function toast(t){P.ccall('web_toast',null,['string'],[t])}
  function save(path){var d=P.FS.readFile(path),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([d],{type:'audio/wav'}));a.download=path.split('/').pop();document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},9e3);try{P.FS.unlink(path)}catch(e){}}

  /* ---------- Ton: das Plugin rechnet ein Stück voraus, der Rest ist sauber aneinandergehängte Blöcke ---------- */
  var ctx=null,out=null,run=null,q=[],nextT=0,expect=-1,active=false,AHEAD=.2,BL=1024;
  function ac(){if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)({sampleRate:SR,latencyHint:'interactive'});out=ctx.createGain();out.gain.value=.8;var l=ctx.createDynamicsCompressor();l.threshold.value=-2;l.knee.value=0;l.ratio.value=20;l.attack.value=.002;l.release.value=.08;out.connect(l);l.connect(ctx.destination)}if(ctx.state!=='running')ctx.resume()}
  function heard(){if(!q.length)return P._web_pos();var t=ctx.currentTime,i,e=q[0];for(i=0;i<q.length;i++)if(q[i].t<=t)e=q[i];while(q.length>2&&q[1].t<=t-.5)q.shift();window.UBDripLevel=e.l;return e.p+Math.max(0,Math.min(BL,(t-e.t)*SR))}
  function flush(){if(run){var g=run.g.gain,t=ctx.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(0,t+.012);run.s.forEach(function(s){try{s.stop(t+.02)}catch(e){}})}run=null;q=[]}
  function begin(){flush();var g=ctx.createGain();nextT=ctx.currentTime+.03;g.gain.setValueAtTime(0,nextT);g.gain.linearRampToValueAtTime(1,nextT+.01);g.connect(out);run={g:g,s:[]};active=true}
  function redo(){if(!active||!ctx)return;var p=heard();P._web_rewind(p);begin();expect=P._web_pos()}
  function pump(){
    if(!P||!ready)return;
    if(!P._web_playing()){if(active){var end=ctx.currentTime>=nextT;if(!active.done){P._web_rewind(heard());flush();active=false}else if(end){flush();active=false}}
      if(!active){window.UBDripLevel=0;P._web_process(512)}return}
    if(!ctx||ctx.state!=='running')return;
    if(!active||active.done){begin();expect=P._web_pos()}
    else if(P._web_pos()!==expect){begin();expect=P._web_pos()}
    if(nextT<ctx.currentTime)nextT=ctx.currentTime+.02;
    while(nextT<ctx.currentTime+AHEAD&&P._web_playing()){
      var p=P._web_pos();P._web_process(BL);var b=ctx.createBuffer(2,BL,SR),k,s;for(k=0;k<2;k++){var o=P._web_out(k)>>2;b.copyToChannel(P.HEAPF32.subarray(o,o+BL),k)}
      s=ctx.createBufferSource();s.buffer=b;s.connect(run.g);s.start(nextT);run.s.push(s);if(run.s.length>40)run.s.splice(0,10);
      q.push({t:nextT,p:p,l:P._web_level()});nextT+=BL/SR;expect=P._web_pos()}
    if(!P._web_playing())active={done:true}}
  function stop(){if(P){P._web_stop();pump()}}
  setInterval(pump,40);

  /* ---------- Bild ---------- */
  var g=cv.getContext('2d',{alpha:false,desynchronized:true}),scale=0,vis=false,lastR=0,cap=1.7,cost=0,cn=0;
  function fit(force){if(!P)return;var w=cv.clientWidth;if(!w)return;var s=w/W*Math.min(2,window.devicePixelRatio||1);s=Math.min(s,cap);if(!force&&Math.abs(s-scale)<.004)return;scale=s;P._web_scale(s);cv.width=P._web_width();cv.height=P._web_height()}
  function frame(force){if(!P)return;
    if(active&&ctx)P._web_display(heard());
    P._web_tick();var now=performance.now();if((force||now-lastR>70)&&P._web_render()){lastR=performance.now();redo();P._web_tick()}
    fit();var t0=performance.now();if(P._web_paint()){var w=cv.width,h=cv.height,p=P._web_pixels();g.putImageData(new ImageData(new Uint8ClampedArray(P.HEAPU8.buffer,p,w*h*4),w,h),0,0,P._web_px(),P._web_py(),P._web_pw(),P._web_ph());
      /* langsames Gerät: lieber etwas weniger Auflösung als Ruckeln */
      cost+=(performance.now()-t0-cost)*.08;if(++cn>45&&cost>24&&cap>1){cap=Math.max(1,Math.min(cap,scale)*.8);cn=0;cost=0}}
    var c=CUR[P._web_cursor()]||'default';if(cv.style.cursor!==c)cv.style.cursor=c}
  var CUR={2:'default',4:'text',5:'crosshair',6:'copy',7:'pointer',8:'grab',9:'ew-resize',10:'ns-resize',11:'move',12:'ns-resize',13:'ns-resize',14:'ew-resize',15:'ew-resize'};
  (function loop(){requestAnimationFrame(loop);if(vis&&ready)frame()})();

  /* ---------- Maus, Touch, Tastatur ---------- */
  function mods(e){return(e.shiftKey?1:0)|(e.ctrlKey||e.metaKey?2:0)|(e.altKey?4:0)}
  function at(e){var b=cv.getBoundingClientRect();return[(e.clientX-b.left)/b.width*W,(e.clientY-b.top)/b.height*H]}
  function send(p,m){P._web_mouse(p[0],p[1],m,Date.now())}
  var down=0;
  cv.addEventListener('pointerdown',function(e){if(e.pointerType==='touch')return;if(!ready){ac();load();return}ac();cv.focus({preventScroll:true});down=e.button===2?32:e.button===1?64:16;try{cv.setPointerCapture(e.pointerId)}catch(x){}var p=at(e);send(p,mods(e));send(p,mods(e)|down);e.preventDefault()});
  cv.addEventListener('pointermove',function(e){if(!ready||e.pointerType==='touch')return;send(at(e),mods(e)|down)});
  function up(e){if(!ready||e.pointerType==='touch'||!down)return;down=0;send(at(e),mods(e))}
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('pointerleave',function(e){if(ready&&!down&&e.pointerType!=='touch')send([-50,-50],0)});
  cv.addEventListener('contextmenu',function(e){e.preventDefault()});
  cv.addEventListener('wheel',function(e){ /* nur mit Strg/Alt zoomt das Plugin, sonst scrollt die Seite */
    if(!ready||!(e.ctrlKey||e.altKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)))return;var p=at(e);if(p[1]<98||p[1]>478)return;e.preventDefault();P._web_wheel(p[0],p[1],-e.deltaX/256,-e.deltaY/256,Date.now())},{passive:false});
  var td=null;
  cv.addEventListener('touchstart',function(e){if(e.touches.length>1){td=null;return}if(!ready){ac();load();return}ac();var p=at(e.touches[0]);td={p:p,d:P._web_draggable(p[0],p[1])};if(td.d){e.preventDefault();send(p,0);send(p,16)}},{passive:false});
  cv.addEventListener('touchmove',function(e){if(td&&td.d){e.preventDefault();td.p=at(e.touches[0]);send(td.p,16)}},{passive:false});
  cv.addEventListener('touchend',function(e){if(!td)return;e.preventDefault();if(!td.d){send(td.p,0);send(td.p,16)}send(td.p,0);send([-50,-50],0);td=null},{passive:false});
  cv.addEventListener('touchcancel',function(){if(td&&td.d)send(td.p,0);td=null});
  cv.addEventListener('focus',function(){if(ready)P._web_focus(1)});cv.addEventListener('blur',function(){if(ready)P._web_focus(0)});
  var KEY={Escape:27,Enter:13,Backspace:8,Delete:65582,Insert:65581,ArrowUp:65574,ArrowDown:65576,ArrowLeft:65573,ArrowRight:65575,Home:65572,End:65571,PageUp:65569,PageDown:65570};
  cv.addEventListener('keydown',function(e){if(!ready||e.key==='Tab')return;ac();var c=KEY[e.key]||0,ch=0;if(!c){if(e.key.length!==1)return;ch=e.key.charCodeAt(0);c=e.key.toUpperCase().charCodeAt(0)}else if(c<32)ch=c;
    if((e.ctrlKey||e.metaKey)&&!/^[zya]$/i.test(e.key))return;if(P._web_key(c,ch,mods(e))||c===32)e.preventDefault()});

  /* ---------- Leiste unter dem Plugin ---------- */
  function with_(f){return function(){ac();load().then(function(){if(ready)f()})}}
  $$('#dAB button').forEach(function(b){b.addEventListener('click',with_(function(){wet=b.dataset.ab==='1';$$('#dAB button').forEach(function(x){var o=x===b;x.classList.toggle('on',o);x.setAttribute('aria-pressed',o)});P._web_wet(wet?1:0);redo()}))});
  $('#dBeat').addEventListener('click',with_(function(){beatOn=!beatOn;$('#dBeat').setAttribute('aria-pressed',beatOn);if(!own)P._web_beat(OFF,beatOn?.62:0);redo()}));
  $('#dDice').addEventListener('click',with_(function(){if(own)return;P._web_clear();var bag=[0,1,2,3,4,5,6,7].sort(function(){return Math.random()-.5}),pool=WORDS.filter(function(w){return w[1]-w[0]>.13*SR});for(var i=0;i<6;i++){var w=pool.splice(Math.random()*pool.length|0,1)[0];P._web_add(bag[i],w[0]+OFF,w[1]+OFF)}P._web_select_region(-1);if(!P._web_playing())P._web_play(OFF)}));
  $('#dReset').addEventListener('click',with_(function(){stop();example()}));
  $('#dOwn').addEventListener('click',function(){ac();if(own){stop();say('');example()}else $('#dFile').click()});
  $('#dFile').addEventListener('change',function(){ownFile(this.files[0]);this.value=''});
  ['dragover','drop'].forEach(function(n){root.addEventListener(n,function(e){if(!e.dataTransfer||[].indexOf.call(e.dataTransfer.types,'Files')<0)return;e.preventDefault();if(n==='drop')ownFile(e.dataTransfer.files[0])})});

  /* "Anhören" bei den Effekten: ein Wort, ein Effekt, gerechnet vom selben Plugin */
  var hs=null;
  $$('[data-hear]').forEach(function(b){b.addEventListener('click',with_(function(){stop();if(hs){try{hs.stop()}catch(e){}}
    var i=+b.dataset.hear,w=WORDS[START.filter(function(a){return a[0]===i})[0][1]],pre={1:1.2,2:1.6,3:.6}[i]||.3,post={0:1.6,2:.6}[i]||.7,s=w[0],e=w[1];
    var a=Math.max(0,s-Math.round(pre*SR)),z=Math.min(N,e+Math.round(post*SR));put('_web_load_buffer',dry);var n=P._web_hear(i,s,e,a,z),u=ctx.createBuffer(2,n,SR);[0,1].forEach(function(c){var o=P._web_hear_out(c)>>2;u.copyToChannel(P.HEAPF32.subarray(o,o+n),c)});
    var G=ctx.createGain(),t=ctx.currentTime+.02;G.gain.setValueAtTime(0,t);G.gain.linearRampToValueAtTime(1,t+.02);G.gain.setValueAtTime(1,t+n/SR-.08);G.gain.linearRampToValueAtTime(0,t+n/SR);G.connect(out);hs=ctx.createBufferSource();hs.buffer=u;hs.connect(G);hs.start(t);
    $$('[data-hear]').forEach(function(x){x.classList.toggle('on',x===b)});hs.onended=function(){b.classList.remove('on')}}))});

  new IntersectionObserver(function(e){vis=e[0].isIntersecting;if(vis&&!loading)load()},{rootMargin:'300px'}).observe(root);
  document.addEventListener('visibilitychange',function(){if(document.hidden)stop()});
  window.UBDripDemo={get P(){return P},state:function(){return{ready:ready,playing:!!(P&&P._web_playing()),pos:P&&P._web_pos(),heard:active&&ctx?heard():0,regs:P?P._web_num_regions():0,level:window.UBDripLevel||0,ahead:ctx?nextT-ctx.currentTime:0,scale:scale}}};
})();
