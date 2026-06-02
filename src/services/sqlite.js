let promiser = null;

export async function getSQLite() {
    if (promiser) return promiser;

    const sqlite3InitModule = (await import("../../lib/sqlite/sqlite3.js")).default;

    promiser = await sqlite3InitModule({
        locateFile: file => `/lib/sqlite/${file}`
    });

    return promiser;
}