import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import Home from './components/Home';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import PersonalizePlan from './components/PersonalizePlan';
import ItineraryPage from './components/ItineraryPage';
import TopItineraries from './components/TopItineraries';
import AllItinerariesPage from './components/AllItinerariesPage';
import TripJoinPage from './components/TripJoinPage';
import FoodRestaurantsPage from './components/FoodRestaurantsPage';
import AccommodationPage from './components/AccommodationPage';
import MemoriesPage from './components/MemoriesPage';
import MemoryFolderPage from './components/MemoryFolderPage';
import DayWisePlannerPage from './components/DayWisePlannerPage';
import TripBudgetPage from './components/TripBudgetPage';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/personalize-plan" element={<PersonalizePlan />} />
            <Route path="/plans/:planId/itineraries" element={<ItineraryPage />} />
            <Route path="/itinerary" element={<ItineraryPage />} />
            <Route path="/top-itineraries" element={<TopItineraries />} />
            <Route path="/all-itineraries" element={<AllItinerariesPage />} />
            <Route path="/join/:token" element={<TripJoinPage />} />
            <Route path="/food-restaurants" element={<FoodRestaurantsPage />} />
            <Route path="/accommodations" element={<AccommodationPage />} />
            <Route path="/memories" element={<MemoriesPage />} />
            <Route path="/memories/:folderId" element={<MemoryFolderPage />} />
            <Route path="/day-planner" element={<DayWisePlannerPage />} />
            <Route path="/plans/:planId/day-planner" element={<DayWisePlannerPage />} />
            <Route path="/budget" element={<TripBudgetPage />} />
            <Route path="/plans/:planId/budget" element={<TripBudgetPage />} />

        </Routes>
      </div>
    </Router>
  );
}

export default App;
