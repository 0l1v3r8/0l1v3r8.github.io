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
│   ├── print.css               # One-page CV & expanded printable pages
│   └── pages/
│       ├── home.css            # Dark-stage virtual business card styles
│       ├── profile.css         # Compact 12-column Profile Bento layout
│       ├── portfolio.css       # Portfolio grid, 16:9 media frames & clamping
│       └── timeline.css        # Vertical timeline spine, dots & collapsible entries
├── js/
│   ├── config.js               # Centralized URLs, theme defaults, email & timings
│   ├── theme-init.js           # Zero-FOUC synchronous dark/light backdrop init
│   ├── utils/
│   │   ├── formatters.js       # HTML escaping & date formatting helpers
│   │   ├── url-state.js        # Shareable filter/search/sort URL state
│   │   └── csv-parser.js       # RFC 4180 state-machine CSV parser
│   ├── components/
│   │   ├── clipboard-toast.js  # Email copy, homepage-only share & red alert toast
│   │   ├── theme-service.js    # Dark (default) / Light backdrop toggle persistence
│   │   ├── category-filter.js  # Accessible button-based category filter toolbar
│   │   ├── expandable-search.js # Icon-only search that expands on demand
│   │   └── site-shell.js       # Shared shell wiring for email, share & theme buttons
│   └── pages/
│       ├── home.js             # Business card touch/keyboard OB toggle & bootstrap
│       ├── profile.js          # Profile page bootstrap
│       ├── portfolio.js        # Portfolio filtering, media fallbacks & description toggles
│       └── timeline.js         # Vertical timeline rendering, expand/collapse & sorting
├── images/                     # Portraits, brand marks & social icons
├── reading-list/               # Self-contained reading list sub-site (via Portfolio)
│   ├── index.html              # Separate General Reading & Academic Books views
│   ├── books.csv               # Ordered book tracker & reviews (CSV)
│   ├── reading-list.css        # Self-contained reading list layout styles
│   └── reading-list.js         # CSV parser, filters, review toggles & theme sync
└── tests/
    └── verify_site.py          # Automated verification suite
```

## Design System & Typography

- **Colour Hierarchy (Single Colour Per Box)**:
  - **White + Dark Grey (`#FFFFFF` / `#1E2428` / `#5F6B73`)**: Clean primary chrome (taskbar, navigation pills, filters, homepage business card, contact strip).
  - **Blue (`#1A5668` / `#BFE5EF` / `#EDF7FA`)**: Primary content boxes and headings (`Profile` overview & credentials, `Academic` portfolio and timeline entries).
  - **Green (`#3A5719` / `#BFD6A1` / `#F2F7EC`)**: Secondary content boxes (`Profile` domain pillars, non-`Academic` portfolio and timeline entries).
  - **Red (`#B30000` / `#FADBD8` / `#FDF3F2`)**: Alerts and notifications only (toast banner and error/empty-state alerts).
- **Dark / Light Backdrop Theme**: Defaults to Dark (`#14171A` radial backdrop matching the business card) with a toggle button to switch the background to Light (`#F8FAF9`). Content boxes always stay crisp white (`#FFFFFF`) in both modes.
- **Typography**:
  - **Lato** (`--font-sans`): Headings, navigation, buttons, tags, dates, and UI controls.
  - **Merriweather** (`--font-serif`, `.prose`): Formal and longform prose (biography, contact copy, portfolio descriptions, and timeline milestone descriptions).

## Updating Content

- **Timeline Milestones**: Edit `data/achievements.csv` (`month,year,event,category,description,link`). Multiple categories can be pipe-delimited (e.g. `Athletic|Adventure`).
- **Portfolio Projects**: Edit `data/portfolio.json`. Supported `type` values are `"image"`, `"video"`, `"youtube"`, `"pdf"`, and `"website"`.
- **Reading List**: Edit `reading-list/books.csv` (`title,author,category,read,review`). Books display in exact CSV row order. `category` accepts `Fiction`, `Nonfiction`, or `Academic` (`Academic` renders in its own separate section). Set `read` to `yes` or `no`; add multi-line reviews in quotes to enable the expandable review toggle.
- **Profile & Bio**: Edit `profile.html`.

## Shareable Links

Filters are mirrored in the page URL, so any filtered view can be copied and shared:

- `timeline.html?category=Athletic,Adventure`, `timeline.html?q=marathon`, `timeline.html?sort=asc` (parameters can be combined)
- `portfolio.html?category=Academic&q=notes`
- `reading-list/index.html?status=unread&category=Academic&q=extremes`

On each of these pages, click the magnifying glass or press `/` to search, and `Esc` to clear and close.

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
