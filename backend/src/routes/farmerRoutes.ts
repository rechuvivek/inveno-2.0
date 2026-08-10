import { Router } from "express";
import {
  createFarmerController,
  getAllFarmersController,
  getFarmerByIdController,
} from "../controllers/farmerController.js";

const router = Router();

router.post("/", createFarmerController);
router.get("/", getAllFarmersController);
router.get("/:id", getFarmerByIdController);

export default router;