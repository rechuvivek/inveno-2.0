import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { getSaleById } from "../../services/salesService";
import type { Sale } from "../../services/salesService";

const SaleDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [sale, setSale] = useState<Sale | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
      } catch (error) {
        console.error(error);

        setError("Failed to load sale details.");
      } finally {
        setLoading(false);
      }
    };

    loadSale();
  }, [id]);

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const formatDate = (value: string) => {
    return new Date(value).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getPaymentStatus = (status: Sale["paymentStatus"]) => {
    if (status === "paid") {
      return {
        label: "Paid",
        className: "bg-emerald-100 text-emerald-700",
      };
    }

    if (status === "partial") {
      return {
        label: "Partial",
        className: "bg-amber-100 text-amber-700",
      };
    }

    return {
      label: "Unpaid",
      className: "bg-red-100 text-red-700",
    };
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">Loading sale...</p>
      </div>
    );
  }

  if (!sale) {
    return (
      <div className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto max-w-3xl rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700">
          {error || "Sale not found."}
        </div>
      </div>
    );
  }

  const paymentStatus = getPaymentStatus(sale.paymentStatus);

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl">

        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Sale Details
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Sale ID:{" "}
              <span className="font-mono text-xs">
                {sale.id}
              </span>
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigate("/sales")}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Back to Sales
            </button>

            {sale.remainingAmount > 0 && (
              <button
                type="button"
                onClick={() =>
                  navigate(`/sales/${sale.id}/payment`)
                }
                className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Add Payment
              </button>
            )}
          </div>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Customer */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
            <h2 className="mb-4 font-semibold text-slate-900">
              Customer
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Name
                </p>

                <p className="mt-1 font-semibold text-slate-900">
                  {sale.customer.name}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Phone
                </p>

                <p className="mt-1 font-medium text-slate-700">
                  {sale.customer.phone || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Sale Date
                </p>

                <p className="mt-1 font-medium text-slate-700">
                  {formatDate(sale.saleDate)}
                </p>
              </div>
            </div>
          </div>

          {/* Payment Status */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Payment Status
            </p>

            <div className="mt-3">
              <span
                className={`inline-flex rounded-full px-3 py-1.5 text-sm font-semibold ${paymentStatus.className}`}
              >
                {paymentStatus.label}
              </span>
            </div>

            <div className="mt-5">
              <p className="text-xs text-slate-400">
                Remaining
              </p>

              <p className="mt-1 text-2xl font-bold text-slate-900">
                {formatCurrency(sale.remainingAmount)}
              </p>
            </div>
          </div>
        </div>

        <div className="mb-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-semibold text-slate-900">
              Purchased Flowers
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Flowers purchased and their farmer allocations
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {sale.items.map((item, index) => (
              <div
                key={item.id}
                className="p-5"
              >
                {/* Flower Header */}

                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">
                        {index + 1}
                      </span>

                      <h3 className="font-semibold text-slate-900">
                        {item.flower.name}
                      </h3>
                    </div>

                    <p className="mt-2 text-sm text-slate-500">
                      Quantity:{" "}
                      <span className="font-medium text-slate-700">
                        {item.quantity} {item.flower.unit}
                      </span>
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-400">
                      Item Total
                    </p>

                    <p className="mt-1 text-lg font-bold text-slate-900">
                      {formatCurrency(
                        item.itemTotal ??
                          item.quantity * item.unitPrice
                      )}
                    </p>
                  </div>
                </div>

                {/* Item Details */}

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-400">
                      Quantity
                    </p>

                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {item.quantity} {item.flower.unit}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-400">
                      Unit Price
                    </p>

                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {formatCurrency(item.unitPrice)}
                    </p>
                  </div>
                </div>

                {/* ================================================= */}
                {/* FARMER ALLOCATIONS */}
                {/* ================================================= */}

                <div className="mt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-800">
                        Farmer Allocation
                      </h4>

                      <p className="mt-0.5 text-xs text-slate-400">
                        Source of this flower quantity
                      </p>
                    </div>

                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                      {item.allocations.length}{" "}
                      {item.allocations.length === 1
                        ? "source"
                        : "sources"}
                    </span>
                  </div>

                  {item.allocations.length > 0 ? (
                    <div className="overflow-hidden rounded-xl border border-slate-200">
                      {/* Desktop */}

                      <div className="hidden overflow-x-auto sm:block">
                        <table className="w-full text-left text-sm">
                          <thead className="border-b border-slate-200 bg-slate-50">
                            <tr>
                              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                                Farmer
                              </th>

                              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                                Receipt Date
                              </th>

                              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                                Quantity
                              </th>
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-slate-100">
                            {item.allocations.map(
                              (allocation) => (
                                <tr
                                  key={allocation.id}
                                  className="transition hover:bg-slate-50"
                                >
                                  <td className="px-4 py-3">
                                    <p className="font-medium text-slate-800">
                                      {allocation.farmer.name}
                                    </p>

                                    <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                                      {allocation.farmer.id}
                                    </p>
                                  </td>

                                  <td className="px-4 py-3 text-slate-600">
                                    {formatDate(
                                      allocation.receiptDate
                                    )}
                                  </td>

                                  <td className="px-4 py-3 font-semibold text-slate-800">
                                    {allocation.quantity}{" "}
                                    {item.flower.unit}
                                  </td>
                                </tr>
                              )
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile */}

                      <div className="divide-y divide-slate-100 sm:hidden">
                        {item.allocations.map(
                          (allocation) => (
                            <div
                              key={allocation.id}
                              className="p-4"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <p className="font-semibold text-slate-800">
                                    {allocation.farmer.name}
                                  </p>

                                  <p className="mt-1 text-xs text-slate-400">
                                    Receipt:{" "}
                                    {formatDate(
                                      allocation.receiptDate
                                    )}
                                  </p>
                                </div>

                                <div className="text-right">
                                  <p className="text-xs text-slate-400">
                                    Quantity
                                  </p>

                                  <p className="mt-1 font-semibold text-slate-800">
                                    {allocation.quantity}{" "}
                                    {item.flower.unit}
                                  </p>
                                </div>
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center text-sm text-slate-400">
                      No farmer allocation information available.
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Notes */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 font-semibold text-slate-900">
              Notes
            </h2>

            <p className="text-sm leading-6 text-slate-600">
              {sale.notes ||
                "No notes added for this sale."}
            </p>
          </div>

          {/* Payment Summary */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 font-semibold text-slate-900">
              Payment Summary
            </h2>

            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">
                  Sale Total
                </span>

                <span className="font-semibold text-slate-900">
                  {formatCurrency(sale.saleTotal)}
                </span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-slate-500">
                  Paid
                </span>

                <span className="font-semibold text-emerald-600">
                  {formatCurrency(sale.paidAmount)}
                </span>
              </div>

              <div className="border-t border-slate-200 pt-3">
                <div className="flex justify-between">
                  <span className="font-medium text-slate-600">
                    Remaining
                  </span>

                  <span className="text-xl font-bold text-slate-900">
                    {formatCurrency(
                      sale.remainingAmount
                    )}
                  </span>
                </div>
              </div>

              {/* Status */}

              <div className="pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500">
                    Status
                  </span>

                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${paymentStatus.className}`}
                  >
                    {paymentStatus.label}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-semibold text-slate-900">
              Payment History
            </h2>

            <p className="mt-1 text-xs text-slate-400">
              Payments recorded against this sale
            </p>
          </div>

          {sale.payments &&
          sale.payments.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="px-5 py-3">
                      Date
                    </th>

                    <th className="px-5 py-3">
                      Method
                    </th>

                    <th className="px-5 py-3">
                      Notes
                    </th>

                    <th className="px-5 py-3 text-right">
                      Amount
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {sale.payments.map(
                    (payment) => (
                      <tr
                        key={payment.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4 text-slate-600">
                          {formatDate(
                            payment.paymentDate
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                              payment.paymentMethod ===
                              "cash"
                                ? "bg-emerald-100 text-emerald-700"
                                : payment.paymentMethod ===
                                    "online"
                                  ? "bg-blue-100 text-blue-700"
                                  : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {payment.paymentMethod}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-slate-500">
                          {payment.notes || "—"}
                        </td>

                        <td className="px-5 py-4 text-right font-semibold text-slate-800">
                          {formatCurrency(
                            payment.amount
                          )}
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-5 py-8 text-center text-sm text-slate-400">
              No payments recorded yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SaleDetails;