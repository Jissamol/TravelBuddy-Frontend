import React, { useState } from "react";
import styled from "styled-components";
import {
  FaCalendarAlt,
  FaCamera,
  FaMoneyBillWave,
  FaPlus,
  FaSave,
  FaSpinner,
  FaTags,
  FaTimes,
  FaUser,
} from "react-icons/fa";
import {
  CURRENCY_OPTIONS,
  EXPENSE_CATEGORIES,
  createTripExpense,
  updateTripExpense,
} from "../api/budgetApi";
import { extractApiError } from "../api/dayPlannerApi";

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2050;
  padding: 1rem;
`;

const ModalCard = styled.div`
  background: #ffffff;
  width: 100%;
  max-width: 540px;
  max-height: 92vh;
  border-radius: 20px;
  box-shadow: 0 25px 50px rgba(15, 23, 42, 0.25);
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const Header = styled.div`
  padding: 1.2rem 1.5rem;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  h3 {
    margin: 0;
    font-size: 1.2rem;
    font-weight: 700;
    color: #0f172a;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
`;

const CloseBtn = styled.button`
  border: none;
  background: #f1f5f9;
  color: #475569;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  &:hover {
    background: #e2e8f0;
    color: #0f172a;
  }
`;

const Form = styled.form`
  padding: 1.4rem 1.5rem;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const Row = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.95rem;
  @media (max-width: 540px) {
    grid-template-columns: 1fr;
  }
`;

const FieldGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  label {
    font-size: 0.84rem;
    font-weight: 600;
    color: #334155;
    display: flex;
    align-items: center;
    gap: 0.35rem;
  }
  input,
  select,
  textarea {
    padding: 0.62rem 0.85rem;
    border: 1px solid #cbd5e1;
    border-radius: 10px;
    font-size: 0.94rem;
    color: #0f172a;
    background: #ffffff;
    outline: none;
    &:focus {
      border-color: #1e3a8a;
      box-shadow: 0 0 0 3px rgba(30, 58, 138, 0.1);
    }
  }
  textarea {
    min-height: 76px;
    resize: vertical;
  }
`;

const ErrorBanner = styled.div`
  background: #fef2f2;
  color: #b91c1c;
  border: 1px solid #fecaca;
  padding: 0.65rem 0.85rem;
  border-radius: 10px;
  font-size: 0.88rem;
`;

const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 0.25rem;
`;

const CancelBtn = styled.button`
  background: #f1f5f9;
  color: #475569;
  border: none;
  padding: 0.7rem 1.15rem;
  border-radius: 10px;
  font-weight: 600;
  cursor: pointer;
  &:hover {
    background: #e2e8f0;
  }
`;

const SubmitBtn = styled.button`
  background: #1e3a8a;
  color: #ffffff;
  border: none;
  padding: 0.7rem 1.3rem;
  border-radius: 10px;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  &:hover:not(:disabled) {
    background: #1e40af;
  }
  &:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }
`;

function ExpenseFormModal({
  planId,
  currency = "USD",
  days = [],
  members = [],
  editingExpense = null,
  onClose,
  onSaved,
}) {
  const isEditing = Boolean(editingExpense);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [formData, setFormData] = useState({
    title: editingExpense?.title || "",
    description: editingExpense?.description || "",
    amount: editingExpense?.amount ? String(editingExpense.amount) : "",
    currency: editingExpense?.currency || currency || "USD",
    category: editingExpense?.category || "food",
    expenseDate: editingExpense?.expenseDate || "",
    tripDay: editingExpense?.tripDay ? String(editingExpense.tripDay) : "",
    paidBy: editingExpense?.paidBy ? String(editingExpense.paidBy) : "",
    notes: editingExpense?.notes || "",
  });
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptPreview, setReceiptPreview] = useState(
    editingExpense?.receiptImage || ""
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");

    const numericAmount = Number(formData.amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setErrorMsg("Please enter a valid amount greater than 0.");
      setSaving(false);
      return;
    }

    try {
      let payload;
      if (receiptFile) {
        payload = new FormData();
        payload.append("title", formData.title.trim());
        payload.append("description", formData.description.trim());
        payload.append("amount", numericAmount.toFixed(2));
        payload.append("currency", formData.currency || currency || "USD");
        payload.append("category", formData.category);
        if (formData.expenseDate) payload.append("expense_date", formData.expenseDate);
        if (formData.tripDay) payload.append("trip_day", formData.tripDay);
        if (formData.paidBy) payload.append("paid_by", formData.paidBy);
        payload.append("notes", formData.notes.trim());
        payload.append("receipt_image", receiptFile);
      } else {
        payload = {
          title: formData.title.trim(),
          description: formData.description.trim(),
          amount: numericAmount.toFixed(2),
          currency: formData.currency || currency || "USD",
          category: formData.category,
          expenseDate: formData.expenseDate || null,
          tripDay: formData.tripDay ? Number(formData.tripDay) : null,
          paidBy: formData.paidBy ? Number(formData.paidBy) : null,
          notes: formData.notes.trim(),
        };
      }

      if (isEditing) {
        await updateTripExpense(editingExpense.id, payload);
      } else {
        await createTripExpense(planId, payload);
      }
      onSaved();
    } catch (err) {
      setErrorMsg(extractApiError(err, "Failed to save expense."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Overlay onClick={onClose}>
      <ModalCard onClick={(e) => e.stopPropagation()}>
        <Header>
          <h3>
            <FaMoneyBillWave color="#1e3a8a" />
            {isEditing ? "Edit Expense" : "Record Expense"}
          </h3>
          <CloseBtn type="button" onClick={onClose}>
            <FaTimes />
          </CloseBtn>
        </Header>

        <Form onSubmit={handleSubmit}>
          {errorMsg && <ErrorBanner>{errorMsg}</ErrorBanner>}

          <FieldGroup>
            <label htmlFor="expense-title">Expense Title *</label>
            <input
              id="expense-title"
              type="text"
              required
              placeholder="e.g., Hotel Check-in, Airport Taxi, Dinner"
              value={formData.title}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, title: e.target.value }))
              }
            />
          </FieldGroup>

          <Row>
            <FieldGroup>
              <label htmlFor="expense-amount">Amount *</label>
              <input
                id="expense-amount"
                type="number"
                step="0.01"
                min="0.01"
                required
                placeholder="0.00"
                value={formData.amount}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, amount: e.target.value }))
                }
              />
            </FieldGroup>

            <FieldGroup>
              <label htmlFor="expense-currency">Currency</label>
              <select
                id="expense-currency"
                value={formData.currency}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, currency: e.target.value }))
                }
              >
                {CURRENCY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>
            </FieldGroup>
          </Row>

          <FieldGroup>
            <label htmlFor="expense-category">
              <FaTags /> Category
            </label>
            <select
              id="expense-category"
              value={formData.category}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, category: e.target.value }))
              }
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </FieldGroup>

          <FieldGroup>
            <label htmlFor="expense-description">Description (Optional)</label>
            <input
              id="expense-description"
              type="text"
              placeholder="Brief description of the expense"
              value={formData.description}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, description: e.target.value }))
              }
            />
          </FieldGroup>

          <Row>
            <FieldGroup>
              <label htmlFor="expense-date">
                <FaCalendarAlt /> Date
              </label>
              <input
                id="expense-date"
                type="date"
                value={formData.expenseDate}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, expenseDate: e.target.value }))
                }
              />
            </FieldGroup>

            <FieldGroup>
              <label htmlFor="expense-day">Trip Day (Optional)</label>
              <select
                id="expense-day"
                value={formData.tripDay}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, tripDay: e.target.value }))
                }
              >
                <option value="">General / Unassigned</option>
                {days.map((d) => (
                  <option key={d.id} value={d.id}>
                    Day {d.dayNumber}
                    {d.date ? ` (${d.date})` : ""}
                  </option>
                ))}
              </select>
            </FieldGroup>
          </Row>

          {members.length > 0 && (
            <FieldGroup>
              <label htmlFor="expense-paid-by">
                <FaUser /> Paid By
              </label>
              <select
                id="expense-paid-by"
                value={formData.paidBy}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, paidBy: e.target.value }))
                }
              >
                <option value="">Current User (Default)</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.username}
                  </option>
                ))}
              </select>
            </FieldGroup>
          )}

          <FieldGroup>
            <label htmlFor="expense-notes">Notes (Optional)</label>
            <textarea
              id="expense-notes"
              placeholder="Receipt note, split details, or booking reference..."
              value={formData.notes}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, notes: e.target.value }))
              }
            />
          </FieldGroup>

          <FieldGroup>
            <label htmlFor="expense-receipt">
              <FaCamera /> Receipt Image (Optional)
            </label>
            <input
              id="expense-receipt"
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                setReceiptFile(file);
                if (file) {
                  setReceiptPreview(URL.createObjectURL(file));
                }
              }}
            />
            {receiptPreview && (
              <div style={{ marginTop: "0.45rem" }}>
                <img
                  src={receiptPreview}
                  alt="Receipt preview"
                  style={{
                    maxHeight: 110,
                    maxWidth: "100%",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    objectFit: "cover",
                  }}
                />
              </div>
            )}
          </FieldGroup>

          <Actions>
            <CancelBtn type="button" onClick={onClose}>
              Cancel
            </CancelBtn>
            <SubmitBtn type="submit" disabled={saving}>
              {saving ? (
                <>
                  <FaSpinner className="spin" /> Saving...
                </>
              ) : isEditing ? (
                <>
                  <FaSave /> Save Changes
                </>
              ) : (
                <>
                  <FaPlus /> Add Expense
                </>
              )}
            </SubmitBtn>
          </Actions>
        </Form>
      </ModalCard>
    </Overlay>
  );
}

export default ExpenseFormModal;
