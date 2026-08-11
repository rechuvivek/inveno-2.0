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
  const loadData = async () => {
    try {
      setError("");

      const [receiptData, farmerData, flowerData] = await Promise.all([
        getFlowerReceipts(),
        getFarmers(),
        getFlowers(),
      ]);

      setReceipts(receiptData);
      setFarmers(farmerData.filter((farmer) => farmer.is_active));
      setFlowers(flowerData.filter((flower) => flower.is_active));
    } catch (error) {
      console.error("Failed to load receipt data:", error);
      setError("Failed to load receipts");
    } finally {
      setLoading(false);
    }
  };

  const filteredReceipts = receipts.filter((receipt) => {
    const receiptDate = receipt.receiptDate.slice(0, 10);

    if (fromDate && receiptDate < fromDate) {
      return false;
    }

    if (toDate && receiptDate > toDate) {
      return false;
    }

    return true;
  });

  useEffect(() => {
    loadData();
  }, []);

  const resetForm = () => {
    setFarmerId("");
    setReceiptDate(new Date().toISOString().split("T")[0]);
    setNotes("");

    setItems([
      {
        flowerId: "",
        quantity: "",
      },
    ]);
  };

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
      current.filter((_, itemIndex) => itemIndex !== index),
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

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!farmerId) {
      setError("Please select a farmer");
      return;
    }

    const validItems: CreateReceiptItem[] = items.map((item) => ({
      flowerId: item.flowerId,
      quantity: Number(item.quantity),
    }));

    if (
      validItems.some(
        (item) =>
          !item.flowerId ||
          !Number.isFinite(item.quantity) ||
          item.quantity <= 0,
      )
    ) {
      setError("Please enter valid flower and quantity details");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      await createFlowerReceipt({
        farmerId,
        receiptDate,
        notes: notes.trim() || undefined,
        items: validItems,
      });

      resetForm();
      setShowModal(false);

      await loadData();
    } catch (error) {
      console.error("Failed to create receipt:", error);
      setError("Failed to create flower receipt");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Flower Receipts
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Record flowers received from farmers.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="rounded-lg bg-slate-900 px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
        >
          + New Receipt
        </button>
      </div>

      {error && (
        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}

      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-end">
          <div>
            <label className="mb-2 block text-xs font-medium text-slate-500">
              From Date
            </label>

            <input
              type="date"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-slate-500">
              To Date
            </label>

            <input
              type="date"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setFromDate("");
              setToDate("");
            }}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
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
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredReceipts.map((receipt) => (
              <div
                key={receipt.id}
                className="p-6 transition hover:bg-slate-50"
              >
                <div className="flex flex-col justify-between gap-4 md:flex-row">
                  <div>
                    <div className="flex items-center gap-3">
                      <h3 className="font-semibold text-slate-900">
                        {receipt.farmer.name}
                      </h3>

                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                        {receipt.items.length}{" "}
                        {receipt.items.length === 1 ? "item" : "items"}
                      </span>
                    </div>

                    <p className="mt-1 text-sm text-slate-400">
                      {new Date(receipt.receiptDate).toLocaleDateString(
                        "en-IN",
                      )}
                    </p>
                  </div>

                  <div className="text-sm text-slate-500">Receipt</div>
                </div>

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
                      {receipt.items.map((item) => (
                        <tr key={item.id}>
                          <td className="py-3 text-sm font-medium text-slate-700">
                            {item.flower.name}
                          </td>

                          <td className="py-3 text-right text-sm text-slate-600">
                            {item.quantity}
                          </td>

                          <td className="py-3 text-right text-sm text-slate-500">
                            {item.flower.unit}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {receipt.notes && (
                  <div className="mt-4 rounded-lg bg-slate-50 px-4 py-3">
                    <p className="text-xs font-medium text-slate-400">Notes</p>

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

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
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
                onClick={() => {
                  resetForm();
                  setShowModal(false);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="space-y-6 px-6 py-6">
                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Farmer
                    </label>

                    <select
                      value={farmerId}
                      onChange={(event) => setFarmerId(event.target.value)}
                      required
                      className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
                    >
                      <option value="">Select farmer</option>

                      {farmers.map((farmer) => (
                        <option key={farmer.id} value={farmer.id}>
                          {farmer.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Receipt Date
                    </label>

                    <input
                      type="date"
                      value={receiptDate}
                      onChange={(event) => setReceiptDate(event.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-800">
                        Flower Items
                      </h3>

                      <p className="mt-1 text-xs text-slate-400">
                        Add the flowers and quantities received.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={addItem}
                      className="text-sm font-medium text-slate-700 hover:text-slate-900"
                    >
                      + Add Flower
                    </button>
                  </div>

                  <div className="space-y-3">
                    {items.map((item, index) => (
                      <div key={index} className="flex gap-3">
                        <select
                          value={item.flowerId}
                          onChange={(event) =>
                            updateItem(index, "flowerId", event.target.value)
                          }
                          className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
                        >
                          <option value="">Select flower</option>

                          {flowers.map((flower) => (
                            <option key={flower.id} value={flower.id}>
                              {flower.name}
                            </option>
                          ))}
                        </select>

                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={item.quantity}
                          onChange={(event) =>
                            updateItem(index, "quantity", event.target.value)
                          }
                          placeholder="Quantity"
                          className="w-32 rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
                        />

                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            className="rounded-lg px-3 text-slate-400 transition hover:bg-red-50 hover:text-red-500"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Notes
                  </label>

                  <textarea
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Optional notes"
                    rows={3}
                    className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setShowModal(false);
                  }}
                  disabled={submitting}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? "Creating..." : "Create Receipt"}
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
