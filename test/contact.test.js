import assert from 'node:assert/strict';
import test from 'node:test';

import worker from '../worker/index.js';

function createEnv() {
    const sent = [];
    return {
        sent,
        env: {
            RESEND_API_KEY: 're_test_key',
            RESEND_FROM_EMAIL: 'onboarding@resend.dev',
            CONTACT_TO_EMAIL: 'comercial.kdsolutions@gmail.com',
            async EMAIL_API_FETCH(url, options) {
                sent.push({
                    url,
                    options,
                    body: JSON.parse(options.body),
                });
                return Response.json({ id: 'test-message-id' }, { status: 200 });
            },
            ASSETS: {
                async fetch() {
                    return new Response('asset');
                },
            },
        },
    };
}

function contactRequest(payload, overrides = {}) {
    return new Request('https://kdsolutionsweb.com.br/api/contact', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Origin: 'https://kdsolutionsweb.com.br',
            ...overrides.headers,
        },
        body: JSON.stringify(payload),
        ...overrides,
    });
}

test('envia um contato válido ao destinatário configurado', async () => {
    const { env, sent } = createEnv();
    const response = await worker.fetch(contactRequest({
        nome: 'Cliente Teste',
        email: 'cliente@example.com',
        telefone: '17 99999-9999',
        servico: 'Desenvolvimento Web',
        mensagem: 'Quero solicitar um orçamento.',
    }), env);

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { success: true });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].url, 'https://api.resend.com/emails');
    assert.equal(sent[0].options.headers.Authorization, 'Bearer re_test_key');
    assert.deepEqual(sent[0].body.to, ['comercial.kdsolutions@gmail.com']);
    assert.equal(sent[0].body.reply_to, 'cliente@example.com');
    assert.equal(sent[0].body.from, 'Site KD-Solutions <onboarding@resend.dev>');
});

test('informa falha quando a chave do Resend não está configurada', async () => {
    const { env, sent } = createEnv();
    delete env.RESEND_API_KEY;

    const response = await worker.fetch(contactRequest({
        nome: 'Cliente Teste',
        email: 'cliente@example.com',
        mensagem: 'Mensagem válida',
    }), env);

    assert.equal(response.status, 502);
    assert.equal(sent.length, 0);
});

test('rejeita origem externa', async () => {
    const { env, sent } = createEnv();
    const response = await worker.fetch(contactRequest({
        nome: 'Cliente Teste',
        email: 'cliente@example.com',
        mensagem: 'Mensagem válida',
    }, { headers: { Origin: 'https://site-malicioso.example' } }), env);

    assert.equal(response.status, 403);
    assert.equal(sent.length, 0);
});

test('rejeita dados obrigatórios inválidos', async () => {
    const { env, sent } = createEnv();
    const response = await worker.fetch(contactRequest({
        nome: 'A',
        email: 'email-invalido',
        mensagem: 'oi',
    }), env);

    assert.equal(response.status, 400);
    assert.equal(sent.length, 0);
});

test('honeypot responde sem enviar e-mail', async () => {
    const { env, sent } = createEnv();
    const response = await worker.fetch(contactRequest({ botcheck: 'on' }), env);

    assert.equal(response.status, 200);
    assert.equal(sent.length, 0);
});

test('serve os demais caminhos pelos assets da Cloudflare', async () => {
    const { env } = createEnv();
    const response = await worker.fetch(new Request('https://kdsolutionsweb.com.br/'), env);

    assert.equal(response.status, 200);
    assert.equal(await response.text(), 'asset');
});
