const $ = (selector) => document.querySelector(selector);
const picker = $('#picker');
const dropzone = $('#dropzone');
const search = $('#search');
const status = $('#status');
const grid = $('#grid');
const viewer = $('#viewer');
const formats = /\.(jpe?g|png|webp|gif|avif)$/i;
const samples = [
  { name: '湖畔晨光', src: './assets/lake.jpg', sample: true },
  { name: '旷野日暮', src: './assets/desert.jpg', sample: true },
  { name: '山脊之间', src: './assets/mountain.jpg', sample: true }
];
let published = samples;
let local = [];
let active = 'public';
let visible = [];
let viewing = [];
let selectedIndex = 0;
let pendingImport = false;

function openStore() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('shitu-gallery', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('images', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function useStore(mode, action) {
  const db = await openStore();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction('images', mode);
      const result = action(transaction.objectStore('images'));
      transaction.oncomplete = () => resolve(result?.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

function render() {
  const query = search.value.trim().toLocaleLowerCase();
  const items = active === 'public' ? published : local;
  visible = items.filter(({ name }) => name.toLocaleLowerCase().includes(query));
  $('#public-tab').setAttribute('aria-pressed', active === 'public');
  $('#local-tab').setAttribute('aria-pressed', active === 'local');
  $('#description').textContent = active === 'local'
    ? '仅保存在当前浏览器'
    : published === samples ? '示例图片 · 发布自己的图片后会自动替换' : '访客均可浏览与下载';
  $('#count').textContent = `${visible.length} 张图片`;
  $('#empty').hidden = visible.length > 0;
  $('#empty').textContent = query ? '没有找到符合条件的图片。' : '还没有图片。选择图片，或将图片拖到上方。';
  grid.replaceChildren(...visible.map(createCard));
}

function createCard(item, index) {
  const card = document.createElement('article');
  card.className = 'card';
  const button = document.createElement('button');
  button.className = 'preview';
  button.type = 'button';
  button.setAttribute('aria-label', `预览 ${item.name}`);
  const image = document.createElement('img');
  image.src = item.src;
  image.alt = item.name;
  image.loading = 'lazy';
  button.append(image);
  button.addEventListener('click', () => {
    viewing = visible.slice();
    showImage(index);
    viewer.showModal();
  });
  const caption = document.createElement('div');
  caption.className = 'caption';
  const title = document.createElement('h2');
  title.textContent = item.name;
  caption.append(title);
  if (item.id) {
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '移除';
    remove.setAttribute('aria-label', `移除 ${item.name}`);
    remove.addEventListener('click', () => removeImage(item));
    caption.append(remove);
  } else if (item.sample) {
    const note = document.createElement('small');
    note.textContent = '示例';
    caption.append(note);
  }
  card.append(button, caption);
  return card;
}

function showImage(index) {
  if (index < 0 || index >= viewing.length) return;
  selectedIndex = index;
  const item = viewing[index];
  $('#viewer-title').textContent = item.name;
  $('#viewer-image').src = item.src;
  $('#viewer-image').alt = item.name;
  $('#download').href = item.src;
  $('#download').download = item.filename || `${item.name}.jpg`;
  $('#previous').disabled = index === 0;
  $('#next').disabled = index === viewing.length - 1;
}

function selectLibrary(name) {
  active = name;
  search.value = '';
  render();
}

async function removeImage(item) {
  if (!window.confirm(`从此浏览器移除「${item.name}」？`)) return;
  try {
    await useStore('readwrite', (store) => store.delete(item.id));
    local = local.filter(({ id }) => id !== item.id);
    URL.revokeObjectURL(item.src);
    status.textContent = '已移除图片。';
    render();
  } catch {
    status.textContent = '移除失败，请重试。';
  }
}

function localItem(record) {
  return { ...record, src: URL.createObjectURL(record.file) };
}

async function validateFile(file) {
  if (!formats.test(file.name)) return '格式不受支持';
  if (file.size > 20 * 1024 * 1024) return '超过 20 MB';
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return '';
  } catch {
    return '无法读取图片内容';
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function importFiles(files) {
  if (!files.length || pendingImport) return;
  pendingImport = true;
  picker.disabled = true;
  status.textContent = '正在导入图片…';
  const records = [];
  const failures = [];
  try {
    await localReady;
    for (const file of files) {
      const error = await validateFile(file);
      if (error) {
        failures.push(`${file.name}（${error}）`);
        continue;
      }
      records.push({ id: crypto.randomUUID(), name: file.name.replace(formats, ''), filename: file.name, file, added: Date.now() });
    }
    if (records.length) {
      await useStore('readwrite', (store) => records.forEach((record) => store.put(record)));
      local = [...records.reverse().map(localItem), ...local];
      selectLibrary('local');
    }
    const summary = records.length ? `已保存 ${records.length} 张图片到当前浏览器。` : '本次未导入图片。';
    status.textContent = failures.length ? `${summary} 跳过 ${failures.join('、')}。` : summary;
  } catch {
    status.textContent = '无法保存图片。请检查浏览器存储权限或可用空间，然后重试。';
  } finally {
    pendingImport = false;
    picker.disabled = false;
  }
}

$('#public-tab').addEventListener('click', () => selectLibrary('public'));
$('#local-tab').addEventListener('click', () => selectLibrary('local'));
search.addEventListener('input', render);
picker.addEventListener('change', () => {
  const files = Array.from(picker.files);
  picker.value = '';
  void importFiles(files);
});
for (const type of ['dragenter', 'dragover', 'dragleave', 'drop']) {
  dropzone.addEventListener(type, (event) => {
    event.preventDefault();
    dropzone.classList.toggle('dragging', type === 'dragenter' || type === 'dragover');
    if (type === 'drop') void importFiles(Array.from(event.dataTransfer.files));
  });
}
$('#close').addEventListener('click', () => viewer.close());
$('#previous').addEventListener('click', () => showImage(selectedIndex - 1));
$('#next').addEventListener('click', () => showImage(selectedIndex + 1));
viewer.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') showImage(selectedIndex - 1);
  if (event.key === 'ArrowRight') showImage(selectedIndex + 1);
});
$('#publish').addEventListener('click', () => { $('#publishing').open = true; });

const owner = location.hostname.match(/^([a-z\d-]+)\.github\.io$/i)?.[1];
const repository = location.pathname.split('/')[1] || location.hostname;
if (owner && /^[a-z\d_.-]+$/i.test(repository)) {
  const link = $('#repo-upload');
  link.href = `https://github.com/${owner}/${repository}/upload/main/site/gallery`;
  link.hidden = false;
}

render();
const localReady = useStore('readonly', (store) => store.getAll())
  .then((records) => {
    local = records.sort((a, b) => b.added - a.added || b.id.localeCompare(a.id)).map(localItem);
    if (active === 'local') render();
  })
  .catch(() => { status.textContent = '无法读取本机图片，请检查浏览器的存储设置。'; });

fetch('./gallery.json')
  .then((response) => {
    if (!response.ok) throw new Error('Gallery index unavailable');
    return response.json();
  })
  .then((images) => {
    if (!images.length) return;
    published = images;
    if (active === 'public') render();
  })
  .catch(() => { if (location.hostname.endsWith('.github.io')) status.textContent = '暂时无法读取公开图片，请刷新页面重试。'; });
