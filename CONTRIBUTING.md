# Manutenção

1. Preserve alterações e atualize com `git pull --ff-only`.
2. Crie branch curta: `git switch -c fix/descricao-do-problema`.
3. Reproduza com dados fictícios e implemente mudança delimitada.
4. Execute [os testes](docs/TESTES.md) apropriados.
5. Atualize instruções e regras afetadas, preservando marca e fluxos móveis.
6. Revise `git diff` e `git diff --cached`; não envie dados ou segredos.
7. Faça commit claro, envie a branch e peça revisão para mudanças relevantes.

Use o lockfile. Não atualize dependências incidentalmente ao editar documentação. Não remova asserções ou enfraqueça regras para conseguir aprovação. Não altere migrações já aplicadas. Publicar fonte não atualiza o aplicativo: siga [Publicação](docs/PUBLICACAO.md).
