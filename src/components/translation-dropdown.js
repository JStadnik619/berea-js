import { 
    downloadTranslation,
    deleteTranslation
} from "../services/translations.js";

export function TranslationDropdown(
    translations,
    activeTranslation
) {
    return `
        <div class="translation-dropdown">
            <span>Translation</span>
            <button
                type="button"
                id="translation-toggle"
                class="dropdown-toggle">
                ${activeTranslation} ▼
            </button>

            <div
                id="translation-menu"
                class="dropdown-menu hidden">

                ${Object.entries(translations).map(([t, downloaded]) => {
                    return`
                        <div
                            class="translation-item ${!downloaded ? "not-downloaded" : ""}"
                            data-translation="${t}">

                            <span
                                class="translation-name">
                                ${downloaded ? "✓ " : ""}
                                ${t}
                            </span>

                            <button
                                type="button"
                                class="download-btn"
                                data-action="download"
                                data-translation="${t}">
                                ↓
                            </button>

                            <button
                                type="button"
                                class="delete-btn"
                                data-action="delete"
                                data-translation="${t}"
                                ${!downloaded ? "disabled" : ""}>
                                🗑
                            </button>
                        
                        </div>
                    `;
                }).join("")}

            </div>
        </div>
    `;
}


// TODO: This does not display translation menu on click
export function bindTranslationDropdown(onTranslationSelected) {

    const toggle = 
        document.getElementById("translation-toggle");

    const menu =
        document.getElementById("translation-menu");
    
    toggle.addEventListener("click", (event) => {
        event.preventDefault();
        menu.classList.toggle("hidden");
    });

    menu.addEventListener("click", async (event) => {
        const action =
            event.target.dataset.action;
        
        const translation =
            event.target.dataset.translation;
        
        if (!action) return;
        
        event.stopPropagation();

        if (action === "download") {
            await downloadTranslation(translation);
        }

        if (action === "delete") {
            await deleteTranslation(translation);
        }
    });

    document
        .querySelectorAll(".translation-item")
        .forEach(item => {

            item.addEventListener("click", () => {
                onTranslationSelected(item.dataset.translation);
            });
        });
}