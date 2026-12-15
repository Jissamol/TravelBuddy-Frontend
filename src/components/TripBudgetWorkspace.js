import React, { useCallback, useEffect, useMemo, useState } from "react";
import styled from "styled-components";
import {
  FaChartPie,
  FaCheck,
  FaCoins,
  FaEdit,
  FaExclamationCircle,
  FaExclamationTriangle,
  FaMoneyBillWave,
  FaPlus,
  FaReceipt,
  FaSearch,
  FaSpinner,
  FaTimes,
  FaTrash,
  FaUsers,
  FaWallet,
} from "react-icons/fa";
import {
  CURRENCY_OPTIONS,
  EXPENSE_CATEGORIES,
  deleteTripExpense,
  fetchTripBudgetOverview,
  formatCurrency,
  saveTripBudget,
} from "../api/budgetApi";
import { extractApiError } from "../api/dayPlannerApi";
import ExpenseFormModal from "./ExpenseFormModal";

const CATEGORY_MAP = EXPENSE_CATEGORIES.reduce((acc, item) => {
  acc[item.id] = item;
  return acc;
}, {});

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
`;

const ErrorBanner = styled.div`
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #b91c1c;
  border-radius: 12px;
  padding: 0.75rem 1rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  font-size: 0.9rem;
  button {
    border: none;
    background: transparent;
    color: #b91c1c;
    cursor: pointer;
  }
`;

const KpiGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;

  @media (max-width: 1100px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  @media (max-width: 560px) {
    grid-template-columns: 1fr;
  }
`;

const KpiCard = styled.div`
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 1.15rem 1.25rem;
  box-shadow: 0 4px 10px rgba(15, 23, 42, 0.04);
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
`;

const KpiTop = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.84rem;
  font-weight: 600;
  color: #64748b;
`;

const KpiValue = styled.div`
  font-size: 1.55rem;
  font-weight: 800;
  color: ${(p) => p.$color || "#0f172a"};
  line-height: 1.2;
`;

const KpiSub = styled.div`
  font-size: 0.8rem;
  color: ${(p) => p.$color || "#64748b"};
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
`;

const ProgressTrack = styled.div`
  width: 100%;
  height: 8px;
  background: #e2e8f0;
  border-radius: 999px;
  overflow: hidden;
  margin-top: 0.2rem;
`;

const ProgressFill = styled.div`
  height: 100%;
  width: ${(p) => Math.min(100, Math.max(0, p.$percent || 0))}%;
  background: ${(p) =>
    p.$percent > 100 ? "#ef4444" : p.$percent >= 80 ? "#f59e0b" : "#10b981"};
  border-radius: 999px;
  transition: width 0.3s ease;
`;

const BudgetEditorCard = styled.form`
  background: #ffffff;
  border: 1px solid #bfdbfe;
  border-radius: 16px;
  padding: 1.2rem 1.35rem;
  box-shadow: 0 6px 18px rgba(30, 58, 138, 0.08);
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const EditorGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr 1.4fr;
  gap: 0.9rem;

  @media (max-width: 780px) {
    grid-template-columns: 1fr;
  }
`;

const FieldGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  label {
    font-size: 0.82rem;
    font-weight: 600;
    color: #334155;
  }
  input,
  select {
    padding: 0.6rem 0.8rem;
    border: 1px solid #cbd5e1;
    border-radius: 10px;
    font-size: 0.92rem;
    color: #0f172a;
    background: #ffffff;
    outline: none;
    &:focus {
      border-color: #1e3a8a;
      box-shadow: 0 0 0 3px rgba(30, 58, 138, 0.1);
    }
  }
`;

const ChartsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.25rem;

  @media (max-width: 960px) {
    grid-template-columns: 1fr;
  }
`;

const PanelCard = styled.div`
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 1.25rem;
  box-shadow: 0 4px 10px rgba(15, 23, 42, 0.04);
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const PanelHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
  h3 {
    margin: 0;
    font-size: 1.04rem;
    font-weight: 700;
    color: #0f172a;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
`;

const DonutLayout = styled.div`
  display: flex;
  align-items: center;
  gap: 1.5rem;
  flex-wrap: wrap;
  justify-content: center;
`;

const DonutSvgWrap = styled.div`
  position: relative;
  width: 164px;
  height: 164px;
  flex-shrink: 0;
`;

const DonutCenter = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 0.5rem;
  pointer-events: none;
  span {
    font-size: 0.72rem;
    color: #64748b;
    font-weight: 600;
    text-transform: uppercase;
  }
  strong {
    font-size: 0.95rem;
    color: #0f172a;
    font-weight: 800;
  }
`;

const LegendList = styled.div`
  flex: 1;
  min-width: 210px;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
`;

const LegendRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  font-size: 0.85rem;
  color: #334155;
`;

const LegendLabel = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 600;
`;

const ColorDot = styled.span`
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: ${(p) => p.$color};
  flex-shrink: 0;
`;

const BarList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
`;

const BarRow = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
`;

const BarHeader = styled.div`
  display: flex;
  justify-content: space-between;
  font-size: 0.84rem;
  font-weight: 600;
  color: #334155;
`;

const BarTrack = styled.div`
  width: 100%;
  height: 10px;
  background: #f1f5f9;
  border-radius: 999px;
  overflow: hidden;
`;

const BarFill = styled.div`
  height: 100%;
  width: ${(p) => Math.max(p.$amount > 0 ? 4 : 0, p.$width || 0)}%;
  background: ${(p) => p.$color || "#1e3a8a"};
  border-radius: 999px;
  transition: width 0.3s ease;
`;

const Toolbar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
`;

const FilterPills = styled.div`
  display: flex;
  align-items: center;
  gap: 0.45rem;
  flex-wrap: wrap;
`;

const Pill = styled.button`
  padding: 0.38rem 0.8rem;
  border-radius: 999px;
  border: 1px solid ${(p) => (p.$active ? "#1e3a8a" : "#cbd5e1")};
  background: ${(p) => (p.$active ? "#1e3a8a" : "#ffffff")};
  color: ${(p) => (p.$active ? "#ffffff" : "#475569")};
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
`;

const FilterControls = styled.div`
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
`;

const SearchWrap = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  svg {
    position: absolute;
    left: 10px;
    color: #94a3b8;
    font-size: 0.85rem;
  }
  input {
    padding: 0.48rem 0.8rem 0.48rem 2rem;
    border: 1px solid #cbd5e1;
    border-radius: 10px;
    font-size: 0.86rem;
    outline: none;
    &:focus {
      border-color: #1e3a8a;
    }
  }
`;

const SelectInput = styled.select`
  padding: 0.48rem 0.75rem;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 0.86rem;
  color: #334155;
  background: #ffffff;
  outline: none;
`;

const PrimaryBtn = styled.button`
  background: #1e3a8a;
  color: #ffffff;
  border: none;
  padding: 0.58rem 1.05rem;
  border-radius: 10px;
  font-weight: 600;
  font-size: 0.88rem;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  &:hover:not(:disabled) {
    background: #1e40af;
  }
  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

const SecondaryBtn = styled.button`
  background: #ffffff;
  color: #334155;
  border: 1px solid #cbd5e1;
  padding: 0.46rem 0.85rem;
  border-radius: 9px;
  font-weight: 600;
  font-size: 0.82rem;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.38rem;
  &:hover:not(:disabled) {
    background: #f8fafc;
    border-color: #94a3b8;
  }
`;

const ExpenseList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
`;

const ExpenseRow = styled.div`
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 0.95rem 1.1rem;
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  transition: border-color 0.2s, box-shadow 0.2s;
  &:hover {
    border-color: #cbd5e1;
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05);
  }
`;

const ExpenseLeft = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.32rem;
  flex: 1;
  min-width: 220px;
`;

const ExpenseTitleRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.55rem;
  flex-wrap: wrap;
  strong {
    font-size: 0.98rem;
    color: #0f172a;
  }
`;

const Badge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.22rem 0.6rem;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 700;
  background: ${(p) => p.$bg || "#f1f5f9"};
  color: ${(p) => p.$color || "#334155"};
`;

const ExpenseMeta = styled.div`
  font-size: 0.82rem;
  color: #64748b;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
`;

const ExpenseRight = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
`;

const AmountTag = styled.div`
  font-size: 1.08rem;
  font-weight: 800;
  color: #0f172a;
`;

const IconBtn = styled.button`
  border: 1px solid #e2e8f0;
  background: ${(p) => p.$bg || "#f8fafc"};
  color: ${(p) => p.$color || "#475569"};
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  &:hover:not(:disabled) {
    background: ${(p) => p.$hoverBg || "#e2e8f0"};
  }
`;

const EmptyBox = styled.div`
  background: #ffffff;
  border: 1px dashed #cbd5e1;
  border-radius: 14px;
  padding: 2.25rem 1.25rem;
  text-align: center;
  color: #64748b;
`;

const TabSwitch = styled.div`
  display: inline-flex;
  background: #f1f5f9;
  padding: 3px;
  border-radius: 10px;
  gap: 4px;
  button {
    border: none;
    padding: 0.35rem 0.75rem;
    border-radius: 8px;
    font-size: 0.78rem;
    font-weight: 600;
    cursor: pointer;
    background: transparent;
    color: #64748b;
    &.active {
      background: #ffffff;
      color: #1e3a8a;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
    }
  }
`;

function TripBudgetWorkspace({ planId, shareToken = null, onPlanLoaded }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [actionError, setActionError] = useState("");

  const [categoryFilter, setCategoryFilter] = useState("all");
  const [dayFilter, setDayFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [breakdownTab, setBreakdownTab] = useState("daily");

  const [showBudgetEditor, setShowBudgetEditor] = useState(false);
  const [budgetForm, setBudgetForm] = useState({
    totalBudget: "",
    currency: "USD",
    notes: "",
  });
  const [savingBudget, setSavingBudget] = useState(false);

  const [expenseModal, setExpenseModal] = useState({
    open: false,
    editingExpense: null,
  });

  const loadBudgetData = useCallback(
    async (silent = false) => {
      if (!planId) return;
      if (!silent) {
        setLoading(true);
        setErrorMsg("");
      }
      try {
        const res = await fetchTripBudgetOverview(
          planId,
          {
            category: categoryFilter,
            tripDay: dayFilter,
          },
          shareToken
        );
        setData(res);
        setBudgetForm({
          totalBudget:
            res.budget?.totalBudget !== undefined
              ? String(res.budget.totalBudget)
              : "0.00",
          currency: res.budget?.currency || "USD",
          notes: res.budget?.notes || "",
        });
        if (onPlanLoaded && res.plan) onPlanLoaded(res.plan);
      } catch (err) {
        if (!silent) {
          setErrorMsg(extractApiError(err, "Unable to load budget details."));
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [planId, categoryFilter, dayFilter, shareToken, onPlanLoaded]
  );

  useEffect(() => {
    loadBudgetData(false);
  }, [loadBudgetData]);

  useEffect(() => {
    if (!planId || expenseModal.open || showBudgetEditor) return undefined;
    const timer = setInterval(() => {
      loadBudgetData(true);
    }, 15000);
    return () => clearInterval(timer);
  }, [planId, expenseModal.open, showBudgetEditor, loadBudgetData]);

  const membersList = useMemo(() => {
    if (!data?.plan) return [];
    const seen = new Set();
    const list = [];
    if (data.plan.ownerDetails) {
      seen.add(data.plan.ownerDetails.id);
      list.push(data.plan.ownerDetails);
    }
    (data.plan.collaboratorsDetails || []).forEach((m) => {
      if (!seen.has(m.id)) {
        seen.add(m.id);
        list.push(m);
      }
    });
    return list;
  }, [data]);

  const visibleExpenses = useMemo(() => {
    const items = data?.expenses || [];
    const q = searchTerm.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (exp) =>
        exp.title.toLowerCase().includes(q) ||
        (exp.notes && exp.notes.toLowerCase().includes(q))
    );
  }, [data, searchTerm]);

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    setSavingBudget(true);
    setActionError("");
    try {
      const updated = await saveTripBudget(planId, {
        totalBudget: Number(budgetForm.totalBudget || 0).toFixed(2),
        currency: budgetForm.currency,
        notes: budgetForm.notes,
      });
      setData(updated);
      setShowBudgetEditor(false);
    } catch (err) {
      setActionError(extractApiError(err, "Failed to update trip budget."));
    } finally {
      setSavingBudget(false);
    }
  };

  const handleDeleteExpense = async (expense) => {
    if (!window.confirm(`Delete expense "${expense.title}"?`)) return;
    setActionError("");
    try {
      await deleteTripExpense(expense.id);
      await loadBudgetData(true);
    } catch (err) {
      setActionError(extractApiError(err, "Failed to delete expense."));
    }
  };

  if (loading) {
    return (
      <EmptyBox style={{ padding: "3.5rem 1.5rem" }}>
        <FaSpinner className="spin" size={28} color="#1e3a8a" />
        <p style={{ marginTop: "0.75rem", marginBottom: 0 }}>
          Loading budget & expenses...
        </p>
      </EmptyBox>
    );
  }

  if (errorMsg) {
    return (
      <EmptyBox>
        <FaExclamationCircle size={32} color="#b91c1c" />
        <h3 style={{ color: "#b91c1c", margin: "0.5rem 0" }}>
          Could not load trip budget
        </h3>
        <p style={{ margin: "0 0 1rem" }}>{errorMsg}</p>
        <PrimaryBtn type="button" onClick={() => loadBudgetData(false)}>
          Retry
        </PrimaryBtn>
      </EmptyBox>
    );
  }

  if (!data?.plan) return null;

  const canEdit = Boolean(data.plan.canEdit);
  const canManageBudget = Boolean(
    data.plan.canManageBudget ?? data.plan.isOwner
  );
  const currency = data.budget?.currency || "USD";
  const summary = data.summary || {};
  const categoryBreakdown = summary.categoryBreakdown || [];
  const dailyBreakdown = summary.dailyBreakdown || [];
  const memberBreakdown = summary.memberBreakdown || [];

  // Donut SVG math
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;
  const donutSegments = categoryBreakdown
    .filter((c) => c.amount > 0 && summary.totalSpent > 0)
    .map((c) => {
      const fraction = c.amount / summary.totalSpent;
      const strokeLength = fraction * circumference;
      const seg = {
        ...c,
        color: CATEGORY_MAP[c.category]?.color || "#64748b",
        strokeDasharray: `${strokeLength} ${circumference - strokeLength}`,
        strokeDashoffset: -cumulativeOffset,
      };
      cumulativeOffset += strokeLength;
      return seg;
    });

  const maxDailySpend = Math.max(1, ...dailyBreakdown.map((d) => d.amount));
  const maxMemberSpend = Math.max(1, ...memberBreakdown.map((m) => m.amount));

  return (
    <Wrapper>
      {actionError && (
        <ErrorBanner role="alert">
          <span>
            <FaExclamationCircle style={{ marginRight: 8 }} />
            {actionError}
          </span>
          <button
            type="button"
            onClick={() => setActionError("")}
            aria-label="Dismiss error"
          >
            <FaTimes />
          </button>
        </ErrorBanner>
      )}

      <KpiGrid>
        <KpiCard>
          <KpiTop>
            <span>Overall Budget ({currency})</span>
            <FaWallet color="#1e3a8a" />
          </KpiTop>
          <KpiValue>{formatCurrency(summary.totalBudget, currency)}</KpiValue>
          <KpiSub>
            <span>{data.budget?.notes || "Configured trip budget"}</span>
            {canManageBudget && (
              <SecondaryBtn
                type="button"
                onClick={() => setShowBudgetEditor((prev) => !prev)}
                style={{ padding: "0.25rem 0.55rem", fontSize: "0.76rem" }}
              >
                <FaEdit /> {summary.totalBudget > 0 ? "Edit" : "Set"}
              </SecondaryBtn>
            )}
          </KpiSub>
        </KpiCard>

        <KpiCard>
          <KpiTop>
            <span>Total Spent</span>
            <FaCoins color="#7c5cff" />
          </KpiTop>
          <KpiValue>{formatCurrency(summary.totalSpent, currency)}</KpiValue>
          <KpiSub>
            <span>{summary.expenseCount || 0} recorded expense(s)</span>
          </KpiSub>
        </KpiCard>

        <KpiCard>
          <KpiTop>
            <span>{summary.isOverBudget ? "Over Budget" : "Remaining Budget"}</span>
            {summary.isOverBudget ? (
              <FaExclamationTriangle color="#ef4444" />
            ) : (
              <FaMoneyBillWave color="#10b981" />
            )}
          </KpiTop>
          <KpiValue
            $color={
              summary.isOverBudget
                ? "#dc2626"
                : summary.totalBudget > 0
                ? "#059669"
                : "#0f172a"
            }
          >
            {summary.totalBudget > 0
              ? formatCurrency(Math.abs(summary.remainingBudget), currency)
              : "Not set"}
          </KpiValue>
          <KpiSub $color={summary.isOverBudget ? "#dc2626" : "#64748b"}>
            {summary.totalBudget > 0
              ? summary.isOverBudget
                ? "Spending exceeded budget"
                : "Available to spend"
              : "Set a budget to compare spending"}
          </KpiSub>
        </KpiCard>

        <KpiCard>
          <KpiTop>
            <span>Budget Utilization</span>
            <FaChartPie color="#f59e0b" />
          </KpiTop>
          <KpiValue>
            {summary.totalBudget > 0 ? `${summary.percentUsed}%` : "—"}
          </KpiValue>
          <ProgressTrack>
            <ProgressFill
              $percent={summary.totalBudget > 0 ? summary.percentUsed : 0}
            />
          </ProgressTrack>
          <KpiSub>
            <span>
              {summary.totalBudget > 0
                ? summary.percentUsed >= 100
                  ? "Budget limit reached"
                  : `${Math.max(0, 100 - summary.percentUsed).toFixed(1)}% remaining`
                : "Add budget above"}
            </span>
          </KpiSub>
        </KpiCard>
      </KpiGrid>

      {showBudgetEditor && canManageBudget && (
        <BudgetEditorCard onSubmit={handleSaveBudget}>
          <PanelHeader>
            <h3>
              <FaWallet color="#1e3a8a" /> Configure Trip Budget & Currency
            </h3>
            <SecondaryBtn
              type="button"
              onClick={() => setShowBudgetEditor(false)}
            >
              <FaTimes /> Close
            </SecondaryBtn>
          </PanelHeader>

          <EditorGrid>
            <FieldGroup>
              <label htmlFor="budget-total">Total Budget Amount</label>
              <input
                id="budget-total"
                type="number"
                step="0.01"
                min="0"
                required
                value={budgetForm.totalBudget}
                onChange={(e) =>
                  setBudgetForm((prev) => ({ ...prev, totalBudget: e.target.value }))
                }
              />
            </FieldGroup>

            <FieldGroup>
              <label htmlFor="budget-currency">Currency</label>
              <select
                id="budget-currency"
                value={budgetForm.currency}
                onChange={(e) =>
                  setBudgetForm((prev) => ({ ...prev, currency: e.target.value }))
                }
              >
                {CURRENCY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </FieldGroup>

            <FieldGroup>
              <label htmlFor="budget-notes">Budget Notes (Optional)</label>
              <input
                id="budget-notes"
                type="text"
                placeholder="e.g., Includes flights and shared hotels"
                value={budgetForm.notes}
                onChange={(e) =>
                  setBudgetForm((prev) => ({ ...prev, notes: e.target.value }))
                }
              />
            </FieldGroup>
          </EditorGrid>

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <PrimaryBtn type="submit" disabled={savingBudget}>
              {savingBudget ? (
                <>
                  <FaSpinner className="spin" /> Saving...
                </>
              ) : (
                <>
                  <FaCheck /> Save Budget
                </>
              )}
            </PrimaryBtn>
          </div>
        </BudgetEditorCard>
      )}

      <ChartsGrid>
        <PanelCard>
          <PanelHeader>
            <h3>
              <FaChartPie color="#1e3a8a" /> Spending by Category
            </h3>
          </PanelHeader>

          {summary.totalSpent <= 0 ? (
            <EmptyBox style={{ padding: "1.75rem 1rem" }}>
              No expenses recorded yet. Add an expense to view category breakdown.
            </EmptyBox>
          ) : (
            <DonutLayout>
              <DonutSvgWrap>
                <svg width="164" height="164" viewBox="0 0 164 164">
                  <circle
                    cx="82"
                    cy="82"
                    r={radius}
                    fill="transparent"
                    stroke="#f1f5f9"
                    strokeWidth="22"
                  />
                  <g transform="rotate(-90 82 82)">
                    {donutSegments.map((seg) => (
                      <circle
                        key={seg.category}
                        cx="82"
                        cy="82"
                        r={radius}
                        fill="transparent"
                        stroke={seg.color}
                        strokeWidth="22"
                        strokeDasharray={seg.strokeDasharray}
                        strokeDashoffset={seg.strokeDashoffset}
                      />
                    ))}
                  </g>
                </svg>
                <DonutCenter>
                  <span>Spent</span>
                  <strong>{formatCurrency(summary.totalSpent, currency)}</strong>
                </DonutCenter>
              </DonutSvgWrap>

              <LegendList>
                {categoryBreakdown.map((c) => (
                  <LegendRow key={c.category}>
                    <LegendLabel>
                      <ColorDot $color={CATEGORY_MAP[c.category]?.color || "#64748b"} />
                      <span>{c.label}</span>
                    </LegendLabel>
                    <span>
                      <strong>{formatCurrency(c.amount, currency)}</strong> ({c.percentage}%)
                    </span>
                  </LegendRow>
                ))}
              </LegendList>
            </DonutLayout>
          )}
        </PanelCard>

        <PanelCard>
          <PanelHeader>
            <h3>
              <FaUsers color="#7c5cff" />{" "}
              {breakdownTab === "daily" ? "Spending by Day" : "Spending by Member"}
            </h3>
            <TabSwitch>
              <button
                type="button"
                className={breakdownTab === "daily" ? "active" : ""}
                onClick={() => setBreakdownTab("daily")}
              >
                By Day
              </button>
              <button
                type="button"
                className={breakdownTab === "members" ? "active" : ""}
                onClick={() => setBreakdownTab("members")}
              >
                By Member
              </button>
            </TabSwitch>
          </PanelHeader>

          {breakdownTab === "daily" ? (
            dailyBreakdown.length === 0 ? (
              <EmptyBox style={{ padding: "1.75rem 1rem" }}>
                No daily spending data yet.
              </EmptyBox>
            ) : (
              <BarList>
                {dailyBreakdown.map((d) => (
                  <BarRow key={d.label}>
                    <BarHeader>
                      <span>
                        {d.label}
                        {d.date ? ` (${d.date})` : ""}
                      </span>
                      <span>{formatCurrency(d.amount, currency)}</span>
                    </BarHeader>
                    <BarTrack>
                      <BarFill
                        $amount={d.amount}
                        $width={(d.amount / maxDailySpend) * 100}
                        $color="#1e3a8a"
                      />
                    </BarTrack>
                  </BarRow>
                ))}
              </BarList>
            )
          ) : memberBreakdown.length === 0 ? (
            <EmptyBox style={{ padding: "1.75rem 1rem" }}>
              No member contributions recorded yet.
            </EmptyBox>
          ) : (
            <BarList>
              {memberBreakdown.map((m) => (
                <BarRow key={m.username}>
                  <BarHeader>
                    <span>
                      {m.username} ({m.count})
                    </span>
                    <span>
                      {formatCurrency(m.amount, currency)} ({m.percentage}%)
                    </span>
                  </BarHeader>
                  <BarTrack>
                    <BarFill
                      $amount={m.amount}
                      $width={(m.amount / maxMemberSpend) * 100}
                      $color="#7c5cff"
                    />
                  </BarTrack>
                </BarRow>
              ))}
            </BarList>
          )}
        </PanelCard>
      </ChartsGrid>

      <PanelCard>
        <PanelHeader>
          <h3>
            <FaReceipt color="#1e3a8a" /> Trip Expenses ({visibleExpenses.length})
          </h3>
          {canEdit && (
            <PrimaryBtn
              type="button"
              onClick={() =>
                setExpenseModal({ open: true, editingExpense: null })
              }
            >
              <FaPlus /> Add Expense
            </PrimaryBtn>
          )}
        </PanelHeader>

        <Toolbar>
          <FilterPills>
            <Pill
              type="button"
              $active={categoryFilter === "all"}
              onClick={() => setCategoryFilter("all")}
            >
              All
            </Pill>
            {EXPENSE_CATEGORIES.map((cat) => (
              <Pill
                key={cat.id}
                type="button"
                $active={categoryFilter === cat.id}
                onClick={() => setCategoryFilter(cat.id)}
              >
                {cat.label}
              </Pill>
            ))}
          </FilterPills>

          <FilterControls>
            <SelectInput
              aria-label="Filter expenses by day"
              value={dayFilter}
              onChange={(e) => setDayFilter(e.target.value)}
            >
              <option value="">All Days</option>
              <option value="general">General / Unassigned</option>
              {(data.days || []).map((d) => (
                <option key={d.id} value={d.id}>
                  Day {d.dayNumber}
                </option>
              ))}
            </SelectInput>

            <SearchWrap>
              <FaSearch />
              <input
                type="text"
                placeholder="Search expenses..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </SearchWrap>
          </FilterControls>
        </Toolbar>

        {visibleExpenses.length === 0 ? (
          <EmptyBox>
            <FaReceipt size={28} color="#94a3b8" style={{ marginBottom: 8 }} />
            <p style={{ margin: 0 }}>
              No expenses match the current filter.
            </p>
          </EmptyBox>
        ) : (
          <ExpenseList>
            {visibleExpenses.map((exp) => {
              const catInfo = CATEGORY_MAP[exp.category] || CATEGORY_MAP.other;
              return (
                <ExpenseRow key={exp.id}>
                  <ExpenseLeft>
                    <ExpenseTitleRow>
                      <strong>{exp.title}</strong>
                      <Badge $bg={`${catInfo.color}18`} $color={catInfo.color}>
                        {catInfo.label}
                      </Badge>
                      {exp.dayNumber && (
                        <Badge $bg="#eff6ff" $color="#1e40af">
                          Day {exp.dayNumber}
                        </Badge>
                      )}
                    </ExpenseTitleRow>
                    <ExpenseMeta>
                      {exp.expenseDate && <span>Date: {exp.expenseDate}</span>}
                      {exp.paidByDetails?.username && (
                        <span>Paid by {exp.paidByDetails.username}</span>
                      )}
                      {exp.description && <span>{exp.description}</span>}
                      {exp.notes && <span>{exp.notes}</span>}
                      {exp.receiptImage && (
                        <a
                          href={exp.receiptImage}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: "#1e3a8a", fontWeight: 600 }}
                        >
                          View Receipt
                        </a>
                      )}
                    </ExpenseMeta>
                  </ExpenseLeft>

                  <ExpenseRight>
                    <AmountTag>{formatCurrency(exp.amount, exp.currency || currency)}</AmountTag>
                    {canEdit && (
                      <>
                        <IconBtn
                          type="button"
                          title="Edit expense"
                          onClick={() =>
                            setExpenseModal({ open: true, editingExpense: exp })
                          }
                        >
                          <FaEdit />
                        </IconBtn>
                        <IconBtn
                          type="button"
                          title="Delete expense"
                          $bg="#fef2f2"
                          $color="#b91c1c"
                          $hoverBg="#fee2e2"
                          onClick={() => handleDeleteExpense(exp)}
                        >
                          <FaTrash />
                        </IconBtn>
                      </>
                    )}
                  </ExpenseRight>
                </ExpenseRow>
              );
            })}
          </ExpenseList>
        )}
      </PanelCard>

      {expenseModal.open && (
        <ExpenseFormModal
          planId={planId}
          currency={currency}
          days={data.days || []}
          members={membersList}
          editingExpense={expenseModal.editingExpense}
          onClose={() => setExpenseModal({ open: false, editingExpense: null })}
          onSaved={async () => {
            setExpenseModal({ open: false, editingExpense: null });
            await loadBudgetData(true);
          }}
        />
      )}
    </Wrapper>
  );
}

export default TripBudgetWorkspace;
