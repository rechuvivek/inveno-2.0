import pool from "../db/index.js";

export interface CreateSaleItem {
  flowerId: string;
  quantity: number;
  unitPrice: number;
}

export interface CreateSaleData {
  customerId: string;
  saleDate?: string;
  notes?: string;
  items: CreateSaleItem[];
}

export const createSale = async (data: CreateSaleData) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const saleResult = await client.query(
      `
        insert into sales
          (customer_id, sale_date, notes)
        values
          ($1, coalesce($2, current_date), $3)
        returning id, customer_id, sale_date, notes, created_at, updated_at
      `,
      [data.customerId, data.saleDate ?? null, data.notes ?? null]
    );

    const sale = saleResult.rows[0];

    const items = [];

    for (const item of data.items) {
      const itemResult = await client.query(
        `
          insert into sale_items
            (sale_id, flower_id, quantity, unit_price)
          values
            ($1, $2, $3, $4)
          returning id, sale_id, flower_id, quantity, unit_price, created_at
        `,
        [
          sale.id,
          item.flowerId,
          item.quantity,
          item.unitPrice,
        ]
      );

      items.push(itemResult.rows[0]);
    }

    await client.query("COMMIT");

    return {
      sale,
      items,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};


export const getAllSales = async () => {
  const result = await pool.query(`
    select
      s.id as sale_id,
      s.sale_date,
      s.notes,

      c.id as customer_id,
      c.name as customer_name,

      si.id as item_id,
      si.quantity,
      si.unit_price,

      f.id as flower_id,
      f.name as flower_name,
      f.unit as flower_unit

    from sales s

    join customers c
      on s.customer_id = c.id

    join sale_items si
      on s.id = si.sale_id

    join flowers f
      on si.flower_id = f.id

    order by s.sale_date desc, s.created_at desc, si.created_at asc
  `);

  const sales = new Map();

  for (const row of result.rows) {
    if (!sales.has(row.sale_id)) {
      sales.set(row.sale_id, {
        id: row.sale_id,
        saleDate: row.sale_date,
        notes: row.notes,
        customer: {
          id: row.customer_id,
          name: row.customer_name,
        },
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
      quantity: row.quantity,
      unitPrice: row.unit_price,
    });
  }

  return Array.from(sales.values());
};

export const getSaleById = async (id: string) => {
  const result = await pool.query(
    `
      SELECT
        s.id AS sale_id,
        s.sale_date,
        s.notes,

        c.id AS customer_id,
        c.name AS customer_name,

        si.id AS item_id,
        si.quantity,
        si.unit_price,

        f.id AS flower_id,
        f.name AS flower_name,
        f.unit AS flower_unit

      FROM sales s

      JOIN customers c
        ON s.customer_id = c.id

      JOIN sale_items si
        ON s.id = si.sale_id

      JOIN flowers f
        ON si.flower_id = f.id

      WHERE s.id = $1

      ORDER BY si.created_at ASC
    `,
    [id]
  );

  if (result.rows.length === 0) {
    return null;
  }

  const firstRow = result.rows[0];

  return {
    id: firstRow.sale_id,
    saleDate: firstRow.sale_date,
    notes: firstRow.notes,
    customer: {
      id: firstRow.customer_id,
      name: firstRow.customer_name,
    },
    items: result.rows.map((row) => ({
      id: row.item_id,
      flower: {
        id: row.flower_id,
        name: row.flower_name,
        unit: row.flower_unit,
      },
      quantity: row.quantity,
      unitPrice: row.unit_price,
    })),
  };
};