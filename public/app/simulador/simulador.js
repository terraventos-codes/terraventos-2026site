/* Simulador de retorno: cinco jeitos de comprar no litoral (terreno para guardar, segunda casa, casa para Airbnb, bangalôs, pousada).
   Inspirado na planilha de viabilidade da Terra Ventos (yield = resultado ÷ investimento, payback, retorno ao ano), do lado de quem compra.
   Os valores iniciais vêm dos dados de mercado (mercado.js); a pessoa pode mudar todos. Nada é enviado ao servidor. */
(async()=>{'use strict';
const {$,esc,nf,rs,curto,pct,data,carrega,referencia,diaria,ocupacao,tir}=window.Mercado;
await window.Porta;
let D;try{D=await carrega()}catch(e){$('#sCorpo').innerHTML='<p class="veredito">Não foi possível carregar os dados de mercado. Tente de novo em instantes.</p>';return}
const I=D.ind,OBRA_M2=5000,MANUT=c=>c==='terreno'?.5:1.5;   // custo de obra de casa de bom padrão na região, o mesmo da planilha de viabilidade
const CASOS={
  terreno:{n:'Terreno para guardar',s:'comprar e esperar valorizar'},
  casa:{n:'Segunda casa',s:'para usar, sem alugar',modo:true},
  airbnb:{n:'Casa para Airbnb',s:'usar e alugar por temporada',modo:true,aluga:true},
  bangalos:{n:'Bangalôs',s:'construir e alugar',aluga:true,varios:true},
  pousada:{n:'Pousada',s:'construir ou comprar e operar',modo:true,aluga:true,varios:true}};
const q=new URLSearchParams(location.search);
const S={caso:CASOS[q.get('c')]?q.get('c'):'airbnb',vila:D.p.vilas.includes(q.get('v'))?q.get('v'):'Preá',modo:'pronto',visao:'mes'},tocado=new Set,OPC=new Set(['revPac','ferDiaria','cond','iptu','outros']);   // OPC: campos que podem ficar vazios
if(q.get('p')){const p=+q.get('p'),a=+q.get('a')||null;if(S.caso==='terreno'){S.precoT=p;tocado.add('precoT');if(a){S.areaT=a;tocado.add('areaT')}}else{S.precoP=p;tocado.add('precoP');if(a){S.areaP=a;tocado.add('areaP')}}}

/* valores iniciais de cada caso, tirados do mercado da vila escolhida */
const BREVE=D.p.em_breve||[],breve=()=>BREVE.includes(S.vila);   // vilas sem número próprio por enquanto: a conta parte da mediana da região
function padrao(){const c=S.caso,vr=breve()?'':S.vila,rt=referencia(D,'terreno',vr),rc=referencia(D,'casa',vr),oc=ocupacao(D,S.vila);
  const qt=tocado.has('quartos')?String(S.quartos):'2',casaM2={1:60,2:100,3:180,4:350}[qt];   // tamanho de casa que combina com o número de quartos
  const P={areaT:{terreno:1000,casa:600,airbnb:600,bangalos:1000,pousada:2000}[c],areaO:{casa:150,airbnb:casaM2,bangalos:140,pousada:450}[c]||0,obraM2:OBRA_M2,
    meses:{casa:12,airbnb:12,bangalos:10,pousada:18}[c]||0,areaP:{casa:150,airbnb:casaM2,pousada:450}[c]||0,
    mobilia:{casa:80000,airbnb:120000,bangalos:100000,pousada:300000}[c]||0,itbi:3,
    un:{bangalos:4,pousada:10}[c]||1,quartos:qt,ocup:45,proprio:c==='airbnb'?30:0,extra:c==='pousada'?20:0,opex:{airbnb:40,bangalos:50,pousada:55}[c]||0,
    cond:null,iptu:null,outros:null,valoriz:I.fipezap_br.valor,reaj:I.ipca.valor,anos:10,corret:5,ganho:15,rf:I.selic.valor,rfIr:15,revPac:null,revNoites:7,ferDiaria:null,ferNoites:12};
  P.precoT=Math.round((tocado.has('areaT')?S.areaT:P.areaT)*(rt.mediana||500)/1000)*1000;
  P.precoP=Math.round((tocado.has('areaP')?S.areaP:P.areaP)*(rc.mediana||6500)/1000)*1000;
  /* manutenção: começa em 1,5% do valor do imóvel ao ano (0,5% para terreno), em reais por mês; a pessoa troca pelo custo dela */
  const vv=k=>tocado.has(k)?+S[k]||0:P[k],modo=CASOS[c].modo?S.modo:c==='terreno'?'terreno':'construir',vb=c==='terreno'?vv('precoT'):modo==='pronto'?vv('precoP'):vv('precoT')+vv('areaO')*vv('obraM2');
  P.manut=Math.round(vb*MANUT(c)/100/12/10)*10;
  const cl=c==='airbnb'?qt:c==='bangalos'?'1':'q';P.diaria=diaria(D,S.vila,cl).diaria||diaria(D,'',cl).diaria||400;
  return {P,rt,rc,oc,cl}}
function ajusta(){const {P}=padrao();for(const k in P)if(!tocado.has(k))S[k]=P[k];if(!CASOS[S.caso].modo)S.modo=S.caso==='terreno'?'terreno':'construir'}

/* a conta: caixa ano a ano, venda no fim do prazo e comparação com renda fixa */
function calcula(){const c=CASOS[S.caso],N=+S.anos,pronto=S.modo==='pronto',terreno=S.caso==='terreno';
  const base=terreno?S.precoT:pronto?S.precoP:S.precoT+S.areaO*S.obraM2;           // valor do imóvel no começo
  const taxas=(terreno||!pronto?S.precoT:S.precoP)*S.itbi/100,mob=terreno?0:S.mobilia,inv=base+taxas+mob;
  const meses=terreno||pronto?0:+S.meses,g=S.valoriz/100,noites=Math.max(0,365-(S.proprio||0));
  const inf=I.ipca.valor/100,F=12*((+S.manut||0)+(+S.cond||0)+(+S.outros||0))+(+S.iptu||0);   // custo de manter no primeiro ano; depois sobe com a inflação
  const linhas=[],fl=[-inv];let caixa=0,volta=null;
  /* Réveillon e feriados: quando preenchidos, essas noites saem das noites normais e entram pelo valor informado, contadas como vendidas */
  const nR=c.aluga&&S.revPac>0?Math.max(0,+S.revNoites||0):0,nF=c.aluga&&S.ferDiaria>0?Math.max(0,+S.ferNoites||0):0;
  const nEsp=Math.min(noites,nR+nF),normais=noites-nEsp,esp=(nR?+S.revPac:0)+(nF?S.ferDiaria*nF:0);
  const receita=(ano,fr=1)=>c.aluga?S.un*(S.diaria*normais*S.ocup/100+esp)*Math.pow(1+S.reaj/100,ano-1)*(1+S.extra/100)*fr:0;
  const vende=ano=>{const v=base*Math.pow(1+g,ano),liq=v*(1-S.corret/100);return {v,liq:liq-Math.max(0,liq-inv)*S.ganho/100}};
  for(let a=1;a<=N;a++){const fr=Math.max(0,Math.min(12,12*a-meses))/12,r=receita(a,fr),op=r*S.opex/100,fx=F*Math.pow(1+inf,a-1),liq=r-op-fx,V=vende(a);
    caixa+=liq;if(volta==null&&c.aluga&&caixa>=inv)volta=a;
    linhas.push({a,r,op,fx,liq,v:V.v,pat:V.liq+caixa,rf:inv*Math.pow(1+S.rf/100*(1-S.rfIr/100),a)});fl.push(liq+(a===N?V.liq:0))}
  const r1=receita(1),est=r1-r1*S.opex/100-F,fim=linhas[N-1];   // ano cheio, a preços de hoje
  return {inv,base,taxas,mob,linhas,est,rend:c.aluga?est/inv:null,tir:tir(fl),volta,fim,custoMes:!c.aluga?F/12:null,F,op1:r1*S.opex/100,noites,r1,vend:normais*S.ocup/100+nEsp,esp:c.aluga?S.un*esp:0}}

const campo=(k,rot,{un='',dica='',passo='any',min=0}={})=>`<label class="campo">${rot}<span class="un"><input type="number" inputmode="decimal" data-k="${k}" value="${S[k]??''}" min="${min}" step="${passo}">${un?`<i>${un}</i>`:''}</span>${dica?`<small>${dica}</small>`:''}</label>`;
const chips=(k,ops)=>`<div class="chips" data-chips="${k}">${ops.map(([v,t])=>`<button type="button" data-v="${v}" aria-pressed="${+S[k]===+v}">${t}</button>`).join('')}</div>`;
function formulario(){const c=CASOS[S.caso],{rt,rc,oc,cl}=padrao(),dr=diaria(D,S.vila,cl),constroi=S.modo==='construir',pronto=S.modo==='pronto';
  let h=`<div class="grupo"><label class="campo">Onde<select data-k="vila">${D.p.vilas.map(v=>`<option value="${esc(v)}"${v===S.vila?' selected':''}>${esc(v)}${BREVE.includes(v)?' (em breve)':''}</option>`).join('')}</select></label></div>`;
  h+=`<div class="grupo"><h3>${S.caso==='terreno'?'O terreno':'O imóvel'}</h3>`;
  if(c.modo)h+=`<div class="seg2" role="group" aria-label="Como comprar" style="margin-bottom:12px"><button type="button" data-modo="pronto" aria-pressed="${pronto}">Comprar pronto</button><button type="button" data-modo="construir" aria-pressed="${constroi}">Comprar terreno e construir</button></div>`;
  h+='<div class="campos">';
  if(pronto)h+=campo('precoP','Preço do imóvel',{un:'R$',passo:1000,dica:breve()?`Valores de ${esc(S.vila)}: em breve. O campo começa com a mediana da região, de ${rs(rc.mediana)}/m² construído. Troque pelo preço do imóvel que você está olhando.`:`Casas ${rc.onde==='toda a região'?'na região':'em '+esc(rc.onde)}: mediana de ${rs(rc.mediana)}/m² construído em ${nf(rc.n)} anúncios`})+campo('areaP','Área construída',{un:'m²'});
  else{h+=campo('areaT','Área do terreno',{un:'m²'})+campo('precoT','Preço do terreno',{un:'R$',passo:1000,dica:breve()?`Valores de ${esc(S.vila)}: em breve. O campo começa com a mediana da região, de ${rs(rt.mediana)}/m². Troque pelo preço do terreno que você está olhando.`:`Terrenos ${rt.onde==='toda a região'?'na região':'em '+esc(rt.onde)}: mediana de ${rs(rt.mediana)}/m² em ${nf(rt.n)} anúncios`});
    if(constroi)h+=campo('areaO','Área a construir',{un:'m²',dica:c.varios?'Soma das unidades e das áreas comuns':''})+campo('obraM2','Custo da obra por m²',{un:'R$',passo:100,dica:`Referência: ${esc(I.cub_a.nome)} a ${rs(I.cub_a.valor)}/m² em ${esc(I.cub_a.ref)}, sem projeto, piscina nem área externa`})+campo('meses','Prazo da obra',{un:'meses',passo:1})}
  if(S.caso!=='terreno')h+=campo('mobilia','Mobília e equipamentos',{un:'R$',passo:1000});
  h+='</div></div>';
  if(c.aluga){h+='<div class="grupo"><h3>O aluguel por temporada</h3><div class="campos">';
    if(c.varios)h+=campo('un',S.caso==='pousada'?'Quartos ou bangalôs':'Número de bangalôs',{passo:1,min:1});
    else h+=`<label class="campo">Quartos da casa<select data-k="quartos">${[['1','1 quarto'],['2','2 quartos'],['3','3 quartos'],['4','4 ou mais']].map(([v,t])=>`<option value="${v}"${v===String(S.quartos)?' selected':''}>${t}</option>`).join('')}</select></label>`;
    h+=campo('diaria',c.varios?'Diária média por unidade':'Diária média',{un:'R$',passo:10,dica:dr.diaria?`Airbnb ${dr.onde==='toda a região'?'na região':'em '+esc(dr.onde)}: mediana pedida de ${rs(dr.diaria)} em ${nf(dr.n)} anúncios parecidos`:'Sem anúncios parecidos na amostra'});
    h+=`<label class="campo">Ocupação no ano<span class="un"><input type="number" inputmode="decimal" data-k="ocup" value="${S.ocup}" min="0" max="100" step="1"><i>%</i></span>${chips('ocup',[[30,'Cautelosa 30%'],[45,'Média 45%'],[60,'Alta 60%']])}<small>Nos calendários do Airbnb ${oc.onde==='toda a região'?'da região':'em '+esc(oc.onde)}, ${nf(oc.mediana*100)}% das noites dos próximos 30 dias já estavam tomadas (${nf(oc.n)} anúncios, em alta temporada)</small></label>`;
    if(S.caso==='airbnb')h+=campo('proprio','Noites que você vai usar',{un:'por ano',passo:1});
    if(S.caso==='pousada')h+=campo('extra','Receita extra sobre a hospedagem',{un:'%',dica:'Restaurante, aulas de kite, passeios e transfers'});
    h+=campo('opex','Custos de operação e impostos',{un:'% da receita',dica:{airbnb:'Taxa da plataforma, gestão, limpeza, consumo e imposto sobre o aluguel',bangalos:'Equipe, plataforma, limpeza, consumo e impostos',pousada:'Equipe, plataformas, consumo, manutenção e impostos'}[S.caso]});
    h+='</div></div>';
    h+=`<div class="grupo"><h3>Réveillon e feriados</h3><p class="peq" style="margin:-4px 0 12px">Opcional. Se você aluga a virada por um valor fechado ou cobra mais nos feriados, informe aqui. Em branco, essas noites entram pela diária média.</p><div class="campos">`
      +campo('revPac',c.varios?'Pacote do Réveillon por unidade':'Pacote do Réveillon',{un:'R$',passo:100,dica:'Valor fechado da virada, somando todas as noites do pacote'})
      +campo('revNoites','Noites do pacote',{un:'noites',passo:1})
      +campo('ferDiaria',c.varios?'Diária nos outros feriados por unidade':'Diária nos outros feriados',{un:'R$',passo:10,dica:'Carnaval, Semana Santa e feriados prolongados'})
      +campo('ferNoites','Noites de feriado no ano',{un:'noites',passo:1,dica:'A conta trata essas noites e as do pacote como vendidas'})+'</div></div>'}
  const ter=S.caso==='terreno';
  h+=`<div class="grupo"><h3>O custo de manter</h3><p class="peq" style="margin:-4px 0 12px">${c.aluga?'O que você paga com ou sem hóspede. Os custos que dependem do aluguel já estão em "Custos de operação e impostos".':'O que você paga todo mês e todo ano para manter o imóvel.'}</p><div class="campos">`
    +campo('manut','Manutenção e limpeza',{un:'R$ por mês',passo:10,dica:ter?'Limpeza, roçagem, cerca e vigilância. Começa em 0,5% do valor do terreno ao ano, uma premissa inicial. Troque pelo seu custo.':'Reparos, caseiro, limpeza, jardim, paisagismo, corte de grama e piscina. Começa em 1,5% do valor do imóvel ao ano, uma premissa inicial. Troque pelo seu custo.'})
    +campo('cond','Condomínio',{un:'R$ por mês',passo:10,dica:'Se houver'})
    +campo('iptu',ter?'IPTU ou ITR':'IPTU',{un:'R$ por ano',passo:10,dica:'Se houver'})
    +campo('outros','Outros custos fixos',{un:'R$ por mês',passo:10,dica:ter?'Água, seguro ou o que faltar':'Água, luz, internet, seguro ou o que faltar'})+'</div></div>';
  h+=`<div class="grupo"><h3>O tempo e a valorização</h3><div class="campos">
    <label class="campo">Por quantos anos<select data-k="anos">${[3,5,10,15,20].map(n=>`<option${n===+S.anos?' selected':''}>${n}</option>`).join('')}</select></label>
    <label class="campo">Valorização do imóvel<span class="un"><input type="number" inputmode="decimal" data-k="valoriz" value="${S.valoriz}" step="0.1"><i>% ao ano</i></span>${chips('valoriz',[[I.ipca.valor,'Inflação '+nf(I.ipca.valor,1)+'%'],[I.fipezap_br.valor,'Brasil '+nf(I.fipezap_br.valor,1)+'%'],[I.fipezap_for.valor,'Fortaleza '+nf(I.fipezap_for.valor,1)+'%']])}<small>Não existe índice para estas vilas. As referências são o IPCA e o FipeZap de venda residencial.</small></label>
  </div></div>
  <details class="grupo notas"><summary>Ajustar as outras premissas</summary><div class="campos" style="margin-top:12px">
    ${campo('itbi','ITBI e cartório na compra',{un:'%',passo:.5})}
    ${c.aluga?campo('reaj','Reajuste da diária',{un:'% ao ano',passo:.1}):''}${campo('corret','Corretagem na venda',{un:'%',passo:.5})}${campo('ganho','Imposto sobre o ganho na venda',{un:'%',passo:1})}
    ${campo('rf','Renda fixa para comparar',{un:'% ao ano',passo:.25,dica:`${esc(I.selic.nome)}: ${nf(I.selic.valor,2)}% ${esc(I.selic.ref)}`})}${campo('rfIr','Imposto sobre a renda fixa',{un:'%',passo:.5})}
  </div></details>`;
  $('#sForm').innerHTML=h}

function resultado(){const c=CASOS[S.caso],R=calcula(),N=+S.anos,rfl=S.rf/100*(1-S.rfIr/100),mes=S.visao==='mes';
  const ganha=R.fim.pat>R.fim.rf,dif=Math.abs(R.fim.pat-R.fim.rf);
  let n=`<div class="num forte"><p>Você investe</p><b>${curto(R.inv)}</b><p>${[S.caso==='terreno'||S.modo==='pronto'?'imóvel':'terreno e obra',`${rs(R.taxas)} de ITBI e cartório`,R.mob?`${rs(R.mob)} de mobília`:''].filter(Boolean).join(', ')}</p></div>`;
  if(c.aluga)n+=`<div class="num"><p>Sobra do aluguel, ${mes?'por mês':'por ano'} <span class="seg2" role="group" aria-label="Ver por mês ou por ano" style="margin-left:6px"><button type="button" data-visao="mes" aria-pressed="${mes}">mês</button><button type="button" data-visao="ano" aria-pressed="${!mes}">ano</button></span></p><b class="${R.est<0?'ruim':''}">${rs(R.est/(mes?12:1))}</b><p>de ${rs(R.r1/(mes?12:1))} de receita, em ${nf(Math.round(R.vend))} noites vendidas por ano${c.varios?' por unidade':''}</p>${R.esp?`<p>${rs(R.esp/(mes?12:1))} vêm do Réveillon e dos feriados</p>`:''}<p>já pagos ${rs(R.op1/(mes?12:1))} de operação e ${rs(R.F/(mes?12:1))} de custo de manter</p></div>
    <div class="num"><p>Rendimento do aluguel</p><b class="${R.rend>=.08?'bom':R.rend<.03?'ruim':''}">${pct(R.rend)} ao ano</b><p>${R.volta?`o aluguel paga o investimento em ${R.volta} anos`:`o aluguel sozinho não paga o investimento em ${N} anos`}</p></div>`;
  else n+=`<div class="num"><p>Custo de manter</p><b>${rs(R.custoMes)} por mês</b><p><span>${rs(+S.manut||0)} de manutenção e limpeza</span>${S.cond>0?`<span>, ${rs(S.cond)} de condomínio</span>`:''}${S.iptu>0?`<span>, ${rs(S.iptu/12)} de IPTU</span>`:''}${S.outros>0?`<span>, ${rs(S.outros)} de outros custos</span>`:''}<span>. ${rs(R.F)} por ano, subindo com a inflação</span></p></div>`;
  const val=R.base*S.valoriz/100,vm=c.aluga&&mes;   // quanto o imóvel valoriza no primeiro ano, em reais
  n+=`<div class="num"><p>Valorização do imóvel, ${vm?'por mês':'por ano'}</p><b class="${val<0?'ruim':''}">${rs(val/(vm?12:1))}</b><p>${nf(S.valoriz,2)}% ao ano sobre ${curto(R.base)}${c.aluga?`. Somada ao aluguel, ${pct((R.est+val)/R.inv)} ao ano antes de vender`:', antes de corretagem e imposto na venda'}</p></div>`;
  n+=`<div class="num"><p>Retorno total, com a valorização</p><b class="${R.tir==null?'':R.tir>rfl?'bom':R.tir<0?'ruim':''}">${R.tir==null?'—':pct(R.tir)+' ao ano'}</b><p>se vender em ${N} anos por ${curto(R.fim.v)}, já descontados corretagem e imposto</p></div>`;
  $('#sNums').innerHTML=n;
  $('#sVer').innerHTML=`Em ${N} anos, ${curto(R.inv)} ${c.aluga?'neste imóvel viram':'neste imóvel valem'} <b>${curto(R.fim.pat)}</b>${c.aluga?' entre aluguel e venda':', já pagos os custos de manter e de vender'}. Na renda fixa a ${nf(S.rf,2)}% ao ano, líquida de imposto, virariam <b>${curto(R.fim.rf)}</b>. Com estas premissas, o imóvel fica <b class="${ganha?'bom':'meio'}">${curto(dif)} ${ganha?'acima':'abaixo'}</b> da renda fixa${c.aluga||S.caso==='terreno'?'':', sem contar o uso da casa'}.`;
  $('#sFixo').hidden=false;$('#sFixo').innerHTML=`<span>${c.aluga?`Sobra <b>${rs(R.est/12)}</b> por mês`:`Custa <b>${rs(R.custoMes)}</b> por mês`} · retorno de <b>${R.tir==null?'—':pct(R.tir)}</b> ao ano</span><i>ver resultado</i>`;
  grafico(R);cenarios(R);
  $('#sAnos').innerHTML=`<div class="rolar"><table class="tabela"><thead><tr><th>Ano</th>${c.aluga?'<th class="d">Receita</th><th class="d">Operação</th>':''}<th class="d">Custo fixo</th><th class="d">Sobra</th><th class="d">Valor do imóvel</th><th class="d">Patrimônio</th><th class="d">Renda fixa</th></tr></thead><tbody>${R.linhas.map(l=>`<tr><td>${l.a}</td>${c.aluga?`<td class="d">${curto(l.r)}</td><td class="d">${curto(l.op)}</td>`:''}<td class="d">${curto(l.fx)}</td><td class="d">${curto(l.liq)}</td><td class="d">${curto(l.v)}</td><td class="d">${curto(l.pat)}</td><td class="d">${curto(l.rf)}</td></tr>`).join('')}</tbody></table></div><p class="peq" style="margin-top:8px">Patrimônio é o que sobraria vendendo o imóvel naquele ano, mais o aluguel acumulado até ali.</p>`}

function grafico(R){const el=$('#sGraf'),W=Math.max(300,el.clientWidth||380),H=220,mg={t:10,r:12,b:24,l:58},L=R.linhas;
  const pts=[{a:0,pat:R.inv,rf:R.inv},...L],mx=Math.max(...pts.map(p=>Math.max(p.pat,p.rf))),mn=Math.min(R.inv,...pts.map(p=>Math.min(p.pat,p.rf)))*.9;
  const X=a=>mg.l+a/L.length*(W-mg.l-mg.r),Y=v=>H-mg.b-(v-mn)/(mx-mn||1)*(H-mg.t-mg.b),cam=k=>pts.map((p,i)=>(i?'L':'M')+X(p.a).toFixed(1)+' '+Y(p[k]).toFixed(1)).join(' ');
  const ty=[mn,(mn+mx)/2,mx],tx=[...new Set([0,Math.round(L.length/2),L.length])];
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Patrimônio no imóvel e na renda fixa, ano a ano">
    ${ty.map(v=>`<line x1="${mg.l}" x2="${W-mg.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e7dfd0"/><text x="${mg.l-6}" y="${Y(v)+4}" text-anchor="end">${curto(v)}</text>`).join('')}
    ${tx.map((a,i)=>`<text x="${X(a)}" y="${H-6}" text-anchor="${i===0?'start':i===tx.length-1?'end':'middle'}">${a?a+(a===1?' ano':' anos'):'hoje'}</text>`).join('')}
    <path d="${cam('rf')}" fill="none" stroke="#8a9294" stroke-width="2" stroke-dasharray="5 4"/><path d="${cam('pat')}" fill="none" stroke="#15242f" stroke-width="2.6"/>
  </svg><p class="leg-g"><span><i style="background:#15242f"></i>Imóvel: valor de venda líquido mais aluguel acumulado</span><span><i style="background:#8a9294"></i>Renda fixa</span></p>`}

/* o mesmo cálculo com outra ocupação (quando há aluguel) ou outra valorização */
function cenarios(){const c=CASOS[S.caso],k=c.aluga?'ocup':'valoriz',ops=c.aluga?[[30,'Ocupação de 30%'],[45,'Ocupação de 45%'],[60,'Ocupação de 60%']]:[[I.ipca.valor,'Valoriza com a inflação'],[I.fipezap_br.valor,'Valoriza como o Brasil'],[I.fipezap_for.valor,'Valoriza como Fortaleza']],guarda=S[k];
  const lin=ops.map(([v,t])=>{S[k]=v;const R=calcula();return `<tr><td>${t}</td>${c.aluga?`<td class="d">${rs(R.est/12)}</td><td class="d">${pct(R.rend)}</td>`:`<td class="d">${curto(R.fim.v)}</td>`}<td class="d">${R.tir==null?'—':pct(R.tir)}</td></tr>`}).join('');S[k]=guarda;
  $('#sCen').innerHTML=`<div class="rolar"><table class="tabela"><thead><tr><th>Cenário</th>${c.aluga?'<th class="d">Sobra por mês</th><th class="d">Rendimento do aluguel</th>':`<th class="d">Valor em ${S.anos} anos</th>`}<th class="d">Retorno total ao ano</th></tr></thead><tbody>${lin}</tbody></table></div>`}

function fontes(){const t=D.t,o=t.ocupacao;
  $('#sFontes').innerHTML=`<ul>
    <li>Preço por m²: mediana de anúncios da região coletados em ${data(D.p.coletado)}. É preço pedido, não de venda fechada. <a href="/app/precos/">Ver os preços por vila</a>.</li>
    <li>Diária: ${esc(t.fonte)}, ${nf(t.n)} anúncios da região, para a semana de ${esc(t.janelas.baixa)}. É a diária pedida, sem a taxa de limpeza.${t.altaSobreBaixa?` Em ${nf(t.altaSobreBaixa.n)} anúncios que também tinham preço para ${esc(t.janelas.alta)}, a diária de agosto era ${nf(t.altaSobreBaixa.mediana,2).replace(/,00$/,'')} vez a de fevereiro.`:''}</li>
    <li>Ocupação: nos calendários de ${nf(o.d30.n)} anúncios, a mediana de noites já tomadas era de ${nf(o.d30.mediana*100)}% nos 30 dias seguintes e de ${nf(o.d90.mediana*100)}% nos 90 dias. Noite tomada pode ser reserva ou bloqueio do dono, e reservas ainda entram mais perto da data. Por isso os 45% iniciais são uma premissa, a mesma da nossa planilha de viabilidade, e não uma medição.</li>
    ${D.i.itens.map(x=>`<li>${esc(x.nome)}: ${x.un==='R$/m²'?rs(x.valor)+'/m²':nf(x.valor,2)+'%'}, ${esc(x.ref)}. Fonte: <a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.fonte)}</a>.</li>`).join('')}
    <li>Réveillon e feriados: não coletamos preço para essas datas, então os campos começam vazios. Quando você preenche, essas noites saem das noites normais e entram pelo valor informado, contadas como vendidas. O reajuste da diária vale para elas também.</li>
    <li>Custo de manter: manutenção e limpeza começam em 1,5% do valor do imóvel ao ano (0,5% para terreno), uma premissa inicial e não uma medição. Condomínio, IPTU e outros custos entram quando você informa. Na conta, o custo de manter sobe todo ano com a inflação (IPCA).</li>
    <li>A valorização entra todo ano sobre o valor de compra do imóvel (terreno mais obra). O imposto na venda incide sobre o ganho em relação ao que foi investido.</li>
  </ul>`}

function tudo(){ajusta();
  $('#sCaso').innerHTML=Object.entries(CASOS).map(([k,c])=>`<label><input type="radio" name="caso" value="${k}"${k===S.caso?' checked':''}><span>${c.n}<small>${c.s}</small></span></label>`).join('');
  formulario();resultado()}
$('#sCaso').onchange=e=>{S.caso=e.target.value;S.modo=CASOS[S.caso].modo?'pronto':'';for(const k of ['areaT','areaO','areaP','meses','mobilia','un','opex','extra','proprio','manut','cond','iptu','outros','diaria','precoT','precoP','revPac','revNoites','ferDiaria','ferNoites'])tocado.delete(k);tudo()};
$('#sForm').addEventListener('input',e=>{const k=e.target.dataset.k;if(!k||e.target.tagName==='SELECT')return;const v=e.target.value===''?null:+e.target.value;if(v==null&&OPC.has(k)){S[k]=null;tocado.delete(k);resultado();return}if(v==null||!isFinite(v))return;S[k]=v;tocado.add(k);
  for(const b of document.querySelectorAll(`[data-chips="${k}"] button`))b.setAttribute('aria-pressed',+b.dataset.v===v);
  ajusta();for(const d of ['precoT','precoP','manut']){const o=$(`[data-k="${d}"]`);if(o&&d!==k&&!tocado.has(d))o.value=S[d]}   // preço e manutenção que a pessoa não digitou acompanham a área e o valor do imóvel
  resultado()});
$('#sForm').addEventListener('change',e=>{const k=e.target.dataset.k;if(e.target.tagName!=='SELECT')return;
  if(k==='vila')S.vila=e.target.value;else if(k==='quartos'){S.quartos=e.target.value;tocado.add('quartos')}else{S[k]=+e.target.value;tocado.add(k)}   // trocar a vila ou os quartos só atualiza o que a pessoa não digitou: preço, área e diária digitados ficam
  ajusta();formulario();resultado()});
$('#sForm').addEventListener('click',e=>{const m=e.target.closest('[data-modo]'),ch=e.target.closest('[data-chips] button');
  if(m){S.modo=m.dataset.modo;ajusta();formulario();resultado()}
  else if(ch){const k=ch.parentNode.dataset.chips;S[k]=+ch.dataset.v;tocado.add(k);$(`[data-k="${k}"]`).value=S[k];for(const b of ch.parentNode.children)b.setAttribute('aria-pressed',b===ch);resultado()}});
$('#sNums').addEventListener('click',e=>{const b=e.target.closest('[data-visao]');if(b){S.visao=b.dataset.visao;resultado()}});
/* exportar: a simulação inteira vira PDF pela impressão do aparelho. Conta sem exportação liberada vê o aviso, a mesma regra do relatório do Raio-X (conta.js e tema.css) */
function semExporta(){let d=$('#semExp');
  if(!d){d=document.createElement('dialog');d.id='semExp';d.className='parc';d.setAttribute('aria-labelledby','semExpT');
    d.innerHTML=`<h2 id="semExpT">Exportar a simulação</h2><p>Salvar em PDF e imprimir são liberados conta a conta pela Terra Ventos.</p><p>Você pode seguir simulando na tela. Para levar a simulação em PDF, peça a liberação.</p><div class="parc-a"><a class="pri" target="_blank" rel="noopener" href="https://wa.me/5585985572807?text=${encodeURIComponent('Olá! Quero liberar a exportação em PDF do simulador do Raio-X na minha conta.')}">Pedir liberação no WhatsApp</a><button type="button" data-x>Fechar</button></div>`;
    document.body.appendChild(d);d.querySelector('[data-x]').onclick=()=>d.close()}
  d.showModal()}
$('#sPdf').onclick=()=>{if(document.documentElement.classList.contains('sem-exporta'))return semExporta();
  const c=CASOS[S.caso],fech=[...document.querySelectorAll('#sCorpo details')].filter(d=>!d.open),tit=document.title;
  $('#sCabQ').innerHTML=`<span>${esc(c.n)}</span> · <span>${esc(S.vila)}</span> · <span>Simulação feita em</span> ${new Date().toLocaleDateString('pt-BR')} · <span>terraventos.com/app</span>`;
  fech.forEach(d=>d.open=true);document.title=`Simulação de retorno - ${c.n} - ${S.vila} - Terra Ventos`;   // o título vira o nome do arquivo
  const volta=()=>{fech.forEach(d=>d.open=false);document.title=tit;removeEventListener('afterprint',volta)};addEventListener('afterprint',volta);
  setTimeout(()=>print(),120)};
let lw=innerWidth;addEventListener('resize',()=>{if(Math.abs(innerWidth-lw)>40){lw=innerWidth;resultado()}});
fontes();tudo();
})();
