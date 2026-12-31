/* Versione TV. Scritta apposta in JavaScript essenziale: i browser delle smart TV sono spesso vecchi di anni. */
(function(){
'use strict';
var $=function(i){return document.getElementById(i)};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';'})}
function LS(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem('herm-'+k));localStorage.setItem('herm-'+k,JSON.stringify(v))}catch(e){return null}}
var AP=/[᾽’ʼ'᾿]/g,WORD=/[᾽’]?[\u0370-\u03ff\u1f00-\u1fff\u0300-\u036f]+[᾽’']?/g;
function bare(w){return w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(AP,'').replace(/ς/g,'σ')}
function exact(w){var d=w.toLowerCase().normalize('NFD').replace(/\u0300/g,'\u0301');if((d.match(/[\u0301\u0342]/g)||[]).length>1){var i=d.lastIndexOf('\u0301');d=d.slice(0,i)+d.slice(i+1)}return d.normalize('NFC').replace(AP,'').replace(/ς/g,'σ')}
var POS={s:'nome',np:'nome proprio',agg:'aggettivo',v:'verbo',avv:'avverbio',prep:'preposizione',cong:'congiunzione',part:'particella',pron:'pronome',num:'numerale',art:'articolo',int:'interiezione'};
var T=[],D=[],X=[],EX={},LO={},GE={},LM={};
function add(o,k,i){if(!Object.prototype.hasOwnProperty.call(o,k))o[k]=[];if(o[k].indexOf(i)<0)o[k].push(i)}
function look(w){return EX[exact(w)]||LO[bare(w)]||GE[bare(w)]||[]}

/* ---------- stato ---------- */
var steps=LS('tv-modo')!=='fronte',cur=null,ex=null,list=[],n=0,stage=0,word=-1,words=[],lastTile=0;
var framed=false;try{framed=window.parent!==window}catch(e){framed=true}
var LAST=4,APP=/[?&]app/.test(location.search); /* APP: dentro l'app Android */

/* ---------- scaffale ---------- */
function mine(){var s=LS('store'),o=[];if(s&&s.items)Object.keys(s.items).forEach(function(k){var v=s.items[k];if(v&&v.k==='testo'&&v.x&&v.x.p)o.push(v.x)});return o}
function all(){return T.concat(mine())}
function home(){
  cur=ex=null;$('read').className='p off';$('home').className='p';
  $('shelf').innerHTML=all().map(function(t,i){return '<button class="bk c'+(i%4)+'" data-t="'+esc(t.id)+'"><i><b>'+esc(t.a||'Mio testo')+'</b><span class="gr">'+esc(t.g||t.t)+'</span></i></button>'}).join('');
  $('tiles').innerHTML=X.map(function(x,i){return '<button class="tile" data-x="'+i+'"><b>'+esc(x.n)+'</b><span class="dim">Esempio svolto</span></button>'}).join('')+
    '<button class="tile" data-m="1"><b>'+(steps?'Modo: passo passo':'Modo: testo a fronte')+'</b><span class="dim">'+'OK per cambiare'+'</span></button>'+
    (APP?'':'<button class="tile" data-q="1"><b>App completa</b><span class="dim">Per PC e telefono</span></button>');
  var l=LS('tv-last'),b=$('shelf').children,f=b[0];for(var i=0;i<b.length;i++)if(b[i].getAttribute('data-t')===l)f=b[i];focus(f);
}
function focus(b){if(!b)return;b.focus();var p=b.parentNode;[].forEach.call($('shelf').children,function(x){x.classList.remove('cur')});
  if(p===$('shelf')){lastTile=[].indexOf.call(p.children,b);p.scrollLeft=b.offsetLeft-p.offsetLeft-p.clientWidth/2+b.offsetWidth/2;info(b.getAttribute('data-t'))}else{var s=$('shelf').children[lastTile];if(s)s.classList.add('cur')}}
function info(id){var t=all().filter(function(x){return x.id===id})[0];if(!t)return;var c=t.p.reduce(function(a,p){return a+p.s.length},0);
  $('info').innerHTML='<div class="t gr" lang="grc">'+esc(t.g||t.t)+'</div><div class="s">'+esc([t.a,t.g?t.t:'',t.r].filter(Boolean).join(', '))+'</div><div class="s dim">'+esc([c===1?'1 frase':c+' frasi',t.k,t.d?'livello '+t.d:''].filter(Boolean).join(', '))+'</div>'}
function pick(b){if(!b)return;var t=b.getAttribute('data-t'),x=b.getAttribute('data-x');
  if(t)location.hash=t;else if(x!==null)location.hash='esempio-'+x;
  else if(b.getAttribute('data-m')){steps=!steps;LS('tv-modo',steps?'passi':'fronte');home();focus(document.querySelector('[data-m]'))}
  else if(framed)window.parent.postMessage('herm-tv-esci','*');else location.href='../?pc'}

/* ---------- lettura ---------- */
function open(t){cur=t;ex=null;list=[];t.p.forEach(function(p){p.s.forEach(function(s){list.push({s:s,r:p.r})})});LS('tv-last',t.id);n=0;start()}
function openEx(i){ex=X[i];cur=null;list=ex.p;n=0;start()}
function start(){$('home').className='p off';$('read').className='p';reset();if(document.activeElement)document.activeElement.blur()}
function reset(){word=-1;stage=ex?0:steps?0:LAST;draw()}
function span(t,v,at,a,b){var o='',l=0,m;WORD.lastIndex=0;while((m=WORD.exec(t))){o+=esc(t.slice(l,m.index));var p=at+m.index,sj=stage>=2&&p>=a&&p<b,k=words.length;words.push({w:m[0],v:v});
  o+='<span class="w'+(sj?' sj':'')+(k===word?' on':'')+'" data-k="'+k+'">'+esc(m[0])+'</span>';l=m.index+m[0].length}return o+esc(t.slice(l))}
function vcls(v){return v.m?(stage>=1?'vv vm':'vv'):(stage>=3?'vv vo':'vv')}
function greek(s){var plain=s.g.replace(/\{\d+:([^}]*)\}/g,'$1'),a=s.s?plain.indexOf(s.s):-1,b=a<0?-1:a+s.s.length,re=/\{(\d+):([^}]*)\}|([^{]+)/g,m,at=0,h='';words=[];
  while((m=re.exec(s.g))){if(m[1]){h+='<span class="'+vcls(s.v[m[1]-1]||{})+'">'+span(m[2],+m[1],at,a,b)+'</span>';at+=m[2].length}else{h+=span(m[3],0,at,a,b);at+=m[3].length}}
  return h.replace(/ ?\/( |$)/g,'<br>')}
function ital(s){return esc(s.i).replace(/\{(\d+):([^}]*)\}/g,function(z,k,t){return '<span class="'+vcls(s.v[k-1]||{})+'">'+t+'</span>'})}
function rend(s,k){var o=[];s.i.replace(/\{(\d+):([^}]*)\}/g,function(z,a,t){if(+a===k)o.push(t)});return o.join(' … ')}
function vline(v){return '<p><span class="l gr">'+esc(v.f)+'</span> da <span class="gr">'+esc(v.l)+'</span>: '+esc(v.a)+'</p>'}
function explain(s){
  if(word>=0&&words[word]){var q=words[word],v=q.v&&s.v[q.v-1],h='<p><span class="l gr">'+esc(q.w)+'</span>';
    if(v){var e=D[LM[v.l]],r=rend(s,q.v);return h+(r?' <b>'+esc(r)+'</b>':'')+'</p><p><span class="gr">'+esc(v.l)+'</span>'+(e?': '+esc(e.t):'')+'</p><p class="dim">'+esc(v.a)+'</p>'}
    var a=look(q.w).slice(0,2);return h+'</p>'+(a.length?a.map(function(i){return '<p><b>'+esc(D[i].t)+'</b> <span class="dim"><span class="gr">'+esc(D[i].l)+'</span>, '+esc(POS[D[i].p])+'</span></p>'}).join(''):'<p class="dim">Non è nel dizionario dell\'app.</p>')}
  var mv=s.v.filter(function(v){return v.m}),ov=s.v.filter(function(v){return !v.m});
  if(stage===0)return '<p><b>Leggi la frase.</b> Qual è il verbo principale?</p><p class="dim">Con le frecce ◀ ▶ vedi il significato di ogni parola.</p>';
  if(stage===1)return '<p><b>Verbo principale</b></p>'+(mv.length?mv.map(vline).join(''):s.v.length?'<p>Non c\'è: la frase continua la precedente, oppure il verbo «essere» è sottinteso.</p>':'<p>Frase nominale: è sottinteso il verbo «essere».</p>')+'<p class="dim">Chi compie l\'azione?</p>';
  if(stage===2)return '<p><b>Soggetto</b> '+(s.s?'<span class="l gr" style="color:#7fdcec">'+esc(s.s)+'</span>':'')+'</p><p>'+esc(s.w||'Cerca un nominativo che concordi con il verbo; se manca, è nella desinenza.')+'</p>';
  if(stage===3)return '<p><b>Altri verbi</b></p>'+(ov.length?ov.map(vline).join(''):'<p>Non ce ne sono.</p>')+'<p class="dim">Prova a tradurre prima di andare avanti.</p>';
  return s.n?'<p><b>Attenzione.</b> '+esc(s.n)+'</p>':'<p><b>Confronta.</b> I verbi abbinati hanno lo stesso colore nelle due lingue.</p>'}
function draw(){
  var h='',t='',last=n>=list.length-1;
  if(ex){var p=ex.p[n];words=[];$('rt').textContent='Esempio svolto: '+ex.n;$('rn').textContent='Passo '+(n+1)+' di '+list.length;
    $('g').innerHTML=ex.g.split(' ').map(function(q){var c=q.replace(/[.,·;]/g,''),k=words.length;words.push({w:c,v:0});var hit=p[0].indexOf(c)>=0;return '<span class="w'+(k===word?' on':'')+(hit?' vm':'')+'" data-k="'+k+'">'+esc(c)+'</span>'+esc(q.slice(c.length))}).join(' ');
    $('i').innerHTML='';
    if(word>=0)h=explain({v:[],i:'',g:''});else h='<p><b>'+esc(p[1])+'</b></p><p style="white-space:pre-line">'+esc(p[2])+'</p>';
    t=last?'Torna allo scaffale':'Passo successivo';dots(list.length,n)}
  else{var o=list[n],s=o.s;$('rt').textContent=[cur.a,cur.g?cur.t:cur.t].filter(Boolean).join(', ');$('rn').textContent=(o.r?o.r+' · ':'')+'Frase '+(n+1)+' di '+list.length;
    $('g').innerHTML=greek(s);var show=stage>=LAST;$('i').innerHTML=show?(s.i?ital(s):'<span class="dim">Questa frase non ha ancora una traduzione.</span>'):'<span class="dim">La traduzione arriva all\'ultimo passo</span>';h=explain(s);
    t=stage<LAST?['Mostra il verbo','Mostra il soggetto','Mostra gli altri verbi','Mostra la traduzione'][stage]:last?'Torna allo scaffale':'Frase successiva';if(steps)dots(LAST+1,stage);else $('dots').innerHTML=''}
  $('ex').innerHTML=h;$('ok').textContent=t;$('pv').textContent=ex?'Passo prima':'Frase prima';$('nx').textContent=ex?'Passo dopo':'Frase dopo';fit()}
function dots(k,i){var h='';for(var j=0;j<k;j++)h+='<i class="'+(j<=i?'on':'')+'"></i>';$('dots').innerHTML=h}
/* riduce il carattere finché la frase ci sta tutta */
function fit(){var m=$('mid'),e=$('ex'),k=1;m.style.fontSize=e.style.fontSize='';
  var u=parseFloat(document.documentElement.style.fontSize)||16,ek=1.25;while(e.offsetHeight>innerHeight*.36&&ek>.8){ek-=.08;e.style.fontSize=ek+'rem'}
  while(k>.45){m.style.fontSize=(u*k)+'px';if($('g').offsetHeight+$('i').offsetHeight+u<=m.clientHeight)break;k-=.05}}
function ok(){word=-1;if(!ex&&stage<LAST){stage++;draw()}else if(n<list.length-1){n++;ex?draw():reset()}else back()}
function move(d){var k=n+d;if(k<0||k>=list.length)return;n=k;ex?(word=-1,draw()):reset()}
function step(d){if(!words.length)return;word=word<0?(d>0?0:words.length-1):Math.max(0,Math.min(words.length-1,word+d));draw()}
function back(){if(location.hash.length>1)location.hash='';else home()}

/* ---------- telecomando, tastiera, puntatore ---------- */
function key(e){var c=e.keyCode,k=e.key,L=c===37||k==='ArrowLeft',R=c===39||k==='ArrowRight',U=c===38||k==='ArrowUp',W=c===40||k==='ArrowDown',O=c===13||c===32||c===415||k==='Enter',B=c===27||c===8||c===461||c===10009||k==='GoBack'||k==='BrowserBack';
  if(!T.length)return;
  if(cur||ex){if(L)step(-1);else if(R)step(1);else if(U)move(-1);else if(W)move(1);else if(O){if(!e.repeat)ok()}else if(B)back();else return;e.preventDefault();return}
  var a=document.activeElement,p=a&&a.parentNode;if(!a||(p!==$('shelf')&&p!==$('tiles'))){if(L||R||U||W||O){focus($('shelf').children[lastTile]);e.preventDefault()}return}
  if(L)focus(a.previousElementSibling);else if(R)focus(a.nextElementSibling);else if(W&&p===$('shelf'))focus($('tiles').children[Math.min($('tiles').children.length-1,Math.floor(lastTile/$('shelf').children.length*$('tiles').children.length))]);
  else if(U&&p===$('tiles'))focus($('shelf').children[lastTile]);else if(O){if(!e.repeat)pick(a)}else if(B&&framed)window.parent.postMessage('herm-tv-esci','*');else if(!(U||W))return;e.preventDefault()}
document.addEventListener('keydown',key);
/* chiamate dall'app Android, che riceve i tasti del telecomando */
window.hermKey=function(c,rep){key({keyCode:c,repeat:!!rep,preventDefault:function(){}});return true};
window.hermBack=function(){if(cur||ex){back();return true}return false};
window.hermState=function(){return ex?'esempio':cur?cur.id+' '+n+' '+stage+' '+word:T.length?'scaffale':'attesa'};
function up(t,sel){while(t&&t!==document){if(t.matches&&t.matches(sel))return t;t=t.parentNode}return null}
document.addEventListener('click',function(e){var b=up(e.target,'button'),w=up(e.target,'.w');if(b){if(b.id==='ok')ok();else if(b.id==='pv')move(-1);else if(b.id==='nx')move(1);else if(b.id==='bk')back();else pick(b)}else if(w){word=+w.getAttribute('data-k');draw()}});
document.addEventListener('mouseover',function(e){var b=up(e.target,'#shelf button, #tiles button'),w=up(e.target,'.w');if(b&&b!==document.activeElement){b.focus();if(b.parentNode===$('shelf')){lastTile=[].indexOf.call(b.parentNode.children,b);info(b.getAttribute('data-t'))}}else if(w&&+w.getAttribute('data-k')!==word){word=+w.getAttribute('data-k');draw()}});
function size(){document.documentElement.style.fontSize=Math.max(9,Math.min(innerWidth/64,innerHeight/36))+'px';if(cur||ex)draw()}
window.addEventListener('resize',size);size();
function route(){var h=decodeURIComponent(location.hash.slice(1)),m=/^esempio-(\d)$/.exec(h),t=all().filter(function(x){return x.id===h})[0];if(t)open(t);else if(m&&X[m[1]])openEx(+m[1]);else home()}
window.addEventListener('hashchange',route);
Promise.all(['../testi.json','../dizionario.json','../esempi.json'].map(function(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r.json()})})).then(function(a){T=a[0];D=a[1];X=a[2];
  D.forEach(function(e,i){LM[e.l]=i;e.f.forEach(function(f){add(EX,exact(f),i);add(LO,bare(f),i)});e.g.forEach(function(f){add(GE,f,i)})});route();
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){if(cur||ex)fit()})}).catch(function(){$('wait').textContent='I testi non si sono caricati. Controlla la connessione e riapri la pagina.'});
})();
