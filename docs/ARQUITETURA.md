# Arquitetura e decisões existentes

Descrição da implementação importada; não representa mudança de plataforma.

## Requisição

Navegador → Worker/Vinext → rota `app/api/` → contexto autenticado e regras → D1/SQLite → resposta e atualização da interface.

| Diretório | Responsabilidade |
| --- | --- |
| `app/` | Páginas, rotas e estilos; `salon-app.tsx` coordena operações |
| `components/` | Janelas, calendário, configurações e relatórios |
| `lib/` | Contratos, segurança, agenda, backup, relatórios e OCR |
| `db/schema.ts` | Schema Drizzle |
| `drizzle/` | SQL ordenado, journal e snapshots |
| `worker/index.ts` | Entrada do Worker e cabeçalhos |
| `scripts/` | Execução portátil, ambiente e runners |
| `public/` | Marca, ícones, manifesto e recursos de leitura |
| `tests/` | Políticas unitárias e integrações locais |

## Validação em duas camadas

A interface explica campos e ações. O servidor é a autoridade para identidade, salão, papel, versão, expediente, saldo e transição. Esconder um botão não substitui proteção na API.

## Salão e concorrência

A identidade associa-se a salão e papel. Versões impedem sobrescritas concorrentes; guardas SQL reforçam referências, valores e períodos. Pagamentos e auditoria exigem consistência. Não remova triggers para contornar falhas de validação.

## Atendimento e dinheiro

O ciclo do atendimento é separado dos lançamentos financeiros. Relatório de serviços usa data agendada; caixa usa data do pagamento/devolução em Brasília. Serviço com cobrança exige quitação para finalizar. O relógio não conclui ou cria pagamento; estorno não é nova venda.

## Interface móvel e relógio

O servidor fornece referência de tempo em Brasília. A interface sincroniza ao voltar e atualiza situações sem recarga. A tela usa rolagem interna e janelas com arrasto. Animações devem preservar foco, liberação da página após fechar e movimento reduzido.

## Dependências de plataforma

Produção depende do contexto autenticado Sites e D1. Prévia portátil usa identidade sintética em loopback. `.openai/hosting.json` mantém o vínculo existente. `.sites-runtime` é estado local e não deve ser versionado.

Não há autenticação independente pronta para qualquer hospedagem, offline ou mensageria automática. Biblioteca instalada não significa funcionalidade implementada. Licenças de terceiros permanecem junto aos componentes.
