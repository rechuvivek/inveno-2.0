import api from "./api";


export interface CustomerLedgerCustomer {
  id: string;
  name: string;
  phone?: string | null;
}

export interface CustomerBalance {
  customer: CustomerLedgerCustomer;
  outstanding: number;
}

export interface CustomerLedgerEntry {
  id: string;
  sale_id?: string | null;
  entry_type: "debit" | "credit";
  amount: number;
  entry_date: string;
  notes?: string | null;
  created_at: string;
}

export interface CustomerLedger {
  customer: CustomerLedgerCustomer;
  entries: CustomerLedgerEntry[];
}

export interface CreateDebtPaymentData {
  customerId: string;
  amount: number;
  paymentDate?: string;
  notes?: string;
}

export interface CreateDebtPaymentResponse {
  credit: {
    id: string;
    customer_id: string;
    entry_type: "credit";
    amount: number;
    entry_date: string;
    notes?: string | null;
    created_at: string;
  };

  previousOutstanding: number;
  remainingOutstanding: number;
}

export interface CustomerLedgerSummary {
  customersWithDebt: number;
  totalOutstanding: number;
}


export const getCustomerBalance = async (
  customerId: string,
): Promise<CustomerBalance> => {
  const response = await api.get(
    `/customer-ledger/customers/${customerId}/balance`,
  );

  return response.data;
};


export const getCustomerLedger = async (
  customerId: string,
): Promise<CustomerLedger> => {
  const response = await api.get(
    `/customer-ledger/customers/${customerId}/ledger`,
  );

  return response.data;
};


export const createDebtPayment = async (
  data: CreateDebtPaymentData,
): Promise<CreateDebtPaymentResponse> => {
  const response = await api.post(
    "/customer-ledger/payments",
    data,
  );

  return response.data;
};

export const getCustomerLedgerSummary = async (): Promise<CustomerLedgerSummary> => {
  const response = await api.get(
    "/customer-ledger/summary",
  );

  return response.data;
};