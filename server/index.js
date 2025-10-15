const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
const DATA_DIR = path.join(__dirname, '..', 'data');
const METADATA_PATH = path.join(DATA_DIR, 'metadata.json');

if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(METADATA_PATH)) fs.writeFileSync(METADATA_PATH, JSON.stringify({ items: [] }, null, 2));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const id = uuidv4();
    cb(null, `${id}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
});

app.use('/uploads', express.static(UPLOADS_DIR));
app.use('/', express.static(path.join(__dirname, '..', 'public')));

function readMetadata() {
  return JSON.parse(fs.readFileSync(METADATA_PATH, 'utf-8'));
}

function writeMetadata(data) {
  fs.writeFileSync(METADATA_PATH, JSON.stringify(data, null, 2));
}

app.get('/api/items', (req, res) => {
  try {
    const { items } = readMetadata();
    res.json({ items });
  } catch (err) {
    res.status(500).json({ error: 'Failed to read metadata' });
  }
});

app.post('/api/upload', upload.array('files', 20), (req, res) => {
  try {
    const nowIso = new Date().toISOString();
    const inputTitle = req.body.title || '';
    const inputDescription = req.body.description || '';

    const metadata = readMetadata();

    const newItems = (req.files || []).map((file) => ({
      id: path.parse(file.filename).name,
      filename: file.filename,
      originalName: file.originalname,
      title: inputTitle,
      description: inputDescription,
      size: file.size,
      mimetype: file.mimetype,
      url: `/uploads/${file.filename}`,
      createdAt: nowIso,
    }));

    metadata.items.unshift(...newItems);
    writeMetadata(metadata);

    res.json({ success: true, items: newItems });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Upload failed' });
  }
});

app.delete('/api/items/:id', (req, res) => {
  const { id } = req.params;
  try {
    const metadata = readMetadata();
    const index = metadata.items.findIndex((i) => i.id === id);
    if (index === -1) return res.status(404).json({ error: 'Not found' });

    const [item] = metadata.items.splice(index, 1);
    writeMetadata(metadata);

    const filePath = path.join(UPLOADS_DIR, item.filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Delete failed' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
