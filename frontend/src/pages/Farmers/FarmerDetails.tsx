import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  getFarmerLedger,
  createFarmerPayment,
  type FarmerLedger,
  type FarmerLedgerPayment,
} from "../../services/farmerLedgerService";

const FarmerDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [ledger, setLedger] = useState<FarmerLedger | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  /* =====================================================
     PAYMENT MODAL
  ===================================================== */

  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] =
    useState<"cash" | "online">("cash");
  const [paymentDate, setPaymentDate] = useState("");
  const [paymentNotes, setPaymentNotes] = useState("");

  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [paymentSuccess, setPaymentSuccess] = useState("");

  /* =====================================================
     LOAD LEDGER
  ===================================================== */

  const loadLedger = async () => {
    if (!id) {
      setError("Invalid farmer ID.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = await getFarmerLedger(id);

      setLedger(data);
    } catch (error) {
      console.error("Failed to load farmer ledger:", error);

      setLedger(null);

      setError(
        "Failed to load farmer details. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLedger();
  }, [id]);

  /* =====================================================
     FORMATTERS
  ===================================================== */

  const formatCurrency = (amount: number) => {
    return `₹${Number(amount || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const formatDate = (value: string) => {
    if (!value) {
      return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "—";
    }

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getTodayDate = () => {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  /* =====================================================
     PAYMENT MODAL
  ===================================================== */

  const openPaymentModal = () => {
    if (!ledger) {
      return;
    }

    setPaymentAmount("");
    setPaymentMethod("cash");
    setPaymentDate(getTodayDate());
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

    setPaymentAmount("");
    setPaymentMethod("cash");
    setPaymentDate("");
    setPaymentNotes("");

    setPaymentError("");
    setPaymentSuccess("");
  };

  /* =====================================================
     RECORD PAYMENT
  ===================================================== */

  const handlePaymentSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!id || !ledger) {
      return;
    }

    const amount = Number(paymentAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setPaymentError("Please enter a valid payment amount.");
      return;
    }

    const outstanding = Number(
      ledger.summary.outstanding,
    );

    if (outstanding <= 0) {
      setPaymentError(
        "There is no outstanding amount for this farmer.",
      );
      return;
    }

    if (amount > outstanding) {
      setPaymentError(
        "Payment amount cannot exceed the outstanding balance.",
      );
      return;
    }

    try {
      setPaymentLoading(true);
      setPaymentError("");
      setPaymentSuccess("");

      await createFarmerPayment({
        farmerId: id,
        amount,
        paymentMethod,
        paymentDate: paymentDate || undefined,
        notes: paymentNotes.trim() || undefined,
      });

      setPaymentSuccess(
        "Payment recorded successfully.",
      );

      await loadLedger();

      setTimeout(() => {
        setShowPaymentModal(false);
        setPaymentSuccess("");
      }, 700);
    } catch (error: any) {
      console.error(
        "Failed to record farmer payment:",
        error,
      );

      const message =
        error?.response?.data?.message ||
        error?.response?.data?.error;

      setPaymentError(
        message ||
          "Failed to record payment. Please try again.",
      );
    } finally {
      setPaymentLoading(false);
    }
  };

  /* =====================================================
     LOADING
  ===================================================== */

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto flex min-h-[60vh] max-w-7xl items-center justify-center">
          <div className="text-center">
            <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-slate-800" />

            <p className="text-sm text-slate-500">
              Loading farmer details...
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* =====================================================
     ERROR / NOT FOUND
  ===================================================== */

  if (!ledger) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto max-w-4xl">
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
            <h2 className="font-semibold text-red-800">
              Unable to load farmer
            </h2>

            <p className="mt-2 text-sm text-red-700">
              {error || "Farmer not found."}
            </p>

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={loadLedger}
                className="rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-800"
              >
                Retry
              </button>

              <button
                type="button"
                onClick={() => navigate("/farmers")}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Back to Farmers
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* =====================================================
     CURRENT SUMMARY
  ===================================================== */

  const summary = ledger.summary;

  const outstanding = Number(summary.outstanding) || 0;
  const grossSales = Number(summary.grossSales) || 0;
  const commission = Number(summary.commission) || 0;
  const farmerPayable = Number(summary.farmerPayable) || 0;
  const totalPaid = Number(summary.totalPaid) || 0;

  /* =====================================================
     PAGE
  ===================================================== */

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">

        {/* =================================================
            HEADER
        ================================================= */}

        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate("/farmers")}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
              >
                ←
              </button>

              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  {ledger.farmer.name}
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                  Farmer ledger and payment history
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={loadLedger}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Refresh
            </button>

            {outstanding > 0 && (
              <button
                type="button"
                onClick={openPaymentModal}
                className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                + Record Payment
              </button>
            )}
          </div>
        </div>

        {/* =================================================
            ERROR
        ================================================= */}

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

        {/* =================================================
            FARMER INFORMATION
        ================================================= */}

        <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-slate-900">
                  Farmer Information
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                  Supplier details
                </p>
              </div>

              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-lg font-bold text-slate-600">
                {ledger.farmer.name
                  .charAt(0)
                  .toUpperCase()}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Name
                </p>

                <p className="mt-1 text-base font-semibold text-slate-900">
                  {ledger.farmer.name}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Phone
                </p>

                <p className="mt-1 text-sm font-medium text-slate-700">
                  {ledger.farmer.phone || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Address
                </p>

                <p className="mt-1 text-sm font-medium text-slate-700">
                  {ledger.farmer.address || "Not provided"}
                </p>
              </div>

            </div>
          </div>

          {/* OUTSTANDING */}

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Outstanding
            </p>

            <p
              className={`mt-3 text-3xl font-bold ${
                outstanding > 0
                  ? "text-red-600"
                  : "text-emerald-600"
              }`}
            >
              {formatCurrency(outstanding)}
            </p>

            {outstanding > 0 ? (
              <>
                <p className="mt-2 text-xs text-slate-500">
                  Amount currently payable to farmer
                </p>

                <button
                  type="button"
                  onClick={openPaymentModal}
                  className="mt-5 w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  Record Payment
                </button>
              </>
            ) : (
              <div className="mt-4 rounded-lg bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-700">
                ✓ Farmer account is settled
              </div>
            )}
          </div>
        </div>

        {/* =================================================
            SUMMARY CARDS
        ================================================= */}

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

          {/* GROSS SALES */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Gross Sales
            </p>

            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatCurrency(grossSales)}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Selling value of allocated flowers
            </p>
          </div>

          {/* COMMISSION */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Commission
            </p>

            <p className="mt-2 text-2xl font-bold text-amber-600">
              {formatCurrency(commission)}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              10% shop commission
            </p>
          </div>

          {/* FARMER PAYABLE */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Farmer Payable
            </p>

            <p className="mt-2 text-2xl font-bold text-blue-600">
              {formatCurrency(farmerPayable)}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Gross sales after commission
            </p>
          </div>

          {/* TOTAL PAID */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Total Paid
            </p>

            <p className="mt-2 text-2xl font-bold text-emerald-600">
              {formatCurrency(totalPaid)}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Payments made to farmer
            </p>
          </div>
        </div>

        {/* =================================================
            FARMER SALES / BILLS
        ================================================= */}

        <div className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">
                Farmer Bills
              </h2>

              <p className="mt-0.5 text-xs text-slate-400">
                Sales generated from this farmer's flower allocations
              </p>
            </div>

            <div className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
              {ledger.sales.length}{" "}
              {ledger.sales.length === 1
                ? "sale"
                : "sales"}
            </div>
          </div>

          {ledger.sales.length === 0 ? (
            <div className="flex min-h-56 flex-col items-center justify-center px-4 text-center">

              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-xl">
                🧾
              </div>

              <h3 className="font-semibold text-slate-800">
                No bills yet
              </h3>

              <p className="mt-1 max-w-md text-sm text-slate-500">
                No sold flower allocations are linked to this farmer yet.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full text-left">

                <thead className="border-b border-slate-200 bg-slate-50">

                  <tr>
                    <th className="whitespace-nowrap px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Date
                    </th>

                    <th className="whitespace-nowrap px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Flower
                    </th>

                    <th className="whitespace-nowrap px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Quantity
                    </th>

                    <th className="whitespace-nowrap px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Selling Price
                    </th>

                    <th className="whitespace-nowrap px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Gross Value
                    </th>

                    <th className="whitespace-nowrap px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Commission
                    </th>

                    <th className="whitespace-nowrap px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Farmer Payable
                    </th>

                    <th className="whitespace-nowrap px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Action
                    </th>
                  </tr>

                </thead>

                <tbody className="divide-y divide-slate-100">

                  {ledger.sales.map((sale) => (
                    <tr
                      key={`${sale.saleId}-${sale.saleItemId}`}
                      className="transition hover:bg-slate-50"
                    >

                      {/* DATE */}

                      <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                        {formatDate(sale.saleDate)}
                      </td>

                      {/* FLOWER */}

                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-slate-900">
                          {sale.flower.name}
                        </p>

                        <p className="mt-0.5 text-xs text-slate-400">
                          {sale.flower.unit}
                        </p>
                      </td>

                      {/* QUANTITY */}

                      <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-medium text-slate-700">
                        {Number(sale.quantity).toLocaleString(
                          "en-IN",
                          {
                            maximumFractionDigits: 3,
                          },
                        )}{" "}
                        {sale.flower.unit}
                      </td>

                      {/* SELLING PRICE */}

                      <td className="whitespace-nowrap px-5 py-4 text-right text-sm text-slate-600">
                        {formatCurrency(sale.unitPrice)}
                      </td>

                      {/* GROSS */}

                      <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-semibold text-slate-900">
                        {formatCurrency(sale.grossAmount)}
                      </td>

                      {/* COMMISSION */}

                      <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-semibold text-amber-600">
                        {formatCurrency(
                          sale.commissionAmount,
                        )}
                      </td>

                      {/* FARMER PAYABLE */}

                      <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-bold text-blue-600">
                        {formatCurrency(
                          sale.farmerAmount,
                        )}
                      </td>

                      {/* ACTION */}

                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/sales/${sale.saleId}`,
                            )
                          }
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                        >
                          View Sale
                        </button>
                      </td>

                    </tr>
                  ))}

                </tbody>

              </table>
            </div>
          )}
        </div>

        {/* =================================================
            PAYMENT HISTORY
        ================================================= */}

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">

            <div>
              <h2 className="font-semibold text-slate-900">
                Payment History
              </h2>

              <p className="mt-0.5 text-xs text-slate-400">
                Payments made to this farmer
              </p>
            </div>

            <div className="flex items-center gap-3">

              <div className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                Paid {formatCurrency(totalPaid)}
              </div>

              {outstanding > 0 && (
                <button
                  type="button"
                  onClick={openPaymentModal}
                  className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  + Payment
                </button>
              )}

            </div>
          </div>

          {ledger.payments.length === 0 ? (
            <div className="flex min-h-48 flex-col items-center justify-center px-4 text-center">

              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-xl">
                💳
              </div>

              <h3 className="font-semibold text-slate-800">
                No payments yet
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                No payments have been recorded for this farmer.
              </p>

              {outstanding > 0 && (
                <button
                  type="button"
                  onClick={openPaymentModal}
                  className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  Record First Payment
                </button>
              )}

            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full text-left">

                <thead className="border-b border-slate-200 bg-slate-50">

                  <tr>

                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Date
                    </th>

                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Method
                    </th>

                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Notes
                    </th>

                    <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Amount
                    </th>

                  </tr>

                </thead>

                <tbody className="divide-y divide-slate-100">

                  {ledger.payments.map(
                    (payment: FarmerLedgerPayment) => (
                      <tr
                        key={payment.id}
                        className="transition hover:bg-slate-50"
                      >

                        {/* DATE */}

                        <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                          {formatDate(
                            payment.paymentDate,
                          )}
                        </td>

                        {/* METHOD */}

                        <td className="px-5 py-4">

                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                              payment.paymentMethod ===
                              "cash"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-blue-100 text-blue-700"
                            }`}
                          >
                            {payment.paymentMethod}
                          </span>

                        </td>

                        {/* NOTES */}

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {payment.notes || "—"}
                        </td>

                        {/* AMOUNT */}

                        <td className="px-5 py-4 text-right text-sm font-bold text-emerald-600">
                          {formatCurrency(payment.amount)}
                        </td>

                      </tr>
                    ),
                  )}

                </tbody>

              </table>
            </div>
          )}

        </div>

      </div>

      {/* ===================================================
          PAYMENT MODAL
      =================================================== */}

      {showPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-sm">

          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">

            {/* HEADER */}

            <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Record Farmer Payment
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {ledger.farmer.name}
                </p>
              </div>

              <button
                type="button"
                onClick={closePaymentModal}
                disabled={paymentLoading}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                ×
              </button>

            </div>

            {/* BODY */}

            <div className="px-6 py-6">

              {/* OUTSTANDING */}

              <div className="mb-5 rounded-xl border border-red-100 bg-red-50 p-4">

                <p className="text-xs font-semibold uppercase tracking-wide text-red-500">
                  Outstanding
                </p>

                <p className="mt-1 text-2xl font-bold text-red-700">
                  {formatCurrency(outstanding)}
                </p>

              </div>

              <form
                onSubmit={handlePaymentSubmit}
                className="space-y-5"
              >

                {/* AMOUNT */}

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Payment Amount
                  </label>

                  <div className="relative">

                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                      ₹
                    </span>

                    <input
                      type="number"
                      min="0.01"
                      max={outstanding}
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
                      className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-8 pr-4 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200 disabled:bg-slate-100"
                    />

                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setPaymentAmount(
                        outstanding.toFixed(2),
                      )
                    }
                    disabled={
                      paymentLoading ||
                      outstanding <= 0
                    }
                    className="mt-2 text-xs font-semibold text-slate-500 underline transition hover:text-slate-900 disabled:opacity-50"
                  >
                    Pay full outstanding
                  </button>
                </div>

                {/* PAYMENT METHOD */}

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Payment Method
                  </label>

                  <select
                    value={paymentMethod}
                    onChange={(event) =>
                      setPaymentMethod(
                        event.target.value as
                          | "cash"
                          | "online",
                      )
                    }
                    disabled={paymentLoading}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200 disabled:bg-slate-100"
                  >
                    <option value="cash">
                      Cash
                    </option>

                    <option value="online">
                      Online
                    </option>
                  </select>
                </div>

                {/* DATE */}

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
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
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200 disabled:bg-slate-100"
                  />
                </div>

                {/* NOTES */}

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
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
                    className="w-full resize-none rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200 disabled:bg-slate-100"
                  />
                </div>

                {/* ERROR */}

                {paymentError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {paymentError}
                  </div>
                )}

                {/* SUCCESS */}

                {paymentSuccess && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                    {paymentSuccess}
                  </div>
                )}

                {/* BUTTONS */}

                <div className="flex gap-3 pt-2">

                  <button
                    type="button"
                    onClick={closePaymentModal}
                    disabled={paymentLoading}
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={
                      paymentLoading ||
                      outstanding <= 0 ||
                      !paymentAmount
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
        </div>
      )}
    </div>
  );
};

export default FarmerDetails;