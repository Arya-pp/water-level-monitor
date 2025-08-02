import { initializeApp } from "firebase/app";
import { getFirestore, collection, query, orderBy, onSnapshot, limit, getDocs, where } from "firebase/firestore";

// Firebase Config
const firebaseConfig = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const COST_PER_UNIT = 20; // Rs per 1000L
const USAGE_SCALE_FACTOR = 15; // Scale factor to get realistic usage numbers
const DAILY_TARGET_MIN = 1000; // Target minimum daily usage in liters
const DAILY_TARGET_MAX = 1500; // Target maximum daily usage in liters

// Helper function to detect gaps in data (power outages)
function detectDataGaps(data, viewType) {
  if (data.length < 2) return data;

  const gapThreshold = viewType === 'hour' ? 2 * 60 * 1000 : // 2 minutes for hour view
                      viewType === 'day' ? 10 * 60 * 1000 : // 10 minutes for day view
                      30 * 60 * 1000; // 30 minutes for week view

  const result = [];
  for (let i = 0; i < data.length; i++) {
    result.push(data[i]);
    
    // If there's a next point, check for gap
    if (i < data.length - 1) {
      const gap = data[i + 1].timestamp - data[i].timestamp;
      if (gap > gapThreshold) {
        // Add a null point to indicate gap
        result.push({
          timestamp: data[i].timestamp + gap/2, // Point in middle of gap
          value: null,
          isGap: true,
          gapDuration: gap
        });
      }
    }
  }
  return result;
}

// Helper function to calculate averages for a time period
function calculateAverages(data, periodStart, periodEnd) {
  const pointsInPeriod = data.filter(
    point => point.timestamp >= periodStart && 
    point.timestamp < periodEnd &&
    point.value !== null // Exclude gap points
  );

  if (pointsInPeriod.length === 0) return null;

  const sum = pointsInPeriod.reduce((acc, point) => acc + point.value, 0);
  return {
    timestamp: periodStart,
    value: Math.round((sum / pointsInPeriod.length) * 100) / 100,
    pointCount: pointsInPeriod.length
  };
}

// Helper function to aggregate data based on view type
function aggregateData(data, viewType) {
  if (!data.length) return [];
  
  // For hour view, just add gap indicators
  if (viewType === 'hour') {
    return detectDataGaps(data, viewType);
  }

  const now = Date.now();
  let periods = [];

  if (viewType === 'day') {
    // Calculate hourly averages for day view
    const dayStart = now - (24 * 60 * 60 * 1000);
    for (let i = 0; i < 24; i++) {
      const periodStart = dayStart + (i * 60 * 60 * 1000);
      const periodEnd = periodStart + (60 * 60 * 1000);
      const average = calculateAverages(data, periodStart, periodEnd);
      if (average) periods.push(average);
    }
  } else if (viewType === 'week') {
    // Calculate 3 averages per day (8-hour periods) for week view
    const weekStart = now - (7 * 24 * 60 * 60 * 1000);
    for (let day = 0; day < 7; day++) {
      const dayStart = weekStart + (day * 24 * 60 * 60 * 1000);
      for (let shift = 0; shift < 3; shift++) {
        const periodStart = dayStart + (shift * 8 * 60 * 60 * 1000);
        const periodEnd = periodStart + (8 * 60 * 60 * 1000);
        const average = calculateAverages(data, periodStart, periodEnd);
        if (average) periods.push(average);
      }
    }
  }

  // Add gap indicators between periods
  return detectDataGaps(periods, viewType);
}

export const getTankData = (tankId, viewType = 'hour', callback) => {
  console.log(`Fetching data for tank: ${tankId}, viewType: ${viewType}`);
  const tankCollection = collection(db, tankId);

  // Calculate time range
  const now = Date.now();
  let timeFrame;
  switch(viewType) {
    case 'hour':
      timeFrame = 3600000; // 1 hour
      break;
    case 'day':
      timeFrame = 86400000; // 24 hours
      break;
    case 'week':
      timeFrame = 604800000; // 7 days
      break;
    default:
      timeFrame = 3600000;
  }

  const cutoffTimestamp = Math.floor((now - timeFrame) / 1000).toString();
  
  // Create query to get all documents within the time range
  const q = query(
    tankCollection,
    orderBy('__name__'),
    where('__name__', '>=', cutoffTimestamp),
    limit(10000) // Set a high limit to get all data points
  );

  return onSnapshot(q, (snapshot) => {
    console.log(`Received data for ${tankId}, count: ${snapshot.size}`);
    try {
      // Get all raw data points
      const rawData = snapshot.docs
        .map((doc) => ({
          timestamp: parseInt(doc.id) * 1000, // Convert to milliseconds
          value: doc.data().level || 0,
        }))
        .sort((a, b) => a.timestamp - b.timestamp);

      // Aggregate data based on view type
      const processedData = aggregateData(rawData, viewType);

      console.log(`Processed data for ${tankId}:`, {
        viewType,
        rawCount: rawData.length,
        processedCount: processedData.length,
        firstPoint: processedData[0],
        lastPoint: processedData[processedData.length - 1]
      });

      callback(processedData);
    } catch (error) {
      console.error(`Error processing data for ${tankId}:`, error);
      callback([]);
    }
  }, (error) => {
    console.error(`Error fetching data for ${tankId}:`, error);
    callback([]);
  });
};

export const getTankCollections = async () => {
  try {
    // Check for both tank1 and tank2
    const knownTanks = ['tank2', 'tank1'];
    const availableTanks = [];
    
    for (const tankId of knownTanks) {
      const tankDocs = await getDocs(query(collection(db, tankId), limit(1)));
      if (!tankDocs.empty) {
        availableTanks.push(tankId);
      }
    }
    
    console.log('Available tanks:', availableTanks);
    return availableTanks;
  } catch (error) {
    console.error("Error fetching collections:", error);
    return ['tank1']; // Fallback to tank1 since we know it exists
  }
}
