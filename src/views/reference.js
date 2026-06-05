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
        <div id="reference-container">
            Loading...
        </div>
    `;
}

// TODO: Reactive line length
// TODO: renderMarkup

function emboldenVerses(verseRange) {
    // TODO: Select passage id
    const pre = document.querySelector('pre');

    if (!pre) return;

    // Preserve original HTML
    if (!pre.dataset.originalHtml) {
        pre.dataset.originalHtml = pre.innerHTML;
    }

    const original = pre.dataset.originalHtml;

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

    pre.innerHTML = updated;

    // Scroll to first highlighted verse
    const firstHighlighted = pre.querySelector('.highlighted-verse');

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

    // /reference/<book>/<chapter>
    const match = window.location.pathname.match(
        /^\/reference\/([^/]+)\/(\d+)$/
    );

    if (!match) return;

    const book = decodeURIComponent(match[1]);
    const chapter = Number(match[2]);

    try {
        const verses = await onReference({
            book,
            chapter
        });
        renderChapter(verses);
        emboldenVerses(verses);
    } catch (e) {
        document.getElementById("reference-container").innerHTML = e.message;
    }
}

function renderChapter(verses) {
    const container = document.getElementById("reference-container");

    container.innerHTML = verses.map(v => v.text).join("");
}