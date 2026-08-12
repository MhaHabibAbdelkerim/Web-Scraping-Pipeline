const fs = require("fs");
const path = require("path");
const cheerio = require("cheerio");

const START_URL =
  "https://books.toscrape.com/catalogue/page-1.html";

const CACHE_DIR = path.join(__dirname, "..", "cache");

const USER_AGENT =
  "FlyRankInternship-A9/1.0 (+https://github.com/MhaHabibAbdelkerim/Web-Scraping-Pipeline)";

const TIMEOUT_MS = 5000;

const MAX_CATALOGUE_PAGES = 3;


function getCacheFile(pageNumber) {
  return path.join(
    CACHE_DIR,
    `catalogue-page-${pageNumber}.html`
  );
}


function readCachedPage(pageNumber) {
  const cacheFile = getCacheFile(pageNumber);

  if (!fs.existsSync(cacheFile)) {
    return null;
  }

  return fs.readFileSync(cacheFile, "utf8");
}

async function fetchPage(url, pageNumber) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });

  const cacheFile = getCacheFile(pageNumber);

  if (fs.existsSync(cacheFile)) {
    const html = fs.readFileSync(cacheFile, "utf8");

    console.log(
      `CACHE HIT page=${pageNumber} size=${Buffer.byteLength(
        html,
        "utf8"
      )} bytes`
    );

    return html;
  }

  console.log(`FETCH page=${pageNumber}`);

  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: "GET",

      headers: {
        "User-Agent": USER_AGENT,
      },

      signal: controller.signal,
    });

    if (response.status !== 200) {
      throw new Error(
        `Fetch failed for ${url}: HTTP ${response.status} ${response.statusText}`
      );
    }

    const html = await response.text();

    fs.writeFileSync(cacheFile, html, "utf8");

    console.log(
      `response_size=${Buffer.byteLength(html, "utf8")} bytes`
    );

    console.log(`cached=${cacheFile}`);

    return html;
  } finally {
    clearTimeout(timeout);
  }
}

function extractBookLinks(html, pageUrl) {
  const $ = cheerio.load(html);

  const links = [];

  $("article.product_pod h3 a").each((index, element) => {
    const href = $(element).attr("href");

    if (!href) {
      return;
    }

    const absoluteUrl = new URL(href, pageUrl).href;

    links.push(absoluteUrl);
  });

  return links;
}

function extractNextPageUrl(html, pageUrl) {
  const $ = cheerio.load(html);

  const nextLink = $("li.next a").attr("href");

  if (!nextLink) {
    return null;
  }

  return new URL(nextLink, pageUrl).href;
}

async function discoverBooks() {
  let currentUrl = START_URL;

  const allBookUrls = [];

  let cataloguePages = 0;

  while (
    currentUrl &&
    cataloguePages < MAX_CATALOGUE_PAGES
  ) {
    cataloguePages++;

    const html = await fetchPage(
      currentUrl,
      cataloguePages
    );

    const bookLinks = extractBookLinks(
      html,
      currentUrl
    );

    console.log(
      `page=${cataloguePages} book_links=${bookLinks.length}`
    );

    allBookUrls.push(...bookLinks);

    if (cataloguePages === MAX_CATALOGUE_PAGES) {
      break;
    }

    const nextUrl = extractNextPageUrl(
      html,
      currentUrl
    );

    if (!nextUrl) {
      console.log(
        "No next catalogue page found."
      );

      break;
    }

    console.log(`next=${nextUrl}`);

    currentUrl = nextUrl;
  }


  const uniqueBookUrls = [
    ...new Set(allBookUrls),
  ];

  console.log("");
  console.log("----- STAGE 2 CHECKPOINT -----");
  console.log(`catalogue_pages=${cataloguePages}`);
  console.log(`discovered=${allBookUrls.length}`);
  console.log(`unique_urls=${uniqueBookUrls.length}`);
}

discoverBooks().catch((error) => {
  console.error(`ERROR: ${error.message}`);
  process.exitCode = 1;
});