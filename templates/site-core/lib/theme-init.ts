// The pre-paint script shared by every theme: applies a saved light or dark choice before the first paint, so there is no flash.
// Without a saved choice, CSS follows the system setting. It must stay a constant string (lib/csp.ts hashes it).
export const THEME_STORAGE_KEY = "ck-theme";
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
