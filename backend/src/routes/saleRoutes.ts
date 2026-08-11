import { Router } from "express";
import {
  createSaleController,
  getAllSalesController,
  getAvailableFarmerQuantityController,
  getSaleByIdController,
} from "../controllers/saleController.js";

const router = Router();
router.get("/available/:flowerId", getAvailableFarmerQuantityController);
router.get("/", getAllSalesController);
router.get("/:id", getSaleByIdController);
router.post("/", createSaleController);

export default router;
