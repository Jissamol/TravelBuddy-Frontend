import React, { useState } from "react";
import styled from "styled-components";
import { FaCalendarAlt, FaPlus, FaSave, FaSpinner, FaTimes } from "react-icons/fa";
import { createTripDay, extractApiError, updateTripDay } from "../api/dayPlannerApi";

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

const Card = styled.div`
  background: #ffffff;
  width: 100%;
  max-width: 460px;
  border-radius: 18px;
  box-shadow: 0 25px 50px rgba(15, 23, 42, 0.25);
  overflow: hidden;
`;

const Header = styled.div`
  padding: 1.15rem 1.4rem;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  h3 {
    margin: 0;
    font-size: 1.15rem;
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
  width: 32px;
  height: 32px;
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
  padding: 1.4rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const FieldGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  label {
    font-size: 0.85rem;
    font-weight: 600;
    color: #334155;
  }
  input,
  textarea {
    padding: 0.65rem 0.85rem;
    border: 1px solid #cbd5e1;
    border-radius: 10px;
    font-size: 0.94rem;
    color: #0f172a;
    outline: none;
    &:focus {
      border-color: #1e3a8a;
      box-shadow: 0 0 0 3px rgba(30, 58, 138, 0.1);
    }
  }
  textarea {
    min-height: 84px;
    resize: vertical;
  }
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
  padding: 0.65rem 1.1rem;
  border-radius: 10px;
  font-weight: 600;
  cursor: pointer;
  &:hover {
    background: #e2e8f0;
  }
`;

const SaveBtn = styled.button`
  background: #1e3a8a;
  color: #ffffff;
  border: none;
  padding: 0.65rem 1.25rem;
  border-radius: 10px;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  &:hover {
    background: #1e40af;
  }
  &:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }
`;

const ErrorBox = styled.div`
  background: #fef2f2;
  color: #b91c1c;
  border: 1px solid #fecaca;
  padding: 0.6rem 0.8rem;
  border-radius: 10px;
  font-size: 0.86rem;
`;

function DayDetailsModal({ planId, nextDayNumber, editingDay = null, onClose, onSaved }) {
  const isEditing = Boolean(editingDay);
  const [date, setDate] = useState(editingDay?.date || "");
  const [description, setDescription] = useState(editingDay?.description || "");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");

    try {
      const payload = {
        date: date || null,
        description: description.trim(),
      };
      if (isEditing) {
        await updateTripDay(editingDay.id, payload);
      } else {
        await createTripDay(planId, {
          dayNumber: nextDayNumber,
          ...payload,
        });
      }
      onSaved();
    } catch (err) {
      setErrorMsg(extractApiError(err, "Failed to save trip day."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Overlay onClick={onClose}>
      <Card onClick={(e) => e.stopPropagation()}>
        <Header>
          <h3>
            <FaCalendarAlt color="#1e3a8a" />
            {isEditing ? `Edit Day ${editingDay.dayNumber}` : `Add Day ${nextDayNumber}`}
          </h3>
          <CloseBtn type="button" onClick={onClose}>
            <FaTimes />
          </CloseBtn>
        </Header>

        <Form onSubmit={handleSubmit}>
          {errorMsg && <ErrorBox>{errorMsg}</ErrorBox>}

          <FieldGroup>
            <label htmlFor="trip-day-date">Date (Optional)</label>
            <input
              id="trip-day-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </FieldGroup>

          <FieldGroup>
            <label htmlFor="trip-day-desc">Day Overview / Notes (Optional)</label>
            <textarea
              id="trip-day-desc"
              placeholder="e.g., Explore local beaches, sunset dinner, check-in..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </FieldGroup>

          <Actions>
            <CancelBtn type="button" onClick={onClose}>
              Cancel
            </CancelBtn>
            <SaveBtn type="submit" disabled={saving}>
              {saving ? (
                <>
                  <FaSpinner className="spin" /> Saving...
                </>
              ) : isEditing ? (
                <>
                  <FaSave /> Save Day
                </>
              ) : (
                <>
                  <FaPlus /> Add Day {nextDayNumber}
                </>
              )}
            </SaveBtn>
          </Actions>
        </Form>
      </Card>
    </Overlay>
  );
}

export default DayDetailsModal;
