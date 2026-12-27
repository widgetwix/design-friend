// What the claude.ai page can do for the preview, such as asking Claude or saving
// a file. It uses the visitor's own account, never the owner's. Someone who isn't
// signed in gets nothing, and the page can be slow to say so, so don't wait long.
const PATIENCE = 12_000;

export function askPage(name) {
  let timer;
  const tooSlow = new Promise((resolve) => { timer = setTimeout(resolve, PATIENCE, null); });
  return Promise.race([window.claude.use(name), tooSlow]).finally(() => clearTimeout(timer));
}
