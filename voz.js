/* OrçaPintor · entrada por voz
   O pintor fala as medidas ou os preços e o app preenche os campos.
   Usa o reconhecimento de voz do próprio navegador (grátis, sem servidor).
   Sem suporte (ex.: app instalado no iPhone), abre uma caixa de texto para usar o microfone do teclado. */
(function(root){
"use strict";

/* ---------- números falados → dígitos ---------- */
var UNI={zero:0,um:1,uma:1,dois:2,duas:2,"três":3,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10,onze:11,doze:12,treze:13,catorze:14,quatorze:14,quinze:15,dezesseis:16,dezasseis:16,dezessete:17,dezoito:18,dezenove:19};
var DEZ={vinte:20,trinta:30,quarenta:40,cinquenta:50,"cinqüenta":50,sessenta:60,setenta:70,oitenta:80,noventa:90};
var CEN={cem:100,cento:100,duzentos:200,duzentas:200,trezentos:300,trezentas:300,quatrocentos:400,quatrocentas:400,quinhentos:500,quinhentas:500,seiscentos:600,seiscentas:600,setecentos:700,setecentas:700,oitocentos:800,oitocentas:800,novecentos:900,novecentas:900};
function valPalavra(w){if(w in UNI)return UNI[w];if(w in DEZ)return DEZ[w];if(w in CEN)return CEN[w];if(w==="mil")return 1000;return null}

function palavrasParaNumeros(t){
  var ws=t.split(/\s+/),out=[],i=0;
  while(i<ws.length){
    var v=valPalavra(ws[i]);
    if(v===null){out.push(ws[i]);i++;continue}
    // "um/uma" sozinho antes de porta/janela/parede/demão vira 1 normalmente
    var total=0,parcial=0,j=i,ok=false;
    while(j<ws.length){
      var w=ws[j],x=valPalavra(w);
      if(x!==null){
        if(x===1000){parcial=(parcial||1)*1000;total+=parcial;parcial=0}
        else parcial+=x;
        ok=true;j++;
        // "e" liga partes do mesmo número (vinte e cinco, cento e vinte)
        if(ws[j]==="e"&&j+1<ws.length&&valPalavra(ws[j+1])!==null){
          var prox=valPalavra(ws[j+1]);
          if((ws[j+1]==="um"||ws[j+1]==="uma")&&/^(porta|janela|parede|dem|m[ãa]o|lata|gal|camada|outra)/.test(ws[j+2]||""))break;
          var atual=parcial%1000;
          // só junta se a próxima parte for menor (vinte e cinco), senão é outro número
          if((atual>=100&&prox<100)||(atual>=20&&atual%10===0&&prox<10)||(x===1000&&prox<1000)){j++;continue}
          break;
        }
        continue;
      }
      break;
    }
    if(ok){out.push(String(total+parcial));i=j}else{out.push(ws[i]);i++}
  }
  return out.join(" ");
}

function normalizar(t){
  t=" "+String(t||"").toLowerCase()+" ";
  t=t.replace(/r\$\s*/g," ").replace(/[!?;]/g," , ");
  t=t.replace(/(\d)\.(\d{3})(?!\d)/g,"$1$2");      // 1.200 → 1200
  t=t.replace(/(\d)[.,](\d)/g,"$1#$2");            // decimal 2,70 / 2.70 → 2#70
  t=t.replace(/[.,]/g," , ").replace(/#/g,".");
  t=t.replace(/\b(x|vezes)\b/g," por ");
  t=t.replace(/\s+/g," ");
  t=palavrasParaNumeros(t.trim());
  // "2 metros e 80 centímetros" → 2.80
  t=t.replace(/\b(\d+)\s*(?:metros?|m)\s*e\s*(\d{1,2})\s*cent[ií]metros?/g,function(_,a,b){return String(parseInt(a,10)+parseInt(b,10)/100)});
  t=t.replace(/(^|\s)(\d+)\s*cent[ií]metros?/g,function(_,sp,n){return sp+String(parseFloat(n)/100)});
  // "e meio" / "metros e meio" → ,5
  t=t.replace(/(\d+(?:\.\d+)?)\s*(?:metros?|m)?\s*e\s*meio\b/g,function(_,n){return String(parseFloat(n)+0.5)});
  // "2 metros e 70" / "2 e 70" (medida) → 2.70 ; não mexe se vier "reais" depois
  t=t.replace(/(?<![\d.])(\d)\s*(?:metros?|m)?\s*e\s*(\d{1,2})\b(?!\s*(?:reais|real|conto|pila|por|x)\b)(?!\.)/g,function(_,a,b){return a+"."+(b.length===1?b+"0":b)});
  t=t.replace(/\b(\d+(?:\.\d+)?)\s*(?:metros?|m)\b(?!\s*quadrad)/g,"$1");
  return t.replace(/\s+/g," ").trim();
}

var NUM="(\\d+(?:\\.\\d+)?)";

/* ---------- medidas ---------- */
function parseMedidas(texto){
  var t=normalizar(texto),r={paredes:[],portas:null,janelas:null,servicos:[],demaos:null,cliente:"",texto:texto};
  // cliente: "cliente maria", "pra dona maria", "orçamento da maria"
  var mc=t.match(/(?:cliente|pra|para|orçamento d[ao])\s+((?:dona|seu|sr|sra|senhor|senhora)?\s*[a-zà-ú]+(?:\s+(?!de\b|por\b|com\b|e\b|parede|porta|janela|massa|selador|textura|grafiato|duas?\b|\d)[a-zà-ú]+)?)/);
  if(mc){r.cliente=mc[1].trim().split(/\s+/).map(function(w){return w.charAt(0).toUpperCase()+w.slice(1)}).join(" ")}
  // paredes: "[N] paredes de L por A" | "parede L por A" | "L por A"
  var re=new RegExp("(?:(\\d+)\\s*parede?s?\\s*(?:de|com)?\\s*)?"+NUM+"\\s*(?:de largura\\s*)?(?:por|e altura de|altura)\\s*"+NUM,"g"),m;
  while((m=re.exec(t))){
    var q=m[1]?Math.min(20,parseInt(m[1],10)):1,l=parseFloat(m[2]),a=parseFloat(m[3]);
    if(!(l>0&&a>0)||l>100||a>20)continue;
    for(var k=0;k<q;k++)r.paredes.push({l:fmtNum(l),a:fmtNum(a)});
  }
  // "largura 4 altura 2.7"
  if(!r.paredes.length){var mla=t.match(new RegExp("largura\\s*(?:de)?\\s*"+NUM+".*?altura\\s*(?:de)?\\s*"+NUM));if(mla)r.paredes.push({l:fmtNum(+mla[1]),a:fmtNum(+mla[2])})}
  var mp=t.match(/(\d+)\s*portas?\b/);if(mp)r.portas=parseInt(mp[1],10);else if(/\b(sem|nenhuma)\s+portas?\b/.test(t))r.portas=0;
  var mj=t.match(/(\d+)\s*janelas?\b/);if(mj)r.janelas=parseInt(mj[1],10);else if(/\b(sem|nenhuma)\s+janelas?\b/.test(t))r.janelas=0;
  var md=t.match(/(\d)\s*(?:dem[ãa]os?|m[ãa]os|camadas?)\b/);if(md)r.demaos=Math.min(4,Math.max(1,parseInt(md[1],10)));
  ["massa","selador","textura","grafiato"].forEach(function(s){
    var rx=new RegExp("\\b(sem|n[ãa]o)\\s+(?:\\w+\\s+)?"+s);
    if(new RegExp("\\b"+s+"\\b").test(t)&&!rx.test(t))r.servicos.push(s);
  });
  return r;
}

/* ---------- preços ---------- */
function parsePrecos(texto){
  var t=normalizar(texto).replace(/\b(\d{2,4})\s*e\s*(\d{2})\b(?!\s*(?:por|metros?|litros?))/g,"$1.$2"),r={},m;
  function pega(rx){var mm=t.match(rx);return mm?parseFloat(mm[mm.length-1]):null}
  var V="\\s*(?:a|é|e|o|de|por|custa|cobro|ta|tá|sai|fica|=|:|reais)?\\s*(?:a|o|de|por)?\\s*"+NUM;
  // mão de obra por m²
  var v=pega(new RegExp("(?:pintura|metro quadrado|m2|metro)(?:\\s*(?:da|de)?\\s*pintura)?"+V+"(?!\\s*(?:litros?|l\\b))"));
  if(v===null)v=pega(new RegExp(NUM+"\\s*(?:reais)?\\s*(?:o|por)\\s*metro"));
  if(v!==null&&v<500)r.m2_pintura=v;
  var mm2=function(s){var x=pega(new RegExp(s+"\\s*(?:no|o|por)?\\s*metro"+V));if(x===null)x=pega(new RegExp(s+V+"\\s*(?:reais)?\\s*(?:o|por)\\s*metro"));return x};
  ["massa","selador","textura","grafiato"].forEach(function(s){var x=mm2(s);if(x!==null&&x<500)r["m2_"+s]=x});
  v=pega(new RegExp("(?<!ajudante\\s)(?<!do\\s)di[áa]ria(?!\\s*do\\s*ajudante)(?:\\s*minha)?"+V));if(v!==null)r.diaria=v;
  v=pega(new RegExp("ajudante"+V));if(v===null)v=pega(new RegExp("di[áa]ria do ajudante"+V));if(v!==null)r.diaria_ajudante=v;
  v=pega(new RegExp(NUM+"\\s*(?:m2|metros quadrados|metros)?\\s*(?:por|ao|num|em um|em 1)\\s*dia"));if(v!==null&&v>=5&&v<=300)r.prod_pintura=v;
  // material
  v=pega(new RegExp("(?:lata(?:\\s*de\\s*tinta)?(?:\\s*de)?\\s*18(?:\\s*litros?)?|lat[ãa]o|balde(?:\\s*de\\s*18)?|tinta(?:\\s*de)?\\s*18(?:\\s*litros?)?)"+V));
  if(v===null){var ml=t.match(new RegExp("\\blata\\b(?!\\s*de\\s*(?:massa|selador))(?:\\s*de\\s*tinta)?"+V));if(ml)v=parseFloat(ml[ml.length-1])}
  if(v!==null&&v!==18)r.preco_lata18=v;
  v=pega(new RegExp("gal[ãa]o(?:\\s*de\\s*tinta)?(?:\\s*de)?(?:\\s*3\\.6(?:\\s*litros?)?)?"+V));if(v!==null&&v!==3.6)r.preco_galao=v;
  v=pega(new RegExp("(?:lata\\s*de\\s*)?massa(?:\\s*corrida)?(?:\\s*a\\s*lata|\\s*lata)?"+V+"(?!\\s*(?:reais)?\\s*(?:o|por|no)\\s*metro)"));if(v!==null&&r.m2_massa===undefined)r.preco_massa=v;
  v=pega(new RegExp("(?:lata\\s*de\\s*)?selador(?:\\s*a\\s*lata|\\s*lata)?"+V+"(?!\\s*(?:reais)?\\s*(?:o|por|no)\\s*metro)"));if(v!==null&&r.m2_selador===undefined)r.preco_selador=v;
  v=pega(new RegExp("(?:regi[ãa]o|cobram|concorr[êe]ncia)[^\\d]{0,30}"+NUM));if(v!==null)r.regiao_m2=v;
  v=pega(new RegExp("m[íi]nimo"+V));if(v!==null)r.nivel_min=v;
  v=pega(new RegExp("(?:premium|caprichado|completo)"+V));if(v!==null)r.nivel_prem=v;
  v=pega(new RegExp("\\bjusto"+V));if(v!==null)r.nivel_justo=v;
  return r;
}

function fmtNum(n){return String(Math.round(n*100)/100).replace(".",",")}

/* ---------- microfone ---------- */
var SR=root.SpeechRecognition||root.webkitSpeechRecognition;
function suporta(){return !!SR}
function ouvir(opts){
  // opts: onParcial(texto), onFim(texto), onErro(msg)
  if(!SR){opts.onErro&&opts.onErro("sem-suporte");return null}
  var rec=new SR();rec.lang="pt-BR";rec.interimResults=true;rec.continuous=!/Android/i.test(navigator.userAgent);rec.maxAlternatives=1;
  var final="",parcial="",silencio=null,parou=false;
  function fim(){if(parou)return;parou=true;try{rec.stop()}catch(e){}opts.onFim&&opts.onFim((final+" "+parcial).trim())}
  rec.onresult=function(ev){parcial="";for(var i=ev.resultIndex;i<ev.results.length;i++){var tx=ev.results[i][0].transcript;if(ev.results[i].isFinal)final+=" "+tx;else parcial+=tx}
    opts.onParcial&&opts.onParcial((final+" "+parcial).trim());clearTimeout(silencio);silencio=setTimeout(fim,2600)};
  rec.onerror=function(e){if(e.error==="no-speech"||e.error==="aborted"){fim();return}parou=true;opts.onErro&&opts.onErro(e.error)};
  rec.onend=function(){fim()};
  try{rec.start()}catch(e){opts.onErro&&opts.onErro("start");return null}
  silencio=setTimeout(fim,8000);
  return {parar:fim};
}

var api={normalizar:normalizar,parseMedidas:parseMedidas,parsePrecos:parsePrecos,suporta:suporta,ouvir:ouvir};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.OPVoz=api;
})(typeof window!=="undefined"?window:globalThis);
