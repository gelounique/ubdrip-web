/* UBDrip – Seite: Loader in Deep Blue, Einblenden, Screenshot-Tabs */
(function(){
  var $=function(s){return document.querySelector(s)},$$=function(s){return[].slice.call(document.querySelectorAll(s))};
  var ld=$('#ld'),c=$('#ldRing'),pc=$('#ldPc'),p=0;
  (function tick(){p=Math.min(100,p+(document.readyState==='complete'?6:1.4));var g=c.getContext('2d');g.clearRect(0,0,264,264);g.lineWidth=5;g.strokeStyle='#14182a';g.beginPath();g.arc(132,132,118,0,Math.PI*2);g.stroke();
    var q=g.createLinearGradient(0,0,0,264);q.addColorStop(0,'#bfe4ff');q.addColorStop(.5,'#3b6cff');q.addColorStop(1,'#2a2fff');g.strokeStyle=q;g.lineCap='round';g.beginPath();g.arc(132,132,118,-Math.PI/2,-Math.PI/2+Math.PI*2*p/100);g.stroke();pc.textContent=Math.round(p);
    if(p>=100)setTimeout(function(){ld.classList.add('out')},120);else requestAnimationFrame(tick)})();
  var io=new IntersectionObserver(function(e){e.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}})},{threshold:.08});$$('.reveal').forEach(function(e){io.observe(e)});
  $$('.shot-tabs button').forEach(function(b){b.addEventListener('click',function(){$$('.shot-tabs button').forEach(function(x){x.classList.toggle('on',x===b)});var i=$('#shotImg'),n='assets/shot-'+b.dataset.shot,q=new Image();i.style.opacity=.25;q.onload=function(){i.srcset=n+'-1x.webp 1180w, '+n+'.webp 2360w';i.src=n+'.webp';i.style.opacity=1};q.sizes=i.sizes;q.srcset=n+'-1x.webp 1180w, '+n+'.webp 2360w'})});
})();
