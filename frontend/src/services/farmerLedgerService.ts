import api from "./api";

export interface FarmerLedgerFarmer {
  id: string;
  name: string;
  phone?: string | null;
  address?: string | null;
}

export interface FarmerLedgerSaleItem {
  saleId: string;
  saleDate: string;
  saleItemId: string;

  flower: {
    id: string;
    name: string;
    unit: string;
  };

  quantity: number;
  unitPrice: number;
  grossAmount: number;
  commissionAmount: number;
  farmerAmount: number;
}

export interface FarmerLedgerPayment {
  id: string;
  amount: number;
  paymentMethod: "cash" | "online";
  paymentDate: string;
  notes?: string | null;
  createdAt: string;
}

export interface FarmerLedgerSummary {
  grossSales: number;
  commission: number;
  farmerPayable: number;
  totalPaid: number;
  outstanding: number;
}

export interface FarmerLedger {
  farmer: FarmerLedgerFarmer;
  summary: FarmerLedgerSummary;
  sales: FarmerLedgerSaleItem[];
  payments: FarmerLedgerPayment[];
}

export interface FarmerBalance {
  farmer: FarmerLedgerFarmer;

  grossSales: number;
  commission: number;
  farmerPayable: number;
  totalPaid: number;
  outstanding: number;
}

export interface CreateFarmerPaymentData {
  farmerId: string;
  amount: number;
  paymentMethod: "cash" | "online";
  paymentDate?: string;
  notes?: string;
}

export interface CreateFarmerPaymentResponse {
  payment: FarmerLedgerPayment;
  previousOutstanding: number;
  remainingOutstanding: number;
}

export const getFarmerBalance = async (
  farmerId: string,
): Promise<FarmerBalance> => {
  const response = await api.get(
    `/farmer-ledger/farmers/${farmerId}/balance`,
  );

  return response.data;
};

export const getFarmerLedger = async (
  farmerId: string,
): Promise<FarmerLedger> => {
  const response = await api.get(
    `/farmer-ledger/farmers/${farmerId}/ledger`,
  );

  return response.data;
};

export const getFarmerPayments = async (
  farmerId: string,
): Promise<FarmerLedgerPayment[]> => {
  const response = await api.get(
    `/farmer-payments/farmers/${farmerId}`,
  );

  return response.data.payments;
};

export const createFarmerPayment = async (
  data: CreateFarmerPaymentData,
): Promise<CreateFarmerPaymentResponse> => {
  const response = await api.post(
    "/farmer-payments",
    data,
  );

  return response.data;
};