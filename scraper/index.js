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

const REQUEST_DELAY_MS = 500;

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
fs.mkdirSync(CACHE_DIR, { recursive: true });

fs.mkdirSync(
    path.join(CACHE_DIR, "books"),
    { recursive: true }
);

function getCacheFile(pageNumber) {
    return path.join(
        CACHE_DIR,
        `catalogue-page-${pageNumber}.html`
    );
}

function getBookCachePath(bookUrl) {
    const url = new URL(bookUrl);

    const filename = url.pathname
        .replace(/^\/+/, "")
        .replace(/[\/\\:*?"<>|]/g, "_");

    return path.join(
        CACHE_DIR,
        "books",
        `${filename}.html`
    );
}

async function fetchPage(url, pageNumber) {
    const cacheFile = getCacheFile(pageNumber);

    // Use cache if available.
    if (fs.existsSync(cacheFile)) {
        const html = fs.readFileSync(
            cacheFile,
            "utf8"
        );

        console.log(
            `CACHE HIT page=${pageNumber} size=${Buffer.byteLength(
                html,
                "utf8"
            )} bytes`
        );

        return html;
    }

    console.log(`FETCH page=${pageNumber}`);

    await sleep(REQUEST_DELAY_MS);

    const controller = new AbortController();

    const timeout = setTimeout(() => {
        controller.abort();
    }, TIMEOUT_MS);

    try {
        const response = await fetch(url, {
            method: "GET",

            headers: {
                "User-Agent": USER_AGENT
            },

            signal: controller.signal
        });

        if (response.status !== 200) {
            throw new Error(
                `Fetch failed for ${url}: HTTP ${response.status} ${response.statusText}`
            );
        }

        const html = await response.text();

        fs.writeFileSync(
            cacheFile,
            html,
            "utf8"
        );

        console.log(
            `response_size=${Buffer.byteLength(
                html,
                "utf8"
            )} bytes`
        );

        console.log(
            `cached=${cacheFile}`
        );

        return html;

    } finally {
        clearTimeout(timeout);
    }
}

async function fetchBookPage(bookUrl) {
    const cacheFile = getBookCachePath(bookUrl);

    // Use cached HTML when available.
    if (fs.existsSync(cacheFile)) {
        const html = fs.readFileSync(
            cacheFile,
            "utf8"
        );

        console.log(
            `CACHE HIT book=${bookUrl} size=${Buffer.byteLength(
                html,
                "utf8"
            )} bytes`
        );

        return html;
    }

    console.log(
        `FETCH book=${bookUrl}`
    );

    await sleep(REQUEST_DELAY_MS);

    const controller = new AbortController();

    const timeout = setTimeout(() => {
        controller.abort();
    }, TIMEOUT_MS);

    try {
        const response = await fetch(bookUrl, {
            method: "GET",

            headers: {
                "User-Agent": USER_AGENT
            },

            signal: controller.signal
        });

        if (response.status !== 200) {
            throw new Error(
                `Fetch failed for ${bookUrl}: HTTP ${response.status} ${response.statusText}`
            );
        }

        const html = await response.text();

        fs.writeFileSync(
            cacheFile,
            html,
            "utf8"
        );

        console.log(
            `response_size=${Buffer.byteLength(
                html,
                "utf8"
            )} bytes`
        );

        console.log(
            `cached=${cacheFile}`
        );

        return html;

    } finally {
        clearTimeout(timeout);
    }
}


function extractBookLinks(html, pageUrl) {
    const $ = cheerio.load(html);

    const links = [];

    $("article.product_pod h3 a").each(
        (index, element) => {
            const href = $(element).attr("href");

            if (!href) {
                return;
            }

            const absoluteUrl =
                new URL(href, pageUrl).href;

            links.push(absoluteUrl);
        }
    );

    return links;
}

function extractNextPageUrl(
    html,
    pageUrl
) {
    const $ = cheerio.load(html);

    const nextLink =
        $("li.next a").attr("href");

    if (!nextLink) {
        return null;
    }

    return new URL(
        nextLink,
        pageUrl
    ).href;
}
async function discoverBooks() {
    let currentUrl = START_URL;

    const discoveredBooks = [];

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

        const bookLinks =
            extractBookLinks(
                html,
                currentUrl
            );

        console.log(
            `page=${cataloguePages} book_links=${bookLinks.length}`
        );

        for (const bookUrl of bookLinks) {
            discoveredBooks.push({
                product_url: bookUrl,
                source_page: currentUrl
            });
        }

        if (
            cataloguePages ===
            MAX_CATALOGUE_PAGES
        ) {
            break;
        }

        const nextUrl =
            extractNextPageUrl(
                html,
                currentUrl
            );

        if (!nextUrl) {
            console.log(
                "No next catalogue page found."
            );

            break;
        }

        console.log(
            `next=${nextUrl}`
        );

        currentUrl = nextUrl;
    }

    const uniqueBooks = [
        ...new Map(
            discoveredBooks.map(book => [
                book.product_url,
                book
            ])
        ).values()
    ];

    console.log("");

    console.log(
        "----- STAGE 2 CHECKPOINT -----"
    );

    console.log(
        `catalogue_pages=${cataloguePages}`
    );

    console.log(
        `discovered=${discoveredBooks.length}`
    );

    console.log(
        `unique_urls=${uniqueBooks.length}`
    );


    return uniqueBooks;
}


function extractBookRecord(
    html,
    bookUrl,
    sourcePage
) {
    const $ = cheerio.load(html);

    const title =
        $("div.product_main h1")
            .text()
            .trim();

    const priceText =
        $("div.product_main .price_color")
            .first()
            .text()
            .trim();

    const availabilityText =
        $("div.product_main .availability")
            .first()
            .text()
            .replace(/\s+/g, " ")
            .trim();


    const ratingText =
        $("div.product_main .star-rating")
            .attr("class")
            ?.replace("star-rating", "")
            .trim() || null;
            
    const description =
        $("#product_description")
            .next("p")
            .text()
            .trim() || null;


    return {
        title: title || null,

        product_url: bookUrl,

        price_text: priceText || null,

        availability_text:
            availabilityText || null,

        rating_text: ratingText,

        description: description,

        source_page: sourcePage,

        fetched_at:
            new Date().toISOString()
    };
}

async function extractAllBooks(books) {
    const records = [];

    for (const book of books) {
        try {
            const html =
                await fetchBookPage(
                    book.product_url
                );

            const record =
                extractBookRecord(
                    html,
                    book.product_url,
                    book.source_page
                );

            records.push(record);

        } catch (error) {
            
            console.error(
                `ERROR book=${book.product_url}: ${error.message}`
            );
        }
    }

    return records;
}


async function main() {

    const books =
        await discoverBooks();

    const records =
        await extractAllBooks(
            books
        );

    console.log("");

    console.log(
        "----- STAGE 3 CHECKPOINT -----"
    );

    console.log(
        `detail_pages=${records.length}`
    );

    if (records.length > 0) {
        console.log(
            JSON.stringify(
                records[0],
                null,
                2
            )
        );
    }
}


main().catch(error => {
    console.error(
        `ERROR: ${error.message}`
    );

    process.exitCode = 1;
});