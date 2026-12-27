import { toShareHash } from './session';

// The preview page on claude.ai can't pass a result in its link, so there the
// person shares the words only.
const LINKS_WORK = import.meta.env.MODE !== 'preview';

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers and some embedded pages refuse; try the older way.
    const box = document.createElement('textarea');
    box.value = text;
    box.style.position = 'fixed';
    box.style.opacity = '0';
    document.body.append(box);
    box.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    box.remove();
    return ok;
  }
}

export async function shareRead(header, read, history) {
  const text = `My Design Friend read: ${header}. ${read.standfirst}`;
  const url = LINKS_WORK
    ? window.location.origin + window.location.pathname + toShareHash(history)
    : '';

  if (url && navigator.share) {
    try {
      await navigator.share({ title: 'Design Friend', text, url });
      return '';
    } catch (error) {
      if (error.name === 'AbortError') return ''; // they changed their mind
    }
  }
  if (await copyText([text, url].filter(Boolean).join('\n'))) {
    return url ? 'Copied, with a link to this page.' : 'Copied your result as text.';
  }
  return "Copying didn't work in this browser.";
}
