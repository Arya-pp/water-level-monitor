import React, { useState } from "react";
import { UsageAnalysis } from "./UsageAnalysis";
import { BillPrediction } from "./BillPrediction";
import { LeakageReport } from "./LeakageReport";

export const TankCard = ({ tankId, currentLevel, data }) => {
  const [showUsageAnalysis, setShowUsageAnalysis] = useState(false);
  const [showBillPrediction, setShowBillPrediction] = useState(false);
  const [showLeakageReport, setShowLeakageReport] = useState(false);

  return (
    <>
      <div className="bg-white p-6 rounded-2xl shadow-md">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">
              Tank {tankId.replace(/tank/, "")}
            </h2>
            <p className="text-sm text-gray-500">Current Water Level</p>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={() => setShowUsageAnalysis(true)}
              className="bg-blue-500 text-white px-4 py-2 rounded-xl hover:bg-blue-600 transition-colors"
            >
              Usage Analysis
            </button>
            <button
              onClick={() => setShowBillPrediction(true)}
              className="bg-green-500 text-white px-4 py-2 rounded-xl hover:bg-green-600 transition-colors"
            >
              Bill Estimate
            </button>
            <button
              onClick={() => setShowLeakageReport(true)}
              className="bg-red-500 text-white px-4 py-2 rounded-xl hover:bg-red-600 transition-colors"
            >
              Leakage Report
            </button>
          </div>
        </div>

        <div className="flex items-end space-x-2">
          <span className="text-4xl font-bold text-gray-800">
            {currentLevel.toFixed(1)}
          </span>
          <span className="text-xl text-gray-600 mb-1">%</span>
        </div>

        <div className="mt-4 bg-gray-200 rounded-full h-4 overflow-hidden">
          <div
            className="h-full bg-blue-500 rounded-full transition-all duration-500"
            style={{ width: `${currentLevel}%` }}
          />
        </div>
      </div>

      {showUsageAnalysis && (
        <UsageAnalysis
          data={data}
          onClose={() => setShowUsageAnalysis(false)}
        />
      )}

      {showBillPrediction && (
        <BillPrediction
          data={data}
          onClose={() => setShowBillPrediction(false)}
        />
      )}

      {showLeakageReport && (
        <LeakageReport
          data={data}
          onClose={() => setShowLeakageReport(false)}
        />
      )}
    </>
  );
};
