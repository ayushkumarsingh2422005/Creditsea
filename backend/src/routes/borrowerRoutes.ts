import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { env } from "../config/env";
import { requireAuth } from "../middleware/auth";
import { requireRoles } from "../middleware/rbac";
import {
  applyLoan,
  calculatePreview,
  getProfile,
  myLoans,
  submitProfile,
  uploadSalarySlip,
} from "../controllers/borrowerController";

const uploadPath = path.resolve(process.cwd(), env.uploadDir);
if (!fs.existsSync(uploadPath)) {
  fs.mkdirSync(uploadPath, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadPath),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/\s+/g, "_")}`),
});

const fileFilter: multer.Options["fileFilter"] = (_req, file, cb) => {
  const allowed = ["application/pdf", "image/jpeg", "image/png"];
  if (!allowed.includes(file.mimetype)) {
    cb(new Error("Only PDF/JPG/PNG allowed."));
    return;
  }
  cb(null, true);
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

export const borrowerRouter = Router();

borrowerRouter.use(requireAuth, requireRoles(["BORROWER"]));
borrowerRouter.get("/profile", getProfile);
borrowerRouter.post("/profile", submitProfile);
borrowerRouter.post("/salary-slip", upload.single("file"), uploadSalarySlip);
borrowerRouter.get("/loan-preview", calculatePreview);
borrowerRouter.post("/apply", applyLoan);
borrowerRouter.get("/loans", myLoans);
