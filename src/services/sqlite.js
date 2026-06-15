// sqlite-wasm is required for FTS5 support
import sqlite3InitModule from "../../lib/sqlite-wasm/sqlite3.mjs";

let promise = null;

export async function getSQLite3() {
    if (promise) return promise;

    promise = sqlite3InitModule({
        locateFile: file => 
            // Accounts for repo name URL prefix added by GitHub Pages
            new URL(
                `../../lib/sqlite-wasm/${file}`,
                import.meta.url
            ).href
    });

    return promise;
}