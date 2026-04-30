import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { AuthRequest } from "../types";
import { Loan } from "../models/Loan";
import { Payment } from "../models/Payment";

export const commonRouter = Router();

commonRouter.get("/me", requireAuth, (req: AuthRequest, res) => {
  res.json({ user: req.user });
});

commonRouter.get("/admin/loans", requireAuth, async (req: AuthRequest, res) => {
  if (req.user?.role !== "ADMIN") {
    return res.status(403).json({ message: "Forbidden." });
  }
  const loans = await Loan.find().populate("borrower", "name email").sort({ createdAt: -1 }).lean();
  const loanIds = loans.map((loan) => loan._id);
  const payments = await Payment.find({ loan: { $in: loanIds } }).select("loan amount").lean();

  const paidByLoan = new Map<string, number>();
  for (const payment of payments) {
    const key = String(payment.loan);
    paidByLoan.set(key, Number(((paidByLoan.get(key) || 0) + payment.amount).toFixed(2)));
  }

  const enriched = loans.map((loan) => {
    const paidAmount = paidByLoan.get(String(loan._id)) || 0;
    return {
      ...loan,
      paidAmount,
      outstanding: Number((loan.totalRepayment - paidAmount).toFixed(2)),
    };
  });

  return res.json({ loans: enriched });
});
