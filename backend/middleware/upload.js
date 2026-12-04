const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer Disk Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate safe, unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

// File filter check for allowed mime types
const fileFilter = (req, file, cb) => {
  const allowedImageTypes = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/heic',
    'image/heif'
  ];
  
  const allowedVideoTypes = [
    'video/mp4',
    'video/quicktime',
    'video/webm',
    'video/ogg',
    'video/x-matroska' // mkv
  ];

  const mimetype = file.mimetype.toLowerCase();
  const ext = path.extname(file.originalname).toLowerCase();
  
  if (
    allowedImageTypes.includes(mimetype) || 
    allowedVideoTypes.includes(mimetype) ||
    mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    ext === '.docx'
  ) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type: ${file.originalname}. Only common images, videos, and Word (.docx) documents are allowed.`), false);
  }
};

// Multer Upload Instance - Allow up to 100MB overall limits, route will double check size limits per type
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024 // Max 100MB limit (for video)
  }
});

/**
 * Custom middleware to validate files after multer parsing
 */
const validateUploads = (req, res, next) => {
  if (!req.files || req.files.length === 0) {
    return next();
  }

  const IMAGE_MAX_SIZE = 10 * 1024 * 1024; // 10MB
  const VIDEO_MAX_SIZE = 100 * 1024 * 1024; // 100MB

  const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif'];

  for (const file of req.files) {
    const mimetype = file.mimetype.toLowerCase();
    const isImage = allowedImageTypes.includes(mimetype);
    const limit = isImage ? IMAGE_MAX_SIZE : VIDEO_MAX_SIZE;
    const limitLabel = isImage ? '10MB' : '100MB';

    if (file.size > limit) {
      // Clean up uploaded files on validation error
      req.files.forEach(f => {
        if (fs.existsSync(f.path)) {
          fs.unlinkSync(f.path);
        }
      });
      return res.status(400).json({ 
        message: `File upload limit exceeded: ${file.originalname} exceeds the maximum allowed size of ${limitLabel} for this file type.`
      });
    }
  }

  next();
};

module.exports = {
  upload,
  validateUploads
};
