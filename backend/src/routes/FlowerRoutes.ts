import { Router } from "express";
import {
  createFlowerController,
  getAllFlowersController,
  getFlowerByIdController,
} from "../controllers/flowerController.js";

const router = Router();

router.post("/", createFlowerController);
router.get("/", getAllFlowersController);
router.get("/:id", getFlowerByIdController);

export default router;