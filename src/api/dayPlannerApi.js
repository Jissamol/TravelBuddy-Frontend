import { apiClient } from "./placesApi";

export const extractApiError = (err, fallback = "Something went wrong. Please try again.") => {
  const data = err?.response?.data;
  if (!data) return err?.message || fallback;
  if (typeof data === "string") return data;
  if (data.error) return data.error;
  if (data.detail) return data.detail;
  const firstKey = Object.keys(data)[0];
  if (firstKey) {
    const val = data[firstKey];
    if (Array.isArray(val) && val.length > 0) return String(val[0]);
    if (typeof val === "string") return val;
  }
  return fallback;
};

export const fetchTripsWithCollaborated = async () => {
  const res = await apiClient.get("/travel/plans/", {
    params: { include_collaborated: "true" },
  });
  return res.data;
};

export const fetchDayPlannerOverview = async (planId, token = null) => {
  const params = token ? { token } : undefined;
  const res = await apiClient.get(`/travel/plans/${planId}/day-planner/`, { params });
  return res.data;
};

export const createTripDay = async (planId, payload) => {
  const res = await apiClient.post(`/travel/plans/${planId}/days/`, payload);
  return res.data;
};

export const updateTripDay = async (dayId, payload) => {
  const res = await apiClient.patch(`/travel/days/${dayId}/`, payload);
  return res.data;
};

export const deleteTripDay = async (dayId, deleteItems = false) => {
  const params = deleteItems ? { delete_items: "true" } : undefined;
  const res = await apiClient.delete(`/travel/days/${dayId}/`, { params });
  return res.data;
};

export const autoOrganizeTripDays = async (planId, totalDays = null) => {
  const payload = totalDays ? { totalDays } : {};
  const res = await apiClient.post(`/travel/plans/${planId}/days/auto-organize/`, payload);
  return res.data;
};

export const createDayActivity = async (planId, payload) => {
  const res = await apiClient.post(`/travel/plans/${planId}/day-planner/items/`, payload);
  return res.data;
};

export const updateDayActivity = async (itemId, payload) => {
  const res = await apiClient.patch(`/travel/day-planner/items/${itemId}/`, payload);
  return res.data;
};

export const deleteDayActivity = async (itemId) => {
  const res = await apiClient.delete(`/travel/day-planner/items/${itemId}/`);
  return res.data;
};

export const moveDayActivity = async (itemId, payload) => {
  const res = await apiClient.post(`/travel/day-planner/items/${itemId}/move/`, payload);
  return res.data;
};

export const reorderDayActivities = async (planId, items) => {
  const res = await apiClient.post(`/travel/plans/${planId}/day-planner/reorder/`, {
    items,
  });
  return res.data;
};

export const uploadActivityImage = async (itemId, file) => {
  const formData = new FormData();
  formData.append("custom_image", file);
  const res = await apiClient.patch(`/travel/itineraries/${itemId}/image/`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const updateTripVisibility = async (planId, isPublic) => {
  const res = await apiClient.patch(`/travel/trips/visibility/${planId}/`, {
    is_public: isPublic,
  });
  return res.data;
};
