// TODO: Make the translation dropdown a global component with download/delete buttons
export function SearchView() {
    return `
        <form id="search-form" method="GET">
        <label>
            Translation
            <!-- TODO: Make this a combo box -->
            <select name="translation">
            <option value="BSB" selected>BSB</option>
            <option value="KJV">KJV</option>
            <option value="LEB">LEB</option>
            </select>
        </label>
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

export function bindSearchEvents() {
    const form = document.getElementById("search-form");

    if (!form || form.dataset.bound) return;

    form.dataset.bound = "true";

    form.addEventListener("submit", async (event) => {
        event.preventDefault;

        const formData = new FormData(form);
        const params = new URLSearchParams(formData);

        const url = `/search?${params.toString()}`;

        console.log(url)

        // TODO: Will this work for SPA?
        const response = await fetch(url);
        const html = await response.text();

        document.getElementById("search-results").innerHTML = html;
    });
}