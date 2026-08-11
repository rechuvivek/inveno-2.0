import { Router } from "express";
import {
  createPaymentController,
} from "../controllers/paymentController.js";

const router = Router();

router.post("/", createPaymentController);

export default router;