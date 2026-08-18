import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  getCustomers,
  createCustomer,
  updateCustomer,
  activateCustomer,
  deactivateCustomer,
} from "../../services/customerService";

import type {
  Customer,
  CreateCustomerData,
  UpdateCustomerData,
} from "../../services/customerService";

const Customers = () => {
  const navigate = useNavigate();

  const [customers, setCustomers] = useState<Customer[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] =
    useState<Customer | null>(null);

  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const loadCustomers = async () => {
    try {
      setError("");

      const data = await getCustomers();

      setCustomers(data);
    } catch (error) {
      console.error("Failed to load customers:", error);

      setError("Failed to load customers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const resetForm = () => {
    setName("");
    setPhone("");
    setEditingCustomer(null);
  };

  const openAddModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (customer: Customer) => {
    setEditingCustomer(customer);

    setName(customer.name);
    setPhone(customer.phone ?? "");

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
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!name.trim()) {
      setError("Customer name is required");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      if (editingCustomer) {
        const data: UpdateCustomerData = {
          name: name.trim(),
          phone: phone.trim(),
        };

        await updateCustomer(
          editingCustomer.id,
          data
        );
      } else {
        const data: CreateCustomerData = {
          name: name.trim(),
          phone: phone.trim() || undefined,
        };

        await createCustomer(data);
      }

      closeModal();

      await loadCustomers();
    } catch (error) {
      console.error("Failed to save customer:", error);

      setError(
        editingCustomer
          ? "Failed to update customer"
          : "Failed to create customer"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivate = async (
    customer: Customer
  ) => {
    const confirmed = window.confirm(
      `Deactivate ${customer.name}?`
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");

      await deactivateCustomer(customer.id);

      await loadCustomers();
    } catch (error) {
      console.error(
        "Failed to deactivate customer:",
        error
      );

      setError("Failed to deactivate customer");
    }
  };

  const handleActivate = async (
    customer: Customer
  ) => {
    try {
      setError("");

      await activateCustomer(customer.id);

      await loadCustomers();
    } catch (error) {
      console.error(
        "Failed to activate customer:",
        error
      );

      setError("Failed to activate customer");
    }
  };

  const filteredCustomers = customers.filter(
    (customer) => {
      const searchValue = search
        .toLowerCase()
        .trim();

      if (!searchValue) {
        return true;
      }

      return (
        customer.name
          .toLowerCase()
          .includes(searchValue) ||
        customer.phone
          ?.toLowerCase()
          .includes(searchValue)
      );
    }
  );

  return (
    <div>
      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Customers
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage customers who purchase flowers.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="rounded-lg bg-slate-900 px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
        >
          + Add Customer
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
          onChange={(event) =>
            setSearch(event.target.value)
          }
          placeholder="Search by name or phone..."
          className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200 md:max-w-md"
        />

        <p className="text-sm text-slate-500">
          Showing{" "}
          <span className="font-semibold text-slate-800">
            {filteredCustomers.length}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-slate-800">
            {customers.length}
          </span>{" "}
          customers
        </p>
      </div>

      {/* Customers Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading customers...
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              C
            </div>

            <p className="mt-4 font-medium text-slate-700">
              {customers.length === 0
                ? "No customers found"
                : "No customers match your search"}
            </p>

            <p className="mt-1 text-sm text-slate-400">
              {customers.length === 0
                ? "Add your first customer to get started."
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
                    Status
                  </th>

                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredCustomers.map(
                  (customer) => (
                    <tr
                      key={customer.id}
                      className="transition hover:bg-slate-50"
                    >
                      {/* Name */}
                      <td className="px-6 py-4">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/customers/${customer.id}`
                            )
                          }
                          className="text-left text-sm font-medium text-slate-900 transition hover:text-blue-600"
                        >
                          {customer.name}
                        </button>
                      </td>

                      {/* Phone */}
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {customer.phone || "-"}
                      </td>

                      {/* Status */}
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                            customer.is_active
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {customer.is_active
                            ? "Active"
                            : "Inactive"}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">

                          {/* View */}
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/customers/${customer.id}`
                              )
                            }
                            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
                          >
                            View
                          </button>

                          {/* Edit */}
                          <button
                            type="button"
                            onClick={() =>
                              openEditModal(customer)
                            }
                            className="w-16 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                          >
                            Edit
                          </button>

                          {/* Activate / Deactivate */}
                          {customer.is_active ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleDeactivate(
                                  customer
                                )
                              }
                              className="w-24 rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50"
                            >
                              Deactivate
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleActivate(
                                  customer
                                )
                              }
                              className="w-24 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-medium text-emerald-600 transition hover:bg-emerald-50"
                            >
                              Activate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                )}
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
                  {editingCustomer
                    ? "Edit Customer"
                    : "Add Customer"}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {editingCustomer
                    ? "Update customer information."
                    : "Add a new customer."}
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
                    Customer Name
                  </label>

                  <input
                    type="text"
                    value={name}
                    onChange={(event) =>
                      setName(event.target.value)
                    }
                    placeholder="Enter customer name"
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
                    onChange={(event) =>
                      setPhone(event.target.value)
                    }
                    placeholder="Enter phone number"
                    className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
                  />
                </div>
              </div>

              {/* Modal Footer */}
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
                    submitting || !name.trim()
                  }
                  className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting
                    ? "Saving..."
                    : editingCustomer
                      ? "Save Changes"
                      : "Add Customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Customers;