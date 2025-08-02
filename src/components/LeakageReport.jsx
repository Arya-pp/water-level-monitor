import React from "react";

export const LeakageReport = ({ data, onClose }) => {
  const SMOOTHING_WINDOW = 15; // Number of points for moving average
  const START_DATE = new Date("2025-04-02T00:00:00").getTime(); // April 2, 2025
  const NON_USAGE_HOURS = [0, 1, 2, 3, 4, 5]; // 12am to 5am
  const LEAKAGE_THRESHOLD = 0.5; // Percentage drop per hour to consider as leakage

  // Function to calculate moving average
  const calculateMovingAverage = (data, windowSize) => {
    if (!data || data.length < windowSize) return data;

    const smoothedData = [];
    for (let i = 0; i < data.length; i++) {
      const start = Math.max(0, i - Math.floor(windowSize / 2));
      const end = Math.min(data.length, i + Math.floor(windowSize / 2));
      const window = data.slice(start, end);
      const average =
        window.reduce((sum, point) => sum + point.value, 0) / window.length;

      smoothedData.push({
        timestamp: data[i].timestamp,
        value: average,
      });
    }
    return smoothedData;
  };

  const analyzeLeakage = () => {
    if (!data || data.length < 2) return null;

    // Filter data from April 2, 2025 onwards
    const filteredData = data.filter((point) => point.timestamp >= START_DATE);
    if (filteredData.length < 2) return null;

    // Apply smoothing to the filtered data
    const smoothedData = calculateMovingAverage(filteredData, SMOOTHING_WINDOW);

    const leakageEvents = [];
    let currentNonUsagePeriod = null;

    // Group data into non-usage periods (12am-5am)
    for (let i = 0; i < smoothedData.length; i++) {
      const point = smoothedData[i];
      const date = new Date(point.timestamp);
      const hour = date.getHours();

      if (NON_USAGE_HOURS.includes(hour)) {
        if (!currentNonUsagePeriod) {
          currentNonUsagePeriod = {
            startTime: point.timestamp,
            startLevel: point.value,
            points: [point],
          };
        } else {
          currentNonUsagePeriod.points.push(point);
        }
      } else if (currentNonUsagePeriod) {
        // End of non-usage period
        currentNonUsagePeriod.endTime = point.timestamp;
        currentNonUsagePeriod.endLevel = point.value;

        // Calculate total duration and level drop for the entire period
        const duration =
          (currentNonUsagePeriod.endTime - currentNonUsagePeriod.startTime) /
          (60 * 60 * 1000); // hours
        const levelDrop =
          currentNonUsagePeriod.startLevel - currentNonUsagePeriod.endLevel;
        const dropRate = levelDrop / duration;

        // Only consider it a leak if the drop rate exceeds threshold for the entire period
        if (dropRate > LEAKAGE_THRESHOLD) {
          leakageEvents.push({
            startTime: currentNonUsagePeriod.startTime,
            endTime: currentNonUsagePeriod.endTime,
            startLevel: currentNonUsagePeriod.startLevel,
            endLevel: currentNonUsagePeriod.endLevel,
            dropRate: dropRate,
            duration: duration,
          });
        }

        currentNonUsagePeriod = null;
      }
    }

    // Handle any ongoing non-usage period
    if (currentNonUsagePeriod) {
      const lastPoint =
        currentNonUsagePeriod.points[currentNonUsagePeriod.points.length - 1];
      currentNonUsagePeriod.endTime = lastPoint.timestamp;
      currentNonUsagePeriod.endLevel = lastPoint.value;

      const duration =
        (currentNonUsagePeriod.endTime - currentNonUsagePeriod.startTime) /
        (60 * 60 * 1000);
      const levelDrop =
        currentNonUsagePeriod.startLevel - currentNonUsagePeriod.endLevel;
      const dropRate = levelDrop / duration;

      if (dropRate > LEAKAGE_THRESHOLD) {
        leakageEvents.push({
          startTime: currentNonUsagePeriod.startTime,
          endTime: currentNonUsagePeriod.endTime,
          startLevel: currentNonUsagePeriod.startLevel,
          endLevel: currentNonUsagePeriod.endLevel,
          dropRate: dropRate,
          duration: duration,
        });
      }
    }

    // Calculate overall statistics
    const totalLeakageTime = leakageEvents.reduce(
      (sum, event) => sum + event.duration,
      0
    );
    const averageDropRate =
      leakageEvents.length > 0
        ? leakageEvents.reduce((sum, event) => sum + event.dropRate, 0) /
          leakageEvents.length
        : 0;

    return {
      leakageEvents,
      totalLeakageTime: totalLeakageTime.toFixed(1),
      averageDropRate: averageDropRate.toFixed(2),
      eventCount: leakageEvents.length,
    };
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  const formatDuration = (hours) => {
    const wholeHours = Math.floor(hours);
    const minutes = Math.round((hours - wholeHours) * 60);
    return `${wholeHours}h ${minutes}m`;
  };

  const analysis = analyzeLeakage();

  if (!analysis) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-2xl p-6 max-w-lg w-full mx-4 shadow-xl">
          <div className="text-center text-gray-600">
            Not enough data for leakage analysis
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-6 max-w-lg w-full mx-4 shadow-xl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Leakage Report</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="space-y-6">
          <div className="bg-red-50 p-4 rounded-xl">
            <h3 className="text-lg font-semibold text-red-900 mb-2">
              Leakage Summary
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-red-700">Total Leakage Time</p>
                <p className="text-2xl font-bold text-red-900">
                  {formatDuration(analysis.totalLeakageTime)}
                </p>
              </div>
              <div>
                <p className="text-sm text-red-700">Average Drop Rate</p>
                <p className="text-2xl font-bold text-red-900">
                  {analysis.averageDropRate}%/hr
                </p>
              </div>
            </div>
          </div>

          {analysis.leakageEvents.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-gray-700 mb-2">
                Leakage Events
              </h3>
              <div className="space-y-2">
                {analysis.leakageEvents.map((event, index) => (
                  <div key={index} className="bg-gray-50 p-3 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">
                        {formatTime(event.startTime)} -{" "}
                        {formatTime(event.endTime)}
                      </span>
                      <span className="text-sm text-gray-500">
                        {formatDuration(event.duration)}
                      </span>
                    </div>
                    <div className="mt-1">
                      <span className="text-sm text-gray-500">
                        Level drop:{" "}
                        {(event.startLevel - event.endLevel).toFixed(1)}%
                      </span>
                      <span className="text-sm text-gray-500 ml-2">
                        Rate: {event.dropRate.toFixed(2)}%/hr
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {analysis.leakageEvents.length === 0 && (
            <div className="text-center text-green-600 py-4">
              No significant leakage detected during non-usage hours
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
