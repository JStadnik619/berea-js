import { set, get, openStore } from "./services/idb.js";
import { bindTranslationDropdown } from "./components/translation-dropdown.js";
import { 
    loadTranslationMetadata,
    downloadTranslation,
    deleteTranslation
} from "./services/translations.js";
import {
    searchBible,
    searchTestament,
    searchBook,
    searchChapter,
    getMarkupByChapter
} from "./services/bible.js";
import { SearchView, bindSearchEvents, performSearch } from "./views/search.js";
import { getSQLite3 } from "./services/sqlite.js";
import { 
    ReferenceView,
    bindReferenceEvents
 } from "./views/reference.js"

const state = {
    dbs: {},  // loaded SQLite translations
    activeTranslation: "BSB",  // current translation
    translations: {},
    route: null,
    params: {}
}

// BUG: Setting the translation clears the search form
// TODO: Display translation in the URL
async function setActiveTranslation(name) {
    state.activeTranslation = name;
    state.dbs[name] = await loadDatabaseOnDemand(name);
    router();
}

async function handleDownloadTranslation(name) {
    await downloadTranslation(name);
    state.translations = await loadTranslationMetadata();
    router();
}

async function handleDeleteTranslation(name) {
    await deleteTranslation(name);
    state.translations = await loadTranslationMetadata();
    delete state.dbs[name];

    //  Update active translation
    if (state.activeTranslation === name) {
        for (const [translation, downloaded] of Object.entries(state.translations)) {
            if (downloaded) {
                state.activeTranslation = translation;
                break;
            }
        }
    }

    router();
}

const translationActions = {
    onSelect: setActiveTranslation,
    onDownload: handleDownloadTranslation,
    onDelete: handleDeleteTranslation
}

async function onSearch(searchParams, updateUrl = true) {
    if (updateUrl) {
        navigate("/search", searchParams);
    }

    let db = state.dbs[state.activeTranslation];

    if (!db) {
        db = await loadDatabaseOnDemand(state.activeTranslation);
    }

    let verseRecords = []

    if (searchParams.book && searchParams.chapter) {
        verseRecords = await searchChapter(
            db,
            searchParams.phrase,
            searchParams.book,
            searchParams.chapter
        );
    } else if (searchParams.book) {
        verseRecords = await searchBook(
            db,
            searchParams.phrase,
            searchParams.book
        );
    } else if (searchParams.testament !== 'Both') {
        verseRecords = await searchTestament(
            db,
            searchParams.phrase,
            searchParams.testament
        );
    } else {
        verseRecords = await searchBible(db, searchParams.phrase);
    }

    return verseRecords;
}

// BUG: Active translation is not preserved between search result and reference link
async function onReference({
    book,
    chapter,
}) {
    let db = state.dbs[state.activeTranslation];

    if (!db) {
        db = await loadDatabaseOnDemand(state.activeTranslation);
    }

    return getMarkupByChapter(db, book, chapter);
}

// Bootstrap

window.addEventListener("DOMContentLoaded", init);

async function init() {
    state.translations = await loadTranslationMetadata()

    // await registerServiceWorker();  // safe no-op if offline
    // setupNavigation();

    // Notify app of browser navigation
    window.addEventListener("popstate", router);

    window.navigate = navigate;

    router();  // initial render
}

function getRoute() {
    const path = window.location.pathname

    const searchRoutes = [
        "/index.html",
        "/",
        "/search",
    ]
    if (searchRoutes.includes(path)) {
        const params = new URLSearchParams(window.location.search);

        return {
            view: SearchView,
            params: {
                phrase: params.get("phrase") || "",
                book: params.get("book") || "",
                chapter: params.get("chapter") || "",
                testament: params.get("testament") || "Both"
            }
        };
    }

    // TODO: Set active translation from url path (/reference/<translation>/<book>/<chapter>/<verse>)
    // /reference/<book>/<chapter>/<verse>
    const match = path.match(
        /^\/reference\/([^/]+)\/(\d+)\/(\d+(?:-\d+)?)$/
    );
    if (match) {
        // TODO: Render chapter when verse not passed in
        const [startVerse, endVerse = startVerse] =
            match[3].split("-").map(Number);

        return {
            view: ReferenceView,
            params: {
                book: decodeURIComponent(match[1]),
                chapter: Number(match[2]),
                startVerse: startVerse,
                endVerse: endVerse,
            }
        };
    }

    return {
        view: renderNotFound,
        params: {}
    }
}

// Render based on current URL
// TODO: Make async, remove Loading... from reference view
function router() {
    const route = getRoute();

    state.params = route.params

    document.getElementById("app").innerHTML =
        route.view(
            state.translations,
            state.activeTranslation,
            state.params
        );

    bindTranslationDropdown(translationActions);

    if (route.view === SearchView) {
        bindSearchEvents(onSearch);

        if (state.params.phrase) {
            performSearch(
                state.params,
                params => onSearch(params, false)
            ).then();
        }
    } else if (route.view === ReferenceView) {
        const {book, chapter, startVerse, endVerse} = state.params

        bindReferenceEvents({
            onReference,
            book,
            chapter,
            startVerse,
            endVerse
        });
    }
}

// Update URL
function navigate(path, params = {}) {
    const url = new URL(window.location.origin + path)

    Object.entries(params).forEach(([k, v]) =>
        url.searchParams.set(k, v)
    );

    history.pushState({}, "", url);
    // router();  // remove this for onSearch?
}

// On-demand DB loading

async function loadDatabaseOnDemand(name) {
    if (state.dbs[name]) return state.dbs[name];

    const buffer = await get("sqlite", name);
    if (!buffer) throw new Error(`Missing DB in IndexedDB: ${name}`);

    const bytes = new Uint8Array(buffer);

    const sqlite3 = await getSQLite3();

    const db = new sqlite3.oo1.DB();

    const capi = sqlite3.capi;

    const p = sqlite3.wasm.allocFromTypedArray(bytes);

    const rc = capi.sqlite3_deserialize(
        db.pointer,
        "main",
        p,
        bytes.byteLength,
        bytes.byteLength,
        0 // Treat this memory as read-only input data. Do not attempt to grow or reallocate it.
    )

    db.checkRc(rc);

    state.dbs[name] = db;
    
    return db;
}

// Service worker

// async function registerServiceWorker() {
//     if (!("serviceWorker" in navigator)) return;

//     try {
//         await navigator.serviceWorker.register("/sw.js")
//     } catch (e) {
//         console.warn("SW failed:", e);
//     }
// }

// Fallback view
function renderNotFound() {
    return `<h1>404 - Not Found</h1>`;
}