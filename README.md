# zen-fresh-cleaners-ke

Static marketing site for **Zen Fresh Cleaners KE** (Nairobi deep cleaning, sofa & office care), built from the Stitch design export.

| Page | File | Role |
| --- | --- | --- |
| Landing | `index.html` | Editorial landing with quote form, packages, services |
| Service detail | `service-detail.html` | Service detail & scope |
| Nairobi areas | `nairobi-areas.html` | Interactive Nairobi service-area map & dispatch zones |

`docs/zen_fresh_blue_conversion_design_system.md` holds the Stitch "Zen Fresh Blue" conversion design system.

## Notes

- The pages ship exactly as exported by Stitch: self-contained HTML using the
  Tailwind CDN. All photography is served from Unsplash's CDN
  (`images.unsplash.com`) — no Google/AIDA-proxied images.
- Cross-page links were rewritten from the Stitch-relative paths to clean,
  extensionless URLs (`/service-detail`, `/nairobi-areas`) and served with
  `cleanUrls` via `vercel.json`.

## Live

Production: https://zenfreshcleanerske.vercel.app (Vercel normalizes the
project name; the hyphenated `zen-fresh-cleaners-ke.vercel.app` is not a valid
hostname).

## Deploy

GitHub Actions deploys to Vercel production on every push to `main`
(`.github/workflows/deploy.yml`, manual runs via `workflow_dispatch`).

One-time setup — add three repo secrets (Settings → Secrets and variables →
Actions):

| Secret | Value |
| --- | --- |
| `VERCEL_TOKEN` | a Vercel token with access to the `zen-fresh-cleaners-ke` project (project-scoped token from that project, or a full account token) |
| `VERCEL_ORG_ID` | that project's scope/team ID — Vercel: Project Settings → General → Org ID |
| `VERCEL_PROJECT_ID` | that project's ID — same settings page |

The workflow uses the pull + build + prebuilt deploy flow, which works with a
project-scoped token (auto-creating the project requires an account-wide
token). If the project doesn't exist yet, create it once in Vercel
(Add New → Project → import `webdevshayan/zen-fresh-cleaners-ke`, or an empty
project named `zen-fresh-cleaners-ke`), then copy the two IDs into the secrets.

## Author

Shayan Ali (webdevshayan@gmail.com)

## License

MIT
