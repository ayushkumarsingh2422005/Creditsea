"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { clearSession, useSession } from "@/lib/session";

type Role = "ADMIN" | "SALES" | "SANCTION" | "DISBURSEMENT" | "COLLECTION" | "BORROWER";

interface Loan {
  _id: string;
  status: string;
  principal: number;
  totalRepayment: number;
  paidAmount?: number;
  outstanding?: number;
  borrower?: { name: string; email: string };
}

function getOutstanding(loan: Loan) {
  if (typeof loan.outstanding === "number") {
    return loan.outstanding;
  }
  const paid = loan.paidAmount ?? 0;
  return Number((loan.totalRepayment - paid).toFixed(2));
}

interface SalesLead {
  _id: string;
  fullName: string;
  email: string;
  profileCreated: boolean;
  hasApplied: boolean;
  leadStatus: "REGISTERED" | "PROFILE_COMPLETED" | "APPLIED";
}

export default function DashboardPage() {
  const router = useRouter();
  const session = useSession();
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [items, setItems] = useState<Loan[]>([]);
  const [salesLeads, setSalesLeads] = useState<SalesLead[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoanId, setActionLoanId] = useState<string | null>(null);
  const token = session?.token ?? null;
  const role = (session?.user.role as Role | undefined) ?? null;

  useEffect(() => {
    if (session === undefined) return;
    if (session === null) {
      router.replace("/login");
      return;
    }
    if (session.user.role === "BORROWER") {
      router.replace("/borrower");
      return;
    }
  }, [router, session]);

  async function loadData() {
    if (!token || !role) return;
    setRefreshing(true);
    try {
      if (role === "SALES") {
        const data = await apiRequest<{ pipeline: SalesLead[] }>("/api/ops/sales/pipeline", {}, token);
        setSalesLeads(data.pipeline);
        setItems([]);
      } else if (role === "SANCTION") {
        const data = await apiRequest<{ loans: Loan[] }>("/api/ops/sanction/applied", {}, token);
        setItems(data.loans);
        setSalesLeads([]);
      } else if (role === "DISBURSEMENT") {
        const data = await apiRequest<{ loans: Loan[] }>("/api/ops/disbursement/sanctioned", {}, token);
        setItems(data.loans);
        setSalesLeads([]);
      } else if (role === "COLLECTION") {
        const data = await apiRequest<{ loans: Loan[] }>("/api/ops/collection/disbursed", {}, token);
        setItems(data.loans);
        setSalesLeads([]);
      } else {
        const data = await apiRequest<{ loans: Loan[] }>("/api/common/admin/loans", {}, token);
        setItems(data.loans);
        setSalesLeads([]);
      }
    } catch (err) {
      setToast({ type: "error", text: err instanceof Error ? err.message : "Failed to load data" });
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    if (token && role) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void loadData();
    }
  }, [token, role]); // eslint-disable-line react-hooks/exhaustive-deps

  async function sanction(loanId: string, action: "APPROVE" | "REJECT") {
    setActionLoanId(loanId);
    setToast(null);
    try {
      await apiRequest(
        `/api/ops/sanction/${loanId}/decision`,
        { method: "POST", body: JSON.stringify({ action, reason: action === "REJECT" ? "Rejected by operator" : undefined }) },
        token ?? undefined
      );
      await loadData();
      setToast({ type: "success", text: action === "APPROVE" ? "Loan approved." : "Loan rejected." });
    } catch (err) {
      setToast({ type: "error", text: err instanceof Error ? err.message : "Failed" });
    } finally {
      setActionLoanId(null);
    }
  }

  async function disburse(loanId: string) {
    setActionLoanId(loanId);
    setToast(null);
    try {
      await apiRequest(`/api/ops/disbursement/${loanId}/disburse`, { method: "POST" }, token ?? undefined);
      await loadData();
      setToast({ type: "success", text: "Loan marked as disbursed." });
    } catch (err) {
      setToast({ type: "error", text: err instanceof Error ? err.message : "Failed" });
    } finally {
      setActionLoanId(null);
    }
  }

  async function collectPayment(loanId: string) {
    const amount = prompt("Enter payment amount");
    const utr = prompt("Enter UTR number");
    if (!amount || !utr) return;
    const parsedAmount = Number(amount);
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setToast({ type: "error", text: "Enter a valid positive payment amount." });
      return;
    }
    if (utr.trim().length < 6) {
      setToast({ type: "error", text: "UTR should be at least 6 characters." });
      return;
    }
    setActionLoanId(loanId);
    setToast(null);
    try {
      await apiRequest(
        `/api/ops/collection/${loanId}/payments`,
        { method: "POST", body: JSON.stringify({ amount: parsedAmount, utr: utr.trim(), date: new Date().toISOString() }) },
        token ?? undefined
      );
      await loadData();
      setToast({ type: "success", text: "Payment recorded successfully." });
    } catch (err) {
      setToast({ type: "error", text: err instanceof Error ? err.message : "Failed" });
    } finally {
      setActionLoanId(null);
    }
  }

  if (session === undefined || !token || !role) return <div className="p-6">Loading...</div>;

  return (
    <main className="app-shell">
      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Operations Dashboard</h1>
          <p className="muted mt-1">
            Signed in as <span className="badge bg-indigo-100 text-indigo-700">{role}</span>
          </p>
        </div>
        <div className="space-x-2">
          <button className="btn-secondary disabled:opacity-60" disabled={refreshing} onClick={() => loadData()}>
            {refreshing ? "Refreshing..." : "Refresh"}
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

      {toast && (
        <p
          className={`mb-3 rounded-lg px-3 py-2 text-sm ${
            toast.type === "success" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
          }`}
        >
          {toast.text}
        </p>
      )}

      {role === "SALES" && (
        <div className="space-y-2">
          {salesLeads.map((lead) => (
            <div key={lead._id} className="card">
              <p className="font-semibold">
                {lead.fullName} - {lead.email}
              </p>
              <p className="mt-1 text-sm">
                Lead Status: <span className="badge bg-amber-100 text-amber-700">{lead.leadStatus}</span>
              </p>
            </div>
          ))}
          {salesLeads.length === 0 && <p className="text-sm text-gray-600">No sales leads available.</p>}
        </div>
      )}

      {role !== "SALES" && (
        <div className="space-y-2">
        {items.map((loan) => (
          <div key={loan._id} className="card">
            <p className="font-semibold">
              {loan.borrower?.name || "Borrower"} - {loan.borrower?.email}
            </p>
            <p className="mt-1 text-sm">
              Status: <span className="badge bg-blue-100 text-blue-700">{loan.status}</span>
            </p>
            <p className="mt-1 text-sm">
              Principal: {loan.principal} | Total: {loan.totalRepayment}
            </p>
            {(role === "COLLECTION" || role === "ADMIN") && (
              <p className="mt-1 text-sm">
                Paid: {loan.paidAmount ?? 0} | Outstanding: {getOutstanding(loan)}
              </p>
            )}
            <div className="mt-2 flex gap-2">
              {(role === "SANCTION" || role === "ADMIN") && loan.status === "APPLIED" && (
                <>
                  <button
                    className="btn-success disabled:opacity-60"
                    disabled={actionLoanId === loan._id}
                    onClick={() => sanction(loan._id, "APPROVE")}
                  >
                    {actionLoanId === loan._id ? "Working..." : "Approve"}
                  </button>
                  <button
                    className="btn-danger disabled:opacity-60"
                    disabled={actionLoanId === loan._id}
                    onClick={() => sanction(loan._id, "REJECT")}
                  >
                    {actionLoanId === loan._id ? "Working..." : "Reject"}
                  </button>
                </>
              )}
              {(role === "DISBURSEMENT" || role === "ADMIN") && loan.status === "SANCTIONED" && (
                <button
                  className="btn-primary disabled:opacity-60"
                  disabled={actionLoanId === loan._id}
                  onClick={() => disburse(loan._id)}
                >
                  {actionLoanId === loan._id ? "Working..." : "Mark Disbursed"}
                </button>
              )}
              {(role === "COLLECTION" || role === "ADMIN") && loan.status === "DISBURSED" && (
                <button
                  className="btn-primary disabled:opacity-60"
                  disabled={actionLoanId === loan._id}
                  onClick={() => collectPayment(loan._id)}
                >
                  {actionLoanId === loan._id ? "Working..." : "Record Payment"}
                </button>
              )}
            </div>
          </div>
        ))}
        {items.length === 0 && <p className="text-sm text-gray-600">No records available.</p>}
      </div>
      )}
    </main>
  );
}
