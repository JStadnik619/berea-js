// TODO: Make the translation component global
import {
    TranslationDropdown
} from "../components/translation-dropdown.js";

export function ReferenceView(
    translations,
    activeTranslation,
    params
) {
    // TODO: form inputs that are pre-populated by link from search results
    // TODO: Left and right buttons that go to previous/next chapters
    // TODO: Get book from abbreviation instead of using raw input
    return `
        <div class="stick-to-top">
            <form id="reference-form" method="GET">
                ${TranslationDropdown(translations, activeTranslation)}
                <label>
                    Book
                    <!-- TODO: Make this a combo box -->
                    <input type="text" name="book" value="${params.book}">
                </label>
                <label>
                    Chapter
                    <!-- TODO: Make this a combo box -->
                    <input type="text" name="chapter" value="${params.chapter}">
                </label>
                <label>
                    Verse(s)
                    <input type="text" name="verse" value="${params.verse}">
                </label>
                <input type="submit" value="Search">
            </form>
            <h1>${params.book} ${params.chapter}</h1>
        </div>
        <div id="passage">
            Loading...
        </div>
    `;
}

export async function bindReferenceEvents(
    params,
    onReference
) {

    try {
        const records = await onReference(params);
        const [startVerse, endVerse = startVerse] =
            params.verse.split("-").map(Number);
        renderMarkup(records, startVerse, endVerse);
    } catch (e) {
        document.getElementById("passage").innerHTML = e.message;
    }
}

// TODO: Prevent verse numbers from being the last characters of a line
// TODO: Handle section headings, subtitles, acrostic letters
// TODO: Render cross references/footnotes as alphabetic superscript with hover text
function renderMarkup(records, startVerse, endVerse) {
    const container = document.getElementById("passage");
    
    const paragraphMarkers = ["m", "pmo", "sc", "p", "pc"]
    const passage = [];
    let verseNumber = 0;
    let contiguousVerse = false;
    let highlightOpen = false;

    for (const record of records) {
        let verseNumberStr = "";
        
        if (typeof record.verse !== "number") {
            continue;
        }
        
        if (record.verse > verseNumber) {
            verseNumber = record.verse;

            if (verseNumber === startVerse) {
                highlightOpen = true;
                passage.push("<b class=\"highlighted-verse\">");
            }

            if (verseNumber === endVerse + 1) {
                passage.push("</b>");
                highlightOpen = false;
            }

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

    if (highlightOpen) {
        passage.push("</b>");
    }

    container.innerHTML = 
        `<p>
            ${passage
                .join("")
                // Remove consecutive blank lines
                .replace(/(<br\s*\/?>\s*){2,}/g, '<br><br>')
                .trim()}
        </p>`;
    
    // Scroll to first highlighted verse
    const firstHighlighted = container.querySelector('.highlighted-verse');

    if (firstHighlighted) {
        firstHighlighted.scrollIntoView({
            behavior: 'instant',
            block: 'center'
        });
    }
}