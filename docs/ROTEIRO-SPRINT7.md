# Sprint 7 — A Nuvem em Tempo Real

## Objetivo
Adicionar a Sala Pública ao Guardião Tech usando Socket.IO e WebSocket. O modo documento, o chat privado e as demais rotas da Sprint 6 continuam separados. A sala não compartilha histórico privado nem documentos com outros usuários.

## Executar no Windows
1. Extraia o ZIP e abra a pasta `rec2tri-main` no VS Code.
2. Copie o `.env` atualizado da Sprint 6 para a raiz. Não publique o arquivo. O exemplo contém apenas nomes de variáveis.
3. Use Node.js 22.x; execute `npm install` para atualizar o lockfile e copiar os clientes de navegador para `public/vendor/`.
4. Execute `npm start` e acesse http://localhost:3000. Faça login e abra **Sala Pública · Tempo Real**.
5. Para dois usuários diferentes, use a janela normal e uma janela anônima (ou dois perfis). Crie contas de teste sem informações pessoais. Em duas abas do mesmo perfil, o login é compartilhado.

## Matriz de testes (preencher com resultados reais)

| Teste | Procedimento | Resultado esperado |
|---|---|---|
| WebSocket | Abra a sala nas duas janelas; mande `Olá, sala!` em A | A e B recebem a mensagem sem F5; indicador WebSocket conectado |
| Silêncio da IA | Converse normalmente | Não há resposta do bot |
| Invocação | A envia `@gemini explique o que é HTTP` | A e B recebem a mensagem e a resposta do Moderador Gemini |
| Identificação | Use contas distintas | Nome vindo do JWT, não do formulário; bot identificado separadamente |
| JWT | Execute `npm run test:socket` | Conexões sem token, token inválido e expirado rejeitadas; identidade adulterada ignorada |
| Digitação (desafio extra) | Digite sem enviar em A; observe B | Nome aparece; some após enviar ou parar de digitar |
| Moderação | Envie uma frase com insulto comum | Ofensa bloqueada; aviso de respeito na sala (regra local, não chamada à IA) |
| Reconexão | Desligue e religue o servidor | Cliente tenta reconectar; mensagem nova chega após reconexão |
| Regressão | Volte ao chat privado, consulte clima, envie imagem e PDF/TXT | Recursos das Sprints 5 e 6 continuam funcionando |

`npm test` executa testes de lógica e estrutura sem serviços externos.
`npm run test:integration` verifica a extração real de PDF e a rota de documento sem JWT.
`npm run test:socket` abre dois clientes Socket.IO reais contra servidor local isolado; usa um token e uma resposta Gemini fictícios exclusivamente para o teste, sem consumir API real. O teste manual acima verifica o Gemini real. Os 36 testes de lógica e estrutura foram executados sem dependências externas. Os testes de integração real ainda precisam ser executados após npm install: o registry do npm não resolveu por DNS neste ambiente.

## Publicar exclusivamente na Vercel
- Suba os arquivos testados no GitHub (incluindo lockfile atualizado, `.gitignore` e `.env.example`; exclua `.env`, node_modules e quaisquer credenciais).
- Importe o repositório na Vercel: raiz `./`, preset Express (ou Node.js se detectado), Node 22.x, comandos padrão. A entrada exporta o servidor HTTP, não apenas o app Express. `index.js` aponta para `server.js`.
- Importe as mesmas variáveis privadas do `.env` atualizado (MONGODB_URI, não MONGO_URI); PORT é dispensável. Não exponha chaves ao navegador. Ative Fluid compute se não estiver ativado. Preserve o vercel.json na raiz: inclui os arquivos auxiliares do pdf-parse, corrigindo a falha 422 observada na Sprint 6.
- Na Vercel, o adaptador MongoDB é habilitado automaticamente e compartilha eventos entre instâncias usando a coleção `rec2tri_sprint7_socket_eventos`. Atlas precisa permitir a conexão da Vercel e o usuário do banco precisa ter permissões de leitura, escrita, criação de índice e Change Streams nesse banco. A coleção usa TTL de 300 segundos (remoção assíncrona). Não use um banco com dados reais sensíveis para os testes.
- O cliente usa somente transporte WebSocket (`/socket.io`), como exigido pela Vercel. Após o deploy, repita todos os testes com duas janelas e, se possível, dois dispositivos. Confira nos logs erros de conexão ou adaptador. A hospedagem não foi validada ao vivo neste ambiente.
- WebSockets têm limite de duração por função; reconexão automática é esperada. Não há replay de mensagens perdidas durante desconexão. O histórico público fica na tela da sessão; eventos transitórios do adaptador podem permanecer brevemente no MongoDB. Rate limit e moderação básica são locais a cada instância, não proteção completa de produção. Use a sala em ambiente de teste com usuários autorizados; não é uma plataforma pública moderada para uso geral.
- Se quiser verificar duas instâncias locais, configure `SOCKET_MONGO_ADAPTER=1` no `.env`, use duas portas (PowerShell `$env:PORT=3001` no segundo terminal), aguarde a conexão e teste entre os dois sites locais. A configuração proposta utiliza o Atlas existente, sem uma chave Redis adicional.

Referências: https://vercel.com/docs/functions/websockets ; https://socket.io/docs/v4/mongo-adapter/
