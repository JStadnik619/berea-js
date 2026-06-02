let promiser = null;

export async function getSQLite() {
    if (promiser) return promiser;

    promiser = await sqlite3Worker1Promiser.v2({
        worker: () => 
            new Worker(
                "/lib/sqlite-wasm/sqlite3-worker1.js"
            )
    });

    return promiser;
}