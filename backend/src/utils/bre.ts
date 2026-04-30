const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

interface BreInput {
  dob: string;
  monthlySalary: number;
  pan: string;
  employmentMode: "SALARIED" | "SELF_EMPLOYED" | "UNEMPLOYED";
}

export function evaluateBre(input: BreInput) {
  const now = new Date();
  const dob = new Date(input.dob);
  const age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  const correctedAge = m < 0 || (m === 0 && now.getDate() < dob.getDate()) ? age - 1 : age;

  if (correctedAge < 23 || correctedAge > 50) {
    return { eligible: false, reason: "Age must be between 23 and 50." };
  }
  if (input.monthlySalary < 25000) {
    return { eligible: false, reason: "Monthly salary must be at least 25000." };
  }
  if (!panRegex.test(input.pan.toUpperCase())) {
    return { eligible: false, reason: "PAN format is invalid." };
  }
  if (input.employmentMode === "UNEMPLOYED") {
    return { eligible: false, reason: "Unemployed applicants are not eligible." };
  }
  return { eligible: true, reason: null };
}
