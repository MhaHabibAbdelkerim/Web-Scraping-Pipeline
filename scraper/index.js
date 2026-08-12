const fs = require("fs");
const path = require("path");
const cheerio = require("cheerio");

const START_URL =
    "https://books.toscrape.com/catalogue/page-1.html";

const CACHE_DIR = path.join(__dirname, "..", "cache");

const OUTPUT_DIR = path.join(
    __dirname,
    "..",
    "output"
);

const USER_AGENT =
    "FlyRankInternship-A9/1.0 (+https://github.com/MhaHabibAbdelkerim/Web-Scraping-Pipeline)";

const TIMEOUT_MS = 5000;

const MAX_CATALOGUE_PAGES = 3;

const REQUEST_DELAY_MS = 500;

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

fs.mkdirSync(CACHE_DIR, {
    recursive: true
});

fs.mkdirSync(
    path.join(CACHE_DIR, "books"),
    {
        recursive: true
    }
);

fs.mkdirSync(OUTPUT_DIR, {
    recursive: true
});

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
    const cacheFile =
        getCacheFile(pageNumber);

    if (fs.existsSync(cacheFile)) {
        const html =
            fs.readFileSync(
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

    console.log(
        `FETCH page=${pageNumber}`
    );

    await sleep(REQUEST_DELAY_MS);

    const controller =
        new AbortController();

    const timeout =
        setTimeout(() => {
            controller.abort();
        }, TIMEOUT_MS);

    try {
        const response =
            await fetch(url, {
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

        const html =
            await response.text();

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
    const cacheFile =
        getBookCachePath(bookUrl);

    if (fs.existsSync(cacheFile)) {
        const html =
            fs.readFileSync(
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

    const controller =
        new AbortController();

    const timeout =
        setTimeout(() => {
            controller.abort();
        }, TIMEOUT_MS);

    try {
        const response =
            await fetch(bookUrl, {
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

        const html =
            await response.text();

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

function extractBookLinks(
    html,
    pageUrl
) {
    const $ = cheerio.load(html);

    const links = [];

    $("article.product_pod h3 a").each(
        (index, element) => {
            const href =
                $(element).attr("href");

            if (!href) {
                return;
            }

            const absoluteUrl =
                new URL(
                    href,
                    pageUrl
                ).href;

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

function normalizePrice(priceText) {
    if (!priceText) {
        return null;
    }

    const cleaned =
        priceText.replace(
            /[£,\s]/g,
            ""
        );

    const price =
        Number.parseFloat(cleaned);

    if (!Number.isFinite(price)) {
        return null;
    }

    return price;
}

function normalizeAvailability(
    availabilityText
) {
    if (!availabilityText) {
        return {
            availability: null,
            stock_count: null
        };
    }

    const normalizedText =
        availabilityText.trim();

    const stockMatch =
        normalizedText.match(
            /\((\d+)\s+available\)/i
        );

    const stockCount =
        stockMatch
            ? Number.parseInt(
                stockMatch[1],
                10
            )
            : null;

    const availability =
        normalizedText
            .replace(
                /\s*\(\d+\s+available\)/i,
                ""
            )
            .trim();

    return {
        availability:
            availability || null,

        stock_count:
            stockCount
    };
}

function normalizeRating(ratingText) {
    if (!ratingText) {
        return null;
    }

    const ratings = {
        One: 1,
        Two: 2,
        Three: 3,
        Four: 4,
        Five: 5
    };

    const normalizedText =
        ratingText.trim();

    return (
        ratings[normalizedText] ??
        null
    );
}


function validateBook(book) {
    const errors = [];

    if (
        !book.title ||
        typeof book.title !== "string"
    ) {
        errors.push(
            "invalid_title"
        );
    }

    if (
        !book.product_url ||
        typeof book.product_url !== "string"
    ) {
        errors.push(
            "invalid_product_url"
        );
    }

    if (
        book.price_gbp !== null &&
        (
            !Number.isFinite(
                book.price_gbp
            ) ||
            book.price_gbp < 0
        )
    ) {
        errors.push(
            "invalid_price"
        );
    }

    if (
        book.rating !== null &&
        (
            !Number.isInteger(
                book.rating
            ) ||
            book.rating < 1 ||
            book.rating > 5
        )
    ) {
        errors.push(
            "invalid_rating"
        );
    }

    if (
        book.stock_count !== null &&
        (
            !Number.isInteger(
                book.stock_count
            ) ||
            book.stock_count < 0
        )
    ) {
        errors.push(
            "invalid_stock_count"
        );
    }

    if (
        !book.source_page ||
        typeof book.source_page !== "string"
    ) {
        errors.push(
            "invalid_source_page"
        );
    }

    if (
        !book.fetched_at ||
        typeof book.fetched_at !== "string"
    ) {
        errors.push(
            "invalid_fetched_at"
        );
    }

    return {
        valid:
            errors.length === 0,

        errors
    };
}

function normalizeBook(rawBook) {
    const availabilityData =
        normalizeAvailability(
            rawBook.availability_text
        );

    const book = {
        title:
            rawBook.title?.trim() ||
            null,

        product_url:
            rawBook.product_url,

        price_gbp:
            normalizePrice(
                rawBook.price_text
            ),

        availability:
            availabilityData.availability,

        stock_count:
            availabilityData.stock_count,

        rating:
            normalizeRating(
                rawBook.rating_text
            ),

        description:
            rawBook.description?.trim() ||
            null,

        source_page:
            rawBook.source_page,

        fetched_at:
            rawBook.fetched_at
    };

    const validation =
        validateBook(book);

    return {
        book,

        validation
    };
}

async function discoverBooks() {
    let currentUrl =
        START_URL;

    const discoveredBooks = [];

    let cataloguePages = 0;

    while (
        currentUrl &&
        cataloguePages <
            MAX_CATALOGUE_PAGES
    ) {
        cataloguePages++;

        const html =
            await fetchPage(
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

        for (
            const bookUrl
            of bookLinks
        ) {
            discoveredBooks.push({
                product_url:
                    bookUrl,

                source_page:
                    currentUrl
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

        currentUrl =
            nextUrl;
    }

    const uniqueBooks = [
        ...new Map(
            discoveredBooks.map(
                book => [
                    book.product_url,
                    book
                ]
            )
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
    const $ =
        cheerio.load(html);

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
            ?.replace(
                "star-rating",
                ""
            )
            .trim() ||
        null;

    const description =
        $("#product_description")
            .next("p")
            .text()
            .trim() ||
        null;

    return {
        title:
            title || null,

        product_url:
            bookUrl,

        price_text:
            priceText || null,

        availability_text:
            availabilityText || null,

        rating_text:
            ratingText,

        description:
            description,

        source_page:
            sourcePage,

        fetched_at:
            new Date().toISOString()
    };
}

async function extractAllBooks(
    books
) {
    const records = [];

    let successful = 0;

    let failed = 0;

    for (
        const book
        of books
    ) {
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

            successful++;

        } catch (error) {
            failed++;

            console.error(
                `ERROR book=${book.product_url}: ${error.message}`
            );
        }
    }

    console.log("");

    console.log(
        "----- STAGE 3 CHECKPOINT -----"
    );

    console.log(
        `detail_pages=${records.length}`
    );

    console.log(
        `successful=${successful}`
    );

    console.log(
        `failed=${failed}`
    );

    return records;
}

function normalizeAllBooks(
    records
) {
    const normalizedRecords = [];

    let valid = 0;

    let invalid = 0;

    for (
        const rawRecord
        of records
    ) {
        const result =
            normalizeBook(
                rawRecord
            );

        const normalizedBook = {
            ...result.book,

            validation_errors:
                result.validation.errors
        };

        normalizedRecords.push(
            normalizedBook
        );

        if (
            result.validation.valid
        ) {
            valid++;
        } else {
            invalid++;
        }
    }

    console.log("");

    console.log(
        "----- STAGE 4 CHECKPOINT -----"
    );

    console.log(
        `records=${normalizedRecords.length}`
    );

    console.log(
        `valid=${valid}`
    );

    console.log(
        `invalid=${invalid}`
    );

    if (
        normalizedRecords.length > 0
    ) {
        console.log("");

        console.log(
            "----- FIRST NORMALIZED RECORD -----"
        );

        console.log(
            JSON.stringify(
                normalizedRecords[0],
                null,
                2
            )
        );
    }

    return normalizedRecords;
}

function saveBooksToJson(
    records
) {
    const outputFile =
        path.join(
            OUTPUT_DIR,
            "books.json"
        );

    fs.writeFileSync(
        outputFile,

        JSON.stringify(
            records,
            null,
            2
        ),

        "utf8"
    );

    console.log("");

    console.log(
        "----- STAGE 5 CHECKPOINT -----"
    );

    console.log(
        `records_written=${records.length}`
    );

    console.log(
        `output=${outputFile}`
    );
}

async function main() {
    const books =
        await discoverBooks();

    const records =
        await extractAllBooks(
            books
        );

    const normalizedRecords =
        normalizeAllBooks(
            records
        );

    saveBooksToJson(
        normalizedRecords
    );
}

main().catch(error => {
    console.error(
        `ERROR: ${error.message}`
    );

    process.exitCode = 1;
});