import { Schema, model, Types } from "mongoose";

export interface IBorrowerProfile {
  user: Types.ObjectId;
  pan: string;
  dob: Date;
  monthlySalary: number;
  employmentMode: "SALARIED" | "SELF_EMPLOYED" | "UNEMPLOYED";
  brePassed: boolean;
  breReason: string | null;
  salarySlipUrl?: string;
}

const borrowerProfileSchema = new Schema<IBorrowerProfile>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    pan: { type: String, required: true, uppercase: true, trim: true },
    dob: { type: Date, required: true },
    monthlySalary: { type: Number, required: true },
    employmentMode: {
      type: String,
      enum: ["SALARIED", "SELF_EMPLOYED", "UNEMPLOYED"],
      required: true,
    },
    brePassed: { type: Boolean, default: false },
    breReason: { type: String, default: null },
    salarySlipUrl: { type: String },
  },
  { timestamps: true }
);

export const BorrowerProfile = model<IBorrowerProfile>("BorrowerProfile", borrowerProfileSchema);
