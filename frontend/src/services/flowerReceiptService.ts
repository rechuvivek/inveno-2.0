import api from "./api";

export interface CreateReceiptItem {
  flowerId: string;
  quantity: number;
}

export interface CreateFlowerReceiptData {
  farmerId: string;
  receiptDate?: string;
  notes?: string;
  items: CreateReceiptItem[];
}

export interface FlowerReceiptItem {
  id: string;
  flower: {
    id: string;
    name: string;
    unit: string;
  };
  quantity: number;
}

export interface FlowerReceipt {
  id: string;
  receiptDate: string;
  notes: string | null;
  farmer: {
    id: string;
    name: string;
  };
  items: FlowerReceiptItem[];
}

export const getFlowerReceipts = async (): Promise<FlowerReceipt[]> => {
  const response = await api.get("/flower-receipts");

  return response.data;
};

export const getFlowerReceiptById = async (
  id: string
): Promise<FlowerReceipt> => {
  const response = await api.get(`/flower-receipts/${id}`);

  return response.data;
};

export const createFlowerReceipt = async (
  data: CreateFlowerReceiptData
): Promise<FlowerReceipt> => {
  const response = await api.post("/flower-receipts", data);

  return response.data;
};