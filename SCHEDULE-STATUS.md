# Situação da agenda pelo horário de Brasília

## Regra

A tag principal é calculada para America/Sao_Paulo. Mais de cinco minutos antes do início: Agendado. Nos cinco minutos anteriores: Começa em breve. Entre início e término previstos: Em atendimento. A partir do término: Aguardando finalização. O relógio não grava mudanças de situação no banco e nunca conclui ou registra pagamentos sozinho.

Cancelado, Não compareceu e Concluído têm prioridade. Atrasado é uma intervenção explícita da equipe e permanece até registrar a chegada/início ou a falta. Presença confirmada é uma informação separada, decorrente da ação da equipe, nunca da passagem do tempo. Início antecipado registrado manualmente é respeitado; o término previsto continua sendo a referência para pedir finalização.

## Tempo confiável

GET /api/clock retorna o instante UTC do servidor e a zona America/Sao_Paulo, sem cache e com execução dinâmica. O navegador guarda essa referência e conta o tempo transcorrido por performance.now(), sem depender do relógio de parede do dispositivo. Verifica a virada do minuto a cada segundo; o estado React só muda ao mudar o minuto. Sincroniza a cada minuto com a página visível e ao recuperar foco/visibilidade. Em falha temporária de conexão, mantém a última referência; antes da primeira referência mostra Sincronizando horário. Navegação, seleção de hoje e calendário usam a data de Brasília conhecida. Se a agenda estava mostrando hoje, acompanha a virada do dia; datas históricas escolhidas não são trocadas.

## Persistência e conclusão

O campo lifecycle continua registrando ações da equipe: booked, confirmed, ongoing, delayed, completed e no_show. Nenhuma migração de esquema é necessária, pois a coluna existente é texto. O backup aceita delayed e mantém o formato existente. A disponibilidade considera atraso uma reserva ocupada; falta libera o horário conforme o comportamento existente.

O servidor permite concluir depois do início previsto ou de um início manual. Recusa conclusão com atraso ainda marcado, cancelamento, falta, versão antiga ou saldo pendente. A forma de pagamento deve ser registrada pela operação própria. Serviços sem cobrança continuam sem exigir pagamento fictício. Atendimentos concluídos anteriormente não são reabertos.

## Validação

- npm test: 54 testes, incluindo limites de cinco minutos, início, término, virada da data de Brasília, relógio ancorado e precedência de ações manuais.
- node tests/schedule-clock.integration.mjs: relógio dinâmico sem cache, conclusão por horário com pagamento total, atraso e chegada, falta, permissões e validação do backup com atraso. Somente API local e registros identificados como TESTE.
- node tests/completion-payment.integration.mjs: nove cenários preservam o bloqueio sem pagamento total, inclusive após estorno.
- Navegador local: observado Começa em breve passar para Em atendimento no horário de 13h22 sem recarregar. Confirmado apareceu separado de Agendado em uma reserva futura. Horário encerrado exibiu Aguardando finalização e manteve o botão bloqueado por saldo; marcar atraso trocou a tag para Atrasado.
- TypeScript, lint dos arquivos alterados e auditoria de dependências aprovados. Nenhuma cobrança real nem mudança em registros de produção foi usada nos testes.

## Limites

Em atendimento é uma previsão da agenda, não uma prova de presença. Horário de término é o combinado, sem medir duração real após atraso. Dados alterados em outro aparelho continuam sincronizados pela atualização de agenda já existente; as tags de horário mudam localmente sem esperar essa consulta.
