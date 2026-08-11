import { Request, Response } from "express";
import {
  createFlower,
  getAllFlowers,
  getFlowerById,
  updateFlower,
  deactivateFlower,
  activateFlower,
} from "../services/flowerService.js";

export const createFlowerController = async (
  req: Request,
  res: Response
) => {
  try {
    const { name, unit } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        message: "Flower name is required",
      });
    }

    if (unit !== undefined && typeof unit !== "string") {
      return res.status(400).json({
        message: "Unit must be a string",
      });
    }

    const flower = await createFlower({
      name: name.trim(),
      unit: unit?.trim() || "kg",
    });

    return res.status(201).json(flower);
  } catch (error: any) {
    console.error("Error creating flower:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        message: "Flower already exists",
      });
    }

    return res.status(500).json({
      message: "Failed to create flower",
    });
  }
};

export const getAllFlowersController = async (
  _req: Request,
  res: Response
) => {
  try {
    const flowers = await getAllFlowers();

    return res.status(200).json(flowers);
  } catch (error) {
    console.error("Error fetching flowers:", error);

    return res.status(500).json({
      message: "Failed to fetch flowers",
    });
  }
};

export const getFlowerByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (typeof id !== "string") {
      return res.status(400).json({
        message: "Invalid flower ID",
      });
    }

    const flower = await getFlowerById(id);

    if (!flower) {
      return res.status(404).json({
        message: "Flower not found",
      });
    }

    return res.status(200).json(flower);
  } catch (error) {
    console.error("Error fetching flower:", error);

    return res.status(500).json({
      message: "Failed to fetch flower",
    });
  }
};

export const updateFlowerController = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (typeof id !== "string") {
      return res.status(400).json({
        message: "Invalid flower ID",
      });
    }

    const { name, unit } = req.body;

    if (
      name !== undefined &&
      (typeof name !== "string" || !name.trim())
    ) {
      return res.status(400).json({
        message: "Name must be a non-empty string",
      });
    }

    if (
      unit !== undefined &&
      unit !== null &&
      typeof unit !== "string"
    ) {
      return res.status(400).json({
        message: "Unit must be a string",
      });
    }

    const flower = await updateFlower(id, {
      name: name?.trim(),
      unit: unit?.trim(),
    });

    if (!flower) {
      return res.status(404).json({
        message: "Flower not found",
      });
    }

    return res.status(200).json(flower);
  } catch (error) {
    console.error("Error updating flower:", error);

    return res.status(500).json({
      message: "Failed to update flower",
    });
  }
};

export const deactivateFlowerController = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (typeof id !== "string") {
      return res.status(400).json({
        message: "Invalid flower ID",
      });
    }

    const flower = await deactivateFlower(id);

    if (!flower) {
      return res.status(404).json({
        message: "Flower not found",
      });
    }

    return res.status(200).json(flower);
  } catch (error) {
    console.error("Error deactivating flower:", error);

    return res.status(500).json({
      message: "Failed to deactivate flower",
    });
  }
};

export const activateFlowerController = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (typeof id !== "string") {
      return res.status(400).json({
        message: "Invalid flower ID",
      });
    }

    const flower = await activateFlower(id);

    if (!flower) {
      return res.status(404).json({
        message: "Flower not found",
      });
    }

    return res.status(200).json(flower);
  } catch (error) {
    console.error("Error activating flower:", error);

    return res.status(500).json({
      message: "Failed to activate flower",
    });
  }
};