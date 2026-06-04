// TODO: Client for Bible translation database (get markup, search, USFM tags to HTML/CSS)

class BibleInputError extends Error {
    constructor(message, field) {
        super(message);
        this.name = "BibleInputError";
    }
}

// Search View Functions

const toTitleCase = (str) => {
    if (!str) return "";
    return str.toLowerCase()
        .split(/\s+/)
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
};

function cleanBookName(book) {
    let cleanedName = toTitleCase(book);
    if (cleanedName.includes("Of")) {
        cleanedName = cleanedName.replace("Of", "of");
    }
    return cleanedName;
}

function arrayToSQL(arr) {
    return `('${arr.join("','")}')`;
}

export async function getBookFromAbbreviation(db, abbreviation) {
    let bookRow = [];
    
    // Use full book name if that was passed in
    bookRow = db.selectObject(
        `SELECT * FROM books WHERE books.name = :book;`,
        {":book": cleanBookName(abbreviation)}
    );

    if (bookRow) return bookRow.name;

    // Get full book name using abbreviation
    bookRow = db.selectObject(
        `
        SELECT * FROM books
        JOIN abbreviations ON abbreviations.book_id = books.id
        WHERE abbreviations.abbreviation = :abbreviation;
        `,
        {":abbreviation": abbreviation.toLowerCase()}
    );

    if (bookRow) {
        return bookRow.name;
    } else {
        throw new BibleInputError(`Invalid input book=${abbreviation}.`);
    }
}

export async function searchBible(db, phrase) {
    const rows = db.exec({
        sql: `
            SELECT
                books.name AS book,
                chapter,
                verse,
                highlight(fts_verses, 3, '<b>', '</b>') AS text
            FROM fts_verses
            JOIN books ON fts_verses.book_id = books.id
            WHERE fts_verses MATCH ?;
        `,
        bind: [phrase],
        rowMode: "object",
        returnValue: "resultRows"
    });

    return rows;
}

export async function searchTestament(db, phrase, testament) {
    const newTestament = [
        "Matthew",
        "Mark",
        "Luke",
        "John",
        "Acts",
        "Romans",
        "1 Corinthians",
        "2 Corinthians",
        "Galatians",
        "Ephesians",
        "Philippians",
        "Colossians",
        "1 Thessalonians",
        "2 Thessalonians",
        "1 Timothy",
        "2 Timothy",
        "Titus",
        "Philemon",
        "Hebrews",
        "James",
        "1 Peter",
        "2 Peter",
        "1 John",
        "2 John",
        "3 John",
        "Jude",
        "Revelation of John"
    ];

    const newTestamentSQLArray = arrayToSQL(newTestament);

    let sql = "";

    if (testament === "New Testament") {
        sql = `
        SELECT
            books.name AS book,
            chapter,
            verse,
            highlight(fts_verses, 3, '<b>', '</b>') AS text
        FROM fts_verses
        JOIN books ON fts_verses.book_id = books.id
        WHERE fts_verses MATCH ?
        AND books.name IN ${newTestamentSQLArray};
        `;
    } else if (testament === "Old Testament") {
        sql = `
        SELECT
            books.name AS book,
            chapter,
            verse,
            highlight(fts_verses, 3, '<b>', '</b>') AS text
        FROM fts_verses
        JOIN books ON fts_verses.book_id = books.id
        WHERE fts_verses MATCH ?
        AND books.name NOT IN ${newTestamentSQLArray};
        `;
    } else {
        throw new BibleInputError(`Invalid testament=${testament}.`);
    }

    return db.exec({
        sql: sql,
        bind: [phrase],
        rowMode: "object",
        returnValue: "resultRows"
    });
}

export async function searchBook(db, phrase, bookInput) {
    const book = await getBookFromAbbreviation(db, bookInput);

    return db.exec({
        sql: `
        SELECT
            books.name AS book,
            chapter,
            verse,
            highlight(fts_verses, 3, '<b>', '</b>') AS text
        FROM fts_verses
        JOIN books ON fts_verses.book_id = books.id
        WHERE fts_verses MATCH :phrase
        AND book = :book;
        `,
        bind: {":phrase": phrase, ":book": book},
        rowMode: "object",
        returnValue: "resultRows"
    });
}

// TODO: Validate chapter is integer
export async function searchChapter(db, phrase, bookInput, chapter) {
    const book = await getBookFromAbbreviation(db, bookInput);

    return db.exec({
        sql: `
        SELECT
            books.name AS book,
            chapter,
            verse,
            highlight(fts_verses, 3, '<b>', '</b>') AS text
        FROM fts_verses
        JOIN books ON fts_verses.book_id = books.id
        WHERE fts_verses MATCH :phrase
        AND book = :book
        AND chapter = :chapter;
        `,
        bind: {":phrase": phrase, ":book": book, ":chapter": Number(chapter)},
        rowMode: "object",
        returnValue: "resultRows"
    });
}

// TODO: For reference view:
// TODO: export getMarkupByChapter

// TODO: These should just live in reference view
// TODO: Reactive line length
// TODO: export renderMarkup
// TODO: export emboldenVerses