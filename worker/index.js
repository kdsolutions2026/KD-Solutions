const CONTACT_PATH = '/api/contact';
const CONTACT_EMAIL = 'comercial.kdsolutions@gmail.com';
const RESEND_API_URL = 'https://api.resend.com/emails';
const DEFAULT_SENDER_EMAIL = 'onboarding@resend.dev';
const MAX_BODY_BYTES = 16_384;
const VALID_SERVICES = new Set([
    '',
    'Desenvolvimento Web',
    'Automação',
    'Dashboards',
    'Social Media',
    'Outro',
]);

function json(data, status = 200) {
    return Response.json(data, {
        status,
        headers: {
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff',
        },
    });
}

function normalize(value, maxLength) {
    return String(value || '').trim().slice(0, maxLength);
}

function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;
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
    const safe = Object.fromEntries(
        Object.entries(data).map(([key, value]) => [key, escapeHtml(value)]),
    );

    return `
        <h1>Nova solicitação de orçamento</h1>
        <p><strong>Nome:</strong> ${safe.nome}</p>
        <p><strong>E-mail:</strong> ${safe.email}</p>
        <p><strong>Telefone:</strong> ${safe.telefone || 'Não informado'}</p>
        <p><strong>Serviço:</strong> ${safe.servico || 'Não informado'}</p>
        <p><strong>Mensagem:</strong><br>${safe.mensagem.replaceAll('\n', '<br>')}</p>
    `.trim();
}

function textBody(data) {
    return [
        'Nova solicitação de orçamento',
        `Nome: ${data.nome}`,
        `E-mail: ${data.email}`,
        `Telefone: ${data.telefone || 'Não informado'}`,
        `Serviço: ${data.servico || 'Não informado'}`,
        `Mensagem: ${data.mensagem}`,
    ].join('\n');
}

async function sendContactEmail(data, env) {
    if (!env.RESEND_API_KEY) {
        const error = new Error('RESEND_API_KEY não configurada.');
        error.code = 'MISSING_RESEND_API_KEY';
        throw error;
    }

    const sendRequest = env.EMAIL_API_FETCH || fetch;
    const response = await sendRequest(RESEND_API_URL, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
            'Idempotency-Key': crypto.randomUUID(),
        },
        body: JSON.stringify({
            from: `Site KD-Solutions <${env.RESEND_FROM_EMAIL || DEFAULT_SENDER_EMAIL}>`,
            to: [env.CONTACT_TO_EMAIL || CONTACT_EMAIL],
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
        // Mantém um erro seguro caso o provedor responda sem JSON.
    }

    if (!response.ok) {
        const error = new Error(result.message || `Resend respondeu com HTTP ${response.status}.`);
        error.code = result.name || `RESEND_HTTP_${response.status}`;
        throw error;
    }

    return result;
}

async function handleContact(request, env) {
    if (request.method !== 'POST') {
        return json({ success: false, message: 'Método não permitido.' }, 405);
    }

    const origin = request.headers.get('Origin');
    if (origin && origin !== new URL(request.url).origin) {
        return json({ success: false, message: 'Origem não permitida.' }, 403);
    }

    if (!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) {
        return json({ success: false, message: 'Formato inválido.' }, 415);
    }

    const contentLength = Number(request.headers.get('Content-Length') || 0);
    if (contentLength > MAX_BODY_BYTES) {
        return json({ success: false, message: 'Solicitação muito grande.' }, 413);
    }

    let payload;
    try {
        const rawBody = await request.text();
        if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
            return json({ success: false, message: 'Solicitação muito grande.' }, 413);
        }
        payload = JSON.parse(rawBody);
    } catch {
        return json({ success: false, message: 'Dados inválidos.' }, 400);
    }

    // Campo-armadilha: robôs costumam preenchê-lo; pessoas não o veem.
    if (payload.botcheck) {
        return json({ success: true });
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
        return json({ success: false, message: 'Preencha os campos obrigatórios corretamente.' }, 400);
    }

    try {
        const result = await sendContactEmail(data, env);

        console.log('Contato enviado', { messageId: result.id });
        return json({ success: true });
    } catch (error) {
        console.error('Falha ao enviar contato', {
            code: error?.code || 'UNKNOWN',
            message: error?.message || 'Erro desconhecido',
        });
        return json({ success: false, message: 'Não foi possível enviar agora.' }, 502);
    }
}

export default {
    async fetch(request, env) {
        const url = new URL(request.url);

        if (url.pathname === CONTACT_PATH) {
            return handleContact(request, env);
        }

        return env.ASSETS.fetch(request);
    },
};
