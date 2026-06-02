let SQL = null;

// Init using lib/sqljs-wasm (v1.14.1)
export async function getSqlJS() {
    if (SQL) return SQL;

    const initSqlJs = window.initSqlJs;

    SQL = await initSqlJs({
        locateFile: file => `/lib/sqljs-wasm/${file}`
    });

    return SQL
}