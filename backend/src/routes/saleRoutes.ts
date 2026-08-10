import { Router } from "express";
import {
  createSaleController,getAllSalesController,getSaleByIdController
} from "../controllers/saleController.js";

const router = Router();

router.post("/", createSaleController);
router.get("/", getAllSalesController);
router.get("/:id", getSaleByIdController);

export default router;