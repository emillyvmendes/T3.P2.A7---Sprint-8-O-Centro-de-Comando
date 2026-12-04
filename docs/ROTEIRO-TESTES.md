# Roteiro de regressão — Sprint 5

1. Inicie `npm start`; abra `/api/health` e confira HTTP 200, `status: ok`, `bancoDeDados: conectado`, timestamp. Guarde print. Verifique o indicador verde; simule offline parando servidor local e aguarde até 30 segundos (indicador deve ficar vermelho).
2. Crie uma conta de teste com e-mail novo e senha de pelo menos 8 caracteres; entre, saia e confirme que volta ao login.
3. Abra `/chat` em aba anônima: a tela de login deve ser exibida. Execute `curl.exe -i http://localhost:3000/api/chat/historico` sem token: 401 com banco disponível.
4. Diga ao chatbot "Meu nome de teste é Pedro e minha cor favorita é verde". Pergunte novamente após F5. Clique em Limpar e confirme que não lembra. Crie uma segunda conta de teste e confira que não vê mensagens da primeira.
5. Envie uma foto de banana ou maçã (PNG, JPEG ou WEBP até 2,5 MiB), pergunte sua cor. Verifique resposta e upload na pasta `rec2tri_sprint5` do Cloudinary.
6. Pergunte "Qual é a temperatura atual de Tóquio?". Confira resposta com OpenWeatherMap. Se der erro, veja o log sem divulgar credenciais.
7. Faça uma charada e confira o ranking (regressão do projeto original).
8. Rode `npm audit` e `npm test`. Revise dependências, sem `--force` automático.
9. Publique o projeto e repita os testes no domínio Vercel; preencha o relatório com PASSOU/FALHOU e evidências. Não declare testes pendentes como aprovados.
