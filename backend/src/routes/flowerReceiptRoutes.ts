import { Router } from "express";
import {
  createFlowerReceiptController,
  getAllFlowerReceiptsController,
  getFlowerReceiptByIdController,
} from "../controllers/flowerReceiptController.js";

const router = Router();

router.post("/", createFlowerReceiptController);
router.get("/", getAllFlowerReceiptsController);
router.get("/:id", getFlowerReceiptByIdController);

export default router;