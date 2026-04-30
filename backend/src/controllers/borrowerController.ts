import { Response } from "express";
import { AuthRequest } from "../types";
import { BorrowerProfile } from "../models/BorrowerProfile";
import { Loan } from "../models/Loan";
import { evaluateBre } from "../utils/bre";
import { calculateLoan } from "../utils/loanMath";
import { Payment } from "../models/Payment";

export async function getProfile(req: AuthRequest, res: Response) {
  const userId = req.user!.userId;
  const profile = await BorrowerProfile.findOne({ user: userId });
  return res.json({ profile });
}

export async function submitProfile(req: AuthRequest, res: Response) {
  const userId = req.user!.userId;
  const { pan, dob, monthlySalary, employmentMode } = req.body;
  if (!pan || !dob || !monthlySalary || !employmentMode) {
    return res.status(400).json({ message: "pan, dob, monthlySalary and employmentMode are required." });
  }

  const bre = evaluateBre({
    pan: String(pan).toUpperCase(),
    dob: String(dob),
    monthlySalary: Number(monthlySalary),
    employmentMode,
  });

  const profile = await BorrowerProfile.findOneAndUpdate(
    { user: userId },
    {
      user: userId,
      pan: String(pan).toUpperCase(),
      dob: new Date(dob),
      monthlySalary: Number(monthlySalary),
      employmentMode,
      brePassed: bre.eligible,
      breReason: bre.reason,
    },
    { upsert: true, new: true }
  );

  return res.json({ profile, bre });
}

export async function uploadSalarySlip(req: AuthRequest, res: Response) {
  const userId = req.user!.userId;
  if (!req.file) {
    return res.status(400).json({ message: "salary slip file is required." });
  }

  const profile = await BorrowerProfile.findOneAndUpdate(
    { user: userId },
    { salarySlipUrl: req.file.path.replace(/\\/g, "/") },
    { new: true }
  );

  if (!profile) {
    return res.status(400).json({ message: "Submit profile before uploading salary slip." });
  }
  return res.json({ message: "Salary slip uploaded.", salarySlipUrl: profile.salarySlipUrl });
}

export async function calculatePreview(req: AuthRequest, res: Response) {
  const principal = Number(req.query.principal);
  const tenureDays = Number(req.query.tenureDays);
  if (principal < 50000 || principal > 500000 || tenureDays < 30 || tenureDays > 365) {
    return res.status(400).json({ message: "Invalid amount or tenure range." });
  }
  return res.json(calculateLoan(principal, tenureDays));
}

export async function applyLoan(req: AuthRequest, res: Response) {
  const userId = req.user!.userId;
  const { principal, tenureDays } = req.body;
  const p = Number(principal);
  const t = Number(tenureDays);
  if (p < 50000 || p > 500000 || t < 30 || t > 365) {
    return res.status(400).json({ message: "Amount must be 50000-500000 and tenure 30-365 days." });
  }

  const profile = await BorrowerProfile.findOne({ user: userId });
  if (!profile) {
    return res.status(400).json({ message: "Complete personal details first." });
  }
  if (!profile.brePassed) {
    return res.status(400).json({ message: profile.breReason || "BRE failed." });
  }
  if (!profile.salarySlipUrl) {
    return res.status(400).json({ message: "Upload salary slip before applying." });
  }

  const existingOpenLoan = await Loan.findOne({
    borrower: userId,
    status: { $in: ["APPLIED", "SANCTIONED", "DISBURSED"] },
  });
  if (existingOpenLoan) {
    return res.status(400).json({ message: "Active loan already exists." });
  }

  const calc = calculateLoan(p, t);
  const loan = await Loan.create({
    borrower: userId,
    principal: p,
    tenureDays: t,
    interestRate: calc.interestRate,
    simpleInterest: calc.simpleInterest,
    totalRepayment: calc.totalRepayment,
    status: "APPLIED",
  });

  return res.status(201).json({ loan });
}

export async function myLoans(req: AuthRequest, res: Response) {
  const userId = req.user!.userId;
  const loans = await Loan.find({ borrower: userId }).sort({ createdAt: -1 });
  const loansWithPaid = await Promise.all(
    loans.map(async (loan) => {
      const payments = await Payment.find({ loan: loan._id });
      const paid = payments.reduce((acc, p) => acc + p.amount, 0);
      return {
        ...loan.toObject(),
        paidAmount: Number(paid.toFixed(2)),
        outstanding: Number((loan.totalRepayment - paid).toFixed(2)),
      };
    })
  );
  return res.json({ loans: loansWithPaid });
}
