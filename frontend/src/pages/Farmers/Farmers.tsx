import { useEffect, useState } from "react";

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

const Farmers = () => {
  const [farmers, setFarmers] = useState<Farmer[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingFarmer, setEditingFarmer] = useState<Farmer | null>(null);

  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  const loadFarmers = async () => {
    try {
      setError("");

      const data = await getFarmers();

      setFarmers(data);
    } catch (error) {
      console.error("Failed to load farmers:", error);

      setError("Failed to load farmers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFarmers();
  }, []);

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

  const openEditModal = (farmer: Farmer) => {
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

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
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

        await updateFarmer(editingFarmer.id, data);
      } else {
        const data: CreateFarmerData = {
          name: name.trim(),
          phone: phone.trim() || undefined,
          address: address.trim() || undefined,
        };

        await createFarmer(data);
      }

      closeModal();

      await loadFarmers();
    } catch (error) {
      console.error("Failed to save farmer:", error);

      setError(
        editingFarmer ? "Failed to update farmer" : "Failed to create farmer",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivate = async (farmer: Farmer) => {
    const confirmed = window.confirm(`Deactivate ${farmer.name}?`);

    if (!confirmed) {
      return;
    }

    try {
      setError("");

      await deactivateFarmer(farmer.id);

      await loadFarmers();
    } catch (error) {
      console.error("Failed to deactivate farmer:", error);

      setError("Failed to deactivate farmer");
    }
  };

  const handleActivate = async (farmer: Farmer) => {
    try {
      setError("");

      await activateFarmer(farmer.id);

      await loadFarmers();
    } catch (error) {
      console.error("Failed to activate farmer:", error);

      setError("Failed to activate farmer");
    }
  };

  const filteredFarmers = farmers.filter((farmer) => {
    const searchValue = search.toLowerCase().trim();

    if (!searchValue) {
      return true;
    }

    return (
      farmer.name.toLowerCase().includes(searchValue) ||
      farmer.phone?.toLowerCase().includes(searchValue) ||
      farmer.address?.toLowerCase().includes(searchValue)
    );
  });

  return (
    <div>
      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Farmers
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage farmers who supply flowers.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="rounded-lg bg-slate-900 px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
        >
          + Add Farmer
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-5 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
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

      {/* Search + Count */}
      <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name, phone or address..."
          className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200 md:max-w-md"
        />

        <p className="text-sm text-slate-500">
          Showing{" "}
          <span className="font-semibold text-slate-800">
            {filteredFarmers.length}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-slate-800">{farmers.length}</span>{" "}
          farmers
        </p>
      </div>

      {/* Farmers Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading farmers...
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
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Name
                  </th>

                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Phone
                  </th>

                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Address
                  </th>

                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Status
                  </th>

                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredFarmers.map((farmer) => (
                  <tr key={farmer.id} className="transition hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-slate-900">
                        {farmer.name}
                      </p>
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      {farmer.phone || "-"}
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      {farmer.address || "-"}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                          farmer.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {farmer.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(farmer)}
                          className="w-16 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                        >
                          Edit
                        </button>

                        {farmer.is_active ? (
                          <button
                            type="button"
                            onClick={() => handleDeactivate(farmer)}
                            className="w-24 rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50"
                          >
                            Deactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleActivate(farmer)}
                            className="w-24 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-medium text-emerald-600 transition hover:bg-emerald-50"
                          >
                            Activate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-md rounded-2xl bg-white shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  {editingFarmer ? "Edit Farmer" : "Add Farmer"}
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

            {/* Form */}
            <form onSubmit={handleSubmit}>
              <div className="space-y-5 px-6 py-6">
                {/* Name */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Name
                  </label>

                  <input
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Enter farmer name"
                    required
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
                  />
                </div>

                {/* Phone */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Phone
                  </label>

                  <input
                    type="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="Enter phone number"
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
                  />
                </div>

                {/* Address */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Address
                  </label>

                  <textarea
                    value={address}
                    onChange={(event) => setAddress(event.target.value)}
                    placeholder="Enter address"
                    rows={3}
                    className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
                  />
                </div>
              </div>

              {/* Footer */}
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
                  disabled={submitting || !name.trim()}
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
