# Instalação passo a passo

## 1. Preparar o computador

Instale Git e Node.js 22.13.0 ou superior. Reabra o terminal e confira:

```powershell
node --version
npm --version
git --version
```

O repositório é privado. Entre na conta GitHub com acesso quando solicitado. Não coloque tokens na URL.

## 2. Baixar e instalar

```powershell
git clone https://github.com/lucasthomazz/yuppie-hair-agenda.git
cd yuppie-hair-agenda
npm ci
```

Não copie `node_modules` de outro computador. Vite, Wrangler e Drizzle já constam nas dependências locais.

## 3. Configurar OCR, se necessário

A agenda manual não precisa de chave OCR. Para leitura real, copie o modelo e substitua o marcador pela sua chave do OCR.space:

```powershell
Copy-Item .dev.vars.example .dev.vars
```

Nunca envie `.dev.vars` preenchido ao GitHub. O código de gestão de salão vazio é criado pela interface. `MANAGEMENT_PIN_HASH` é compatibilidade para salões legados, não exigência de instalação nova.

## 4. Compilar

```powershell
npm run build
```

Gera `dist/server/wrangler.json`. O banco local persiste em `.wrangler/state`, separado do banco hospedado.

## 5. Preparar um banco local vazio

Aplique as seis migrações uma vez, em ordem. PowerShell:

```powershell
$bookingMigrations = @(
  'drizzle/0000_omniscient_queen_noir.sql',
  'drizzle/0001_familiar_shiva.sql',
  'drizzle/0002_operational_integrity.sql',
  'drizzle/0003_salon_management_code.sql',
  'drizzle/0004_core_integrity.sql',
  'drizzle/0005_management_recovery.sql'
)
foreach ($bookingMigration in $bookingMigrations) {
  node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file $bookingMigration
  if ($LASTEXITCODE -ne 0) { throw "Falha em $bookingMigration. Confira o banco." }
}
```

Bash (Linux/macOS), em banco novo:

```bash
for migration in drizzle/000{0,1,2,3,4,5}_*.sql; do
  node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file "$migration" || break
done
```

Esses comandos executam SQL diretamente, sem registrar automaticamente quais arquivos já foram aplicados. Se aparecer “table already exists” ou “trigger already exists”, interrompa e confira o estado. Não reaplique tudo em banco existente. `db:generate` cria migrações, não as aplica.

## 6. Abrir

```powershell
npm run dev -- --host 127.0.0.1 --port 5173
```

Abra http://127.0.0.1:5173 e use o botão de entrar. A prévia portátil usa a identidade fictícia `local_seedy`, restrita a loopback, sem acesso à agenda real. Não exponha essa prévia por túnel ou como servidor público.

Na gestão de um salão vazio, crie e confirme o código solicitado. Cadastre um profissional antes de agendar. Para a suíte automática, siga [Testes](TESTES.md); o runner prepara seu próprio salão descartável.

## 7. Encerrar e retomar

Use `Ctrl+C`. Depois, execute `npm run dev` na pasta novamente. Excluir `.wrangler/state` apaga o banco local; preserve seus dados antes de qualquer limpeza.

## Problemas comuns

| Sintoma | Conferir |
| --- | --- |
| Node não reconhecido | Instalação e reabertura do terminal |
| Porta ocupada | Fechar outra prévia; integrações exigem 5173 |
| Tabela inexistente | Build, seis migrações e mesmo caminho de persistência |
| OCR indisponível | Chave, conexão e limite do fornecedor |
| Gestão antiga sem configuração | Conferir credencial legada; não apagar tabelas |
| Teclado/câmera diferentes | Validar em aparelho físico |
