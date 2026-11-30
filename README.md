# dinheirinhos 💖

Controle financeiro pessoal: entradas, gastos fora do cartão, fatura do cartão por categoria, metas e alertas de limite.

## Como os dados ficam guardados

São **dois repositórios** no GitHub:

| Repositório | Visibilidade | O que tem |
|---|---|---|
| `dinheirinhos` | Público | Só o código do app (estes arquivos). Nenhum dado seu. |
| `dinheirinhos-dados` | **Privado** | Seus lançamentos (`dados.json`) e as faturas em CSV (pasta `faturas`). |

O app público precisa estar num repositório público para o GitHub Pages funcionar de graça. Por isso os dados ficam no outro, privado, que só você enxerga. O app conversa com ele usando uma chave de acesso (token) que você cola uma vez em cada aparelho. A chave fica guardada só naquele navegador e nunca vai para o código.

**Nunca** suba faturas, cópias de segurança ou a chave para o repositório público `dinheirinhos`.

## 1. Publicar o app

1. Crie uma conta pessoal em github.com e ative a verificação em duas etapas.
2. Crie um repositório chamado `dinheirinhos`, **Public**.
3. Clique em **Add file > Upload files**, arraste `index.html`, `styles.css`, `app.js` e `README.md` e clique em **Commit changes**.
4. Em **Settings > Pages**, escolha a branch `main` e a pasta `/ (root)` e clique em **Save**.
5. Em um ou dois minutos o app fica em `https://SEU-USUARIO.github.io/dinheirinhos/`.

## 2. Criar o repositório dos dados e a chave

1. Crie outro repositório, chamado `dinheirinhos-dados`, e marque **Private**. Pode deixar vazio.
2. No GitHub, abra sua foto > **Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate new token**.
3. Dê um nome (ex.: dinheirinhos) e uma validade (ex.: 1 ano).
4. Em **Repository access**, escolha **Only select repositories** e selecione só `dinheirinhos-dados`.
5. Em **Permissions > Repository permissions**, coloque **Contents** em **Read and write**. Não precisa de mais nada.
6. Clique em **Generate token** e copie a chave (começa com `github_pat_`). Ela só aparece uma vez; guarde num lugar seguro, como o gerenciador de senhas do celular.

## 3. Conectar em cada aparelho

No app, vá em **Mais > Ver em todos os aparelhos**, preencha seu usuário, o nome do repositório e cole a chave. O app confere se o repositório é privado antes de salvar qualquer coisa. Repita no celular e em cada computador.

Num computador que não é só seu, use **Mais > Desconectar e apagar deste aparelho** quando terminar. Seus dados continuam no GitHub.

Se a chave expirar, gere uma nova (passo 2) e conecte de novo.

## Usar como app no celular

Abra o endereço no navegador do celular e use **Adicionar à tela de início** (no iPhone, pelo botão de compartilhar do Safari; no Android, pelo menu do Chrome).

## Arquivo da fatura

Em **Mais > Importar fatura**. O app aceita CSV com cabeçalho no formato do Nubank (`date,title,amount`) ou em português (`Data;Descrição;Valor`). Pagamentos da fatura anterior são ignorados.

Regras fixas de categoria: Petlove e tudo com "vet" (vet, veterinário, veterinária) vai para **Gatinhos**; Uber vai para **Uber**.

## Testar antes de publicar

Dê dois cliques no `index.html` e importe o `exemplo-fatura.csv` (dados fictícios). Para conectar o GitHub, teste já pelo endereço publicado.
