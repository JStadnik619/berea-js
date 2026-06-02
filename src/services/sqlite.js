import sqlite3InitModule from "../../lib/sqlite-wasm/sqlite3.mjs";

let promise = null;

export async function getSQLite() {
    if (promise) return promise;

    promise = sqlite3InitModule({
        locateFile: file => `/lib/sqlite-wasm/${file}`
    });

    return promise;
}