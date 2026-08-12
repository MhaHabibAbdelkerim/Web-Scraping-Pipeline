const fs = require("fs");
const path = require("path");

const PAGE_URL =
  "https://books.toscrape.com/catalogue/page-1.html";

const CACHE_DIR = path.join(__dirname, "..", "cache");
const CACHE_FILE = path.join(
  CACHE_DIR,
  "catalogue-page-1.html"
);

const USER_AGENT =
  "FlyRankInternship-A9/1.0 (+https://github.com/MhaHabibAbdelkerim/Web-Scraping-Pipeline)";

const TIMEOUT_MS = 5000;

async function fetchPage() {
  fs.mkdirSync(CACHE_DIR, { recursive: true });

  if (fs.existsSync(CACHE_FILE)) {
    const html = fs.readFileSync(CACHE_FILE, "utf8");

    console.log("CACHE HIT");
    console.log(`response_size=${Buffer.byteLength(html, "utf8")} bytes`);

    return html;
  }

  console.log("FETCH");

  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, TIMEOUT_MS);

  try {
    const response = await fetch(PAGE_URL, {
      method: "GET",
      headers: {
        "User-Agent": USER_AGENT,
      },
      signal: controller.signal,
    });

    if (response.status !== 200) {
      throw new Error(
        `Fetch failed: HTTP ${response.status} ${response.statusText}`
      );
    }

    const html = await response.text();

    fs.writeFileSync(CACHE_FILE, html, "utf8");

    console.log(
      `response_size=${Buffer.byteLength(html, "utf8")} bytes`
    );
    console.log(`cached=${CACHE_FILE}`);

    return html;
  } finally {
    clearTimeout(timeout);
  }
}

fetchPage().catch((error) => {
  console.error(`ERROR: ${error.message}`);
  process.exitCode = 1;
});