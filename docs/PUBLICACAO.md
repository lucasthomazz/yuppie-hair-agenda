# Publicação e recuperação

## GitHub e site

GitHub guarda fonte. O site é servido pelo Sites em https://yuppie-hair-agenda.epicbrush2.chatgpt.site/. Não há GitHub Actions de publicação configurado nesta importação. GitHub Pages não executa o backend Worker/D1.

## Atualizar o mesmo Site

1. Revise a alteração e execute os testes adequados.
2. Confira `.openai/hosting.json`: reutilize o project_id existente. Não crie outro Site para atualizar este aplicativo.
3. Use o fluxo oficial do plugin Sites instalado no Codex para preparar fonte e compilar. Helpers de publicação pertencem ao plugin, não a este repositório.
4. Envie o estado exato ao repositório de origem Sites. Salve uma versão vinculada ao commit enviado, com pacote compilado desse mesmo commit.
5. Publique a versão salva, preservando endereço e audiência. Aguarde confirmação de sucesso.
6. Confira o site publicado, entrada, Agenda, gestão e fluxo representativo. Qualquer gravação de teste deve usar dados fictícios identificados.
7. Registre versão, commit, testes, data e migrações na entrega.

Os helpers mudam conforme a versão do plugin; consulte o skill Sites instalado. Não dependa de caminhos absolutos de outro computador.

## Infraestrutura e segredos

Configure `OCR_SPACE_API_KEY` nos segredos de runtime Sites, nunca em código cliente, GitHub ou `NEXT_PUBLIC_*`. O binding D1 chama-se `DB`. O project_id identifica o Site; não é uma senha nem concede acesso ao banco.

Hospedar fora do Sites exige adaptar autenticação confiável, bindings e implantação. Expor cabeçalhos de identidade controlados pelo visitante é inseguro. `wrangler deploy` sozinho não reproduz a infraestrutura do aplicativo.

## Migrações

Evolua `db/schema.ts` e `drizzle/` juntos. `npm run db:generate` prepara nova migração; revise SQL, journal e snapshots. Não altere SQL já aplicado. Não troque `--local` por `--remote` nos comandos de testes.

O fluxo Sites aplica migrações pendentes durante a publicação. Preserve cópia operacional protegida antes de mudanças estruturais. Migrações 0004/0005 acrescentaram proteções e recuperação sem reescrever registros antigos.

## Voltar uma versão

Selecione uma versão anterior salva no Sites e publique pelo fluxo autorizado. Confira compatibilidade com o schema atual: voltar código não desfaz migrações nem restaura dados. Não apague tabelas como tentativa de reversão. Recuperação operacional usa cópia do mesmo salão, prévia e avisos.

## Manter fonte no GitHub

Preserve alterações locais antes de atualizar:

```powershell
git pull --ff-only
npm ci
```

Exemplo de envio de documentação:

```powershell
git add README.md docs
git diff --cached
git commit -m "docs: atualizar instruções do projeto"
git push origin main
```

Para código, selecione arquivos e rode testes. Não use force-push para resolver divergência sem entender o histórico. Esse push não publica o site.
