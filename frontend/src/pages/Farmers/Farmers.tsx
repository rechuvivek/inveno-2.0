import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  createFarmer,
  getFarmers,
  updateFarmer,
  deactivateFarmer,
  activateFarmer,
} from "../../services/farmerService";

import type {
  Farmer,
  CreateFarmerData,
  UpdateFarmerData,
} from "../../services/farmerService";

import {
  getFarmerBalance,
  type FarmerBalance,
} from "../../services/farmerLedgerService";

interface FarmerWithBalance extends Farmer {
  balance?: FarmerBalance;
  balanceLoading?: boolean;
}

const Farmers = () => {
  const navigate = useNavigate();

  const [farmers, setFarmers] = useState<FarmerWithBalance[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingFarmer, setEditingFarmer] =
    useState<Farmer | null>(null);

  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  /* =====================================================
     FORMATTERS
  ===================================================== */

  const formatCurrency = (amount: number) => {
    return `₹${Number(amount || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  /* =====================================================
     LOAD FARMER BALANCES
  ===================================================== */

  const loadFarmerBalances = async (
    farmerList: Farmer[],
  ) => {
    const farmersWithLoadingState: FarmerWithBalance[] =
      farmerList.map((farmer) => ({
        ...farmer,
        balanceLoading: true,
      }));

    setFarmers(farmersWithLoadingState);

    /*
     * Fetch each farmer's financial summary.
     *
     * This uses the existing:
     *
     * GET /farmer-ledger/farmers/:id/balance
     */

    const balances = await Promise.all(
      farmerList.map(async (farmer) => {
        try {
          const balance = await getFarmerBalance(
            farmer.id,
          );

          return {
            farmerId: farmer.id,
            balance,
          };
        } catch (error) {
          console.error(
            `Failed to load balance for farmer ${farmer.id}:`,
            error,
          );

          return {
            farmerId: farmer.id,
            balance: undefined,
          };
        }
      }),
    );

    setFarmers((currentFarmers) =>
      currentFarmers.map((farmer) => {
        const result = balances.find(
          (item) => item.farmerId === farmer.id,
        );

        return {
          ...farmer,
          balance: result?.balance,
          balanceLoading: false,
        };
      }),
    );
  };

  /* =====================================================
     LOAD FARMERS
  ===================================================== */

  const loadFarmers = async () => {
    try {
      setError("");
      setLoading(true);

      const data = await getFarmers();

      await loadFarmerBalances(data);
    } catch (error) {
      console.error(
        "Failed to load farmers:",
        error,
      );

      setError("Failed to load farmers");
      setFarmers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFarmers();
  }, []);

  /* =====================================================
     FORM
  ===================================================== */

  const resetForm = () => {
    setName("");
    setPhone("");
    setAddress("");
    setEditingFarmer(null);
  };

  const openAddModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (
    farmer: Farmer,
  ) => {
    setEditingFarmer(farmer);

    setName(farmer.name);
    setPhone(farmer.phone ?? "");
    setAddress(farmer.address ?? "");

    setShowModal(true);
  };

  const closeModal = () => {
    if (submitting) {
      return;
    }

    resetForm();
    setShowModal(false);
  };

  /* =====================================================
     CREATE / UPDATE FARMER
  ===================================================== */

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!name.trim()) {
      setError("Farmer name is required");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      if (editingFarmer) {
        const data: UpdateFarmerData = {
          name: name.trim(),
          phone: phone.trim(),
          address: address.trim(),
        };

        await updateFarmer(
          editingFarmer.id,
          data,
        );
      } else {
        const data: CreateFarmerData = {
          name: name.trim(),
          phone:
            phone.trim() || undefined,
          address:
            address.trim() || undefined,
        };

        await createFarmer(data);
      }

      setShowModal(false);
      resetForm();

      await loadFarmers();
    } catch (error) {
      console.error(
        "Failed to save farmer:",
        error,
      );

      setError(
        editingFarmer
          ? "Failed to update farmer"
          : "Failed to create farmer",
      );
    } finally {
      setSubmitting(false);
    }
  };

  /* =====================================================
     DEACTIVATE
  ===================================================== */

  const handleDeactivate = async (
    farmer: Farmer,
  ) => {
    const confirmed = window.confirm(
      `Deactivate ${farmer.name}?`,
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");

      await deactivateFarmer(
        farmer.id,
      );

      await loadFarmers();
    } catch (error) {
      console.error(
        "Failed to deactivate farmer:",
        error,
      );

      setError(
        "Failed to deactivate farmer",
      );
    }
  };

  /* =====================================================
     ACTIVATE
  ===================================================== */

  const handleActivate = async (
    farmer: Farmer,
  ) => {
    try {
      setError("");

      await activateFarmer(
        farmer.id,
      );

      await loadFarmers();
    } catch (error) {
      console.error(
        "Failed to activate farmer:",
        error,
      );

      setError(
        "Failed to activate farmer",
      );
    }
  };

  /* =====================================================
     SEARCH
  ===================================================== */

  const filteredFarmers = useMemo(() => {
    const searchValue =
      search.toLowerCase().trim();

    if (!searchValue) {
      return farmers;
    }

    return farmers.filter((farmer) => {
      return (
        farmer.name
          .toLowerCase()
          .includes(searchValue) ||
        farmer.phone
          ?.toLowerCase()
          .includes(searchValue) ||
        farmer.address
          ?.toLowerCase()
          .includes(searchValue)
      );
    });
  }, [farmers, search]);

  /* =====================================================
     SUMMARY
  ===================================================== */

  const summary = useMemo(() => {
    let payable = 0;
    let paid = 0;
    let outstanding = 0;

    farmers.forEach((farmer) => {
      if (!farmer.balance) {
        return;
      }

      payable +=
        Number(
          farmer.balance.totalFarmerAmount,
        ) || 0;

      paid +=
        Number(
          farmer.balance.totalPaid,
        ) || 0;

      outstanding +=
        Number(
          farmer.balance.outstanding,
        ) || 0;
    });

    return {
      payable,
      paid,
      outstanding,
    };
  }, [farmers]);

  /* =====================================================
     PAGE
  ===================================================== */

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">

        {/* =================================================
            HEADER
        ================================================= */}

        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              Farmers
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Manage flower suppliers, bills and payments.
            </p>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
          >
            + Add Farmer
          </button>
        </div>

        {/* =================================================
            ERROR
        ================================================= */}

        {error && (
          <div className="mb-5 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            <span>{error}</span>

            <button
              type="button"
              onClick={() => setError("")}
              className="text-red-400 hover:text-red-600"
            >
              ×
            </button>
          </div>
        )}

        {/* =================================================
            FINANCIAL SUMMARY
        ================================================= */}

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">

          {/* PAYABLE */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Total Farmer Payable
            </p>

            <p className="mt-2 text-2xl font-bold text-blue-600">
              {formatCurrency(
                summary.payable,
              )}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Amount generated from flower sales
            </p>
          </div>

          {/* PAID */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Total Paid
            </p>

            <p className="mt-2 text-2xl font-bold text-emerald-600">
              {formatCurrency(
                summary.paid,
              )}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Payments made to farmers
            </p>
          </div>

          {/* OUTSTANDING */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Total Outstanding
            </p>

            <p className="mt-2 text-2xl font-bold text-red-600">
              {formatCurrency(
                summary.outstanding,
              )}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Amount still payable
            </p>
          </div>

        </div>

        {/* =================================================
            SEARCH
        ================================================= */}

        <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

          <input
            type="text"
            value={search}
            onChange={(event) =>
              setSearch(
                event.target.value,
              )
            }
            placeholder="Search by name, phone or address..."
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200 md:max-w-md"
          />

          <p className="text-sm text-slate-500">
            Showing{" "}
            <span className="font-semibold text-slate-800">
              {filteredFarmers.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-slate-800">
              {farmers.length}
            </span>{" "}
            farmers
          </p>
        </div>

        {/* =================================================
            FARMERS TABLE
        ================================================= */}

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          {loading ? (
            <div className="p-12 text-center">
              <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-slate-700" />

              <p className="text-sm text-slate-500">
                Loading farmers and balances...
              </p>
            </div>
          ) : filteredFarmers.length === 0 ? (
            <div className="p-12 text-center">

              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                F
              </div>

              <p className="mt-4 font-medium text-slate-700">
                {farmers.length === 0
                  ? "No farmers found"
                  : "No farmers match your search"}
              </p>

              <p className="mt-1 text-sm text-slate-400">
                {farmers.length === 0
                  ? "Add your first farmer to get started."
                  : "Try a different search term."}
              </p>

            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full">

                {/* HEADER */}

                <thead className="border-b border-slate-200 bg-slate-50">

                  <tr>

                    <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Farmer
                    </th>

                    <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Phone
                    </th>

                    <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Farmer Payable
                    </th>

                    <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Paid
                    </th>

                    <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Outstanding
                    </th>

                    <th className="px-5 py-4 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Status
                    </th>

                    <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Actions
                    </th>

                  </tr>

                </thead>

                {/* BODY */}

                <tbody className="divide-y divide-slate-100">

                  {filteredFarmers.map(
                    (farmer) => {

                      const balance =
                        farmer.balance;

                      const outstanding =
                        Number(
                          balance?.outstanding,
                        ) || 0;

                      return (
                        <tr
                          key={farmer.id}
                          className="transition hover:bg-slate-50"
                        >

                          {/* FARMER */}

                          <td className="px-5 py-4">

                            <button
                              type="button"
                              onClick={() =>
                                navigate(
                                  `/farmers/${farmer.id}`,
                                )
                              }
                              className="text-left"
                            >
                              <p className="text-sm font-semibold text-slate-900 hover:text-blue-600">
                                {farmer.name}
                              </p>

                              {farmer.address && (
                                <p className="mt-1 max-w-xs truncate text-xs text-slate-400">
                                  {farmer.address}
                                </p>
                              )}
                            </button>

                          </td>

                          {/* PHONE */}

                          <td className="px-5 py-4 text-sm text-slate-600">
                            {farmer.phone ||
                              "-"}
                          </td>

                          {/* PAYABLE */}

                          <td className="px-5 py-4 text-right">

                            {farmer.balanceLoading ? (
                              <span className="text-xs text-slate-400">
                                Loading...
                              </span>
                            ) : balance ? (
                              <span className="text-sm font-semibold text-blue-600">
                                {formatCurrency(
                                  Number(
                                    balance.totalFarmerAmount,
                                  ),
                                )}
                              </span>
                            ) : (
                              <span className="text-sm text-slate-400">
                                —
                              </span>
                            )}

                          </td>

                          {/* PAID */}

                          <td className="px-5 py-4 text-right">

                            {farmer.balanceLoading ? (
                              <span className="text-xs text-slate-400">
                                Loading...
                              </span>
                            ) : balance ? (
                              <span className="text-sm font-semibold text-emerald-600">
                                {formatCurrency(
                                  Number(
                                    balance.totalPaid,
                                  ),
                                )}
                              </span>
                            ) : (
                              <span className="text-sm text-slate-400">
                                —
                              </span>
                            )}

                          </td>

                          {/* OUTSTANDING */}

                          <td className="px-5 py-4 text-right">

                            {farmer.balanceLoading ? (
                              <span className="text-xs text-slate-400">
                                Loading...
                              </span>
                            ) : balance ? (
                              outstanding > 0 ? (
                                <span className="text-sm font-bold text-red-600">
                                  {formatCurrency(
                                    outstanding,
                                  )}
                                </span>
                              ) : (
                                <span className="text-sm font-semibold text-emerald-600">
                                  Settled
                                </span>
                              )
                            ) : (
                              <span className="text-sm text-slate-400">
                                —
                              </span>
                            )}

                          </td>

                          {/* STATUS */}

                          <td className="px-5 py-4 text-center">

                            <span
                              className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                                farmer.is_active
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {farmer.is_active
                                ? "Active"
                                : "Inactive"}
                            </span>

                          </td>

                          {/* ACTIONS */}

                          <td className="px-5 py-4">

                            <div className="flex items-center justify-end gap-2">

                              {/* DETAILS */}

                              <button
                                type="button"
                                onClick={() =>
                                  navigate(
                                    `/farmers/${farmer.id}`,
                                  )
                                }
                                className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-medium text-blue-600 transition hover:bg-blue-50"
                              >
                                Details
                              </button>

                              {/* EDIT */}

                              <button
                                type="button"
                                onClick={() =>
                                  openEditModal(
                                    farmer,
                                  )
                                }
                                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                              >
                                Edit
                              </button>

                              {/* ACTIVATE / DEACTIVATE */}

                              {farmer.is_active ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDeactivate(
                                      farmer,
                                    )
                                  }
                                  className="rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50"
                                >
                                  Deactivate
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleActivate(
                                      farmer,
                                    )
                                  }
                                  className="rounded-lg border border-emerald-200 px-3 py-2 text-xs font-medium text-emerald-600 transition hover:bg-emerald-50"
                                >
                                  Activate
                                </button>
                              )}

                            </div>

                          </td>

                        </tr>
                      );
                    },
                  )}

                </tbody>

              </table>

            </div>
          )}

        </div>
      </div>

      {/* ===================================================
          ADD / EDIT MODAL
      =================================================== */}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4 backdrop-blur-sm">

          <div className="my-8 w-full max-w-md rounded-2xl bg-white shadow-2xl">

            {/* HEADER */}

            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">

              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  {editingFarmer
                    ? "Edit Farmer"
                    : "Add Farmer"}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {editingFarmer
                    ? "Update farmer information."
                    : "Add a new flower supplier."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={submitting}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                ×
              </button>

            </div>

            {/* FORM */}

            <form
              onSubmit={handleSubmit}
            >

              <div className="space-y-5 px-6 py-6">

                {/* NAME */}

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Name
                  </label>

                  <input
                    type="text"
                    value={name}
                    onChange={(event) =>
                      setName(
                        event.target.value,
                      )
                    }
                    placeholder="Enter farmer name"
                    required
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
                  />
                </div>

                {/* PHONE */}

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Phone
                  </label>

                  <input
                    type="tel"
                    value={phone}
                    onChange={(event) =>
                      setPhone(
                        event.target.value,
                      )
                    }
                    placeholder="Enter phone number"
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
                  />
                </div>

                {/* ADDRESS */}

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Address
                  </label>

                  <textarea
                    value={address}
                    onChange={(event) =>
                      setAddress(
                        event.target.value,
                      )
                    }
                    placeholder="Enter address"
                    rows={3}
                    className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
                  />
                </div>

              </div>

              {/* FOOTER */}

              <div className="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    submitting ||
                    !name.trim()
                  }
                  className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting
                    ? "Saving..."
                    : editingFarmer
                      ? "Save Changes"
                      : "Add Farmer"}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}
    </div>
  );
};

export default Farmers;