import { Request, Response } from "express";

import {
  createSale,
  getAllSales,
  getSaleById,
  CreateSaleData,
  getAvailableFarmerQuantity,
} from "../services/saleService.js";

const isValidUUID = (value: string): boolean => {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  return uuidRegex.test(value);
};

export const createSaleController = async (req: Request, res: Response) => {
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

    if (error.message === "CUSTOMER_NOT_FOUND") {
      return res.status(400).json({
        message: "Customer does not exist or is inactive",
      });
    }

    if (error.message === "FLOWER_NOT_FOUND") {
      return res.status(400).json({
        message: "Flower does not exist or is inactive",
      });
    }

    if (error.message === "SALE_HAS_NO_ITEMS") {
      return res.status(400).json({
        message: "At least one sale item is required",
      });
    }

    if (error.message === "INVALID_SALE_ITEM") {
      return res.status(400).json({
        message: "Invalid sale item data",
      });
    }

    if (error.code === "23503") {
      return res.status(400).json({
        message: "Customer or flower does not exist",
      });
    }

    if (error.code === "23514") {
      return res.status(400).json({
        message: "Invalid sale data",
      });
    }

    return res.status(500).json({
      message: "Failed to create sale",
    });
  }
};

export const getAllSalesController = async (req: Request, res: Response) => {
  try {
    const { date, from, to, customerId } = req.query;

    const filters = {
      date: typeof date === "string" ? date : undefined,

      from: typeof from === "string" ? from : undefined,

      to: typeof to === "string" ? to : undefined,

      customerId: typeof customerId === "string" ? customerId : undefined,
    };

    const sales = await getAllSales(filters);

    return res.status(200).json(sales);
  } catch (error) {
    console.error("Error fetching sales:", error);

    return res.status(500).json({
      message: "Failed to fetch sales",
    });
  }
};

export const getSaleByIdController = async (req: Request, res: Response) => {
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

export const getAvailableFarmerQuantityController =
  async (
    req: Request,
    res: Response
  ) => {
    try {
      const { flowerId } = req.params;


      if (
        typeof flowerId !== "string" ||
        !isValidUUID(flowerId)
      ) {
        return res.status(400).json({
          message: "Invalid flower ID",
        });
      }


      const result =
        await getAvailableFarmerQuantity(
          flowerId
        );

      return res.status(200).json(result);

    } catch (error) {
      console.error(
        "Error fetching available farmer quantity:",
        error
      );


      if (
        error instanceof Error &&
        error.message === "FLOWER_NOT_FOUND"
      ) {
        return res.status(404).json({
          message: "Flower not found",
        });
      }


      return res.status(500).json({
        message:
          "Failed to fetch available farmer quantity",
      });
    }
  };
