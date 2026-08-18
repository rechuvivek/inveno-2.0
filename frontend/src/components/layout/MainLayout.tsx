import { NavLink, Outlet } from "react-router-dom";

const navigation = [
  { name: "Dashboard", path: "/" },
  { name: "Farmers", path: "/farmers" },
  { name: "Flowers", path: "/flowers" },
  { name: "Receipts", path: "/receipts" },
  { name: "Customers", path: "/customers" },
  { name: "Sales", path: "/sales" },
  // { name: "Payments", path: "/payments" },
];

const MainLayout = () => {
  return (
    <div className="min-h-screen bg-[#f6f7fb]">
      <aside className="fixed left-0 top-0 z-20 h-screen w-64 border-r border-white/10 bg-[#172033] text-white">
        <div className="flex h-20 items-center border-b border-white/10 px-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Inveno
            </h1>

            <p className="mt-0.5 text-xs text-slate-400">
              Flower Shop Management
            </p>
          </div>
        </div>

        <nav className="px-3 py-6">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Menu
          </p>

          <div className="space-y-1">
            {navigation.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  `group flex items-center rounded-lg px-4 py-3 text-sm font-medium transition-all ${
                    isActive
                      ? "bg-white text-[#172033] shadow-sm"
                      : "text-slate-400 hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                {item.name}
              </NavLink>
            ))}
          </div>
        </nav>

        <div className="absolute bottom-0 left-0 right-0 border-t border-white/10 p-4">
          <div className="rounded-lg bg-white/5 px-4 py-3">
            <p className="text-xs text-slate-500">
              Inveno
            </p>

            <p className="mt-1 text-sm text-slate-300">
              Management System
            </p>
          </div>
        </div>
      </aside>

      <main className="ml-64 min-h-screen">
        <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-slate-200/80 bg-white/90 px-8 backdrop-blur">
          <div>
            <p className="text-sm text-slate-400">
              Welcome back
            </p>

            <h2 className="text-lg font-semibold text-slate-800">
              Flower Shop Management
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium text-slate-700">
                Admin
              </p>

              <p className="text-xs text-slate-400">
                Shop Manager
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white">
              A
            </div>
          </div>
        </header>

        <section className="p-8">
          <Outlet />
        </section>
      </main>
    </div>
  );
};

export default MainLayout;