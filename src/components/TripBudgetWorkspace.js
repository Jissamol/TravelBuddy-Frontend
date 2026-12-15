import React, { useCallback, useEffect, useMemo, useState } from "react";
import styled from "styled-components";
import {
  FaChartBar,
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

const OverBudgetAlert = styled.div`
  background: linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%);
  border: 1px solid #fca5a5;
  color: #991b1b;
  border-radius: 14px;
  padding: 0.9rem 1.15rem;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.92rem;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(220, 38, 38, 0.08);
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
  gap: 1.4rem;
  flex-wrap: wrap;
  justify-content: center;
`;

const DonutSvgWrap = styled.div`
  position: relative;
  width: 170px;
  height: 170px;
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
  padding: 0.75rem;
  pointer-events: none;
  span {
    font-size: 0.7rem;
    color: #64748b;
    font-weight: 600;
    text-transform: uppercase;
  }
  strong {
    font-size: 0.92rem;
    color: #0f172a;
    font-weight: 800;
  }
`;

const LegendList = styled.div`
  flex: 1;
  min-width: 220px;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
`;

const LegendRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  font-size: 0.83rem;
  color: #334155;
  padding: 0.25rem 0.45rem;
  border-radius: 8px;
  background: ${(p) => (p.$highlighted ? "#f1f5f9" : "transparent")};
  transition: background 0.15s;
`;

const LegendLabel = styled.div`
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-weight: 600;
`;

const ColorDot = styled.span`
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: ${(p) => p.$color};
  flex-shrink: 0;
`;

const DailyChartScroll = styled.div`
  width: 100%;
  overflow-x: auto;
  padding-bottom: 0.25rem;
`;

const MemberGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 0.9rem;
`;

const MemberCard = styled.div`
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 0.95rem 1rem;
  background: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
`;

const MemberTop = styled.div`
  display: flex;
  align-items: center;
  gap: 0.65rem;
`;

const MemberAvatar = styled.div`
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #1e3a8a;
  color: #ffffff;
  font-weight: 700;
  font-size: 0.92rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

const BarTrack = styled.div`
  width: 100%;
  height: 8px;
  background: #e2e8f0;
  border-radius: 999px;
  overflow: hidden;
`;

const BarFill = styled.div`
  height: 100%;
  width: ${(p) => Math.max(p.$amount > 0 ? 4 : 0, p.$width || 0)}%;
  background: ${(p) => p.$color || "#7c5cff"};
  border-radius: 999px;
  transition: width 0.3s ease;
`;

const Toolbar = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
`;

const FilterPills = styled.div`
  display: flex;
  align-items: center;
  gap: 0.45rem;
  flex-wrap: wrap;
`;

const Pill = styled.button`
  padding: 0.36rem 0.78rem;
  border-radius: 999px;
  border: 1px solid ${(p) => (p.$active ? "#1e3a8a" : "#cbd5e1")};
  background: ${(p) => (p.$active ? "#1e3a8a" : "#ffffff")};
  color: ${(p) => (p.$active ? "#ffffff" : "#475569")};
  font-size: 0.79rem;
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
    padding: 0.46rem 0.8rem 0.46rem 2rem;
    border: 1px solid #cbd5e1;
    border-radius: 10px;
    font-size: 0.85rem;
    outline: none;
    &:focus {
      border-color: #1e3a8a;
    }
  }
`;

const CompactInput = styled.input`
  padding: 0.44rem 0.68rem;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 0.83rem;
  color: #334155;
  background: #ffffff;
  outline: none;
`;

const SelectInput = styled.select`
  padding: 0.46rem 0.75rem;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 0.84rem;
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
  padding: 0.45rem 0.82rem;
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

const TabSwitch = styled.div`
  display: inline-flex;
  background: #f1f5f9;
  padding: 3px;
  border-radius: 10px;
  gap: 4px;
  button {
    border: none;
    padding: 0.36rem 0.78rem;
    border-radius: 8px;
    font-size: 0.8rem;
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

const ExpenseList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
`;

const MemberGroupBlock = styled.div`
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  overflow: hidden;
  margin-bottom: 0.9rem;
`;

const MemberGroupHeader = styled.div`
  background: #f8fafc;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 700;
  color: #0f172a;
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
  align-items: flex-start;
  gap: 0.85rem;
  flex: 1;
  min-width: 240px;
`;

const ReceiptThumb = styled.img`
  width: 56px;
  height: 56px;
  border-radius: 10px;
  object-fit: cover;
  border: 1px solid #cbd5e1;
  cursor: pointer;
  flex-shrink: 0;
  &:hover {
    opacity: 0.88;
  }
`;

const ExpenseDetails = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  flex: 1;
  min-width: 0;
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
  gap: 0.7rem;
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

const LightboxOverlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.88);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2200;
  padding: 1.5rem;
`;

function TripBudgetWorkspace({ planId, shareToken = null, onPlanLoaded }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [actionError, setActionError] = useState("");

  // Filters & sorting
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [dayFilter, setDayFilter] = useState("");
  const [memberFilter, setMemberFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [ledgerView, setLedgerView] = useState("list"); // list | grouped
  const [hoveredCategory, setHoveredCategory] = useState(null);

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
  const [receiptLightbox, setReceiptLightbox] = useState(null);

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
            paidBy: memberFilter,
            startDate,
            endDate,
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
    [
      planId,
      categoryFilter,
      dayFilter,
      memberFilter,
      startDate,
      endDate,
      shareToken,
      onPlanLoaded,
    ]
  );

  useEffect(() => {
    loadBudgetData(false);
  }, [loadBudgetData]);

  useEffect(() => {
    if (!planId || expenseModal.open || showBudgetEditor || receiptLightbox) {
      return undefined;
    }
    const timer = setInterval(() => {
      loadBudgetData(true);
    }, 15000);
    return () => clearInterval(timer);
  }, [planId, expenseModal.open, showBudgetEditor, receiptLightbox, loadBudgetData]);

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
    const items = [...(data?.expenses || [])];
    const q = searchTerm.trim().toLowerCase();
    const filtered = q
      ? items.filter(
          (exp) =>
            exp.title.toLowerCase().includes(q) ||
            (exp.description && exp.description.toLowerCase().includes(q)) ||
            (exp.notes && exp.notes.toLowerCase().includes(q))
        )
      : items;

    const toTimestamp = (exp) => {
      const dateVal = exp.expenseDate ? `${exp.expenseDate}T00:00:00` : exp.createdAt;
      return new Date(dateVal || 0).getTime();
    };

    if (sortBy === "highest") {
      return filtered.sort((a, b) => Number(b.amount) - Number(a.amount));
    }
    if (sortBy === "oldest") {
      return filtered.sort((a, b) => toTimestamp(a) - toTimestamp(b));
    }
    // newest
    return filtered.sort((a, b) => toTimestamp(b) - toTimestamp(a));
  }, [data, searchTerm, sortBy]);

  const groupedByMember = useMemo(() => {
    const groups = {};
    visibleExpenses.forEach((exp) => {
      const key =
        exp.paidByDetails?.username ||
        exp.createdByDetails?.username ||
        "Unassigned";
      if (!groups[key]) {
        groups[key] = { username: key, total: 0, items: [] };
      }
      groups[key].total += Number(exp.amount || 0);
      groups[key].items.push(exp);
    });
    return Object.values(groups).sort((a, b) => b.total - a.total);
  }, [visibleExpenses]);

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

  const clearFilters = () => {
    setCategoryFilter("all");
    setDayFilter("");
    setMemberFilter("");
    setStartDate("");
    setEndDate("");
    setSearchTerm("");
    setSortBy("newest");
  };

  const hasActiveFilters =
    categoryFilter !== "all" ||
    Boolean(dayFilter) ||
    Boolean(memberFilter) ||
    Boolean(startDate) ||
    Boolean(endDate) ||
    Boolean(searchTerm.trim());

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
  const totalSpentVal = summary.totalExpenses ?? summary.totalSpent ?? 0;
  const percentUsedVal = summary.percentageSpent ?? summary.percentUsed ?? 0;

  // Doughnut SVG math
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;
  const donutSegments = categoryBreakdown
    .filter((c) => c.amount > 0 && totalSpentVal > 0)
    .map((c) => {
      const fraction = c.amount / totalSpentVal;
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

  const hoveredCatData = hoveredCategory
    ? categoryBreakdown.find((c) => c.category === hoveredCategory)
    : null;

  // Daily Bar Chart SVG math
  const maxDailySpend = Math.max(1, ...dailyBreakdown.map((d) => d.amount));
  const barSlotWidth = 64;
  const barChartWidth = Math.max(360, dailyBreakdown.length * barSlotWidth + 32);
  const barAreaHeight = 140;

  const renderExpenseRow = (exp) => {
    const catInfo = CATEGORY_MAP[exp.category] || CATEGORY_MAP.other;
    return (
      <ExpenseRow key={exp.id}>
        <ExpenseLeft>
          {exp.receiptImage && (
            <ReceiptThumb
              src={exp.receiptImage}
              alt={`Receipt for ${exp.title}`}
              title="Click to enlarge receipt"
              onClick={() => setReceiptLightbox(exp.receiptImage)}
            />
          )}
          <ExpenseDetails>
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
              {exp.notes && <span>Note: {exp.notes}</span>}
            </ExpenseMeta>
          </ExpenseDetails>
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
  };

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

      {summary.isOverBudget && (
        <OverBudgetAlert role="status">
          <FaExclamationTriangle size={18} />
          <span>
            Budget Exceeded! Spending is{" "}
            {formatCurrency(Math.abs(summary.remainingBudget), currency)} over your{" "}
            {formatCurrency(summary.totalBudget, currency)} budget ({percentUsedVal}%
            used).
          </span>
        </OverBudgetAlert>
      )}

      <KpiGrid>
        <KpiCard>
          <KpiTop>
            <span>Total Trip Budget ({currency})</span>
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
            <span>Total Amount Spent</span>
            <FaCoins color="#7c5cff" />
          </KpiTop>
          <KpiValue>{formatCurrency(totalSpentVal, currency)}</KpiValue>
          <KpiSub>
            <span>{summary.expenseCount || 0} recorded expense(s)</span>
          </KpiSub>
        </KpiCard>

        <KpiCard>
          <KpiTop>
            <span>{summary.isOverBudget ? "Over Budget By" : "Remaining Budget"}</span>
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
                ? "Expenses exceed budget"
                : "Available to spend"
              : "Owner can set a trip budget"}
          </KpiSub>
        </KpiCard>

        <KpiCard>
          <KpiTop>
            <span>Budget Used</span>
            <FaChartPie color="#f59e0b" />
          </KpiTop>
          <KpiValue>{summary.totalBudget > 0 ? `${percentUsedVal}%` : "—"}</KpiValue>
          <ProgressTrack>
            <ProgressFill
              $percent={summary.totalBudget > 0 ? percentUsedVal : 0}
            />
          </ProgressTrack>
          <KpiSub>
            <span>
              {summary.totalBudget > 0
                ? percentUsedVal >= 100
                  ? "Budget limit reached"
                  : `${Math.max(0, 100 - percentUsedVal).toFixed(1)}% remaining`
                : "Set budget to track %"}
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
            <SecondaryBtn type="button" onClick={() => setShowBudgetEditor(false)}>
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
              <FaChartPie color="#1e3a8a" /> Category-wise Expenses
            </h3>
          </PanelHeader>

          {totalSpentVal <= 0 ? (
            <EmptyBox style={{ padding: "1.75rem 1rem" }}>
              No expenses recorded yet. Add an expense to view category breakdown.
            </EmptyBox>
          ) : (
            <DonutLayout>
              <DonutSvgWrap>
                <svg width="170" height="170" viewBox="0 0 170 170">
                  <circle
                    cx="85"
                    cy="85"
                    r={radius}
                    fill="transparent"
                    stroke="#f1f5f9"
                    strokeWidth="24"
                  />
                  <g transform="rotate(-90 85 85)">
                    {donutSegments.map((seg) => (
                      <circle
                        key={seg.category}
                        cx="85"
                        cy="85"
                        r={radius}
                        fill="transparent"
                        stroke={seg.color}
                        strokeWidth={hoveredCategory === seg.category ? "28" : "24"}
                        strokeDasharray={seg.strokeDasharray}
                        strokeDashoffset={seg.strokeDashoffset}
                        style={{ cursor: "pointer", transition: "stroke-width 0.15s" }}
                        onMouseEnter={() => setHoveredCategory(seg.category)}
                        onMouseLeave={() => setHoveredCategory(null)}
                      />
                    ))}
                  </g>
                </svg>
                <DonutCenter>
                  <span>{hoveredCatData ? hoveredCatData.label : "Spent"}</span>
                  <strong>
                    {hoveredCatData
                      ? formatCurrency(hoveredCatData.amount, currency)
                      : formatCurrency(totalSpentVal, currency)}
                  </strong>
                </DonutCenter>
              </DonutSvgWrap>

              <LegendList>
                {categoryBreakdown.map((c) => (
                  <LegendRow
                    key={c.category}
                    $highlighted={hoveredCategory === c.category}
                    onMouseEnter={() => setHoveredCategory(c.category)}
                    onMouseLeave={() => setHoveredCategory(null)}
                  >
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
              <FaChartBar color="#1e3a8a" /> Daily Spending Bar Chart
            </h3>
            {summary.monthlyBreakdown?.length > 0 && (
              <span style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: 600 }}>
                {summary.monthlyBreakdown
                  .map((m) => `${m.label}: ${formatCurrency(m.amount, currency)}`)
                  .join(" • ")}
              </span>
            )}
          </PanelHeader>

          {dailyBreakdown.length === 0 ? (
            <EmptyBox style={{ padding: "1.75rem 1rem" }}>
              No daily spending data yet.
            </EmptyBox>
          ) : (
            <DailyChartScroll>
              <svg
                width={barChartWidth}
                height={barAreaHeight + 52}
                viewBox={`0 0 ${barChartWidth} ${barAreaHeight + 52}`}
                role="img"
                aria-label="Daily spending bar chart"
              >
                {[0.25, 0.5, 0.75, 1].map((ratio) => {
                  const y = barAreaHeight + 18 - ratio * barAreaHeight;
                  return (
                    <line
                      key={ratio}
                      x1="12"
                      y1={y}
                      x2={barChartWidth - 12}
                      y2={y}
                      stroke="#f1f5f9"
                      strokeWidth="1"
                    />
                  );
                })}
                <line
                  x1="12"
                  y1={barAreaHeight + 18}
                  x2={barChartWidth - 12}
                  y2={barAreaHeight + 18}
                  stroke="#cbd5e1"
                  strokeWidth="1.5"
                />
                {dailyBreakdown.map((d, idx) => {
                  const barHeight =
                    d.amount > 0
                      ? Math.max(8, (d.amount / maxDailySpend) * (barAreaHeight - 10))
                      : 0;
                  const x = 24 + idx * barSlotWidth;
                  const y = barAreaHeight + 18 - barHeight;
                  return (
                    <g key={`${d.label}-${idx}`}>
                      <rect
                        x={x}
                        y={y}
                        width="34"
                        height={barHeight}
                        rx="6"
                        fill="#1e3a8a"
                      />
                      {d.amount > 0 && (
                        <text
                          x={x + 17}
                          y={Math.max(12, y - 5)}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="700"
                          fill="#0f172a"
                        >
                          {Math.round(d.amount)}
                        </text>
                      )}
                      <text
                        x={x + 17}
                        y={barAreaHeight + 35}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="600"
                        fill="#475569"
                      >
                        {d.label.length > 9 ? `${d.label.slice(5)}` : d.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </DailyChartScroll>
          )}
        </PanelCard>
      </ChartsGrid>

      <PanelCard>
        <PanelHeader>
          <h3>
            <FaUsers color="#7c5cff" /> Group Expense Overview (Member-wise Spending)
          </h3>
        </PanelHeader>

        {memberBreakdown.length === 0 ? (
          <EmptyBox style={{ padding: "1.5rem 1rem" }}>
            No member spending recorded yet.
          </EmptyBox>
        ) : (
          <MemberGrid>
            {memberBreakdown.map((m) => (
              <MemberCard key={m.username}>
                <MemberTop>
                  <MemberAvatar>
                    {(m.username || "U")[0].toUpperCase()}
                  </MemberAvatar>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontWeight: 700,
                        color: "#0f172a",
                        fontSize: "0.94rem",
                      }}
                    >
                      {m.username}
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "#64748b" }}>
                      {m.count} expense(s) • {m.percentage}% of total
                    </div>
                  </div>
                </MemberTop>
                <div
                  style={{
                    fontSize: "1.12rem",
                    fontWeight: 800,
                    color: "#1e3a8a",
                  }}
                >
                  {formatCurrency(m.amount, currency)}
                </div>
                <BarTrack>
                  <BarFill $amount={m.amount} $width={m.percentage} $color="#7c5cff" />
                </BarTrack>
              </MemberCard>
            ))}
          </MemberGrid>
        )}
      </PanelCard>

      <PanelCard>
        <PanelHeader>
          <h3>
            <FaReceipt color="#1e3a8a" /> Trip Expenses ({visibleExpenses.length})
          </h3>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
            <TabSwitch>
              <button
                type="button"
                className={ledgerView === "list" ? "active" : ""}
                onClick={() => setLedgerView("list")}
              >
                List View
              </button>
              <button
                type="button"
                className={ledgerView === "grouped" ? "active" : ""}
                onClick={() => setLedgerView("grouped")}
              >
                Grouped by Member
              </button>
            </TabSwitch>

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
          </div>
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
            <CompactInput
              type="date"
              aria-label="Start date filter"
              title="From date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <span style={{ fontSize: "0.8rem", color: "#64748b" }}>to</span>
            <CompactInput
              type="date"
              aria-label="End date filter"
              title="To date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />

            <SelectInput
              aria-label="Filter expenses by member"
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
            >
              <option value="">All Members</option>
              {membersList.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.username}
                </option>
              ))}
            </SelectInput>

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

            <SelectInput
              aria-label="Sort expenses"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="newest">Sort: Newest</option>
              <option value="oldest">Sort: Oldest</option>
              <option value="highest">Sort: Highest Amount</option>
            </SelectInput>

            <SearchWrap>
              <FaSearch />
              <input
                type="text"
                placeholder="Search title or notes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </SearchWrap>

            {hasActiveFilters && (
              <SecondaryBtn type="button" onClick={clearFilters}>
                <FaTimes /> Reset
              </SecondaryBtn>
            )}
          </FilterControls>
        </Toolbar>

        {visibleExpenses.length === 0 ? (
          <EmptyBox>
            <FaReceipt size={28} color="#94a3b8" style={{ marginBottom: 8 }} />
            <p style={{ margin: 0 }}>No expenses match the current filters.</p>
          </EmptyBox>
        ) : ledgerView === "grouped" ? (
          <div>
            {groupedByMember.map((group) => (
              <MemberGroupBlock key={group.username}>
                <MemberGroupHeader>
                  <span>
                    {group.username} ({group.items.length} expense
                    {group.items.length === 1 ? "" : "s"})
                  </span>
                  <span style={{ color: "#1e3a8a" }}>
                    {formatCurrency(group.total, currency)}
                  </span>
                </MemberGroupHeader>
                <div style={{ padding: "0.75rem", display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                  {group.items.map(renderExpenseRow)}
                </div>
              </MemberGroupBlock>
            ))}
          </div>
        ) : (
          <ExpenseList>{visibleExpenses.map(renderExpenseRow)}</ExpenseList>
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

      {receiptLightbox && (
        <LightboxOverlay onClick={() => setReceiptLightbox(null)}>
          <img
            src={receiptLightbox}
            alt="Expense receipt"
            style={{ maxWidth: "90vw", maxHeight: "88vh", borderRadius: 12 }}
            onClick={(e) => e.stopPropagation()}
          />
          <button
            type="button"
            aria-label="Close receipt preview"
            onClick={() => setReceiptLightbox(null)}
            style={{
              position: "absolute",
              top: "1.5rem",
              right: "1.5rem",
              background: "rgba(255,255,255,0.15)",
              border: "none",
              color: "#fff",
              width: 40,
              height: 40,
              borderRadius: "50%",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <FaTimes size={20} />
          </button>
        </LightboxOverlay>
      )}
    </Wrapper>
  );
}

export default TripBudgetWorkspace;
