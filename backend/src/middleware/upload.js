const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { v4: uuid } = require('uuid');
const AppError = require('../utils/AppError');

const UPLOAD_ROOT = path.join(__dirname, '..', '..', 'uploads');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const DOC_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

function storageFor(subdir) {
  return multer.diskStorage({
    destination: (req, file, cb) => {
      const dest = path.join(UPLOAD_ROOT, subdir);
      ensureDir(dest);
      cb(null, dest);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      cb(null, `${Date.now()}-${uuid().slice(0, 8)}${ext}`);
    },
  });
}

function fileFilter(allowed) {
  return (req, file, cb) => {
    if (allowed.has(file.mimetype)) return cb(null, true);
    cb(new AppError(`File type not allowed: ${file.mimetype}`, 400));
  };
}

function createUploader({ subdir, allowed, maxSizeMB = 10 }) {
  return multer({
    storage: storageFor(subdir),
    fileFilter: fileFilter(allowed),
    limits: { fileSize: maxSizeMB * 1024 * 1024 },
  });
}

const uploadImage = createUploader({ subdir: 'images', allowed: IMAGE_TYPES, maxSizeMB: 5 });
const uploadPdf = createUploader({ subdir: 'documents', allowed: new Set(['application/pdf']), maxSizeMB: 20 });
const uploadDocument = createUploader({ subdir: 'documents', allowed: new Set([...DOC_TYPES, ...IMAGE_TYPES]), maxSizeMB: 20 });

function toPublicPath(file) {
  if (!file) return null;
  // file.path is absolute; convert to /uploads/...
  const rel = path.relative(path.join(__dirname, '..', '..'), file.path).replace(/\\/g, '/');
  return `/${rel}`;
}

module.exports = { uploadImage, uploadPdf, uploadDocument, toPublicPath, UPLOAD_ROOT };
