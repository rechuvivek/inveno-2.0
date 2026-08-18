import { useEffect, useState } from "react";

import { getFarmers } from "../../services/farmerService";
import { getFlowers } from "../../services/flowerService";
import { getCustomers } from "../../services/customerService";
import { getCustomerLedgerSummary } from "../../services/customerLedgerService";

const Dashboard = () => {
  const [farmerCount, setFarmerCount] = useState(0);
  const [flowerCount, setFlowerCount] = useState(0);
  const [customerCount, setCustomerCount] = useState(0);

  const [outstandingDebt, setOutstandingDebt] =
    useState(0);

  const [customersWithDebt, setCustomersWithDebt] =
    useState(0);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [
          farmers,
          flowers,
          customers,
          ledgerSummary,
        ] = await Promise.all([
          getFarmers(),
          getFlowers(),
          getCustomers(),
          getCustomerLedgerSummary(),
        ]);

        setFarmerCount(farmers.length);
        setFlowerCount(flowers.length);
        setCustomerCount(customers.length);

        setOutstandingDebt(
          ledgerSummary.totalOutstanding,
        );

        setCustomersWithDebt(
          ledgerSummary.customersWithDebt,
        );
      } catch (error) {
        console.error(
          "Failed to load dashboard:",
          error,
        );
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Dashboard
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Overview of your flower shop
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">

        {/* Farmers */}
        <div className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Farmers
              </p>

              <p className="mt-3 text-3xl font-bold text-slate-900">
                {loading ? "..." : farmerCount}
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              F
            </div>
          </div>

          <p className="mt-4 text-xs text-slate-400">
            Registered farmers
          </p>
        </div>

        {/* Flowers */}
        <div className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Flowers
              </p>

              <p className="mt-3 text-3xl font-bold text-slate-900">
                {loading ? "..." : flowerCount}
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-pink-50 text-pink-600">
              F
            </div>
          </div>

          <p className="mt-4 text-xs text-slate-400">
            Active flower types
          </p>
        </div>

        {/* Customers */}
        <div className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Customers
              </p>

              <p className="mt-3 text-3xl font-bold text-slate-900">
                {loading ? "..." : customerCount}
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              C
            </div>
          </div>

          <p className="mt-4 text-xs text-slate-400">
            Registered customers
          </p>
        </div>

        {/* Outstanding Debt */}
        <div className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Outstanding Debt
              </p>

              <p className="mt-3 text-3xl font-bold text-slate-900">
                {loading
                  ? "..."
                  : formatCurrency(outstandingDebt)}
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              ₹
            </div>
          </div>

          <p className="mt-4 text-xs text-slate-400">
            {loading
              ? "Loading..."
              : customersWithDebt > 0
                ? `${customersWithDebt} customer${
                    customersWithDebt === 1
                      ? ""
                      : "s"
                  } with outstanding debt`
                : "No outstanding debt"}
          </p>
        </div>
      </div>

      {/* Debt Summary */}
      {!loading && customersWithDebt > 0 && (
        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-amber-900">
                Outstanding Customer Payments
              </h2>

              <p className="mt-1 text-sm text-amber-700">
                {customersWithDebt} customer
                {customersWithDebt === 1
                  ? " has"
                  : "s have"}{" "}
                pending payments.
              </p>
            </div>

            <p className="text-xl font-bold text-amber-900">
              {formatCurrency(outstandingDebt)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;