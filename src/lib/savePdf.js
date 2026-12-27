// Makes the PDF and hands it over. The preview on claude.ai saves files through
// the page it sits in; everywhere else the browser downloads it.
import { askPage } from './claudePage';

const PREVIEW = import.meta.env.MODE === 'preview';

const NOT_HERE = "This page can't save files here. Try it in a web browser, signed in to Claude.";
const PROBLEMS = {
  declined: 'Not saved. You can download it again any time.',
  rate_limited: 'A download is already waiting. Try again in a moment.',
};

export const fileName = (header) => `Design Friend - ${header.replace(/[^\p{L}\p{N} -]/gu, '')}.pdf`;

// Returns a line to show the person.
export async function savePdf(header, content) {
  let blob;
  try {
    const { makePdf } = await import('./readPdf');
    blob = await makePdf(content);
  } catch {
    return "The PDF couldn't be made. Please try again.";
  }
  if (PREVIEW && window.claude) {
    try {
      const downloads = await askPage('downloads');
      if (!downloads) return NOT_HERE;
      await downloads.save({ filename: fileName(header), data: blob });
      return 'Your PDF is ready.';
    } catch (error) {
      return PROBLEMS[error?.code] ?? NOT_HERE;
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = fileName(header);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  return 'Your PDF is in your downloads.';
}
