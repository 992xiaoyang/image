import { cp, mkdir, readdir, writeFile } from 'node:fs/promises';
import { extname } from 'node:path';

const root = new URL('./', import.meta.url);
const source = new URL('site/', root);
const destination = new URL('dist/', root);
const output = new URL('gallery/', destination);
const formats = /^\.(jpe?g|png|webp|gif|avif)$/i;

await mkdir(output, { recursive: true });
for (const path of ['index.html', 'style.css', 'app.js', 'assets']) {
  await cp(new URL(path, source), new URL(path, destination), { recursive: true });
}
const folder = new URL('gallery/', source);
const files = await readdir(folder, { withFileTypes: true });
const images = files.filter((file) => file.isFile() && formats.test(extname(file.name)));
images.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN', { numeric: true }));
const catalog = [];
for (const { name: filename } of images) {
  const encoded = encodeURIComponent(filename);
  await cp(new URL(encoded, folder), new URL(encoded, output));
  catalog.push({ filename, name: filename.slice(0, -extname(filename).length), src: `./gallery/${encoded}` });
}
await writeFile(new URL('gallery.json', destination), JSON.stringify(catalog));
