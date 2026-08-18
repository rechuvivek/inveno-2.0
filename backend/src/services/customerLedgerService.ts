import pool from "../db/index.js";

export interface CreateDebtPaymentData {
  customerId: string;
  amount: number;
  paymentDate?: string;
  notes?: string;
}

export const createDebtPayment = async (
  data: CreateDebtPaymentData
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const customerResult = await client.query(
      `
        select id
        from customers
        where id = $1
      `,
      [data.customerId]
    );

    if (customerResult.rows.length === 0) {
      throw new Error("CUSTOMER_NOT_FOUND");
    }

    const balanceResult = await client.query(
      `
        select
          coalesce(
            sum(
              case
                when entry_type = 'debit' then amount
                when entry_type = 'credit' then -amount
                else 0
              end
            ),
            0
          ) as outstanding
        from customer_ledger
        where customer_id = $1
      `,
      [data.customerId]
    );

    const outstanding = Number(
      balanceResult.rows[0].outstanding
    );

    if (outstanding <= 0) {
      throw new Error("NO_OUTSTANDING_DEBT");
    }

    if (data.amount > outstanding) {
      throw new Error("PAYMENT_EXCEEDS_DEBT");
    }

    const creditResult = await client.query(
      `
        insert into customer_ledger
          (
            customer_id,
            entry_type,
            amount,
            entry_date,
            notes
          )
        values
          ($1, 'credit', $2, coalesce($3, current_date), $4)
        returning
          id,
          customer_id,
          entry_type,
          amount,
          entry_date,
          notes,
          created_at
      `,
      [
        data.customerId,
        data.amount,
        data.paymentDate ?? null,
        data.notes ?? "Customer debt payment",
      ]
    );

    const remainingDebt = outstanding - data.amount;

    await client.query("COMMIT");

    return {
      credit: creditResult.rows[0],
      previousOutstanding: outstanding,
      remainingOutstanding: remainingDebt,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const getCustomerBalance = async (customerId: string) => {
  const customerResult = await pool.query(
    `
      SELECT
        id,
        name,
        phone
      FROM customers
      WHERE id = $1
    `,
    [customerId]
  );

  if (customerResult.rows.length === 0) {
    throw new Error("CUSTOMER_NOT_FOUND");
  }

  const balanceResult = await pool.query(
    `
      SELECT
        COALESCE(
          SUM(
            CASE
              WHEN entry_type = 'debit' THEN amount
              WHEN entry_type = 'credit' THEN -amount
            END
          ),
          0
        ) AS outstanding
      FROM customer_ledger
      WHERE customer_id = $1
    `,
    [customerId]
  );

  return {
    customer: customerResult.rows[0],
    outstanding: Number(balanceResult.rows[0].outstanding),
  };
};

export const getCustomerLedger = async (customerId: string) => {
  const customerResult = await pool.query(
    `
      SELECT id, name, phone
      FROM customers
      WHERE id = $1
    `,
    [customerId]
  );

  if (customerResult.rows.length === 0) {
    throw new Error("CUSTOMER_NOT_FOUND");
  }

  const ledgerResult = await pool.query(
    `
      SELECT
        cl.id,
        cl.sale_id,
        cl.entry_type,
        cl.amount,
        cl.entry_date,
        cl.notes,
        cl.created_at
      FROM customer_ledger cl
      WHERE cl.customer_id = $1
      ORDER BY cl.entry_date ASC, cl.created_at ASC
    `,
    [customerId]
  );

  return {
    customer: customerResult.rows[0],
    entries: ledgerResult.rows,
  };
};

export const getCustomerLedgerSummary = async () => {
  const result = await pool.query(
    `
      SELECT
        COUNT(*) FILTER (
          WHERE outstanding > 0
        ) AS customers_with_debt,

        COALESCE(
          SUM(outstanding),
          0
        ) AS total_outstanding

      FROM (
        SELECT
          customer_id,

          SUM(
            CASE
              WHEN entry_type = 'debit' THEN amount
              WHEN entry_type = 'credit' THEN -amount
              ELSE 0
            END
          ) AS outstanding

        FROM customer_ledger

        GROUP BY customer_id
      ) customer_balances
    `,
  );

  return {
    customersWithDebt: Number(
      result.rows[0].customers_with_debt,
    ),
    totalOutstanding: Number(
      result.rows[0].total_outstanding,
    ),
  };
};