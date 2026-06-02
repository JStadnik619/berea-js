// TODO: Make the translation component global
import {
    TranslationDropdown
} from "../components/translation-dropdown.js";

export function SearchView(translations, activeTranslation) {
    return `
        <form id="search-form" method="GET">
            ${TranslationDropdown(translations, activeTranslation)}
            <label>
                Phrase
                <input type="text" name="phrase">
            </label>
            <div>Optional inputs: 
                <label>
                Book
                <!-- TODO: Make this a combo box -->
                <input type="text" name="book">
                </label>
                <label>
                Chapter
                <!-- TODO: Make this a combo box -->
                <input type="text" name="chapter">
                </label>
                <label>
                Testament
                <select name="testament">
                    <option value="Both" selected>Both</option>
                    <option value="New Testament">New Testament</option>
                    <option value="Old Testament">Old Testament</option>
                </select>
                </label>
            </div>
            <input type="submit" value="Search">
        </form>
        <div id="search-results"></div>
    `;
}

export function bindSearchEvents({
    onSearch
}) {
    const form = document.getElementById("search-form");

    if (!form || form.dataset.bound) return;

    form.dataset.bound = "true";

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const formData = new FormData(form);
        const searchParams = {
            phrase: formData.get("phrase"),
            book: formData.get("book"),
            chapter: formData.get("chapter"),
            testament: formData.get("testament")
        }

        try {
            const results = await onSearch(searchParams);
            // TODO: Populate results template (description, reference link[book chapter:verse], text)
            document.getElementById("search-results").innerHTML 
                = JSON.stringify(results);
        } catch (e) {
            console.warn("Search failed", e);
        }
    });
}