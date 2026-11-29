# Motion implementation

Installed locally in this project: Motion 14.6.0, AutoAnimate 0.10.0, Anime.js 4.5.0, Lottie Web 5.13.0 and Rive React Canvas 4.37.1. Versions are pinned in package.json and package-lock.json. Only Motion is imported by application code. The other four libraries are available for a future explicit use case; no animation asset or runtime is loaded from them by this increment.

## Implemented

- MotionConfig follows the user's reduced-motion preference; LazyMotion uses domMax for the layout transitions, in addition to animations and presence.
- Native modal dialogs remain in the top layer and preserve focus trapping. SheetPresence retains the outgoing dialog for its exit before a replacement opens. Close requests still go through existing parent callbacks, so busy/unsaved-change guards run before removal.
- A single MotionValue owns the dialog's vertical transform for entry, drag, snap-back and exit. CSS no longer competes for that transform. Exiting contents become inert. Cleanup closes the dialog and restores an existing trigger without scrolling.
- New/edit booking details, payment observation, cancellation reason and photography tips animate expansion. Collapsed controls are inert and hidden from accessibility APIs; their values stay in the existing React state.
- Calendar/team/professional popovers keep native show/hide and light-dismiss behavior, with a small progressive-enhancement fade. There is no panel coordinate animation, and a closing panel does not accept pointer events.
- Payment selection and finalization-button colors transition briefly. Existing server-side payment, time and lifecycle rules are unchanged.
- Existing action messages fade in/out. Payment confirmation is also rendered inside the active detail dialog, after the existing server response, so it is visible above the modal backdrop. It is not duplicated as a background toast while that dialog exists.

No transforms were added to html, body, app-shell or topbar. No changes were made to the iOS status-bar policy or the branded opening animation.

## Verification

TypeScript and scoped ESLint pass. Existing 65 domain/gesture/calendar/OCR/report/positioning tests pass. Local payment integration passes: no PIN for recording payment; refund protection, balances, idempotency and total-payment completion guard remain enforced. npm audit --omit=dev reported zero known vulnerabilities at installation time.

Runtime checks in the in-app browser: entry and delayed removal, focus returning to Agendar, drag-to-close, one active dialog during Atendimento/Edit transitions, expansion/retraction, payment selection, popover bounds, and footer visibility at 390x844 and 320x640. A fictional partial payment of R$1 on the existing local DEMO — Pedro visual fixture returned to Atendimento with its success message and kept completion disabled. No production payment or cancellation was performed.

The real iPhone keyboard, native status bar and actual device reduced-motion/animation fluency require on-device acceptance. Do not use a desktop screenshot as proof of these native behaviors.

## Remaining proposal completed

- The lime navigation marker now uses a shared layout transition within an isolated navigation LayoutGroup. Page contents fade without replacing controls or applying transforms to the header/application frame.
- Agenda and history results use small directional transitions for date changes and a shorter visual change for filtering. Search fields remain outside the result animation, so typing does not remount them. Pending requests show loading text rather than a premature empty result.
- Stable booking IDs drive presence and position transitions for records and time/day groups. Exiting content is inert; an unchanged periodic refresh does not remount records or replay tag entrances.
- Calendar week/month views fade; a scoped selection marker moves between dates. The calendar remains in its native popover and retains its width, focus and date constraints.
- Situation tags fade only when their actual value changes. Background/color changes remain short. No client lifecycle is changed by an animation.
- ComandaProgress follows capture/review/booked application state. A new read clears previous completion. Review is shown only with an extracted draft; booked is set only after the appointment POST succeeds. The review dialog includes its own step indicator and highlights missing mandatory values. Reading movement exists only during real OCR activity; there is no invented percentage.
- Management entry and status feedback fade without moving the PIN field. Settings, archived professionals, hours, absences, team access, records, management code and backup use the shared animated accordion. Active professionals, absence rows and team members use presence/layout changes; edited professional rows receive a single temporary color highlight after real data changes.
- Reports show their actual querying/result state, including the zero-result case. Backup preview and other native notices enter with a brief fade; their confirmation and safety text remain unchanged.
- Reduced motion uses no layout movement or directional result transition and no CSS keyframe animation. Switching this preference during a running transition resets result/page styles; temporary highlight styles are cleaned up on interruption.

Additional checks: six comanda-stage tests cover capture, manual forms, closed review, a new read overriding stale success, review not implying a save, and confirmed save. All 71 tests pass. Local history integration passes with 105 daily rows, filtering, complete CSV and management protection. Runtime checks at 390x844 and 320x640 cover date changes, filtering with focus retained, week/month calendar bounds, tab marker, management entry, accordion expansion and an empty report result. No production settings or financial records were changed during verification. OCR vendor processing, real iPhone native UI and device-level reduced-motion timing still require device acceptance.

## Fast-close freeze regression

The user reported that opening Novo agendamento and closing it immediately left every page button blocked for minutes. Review identified a pointer-capture race: pointerup started snap-back, then lostpointercapture started another snap-back after the exit began. This could cancel the exit animation. Installed Motion 14.6 was checked independently: stopped animations do not settle their completion promise, so relying only on that promise retained an invisible native modal and its input lock.

Gesture release is now idempotent and never starts snap-back while exiting. Entry/exit/unmount stop owned snap-back controls. The latest presence callback is held in a ref so callback identity changes cannot restart the exit effect. Modal release follows the standard finished promise OR an independent 320ms fallback, whichever comes first; it explicitly closes the native dialog and releases React presence once. Re-entry cancels the old release and reopens a reused native dialog when necessary. Parent busy/unsaved-change decisions remain unchanged.

Six new deterministic tests cover duplicate pointer events, capture loss during exit, stalled animation, completion/deadline races including an already-queued timeout, re-entry cancellation, and rejected animation. Full unit suite: 77 passing. Browser regression: six rapid open/close cycles, a short drag returning to origin, a long drag closing, navigation usable afterward, zero remaining open dialogs and zero console errors in the test session.

Two independent agents reviewed the cause/fix and the test inventory. Sequential local integration verification passed payment/finalization, past Agenda access and role isolation, Brasília clock, 105-record daily history/CSV, invalid OCR input, integrity/security (17 checks) and backup recovery (12 checks, including 10,002 restored reservations). The obsolete integrity test now explicitly distinguishes public past Agenda access from protected History access. No integration test reached production or sent photos to the OCR vendor. Local salon membership was restored by each isolated suite's finally block. Native iPhone acceptance remains a separate device check.
