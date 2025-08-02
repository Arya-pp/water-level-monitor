import React, { useEffect, useState } from "react";
import { getTankData, getTankCollections } from "../services/firebase";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { TankCard } from "../components/TankCard";
import { WaterLevelChart } from "../components/WaterLevelChart";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

export default function Dashboard() {
  const [tankData, setTankData] = useState({});
  const [tanks, setTanks] = useState([]);
  const [viewType, setViewType] = useState("hour");
  const [loading, setLoading] = useState(true);

  // Fetch available tank collections
  useEffect(() => {
    const fetchTanks = async () => {
      try {
        const availableTanks = await getTankCollections();
        setTanks(availableTanks);
        // Initialize tankData state with empty arrays for each tank
        const initialTankData = availableTanks.reduce((acc, tankId) => {
          acc[tankId] = [];
          return acc;
        }, {});
        setTankData(initialTankData);
      } catch (error) {
        console.error("Error fetching tanks:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchTanks();
  }, []);

  // Subscribe to tank data updates
  useEffect(() => {
    const unsubscribers = [];

    tanks.forEach((tankId) => {
      const unsubscribe = getTankData(tankId, viewType, (data) => {
        if (data) {
          setTankData((prev) => ({ ...prev, [tankId]: data }));
        }
      });
      unsubscribers.push(unsubscribe);
    });

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe && unsubscribe());
    };
  }, [tanks, viewType]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading tanks...</div>
      </div>
    );
  }

  return (
    <div className="bg-gray-100">
      <div className="min-h-screen p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-800">
            Water Tank Dashboard
          </h1>
          <div className="flex items-center space-x-4">
            <select
              value={viewType}
              onChange={(e) => setViewType(e.target.value)}
              className="bg-white border border-gray-300 rounded-2xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-md"
            >
              <option value="hour">Last Hour</option>
              <option value="day">Last 24 Hours</option>
              <option value="week">Last Week</option>
            </select>
          </div>
        </div>

        {tanks.length === 0 ? (
          <div className="text-center text-gray-600 mt-6">
            No tanks found in the database
          </div>
        ) : (
          <div className="space-y-6">
            {tanks.map((tankId) => {
              const tankDataPoints = tankData[tankId];
              const currentLevel =
                tankDataPoints[tankDataPoints.length - 1]?.value || 0;
              return (
                <div
                  key={tankId}
                  className="grid grid-cols-1 md:grid-cols-2 gap-6"
                >
                  <TankCard
                    tankId={tankId}
                    currentLevel={currentLevel}
                    data={tankDataPoints}
                  />
                  <WaterLevelChart data={tankDataPoints} viewType={viewType} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
