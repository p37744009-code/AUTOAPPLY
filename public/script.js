async function fetchItems() {
  const res = await fetch('/api/items');
  const data = await res.json();
  return data.items || [];
}

function createMediaElement(item) {
  const type = item.mimetype || '';
  if (type.startsWith('image/')) {
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.src = item.url;
    img.alt = item.title || item.originalName;
    return img;
  }
  if (type.startsWith('video/')) {
    const video = document.createElement('video');
    video.src = item.url;
    video.controls = true;
    return video;
  }
  const span = document.createElement('span');
  span.textContent = 'File';
  return span;
}

function renderGallery(items) {
  const gallery = document.getElementById('gallery');
  const tpl = document.getElementById('item-template');
  gallery.innerHTML = '';
  for (const item of items) {
    const node = tpl.content.firstElementChild.cloneNode(true);
    const media = node.querySelector('.media');
    media.appendChild(createMediaElement(item));

    node.querySelector('.title').textContent = item.title || item.originalName || 'Untitled';
    node.querySelector('.desc').textContent = item.description || '';
    const small = node.querySelector('.small');
    small.textContent = `${(item.size/1024).toFixed(1)} KB • ${new Date(item.createdAt).toLocaleString()}`;

    const del = node.querySelector('.delete');
    del.addEventListener('click', async () => {
      if (!confirm('Delete this item?')) return;
      const res = await fetch(`/api/items/${item.id}`, { method: 'DELETE' });
      if (res.ok) {
        load();
      }
    });

    gallery.appendChild(node);
  }
}

function setupUploader() {
  const form = document.getElementById('uploadForm');
  const fileInput = document.getElementById('fileInput');
  const dropzone = document.getElementById('dropzone');
  const progress = document.getElementById('progress');
  const progressBar = document.getElementById('progressBar');

  const setProgress = (value) => {
    progress.hidden = false;
    progressBar.style.width = `${Math.max(0, Math.min(100, value))}%`;
    if (value >= 100) setTimeout(() => progress.hidden = true, 600);
  };

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    if (e.dataTransfer && e.dataTransfer.files) {
      fileInput.files = e.dataTransfer.files;
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData();
    const title = document.getElementById('title').value;
    const description = document.getElementById('description').value;
    formData.append('title', title);
    formData.append('description', description);

    const files = fileInput.files;
    if (!files || files.length === 0) return;
    Array.from(files).forEach((f) => formData.append('files', f));

    await uploadWithProgress('/api/upload', formData, setProgress);
    form.reset();
    setProgress(100);
    load();
  });
}

async function uploadWithProgress(url, formData, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    });
    xhr.addEventListener('load', () => resolve(xhr.responseText));
    xhr.addEventListener('error', reject);
    xhr.send(formData);
  });
}

async function load() {
  const items = await fetchItems();
  renderGallery(items);
}

setupUploader();
load();
