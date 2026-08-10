import { Request, Response } from "express";
import {
  createSale,
  CreateSaleData,
  getAllSales,
  getSaleById,
} from "../services/saleService.js";

export const createSaleController = async (
  req: Request,
  res: Response
) => {
  try {
    const { customerId, saleDate, notes, items } = req.body;

    if (!customerId || typeof customerId !== "string") {
      return res.status(400).json({
        message: "customerId is required",
      });
    }

    if (saleDate !== undefined && typeof saleDate !== "string") {
      return res.status(400).json({
        message: "saleDate must be a string",
      });
    }

    if (notes !== undefined && typeof notes !== "string") {
      return res.status(400).json({
        message: "notes must be a string",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "At least one sale item is required",
      });
    }

    for (const item of items) {
      if (!item || typeof item !== "object") {
        return res.status(400).json({
          message: "Invalid sale item",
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

      if (
        typeof item.unitPrice !== "number" ||
        !Number.isFinite(item.unitPrice) ||
        item.unitPrice < 0
      ) {
        return res.status(400).json({
          message: "Each item must have a valid unitPrice",
        });
      }
    }

    const saleData: CreateSaleData = {
      customerId,
      saleDate,
      notes,
      items,
    };

    const result = await createSale(saleData);

    return res.status(201).json(result);
  } catch (error: any) {
    console.error("Error creating sale:", error);

    if (error.code === "23503") {
      return res.status(400).json({
        message: "Customer or flower does not exist",
      });
    }

    if (error.code === "23514") {
      return res.status(400).json({
        message: "Invalid sale item data",
      });
    }

    return res.status(500).json({
      message: "Failed to create sale",
    });
  }
};

export const getAllSalesController = async (
  _req: Request,
  res: Response
) => {
  try {
    const sales = await getAllSales();

    return res.status(200).json(sales);
  } catch (error) {
    console.error("Error fetching sales:", error);

    return res.status(500).json({
      message: "Failed to fetch sales",
    });
  }
};

export const getSaleByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (typeof id !== "string") {
      return res.status(400).json({
        message: "Invalid sale ID",
      });
    }

    const sale = await getSaleById(id);

    if (!sale) {
      return res.status(404).json({
        message: "Sale not found",
      });
    }

    return res.status(200).json(sale);
  } catch (error) {
    console.error("Error fetching sale:", error);

    return res.status(500).json({
      message: "Failed to fetch sale",
    });
  }
};