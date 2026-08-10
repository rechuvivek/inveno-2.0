import { Router } from "express";
import {
  createCustomerController,
  getAllCustomersController,
  getCustomerByIdController,
} from "../controllers/customerController.js";

const router = Router();

router.post("/", createCustomerController);
router.get("/", getAllCustomersController);
router.get("/:id", getCustomerByIdController);

export default router;