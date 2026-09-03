# WEB-SCRAPING-PIPELINE

A polite web-scraping pipeline built for the **FlyRank AI Internship Backend Track — Week 5 — Assignment A9: The Polite Scraper**.

The pipeline scrapes the first three catalogue pages of **Books to Scrape**, discovers the book detail pages from those catalogue pages, extracts structured information, normalizes and validates the records, handles individual page failures without crashing, caches downloaded HTML, and produces JSON outputs and a run report.

---

# Project Overview

The pipeline follows these stages:

1. Classify the scraping target.
2. Fetch and cache the first three catalogue pages.
3. Discover all book URLs from those catalogue pages.
4. Fetch and cache the corresponding book detail pages.
5. Extract raw book information.
6. Normalize and validate every record.
7. Handle individual failures and retry appropriate transient failures.
8. Write the final JSON outputs.
9. Produce a run report containing execution statistics.

The target is intentionally limited to the first **three catalogue pages**, which contain **60 books**.

---

# Stage 0 — Classify Scraping Target

## Target

The target website for this assignment is:

**Books to Scrape**

https://books.toscrape.com/

Books to Scrape is a public practice website specifically designed for learning and practising web scraping.

The website states:

> Warning! This is a demo website for web scraping purposes. Prices and ratings here were randomly assigned and have no real meaning.

This makes it an appropriate target for this assignment because it is explicitly provided as a scraping practice sandbox rather than a normal production website.

## Why This Target Is Appropriate

The assignment requires a controlled environment where web scraping can be practised without interacting with private accounts, paywalls, protected systems, or real user data.

Books to Scrape is suitable because:

- It is publicly accessible.
- It is specifically intended for web-scraping practice.
- The data is fictional/demo data.
- No login is required.
- No private user information is being collected.
- The assignment only requires a small, clearly defined portion of the website.
- The website provides enough HTML structure to practise fetching, parsing, extraction, normalization, validation, and error handling.

The scraper is specifically scoped to Books to Scrape for this assignment.

---

# Scope

The scraper processes **only the first three catalogue pages**.

The catalogue pages in scope are:

1. https://books.toscrape.com/catalogue/page-1.html
2. https://books.toscrape.com/catalogue/page-2.html
3. https://books.toscrape.com/catalogue/page-3.html

The scraper does **not** hardcode the 60 book URLs.

Instead, it:

1. Fetches the first catalogue page.
2. Extracts the book links from that page.
3. Follows the catalogue's `next` link.
4. Extracts the book links from the second catalogue page.
5. Follows the `next` link to the third catalogue page.
6. Extracts the book links from the third catalogue page.
7. Stops after the third catalogue page.
8. Converts relative URLs into absolute URLs.
9. Removes duplicate URLs.
10. Uses the resulting URLs as the detail-page targets.

The expected discovery result is:

```text
catalogue_pages = 3
discovered = 60
unique_urls = 60
```

This was verified during execution.

---

# Data Collected

For every book detail page, the scraper extracts these raw fields:

- `title`
- `product_url`
- `price_text`
- `availability_text`
- `rating_text`
- `description`
- `source_page`
- `fetched_at`

Example raw record:

```json
{
  "title": "A Light in the Attic",
  "product_url": "https://books.toscrape.com/catalogue/a-light-in-the-attic_1000/index.html",
  "price_text": "£51.77",
  "availability_text": "In stock (22 available)",
  "rating_text": "Three",
  "description": "...",
  "source_page": "https://books.toscrape.com/catalogue/page-1.html",
  "fetched_at": "2026-09-03T10:33:41.503Z"
}
```

Optional fields are represented as `null` when the source page does not contain them.

The scraper never invents missing data.

---

# Normalized Record Schema

After extraction, the records are normalized and validated.

The final records stored in `output/books.json` contain:

| Field | Type | Description |
|---|---|---|
| `title` | string | Book title |
| `product_url` | string | Canonical absolute HTTPS product URL |
| `price_gbp` | number | Numeric price in GBP |
| `availability` | string | Normalized availability text |
| `stock_count` | integer | Number of copies reported as available |
| `rating` | integer | Rating from 1 to 5 |
| `description` | string/null | Book description when available |
| `source_page` | string | Catalogue page from which the book was discovered |
| `fetched_at` | string | ISO timestamp for the detail-page fetch |

For example:

```json
{
  "title": "A Light in the Attic",
  "product_url": "https://books.toscrape.com/catalogue/a-light-in-the-attic_1000/index.html",
  "price_gbp": 51.77,
  "availability": "In stock",
  "stock_count": 22,
  "rating": 3,
  "description": "...",
  "source_page": "https://books.toscrape.com/catalogue/page-1.html",
  "fetched_at": "2026-09-03T10:33:41.503Z"
}
```

---

# Robots.txt Check

As required by the assignment, the following URL was checked:

https://books.toscrape.com/robots.txt

The request returned:

```text
404 Not Found
nginx/1.21.6
```

Therefore, no `robots.txt` file was found at that location.

A missing `robots.txt` file is **not** treated as permission to scrape arbitrary websites. It simply means that this target did not provide a robots file at that URL.

The target remains appropriate for this assignment because Books to Scrape explicitly identifies itself as a demo website for web-scraping purposes.

---

# Politeness Rules

## User-Agent

Every real HTTP request uses an identifying User-Agent:

```text
FlyRankInternship-A9/1.0 (+https://github.com/MhaHabibAbdelkerim/Web-Scraping-Pipeline)
```

This identifies the scraper and provides a link to the project repository.

## Request Delay

The scraper waits at least **500 milliseconds** between real network requests.

Cached pages do not require a delay because they are read locally and do not generate network traffic.

## Timeout

HTTP requests have a timeout of **5 seconds**.

The scraper will not wait indefinitely for a server response.

## Status Checking

The HTTP status is checked before attempting to parse the returned HTML.

Only successful `200` responses are processed normally.

Other responses are handled according to the failure-handling rules described below.

## Caching

Downloaded HTML pages are cached locally under:

```text
cache/
```

Caching prevents repeated development runs from repeatedly requesting the same pages from the website.

It also allows most development and testing to be performed against previously downloaded HTML.

The cache is excluded from version control.

## Limited Scope

The scraper only processes:

- 3 catalogue pages
- the 60 book detail pages discovered from those pages

It does not crawl the entire website.

## No Access-Control Bypass

The scraper never attempts to:

- bypass authentication;
- bypass paywalls;
- bypass access restrictions;
- defeat anti-bot systems;
- access private information;
- circumvent blocks.

---

# Failure Handling

Each book detail page is processed independently.

A failure on one page does not terminate the entire pipeline.

## Retry Rules

Transient failures such as:

- request timeouts;
- HTTP 5xx responses

are retried once.

Permanent client errors such as:

- HTTP 404;
- HTTP 403

are not retried.

Failed pages are recorded in:

```text
output/errors.json
```

The pipeline then continues processing the remaining books.

---

# Deliberate Failure Test

The assignment requires the scraper to survive one deliberately broken page.

The pipeline supports this through the `TEST_FAILURE` environment variable.

The failure test was executed with:

```powershell
$env:TEST_FAILURE="true"
node scraper/index.js
```

A deliberately invalid book URL was added to the discovered URL list.

The invalid URL returned:

```text
404 Not Found
```

The scraper correctly did **not** retry the 404 and continued processing the remaining books.

The resulting run reported:

```text
catalogue_pages=3
discovered=60
unique_urls=61

detail_pages=60
successful=60
failed=1

records=60
valid=60
invalid=0

records_written=60
```

The run report recorded:

```json
{
  "failed_pages": 1,
  "valid_records": 60,
  "invalid_records": 0
}
```

This demonstrates that an individual failed page does not crash the pipeline or prevent the 60 valid books from being written.

---

# Final Clean Run

After the deliberate failure test, the test mode was removed:

```powershell
Remove-Item Env:TEST_FAILURE
```

The normal pipeline was then executed:

```powershell
node scraper/index.js
```

The final clean run produced:

```text
catalogue_pages=3
discovered=60
unique_urls=60

detail_pages=60
successful=60
failed=0

records=60
valid=60
invalid=0

records_written=60
```

The final run report was:

```json
{
  "started_at": "2026-09-03T10:33:41.503Z",
  "finished_at": "2026-09-03T10:33:41.757Z",
  "duration_ms": 254,
  "duration_seconds": 0.25,
  "pages_fetched": 0,
  "cache_hits": 63,
  "valid_records": 60,
  "invalid_records": 0,
  "failed_pages": 0,
  "retries": 0
}
```

The `pages_fetched` value is `0` because all required pages were already present in the local cache during this final run.

The `cache_hits` value of `63` represents:

- 3 catalogue pages
- 60 book detail pages

All required pages were therefore successfully served from cache during the final run.

---

# Output Files

The pipeline produces three main JSON outputs.

## `output/books.json`

Contains the normalized and validated book records.

The final clean run produced:

```text
60 valid records
```

The records are deduplicated by `product_url`.

## `output/errors.json`

Contains failed page fetches and validation failures.

A clean run with no failures produces no failed records.

The deliberate failure test records the deliberately broken page here.

## `output/run-report.json`

Contains statistics about the execution:

- start time;
- finish time;
- duration;
- number of network pages fetched;
- number of cache hits;
- valid records;
- invalid records;
- failed pages;
- retries.

---

# Project Structure

```text
WEB-SCRAPING-PIPELINE/
│
├── scraper/
│   └── index.js
│
├── output/
│   ├── books.json
│   ├── errors.json
│   └── run-report.json
│
├── cache/
│   └── ...
│
├── .gitignore
├── package.json
└── README.md
```

The cache directory is intentionally excluded from the repository so that hundreds of downloaded HTML files are not committed.

---

# Installation

## Requirements

- Node.js
- npm

No browser automation is required.

The information needed for this assignment is already present in the HTML returned by Books to Scrape, so a browser is unnecessary.

## Install Dependencies

From the project root:

```powershell
npm install
```

---

# Running the Scraper

Run the complete pipeline with:

```powershell
node scraper/index.js
```

The pipeline will:

1. load or fetch the catalogue pages;
2. discover the book URLs;
3. load or fetch the detail pages;
4. extract the raw fields;
5. normalize the records;
6. validate the records;
7. write the JSON outputs;
8. generate the run report.

The expected clean result is:

```text
catalogue_pages=3
discovered=60
unique_urls=60
detail_pages=60
successful=60
failed=0
records=60
valid=60
invalid=0
records_written=60
```

---

# Testing Failure Handling

To run the deliberate failure test:

```powershell
$env:TEST_FAILURE="true"
node scraper/index.js
```

After testing, remove the environment variable:

```powershell
Remove-Item Env:TEST_FAILURE
```

Then run the normal pipeline again:

```powershell
node scraper/index.js
```

---

# Idempotency

Running the scraper repeatedly against the same cached pages does not create duplicate book records.

The final output is deduplicated using the canonical `product_url`.

The clean run verified:

```text
discovered = 60
unique_urls = 60
records_written = 60
```

A subsequent cached run continues to produce 60 book records.

---

# Evidence Summary

The completed pipeline has been verified against the main assignment requirements:

| Requirement | Result |
|---|---|
| Target classified | Complete |
| Robots.txt checked | Complete — 404 |
| First 3 catalogue pages processed | Complete |
| Book URLs discovered dynamically | Complete |
| Unique URLs | 60 |
| Book detail pages processed | 60 |
| Raw fields extracted | Complete |
| Price normalized | Complete |
| Records validated | 60 valid |
| Failure handled independently | Complete |
| Deliberate failure test | Passed |
| 404 correctly not retried | Passed |
| Cache implemented | Complete |
| `books.json` generated | 60 records |
| `errors.json` generated | Complete |
| `run-report.json` generated | Complete |
| Final clean run | Passed |
| Browser automation required | No |

---

# Honest Limitation

The scraper is intentionally designed for the specific Books to Scrape HTML structure and the assignment's three-page scope.

Its CSS selectors and assumptions may need to be changed for another website or a substantially different version of the target site.

The pipeline should therefore not be treated as a general-purpose scraper.

---

# Ethics and Responsible Scraping

This project is intentionally limited to a public scraping practice sandbox.

For real websites, scraping rules and terms should be checked before reuse.

The scraper does not attempt to bypass authentication, paywalls, anti-bot protections, access restrictions, or blocks.

When an official API is available and appropriate, it should be preferred over scraping.

Only the information necessary for the intended task should be collected.

**I will not reuse this code on another site without checking its rules and terms first.**

---

# Git History

The repository contains meaningful commits documenting the development stages.

Current development history includes:

```text
Complete scraper pipeline and generate outputs
Stage 5: JSON Output
Stage 4: Normalization and Validation
Stage 3: Book Detail Scraping
Stage 2: discover three catalogue pages
Stage 1: fetch and cache HTML
Stage 0: classify scraping target
Initial commit
```

This provides a traceable development history rather than a single final-code commit.

---

