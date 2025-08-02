import React from "react";
import { Line } from "react-chartjs-2";

export const WaterLevelChart = ({ data, viewType }) => {
  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    switch (viewType) {
      case "hour":
        return date.toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });
      case "day":
        return date.toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
        });
      case "week":
        return date.toLocaleDateString("en-GB", {
          weekday: "short",
          day: "2-digit",
          month: "short",
        });
      default:
        return date.toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });
    }
  };

  const chartData = {
    labels: data.map((entry) => formatTimestamp(entry.timestamp)),
    datasets: [
      {
        label: "Water Level (L)",
        data: data.map((entry) => entry.value),
        fill: false,
        borderColor: "#3b82f6",
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: "#3b82f6",
        spanGaps: viewType !== "hour", // Only connect points in day and week views
      },
    ],
  };

  const chartOptions = {
    maintainAspectRatio: false,
    scales: {
      y: {
        beginAtZero: true,
        min: 0,
        max: 100,
        title: {
          display: true,
          text: "Water Level (%)",
        },
      },
      x: {
        ticks: {
          maxRotation: 45,
          minRotation: 45,
          autoSkip: true,
          maxTicksLimit: 20,
        },
      },
    },
    plugins: {
      legend: {
        display: true,
        position: "top",
      },
    },
  };

  return (
    <div className="bg-white p-4 rounded-2xl shadow-md h-full">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-700">
          Water Level History
        </h3>
      </div>
      <div className="h-64">
        <Line data={chartData} options={chartOptions} />
      </div>
    </div>
  );
};
