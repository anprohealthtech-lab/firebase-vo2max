'use server';

import { parseExcelData } from '@/ai/flows/parse-excel-data';
import { testModel } from '@/ai/flows/test-model-flow';

// Server action for the simple AI test
export async function runAITest(): Promise<{ data: string | null; error: string | null }> {
  try {
    const result = await testModel({ message: 'Hello AI' });
    return { data: result.response, error: null };
  } catch (e) {
    console.error('AI Test Error:', e);
    const errorMessage = e instanceof Error
      ? e.message
      : (typeof e === 'string' ? e : JSON.stringify(e));
    return { data: null, error: `AI test failed. Raw response: ${errorMessage}` };
  }
}

// Define a type for the parsed data from the first step
export type ParsedData = {
  time: number;
  vo2: number;
  vco2: number;
  hr: number;
};

// Define a type for the calculated utilization data
export type UtilizationData = {
  time: number;
  fat: number;
  cho: number;
  vo2: number;
  vco2: number;
  hr: number;
};

// Define a type for summary statistics
export type SummaryStats = {
  peakVO2: number;
  avgFatUtilization: number;
  avgChoUtilization: number;
  totalFatOxidized: number;
  totalChoOxidized: number;
};

export type HrUtilizationData = {
  hrZone: string;
  fat: number;
  cho: number;
}

export type SequentialHrData = {
  hr: number;
  fat: number;
  cho: number;
}

// Define the structure of the final, full analysis result
export type AnalysisResult = {
  chartData: UtilizationData[];
  summaryStats: SummaryStats;
  hrChartData: HrUtilizationData[];
  sequentialHrData: SequentialHrData[];
};

// Server action for Step 1: Parse the Excel file
export async function parseVO2Data(excelData: string): Promise<{ data: ParsedData[] | null, error: string | null }> {
  try {
    const parsedData = await parseExcelData({ excelData });
    const { vo2Values, vco2Values, hrValues } = parsedData;

    if (!vo2Values || !vco2Values || !hrValues || vo2Values.length !== vco2Values.length || vo2Values.length !== hrValues.length) {
      return { data: null, error: 'AI parsing returned inconsistent data. Please check your Excel file structure for VO2, VCO2, and HR columns.' };
    }

    if (vo2Values.length === 0) {
      return { data: null, error: 'No data found in the Excel file. Please ensure it contains VO2, VCO2, and HR columns.' };
    }

    // Assuming raw data is breath-by-breath (approximated as 1 sec per row for time)
    const tableData: ParsedData[] = vo2Values.map((vo2, index) => ({
      time: index + 1,
      vo2,
      vco2: vco2Values[index],
      hr: hrValues[index],
    }));

    return { data: tableData, error: null };
  } catch (e) {
    console.error('Detailed Parsing Error:', e);
    const errorMessage = e instanceof Error
      ? e.message
      : (typeof e === 'string' ? e : JSON.stringify(e));
    return { data: null, error: `An unexpected response was received from the server. Raw response: ${errorMessage}` };
  }
}

// Helper function to calculate the median of an array
const getMedian = (arr: number[]): number => {
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

// Server action for Step 2: Calculate the full analysis from parsed data
export async function calculateAnalysis(parsedData: ParsedData[]): Promise<{ data: AnalysisResult | null, error: string | null }> {
  try {
    // Step 1: The data is already averaged into 10-second intervals by the AI.
    // We just need to ensure the time stamps are correct (10s increments).
    const averagedData: ParsedData[] = parsedData.map((d, index) => ({
      ...d,
      time: (index * 10) + 5 // Midpoint of the interval (5, 15, 25...)
    }));

    // Step 3: Use averaged data for all subsequent calculations
    let totalFat = 0;
    let totalCho = 0;
    const sequentialHrData: SequentialHrData[] = [];

    const chartData: UtilizationData[] = averagedData.map(d => {
      const { vo2, vco2, hr, time } = d;

      const fatUtilization = 1.695 * vo2 - 1.701 * vco2;
      const choUtilization = 4.585 * vco2 - 3.226 * vo2;

      const fat = Math.max(0, fatUtilization);
      const cho = Math.max(0, choUtilization);

      const fatGramsPerHour = parseFloat((fat * 60).toFixed(2));
      const choGramsPerHour = parseFloat((cho * 60).toFixed(2));

      sequentialHrData.push({ hr: Math.round(hr), fat: fatGramsPerHour, cho: choGramsPerHour });

      totalFat += fat;
      totalCho += cho;

      return {
        time,
        fat: parseFloat(fat.toFixed(2)),
        cho: parseFloat(cho.toFixed(2)),
        vo2,
        vco2,
        hr,
      };
    });

    const peakVO2 = Math.max(...averagedData.map(d => d.vo2));
    const durationInMinutes = (averagedData.length * 10) / 60;
    const avgFatUtilization = totalFat / chartData.length;
    const avgChoUtilization = totalCho / chartData.length;

    const totalFatOxidized = (totalFat / chartData.length) * durationInMinutes;
    const totalChoOxidized = (totalCho / chartData.length) * durationInMinutes;

    const summaryStats: SummaryStats = {
      peakVO2: parseFloat(peakVO2.toFixed(2)),
      avgFatUtilization: parseFloat(avgFatUtilization.toFixed(2)),
      avgChoUtilization: parseFloat(avgChoUtilization.toFixed(2)),
      totalFatOxidized: parseFloat(totalFatOxidized.toFixed(2)),
      totalChoOxidized: parseFloat(totalChoOxidized.toFixed(2)),
    };

    const hrZones: { [key: string]: { fat: number[], cho: number[] } } = {};
    const hrValues = averagedData.map(d => d.hr);
    const minHr = Math.min(...hrValues.filter(hr => hr > 0));
    const maxHr = Math.max(...hrValues);
    if (minHr !== Infinity && maxHr > 0) {
      const range = maxHr - minHr;
      const numZones = 5;
      const zoneSize = Math.max(1, Math.ceil(range / numZones));

      chartData.forEach(d => {
        if (d.hr <= 0) return;

        const zoneIndex = Math.floor((d.hr - minHr) / zoneSize);
        const zoneStart = minHr + (zoneIndex * zoneSize);
        const zoneEnd = zoneStart + zoneSize - 1;
        const zoneKey = `${zoneStart}-${zoneEnd}`;

        if (!hrZones[zoneKey]) {
          hrZones[zoneKey] = { fat: [], cho: [] };
        }
        hrZones[zoneKey].fat.push(d.fat);
        hrZones[zoneKey].cho.push(d.cho);
      });
    }

    const hrChartData: HrUtilizationData[] = Object.keys(hrZones).sort((a, b) => {
      const aStart = parseInt(a.split('-')[0]);
      const bStart = parseInt(b.split('-')[0]);
      return aStart - bStart;
    }).map(zoneKey => {
      const zoneData = hrZones[zoneKey];
      const avgFat = zoneData.fat.reduce((a, b) => a + b, 0) / zoneData.fat.length;
      const avgCho = zoneData.cho.reduce((a, b) => a + b, 0) / zoneData.cho.length;
      return {
        hrZone: zoneKey,
        fat: parseFloat(avgFat.toFixed(2)),
        cho: parseFloat(avgCho.toFixed(2)),
      };
    });

    return { data: { chartData, summaryStats, hrChartData, sequentialHrData }, error: null };
  } catch (e) {
    console.error('Calculation Error:', e);
    const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred during calculation.';
    return { data: null, error: `Failed to calculate analysis. ${errorMessage}` };
  }
}
