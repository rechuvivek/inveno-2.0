import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  createSale,
  getAvailableFarmerQuantity,
  type AvailableFarmerQuantity,
} from "../../services/salesService";
import { getCustomers } from "../../services/customerService";
import { getFlowers } from "../../services/flowerService";

interface Customer {
  id: string;
  name: string;
  phone?: string | null;
  is_active: boolean;
}

interface Flower {
  id: string;
  name: string;
  unit: string;
  is_active: boolean;
}

interface SaleItemAllocationForm {
  flowerReceiptItemId: string;
  farmerName: string;
  receiptDate: string;
  availableQuantity: number;
  quantity: string;
}

interface SaleItemForm {
  id: string;
  flowerId: string;
  quantity: string;
  unitPrice: string;
  allocations: SaleItemAllocationForm[];
}

const generateItemId = () => {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
};

const NewSale = () => {
  const navigate = useNavigate();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [flowers, setFlowers] = useState<Flower[]>([]);

  const [customerId, setCustomerId] = useState("");
  const [saleDate, setSaleDate] = useState("");
  const [notes, setNotes] = useState("");

  const [items, setItems] = useState<SaleItemForm[]>([
    {
      id: generateItemId(),
      flowerId: "",
      quantity: "",
      unitPrice: "",
      allocations: [],
    },
  ]);

  const [farmerAvailability, setFarmerAvailability] = useState<
    Record<string, AvailableFarmerQuantity[]>
  >({});

  const [availabilityLoading, setAvailabilityLoading] = useState<
    Record<string, boolean>
  >({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        const [customersData, flowersData] = await Promise.all([
          getCustomers(),
          getFlowers(),
        ]);

        setCustomers(customersData);
        setFlowers(flowersData);
      } catch (error) {
        console.error(error);
        setError("Failed to load customers and flowers.");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const activeCustomers = useMemo(() => {
    return customers.filter((customer) => customer.is_active);
  }, [customers]);

  const activeFlowers = useMemo(() => {
    return flowers.filter((flower) => flower.is_active);
  }, [flowers]);

  const updateItem = (
    id: string,
    field: keyof SaleItemForm,
    value: string,
  ) => {
    setItems((currentItems) =>
      currentItems.map((item) =>
        item.id === id
          ? {
              ...item,
              [field]: value,
            }
          : item,
      ),
    );
  };

  const addItem = () => {
    setItems((currentItems) => [
      ...currentItems,
      {
        id: generateItemId(),
        flowerId: "",
        quantity: "",
        unitPrice: "",
        allocations: [],
      },
    ]);
  };

  const removeItem = (id: string) => {
    setItems((currentItems) => {
      if (currentItems.length === 1) {
        return currentItems;
      }

      return currentItems.filter((item) => item.id !== id);
    });
  };

  const loadFarmerAvailability = async (
    itemId: string,
    flowerId: string,
  ) => {
    if (!flowerId) {
      setFarmerAvailability((current) => ({
        ...current,
        [itemId]: [],
      }));

      return;
    }

    try {
      setAvailabilityLoading((current) => ({
        ...current,
        [itemId]: true,
      }));

      const data = await getAvailableFarmerQuantity(flowerId);

      setFarmerAvailability((current) => ({
        ...current,
        [itemId]: data,
      }));

      setItems((currentItems) =>
        currentItems.map((item) =>
          item.id === itemId
            ? {
                ...item,
                allocations: [],
              }
            : item,
        ),
      );
    } catch (error: any) {
      console.error(error);

      setFarmerAvailability((current) => ({
        ...current,
        [itemId]: [],
      }));

      setError(
        error?.response?.data?.message ||
          "Failed to load available farmer quantity.",
      );
    } finally {
      setAvailabilityLoading((current) => ({
        ...current,
        [itemId]: false,
      }));
    }
  };

  const handleFlowerChange = async (
    itemId: string,
    flowerId: string,
  ) => {
    updateItem(itemId, "flowerId", flowerId);

    await loadFarmerAvailability(itemId, flowerId);
  };

  const updateAllocation = (
    itemId: string,
    flowerReceiptItemId: string,
    quantity: string,
  ) => {
    setItems((currentItems) =>
      currentItems.map((item) => {
        if (item.id !== itemId) {
          return item;
        }

        return {
          ...item,
          allocations: item.allocations.map((allocation) =>
            allocation.flowerReceiptItemId === flowerReceiptItemId
              ? {
                  ...allocation,
                  quantity,
                }
              : allocation,
          ),
        };
      }),
    );
  };

  const toggleAllocation = (
    itemId: string,
    farmer: AvailableFarmerQuantity,
  ) => {
    setItems((currentItems) =>
      currentItems.map((item) => {
        if (item.id !== itemId) {
          return item;
        }

        const exists = item.allocations.some(
          (allocation) =>
            allocation.flowerReceiptItemId ===
            farmer.flowerReceiptItemId,
        );

        if (exists) {
          return {
            ...item,
            allocations: item.allocations.filter(
              (allocation) =>
                allocation.flowerReceiptItemId !==
                farmer.flowerReceiptItemId,
            ),
          };
        }

        return {
          ...item,
          allocations: [
            ...item.allocations,
            {
              flowerReceiptItemId:
                farmer.flowerReceiptItemId,
              farmerName: farmer.farmer.name,
              receiptDate: farmer.receiptDate,
              availableQuantity: farmer.availableQuantity,
              quantity: "",
            },
          ],
        };
      }),
    );
  };

  const getItemTotal = (item: SaleItemForm) => {
    const quantity = Number(item.quantity);
    const unitPrice = Number(item.unitPrice);

    if (!Number.isFinite(quantity) || !Number.isFinite(unitPrice)) {
      return 0;
    }

    return quantity * unitPrice;
  };

  const getAllocatedQuantity = (item: SaleItemForm) => {
    return item.allocations.reduce((total, allocation) => {
      const quantity = Number(allocation.quantity);

      if (!Number.isFinite(quantity)) {
        return total;
      }

      return total + quantity;
    }, 0);
  };

  const saleTotal = useMemo(() => {
    return items.reduce(
      (total, item) => total + getItemTotal(item),
      0,
    );
  }, [items]);

  const formatCurrency = (amount: number) => {
    return `₹${amount.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const formatQuantity = (amount: number) => {
    return amount.toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    });
  };

  const validateForm = () => {
    if (!customerId) {
      setError("Please select a customer.");
      return false;
    }

    if (items.length === 0) {
      setError("Please add at least one flower.");
      return false;
    }

    for (const item of items) {
      if (!item.flowerId) {
        setError("Please select a flower for every item.");
        return false;
      }

      const quantity = Number(item.quantity);
      const unitPrice = Number(item.unitPrice);

      if (!Number.isFinite(quantity) || quantity <= 0) {
        setError("Quantity must be greater than 0.");
        return false;
      }

      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        setError("Unit price must be 0 or greater.");
        return false;
      }

      if (item.allocations.length === 0) {
        setError(
          "Please select at least one farmer allocation for every flower.",
        );
        return false;
      }

      const allocatedQuantity = getAllocatedQuantity(item);

      if (Math.abs(allocatedQuantity - quantity) > 0.000001) {
        setError(
          `Farmer allocation must equal the sale quantity for ${getFlowerName(
            item.flowerId,
          )}.`,
        );
        return false;
      }

      for (const allocation of item.allocations) {
        const allocationQuantity = Number(allocation.quantity);

        if (
          !Number.isFinite(allocationQuantity) ||
          allocationQuantity <= 0
        ) {
          setError("Farmer allocation quantity must be greater than 0.");
          return false;
        }

        if (
          allocationQuantity >
          allocation.availableQuantity
        ) {
          setError(
            `${allocation.farmerName} has only ${formatQuantity(
              allocation.availableQuantity,
            )} available.`,
          );
          return false;
        }
      }
    }

    return true;
  };

  const getFlowerName = (flowerId: string) => {
    return (
      activeFlowers.find((flower) => flower.id === flowerId)
        ?.name || "selected flower"
    );
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setError("");

    if (!validateForm()) {
      return;
    }

    try {
      setSaving(true);

      const result = await createSale({
        customerId,
        saleDate: saleDate || undefined,
        notes: notes.trim() || undefined,

        items: items.map((item) => ({
          flowerId: item.flowerId,
          quantity: Number(item.quantity),
          unitPrice: Number(item.unitPrice),

          allocations: item.allocations.map(
            (allocation) => ({
              flowerReceiptItemId:
                allocation.flowerReceiptItemId,
              quantity: Number(allocation.quantity),
            }),
          ),
        })),
      });

      console.log("Sale created:", result);

      navigate(`/sales/${result.sale.id}/payment`);
    } catch (error: any) {
      console.error("Error creating sale:", error);

      setError(
        error?.response?.data?.message ||
          "Failed to create sale.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">
          Loading...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              New Sale
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Create a new customer sale
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/sales")}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Back to Sales
          </button>
        </div>

        {error && (
          <div className="mb-5 flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>

            <button
              type="button"
              onClick={() => setError("")}
              className="font-bold"
            >
              ×
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4">
                  <h2 className="font-semibold text-slate-900">
                    Customer
                  </h2>

                  <p className="mt-1 text-xs text-slate-400">
                    Select the customer making this purchase
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-500">
                      Customer
                    </label>

                    <select
                      value={customerId}
                      onChange={(event) =>
                        setCustomerId(event.target.value)
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
                    >
                      <option value="">
                        Select customer
                      </option>

                      {activeCustomers.map((customer) => (
                        <option
                          key={customer.id}
                          value={customer.id}
                        >
                          {customer.name}
                          {customer.phone
                            ? ` — ${customer.phone}`
                            : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-500">
                      Sale Date
                    </label>

                    <input
                      type="date"
                      value={saleDate}
                      onChange={(event) =>
                        setSaleDate(event.target.value)
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                  <div>
                    <h2 className="font-semibold text-slate-900">
                      Flowers
                    </h2>

                    <p className="mt-1 text-xs text-slate-400">
                      Add the flowers purchased
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={addItem}
                    className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    + Add Flower
                  </button>
                </div>

                <div className="p-5">
                  <div className="space-y-5">
                    {items.map((item, index) => {
                      const available =
                        farmerAvailability[item.id] || [];

                      const allocatedQuantity =
                        getAllocatedQuantity(item);

                      const saleQuantity =
                        Number(item.quantity) || 0;

                      const allocationComplete =
                        saleQuantity > 0 &&
                        Math.abs(
                          allocatedQuantity -
                            saleQuantity,
                        ) < 0.000001;

                      return (
                        <div
                          key={item.id}
                          className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                        >
                          <div className="mb-3 flex items-center justify-between">
                            <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                              Item {index + 1}
                            </span>

                            {items.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  removeItem(item.id)
                                }
                                className="text-xs font-semibold text-red-500 hover:text-red-700"
                              >
                                Remove
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                            <div className="md:col-span-2">
                              <label className="mb-1.5 block text-xs font-semibold text-slate-500">
                                Flower
                              </label>

                              <select
                                value={item.flowerId}
                                onChange={(event) =>
                                  handleFlowerChange(
                                    item.id,
                                    event.target.value,
                                  )
                                }
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-400"
                              >
                                <option value="">
                                  Select flower
                                </option>

                                {activeFlowers.map(
                                  (flower) => (
                                    <option
                                      key={flower.id}
                                      value={flower.id}
                                    >
                                      {flower.name} (
                                      {flower.unit})
                                    </option>
                                  ),
                                )}
                              </select>
                            </div>

                            <div>
                              <label className="mb-1.5 block text-xs font-semibold text-slate-500">
                                Quantity
                              </label>

                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={item.quantity}
                                onChange={(event) =>
                                  updateItem(
                                    item.id,
                                    "quantity",
                                    event.target.value,
                                  )
                                }
                                placeholder="0"
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-400"
                              />
                            </div>

                            <div>
                              <label className="mb-1.5 block text-xs font-semibold text-slate-500">
                                Unit Price
                              </label>

                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={item.unitPrice}
                                onChange={(event) =>
                                  updateItem(
                                    item.id,
                                    "unitPrice",
                                    event.target.value,
                                  )
                                }
                                placeholder="₹0.00"
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-400"
                              />
                            </div>
                          </div>

                          {item.flowerId && (
                            <div className="mt-5 rounded-xl border border-slate-200 bg-white">
                              <div className="border-b border-slate-200 px-4 py-3">
                                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                                  <div>
                                    <h3 className="text-sm font-semibold text-slate-800">
                                      Farmer Allocation
                                    </h3>

                                    <p className="text-xs text-slate-400">
                                      Select the farmer receipts
                                      supplying this sale
                                    </p>
                                  </div>

                                  <div className="text-xs font-semibold">
                                    <span className="text-slate-500">
                                      Allocated:
                                    </span>{" "}
                                    <span
                                      className={
                                        allocationComplete
                                          ? "text-green-600"
                                          : "text-red-600"
                                      }
                                    >
                                      {formatQuantity(
                                        allocatedQuantity,
                                      )}{" "}
                                      /{" "}
                                      {formatQuantity(
                                        saleQuantity,
                                      )}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="p-4">
                                {availabilityLoading[
                                  item.id
                                ] ? (
                                  <div className="py-6 text-center text-sm text-slate-500">
                                    Loading farmer
                                    availability...
                                  </div>
                                ) : available.length ===
                                  0 ? (
                                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
                                    No available quantity
                                    found for this flower.
                                  </div>
                                ) : (
                                  <div className="space-y-3">
                                    {available.map(
                                      (farmer) => {
                                        const selected =
                                          item.allocations.some(
                                            (
                                              allocation,
                                            ) =>
                                              allocation.flowerReceiptItemId ===
                                              farmer.flowerReceiptItemId,
                                          );

                                        const allocation =
                                          item.allocations.find(
                                            (
                                              allocation,
                                            ) =>
                                              allocation.flowerReceiptItemId ===
                                              farmer.flowerReceiptItemId,
                                          );

                                        return (
                                          <div
                                            key={
                                              farmer.flowerReceiptItemId
                                            }
                                            className={`rounded-xl border p-3 transition ${
                                              selected
                                                ? "border-slate-400 bg-slate-50"
                                                : "border-slate-200 bg-white"
                                            }`}
                                          >
                                            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                                              <label className="flex cursor-pointer items-start gap-3">
                                                <input
                                                  type="checkbox"
                                                  checked={
                                                    selected
                                                  }
                                                  onChange={() =>
                                                    toggleAllocation(
                                                      item.id,
                                                      farmer,
                                                    )
                                                  }
                                                  className="mt-1 h-4 w-4 rounded border-slate-300"
                                                />

                                                <div>
                                                  <p className="text-sm font-semibold text-slate-800">
                                                    {
                                                      farmer
                                                        .farmer
                                                        .name
                                                    }
                                                  </p>

                                                  <p className="mt-0.5 text-xs text-slate-400">
                                                    Receipt:{" "}
                                                    {farmer.receiptDate
                                                      ? new Date(
                                                          `${farmer.receiptDate}T00:00:00`,
                                                        ).toLocaleDateString(
                                                          "en-IN",
                                                        )
                                                      : "-"}
                                                  </p>
                                                </div>
                                              </label>

                                              <div className="flex items-center gap-3">
                                                <div className="text-right">
                                                  <p className="text-xs text-slate-400">
                                                    Available
                                                  </p>

                                                  <p className="text-sm font-semibold text-slate-800">
                                                    {formatQuantity(
                                                      farmer.availableQuantity,
                                                    )}{" "}
                                                    {
                                                      farmer
                                                        .flower
                                                        .unit
                                                    }
                                                  </p>
                                                </div>

                                                {selected && (
                                                  <div className="w-28">
                                                    <label className="mb-1 block text-xs font-semibold text-slate-500">
                                                      Sale Qty
                                                    </label>

                                                    <input
                                                      type="number"
                                                      min="0"
                                                      max={farmer.availableQuantity}
                                                      step="0.01"
                                                      value={
                                                        allocation?.quantity ||
                                                        ""
                                                      }
                                                      onChange={(
                                                        event,
                                                      ) =>
                                                        updateAllocation(
                                                          item.id,
                                                          farmer.flowerReceiptItemId,
                                                          event
                                                            .target
                                                            .value,
                                                        )
                                                      }
                                                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
                                                    />
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      },
                                    )}
                                  </div>
                                )}

                                {available.length > 0 && (
                                  <div
                                    className={`mt-4 rounded-lg px-3 py-2 text-xs ${
                                      allocationComplete
                                        ? "bg-green-50 text-green-700"
                                        : "bg-amber-50 text-amber-700"
                                    }`}
                                  >
                                    {allocationComplete
                                      ? "Farmer allocation is complete."
                                      : `Allocate ${formatQuantity(
                                          Math.max(
                                            saleQuantity -
                                              allocatedQuantity,
                                            0,
                                          ),
                                        )} more ${
                                          available[0]
                                            ?.flower.unit ||
                                          ""
                                        }.`}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3">
                            <span className="text-sm text-slate-500">
                              Item Total
                            </span>

                            <span className="font-semibold text-slate-900">
                              {formatCurrency(
                                getItemTotal(item),
                              )}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <label className="mb-1.5 block text-sm font-semibold text-slate-800">
                  Notes
                </label>

                <textarea
                  value={notes}
                  onChange={(event) =>
                    setNotes(event.target.value)
                  }
                  rows={3}
                  placeholder="Optional notes about this sale..."
                  className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <div className="sticky top-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 p-5">
                  <h2 className="font-semibold text-slate-900">
                    Sale Summary
                  </h2>
                </div>

                <div className="p-5">
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">
                        Items
                      </span>

                      <span className="font-medium text-slate-800">
                        {items.length}
                      </span>
                    </div>

                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">
                        Customer
                      </span>

                      <span className="max-w-36 truncate font-medium text-slate-800">
                        {customerId
                          ? activeCustomers.find(
                              (customer) =>
                                customer.id ===
                                customerId,
                            )?.name || "Selected"
                          : "Not selected"}
                      </span>
                    </div>
                  </div>

                  <div className="my-5 border-t border-slate-200" />

                  <div className="flex items-end justify-between">
                    <span className="text-sm font-medium text-slate-500">
                      Total
                    </span>

                    <span className="text-2xl font-bold text-slate-900">
                      {formatCurrency(saleTotal)}
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="mt-6 w-full rounded-xl bg-slate-900 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving
                      ? "Creating Sale..."
                      : "Create Sale"}
                  </button>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => navigate("/sales")}
                    className="mt-2 w-full rounded-xl px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default NewSale;