import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { requireRoles } from "../middleware/rbac";
import {
  disburseLoan,
  listAppliedLoans,
  listDisbursedLoans,
  listSanctionedLoans,
  recordPayment,
  salesPipeline,
  sanctionDecision,
} from "../controllers/opsController";

export const opsRouter = Router();

opsRouter.get("/sales/pipeline", requireAuth, requireRoles(["SALES", "ADMIN"]), salesPipeline);
opsRouter.get("/sanction/applied", requireAuth, requireRoles(["SANCTION", "ADMIN"]), listAppliedLoans);
opsRouter.post(
  "/sanction/:loanId/decision",
  requireAuth,
  requireRoles(["SANCTION", "ADMIN"]),
  sanctionDecision
);
opsRouter.get(
  "/disbursement/sanctioned",
  requireAuth,
  requireRoles(["DISBURSEMENT", "ADMIN"]),
  listSanctionedLoans
);
opsRouter.post(
  "/disbursement/:loanId/disburse",
  requireAuth,
  requireRoles(["DISBURSEMENT", "ADMIN"]),
  disburseLoan
);
opsRouter.get(
  "/collection/disbursed",
  requireAuth,
  requireRoles(["COLLECTION", "ADMIN"]),
  listDisbursedLoans
);
opsRouter.post(
  "/collection/:loanId/payments",
  requireAuth,
  requireRoles(["COLLECTION", "ADMIN"]),
  recordPayment
);
