import { Request, Response } from "express";
import {
  createDebtPayment,
  CreateDebtPaymentData,
  getCustomerBalance,
  getCustomerLedger,
  getCustomerLedgerSummary,
} from "../services/customerLedgerService.js";

export const createDebtPaymentController = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      customerId,
      amount,
      paymentDate,
      notes,
    } = req.body;

    if (!customerId || typeof customerId !== "string") {
      return res.status(400).json({
        message: "customerId is required",
      });
    }

    if (
      typeof amount !== "number" ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      return res.status(400).json({
        message: "amount must be greater than 0",
      });
    }

    if (
      paymentDate !== undefined &&
      typeof paymentDate !== "string"
    ) {
      return res.status(400).json({
        message: "paymentDate must be a string",
      });
    }

    if (notes !== undefined && typeof notes !== "string") {
      return res.status(400).json({
        message: "notes must be a string",
      });
    }

    const paymentData: CreateDebtPaymentData = {
      customerId,
      amount,
      paymentDate,
      notes,
    };

    const result = await createDebtPayment(paymentData);

    return res.status(201).json(result);
  } catch (error) {
    console.error("Error creating debt payment:", error);

    if (error instanceof Error) {
      if (error.message === "CUSTOMER_NOT_FOUND") {
        return res.status(404).json({
          message: "Customer not found",
        });
      }

      if (error.message === "NO_OUTSTANDING_DEBT") {
        return res.status(400).json({
          message: "Customer has no outstanding debt",
        });
      }

      if (error.message === "PAYMENT_EXCEEDS_DEBT") {
        return res.status(400).json({
          message: "Payment exceeds customer's outstanding debt",
        });
      }
    }

    return res.status(500).json({
      message: "Failed to record debt payment",
    });
  }
};

export const getCustomerBalanceController = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (typeof id !== "string") {
      return res.status(400).json({
        message: "Invalid customer ID",
      });
    }

    const result = await getCustomerBalance(id);

    return res.status(200).json(result);
  } catch (error) {
    console.error("Error fetching customer balance:", error);

    if (
      error instanceof Error &&
      error.message === "CUSTOMER_NOT_FOUND"
    ) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    return res.status(500).json({
      message: "Failed to fetch customer balance",
    });
  }
};

export const getCustomerLedgerController = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (typeof id !== "string") {
      return res.status(400).json({
        message: "Invalid customer ID",
      });
    }

    const result = await getCustomerLedger(id);

    return res.status(200).json(result);
  } catch (error) {
    console.error("Error fetching customer ledger:", error);

    if (
      error instanceof Error &&
      error.message === "CUSTOMER_NOT_FOUND"
    ) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    return res.status(500).json({
      message: "Failed to fetch customer ledger",
    });
  }
};

export const getCustomerLedgerSummaryController = async (
  _req: Request,
  res: Response,
) => {
  try {
    const result = await getCustomerLedgerSummary();

    return res.status(200).json(result);
  } catch (error) {
    console.error(
      "Error fetching customer ledger summary:",
      error,
    );

    return res.status(500).json({
      message: "Failed to fetch customer ledger summary",
    });
  }
};