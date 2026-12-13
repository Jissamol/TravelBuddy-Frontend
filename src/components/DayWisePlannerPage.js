import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import styled from "styled-components";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  FaArrowDown,
  FaArrowUp,
  FaCalendarDay,
  FaCamera,
  FaChevronRight,
  FaClock,
  FaCompass,
  FaDirections,
  FaEdit,
  FaEye,
  FaLock,
  FaMapMarkerAlt,
  FaMinus,
  FaPlus,
  FaRoute,
  FaShareAlt,
  FaSpinner,
  FaTrash,
  FaUserCircle,
} from "react-icons/fa";
import Sidebar from "./Sidebar";
import LiveRoute from "./LiveRoute";
import ShareModal from "./ShareModal";
import AddDayActivityModal from "./AddDayActivityModal";

// Fix Leaflet icons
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

const Container = styled.div`
  display: flex;
  min-height: 100vh;
  background: #f5f7fa;
`;

const MainContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow-y: auto;
`;

const TopNav = styled.div`
  height: 64px;
  background: #ffffff;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 2rem;
  flex-shrink: 0;
`;

const HeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 1rem;
`;

const NavTitle = styled.h2`
  color: #1e3a8a;
  font-size: 1.2rem;
  font-weight: 700;
  margin: 0;
`;

const Breadcrumb = styled.div`
  display: flex;
  align-items: center;
  font-size: 0.9rem;
  color: #64748b;
  gap: 0.5rem;
  .active {
    color: #0f172a;
    font-weight: 600;
  }
`;

const PageHeader = styled.div`
  background: #ffffff;
  padding: 1.5rem 2rem;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
`;

const TitleBlock = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
`;

const PageTitle = styled.h1`
  font-size: 1.65rem;
  color: #0f172a;
  margin: 0;
  font-weight: 700;
  display: flex;
  align-items: center;
  gap: 0.6rem;
`;

const RouteSummary = styled.div`
  color: #64748b;
  font-size: 0.95rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
`;

const HeaderActions = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
`;

const TripSelect = styled.select`
  padding: 0.55rem 0.9rem;
  border-radius: 10px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #0f172a;
  font-weight: 600;
  font-size: 0.9rem;
  max-width: 280px;
  cursor: pointer;
`;

const PrimaryBtn = styled.button`
  background: #1e3a8a;
  color: #ffffff;
  border: none;
  padding: 0.6rem 1.1rem;
  border-radius: 10px;
  font-weight: 600;
  font-size: 0.9rem;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  &:hover {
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
  padding: 0.55rem 0.95rem;
  border-radius: 10px;
  font-weight: 600;
  font-size: 0.88rem;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  &:hover {
    background: #f8fafc;
    border-color: #94a3b8;
  }
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const BadgePill = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.7rem;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 700;
  background: ${(p) => p.$bg || "#f1f5f9"};
  color: ${(p) => p.$color || "#475569"};
`;

const DayBar = styled.div`
  background: #ffffff;
  padding: 0.9rem 2rem;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
`;

const DayTabs = styled.div`
  display: flex;
  align-items: center;
  gap: 0.55rem;
  overflow-x: auto;
  padding-bottom: 0.15rem;
`;

const DayTab = styled.button`
  padding: 0.5rem 1rem;
  border-radius: 999px;
  border: 1px solid ${(p) => (p.$active ? "#1e3a8a" : "#e2e8f0")};
  background: ${(p) => (p.$active ? "#1e3a8a" : "#f8fafc")};
  color: ${(p) => (p.$active ? "#ffffff" : "#475569")};
  font-weight: 600;
  font-size: 0.88rem;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s ease;
  &:hover {
    background: ${(p) => (p.$active ? "#1e40af" : "#eff6ff")};
  }
`;

const WorkspaceGrid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(320px, 0.95fr);
  gap: 1.5rem;
  padding: 1.5rem 2rem 2rem;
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
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  h3 {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 700;
    color: #0f172a;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
`;

const ItemsList = styled.div`
  padding: 1rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
`;

const ActivityCard = styled.div`
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 0.9rem;
  background: #ffffff;
  display: flex;
  gap: 1rem;
  align-items: flex-start;
  transition: box-shadow 0.2s, border-color 0.2s;

  &:hover {
    border-color: #cbd5e1;
    box-shadow: 0 6px 16px rgba(15, 23, 42, 0.06);
  }

  @media (max-width: 640px) {
    flex-direction: column;
  }
`;

const OrderNumber = styled.div`
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #1e3a8a;
  color: #ffffff;
  font-size: 0.8rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 0.25rem;
`;

const ThumbWrap = styled.div`
  position: relative;
  width: 100px;
  height: 82px;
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
  background: rgba(255, 255, 255, 0.88);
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
`;

const MetaRow = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.85rem;
  font-size: 0.84rem;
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
  top: 1.5rem;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05);
  display: flex;
  flex-direction: column;
`;

const MapHeader = styled.div`
  padding: 1rem 1.25rem;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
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
  height: 430px;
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
  border-radius: 16px;
  padding: 2.5rem 1.5rem;
  text-align: center;
  color: #64748b;
`;

function FitDayMap({ points }) {
  const map = useMap();
  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
      if (points.length === 1) {
        map.setView(points[0], 13);
      } else if (points.length > 1) {
        map.fitBounds(points, { padding: [40, 40] });
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [points, map]);
  return null;
}

const createNumberedMarker = (num) =>
  L.divIcon({
    className: "day-plan-marker",
    html: `<div style="width:28px;height:28px;border-radius:50%;background:#1e3a8a;color:#fff;font-weight:700;font-size:12px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,0.3);">${num}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });

const hasValidCoords = (item) => {
  const lat = Number(item?.lat ?? item?.latitude ?? 0);
  const lon = Number(item?.lon ?? item?.longitude ?? 0);
  return Number.isFinite(lat) && Number.isFinite(lon) && (lat !== 0 || lon !== 0);
};

const formatTimeRange = (start, end) => {
  if (!start && !end) return null;
  const s = start ? start.slice(0, 5) : "--:--";
  const e = end ? end.slice(0, 5) : "";
  return e ? `${s} – ${e}` : s;
};

function DayWisePlannerPage() {
  const { planId: routePlanId } = useParams();
  const [searchParams] = useSearchParams();
  const shareToken = searchParams.get("token");
  const navigate = useNavigate();

  const [plans, setPlans] = useState([]);
  const [selectedPlanId, setSelectedPlanId] = useState(routePlanId || "");
  const [plannerData, setPlannerData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [activeDay, setActiveDay] = useState(1); // 0 means All Days
  const [busyAction, setBusyAction] = useState(false);

  // Modals & Live Navigation
  const [activityModal, setActivityModal] = useState({
    open: false,
    defaultDay: 1,
    editingItem: null,
  });
  const [showShareModal, setShowShareModal] = useState(false);
  const [navDestination, setNavDestination] = useState(null);

  // Map route state for the currently focused day
  const [dayRouteCoords, setDayRouteCoords] = useState([]);
  const [dayRouteStats, setDayRouteStats] = useState(null);

  const authFetch = useCallback(async (url, options = {}) => {
    const token = localStorage.getItem("access");
    const headers = { ...(options.headers || {}) };
    if (token) headers.Authorization = `Bearer ${token}`;

    let response = await fetch(url, { ...options, headers });
    if (response.status === 401) {
      const refresh = localStorage.getItem("refresh");
      if (refresh) {
        const refreshRes = await fetch("http://localhost:8000/api/token/refresh/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh }),
        });
        if (refreshRes.ok) {
          const refreshData = await refreshRes.json();
          localStorage.setItem("access", refreshData.access);
          headers.Authorization = `Bearer ${refreshData.access}`;
          response = await fetch(url, { ...options, headers });
        }
      }
    }
    return response;
  }, []);

  const loadTripsList = useCallback(async () => {
    const token = localStorage.getItem("access");
    if (!token) return [];
    try {
      const res = await authFetch(
        "http://localhost:8000/api/travel/plans/?include_collaborated=true"
      );
      if (res.ok) {
        const data = await res.json();
        setPlans(Array.isArray(data) ? data : []);
        return Array.isArray(data) ? data : [];
      }
    } catch (err) {
      console.error("Failed to fetch trip list:", err);
    }
    return [];
  }, [authFetch]);

  const loadPlannerData = useCallback(
    async (targetPlanId, silent = false) => {
      if (!targetPlanId) return;
      if (!silent) {
        setLoading(true);
        setErrorMsg("");
      }
      try {
        const query = shareToken ? `?token=${encodeURIComponent(shareToken)}` : "";
        const res = await authFetch(
          `http://localhost:8000/api/travel/plans/${targetPlanId}/day-planner/${query}`
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Unable to load day-wise trip planner.");
        }
        setPlannerData(data);
        setActiveDay((prev) =>
          prev > data.totalDays ? data.totalDays : prev
        );
      } catch (err) {
        if (!silent) setErrorMsg(err.message);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [authFetch, shareToken]
  );

  useEffect(() => {
    const init = async () => {
      const availablePlans = await loadTripsList();
      if (routePlanId) {
        setSelectedPlanId(routePlanId);
        await loadPlannerData(routePlanId);
      } else if (availablePlans.length > 0) {
        const firstId = String(availablePlans[0].id);
        setSelectedPlanId(firstId);
        await loadPlannerData(firstId);
      } else {
        setLoading(false);
      }
    };
    init();
  }, [routePlanId, loadTripsList, loadPlannerData]);

  // Keep collaborators synchronized periodically while viewing
  useEffect(() => {
    if (!selectedPlanId || activityModal.open || showShareModal || navDestination) {
      return undefined;
    }
    const timer = setInterval(() => {
      loadPlannerData(selectedPlanId, true);
    }, 15000);
    return () => clearInterval(timer);
  }, [selectedPlanId, activityModal.open, showShareModal, navDestination, loadPlannerData]);

  const mapItems = useMemo(() => {
    if (!plannerData?.days) return [];
    if (activeDay === 0) {
      return plannerData.days.flatMap((d) => d.items).filter(hasValidCoords);
    }
    const dayObj = plannerData.days.find((d) => d.dayNumber === activeDay);
    return (dayObj?.items || []).filter(hasValidCoords);
  }, [plannerData, activeDay]);

  const mapPoints = useMemo(
    () => mapItems.map((i) => [Number(i.lat ?? i.latitude), Number(i.lon ?? i.longitude)]),
    [mapItems]
  );

  // Fetch OSRM route between consecutive stops for the active day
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

  const handleSelectTrip = (newId) => {
    setSelectedPlanId(newId);
    setActiveDay(1);
    navigate(`/plans/${newId}/day-planner`);
  };

  const handleUpdateTotalDays = async (nextTotalDays) => {
    if (!plannerData?.plan?.canEdit || nextTotalDays < 1 || nextTotalDays > 30) return;

    if (nextTotalDays < plannerData.totalDays) {
      const lastDay = plannerData.days.find((d) => d.dayNumber === plannerData.totalDays);
      if (lastDay && lastDay.items.length > 0) {
        const confirmed = window.confirm(
          `Day ${plannerData.totalDays} has ${lastDay.items.length} item(s). Removing it will move them to Day ${nextTotalDays}. Continue?`
        );
        if (!confirmed) return;
      }
    }

    setBusyAction(true);
    try {
      const res = await authFetch(
        `http://localhost:8000/api/travel/plans/${selectedPlanId}/days/`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ totalDays: nextTotalDays }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to update trip days.");
      setPlannerData(data);
      if (activeDay > data.totalDays) setActiveDay(data.totalDays);
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyAction(false);
    }
  };

  const handleReorderWithinDay = async (dayNumber, index, direction) => {
    const dayObj = plannerData?.days?.find((d) => d.dayNumber === dayNumber);
    if (!dayObj) return;

    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= dayObj.items.length) return;

    const reordered = [...dayObj.items];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    const payloadItems = reordered.map((item, idx) => ({
      id: item.id,
      dayNumber,
      orderInDay: idx,
    }));

    setBusyAction(true);
    try {
      const res = await authFetch(
        `http://localhost:8000/api/travel/plans/${selectedPlanId}/day-planner/reorder/`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: payloadItems }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to reorder items.");
      setPlannerData(data);
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyAction(false);
    }
  };

  const handleMoveToDay = async (item, targetDay) => {
    if (Number(targetDay) === item.dayNumber) return;
    setBusyAction(true);
    try {
      const res = await authFetch(
        `http://localhost:8000/api/travel/day-planner/items/${item.id}/`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ dayNumber: Number(targetDay) }),
        }
      );
      if (!res.ok) throw new Error("Failed to move item to selected day.");
      await loadPlannerData(selectedPlanId, true);
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteItem = async (itemId) => {
    if (!window.confirm("Remove this activity from your itinerary?")) return;
    setBusyAction(true);
    try {
      const res = await authFetch(
        `http://localhost:8000/api/travel/day-planner/items/${itemId}/`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Failed to delete activity.");
      await loadPlannerData(selectedPlanId, true);
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyAction(false);
    }
  };

  const handleItemImageUpload = async (e, itemId) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("custom_image", file);

    try {
      const res = await fetch(
        `http://localhost:8000/api/travel/itineraries/${itemId}/image/`,
        {
          method: "PATCH",
          body: formData,
        }
      );
      if (!res.ok) throw new Error("Failed to upload image.");
      await loadPlannerData(selectedPlanId, true);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleTogglePublic = async (isPublic) => {
    if (!plannerData?.plan) return;
    try {
      const res = await authFetch(
        `http://localhost:8000/api/travel/trips/visibility/${plannerData.plan.id}/`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ is_public: isPublic }),
        }
      );
      if (res.ok) {
        await loadPlannerData(selectedPlanId, true);
      }
    } catch (err) {
      console.error("Failed to toggle visibility:", err);
    }
  };

  if (navDestination) {
    return (
      <Container>
        <Sidebar />
        <MainContent>
          <LiveRoute
            destination={[navDestination.lat, navDestination.lon]}
            destinationName={navDestination.name}
            destinationImage={navDestination.image}
            onBack={() => setNavDestination(null)}
          />
        </MainContent>
      </Container>
    );
  }

  const plan = plannerData?.plan;
  const canEdit = Boolean(plan?.canEdit);
  const daysToRender =
    activeDay === 0
      ? plannerData?.days || []
      : (plannerData?.days || []).filter((d) => d.dayNumber === activeDay);

  return (
    <Container>
      <Sidebar />
      <MainContent>
        <TopNav>
          <HeaderLeft>
            <NavTitle>Travel Buddy</NavTitle>
            <FaChevronRight color="#cbd5e1" size={14} />
            <Breadcrumb>
              <span>Dashboard</span>
              <FaChevronRight size={12} />
              <span className="active">Day-wise Planner</span>
            </Breadcrumb>
          </HeaderLeft>
          <FaUserCircle size={28} color="#64748b" />
        </TopNav>

        <PageHeader>
          <TitleBlock>
            <PageTitle>
              <FaCalendarDay color="#1e3a8a" /> Day-wise Trip Planner
            </PageTitle>
            {plan && (
              <RouteSummary>
                <FaRoute color="#7c5cff" />
                <strong>{plan.startLocation}</strong>
                <span>→</span>
                <strong>{plan.destination}</strong>
                <BadgePill $bg={canEdit ? "#eff6ff" : "#f1f5f9"} $color={canEdit ? "#1e40af" : "#475569"}>
                  {canEdit ? (
                    plan.isOwner ? "Owner" : "Collaborator"
                  ) : (
                    <>
                      <FaEye /> Read-only
                    </>
                  )}
                </BadgePill>
                {!plan.isPublic && (
                  <BadgePill>
                    <FaLock size={10} /> Private
                  </BadgePill>
                )}
              </RouteSummary>
            )}
          </TitleBlock>

          <HeaderActions>
            {plans.length > 0 && (
              <TripSelect
                value={selectedPlanId}
                onChange={(e) => handleSelectTrip(e.target.value)}
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.startLocation} → {p.destination}
                  </option>
                ))}
              </TripSelect>
            )}

            {plan?.isOwner && (
              <SecondaryBtn type="button" onClick={() => setShowShareModal(true)}>
                <FaShareAlt /> Share
              </SecondaryBtn>
            )}

            {canEdit && (
              <PrimaryBtn
                type="button"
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
            )}
          </HeaderActions>
        </PageHeader>

        {loading ? (
          <div style={{ padding: "4rem", textAlign: "center", color: "#64748b" }}>
            <FaSpinner className="spin" size={32} />
            <p style={{ marginTop: "0.75rem" }}>Loading your day-wise plan...</p>
          </div>
        ) : errorMsg ? (
          <div style={{ padding: "2rem" }}>
            <EmptyBox>
              <h3 style={{ color: "#b91c1c", marginTop: 0 }}>Could not load trip</h3>
              <p>{errorMsg}</p>
              <PrimaryBtn onClick={() => navigate("/all-itineraries")}>
                Back to My Trips
              </PrimaryBtn>
            </EmptyBox>
          </div>
        ) : !plan ? (
          <div style={{ padding: "2rem" }}>
            <EmptyBox>
              <FaCompass size={42} color="#94a3b8" style={{ marginBottom: "0.75rem" }} />
              <h3 style={{ color: "#0f172a", margin: "0 0 0.5rem" }}>No trips yet</h3>
              <p style={{ margin: "0 0 1.25rem" }}>
                Create a trip first, then organize every day stop-by-stop here.
              </p>
              <PrimaryBtn onClick={() => navigate("/personalize-plan")}>
                <FaPlus /> Create Your First Trip
              </PrimaryBtn>
            </EmptyBox>
          </div>
        ) : (
          <>
            <DayBar>
              <DayTabs>
                <DayTab
                  type="button"
                  $active={activeDay === 0}
                  onClick={() => setActiveDay(0)}
                >
                  All Days ({plannerData.totalDays})
                </DayTab>
                {plannerData.days.map((day) => (
                  <DayTab
                    key={day.dayNumber}
                    type="button"
                    $active={activeDay === day.dayNumber}
                    onClick={() => setActiveDay(day.dayNumber)}
                  >
                    Day {day.dayNumber} ({day.items.length})
                  </DayTab>
                ))}
              </DayTabs>

              {canEdit && (
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <SecondaryBtn
                    type="button"
                    disabled={busyAction || plannerData.totalDays <= 1}
                    onClick={() => handleUpdateTotalDays(plannerData.totalDays - 1)}
                  >
                    <FaMinus size={11} /> Remove Day
                  </SecondaryBtn>
                  <SecondaryBtn
                    type="button"
                    disabled={busyAction || plannerData.totalDays >= 30}
                    onClick={() => handleUpdateTotalDays(plannerData.totalDays + 1)}
                  >
                    <FaPlus size={11} /> Add Day
                  </SecondaryBtn>
                </div>
              )}
            </DayBar>

            <WorkspaceGrid>
              <div>
                {daysToRender.map((day) => (
                  <DaySectionCard key={day.dayNumber}>
                    <DaySectionHeader>
                      <h3>
                        <FaCalendarDay color="#1e3a8a" /> Day {day.dayNumber}
                        <BadgePill>{day.items.length} stops</BadgePill>
                      </h3>
                      {canEdit && (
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
                          <FaPlus size={11} /> Add to Day {day.dayNumber}
                        </SecondaryBtn>
                      )}
                    </DaySectionHeader>

                    <ItemsList>
                      {day.items.length === 0 ? (
                        <EmptyBox style={{ padding: "1.5rem" }}>
                          <p style={{ margin: 0 }}>
                            No activities scheduled for Day {day.dayNumber} yet.
                          </p>
                        </EmptyBox>
                      ) : (
                        day.items.map((item, idx) => {
                          const typeStyle =
                            ACTIVITY_COLORS[item.activityType] ||
                            ACTIVITY_COLORS.sightseeing;
                          const timeLabel = formatTimeRange(item.startTime, item.endTime);

                          return (
                            <ActivityCard key={item.id}>
                              <OrderNumber>{idx + 1}</OrderNumber>

                              <ThumbWrap>
                                <ThumbImg
                                  src={item.image || FALLBACK_IMAGE}
                                  alt={item.name}
                                  onError={(e) => {
                                    e.currentTarget.src = FALLBACK_IMAGE;
                                  }}
                                />
                                {canEdit && (
                                  <ImageUploadBtn title="Change stop image">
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
                                  <ActivityTitle>{item.name}</ActivityTitle>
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
                                    <SmallBtn
                                      type="button"
                                      $bg="#eff6ff"
                                      $color="#1e40af"
                                      $hoverBg="#dbeafe"
                                      onClick={() =>
                                        setNavDestination({
                                          lat: Number(item.lat ?? item.latitude),
                                          lon: Number(item.lon ?? item.longitude),
                                          name: item.name,
                                          image: item.image,
                                        })
                                      }
                                    >
                                      <FaDirections /> Directions
                                    </SmallBtn>
                                  )}

                                  {canEdit && (
                                    <>
                                      <SmallBtn
                                        type="button"
                                        disabled={busyAction || idx === 0}
                                        onClick={() =>
                                          handleReorderWithinDay(day.dayNumber, idx, -1)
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
                                          handleReorderWithinDay(day.dayNumber, idx, 1)
                                        }
                                        title="Move later"
                                      >
                                        <FaArrowDown />
                                      </SmallBtn>

                                      <MoveDaySelect
                                        value={item.dayNumber}
                                        disabled={busyAction}
                                        onChange={(e) =>
                                          handleMoveToDay(item, e.target.value)
                                        }
                                      >
                                        {Array.from(
                                          { length: plannerData.totalDays },
                                          (_, i) => i + 1
                                        ).map((d) => (
                                          <option key={d} value={d}>
                                            Day {d}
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
                                        onClick={() => handleDeleteItem(item.id)}
                                      >
                                        <FaTrash /> Delete
                                      </SmallBtn>
                                    </>
                                  )}
                                </ActivityActions>
                              </ActivityBody>
                            </ActivityCard>
                          );
                        })
                      )}
                    </ItemsList>
                  </DaySectionCard>
                ))}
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
                    <FitDayMap points={mapPoints} />
                    {mapItems.map((item, idx) => (
                      <Marker
                        key={item.id}
                        position={[
                          Number(item.lat ?? item.latitude),
                          Number(item.lon ?? item.longitude),
                        ]}
                        icon={createNumberedMarker(idx + 1)}
                      >
                        <Popup>
                          <strong>
                            {idx + 1}. {item.name}
                          </strong>
                          <br />
                          Day {item.dayNumber}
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
          </>
        )}
      </MainContent>

      {activityModal.open && plan && (
        <AddDayActivityModal
          planId={plan.id}
          totalDays={plannerData.totalDays}
          defaultDay={activityModal.defaultDay}
          editingItem={activityModal.editingItem}
          tripDestination={plan.destination}
          onClose={() =>
            setActivityModal({ open: false, defaultDay: 1, editingItem: null })
          }
          onSaved={async () => {
            setActivityModal({ open: false, defaultDay: 1, editingItem: null });
            await loadPlannerData(selectedPlanId, true);
          }}
        />
      )}

      {showShareModal && plan && (
        <ShareModal
          trip={{
            ...plan,
            share_token: plan.shareToken,
            is_public: plan.isPublic,
            collaborators_details: plan.collaboratorsDetails,
          }}
          onClose={() => setShowShareModal(false)}
          onTogglePublic={handleTogglePublic}
        />
      )}
    </Container>
  );
}

export default DayWisePlannerPage;
