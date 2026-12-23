# zen-fresh-cleaners-ke

Static marketing site for **Zen Fresh Cleaners KE** (Nairobi deep cleaning, sofa & office care), built from the Stitch design export.

| Page | File | Role |
| --- | --- | --- |
| Landing | `index.html` | Editorial landing with quote form, packages, services |
| Service detail | `service-detail.html` | Service detail & scope |
| Nairobi areas | `nairobi-areas.html` | Service areas + Google Business Profile optimizer |

`docs/zen_fresh_blue_conversion_design_system.md` holds the Stitch "Zen Fresh Blue" conversion design system.

## Notes

- The pages ship exactly as exported by Stitch: self-contained HTML using the
  Tailwind CDN and Google-hosted preview images. Swap in real photos and a
  compiled Tailwind build when they become available.
- Cross-page links were rewritten from the Stitch-relative paths to clean,
  extensionless URLs (`/service-detail`, `/nairobi-areas`) and served with
  `cleanUrls` via `vercel.json`.

## Deploy

GitHub Actions deploys to Vercel production on every push to `main`
(`.github/workflows/deploy.yml`, manual runs via `workflow_dispatch`).

One-time setup: add the repo secret `VERCEL_TOKEN`
(Settings → Secrets and variables → Actions; same Vercel account token used by
the `portfolio` repo). On the first deploy the workflow auto-creates and links
the Vercel project `zen-fresh-cleaners-ke` — no `VERCEL_ORG_ID` / `PROJECT_ID`
setup needed.
