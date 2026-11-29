# Testes e verificação

## Sem servidor

Após instalar dependências:

```powershell
npm test
npm run lint
npx tsc --noEmit
npm run build
```

O runner descobre `tests/*.test.mjs`. Em 25/10/2026 a auditoria passou em 109 testes unitários e 11 suítes integradas. Esse resultado é histórico: execute novamente para validar mudanças futuras.

## Integrações locais

1. Prepare build e seis migrações conforme [Instalação](INSTALACAO.md).
2. Inicie `npm run dev -- --host 127.0.0.1 --port 5173`.
3. Abra a prévia e entre com a identidade fictícia local.
4. Em outro terminal na pasta, execute `npm run test:integration`.
5. Aguarde as suítes em sequência. Não faça build, rode outro runner ou altere a identidade ao mesmo tempo.

O runner usa `127.0.0.1:5173` e D1 com `--local`. Prepara salão descartável e PIN sintético, restaurando o vínculo original ao final. Algumas suítes históricas podem deixar fixtures locais; use instalação de teste, nunca dados necessários à operação real. Não aponte testes de escrita a produção.

Cobre conclusão/pagamento, Agenda, relógio, Histórico, entrada OCR, integridade, backup, regressões, acesso/recuperação, caixa/calendário e privacidade. Não remova asserções ou enfraqueça regras para conseguir aprovação.

## Cabeçalhos do build

Com build pronto, em um terminal:

```powershell
npm start -- --port 5180
```

Em outro:

```powershell
node tests/production-headers.integration.mjs
```

Confere nonce CSP por requisição, scripts SSR, cabeçalhos, página de privacidade e API protegida. O Worker do build não oferece o login simulado da prévia de desenvolvimento.

## Navegador e aparelho

Comandos auxiliares: `test:browser`, `test:mobile`, `test:capture`. Inspecione seus scripts: cenários antigos podem exigir stdin, PIN de teste, Chromium instalado ou fixtures específicas. Não substituem o runner integrado. Quando necessário, `npx playwright install chromium` instala o navegador de teste.

No iPhone real, confira teclado/fundo, barra superior após abertura, câmera, fechar rapidamente janelas, gesto de arrasto, calendário, equipe, edição, recebimento parcial/total e retorno ao aplicativo. Confira teclado de acessibilidade e movimento reduzido. Foto simulada não mede precisão sobre manuscrito real.

Referências: [integridade](../tests/INTEGRITY.md), [situação por horário](../SCHEDULE-STATUS.md) e [animações](../MOTION.md).
