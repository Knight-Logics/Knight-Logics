# Homepage PageSpeed pass — Claude, 2026-12-02

For Nick, Cursor, Codex, Neon and Grok Bot. Applies the Stephen Montagna site's "wait for the visitor" pattern to the KnightLogics.com homepage.

**Written into `MainSite-kl-growth-20261202` only (the worktree that matches live plus Neon's 2026-12-02 00:13 edits). Nothing committed, pushed or deployed.** Backups of every edited file sit beside it as `*.bak-20261202-claude`.

## Starting point
PageSpeed mobile, 2026-12-02 5:59 PM: Performance 51 (LCP 9.7 s, TBT 640 ms, SI 7.1 s), Accessibility 97, Best Practices 100, SEO 100, Agentic browsing 3/3.

Cause: Google Tag Manager loaded in the `<head>` and pulled ~506 KB of tag script (GTM + GA4 gtag + Google Ads gtag, plus Ahrefs). Locally with that weight simulated, TBT jumped by ~400 ms; the hero canvas loop also started ~300 ms after load, and an always-on cursor-trail frame loop ran on every page view (phones included).

## Result (local Lighthouse 13, same simulated mobile throttling as PageSpeed, header/footer partials present)
Mobile: Performance 97–100 (most runs 99–100; the spread is CPU noise on the test box), Accessibility 100, Best Practices 100, SEO 100, Agentic browsing 4/4 (ARD manifest now counted).
Desktop: 100 / 100 / 100 / 100 / 4/4.
GTM cannot be fetched from the test box, so re-run PageSpeed after deploy to confirm the live number.

## What changed
1. **GTM waits for the visitor** (`index.html` head). `dataLayer` exists immediately; GTM loads on first pointer/key/touch/scroll/wheel or 6 s after `load` (requestIdleCallback). Same trigger adds `html.kl-awake` and fires a `kl:wake` event. *Trade-off:* a visitor who leaves within 6 s without touching the page is not recorded in GA4/Ads/Ahrefs. Revert = restore the stock GTM snippet.
2. **Decorative infinite CSS loops hold their first frame until `kl-awake`** (section float, shimmer, logo spin, nav glimmer/glow). Inline `<style>` in the head.
3. **Hero asteroids** (`experiments/hero-asteroids/hero-experiment.js`, now `?v=20261202perf6`): loop and high-score fetch start on interaction or 6 s after load; a static star frame is drawn at boot so the hero looks the same.
4. **script.js** (`?v=20261202perf4`, shared by all pages): below-fold init functions run in ~30 ms slices instead of one long DOMContentLoaded task (same order; a failing init no longer stops the rest); cursor trail only animates while the mouse is moving.
5. **js/kl-video-lazy.js** (`?v=20261202defer1`, shared): new generic `video[data-poster]` and `[data-kl-defer-bg]` support (applied ~800 px before the viewport). Lazy-play previews start on `kl:wake` on pages that have the wake script; other pages behave as before.
6. **Render-blocking CSS:** `kl-polish.css`, `css/kl-explainers.css` and `hero-experiment.css` are inlined into the homepage (marked `data-inlined`). **If you edit any of those three files, copy the change into the homepage too.** Other pages still link the files.
7. **Images:** new right-sized files — `images/KnightLogicsLogo2-320.webp` / `-512.webp` (was the 1024 px, 130 KB file at 160 px), `videos/explainers/aria-receptionist-768.webp` poster, and 320 px editions of the five mobile proof thumbnails. Below-fold video posters and the testimonials city background now load as they approach. Fixed the header preload version (`sales3` → `sales4`, it was downloading twice) and removed a duplicate hero cutout preload.
8. **Accessibility:** footer crawl links get 24 px tap targets (the hero-lane target fix was already in Neon's kl-polish.css).
9. **Agentic browsing 4/4:** `<link rel="ard">` → `/.well-known/ard.json` → `/agent-skills/knight-logics/SKILL.md` (points agents to /pricing and llms.txt rather than repeating prices).

## Not done / notes
- `style.css` (451 KB raw, ~66 KB gzip, ~59 KB unused on the homepage) is still the one render-blocking file. Minifying it would cut FCP ~0.2 s but there is no build step; a stale `style.min.css` (July) exists and is unused.
- Cache lifetimes (4 h on images/fonts) are unscored; long `immutable` headers for versioned assets in `vercel.json` would help repeat visits.
- Cloudflare injects `email-decode.min.js` and the Web Analytics beacon; both are small. Turn them off in Cloudflare if you want zero third-party script before interaction.
- Deploy: commit in this worktree, rebase on `origin/pages-static`, and push to **`pages-static`** (the live branch; `main` is not deployed) only with Nick's approval, then re-run PageSpeed. Shipped by Neon 2026-12-02 with Nick's approval.
