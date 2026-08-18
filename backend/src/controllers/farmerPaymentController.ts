import type { Request, Response } from "express";

import {
  createFarmerPayment,
  getFarmerPayments,
} from "../services/farmerPaymentService.js";

/*
 * POST /api/farmer-payments
 *
 * Record a payment made to a farmer.
 */
export const createFarmerPaymentController = async (
  req: Request,
  res: Response,
) => {
  try {
    const { farmerId, amount, paymentMethod, paymentDate, notes } = req.body;

    if (!farmerId) {
      return res.status(400).json({
        message: "Farmer ID is required",
      });
    }

    if (amount === undefined || amount === null) {
      return res.status(400).json({
        message: "Payment amount is required",
      });
    }

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({
        message: "Payment amount must be greater than zero",
      });
    }

    if (paymentMethod !== "cash" && paymentMethod !== "online") {
      return res.status(400).json({
        message: "Payment method must be cash or online",
      });
    }

    const result = await createFarmerPayment({
      farmerId,
      amount: numericAmount,
      paymentMethod,
      paymentDate,
      notes,
    });

    return res.status(201).json(result);
  } catch (error) {
    console.error("Failed to create farmer payment:", error);

    if (error instanceof Error && error.message === "FARMER_NOT_FOUND") {
      return res.status(404).json({
        message: "Farmer not found",
      });
    }

    if (
      error instanceof Error &&
      error.message === "PAYMENT_EXCEEDS_OUTSTANDING"
    ) {
      return res.status(400).json({
        message:
          "Payment amount cannot exceed the farmer's outstanding balance",
      });
    }

    if (error instanceof Error && error.message === "INVALID_PAYMENT_AMOUNT") {
      return res.status(400).json({
        message: "Payment amount must be greater than zero",
      });
    }

    if (error instanceof Error && error.message === "INVALID_PAYMENT_METHOD") {
      return res.status(400).json({
        message: "Payment method must be cash or online",
      });
    }

    return res.status(500).json({
      message: "Failed to create farmer payment",
    });
  }
};

/*
 * GET /api/farmer-payments/farmers/:farmerId
 *
 * Get payment history for a farmer.
 */
export const getFarmerPaymentsController = async (
  req: Request,
  res: Response,
) => {
  try {
    const farmerId = req.params.farmerId;

    if (typeof farmerId !== "string") {
      return res.status(400).json({
        message: "Invalid farmer ID",
      });
    }

    if (!farmerId) {
      return res.status(400).json({
        message: "Farmer ID is required",
      });
    }

    const payments = await getFarmerPayments(farmerId);

    return res.status(200).json({
      payments,
    });
  } catch (error) {
    console.error("Failed to get farmer payments:", error);

    if (error instanceof Error && error.message === "FARMER_NOT_FOUND") {
      return res.status(404).json({
        message: "Farmer not found",
      });
    }

    return res.status(500).json({
      message: "Failed to get farmer payments",
    });
  }
};
