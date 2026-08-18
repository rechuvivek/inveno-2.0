import pool from "../db/index.js";

const FARMER_COMMISSION_RATE = 0.10;

export type FarmerPaymentMethod =
  | "cash"
  | "online";

export interface CreateFarmerPaymentData {
  farmerId: string;
  amount: number;
  paymentMethod: FarmerPaymentMethod;
  paymentDate?: string;
  notes?: string;
}

export const createFarmerPayment = async (
  data: CreateFarmerPaymentData,
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    /*
     * Validate farmer
     */
    const farmerResult = await client.query(
      `
        SELECT
          id,
          name,
          phone

        FROM farmers

        WHERE id = $1
          AND is_active = true

        FOR UPDATE
      `,
      [data.farmerId],
    );

    if (farmerResult.rows.length === 0) {
      throw new Error("FARMER_NOT_FOUND");
    }

    /*
     * Validate amount
     */
    if (
      !Number.isFinite(data.amount) ||
      data.amount <= 0
    ) {
      throw new Error("INVALID_PAYMENT_AMOUNT");
    }

    /*
     * Validate payment method
     */
    if (
      data.paymentMethod !== "cash" &&
      data.paymentMethod !== "online"
    ) {
      throw new Error("INVALID_PAYMENT_METHOD");
    }

    /*
     * Calculate gross amount earned by farmer.
     *
     * allocated quantity × customer selling price
     */
    const salesResult = await client.query(
      `
        SELECT
          COALESCE(
            SUM(
              sia.quantity * si.unit_price
            ),
            0
          ) AS gross_sales

        FROM sale_item_allocations sia

        JOIN sale_items si
          ON si.id = sia.sale_item_id

        JOIN flower_receipt_items fri
          ON fri.id = sia.flower_receipt_item_id

        JOIN flower_receipts fr
          ON fr.id = fri.receipt_id

        WHERE fr.farmer_id = $1
      `,
      [data.farmerId],
    );

    const grossSales = Number(
      salesResult.rows[0].gross_sales,
    );

    /*
     * 10% shop commission
     */
    const commission =
      grossSales * FARMER_COMMISSION_RATE;

    /*
     * Amount actually payable to farmer
     */
    const farmerPayable =
      grossSales - commission;

    /*
     * Get previous payments
     */
    const paymentsResult = await client.query(
      `
        SELECT
          COALESCE(
            SUM(amount),
            0
          ) AS total_paid

        FROM farmer_payments

        WHERE farmer_id = $1
      `,
      [data.farmerId],
    );

    const totalPaid = Number(
      paymentsResult.rows[0].total_paid,
    );

    /*
     * Current outstanding before this payment
     */
    const previousOutstanding = Math.max(
      farmerPayable - totalPaid,
      0,
    );

    /*
     * Don't allow overpayment
     */
    if (data.amount > previousOutstanding) {
      throw new Error(
        "PAYMENT_EXCEEDS_OUTSTANDING",
      );
    }

    /*
     * Insert payment
     */
    const paymentResult = await client.query(
      `
        INSERT INTO farmer_payments
          (
            farmer_id,
            amount,
            payment_method,
            payment_date,
            notes
          )

        VALUES
          (
            $1,
            $2,
            $3,
            COALESCE($4, CURRENT_DATE),
            $5
          )

        RETURNING
          id,
          farmer_id,
          amount,
          payment_method,
          payment_date,
          notes,
          created_at,
          updated_at
      `,
      [
        data.farmerId,
        data.amount,
        data.paymentMethod,
        data.paymentDate ?? null,
        data.notes?.trim() || null,
      ],
    );

    const payment = paymentResult.rows[0];

    const remainingOutstanding = Math.max(
      previousOutstanding - data.amount,
      0,
    );

    await client.query("COMMIT");

    return {
      payment: {
        id: payment.id,

        farmerId:
          payment.farmer_id,

        amount:
          Number(payment.amount),

        paymentMethod:
          payment.payment_method,

        paymentDate:
          payment.payment_date,

        notes:
          payment.notes,

        createdAt:
          payment.created_at,

        updatedAt:
          payment.updated_at,
      },

      previousOutstanding,

      remainingOutstanding,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};


/*
 * Get payment history for one farmer.
 */
export const getFarmerPayments = async (
  farmerId: string,
) => {
  const farmerResult = await pool.query(
    `
      SELECT
        id,
        name,
        phone

      FROM farmers

      WHERE id = $1
    `,
    [farmerId],
  );

  if (farmerResult.rows.length === 0) {
    throw new Error("FARMER_NOT_FOUND");
  }

  const result = await pool.query(
    `
      SELECT
        id,
        farmer_id,
        amount,
        payment_method,
        payment_date,
        notes,
        created_at,
        updated_at

      FROM farmer_payments

      WHERE farmer_id = $1

      ORDER BY
        payment_date DESC,
        created_at DESC
    `,
    [farmerId],
  );

  return result.rows.map((row) => ({
    id: row.id,

    farmerId:
      row.farmer_id,

    amount:
      Number(row.amount),

    paymentMethod:
      row.payment_method,

    paymentDate:
      row.payment_date,

    notes:
      row.notes,

    createdAt:
      row.created_at,

    updatedAt:
      row.updated_at,
  }));
};