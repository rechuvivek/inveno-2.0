import { Router } from "express";
import {
  activateCustomerController,
  createCustomerController,
  deactivateCustomerController,
  getAllCustomersController,
  getCustomerByIdController,
  updateCustomerController,
} from "../controllers/customerController.js";

const router = Router();

router.post("/", createCustomerController);
router.get("/", getAllCustomersController);
router.get("/:id", getCustomerByIdController);
router.put("/:id",updateCustomerController)
router.patch("/:id/deactivate",deactivateCustomerController);
router.patch("/:id/activate",activateCustomerController);

export default router;