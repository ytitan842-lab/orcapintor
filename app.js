/* OrçaPintor · v1 · tudo salvo no navegador (localStorage) */
(function(){
"use strict";
var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var CFG=window.OP_CONFIG||{};

/* ---------- armazenamento ---------- */
function load(k,d){try{var v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}

var DEF={
  nome:"",telefone:"",logo:"",modo:"",sons:true,
  m2_pintura:"",m2_massa:"",m2_selador:"",m2_textura:"",m2_grafiato:"",
  diaria:"",diaria_ajudante:"",
  preco_lata18:"",preco_galao:"",preco_massa:"",preco_selador:"",regiao_m2:"",
  rend_tinta:12,rend_massa:40,rend_selador:120,
  prod_pintura:40,prod_massa:25,prod_selador:80,prod_textura:30,prod_grafiato:20,
  area_porta:1.68,area_janela:1.2
};
var cfg=Object.assign({},DEF,load("op_cfg",{}));
var orcs=load("op_orcs",[]);
var auth=load("op_auth",null);
function saveCfg(){save("op_cfg",cfg)}

/* ---------- utilitários ---------- */
function num(v){if(v===undefined||v===null)return 0;var s=String(v).trim().replace(/\s/g,"");if(s.indexOf(",")>-1){s=s.replace(/\./g,"").replace(",",".")}var n=parseFloat(s);return isFinite(n)?n:0}
function brl(n){return (n||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"})}
function fmt(n,d){return (n||0).toLocaleString("pt-BR",{minimumFractionDigits:d===undefined?2:d,maximumFractionDigits:d===undefined?2:d})}
function esc(s){return String(s||"").replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function toast(m){var t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(t._h);t._h=setTimeout(function(){t.classList.remove("on")},2400)}
function hoje(){return new Date().toLocaleDateString("pt-BR")}
var SERV={pintura:"Pintura",massa:"Massa corrida",selador:"Selador",textura:"Textura",grafiato:"Grafiato"};

/* ---------- abertura: texto do pincel cabe em qualquer celular ---------- */
function ajustarEscrita(){$$(".escrita text").forEach(function(t){var fs=+t.getAttribute("data-fs");t.setAttribute("font-size",fs);var w=t.getComputedTextLength();if(w>248)t.setAttribute("font-size",(fs*248/w).toFixed(1))})}
try{ajustarEscrita();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(ajustarEscrita);window.addEventListener("load",ajustarEscrita)}catch(e){}

/* ---------- navegação ---------- */
var stack=[];
function show(id,noPush){
  var cur=$(".screen.on");
  if(cur&&!noPush&&cur.id!==id)stack.push(cur.id);
  $$(".screen").forEach(function(s){s.classList.toggle("on",s.id===id)});
  window.scrollTo(0,0);
}
function back(){var id=stack.pop();if(id)show(id,true)}
window.OPshow=show;
$$("[data-go]").forEach(function(b){b.addEventListener("click",function(){show(b.getAttribute("data-go"))})});
$$("[data-back]").forEach(function(b){b.addEventListener("click",back)});

/* ---------- inputs ligados à configuração ---------- */
function bindCfgInputs(scope){
  $$("[data-k]",scope).forEach(function(el){
    var k=el.getAttribute("data-k");
    if(el.type==="checkbox"){el.checked=!!cfg[k]}else{el.value=(cfg[k]===0||cfg[k])?cfg[k]:""}
    if(el._bound)return;el._bound=true;
    el.addEventListener("input",function(){
      cfg[k]=el.type==="checkbox"?el.checked:el.value;
      saveCfg();
      $$('[data-k="'+k+'"]').forEach(function(o){if(o!==el){if(o.type==="checkbox")o.checked=el.checked;else o.value=el.value}});
      var sv=$("#tSaved");if(sv){sv.classList.add("on");clearTimeout(sv._h);sv._h=setTimeout(function(){sv.classList.remove("on")},900)}
    });
  });
}

/* ---------- escolha m² x diária ---------- */
function setModo(m){
  cfg.modo=m;saveCfg();
  $$("#pModo .opt, #tModo .opt").forEach(function(o){o.classList.toggle("on",o.getAttribute("data-v")===m)});
}
$$("#pModo .opt, #tModo .opt").forEach(function(o){o.addEventListener("click",function(){setModo(o.getAttribute("data-v"))})});

/* ---------- passo 1 ---------- */
$("#btnPerfilOk").addEventListener("click",function(){
  var n=$("#pNome").value.trim();
  if(!n){toast("Coloca seu nome pra continuar 🙂");$("#pNome").focus();return}
  if(!cfg.modo){toast("Escolhe como você cobra: por m² ou por diária");return}
  cfg.nome=n;saveCfg();
  $("#boxM2").style.display=cfg.modo==="m2"?"":"none";
  $("#boxDiaria").style.display=cfg.modo==="diaria"?"":"none";
  bindCfgInputs($("#s-precos"));
  show("s-precos");
});

/* ---------- passo 2 ---------- */
$("#btnPrecosOk").addEventListener("click",function(){
  var falta=[];
  if(cfg.modo==="m2"&&!num(cfg.m2_pintura))falta.push("preço da pintura por m²");
  if(cfg.modo==="diaria"&&!num(cfg.diaria))falta.push("valor da sua diária");
  if(!num(cfg.preco_lata18)&&!num(cfg.preco_galao))falta.push("preço da tinta");
  if(falta.length){toast("Falta: "+falta.join(", "));return}
  novoOrcamento();
  show("s-medidas");
});

/* ---------- medidas ---------- */
var atual=null; // orçamento em edição
function novoOrcamento(){
  atual={id:null,cliente:"",endereco:"",paredes:[{l:"",a:""}],portas:0,janelas:0,servicos:["pintura"],demaos:2,nivel:"justo",dific:[],
    clienteMaterial:false,descPct:"",descRs:"",validade:15,obs:""};
  preencherMedidas();
}
function preencherMedidas(){
  $("#mCliente").value=atual.cliente;$("#mEndereco").value=atual.endereco;
  $("#mPortas").value=atual.portas;$("#mJanelas").value=atual.janelas;$("#mDemaos").value=atual.demaos;
  $$("#mServicos .chip").forEach(function(c){c.classList.toggle("on",atual.servicos.indexOf(c.getAttribute("data-s"))>-1)});
  if(!atual.dific)atual.dific=[];$$("#mDific .chip").forEach(function(c){c.classList.toggle("on",atual.dific.indexOf(c.getAttribute("data-d"))>-1)});
  renderParedes();
}
function renderParedes(){
  var box=$("#paredes");box.innerHTML="";
  atual.paredes.forEach(function(p,i){
    var d=document.createElement("div");d.className="parede";
    d.innerHTML='<h4>Parede '+(i+1)+'</h4>'+(atual.paredes.length>1?'<button class="rm" aria-label="Remover parede">✕</button>':'')+
      '<div class="grid2"><label>Largura (m)<input inputmode="decimal" data-f="l" value="'+esc(p.l)+'" placeholder="Ex.: 4,20"></label>'+
      '<label>Altura (m)<input inputmode="decimal" data-f="a" value="'+esc(p.a)+'" placeholder="Ex.: 2,70"></label></div>'+
      '<div class="area"></div>';
    $$("input",d).forEach(function(inp){inp.addEventListener("input",function(){p[inp.getAttribute("data-f")]=inp.value;atual._foco=i;atualizarArea()});
      inp.addEventListener("focus",function(){atual._foco=i;desenharParede()})});
    var rm=$(".rm",d);if(rm)rm.addEventListener("click",function(){atual.paredes.splice(i,1);renderParedes()});
    box.appendChild(d);
  });
  atualizarArea();
}
$("#btnAddParede").addEventListener("click",function(){atual.paredes.push({l:"",a:""});atual._foco=atual.paredes.length-1;renderParedes();
  var ins=$$("#paredes .parede:last-child input");if(ins[0])ins[0].focus()});
["mCliente","mEndereco","mPortas","mJanelas","mDemaos"].forEach(function(id){
  $("#"+id).addEventListener("input",function(){
    atual.cliente=$("#mCliente").value;atual.endereco=$("#mEndereco").value;
    atual.portas=Math.max(0,Math.round(num($("#mPortas").value)));atual.janelas=Math.max(0,Math.round(num($("#mJanelas").value)));
    atual.demaos=Math.min(4,Math.max(1,Math.round(num($("#mDemaos").value))||2));
    atualizarArea();
  });
});
$$("#mDific .chip").forEach(function(c){c.addEventListener("click",function(){
  var d=c.getAttribute("data-d");if(!atual.dific)atual.dific=[];var i=atual.dific.indexOf(d);
  if(i>-1)atual.dific.splice(i,1);else atual.dific.push(d);c.classList.toggle("on",i<0);
})});
$$("#mServicos .chip").forEach(function(c){c.addEventListener("click",function(){
  var s=c.getAttribute("data-s"),i=atual.servicos.indexOf(s);
  if(i>-1){if(atual.servicos.length===1){toast("Escolhe pelo menos um serviço");return}atual.servicos.splice(i,1)}else atual.servicos.push(s);
  c.classList.toggle("on",i===-1);
})});

function areaBruta(o){return o.paredes.reduce(function(t,p){return t+num(p.l)*num(p.a)},0)}
function areaLiquida(o){return Math.max(0,areaBruta(o)-o.portas*num(cfg.area_porta)-o.janelas*num(cfg.area_janela))}
function atualizarArea(){
  $$("#paredes .parede").forEach(function(d,i){var p=atual.paredes[i];var a=num(p.l)*num(p.a);$(".area",d).textContent=a?("= "+fmt(a)+" m²"):""});
  $("#liveArea").innerHTML="Área a pintar: <b>"+fmt(areaLiquida(atual))+" m²</b>";
  desenharParede();
}
function desenharParede(){
  var svg=$("#wallSvg");if(!svg)return;
  var i=Math.min(atual._foco||0,atual.paredes.length-1),p=atual.paredes[i]||{};
  var L=num(p.l)||4,A=num(p.a)||2.7;
  var maxW=260,maxH=140,esc=Math.min(maxW/L,maxH/A),w=L*esc,h=A*esc,x=(300-w)/2,y=170-h;
  var out='<rect x="0" y="170" width="300" height="10" fill="#24507f"/>';
  out+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="4" fill="#e9e4da" stroke="#ff7a1a" stroke-width="3"/>';
  // aberturas (desenho ilustrativo na parede em foco)
  var portas=i===0?Math.min(atual.portas,2):0,jan=i===0?Math.min(atual.janelas,3):0;
  var px=x+12;
  for(var k=0;k<portas;k++){var pw=0.8*esc,ph=Math.min(2.1*esc,h-6);out+='<rect x="'+px+'" y="'+(170-ph)+'" width="'+pw+'" height="'+ph+'" fill="#8a5a33"/><circle cx="'+(px+pw-6)+'" cy="'+(170-ph/2)+'" r="2.5" fill="#ffd27a"/>';px+=pw+10}
  for(var j=0;j<jan;j++){var jw=1.2*esc,jh=Math.min(1*esc,h/2);if(px+jw>x+w-6)break;out+='<rect x="'+px+'" y="'+(y+h*0.25)+'" width="'+jw+'" height="'+jh+'" fill="#9fd3ff" stroke="#fff" stroke-width="2"/>';px+=jw+10}
  out+='<text x="150" y="'+(y-6)+'" text-anchor="middle" fill="#ffa04d" font-size="13" font-weight="800">'+fmt(L)+' m</text>';
  out+='<text x="'+(x-6)+'" y="'+(y+h/2)+'" text-anchor="end" fill="#ffa04d" font-size="13" font-weight="800">'+fmt(A)+' m</text>';
  out+='<text x="150" y="'+(y+h/2+5)+'" text-anchor="middle" fill="#0f2a47" font-size="14" font-weight="900">Parede '+(i+1)+'</text>';
  svg.setAttribute("viewBox","-40 0 380 182");svg.innerHTML=out;
}

/* ---------- cálculo ---------- */
/* níveis de preço: mínimo / justo / premium (preços do próprio pintor) */
function niveis(){
  var d=cfg.modo==="diaria",base=num(d?cfg.diaria:cfg.m2_pintura);
  var mn=num(d?cfg.diaria_min:cfg.m2_pintura_min),pr=num(d?cfg.diaria_prem:cfg.m2_pintura_prem);
  return {base:base,unid:d?"/dia":"/m²",
    min:{v:mn||Math.round(base*0.8*2)/2,sug:!mn},justo:{v:base,sug:false},prem:{v:pr||Math.round(base*1.4*2)/2,sug:!pr}};
}
var DIF_NOME={alta:"parede alta",ruim:"parede ruim",detalhe:"recorte e detalhe",mobilia:"casa com móveis",pressa:"pressa"},DIF_PADRAO={alta:15,ruim:15,detalhe:10,mobilia:10,pressa:15};
function pctDif(k){var v=cfg["dif_"+k];return (v===undefined||v==="")?DIF_PADRAO[k]:num(v)}
function diaMinimo(){var g=num(cfg.custo_mes)+num(cfg.meta_mes),d=num(cfg.dias_mes)||22;return g>0?g/d:0}
function fatorNivel(o){var n=niveis();if(!n.base||!o.nivel||o.nivel==="justo")return 1;return n[o.nivel].v/n.base}
function calcular(o){
  var area=areaLiquida(o),r={area:area,itens:[],material:0,maoObra:0,dias:0};
  // tinta
  var litros=area*o.demaos/Math.max(0.1,num(cfg.rend_tinta));
  var p18=num(cfg.preco_lata18),pg=num(cfg.preco_galao),n18=0,ng=0;
  if(litros>0){
    if(!p18&&pg){ng=Math.ceil(litros/3.6)}
    else if(p18&&!pg){n18=Math.ceil(litros/18)}
    else{n18=Math.floor(litros/18);var resto=litros-n18*18;if(resto>0.01){var g=Math.ceil(resto/3.6);if(g*pg<p18)ng=g;else n18+=1}}
  }
  var custoTinta=n18*p18+ng*pg;
  r.tinta={litros:litros,n18:n18,ng:ng,custo:custoTinta};
  r.material+=custoTinta;
  var tintaTxt=[];if(n18)tintaTxt.push(n18+(n18>1?" latas":" lata")+" 18 L");if(ng)tintaTxt.push(ng+(ng>1?" galões":" galão")+" 3,6 L");
  if(litros>0)r.itens.push({t:"Tinta ("+fmt(litros,1)+" L · "+tintaTxt.join(" + ")+")",v:custoTinta,mat:true});
  if(o.servicos.indexOf("massa")>-1){var lm=Math.ceil(area/Math.max(1,num(cfg.rend_massa)));var cm=lm*num(cfg.preco_massa);r.material+=cm;r.itens.push({t:"Massa corrida ("+lm+(lm>1?" latas)":" lata)"),v:cm,mat:true,np:!num(cfg.preco_massa)})}
  if(o.servicos.indexOf("selador")>-1){var ls=Math.ceil(area/Math.max(1,num(cfg.rend_selador)));var cs=ls*num(cfg.preco_selador);r.material+=cs;r.itens.push({t:"Selador ("+ls+(ls>1?" latas)":" lata)"),v:cs,mat:true,np:!num(cfg.preco_selador)})}
  // prazo
  var diasExatos=o.servicos.reduce(function(t,s){return t+area/Math.max(1,num(cfg["prod_"+s]))},0);
  r.dias=area>0?Math.max(1,Math.ceil(diasExatos*2)/2):0;
  // mão de obra
  if(cfg.modo==="diaria"){
    var dCob=Math.ceil(r.dias),mo=dCob*num(cfg.diaria)*fatorNivel(o);
    r.itens.push({t:"Mão de obra ("+dCob+(dCob>1?" diárias":" diária")+")",v:mo});
    if(num(cfg.diaria_ajudante)>0){var aj=dCob*num(cfg.diaria_ajudante);mo+=aj;r.ajudante=aj;r.itens.push({t:"Ajudante ("+dCob+(dCob>1?" diárias":" diária")+")",v:aj})}
    r.maoObra=mo;
  }else{
    var fN=fatorNivel(o);o.servicos.forEach(function(s){var pm=num(cfg["m2_"+s])*fN;var v=area*pm;r.maoObra+=v;r.itens.push({t:SERV[s]+(pm?" ("+fmt(area)+" m² × "+brl(pm)+")":""),v:v,np:!pm})});
  }
  var dif=(o.dific||[]).filter(function(k){return DIF_NOME[k]});
  if(dif.length&&r.maoObra>0){var pc=dif.reduce(function(t,k){return t+pctDif(k)},0);if(pc>0){var base=r.maoObra-(r.ajudante||0),ajD=base*pc/100;
    r.itens.push({t:"Ajuste da obra (+"+fmt(pc,pc%1?1:0)+"%: "+dif.map(function(k){return DIF_NOME[k]}).join(", ")+")",v:ajD});r.maoObra+=ajD;r.ajusteObra=ajD}}
  r.subtotal=r.maoObra+(o.clienteMaterial?0:r.material);
  var dPct=Math.min(100,Math.max(0,num(o.descPct))),dRs=Math.max(0,num(o.descRs));
  r.desconto=Math.min(r.subtotal,r.subtotal*dPct/100+dRs);
  r.total=Math.max(0,r.subtotal-r.desconto);
  r.m2MaoObra=area?r.maoObra/area:0;
  return r;
}

var res=null;
$("#btnCalcular").addEventListener("click",function(){
  atual.cliente=$("#mCliente").value.trim();atual.endereco=$("#mEndereco").value.trim();
  if(areaLiquida(atual)<=0){toast("Coloca a largura e a altura de pelo menos uma parede");return}
  mostrarResultado(true);
});
function renderNiveis(){
  var box=$("#rNiveis"),n=niveis();if(!box)return;if(!n.base){box.innerHTML="";return}
  if(!atual.nivel)atual.nivel="justo";
  var max=n.prem.v||1,nomes={min:["Mínimo","o mais baixo"],justo:["Justo","seu preço normal"],prem:["Premium","caprichado"]};
  box.innerHTML='<p class="nv-t">Quanto cobrar? <small>toque pra mudar</small></p>'+["min","justo","prem"].map(function(k){
    return '<button class="nv'+(atual.nivel===k?' sel':'')+'" data-n="'+k+'"><span class="nv-n"><b>'+nomes[k][0]+'</b><small>'+nomes[k][1]+(n[k].sug?' · sugestão':'')+'</small></span>'+
      '<span class="nv-bar"><i style="width:'+Math.max(12,Math.round(n[k].v/max*100))+'%"></i></span><span class="nv-v">'+brl(n[k].v)+'<small>'+n.unid+'</small></span></button>'}).join("")+
    (n.min.sug||n.prem.sug?'<p class="nv-h">Mínimo e premium são sugestões (−20% e +40%). Ajuste em Preços.</p>':'');
  $$(".nv",box).forEach(function(b){b.addEventListener("click",function(){
    var antes=res?res.total:0;atual.nivel=b.getAttribute("data-n");mostrarResultado(false);
    var depois=res.total,el=$("#rTotal"),t0=performance.now();
    (function k(now){var p=Math.min(1,(now-t0)/500);el.textContent=brl(antes+(depois-antes)*p);if(p<1)requestAnimationFrame(k)})(t0);
    el.classList.remove("bump");void el.offsetWidth;el.classList.add("bump");
  })});
}
function renderMinimo(){
  var box=$("#rMinimo"),min=diaMinimo();if(!box)return;
  if(!min||!res||!res.dias){box.innerHTML="";return}
  var ganho=(res.maoObra-(res.ajudante||0)-res.desconto)/res.dias,ok=ganho>=min;
  box.innerHTML='<div class="minbox '+(ok?'ok':'ruim')+'">'+(ok?'✅ Esse orçamento paga <b>'+brl(ganho)+' por dia</b>. Acima do seu mínimo de '+brl(min)+'.':
    '⚠️ Esse orçamento paga só <b>'+brl(ganho)+' por dia</b>. Seu mínimo é <b>'+brl(min)+'</b>. Suba o nível, marque a dificuldade ou tire o desconto.')+'</div>';
}
function mostrarResultado(anim){
  res=calcular(atual);renderNiveis();setTimeout(renderMinimo,0);
  $("#rTitulo").textContent=atual.cliente?("Orçamento de "+atual.cliente):"Orçamento pronto!";
  $("#rSub").textContent=fmt(res.area)+" m² · "+atual.servicos.map(function(s){return SERV[s]}).join(", ")+" · "+atual.demaos+(atual.demaos>1?" demãos":" demão");
  $("#rTotal").textContent=brl(res.total);
  $("#rTotalObs").textContent=atual.clienteMaterial?"Só mão de obra · o cliente compra o material":(res.desconto?("Já com desconto de "+brl(res.desconto)):"Mão de obra + material");
  var h='<div class="row"><span>Área a pintar</span><b>'+fmt(res.area)+' m²</b></div>'+
    '<div class="row"><span>Prazo estimado</span><b>'+fmt(res.dias,res.dias%1?1:0)+(res.dias>1?" dias":" dia")+'</b></div>';
  var semPreco=[];
  res.itens.forEach(function(it){if(it.np)semPreco.push(it.t.split(" (")[0]);h+='<div class="row"><span>'+esc(it.t)+(it.mat&&atual.clienteMaterial?' <i>(cliente compra)</i>':'')+'</span><b'+(it.np?' style="color:#ffa04d"':'')+'>'+(it.np?'sem preço':brl(it.v))+'</b></div>'});
  h+='<div class="row"><span>Mão de obra</span><b>'+brl(res.maoObra)+'</b></div>';
  h+='<div class="row"><span>Material</span><b>'+brl(res.material)+'</b></div>';
  if(res.desconto)h+='<div class="row"><span>Desconto</span><b>− '+brl(res.desconto)+'</b></div>';
  $("#rRows").innerHTML=h;
  var reg=num(cfg.regiao_m2),rb=$("#rRegiao");
  if(reg>0&&res.area>0){
    var meu=res.m2MaoObra,dif=(meu-reg)/reg*100;
    rb.innerHTML='<div class="regiao">📍 Sua mão de obra saiu a <b>'+brl(meu)+'/m²</b>. Na sua região você disse que cobram <b>'+brl(reg)+'/m²</b> ('+(dif>=0?"+":"")+fmt(dif,0)+'%).</div>';
  }else rb.innerHTML="";
  $("#aClienteMaterial").checked=atual.clienteMaterial;$("#aDescPct").value=atual.descPct;$("#aDescRs").value=atual.descRs;
  $("#aValidade").value=atual.validade;$("#aObs").value=atual.obs;
  if($(".screen.on").id!=="s-resultado")show("s-resultado");
  if(anim&&semPreco.length)setTimeout(function(){toast("Sem preço: "+semPreco.join(", ")+". Coloca o valor em Preços pra entrar no total.")},900);
  if(anim){var m=$("#medal");m.classList.remove("pop");void m.offsetWidth;m.classList.add("pop");som()}
}
["aClienteMaterial","aDescPct","aDescRs","aValidade","aObs"].forEach(function(id){
  $("#"+id).addEventListener("input",function(){
    atual.clienteMaterial=$("#aClienteMaterial").checked;atual.descPct=$("#aDescPct").value;atual.descRs=$("#aDescRs").value;
    atual.validade=Math.max(1,Math.round(num($("#aValidade").value))||15);atual.obs=$("#aObs").value;
    if(id!=="aObs"&&id!=="aValidade")mostrarResultado(false);
  });
});

function som(){
  if(!cfg.sons)return;
  try{var C=window.AudioContext||window.webkitAudioContext;var c=new C();[523,659,784].forEach(function(f,i){var o=c.createOscillator(),g=c.createGain();o.frequency.value=f;o.type="triangle";g.gain.setValueAtTime(.0001,c.currentTime+i*.12);g.gain.exponentialRampToValueAtTime(.18,c.currentTime+i*.12+.02);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+i*.12+.3);o.connect(g);g.connect(c.destination);o.start(c.currentTime+i*.12);o.stop(c.currentTime+i*.12+.32)})}catch(e){}
}

/* ---------- funil: PDF bloqueado ---------- */
$("#btnVerPdf").addEventListener("click",function(){
  save("op_free_used",true);
  var fr=JSON.parse(JSON.stringify(atual));delete fr._foco;save("op_free_orc",{id:String(Date.now()),cliente:fr.cliente,data:hoje(),ts:Date.now(),area:res.area,total:res.total,dados:fr});
  $("#pdfFake").innerHTML='<h4>'+esc(cfg.nome||"Seu nome")+'</h4><p>Orçamento para '+esc(atual.cliente||"Cliente")+'</p><div class="l"></div><div class="l" style="width:70%"></div>'+
    '<p><b>Área:</b> '+fmt(res.area)+' m²</p><p><b>Prazo:</b> '+fmt(res.dias,res.dias%1?1:0)+(res.dias>1?' dias':' dia')+'</p><div class="l"></div><div class="l" style="width:60%"></div><p style="font-size:18px"><b>Total: '+brl(res.total)+'</b></p><div class="l"></div>';
  show("s-paywall");
});
$("#planoVitalicio").href=CFG.checkoutVitalicio||"#";
$("#planoMensal").href=CFG.checkoutMensal||"#";
$$("#planoVitalicio,#planoMensal").forEach(function(a){a.addEventListener("click",function(e){if(a.getAttribute("href")==="#"){e.preventDefault();toast("Checkout em breve 😉")}})});

/* ---------- login ---------- */
function irLogin(){$("#lErr").textContent="";show("s-login")}
$("#btnJaComprei").addEventListener("click",irLogin);
$("#btnJaComprei2").addEventListener("click",irLogin);
function sha256(t){return crypto.subtle.digest("SHA-256",new TextEncoder().encode(t)).then(function(b){return Array.prototype.map.call(new Uint8Array(b),function(x){return ("0"+x.toString(16)).slice(-2)}).join("")})}
$("#btnLogin").addEventListener("click",function(){
  var e=$("#lEmail").value.trim().toLowerCase();
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)){$("#lErr").textContent="Digita um e-mail válido";return}
  sha256(e).then(function(h){
    if((CFG.emailsLiberados||[]).indexOf(h)>-1){auth={email:e,em:Date.now()};save("op_auth",auth);entrarApp()}
    else $("#lErr").textContent="Ops, não achei esse e-mail. Confere se é o mesmo da compra ou chama no suporte.";
  }).catch(function(){$("#lErr").textContent="Seu navegador bloqueou a verificação. Tenta pelo Chrome."});
});

/* ---------- app completo ---------- */
function entrarApp(){
  document.body.classList.add("mode-app");
  stack=[];
  show("s-app",true);
  bindCfgInputs($("#s-app"));
  setModo(cfg.modo||"m2");
  if(cfg.logo){$("#tLogoPrev").src=cfg.logo;$("#tLogoPrev").style.display="block"}
  $("#appUser").textContent=auth?auth.email:"";
  var fr=load("op_free_orc",null);if(fr){if(!orcs.some(function(o){return o.id===fr.id})){orcs.unshift(fr);save("op_orcs",orcs)}localStorage.removeItem("op_free_orc")}
  abrirTab("t-inicio");
}
function abrirTab(id){
  $$(".tab").forEach(function(t){t.classList.toggle("on",t.id===id)});
  $$(".tabbar button").forEach(function(b){b.classList.toggle("on",b.getAttribute("data-tab")===id)});
  if(id==="t-inicio")renderInicio();if(id==="t-historico")renderHistorico();if(id==="t-clientes")renderClientes();if(id==="t-tinta")calcTinta();
  window.scrollTo(0,0);
}
$$(".tabbar button").forEach(function(b){b.addEventListener("click",function(){abrirTab(b.getAttribute("data-tab"))})});

function itemHtml(o){return '<div class="item" data-id="'+o.id+'"><div><b>'+esc(o.cliente||"Sem nome")+'</b><small>'+esc(o.data)+' · '+fmt(o.area)+' m²</small></div><div class="v">'+brl(o.total)+'</div><button class="del" aria-label="Apagar">🗑</button></div>'}
function bindItens(box){
  $$(".item",box).forEach(function(el){
    el.addEventListener("click",function(e){
      var id=el.getAttribute("data-id"),o=orcs.filter(function(x){return x.id===id})[0];if(!o)return;
      if(e.target.classList.contains("del")){if(confirm("Apagar o orçamento de "+(o.cliente||"sem nome")+"?")){orcs=orcs.filter(function(x){return x.id!==id});save("op_orcs",orcs);el.remove();renderInicio()}return}
      atual=JSON.parse(JSON.stringify(o.dados));atual.id=o.id;preencherMedidas();stack=["s-app"];mostrarResultado(false);
    });
  });
}
function renderInicio(){
  $("#iNome").textContent=(cfg.nome||"pintor").split(" ")[0];
  var m=new Date().getMonth(),y=new Date().getFullYear();
  var doMes=orcs.filter(function(o){var d=new Date(o.ts);return d.getMonth()===m&&d.getFullYear()===y});
  $("#iQtd").textContent=doMes.length;
  $("#iTotal").textContent=brl(doMes.reduce(function(t,o){return t+o.total},0));
  var box=$("#iUltimos");box.innerHTML=orcs.length?orcs.slice(0,5).map(itemHtml).join(""):'<p class="empty">Nenhum orçamento salvo ainda.</p>';bindItens(box);
}
function renderHistorico(filtro){
  var q=(filtro!==undefined?filtro:$("#hBusca").value).toLowerCase();
  var l=orcs.filter(function(o){return !q||(o.cliente||"").toLowerCase().indexOf(q)>-1});
  var box=$("#hLista");box.innerHTML=l.length?l.map(itemHtml).join(""):'<p class="empty">Nada por aqui.</p>';bindItens(box);
}
$("#hBusca").addEventListener("input",function(){renderHistorico()});
function renderClientes(){
  var map={};orcs.forEach(function(o){var k=(o.cliente||"Sem nome").trim();if(!map[k])map[k]={n:0,t:0,ult:o.data};map[k].n++;map[k].t+=o.total});
  var ks=Object.keys(map);
  var box=$("#cLista");box.innerHTML=ks.length?ks.map(function(k){var c=map[k];return '<div class="item" data-c="'+esc(k)+'"><div><b>'+esc(k)+'</b><small>'+c.n+(c.n>1?" orçamentos":" orçamento")+' · último em '+esc(c.ult)+'</small></div><div class="v">'+brl(c.t)+'</div></div>'}).join(""):'<p class="empty">Os clientes aparecem aqui quando você salvar orçamentos.</p>';
  $$(".item",box).forEach(function(el){el.addEventListener("click",function(){abrirTab("t-historico");$("#hBusca").value=el.getAttribute("data-c");renderHistorico()})});
}
$("#btnNovo").addEventListener("click",function(){novoOrcamento();stack=["s-app"];show("s-medidas",true)});
$("#btnVoltarApp").addEventListener("click",function(){stack=[];show("s-app",true);abrirTab("t-inicio")});

$("#btnSalvar").addEventListener("click",function(){
  var r=calcular(atual),d=JSON.parse(JSON.stringify(atual));delete d._foco;
  var reg={id:atual.id||String(Date.now()),cliente:atual.cliente,data:hoje(),ts:Date.now(),area:r.area,total:r.total,dados:d};
  var i=orcs.findIndex(function(o){return o.id===reg.id});
  if(i>-1)orcs[i]=reg;else orcs.unshift(reg);
  atual.id=reg.id;save("op_orcs",orcs);toast("Orçamento salvo ✓");
});

/* ---------- PDF ---------- */
function montarPdf(){
  var r=calcular(atual);
  var head='<div class="p-head"><div>'+(cfg.logo?'<img src="'+cfg.logo+'" alt="">':'<h1>'+esc(cfg.nome||"")+'</h1>')+'</div><div class="p-cont">'+(cfg.logo?'<b>'+esc(cfg.nome||"")+'</b><br>':'')+(cfg.telefone?'WhatsApp: '+esc(cfg.telefone)+'<br>':'')+'Data: '+hoje()+'</div></div>';
  var rows='<tr><td>Área a pintar</td><td>'+fmt(r.area)+' m²</td></tr><tr><td>Serviços</td><td>'+atual.servicos.map(function(s){return SERV[s]}).join(", ")+' · '+atual.demaos+(atual.demaos>1?" demãos":" demão")+'</td></tr><tr><td>Prazo estimado</td><td>'+fmt(r.dias,r.dias%1?1:0)+(r.dias>1?" dias":" dia")+'</td></tr>';
  var mo='',mat='';
  r.itens.forEach(function(it){if(it.np&&!it.mat)return;var l='<tr><td>'+esc(it.t)+'</td><td>'+(it.mat&&atual.clienteMaterial?'por conta do cliente':(it.np?'a combinar':brl(it.v)))+'</td></tr>';if(it.mat)mat+=l;else mo+=l});
  var html=head+'<h2 class="p-title">Orçamento de pintura</h2><p><b>Cliente:</b> '+esc(atual.cliente||"-")+(atual.endereco?'<br><b>Local:</b> '+esc(atual.endereco):'')+'</p>'+
    '<table class="p-tab">'+rows+'</table><h3 class="p-title">Mão de obra</h3><table class="p-tab">'+mo+'</table>'+
    '<h3 class="p-title">Material'+(atual.clienteMaterial?' (o cliente compra)':'')+'</h3><table class="p-tab">'+mat+'</table>'+
    (r.desconto?'<table class="p-tab"><tr><td>Subtotal</td><td>'+brl(r.subtotal)+'</td></tr><tr><td>Desconto</td><td>− '+brl(r.desconto)+'</td></tr></table>':'')+
    '<div class="p-total"><span>TOTAL</span><span>'+brl(r.total)+'</span></div>'+
    '<div class="p-obs">Orçamento válido por '+atual.validade+' dias.'+(atual.obs?'<br>'+esc(atual.obs).replace(/\n/g,"<br>"):'')+'</div>'+
    '<div class="p-foot">Feito com OrçaPintor</div>';
  $("#pdf").innerHTML=html;
}
$("#btnPdf").addEventListener("click",function(){montarPdf();toast("Escolha \"Salvar como PDF\"");setTimeout(function(){window.print()},400)});
$("#btnWhats").addEventListener("click",function(){
  var r=calcular(atual);
  var t="*Orçamento de pintura*"+(cfg.nome?" · "+cfg.nome:"")+"\n"+
    "Cliente: "+(atual.cliente||"-")+"\n"+(atual.endereco?"Local: "+atual.endereco+"\n":"")+
    "Área: "+fmt(r.area)+" m²\nServiços: "+atual.servicos.map(function(s){return SERV[s]}).join(", ")+"\n"+
    "Prazo: "+fmt(r.dias,r.dias%1?1:0)+(r.dias>1?" dias":" dia")+"\n"+
    "Mão de obra: "+brl(r.maoObra)+"\n"+(atual.clienteMaterial?"Material: por conta do cliente\n":"Material: "+brl(r.material)+"\n")+
    (r.desconto?"Desconto: − "+brl(r.desconto)+"\n":"")+
    "*Total: "+brl(r.total)+"*\nVálido por "+atual.validade+" dias."+(atual.obs?"\n"+atual.obs:"");
  window.open("https://wa.me/?text="+encodeURIComponent(t),"_blank");
});

/* ---------- logo ---------- */
$("#tLogo").addEventListener("change",function(){
  var f=this.files&&this.files[0];if(!f)return;
  var rd=new FileReader();rd.onload=function(){var img=new Image();img.onload=function(){var s=Math.min(1,320/Math.max(img.width,img.height));var c=document.createElement("canvas");c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext("2d").drawImage(img,0,0,c.width,c.height);cfg.logo=c.toDataURL("image/png");saveCfg();$("#tLogoPrev").src=cfg.logo;$("#tLogoPrev").style.display="block";toast("Logo salvo ✓")};img.src=rd.result};rd.readAsDataURL(f);
});

/* ---------- calculadora de tinta ---------- */
function calcTinta(){
  var a=num($("#ctArea").value),d=Math.max(1,Math.round(num($("#ctDemaos").value))||2);
  var o={paredes:[{l:a,a:1}],portas:0,janelas:0,servicos:["pintura"],demaos:d};
  var r=calcular(o),t=r.tinta;
  $("#ctRes").innerHTML=a?('<div class="row"><span>Tinta necessária</span><b>'+fmt(t.litros,1)+' L</b></div><div class="row"><span>Comprar</span><b>'+(t.n18?t.n18+" lata(s) 18 L":"")+(t.n18&&t.ng?" + ":"")+(t.ng?t.ng+" galão(ões) 3,6 L":"")+'</b></div><div class="row"><span>Custo</span><b>'+brl(t.custo)+'</b></div><div class="row"><span>Rendimento usado</span><b>'+fmt(num(cfg.rend_tinta),1)+' m²/L por demão</b></div>'):'<p class="empty">Digite a área pra calcular.</p>';
}
["ctArea","ctDemaos"].forEach(function(id){$("#"+id).addEventListener("input",calcTinta)});

/* ---------- instalar / sair ---------- */
var deferred=null;
window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();deferred=e});
$("#btnInstalar").addEventListener("click",function(){
  if(deferred){deferred.prompt();deferred=null}
  else toast("No iPhone: Compartilhar → Adicionar à Tela de Início. No Android: menu ⋮ → Adicionar à tela inicial.");
});
$("#btnSair").addEventListener("click",function(){if(confirm("Sair do app neste celular?")){localStorage.removeItem("op_auth");auth=null;document.body.classList.remove("mode-app");stack=[];show("s-abertura",true)}});
if("serviceWorker" in navigator){window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){})})}


/* ---------- voz: falar medidas e preços ---------- */
var CAMPO_NOME={m2_pintura_min:"mínimo",m2_pintura_prem:"premium",diaria_min:"diária mínima",diaria_prem:"diária premium",m2_pintura:"pintura/m²",m2_massa:"massa/m²",m2_selador:"selador/m²",m2_textura:"textura/m²",m2_grafiato:"grafiato/m²",diaria:"diária",diaria_ajudante:"ajudante",prod_pintura:"m² por dia",preco_lata18:"lata 18 L",preco_galao:"galão",preco_massa:"massa (lata)",preco_selador:"selador (lata)",regiao_m2:"região"};
function vnum(v){return String(Math.round(v*100)/100).replace(".",",")}
function piscar(el){if(!el)return;el.classList.remove("preenchido");void el.offsetWidth;el.classList.add("preenchido")}
function aplicarPrecos(texto,box){
  var r=window.OPVoz.parsePrecos(texto),ks=Object.keys(r);
  if(!ks.length){toast("Não peguei nenhum preço. Tenta: \"pintura 15 reais o metro, lata 420\"");return}
  var dmode=cfg.modo==="diaria";if("nivel_min" in r){r[dmode?"diaria_min":"m2_pintura_min"]=r.nivel_min;delete r.nivel_min}
  if("nivel_prem" in r){r[dmode?"diaria_prem":"m2_pintura_prem"]=r.nivel_prem;delete r.nivel_prem}
  if("nivel_justo" in r){if(!(dmode?"diaria":"m2_pintura" in r))r[dmode?"diaria":"m2_pintura"]=r.nivel_justo;delete r.nivel_justo}
  ks=Object.keys(r);
  ks.forEach(function(k){cfg[k]=vnum(r[k])});saveCfg();
  $$("[data-k]").forEach(function(el){var k=el.getAttribute("data-k");if(k in r){el.value=cfg[k];piscar(el)}});
  toast("Preenchi: "+ks.map(function(k){return CAMPO_NOME[k]+" "+cfg[k]}).join(" · "));
}
function aplicarMedidas(texto){
  var r=window.OPVoz.parseMedidas(texto),feito=[];
  if(r.paredes.length){
    var vazias=atual.paredes.every(function(p){return !num(p.l)&&!num(p.a)});
    atual.paredes=vazias?r.paredes:atual.paredes.concat(r.paredes);
    feito.push(r.paredes.length+(r.paredes.length>1?" paredes":" parede"));
  }
  if(r.portas!==null){atual.portas=r.portas;feito.push(r.portas+(r.portas===1?" porta":" portas"))}
  if(r.janelas!==null){atual.janelas=r.janelas;feito.push(r.janelas+(r.janelas===1?" janela":" janelas"))}
  if(r.demaos!==null){atual.demaos=r.demaos;feito.push(r.demaos+(r.demaos>1?" demãos":" demão"))}
  r.servicos.forEach(function(sv){if(atual.servicos.indexOf(sv)<0)atual.servicos.push(sv)});
  if(r.servicos.length)feito.push(r.servicos.map(function(x){return SERV[x]}).join(", "));
  if(r.cliente){atual.cliente=r.cliente;feito.push("cliente "+r.cliente)}
  if(!feito.length){toast("Não entendi as medidas. Tenta: \"parede de 4 por 2 e 70, uma porta\"");return}
  preencherMedidas();atualizarArea();
  $$("#paredes input,#mPortas,#mJanelas,#mDemaos,#mCliente").forEach(piscar);
  toast("Entendi: "+feito.join(" · "));
}
var vozAtiva=null,vozCallback=null;
function abrirModalVoz(cb){vozCallback=cb;$("#vozTexto").value="";$("#vozModal").hidden=false;setTimeout(function(){$("#vozTexto").focus()},80)}
$("#vozUsar").addEventListener("click",function(){var t=$("#vozTexto").value.trim();$("#vozModal").hidden=true;if(t&&vozCallback)vozCallback(t)});
$("#vozCancelar").addEventListener("click",function(){$("#vozModal").hidden=true});
$$(".voz").forEach(function(box){
  var tipo=box.getAttribute("data-voz"),btn=$(".btn-voz",box),lbl=$(".lbl",box),txt=$(".voz-txt",box),lblOrig=lbl.textContent;
  function aplicar(t){txt.textContent="“"+t+"”";if(tipo==="medidas")aplicarMedidas(t);else aplicarPrecos(t,box)}
  function reset(){btn.classList.remove("on");lbl.textContent=lblOrig;vozAtiva=null}
  btn.addEventListener("click",function(){
    if(vozAtiva){vozAtiva.parar();return}
    if(!window.OPVoz||!window.OPVoz.suporta()){abrirModalVoz(aplicar);return}
    btn.classList.add("on");lbl.textContent="Ouvindo… pode falar";txt.textContent="";
    vozAtiva=window.OPVoz.ouvir({
      onParcial:function(t){txt.textContent=t;lbl.textContent="Ouvindo… toque pra terminar"},
      onFim:function(t){reset();if(t)aplicar(t);else toast("Não ouvi nada. Toca no 🎤 e fala de novo")},
      onErro:function(e){reset();
        if(e==="not-allowed"||e==="service-not-allowed")toast("Libera o microfone pro site nas configurações do navegador");
        abrirModalVoz(aplicar)}
    });
    if(!vozAtiva)reset();
  });
});


/* ---------- respostas pro "tá caro" ---------- */
var CARO=[
 "Entendo! Esse valor é porque eu faço o serviço completo: proteção dos móveis e do piso, preparo da parede e limpeza no final. Prefere que eu te explique item por item?",
 "Posso te mostrar onde está cada parte do valor: material, mão de obra e o tempo da obra. Tá tudo no PDF que te mandei. Quer que eu ajuste alguma coisa?",
 "Se ficar pesado agora, consigo dividir: uma parte no começo e o resto na entrega. Assim fica melhor pra você?",
 "Uma opção pra baixar o valor é você mesmo comprar o material e eu cobrar só a mão de obra. Quer que eu refaça o orçamento assim?",
 "Consigo baixar se a gente tirar algum cômodo agora e fazer depois. Qual parte é mais importante pra você começar?",
 "Trabalho com tinta de qualidade porque dura muito mais. Tinta barata descasca e você acaba gastando de novo em pouco tempo.",
 "Pode pegar outros orçamentos sim, é normal! Só repara se estão incluindo massa, preparo e duas demãos, porque é isso que faz o acabamento ficar bonito.",
 "Esse é o meu preço justo pra entregar bem feito e no prazo. Prefiro te passar o valor certo agora do que aparecer cobrando a mais no meio da obra.",
 "O valor inclui garantia: se aparecer qualquer defeito no acabamento, eu volto e arrumo sem custo.",
 "Se você fechar até sexta, consigo começar já na semana que vem. Quer que eu reserve a data pra você?",
 "Me fala quanto você tinha pensado em investir que eu vejo o que dá pra fazer dentro desse valor, sem estragar o acabamento.",
 "Sem problema! Fica com o orçamento. Ele vale por 15 dias. Se decidir, é só me chamar aqui que eu encaixo na agenda."
];
function abrirCaro(){
  var tel="";var box=$("#caroLista");
  box.innerHTML=CARO.map(function(t,i){return '<div class="caro-item"><p>'+esc(t)+'</p><div><button class="caro-cp" data-i="'+i+'">📋 Copiar</button><a class="caro-zap" target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent(t)+'">💬 Mandar</a></div></div>'}).join("");
  $$(".caro-cp",box).forEach(function(b){b.addEventListener("click",function(){var t=CARO[+b.getAttribute("data-i")];
    (navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t):Promise.reject()).then(function(){toast("Copiado ✓")},function(){toast("Segura no texto pra copiar")})})});
  $("#caroModal").hidden=false;
}
$("#btnTaCaro").addEventListener("click",abrirCaro);
$("#caroFechar").addEventListener("click",function(){$("#caroModal").hidden=true});
/* mínimo no painel de preços */
function atualizarMinDia(){var el=$("#tMinDia");if(!el)return;var m=diaMinimo();el.innerHTML=m?('Seu dia mínimo: <b>'+brl(m)+'</b>'):'Preencha pra ver o seu dia mínimo.'}
["custo_mes","meta_mes","dias_mes"].forEach(function(k){$$('[data-k="'+k+'"]').forEach(function(el){el.addEventListener("input",function(){setTimeout(atualizarMinDia,0)})})});
atualizarMinDia();

/* ---------- início ---------- */
if(cfg.nome)$("#pNome").value=cfg.nome;
if(cfg.modo)setModo(cfg.modo);
if(auth)entrarApp();else show("s-abertura",true);
})();
