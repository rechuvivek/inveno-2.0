import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  getAllSales,
  type Sale,
} from "../../services/salesService";

import { getCustomers } from "../../services/customerService";

interface Customer {
  id: string;
  name: string;
  phone?: string | null;
  is_active: boolean;
}

const Sales = () => {
  const navigate = useNavigate();

  const [sales, setSales] = useState<Sale[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [date, setDate] = useState("");
  const [customerId, setCustomerId] = useState("");

  const loadSales = async () => {
    try {
      setLoading(true);
      setError("");

      const [salesData, customersData] =
        await Promise.all([
          getAllSales({
            date: date || undefined,
            customerId: customerId || undefined,
          }),
          getCustomers(),
        ]);

      setSales(salesData);
      setCustomers(customersData);
    } catch (err) {
      console.error(err);

      setError(
        "Failed to load sales. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSales();
  }, [date, customerId]);

  const filteredSales = useMemo(() => {
    const searchValue = search
      .trim()
      .toLowerCase();

    if (!searchValue) {
      return sales;
    }

    return sales.filter((sale) =>
      sale.customer.name
        .toLowerCase()
        .includes(searchValue)
    );
  }, [sales, search]);

  const summary = useMemo(() => {
    const totalSales = filteredSales.reduce(
      (sum, sale) => sum + Number(sale.saleTotal),
      0
    );

    const totalPaid = filteredSales.reduce(
      (sum, sale) => sum + Number(sale.paidAmount),
      0
    );

    const totalOutstanding =
      filteredSales.reduce(
        (sum, sale) =>
          sum + Number(sale.remainingAmount),
        0
      );

    const paidSales = filteredSales.filter(
      (sale) => sale.paymentStatus === "paid"
    ).length;

    const creditSales = filteredSales.filter(
      (sale) =>
        sale.paymentStatus === "partial" ||
        sale.paymentStatus === "unpaid"
    ).length;

    return {
      totalSales,
      totalPaid,
      totalOutstanding,
      paidSales,
      creditSales,
    };
  }, [filteredSales]);

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const formatDate = (value: string) => {
    return new Date(value).toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  };

  const getStatusStyle = (
    status: Sale["paymentStatus"]
  ) => {
    switch (status) {
      case "paid":
        return "bg-emerald-100 text-emerald-700";

      case "partial":
        return "bg-amber-100 text-amber-700";

      case "unpaid":
        return "bg-red-100 text-red-700";

      default:
        return "bg-slate-100 text-slate-700";
    }
  };

  const getStatusLabel = (
    status: Sale["paymentStatus"]
  ) => {
    switch (status) {
      case "paid":
        return "Paid";

      case "partial":
        return "Partial";

      case "unpaid":
        return "Unpaid";

      default:
        return status;
    }
  };

  const clearFilters = () => {
    setSearch("");
    setDate("");
    setCustomerId("");
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Sales
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage customer sales and payments
            </p>
          </div>

          <button
            onClick={() => navigate("/sales/new")}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
          >
            <span className="text-lg">+</span>
            New Sale
          </button>
        </div>

        {/* Summary Cards */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Total Sales
            </p>

            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatCurrency(summary.totalSales)}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              {filteredSales.length} transactions
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Amount Collected
            </p>

            <p className="mt-2 text-2xl font-bold text-emerald-600">
              {formatCurrency(summary.totalPaid)}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              From current results
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Outstanding
            </p>

            <p className="mt-2 text-2xl font-bold text-red-600">
              {formatCurrency(
                summary.totalOutstanding
              )}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Pending customer payments
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Payment Status
            </p>

            <div className="mt-2 flex items-end gap-3">
              <div>
                <p className="text-2xl font-bold text-emerald-600">
                  {summary.paidSales}
                </p>

                <p className="text-xs text-slate-400">
                  Paid
                </p>
              </div>

              <div>
                <p className="text-2xl font-bold text-amber-600">
                  {summary.creditSales}
                </p>

                <p className="text-xs text-slate-400">
                  Credit
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">

            {/* Search */}
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">
                Search Customer
              </label>

              <input
                type="text"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search by customer name..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
              />
            </div>

            {/* Date */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">
                Sale Date
              </label>

              <input
                type="date"
                value={date}
                onChange={(event) =>
                  setDate(event.target.value)
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
              />
            </div>

            {/* Customer */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">
                Customer
              </label>

              <select
                value={customerId}
                onChange={(event) =>
                  setCustomerId(event.target.value)
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
              >
                <option value="">
                  All Customers
                </option>

                {customers
                  .filter(
                    (customer) => customer.is_active
                  )
                  .map((customer) => (
                    <option
                      key={customer.id}
                      value={customer.id}
                    >
                      {customer.name}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {(search || date || customerId) && (
            <div className="mt-3 flex justify-end">
              <button
                onClick={clearFilters}
                className="text-sm font-medium text-slate-500 transition hover:text-slate-900"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>

            <button
              onClick={loadSales}
              className="font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900">
                Sales History
              </h2>

              <p className="mt-0.5 text-xs text-slate-400">
                {filteredSales.length} sales found
              </p>
            </div>

            <button
              onClick={loadSales}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="flex min-h-64 items-center justify-center">
              <div className="text-sm text-slate-500">
                Loading sales...
              </div>
            </div>
          ) : filteredSales.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-4 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-xl">
                🧾
              </div>

              <h3 className="font-semibold text-slate-800">
                No sales found
              </h3>

              <p className="mt-1 max-w-sm text-sm text-slate-500">
                There are no sales matching your current filters.
              </p>

              {(search || date || customerId) && (
                <button
                  onClick={clearFilters}
                  className="mt-4 text-sm font-semibold text-slate-900 underline"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left">
                  <thead className="border-b border-slate-200 bg-slate-50">
                    <tr>
                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Customer
                      </th>

                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Date
                      </th>

                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Items
                      </th>

                      <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Total
                      </th>

                      <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Paid
                      </th>

                      <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Remaining
                      </th>

                      <th className="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Status
                      </th>

                      <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredSales.map((sale) => (
                      <tr
                        key={sale.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4">
                          <div>
                            <p className="font-medium text-slate-900">
                              {sale.customer.name}
                            </p>

                            {sale.customer.phone && (
                              <p className="mt-0.5 text-xs text-slate-400">
                                {sale.customer.phone}
                              </p>
                            )}
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                          {formatDate(
                            sale.saleDate
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex max-w-48 flex-wrap gap-1">
                            {sale.items
                              .slice(0, 2)
                              .map((item) => (
                                <span
                                  key={item.id}
                                  className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600"
                                >
                                  {item.flower.name} ×{" "}
                                  {item.quantity}
                                </span>
                              ))}

                            {sale.items.length > 2 && (
                              <span className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-500">
                                +{sale.items.length - 2} more
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-semibold text-slate-900">
                          {formatCurrency(
                            sale.saleTotal
                          )}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-right text-sm text-emerald-600">
                          {formatCurrency(
                            sale.paidAmount
                          )}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-right text-sm text-red-600">
                          {formatCurrency(
                            sale.remainingAmount
                          )}
                        </td>

                        <td className="px-5 py-4 text-center">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusStyle(
                              sale.paymentStatus
                            )}`}
                          >
                            {getStatusLabel(
                              sale.paymentStatus
                            )}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right">
                          <button
                            onClick={() =>
                              navigate(
                                `/sales/${sale.id}`
                              )
                            }
                            className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="divide-y divide-slate-100 md:hidden">
                {filteredSales.map((sale) => (
                  <div
                    key={sale.id}
                    className="p-4"
                  >
                    <div className="flex items-start justify-between gap-3">

                      <div>
                        <h3 className="font-semibold text-slate-900">
                          {sale.customer.name}
                        </h3>

                        <p className="mt-1 text-xs text-slate-400">
                          {formatDate(
                            sale.saleDate
                          )}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusStyle(
                          sale.paymentStatus
                        )}`}
                      >
                        {getStatusLabel(
                          sale.paymentStatus
                        )}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-1">
                      {sale.items.map((item) => (
                        <span
                          key={item.id}
                          className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600"
                        >
                          {item.flower.name} ×{" "}
                          {item.quantity}
                        </span>
                      ))}
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-3">
                      <div>
                        <p className="text-xs text-slate-400">
                          Total
                        </p>

                        <p className="mt-1 text-sm font-semibold text-slate-900">
                          {formatCurrency(
                            sale.saleTotal
                          )}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">
                          Paid
                        </p>

                        <p className="mt-1 text-sm font-semibold text-emerald-600">
                          {formatCurrency(
                            sale.paidAmount
                          )}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">
                          Due
                        </p>

                        <p className="mt-1 text-sm font-semibold text-red-600">
                          {formatCurrency(
                            sale.remainingAmount
                          )}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() =>
                        navigate(
                          `/sales/${sale.id}`
                        )
                      }
                      className="mt-4 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      View Sale
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Sales;