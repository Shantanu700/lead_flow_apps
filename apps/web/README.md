# LeadFlow web app

The Next.js web app. How to run, test and deploy it, and the screenshots, are in the
[repo README](../../README.md). The original brief and acceptance checklist are in [docs/SPEC.md](docs/SPEC.md).

## Project structure

```text
app/
  auth/                 sign-in / register page
  dashboard/
    page.tsx            the frame: rail, content area, drawer, dialog, palette
    use-dashboard.ts    state, data loading and save handlers (shared via context)
components/
  dashboard/
    views/              one file per tab: overview, leads, follow-ups, reports
    lead-sheet.tsx      lead drawer: timeline, status, note form
    lead-dialog.tsx     add / edit lead
    lead-table.tsx      the lead rows
    rail.tsx            side rail (bottom tab bar on phones)
    chrome.tsx          buttons and figures shared by the tabs
  command-palette.tsx   ⌘K search
  date-time-picker.tsx  follow-up date and time
  notch.tsx             the corner cut-outs that hold controls
  ui/                   shadcn/ui components
hooks/                  tab-switch and in-place animations (GSAP)
lib/                    API setup and errors, formatting (₹, dates), constants, layout
src/client/             generated API client
docs/                   SPEC.md (the brief) and screenshots
```
