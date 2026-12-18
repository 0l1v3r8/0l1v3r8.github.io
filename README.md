# Oliver Brady — Personal Website (`oliverbrady.uk`)

Personal website and portfolio for **Oliver Brady** (*Learning More • Going Further*), built with semantic HTML, modular CSS custom properties, and zero-dependency ES6 JavaScript modules.

## Directory Structure

```text
.
├── index.html                  # Taskbar-free virtual business card homepage
├── profile.html                # Editorial Bento grid profile, qualifications & contact
├── portfolio.html              # Filterable portfolio card grid
├── timeline.html               # Collapsible vertical chronological timeline
├── CNAME                       # Custom domain configuration (oliverbrady.uk)
├── data/
│   ├── achievements.csv        # Chronological timeline milestones (CSV)
│   └── portfolio.json          # Portfolio entries & media metadata (JSON)
├── css/
│   ├── tokens.css              # Palette, Lato/Merriweather fonts, spacing & shadows
│   ├── base.css                # Reset, document flow, .prose serif rules & a11y
│   ├── layout.css              # Slim sticky subpage taskbar, portrait swap & main frame
│   ├── components.css          # Cards, tags, inline filter toolbar, social buttons & toast
│   └── pages/
│       ├── home.css            # Dark-stage virtual business card styles
│       ├── profile.css         # Compact 12-column Profile Bento layout
│       ├── portfolio.css       # Portfolio grid, 16:9 media frames & clamping
│       └── timeline.css        # Vertical timeline spine, dots & collapsible entries
├── js/
│   ├── config.js               # Centralized data paths, email & timing constants
│   ├── utils/
│   │   ├── formatters.js       # HTML escaping & date formatting helpers
│   │   └── csv-parser.js       # RFC 4180 state-machine CSV parser
│   ├── components/
│   │   ├── clipboard-toast.js  # Email copy, native/clipboard site share & ARIA toast
│   │   ├── category-filter.js  # Accessible button-based category filter toolbar
│   │   └── site-shell.js       # Shared shell wiring for email copy & share buttons
│   └── pages/
│       ├── home.js             # Home page bootstrap
│       ├── profile.js          # Profile page bootstrap
│       ├── portfolio.js        # Portfolio filtering, media fallbacks & description toggles
│       └── timeline.js         # Vertical timeline rendering, expand/collapse & sorting
├── images/                     # Portraits, brand marks & social icons
└── tests/
    └── verify_site.py          # Automated verification suite
```

## Design System & Typography

- **Palette**: Dark Teal (`#1A5668`), Light Blue (`#BFE5EF`), Dark Forest Green (`#3A5719`), Light Sage (`#BFD6A1`), Crimson (`#B30000`), and Soft Rose (`#FADBD8`) on a warm neutral canvas (`#F8FAF9` / `#FFFFFF`).
- **Typography**:
  - **Lato** (`--font-sans`): Headings, navigation, buttons, tags, dates, and UI controls.
  - **Merriweather** (`--font-serif`, `.prose`): Formal and longform prose (biography, contact copy, portfolio descriptions, and timeline milestone descriptions).

## Updating Content

- **Timeline Milestones**: Edit `data/achievements.csv` (`month,year,event,category,description,link`). Multiple categories can be pipe-delimited (e.g. `Athletic|Adventure`).
- **Portfolio Projects**: Edit `data/portfolio.json`. Supported `type` values are `"image"`, `"video"`, `"youtube"`, `"pdf"`, and `"website"`.
- **Profile & Bio**: Edit `profile.html`.

## Local Preview & Verification

Because the site uses native ES modules (`<script type="module">`) and `fetch()`, serve it over HTTP rather than opening `file://` URLs directly:

```powershell
python -m http.server 8000
```

Then visit `http://127.0.0.1:8000/`.

Run the automated verification suite to check data preservation, CSV/JSON schemas, local asset and ES module links, typography imports, and accessibility invariants:

```powershell
python tests/verify_site.py
```
