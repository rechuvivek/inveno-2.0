import api from "./api";

export interface SaleItemAllocation {
  flowerReceiptItemId: string;
  quantity: number;
}

export interface CreateSaleItem {
  flowerId: string;
  quantity: number;
  unitPrice: number;
  allocations: SaleItemAllocation[];
}

export interface CreateSaleData {
  customerId: string;
  saleDate?: string;
  notes?: string;
  items: CreateSaleItem[];
}

export interface FarmerAllocation {
  id: string;
  flowerReceiptItemId: string;
  receiptId: string;
  receiptDate: string;
  farmer: {
    id: string;
    name: string;
  };
  quantity: number;
}

export interface AvailableFarmerQuantity {
  flowerReceiptItemId: string;
  receiptId: string;
  receiptDate: string;
  farmer: {
    id: string;
    name: string;
  };
  flower: {
    id: string;
    name: string;
    unit: string;
  };
  receivedQuantity: number;
  allocatedQuantity: number;
  availableQuantity: number;
}

export interface SaleItem {
  id: string;
  flower: {
    id: string;
    name: string;
    unit: string;
  };
  quantity: number;
  unitPrice: number;
  itemTotal: number;
  allocations: FarmerAllocation[];
}

export interface SalePayment {
  id: string;
  saleId: string;
  paymentMethod: "cash" | "online" | "debt";
  amount: number;
  paymentDate: string;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Sale {
  id: string;
  saleDate: string;
  notes?: string | null;

  customer: {
    id: string;
    name: string;
    phone?: string | null;
  };

  items: SaleItem[];

  saleTotal: number;
  paidAmount: number;
  remainingAmount: number;

  paymentStatus: "paid" | "partial" | "unpaid";

  payments?: SalePayment[];
}

export interface SaleFilters {
  date?: string;
  from?: string;
  to?: string;
  customerId?: string;
}

export const createSale = async (
  data: CreateSaleData
) => {
  const response = await api.post(
    "/sales",
    data
  );

  return response.data;
};

export const getAllSales = async (
  filters: SaleFilters = {}
): Promise<Sale[]> => {
  const params = new URLSearchParams();

  if (filters.date) {
    params.append("date", filters.date);
  }

  if (filters.from) {
    params.append("from", filters.from);
  }

  if (filters.to) {
    params.append("to", filters.to);
  }

  if (filters.customerId) {
    params.append("customerId", filters.customerId);
  }

  const query = params.toString();

  const response = await api.get(
    query ? `/sales?${query}` : "/sales"
  );

  return response.data;
};

export const getSaleById = async (
  id: string
): Promise<Sale> => {
  const response = await api.get(
    `/sales/${id}`
  );

  return response.data;
};

export const getAvailableFarmerQuantity = async (
  flowerId: string
): Promise<AvailableFarmerQuantity[]> => {
  const response = await api.get(
    `/sales/available/${flowerId}`
  );

  return response.data;
};