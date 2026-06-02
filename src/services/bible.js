import { getSQLite } from "./sqlite.js";


// TODO: Client for Bible translation database (get markup, search, USFM tags to HTML/CSS)

// TODO: For search view:
// TODO: get_book_from_abbreviation

export async function searchBible(dbId, phrase) {
    const sqlite3 = await getSQLite();

    const p = sqlite3.worker1Promiser({
        locateFile: file => `/lib/sqlite/${file}`
    });

    const result = await p("exec", {
        dbId,
        sql: `
            SELECT
                books.name AS book,
                chapter,
                verse,
                highlight(fts_verses, 3, '<b>', '</b>') AS text
            FROM fts_verses
            JOIN books ON fts_verses.book_id = books.id
            WHERE fts_verses MATCH $phrase;
        `,
        bind: {
            $phrase: phrase
        }
    });

    return result.result?.rows ?? [];
}

// TODO: search_testament
// TODO: search_book
// TODO: search_chapter

// TODO: For reference view:
// TODO: export getMarkupByChapter
// TODO: Reactive line length
// TODO: export renderMarkup
// TODO: export emboldenVerses