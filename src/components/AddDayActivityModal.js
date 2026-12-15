import React, { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import {
  FaCamera,
  FaClock,
  FaCompass,
  FaHourglassHalf,
  FaMapMarkerAlt,
  FaPlus,
  FaSave,
  FaSpinner,
  FaStar,
  FaTimes,
} from "react-icons/fa";
import { fetchNearbyPlaces } from "../api/placesApi";
import {
  createDayActivity,
  extractApiError,
  updateDayActivity,
} from "../api/dayPlannerApi";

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
  max-width: 660px;
  max-height: 92vh;
  border-radius: 20px;
  box-shadow: 0 25px 50px rgba(15, 23, 42, 0.25);
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const ModalHeader = styled.div`
  padding: 1.2rem 1.5rem;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const Title = styled.h3`
  margin: 0;
  font-size: 1.2rem;
  font-weight: 700;
  color: #0f172a;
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

const TabsRow = styled.div`
  display: flex;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
  padding: 0 1.5rem;
  gap: 1rem;
`;

const TabBtn = styled.button`
  padding: 0.85rem 0.5rem;
  border: none;
  background: transparent;
  font-weight: 600;
  font-size: 0.92rem;
  color: ${(p) => (p.$active ? "#1e3a8a" : "#64748b")};
  border-bottom: 2px solid ${(p) => (p.$active ? "#1e3a8a" : "transparent")};
  cursor: pointer;
`;

const ModalBody = styled.div`
  padding: 1.4rem 1.5rem;
  overflow-y: auto;
  flex: 1;
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 0.95rem;
`;

const Row = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.95rem;
  @media (max-width: 540px) {
    grid-template-columns: 1fr;
  }
`;

const ThreeColRow = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.95rem;
  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`;

const FieldGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  position: relative;
`;

const Label = styled.label`
  font-size: 0.84rem;
  font-weight: 600;
  color: #334155;
  display: flex;
  align-items: center;
  gap: 0.35rem;
`;

const Input = styled.input`
  padding: 0.62rem 0.82rem;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 0.94rem;
  color: #0f172a;
  outline: none;
  &:focus {
    border-color: #1e3a8a;
    box-shadow: 0 0 0 3px rgba(30, 58, 138, 0.1);
  }
`;

const Select = styled.select`
  padding: 0.62rem 0.82rem;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 0.94rem;
  color: #0f172a;
  background: #fff;
  outline: none;
  &:focus {
    border-color: #1e3a8a;
  }
`;

const TextArea = styled.textarea`
  padding: 0.62rem 0.82rem;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 0.94rem;
  min-height: 76px;
  resize: vertical;
  outline: none;
  &:focus {
    border-color: #1e3a8a;
  }
`;

const SuggestionsList = styled.ul`
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: #fff;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  list-style: none;
  margin: 4px 0 0;
  padding: 0;
  max-height: 165px;
  overflow-y: auto;
  z-index: 30;
  box-shadow: 0 10px 25px rgba(15, 23, 42, 0.14);
`;

const SuggestionItem = styled.li`
  padding: 0.6rem 0.85rem;
  font-size: 0.84rem;
  color: #334155;
  cursor: pointer;
  border-bottom: 1px solid #f1f5f9;
  &:last-child {
    border-bottom: none;
  }
  &:hover {
    background: #eff6ff;
    color: #1e3a8a;
  }
`;

const CoordHint = styled.div`
  font-size: 0.78rem;
  color: ${(p) => (p.$valid ? "#15803d" : "#64748b")};
  margin-top: 2px;
`;

const FileRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
`;

const FileLabel = styled.label`
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.52rem 0.85rem;
  border: 1px dashed #94a3b8;
  border-radius: 10px;
  background: #f8fafc;
  color: #334155;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  &:hover {
    background: #eff6ff;
    border-color: #1e3a8a;
    color: #1e3a8a;
  }
  input {
    display: none;
  }
`;

const SubmitBtn = styled.button`
  background: #1e3a8a;
  color: #fff;
  border: none;
  padding: 0.8rem 1.25rem;
  border-radius: 10px;
  font-weight: 700;
  font-size: 0.95rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  margin-top: 0.35rem;
  &:hover {
    background: #1e40af;
  }
  &:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }
`;

const FilterPills = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: 1rem;
`;

const Pill = styled.button`
  padding: 0.4rem 0.85rem;
  border-radius: 999px;
  border: 1px solid ${(p) => (p.$active ? "#1e3a8a" : "#cbd5e1")};
  background: ${(p) => (p.$active ? "#1e3a8a" : "#ffffff")};
  color: ${(p) => (p.$active ? "#ffffff" : "#475569")};
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
`;

const PlaceRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.85rem;
  padding: 0.75rem;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  margin-bottom: 0.75rem;
  background: #fff;
`;

const PlaceThumb = styled.img`
  width: 64px;
  height: 64px;
  border-radius: 10px;
  object-fit: cover;
  flex-shrink: 0;
  background: #eef2f7;
`;

const PlaceMeta = styled.div`
  flex: 1;
  min-width: 0;
  h4 {
    margin: 0 0 0.25rem;
    font-size: 0.95rem;
    color: #0f172a;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  p {
    margin: 0;
    font-size: 0.8rem;
    color: #64748b;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

const AddPlaceBtn = styled.button`
  background: #eff6ff;
  color: #1e3a8a;
  border: 1px solid #bfdbfe;
  padding: 0.5rem 0.85rem;
  border-radius: 8px;
  font-weight: 600;
  font-size: 0.82rem;
  cursor: pointer;
  white-space: nowrap;
  &:hover {
    background: #dbeafe;
  }
  &:disabled {
    opacity: 0.6;
  }
`;

const ErrorBanner = styled.div`
  background: #fef2f2;
  color: #b91c1c;
  border: 1px solid #fecaca;
  padding: 0.65rem 0.85rem;
  border-radius: 10px;
  font-size: 0.88rem;
  margin-bottom: 0.75rem;
`;

const CATEGORY_TO_ACTIVITY = {
  tourist_spots: "sightseeing",
  nature: "sightseeing",
  museums: "sightseeing",
  restaurants: "food",
  hotels: "accommodation",
};

const computeMinutesBetween = (start, end) => {
  if (!start || !end) return "";
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  if ([sh, sm, eh, em].some(Number.isNaN)) return "";
  const diff = eh * 60 + em - (sh * 60 + sm);
  return diff >= 0 ? String(diff) : "";
};

function AddDayActivityModal({
  planId,
  days = [],
  totalDays = 3,
  defaultDay = 1,
  editingItem = null,
  tripDestination = "",
  onClose,
  onSaved,
}) {
  const isEditing = Boolean(editingItem);
  const [activeTab, setActiveTab] = useState("manual");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const debounceRef = useRef(null);

  const [formData, setFormData] = useState({
    name: editingItem?.name || "",
    dayNumber: editingItem?.dayNumber || defaultDay,
    activityType: editingItem?.activityType || "sightseeing",
    location: editingItem?.location || "",
    latitude: editingItem?.lat ?? editingItem?.latitude ?? 0,
    longitude: editingItem?.lon ?? editingItem?.longitude ?? 0,
    startTime: editingItem?.startTime ? editingItem.startTime.slice(0, 5) : "",
    endTime: editingItem?.endTime ? editingItem.endTime.slice(0, 5) : "",
    estimatedDuration:
      editingItem?.estimatedDuration !== null && editingItem?.estimatedDuration !== undefined
        ? String(editingItem.estimatedDuration)
        : "",
    description: editingItem?.description || "",
    imageUrl: editingItem?.imageUrl || "",
  });
  const [imageFile, setImageFile] = useState(null);

  const [suggestions, setSuggestions] = useState([]);
  const [nearbyCategory, setNearbyCategory] = useState("tourist_spots");
  const [nearbyPlaces, setNearbyPlaces] = useState([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState("");
  const [addingPlaceId, setAddingPlaceId] = useState(null);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  useEffect(() => {
    if (activeTab !== "discover" || isEditing) return;

    let cancelled = false;
    const loadNearby = async () => {
      setNearbyLoading(true);
      setNearbyError("");
      try {
        let coords = null;
        if (tripDestination) {
          const geoRes = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
              tripDestination
            )}&limit=1`
          );
          if (geoRes.ok) {
            const geoData = await geoRes.json();
            if (geoData && geoData.length > 0) {
              coords = {
                lat: parseFloat(geoData[0].lat),
                lon: parseFloat(geoData[0].lon),
              };
            }
          }
        }

        if (!coords && navigator.geolocation) {
          coords = await new Promise((resolve) => {
            navigator.geolocation.getCurrentPosition(
              (pos) =>
                resolve({
                  lat: pos.coords.latitude,
                  lon: pos.coords.longitude,
                }),
              () => resolve(null),
              { timeout: 6000 }
            );
          });
        }

        if (!coords) {
          if (!cancelled) {
            setNearbyError("Could not determine coordinates for nearby search.");
          }
          return;
        }

        const results = await fetchNearbyPlaces({
          lat: coords.lat,
          lon: coords.lon,
          category: nearbyCategory,
        });
        if (!cancelled) {
          setNearbyPlaces(Array.isArray(results) ? results : []);
        }
      } catch (err) {
        if (!cancelled) {
          setNearbyError(extractApiError(err, "Failed to fetch nearby places."));
        }
      } finally {
        if (!cancelled) setNearbyLoading(false);
      }
    };

    loadNearby();
    return () => {
      cancelled = true;
    };
  }, [activeTab, nearbyCategory, tripDestination, isEditing]);

  const handleTimeChange = (field, value) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      const computed = computeMinutesBetween(next.startTime, next.endTime);
      if (computed !== "") {
        next.estimatedDuration = computed;
      }
      return next;
    });
  };

  const handleLocationInput = (value) => {
    setFormData((prev) => ({ ...prev, location: value }));
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (value.trim().length < 3) {
      setSuggestions([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            value
          )}&limit=5`
        );
        if (res.ok) {
          const data = await res.json();
          setSuggestions(data || []);
        }
      } catch (err) {
        console.error("Autocomplete error:", err);
      }
    }, 350);
  };

  const handleSelectSuggestion = (s) => {
    setFormData((prev) => ({
      ...prev,
      location: s.display_name,
      latitude: parseFloat(s.lat),
      longitude: parseFloat(s.lon),
    }));
    setSuggestions([]);
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg("");

    try {
      let payload;
      if (imageFile) {
        payload = new FormData();
        payload.append("name", formData.name.trim());
        payload.append("day_number", String(Number(formData.dayNumber)));
        payload.append("activity_type", formData.activityType);
        payload.append("location", formData.location);
        payload.append("latitude", String(Number(formData.latitude) || 0));
        payload.append("longitude", String(Number(formData.longitude) || 0));
        if (formData.startTime) payload.append("start_time", formData.startTime);
        if (formData.endTime) payload.append("end_time", formData.endTime);
        if (formData.estimatedDuration !== "") {
          payload.append("estimated_duration", String(Number(formData.estimatedDuration)));
        }
        payload.append("description", formData.description);
        if (formData.imageUrl) payload.append("image_url", formData.imageUrl);
        payload.append("custom_image", imageFile);
      } else {
        payload = {
          name: formData.name.trim(),
          dayNumber: Number(formData.dayNumber),
          activityType: formData.activityType,
          location: formData.location,
          latitude: Number(formData.latitude) || 0,
          longitude: Number(formData.longitude) || 0,
          startTime: formData.startTime || null,
          endTime: formData.endTime || null,
          estimatedDuration:
            formData.estimatedDuration !== ""
              ? Number(formData.estimatedDuration)
              : null,
          description: formData.description,
          imageUrl: formData.imageUrl || "",
        };
      }

      const saved = isEditing
        ? await updateDayActivity(editingItem.id, payload)
        : await createDayActivity(planId, payload);

      onSaved(saved);
    } catch (err) {
      setErrorMsg(extractApiError(err, "Failed to save activity."));
    } finally {
      setSaving(false);
    }
  };

  const handleAddNearbyPlace = async (place) => {
    setAddingPlaceId(place.placeId || place.id || place.name);
    setNearbyError("");
    try {
      const saved = await createDayActivity(planId, {
        name: place.name,
        description:
          place.description ||
          `Planned visit to ${place.name}${place.address ? ` (${place.address})` : ""}.`,
        location: place.address || "",
        latitude: place.lat || 0,
        longitude: place.lon || 0,
        imageUrl: place.image || "",
        category: nearbyCategory,
        activityType: CATEGORY_TO_ACTIVITY[nearbyCategory] || "sightseeing",
        dayNumber: Number(formData.dayNumber),
      });
      onSaved(saved);
    } catch (err) {
      setNearbyError(extractApiError(err, "Failed to add place."));
    } finally {
      setAddingPlaceId(null);
    }
  };

  const dayOptions =
    days.length > 0
      ? days.map((d) => ({
          dayNumber: d.dayNumber,
          label: d.date ? `Day ${d.dayNumber} (${d.date})` : `Day ${d.dayNumber}`,
        }))
      : Array.from({ length: totalDays }, (_, i) => ({
          dayNumber: i + 1,
          label: `Day ${i + 1}`,
        }));

  const hasCoords = Number(formData.latitude) !== 0 || Number(formData.longitude) !== 0;

  return (
    <Overlay onClick={onClose}>
      <ModalCard onClick={(e) => e.stopPropagation()}>
        <ModalHeader>
          <Title>
            {isEditing ? "Edit Activity" : `Add Activity to Day ${formData.dayNumber}`}
          </Title>
          <CloseBtn type="button" onClick={onClose}>
            <FaTimes />
          </CloseBtn>
        </ModalHeader>

        {!isEditing && (
          <TabsRow>
            <TabBtn
              type="button"
              $active={activeTab === "manual"}
              onClick={() => setActiveTab("manual")}
            >
              <FaPlus style={{ marginRight: 6 }} /> Custom Activity
            </TabBtn>
            <TabBtn
              type="button"
              $active={activeTab === "discover"}
              onClick={() => setActiveTab("discover")}
            >
              <FaCompass style={{ marginRight: 6 }} /> Pick Nearby Place
            </TabBtn>
          </TabsRow>
        )}

        <ModalBody>
          {activeTab === "manual" || isEditing ? (
            <Form onSubmit={handleManualSubmit}>
              {errorMsg && <ErrorBanner>{errorMsg}</ErrorBanner>}

              <Row>
                <FieldGroup>
                  <Label>Day</Label>
                  <Select
                    value={formData.dayNumber}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        dayNumber: Number(e.target.value),
                      }))
                    }
                  >
                    {dayOptions.map((d) => (
                      <option key={d.dayNumber} value={d.dayNumber}>
                        {d.label}
                      </option>
                    ))}
                  </Select>
                </FieldGroup>

                <FieldGroup>
                  <Label>Activity Type</Label>
                  <Select
                    value={formData.activityType}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, activityType: e.target.value }))
                    }
                  >
                    <option value="sightseeing">Sightseeing</option>
                    <option value="food">Food & Dining</option>
                    <option value="accommodation">Accommodation</option>
                    <option value="transport">Transport</option>
                  </Select>
                </FieldGroup>
              </Row>

              <FieldGroup>
                <Label>Activity / Destination Name *</Label>
                <Input
                  type="text"
                  required
                  placeholder="e.g., Visit Fort Kochi Beach"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, name: e.target.value }))
                  }
                />
              </FieldGroup>

              <FieldGroup>
                <Label>
                  <FaMapMarkerAlt /> Location Selection
                </Label>
                <Input
                  type="text"
                  placeholder="Search a place or address (select from dropdown for map pin)"
                  value={formData.location}
                  onChange={(e) => handleLocationInput(e.target.value)}
                />
                {suggestions.length > 0 && (
                  <SuggestionsList>
                    {suggestions.map((s) => (
                      <SuggestionItem
                        key={s.place_id}
                        onMouseDown={() => handleSelectSuggestion(s)}
                      >
                        {s.display_name}
                      </SuggestionItem>
                    ))}
                  </SuggestionsList>
                )}
                <CoordHint $valid={hasCoords}>
                  {hasCoords
                    ? `Map coordinates set: ${Number(formData.latitude).toFixed(4)}, ${Number(
                        formData.longitude
                      ).toFixed(4)}`
                    : "Tip: Pick a suggestion above to pin this activity on the map."}
                </CoordHint>
              </FieldGroup>

              <ThreeColRow>
                <FieldGroup>
                  <Label>
                    <FaClock /> Start Time
                  </Label>
                  <Input
                    type="time"
                    value={formData.startTime}
                    onChange={(e) => handleTimeChange("startTime", e.target.value)}
                  />
                </FieldGroup>
                <FieldGroup>
                  <Label>
                    <FaClock /> End Time
                  </Label>
                  <Input
                    type="time"
                    value={formData.endTime}
                    onChange={(e) => handleTimeChange("endTime", e.target.value)}
                  />
                </FieldGroup>
                <FieldGroup>
                  <Label>
                    <FaHourglassHalf /> Duration (min)
                  </Label>
                  <Input
                    type="number"
                    min="0"
                    placeholder="e.g. 90"
                    value={formData.estimatedDuration}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        estimatedDuration: e.target.value,
                      }))
                    }
                  />
                </FieldGroup>
              </ThreeColRow>

              <FieldGroup>
                <Label>Description / Notes</Label>
                <TextArea
                  placeholder="Optional notes, tickets, or reminders..."
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, description: e.target.value }))
                  }
                />
              </FieldGroup>

              <FieldGroup>
                <Label>Optional Image</Label>
                <FileRow>
                  <FileLabel>
                    <FaCamera />
                    {imageFile ? imageFile.name : "Upload Image"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                    />
                  </FileLabel>
                  <Input
                    style={{ flex: 1, minWidth: 180 }}
                    type="url"
                    placeholder="Or paste image URL (optional)"
                    value={formData.imageUrl}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, imageUrl: e.target.value }))
                    }
                  />
                </FileRow>
              </FieldGroup>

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
                    <FaPlus /> Add to Day {formData.dayNumber}
                  </>
                )}
              </SubmitBtn>
            </Form>
          ) : (
            <div>
              <Row style={{ marginBottom: "1rem" }}>
                <FieldGroup>
                  <Label>Target Day</Label>
                  <Select
                    value={formData.dayNumber}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        dayNumber: Number(e.target.value),
                      }))
                    }
                  >
                    {dayOptions.map((d) => (
                      <option key={d.dayNumber} value={d.dayNumber}>
                        {d.label}
                      </option>
                    ))}
                  </Select>
                </FieldGroup>
              </Row>

              <FilterPills>
                {[
                  { id: "tourist_spots", label: "Tourist Spots" },
                  { id: "restaurants", label: "Restaurants" },
                  { id: "hotels", label: "Hotels" },
                  { id: "nature", label: "Nature" },
                  { id: "museums", label: "Museums" },
                ].map((cat) => (
                  <Pill
                    key={cat.id}
                    type="button"
                    $active={nearbyCategory === cat.id}
                    onClick={() => setNearbyCategory(cat.id)}
                  >
                    {cat.label}
                  </Pill>
                ))}
              </FilterPills>

              {nearbyError && <ErrorBanner>{nearbyError}</ErrorBanner>}

              {nearbyLoading ? (
                <div style={{ textAlign: "center", padding: "2rem", color: "#64748b" }}>
                  <FaSpinner className="spin" size={24} />
                  <p style={{ marginTop: "0.5rem" }}>
                    Searching near {tripDestination || "your location"}...
                  </p>
                </div>
              ) : nearbyPlaces.length === 0 ? (
                <p style={{ textAlign: "center", color: "#64748b", padding: "1.5rem 0" }}>
                  No places found for this category.
                </p>
              ) : (
                nearbyPlaces.map((place) => {
                  const key = place.placeId || place.id || place.name;
                  return (
                    <PlaceRow key={key}>
                      <PlaceThumb src={place.image} alt={place.name} />
                      <PlaceMeta>
                        <h4>{place.name}</h4>
                        <p>{place.address || "Nearby location"}</p>
                        {place.rating && (
                          <p style={{ color: "#ca8a04", marginTop: 2 }}>
                            <FaStar style={{ marginRight: 4 }} />
                            {place.rating}
                          </p>
                        )}
                      </PlaceMeta>
                      <AddPlaceBtn
                        type="button"
                        disabled={addingPlaceId === key}
                        onClick={() => handleAddNearbyPlace(place)}
                      >
                        {addingPlaceId === key ? "Adding..." : `+ Day ${formData.dayNumber}`}
                      </AddPlaceBtn>
                    </PlaceRow>
                  );
                })
              )}
            </div>
          )}
        </ModalBody>
      </ModalCard>
    </Overlay>
  );
}

export default AddDayActivityModal;
