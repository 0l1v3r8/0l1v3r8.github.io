"""
Automated Verification Suite for 0l1v3r8.github.io

Verifies:
1. Verbatim preservation of user data (achievements.csv, portfolio.json) and
   profile.html factual/biographical content against pre-refactor git history.
2. Schema validity of data/achievements.csv and data/portfolio.json.
3. Local HTTP asset, stylesheet, ES module, and internal link integrity.
4. Typography (Lato + Merriweather) and accessibility invariants across pages.

Usage:
    python tests/verify_site.py
"""

from __future__ import annotations

import csv
import functools
import http.server
import io
import json
import pathlib
import re
import subprocess
import sys
import threading
import unittest
import urllib.parse
import urllib.request
from html.parser import HTMLParser


ROOT_DIR = pathlib.Path(__file__).resolve().parent.parent
HTML_PAGES = ("index.html", "profile.html", "portfolio.html", "timeline.html")


class AssetExtractor(HTMLParser):
    """Collects local asset references, nav links, and structural landmarks."""

    def __init__(self) -> None:
        super().__init__()
        self.stylesheets: list[str] = []
        self.scripts: list[str] = []
        self.images: list[str] = []
        self.anchors: list[tuple[str, dict[str, str]]] = []
        self.h1_count = 0
        self.has_main_id = False
        self.has_skip_link = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr_map = {k: (v or "") for k, v in attrs}

        if tag == "link" and attr_map.get("rel") == "stylesheet":
            self.stylesheets.append(attr_map.get("href", ""))
        elif tag == "script" and "src" in attr_map:
            self.scripts.append(attr_map["src"])
        elif tag == "img" and "src" in attr_map:
            self.images.append(attr_map["src"])
        elif tag == "a" and "href" in attr_map:
            self.anchors.append((attr_map["href"], attr_map))
            if "skip-link" in attr_map.get("class", "").split():
                self.has_skip_link = True
        elif tag == "main" and attr_map.get("id") == "main-content":
            self.has_main_id = True
        elif tag == "h1":
            self.h1_count += 1


class QuietHttpHandler(http.server.SimpleHTTPRequestHandler):
    """Suppresses noisy request logging during test execution."""

    def log_message(self, format: str, *args: object) -> None:  # noqa: A002
        return


def normalize_newlines(text: str) -> str:
    return text.replace("\r\n", "\n").replace("\r", "\n")


class SiteVerificationTests(unittest.TestCase):
    """End-to-end verification tests for content, data, asset integrity, and accessibility."""

    def resolve_local_asset(self, relative_path: str) -> pathlib.Path:
        clean_path = relative_path.split("#", 1)[0].split("?", 1)[0].lstrip("/")
        return (ROOT_DIR / clean_path).resolve()

    def assert_local_asset_valid(self, relative_path: str, context: str) -> pathlib.Path:
        asset_path = self.resolve_local_asset(relative_path)
        self.assertTrue(
            asset_path.is_file(),
            f"Missing local asset {relative_path!r} referenced from {context}",
        )
        self.assertGreater(
            asset_path.stat().st_size,
            0,
            f"Empty local asset {relative_path!r} referenced from {context}",
        )
        return asset_path

    def test_01_verbatim_data_files_preserved(self) -> None:
        """Relocated data files must match pre-refactor git history byte-for-byte (modulo CRLF)."""
        original_csv = subprocess.check_output(
            ["git", "show", "e68a898:achievements.csv"],
            cwd=ROOT_DIR,
            text=True,
            encoding="utf-8",
        )
        current_csv = (ROOT_DIR / "data" / "achievements.csv").read_text(encoding="utf-8")
        self.assertEqual(normalize_newlines(current_csv), normalize_newlines(original_csv))

        original_json = json.loads(
            subprocess.check_output(
                ["git", "show", "e68a898:portfolio.json"],
                cwd=ROOT_DIR,
                text=True,
                encoding="utf-8",
            )
        )
        current_json = json.loads((ROOT_DIR / "data" / "portfolio.json").read_text(encoding="utf-8"))
        self.assertEqual(current_json[: len(original_json)], original_json)
        self.assertEqual(len(current_json), len(original_json) + 1)
        self.assertEqual(current_json[-1]["title"], "Reading List")
        self.assertEqual(current_json[-1]["source"], "reading-list/index.html")

    def test_02_profile_text_preserved_verbatim(self) -> None:
        """All original text, headings, tags, and contact links in profile.html must remain intact."""
        profile_html = (ROOT_DIR / "profile.html").read_text(encoding="utf-8")
        normalized = re.sub(r"\s+", " ", profile_html.replace("&amp;", "&"))

        required_snippets = [
            "Oliver Brady",
            "Learning More • Going Further",
            "Hi, I'm Oliver.",
            (
                "I enjoy the challenge of turning theory into practice. I am motivated by the full "
                "implementation of approaches, seeing how mathematical methodologies can genuinely "
                "impact the real world. I bring this same active mindset to my personal life, "
                "constantly pushing my limits through endurance sports and exploration."
            ),
            "Current Positions",
            "Primary Role Title",
            "Secondary Role Title",
            "Organisation / Institution Name",
            "Qualifications",
            "Masters of Natural Sciences",
            "University of East Anglia",
            "PhD Statistical Applied Mathematics",
            "University of Bath (Current)",
            "Active",
            "2026",
            "Academic",
            "Mathematical Modelling",
            "Interdisciplinary Research",
            "Data Analysis",
            "View Portfolio ➔",
            "Athletic & Adventure",
            "Triathlon",
            "Yoga",
            "Hiking",
            "Explore Timeline ➔",
            "Artistic",
            "Music",
            "Photography",
            "Poetry",
            "Contact Me",
            "I am always open to new connections, collaborative projects, and discussing shared interests.",
            "https://www.linkedin.com/in/oliver-brady-60729a12a/",
            "https://www.instagram.com/_oliverbrady_/",
            "contact@oliverbrady.uk",
        ]

        for snippet in required_snippets:
            self.assertIn(snippet, normalized, f"Missing expected content snippet: {snippet!r}")

    def test_03_achievements_csv_schema(self) -> None:
        """Every achievement row must parse cleanly with valid dates, categories, and links."""
        csv_text = (ROOT_DIR / "data" / "achievements.csv").read_text(encoding="utf-8")
        reader = csv.DictReader(io.StringIO(csv_text))
        rows = list(reader)
        self.assertEqual(len(rows), 36, "Expected 36 achievement records")

        for idx, row in enumerate(rows, start=2):
            month = int(row["month"])
            year = int(row["year"])
            self.assertTrue(1 <= month <= 12, f"Row {idx} invalid month: {month}")
            self.assertTrue(2019 <= year <= 2030, f"Row {idx} invalid year: {year}")
            self.assertTrue(row["event"].strip(), f"Row {idx} missing event title")
            categories = [c.strip() for c in row["category"].split("|") if c.strip()]
            self.assertTrue(categories, f"Row {idx} missing category")
            self.assertTrue(row["description"].strip(), f"Row {idx} missing description")
            link = row["link"].strip()
            if link:
                self.assertRegex(link, r"^https?://", f"Row {idx} invalid link: {link!r}")

    def test_04_portfolio_json_schema(self) -> None:
        """Every portfolio entry must conform to expected fields and media types."""
        items = json.loads((ROOT_DIR / "data" / "portfolio.json").read_text(encoding="utf-8"))
        self.assertEqual(len(items), 9, "Expected 9 portfolio items")

        allowed_types = {"image", "video", "youtube", "pdf", "website"}
        for idx, item in enumerate(items):
            self.assertTrue(item["title"].strip(), f"Item {idx} missing title")
            self.assertIsInstance(item["category"], list)
            self.assertTrue(item["category"], f"Item {idx} missing categories")
            self.assertTrue(1 <= int(item["month"]) <= 12, f"Item {idx} invalid month")
            self.assertTrue(2000 <= int(item["year"]) <= 2030, f"Item {idx} invalid year")
            self.assertIn(item["type"], allowed_types, f"Item {idx} unknown type")
            self.assertTrue(item["source"].strip(), f"Item {idx} missing source")
            self.assertTrue(item["description"].strip(), f"Item {idx} missing description")

    def test_05_assets_modules_and_links(self) -> None:
        """All local HTML pages, stylesheets, JS modules, images, and data files must exist and be non-empty."""
        handler = QuietHttpHandler
        for page in HTML_PAGES:
            page_path = self.assert_local_asset_valid(page, "HTML_PAGES")
            html_text = page_path.read_text(encoding="utf-8")

            extractor = AssetExtractor()
            extractor.feed(html_text)

            for href in extractor.stylesheets:
                if href.startswith("http"):
                    continue
                asset_path = self.assert_local_asset_valid(href, page)
                self.assertEqual(asset_path.suffix, ".css")

            for src in extractor.scripts:
                asset_path = self.assert_local_asset_valid(src, page)
                self.assertEqual(asset_path.suffix, ".js")

            for img_src in extractor.images:
                self.assert_local_asset_valid(img_src, page)

            for href, _ in extractor.anchors:
                if href.startswith(("http://", "https://", "mailto:", "#")):
                    continue
                self.assert_local_asset_valid(href, page)

        # Verify data endpoints and every ES module import
        for data_file in ("data/portfolio.json", "data/achievements.csv"):
            self.assert_local_asset_valid(data_file, "DATA_PATHS")

        for js_path in (ROOT_DIR / "js").rglob("*.js"):
            js_text = js_path.read_text(encoding="utf-8")
            for match in re.finditer(r"""from\s+["']([^"']+)["']""", js_text):
                rel_import = match.group(1)
                resolved = (js_path.parent / rel_import).resolve().relative_to(ROOT_DIR)
                self.assert_local_asset_valid(resolved.as_posix(), js_path.name)

        self.assertTrue(hasattr(handler, "extensions_map"))

    def test_06_typography_and_accessibility_invariants(self) -> None:
        """All pages must load Lato + Merriweather, expose skip links, and mark current nav page."""
        for page in HTML_PAGES:
            html_text = (ROOT_DIR / page).read_text(encoding="utf-8")

            self.assertIn("family=Lato", html_text, f"{page} missing Lato Google Font")
            self.assertIn("family=Merriweather", html_text, f"{page} missing Merriweather Google Font")
            self.assertNotIn("style.css", html_text, f"{page} still references legacy style.css")
            self.assertNotIn("app.js", html_text, f"{page} still references legacy app.js")

            extractor = AssetExtractor()
            extractor.feed(html_text)
            self.assertTrue(extractor.has_skip_link, f"{page} missing .skip-link")
            self.assertTrue(extractor.has_main_id, f"{page} missing <main id='main-content'>")
            self.assertEqual(extractor.h1_count, 1, f"{page} should contain exactly one <h1>")

            self.assertIn("data-share-site", html_text, f"{page} missing share website trigger")
            self.assertIn("data-theme-toggle", html_text, f"{page} missing theme toggle button")
            self.assertIn("theme-floating-toggle", html_text, f"{page} theme toggle must be standalone floating button")
            self.assertIn("js/theme-init.js", html_text, f"{page} missing synchronous theme init script")

            for social_match in re.finditer(
                r'<div class="[^"]*social-links[^"]*"[^>]*>(.*?)</div>',
                html_text,
                re.DOTALL,
            ):
                self.assertNotIn(
                    "data-theme-toggle",
                    social_match.group(1),
                    f"{page} must not group theme toggle inside social-links",
                )

            current_links = [
                href for href, attrs in extractor.anchors if attrs.get("aria-current") == "page"
            ]
            if page == "index.html":
                self.assertIn("business-card", html_text, "index.html must render virtual business card")
                self.assertNotIn("site-header", html_text, "index.html must not render the taskbar header")
                self.assertNotIn("primary-nav", html_text, "index.html must not render primary-nav taskbar")
                self.assertNotIn("site-footer", html_text, "index.html must not render a footer")
                nav_match = re.search(
                    r'<nav class="business-card-links"[^>]*>(.*?)</nav>',
                    html_text,
                    re.DOTALL,
                )
                self.assertIsNotNone(nav_match, "index.html missing business-card-links nav")
                self.assertNotIn("<svg", nav_match.group(1), "business-card-links must not contain SVG icons")
                self.assertNotIn("<img", nav_match.group(1), "business-card-links must not contain images")
                self.assertEqual(current_links, [])
            else:
                self.assertIn("site-header", html_text, f"{page} must include site-header taskbar")
                brand_match = re.search(
                    r'<a href="index\.html" class="brand-link"[^>]*>(.*?)</a>',
                    html_text,
                    re.DOTALL,
                )
                self.assertIsNotNone(brand_match, f"{page} missing brand-link to index.html")
                self.assertIn("brand-stripe", brand_match.group(1), f"{page} missing brand-stripe inside brand-link")
                self.assertNotIn("site-footer", html_text, f"{page} should not render a footer")
                self.assertNotIn("page-intro", html_text, f"{page} should not render redundant page-intro banner")
                self.assertEqual(current_links, [page], f"{page} aria-current nav mismatch: {current_links}")

        # Verify backdrop-only dark/light theme tokens and single-colour box scoping
        tokens_css = (ROOT_DIR / "css" / "tokens.css").read_text(encoding="utf-8")
        self.assertIn(':root[data-theme="dark"]', tokens_css)
        self.assertIn(':root[data-theme="light"]', tokens_css)
        self.assertIn("--color-surface: #ffffff;", tokens_css)

        components_css = (ROOT_DIR / "css" / "components.css").read_text(encoding="utf-8")
        for box_class in (".box--neutral", ".box--blue", ".box--green", ".box--red"):
            self.assertIn(box_class, components_css, f"Missing {box_class} scoped colour class")
        self.assertNotIn("[data-cat=", components_css, "Tags must not mix colours via [data-cat]")
        active_filter_match = re.search(
            r'\.filter-pill\[aria-pressed="true"\][^{]*\{([^}]*)\}',
            components_css,
        )
        self.assertIsNotNone(active_filter_match, "Missing active filter pill rule")
        self.assertIn("var(--color-red-light)", active_filter_match.group(1))
        self.assertIn("var(--color-red-dark)", active_filter_match.group(1))
        controls_bar_match = re.search(r'\.controls-bar\s*\{([^}]*)\}', components_css)
        self.assertIsNotNone(controls_bar_match, "Missing .controls-bar dock rule")
        self.assertIn("background-color: var(--color-surface);", controls_bar_match.group(1))
        self.assertIn("border-radius: var(--radius-pill);", controls_bar_match.group(1))

        # Verify mobile profile contact card resets vertical flex basis
        profile_css = (ROOT_DIR / "css" / "pages" / "profile.css").read_text(encoding="utf-8")
        self.assertNotIn("flex: 1 1 300px", profile_css, "Must not inflate mobile contact card height")
        self.assertIn("flex: 0 0 auto;", profile_css)

        # Verify right-hand sky (light blue) / ground (light green) stripe on business card
        home_css = (ROOT_DIR / "css" / "pages" / "home.css").read_text(encoding="utf-8")
        stripe_match = re.search(r'\.business-card-face::after\s*\{([^}]*)\}', home_css)
        self.assertIsNotNone(stripe_match, "Missing .business-card-face::after stripe rule")
        stripe_css = stripe_match.group(1)
        self.assertIn("var(--color-blue-light)", stripe_css)
        self.assertIn("var(--color-green-light)", stripe_css)
        self.assertLess(
            stripe_css.index("var(--color-blue-light)"),
            stripe_css.index("var(--color-green-light)"),
            "Light blue sky must sit above light green ground",
        )
        card_hover_match = re.search(
            r'\.business-card-link:hover[^{]*\{([^}]*)\}',
            home_css,
        )
        self.assertIsNotNone(card_hover_match, "Missing .business-card-link:hover rule")
        self.assertIn("var(--color-red-light)", card_hover_match.group(1))
        self.assertIn("var(--color-red-dark)", card_hover_match.group(1))

        # Verify homepage-only share service, rounded taskbar, and non-sticky monogram swap
        layout_css = (ROOT_DIR / "css" / "layout.css").read_text(encoding="utf-8")
        header_match = re.search(r'\.site-header\s*\{([^}]*)\}', layout_css)
        self.assertIsNotNone(header_match, "Missing .site-header rule")
        self.assertIn("border-radius: var(--radius-pill);", header_match.group(1))
        brand_stripe_match = re.search(r'\.brand-stripe\s*\{([^}]*)\}', layout_css)
        self.assertIsNotNone(brand_stripe_match, "Missing .brand-stripe rule")
        brand_stripe_css = brand_stripe_match.group(1)
        self.assertIn("var(--color-blue-light)", brand_stripe_css)
        self.assertIn("var(--color-green-light)", brand_stripe_css)
        self.assertLess(
            brand_stripe_css.index("var(--color-blue-light)"),
            brand_stripe_css.index("var(--color-green-light)"),
            "Light blue sky must sit above light green ground in taskbar stripe",
        )
        self.assertNotIn(":focus-within", layout_css, "layout.css must not use sticky :focus-within")
        self.assertIn("@media (hover: hover) and (pointer: fine)", layout_css)
        self.assertNotIn(".site-header:hover", layout_css, "Taskbar OB swap must be scoped to .brand-link:hover")
        self.assertIn(".brand-link:hover .portrait-wrapper", layout_css)
        self.assertIn(".business-card:hover .portrait-wrapper", layout_css)
        self.assertIn(".portrait-wrapper.is-monogram", layout_css)

        home_js = (ROOT_DIR / "js" / "pages" / "home.js").read_text(encoding="utf-8")
        self.assertIn("is-monogram", home_js)
        self.assertIn("a, button", home_js)

        clipboard_js = (ROOT_DIR / "js" / "components" / "clipboard-toast.js").read_text(encoding="utf-8")
        self.assertIn("shareWebsite", clipboard_js)
        self.assertIn("SITE_CONFIG.SITE_URL", clipboard_js)
        self.assertNotIn("window.location.pathname", clipboard_js)
        self.assertNotIn("document.title", clipboard_js)

        shell_js = (ROOT_DIR / "js" / "components" / "site-shell.js").read_text(encoding="utf-8")
        self.assertIn("data-share-site", shell_js)

        # Verify collapsible vertical timeline, filter docks, and progressive disclosure
        portfolio_html = (ROOT_DIR / "portfolio.html").read_text(encoding="utf-8")
        self.assertIn("controls-group", portfolio_html)
        self.assertIn("controls-label", portfolio_html)
        timeline_html = (ROOT_DIR / "timeline.html").read_text(encoding="utf-8")
        self.assertIn("controls-group", timeline_html)
        self.assertIn("controls-label", timeline_html)
        self.assertIn('id="expand-toggle-btn"', timeline_html)
        timeline_js = (ROOT_DIR / "js" / "pages" / "timeline.js").read_text(encoding="utf-8")
        self.assertIn("timeline-toggle", timeline_js)
        self.assertIn("timeline-details", timeline_js)
        self.assertIn("aria-expanded", timeline_js)

        # Ensure Merriweather (.prose) is used for formal/longform descriptions
        profile_html = (ROOT_DIR / "profile.html").read_text(encoding="utf-8")
        self.assertIn('class="prose"', profile_html)
        portfolio_js = (ROOT_DIR / "js" / "pages" / "portfolio.js").read_text(encoding="utf-8")
        self.assertIn('class="prose', portfolio_js)
        self.assertIn('class="prose"', timeline_js)

    def test_07_reading_list_subsite(self) -> None:
        """Verify the self-contained reading list sub-site, CSV ordering, assets, and portfolio-only access."""
        rl_dir = ROOT_DIR / "reading-list"
        csv_path = rl_dir / "books.csv"
        html_path = rl_dir / "index.html"

        self.assertTrue(csv_path.is_file(), "Missing reading-list/books.csv")
        self.assertTrue(html_path.is_file(), "Missing reading-list/index.html")

        # Validate CSV schema, categories, and exact initial row ordering
        with csv_path.open(encoding="utf-8", newline="") as handle:
            reader = csv.DictReader(handle)
            self.assertEqual(reader.fieldnames, ["title", "author", "category", "read", "review"])
            rows = list(reader)

        expected_titles = [
            "Escape from Model Land",
            "The Primacy of Doubt",
            "Predicting Our Climate Future",
            "Stochastics of Hydroclimatic Extremes: A Cool Look at Risk",
            "Modelling Extremal Events: for Insurance and Finance",
            "An Introduction to Statistical Modeling of Extreme Values",
        ]
        self.assertEqual([row["title"] for row in rows], expected_titles)
        allowed_categories = {"Fiction", "Nonfiction", "Academic"}
        for idx, row in enumerate(rows, start=2):
            self.assertIn(row["category"], allowed_categories, f"Row {idx} invalid category")
            self.assertTrue(row["author"].strip(), f"Row {idx} missing author")
        self.assertEqual([r["category"] for r in rows[:3]], ["Nonfiction", "Nonfiction", "Nonfiction"])
        self.assertEqual([r["category"] for r in rows[3:]], ["Academic", "Academic", "Academic"])

        # Validate HTML structure, theme integration, and relative assets
        rl_html = html_path.read_text(encoding="utf-8")
        self.assertIn("family=Lato", rl_html)
        self.assertIn("family=Merriweather", rl_html)
        self.assertIn("../js/theme-init.js", rl_html)
        self.assertIn("../portfolio.html", rl_html)
        self.assertIn("data-theme-toggle", rl_html)
        self.assertIn('id="general-section"', rl_html)
        self.assertIn('id="academic-section"', rl_html)

        extractor = AssetExtractor()
        extractor.feed(rl_html)
        for ref in extractor.stylesheets + extractor.scripts + extractor.images:
            if ref.startswith("http"):
                continue
            resolved = (rl_dir / ref).resolve()
            self.assertTrue(resolved.is_file(), f"Missing reading-list asset: {ref}")
            self.assertGreater(resolved.stat().st_size, 0, f"Empty reading-list asset: {ref}")
        for href, _ in extractor.anchors:
            if href.startswith(("http://", "https://", "mailto:", "#")):
                continue
            resolved = (rl_dir / href).resolve()
            self.assertTrue(resolved.is_file(), f"Broken reading-list link: {href}")

        # Ensure Reading List is NOT linked directly from index, profile, or timeline
        for page in ("index.html", "profile.html", "timeline.html"):
            page_text = (ROOT_DIR / page).read_text(encoding="utf-8")
            self.assertNotIn("reading-list", page_text, f"{page} must not link directly to reading-list")

    def test_08_search_and_deep_links(self) -> None:
        """Search stays collapsed by default and filters are mirrored in shareable URLs."""
        for page in ("timeline.html", "portfolio.html", "reading-list/index.html"):
            page_html = (ROOT_DIR / page).read_text(encoding="utf-8")
            self.assertIn('id="search-container"', page_html, f"{page} missing search")
            self.assertNotIn("<input", page_html, f"{page} search must stay collapsed behind its icon")

        search_js = (ROOT_DIR / "js" / "components" / "expandable-search.js").read_text(encoding="utf-8")
        self.assertRegex(search_js, r'class="dock-search-field"[^>]*\shidden>')
        self.assertIn('aria-expanded="false"', search_js)

        for page_js in ("timeline.js", "portfolio.js"):
            text = (ROOT_DIR / "js" / "pages" / page_js).read_text(encoding="utf-8")
            self.assertIn("parseUrlFilterState(", text)
            self.assertIn("syncUrlFilterState(", text)

        # Category deep links on the profile must name categories that exist in the data
        with (ROOT_DIR / "data" / "achievements.csv").open(encoding="utf-8", newline="") as handle:
            timeline_categories = {
                cat.strip() for row in csv.DictReader(handle) for cat in row["category"].split("|")
            }
        items = json.loads((ROOT_DIR / "data" / "portfolio.json").read_text(encoding="utf-8"))
        known = {
            "timeline": timeline_categories,
            "portfolio": {cat for item in items for cat in item["category"]},
        }
        profile_html = (ROOT_DIR / "profile.html").read_text(encoding="utf-8")
        links = re.findall(r'href="(timeline|portfolio)\.html\?category=([^"&]+)"', profile_html)
        self.assertEqual(len(links), 3)
        for page, categories in links:
            for category in categories.split(","):
                self.assertIn(category, known[page], f"Unknown {page} category {category!r}")

    def test_09_business_card_faces(self) -> None:
        """Navigation lives on the card front only; QR, share, and contact on the back only."""
        html_text = (ROOT_DIR / "index.html").read_text(encoding="utf-8")
        front, back = html_text.split('id="card-front"', 1)[1].split('id="card-back"', 1)
        back = back.split("</section>", 1)[0]

        self.assertIn("business-card-links", front)
        self.assertNotIn("business-card-links", back)
        for marker in ("data-share-site", "oliver-brady.vcf", "qr-oliverbrady.svg"):
            self.assertNotIn(marker, front, f"{marker} must not be on the card front")
            self.assertIn(marker, back, f"{marker} missing from the card back")
        self.assertEqual(front.count("data-card-flip"), 1)
        self.assertEqual(back.count("data-card-flip"), 1)


if __name__ == "__main__":
    unittest.main(verbosity=2)
