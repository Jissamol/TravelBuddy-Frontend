import React, { useEffect, useState } from "react";
import styled from "styled-components";
import {
  FaTimes,
  FaPlus,
  FaMapMarkerAlt,
  FaClock,
  FaCompass,
  FaSpinner,
  FaSave,
  FaStar,
} from "react-icons/fa";
import { fetchNearbyPlaces } from "../api/placesApi";

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  padding: 1rem;
`;

const ModalCard = styled.div`
  background: #ffffff;
  width: 100%;
  max-width: 640px;
  max-height: 90vh;
  border-radius: 20px;
  box-shadow: 0 25px 50px rgba(15, 23, 42, 0.25);
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const ModalHeader = styled.div`
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const Title = styled.h3`
  margin: 0;
  font-size: 1.25rem;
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
  padding: 1.5rem;
  overflow-y: auto;
  flex: 1;
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const Row = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
  @media (max-width: 540px) {
    grid-template-columns: 1fr;
  }
`;

const FieldGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  position: relative;
`;

const Label = styled.label`
  font-size: 0.85rem;
  font-weight: 600;
  color: #334155;
  display: flex;
  align-items: center;
  gap: 0.4rem;
`;

const Input = styled.input`
  padding: 0.65rem 0.85rem;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 0.95rem;
  color: #0f172a;
  outline: none;
  &:focus {
    border-color: #1e3a8a;
    box-shadow: 0 0 0 3px rgba(30, 58, 138, 0.1);
  }
`;

const Select = styled.select`
  padding: 0.65rem 0.85rem;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 0.95rem;
  color: #0f172a;
  background: #fff;
  outline: none;
  &:focus {
    border-color: #1e3a8a;
  }
`;

const TextArea = styled.textarea`
  padding: 0.65rem 0.85rem;
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  font-size: 0.95rem;
  min-height: 80px;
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
  max-height: 160px;
  overflow-y: auto;
  z-index: 30;
  box-shadow: 0 10px 25px rgba(15, 23, 42, 0.12);
`;

const SuggestionItem = styled.li`
  padding: 0.6rem 0.85rem;
  font-size: 0.85rem;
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
  margin-top: 0.5rem;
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

function AddDayActivityModal({
  planId,
  totalDays,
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

  const [formData, setFormData] = useState({
    name: editingItem?.name || "",
    dayNumber: editingItem?.dayNumber || defaultDay,
    activityType: editingItem?.activityType || "sightseeing",
    location: editingItem?.location || "",
    latitude: editingItem?.lat ?? editingItem?.latitude ?? 0,
    longitude: editingItem?.lon ?? editingItem?.longitude ?? 0,
    startTime: editingItem?.startTime ? editingItem.startTime.slice(0, 5) : "",
    endTime: editingItem?.endTime ? editingItem.endTime.slice(0, 5) : "",
    description: editingItem?.description || "",
  });

  const [suggestions, setSuggestions] = useState([]);
  const [nearbyCategory, setNearbyCategory] = useState("tourist_spots");
  const [nearbyPlaces, setNearbyPlaces] = useState([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState("");
  const [addingPlaceId, setAddingPlaceId] = useState(null);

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
          setNearbyError("Failed to fetch nearby places.");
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

  const handleLocationInput = (value) => {
    setFormData((prev) => ({ ...prev, location: value }));
    if (value.trim().length < 3) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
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
    return () => clearTimeout(timer);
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

    const token = localStorage.getItem("access");
    if (!token) {
      setErrorMsg("Please log in to edit this trip.");
      setSaving(false);
      return;
    }

    const url = isEditing
      ? `http://localhost:8000/api/travel/day-planner/items/${editingItem.id}/`
      : `http://localhost:8000/api/travel/plans/${planId}/day-planner/items/`;

    try {
      const res = await fetch(url, {
        method: isEditing ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: formData.name,
          dayNumber: Number(formData.dayNumber),
          activityType: formData.activityType,
          location: formData.location,
          latitude: Number(formData.latitude) || 0,
          longitude: Number(formData.longitude) || 0,
          startTime: formData.startTime || null,
          endTime: formData.endTime || null,
          description: formData.description,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to save activity.");
      }
      onSaved(data);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddNearbyPlace = async (place) => {
    const token = localStorage.getItem("access");
    if (!token) {
      setNearbyError("Please log in to add places to this trip.");
      return;
    }

    setAddingPlaceId(place.placeId || place.id || place.name);
    setNearbyError("");
    try {
      const res = await fetch(
        `http://localhost:8000/api/travel/plans/${planId}/day-planner/items/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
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
          }),
        }
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to add place.");
      }
      onSaved(data);
    } catch (err) {
      setNearbyError(err.message);
    } finally {
      setAddingPlaceId(null);
    }
  };

  return (
    <Overlay onClick={onClose}>
      <ModalCard onClick={(e) => e.stopPropagation()}>
        <ModalHeader>
          <Title>{isEditing ? "Edit Activity" : `Add Activity to Day ${formData.dayNumber}`}</Title>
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
                    {Array.from({ length: totalDays }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>
                        Day {d}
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
                <Label>Activity / Place Name *</Label>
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
                  <FaMapMarkerAlt /> Location / Address
                </Label>
                <Input
                  type="text"
                  placeholder="Search place or enter address"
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
              </FieldGroup>

              <Row>
                <FieldGroup>
                  <Label>
                    <FaClock /> Start Time
                  </Label>
                  <Input
                    type="time"
                    value={formData.startTime}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, startTime: e.target.value }))
                    }
                  />
                </FieldGroup>
                <FieldGroup>
                  <Label>
                    <FaClock /> End Time
                  </Label>
                  <Input
                    type="time"
                    value={formData.endTime}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, endTime: e.target.value }))
                    }
                  />
                </FieldGroup>
              </Row>

              <FieldGroup>
                <Label>Notes / Description</Label>
                <TextArea
                  placeholder="Optional notes, tickets, or reminders..."
                  value={formData.description}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, description: e.target.value }))
                  }
                />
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
                    {Array.from({ length: totalDays }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>
                        Day {d}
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
