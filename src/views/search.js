// TODO: Make the translation component global
import {
    TranslationDropdown
} from "../components/translation-dropdown.js";

export function SearchView(
    translations,
    params
) {
    return `
        <form id="search-form" method="GET">
            ${TranslationDropdown(translations, params.translation || "BSB")}
            <label>
                Phrase
                <input type="text" name="phrase" value="${params.phrase || ""}">
            </label>
            <div>Optional inputs: 
                <label>
                    Book
                    <!-- TODO: Make this a combo box -->
                    <input type="text" name="book" value="${params.book || ""}">
                </label>
                <label>
                    Chapter
                    <!-- TODO: Make this a combo box -->
                    <input type="text" name="chapter" value="${params.chapter || ""}">
                </label>
                <label>
                    Testament
                    <select name="testament">
                        <option value="Both" ${params.testament === "Both" ? "selected" : ""}>Both</option>
                        <option value="New Testament" ${params.testament === "New Testament" ? "selected" : ""}>New Testament</option>
                        <option value="Old Testament" ${params.testament === "Old Testament" ? "selected" : ""}>Old Testament</option>
                    </select>
                </label>
            </div>
            <input type="submit" value="Search">
        </form>
        <div id="search-results"></div>
    `;
}

// TODO: Map book input to actual book name in onSearch callback
// TODO: Get translation from translation-toggle
function createResultsDescription(result_count, searchParams) {
    let description = ""
    const {translation, phrase, book, chapter, testament} = searchParams;
    
    if (book && chapter) {
        description = `${result_count} occurrences of '${phrase}' in ${book} ${chapter} (${translation})`
    } else if (book) {
        description = `${result_count} occurrences of '${phrase}' in ${book} (${translation})`
    } else if (testament !== 'Both') {
        description = `${result_count} occurrences of '${phrase}' in the ${testament} (${translation})`
    } else {
        description = `${result_count} occurrences of '${phrase}' in the ${translation} Bible`
    }

    return description;
}

export async function performSearch(searchParams, onSearch) {
    try {
        
        const results = await onSearch(searchParams);
        const description = `<h4>${
            createResultsDescription(results.length, searchParams)
        }</h4>`;

        // TODO: Add translation to path
        const verses = results.map(verse =>
            `<a href="/reference?translation=${searchParams.translation}&book=${verse.book}&chapter=${verse.chapter}&verse=${verse.verse}">
                ${verse.book} ${verse.chapter}:${verse.verse}</a>
            <div>${verse.text}</div>
            `
        ).join("");

        document.getElementById("search-results").innerHTML = 
            description + verses

    } catch (e) {
        let errorMessage = e.message;
        console.error(e);

        if (e.message.includes("fts5")) {
            errorMessage = `Invalid input phrase='${searchParams.phrase}'.`;
        } 
        
        document.getElementById("search-results").innerHTML = errorMessage;
    }
}

export function bindSearchEvents(onSearch) {
    const form = document.getElementById("search-form");

    if (!form || form.dataset.bound) return;

    form.dataset.bound = "true";

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const formData = new FormData(form);
        // TODO: Validate book & chapter inputs, book input -> actual book name
        const searchParams = {
            translation: formData.get("translation"),
            phrase: formData.get("phrase"),
            book: formData.get("book"),
            chapter: formData.get("chapter"),
            testament: formData.get("testament")
        }

        await performSearch(searchParams, onSearch);
    });
}