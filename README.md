# WEB-SCRAPING-PIPELINE

A polite web-scraping pipeline built for the **FlyRank AI Internship Backend Track — Week 5 — Assignment A9**.

The project will scrape the first three catalogue pages of **Books to Scrape**, visit the book pages discovered from those catalogue pages, extract structured book information, normalize and validate the data, handle failures without crashing, cache pages during development, and produce an honest run report.

---

# Stage 0 — Classify Scraping Target

## Target

The target website for this assignment is:

**Books to Scrape**

https://books.toscrape.com/

Books to Scrape is a public practice website specifically designed for learning and practising web scraping.

The website itself states:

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

The scraper will only use Books to Scrape for this assignment.

---

## Scope

The scraper will process **only the first three catalogue pages** of Books to Scrape.

The catalogue pages in scope are:

1. `https://books.toscrape.com/catalogue/page-1.html`
2. `https://books.toscrape.com/catalogue/page-2.html`
3. `https://books.toscrape.com/catalogue/page-3.html`

The scraper will **not manually hardcode 60 book URLs**.

Instead, it will:

1. Fetch the first catalogue page.
2. Extract the book links from that page.
3. Follow the catalogue's own `next` link.
4. Extract the book links from the second catalogue page.
5. Follow the `next` link to the third catalogue page.
6. Extract the book links from the third catalogue page.
7. Stop after the third catalogue page.
8. Convert relative URLs into absolute URLs.
9. Remove duplicate URLs.
10. Use the resulting unique URLs as the detail-page targets.

The expected result after implementing the discovery stage is:

```text
catalogue_pages = 3
discovered = 60
unique_urls = 60
```

These numbers will be verified during the later discovery stage.

---

## Data to Be Collected

For every book detail page, the scraper will collect the following raw fields:

- `title`
- `product_url`
- `price_text`
- `availability_text`
- `rating_text`
- `description`
- `source_page`
- `fetched_at`

The raw record will follow this general structure:

```json
{
  "title": "A Light in the Attic",
  "product_url": "https://books.toscrape.com/catalogue/a-light-in-the-attic_1000/index.html",
  "price_text": "£51.77",
  "availability_text": "In stock (22 available)",
  "rating_text": "Three",
  "description": "...",
  "source_page": "https://books.toscrape.com/catalogue/page-1.html",
  "fetched_at": "2026-08-12T00:00:00Z"
}
```

The pipeline will later normalize the price into a numeric field:

```text
price_gbp
```

For example:

```text
"£51.77" → 51.77
```

If an optional value such as a description is missing from a page, the scraper will store:

```json
null
```

It will never invent data that was not present on the page.

---

## Robots.txt Check

As required by the assignment, I checked:

`https://books.toscrape.com/robots.txt`

The request returned:

```text
404 Not Found
nginx/1.21.6
```

Therefore, no `robots.txt` file was found at that location.

A missing `robots.txt` file is **not** treated as permission to scrape arbitrary websites. It simply means that this target did not provide a robots file at that URL.

The target remains appropriate for this assignment because Books to Scrape explicitly identifies itself as a demo website for web-scraping purposes.

---

## Scraping Policy

The scraper will follow polite scraping practices throughout the assignment.

### User-Agent

Every real HTTP request will use an honest identifying User-Agent that identifies the scraper and provides a link to the project repository.

Example:

```text
FlyRankInternship-A9/1.0 (+https://github.com/<your-username>/WEB-SCRAPING-PIPELINE)
```

This allows the site owner to identify the software making the requests.

### Request Delay

The scraper will wait at least **500 milliseconds** between real requests to the website.

Cached pages do not require a delay because they are read locally and do not generate network traffic.

### Timeout

Every HTTP request will have a timeout.

The scraper will never wait indefinitely for a server response.

### Status Checking

The scraper will check the HTTP response status before attempting to parse the returned HTML.

Only a successful `200` response will be treated as a valid page for normal processing.

Other responses will be handled as failures according to the assignment's error-handling rules.

### Caching

Downloaded HTML pages will be cached locally during development.

This prevents repeated development runs from repeatedly requesting the same pages from the website.

The cache allows the scraper to be developed and tested primarily against saved HTML rather than continuously contacting the live website.

### Limited Scope

The scraper will only collect the information required by this assignment.

It will not crawl the entire website.

The initial catalogue scope is limited to the first three catalogue pages and the book detail pages discovered from those pages.

### No Access-Control Bypass

The scraper will never attempt to:

- bypass authentication;
- bypass paywalls;
- bypass access restrictions;
- defeat anti-bot systems;
- access private information;
- circumvent blocks.

---

## Stage 0 Checkpoint

Stage 0 establishes that:

- The target is **Books to Scrape**.
- The target is an intentional web-scraping practice sandbox.
- The scope is limited to the first three catalogue pages.
- The expected discovery target is 60 unique book URLs.
- The required raw fields have been defined.
- The target's `robots.txt` was checked.
- The `robots.txt` request returned `404 Not Found`.
- No private or protected data will be collected.
- The scraper will identify itself with an honest User-Agent.
- Requests will use a timeout.
- Real requests will be separated by at least 500 ms.
- Development will use cached pages whenever possible.
- The scraper will not bypass authentication, paywalls, blocks, or other access controls.

### Stage 0 Status

```text
Target classification: COMPLETE
Target: Books to Scrape
Target type: Public web-scraping practice sandbox
Scope: First 3 catalogue pages
robots.txt: Checked — 404 Not Found
Expected catalogue pages: 3
Expected discovered book URLs: 60
Expected unique book URLs: 60
Stage 0 checkpoint: COMPLETE
```

**I will not reuse this code on another site without checking its rules and terms first.**