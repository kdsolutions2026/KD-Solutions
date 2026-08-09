import { randomUUID } from 'node:crypto';

const RESEND_API_URL = 'https://api.resend.com/emails';
const DEFAULT_CONTACT_EMAIL = 'comercial.kdsolutions@gmail.com';
const DEFAULT_SENDER_EMAIL = 'onboarding@resend.dev';
const MAX_BODY_BYTES = 16_000;
const VALID_SERVICES = new Set([
    '',
    'Desenvolvimento Web',
    'Automação',
    'Dashboards',
    'Social Media',
    'Outro',
]);

function normalize(value, maxLength) {
    return String(value ?? '').trim().slice(0, maxLength);
}

function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function escapeHtml(value) {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}

function emailBody(data) {
    return `
        <h2>Novo contato pelo site da KD-Solutions</h2>
        <p><strong>Nome:</strong> ${escapeHtml(data.nome)}</p>
        <p><strong>E-mail:</strong> ${escapeHtml(data.email)}</p>
        <p><strong>Telefone:</strong> ${escapeHtml(data.telefone || 'Não informado')}</p>
        <p><strong>Serviço:</strong> ${escapeHtml(data.servico || 'Não informado')}</p>
        <p><strong>Mensagem:</strong></p>
        <p>${escapeHtml(data.mensagem).replaceAll('\n', '<br>')}</p>
    `;
}

function textBody(data) {
    return [
        'Novo contato pelo site da KD-Solutions',
        `Nome: ${data.nome}`,
        `E-mail: ${data.email}`,
        `Telefone: ${data.telefone || 'Não informado'}`,
        `Serviço: ${data.servico || 'Não informado'}`,
        '',
        data.mensagem,
    ].join('\n');
}

function parseBody(request) {
    if (typeof request.body === 'string') {
        if (Buffer.byteLength(request.body, 'utf8') > MAX_BODY_BYTES) {
            const error = new Error('Solicitação muito grande.');
            error.statusCode = 413;
            throw error;
        }
        return JSON.parse(request.body);
    }

    const serialized = JSON.stringify(request.body ?? {});
    if (Buffer.byteLength(serialized, 'utf8') > MAX_BODY_BYTES) {
        const error = new Error('Solicitação muito grande.');
        error.statusCode = 413;
        throw error;
    }
    return request.body ?? {};
}

function isSameOrigin(request) {
    const origin = request.headers.origin;
    if (!origin) return true;

    const forwardedHost = request.headers['x-forwarded-host'];
    const host = forwardedHost || request.headers.host;
    if (!host) return false;

    try {
        return new URL(origin).host === host;
    } catch {
        return false;
    }
}

async function sendContactEmail(data) {
    if (!process.env.RESEND_API_KEY) {
        const error = new Error('RESEND_API_KEY não configurada.');
        error.code = 'MISSING_RESEND_API_KEY';
        throw error;
    }

    const response = await fetch(RESEND_API_URL, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
            'Idempotency-Key': randomUUID(),
        },
        body: JSON.stringify({
            from: `Site KD-Solutions <${process.env.RESEND_FROM_EMAIL || DEFAULT_SENDER_EMAIL}>`,
            to: [process.env.CONTACT_TO_EMAIL || DEFAULT_CONTACT_EMAIL],
            reply_to: data.email,
            subject: `Novo orçamento - ${data.servico || 'Contato pelo site'}`,
            html: emailBody(data),
            text: textBody(data),
        }),
    });

    let result = {};
    try {
        result = await response.json();
    } catch {
        // Mantém um erro seguro se o provedor responder sem JSON.
    }

    if (!response.ok) {
        const error = new Error(result.message || `Resend respondeu com HTTP ${response.status}.`);
        error.code = result.name || `RESEND_HTTP_${response.status}`;
        throw error;
    }

    return result;
}

export default async function handler(request, response) {
    response.setHeader('Content-Type', 'application/json; charset=utf-8');

    if (request.method !== 'POST') {
        response.setHeader('Allow', 'POST');
        return response.status(405).json({ success: false, message: 'Método não permitido.' });
    }

    if (!isSameOrigin(request)) {
        return response.status(403).json({ success: false, message: 'Origem não permitida.' });
    }

    if (!String(request.headers['content-type'] || '').toLowerCase().startsWith('application/json')) {
        return response.status(415).json({ success: false, message: 'Formato inválido.' });
    }

    let payload;
    try {
        payload = parseBody(request);
    } catch (error) {
        const status = error?.statusCode || 400;
        const message = status === 413 ? error.message : 'Dados inválidos.';
        return response.status(status).json({ success: false, message });
    }

    if (payload.botcheck) {
        return response.status(200).json({ success: true });
    }

    const data = {
        nome: normalize(payload.nome, 120),
        email: normalize(payload.email, 254).toLowerCase(),
        telefone: normalize(payload.telefone, 40),
        servico: normalize(payload.servico, 60),
        mensagem: normalize(payload.mensagem, 4_000),
    };

    if (
        data.nome.length < 2 ||
        !isValidEmail(data.email) ||
        data.mensagem.length < 5 ||
        !VALID_SERVICES.has(data.servico)
    ) {
        return response.status(400).json({
            success: false,
            message: 'Preencha os campos obrigatórios corretamente.',
        });
    }

    try {
        const result = await sendContactEmail(data);
        console.log('Contato enviado pela Vercel', { messageId: result.id });
        return response.status(200).json({ success: true });
    } catch (error) {
        console.error('Falha ao enviar contato pela Vercel', {
            code: error?.code || 'UNKNOWN',
            message: error?.message || 'Erro desconhecido',
        });
        return response.status(502).json({ success: false, message: 'Não foi possível enviar agora.' });
    }
}
