# Yuppie Hair — Agenda do salão

Aplicativo web para celular: agendamento, leitura de comandas, acompanhamento de atendimentos e gestão do salão.

**Site:** https://yuppie-hair-agenda.epicbrush2.chatgpt.site/

O GitHub guarda o código. O site continua hospedado no Sites; um push aqui não publica alterações automaticamente.

## Documentação passo a passo

1. [Instalação](docs/INSTALACAO.md): baixar, configurar e executar localmente.
2. [Guia de uso](docs/GUIA-DE-USO.md): abas e regras.
3. [Testes](docs/TESTES.md): verificar alterações com dados fictícios.
4. [Publicação](docs/PUBLICACAO.md): atualizar o mesmo endereço e recuperar versões.
5. [Arquitetura](docs/ARQUITETURA.md), [Segurança](SECURITY.md) e [Contribuição](CONTRIBUTING.md).

## Funcionalidades

- Agenda diária completa, calendário, busca e filtro por profissional.
- Agendamento com descrição livre, cliente, valor, duração, profissional, data e hora.
- Situação acompanhada pelo relógio de Brasília e ações da equipe.
- Pix, débito, crédito, dinheiro, sinais, recebimentos parciais e estornos registrados.
- Histórico, relatórios de atendimentos e caixa, CSV e backup com prévia.
- Profissionais, expediente, ausências e convites de equipe.
- Foto de comanda com conferência antes de agendar.
- Código de gestão, recuperação e ferramentas de privacidade.

## Tecnologias e requisitos

React 19, TypeScript, rotas App Router, Vinext/Vite, Cloudflare Workers, D1/SQLite e Drizzle. Autenticação hospedada pelo Sites/ChatGPT. Transições respeitam movimento reduzido.

Use Node.js **22.13.0 ou superior**, npm e Git. Versões exatas no lockfile.

```powershell
git clone https://github.com/lucasthomazz/yuppie-hair-agenda.git
cd yuppie-hair-agenda
npm ci
npm run build
```

Prepare o banco conforme [Instalação](docs/INSTALACAO.md) antes de abrir a prévia.

| Comando | Finalidade |
| --- | --- |
| `npm run dev` | Prévia local na porta 5173 |
| `npm run build` | Compilar e gerar configuração do Worker |
| `npm start -- --port 5180` | Executar build no Worker local |
| `npm test` | Testes unitários sem servidor |
| `npm run lint` | Análise estática |
| `npx tsc --noEmit` | Verificação de tipos |
| `npm run test:integration` | Integrações; exige servidor e banco locais |
| `npm run db:generate` | Gerar migração nova; não aplica SQL |

## Limites e cuidados

O aplicativo registra pagamentos feitos fora dele; não cobra nem transfere dinheiro. Não há offline, WhatsApp automático, estoque ou recorrência. OCR.space recebe a fotografia para leitura. Teclado/câmera do iPhone e precisão sobre manuscritos exigem teste físico.

Não envie bancos, backups de clientes, PIN real, chaves ou tokens ao GitHub. O PIN sintético dos testes só se destina a salões locais descartáveis.

## Origem e licença

Importação baseada no commit Sites `7b9079b641b42da763c9a859ed484622968152ba`, versão 53 publicada em 25/10/2026. Documentação organizada em 29/11/2026. O histórico anterior permanece no checkout original; dados e artefatos locais não integram a importação.

Projeto privado, sem licença de código aberto concedida nesta entrega. Preserve as licenças de terceiros em `vendor/` e `scripts/`.
