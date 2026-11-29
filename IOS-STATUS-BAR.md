# iOS status-bar investigation — 2026-10-25

## Report and evidence

The user sees a purple native status area after the purple logo splash, both in Safari and the installed web app. Opening the white management lock clears it. The exact iOS version has not been supplied; the user reports the latest installed version.

Published version 45 already has white theme-color metadata, white manifest theme/background colors, and white computed html/body backgrounds on a mobile viewport. There is no service worker in this project. These observations rule out a remaining purple theme declaration in that source; they do not prove which version an individual iPhone has loaded.

The agenda header was static inside a fullscreen fixed body. The splash and management lock are fixed overlays. Desktop computed-color checks cannot establish the color of iOS native browser chrome.

## Rendering mechanism and targeted mitigation

WebKit inspects fixed/sticky edge containers when choosing native edge colors. Its current implementation may retain an existing edge color for a viewport-sized container. A shorter opaque sticky header supplies a distinct white edge candidate after the splash is removed. This is a source-supported explanation consistent with the report, not an on-device reproduction.

The header now uses sticky positioning at top:0, an explicit opaque white background, and z-index:20. It keeps its normal flex layout and existing safe-area dimensions; the main panel remains the scrolling area. The splash remains purple above it at z-index:10000. No timed repaint, artificial resize, focus on the password field, or credential change is used.

Primary references:

- https://github.com/WebKit/WebKit/blob/main/Source/WebCore/page/LocalFrameView.cpp — fixedContainerEdges, container classification and retained edge colors.
- https://bugs.webkit.org/show_bug.cgi?id=301756 — WebKit explanation of fixed/sticky edge extensions.
- https://bugs.webkit.org/show_bug.cgi?id=302272 — related overlay tint issue; reported fixed upstream, not proof that this app hits that exact bug.

## Verification boundary

Check mobile widths 320 and 390: header starts at y=0, spans the viewport, stays white, retains its dimensions, and is the uppermost edge element after splash dismissal. Check navigation and management open/close without entering a PIN. Production metadata and screenshot checks must use the published build.

Final acceptance requires a real iPhone: cold launch to Agenda without opening management, background/resume, Safari and Home Screen launch, then opening/closing the keyboard. Confirm exact iOS version and loaded release if native tint persists. A desktop screenshot is not evidence of the native status-bar fix.
