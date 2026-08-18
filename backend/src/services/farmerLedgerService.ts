import pool from "../db/index.js";

const FARMER_COMMISSION_RATE = 0.10;

export interface FarmerLedgerFarmer {
  id: string;
  name: string;
  phone?: string | null;
  address?: string | null;
}

export interface FarmerLedgerSaleItem {
  saleId: string;
  saleDate: string;
  saleItemId: string;

  flower: {
    id: string;
    name: string;
    unit: string;
  };

  quantity: number;
  unitPrice: number;
  grossAmount: number;

  commissionAmount: number;
  farmerAmount: number;
}

export interface FarmerLedgerPayment {
  id: string;
  amount: number;
  paymentMethod: "cash" | "online";
  paymentDate: string;
  notes?: string | null;
  createdAt: string;
}

export interface FarmerLedgerSummary {
  grossSales: number;
  commission: number;
  farmerPayable: number;
  totalPaid: number;
  outstanding: number;
}

export interface FarmerLedger {
  farmer: FarmerLedgerFarmer;

  summary: FarmerLedgerSummary;

  sales: FarmerLedgerSaleItem[];

  payments: FarmerLedgerPayment[];
}


/**
 * Get complete farmer ledger.
 *
 * Farmer bill is calculated from:
 *
 * sale_item_allocations
 *      ↓
 * sale_items.quantity
 * sale_items.unit_price
 *
 * Farmer gross amount:
 *
 * allocated quantity × selling price
 *
 * Commission:
 *
 * gross amount × 10%
 *
 * Farmer payable:
 *
 * gross amount - commission
 */
export const getFarmerLedger = async (
  farmerId: string,
): Promise<FarmerLedger | null> => {
  const farmerResult = await pool.query(
    `
      SELECT
        id,
        name,
        phone,
        address

      FROM farmers

      WHERE id = $1
    `,
    [farmerId],
  );

  if (farmerResult.rows.length === 0) {
    return null;
  }

  const farmer = farmerResult.rows[0];


  /*
   * Get all flowers sold from this farmer's receipts.
   *
   * The important relationship is:
   *
   * farmer
   *   ↓
   * flower_receipts
   *   ↓
   * flower_receipt_items
   *   ↓
   * sale_item_allocations
   *   ↓
   * sale_items
   *   ↓
   * sales
   */
  const salesResult = await pool.query(
    `
      SELECT
        s.id AS sale_id,
        s.sale_date,

        si.id AS sale_item_id,

        sia.quantity AS allocated_quantity,

        si.unit_price,

        fl.id AS flower_id,
        fl.name AS flower_name,
        fl.unit AS flower_unit

      FROM sale_item_allocations sia

      JOIN sale_items si
        ON si.id = sia.sale_item_id

      JOIN sales s
        ON s.id = si.sale_id

      JOIN flower_receipt_items fri
        ON fri.id = sia.flower_receipt_item_id

      JOIN flower_receipts fr
        ON fr.id = fri.receipt_id

      JOIN flowers fl
        ON fl.id = si.flower_id

      WHERE fr.farmer_id = $1

      ORDER BY
        s.sale_date DESC,
        s.created_at DESC,
        sia.created_at ASC
    `,
    [farmerId],
  );


  /*
   * Get all payments made to this farmer.
   */
  const paymentsResult = await pool.query(
    `
      SELECT
        id,
        amount,
        payment_method,
        payment_date,
        notes,
        created_at

      FROM farmer_payments

      WHERE farmer_id = $1

      ORDER BY
        payment_date DESC,
        created_at DESC
    `,
    [farmerId],
  );


  /*
   * Build sale/bill entries.
   */
  const sales: FarmerLedgerSaleItem[] =
    salesResult.rows.map((row) => {
      const quantity = Number(
        row.allocated_quantity,
      );

      const unitPrice = Number(
        row.unit_price,
      );

      const grossAmount =
        quantity * unitPrice;

      const commissionAmount =
        grossAmount * FARMER_COMMISSION_RATE;

      const farmerAmount =
        grossAmount - commissionAmount;

      return {
        saleId: row.sale_id,

        saleDate: row.sale_date,

        saleItemId: row.sale_item_id,

        flower: {
          id: row.flower_id,
          name: row.flower_name,
          unit: row.flower_unit,
        },

        quantity,

        unitPrice,

        grossAmount,

        commissionAmount,

        farmerAmount,
      };
    });


  /*
   * Build payment history.
   */
  const payments: FarmerLedgerPayment[] =
    paymentsResult.rows.map((row) => ({
      id: row.id,

      amount: Number(row.amount),

      paymentMethod:
        row.payment_method,

      paymentDate:
        row.payment_date,

      notes: row.notes,

      createdAt:
        row.created_at,
    }));


  /*
   * Calculate totals.
   */
  const grossSales = sales.reduce(
    (total, sale) =>
      total + sale.grossAmount,
    0,
  );

  const commission = sales.reduce(
    (total, sale) =>
      total + sale.commissionAmount,
    0,
  );

  const farmerPayable = sales.reduce(
    (total, sale) =>
      total + sale.farmerAmount,
    0,
  );

  const totalPaid = payments.reduce(
    (total, payment) =>
      total + payment.amount,
    0,
  );

  const outstanding = Math.max(
    farmerPayable - totalPaid,
    0,
  );


  return {
    farmer: {
      id: farmer.id,
      name: farmer.name,
      phone: farmer.phone,
      address: farmer.address,
    },

    summary: {
      grossSales,
      commission,
      farmerPayable,
      totalPaid,
      outstanding,
    },

    sales,

    payments,
  };
};


/**
 * Get farmer balance only.
 *
 * Useful for dashboard/cards where we don't
 * need the complete ledger.
 */
export const getFarmerBalance = async (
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
    return null;
  }

  const result = await pool.query(
    `
      SELECT

        COALESCE(
          SUM(
            sia.quantity * si.unit_price
          ),
          0
        ) AS gross_sales,

        COALESCE(
          SUM(
            sia.quantity * si.unit_price
          ) * $2,
          0
        ) AS commission,

        COALESCE(
          SUM(
            sia.quantity * si.unit_price
          ) * (1 - $2),
          0
        ) AS farmer_payable

      FROM sale_item_allocations sia

      JOIN sale_items si
        ON si.id = sia.sale_item_id

      JOIN flower_receipt_items fri
        ON fri.id = sia.flower_receipt_item_id

      JOIN flower_receipts fr
        ON fr.id = fri.receipt_id

      WHERE fr.farmer_id = $1
    `,
    [
      farmerId,
      FARMER_COMMISSION_RATE,
    ],
  );


  const paymentResult = await pool.query(
    `
      SELECT
        COALESCE(
          SUM(amount),
          0
        ) AS total_paid

      FROM farmer_payments

      WHERE farmer_id = $1
    `,
    [farmerId],
  );


  const grossSales = Number(
    result.rows[0].gross_sales,
  );

  const commission = Number(
    result.rows[0].commission,
  );

  const farmerPayable = Number(
    result.rows[0].farmer_payable,
  );

  const totalPaid = Number(
    paymentResult.rows[0].total_paid,
  );

  const outstanding = Math.max(
    farmerPayable - totalPaid,
    0,
  );


  return {
    farmer: {
      id: farmerResult.rows[0].id,
      name: farmerResult.rows[0].name,
      phone: farmerResult.rows[0].phone,
    },

    grossSales,

    commission,

    farmerPayable,

    totalPaid,

    outstanding,
  };
};