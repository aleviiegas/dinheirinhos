# Meu dinheiro

App simples de controle financeiro pessoal: entradas, gastos fora do cartão, fatura do cartão por categoria, metas e alertas de limite.

## Onde ficam os dados

Os dados ficam **só no navegador** em que você usa o app (localStorage). Nada vai para o GitHub nem para servidor nenhum. O código deste repositório é público, mas ele não tem nenhum dado seu.

- Para usar em outro computador ou no celular: aba **Backup** > Baixar backup, e no outro aparelho, Backup > Abrir um backup.
- Faça um backup depois de cada fechamento de mês.
- **Nunca** suba para este repositório o arquivo de backup (.json) nem o CSV da sua fatura.

## Como publicar no GitHub Pages

1. Crie uma conta pessoal em github.com e ative a verificação em duas etapas.
2. Clique em **New repository**, dê o nome `meu-dinheiro`, deixe como **Public** e crie.
3. Na página do repositório, clique em **Add file > Upload files** e arraste: `index.html`, `styles.css`, `app.js` e `README.md`. Clique em **Commit changes**.
4. Vá em **Settings > Pages**. Em *Branch*, escolha `main` e a pasta `/ (root)`, e clique em **Save**.
5. Em um ou dois minutos o endereço aparece no topo dessa página: `https://SEU-USUARIO.github.io/meu-dinheiro/`.

Para atualizar o app depois, é só repetir o passo 3 com os arquivos novos.

## Testar antes de publicar

Dê dois cliques no `index.html` para abrir no navegador. Na aba Importar fatura, use o `exemplo-fatura.csv` (dados fictícios) para ver como fica. Depois apague os dados de teste em Backup > Apagar todos os dados.

## Arquivo da fatura

O app aceita CSV com cabeçalho no formato do Nubank (`date,title,amount`) ou em português (`Data;Descrição;Valor`). Pagamentos da fatura anterior são ignorados automaticamente.
