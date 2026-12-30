const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { v4: uuid } = require('uuid');
const cloudinary = require('cloudinary').v2;
const AppError = require('../utils/AppError');

const UPLOAD_ROOT = path.join(__dirname, '..', '..', 'uploads');

const isCloudinaryConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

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
  if (isCloudinaryConfigured) {
    return multer.memoryStorage();
  }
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

function uploadBufferToCloudinary(file, subdir) {
  return new Promise((resolve, reject) => {
    const folder = `s3-publications/${subdir}`;
    const publicId = `${Date.now()}-${uuid().slice(0, 8)}`;
    const stream = cloudinary.uploader.upload_stream(
      { folder, public_id: publicId, resource_type: 'auto' },
      (err, result) => {
        if (err) return reject(err);
        file.publicUrl = result.secure_url;
        file.path = result.secure_url;
        resolve(result);
      }
    );
    stream.end(file.buffer);
  });
}

function fileFilter(allowed) {
  return (req, file, cb) => {
    if (allowed.has(file.mimetype)) return cb(null, true);
    cb(new AppError(`File type not allowed: ${file.mimetype}`, 400));
  };
}

function wrapWithCloudinary(multerMw, subdir) {
  if (!isCloudinaryConfigured) return multerMw;
  return (req, res, next) => {
    multerMw(req, res, async (err) => {
      if (err) return next(err);
      try {
        const files = [];
        if (req.file) files.push(req.file);
        if (Array.isArray(req.files)) {
          files.push(...req.files);
        } else if (req.files && typeof req.files === 'object') {
          Object.values(req.files).forEach((arr) => {
            if (Array.isArray(arr)) files.push(...arr);
          });
        }
        if (files.length > 0) {
          await Promise.all(files.map((f) => uploadBufferToCloudinary(f, subdir)));
        }
        next();
      } catch (uploadErr) {
        next(new AppError(`Cloud image upload failed: ${uploadErr.message}`, 502));
      }
    });
  };
}

function createUploader({ subdir, allowed, maxSizeMB = 10 }) {
  const instance = multer({
    storage: storageFor(subdir),
    fileFilter: fileFilter(allowed),
    limits: { fileSize: maxSizeMB * 1024 * 1024 },
  });
  return {
    single: (field) => wrapWithCloudinary(instance.single(field), subdir),
    fields: (fields) => wrapWithCloudinary(instance.fields(fields), subdir),
    array: (field, maxCount) => wrapWithCloudinary(instance.array(field, maxCount), subdir),
  };
}

const uploadImage = createUploader({ subdir: 'images', allowed: IMAGE_TYPES, maxSizeMB: 5 });
const uploadPdf = createUploader({ subdir: 'documents', allowed: new Set(['application/pdf']), maxSizeMB: 20 });
const uploadDocument = createUploader({ subdir: 'documents', allowed: new Set([...DOC_TYPES, ...IMAGE_TYPES]), maxSizeMB: 20 });
const uploadArticleFiles = createUploader({ subdir: 'documents', allowed: new Set([...DOC_TYPES]), maxSizeMB: 20 });

function toPublicPath(file) {
  if (!file) return null;
  if (file.publicUrl) return file.publicUrl;
  if (/^https?:\/\//i.test(file.path || '')) return file.path;
  // file.path is absolute; convert to /uploads/...
  const rel = path.relative(path.join(__dirname, '..', '..'), file.path).replace(/\\/g, '/');
  return `/${rel}`;
}

module.exports = { uploadImage, uploadPdf, uploadDocument, uploadArticleFiles, toPublicPath, UPLOAD_ROOT, isCloudinaryConfigured };
