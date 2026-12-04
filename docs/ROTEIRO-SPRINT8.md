# Sprint 8 — Centro de Comando | Guardião Tech

## Instalação e execução

1. Use Node 22.x. Copie o `.env` atualizado da Sprint 7, sem compartilhar credenciais. O banco continua `rec2tri` (`MONGODB_URI`).
2. Execute `npm install`, `npm test`, `npm run test:analytics`, `npm run test:integration`, `npm run test:socket` e `npm start`. O lockfile herdado precisa ser atualizado pelo npm antes do envio ao GitHub. Nenhuma nova chave ou dependência foi adicionada na Sprint 8.
3. Entre em http://localhost:3000 e crie ou acesse sua própria conta de teste.
4. No Atlas, Data Explorer > banco `rec2tri` > coleção `usuarios` (confirme o banco na URI), edite somente a sua conta. Adicione ou altere `role` (String) para `admin`. Salve, saia e entre novamente. O JWT novo recebe a role; contas antigas sem role são tratadas como `user`. Não altere outras contas.
5. Clique em Dashboard ou abra http://localhost:3000/dashboard.html.

## Rubrica (100 pontos possíveis; não é nota atribuída)

| Requisito | Pontos | Onde conferir | Teste |
|---|---:|---|---|
| REQ-001 | 15 | models/Usuario.js | Cadastro novo com role user |
| REQ-003 | 15 | models/Mensagem.js | tokensGastos Number, default 0 |
| REQ-002 | 15 | middlewares/apenasAdmin.js | Usuário comum recebe 403 |
| REQ-006 | 10 | routes/analyticsRoutes.js | JWT ausente/inválido recebe 401 |
| REQ-004 | 15 | controllers/chatController.js | Gemini informa metadados e tokens são persistidos |
| REQ-005 | 15 | routes/analyticsRoutes.js | Soma no MongoDB via aggregate, $group, $sum |
| REQ-007 | 15 | public/dashboard.html | Chart.js CDN e canvas graficoTokens |

## Testes manuais (registre os resultados reais)

- [ ] Admin abre dashboard; anote total de tokens, mensagens e contas. Totais podem ser zero inicialmente.
- [ ] Em outra aba do mesmo login, envie mensagem de texto e observe os tokens aumentarem sem F5. Teste clima (soma das chamadas da IA durante Function Calling), imagem e documento.
- [ ] Abra janela anônima com outra conta de teste comum. Dashboard deve negar acesso. A API `GET /api/analytics/tokens` com JWT de usuário comum deve devolver 403.
- [ ] `curl.exe -i http://localhost:3000/api/analytics/tokens` sem JWT deve devolver 401.
- [ ] Desafio extra: deixe dashboard admin aberto, e na sala pública de outra conta envie mensagem normal. Total de mensagens aumenta; tokens não aumentam. Envie `@gemini explique HTTP` e observe a resposta aparecer nos dois chats conectados e as métricas aumentarem no painel sem F5. Verifique a indicação WebSocket ativo (atualização de reserva a cada 30s não comprova o desafio).
- [ ] Confira o gráfico por dia, modalidade e hora. Mensagens antigas sem tokens são contabilizadas com zero. Não compartilhe JWT em prints.
- [ ] Confira que o modo documento continua funcionando após publicação e que limpar histórico remove o conteúdo da tela e do banco, preservando apenas metadados de atividade.
- [ ] Rode `npm audit`, revise as vulnerabilidades e publique somente arquivos sem segredos. Use Vercel Express, raiz ./, Node 22.x, Fluid Compute e variáveis de ambiente privadas. Preserve vercel.json. Teste duas abas na URL publicada, acesso admin e usuário, PDF e métricas.

## Limites

O painel contabiliza os tokens informados por respostas registradas, não uma fatura financeira. Chamadas falhas, respostas antigas e falhas de persistência podem não constar; não inventa valores. Registros RAG e sala contêm apenas metadados, não o texto. O evento administrativo contém apenas a quantidade e dispara uma nova consulta autorizada. O socket valida admin no banco na conexão e a cada 15 segundos; a API valida a role atual em cada consulta. WebSockets na Vercel têm duração limitada e reconectam. O adaptador MongoDB herdado da Sprint 7 precisa de validação real entre instâncias. O painel tem consulta periódica como contingência, não como substituto do teste WebSocket. Não foram executadas integrações com serviços reais neste ambiente.
