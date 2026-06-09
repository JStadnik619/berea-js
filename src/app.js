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
import { SearchView, bindSearchEvents } from "./views/search.js";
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

// BUG: Updating the translation clears the search form
// TODO: Populate form & results from url request
async function onSearch({
    phrase,
    book,
    chapter,
    testament,
}) {
    navigate("/search", {
        phrase,
        book,
        chapter,
        testament
    });

    let db = state.dbs[state.activeTranslation];

    if (!db) {
        db = await loadDatabaseOnDemand(state.activeTranslation);
    }

    let verseRecords = []

    if (book && chapter) {
        verseRecords = await searchChapter(db, phrase, book, chapter);
    } else if (book) {
        verseRecords = await searchBook(db, phrase, book);
    } else if (testament !== 'Both') {
        verseRecords = await searchTestament(db, phrase, testament);
    } else {
        verseRecords = await searchBible(db, phrase);
    }

    return verseRecords;
}

// TODO: Just pass onSearch directly
const searchActions = {
    onSearch
}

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
        return {
            view: SearchView,
            params: {}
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

    bindViewEvents();
    bindTranslationDropdown(translationActions);

    if (route.view === SearchView) {
        bindSearchEvents(searchActions);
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



// IndexDB & DB Loading
// TODO: Use this in loadDatabaseOnDemand?
async function getSQLiteBlob(name, buffer) {
    const dbId = await openStore(name, buffer);
    state.dbs[name] = dbId;
}

// Event binding (after render)
// TODO: This is ununused
function bindViewEvents() {
    // document.querySelectorAll("[data-link]").forEach(el => {
    //     el.addEventListener("click", (e) => {
    //         e.preventDefault();
    //         navigate(el.getAttribute("href"))
    //     });
    // });

    // document.querySelectorAll("[data-action]").forEach(el => {
    //     el.addEventListener("click", handleAction);
    // });
}

// TODO: This is redundant
// Action handler

function handleAction(e) {
    const action = e.target.dataset.action;

    if (action === "load-db") {
        loadDatabaseOnDemand(e.target.dataset.name);
    }

    if (action === "search") {
        navigate("/search", {
            q: document.querySelector("#query").value
        });
    }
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