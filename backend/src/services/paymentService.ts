import pool from "../db/index.js";

export interface CreatePaymentData {
  saleId: string;
  paymentMethod: "cash" | "online" | "debt";
  amount: number;
  paymentDate?: string;
  notes?: string;
}

export const createPayment = async (data: CreatePaymentData) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const saleResult = await client.query(
      `
        SELECT
          s.id,
          s.customer_id
        FROM sales s
        WHERE s.id = $1
      `,
      [data.saleId],
    );

    if (saleResult.rows.length === 0) {
      throw new Error("SALE_NOT_FOUND");
    }

    const customerId = saleResult.rows[0].customer_id;

    const saleTotalResult = await client.query(
      `
        SELECT
          COALESCE(
            SUM(quantity * unit_price),
            0
          ) AS sale_total
        FROM sale_items
        WHERE sale_id = $1
      `,
      [data.saleId],
    );

    const saleTotal = Number(saleTotalResult.rows[0].sale_total);

    if (saleTotal <= 0) {
      throw new Error("SALE_HAS_NO_ITEMS");
    }

    const paidResult = await client.query(
      `
        SELECT
          COALESCE(SUM(amount), 0) AS paid_amount
        FROM payments
        WHERE sale_id = $1
      `,
      [data.saleId],
    );

    const alreadyPaid = Number(paidResult.rows[0].paid_amount);

    const remainingAmount = saleTotal - alreadyPaid;

    if (data.amount > remainingAmount) {
      throw new Error("PAYMENT_EXCEEDS_REMAINING");
    }

    const paymentResult = await client.query(
      `
        INSERT INTO payments
          (
            sale_id,
            payment_method,
            amount,
            payment_date,
            notes
          )
        VALUES
          ($1, $2, $3, COALESCE($4, CURRENT_DATE), $5)
        RETURNING
          id,
          sale_id,
          payment_method,
          amount,
          payment_date,
          notes,
          created_at,
          updated_at
      `,
      [
        data.saleId,
        data.paymentMethod,
        data.amount,
        data.paymentDate ?? null,
        data.notes ?? null,
      ],
    );

    const payment = paymentResult.rows[0];

    if (data.paymentMethod === "debt") {
      await client.query(
            `
          INSERT INTO customer_ledger
            (
              customer_id,
              sale_id,
              entry_type,
              amount,
              entry_date,
              notes
            )
          VALUES
            ($1, $2, 'debit', $3, COALESCE($4, CURRENT_DATE), $5)
        `,
        [
          customerId,
          data.saleId,
          data.amount,
          data.paymentDate ?? null,
          data.notes ?? "Sale added to customer debt",
        ],
      );
    }
    await client.query("COMMIT");

    return {
      payment,
      saleTotal,
      previousPaidAmount: alreadyPaid,
      remainingAmount: remainingAmount - data.amount,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
