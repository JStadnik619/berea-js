// Helpers to manage the repo name path prefix added by GitHub Pages

const BASE_PATH = (() => {
    const parts = window.location.pathname.split("/").filter(Boolean);

    return window.location.hostname.endsWith("github.io")
        ? `/${parts[0]}`
        : "";
})();

export const buildPath = (path) =>
    `${BASE_PATH}${path}`;

export const stripBasePath = (path) =>
    path.startsWith(BASE_PATH)
        ? path.slice(BASE_PATH.length)
        : path;
