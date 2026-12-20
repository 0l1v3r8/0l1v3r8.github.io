# Future Ideas Roadmap

Ideas for future features and sub-sites, kept here for review. Nothing in this file is live on the website.

Any new section should follow the existing design rules:

- White + dark grey chrome, blue primary boxes, green secondary boxes, and red only for alerts, active filters, and homepage business card hover states.
- Lato for headings and UI, Merriweather (`.prose`) for longform text.
- Backdrop-only dark/light theme (cards always stay white).
- Self-contained sub-sites reached via the Portfolio page, like `reading-list/`.
- Content stays collapsed by default so it never feels like too much information at once.

---

## Deferred Feature: Academic & Code Profile Links

**Status:** Deferred. You're not interested in this yet.

Show academic and code profiles alongside the existing social links.

- **GitHub** (`github.com/0l1v3r8`): repositories, research code, and this website's source.
- **ORCID**: persistent researcher identifier, useful once publications appear.
- **Google Scholar**: citations and publication list.

Possible placement:

- Extra circular `.social-btn` icons on the homepage business card and the profile **Contact Me** strip (keep the subpage taskbar slim).
- Extra `URL` entries in `data/oliver-brady.vcf` (Save Contact).
- An optional "Research Profiles" row in the profile credentials card.

---

## Future Sub-Site 1: Endurance & Expedition Log (`endurance/`)

A green-themed (`.box--green`) log of races, events, and expeditions.

- Data from `endurance/races.csv` (e.g. `date,event,discipline,distance,time,location,notes,link`), shown in CSV order or by date.
- A small row of personal-best highlight pills at the top.
- Discipline filters (Triathlon, Running, Cycling, Swimming, Hiking/Expedition) in the existing collapsed control dock.
- Collapsible Merriweather race reports for each entry.
- Optional lightweight SVG route or elevation profiles (no heavy map libraries).

## Future Sub-Site 2: Interactive Research & Methodology Notes (`research-notes/`)

A blue-themed (`.box--blue`) set of short, accessible explainers of research methods.

- Merriweather prose with KaTeX-rendered maths.
- Lightweight vanilla JS/SVG interactive widgets, e.g. sliders showing how return levels and tail behaviour change in extreme value distributions, or hydroclimatic risk under uncertainty.
- Each note collapsed into a short summary card with "Read note" to expand.

## Future Sub-Site 3: Talks, Posters & Publications (`publications/`)

A blue-themed (`.box--blue`) list of academic outputs.

- Data from `publications/publications.json` or a `.bib` file.
- Compact `PDF` / `Poster` / `Slides` / `Code` link pills on each entry.
- Expandable abstracts (collapsed by default).
- One-click **Copy BibTeX** with the existing red toast notification.

## Future Sub-Site 4: Photography & Poetry Zine (`creative/`)

A green-themed (`.box--green`) creative space.

- Aspect-ratio-preserving photography grid with a distraction-free lightbox.
- A Merriweather poetry and music reading room with clean typography and generous whitespace.
- Optional short captions or notes, collapsed by default.
