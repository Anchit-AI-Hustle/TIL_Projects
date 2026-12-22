# Consolidation register — 5 December 2026

Canonical consumer URL: https://times-health.anchit-tandon.com/ (cutover pending).

## Source candidates
- TH-LifeEngine commit df39be2ee41586a30ecef7f42844b55f080bc4a5: Next.js service routes, verified catalogue, source photography, daily tracker, search, pace calculator, calendar exports, family/calm activities, games, navigation, case study and deck. Preserve these.
- Standalone Vercel CLI deployment dpl_HgyCy3DJ54q9Hdjd9Tm8TxwrRsYb (times-health-seven.vercel.app): public HTML reviewed; adaptive morning/afternoon/evening/night presentation, inline visual theme controls and breathing canvas are useful directions. Static category pages are not equivalent to actual service workflows. Do not copy fake synced family tasks, fixed hydration goals, unsupported class availability, old assistant name, duplicate tracker, legacy PWA installer or unverified app prompts.

## Decisions
- Use one Next.js consumer architecture, actual deep links, one My Wellbeing tracker, and context-independent design preferences. Retain first-party photography provenance; confirm commercial reuse permissions before launch.
- Exclude old environment files, health records/storage, credential material, legacy private APIs and automatic deployment scripts. Do not transfer secrets. Legacy repository remains intact. Secure identity and authorised provider integrations still need independent implementation.
- Use local device time for appearance only. Respect reduced motion and low bandwidth/device capability. Visual modes affect effects, not core services. The current engine is CSS/SVG/photo-based, not independently validated WebGL or native graphics.
- Existing APK/IPA wrappers remain developer previews. Official acquisition manifest is empty; no desktop, native or unverified mobile install promotion.

## Acceptance gates
Build and typecheck; route and interaction tests; real responsive screenshot review; verify adaptive appearance and no acquisition; verify source assets; test official handoffs; physical native checks; approve a rollback-safe domain cutover. Do not retire the alternate URL or switch production until replacement is verified. No measured conversion or retention results exist.
