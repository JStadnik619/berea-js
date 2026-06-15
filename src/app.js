import { buildPath, stripBasePath } from "./services/path.js";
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
    translations: {},  // whether each translation is downloaded
    route: null,
    params: {}
}

async function setActiveTranslation(name) {
    state.dbs[name] = await loadDatabaseOnDemand(name);

    const url = new URL(window.location);
    url.searchParams.set("translation", name);
    history.replaceState({}, "", url);

    router();
}

async function handleDownloadTranslation(name) {
    await downloadTranslation(name);
    state.translations = await loadTranslationMetadata();
    await setActiveTranslation(name);
}

async function handleDeleteTranslation(name) {
    await deleteTranslation(name);
    state.translations = await loadTranslationMetadata();
    delete state.dbs[name];

    // Update active translation
    const url = new URL(window.location);
    const activeTranslation = url.searchParams.get("translation");

    if (activeTranslation === name) {
        for (const [translation, downloaded] of Object.entries(state.translations)) {
            if (downloaded) {
                await setActiveTranslation(translation);
                break;
            }
        }
    } else {
        router();
    }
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

    let db = state.dbs[searchParams.translation];

    if (!db) {
        db = await loadDatabaseOnDemand(searchParams.translation);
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

async function onReference(params, updateUrl = true) {
    if (updateUrl) {
        navigate("/reference", params);
    }
    
    let db = state.dbs[params.translation];

    if (!db) {
        db = await loadDatabaseOnDemand(params.translation);
    }

    return getMarkupByChapter(db, params.book, params.chapter);
    // TODO: getMarkupByBook if chapter is omitted
}

// Bootstrap

window.addEventListener("DOMContentLoaded", init);

async function init() {
    // GitHub Pages SPA workaround: 404's are routed back to /
    const redirect = sessionStorage.getItem("redirect");

    if (redirect) {
        sessionStorage.removeItem("redirect");

        history.replaceState(
            null,
            "",
            redirect
        );
    }

    state.translations = await loadTranslationMetadata()

    // await registerServiceWorker();  // safe no-op if offline
    // setupNavigation();

    // Notify app of browser navigation
    window.addEventListener("popstate", router);

    window.navigate = navigate;

    router();  // initial render
}

function getRoute() {
    const path = stripBasePath(window.location.pathname);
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
                translation: params.get("translation"),
                phrase: params.get("phrase") || "",
                book: params.get("book") || "",
                chapter: params.get("chapter") || "",
                testament: params.get("testament") || "Both"
            }
        };
    }

    if (path === "/reference") {
        const params = new URLSearchParams(window.location.search);

        return {
            view: ReferenceView,
            params: {
                translation: params.get("translation"),
                book: params.get("book") || "",
                chapter: params.get("chapter") || "",
                verse: params.get("verse") || ""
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
        bindReferenceEvents(
            state.params,
            params => onReference(params, false)
        );
    }
}

// Update URL
function navigate(path, params = {}) {
    const url = new URL(window.location.origin + buildPath(path));

    Object.entries(params).forEach(([k, v]) =>
        url.searchParams.set(k, v)
    );

    history.pushState({}, "", url);
    // router();  // remove this for onSearch?
}

// On-demand DB loading

// TODO: OPFS may be currently supported on iOS
/**
Since OPFS isn't reliably available on iOS browsers, SQLite can't simply open
a persistent file. Prebuilt databases are stored in IndexedDB as ArrayBuffers
and deserialized on demand to enable offline-first capabilities.
**/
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
//             console.error(e);   
//         console.warn("SW failed:", e);
//     }
// }

// Fallback view
function renderNotFound() {
    return `<h1>404 - Not Found</h1>`;
}