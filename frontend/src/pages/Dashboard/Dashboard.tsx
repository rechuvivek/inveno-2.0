import { useEffect, useState } from "react";
import { getFarmers } from "../../services/farmerService";
import { getFlowers } from "../../services/flowerService";
import { getCustomers } from "../../services/customerService";

const Dashboard = () => {
  const [farmerCount, setFarmerCount] = useState(0);
  const [flowerCount, setFlowerCount] = useState(0);
  const [customerCount, setCustomerCount] = useState(0);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [farmers, flowers, customers] = await Promise.all([
          getFarmers(),
          getFlowers(),
          getCustomers(),
        ]);

        setFarmerCount(farmers.length);
        setFlowerCount(flowers.length);
        setCustomerCount(customers.length);
      } catch (error) {
        console.error("Failed to load dashboard:", error);
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Dashboard
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Overview of your flower shop
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        {/* Farmers */}
        <div className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Farmers</p>

              <p className="mt-3 text-3xl font-bold text-slate-900">
                {loading ? "..." : farmerCount}
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              F
            </div>
          </div>

          <p className="mt-4 text-xs text-slate-400">Registered farmers</p>
        </div>

        {/* Flowers */}
        <div className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Flowers</p>

              <p className="mt-3 text-3xl font-bold text-slate-900">
                {loading ? "..." : flowerCount}
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-pink-50 text-pink-600">
              F
            </div>
          </div>

          <p className="mt-4 text-xs text-slate-400">Active flower types</p>
        </div>

        {/* Customers */}
        <div className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">Customers</p>

              <p className="mt-3 text-3xl font-bold text-slate-900">
                {loading ? "..." : customerCount}
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              C
            </div>
          </div>

          <p className="mt-4 text-xs text-slate-400">Registered customers</p>
        </div>

        {/* Debt */}
        <div className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">
                Outstanding Debt
              </p>

              <p className="mt-3 text-3xl font-bold text-slate-900">₹0</p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              ₹
            </div>
          </div>

          <p className="mt-4 text-xs text-slate-400">Amount to be collected</p>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
