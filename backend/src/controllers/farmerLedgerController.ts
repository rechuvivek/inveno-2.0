import type { Request, Response } from "express";

import {
  getFarmerLedger,
  getFarmerBalance,
} from "../services/farmerLedgerService.js";

export const getFarmerLedgerController = async (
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

    const ledger = await getFarmerLedger(farmerId);

    return res.status(200).json(ledger);
  } catch (error) {
    console.error("Failed to get farmer ledger:", error);

    if (error instanceof Error && error.message === "FARMER_NOT_FOUND") {
      return res.status(404).json({
        message: "Farmer not found",
      });
    }

    return res.status(500).json({
      message: "Failed to get farmer ledger",
    });
  }
  // } catch (error) {
  //   console.error("Failed to get farmer ledger:", error);

  //   return res.status(500).json({
  //     message: "Failed to get farmer ledger",
  //     error: error instanceof Error ? error.message : String(error),
  //   });
  // }
};

export const getFarmerBalanceController = async (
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

    const balance = await getFarmerBalance(farmerId);

    return res.status(200).json(balance);
  } catch (error) {
    console.error("Failed to get farmer balance:", error);

    if (error instanceof Error && error.message === "FARMER_NOT_FOUND") {
      return res.status(404).json({
        message: "Farmer not found",
      });
    }

    return res.status(500).json({
      message: "Failed to get farmer balance",
    });
  }
};
