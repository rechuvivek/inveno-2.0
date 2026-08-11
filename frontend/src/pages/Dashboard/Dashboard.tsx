const Dashboard = () => {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">
          Dashboard
        </h1>

        <p className="mt-1 text-slate-500">
          Overview of your flower shop
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <p className="text-sm text-slate-500">Farmers</p>
          <p className="mt-2 text-3xl font-bold">2</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <p className="text-sm text-slate-500">Flowers</p>
          <p className="mt-2 text-3xl font-bold">4</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <p className="text-sm text-slate-500">Customers</p>
          <p className="mt-2 text-3xl font-bold">3</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <p className="text-sm text-slate-500">
            Outstanding Debt
          </p>
          <p className="mt-2 text-3xl font-bold">₹0</p>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;