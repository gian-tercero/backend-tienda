const multer = require("multer");
const { randomUUID } = require("node:crypto");
const path = require("node:path");
const fs = require("node:fs");

const uploadDir = path.join(__dirname, "../../uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `${randomUUID()}${extension}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const allowed = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
  };
  const extension = path.extname(file.originalname).toLowerCase();

  if (allowed[extension] && allowed[extension] === file.mimetype) {
    return cb(null, true);
  }
  cb(new Error("Formato no permitido. Usa JPG, JPEG, PNG o WEBP."));
};

module.exports = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});
