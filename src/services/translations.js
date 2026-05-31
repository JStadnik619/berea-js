import { getAllKeys } from "./idb";

async function downloadTranslation(name) {
    const response = await fetch(
        // TODO: Raw content instead?
        `https://github.com/jstadnik619/BibleDatabases/raw/refs/heads/main/databases/${name}.db`
    );

    const buffer = await response.arrayBuffer();

    await set(
        "sqlite",
        name,
        buffer
    );

    await set(
        "meta",
        "translations",
        // TODO: Update translation status object instead of creating new entry
        {
            name: true
        }
    )

    router();
}

async function deleteTranslation(name) {
    await del(
        "sqlite",
        name
    );

    await set(
        "meta",
        "translations",
        // TODO: Update translation status object instead of creating new entry
        {
            name: false
        }
    )

    router();
}

async function listTranslations() {
    await getAllKeys();
}

async function loadTranslation() {}

export async function loadTranslationMetadata() {
    const stored = await get("meta", "translations");

    return stored ?? {
        BSB: false,
        KJV: false,
        LEB: false
    };
}
