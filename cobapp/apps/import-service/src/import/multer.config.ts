import { randomUUID } from "crypto";
import { mkdirSync } from "fs";
import { diskStorage } from "multer";
import { extname, join } from "path";
import type { MulterOptions } from "@nestjs/platform-express/multer/interfaces/multer-options.interface";

const UPLOAD_DIR = join(process.cwd(), "tmp", "uploads");

try {
  mkdirSync(UPLOAD_DIR, { recursive: true });
} catch {
  /* ignore */
}

const ALLOWED_MIME = new Set([
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
]);

function isAllowedSpreadsheet(mimetype: string, originalname: string): boolean {
  if (ALLOWED_MIME.has(mimetype)) return true;
  return /\.xlsx$/i.test(originalname) || /\.xls$/i.test(originalname);
}

export const importUploadOptions: MulterOptions = {
  storage: diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => cb(null, `${randomUUID()}${extname(file.originalname)}`),
  }),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (isAllowedSpreadsheet(file.mimetype, file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error("Only .xlsx and .xls files are allowed"), false);
    }
  },
};
