# KD Solutions

[Site oficial](https://kdsolutionsweb.com.br/) · [Portfólio](https://kdsolutionsweb.com.br/portfolio.html) · [Orçamento guiado](https://kdsolutionsweb.com.br/orcamento.html) · [Testes da API](test/vercel-contact.test.js)

O site da KD Solutions apresenta serviços de desenvolvimento, automação e dados. O visitante pode montar um pedido de orçamento para o WhatsApp ou enviar uma mensagem por e-mail pelo formulário de contato.

As 18 páginas usam **HTML, CSS e JavaScript** sem etapa de compilação. Uma função em **Node.js na Vercel** processa o contato por e-mail. Os oito [estudos de projeto](projetos/) descrevem trabalhos da equipe. Cada aplicação de cliente tem seu próprio repositório.

## Dois caminhos para falar com a equipe

| Fluxo | Como funciona | Código |
| --- | --- | --- |
| Orçamento pelo WhatsApp | A escolha do serviço, do objetivo e do prazo atualiza a prévia da mensagem. O endereço do botão inclui apenas os campos preenchidos. | [Página de orçamento](orcamento.html) e [montagem da mensagem](assets/js/quote-builder.js) |
| Contato por e-mail | O navegador envia JSON para `POST /api/contact`. A função valida os dados, prepara o HTML do e-mail e chama o Resend. A equipe pode responder diretamente ao remetente. | [Formulário](assets/js/main.js) e [função de contato](api/contact.js) |

A chave do Resend permanece no servidor. A função verifica a origem da solicitação, limita o corpo a 16.000 bytes e escapa o texto do visitante antes de incluí-lo no HTML.

## Executar e testar

Abra `index.html` no navegador para explorar as páginas. Alguns recursos visuais vêm de uma CDN e precisam de internet. Para testar o orçamento sem iniciar uma conversa, abra `orcamento.html`, selecione um serviço e um prazo e confira a prévia antes de clicar no link externo.

Com Node.js e npm instalados, execute na raiz do repositório o comando abaixo.

```sh
npm test
```

Os [testes de contato](test/vercel-contact.test.js) simulam o Resend. Eles verificam um envio válido e a rejeição de uma origem externa, sem chave de API e sem enviar e-mails.

### Contrato do formulário

Exemplo de corpo JSON com dados fictícios para `POST /api/contact`.

```json
{
  "nome": "Cliente de teste",
  "email": "cliente@example.com",
  "servico": "Automação",
  "mensagem": "Quero automatizar um relatório semanal."
}
```

O formulário exige nome, e-mail e mensagem. Telefone e serviço são opcionais. A [função](api/contact.js) define os serviços aceitos e retorna `400` para campos inválidos, `403` para origem recusada e `502` se o provedor de e-mail falhar.

### Envio real em desenvolvimento

Para testar a integração, copie [`.env.example`](.env.example) para `.env.local` e configure um destinatário sob seu controle em um projeto de desenvolvimento.

| Variável | Finalidade |
| --- | --- |
| `RESEND_API_KEY` | Chave privada de envio, lida pela função. |
| `CONTACT_TO_EMAIL` | Destinatário de teste. Sem esse valor, a função usa o endereço comercial da KD. |
| `RESEND_FROM_EMAIL` | Remetente autorizado no Resend. O padrão é `onboarding@resend.dev`. |

Execute `npx vercel dev` na raiz e abra o endereço indicado pelo terminal. O envio pelo formulário usa o provedor real. Mantenha credenciais, arquivos locais de ambiente e a pasta `.vercel/` fora do Git.

## Outros pontos de entrada

- [Navegação e portfólio](assets/js/navigation.js) — menu e filtros da [lista de projetos](portfolio.html).
- [Estimativa de tempo](assets/js/task-estimate.js) — cálculo semanal e mensal de tarefas repetitivas na [página de automação](servicos/automacao.html).
- [Preferências de privacidade](assets/js/consent.js) — registro da escolha do visitante no navegador.

## Publicação

A publicação em produção é manual. A [configuração da Vercel](vercel.json) desativa o deploy automático da branch `main`. Configure as variáveis do ambiente de produção diretamente no projeto da Vercel.
