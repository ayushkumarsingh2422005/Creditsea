import { Schema, model, Types } from "mongoose";

export type LoanStatus = "APPLIED" | "SANCTIONED" | "REJECTED" | "DISBURSED" | "CLOSED";

export interface ILoan {
  borrower: Types.ObjectId;
  principal: number;
  tenureDays: number;
  interestRate: number;
  simpleInterest: number;
  totalRepayment: number;
  paidAmount: number;
  status: LoanStatus;
  rejectionReason?: string | null;
  sanctionedBy?: Types.ObjectId;
  disbursedBy?: Types.ObjectId;
  closedAt?: Date;
}

const loanSchema = new Schema<ILoan>(
  {
    borrower: { type: Schema.Types.ObjectId, ref: "User", required: true },
    principal: { type: Number, required: true },
    tenureDays: { type: Number, required: true },
    interestRate: { type: Number, required: true, default: 12 },
    simpleInterest: { type: Number, required: true },
    totalRepayment: { type: Number, required: true },
    paidAmount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["APPLIED", "SANCTIONED", "REJECTED", "DISBURSED", "CLOSED"],
      default: "APPLIED",
    },
    rejectionReason: { type: String, default: null },
    sanctionedBy: { type: Schema.Types.ObjectId, ref: "User" },
    disbursedBy: { type: Schema.Types.ObjectId, ref: "User" },
    closedAt: { type: Date },
  },
  { timestamps: true }
);

export const Loan = model<ILoan>("Loan", loanSchema);
