import cors from "cors";
import express from "express";
import path from "path";
import { env } from "./config/env";
import { authRouter } from "./routes/authRoutes";
import { borrowerRouter } from "./routes/borrowerRoutes";
import { opsRouter } from "./routes/opsRoutes";
import { commonRouter } from "./routes/commonRoutes";
import { errorHandler, notFound } from "./middleware/error";

export const app = express();

app.use(cors({ origin: env.frontendUrl }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(`/${env.uploadDir}`, express.static(path.resolve(process.cwd(), env.uploadDir)));

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRouter);
app.use("/api/borrower", borrowerRouter);
app.use("/api/ops", opsRouter);
app.use("/api/common", commonRouter);

app.use(notFound);
app.use(errorHandler);
