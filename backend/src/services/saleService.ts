import pool from "../db/index.js";

export interface SaleItemAllocation {
  flowerReceiptItemId: string;
  quantity: number;
}

export interface CreateSaleItem {
  flowerId: string;
  quantity: number;
  unitPrice: number;
  allocations: SaleItemAllocation[];
}

export interface CreateSaleData {
  customerId: string;
  saleDate?: string;
  notes?: string;
  items: CreateSaleItem[];
}

export interface GetSalesFilters {
  date?: string;
  from?: string;
  to?: string;
  customerId?: string;
}

export const createSale = async (data: CreateSaleData) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    if (!data.items || data.items.length === 0) {
      throw new Error("SALE_HAS_NO_ITEMS");
    }

    const customerResult = await client.query(
      `
        SELECT id
        FROM customers
        WHERE id = $1
          AND is_active = true
      `,
      [data.customerId],
    );

    if (customerResult.rows.length === 0) {
      throw new Error("CUSTOMER_NOT_FOUND");
    }

    for (const item of data.items) {
      if (
        !item.flowerId ||
        typeof item.flowerId !== "string" ||
        !Number.isFinite(item.quantity) ||
        item.quantity <= 0 ||
        !Number.isFinite(item.unitPrice) ||
        item.unitPrice < 0
      ) {
        throw new Error("INVALID_SALE_ITEM");
      }

      const flowerResult = await client.query(
        `
          SELECT id
          FROM flowers
          WHERE id = $1
            AND is_active = true
        `,
        [item.flowerId],
      );

      if (flowerResult.rows.length === 0) {
        throw new Error("FLOWER_NOT_FOUND");
      }

      if (!Array.isArray(item.allocations) || item.allocations.length === 0) {
        throw new Error("SALE_ITEM_HAS_NO_FARMER_ALLOCATION");
      }

      let allocatedQuantity = 0;

      const allocationMap = new Map<string, number>();

      for (const allocation of item.allocations) {
        if (
          !allocation.flowerReceiptItemId ||
          typeof allocation.flowerReceiptItemId !== "string" ||
          !Number.isFinite(allocation.quantity) ||
          allocation.quantity <= 0
        ) {
          throw new Error("INVALID_FARMER_ALLOCATION");
        }

        if (allocationMap.has(allocation.flowerReceiptItemId)) {
          throw new Error("DUPLICATE_FARMER_ALLOCATION");
        }

        allocationMap.set(
          allocation.flowerReceiptItemId,
          allocation.quantity,
        );

        allocatedQuantity += allocation.quantity;
      }

      if (Math.abs(allocatedQuantity - item.quantity) > 0.000001) {
        throw new Error("ALLOCATION_QUANTITY_MISMATCH");
      }

      for (const allocation of item.allocations) {
        const receiptItemResult = await client.query(
          `
            SELECT
              fri.id,
              fri.flower_id,
              fri.quantity,
              fr.id AS receipt_id,
              fr.farmer_id,
              f.name AS farmer_name

            FROM flower_receipt_items fri

            JOIN flower_receipts fr
              ON fr.id = fri.receipt_id

            JOIN farmers f
              ON f.id = fr.farmer_id

            WHERE fri.id = $1

            FOR UPDATE
          `,
          [allocation.flowerReceiptItemId],
        );

        if (receiptItemResult.rows.length === 0) {
          throw new Error("FLOWER_RECEIPT_ITEM_NOT_FOUND");
        }

        const receiptItem = receiptItemResult.rows[0];

        if (receiptItem.flower_id !== item.flowerId) {
          throw new Error("ALLOCATION_FLOWER_MISMATCH");
        }

        const allocatedResult = await client.query(
          `
            SELECT
              COALESCE(
                SUM(quantity),
                0
              ) AS allocated_quantity

            FROM sale_item_allocations

            WHERE flower_receipt_item_id = $1
          `,
          [allocation.flowerReceiptItemId],
        );

        const alreadyAllocated = Number(
          allocatedResult.rows[0].allocated_quantity,
        );

        const receivedQuantity = Number(receiptItem.quantity);

        const availableQuantity =
          receivedQuantity - alreadyAllocated;

        if (allocation.quantity > availableQuantity) {
          throw new Error("INSUFFICIENT_FARMER_QUANTITY");
        }
      }
    }

    const saleResult = await client.query(
      `
        INSERT INTO sales
          (
            customer_id,
            sale_date,
            notes
          )
        VALUES
          (
            $1,
            COALESCE($2, CURRENT_DATE),
            $3
          )
        RETURNING
          id,
          customer_id,
          sale_date,
          notes,
          created_at,
          updated_at
      `,
      [
        data.customerId,
        data.saleDate ?? null,
        data.notes ?? null,
      ],
    );

    const sale = saleResult.rows[0];

    const items = [];

    for (const item of data.items) {
      const itemResult = await client.query(
        `
          INSERT INTO sale_items
            (
              sale_id,
              flower_id,
              quantity,
              unit_price
            )
          VALUES
            (
              $1,
              $2,
              $3,
              $4
            )
          RETURNING
            id,
            sale_id,
            flower_id,
            quantity,
            unit_price,
            created_at
        `,
        [
          sale.id,
          item.flowerId,
          item.quantity,
          item.unitPrice,
        ],
      );

      const saleItem = itemResult.rows[0];

      const allocations = [];

      for (const allocation of item.allocations) {
        const allocationResult = await client.query(
          `
            INSERT INTO sale_item_allocations
              (
                sale_item_id,
                flower_receipt_item_id,
                quantity
              )
            VALUES
              (
                $1,
                $2,
                $3
              )
            RETURNING
              id,
              sale_item_id,
              flower_receipt_item_id,
              quantity,
              created_at
          `,
          [
            saleItem.id,
            allocation.flowerReceiptItemId,
            allocation.quantity,
          ],
        );

        allocations.push(allocationResult.rows[0]);
      }

      items.push({
        ...saleItem,
        allocations,
      });
    }

    const saleTotal = items.reduce(
      (total, item) => {
        return (
          total +
          Number(item.quantity) *
            Number(item.unit_price)
        );
      },
      0,
    );

    await client.query("COMMIT");

    return {
      sale,
      items,
      saleTotal,
      paidAmount: 0,
      remainingAmount: saleTotal,
      paymentStatus: "unpaid",
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const getAllSales = async (
  filters: GetSalesFilters = {},
) => {
  const values: unknown[] = [];
  const conditions: string[] = [];

  let parameterIndex = 1;

  if (filters.date) {
    conditions.push(
      `s.sale_date = $${parameterIndex}`,
    );

    values.push(filters.date);
    parameterIndex++;
  }

  if (filters.from) {
    conditions.push(
      `s.sale_date >= $${parameterIndex}`,
    );

    values.push(filters.from);
    parameterIndex++;
  }

  if (filters.to) {
    conditions.push(
      `s.sale_date <= $${parameterIndex}`,
    );

    values.push(filters.to);
    parameterIndex++;
  }

  if (filters.customerId) {
    conditions.push(
      `s.customer_id = $${parameterIndex}`,
    );

    values.push(filters.customerId);
    parameterIndex++;
  }

  const whereClause =
    conditions.length > 0
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

  const result = await pool.query(
    `
      SELECT
        s.id AS sale_id,
        s.sale_date,
        s.notes,

        c.id AS customer_id,
        c.name AS customer_name,
        c.phone AS customer_phone,

        si.id AS item_id,
        si.quantity,
        si.unit_price,

        f.id AS flower_id,
        f.name AS flower_name,
        f.unit AS flower_unit,

        COALESCE(
          (
            SELECT SUM(
              si2.quantity *
              si2.unit_price
            )
            FROM sale_items si2
            WHERE si2.sale_id = s.id
          ),
          0
        ) AS sale_total,

        COALESCE(
          (
            SELECT SUM(
              p.amount
            )
            FROM payments p
            WHERE p.sale_id = s.id
              AND p.payment_method IN ('cash', 'online')
          ),
          0
        ) AS paid_amount

      FROM sales s

      JOIN customers c
        ON s.customer_id = c.id

      JOIN sale_items si
        ON s.id = si.sale_id

      JOIN flowers f
        ON si.flower_id = f.id

      ${whereClause}

      ORDER BY
        s.sale_date DESC,
        s.created_at DESC,
        si.created_at ASC
    `,
    values,
  );

  const allocationResult = await pool.query(
    `
      SELECT
        sia.id,
        sia.sale_item_id,
        sia.flower_receipt_item_id,
        sia.quantity,

        fr.id AS receipt_id,
        fr.receipt_date,

        farmer.id AS farmer_id,
        farmer.name AS farmer_name

      FROM sale_item_allocations sia

      JOIN flower_receipt_items fri
        ON fri.id = sia.flower_receipt_item_id

      JOIN flower_receipts fr
        ON fr.id = fri.receipt_id

      JOIN farmers farmer
        ON farmer.id = fr.farmer_id

      WHERE sia.sale_item_id = ANY($1::uuid[])

      ORDER BY
        sia.created_at ASC
    `,
    [result.rows.map((row) => row.item_id)],
  );

  const allocationsByItem = new Map<string, any[]>();

  for (const row of allocationResult.rows) {
    if (!allocationsByItem.has(row.sale_item_id)) {
      allocationsByItem.set(row.sale_item_id, []);
    }

    allocationsByItem.get(row.sale_item_id)!.push({
      id: row.id,

      flowerReceiptItemId:
        row.flower_receipt_item_id,

      receiptId: row.receipt_id,

      receiptDate: row.receipt_date,

      farmer: {
        id: row.farmer_id,
        name: row.farmer_name,
      },

      quantity: Number(row.quantity),
    });
  }

  const sales = new Map<string, any>();

  for (const row of result.rows) {
    if (!sales.has(row.sale_id)) {
      const saleTotal = Number(row.sale_total);

      const paidAmount = Number(row.paid_amount);

      const remainingAmount = Math.max(
        saleTotal - paidAmount,
        0,
      );

      let paymentStatus:
        | "paid"
        | "partial"
        | "unpaid";

      if (remainingAmount === 0) {
        paymentStatus = "paid";
      } else if (paidAmount > 0) {
        paymentStatus = "partial";
      } else {
        paymentStatus = "unpaid";
      }

      sales.set(row.sale_id, {
        id: row.sale_id,

        saleDate: row.sale_date,

        notes: row.notes,

        customer: {
          id: row.customer_id,
          name: row.customer_name,
          phone: row.customer_phone,
        },

        saleTotal,

        paidAmount,

        remainingAmount,

        paymentStatus,

        items: [],
      });
    }

    sales.get(row.sale_id).items.push({
      id: row.item_id,

      flower: {
        id: row.flower_id,
        name: row.flower_name,
        unit: row.flower_unit,
      },

      quantity: Number(row.quantity),

      unitPrice: Number(row.unit_price),

      itemTotal:
        Number(row.quantity) *
        Number(row.unit_price),

      allocations:
        allocationsByItem.get(row.item_id) ?? [],
    });
  }

  return Array.from(sales.values());
};

export const getSaleById = async (id: string) => {
  const saleResult = await pool.query(
    `
      SELECT
        s.id AS sale_id,
        s.sale_date,
        s.notes,

        c.id AS customer_id,
        c.name AS customer_name,
        c.phone AS customer_phone

      FROM sales s

      JOIN customers c
        ON s.customer_id = c.id

      WHERE s.id = $1
    `,
    [id],
  );

  if (saleResult.rows.length === 0) {
    return null;
  }

  const saleRow = saleResult.rows[0];

  const itemsResult = await pool.query(
    `
      SELECT
        si.id AS item_id,
        si.quantity,
        si.unit_price,

        f.id AS flower_id,
        f.name AS flower_name,
        f.unit AS flower_unit

      FROM sale_items si

      JOIN flowers f
        ON si.flower_id = f.id

      WHERE si.sale_id = $1

      ORDER BY
        si.created_at ASC
    `,
    [id],
  );

  const allocationsResult = await pool.query(
    `
      SELECT
        sia.id,
        sia.sale_item_id,
        sia.flower_receipt_item_id,
        sia.quantity,

        fr.id AS receipt_id,
        fr.receipt_date,

        farmer.id AS farmer_id,
        farmer.name AS farmer_name

      FROM sale_item_allocations sia

      JOIN flower_receipt_items fri
        ON fri.id = sia.flower_receipt_item_id

      JOIN flower_receipts fr
        ON fr.id = fri.receipt_id

      JOIN farmers farmer
        ON farmer.id = fr.farmer_id

      JOIN sale_items si
        ON si.id = sia.sale_item_id

      WHERE si.sale_id = $1

      ORDER BY
        sia.created_at ASC
    `,
    [id],
  );

  const allocationsByItem = new Map<string, any[]>();

  for (const row of allocationsResult.rows) {
    if (!allocationsByItem.has(row.sale_item_id)) {
      allocationsByItem.set(row.sale_item_id, []);
    }

    allocationsByItem.get(row.sale_item_id)!.push({
      id: row.id,

      flowerReceiptItemId:
        row.flower_receipt_item_id,

      receiptId: row.receipt_id,

      receiptDate: row.receipt_date,

      farmer: {
        id: row.farmer_id,
        name: row.farmer_name,
      },

      quantity: Number(row.quantity),
    });
  }

  const paymentsResult = await pool.query(
    `
      SELECT
        id,
        sale_id,
        payment_method,
        amount,
        payment_date,
        notes,
        created_at,
        updated_at

      FROM payments

      WHERE sale_id = $1

      ORDER BY
        payment_date ASC,
        created_at ASC
    `,
    [id],
  );

  const items = itemsResult.rows.map((row) => {
    const quantity = Number(row.quantity);

    const unitPrice = Number(row.unit_price);

    return {
      id: row.item_id,

      flower: {
        id: row.flower_id,
        name: row.flower_name,
        unit: row.flower_unit,
      },

      quantity,

      unitPrice,

      itemTotal: quantity * unitPrice,

      allocations:
        allocationsByItem.get(row.item_id) ?? [],
    };
  });

  const saleTotal = items.reduce(
    (total, item) =>
      total + item.itemTotal,
    0,
  );

  const payments = paymentsResult.rows.map(
    (payment) => ({
      id: payment.id,

      saleId: payment.sale_id,

      paymentMethod:
        payment.payment_method,

      amount: Number(payment.amount),

      paymentDate:
        payment.payment_date,

      notes: payment.notes,

      createdAt:
        payment.created_at,

      updatedAt:
        payment.updated_at,
    }),
  );

  const paidAmount = payments
    .filter(
      (payment) =>
        payment.paymentMethod === "cash" ||
        payment.paymentMethod === "online",
    )
    .reduce(
      (total, payment) =>
        total + payment.amount,
      0,
    );

  const remainingAmount = Math.max(
    saleTotal - paidAmount,
    0,
  );

  let paymentStatus:
    | "paid"
    | "partial"
    | "unpaid";

  if (remainingAmount === 0) {
    paymentStatus = "paid";
  } else if (paidAmount > 0) {
    paymentStatus = "partial";
  } else {
    paymentStatus = "unpaid";
  }

  return {
    id: saleRow.sale_id,

    saleDate: saleRow.sale_date,

    notes: saleRow.notes,

    customer: {
      id: saleRow.customer_id,

      name: saleRow.customer_name,

      phone: saleRow.customer_phone,
    },

    items,

    saleTotal,

    paidAmount,

    remainingAmount,

    paymentStatus,

    payments,
  };
};

export const getAvailableFarmerQuantity = async (
  flowerId: string,
) => {
  const flowerResult = await pool.query(
    `
      SELECT id
      FROM flowers
      WHERE id = $1
    `,
    [flowerId],
  );

  if (flowerResult.rows.length === 0) {
    throw new Error("FLOWER_NOT_FOUND");
  }

  const result = await pool.query(
    `
      SELECT
        fri.id AS flower_receipt_item_id,
        fr.id AS receipt_id,
        fr.receipt_date,

        farmer.id AS farmer_id,
        farmer.name AS farmer_name,

        fl.id AS flower_id,
        fl.name AS flower_name,
        fl.unit AS flower_unit,

        fri.quantity AS received_quantity,

        COALESCE(
          (
            SELECT SUM(sia.quantity)
            FROM sale_item_allocations sia

            JOIN sale_items si
              ON si.id = sia.sale_item_id

            JOIN sales s
              ON s.id = si.sale_id

            WHERE sia.flower_receipt_item_id = fri.id
          ),
          0
        ) AS allocated_quantity

      FROM flower_receipt_items fri

      JOIN flower_receipts fr
        ON fr.id = fri.receipt_id

      JOIN farmers farmer
        ON farmer.id = fr.farmer_id

      JOIN flowers fl
        ON fl.id = fri.flower_id

      WHERE fri.flower_id = $1
        AND farmer.is_active = true
        AND fl.is_active = true

      ORDER BY
        fr.receipt_date ASC,
        fr.created_at ASC
    `,
    [flowerId],
  );

  return result.rows
    .map((row) => {
      const receivedQuantity =
        Number(row.received_quantity);

      const allocatedQuantity =
        Number(row.allocated_quantity);

      const availableQuantity =
        receivedQuantity -
        allocatedQuantity;

      return {
        flowerReceiptItemId:
          row.flower_receipt_item_id,

        receiptId:
          row.receipt_id,

        receiptDate:
          row.receipt_date,

        farmer: {
          id: row.farmer_id,
          name: row.farmer_name,
        },

        flower: {
          id: row.flower_id,
          name: row.flower_name,
          unit: row.flower_unit,
        },

        receivedQuantity,

        allocatedQuantity,

        availableQuantity,
      };
    })
    .filter(
      (row) =>
        row.availableQuantity > 0,
    );
};