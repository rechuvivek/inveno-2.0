import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  getCustomerLedger,
  createDebtPayment,
  type CustomerLedger,
  type CustomerLedgerEntry,
} from "../../services/customerLedgerService";

const CustomerDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [ledger, setLedger] = useState<CustomerLedger | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");


  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState("");
  const [paymentNotes, setPaymentNotes] = useState("");

  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [paymentSuccess, setPaymentSuccess] = useState("");


  const loadLedger = async () => {
    if (!id) {
      setError("Invalid customer ID.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = await getCustomerLedger(id);

      setLedger(data);
    } catch (err) {
      console.error(err);

      setError(
        "Failed to load customer details. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLedger();
  }, [id]);


  const summary = useMemo(() => {
    if (!ledger) {
      return {
        totalDebit: 0,
        totalCredit: 0,
        outstanding: 0,
      };
    }

    const totalDebit = ledger.entries
      .filter((entry) => entry.entry_type === "debit")
      .reduce(
        (sum, entry) => sum + Number(entry.amount),
        0,
      );

    const totalCredit = ledger.entries
      .filter((entry) => entry.entry_type === "credit")
      .reduce(
        (sum, entry) => sum + Number(entry.amount),
        0,
      );

    const outstanding = Math.max(
      totalDebit - totalCredit,
      0,
    );

    return {
      totalDebit,
      totalCredit,
      outstanding,
    };
  }, [ledger]);


  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const formatDate = (value: string) => {
    if (!value) {
      return "—";
    }

    return new Date(value).toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      },
    );
  };


  const openPaymentModal = () => {
    setPaymentAmount("");
    setPaymentDate(
      new Date().toISOString().split("T")[0],
    );
    setPaymentNotes("");

    setPaymentError("");
    setPaymentSuccess("");

    setShowPaymentModal(true);
  };


  const closePaymentModal = () => {
    if (paymentLoading) {
      return;
    }

    setShowPaymentModal(false);
    setPaymentError("");
  };


  const handlePaymentSubmit = async (
    event: React.FormEvent,
  ) => {
    event.preventDefault();

    if (!id) {
      return;
    }

    const amount = Number(paymentAmount);


    if (
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setPaymentError(
        "Please enter a valid payment amount.",
      );
      return;
    }

    if (amount > summary.outstanding) {
      setPaymentError(
        "Payment amount cannot exceed the outstanding debt.",
      );
      return;
    }

    try {
      setPaymentLoading(true);
      setPaymentError("");
      setPaymentSuccess("");

      await createDebtPayment({
        customerId: id,
        amount,
        paymentDate:
          paymentDate || undefined,
        notes:
          paymentNotes.trim() || undefined,
      });

      setPaymentSuccess(
        "Payment recorded successfully.",
      );





      await loadLedger();





      setTimeout(() => {
        setShowPaymentModal(false);
        setPaymentSuccess("");
      }, 700);
    } catch (err: any) {
      console.error(err);

      const message =
        err?.response?.data?.message;

      if (message) {
        setPaymentError(message);
      } else {
        setPaymentError(
          "Failed to record payment. Please try again.",
        );
      }
    } finally {
      setPaymentLoading(false);
    }
  };


  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">
          Loading customer details...
        </p>
      </div>
    );
  }


  if (!ledger) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto max-w-4xl">
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700">
            <p className="text-sm">
              {error || "Customer not found."}
            </p>

            <button
              type="button"
              onClick={() => navigate("/customers")}
              className="mt-4 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              Back to Customers
            </button>
          </div>
        </div>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl">

        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Customer Details
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              View customer balance and transaction history
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigate("/customers")}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Back to Customers
            </button>

            {summary.outstanding > 0 && (
              <button
                type="button"
                onClick={openPaymentModal}
                className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Record Payment
              </button>
            )}
          </div>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">

          {/* Customer */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
            <h2 className="mb-5 font-semibold text-slate-900">
              Customer Information
            </h2>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Name
                </p>

                <p className="mt-1 text-lg font-semibold text-slate-900">
                  {ledger.customer.name}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Phone
                </p>

                <p className="mt-1 font-medium text-slate-700">
                  {ledger.customer.phone ||
                    "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Customer ID
                </p>

                <p className="mt-1 break-all font-mono text-xs text-slate-500">
                  {ledger.customer.id}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Ledger Entries
                </p>

                <p className="mt-1 font-semibold text-slate-700">
                  {ledger.entries.length}
                </p>
              </div>
            </div>
          </div>

          {/* Outstanding */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Outstanding Debt
            </p>

            <p className="mt-3 text-3xl font-bold text-red-600">
              {formatCurrency(summary.outstanding)}
            </p>

            {summary.outstanding > 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                Customer payment is pending
              </p>
            ) : (
              <p className="mt-2 text-xs font-medium text-emerald-600">
                No outstanding debt
              </p>
            )}

            {summary.outstanding > 0 && (
              <button
                type="button"
                onClick={openPaymentModal}
                className="mt-5 w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Record Payment
              </button>
            )}
          </div>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Total Credit Sales
            </p>

            <p className="mt-2 text-2xl font-bold text-red-600">
              {formatCurrency(summary.totalDebit)}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Amount added to debt
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Total Payments
            </p>

            <p className="mt-2 text-2xl font-bold text-emerald-600">
              {formatCurrency(summary.totalCredit)}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Amount paid by customer
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Current Balance
            </p>

            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatCurrency(summary.outstanding)}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Remaining amount
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-6 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>

            <button
              type="button"
              onClick={loadLedger}
              className="font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900">
                Customer Ledger
              </h2>

              <p className="mt-0.5 text-xs text-slate-400">
                Complete debit and payment history
              </p>
            </div>

            <button
              type="button"
              onClick={loadLedger}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Refresh
            </button>
          </div>

          {ledger.entries.length === 0 ? (
            <div className="flex min-h-56 flex-col items-center justify-center px-4 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-xl">
                📒
              </div>

              <h3 className="font-semibold text-slate-800">
                No ledger entries
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                This customer does not have any transactions yet.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop */}

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left">
                  <thead className="border-b border-slate-200 bg-slate-50">
                    <tr>
                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Date
                      </th>

                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Type
                      </th>

                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Description
                      </th>

                      <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Debit
                      </th>

                      <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Credit
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {ledger.entries.map(
                      (entry: CustomerLedgerEntry) => (
                        <tr
                          key={entry.id}
                          className="transition hover:bg-slate-50"
                        >
                          <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                            {formatDate(
                              entry.entry_date,
                            )}
                          </td>

                          <td className="px-5 py-4">
                            {entry.entry_type ===
                            "debit" ? (
                              <span className="inline-flex rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700">
                                Debit
                              </span>
                            ) : (
                              <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                                Credit
                              </span>
                            )}
                          </td>

                          <td className="px-5 py-4">
                            <p className="text-sm text-slate-700">
                              {entry.notes ||
                                (entry.entry_type ===
                                "debit"
                                  ? "Credit sale"
                                  : "Debt payment")}
                            </p>

                            {entry.sale_id && (
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(
                                    `/sales/${entry.sale_id}`,
                                  )
                                }
                                className="mt-1 text-xs font-medium text-slate-500 underline hover:text-slate-900"
                              >
                                View Sale
                              </button>
                            )}
                          </td>

                          <td className="px-5 py-4 text-right text-sm font-semibold text-red-600">
                            {entry.entry_type ===
                            "debit"
                              ? formatCurrency(
                                  Number(
                                    entry.amount,
                                  ),
                                )
                              : "—"}
                          </td>

                          <td className="px-5 py-4 text-right text-sm font-semibold text-emerald-600">
                            {entry.entry_type ===
                            "credit"
                              ? formatCurrency(
                                  Number(
                                    entry.amount,
                                  ),
                                )
                              : "—"}
                          </td>
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>

              {/* Mobile */}

              <div className="divide-y divide-slate-100 md:hidden">
                {ledger.entries.map(
                  (entry: CustomerLedgerEntry) => (
                    <div
                      key={entry.id}
                      className="p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {entry.notes ||
                              (entry.entry_type ===
                              "debit"
                                ? "Credit sale"
                                : "Debt payment")}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {formatDate(
                              entry.entry_date,
                            )}
                          </p>
                        </div>

                        {entry.entry_type ===
                        "debit" ? (
                          <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700">
                            Debit
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                            Credit
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-xs text-slate-400">
                          Amount
                        </span>

                        <span
                          className={`text-sm font-bold ${
                            entry.entry_type ===
                            "debit"
                              ? "text-red-600"
                              : "text-emerald-600"
                          }`}
                        >
                          {entry.entry_type ===
                          "debit"
                            ? "+"
                            : "-"}
                          {formatCurrency(
                            Number(
                              entry.amount,
                            ),
                          )}
                        </span>
                      </div>

                      {entry.sale_id && (
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/sales/${entry.sale_id}`,
                            )
                          }
                          className="mt-3 text-xs font-semibold text-slate-600 underline"
                        >
                          View Sale
                        </button>
                      )}
                    </div>
                  ),
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {showPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Record Debt Payment
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {ledger.customer.name}
                </p>
              </div>

              <button
                type="button"
                onClick={closePaymentModal}
                disabled={paymentLoading}
                className="rounded-lg px-2 py-1 text-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ×
              </button>
            </div>

            {/* Outstanding */}

            <div className="mb-5 rounded-xl bg-red-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-red-500">
                Outstanding Debt
              </p>

              <p className="mt-1 text-2xl font-bold text-red-700">
                {formatCurrency(
                  summary.outstanding,
                )}
              </p>
            </div>

            <form
              onSubmit={handlePaymentSubmit}
              className="space-y-4"
            >
              {/* Amount */}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Payment Amount
                </label>

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={paymentAmount}
                  onChange={(event) =>
                    setPaymentAmount(
                      event.target.value,
                    )
                  }
                  placeholder="Enter amount"
                  disabled={paymentLoading}
                  autoFocus
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
                />

                <button
                  type="button"
                  onClick={() =>
                    setPaymentAmount(
                      summary.outstanding.toFixed(2),
                    )
                  }
                  disabled={paymentLoading}
                  className="mt-2 text-xs font-semibold text-slate-500 underline hover:text-slate-900"
                >
                  Pay full amount
                </button>
              </div>

              {/* Date */}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Payment Date
                </label>

                <input
                  type="date"
                  value={paymentDate}
                  onChange={(event) =>
                    setPaymentDate(
                      event.target.value,
                    )
                  }
                  disabled={paymentLoading}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
                />
              </div>

              {/* Notes */}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Notes
                </label>

                <textarea
                  value={paymentNotes}
                  onChange={(event) =>
                    setPaymentNotes(
                      event.target.value,
                    )
                  }
                  placeholder="Optional payment notes..."
                  rows={3}
                  disabled={paymentLoading}
                  className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
                />
              </div>

              {/* Error */}

              {paymentError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {paymentError}
                </div>
              )}

              {/* Success */}

              {paymentSuccess && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                  {paymentSuccess}
                </div>
              )}

              {/* Buttons */}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closePaymentModal}
                  disabled={paymentLoading}
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    paymentLoading ||
                    summary.outstanding <= 0
                  }
                  className="flex-1 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {paymentLoading
                    ? "Saving..."
                    : "Record Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerDetails;