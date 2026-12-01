export interface Customer {
  id: string;
  name: string;
  mobile: string;
  address: string;
  dailyQuantity: number;
  pricePerLitre: number;
  dailyCost: number;
  joiningDate: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DailyDelivery {
  id: string;
  customerId: string;
  date: string;
  isPresent: boolean;
  quantity: number;
  pricePerLitre: number;
  amount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  customerId: string;
  date: string;
  amount: number;
  method: 'cash' | 'upi' | 'bank' | 'other';
  note: string;
  createdAt: string;
}

export interface MonthlySummary {
  id: string;
  customerId: string;
  month: string;
  totalDeliveryDays: number;
  totalAbsentDays: number;
  totalLitres: number;
  totalDeliveryAmount: number;
  totalPaid: number;
  pendingBalance: number;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  key: string;
  value: string;
  updatedAt: string;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface DashboardStats {
  totalCustomers: number;
  activeCustomers: number;
  todayPresent: number;
  todayAbsent: number;
  todayMilkDelivered: number;
  todayIncome: number;
  monthlyIncome: number;
  totalPaymentsReceived: number;
  pendingPayments: number;
}
