# Tazvera Wallet: full polish plan (50 parts)

Goal: a polished, consistent wallet. Architecture, layout, alignment, colour, typography and cards should match or beat the large international wallets.

How we work:
- One part at a time. The owner says "नेक्स्ट", and the next part is done and pushed directly to `main`.
- Light theme first, then dark theme (part 50).
- Every part: check the screens it touches, run `node test/run.js` and `node --test test/*.test.cjs` (only `solana.test.cjs` may fail, sandbox only), bump `sw-cache.json`.
- No new packages or hosts without approval. No change to PIN, keystore or auto-lock behaviour without approval.

## A. Foundation (1–8)
1. Colour tokens: one light and one dark set for background, surface, border, text, accent, status. Remove old duplicate variables.
2. Type scale: sizes, weights and line heights for titles, body, labels and numbers. One font stack.
3. Spacing and radius scale: 8-point grid, a small set of radii.
4. Elevation and edges: one shadow level, one border style for cards and sheets.
5. Icon system: one size per role (tile 20, row 20, chevron 18, nav 22, back 20), one stroke width, same visual weight.
6. Button system: primary, secondary, ghost, danger; sizes and heights.
7. Input system: text, amount and search fields with the same height, edge and focus ring.
8. Status colours: success, warning, danger, info, used the same way everywhere.

## B. Shared components (9–16)
9. Bottom sheet: title, note, body, actions, handle, spacing. One structure for every sheet.
10. List row: leading tile, title, subtitle, trailing value, chevron. One row style.
11. Card: surface, edge and padding. Balance card, settings card and help cards use it.
12. Empty state: icon, message, optional action.
13. Loading state: skeletons instead of plain text.
14. Toast and confirm dialog: same look, same position.
15. Pills and badges: network pill, status badge, count badge.
16. Token and network logo: one size, one fallback, one ring.

## C. Navigation and chrome (17–20)
17. Top bar: wallet name, copy, scan, menu. Alignment and tap size.
18. Bottom navigation: active state, alignment, spacing from the content.
19. Back buttons: one position and style on every page and sheet.
20. Assistant button: does not cover list rows. Safe area and content padding.

## D. Home (21–24)
21. Balance card: colour, glow, number and network pill alignment.
22. Quick actions: Send, Receive, Swap, Activity. Same size, spacing and labels.
23. Token list: icon, name, balance and value aligned in columns. Numbers right-aligned.
24. Add token and Manage tokens: layout and empty state.

## E. Send (25–30)
25. Bitcoin send: move from a bottom sheet to the same full-page structure as the other chains. Add MAX only with a tested fee calculation.
26. BNB and ETH send: layout, amount field and fee row.
27. Solana send: layout consistency (amount field is already fixed).
28. Send review: one structure for every chain.
29. Send success and failure: one layout, with "View on explorer" as the main action.
30. Address check and safety messages: same style and placement.

## F. Receive (31–32)
31. Receive for BNB, ETH, Tron and Bitcoin, Solana (done): one structure and QR style.
32. Copy and share: one button style and feedback.

## G. Swap (33–36)
33. Swap layout: fields, flip button, balance line, MAX and percentage buttons.
34. Swap review: row layout and fee details.
35. Swap settings popover: slippage and deadline.
36. Swap unsupported and status states.

## H. Activity (37–38)
37. Activity list: grouping by day, status badge, amount colour.
38. Activity filters and details sheet.

## I. dApps and Explore (39–41)
39. dApps list: cards, logos (no white box around logos), section headers.
40. Browser top bar and network picker.
41. Connected sites list and disconnect.

## J. Settings and security (42–45)
42. Settings list: groups, row style, icon size and alignment.
43. Security page: PIN, auto-lock, biometric. No change to behaviour.
44. Backup and restore: clear steps and warnings.
45. Wallets list and wallet rename (done for rename): add, import, switch.

## K. Help, onboarding, notifications (46–47)
46. Help center: card colour, subtitle contrast, FAQ rows.
47. Onboarding and notifications: spacing, copy, icon sizes.

## L. Accessibility and language (48)
48. Contrast check, text scaling, screen reader labels, and a check that every text has a Hindi, Marathi and English translation.

## M. Dark theme and final pass (49–50)
49. Dark theme: apply the same component rules, check every page.
50. Final pass: screenshot checklist on every page, light and dark, and a release readiness check.
