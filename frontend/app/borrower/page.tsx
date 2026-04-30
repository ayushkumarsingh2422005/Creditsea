"use client";

import { FormEvent, useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import { clearSession, useSession } from "@/lib/session";
import { useRouter } from "next/navigation";

interface Loan {
  _id: string;
  principal: number;
  tenureDays: number;
  simpleInterest: number;
  totalRepayment: number;
  status: string;
  outstanding: number;
}

export default function BorrowerPage() {
  const router = useRouter();
  const session = useSession();
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [preview, setPreview] = useState<{ simpleInterest: number; totalRepayment: number } | null>(null);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [amount, setAmount] = useState(50000);
  const [tenure, setTenure] = useState(30);
  const [refreshing, setRefreshing] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [profileForm, setProfileForm] = useState({
    pan: "",
    dob: "",
    monthlySalary: "",
    employmentMode: "SALARIED",
  });

  useEffect(() => {
    if (session === undefined) return;
    if (session === null) {
      router.replace("/login");
      return;
    }
    if (session.user.role !== "BORROWER") {
      router.replace("/dashboard");
      return;
    }
  }, [router, session]);

  useEffect(() => {
    if (!session?.token) return;
    apiRequest<{ simpleInterest: number; totalRepayment: number }>(
      `/api/borrower/loan-preview?principal=${amount}&tenureDays=${tenure}`,
      {},
      session.token
    )
      .then(setPreview)
      .catch(() => setPreview(null));
  }, [amount, tenure, session?.token]);

  async function refreshLoans() {
    if (!session?.token) return;
    setRefreshing(true);
    try {
      const data = await apiRequest<{ loans: Loan[] }>("/api/borrower/loans", {}, session.token);
      setLoans(data.loans);
    } finally {
      setRefreshing(false);
    }
  }

  async function loadProfile() {
    if (!session?.token) return;
    const data = await apiRequest<{
      profile: {
        pan: string;
        dob: string;
        monthlySalary: number;
        employmentMode: "SALARIED" | "SELF_EMPLOYED" | "UNEMPLOYED";
      } | null;
    }>("/api/borrower/profile", {}, session.token);
    if (data.profile) {
      setProfileForm({
        pan: data.profile.pan ?? "",
        dob: data.profile.dob ? String(data.profile.dob).slice(0, 10) : "",
        monthlySalary: String(data.profile.monthlySalary ?? ""),
        employmentMode: data.profile.employmentMode ?? "SALARIED",
      });
    }
  }

  useEffect(() => {
    if (!session?.token) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshLoans();
    void loadProfile();
  }, [session?.token]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submitProfile(e: FormEvent) {
    e.preventDefault();
    setToast(null);
    setProfileSaving(true);
    try {
      const data = await apiRequest<{ bre: { eligible: boolean; reason: string | null } }>(
        "/api/borrower/profile",
        {
          method: "POST",
          body: JSON.stringify({
            pan: profileForm.pan,
            dob: profileForm.dob,
            monthlySalary: Number(profileForm.monthlySalary),
            employmentMode: profileForm.employmentMode,
          }),
        },
        session?.token
      );
      setToast({
        type: data.bre.eligible ? "success" : "error",
        text: data.bre.eligible ? "BRE passed." : `BRE failed: ${data.bre.reason}`,
      });
    } catch (err) {
      setToast({ type: "error", text: err instanceof Error ? err.message : "Failed" });
    } finally {
      setProfileSaving(false);
    }
  }

  async function submitSalarySlip(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setToast(null);
    setUploading(true);
    const fd = new FormData(e.currentTarget);
    try {
      await apiRequest("/api/borrower/salary-slip", { method: "POST", body: fd }, session?.token);
      setToast({ type: "success", text: "Salary slip uploaded." });
    } catch (err) {
      setToast({ type: "error", text: err instanceof Error ? err.message : "Failed" });
    } finally {
      setUploading(false);
    }
  }

  async function applyLoan() {
    setToast(null);
    setApplying(true);
    try {
      await apiRequest(
        "/api/borrower/apply",
        { method: "POST", body: JSON.stringify({ principal: amount, tenureDays: tenure }) },
        session?.token
      );
      setToast({ type: "success", text: "Loan application submitted." });
      await refreshLoans();
    } catch (err) {
      setToast({ type: "error", text: err instanceof Error ? err.message : "Failed" });
    } finally {
      setApplying(false);
    }
  }

  if (session === undefined || !session?.token) return <div className="p-6">Loading...</div>;

  return (
    <main className="app-shell">
      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Borrower Portal</h1>
          <p className="muted mt-1">Complete all steps to create your loan application.</p>
        </div>
        <div className="space-x-2">
          <button className="btn-secondary" disabled={refreshing} onClick={() => refreshLoans()}>
            {refreshing ? "Refreshing..." : "Refresh Loans"}
          </button>
          <button
            className="btn-secondary"
            onClick={() => {
              clearSession();
              router.push("/login");
            }}
          >
            Logout
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={submitProfile} className="card space-y-2">
          <h2 className="card-title">Step 2: Personal Details + BRE</h2>
          <input
            name="pan"
            placeholder="PAN"
            className="input"
            value={profileForm.pan}
            onChange={(e) => setProfileForm((prev) => ({ ...prev, pan: e.target.value.toUpperCase() }))}
            required
          />
          <input
            name="dob"
            type="date"
            className="input"
            value={profileForm.dob}
            onChange={(e) => setProfileForm((prev) => ({ ...prev, dob: e.target.value }))}
            required
          />
          <input
            name="monthlySalary"
            type="number"
            placeholder="Monthly Salary"
            className="input"
            value={profileForm.monthlySalary}
            onChange={(e) => setProfileForm((prev) => ({ ...prev, monthlySalary: e.target.value }))}
            required
          />
          <select
            name="employmentMode"
            className="input"
            value={profileForm.employmentMode}
            onChange={(e) =>
              setProfileForm((prev) => ({
                ...prev,
                employmentMode: e.target.value as "SALARIED" | "SELF_EMPLOYED" | "UNEMPLOYED",
              }))
            }
          >
            <option value="SALARIED">Salaried</option>
            <option value="SELF_EMPLOYED">Self Employed</option>
            <option value="UNEMPLOYED">Unemployed</option>
          </select>
          <p className="muted">PAN format: `ABCDE1234F`.</p>
          <button className="btn-primary disabled:opacity-60" disabled={profileSaving}>
            {profileSaving ? "Checking..." : "Save & Check BRE"}
          </button>
        </form>

        <form onSubmit={submitSalarySlip} className="card space-y-2">
          <h2 className="card-title">Step 3: Upload Salary Slip</h2>
          <input name="file" type="file" accept=".pdf,.png,.jpg,.jpeg" className="input" required />
          <p className="muted">Accepted: PDF/JPG/PNG up to 5MB.</p>
          <button className="btn-primary disabled:opacity-60" disabled={uploading}>
            {uploading ? "Uploading..." : "Upload"}
          </button>
        </form>
      </div>

      <div className="card mt-4">
        <h2 className="card-title">Step 4: Loan Configuration & Apply</h2>
        <label className="block mt-2">Amount: {amount}</label>
        <input
          type="range"
          min={50000}
          max={500000}
          step={1000}
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          className="w-full"
        />
        <label className="block mt-2">Tenure Days: {tenure}</label>
        <input
          type="range"
          min={30}
          max={365}
          value={tenure}
          onChange={(e) => setTenure(Number(e.target.value))}
          className="w-full"
        />
        <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm">
          <p>
            SI: <b>{preview?.simpleInterest ?? "-"}</b>
          </p>
          <p>
            Total Repayment: <b>{preview?.totalRepayment ?? "-"}</b>
          </p>
        </div>
        <button className="btn-success mt-3 disabled:opacity-60" disabled={applying} onClick={applyLoan}>
          {applying ? "Submitting..." : "Apply Loan"}
        </button>
      </div>

      {toast && (
        <p
          className={`mt-3 rounded-lg px-3 py-2 text-sm ${
            toast.type === "success" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
          }`}
        >
          {toast.text}
        </p>
      )}

      <div className="card mt-6">
        <h2 className="card-title">My Loans</h2>
        <div className="mt-2 space-y-2">
          {loans.map((loan) => (
            <div key={loan._id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
              <p>
                Status:{" "}
                <span className="badge bg-blue-100 text-blue-700">{loan.status}</span>
              </p>
              <p className="mt-1">
                Principal: {loan.principal}, Tenure: {loan.tenureDays} days, SI: {loan.simpleInterest}, Total:{" "}
                {loan.totalRepayment}
              </p>
              <p className="mt-1">Outstanding: {loan.outstanding}</p>
            </div>
          ))}
          {loans.length === 0 && <p className="text-sm text-gray-600">No loans yet.</p>}
        </div>
      </div>
    </main>
  );
}
