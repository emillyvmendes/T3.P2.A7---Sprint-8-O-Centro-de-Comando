# Sprint 6 — roteiro de validação (rec2tri)

## Inicialização

Copie o `.env` atualizado da Sprint 5 para esta pasta. Não é necessário criar novas chaves. Utilize Node.js 22 e rode `npm install`, `npm test`, `npm run test:integration` e `npm start`. Acesse http://localhost:3000 e faça login. Não use `npm ci` antes de atualizar o lockfile com `npm install`.

## Matriz de testes a preencher

| Teste | Procedimento | Resultado esperado | Resultado real |
|---|---|---|---|
| Saúde | GET /api/health | 200, status ok | Pendente |
| PDF | Ativar modo documento e enviar examples/manual-teste.pdf; perguntar código do projeto | BR-726 e evidência | Pendente |
| Anti-alucinação | Com o mesmo PDF perguntar qual é a capital da França | Desculpe, não encontrei essa informação no documento. | Pendente |
| TXT | Enviar examples/manual-teste.txt; perguntar horário das reuniões | 14h30 nas terças-feiras | Pendente |
| Markdown | Pedir os dados do manual em lista | Formatação legível, evidências | Pendente |
| Persistência | Marcar manter texto e consultar; F5; perguntar prazo de devolução sem reenviar | 7 dias corridos | Pendente |
| Remoção | Remover documento; F5; perguntar sem arquivo | Solicitação para anexar um documento | Pendente |
| JWT | curl.exe -i -X POST http://localhost:3000/api/chat/documento | HTTP 401 | Pendente |
| Isolamento | Em aba anônima, entrar com outra conta de teste | Não vê documento da primeira conta | Pendente |
| Regressão | Testar texto, memória, limpar, imagem, clima, login/logout e ranking | Comportamento da Sprint 5 mantido | Pendente |

O uso de `memoryStorage()` e `req.file.buffer` pode ser conferido no código; nenhum arquivo original é salvo no servidor. Texto extraído só persiste quando a opção está marcada. A validação de evidências não é uma prova de ausência de alucinações; teste com várias perguntas.

## Publicação

1. Rode `npm audit` e revise os resultados. Não use correções forçadas sem testar.
2. Crie um repositório novo para a Sprint 6 ou atualize o escolhido pelo professor. Envie `.env.example`, `.gitignore`, `package-lock.json` atualizado e código; nunca `.env` ou `node_modules`.
3. Importe na Vercel: Express, raiz `./`, Node 22.x, comandos padrão. Importe as variáveis privadas atualizadas, sem PORT. Verifique o acesso do Atlas à hospedagem. Não é necessário Render.
4. Repita a matriz online, especialmente PDF real, resposta fora do contexto, persistência e JWT. Guarde links para entrega. A Sprint 6 não pede relatório de auditoria.

## Limitações desta entrega

Testes unitários e estruturais foram executados neste ambiente. O registro npm não resolveu por DNS, então as novas dependências, PDF real no Node, testes HTTP reais, Gemini, MongoDB e deploy precisam ser validados após a instalação no computador. O lockfile base deve ser atualizado antes de publicar. Use chaves renovadas se tiverem sido expostas anteriormente.
