import { getSQLite } from "./sqlite.js";

const dbHandles = new Map();

export async function openDatabase(name, buffer) {
    const sqlite3 = await getSQLite();

    const p = sqlite3.worker1Promise({
        locateFile: file => `/lib/sqlite/${file}`
    });

    // Create a persistent DB instance in worker
    const result = await p("open", {
        filename: name
    });

    const dbId = result.dbId;

    // Load binary DB
    await p("config-reset"); // optional safety reset

    await p("exec", {
        dbId,
        sql: `-- no-op`
    });

    // restore from memory
    await p("close", { dbId }); // not required in all builds

    await p("open", {filename: name});

    // store buffer in OPFS-backed or in-memory DB
    await p("import", {dbId, file: bugger});

    dbHandles.set(name, dbId);

    return dbId;
}