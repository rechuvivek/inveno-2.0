import { Request, Response } from "express";
import {
  createFlowerReceipt,
  CreateFlowerReceiptData,
  getAllFlowerReceipts,
  getFlowerReceiptById,
} from "../services/flowerReceiptService.js";



export const createFlowerReceiptController = async (
  req: Request,
  res: Response
) => {
  try {
    const { farmerId, receiptDate, notes, items } = req.body;

    if (!farmerId || typeof farmerId !== "string") {
      return res.status(400).json({
        message: "farmerId is required",
      });
    }

    if (receiptDate !== undefined && typeof receiptDate !== "string") {
      return res.status(400).json({
        message: "receiptDate must be a string",
      });
    }

    if (notes !== undefined && typeof notes !== "string") {
      return res.status(400).json({
        message: "notes must be a string",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "At least one flower item is required",
      });
    }

    for (const item of items) {
      if (!item || typeof item !== "object") {
        return res.status(400).json({
          message: "Invalid receipt item",
        });
      }

      if (!item.flowerId || typeof item.flowerId !== "string") {
        return res.status(400).json({
          message: "Each item must have a valid flowerId",
        });
      }

      if (
        typeof item.quantity !== "number" ||
        !Number.isFinite(item.quantity) ||
        item.quantity <= 0
      ) {
        return res.status(400).json({
          message: "Each item must have a quantity greater than 0",
        });
      }
    }

    const receiptData: CreateFlowerReceiptData = {
      farmerId,
      receiptDate,
      notes,
      items,
    };

    const result = await createFlowerReceipt(receiptData);

    return res.status(201).json(result);
  } catch (error: any) {
    console.error("Error creating flower receipt:", error);

    if (error.code === "23503") {
      return res.status(400).json({
        message: "Farmer or flower does not exist",
      });
    }

    if (error.code === "23514") {
      return res.status(400).json({
        message: "Invalid receipt item data",
      });
    }

    return res.status(500).json({
      message: "Failed to create flower receipt",
    });
  }
};

export const getAllFlowerReceiptsController = async (
  _req: Request,
  res: Response
) => {
  try {
    const receipts = await getAllFlowerReceipts();

    return res.status(200).json(receipts);
  } catch (error) {
    console.error("Error fetching flower receipts:", error);

    return res.status(500).json({
      message: "Failed to fetch flower receipts",
    });
  }
};

export const getFlowerReceiptByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (typeof id !== "string") {
      return res.status(400).json({
        message: "Invalid receipt ID",
      });
    }

    const receipt = await getFlowerReceiptById(id);

    if (!receipt) {
      return res.status(404).json({
        message: "Flower receipt not found",
      });
    }

    return res.status(200).json(receipt);
  } catch (error) {
    console.error("Error fetching flower receipt:", error);

    return res.status(500).json({
      message: "Failed to fetch flower receipt",
    });
  }
};