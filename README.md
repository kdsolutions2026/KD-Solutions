# KD-Solutions

[Visitar o site](https://kdsolutionsweb.com.br/) · [Ver o portfólio](https://kdsolutionsweb.com.br/portfolio.html) · [Montar um orçamento](https://kdsolutionsweb.com.br/orcamento.html)

Site institucional da KD-Solutions em HTML, CSS e JavaScript. As 18 páginas são estáticas e a Vercel executa uma função em Node.js para processar o formulário de contato. Não há etapa de compilação.

## Por onde começar a leitura

| Recurso | Implementação |
| --- | --- |
| Filtros do portfólio e menu de navegação | [navigation.js](assets/js/navigation.js) e [portfolio.html](portfolio.html) |
| Orçamento guiado | [quote-builder.js](assets/js/quote-builder.js) monta a mensagem para o WhatsApp a partir das escolhas do visitante. |
| Estimativa de tempo em tarefas repetitivas | [task-estimate.js](assets/js/task-estimate.js) calcula o tempo semanal e mensal na [página de automação](servicos/automacao.html). |
| Preferências de privacidade | [consent.js](assets/js/consent.js) registra a escolha do visitante no navegador. |
| Formulário de contato | [main.js](assets/js/main.js) envia os dados para [api/contact.js](api/contact.js), que valida a solicitação e chama o Resend. |

As páginas em [projetos/](projetos/) apresentam oito trabalhos do portfólio. Este repositório contém o site institucional da KD-Solutions. O código dos sistemas dos clientes fica em projetos separados.

## Executar localmente

Para explorar as páginas, abra [index.html](index.html) em um navegador. Alguns recursos visuais são carregados por CDN e precisam de conexão com a internet.

Com Node.js e npm instalados, execute os [testes da API](test/vercel-contact.test.js) na raiz do projeto.

```sh
npm test
```

Os testes simulam a chamada ao Resend e verificam o envio válido e a rejeição de uma origem externa. Eles dispensam credenciais e não enviam e-mails.

## Testar o formulário com a Vercel

Para testar um envio real, use um projeto de desenvolvimento e um endereço de destino sob seu controle. Copie [`.env.example`](.env.example) para `.env.local` e preencha as variáveis no ambiente local.

| Variável | Uso |
| --- | --- |
| `RESEND_API_KEY` | Chave privada de envio do Resend, lida apenas pela função no servidor. |
| `CONTACT_TO_EMAIL` | Destinatário. Se omitido, a função usa o e-mail comercial da KD-Solutions. |
| `RESEND_FROM_EMAIL` | Remetente autorizado no Resend. O valor padrão é `onboarding@resend.dev`. |

```sh
npx vercel dev
```

O navegador envia JSON para `POST /api/contact`. A função limita o tamanho da solicitação, valida os campos, escapa o texto usado no HTML do e-mail e devolve uma resposta sem os detalhes internos do provedor.

Em produção, configure os valores no ambiente do projeto na Vercel. Mantenha chaves, arquivos de ambiente locais e a pasta `.vercel/` fora do controle de versão.

## Publicação

A versão em produção é publicada manualmente. A regra em [vercel.json](vercel.json) impede que commits na branch `main` iniciem um deploy automático pela integração com o GitHub.
