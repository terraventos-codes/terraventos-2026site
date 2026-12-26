// Seção "Raio-X do litoral" no CRM de e-mail (Brevo): cada conta confirmada vira contato nas listas da pasta Raio-X,
// com perfil, o que procura ou oferece, quem indicou e os últimos sinais (análises, pedidos de contato, indicações).
// Usa a BREVO_API_KEY que o site já usa. Os números abaixo são só os códigos das listas na Brevo, não são segredo.
// Nada aqui pode derrubar o cadastro: se a Brevo falhar, devolve false e o app segue.
// Dados de terceiros (a pessoa indicada) não vão para a Brevo: ficam só no cofre e no e-mail para a equipe.
const BASE = () => process.env.RAIOX_BREVO_API || 'https://api.brevo.com/v3';
const LISTAS = { todos: 39, comprador: 40, vendedor: 41, corretor: 42, outros: 43 };
const PERFIS = { comprador: 'Comprador', advogado: 'Advogado', vendedor: 'Vendedor ou proprietário', corretor: 'Corretor', arquiteto: 'Arquiteto ou incorporador', outro: 'Outro' };

export const PRAIAS = { prea: 'Preá', barrinha: 'Barrinha', tatajuba: 'Tatajuba', guriu: 'Guriú', guajiru: 'Ilha do Guajiru', icaraizinho: 'Icaraizinho', curimas: 'Curimãs', bitupita: 'Bitupitá', outra: 'outra praia ou a definir' };
export const TIPOS = { terreno: 'terreno', casa: 'casa', ambos: 'casa ou terreno' };
export const FAIXAS = { ate500: 'até R$ 500 mil', de500a1: 'R$ 500 mil a R$ 1 milhão', de1a3: 'R$ 1 a 3 milhões', mais3: 'acima de R$ 3 milhões', nao_sei: 'valor a definir' };
export const DOCS = { matricula: 'matrícula', idace: 'título do Idace', posse: 'posse sem registro', nao_sei: 'documento a conferir' };
const txt = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

// telefone como a pessoa digitou, só com o que cabe num número; vazio se tiver menos de 8 algarismos
export const fone = (s) => { const f = txt(s, 30).replace(/[^\d+() -]/g, '').trim(); return f.replace(/\D/g, '').length >= 8 ? f : ''; };

// as perguntas de cada perfil no cadastro. Devolve só o que é da lista; falta=true quando o perfil exige e não veio
export function qualifica(perfil, q) {
  q = q && typeof q === 'object' ? q : {};
  const r = {}, onde = [...new Set((Array.isArray(q.onde) ? q.onde : []).filter((k) => PRAIAS[k]))].slice(0, 9);
  if (perfil === 'comprador' || perfil === 'vendedor') {
    if (onde.length) r.onde = onde;
    if (TIPOS[q.tipo]) r.tipo = q.tipo;
    if (FAIXAS[q.valor]) r.valor = q.valor;
    if (perfil === 'vendedor' && DOCS[q.doc]) r.doc = q.doc;
    return { q: r, falta: !r.onde || !r.tipo };
  }
  const atua = txt(q.atua, 80); if (atua) r.atua = atua;
  if (perfil === 'corretor') { const creci = txt(q.creci, 30); if (creci) r.creci = creci; return { q: r, falta: (r.creci || '').length < 3 }; }
  return { q: r, falta: false };
}

// uma linha com o que a pessoa procura ou oferece, para o painel, o e-mail e o CRM
export function busca(u) {
  const q = u.q || {}, onde = (q.onde || []).map((k) => PRAIAS[k]).join(', ');
  if (u.perfil === 'comprador') return ['Procura ' + (TIPOS[q.tipo] || 'imóvel'), onde, FAIXAS[q.valor]].filter(Boolean).join(' · ');
  if (u.perfil === 'vendedor') return ['Oferece ' + (TIPOS[q.tipo] || 'imóvel'), onde, FAIXAS[q.valor], DOCS[q.doc]].filter(Boolean).join(' · ');
  return [q.creci ? 'Creci ' + q.creci : '', q.atua ? 'atua em ' + q.atua : ''].filter(Boolean).join(' · ');
}

// cada sinal numa linha curta, com ponto e vírgula: data;tipo;município;vila;área;lat,lon;resultado
export const linha = (e) => [String(e.em || '').slice(0, 16) + 'Z', e.t, e.mun, e.vila, e.area || '', e.lat != null ? `${e.lat},${e.lon}` : '', e.tit].map((x) => String(x ?? '').replace(/[;|]/g, ',')).join(';');

async function chama(caminho, metodo, corpo) {
  const k = process.env.BREVO_API_KEY;
  if (!k) return null;
  try {
    return await fetch(BASE() + caminho, { method: metodo, signal: AbortSignal.timeout(8000), headers: { 'api-key': k, 'Content-Type': 'application/json', accept: 'application/json' }, ...(corpo ? { body: JSON.stringify(corpo) } : {}) });
  } catch { return null; }
}

export async function crm(u) {   // cria ou atualiza o contato. A equipe não entra
  if (!u || !u.email || u.perfil === 'equipe' || u.status === 'novo') return false;
  const ev = u.ev || [], tem = (t) => ev.some((e) => e.t === t), [nome, ...resto] = String(u.nome || '').split(' ');
  const listas = new Set([LISTAS.todos, LISTAS[u.perfil] || LISTAS.outros]);
  if (tem('comprar')) listas.add(LISTAS.comprador);
  if (tem('vender')) listas.add(LISTAS.vendedor);
  const r = await chama('/contacts', 'POST', { email: u.email, updateEnabled: true, listIds: [...listas], attributes: {
    NOME: nome || '', SOBRENOME: resto.join(' '), IDIOMA: u.lang || 'pt',
    RAIOX_PERFIL: PERFIS[u.perfil] || u.perfil || '', RAIOX_STATUS: u.status || '', RAIOX_WHATSAPP: u.fone || '', RAIOX_BUSCA: busca(u), RAIOX_REDE: u.rede || '',
    RAIOX_INDICADO_POR: u.ref || '', RAIOX_CODIGO: u.cod || '', RAIOX_EVENTOS: ev.slice(-6).reverse().map(linha).join(' || ').slice(0, 1100) } });
  if (!r || !r.ok) console.error('[raio-x crm] contato não gravado', r ? r.status : 'sem resposta');
  return !!(r && r.ok);
}
export const crmApaga = async (email) => { const r = await chama('/contacts/' + encodeURIComponent(email), 'DELETE'); return !!(r && (r.ok || r.status === 404)); };
export const crmOk = async () => { const r = await chama('/contacts/lists/' + LISTAS.todos, 'GET'); return !!(r && r.ok); };
