import { temCofre, limite } from './_cofre.js';

/**
 * Normaliza um número de telefone para o formato E.164 exigido pela Brevo.
 * Aceita um DDI opcional (ex: '1' para EUA, '351' para Portugal).
 * Se não informado, assume Brasil (+55).
 */
function formatPhone(raw, ddi = '55') {
  if (!raw) return null;

  // Remove tudo que não for dígito
  const digits = raw.replace(/\D/g, '');
  if (!digits) return null;

  // Já vem com o DDI completo (ex: +5511999...)
  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
    return `+${digits}`;
  }

  // Se o DDI é conhecido, usa ele para montar o E.164
  if (ddi && digits.length >= 6) {
    // Se o número já começa com o DDI, não duplica
    if (digits.startsWith(ddi)) {
      return `+${digits}`;
    }
    return `+${ddi}${digits}`;
  }

  // Fallback: número internacional genérico (7-15 dígitos)
  if (digits.length >= 7 && digits.length <= 15) {
    return `+${digits}`;
  }

  return null;
}

// Segurança (dez/2026): o formulário só é aceito do próprio site, com e-mail válido, textos com tamanho limitado e
// no máximo 20 envios por dia por endereço de rede. Os dados da pessoa não vão mais para o log nem voltam na resposta.
const ORIGENS = /^https:\/\/((www\.)?terraventos\.com|(www\.)?bitupita\.com|[a-z0-9-]+\.vercel\.app)$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;
const EMAIL_OK = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/;
const texto = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f<>]/g, ' ').trim().slice(0, n);

export default async function handler(req, res) {
  // CORS só para o próprio site, as prévias do Vercel e o desenvolvimento local
  const origem = String(req.headers.origin || '');
  if (ORIGENS.test(origem)) { res.setHeader("Access-Control-Allow-Origin", origem); res.setHeader("Vary", "Origin"); }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método não permitido" });
  }

  try {
    if (origem && !ORIGENS.test(origem)) return res.status(403).json({ error: "Origem não permitida" });
    const cru = req.body && typeof req.body === 'object' ? req.body : {};
    if (cru.site) return res.status(200).json({ success: true });   // campo invisível: só robô preenche
    const body = { email: texto(cru.email, 120).toLowerCase(), name: texto(cru.name, 120), mobile_phone: texto(cru.mobile_phone, 30), message: texto(cru.message, 2000), paisEstado: texto(cru.paisEstado, 80), countryDdi: texto(cru.countryDdi, 4).replace(/\D/g, '') || '55' };
    if (body.email && !EMAIL_OK.test(body.email)) return res.status(400).json({ error: "Email inválido" });
    if (temCofre() && !(await limite(req, 'form', 20).catch(() => true))) return res.status(429).json({ error: "Muitos envios hoje. Tente amanhã ou fale pelo WhatsApp." });

    const BREVO_API_KEY = process.env.BREVO_API_KEY;
    const BREVO_LIST_ID = process.env.BREVO_LIST_ID || "2";

    console.log("[brevo] BREVO_API_KEY present:", !!BREVO_API_KEY);

    if (!BREVO_API_KEY) {
      console.error("[brevo] missing BREVO_API_KEY");
      return res.status(500).json({ error: "BREVO_API_KEY não configurada" });
    }

    if (!body?.email) {
      console.warn("[brevo] missing email in request body");
      return res.status(400).json({ error: "Email é obrigatório" });
    }

    const formattedPhone = formatPhone(body.mobile_phone || '', body.countryDdi || '55');

    // Separa o nome completo em primeiro e sobrenome
    const fullName = (body.name || "").trim();
    const spaceIdx = fullName.indexOf(" ");
    const firstName = spaceIdx > -1 ? fullName.slice(0, spaceIdx) : fullName;
    const lastName = spaceIdx > -1 ? fullName.slice(spaceIdx + 1) : "";

    // Mapeamento para os atributos existentes na conta Brevo
    const attributes = {
      NOME: firstName,
      SOBRENOME: lastName,
      MENSAGEM: body.message || '',
      PAIS_ESTADO: body.paisEstado || '',
    };

    // Só inclui SMS se o número for válido (evita erro 400 da Brevo)
    if (formattedPhone) {
      attributes.SMS = formattedPhone;
    }

    const payload = {
      email: body.email,
      listIds: [Number(BREVO_LIST_ID)],
      updateEnabled: true, // atualiza o contato se o email já existir
      attributes,
    };


    // Função auxiliar para chamar a API da Brevo
    const callBrevo = async (p) => {
      const r = await fetch("https://api.brevo.com/v3/contacts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-key": BREVO_API_KEY,
        },
        body: JSON.stringify(p),
      });
      const text = await r.text();
      let json = null;
      try { json = JSON.parse(text); } catch { json = text; }
      return { status: r.status, ok: r.ok, json };
    };

    let result = await callBrevo(payload);
    console.log("[brevo] response status:", result.status);

    // Se o SMS já está vinculado a outro contato, tenta sem o SMS
    if (
      !result.ok &&
      result.json?.code === "duplicate_parameter" &&
      result.json?.metadata?.duplicate_identifiers?.includes("SMS")
    ) {
      console.warn("[brevo] SMS duplicado — retentando sem o campo SMS");
      const payloadSemSMS = {
        ...payload,
        attributes: { ...payload.attributes },
      };
      delete payloadSemSMS.attributes.SMS;
      result = await callBrevo(payloadSemSMS);
      console.log("[brevo] retry status:", result.status);
    }

    if (!result.ok) {
      console.error("[brevo] non-ok response from Brevo:", result.status);
      return res.status(500).json({ error: true, status: result.status });
    }

    return res.status(200).json({ success: true });

  } catch (err) {
    console.error("[brevo] internal error:", err);
    return res.status(500).json({ error: "Erro interno" });
  }
}
