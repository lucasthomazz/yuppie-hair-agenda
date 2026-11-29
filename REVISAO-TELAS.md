# Revisão completa — Yuppie Hair

22/10/2026

## Correções

Agenda: filtros e busca aplicados antes da paginação; totais completos; ocupações sem truncamento; retorno correto à semana atual; horários passados removidos das sugestões. Alinhamento de horários, nomes longos, botões e cartões em telas estreitas.

Comanda e formulários: descrição livre preservada; ambiguidades visíveis; proteção contra descarte de alterações; horário escolhido destacado.

Detalhes: respostas financeiras isoladas por atendimento; confirmação de falta; cancelamento com valores recebidos exige gestão antecipadamente; novo agendamento a partir de cancelado preserva o histórico; resumo de pagamento compacto, confirmação acessível e processamento sinalizado.

Salão: expediente recolhido, alterações preservadas ao usar outras seções, bloqueios mostram início/fim, arquivo de profissional e remoção de membro exigem confirmação. Backup com muitos identificadores não excede limite de parâmetros do banco.

Gestão: teclado nativo, sem teclado próprio; rolagem interna com tela pequena e texto ampliado; retentativa mantém limite de segurança do servidor.

## Evidências

- 45 testes de domínio, calendário e OCR.
- 28 estados de interface × 4 tamanhos = 112 combinações; zero overflow e violações axe A/AA detectadas.
- 14 verificações funcionais nessa matriz.
- 11 verificações reais de navegador com persistência.
- 18 verificações reais de integração e segurança, incluindo concorrência financeira, backup, expiração e bloqueio de tentativas.
- 9 regressões reais com 103 reservas, filtros e disponibilidade.
- 8 testes de estrutura móvel; 3 cenários extras de calendário e PIN.
- 4 testes de isolamento de profissional e 6 do endpoint OCR.
- 7 regressões de UX: rascunho, cancelamento com sinal, falta, expediente e resposta financeira atrasada.
- TypeScript e ESLint passaram; detector Impeccable sem achados.

## Limites

Capturas e matriz usam Chromium com emulação móvel e APIs sintéticas. Persistência, permissões e regras foram verificadas separadamente no servidor local. Não foram feitos novos pagamentos reais nem chamadas pagas ao OCR. Testar câmera, teclado e comportamento do Safari num iPhone físico continua necessário. OCR manuscrito requer conferência humana; campos ausentes não devem ser inventados. Não há garantia de ausência total de defeitos.
