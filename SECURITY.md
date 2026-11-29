# Segurança e dados

## Relatar falhas

Comunique o responsável por canal privado combinado. Não publique PIN, chave, cookie, backup ou dados de clientes. Use dados sintéticos, impacto e passos mínimos para reproduzir.

## Proteções existentes

- Identidade da plataforma, escopo por salão/papel e validação no servidor.
- Histórico e Salão com gestão; pagamento operacional conforme papel, sem PIN adicional.
- Cookie de gestão HttpOnly, SameSite estrito e Secure em HTTPS.
- Inatividade de 15 minutos, máximo de uma hora; polling GET não renova a sessão.
- PIN com PBKDF2-SHA256 e salt; chave de recuperação previamente emitida, hash e uso único.
- Limites de frequência, validação, versões, guardas SQL, CSP e cabeçalhos.
- Exportação e anonimização protegidas e auditadas.

Não há garantia de ausência de falhas. Revise código, dependências e configuração após alterações relevantes.

## Não versionar

`.env*`, `.dev.vars` preenchido, `.wrangler`, bancos, backups, relatórios com clientes, cookies, tokens, PIN real e chave de recuperação. `.dev.vars.example` tem somente um marcador.

PIN e identidade dos testes são sintéticos. Não reutilize na operação real. Se um segredo vazar, revogue-o na origem; apagar o último arquivo não elimina o histórico.

## Privacidade

OCR.space recebe a imagem para leitura. Cópias JSON/CSV ficam sob proteção de quem as guarda. Anonimização no aplicativo não modifica backups já baixados. Não execute testes de escrita em produção.
