/* UNIQUEBABY · UBDrip-Ring: flüssiger, tropfender Ring in Deep Blue (Canvas).
   Auto-Init: <canvas data-drip-ring> (Ring) · data-drip-ring="word" (mit "drip"-Schriftzug aus dem Plugin).
   window.UBDripLevel (0..1) lässt ihn stärker tropfen. Zeichnet nur, wenn er sichtbar ist. */
(function(){
  'use strict';
  var WORD='M143.61 242.62L151.02 205.57L154.16 206.23Q147.28 224.26 128.89 235.08Q110.49 245.90 87.87 245.90Q64.92 245.90 50.16 235.25Q35.41 224.59 30.10 205.25Q24.79 185.90 30.03 159.67Q35.34 133.11 48.79 113.44Q62.23 93.77 81.61 82.95Q100.98 72.13 123.93 72.13Q147.87 72.13 160.56 83.28Q173.25 94.43 172.00 113.77L168.33 114.10L189.84 6.56L239.02 6.56L191.80 242.62ZM111.48 206.56Q128.85 206.56 142.13 194.26Q155.41 181.97 160.00 159.02Q164.59 136.07 156.07 123.77Q147.54 111.48 129.84 111.48Q112.79 111.48 99.31 123.93Q85.84 136.39 81.25 159.34Q76.66 182.30 85.21 194.43Q93.77 206.56 111.48 206.56ZM217.15 242.62L250.59 75.41L298.79 75.41L290.92 114.75L291.90 114.75L266.33 242.62ZM283.77 155.41L287.44 115.74Q297.61 94.43 313.28 83.28Q328.95 72.13 348.95 72.13Q355.18 72.13 357.87 73.44L348.69 119.34Q347.18 118.69 344.26 118.52Q341.34 118.36 337.08 118.36Q313.48 118.36 300.66 126.72Q287.84 135.08 283.77 155.41ZM333.64 242.62L367.08 75.41L416.26 75.41L382.82 242.62ZM369.90 53.11L380.52 0.00L432.98 0.00L422.36 53.11ZM509.48 245.90Q485.54 245.90 473.34 234.75Q461.15 223.61 462.39 204.26L465.08 203.93L443.90 309.84L394.72 309.84L441.61 75.41L489.80 75.41L482.39 112.46L479.57 111.80Q486.85 93.44 505.05 82.79Q523.25 72.13 546.85 72.13Q569.48 72.13 583.90 82.79Q598.33 93.44 603.48 112.79Q608.62 132.13 603.38 158.36Q598.07 184.92 584.62 204.59Q571.18 224.26 551.97 235.08Q532.75 245.90 509.48 245.90ZM503.57 206.56Q520.95 206.56 534.26 194.10Q547.57 181.64 552.16 158.69Q556.75 135.74 548.20 123.61Q539.64 111.48 521.93 111.48Q504.89 111.48 491.44 123.77Q478.00 136.07 473.41 159.02Q468.82 181.97 477.34 194.26Q485.87 206.56 503.57 206.56Z';
  var ICE='#cfeaff',HI='#7fb2ff',ACC='#3b6cff',DEEP='#2a2fff';
  var RED=matchMedia('(prefers-reduced-motion: reduce)').matches, PI=Math.PI;
  function ease(v){v=v<0?0:v>1?1:v;return v*v*(3-2*v)}
  /* Tropfstellen: Winkel (90 = unten), Länge, Breite, Periode, Versatz, innen? */
  var D=[[38,.05,.0075,6.8,.10],[61,.085,.0095,5.4,.52],[83,.07,.008,7.6,.85],[101,.12,.0105,6.1,.30],[122,.085,.0085,5.7,.68],[143,.045,.007,7.9,.02],
         [-118,.065,.008,6.9,.44,1],[-97,.115,.0095,6.3,.90,1],[-71,.05,.0075,7.3,.20,1]];
  function drip(g,x,yAt,w,len,bulb){            /* Stiel wächst weich aus der Rundung, Tropfen an der Spitze, ein Pfad */
    var b=w*1.5*bulb,y0=yAt(x),ty=y0+len,k=w*4.6,yl=yAt(x-k),yr=yAt(x+k),sl=(yl-y0)*.42,sr=(yr-y0)*.42,m=Math.min(w*4.4,len*.6),nb=ty-b*1.5;
    if(nb<y0+m)nb=y0+m;
    g.moveTo(x-k,yl);g.bezierCurveTo(x-k*.5,y0+sl,x-w,y0+w*.9,x-w,y0+m);
    g.lineTo(x-w,nb);g.bezierCurveTo(x-w,ty-b*.9,x-b,ty-b*.7,x-b,ty);
    g.arc(x,ty,b,PI,0,true);
    g.bezierCurveTo(x+b,ty-b*.7,x+w,ty-b*.9,x+w,nb);
    g.lineTo(x+w,y0+m);g.bezierCurveTo(x+w,y0+w*.9,x+k*.5,y0+sr,x+k,yr);g.closePath();
  }
  function tear(g,x,y,r,a){ if(a<=.01)return; g.save();g.globalAlpha*=a;var q=g.createLinearGradient(0,y-r*2.4,0,y+r);q.addColorStop(0,ICE);q.addColorStop(.5,ACC);q.addColorStop(1,DEEP);g.fillStyle=q;
    g.beginPath();g.moveTo(x,y-r*2.6);g.bezierCurveTo(x+r*.35,y-r*1.4,x+r,y-r*.8,x+r,y);g.arc(x,y,r,0,PI);g.bezierCurveTo(x-r,y-r*.8,x-r*.35,y-r*1.4,x,y-r*2.6);g.fill();g.restore(); }
  function phase(t,per,off,grow){               /* wie im Plugin: Tropfen bildet sich, reißt ab, fällt */
    var u=(t/per+off)%1,o={len:0,bulb:1,fall:-1};
    if(u<.62){var k=ease(u/.62);o.len=grow*k;o.bulb=1+.55*k}
    else{var b=ease((u-.62)/.16);o.len=grow*(1-b);o.bulb=1+.17*(1-b);o.fall=(u-.62)*per}
    return o;
  }
  function Ring(cv){
    this.cv=cv;this.g=cv.getContext('2d');this.word=cv.getAttribute('data-drip-ring')==='word';this.lv=0;this.w=0;
    if(this.word)this.path=new Path2D(WORD);
  }
  Ring.prototype.size=function(){var r=this.cv.clientWidth,d=Math.min(devicePixelRatio||1,1.6),w=Math.min(1500,Math.round(r*d));if(w&&w!==this.w){this.w=w;this.cv.width=this.cv.height=w}return this.w>0};
  Ring.prototype.draw=function(t){
    if(!this.size())return; var g=this.g,S=this.w,c=S/2,cy=S*.45,R=S*.37,i;
    this.lv+=((window.UBDripLevel||0)-this.lv)*.12; var lv=this.lv;
    g.clearRect(0,0,S,S);
    var gr=g.createLinearGradient(0,cy-R,0,cy+R*1.2);gr.addColorStop(0,ICE);gr.addColorStop(.2,HI);gr.addColorStop(.52,ACC);gr.addColorStop(1,DEEP);
    g.fillStyle=gr;
    /* Band: unten dicker (Flüssigkeit sackt), leichte Wellen */
    function band(a){return S*(.0125+.011*Math.max(0,Math.sin(a))+.003*Math.sin(a*3+t*.7)+.002*Math.sin(a*5-t*.9)+lv*.006*Math.sin(a*8+t*6))}
    g.beginPath();var n=180,a;
    for(i=0;i<=n;i++){a=i/n*2*PI;var ro=R+band(a);g[i?'lineTo':'moveTo'](c+Math.cos(a)*ro,cy+Math.sin(a)*ro)}
    g.closePath();
    for(i=n;i>=0;i--){a=i/n*2*PI;var ri=R-band(a)*.8;g[i<n?'lineTo':'moveTo'](c+Math.cos(a)*ri,cy+Math.sin(a)*ri)}
    g.closePath();g.fill('nonzero');
    var falls=[];
    g.beginPath();
    for(i=0;i<D.length;i++){var d=D[i],an=d[0]*PI/180,b=band(an),rr=d[5]?R-b*.8:R+b,x=c+Math.cos(an)*rr,w=d[2]*S,sg=d[5]?-1:1,yAt=(function(rr,sg,b){return function(q){var h=q-c;return cy+sg*Math.sqrt(Math.max(0,rr*rr-h*h))-b*.35}})(rr,sg,b),y=yAt(x);
      var p=phase(t,d[3],d[4],S*.045*(1+lv*.8)),L=d[1]*S*(1+lv*.25)+p.len;
      drip(g,x,yAt,w,L,p.bulb);
      if(p.fall>=0){var f=.5*S*.95*p.fall*p.fall+S*.03*p.fall;falls.push([x,y+d[1]*S+S*.045+f,w*1.45,1-f/(S*.11)])}
    }
    g.fill();
    /* Glanz läuft einmal rum, bleibt im Ring */
    g.save();g.globalCompositeOperation='source-atop';
    for(i=0;i<2;i++){a=t*.42+i*PI;var hx=c+Math.cos(a)*R,hy=cy+Math.sin(a)*R,h=g.createRadialGradient(hx,hy,0,hx,hy,S*.17);h.addColorStop(0,i?'rgba(191,228,255,.55)':'rgba(255,255,255,.95)');h.addColorStop(1,'rgba(191,228,255,0)');g.fillStyle=h;g.fillRect(hx-S*.17,hy-S*.17,S*.34,S*.34)}
    g.restore();
    for(i=0;i<falls.length;i++)tear(g,falls[i][0],falls[i][1],falls[i][2],falls[i][3]);
    if(this.word)this.drawWord(g,S,t);
  };
  Ring.prototype.drawWord=function(g,S,t){
    var k=S*.46/584,ox=S/2-(24.8+292)*k,oy=S*.45-135*k,self=this;
    g.save();g.translate(ox,oy);g.scale(k,k);
    if(!this.glow||this.gw!==S){ /* weicher Glow, einmal vorgerendert */
      var q=document.createElement('canvas'),m=140;q.width=864;q.height=640;var o=q.getContext('2d');o.shadowColor=ACC;o.shadowBlur=70;o.translate(m,m);o.fillStyle=ACC;o.fill(this.path);o.fill(this.path);this.glow=q;this.gw=S;this.gm=m}
    g.globalAlpha=.55+.2*Math.sin(t*1.6);g.drawImage(this.glow,-this.gm,-this.gm);g.globalAlpha=1;
    var gr=g.createLinearGradient(0,0,0,340);gr.addColorStop(0,'#bfe4ff');gr.addColorStop(.42,'#4f7cff');gr.addColorStop(1,DEEP);g.fillStyle=gr;g.fill(this.path);
    var dr=[[150,232,17.2,22,0],[353.2,226,14.8,62,.47]],f=[];
    g.beginPath();dr.forEach(function(d){var p=phase(t,3.4,d[4],40),L=d[3]+p.len;g.moveTo(d[0]+d[2],d[1]);g.rect(d[0]-d[2],d[1],d[2]*2,L);g.moveTo(d[0]+d[2]*1.45*p.bulb,d[1]+L);g.arc(d[0],d[1]+L,d[2]*1.45*p.bulb,0,2*PI);
      if(p.fall>=0){var y=1400*p.fall*p.fall+16*p.fall;f.push([d[0],d[1]+d[3]+50+y,d[2]*1.35,1-y/170])}});g.fill();
    g.save();g.clip(this.path);g.fillStyle='rgba(255,255,255,.22)';g.fillRect(0,20,640,64);var sx=((t*.28)%1)*1500-450,s=g.createLinearGradient(sx-190,0,sx+190,0);s.addColorStop(0,'rgba(255,255,255,0)');s.addColorStop(.5,'rgba(255,255,255,.55)');s.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=s;g.fillRect(0,0,640,330);g.restore();
    f.forEach(function(d){tear(g,d[0],d[1],d[2],d[3])});g.restore();
  };
  function init(){
    var all=[].slice.call(document.querySelectorAll('canvas[data-drip-ring]')).map(function(c){return new Ring(c)});if(!all.length)return;
    var vis=new Map(),root=document.documentElement;
    if('IntersectionObserver'in window){var io=new IntersectionObserver(function(e){e.forEach(function(x){vis.set(x.target,x.isIntersecting)})},{rootMargin:'60px'});all.forEach(function(r){io.observe(r.cv)})}
    function on(r){if(vis.get(r.cv)===false||document.hidden)return false;
      var lab=r.cv.closest('.bgs');if(lab)return lab.getAttribute('data-on')==='drip'||(r.off=(r.off||0)+1)<60;
      if(r.cv.closest('.ubx-ring--drip')){var o=root.style.getPropertyValue('--ubx-ro');return o===''||parseFloat(o)>.02}
      return true}
    if(RED){var once=function(){all.forEach(function(r){r.draw(2.6)})};once();addEventListener('resize',once);return}
    var last=0;(function f(ms){requestAnimationFrame(f);if(ms-last<22)return;last=ms;all.forEach(function(r){if(on(r)){if(r.cv.closest('.bgs')&&r.cv.closest('.bgs').getAttribute('data-on')==='drip')r.off=0;r.draw(ms/1000)}})})(0);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
