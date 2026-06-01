import { get, set, del, getAllKeys } from "./idb.js";

const SUPPORTED_TRANSLATIONS = [
    "BSB",
    "KJV",
    "LEB"
];

export async function downloadTranslation(name) {
    const response = await fetch(
        `https://raw.githubusercontent.com/jstadnik619/BibleDatabases/main/databases/${name}.db`
    );

    if (!response.ok) {
        throw new Error(
            `Failed to download ${name}: ${response.status}`
        );
    }

    const buffer = await response.arrayBuffer();
    await set("sqlite", name, buffer);

    const metadata = await get("meta", "translations") ?? {
        BSB: false,
        KJV: false,
        LEB: false
    };
    metadata[name] = true;
    await set("meta", "translations", metadata);
}

export async function deleteTranslation(name) {
    await del("sqlite", name);

    const metadata = await get("meta", "translations") ?? {
        BSB: false,
        KJV: false,
        LEB: false
    };
    metadata[name] = false;
    await set("meta", "translations", metadata);
}

async function listTranslations() {
    await getAllKeys();
}

async function loadTranslation() {}

export async function loadTranslationMetadata() {
    const stored = await get("meta", "translations");

    if (!stored) {
        const defaults = Object.fromEntries(
            SUPPORTED_TRANSLATIONS.map(t => [t, false])
        );
        await set("meta", "translations", defaults);

        return defaults;
    } else {
        return stored;
    }
}
