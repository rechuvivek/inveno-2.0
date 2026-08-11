import { useEffect, useState } from "react";

import {
  createFlower,
  getFlowers,
  updateFlower,
  deactivateFlower,
  activateFlower,
} from "../../services/flowerService";

import type {
  Flower,
  CreateFlowerData,
  UpdateFlowerData,
} from "../../services/flowerService";

const Flowers = () => {
  const [flowers, setFlowers] = useState<Flower[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingFlower, setEditingFlower] = useState<Flower | null>(
    null
  );

  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [unit, setUnit] = useState("kg");

  const loadFlowers = async () => {
    try {
      setError("");

      const data = await getFlowers();

      setFlowers(data);
    } catch (error) {
      console.error("Failed to load flowers:", error);

      setError("Failed to load flowers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFlowers();
  }, []);

  const resetForm = () => {
    setName("");
    setUnit("kg");
    setEditingFlower(null);
  };

  const openAddModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (flower: Flower) => {
    setEditingFlower(flower);

    setName(flower.name);
    setUnit(flower.unit);

    setShowModal(true);
  };

  const closeModal = () => {
    if (submitting) {
      return;
    }

    resetForm();
    setShowModal(false);
  };

  const handleSubmit = async (
    event: React.SubmitEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!name.trim()) {
      setError("Flower name is required");
      return;
    }

    if (!unit.trim()) {
      setError("Flower unit is required");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      if (editingFlower) {
        const data: UpdateFlowerData = {
          name: name.trim(),
          unit: unit.trim(),
        };

        await updateFlower(editingFlower.id, data);
      } else {
        const data: CreateFlowerData = {
          name: name.trim(),
          unit: unit.trim(),
        };

        await createFlower(data);
      }

      closeModal();

      await loadFlowers();
    } catch (error) {
      console.error("Failed to save flower:", error);

      setError(
        editingFlower
          ? "Failed to update flower"
          : "Failed to create flower"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivate = async (flower: Flower) => {
    const confirmed = window.confirm(
      `Deactivate ${flower.name}?`
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");

      await deactivateFlower(flower.id);

      await loadFlowers();
    } catch (error) {
      console.error("Failed to deactivate flower:", error);

      setError("Failed to deactivate flower");
    }
  };

  const handleActivate = async (flower: Flower) => {
    try {
      setError("");

      await activateFlower(flower.id);

      await loadFlowers();
    } catch (error) {
      console.error("Failed to activate flower:", error);

      setError("Failed to activate flower");
    }
  };

  const filteredFlowers = flowers.filter((flower) => {
    const searchValue = search.toLowerCase().trim();

    if (!searchValue) {
      return true;
    }

    return (
      flower.name.toLowerCase().includes(searchValue) ||
      flower.unit.toLowerCase().includes(searchValue)
    );
  });

  return (
    <div>
      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Flowers
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage the flowers available for receipts and sales.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="rounded-lg bg-slate-900 px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
        >
          + Add Flower
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-5 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            className="text-red-400 transition hover:text-red-600"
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
          placeholder="Search by flower name or unit..."
          className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200 md:max-w-md"
        />

        <p className="text-sm text-slate-500">
          Showing{" "}
          <span className="font-semibold text-slate-800">
            {filteredFlowers.length}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-slate-800">
            {flowers.length}
          </span>{" "}
          flowers
        </p>
      </div>

      {/* Flowers Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading flowers...
          </div>
        ) : filteredFlowers.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-pink-50 text-pink-600">
              F
            </div>

            <p className="mt-4 font-medium text-slate-700">
              {flowers.length === 0
                ? "No flowers found"
                : "No flowers match your search"}
            </p>

            <p className="mt-1 text-sm text-slate-400">
              {flowers.length === 0
                ? "Add your first flower to get started."
                : "Try a different search term."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Flower
                  </th>

                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Unit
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
                {filteredFlowers.map((flower) => (
                  <tr
                    key={flower.id}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-slate-900">
                        {flower.name}
                      </p>
                    </td>

                    <td className="px-6 py-4">
                      <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                        {flower.unit}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                          flower.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {flower.is_active
                          ? "Active"
                          : "Inactive"}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        {/* Edit */}
                        <button
                          type="button"
                          onClick={() => openEditModal(flower)}
                          className="w-16 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                        >
                          Edit
                        </button>

                        {/* Activate / Deactivate */}
                        {flower.is_active ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleDeactivate(flower)
                            }
                            className="w-24 rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50"
                          >
                            Deactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              handleActivate(flower)
                            }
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
                  {editingFlower
                    ? "Edit Flower"
                    : "Add Flower"}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {editingFlower
                    ? "Update flower information."
                    : "Add a new flower to your inventory."}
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
                    Flower Name
                  </label>

                  <input
                    type="text"
                    value={name}
                    onChange={(event) =>
                      setName(event.target.value)
                    }
                    placeholder="e.g. Rose"
                    required
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
                  />
                </div>

                {/* Unit */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Unit
                  </label>

                  <select
                    value={unit}
                    onChange={(event) =>
                      setUnit(event.target.value)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
                  >
                    <option value="kg">Kilogram (kg)</option>
                    <option value="piece">Piece</option>
                    <option value="bundle">Bundle</option>
                    <option value="box">Box</option>
                  </select>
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
                  disabled={
                    submitting ||
                    !name.trim() ||
                    !unit.trim()
                  }
                  className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting
                    ? "Saving..."
                    : editingFlower
                      ? "Save Changes"
                      : "Add Flower"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Flowers;