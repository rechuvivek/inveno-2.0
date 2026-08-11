import { Request, Response } from "express";
import {
  createPayment,
  CreatePaymentData,
} from "../services/paymentService.js";

export const createPaymentController = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      saleId,
      paymentMethod,
      amount,
      paymentDate,
      notes,
    } = req.body;

    if (!saleId || typeof saleId !== "string") {
      return res.status(400).json({
        message: "saleId is required",
      });
    }

    if (
      !paymentMethod ||
      !["cash", "online", "debt"].includes(paymentMethod)
    ) {
      return res.status(400).json({
        message: "paymentMethod must be cash, online, or debt",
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

    const paymentData: CreatePaymentData = {
      saleId,
      paymentMethod,
      amount,
      paymentDate,
      notes,
    };

    const result = await createPayment(paymentData);

    return res.status(201).json(result);
  } catch (error) {
    console.error("Error creating payment:", error);

    if (error instanceof Error) {
      if (error.message === "SALE_NOT_FOUND") {
        return res.status(404).json({
          message: "Sale not found",
        });
      }

      if (error.message === "SALE_HAS_NO_ITEMS") {
        return res.status(400).json({
          message: "Sale has no items",
        });
      }

      if (error.message === "PAYMENT_EXCEEDS_REMAINING") {
        return res.status(400).json({
          message: "Payment exceeds the remaining sale amount",
        });
      }
    }

    return res.status(500).json({
      message: "Failed to create payment",
    });
  }
};