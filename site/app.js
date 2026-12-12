const $ = (selector) => document.querySelector(selector);
const search = $('#search');
const status = $('#status');
const grid = $('#grid');
const viewer = $('#viewer');
const samples = [
  { name: '湖畔晨光', src: './assets/lake.jpg', sample: true },
  { name: '旷野日暮', src: './assets/desert.jpg', sample: true },
  { name: '山脊之间', src: './assets/mountain.jpg', sample: true }
];
let published = samples;
let visible = [];
let viewing = [];
let selectedIndex = 0;

function render() {
  const query = search.value.trim().toLocaleLowerCase();
  visible = published.filter(({ name }) => name.toLocaleLowerCase().includes(query));
  $('#description').textContent = published === samples ? '示例图片' : '公开图片';
  $('#count').textContent = `${visible.length} 张图片`;
  $('#empty').hidden = visible.length > 0;
  $('#empty').textContent = query ? '没有找到符合条件的图片。' : '还没有公开图片。';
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
  if (item.sample) {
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

search.addEventListener('input', render);
$('#close').addEventListener('click', () => viewer.close());
$('#previous').addEventListener('click', () => showImage(selectedIndex - 1));
$('#next').addEventListener('click', () => showImage(selectedIndex + 1));
viewer.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') showImage(selectedIndex - 1);
  if (event.key === 'ArrowRight') showImage(selectedIndex + 1);
});
render();

fetch('./gallery.json')
  .then((response) => {
    if (!response.ok) throw new Error('Gallery index unavailable');
    return response.json();
  })
  .then((images) => {
    if (!images.length) return;
    published = images;
    render();
  })
  .catch(() => { if (location.hostname.endsWith('.github.io')) status.textContent = '暂时无法读取公开图片，请刷新页面重试。'; });
