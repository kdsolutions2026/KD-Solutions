import assert from 'node:assert/strict';
import test from 'node:test';
import handler from '../api/contact.js';

function createResponse() {
    return {
        headers: {},
        statusCode: 200,
        body: undefined,
        setHeader(name, value) {
            this.headers[name] = value;
        },
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(payload) {
            this.body = payload;
            return this;
        },
    };
}

function validRequest(overrides = {}) {
    return {
        method: 'POST',
        headers: {
            host: 'kdsolutionsweb.com.br',
            origin: 'https://kdsolutionsweb.com.br',
            'content-type': 'application/json',
        },
        body: {
            nome: 'Cliente Teste',
            email: 'cliente@example.com',
            telefone: '17999999999',
            servico: 'Desenvolvimento Web',
            mensagem: 'Quero solicitar um orçamento.',
            botcheck: '',
        },
        ...overrides,
    };
}

test('função da Vercel envia um contato válido pelo Resend', async (context) => {
    const previousFetch = globalThis.fetch;
    const previousKey = process.env.RESEND_API_KEY;
    process.env.RESEND_API_KEY = 're_test';

    context.after(() => {
        globalThis.fetch = previousFetch;
        if (previousKey === undefined) delete process.env.RESEND_API_KEY;
        else process.env.RESEND_API_KEY = previousKey;
    });

    globalThis.fetch = async (_url, options) => {
        const payload = JSON.parse(options.body);
        assert.equal(payload.to[0], 'comercial.kdsolutions@gmail.com');
        assert.equal(payload.reply_to, 'cliente@example.com');
        return new Response(JSON.stringify({ id: 'vercel-message-id' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
        });
    };

    const response = createResponse();
    await handler(validRequest(), response);

    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.body, { success: true });
});

test('função da Vercel rejeita origem externa', async () => {
    const response = createResponse();
    const request = validRequest({
        headers: {
            host: 'kdsolutionsweb.com.br',
            origin: 'https://exemplo-malicioso.com',
            'content-type': 'application/json',
        },
    });

    await handler(request, response);

    assert.equal(response.statusCode, 403);
    assert.equal(response.body.success, false);
});
