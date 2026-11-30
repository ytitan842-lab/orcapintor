/* OrçaPintor · telas do funil: dores → quiz → analisando → diagnóstico → demonstração animada */
(function(){
"use strict";
var $=function(s,c){return (c||document).querySelector(s)},$$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};
var go=function(id){window.OPshow&&window.OPshow(id)};
var sleep=function(ms){return new Promise(function(r){setTimeout(r,ms)})};
var brl=function(v){return "R$ "+Math.round(v).toLocaleString("pt-BR")};

/* ---------- respostas ---------- */
var UFS=[["AC","Acre","do"],["AL","Alagoas","de"],["AP","Amapá","do"],["AM","Amazonas","do"],["BA","Bahia","da"],["CE","Ceará","do"],["DF","Distrito Federal","do"],["ES","Espírito Santo","do"],["GO","Goiás","de"],["MA","Maranhão","do"],["MT","Mato Grosso","do"],["MS","Mato Grosso do Sul","do"],["MG","Minas Gerais","de"],["PA","Pará","do"],["PB","Paraíba","da"],["PR","Paraná","do"],["PE","Pernambuco","de"],["PI","Piauí","do"],["RJ","Rio de Janeiro","do"],["RN","Rio Grande do Norte","do"],["RS","Rio Grande do Sul","do"],["RO","Rondônia","de"],["RR","Roraima","de"],["SC","Santa Catarina","de"],["SP","São Paulo","de"],["SE","Sergipe","de"],["TO","Tocantins","do"]];
var Q=[
 {k:"servico",t:"Qual é o seu serviço?",o:[["pintor","🎨","Pintor"],["textura","🖌️","Pintor, textura e grafiato"],["tudo","🛠️","Faço de tudo (pintura também)"],["pedreiro","🧱","Pedreiro que também pinta"],["outro","🏠","Outro serviço"]]},
 {k:"uf",t:"Em que estado você trabalha?",grid:true,o:UFS.map(function(u){return [u[0],u[0],u[1]]})},
 {k:"como",t:"Como você faz seus orçamentos hoje?",o:[["cabeca","🧠","De cabeça"],["caderno","📒","Anoto no caderno"],["calc","📱","Na calculadora do celular"],["planilha","📊","Planilha ou outro app"]]},
 {k:"preco",t:"Quanto você cobra hoje pelo m² de pintura?",o:[["10","💵","Até R$ 10"],["13","💵","De R$ 10 a R$ 15"],["18","💵","De R$ 15 a R$ 20"],["25","💵","De R$ 20 a R$ 30"],["32","💵","Mais de R$ 30"],["diaria","📅","Cobro por diária"]]},
 {k:"reacao",t:"O que acontece quando você passa o preço?",o:[["facil","😎","Normalmente fecho"],["desconto","🤏","O cliente sempre pede desconto"],["medo","😟","Tenho medo de cobrar mais e perder a obra"],["some","👻","O cliente some e não responde"]]},
 {k:"tempo",t:"Quanto tempo leva pra montar um orçamento?",o:[["5","⚡","Uns 5 minutos"],["15","⏱️","Uns 15 minutos"],["30","⏳","Uns 30 minutos"],["60","🐢","Mais de 1 hora"],["dia","📆","Só consigo mandar no outro dia"]]},
 {k:"esqueceu",t:"Já esqueceu tinta ou material na conta?",o:[["sim","😬","Sim, já paguei do meu bolso"],["asvezes","🤔","Às vezes acontece"],["nunca","✅","Nunca esqueci"]]}
];
var R={},qi=0;
try{R=JSON.parse(localStorage.getItem("op_quiz")||"{}")}catch(e){R={}}
function txt(k){var q=Q.filter(function(x){return x.k===k})[0];if(!q)return"";var o=q.o.filter(function(x){return x[0]===R[k]})[0];return o?o[2]:""}

function estado(){var u=UFS.filter(function(x){return x[0]===R.uf})[0];return u?{sigla:u[0],nome:u[1],prep:u[2]}:null}
function personalizar(){var e=estado();
  var selo=$("#s-diag .selo");if(selo)selo.textContent="SEU DIAGNÓSTICO"+(e?" · "+e.nome.toUpperCase():"");
  var quem=({pedreiro:"PEDREIRO",tudo:"PROFISSIONAL",outro:"PROFISSIONAL"})[R.servico]||"PINTOR";
  var fim=quem==="PINTOR"?"":" NA PINTURA";
  var fx=$(".topo-faixa");if(fx)fx.textContent=(e?(quem+" "+e.prep.toUpperCase()+" "+e.nome.toUpperCase()):quem)+", PARE DE COBRAR NO CHUTE"+fim;
  var aviso=$("#avisoServ");if(aviso)aviso.hidden=!(R.servico==="pedreiro"||R.servico==="outro"||R.servico==="tudo");
}
personalizar();
/* ---------- 1. dores ---------- */
var dorObs=new MutationObserver(function(){if($("#s-dores").classList.contains("on"))animarDores()});
dorObs.observe($("#s-dores"),{attributes:true,attributeFilter:["class"]});
function animarDores(){
  $$("#s-dores .dores li").forEach(function(li,i){li.classList.remove("in");void li.offsetWidth;li.style.animationDelay=(0.35+i*0.28)+"s";li.classList.add("in")});
  var s=$("#s-dores .solucao");s.classList.remove("in");void s.offsetWidth;s.classList.add("in");
}
$("#btnComecar").addEventListener("click",function(){qi=0;renderQ();go("s-quiz")});
$("#btnDoresOk").addEventListener("click",function(){analisar()});

/* ---------- 2. quiz ---------- */
function renderQ(){
  var q=Q[qi];$("#qStep").textContent="Pergunta "+(qi+1)+" de "+Q.length;$("#qBar").style.width=(12+((qi)/Q.length)*68)+"%";
  $("#qTitulo").textContent=q.t;var box=$("#qOpts");box.innerHTML="";box.classList.toggle("q-uf",!!q.grid);
  q.o.forEach(function(o,i){var b=document.createElement("button");b.className="q-opt";b.style.animationDelay=(i*0.06)+"s";
    b.innerHTML=q.grid?('<b>'+o[1]+'</b><small>'+o[2]+'</small>'):('<i>'+o[1]+'</i><span>'+o[2]+'</span>');if(q.grid)b.style.animationDelay=(i*0.015)+"s";if(R[q.k]===o[0])b.classList.add("sel");
    b.addEventListener("click",function(){R[q.k]=o[0];try{localStorage.setItem("op_quiz",JSON.stringify(R))}catch(e){}personalizar();
      $$(".q-opt",box).forEach(function(x){x.classList.remove("sel")});b.classList.add("sel");
      setTimeout(function(){if(qi<Q.length-1){qi++;renderQ()}else go("s-dores")},280)});
    box.appendChild(b)});
}
$("#qVoltar").addEventListener("click",function(){if(qi>0){qi--;renderQ()}else go("s-abertura")});

/* ---------- 3. analisando ---------- */
var analisando=false;
async function analisar(){
  if(analisando)return;analisando=true;go("s-analise");
  var itens=[["Conferindo onde você trabalha",txt("uf")],["Analisando como você faz seus orçamentos",txt("como")],["Conferindo quanto você cobra",txt("preco")],["Verificando o que acontece quando você passa o preço",txt("reacao")],["Medindo o tempo que você gasta em cada orçamento",txt("tempo")],["Checando o risco de esquecer material",txt("esqueceu")],["Preparando o app pro seu serviço",txt("servico")]];
  var ul=$("#checks");ul.innerHTML=itens.map(function(it){return '<li><span class="ck"></span><div><b>'+it[0]+'</b><small>Você respondeu: “'+it[1]+'”</small></div></li>'}).join("");
  var lis=$$("li",ul),fg=$("#anelFg"),pct=$("#anelPct"),C=2*Math.PI*50;fg.style.strokeDasharray=C;
  var p=0,dur=6200,t0=performance.now();
  (function tick(now){p=Math.min(1,(now-t0)/dur);var e=1-Math.pow(1-p,1.6);fg.style.strokeDashoffset=C*(1-e);pct.textContent=Math.round(e*100)+"%";
    var at=Math.min(lis.length-1,Math.floor(e*lis.length));lis.forEach(function(li,i){li.classList.toggle("ok",i<at||e>=1);li.classList.toggle("vez",i===at&&e<1)});
    if(p<1)requestAnimationFrame(tick);else setTimeout(function(){analisando=false;diagnostico()},700)})(t0);
}

/* ---------- 4. diagnóstico ---------- */
function diagnostico(){personalizar();
  var pts=({cabeca:3,caderno:2,calc:2,planilha:0})[R.como]||0;
  pts+=({medo:2,desconto:2,some:1,facil:0})[R.reacao]||0;
  pts+=({"5":0,"15":1,"30":2,"60":3,dia:3})[R.tempo]||0;
  pts+=({sim:3,asvezes:2,nunca:0})[R.esqueceu]||0;
  var nivel=pts<=3?["BAIXO","#25d366",-55]:pts<=7?["MÉDIO","#ffb020",0]:["ALTO","#ff5a4f",55];
  var tempoTxt=({"5":"Uns 5 minutos","15":"Uns 15 minutos","30":"Uns 30 minutos","60":"Mais de 1 hora","dia":"Até o dia seguinte"})[R.tempo]||"";
  $("#gNivel").textContent=nivel[0];$("#gNivel").style.color=nivel[1];
  $("#gTempo").innerHTML=tempoTxt?("⏱ <b>"+tempoTxt+" por orçamento</b><br><small>pelas suas respostas</small>"):"";
  var ag=$("#agulha");ag.style.transition="none";ag.style.transform="rotate(-90deg)";
  // achados
  var A=[];
  if(R.como==="cabeca")A.push(["🧠","Conta de cabeça","Um número esquecido e a obra sai no prejuízo."]);
  if(R.como==="caderno")A.push(["📒","Conta no caderno","Demora, e um número errado passa."]);
  if(R.como==="calc")A.push(["📱","Conta na calculadora","Sem registro, fica fácil esquecer tinta e massa."]);
  if(R.reacao==="medo")A.push(["😟","Medo de cobrar","O medo de perder a obra faz cobrar menos."]);
  if(R.reacao==="desconto")A.push(["🤏","Desconto no chute","Sem saber sua margem, o desconto sai do seu lucro."]);
  if(R.reacao==="some")A.push(["👻","Cliente some","Orçamento demorado ou no áudio esfria o cliente."]);
  if(R.tempo==="30"||R.tempo==="60"||R.tempo==="dia")A.push(["⏳","Orçamento demorado","Quem manda primeiro costuma fechar a obra."]);
  if(R.esqueceu==="sim"||R.esqueceu==="asvezes")A.push(["🪣","Material esquecido","Cada lata esquecida sai do seu bolso."]);
  if(!A.length)A.push(["👍","Você já se organiza","Com o app, fica mais rápido e com cara de profissional."]);
  $("#achados").innerHTML=A.slice(0,3).map(function(a,i){return '<li style="animation-delay:'+(0.9+i*0.25)+'s"><i>'+a[0]+'</i><div><b>'+a[1]+'</b><small>'+a[2]+'</small></div></li>'}).join("");
  // conta com o preço que ELE cobra (sem tabela inventada)
  var cc=$("#contaCard");
  if(R.preco&&R.preco!=="diaria"){
    var m2=parseFloat(R.preco),a=25,hoje=m2*a,mais=(m2+5)*a;
    cc.innerHTML='<p class="cc-t">Numa obra de <b>25 m²</b>, cobrando ~R$ '+m2+'/m²:</p>'+
      '<div class="cc-l"><span>Do jeito que você cobra hoje</span><b>'+brl(hoje)+'</b></div>'+
      '<div class="cc-l"><span>Com só R$ 5 a mais no m²</span><b class="am">'+brl(mais)+'</b></div>'+
      '<div class="cc-mais">💰 + <b class="cnt" data-v="'+(mais-hoje)+'">R$ 0</b> no seu bolso</div>'+
      '<p class="cc-n">Num apartamento de 100 m², isso dá <b>+ '+brl(500)+'</b>.</p>';
  }else{
    cc.innerHTML='<p class="cc-t">Numa obra de <b>4 diárias</b>:</p>'+
      '<div class="cc-l"><span>Esquecer 1 lata de massa</span><b>sai do seu bolso</b></div>'+
      '<div class="cc-l"><span>Com só R$ 30 a mais na diária</span><b class="am">+ R$ 120</b></div>'+
      '<div class="cc-mais">💰 + <b class="cnt" data-v="120">R$ 0</b> no seu bolso</div>';
  }
  go("s-diag");
  setTimeout(function(){ag.style.transition="transform 1.6s cubic-bezier(.3,1.5,.5,1)";ag.style.transform="rotate("+nivel[2]+"deg)"},350);
  setTimeout(function(){var c=$("#contaCard .cnt");if(!c)return;var v=+c.getAttribute("data-v"),t0=performance.now();
    (function k(n){var p=Math.min(1,(n-t0)/1200);c.textContent=brl(v*p);if(p<1)requestAnimationFrame(k)})(t0)},1500);
}
$("#btnDiagOk").addEventListener("click",function(){go("s-demo");iniciarDemo()});

/* ---------- 5. demonstração animada ---------- */
var demoRodando=false;
function iniciarDemo(){
  if(demoRodando)return;demoRodando=true;
  var vis={},io=("IntersectionObserver" in window)?new IntersectionObserver(function(es){es.forEach(function(e){var n=e.target.getAttribute("data-demo");vis[n]=e.isIntersecting;if(e.isIntersecting&&!e.target._rodando)loop(e.target,n)})},{threshold:0.35}):null;
  $$("#s-demo .passo").forEach(function(p){if(io)io.observe(p);else loop(p,p.getAttribute("data-demo"))});
  async function loop(el,n){el._rodando=true;
    while($("#s-demo").classList.contains("on")&&(!io||vis[n])){await ({"1":d1,"2":d2,"3":d3,"4":d4})[n](el);await sleep(1400)}
    el._rodando=false;}
}
async function d1(el){
  var mic=$(".mic-b",el),st=$(".d1-st",el),tm=$(".d1-tm",el),onda=$(".onda",el),out=$(".d1-txt",el),btn=$(".d1-btn",el);
  mic.classList.remove("rec");onda.classList.remove("on");btn.classList.remove("on");out.textContent="";st.textContent="Toque e fale";tm.textContent="";
  await sleep(900);mic.classList.add("rec");onda.classList.add("on");st.textContent="Ouvindo… toque pra parar";
  var frase="Orçamento pra Dona Maria. Duas paredes de 4 por 2 e 70, uma porta, com massa.",s0=Date.now();
  for(var i=1;i<=frase.length;i++){out.innerHTML=frase.slice(0,i).replace(/(4 por 2 e 70|uma porta|massa)/g,'<b>$1</b>')+'<span class="cur">|</span>';tm.textContent="0:0"+Math.min(9,Math.floor((Date.now()-s0)/1000)+1);await sleep(48)}
  out.innerHTML=out.innerHTML.replace('<span class="cur">|</span>','');
  await sleep(500);mic.classList.remove("rec");onda.classList.remove("on");st.textContent="Toque pra falar mais";btn.classList.add("on");await sleep(1800);
}
async function d2(el){
  var ls=$$(".d2-l",el),tot=$(".d2-tot",el),v=$(".d2-v",el);ls.forEach(function(l){l.classList.remove("in")});tot.classList.remove("in");v.textContent="R$ 0";
  await sleep(500);for(var i=0;i<ls.length;i++){ls[i].classList.add("in");await sleep(380)}
  tot.classList.add("in");var t0=performance.now();await new Promise(function(r){(function k(n){var p=Math.min(1,(n-t0)/900);v.textContent=brl(648*p);if(p<1)requestAnimationFrame(k);else r()})(t0)});
  await sleep(2200);
}
async function d3(el){
  var rows=$$(".d3n",el),v=$(".d3-v",el),dedo=$(".dedo",el),precos=[12,15,21],area=19.92,cur=1;
  function sel(i){rows.forEach(function(r,j){r.classList.toggle("sel",j===i)})}
  sel(1);v.textContent=brl(15*area);dedo.classList.remove("in");await sleep(800);
  var seq=[0,2,1];
  for(var s=0;s<seq.length;s++){var i=seq[s],r=rows[i];
    dedo.style.top=(r.offsetTop+r.offsetHeight/2-14)+"px";dedo.classList.add("in");await sleep(500);
    dedo.classList.add("tap");sel(i);await conta(v,precos[cur]*area,precos[i]*area,550);cur=i;await sleep(250);dedo.classList.remove("tap");await sleep(900)}
  dedo.classList.remove("in");await sleep(1200);
}
function conta(el,a,b,ms){var t0=performance.now();return new Promise(function(r){(function k(n){var p=Math.min(1,(n-t0)/ms);el.textContent=brl(a+(b-a)*p);if(p<1)requestAnimationFrame(k);else r()})(t0)})}
async function d4(el){
  var pdf=$(".d4-pdf",el),chat=$(".d4-chat",el),zb=$(".zapb",el),ms=$$(".z",el),dig=$(".z-dig",el),st=$(".z-st",el),fe=$(".fechado",el);
  pdf.classList.remove("out");chat.classList.remove("in");zb.classList.remove("on");ms.forEach(function(m){m.classList.remove("in")});fe.classList.remove("in");st.textContent="online";
  pdf.classList.add("in");await sleep(1300);zb.classList.add("on");await sleep(700);pdf.classList.add("out");chat.classList.add("in");await sleep(500);
  $$(".z.eu",el).forEach(function(m,i){setTimeout(function(){m.classList.add("in")},i*500)});await sleep(1300);
  st.textContent="digitando…";dig.classList.add("in");await sleep(1300);dig.classList.remove("in");
  $(".z-r1",el).classList.add("in");await sleep(900);st.textContent="digitando…";await sleep(700);st.textContent="online";$(".z-r2",el).classList.add("in");
  await sleep(600);fe.classList.add("in");await sleep(2600);pdf.classList.remove("in","out");
}
$("#btnDemoOk").addEventListener("click",function(){go("s-perfil")});
/* ---------- página de vendas ---------- */
$("#btnDemoComprar").addEventListener("click",function(){go("s-paywall")});
document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest('a[href^="#pw"]');if(!a)return;e.preventDefault();var t=$(a.getAttribute("href"));if(t)t.scrollIntoView({behavior:"smooth",block:"start"})});
var pdfF=$("#pdfFake");new MutationObserver(function(){$(".so-orc").classList.toggle("tem",!!pdfF.innerHTML.trim())}).observe(pdfF,{childList:true});
var vendasLoop=false;
async function heroFala(){
  if(vendasLoop)return;vendasLoop=true;var txt=$(".vf-txt"),tm=$(".vf-tm"),ond=$(".vf-onda");
  var frases=["Orçamento pra <b>Dona Maria</b>. Duas paredes de <b>4 por 2 e 70</b>, com massa.","Sala de <b>5 por 2 e 60</b>, uma porta, <b>parede alta</b>.","Cliente <b>Seu João</b>. Três paredes de <b>3 por 2 e 80</b>, textura."];
  var k=0;while($("#s-paywall").classList.contains("on")){
    var f=frases[k%frases.length],plain=f.replace(/<[^>]+>/g,""),t0=Date.now();ond.classList.add("on");
    for(var i=1;i<=plain.length;i++){var n=0,out="",ab=false;for(var j=0;j<f.length&&n<i;j++){if(f[j]==="<"){var e2=f.indexOf(">",j);out+=f.slice(j,e2+1);j=e2;continue}out+=f[j];n++}
      if((out.match(/<b>/g)||[]).length>(out.match(/<\/b>/g)||[]).length)out+="</b>";txt.innerHTML=out;tm.textContent="0:"+String(Math.min(59,Math.floor((Date.now()-t0)/1000)+1)).padStart(2,"0");await sleep(55)}
    ond.classList.remove("on");await sleep(2200);k++}
  vendasLoop=false;
}
var contou=false;
var ioV=("IntersectionObserver" in window)?new IntersectionObserver(function(es){es.forEach(function(e){
  if(e.target.classList.contains("v-faz")&&e.isIntersecting&&!contou){contou=true;var el=$(".vfz-v"),v=+el.getAttribute("data-v"),t0=performance.now();
    (function k(n){var p=Math.min(1,(n-t0)/1300);el.textContent=brl(v*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(k)})(t0)}
  if(e.target.id==="pwOferta")$("#vSticky").classList.toggle("esc",e.isIntersecting);
  if(e.target.classList.contains("v-hero"))$("#vSticky").classList.toggle("cedo",e.isIntersecting);
  if(e.target.classList.contains("v-sec")&&e.isIntersecting)e.target.classList.add("vis");
})},{threshold:0.2}):null;
if(ioV)$$(".v-faz,#pwOferta,.v-hero,.vendas .v-sec").forEach(function(el){ioV.observe(el)});
new MutationObserver(function(){if($("#s-paywall").classList.contains("on")){personalizar();heroFala();if(!ioV)$$(".vendas .v-sec").forEach(function(s){s.classList.add("vis")})}}).observe($("#s-paywall"),{attributes:true,attributeFilter:["class"]});

})();
