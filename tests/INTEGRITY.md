# Regressões de integridade

`node tests/completion-payment.integration.mjs` verifica a regra de finalização com o servidor local ativo em 5173 e o PIN sintético local `482619` já configurado. Cria dados identificados como TESTE somente no banco local. Cobre pagamento ausente, tentativa de informar recebimento diretamente na finalização, sinal, forma inválida, versão antiga, total recebido, estorno que reabre saldo, serviço sem cobrança e presença do concluído no histórico. Pagamentos devem ser registrados pela operação própria; selecionar uma forma sem salvar não libera a conclusão. Serviços sem cobrança não exigem um pagamento fictício de zero reais.

`npm run test:integrity` usa exclusivamente `127.0.0.1:5173`, a identidade fictícia do adaptador local do Sites e comandos D1 com `--local`. Não usa credenciais de produção. Cada execução cria um salão de teste com identificador aleatório, configura seu próprio PIN sintético e restaura o vínculo original da identidade local no bloco `finally`.

Prepare dependências, execute o build e aplique as migrações de `drizzle/` em ordem no banco local. Com `npm run dev -- --host 127.0.0.1 --port 5173` ativo, rode a suíte em outro terminal. Não execute um build simultaneamente: ele recria a configuração utilizada pelo teste.

Os cenários cobrem primeiro acesso, papéis, idempotência, falha de auditoria com rollback da reserva e do pagamento, recuperação de pagamento ausente, 202 atendimentos/1.002 pagamentos, reconstrução do banco operacional vazio, isolamento de código e sessão encerrada. Os resultados são gravados em `outputs/fixes/integrity.json`, ignorado pelo Git.

O teste não envia fotografias ao OCR, não executa cobranças e não altera banco remoto. Acessibilidade integral, câmeras físicas e aceite de convites entre contas reais exigem validação adicional com usuários e aparelhos.

## Recuperação de grandes históricos

`npm run test:recovery` cria outro salão fictício, testa mais de 10.000 atendimentos, sinal e estorno, restauração em banco vazio, reenvio, cópias por período e limite de bytes. Um conjunto acima de 12 MB é dividido por datas e recuperado integralmente. O vínculo original da identidade de teste é restaurado em `finally`; os resultados ficam em `outputs/fixes-round2/recovery.json`.

Execute as suítes de integração em sequência: elas usam a mesma identidade local. Não execute build simultaneamente às suítes, pois os comandos D1 locais leem a configuração gerada em `dist/`. `npm run test:ocr-input` valida o corpo JSON do OCR sem chamar o fornecedor.

## Agenda diária sem paginação

`node tests/data-pagination.cjs` usa apenas a API local e recebe a configuração de teste por entrada padrão oculta. Confere 103 agendamentos na lista diária completa, compatibilidade com o antigo parâmetro de página, filtro, busca, disponibilidade, mudança de dia e paginação independente do Histórico (100 + 3). Registros sintéticos são cancelados ao final e os profissionais de teste são arquivados.

## Relógio e situação automática

`npm test` inclui `tests/schedule-state.test.mjs`. Com a prévia local em 5173 e o PIN fictício 482619, `node tests/schedule-clock.integration.mjs` confere sincronização sem cache, conclusão pelo horário com total recebido, atraso/chegada, falta, backup e permissões. As fixtures são exclusivamente locais e identificadas como TESTE. Consulte SCHEDULE-STATUS.md para a regra completa.
