// TODO: Make the translation component global
import {
    TranslationDropdown
} from "../components/translation-dropdown.js";

export function ReferenceView(
    translations,
    activeTranslation,
) {
    // TODO: form inputs that are pre-populated by link from search results
    // TODO: Left and right buttons that go to previous/next chapters
    return `
        ${TranslationDropdown(translations, activeTranslation)}
        <h1 class="sticky-header"></h1>
        <div id="passage">
            Loading...
        </div>
    `;
}

// TODO: Enable this with path var for verses
function emboldenVerses(verseRange) {
    const passage = document.getElementById("passage");

    if (!passage) return;

    // Preserve original HTML
    if (!passage.dataset.originalHtml) {
        passage.dataset.originalHtml = passage.innerHTML;
    }

    const original = passage.dataset.originalHtml;

    let startVerse;
    let endVerse;

    // Parse formats like "6:9" or "3"
    if (verseRange.includes(':')) {
        [startVerse, endVerse] = verseRange
            .split(':')
            .map(Number);
    } else {
        startVerse = endVerse = Number(verseRange);
    }

    let updated = original;

    for (let verse = endVerse; verse >= startVerse; verse--) {
        const regex = new RegExp(
            `(<sup>${verse}<\\/sup>[\\s\\S]*?)(?=<sup>\\d+<\\/sup>|$)`,
            'g'
        );

        updated = updated.replace(
            regex,
            `<b class="highlighted-verse">$1</b>`
        );
    }

    passage.innerHTML = updated;

    // Scroll to first highlighted verse
    const firstHighlighted = passage.querySelector('.highlighted-verse');

    if (firstHighlighted) {
        firstHighlighted.scrollIntoView({
            behavior: 'instant',
            block: 'center'
        });
    }
}

// <h1 class="sticky-header">${book} ${chapter}</h1>
// <div id="passage"></div>
export async function bindReferenceEvents({
    onReference
}) {

    // TODO: Extract verse
    // /reference/<book>/<chapter>
    const match = window.location.pathname.match(
        /^\/reference\/([^/]+)\/(\d+)$/
    );

    if (!match) return;

    const book = decodeURIComponent(match[1]);
    const chapter = Number(match[2]);

    try {
        const records = await onReference({
            book,
            chapter
        });
        const header = document.getElementsByClassName("sticky-header")[0];
        // TODO: Get book from abbreviation instead of using raw input
        header.textContent = `${book} ${chapter}`;
        renderMarkup(records);
        // TODO: Enable this
        // emboldenVerses(records);
    } catch (e) {
        document.getElementById("passage").innerHTML = e.message;
    }
}

// TODO: Prevent verse numbers from being the last characters of a line
// TODO: Handle section headings, subtitles, acrostic letters
// TODO: Render cross references/footnotes as alphabetic superscript with hover text
function renderMarkup(records) {
    const container = document.getElementById("passage");
    
    const paragraphMarkers = ["m", "pmo", "sc", "p", "pc"]
    const passage = [];
    let verseNumber = 0;
    let contiguousVerse = false;

    for (const record of records) {
        let verseNumberStr = "";
        
        if (typeof record.verse !== "number") {
            continue;
        }
        
        if (record.verse > verseNumber) {
            verseNumber = record.verse;
            // TODO: Use a div instead of sup?
            verseNumberStr = `<sup>${verseNumber}</sup> `;
        }
        
        if (paragraphMarkers.includes(record.marker) && record.text) {
            if (!contiguousVerse) {
                passage.push(verseNumberStr + record.text)
                contiguousVerse = true;
            } else {
                passage.push(" " + verseNumberStr + record.text);
            }
        // TODO: Do adds ever occur at the start of the verse?
        } else if (["add", "tl"].includes(record.marker)) {
            passage.push(" " + record.text);
        // TODO: Indentation will require div classes for reactive element
        } else if (record.marker === "li1") {
            passage.push("  " + verseNumberStr + record.text);
        } else if (record.marker === "li2") {
            passage.push("    " + verseNumberStr + record.text);
        // TODO: Specific classes for poetry tags
        } else if (["q1", "qr"].includes(record.marker) && record.text) {
            passage.push("<br>" + verseNumberStr + record.text);
        } else if (record.marker === "q2" && record.text) {
            passage.push("<br>" + "  " + verseNumberStr + record.text);
        } else if (record.marker === "q3" && record.text) {
            passage.push("<br>" + "    " + verseNumberStr + record.text);
        } else if (record.marker === "b") {
            passage.push("<br><br>");
            contiguousVerse = false;
        } else {
            continue;
        }
    }

    container.innerHTML = 
        `<p>
            ${passage
                .join("")
                // Remove consecutive blank lines
                .replace(/(<br\s*\/?>\s*){2,}/g, '<br><br>')
                .trim()}
        </p>`;
}