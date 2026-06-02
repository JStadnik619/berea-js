import { getSQLite } from "./sqlite.js";

const dbHandles = new Map();

export async function openDatabase(name, buffer) {
    const p = await getSQLite();

    // Open DB
    const { dbId } = await p("open", {
        filename: name
    });

    // Load file into DB
    await p("import", {
        dbId,
        file: buffer
    });

    dbHandles.set(name, dbId);

    return dbId;
}