// TODO: Make the translation component global
import {
    TranslationDropdown
} from "../components/translation-dropdown.js";


export function ReferenceView(translations, activeTranslation) {
    // TODO: form inputs that are pre-populated by link from search results
    return `
        ${TranslationDropdown(translations, activeTranslation)}
        <h1 class="sticky-header">${book} ${chapter}</h1>
        <div id="passage"></div>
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

// TODO: bindReferenceEvents
