# Profile design preview

Open `/dev/profile-design` using the development server. This route is unavailable in production.

The overview reuses `ProfileCardComponent`. The sidebar card extends to the same bottom inset as the chat card. It widens in place to reveal navigation labels over the workspace, so opening it does not resize the main grid. Selecting a destination, moving the pointer away after opening it with the pointer, clicking outside, or pressing Escape compacts it. Keyboard focus stays usable until selection, outside focus, or Escape.

The October 12 visual refinement uses larger display headings, readable card labels and stats, larger game artwork, and short entry/hover transitions. The owner-requested `frontend-design` skill is installed at `C:/Users/onoto/.codex/skills/frontend-design`; project typography and the approved profile palette take precedence over its generic theme anchors.

Use the plus buttons to edit sample game, social, and account-connection selections. Socials and Connections show at most three rows; an expand control appears only when more rows exist. Spotify and YouTube cards depend on their connected preview states. Coin balance, notifications, account connections and music controls are demonstrations, not live services. YouTube statistics remain unavailable rather than inventing counts. Changes reset on reload.

`src/components/ui/activitygraph.tsx` is the horizontal adaptation of the supplied mini-chart. It supports hover, focus and touch selection, highlights neighboring rows, respects reduced motion, and renders only categories present in selected games. Shares use game counts, not playtime. No games produces an add-game prompt; one game produces one category at 100%.

Validation commands:

```text
npm run lint
npm run typecheck
npm run build
node --test tests/profile-category-shares.test.mjs tests/owner-dashboard-interactions.test.mjs
```

Browser checks cover desktop/mobile layouts, stable workspace width during sidebar expansion, expanded collections, Escape dismissal, connected/disconnected cards, zero/one-game states, and local music controls.
