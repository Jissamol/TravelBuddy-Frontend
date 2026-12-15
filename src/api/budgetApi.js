import { apiClient } from "./placesApi";

export const CURRENCY_OPTIONS = [
  { code: "USD", symbol: "$", label: "USD ($) — US Dollar" },
  { code: "EUR", symbol: "€", label: "EUR (€) — Euro" },
  { code: "GBP", symbol: "£", label: "GBP (£) — British Pound" },
  { code: "INR", symbol: "₹", label: "INR (₹) — Indian Rupee" },
  { code: "JPY", symbol: "¥", label: "JPY (¥) — Japanese Yen" },
  { code: "AUD", symbol: "A$", label: "AUD (A$) — Australian Dollar" },
  { code: "CAD", symbol: "C$", label: "CAD (C$) — Canadian Dollar" },
  { code: "SGD", symbol: "S$", label: "SGD (S$) — Singapore Dollar" },
  { code: "AED", symbol: "AED ", label: "AED — UAE Dirham" },
];

export const EXPENSE_CATEGORIES = [
  { id: "accommodation", label: "Accommodation", color: "#1e3a8a" },
  { id: "food", label: "Food & Dining", color: "#f97316" },
  { id: "transportation", label: "Transportation", color: "#7c5cff" },
  { id: "flights", label: "Flights", color: "#0284c7" },
  { id: "activities", label: "Activities & Entertainment", color: "#10b981" },
  { id: "shopping", label: "Shopping", color: "#ec4899" },
  { id: "tickets", label: "Tickets & Entry Fees", color: "#eab308" },
  { id: "other", label: "Other", color: "#64748b" },
];

export const formatCurrency = (value, currencyCode = "USD") => {
  const num = Number(value || 0);
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currencyCode || "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  } catch (err) {
    return `${currencyCode || "USD"} ${num.toFixed(2)}`;
  }
};

export const fetchTripBudgetOverview = async (planId, filters = {}, token = null) => {
  const params = {};
  if (filters.category && filters.category !== "all") params.category = filters.category;
  if (filters.tripDay) params.trip_day = filters.tripDay;
  if (filters.paidBy) params.paid_by = filters.paidBy;
  if (filters.startDate) params.start_date = filters.startDate;
  if (filters.endDate) params.end_date = filters.endDate;
  if (token) params.token = token;

  const res = await apiClient.get(`/travel/plans/${planId}/budget/`, { params });
  return res.data;
};

export const saveTripBudget = async (planId, payload) => {
  const res = await apiClient.patch(`/travel/plans/${planId}/budget/`, payload);
  return res.data;
};

export const createTripExpense = async (planId, payload) => {
  const res = await apiClient.post(`/travel/plans/${planId}/expenses/`, payload);
  return res.data;
};

export const updateTripExpense = async (expenseId, payload) => {
  const res = await apiClient.patch(`/travel/expenses/${expenseId}/`, payload);
  return res.data;
};

export const deleteTripExpense = async (expenseId) => {
  const res = await apiClient.delete(`/travel/expenses/${expenseId}/`);
  return res.data;
};
