import { useEffect, useState } from "react";

import {
  createFlowerReceipt,
  getFlowerReceipts,
} from "../../services/flowerReceiptService";

import type {
  FlowerReceipt,
  CreateReceiptItem,
} from "../../services/flowerReceiptService";

import { getFarmers } from "../../services/farmerService";
import type { Farmer } from "../../services/farmerService";

import { getFlowers } from "../../services/flowerService";
import type { Flower } from "../../services/flowerService";

interface ReceiptFormItem {
  flowerId: string;
  quantity: string;
}

const Receipts = () => {
  const [receipts, setReceipts] = useState<FlowerReceipt[]>([]);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [flowers, setFlowers] = useState<Flower[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [farmerId, setFarmerId] = useState("");

  const [receiptDate, setReceiptDate] = useState(
    new Date().toISOString().split("T")[0],
  );

  const [notes, setNotes] = useState("");

  const [items, setItems] = useState<ReceiptFormItem[]>([
    {
      flowerId: "",
      quantity: "",
    },
  ]);

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  /* =====================================================
     LOAD DATA
  ===================================================== */

  const loadData = async () => {
    try {
      setError("");
      setLoading(true);

      const [receiptData, farmerData, flowerData] = await Promise.all([
        getFlowerReceipts(),
        getFarmers(),
        getFlowers(),
      ]);

      setReceipts(receiptData);

      setFarmers(
        farmerData.filter((farmer) => farmer.is_active),
      );

      setFlowers(
        flowerData.filter((flower) => flower.is_active),
      );
    } catch (err) {
      console.error("Failed to load receipt data:", err);

      setError("Failed to load flower receipts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  /* =====================================================
     FILTER
  ===================================================== */

  const filteredReceipts = receipts.filter((receipt) => {
    const date = receipt.receiptDate.slice(0, 10);

    if (fromDate && date < fromDate) {
      return false;
    }

    if (toDate && date > toDate) {
      return false;
    }

    return true;
  });

  /* =====================================================
     FORM
  ===================================================== */

  const resetForm = () => {
    setFarmerId("");

    setReceiptDate(
      new Date().toISOString().split("T")[0],
    );

    setNotes("");

    setItems([
      {
        flowerId: "",
        quantity: "",
      },
    ]);
  };

  const openModal = () => {
    resetForm();
    setError("");
    setShowModal(true);
  };

  const closeModal = () => {
    if (submitting) {
      return;
    }

    resetForm();
    setShowModal(false);
    setError("");
  };

  /* =====================================================
     ITEMS
  ===================================================== */

  const addItem = () => {
    setItems((current) => [
      ...current,
      {
        flowerId: "",
        quantity: "",
      },
    ]);
  };

  const removeItem = (index: number) => {
    setItems((current) =>
      current.filter(
        (_, itemIndex) => itemIndex !== index,
      ),
    );
  };

  const updateItem = (
    index: number,
    field: keyof ReceiptFormItem,
    value: string,
  ) => {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              [field]: value,
            }
          : item,
      ),
    );
  };

  /* =====================================================
     CREATE RECEIPT
  ===================================================== */

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setError("");

    if (!farmerId) {
      setError("Please select a farmer.");
      return;
    }

    if (!receiptDate) {
      setError("Please select a receipt date.");
      return;
    }

    /*
     * Validate items before converting them.
     */
    const hasInvalidItem = items.some((item) => {
      const quantity = Number(item.quantity);

      return (
        !item.flowerId ||
        !Number.isFinite(quantity) ||
        quantity <= 0
      );
    });

    if (hasInvalidItem) {
      setError(
        "Please select a flower and enter a valid quantity for every item.",
      );
      return;
    }

    /*
     * Prevent the same flower from being added twice
     * in the same receipt.
     */
    const flowerIds = items.map(
      (item) => item.flowerId,
    );

    const hasDuplicateFlower =
      new Set(flowerIds).size !== flowerIds.length;

    if (hasDuplicateFlower) {
      setError(
        "The same flower cannot be added twice to the same receipt.",
      );
      return;
    }

    const validItems: CreateReceiptItem[] =
      items.map((item) => ({
        flowerId: item.flowerId,
        quantity: Number(item.quantity),
      }));

    try {
      setSubmitting(true);

      await createFlowerReceipt({
        farmerId,
        receiptDate,
        notes: notes.trim() || undefined,
        items: validItems,
      });

      resetForm();
      setShowModal(false);

      await loadData();
    } catch (err: any) {
      console.error(
        "Failed to create flower receipt:",
        err,
      );

      const message =
        err?.response?.data?.message;

      setError(
        message ||
          "Failed to create flower receipt.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  /* =====================================================
     FORMATTERS
  ===================================================== */

  const formatDate = (value: string) => {
    if (!value) {
      return "—";
    }

    return new Date(value).toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      },
    );
  };

  /* =====================================================
     PAGE
  ===================================================== */

  return (
    <div>
      {/* =================================================
          HEADER
      ================================================= */}

      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Flower Receipts
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Record flowers received from farmers.
          </p>
        </div>

        <button
          type="button"
          onClick={openModal}
          className="rounded-lg bg-slate-900 px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
        >
          + New Receipt
        </button>
      </div>

      {/* =================================================
          ERROR
      ================================================= */}

      {error && (
        <div className="mb-5 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            className="ml-4 text-red-400 hover:text-red-600"
          >
            ×
          </button>
        </div>
      )}

      {/* =================================================
          DATE FILTER
      ================================================= */}

      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-end">
          <div>
            <label className="mb-2 block text-xs font-medium text-slate-500">
              From Date
            </label>

            <input
              type="date"
              value={fromDate}
              onChange={(event) =>
                setFromDate(event.target.value)
              }
              className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-slate-500">
              To Date
            </label>

            <input
              type="date"
              value={toDate}
              onChange={(event) =>
                setToDate(event.target.value)
              }
              className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setFromDate("");
              setToDate("");
            }}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Clear
          </button>

          <div className="md:ml-auto">
            <p className="text-sm text-slate-500">
              Showing{" "}
              <span className="font-semibold text-slate-800">
                {filteredReceipts.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-slate-800">
                {receipts.length}
              </span>{" "}
              receipts
            </p>
          </div>
        </div>
      </div>

      {/* =================================================
          RECEIPTS
      ================================================= */}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading receipts...
          </div>
        ) : filteredReceipts.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              R
            </div>

            <p className="mt-4 font-medium text-slate-700">
              {receipts.length === 0
                ? "No receipts found"
                : "No receipts match the selected dates"}
            </p>

            <p className="mt-1 text-sm text-slate-400">
              {receipts.length === 0
                ? "Create your first flower receipt."
                : "Try changing the date range."}
            </p>

            {receipts.length === 0 && (
              <button
                type="button"
                onClick={openModal}
                className="mt-5 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
              >
                + Create Receipt
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredReceipts.map((receipt) => (
              <div
                key={receipt.id}
                className="p-6 transition hover:bg-slate-50"
              >
                {/* Receipt Header */}

                <div className="flex flex-col justify-between gap-4 md:flex-row">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="font-semibold text-slate-900">
                        {receipt.farmer.name}
                      </h3>

                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                        {receipt.items.length}{" "}
                        {receipt.items.length === 1
                          ? "item"
                          : "items"}
                      </span>
                    </div>

                    <p className="mt-1 text-sm text-slate-400">
                      {formatDate(
                        receipt.receiptDate,
                      )}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Receipt
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      #{receipt.id.slice(0, 8)}
                    </p>
                  </div>
                </div>

                {/* Items */}

                <div className="mt-5 overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className="pb-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Flower
                        </th>

                        <th className="pb-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Quantity
                        </th>

                        <th className="pb-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Unit
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {receipt.items.map(
                        (item) => (
                          <tr
                            key={item.id}
                            className="border-b border-slate-50 last:border-0"
                          >
                            <td className="py-3 text-sm font-medium text-slate-700">
                              {item.flower.name}
                            </td>

                            <td className="py-3 text-right text-sm font-medium text-slate-700">
                              {Number(
                                item.quantity,
                              ).toLocaleString(
                                "en-IN",
                                {
                                  maximumFractionDigits: 3,
                                },
                              )}
                            </td>

                            <td className="py-3 text-right text-sm text-slate-500">
                              {item.flower.unit}
                            </td>
                          </tr>
                        ),
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Notes */}

                {receipt.notes && (
                  <div className="mt-4 rounded-lg bg-slate-50 px-4 py-3">
                    <p className="text-xs font-medium text-slate-400">
                      Notes
                    </p>

                    <p className="mt-1 text-sm text-slate-600">
                      {receipt.notes}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* =================================================
          CREATE RECEIPT MODAL
      ================================================= */}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
            {/* Header */}

            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  New Flower Receipt
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Record flowers received from a farmer.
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
              <div className="space-y-6 px-6 py-6">
                {/* Farmer + Date */}

                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Farmer
                    </label>

                    <select
                      value={farmerId}
                      onChange={(event) =>
                        setFarmerId(
                          event.target.value,
                        )
                      }
                      required
                      disabled={submitting}
                      className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200 disabled:bg-slate-100"
                    >
                      <option value="">
                        Select farmer
                      </option>

                      {farmers.map(
                        (farmer) => (
                          <option
                            key={farmer.id}
                            value={farmer.id}
                          >
                            {farmer.name}
                          </option>
                        ),
                      )}
                    </select>

                    {farmers.length === 0 && (
                      <p className="mt-2 text-xs text-amber-600">
                        No active farmers available.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Receipt Date
                    </label>

                    <input
                      type="date"
                      value={receiptDate}
                      onChange={(event) =>
                        setReceiptDate(
                          event.target.value,
                        )
                      }
                      required
                      disabled={submitting}
                      className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200 disabled:bg-slate-100"
                    />
                  </div>
                </div>

                {/* Architecture Explanation */}

                <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3">
                  <p className="text-xs font-semibold text-blue-700">
                    Stock Receipt
                  </p>

                  <p className="mt-1 text-xs leading-5 text-blue-600">
                    This receipt records only the flowers
                    and quantities received from the farmer.
                    The farmer&apos;s amount is calculated
                    later from the actual sale price and
                    the 10% commission.
                  </p>
                </div>

                {/* Flower Items */}

                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-800">
                        Flower Items
                      </h3>

                      <p className="mt-1 text-xs text-slate-400">
                        Add flowers and quantities received.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={addItem}
                      disabled={submitting}
                      className="text-sm font-medium text-slate-700 transition hover:text-slate-900 disabled:opacity-50"
                    >
                      + Add Flower
                    </button>
                  </div>

                  <div className="space-y-3">
                    {items.map(
                      (item, index) => (
                        <div
                          key={index}
                          className="flex gap-3"
                        >
                          <select
                            value={
                              item.flowerId
                            }
                            onChange={(
                              event,
                            ) =>
                              updateItem(
                                index,
                                "flowerId",
                                event.target
                                  .value,
                              )
                            }
                            disabled={
                              submitting
                            }
                            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200 disabled:bg-slate-100"
                          >
                            <option value="">
                              Select flower
                            </option>

                            {flowers.map(
                              (
                                flower,
                              ) => (
                                <option
                                  key={
                                    flower.id
                                  }
                                  value={
                                    flower.id
                                  }
                                >
                                  {
                                    flower.name
                                  }
                                </option>
                              ),
                            )}
                          </select>

                          <input
                            type="number"
                            min="0.001"
                            step="0.001"
                            value={
                              item.quantity
                            }
                            onChange={(
                              event,
                            ) =>
                              updateItem(
                                index,
                                "quantity",
                                event.target
                                  .value,
                              )
                            }
                            placeholder="Quantity"
                            disabled={
                              submitting
                            }
                            className="w-32 rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200 disabled:bg-slate-100"
                          />

                          {items.length >
                            1 && (
                            <button
                              type="button"
                              onClick={() =>
                                removeItem(
                                  index,
                                )
                              }
                              disabled={
                                submitting
                              }
                              className="rounded-lg px-3 text-slate-400 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      ),
                    )}
                  </div>
                </div>

                {/* Notes */}

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Notes
                  </label>

                  <textarea
                    value={notes}
                    onChange={(event) =>
                      setNotes(
                        event.target.value,
                      )
                    }
                    placeholder="Optional notes..."
                    rows={3}
                    disabled={submitting}
                    className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200 disabled:bg-slate-100"
                  />
                </div>
              </div>

              {/* Footer */}

              <div className="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={submitting}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    submitting ||
                    !farmerId ||
                    farmers.length === 0
                  }
                  className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting
                    ? "Creating..."
                    : "Create Receipt"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Receipts;