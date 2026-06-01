export function TranslationDropdown(
    translations,
    activeTranslation
) {
    return `
        <div class="translation-dropdown">
            <span>Translation</span>
            <button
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
                            class="translation-item
                            ${!downloaded ? "not-downloaded" : ""}"
                            data-translation="${t}">

                            <span
                                class="translation-name">
                                ${downloaded ? "✓ " : ""}
                                ${t}
                            </span>

                            <button
                                class="download-btn"
                                data-action="download"
                                data-translation="${t}">
                                ↓
                            </button>

                            <button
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

export function bindTranslationDropdown() {

    const toggle = 
        document.getElementById("translation-toggle");

    const menu =
        document.getElementById("translation-menu");
    
    toggle.addEventListener("click", () => {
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

                const translation =
                    item.dataset.translation;
                
                    setActionTranslation(
                        translation
                    );
            });
        });
}