import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { getSaleById } from "../../services/salesService";
import type { Sale } from "../../services/salesService";

import { createPayment } from "../../services/paymentService";

const PaymentPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [sale, setSale] = useState<Sale | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<
    "cash" | "online" | "debt"
  >("cash");

  const [amount, setAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState("");

  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  // -----------------------------
  // Load sale
  // -----------------------------

  useEffect(() => {
    const loadSale = async () => {
      if (!id) {
        setError("Invalid sale ID.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const data = await getSaleById(id);

        setSale(data);

        /*
         * Default payment amount:
         * remaining amount
         */
        if (data.remainingAmount > 0) {
          setAmount(String(data.remainingAmount));
        }
      } catch (error) {
        console.error(error);

        setError("Failed to load sale.");
      } finally {
        setLoading(false);
      }
    };

    loadSale();
  }, [id]);

  // -----------------------------
  // Currency
  // -----------------------------

  const formatCurrency = (value: number) => {
    return `₹${value.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  // -----------------------------
  // Submit payment
  // -----------------------------

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!sale || !id) {
      return;
    }

    setError("");

    const paymentAmount = Number(amount);

    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      setError("Payment amount must be greater than 0.");
      return;
    }

    if (paymentAmount > sale.remainingAmount) {
      setError("Payment amount cannot exceed the remaining amount.");
      return;
    }

    try {
      setSaving(true);

      await createPayment({
        saleId: id,
        paymentMethod,
        amount: paymentAmount,
        paymentDate: paymentDate || undefined,
        notes: notes.trim() || undefined,
      });

      /*
       * Payment successful.
       * Go back to sale details.
       */
      navigate(`/sales/${id}`);
    } catch (error: any) {
      console.error("Error creating payment:", error);

      setError(error?.response?.data?.message || "Failed to record payment.");
    } finally {
      setSaving(false);
    }
  };

  // -----------------------------
  // Loading
  // -----------------------------

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">Loading sale...</p>
      </div>
    );
  }

  // -----------------------------
  // Error / no sale
  // -----------------------------

  if (!sale) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto max-w-3xl rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">
          {error || "Sale not found."}
        </div>
      </div>
    );
  }

  // -----------------------------
  // Page
  // -----------------------------

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl">
        {/* Header */}

        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Record Payment
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Payment for{" "}
              <span className="font-medium text-slate-700">
                {sale.customer.name}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/sales/${id}`)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to Sale
          </button>
        </div>

        {/* Error */}

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Sale Summary */}

          <div className="space-y-6 lg:col-span-1">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 font-semibold text-slate-900">
                Sale Summary
              </h2>

              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">Customer</span>

                  <span className="font-medium text-slate-900">
                    {sale.customer.name}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">Sale Total</span>

                  <span className="font-semibold text-slate-900">
                    {formatCurrency(sale.saleTotal)}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-sm text-slate-500">Already Paid</span>

                  <span className="font-semibold text-emerald-600">
                    {formatCurrency(sale.paidAmount)}
                  </span>
                </div>

                <div className="border-t border-slate-200 pt-4">
                  <div className="flex items-end justify-between">
                    <span className="text-sm font-medium text-slate-500">
                      Remaining
                    </span>

                    <span className="text-2xl font-bold text-slate-900">
                      {formatCurrency(sale.remainingAmount)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Items */}

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 font-semibold text-slate-900">Items</h2>

              <div className="space-y-3">
                {sale.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between gap-4 text-sm"
                  >
                    <div>
                      <p className="font-medium text-slate-800">
                        {item.flower.name}
                      </p>

                      <p className="text-xs text-slate-400">
                        {item.quantity} {item.flower.unit} ×{" "}
                        {formatCurrency(item.unitPrice)}
                      </p>
                    </div>

                    <span className="font-medium text-slate-800">
                      {formatCurrency(
                        item.itemTotal ?? item.quantity * item.unitPrice,
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Payment */}

          <div className="lg:col-span-2">
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="border-b border-slate-200 p-5">
                <h2 className="font-semibold text-slate-900">
                  Payment Details
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                  Record the amount received from the customer
                </p>
              </div>

              <div className="space-y-6 p-5">
                {/* Payment Method */}

                <div>
                  <label className="mb-3 block text-sm font-semibold text-slate-800">
                    Payment Method
                  </label>

                  <div className="grid grid-cols-3 gap-3">
                    {(["cash", "online", "debt"] as const).map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`rounded-xl border px-4 py-3 text-sm font-semibold capitalize transition ${
                          paymentMethod === method
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {method}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Amount */}

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                    Amount
                  </label>

                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                      ₹
                    </span>

                    <input
                      type="number"
                      min="0"
                      max={sale.remainingAmount}
                      step="0.01"
                      value={amount}
                      onChange={(event) => setAmount(event.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-8 pr-4 text-lg font-semibold outline-none focus:border-slate-400 focus:bg-white"
                    />
                  </div>

                  <p className="mt-1.5 text-xs text-slate-400">
                    Maximum: {formatCurrency(sale.remainingAmount)}
                  </p>
                </div>

                {/* Date */}

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                    Payment Date
                  </label>

                  <input
                    type="date"
                    value={paymentDate}
                    onChange={(event) => setPaymentDate(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-slate-400 focus:bg-white"
                  />
                </div>

                {/* Notes */}

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                    Notes
                  </label>

                  <textarea
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    rows={3}
                    placeholder="Optional payment notes..."
                    className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-slate-400 focus:bg-white"
                  />
                </div>

                {/* Debt warning */}

                {paymentMethod === "debt" && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    This payment will be recorded as customer debt and added to
                    the customer ledger.
                  </div>
                )}

                {/* Submit */}

                <button
                  type="submit"
                  disabled={saving || sale.remainingAmount <= 0}
                  className="w-full rounded-xl bg-slate-900 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Recording Payment..." : "Record Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;
