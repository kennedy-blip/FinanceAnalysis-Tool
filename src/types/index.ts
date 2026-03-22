export interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  category: string;
  type: 'income' | 'expense';
  account?: string;
}

export interface Budget {
  id: string;
  category: string;
  limit: number;
  spent: number;
  color: string;
}

export interface Account {
  id: string;
  name: string;
  type: 'checking' | 'savings' | 'investment' | 'credit';
  balance: number;
  color: string;
}

export interface PortfolioItem {
  name: string;
  value: number;
  allocation: number;
  color: string;
}

export interface MonthlyData {
  month: string;
  income: number;
  expenses: number;
  savings: number;
}

export interface CalculatorResult {
  principal: number;
  interest: number;
  total: number;
  schedule: ScheduleItem[];
}

export interface ScheduleItem {
  period: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
}

export interface AISettings {
  apiKey: string;
  model: string;
  enabled: boolean;
}

export type Theme = 'dark' | 'light' | 'glass';

export interface AppSettings {
  theme: Theme;
  currency: string;
  ai: AISettings;
}

export interface AIInsight {
  type: 'warning' | 'tip' | 'success' | 'info';
  title: string;
  message: string;
}
