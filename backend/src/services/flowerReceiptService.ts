import pool from "../db/index.js";

export interface CreateReceiptItem {
  flowerId: string;
  quantity: number;
}

export interface CreateFlowerReceiptData {
  farmerId: string;
  receiptDate?: string;
  notes?: string;
  items: CreateReceiptItem[];
}

export const createFlowerReceipt = async (
  data: CreateFlowerReceiptData
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const receiptResult = await client.query(
      `
        insert into flower_receipts
          (farmer_id, receipt_date, notes)
        values
          ($1, coalesce($2, current_date), $3)
        returning id, farmer_id, receipt_date, notes, created_at, updated_at
      `,
      [data.farmerId, data.receiptDate ?? null, data.notes ?? null]
    );

    const receipt = receiptResult.rows[0];

    const items = [];

    for (const item of data.items) {
      const itemResult = await client.query(
        `
          insert into flower_receipt_items
            (receipt_id, flower_id, quantity)
          values
            ($1, $2, $3)
          returning id, receipt_id, flower_id, quantity, created_at
        `,
        [receipt.id, item.flowerId, item.quantity]
      );

      items.push(itemResult.rows[0]);
    }

    await client.query("COMMIT");

    return {
      receipt,
      items,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const getAllFlowerReceipts = async () => {
  const result = await pool.query(`
    SELECT
      fr.id AS receipt_id,
      fr.receipt_date,
      fr.notes,

      f.id AS farmer_id,
      f.name AS farmer_name,

      fri.id AS item_id,
      fri.quantity,

      fl.id AS flower_id,
      fl.name AS flower_name,
      fl.unit AS flower_unit

    FROM flower_receipts fr

    JOIN farmers f
      ON fr.farmer_id = f.id

    JOIN flower_receipt_items fri
      ON fr.id = fri.receipt_id

    JOIN flowers fl
      ON fri.flower_id = fl.id

    ORDER BY fr.receipt_date DESC, fr.created_at DESC, fri.created_at ASC
  `);

  const receipts = new Map();

  for (const row of result.rows) {
    if (!receipts.has(row.receipt_id)) {
      receipts.set(row.receipt_id, {
        id: row.receipt_id,
        receiptDate: row.receipt_date,
        notes: row.notes,
        farmer: {
          id: row.farmer_id,
          name: row.farmer_name,
        },
        items: [],
      });
    }

    receipts.get(row.receipt_id).items.push({
      id: row.item_id,
      flower: {
        id: row.flower_id,
        name: row.flower_name,
        unit: row.flower_unit,
      },
      quantity: row.quantity,
    });
  }

  return Array.from(receipts.values());
};

export const getFlowerReceiptById = async (id: string) => {
  const result = await pool.query(
    `
      SELECT
        fr.id AS receipt_id,
        fr.receipt_date,
        fr.notes,

        f.id AS farmer_id,
        f.name AS farmer_name,

        fri.id AS item_id,
        fri.quantity,

        fl.id AS flower_id,
        fl.name AS flower_name,
        fl.unit AS flower_unit

      FROM flower_receipts fr

      JOIN farmers f
        ON fr.farmer_id = f.id

      JOIN flower_receipt_items fri
        ON fr.id = fri.receipt_id

      JOIN flowers fl
        ON fri.flower_id = fl.id

      WHERE fr.id = $1

      ORDER BY fri.created_at ASC
    `,
    [id]
  );

  if (result.rows.length === 0) {
    return null;
  }

  const firstRow = result.rows[0];

  return {
    id: firstRow.receipt_id,
    receiptDate: firstRow.receipt_date,
    notes: firstRow.notes,
    farmer: {
      id: firstRow.farmer_id,
      name: firstRow.farmer_name,
    },
    items: result.rows.map((row) => ({
      id: row.item_id,
      flower: {
        id: row.flower_id,
        name: row.flower_name,
        unit: row.flower_unit,
      },
      quantity: row.quantity,
    })),
  };
};