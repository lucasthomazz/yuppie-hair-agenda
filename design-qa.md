# Busca primeiro — painel da Agenda

final result: passed

## Referência e evidências

- Opção selecionada: referência visual aprovada no histórico do projeto (arquivo local não distribuído).
- Captura de navegador: outputs/search-first/search-first-390.jpg.
- Comparação conjunta completa: outputs/search-first/comparison.jpg.
- Comparação focada no componente: outputs/search-first/comparison-focus.jpg.
- Fonte normalizada proporcionalmente para 390 × 844; implementação 390 × 844 CSS e pixels, densidade 1 confirmada. Recortes focados alinham o início do painel em cada imagem, sem esticar. Uma captura anterior tinha tamanho antigo do navegador e foi rejeitada; a comparação final usa a captura conferida de 390 × 844.
- Estado: Agenda de 24/10/2026, toda a equipe, busca vazia. Dados de teste locais: três pendentes e R$355 previstos. Os valores diferentes do exemplo são os dados reais da fixture.

## Fidelidade e escopo

O componente segue a ordem da proposta: busca visível, rótulo Profissional, um seletor e uma linha de resumo. Retirados o acordeão, os atalhos repetidos e os cartões grandes. Sem achados visuais P0/P1/P2 acionáveis na comparação final.

Tipografia: sistema do produto, campos 16px, rótulo e resumo 14px, numerais tabulares. Espaçamento: controles com 48px de altura e separação de 14px, uma linha de resumo e divisor inferior. Cores: branco e tons claros de roxo, roxo oficial nos ícones e foco, texto principal escuro. Ativos: ícones da biblioteca existente e logotipo oficial preservados. Texto: Buscar atendimento, Profissional, Toda a equipe e previsto, sem sugerir recebimento realizado.

O foco do select inicialmente aparecia dentro da caixa como um retângulo separado (P2); foi transferido para a caixa externa, preservando destaque por teclado. A nova captura e comparação mostram o estado final sem esse problema. Campos também mantêm foco visível ao digitar.

A alteração é somente do painel. Cabeçalho, botão de calendário, leitura de comanda, navegação entre dias e lista de horários permanecem os do produto publicado. Não foram copiadas as variações de cabeçalho/lista incidentais da imagem gerada. A comparação focada confirma a hierarquia, os controles e o ritmo do componente selecionado.

## Verificações

- Toda a equipe: três pendentes e R$355 previstos na fixture.
- Profissional Lucas: um pendente e R$85 previstos.
- Busca combinada sem resultado: zero e R$0, com orientação para limpar o campo.
- Limpeza da busca e seleção de toda a equipe recuperam os resultados.
- Resumo mostra Atualizando resumo enquanto os filtros aguardam resposta, evitando apresentar totais antigos como atuais.
- 320, 390, 768, 1024 e 1440px: sem overflow horizontal, seletor com 48px.
- Console sem erros capturados. TypeScript e lint do arquivo alterado aprovados. Nenhuma alteração na API, permissões ou cálculos.

## Checklist

- [x] Busca sempre visível.
- [x] Seletor único com os nomes cadastrados.
- [x] Resumo compacto, vindo do servidor.
- [x] Estados vazio, carregando e foco verificados.
- [x] Comparação integral e focada realizadas.

Nenhum P3 necessário. Não foi realizado teste físico de teclado no celular.


## 2026-10-24 — Agenda: filtro integrado aprovado (terceira imagem)

Scope: toolbar, search and professional selection. Existing timeline, status, payment rules, scanner screen and bottom navigation retained.
Source: exec-b5e6ca36-c584-4390-a470-93777f430c09.png, 853×1844, approximately 390×844 CSS.
Implementation: ../filtro-equipe-local.jpg, 390×844, in-app browser. Source and implementation opened together in comparison inputs. Local dataset has many earlier test professionals; unlike the source's three professionals, it deliberately exercises a bounded scrollable list. Operator navigation remains restricted to Agenda/Comanda; production owner navigation remains unchanged.

Initial P2: oversized gap between toolbar and search; date wrapped and made both actions taller. Fixed toolbar spacing and abbreviated visible date, retaining full date in accessible name. Final recapture confirms both actions 48px, search/Equipe 48px, consistent gutters, inline lilac selection and magenta radios, no native blue popup or duplicated top scanner button. No remaining P0/P1/P2 in scope.

Browser validation: 390×844 and 320×740, no document horizontal overflow. Narrow layout wraps search/Equipe without clipping. Selection Lucas updates records and summary to 1/R$85 immediately. Search Mariana combines correctly. Empty professional shows empty state. Escape closes panel and restores trigger focus. Calendar opens; Agendar opens existing form with selected professional. No data saved. Console errors empty. List stays open while selecting so keyboard radio navigation is usable; name persists in closed trigger.

Typography/icon/logo system preserved. Date shortened responsively for legibility. Differences in appointment data and existing timeline are intentionally outside this scoped filter change.

final result: passed


## 2026-10-24 — Atendimento: fechar por arrasto e Editar no cabeçalho

User reference: codex-clipboard-81b2cb46-2824-4cea-b447-d927c7b7d95e.png (561×779); implementation ../atendimento-arrastar-local.jpg (390×844). Viewed together, assessing the requested header change rather than pixel equality across different viewport widths. Existing content and payment rules retained. X removed on read-only appointment detail; accessible grab button and Escape retained. Editar moved into the same flex row as Atendimento, with equal vertical centers; pointer gestures exclude Editar.

Verified in in-app browser: short 15px downward drag snaps back; 146px drag dismisses and restores focus to originating agenda item; final header retested with 142px drag. Editar opens existing edit form; closing unmodified form saves nothing. At 390×600, scrolling reaches bottom actions without dismissing the dialog. Pointer capture handles movement outside header; pointercancel/lost capture reset offsets. Reduced-motion disables transition. Other form sheets preserve close button and existing unsaved-change/busy checks.

Unit tests cover distance, direction, diagonal rejection, small movement and quick gesture thresholds. Full suite: 57 passed. TypeScript and scoped ESLint passed. No P0/P1/P2 within requested scope.

final result: passed


## 2026-10-24 — Menu Presença e foco da janela

Source: user phone screenshot WhatsApp Image 2026-10-24 at 14.01.49.jpeg. Implementation: ../presenca-menu-local.jpg at 390×844. Compared together for the approved scoped changes: compact presence control next to time status, replacement of lower presence/late/no-show actions, removal of oversized initial focus outline. Existing header Editar, swipe dismissal, payments and cancellation preserved. Menu overlays temporarily only when opened; no added permanent rows.

Initial focus now on dialog, outline none; keyboard focus still visible on compact 64px grab button and menu summary. Dialog focus/restore lifecycle remains once per mounted sheet. Browser checks: open/closed menu, confirmation and delay persisted on local DEMO Camila, no-show action exercised locally through existing confirmation path (native dialog caused automation timeout, later agenda read confirmed local record removed). Production records untouched. Escape closes only expanded menu and restores summary focus; Tab/blur closes when leaving menu. At 320px, menu bounds 79..303, no horizontal overflow. 390px visually checked; no duplicate lower actions or extra confirm-presence CTA. Console errors empty. Full 57 tests passed; TypeScript, scoped ESLint and diff check passed.

No remaining P0/P1/P2 in scope. Native focus behavior on physical iPhone not directly available in this environment; initial dialog focus and compact control replace the reported full-width focus target.

final result: passed


## 2026-10-24 — Editar agendamento: visual aprovado

Reference: exec-6fe3659b-ffb7-455b-a020-ca30617cce30.png, 853×1844 (approximately 390×844 CSS). Implementation: ../editar-agendamento-local.jpg at 390×844. Both opened together. Approved structure implemented: white sheet, compact purple title/Voltar, Cliente e serviço / Quando e com quem, date and time paired, duration and calculated end paired, compact fields, sticky Save/Discard footer. Client is text, not a dropdown, as explicitly stated with the preview. Duration retains arbitrary valid numeric minutes 5–720 instead of an illustration-only preset selector.

Initial P2 findings: global fieldset display:block ignored row gaps and legacy heading tint differed from reference. Fixed using scoped flex layout, intentional 12px gaps and white heading. Final capture reviewed. Additional collapsed availability/management sections preserve existing capabilities; they and optional contacts remain scrollable behind the sticky footer on shorter screens. No permanent duplicate booking summary/instruction panel in edit mode. New/scan creation retains its existing UI and validation.

Browser checks: 390×844 and 320×740, no horizontal overflow, Save stays visible. Required client blank disables Save. Duration 45→60 recalculates end13:45→14:00. Past time correctly rejected by existing server guard; choosing a free17:00 slot and editing service saved locally, versioned update persisted and agenda showed17:00–17:45. Voltar unmodified returns to same detail. New booking still shows original fields and defaults. Swipe returns edit to detail, and pointer capture now stays on original hit element so tap on grab also works (browser-verified); excludes header actions. Existing dirty-change confirmation retained for Back, Discard, Escape and swipe, reviewed in source. Production demo data not edited in QA.

57 unit tests, TypeScript, scoped ESLint and diff checks passed. No P0/P1/P2 remaining in requested scope.

final result: passed


## 2026-10-24 — Editar: janela, topo e rodapé fixos

Approved follow-up: header and save footer fixed; fields scroll independently, no scrollbar; remove duplicate Discard action; preserve Back/swipe with existing dirty-change confirmation. Implemented with flex areas, overflow hidden on dialog/inner/form, separate edit-form-scroll, static non-overlapping footer. Existing form remains single form including submit; errors scroll into the field viewport.

Evidence ../editar-fixo-local-topo.jpg and ../editar-fixo-local-rolagem.jpg at 390×844 opened together. Before/after measured: dialog top12→12 and scrollTop0→0, header top20→20, footer top771→771, fields scroll0→81, underlying main scroll2021→2021. Optional row bottom734.7 is above footer771 after scrolling. At320×600: header20, footer527, dialog scroll0, fields325; no horizontal overflow. Fields and optional inputs remain reachable with no overlay. Swipe on header after scrolling returns to Atendimento. Existing native dirty confirmation path exercised locally; automation timed out during native prompt and later returned to detail without saving optional phone, so native cancellation itself was not verified. Guard unchanged in source. No production data writes in QA.

57 tests passed; TypeScript, scoped ESLint and diff checks passed. Console errors empty. No P0/P1/P2 remaining in requested layout scope. Physical iOS keyboard/bounce not directly available; viewport resize tested.

final result: passed


## 2026-10-24 — Primeira opção: formulário essencial

Selected visual: first displayed image exec-acc13b2f-76ea-46d6-9a63-8b8c80b6da25.png, 853×1844 (about390×844CSS). Implementation ../editar-essencial-local.jpg at390×844, opened together for comparison. Essential order matched: client, service, value/duration paired, professional, date/time paired, calculated end, collapsed More details, fixed Save. Intermediate section titles removed. Existing fixed heading/back, independent fields scroll, swipe and dirty protection retained. Numeric duration retains valid5–720 range, price prefix is decorative currency while payload remains raw decimal. Native date/time retain their accessible controls. Professional uses theme-aligned disclosure with labelled buttons and current selection.

Browser: 390×844 and320×740, no horizontal overflow; paired labels/inputs align. Availability absent on initial open; changing professional/duration reveals current suggestions. Selecting same professional closes without marking dirty; selecting Bruno updates draft and availability. Empty client disables Save. Local DEMO edit saved professional Bruno, duration60, service text,17:00–18:00 and correct priceR$85; backend result verified in agenda. More details reveals phone/guardian; management override retained inside it for managers. Required active professional added to missing-field validation to preserve original native required-select semantics. Production records untouched during QA.

No nested decorative cards or permanent suggestion panels. Deliberate differences from mock: real native date/time icons and shorter unit placement; no loss of functionality. Console errors empty,57 tests passed, TypeScript/scoped ESLint/diff checks passed. No remaining P0/P1/P2 in scope.

final result: passed


## 2026-10-24 — Novo agendamento no padrão essencial

Visual source: ../editar-essencial-publicado.jpg. New form: ../novo-agendamento-local.jpg at390×844. Compared together. Shared approved layout: white fixed sheet, drag handle, compact title/Voltar, essential client/service fields, value/duration paired, themed professional picker, date/time paired, contextual availability and More details, fixed Agendar footer. New mode hides redundant guidance/summary; OCR review retains its separate review content. Shared UI flag compactBooking is separate from editing, preserving POST for creation and PATCH for edits, correct titles and close targets.

Browser checks: blank Agendar disabled; short14px drag stays open,146px drag closes to agenda. Filled local DEMO Novo formulário with service/R$65/professionalLucas, selected18:00 suggestion, calculated18:30, Agendar created persisted record in local agenda with correct staff/value/duration30. Opened created record in edit: Editar agendamento/Salvar alterações retained. Blank Voltar returns agenda. At320×600, fields scrolled174px while dialogscroll0/header20/footer527/main0 stayed unchanged; no horizontal overflow.390×844 visual passed, console errors empty.

Existing close() dirty-change confirmation and busy guard reused for new manual form; edit retains its return-to-detail behavior. No production records created by QA.57 tests, TypeScript, scoped ESLint and diff checks passed. No P0/P1/P2 remaining in scope.

final result: passed


## 2026-10-24 — Altura adaptada ao conteúdo em Editar e Novo

User source: codex-clipboard-65d72777-6563-41a8-aa07-496adab0089d.png. Accepted comparisons: ../editar-altura-compacta-local.jpg (560×900) and ../novo-altura-compacta-local.jpg (390×844), opened with source. CSS-only change: intrinsic dialog/inner height with inherited viewport max-height; existing flex areas still constrain the scrolling body. Removed duplicate bottom margin so closed More details has16px before footer. New collapsed dialog742px instead832 on390×844; editing775px on560×900 and800×1000. No excessive filler remains.

Expanded New reaches832px viewport cap. While fields scroll0→86, dialogscroll0/top12/header20/footer771 remain unchanged. At320×600, dialog588, fields154, dialogscroll0, header20/footer527; no horizontal overflow. Collapsing shrinks naturally. Desktop800×1000 checked: bottom984, height775, gap16. Gesture on resized edit header returns to Atendimento. No data changes in either environment during this QA. Existing no-scrollbar styles and native dirty confirmation unchanged.

CSS diff check passed; deployment build required next. No TS/logic changes, no unnecessary unit rerun. Physical iOS not directly exercised. No P0/P1/P2 in requested scope.

final result: passed


## 2026-10-24 — Remover Voltar de Novo agendamento

Scoped one-condition change: header action renders only for compact edit mode. Novo agendamento keeps grab/drag, native Escape and existing dirty-change/busy protection. Local screenshot ../novo-sem-voltar-local.jpg at390×844 inspected: only title and grab at top; form/footer unchanged. Browser drag146px closes blank New sheet; existing Edit still has Voltar. No data writes. Diff check passed; deployment build follows. No P0/P1/P2 in this small change.

final result: passed


## 2026-10-24 — Calendário próprio, seleção circular e foco discreto

Source: user codex-clipboard-d47ce6de-5960-46d4-98b5-422ece878614.png and date-field focus crop462b0ec8. Implementation ../calendario-semanal-local.jpg and ../calendario-mensal-local.jpg,390×844. Source and current captures opened together. Replaced native date input/popup with themed month disclosure; week remains compact, selected day uses50% circle, Today pill, rounded20px panel, thin lavender lines and2px rounded focus for keyboard.12px toolbar gap retained. No native date input remains in agenda calendar, so native square/blue date popup and text-field outline are removed. Form date inputs outside calendar are unchanged.

Browser checks: weekly state, month42days, nextmonth navigation without changing selected appointment date, Escape restores selected-date month/week; reopening resets month correctly. Selecting26Oct updates agenda date and returns weekly view; nextweek selects31Oct; Today returns24Oct. Past dates/month navigation remain disabled without admin.320px and390px no horizontal overflow; selectedradius50%. Console errors empty. No appointment data writes.

TDD: new month helpers initially failed missing exports, then tests passed for42 unique dates/Monday–Sunday layout, leapFeb29 and year rollover. Full60 tests passed, TypeScript/scoped ESLint/diff checks passed. Existing historical standalone mobile-frame.cjs references pre-toggle/native-date UI and was already incompatible with initial collapsed calendar; not executed or weakened. No P0/P1/P2 in requested scope. Physical iOS not directly tested; keyboard Escape and native button-based interaction verified in desktop browser.

final result: passed


## 2026-10-25 — Registrar pagamento, opção 3

Final result: pass. Compared the selected generated visual (exec-d9c027cb-2c1a-4a37-ad9f-e5258cbcb9ba.png) and pagamento-opcao3-local.jpg together. Same identity, large editable amount, balance row, four payment choices in one row, collapsed optional note, disabled confirmation and short completion note. Uses existing typography, compact intrinsic sheet and QR icon for Pix. Removed redundant appointment metadata and X. Fixed inherited lavender header background during local review; recaptured and compared afterward with no actionable P0/P1/P2 differences.

Verified 390x844 and 320x640: no horizontal overflow, long content scrolls inside the sheet while footer remains visible, observation opens, selection enables submission, amount above balance disables it, downward drag closes. Local synthetic full receipt returned to detail showing R$130 received without completing the appointment. No production receipt submitted. TypeScript, 60 unit tests and payment/finalization integration passed; browser error console empty.


## 2026-10-25 — Cancelamento, opção 2

Final result: pass. Compared selected exec-5d44edd8-bd00-4ec3-96c0-83542630f09a.png and cancelamento-opcao2-local.jpg together: compact identity/icon, inline wrapping metadata, confirmation prompt, collapsed optional reason and side-by-side Manter/Cancelar match the selected hierarchy. Local fixture name/time/professional differ deliberately; typography follows existing app and spacing fits intrinsic sheet height. No actionable P0/P1/P2 differences.

At 390x844 and 320x640: no horizontal overflow, header and footer remain available with optional reason open; internal scrolling works. Manter returns to detail without cancellation; downward drag closes to agenda without mutation. Submitted only synthetic local appointment, then verified cancelled status and reason in history via local API. Production appointments unchanged. TypeScript and all 60 unit tests passed; browser error console empty. Backend cancellation/receipt permissions remain unchanged.


## 2026-10-25 — Ler comanda, segunda opção exibida

Final result: pass. Selected target exec-979ade9f-4936-4392-8a02-77be5733928c.png compared with comanda-opcao2-local.jpg in the same visual review. Preserved vertical numbered steps, pink photo action, outlined gallery action and tips disclosure. Removed manual entry and photo/privacy block explicitly requested by user. Retained existing app header and bottom navigation. Adjusted inherited button margins, recaptured and compared; no actionable P0/P1/P2 differences.

Verified at 390x844 and 320x640 with no horizontal overflow. Tips expand/collapse; gallery button opens file chooser, dismissed without selecting/uploading any image. Camera input retains environment capture; original readPhoto/cancelReading and review flow are reused. No external OCR request or appointment created during visual checks. All 60 unit tests and TypeScript passed. Browser console errors empty.


## 2026-10-25 — Correção da escolha Ler comanda

The user supplied the definitive visual: Imagem do ChatGPT 25 de out. de 2026, 04_08_43.png. It supersedes the earlier ordinal mapping. Replaced vertical instructions with lavender capture panel, purple photo button, horizontal Foto/Conferência/Agendamento flow and lightbulb tips. Manual entry and privacy block remain removed as requested. Compared supplied image and comanda-corrigida-local.jpg together at 390px content width. Existing app header/navigation retained; standard FileScan library icon used for document scan. Final result: pass, no actionable P0/P1/P2 layout differences. Tips open/close; no horizontal overflow at observed390px. Existing file inputs and read/review callbacks unchanged. TypeScript and60 tests pass.


## 2026-10-25 — Gestão, primeira opção

Final result: pass. Compared exec-854e6755-c467-4a13-a988-4fa3de9e78ca.png with gestao-opcao1-local.jpg together: same centered lock/title, concise explanation, single rounded PIN input, automatic-entry hint and bottom help line. Thin focus treatment replaces large doubled outline. No actionable P0/P1/P2 differences. Removed idle digit counter while retaining live error/busy feedback.

Verified native masked numeric input and automatic local unlock: five digits did not submit, sixth triggered verification and management opened. Re-locked local session afterward. No production PIN entered or changed. Short390x420 viewport keeps input reachable (bottom285px), white root/body background. Full390x844 screenshot captured. Real iPhone keyboard still requires user verification; no claim of device-level testing. TypeScript,60 tests and build verification pass; authentication/session/rate-limit implementation unchanged. Setup confirmation branch retained.


## 2026-10-25 — Histórico diário e Registros no Salão

Final result: pass. Selected first displayed design exec-91482458-053b-4c60-8856-38366f5ee670.png compared together with historico-opcao1-local.jpg. Date emphasis, search, separate Equipe/Situação controls, caption and records heading match the selected hierarchy. Existing application header/nav retained. Removed duplicated timeline date heading after first review, recaptured and compared. No actionable P0/P1/P2 differences.

Browser390x844 and320x640: controls fit, calendar Hoje and previous-day navigation update selected date, situation filter and clear-to-all work. Report section in Salão opens, period/professional/situation fields render and CSV action confirms9 records for local default period. An initial attempt to observe a download event timed out after a zero-row result; native date fill did not persist React state in this browser driver. Complete105-row export verified separately through the same report collector and local API, not claimed as browser download-file validation. No production financial or scheduling mutations performed.

62 unit tests pass, including CSV escaping/formula protection and complete multi-page collection. Local integration fixtures prove105 records returned together for daily History, next day empty, filters applied, CSV106 lines including header through two paginated requests, management required before/after lock. TypeScript and scoped ESLint pass. Backend multi-date pagination preserved for report retrieval; daily mode explicitly requests matching date/from/to. CSV periods follow appointment date, not payment receipt date.


## 2026-10-25 — Abertura animada

Reviewed WhatsApp Video 2026-10-25 at11.50.09.mp4 locally as4fps and12fps end-transition frame sheets. Reference: solid brand background, small centered logo with gentle motion, then opacity dissolve revealing main app around3.8s. Implemented analogous app-owned launch on purple#50148C with existing Yuppie paths, purple lettering adapted to white for contrast. Logo enters at86% scale and breathes subtly;1400ms minimum,400ms fade,4500ms maximum wait. Faster than reference to avoid needless delay. OS home-icon expansion is outside the web app.

Final result: pass for requested launch pattern. Captured abertura-yuppie-local.jpg at390x844. Splash present on initial load with purple computed background and underlying app inert. Later splash/root class removed, main inert false; Comanda navigation succeeds without replay. Browser errors empty. Reduced-motion CSS removes logo motion; real iPhone native/PWA launch remains a device verification limit. Manifest background matches purple.62 unit tests and TypeScript pass. No appointment/payment/auth changes.


## 2026-10-25 — Agenda sem código para dias anteriores

Removed management-code gates from Agenda day navigation, calendar past-date selection, agenda data and availability reads. Calendar allowPast prop is a UI navigation option, independent of management status. Removed code prompt for cancelling an otherwise cancellable appointment with a receipt; money remains recorded and is not refunded. Terminal appointments remain History-only in locked agenda data. History, ledger, reports/settings, backup and other management operations retain authorization. Retroactive creation/availability override business validation remains unchanged.

Verification: integration first reproduced403 for past Agenda, then passed with management locked. Owner sees three synthetic pending appointments in2002; terminal and foreign-salon rows excluded. Professional sees exactly one permitted remaining own appointment, other professional availability403 and attempts to cancel other/foreign appointments404. Cancel after partial receipt succeeds and SQL confirms received1000 cents unchanged. History/settings/backup/ledger remain403; anonymous read401.62 unit tests, TypeScript, scoped ESLint and diff check pass. Browser Anterior reaches24October with Gestão locked and no lock dialog; all calendar dates19–25October enabled. No production appointments changed.


## 2026-10-25 — Menus e calendários flutuantes

Inventory: Agenda calendar and team filter; History date, team and situation; New/Edit professional selector; available-time suggestions; appointment Presence. Converted all these custom selection panels to shared native auto popovers in the browser top layer, including inside native dialog sheets. Native date/time/select controls already overlay the app. Content accordions (More details, notes, photo tips, configuration sections) deliberately remain in-flow.

Shared positioning clamps width to viewport minus24px, flips above when needed, caps selection lists at320px and allows calendar up to460px. VisualViewport resize and content ResizeObserver adjust placement. Parent scroll dismisses; internal scrolling stays usable. Native light dismiss, single active popover, explicit Escape capture and focus restoration on selection/Escape.

Final result: pass. Browser390x844: opening Agenda calendar leaves search top unchanged233.89px; History calendar leaves records heading unchanged438.375px. Calendar monthly expansion fits; outside tap and trigger toggle close; selected team closes. Inside New booking, professional opens above without moving Data top613.61px; Escape closes popup while parent dialog remains open and focus returns to professional trigger. Professional selection opens availability action; selecting09:00 sets time and closes popup. Presence menu renders over metadata without clipping and Escape preserves sheet. History team and situation work; Cancelados selection updates caption and closes.320x640 month popup fits left12/right308, top209.89/bottom583.89, no horizontal overflow. Browser console errors empty. Only synthetic unsaved form changes used; no production appointments changed.65 unit tests, TypeScript, scoped ESLint and diff check pass.
