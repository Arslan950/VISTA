import multer from "multer";
import path from "path";
import fs from "fs";
import { ApiError } from "../utils/api-error.js";

const uploadDir = "./public/uploads";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `pdf-${uniqueSuffix}${ext}`);
  },
});

const pdfFilter = (req, file, cb) => {
  const isPdfExt = path.extname(file.originalname).toLowerCase() === ".pdf";
  const isPdfMime = file.mimetype === "application/pdf";

  if (isPdfExt && isPdfMime) {
    cb(null, true);
  } else {
    cb(new ApiError(400, "Only PDF files are allowed!"), false);
  }
};

export const uploadPdf = multer({
  storage: storage,
  fileFilter: pdfFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, 
  },
});