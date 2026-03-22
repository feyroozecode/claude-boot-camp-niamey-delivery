const multer = require('multer');
const path = require('path');

const storage = (dest) => multer.diskStorage({
  destination: path.join(__dirname, '../../uploads', dest),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
  },
});

const imageFilter = (req, file, cb) => {
  if (['image/jpeg', 'image/png'].includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(Object.assign(new Error('Seuls les fichiers JPG et PNG sont acceptés'), { status: 400 }));
  }
};

const uploadReceipt = multer({
  storage: storage('receipts'),
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

const uploadDriverDocs = multer({
  storage: storage('drivers'),
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

module.exports = { uploadReceipt, uploadDriverDocs };
