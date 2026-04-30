import { Schema, model, Types } from "mongoose";

export interface IPayment {
  loan: Types.ObjectId;
  amount: number;
  date: Date;
  utr: string;
  recordedBy: Types.ObjectId;
}

const paymentSchema = new Schema<IPayment>(
  {
    loan: { type: Schema.Types.ObjectId, ref: "Loan", required: true },
    amount: { type: Number, required: true },
    date: { type: Date, required: true },
    utr: { type: String, required: true, unique: true, uppercase: true, trim: true },
    recordedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export const Payment = model<IPayment>("Payment", paymentSchema);
