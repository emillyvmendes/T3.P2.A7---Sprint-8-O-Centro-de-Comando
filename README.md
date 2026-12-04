# Guardião Tech — Sprint 8 (rec2tri)

Projeto de Serviços em Nuvem: chatbot de tecnologia com cadastro, login JWT, histórico privado, ranking, reconhecimento de imagens, consulta de clima e monitoramento da API. Base: projeto rec2tri original; não é o projeto das outras sprints.

## Executar

Node.js 22, MongoDB Atlas e credenciais válidas. Copie seu `.env` já preenchido para a raiz (ao lado de `package.json`). Consulte `.env.example`. Use `MONGODB_URI`, com o banco `rec2tri`, para manter os dados separados. Não publique `.env`.

```sh
npm install
npm test
npm run test:integration
npm run test:socket
npm start
```

Abra http://localhost:3000 e http://localhost:3000/api/health. O indicador verde depende de um ping bem-sucedido ao MongoDB. Vermelho indica indisponibilidade. O modelo é definido em `GEMINI_MODEL`.

## Sprint 6: conversar com documentos

No chat, selecione **Conversar com Documento**, anexe PDF ou TXT e faça uma pergunta. O servidor extrai texto em RAM com `multer.memoryStorage()` e `pdf-parse` (worker compatível com Windows), sem salvar o arquivo original. O Gemini recebe somente o documento e a pergunta, sem histórico do chat normal e sem ferramentas. A resposta pode trazer Markdown e até três evidências literais verificadas no documento. Essa validação reduz alucinações, mas não garante correção semântica de toda resposta.

- Limite: 4 MiB por arquivo, 120.000 caracteres extraídos, 2.000 caracteres por pergunta. PDF escaneado sem texto selecionável exige OCR (não incluso).
- Marque **Manter texto no MongoDB nesta sessão** antes de enviar. O documento ativo é vinculado ao usuário e ao hash do JWT, com expiração até o fim do token (8 horas após login). Após F5, a interface recupera o documento ativo e permite novas perguntas sem reenvio. O botão **Remover documento** exclui esse texto. A saída da conta encerra o acesso pela interface; documentos não removidos expiram automaticamente pelo TTL do MongoDB.
- Use documentos fictícios ou autorizados: o texto é enviado ao Gemini e, se optar pela persistência, armazenado no MongoDB. Não envie segredos ou dados pessoais em testes.
- Nenhuma variável nova no `.env`. O modelo continua configurável e há até três tentativas em caso de HTTP 503, como na correção da Sprint 5.

**Primeiro uso:** `npm install` é necessário, porque o lockfile recebido ainda não contém as dependências acrescentadas nas Sprints 6 e 7. A rede deste ambiente não resolveu o registry do npm. Depois de instalar, envie o `package-lock.json` atualizado ao GitHub. Os testes de integração verificam PDF real e bloqueio JWT; não usam Gemini nem Atlas.

## Tecnologias e rotas

Node.js, Express, Multer, pdf-parse, Mongoose/MongoDB Atlas, JWT/bcrypt, Gemini SDK, Cloudinary (API HTTP assinada), OpenWeatherMap, HTML/CSS/JS, Marked e DOMPurify. Upload PNG/JPEG/WEBP até 2,5 MiB, enviado em JSON/base64 para respeitar o limite de corpo da hospedagem. Não envie imagens privadas: o upload padrão do Cloudinary gera uma URL acessível a quem a possuir.

- GET `/api/health`: público, 200 se o banco responder, 503 caso contrário.
- POST `/api/auth/register`, `/api/auth/login`: cadastro e login.
- POST `/api/chat/enviar`: JWT; `texto` e, opcionalmente, `imagem: {mime,data}`.
- POST `/api/chat/documento`: JWT; multipart com `documento`, `pergunta` e `manter` (`true`/`false`). Arquivo opcional quando há documento ativo.
- GET `/api/chat/documento`: JWT; consulta nome do documento ativo. DELETE na mesma rota: JWT; remove o documento da sessão.
- GET `/api/chat/historico`, DELETE `/api/chat/limpar`, GET `/api/chat/ranking`: JWT.

O histórico antigo sem identificador de usuário não é exibido, para evitar vazamento. Limpar histórico apaga o texto e a URL das mensagens da conta e preserva os registros numéricos de atividade; não exclui arquivos já armazenados no Cloudinary. O ranking usa o identificador autenticado; recomenda-se banco novo para evitar índices antigos de nome único.

## Publicação na Vercel (sem Render)

Crie um repositório com estes arquivos, incluindo `.env.example`, `.gitignore` e lockfile, mas nunca `.env` nem `node_modules`. Verifique `git status` antes do commit. Na Vercel, importe o repositório, use Express, raiz `./`, Node 22.x e comandos padrão. Importe suas variáveis privadas em Environment Variables, sem `PORT`. O `index.js` exporta o servidor HTTP com Express e Socket.IO, e o servidor conecta ao MongoDB sob demanda. Verifique que a rede do Atlas autoriza a hospedagem; prefira saída com IP fixo ou acesso restrito. Rode os testes de produção antes de entregar. A integração de deploy ainda não foi executada neste ambiente.

## Testes e auditoria anterior

Veja `docs/ROTEIRO-SPRINT6.md` para os novos testes. O roteiro e o modelo de relatório da Sprint 5 permanecem em `docs` como referência da atividade anterior. Registre resultados reais, incluindo falhas. Execute `npm audit` para verificar dependências e revise antes de publicar. UptimeRobot é desafio opcional; não é necessário usar Render nesta arquitetura. Nunca compartilhe chaves secretas.

## Sprint 7: sala pública em tempo real

Abra **Sala Pública · Tempo Real** depois de fazer login. O Socket.IO utiliza WebSocket direto com autenticação JWT. O servidor identifica o autor pelo token assinado; mensagens normais são retransmitidas para todos, e `@gemini` ou `@bot` invoca o moderador Gemini. Insultos de uma lista básica são bloqueados com um aviso local de moderação. O indicador de digitação é o desafio extra escolhido. O chat privado e o modo documento permanecem separados. Use somente contas de teste e não compartilhe informações pessoais na sala.

Na Vercel, o adaptador MongoDB distribui eventos entre instâncias, usando `rec2tri_sprint7_socket_eventos` com TTL de cinco minutos. Não é necessário adicionar novas credenciais. Mantenha o `vercel.json` para preservar os workers de PDF. A distribuição real entre instâncias, conexão com a IA e deploy ainda precisam de validação. Veja [roteiro da Sprint 7](docs/ROTEIRO-SPRINT7.md) para os testes e limitações.

## Sprint 8: Centro de Comando

Acesse `docs/ROTEIRO-SPRINT8.md`. O dashboard usa a API `GET /api/analytics/tokens`, protegida por JWT e RBAC. A role de novos usuários é sempre `user`. Promova somente sua própria conta de teste no Atlas e entre novamente. As métricas de texto, imagens, documentos e sala são gravadas em `Mensagem` e agregadas pelo MongoDB. O histórico privado não mostra registros técnicos. O evento `novoGastoDeToken` é enviado somente à sala administrativa autenticada; o painel consulta a API novamente, com atualização periódica de reserva. Não há conversão para dinheiro nem garantia de contabilização de requisições que falharam antes de persistir. O Chart.js depende da CDN. Execute `npm run test:analytics` após instalar as dependências.
