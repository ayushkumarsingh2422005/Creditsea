import bcrypt from "bcrypt";
import mongoose from "mongoose";
import { env } from "../config/env";
import { User } from "../models/User";

const seedUsers = [
  { name: "Admin User", email: "admin@creditsea.test", password: "Admin@123", role: "ADMIN" },
  { name: "Sales User", email: "sales@creditsea.test", password: "Sales@123", role: "SALES" },
  { name: "Sanction User", email: "sanction@creditsea.test", password: "Sanction@123", role: "SANCTION" },
  {
    name: "Disbursement User",
    email: "disbursement@creditsea.test",
    password: "Disbursement@123",
    role: "DISBURSEMENT",
  },
  {
    name: "Collection User",
    email: "collection@creditsea.test",
    password: "Collection@123",
    role: "COLLECTION",
  },
  { name: "Borrower User", email: "borrower@creditsea.test", password: "Borrower@123", role: "BORROWER" },
] as const;

async function seed() {
  await mongoose.connect(env.mongoUri);
  for (const item of seedUsers) {
    const exists = await User.findOne({ email: item.email });
    const passwordHash = await bcrypt.hash(item.password, 10);
    if (!exists) {
      await User.create({
        name: item.name,
        email: item.email,
        passwordHash,
        role: item.role,
        active: true,
      });
    } else {
      exists.name = item.name;
      exists.passwordHash = passwordHash;
      exists.role = item.role;
      exists.active = true;
      await exists.save();
    }
  }
  console.log("Seed completed. Credentials:");
  seedUsers.forEach((u) => console.log(`${u.role}: ${u.email} / ${u.password}`));
  await mongoose.disconnect();
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
