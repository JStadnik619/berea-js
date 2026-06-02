import { set, get } from "./services/idb.js";
import { getSqlJS } from "./services/sqlite.js"; 
import { bindTranslationDropdown } from "./components/translation-dropdown.js";
import { 
    loadTranslationMetadata,
    downloadTranslation,
    deleteTranslation
} from "./services/translations.js";
import {
    searchBible
} from "./services/bible.js";
import { SearchView, bindSearchEvents } from "./views/search.js";
// import { ReferenceView } from "./views/reference.js"

const state = {
    dbs: {},  // loaded SQLite translations
    // BUG: This is not loaded on upon visit
    activeTranslation: "BSB",  // current translation
    translations: {},
    route: null,
    params: {}
}

function setActiveTranslation(name) {
    state.activeTranslation = name;
    state.dbs[name] = loadDatabaseOnDemand(name);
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
    // TODO: delete from state.dbs if present
    router();
}

async function handleSearch({
    phrase
}) {
    const db = state.dbs[state.activeTranslation];

    if (!db) {
        throw new Error(
            `Translation ${state.activeTranslation} is not loaded`
        );
    }

    return searchBible(db, phrase);
}

const translationActions = {
    onSelect: setActiveTranslation,
    onDownload: handleDownloadTranslation,
    onDelete: handleDeleteTranslation
}

const searchActions = {
    onSearch: handleSearch
}

const routes = {
    "/": SearchView,
    "/search": SearchView,
    // "/reference": ReferenceView
}

// Bootstrap

window.addEventListener("DOMContentLoaded", init);

async function init() {
    state.translations = await loadTranslationMetadata()

    // await registerServiceWorker();  // safe no-op if offline
    // await hydrateDatabases();  // load metadata, not full DBs
    // setupNavigation();

    // Notify app of browser navigation
    window.addEventListener("popstate", router);

    window.navigate = navigate;

    router();  // initial render
}

// Render based on current URL
function router() {
    const path = window.location.pathname || "/";

    const view = routes[path] || renderNotFound;

    document.getElementById("app").innerHTML = view(state.translations, state.activeTranslation);

    bindViewEvents();
    bindTranslationDropdown(translationActions);

    if (path === "/" || path === "/search") {
        bindSearchEvents(searchActions);
    }
}

// Update URL
function navigate(path, params = {}) {
    const url = new URL(window.location.origin + path)

    Object.entries(params).forEach(([k, v]) =>
        url.searchParams.set(k, v)
    );

    history.pushState({}, "", url);
    router();
}

// IndexDB & DB Loading

async function loadSQLiteDB(name) {
    // This is a placeholder for sql.js
    const fileBuffer = await get("sqlite", name);

    if (!fileBuffer)  return null;

    const SQL = await getSqlJS();
    return new SQL.Database(new Uint8Array(fileBuffer));
}

// Event binding (after render)

function bindViewEvents() {
    document.querySelectorAll("[data-link]").forEach(el => {
        el.addEventListener("click", (e) => {
            e.preventDefault();
            navigate(el.getAttribute("href"))
        });
    });

    document.querySelectorAll("[data-action]").forEach(el => {
        el.addEventListener("click", handleAction);
    });
}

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
    if (state.dbs[name]) return;

    const db = await loadSQLiteDB(name);
    state.dbs[name] = db;
    state.activeTranslation = name;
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