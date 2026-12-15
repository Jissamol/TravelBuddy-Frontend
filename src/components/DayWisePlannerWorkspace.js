import React, { useCallback, useEffect, useMemo, useState } from "react";
import styled from "styled-components";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  FaArrowDown,
  FaArrowUp,
  FaCalendarAlt,
  FaCalendarDay,
  FaCamera,
  FaClock,
  FaCompass,
  FaDirections,
  FaEdit,
  FaExclamationCircle,
  FaGripVertical,
  FaHourglassHalf,
  FaMagic,
  FaMapMarkerAlt,
  FaPlus,
  FaSpinner,
  FaTimes,
  FaTrash,
} from "react-icons/fa";
import {
  autoOrganizeTripDays,
  deleteDayActivity,
  deleteTripDay,
  extractApiError,
  fetchDayPlannerOverview,
  moveDayActivity,
  reorderDayActivities,
  uploadActivityImage,
} from "../api/dayPlannerApi";
import AddDayActivityModal from "./AddDayActivityModal";
import DayDetailsModal from "./DayDetailsModal";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

const FALLBACK_IMAGE =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='800' height='540' viewBox='0 0 800 540'><rect width='800' height='540' fill='%23eef2f7'/><rect x='60' y='60' width='680' height='420' rx='28' fill='%23f8fafc' stroke='%23e2e8f0'/><circle cx='400' cy='220' r='70' fill='%23e2e8f0'/><path d='M300 360h200' stroke='%2394a3b8' stroke-width='12' stroke-linecap='round'/><path d='M260 400h280' stroke='%23cbd5e1' stroke-width='10' stroke-linecap='round'/></svg>";

const ACTIVITY_COLORS = {
  sightseeing: { bg: "#eff6ff", color: "#1e40af", label: "Sightseeing" },
  food: { bg: "#fff7ed", color: "#c2410c", label: "Food" },
  accommodation: { bg: "#f0fdf4", color: "#15803d", label: "Stay" },
  transport: { bg: "#faf5ff", color: "#7e22ce", label: "Transport" },
};

const DayNavBar = styled.div`
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 0.9rem 1.2rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.9rem;
  flex-wrap: wrap;
  margin-bottom: 1.25rem;
  box-shadow: 0 4px 10px rgba(15, 23, 42, 0.04);
`;

const DayTabs = styled.div`
  display: flex;
  align-items: center;
  gap: 0.55rem;
  overflow-x: auto;
  padding-bottom: 0.15rem;
  flex: 1;
`;

const DayTab = styled.button`
  padding: 0.5rem 0.95rem;
  border-radius: 12px;
  border: 1px solid ${(p) => (p.$active ? "#1e3a8a" : "#e2e8f0")};
  background: ${(p) => (p.$active ? "#1e3a8a" : "#f8fafc")};
  color: ${(p) => (p.$active ? "#ffffff" : "#334155")};
  font-weight: 600;
  font-size: 0.86rem;
  cursor: pointer;
  white-space: nowrap;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  transition: all 0.15s ease;

  &:hover {
    background: ${(p) => (p.$active ? "#1e40af" : "#eff6ff")};
    border-color: ${(p) => (p.$active ? "#1e40af" : "#bfdbfe")};
  }

  .tab-sub {
    font-size: 0.72rem;
    font-weight: 500;
    opacity: ${(p) => (p.$active ? 0.85 : 0.75)};
  }
`;

const NavControls = styled.div`
  display: flex;
  align-items: center;
  gap: 0.55rem;
  flex-wrap: wrap;
`;

const PrimaryBtn = styled.button`
  background: #1e3a8a;
  color: #ffffff;
  border: none;
  padding: 0.58rem 1rem;
  border-radius: 10px;
  font-weight: 600;
  font-size: 0.88rem;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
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
  padding: 0.54rem 0.9rem;
  border-radius: 10px;
  font-weight: 600;
  font-size: 0.85rem;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  &:hover:not(:disabled) {
    background: #f8fafc;
    border-color: #94a3b8;
  }
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const ErrorBanner = styled.div`
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #b91c1c;
  border-radius: 12px;
  padding: 0.75rem 1rem;
  margin-bottom: 1rem;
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

const WorkspaceGrid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(320px, 0.95fr);
  gap: 1.5rem;
  align-items: start;

  @media (max-width: 1080px) {
    grid-template-columns: 1fr;
  }
`;

const DaySectionCard = styled.div`
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  overflow: hidden;
  margin-bottom: 1.25rem;
  box-shadow: 0 4px 10px rgba(15, 23, 42, 0.04);
`;

const DaySectionHeader = styled.div`
  padding: 1rem 1.25rem;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
`;

const DayHeading = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  h3 {
    margin: 0;
    font-size: 1.08rem;
    font-weight: 700;
    color: #0f172a;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
  }
  p {
    margin: 0;
    font-size: 0.85rem;
    color: #64748b;
  }
`;

const DayHeaderActions = styled.div`
  display: flex;
  align-items: center;
  gap: 0.45rem;
  flex-wrap: wrap;
`;

const BadgePill = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.25rem 0.65rem;
  border-radius: 999px;
  font-size: 0.76rem;
  font-weight: 700;
  background: ${(p) => p.$bg || "#e2e8f0"};
  color: ${(p) => p.$color || "#334155"};
`;

const TimelineContainer = styled.div`
  padding: 1.2rem 1.25rem;
  position: relative;
`;

const TimelineTrack = styled.div`
  position: relative;
  padding-left: 2.25rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;

  &::before {
    content: "";
    position: absolute;
    left: 13px;
    top: 16px;
    bottom: 16px;
    width: 2px;
    background: #cbd5e1;
  }
`;

const TimelineItemRow = styled.div`
  position: relative;
`;

const TimelineNode = styled.div`
  position: absolute;
  left: -2.25rem;
  top: 1rem;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: ${(p) => (p.$focused ? "#7c5cff" : "#1e3a8a")};
  color: #ffffff;
  font-size: 0.78rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 3px solid #ffffff;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.2);
  z-index: 2;
`;

const ActivityCard = styled.div`
  border: 1px solid
    ${(p) =>
      p.$isDropTarget
        ? "#7c5cff"
        : p.$focused
        ? "#1e3a8a"
        : "#e2e8f0"};
  background: ${(p) => (p.$isDropTarget ? "#f5f3ff" : "#ffffff")};
  opacity: ${(p) => (p.$isDragging ? 0.55 : 1)};
  border-radius: 14px;
  padding: 0.95rem;
  display: flex;
  gap: 0.9rem;
  align-items: flex-start;
  transition: box-shadow 0.2s, border-color 0.2s, background 0.15s;

  &:hover {
    border-color: ${(p) => (p.$isDropTarget ? "#7c5cff" : "#94a3b8")};
    box-shadow: 0 6px 16px rgba(15, 23, 42, 0.06);
  }

  @media (max-width: 640px) {
    flex-direction: column;
  }
`;

const DragHandle = styled.div`
  color: #94a3b8;
  cursor: grab;
  padding: 0.25rem 0.1rem;
  display: flex;
  align-items: center;
  flex-shrink: 0;
  margin-top: 0.2rem;
  &:hover {
    color: #1e3a8a;
  }
  &:active {
    cursor: grabbing;
  }
`;

const ThumbWrap = styled.div`
  position: relative;
  width: 104px;
  height: 84px;
  border-radius: 10px;
  overflow: hidden;
  flex-shrink: 0;
  background: #eef2f7;

  @media (max-width: 640px) {
    width: 100%;
    height: 150px;
  }
`;

const ThumbImg = styled.img`
  width: 100%;
  height: 100%;
  object-fit: cover;
`;

const ImageUploadBtn = styled.label`
  position: absolute;
  bottom: 6px;
  right: 6px;
  background: rgba(255, 255, 255, 0.9);
  color: #0f172a;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 0.75rem;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);
  input {
    display: none;
  }
`;

const ActivityBody = styled.div`
  flex: 1;
  min-width: 0;
`;

const ActivityTop = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
  margin-bottom: 0.35rem;
`;

const ActivityTitle = styled.h4`
  margin: 0;
  font-size: 1.02rem;
  font-weight: 700;
  color: #0f172a;
  cursor: pointer;
  &:hover {
    color: #1e3a8a;
  }
`;

const MetaRow = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.85rem;
  font-size: 0.83rem;
  color: #64748b;
  margin-bottom: 0.4rem;
  span {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }
`;

const DescriptionText = styled.p`
  margin: 0 0 0.7rem;
  font-size: 0.86rem;
  color: #475569;
  line-height: 1.45;
`;

const ActivityActions = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.45rem;
`;

const SmallBtn = styled.button`
  border: 1px solid #e2e8f0;
  background: ${(p) => p.$bg || "#f8fafc"};
  color: ${(p) => p.$color || "#334155"};
  padding: 0.35rem 0.65rem;
  border-radius: 8px;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  &:hover:not(:disabled) {
    background: ${(p) => p.$hoverBg || "#e2e8f0"};
  }
  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
`;

const MoveDaySelect = styled.select`
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #334155;
  padding: 0.32rem 0.5rem;
  border-radius: 8px;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
`;

const StickyMapCard = styled.div`
  position: sticky;
  top: 1.25rem;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05);
  display: flex;
  flex-direction: column;
`;

const MapHeader = styled.div`
  padding: 1rem 1.2rem;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  h3 {
    margin: 0;
    font-size: 1rem;
    font-weight: 700;
    color: #0f172a;
  }
  span {
    font-size: 0.82rem;
    font-weight: 600;
    color: #1e3a8a;
  }
`;

const MapBox = styled.div`
  height: 440px;
  width: 100%;
  background: #e2e8f0;
  .leaflet-container {
    width: 100%;
    height: 100%;
  }
`;

const EmptyBox = styled.div`
  background: #ffffff;
  border: 1px dashed #cbd5e1;
  border-radius: 14px;
  padding: 2rem 1.25rem;
  text-align: center;
  color: #64748b;
`;

function MapSyncController({ points, focusedPoint }) {
  const map = useMap();
  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
      if (focusedPoint) {
        map.flyTo(focusedPoint, 14, { duration: 0.7 });
      } else if (points.length === 1) {
        map.setView(points[0], 13);
      } else if (points.length > 1) {
        map.fitBounds(points, { padding: [40, 40] });
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [points, focusedPoint, map]);
  return null;
}

const createNumberedMarker = (num, isFocused) =>
  L.divIcon({
    className: "day-plan-marker",
    html: `<div style="width:${isFocused ? 32 : 28}px;height:${
      isFocused ? 32 : 28
    }px;border-radius:50%;background:${
      isFocused ? "#7c5cff" : "#1e3a8a"
    };color:#fff;font-weight:700;font-size:12px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.32);">${num}</div>`,
    iconSize: [isFocused ? 32 : 28, isFocused ? 32 : 28],
    iconAnchor: [isFocused ? 16 : 14, isFocused ? 16 : 14],
  });

const hasValidCoords = (item) => {
  const lat = Number(item?.lat ?? item?.latitude ?? 0);
  const lon = Number(item?.lon ?? item?.longitude ?? 0);
  return Number.isFinite(lat) && Number.isFinite(lon) && (lat !== 0 || lon !== 0);
};

const formatDisplayDate = (isoDate) => {
  if (!isoDate) return null;
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const formatDuration = (minutes) => {
  if (minutes === null || minutes === undefined || minutes === "") return null;
  const mins = Number(minutes);
  if (Number.isNaN(mins) || mins <= 0) return null;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hrs > 0 && rem > 0) return `${hrs}h ${rem}m`;
  if (hrs > 0) return `${hrs}h`;
  return `${rem} min`;
};

const formatTimeRange = (start, end) => {
  if (!start && !end) return null;
  const s = start ? start.slice(0, 5) : "--:--";
  const e = end ? end.slice(0, 5) : "";
  return e ? `${s} – ${e}` : s;
};

function DayWisePlannerWorkspace({
  planId,
  shareToken = null,
  onSelectDirections,
  onPlanLoaded,
  onPlanChanged,
}) {
  const [plannerData, setPlannerData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [actionError, setActionError] = useState("");
  const [activeDay, setActiveDay] = useState(1); // 0 = All Days
  const [busyAction, setBusyAction] = useState(false);

  const [focusedItemId, setFocusedItemId] = useState(null);
  const [dragState, setDragState] = useState({ itemId: null, dayNumber: null });
  const [dropTargetId, setDropTargetId] = useState(null);

  const [activityModal, setActivityModal] = useState({
    open: false,
    defaultDay: 1,
    editingItem: null,
  });
  const [dayModal, setDayModal] = useState({
    open: false,
    editingDay: null,
  });

  const [dayRouteCoords, setDayRouteCoords] = useState([]);
  const [dayRouteStats, setDayRouteStats] = useState(null);

  const loadPlannerData = useCallback(
    async (silent = false) => {
      if (!planId) return;
      if (!silent) {
        setLoading(true);
        setErrorMsg("");
      }
      try {
        const data = await fetchDayPlannerOverview(planId, shareToken);
        setPlannerData(data);
        setActiveDay((prev) => (prev > data.totalDays ? data.totalDays : prev));
        if (onPlanLoaded) onPlanLoaded(data.plan);
      } catch (err) {
        if (!silent) {
          setErrorMsg(extractApiError(err, "Unable to load day-wise itinerary."));
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [planId, shareToken, onPlanLoaded]
  );

  useEffect(() => {
    loadPlannerData(false);
  }, [loadPlannerData]);

  // Periodic collaborator sync when idle
  useEffect(() => {
    if (!planId || activityModal.open || dayModal.open) return undefined;
    const timer = setInterval(() => {
      loadPlannerData(true);
    }, 15000);
    return () => clearInterval(timer);
  }, [planId, activityModal.open, dayModal.open, loadPlannerData]);

  const notifyChanged = useCallback(async () => {
    await loadPlannerData(true);
    if (onPlanChanged) onPlanChanged();
  }, [loadPlannerData, onPlanChanged]);

  const mapItems = useMemo(() => {
    if (!plannerData?.days) return [];
    if (activeDay === 0) {
      return plannerData.days.flatMap((d) => d.items).filter(hasValidCoords);
    }
    const dayObj = plannerData.days.find((d) => d.dayNumber === activeDay);
    return (dayObj?.items || []).filter(hasValidCoords);
  }, [plannerData, activeDay]);

  const mapPoints = useMemo(
    () =>
      mapItems.map((i) => [
        Number(i.lat ?? i.latitude),
        Number(i.lon ?? i.longitude),
      ]),
    [mapItems]
  );

  const focusedPoint = useMemo(() => {
    if (!focusedItemId) return null;
    const found = mapItems.find((i) => i.id === focusedItemId);
    if (!found) return null;
    return [Number(found.lat ?? found.latitude), Number(found.lon ?? found.longitude)];
  }, [focusedItemId, mapItems]);

  useEffect(() => {
    if (mapPoints.length < 2) {
      setDayRouteCoords([]);
      setDayRouteStats(null);
      return;
    }

    let cancelled = false;
    const fetchDayRoute = async () => {
      try {
        const coordString = mapPoints.map(([lat, lon]) => `${lon},${lat}`).join(";");
        const res = await fetch(
          `https://router.project-osrm.org/route/v1/driving/${coordString}?overview=full&geometries=geojson`
        );
        const data = await res.json();
        if (!cancelled && data.routes && data.routes.length > 0) {
          const route = data.routes[0];
          setDayRouteCoords(
            route.geometry.coordinates.map(([lon, lat]) => [lat, lon])
          );
          setDayRouteStats({
            distanceKm: (route.distance / 1000).toFixed(1),
            durationMin: Math.round(route.duration / 60),
          });
        }
      } catch (err) {
        if (!cancelled) {
          setDayRouteCoords(mapPoints);
          setDayRouteStats(null);
        }
      }
    };
    fetchDayRoute();
    return () => {
      cancelled = true;
    };
  }, [mapPoints]);

  const commitDayOrder = async (dayNumber, orderedItems) => {
    const payloadItems = orderedItems.map((item, idx) => ({
      id: item.id,
      dayNumber,
      orderInDay: idx,
    }));

    setBusyAction(true);
    setActionError("");
    try {
      const updated = await reorderDayActivities(planId, payloadItems);
      setPlannerData(updated);
      if (onPlanChanged) onPlanChanged();
    } catch (err) {
      setActionError(extractApiError(err, "Failed to reorder activities."));
    } finally {
      setBusyAction(false);
    }
  };

  const handleReorderArrow = async (dayNumber, index, direction) => {
    const dayObj = plannerData?.days?.find((d) => d.dayNumber === dayNumber);
    if (!dayObj) return;

    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= dayObj.items.length) return;

    const reordered = [...dayObj.items];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    await commitDayOrder(dayNumber, reordered);
  };

  const handleDropOnItem = async (dayNumber, targetItemId) => {
    setDropTargetId(null);
    if (!dragState.itemId || dragState.dayNumber !== dayNumber) {
      setDragState({ itemId: null, dayNumber: null });
      return;
    }
    if (dragState.itemId === targetItemId) {
      setDragState({ itemId: null, dayNumber: null });
      return;
    }

    const dayObj = plannerData?.days?.find((d) => d.dayNumber === dayNumber);
    if (!dayObj) return;

    const fromIndex = dayObj.items.findIndex((i) => i.id === dragState.itemId);
    const toIndex = dayObj.items.findIndex((i) => i.id === targetItemId);
    if (fromIndex === -1 || toIndex === -1) return;

    const reordered = [...dayObj.items];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);

    setDragState({ itemId: null, dayNumber: null });
    await commitDayOrder(dayNumber, reordered);
  };

  const handleMoveToDay = async (item, targetDayNumber) => {
    const targetNum = Number(targetDayNumber);
    if (targetNum === item.dayNumber) return;

    setBusyAction(true);
    setActionError("");
    try {
      const updated = await moveDayActivity(item.id, {
        targetDayNumber: targetNum,
      });
      setPlannerData(updated);
      if (onPlanChanged) onPlanChanged();
    } catch (err) {
      setActionError(
        extractApiError(err, `Failed to move "${item.name}" to Day ${targetNum}.`)
      );
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteItem = async (item) => {
    if (!window.confirm(`Remove "${item.name}" from Day ${item.dayNumber}?`)) return;
    setBusyAction(true);
    setActionError("");
    try {
      await deleteDayActivity(item.id);
      if (focusedItemId === item.id) setFocusedItemId(null);
      await notifyChanged();
    } catch (err) {
      setActionError(extractApiError(err, "Failed to delete activity."));
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteDay = async (day) => {
    if ((plannerData?.totalDays || 1) <= 1) {
      setActionError("A trip must have at least 1 day.");
      return;
    }
    const msg =
      day.items.length > 0
        ? `Delete Day ${day.dayNumber}? Its ${day.items.length} activity item(s) will be moved to an adjacent day.`
        : `Delete Day ${day.dayNumber}?`;
    if (!window.confirm(msg)) return;

    setBusyAction(true);
    setActionError("");
    try {
      const updated = await deleteTripDay(day.id, false);
      setPlannerData(updated);
      if (activeDay > updated.totalDays) setActiveDay(updated.totalDays);
      if (onPlanChanged) onPlanChanged();
    } catch (err) {
      setActionError(extractApiError(err, "Failed to delete day."));
    } finally {
      setBusyAction(false);
    }
  };

  const handleAutoOrganize = async () => {
    if (
      !window.confirm(
        `Automatically organize all itinerary stops across ${plannerData.totalDays} days?`
      )
    ) {
      return;
    }
    setBusyAction(true);
    setActionError("");
    try {
      const updated = await autoOrganizeTripDays(planId, plannerData.totalDays);
      setPlannerData(updated);
      if (onPlanChanged) onPlanChanged();
    } catch (err) {
      setActionError(extractApiError(err, "Failed to auto-organize stops."));
    } finally {
      setBusyAction(false);
    }
  };

  const handleItemImageUpload = async (e, itemId) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setActionError("");
    try {
      await uploadActivityImage(itemId, file);
      await notifyChanged();
    } catch (err) {
      setActionError(extractApiError(err, "Failed to upload image."));
    }
  };

  if (loading) {
    return (
      <EmptyBox style={{ padding: "3.5rem 1.5rem" }}>
        <FaSpinner className="spin" size={28} color="#1e3a8a" />
        <p style={{ marginTop: "0.75rem", marginBottom: 0 }}>
          Loading day-wise trip planner...
        </p>
      </EmptyBox>
    );
  }

  if (errorMsg) {
    return (
      <EmptyBox>
        <FaExclamationCircle size={32} color="#b91c1c" />
        <h3 style={{ color: "#b91c1c", margin: "0.5rem 0" }}>
          Could not load day-wise itinerary
        </h3>
        <p style={{ margin: "0 0 1rem" }}>{errorMsg}</p>
        <PrimaryBtn type="button" onClick={() => loadPlannerData(false)}>
          Retry
        </PrimaryBtn>
      </EmptyBox>
    );
  }

  if (!plannerData?.plan) {
    return null;
  }

  const plan = plannerData.plan;
  const canEdit = Boolean(plan.canEdit);
  const daysToRender =
    activeDay === 0
      ? plannerData.days
      : plannerData.days.filter((d) => d.dayNumber === activeDay);
  const totalStops = plannerData.days.reduce((sum, d) => sum + d.items.length, 0);

  return (
    <div>
      {actionError && (
        <ErrorBanner role="alert">
          <span>
            <FaExclamationCircle style={{ marginRight: 8 }} />
            {actionError}
          </span>
          <button type="button" onClick={() => setActionError("")} aria-label="Dismiss error">
            <FaTimes />
          </button>
        </ErrorBanner>
      )}

      <DayNavBar>
        <DayTabs>
          <DayTab
            type="button"
            $active={activeDay === 0}
            onClick={() => {
              setActiveDay(0);
              setFocusedItemId(null);
            }}
          >
            <span>All Days ({plannerData.totalDays})</span>
            <span className="tab-sub">{totalStops} total stops</span>
          </DayTab>

          {plannerData.days.map((day) => {
            const formattedDate = formatDisplayDate(day.date);
            return (
              <DayTab
                key={day.dayNumber}
                type="button"
                $active={activeDay === day.dayNumber}
                onClick={() => {
                  setActiveDay(day.dayNumber);
                  setFocusedItemId(null);
                }}
              >
                <span>
                  Day {day.dayNumber} ({day.items.length})
                </span>
                <span className="tab-sub">{formattedDate || "No date set"}</span>
              </DayTab>
            );
          })}
        </DayTabs>

        {canEdit && (
          <NavControls>
            {totalStops > 1 && (
              <SecondaryBtn
                type="button"
                disabled={busyAction}
                onClick={handleAutoOrganize}
                title="Distribute existing stops evenly across days"
              >
                <FaMagic /> Auto-Organize
              </SecondaryBtn>
            )}
            <SecondaryBtn
              type="button"
              disabled={busyAction || plannerData.totalDays >= 30}
              onClick={() => setDayModal({ open: true, editingDay: null })}
            >
              <FaPlus /> Add Day
            </SecondaryBtn>
            <PrimaryBtn
              type="button"
              disabled={busyAction}
              onClick={() =>
                setActivityModal({
                  open: true,
                  defaultDay: activeDay === 0 ? 1 : activeDay,
                  editingItem: null,
                })
              }
            >
              <FaPlus /> Add Activity
            </PrimaryBtn>
          </NavControls>
        )}
      </DayNavBar>

      <WorkspaceGrid>
        <div>
          {daysToRender.map((day) => {
            const dateLabel = formatDisplayDate(day.date);
            return (
              <DaySectionCard key={day.dayNumber}>
                <DaySectionHeader>
                  <DayHeading>
                    <h3>
                      <FaCalendarDay color="#1e3a8a" /> Day {day.dayNumber}
                      {dateLabel && (
                        <BadgePill $bg="#eff6ff" $color="#1e40af">
                          <FaCalendarAlt size={11} /> {dateLabel}
                        </BadgePill>
                      )}
                      <BadgePill>{day.items.length} stops</BadgePill>
                    </h3>
                    {day.description && <p>{day.description}</p>}
                  </DayHeading>

                  {canEdit && (
                    <DayHeaderActions>
                      {day.id && (
                        <SecondaryBtn
                          type="button"
                          onClick={() => setDayModal({ open: true, editingDay: day })}
                        >
                          <FaEdit size={12} /> Edit Day
                        </SecondaryBtn>
                      )}
                      {day.id && plannerData.totalDays > 1 && (
                        <SecondaryBtn
                          type="button"
                          disabled={busyAction}
                          onClick={() => handleDeleteDay(day)}
                          style={{ color: "#b91c1c", borderColor: "#fecaca" }}
                        >
                          <FaTrash size={11} /> Remove Day
                        </SecondaryBtn>
                      )}
                      <SecondaryBtn
                        type="button"
                        onClick={() =>
                          setActivityModal({
                            open: true,
                            defaultDay: day.dayNumber,
                            editingItem: null,
                          })
                        }
                      >
                        <FaPlus size={11} /> Add Activity
                      </SecondaryBtn>
                    </DayHeaderActions>
                  )}
                </DaySectionHeader>

                <TimelineContainer>
                  {day.items.length === 0 ? (
                    <EmptyBox style={{ padding: "1.5rem" }}>
                      <FaCompass size={26} color="#94a3b8" style={{ marginBottom: 6 }} />
                      <p style={{ margin: 0 }}>
                        No activities planned for Day {day.dayNumber} yet.
                      </p>
                    </EmptyBox>
                  ) : (
                    <TimelineTrack>
                      {day.items.map((item, idx) => {
                        const typeStyle =
                          ACTIVITY_COLORS[item.activityType] ||
                          ACTIVITY_COLORS.sightseeing;
                        const timeLabel = formatTimeRange(item.startTime, item.endTime);
                        const durationLabel = formatDuration(item.estimatedDuration);
                        const isFocused = focusedItemId === item.id;
                        const isDragging = dragState.itemId === item.id;
                        const isDropTarget = dropTargetId === item.id;

                        return (
                          <TimelineItemRow key={item.id}>
                            <TimelineNode $focused={isFocused}>{idx + 1}</TimelineNode>

                            <ActivityCard
                              $focused={isFocused}
                              $isDragging={isDragging}
                              $isDropTarget={isDropTarget}
                              draggable={canEdit}
                              onDragStart={() =>
                                setDragState({
                                  itemId: item.id,
                                  dayNumber: day.dayNumber,
                                })
                              }
                              onDragOver={(e) => {
                                if (
                                  canEdit &&
                                  dragState.dayNumber === day.dayNumber &&
                                  dragState.itemId !== item.id
                                ) {
                                  e.preventDefault();
                                  setDropTargetId(item.id);
                                }
                              }}
                              onDragLeave={() => {
                                if (dropTargetId === item.id) setDropTargetId(null);
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                handleDropOnItem(day.dayNumber, item.id);
                              }}
                              onDragEnd={() => {
                                setDragState({ itemId: null, dayNumber: null });
                                setDropTargetId(null);
                              }}
                            >
                              {canEdit && (
                                <DragHandle title="Drag to reorder within day">
                                  <FaGripVertical />
                                </DragHandle>
                              )}

                              <ThumbWrap>
                                <ThumbImg
                                  src={item.image || FALLBACK_IMAGE}
                                  alt={item.name}
                                  onError={(e) => {
                                    e.currentTarget.src = FALLBACK_IMAGE;
                                  }}
                                />
                                {canEdit && (
                                  <ImageUploadBtn title="Change activity image">
                                    <FaCamera />
                                    <input
                                      type="file"
                                      accept="image/*"
                                      onChange={(e) => handleItemImageUpload(e, item.id)}
                                    />
                                  </ImageUploadBtn>
                                )}
                              </ThumbWrap>

                              <ActivityBody>
                                <ActivityTop>
                                  <ActivityTitle
                                    onClick={() => {
                                      if (hasValidCoords(item)) setFocusedItemId(item.id);
                                    }}
                                  >
                                    {item.name}
                                  </ActivityTitle>
                                  <BadgePill $bg={typeStyle.bg} $color={typeStyle.color}>
                                    {typeStyle.label}
                                  </BadgePill>
                                </ActivityTop>

                                <MetaRow>
                                  {timeLabel && (
                                    <span>
                                      <FaClock color="#1e3a8a" /> {timeLabel}
                                    </span>
                                  )}
                                  {durationLabel && (
                                    <span>
                                      <FaHourglassHalf color="#7c5cff" /> {durationLabel}
                                    </span>
                                  )}
                                  {(item.location || item.city) && (
                                    <span>
                                      <FaMapMarkerAlt color="#64748b" />{" "}
                                      {item.location || item.city}
                                    </span>
                                  )}
                                </MetaRow>

                                {item.description && (
                                  <DescriptionText>{item.description}</DescriptionText>
                                )}

                                <ActivityActions>
                                  {hasValidCoords(item) && (
                                    <>
                                      <SmallBtn
                                        type="button"
                                        onClick={() => setFocusedItemId(item.id)}
                                      >
                                        <FaMapMarkerAlt /> Show on Map
                                      </SmallBtn>
                                      {onSelectDirections && (
                                        <SmallBtn
                                          type="button"
                                          $bg="#eff6ff"
                                          $color="#1e40af"
                                          $hoverBg="#dbeafe"
                                          onClick={() => onSelectDirections(item)}
                                        >
                                          <FaDirections /> Directions
                                        </SmallBtn>
                                      )}
                                    </>
                                  )}

                                  {canEdit && (
                                    <>
                                      <SmallBtn
                                        type="button"
                                        disabled={busyAction || idx === 0}
                                        onClick={() =>
                                          handleReorderArrow(day.dayNumber, idx, -1)
                                        }
                                        title="Move earlier"
                                      >
                                        <FaArrowUp />
                                      </SmallBtn>
                                      <SmallBtn
                                        type="button"
                                        disabled={
                                          busyAction || idx === day.items.length - 1
                                        }
                                        onClick={() =>
                                          handleReorderArrow(day.dayNumber, idx, 1)
                                        }
                                        title="Move later"
                                      >
                                        <FaArrowDown />
                                      </SmallBtn>

                                      <MoveDaySelect
                                        aria-label={`Move ${item.name} to another day`}
                                        value={item.dayNumber}
                                        disabled={busyAction}
                                        onChange={(e) =>
                                          handleMoveToDay(item, e.target.value)
                                        }
                                      >
                                        {plannerData.days.map((d) => (
                                          <option key={d.dayNumber} value={d.dayNumber}>
                                            Day {d.dayNumber}
                                          </option>
                                        ))}
                                      </MoveDaySelect>

                                      <SmallBtn
                                        type="button"
                                        onClick={() =>
                                          setActivityModal({
                                            open: true,
                                            defaultDay: day.dayNumber,
                                            editingItem: item,
                                          })
                                        }
                                      >
                                        <FaEdit /> Edit
                                      </SmallBtn>

                                      <SmallBtn
                                        type="button"
                                        $bg="#fef2f2"
                                        $color="#b91c1c"
                                        $hoverBg="#fee2e2"
                                        disabled={busyAction}
                                        onClick={() => handleDeleteItem(item)}
                                      >
                                        <FaTrash /> Delete
                                      </SmallBtn>
                                    </>
                                  )}
                                </ActivityActions>
                              </ActivityBody>
                            </ActivityCard>
                          </TimelineItemRow>
                        );
                      })}
                    </TimelineTrack>
                  )}
                </TimelineContainer>
              </DaySectionCard>
            );
          })}
        </div>

        <StickyMapCard>
          <MapHeader>
            <h3>
              {activeDay === 0 ? "All Days Route Map" : `Day ${activeDay} Route Map`}
            </h3>
            {dayRouteStats ? (
              <span>
                {dayRouteStats.distanceKm} km • ~{dayRouteStats.durationMin} min
              </span>
            ) : (
              <span>{mapItems.length} mapped stop(s)</span>
            )}
          </MapHeader>
          <MapBox>
            <MapContainer
              center={mapPoints[0] || [20.5937, 78.9629]}
              zoom={mapPoints.length > 0 ? 12 : 4}
              scrollWheelZoom={true}
              attributionControl={false}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <MapSyncController points={mapPoints} focusedPoint={focusedPoint} />
              {mapItems.map((item, idx) => (
                <Marker
                  key={item.id}
                  position={[
                    Number(item.lat ?? item.latitude),
                    Number(item.lon ?? item.longitude),
                  ]}
                  icon={createNumberedMarker(idx + 1, focusedItemId === item.id)}
                >
                  <Popup>
                    <strong>
                      {idx + 1}. {item.name}
                    </strong>
                    <br />
                    Day {item.dayNumber}
                    {item.startTime ? ` • ${item.startTime.slice(0, 5)}` : ""}
                    {item.location ? ` • ${item.location}` : ""}
                  </Popup>
                </Marker>
              ))}
              {dayRouteCoords.length > 1 && (
                <Polyline
                  positions={dayRouteCoords}
                  color="#1e3a8a"
                  weight={5}
                  opacity={0.85}
                />
              )}
            </MapContainer>
          </MapBox>
        </StickyMapCard>
      </WorkspaceGrid>

      {activityModal.open && (
        <AddDayActivityModal
          planId={plan.id}
          days={plannerData.days}
          totalDays={plannerData.totalDays}
          defaultDay={activityModal.defaultDay}
          editingItem={activityModal.editingItem}
          tripDestination={plan.destination}
          onClose={() =>
            setActivityModal({ open: false, defaultDay: 1, editingItem: null })
          }
          onSaved={async () => {
            setActivityModal({ open: false, defaultDay: 1, editingItem: null });
            await notifyChanged();
          }}
        />
      )}

      {dayModal.open && (
        <DayDetailsModal
          planId={plan.id}
          nextDayNumber={(plannerData.totalDays || 0) + 1}
          editingDay={dayModal.editingDay}
          onClose={() => setDayModal({ open: false, editingDay: null })}
          onSaved={async () => {
            setDayModal({ open: false, editingDay: null });
            await notifyChanged();
          }}
        />
      )}
    </div>
  );
}

export default DayWisePlannerWorkspace;
