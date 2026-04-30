import { Request, Response } from "express";
import { AuthRequest } from "../types";
import { Loan } from "../models/Loan";
import { BorrowerProfile } from "../models/BorrowerProfile";
import { Payment } from "../models/Payment";
import { User } from "../models/User";

export async function salesPipeline(_req: Request, res: Response) {
  const borrowers = await User.find({ role: "BORROWER" }).select("name email");
  const profileMap = new Map((await BorrowerProfile.find().select("user")).map((p) => [String(p.user), true]));
  const appliedMap = new Map(
    (await Loan.find({ status: { $in: ["APPLIED", "SANCTIONED", "DISBURSED", "CLOSED"] } }).select("borrower")).map(
      (l) => [String(l.borrower), true]
    )
  );

  const pipeline = borrowers.map((b) => {
    const userId = String(b._id);
    const profileCreated = profileMap.has(userId);
    const hasApplied = appliedMap.has(userId);
    return {
      _id: b._id,
      fullName: b.name,
      email: b.email,
      profileCreated,
      hasApplied,
      leadStatus: hasApplied ? "APPLIED" : profileCreated ? "PROFILE_COMPLETED" : "REGISTERED",
    };
  });
  return res.json({ pipeline });
}

export async function listAppliedLoans(_req: Request, res: Response) {
  const loans = await Loan.find({ status: "APPLIED" }).populate("borrower", "name email");
  return res.json({ loans });
}

export async function sanctionDecision(req: AuthRequest, res: Response) {
  const { loanId } = req.params;
  const { action, reason } = req.body as { action: "APPROVE" | "REJECT"; reason?: string };
  const loan = await Loan.findById(loanId);
  if (!loan || loan.status !== "APPLIED") {
    return res.status(400).json({ message: "Loan not found or not in APPLIED state." });
  }

  if (action === "REJECT") {
    loan.status = "REJECTED";
    loan.rejectionReason = reason || "Rejected by sanction team.";
  } else {
    loan.status = "SANCTIONED";
    loan.sanctionedBy = req.user!.userId as never;
  }
  await loan.save();
  return res.json({ loan });
}

export async function listSanctionedLoans(_req: Request, res: Response) {
  const loans = await Loan.find({ status: "SANCTIONED" }).populate("borrower", "name email");
  return res.json({ loans });
}

export async function disburseLoan(req: AuthRequest, res: Response) {
  const { loanId } = req.params;
  const loan = await Loan.findById(loanId);
  if (!loan || loan.status !== "SANCTIONED") {
    return res.status(400).json({ message: "Loan not found or not in SANCTIONED state." });
  }

  loan.status = "DISBURSED";
  loan.disbursedBy = req.user!.userId as never;
  await loan.save();
  return res.json({ loan });
}

export async function listDisbursedLoans(_req: Request, res: Response) {
  const loans = await Loan.find({ status: "DISBURSED" }).populate("borrower", "name email").lean();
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
}

export async function recordPayment(req: AuthRequest, res: Response) {
  const { loanId } = req.params;
  const { amount, date, utr } = req.body;
  const a = Number(amount);
  if (a <= 0 || !date || !utr) {
    return res.status(400).json({ message: "amount, date and utr are required." });
  }

  const loan = await Loan.findById(loanId);
  if (!loan || loan.status !== "DISBURSED") {
    return res.status(400).json({ message: "Loan not found or not in DISBURSED state." });
  }

  const existingUtr = await Payment.findOne({ utr: String(utr).toUpperCase() });
  if (existingUtr) {
    return res.status(400).json({ message: "UTR already exists." });
  }

  const paidSoFar = (await Payment.find({ loan: loan._id })).reduce((acc, p) => acc + p.amount, 0);
  const outstanding = loan.totalRepayment - paidSoFar;
  if (a > outstanding) {
    return res.status(400).json({ message: "Payment exceeds outstanding amount." });
  }

  const payment = await Payment.create({
    loan: loan._id,
    amount: a,
    date: new Date(date),
    utr: String(utr).toUpperCase(),
    recordedBy: req.user!.userId,
  });

  const newPaid = paidSoFar + a;
  loan.paidAmount = Number(newPaid.toFixed(2));
  if (newPaid >= loan.totalRepayment) {
    loan.status = "CLOSED";
    loan.closedAt = new Date();
  }
  await loan.save();

  return res.status(201).json({
    payment,
    loanStatus: loan.status,
    paidAmount: loan.paidAmount,
    outstanding: Number((loan.totalRepayment - newPaid).toFixed(2)),
  });
}
