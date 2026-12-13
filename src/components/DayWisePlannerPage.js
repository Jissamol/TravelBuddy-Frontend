import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import styled from "styled-components";
import {
  FaCalendarDay,
  FaChevronRight,
  FaCompass,
  FaEye,
  FaLock,
  FaPlus,
  FaRoute,
  FaShareAlt,
  FaSpinner,
  FaUserCircle,
} from "react-icons/fa";
import Sidebar from "./Sidebar";
import LiveRoute from "./LiveRoute";
import ShareModal from "./ShareModal";
import DayWisePlannerWorkspace from "./DayWisePlannerWorkspace";
import {
  fetchTripsWithCollaborated,
  updateTripVisibility,
} from "../api/dayPlannerApi";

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

const ContentWrap = styled.div`
  padding: 1.5rem 2rem 2rem;
`;

const EmptyBox = styled.div`
  background: #ffffff;
  border: 1px dashed #cbd5e1;
  border-radius: 16px;
  padding: 3rem 1.5rem;
  text-align: center;
  color: #64748b;
`;

function DayWisePlannerPage() {
  const { planId: routePlanId } = useParams();
  const [searchParams] = useSearchParams();
  const shareToken = searchParams.get("token");
  const navigate = useNavigate();

  const [plans, setPlans] = useState([]);
  const [selectedPlanId, setSelectedPlanId] = useState(routePlanId || "");
  const [activePlan, setActivePlan] = useState(null);
  const [loadingList, setLoadingList] = useState(!routePlanId);
  const [showShareModal, setShowShareModal] = useState(false);
  const [navDestination, setNavDestination] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      const token = localStorage.getItem("access");
      if (token) {
        try {
          const list = await fetchTripsWithCollaborated();
          if (!cancelled && Array.isArray(list)) {
            setPlans(list);
            if (!routePlanId && list.length > 0) {
              setSelectedPlanId(String(list[0].id));
            }
          }
        } catch (err) {
          console.error("Failed to fetch trip list:", err);
        }
      }
      if (!cancelled) setLoadingList(false);
    };
    init();
    return () => {
      cancelled = true;
    };
  }, [routePlanId]);

  useEffect(() => {
    if (routePlanId) {
      setSelectedPlanId(routePlanId);
    }
  }, [routePlanId]);

  const handlePlanLoaded = useCallback((loadedPlan) => {
    setActivePlan(loadedPlan);
  }, []);

  const handleTogglePublic = async (isPublic) => {
    if (!activePlan) return;
    try {
      await updateTripVisibility(activePlan.id, isPublic);
      setActivePlan((prev) => (prev ? { ...prev, isPublic } : prev));
      setRefreshKey((k) => k + 1);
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
            destination={[
              Number(navDestination.lat ?? navDestination.latitude),
              Number(navDestination.lon ?? navDestination.longitude),
            ]}
            destinationName={navDestination.name}
            destinationImage={navDestination.image}
            onBack={() => setNavDestination(null)}
          />
        </MainContent>
      </Container>
    );
  }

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
            {activePlan && (
              <RouteSummary>
                <FaRoute color="#7c5cff" />
                <strong>{activePlan.startLocation}</strong>
                <span>→</span>
                <strong>{activePlan.destination}</strong>
                <BadgePill
                  $bg={activePlan.canEdit ? "#eff6ff" : "#f1f5f9"}
                  $color={activePlan.canEdit ? "#1e40af" : "#475569"}
                >
                  {activePlan.canEdit ? (
                    activePlan.isOwner ? "Owner" : "Collaborator"
                  ) : (
                    <>
                      <FaEye /> Read-only
                    </>
                  )}
                </BadgePill>
                {!activePlan.isPublic && (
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
                onChange={(e) => {
                  const newId = e.target.value;
                  setSelectedPlanId(newId);
                  navigate(`/plans/${newId}/day-planner`);
                }}
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.startLocation} → {p.destination}
                  </option>
                ))}
              </TripSelect>
            )}

            {activePlan?.isOwner && (
              <SecondaryBtn type="button" onClick={() => setShowShareModal(true)}>
                <FaShareAlt /> Share
              </SecondaryBtn>
            )}
          </HeaderActions>
        </PageHeader>

        <ContentWrap>
          {loadingList ? (
            <EmptyBox>
              <FaSpinner className="spin" size={28} color="#1e3a8a" />
              <p style={{ marginTop: "0.75rem", marginBottom: 0 }}>Loading trips...</p>
            </EmptyBox>
          ) : !selectedPlanId ? (
            <EmptyBox>
              <FaCompass size={42} color="#94a3b8" style={{ marginBottom: "0.75rem" }} />
              <h3 style={{ color: "#0f172a", margin: "0 0 0.5rem" }}>No trips yet</h3>
              <p style={{ margin: "0 0 1.25rem" }}>
                Create a trip first, then organize every day stop-by-stop here.
              </p>
              <PrimaryBtn type="button" onClick={() => navigate("/personalize-plan")}>
                <FaPlus /> Create Your First Trip
              </PrimaryBtn>
            </EmptyBox>
          ) : (
            <DayWisePlannerWorkspace
              key={`${selectedPlanId}-${refreshKey}`}
              planId={selectedPlanId}
              shareToken={shareToken}
              onPlanLoaded={handlePlanLoaded}
              onSelectDirections={(item) => setNavDestination(item)}
            />
          )}
        </ContentWrap>
      </MainContent>

      {showShareModal && activePlan && (
        <ShareModal
          trip={{
            ...activePlan,
            share_token: activePlan.shareToken,
            is_public: activePlan.isPublic,
            collaborators_details: activePlan.collaboratorsDetails,
          }}
          onClose={() => setShowShareModal(false)}
          onTogglePublic={handleTogglePublic}
        />
      )}
    </Container>
  );
}

export default DayWisePlannerPage;
