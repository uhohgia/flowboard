# Backlog

## Usability round 2 (deferred)
- [ ] Add a "Set new password" screen. "Forgot password?" sends an email, but the app has nowhere to enter a new password.
- [ ] Rename and delete boards (confirm before deleting, since it removes the cards).
- [ ] Quick-add cards (type a title, press Enter).
- [ ] Make due dates optional (check the database column first).

## Accessibility (WCAG 2.2 AA), remaining findings
- [ ] 7–8. Darken muted gray text (4.35:1 on columns, 3.89:1 in focused inputs; needs 4.5:1). Suggested `#5f5f6e`, then recheck.
- [ ] 9. Red error text on pink is 4.30:1. Suggested `#b91c1c`.
- [ ] 10. Avatar initial is 4.47:1. Darken `--color-avatar`.
- [ ] 11. Input and select borders are 1.25:1; need 3:1. Suggested `#8a8a94`.
- [ ] 12. Give small controls at least a 24×24px hit area (close, card buttons, link buttons, titles).
- [ ] 13. Sign-in toggle claims to be tabs without tab behavior. Use buttons with `aria-pressed`.
- [x] 14. A name of only spaces passes the form, then fails to save. Validate and show a field message.
- [ ] 15. Mark required fields visibly.
- [ ] 16. Column counts use `aria-label` on a plain span. Use visually hidden text.
- [ ] 17. Add `main` landmarks on every screen and a skip link.
- [ ] 18. Focus the heading after changing pages; give each page its own title.
- [ ] 19. Respect reduced-motion settings.
- [ ] Test: VoiceOver, keyboard walkthrough, 320px reflow, text spacing, 200% zoom, high contrast.
- [ ] Enable the `jsx-a11y` lint plugin.

## SEO and performance, priority 3 (deferred)
- [ ] App landmarks and headings: `main` on sign-in and loading screens, board `h1` inside it, headings on board tiles.
- [ ] Load `Dashboard` and `BoardView` on demand; split third-party code into its own cacheable file.
- [ ] Delete the unused `public/icons.svg`.
- [ ] Host rules for caching, compression, a 404 page and frame protection (after choosing a host).

## Setup
- [ ] The migrations don't replay cleanly on an empty project: sample cards from the first one block the second (see README workaround).
