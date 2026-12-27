// Folds the preview build into one HTML file. It needs the rooms/ folder beside it.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const dir = new URL('../dist-preview/', import.meta.url);
const read = (ext) => {
  const name = readdirSync(new URL('assets/', dir)).find((f) => f.endsWith(ext));
  return readFileSync(new URL(`assets/${name}`, dir), 'utf8');
};
const css = read('.css');
const js = read('.js').replaceAll('</script', '<\\/script');
const search =
  'Design Friend is an interior style quiz laid out like a magazine. Swipe through twenty rooms, keeping or passing on each, then circle what you loved and what put you off. Read five short paragraphs on your taste, a blended style name, three moves to try and a shopping list built from your clippings. A swipe-and-circle taste app in bone white and cobalt blue, with photographs of real rooms.';

const html = readFileSync(new URL('index.html', dir), 'utf8')
  .replace(/\s*<script type="module"[^>]*><\/script>/, '')
  .replace(/\s*<link rel="stylesheet"[^>]*>/, '')
  .replace('</title>', () => `</title>\n    <meta name="claude:search" content="${search}">`)
  .replace('</head>', () => `<style>${css}</style>\n  </head>`)
  .replace('</body>', () => `<script type="module">${js}</script>\n  </body>`);
writeFileSync(new URL('design-friend.html', dir), html);
console.log(`dist-preview/design-friend.html, ${Math.round(html.length / 1024)} KB`);
