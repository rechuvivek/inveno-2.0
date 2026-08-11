import api from "./api";

export interface CreatePaymentData {
  saleId: string;
  paymentMethod: "cash" | "online" | "debt";
  amount: number;
  paymentDate?: string;
  notes?: string;
}

export interface Payment {
  id: string;
  saleId: string;
  paymentMethod: "cash" | "online" | "debt";
  amount: number;
  paymentDate: string;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export const createPayment = async (
  data: CreatePaymentData
): Promise<Payment> => {
  const response = await api.post(
    "/payments",
    data
  );

  return response.data;
};