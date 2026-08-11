import { Request, Response } from "express";
import {
  createCustomer,
  getAllCustomers,
  getCustomerById,
  updateCustomer,
  activateCustomer,
  deactivateCustomer,
} from "../services/customerService.js";

export const createCustomerController = async (
  req: Request, 
  res: Response
) => {
  try {
    const { name, phone } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        message: "Customer name is required",
      });
    }

    if (phone !== undefined && typeof phone !== "string") {
      return res.status(400).json({
        message: "Phone must be a string",
      });
    }

    const customer = await createCustomer({
      name: name.trim(),
      phone: phone?.trim() || undefined,
    });

    return res.status(201).json(customer);
  } catch (error) {
    console.error("Error creating customer:", error);

    return res.status(500).json({
      message: "Failed to create customer",
    });
  }
};

export const getAllCustomersController = async (
  _req: Request,
  res: Response
) => {
  try {
    const customers = await getAllCustomers();

    return res.status(200).json(customers);
  } catch (error) {
    console.error("Error fetching customers:", error);

    return res.status(500).json({
      message: "Failed to fetch customers",
    });
  }
};

export const getCustomerByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (typeof id !== "string") {
      return res.status(400).json({
        message: "Invalid customer ID",
      });
    }

    const customer = await getCustomerById(id);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    return res.status(200).json(customer);
  } catch (error) {
    console.error("Error fetching customer:", error);

    return res.status(500).json({
      message: "Failed to fetch customer",
    });
  }
};

export const updateCustomerController = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (typeof id !== "string") {
      return res.status(400).json({
        message: "Invalid customer ID",
      });
    }

    const { name, phone } = req.body;

    if (
      name !== undefined &&
      (typeof name !== "string" || !name.trim())
    ) {
      return res.status(400).json({
        message: "Name must be a non-empty string",
      });
    }

    if (
      phone !== undefined &&
      phone !== null &&
      typeof phone !== "string"
    ) {
      return res.status(400).json({
        message: "Phone must be a string",
      });
    }

    const customer = await updateCustomer(id, {
      name: name?.trim(),
      phone: phone?.trim(),
    });

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    return res.status(200).json(customer);
  } catch (error) {
    console.error("Error updating customer:", error);

    return res.status(500).json({
      message: "Failed to update customer",
    });
  }
};

export const deactivateCustomerController = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (typeof id !== "string") {
      return res.status(400).json({
        message: "Invalid customer ID",
      });
    }

    const customer = await deactivateCustomer(id);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    return res.status(200).json(customer);
  } catch (error) {
    console.error("Error deactivating customer:", error);

    return res.status(500).json({
      message: "Failed to deactivate customer",
    });
  }
};

export const activateCustomerController = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (typeof id !== "string") {
      return res.status(400).json({
        message: "Invalid customer ID",
      });
    }

    const customer = await activateCustomer(id);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    return res.status(200).json(customer);
  } catch (error) {
    console.error("Error activating customer:", error);

    return res.status(500).json({
      message: "Failed to activate customer",
    });
  }
};