// Subsets the self-hosted fonts to the characters the site uses. Run: npm run fonts
import { readFile, writeFile } from 'node:fs/promises';
import subsetFont from 'subset-font';

const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
const text = ascii + '“”‘’–—·•→←↑↓×≥≤₹…©│─└├┌┐┘●✓';
const v = 'node_modules/@fontsource-variable';
const jobs = [
  [`${v}/space-grotesk/files/space-grotesk-latin-wght-normal.woff2`, 'space-grotesk', text],
  [`${v}/inter/files/inter-latin-wght-normal.woff2`, 'inter', text, { wght: { min: 400, max: 600 } }],
  [`${v}/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2`, 'jetbrains-mono', text, { wght: { min: 400, max: 600 } }],
  ['node_modules/@fontsource/sofia-sans-extra-condensed/files/sofia-sans-extra-condensed-latin-800-normal.woff2', 'sofia-condensed', ascii + '’–—×'],
  // Only ever sets the hero greeting.
  ['node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2', 'instrument-serif-italic', "Hey, I'm"],
];
for (const [src, name, chars, variationAxes] of jobs) {
  const out = await subsetFont(await readFile(src), chars, { targetFormat: 'woff2', variationAxes });
  await writeFile(`public/fonts/${name}.woff2`, out);
  console.log(name, (out.length / 1024).toFixed(1) + ' KB');
}
