# VO2 Analyzer - Complete Data Pipeline Architecture

## Overview
This document describes the complete data flow from file upload through visualization in the VO2 Analyzer application. The pipeline consists of three distinct phases: **File Input & Encoding**, **AI Extraction**, and **Statistical Analysis & Visualization**.

---

## Phase 1: File Input & Encoding

### Component: `src/components/vo2-analyzer-app.tsx`

**Purpose**: Accepts user input and prepares data for processing

**Flow**:
1. User uploads a spreadsheet file (.xlsx, .xls, .csv) via drag-and-drop or file picker
2. File is validated to ensure it's a supported spreadsheet format
3. File is converted to Base64 encoding using the `fileToBase64()` function
4. Encoded data is prepared for transmission to the server

**Key Code**:
```typescript
function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve(base64String);
    };
    reader.onerror = (error) => reject(error);
  });
}
```

**Why Base64?**
- Text-based format that can be safely transmitted to server
- Compatible with JSON serialization
- Can be interpreted by AI models as file content

---

## Phase 2: AI Extraction

### Component: `src/ai/flows/parse-excel-data.ts` + Genkit Integration

**Purpose**: Use AI to intelligently extract VO2, VCO2, and HR data from Excel files

**The AI's Job**:
The Genkit-powered `gemini-2.5-flash-lite` model is given the following instructions:

1. **Column Identification**
   - Locate columns for V̇O₂ (oxygen consumption), V̇CO₂ (carbon dioxide production), and HR (heart rate)
   - Column names may vary: "VO2", "vo2_ml_min", "VCO2", "HR", "Heart Rate", etc.
   - Uses intelligent pattern matching to find the correct columns

2. **Unit Conversion** ⚠️ CRITICAL
   - Detects if values are in milliliters per minute (ml/min) or liters per minute (L/min)
   - Converts ml/min → L/min by dividing by 1000
   - This is essential for the Frayn equations in Phase 3

3. **Data Validation**
   - Ensures all three arrays (VO2, VCO2, HR) have identical lengths
   - Truncates to shortest array if lengths differ
   - Returns error/empty arrays if required columns not found

**Zod Schema** (Type Safety):
```typescript
const ParseExcelDataInputSchema = z.object({
  excelData: z.string().describe('Base64 encoded string of an Excel file.'),
});

const ParseExcelDataOutputSchema = z.object({
  vo2Values: z.array(z.number()).describe('Array of VO2 values (L/min)'),
  vco2Values: z.array(z.number()).describe('Array of VCO2 values (L/min)'),
  hrValues: z.array(z.number()).describe('Array of Heart Rate values (bpm)'),
});
```

**Server Action**: `parseVO2Data()` in `src/app/actions.ts`
- Receives the three arrays from AI
- Structures raw data into `ParsedData[]` format: `{ time, vo2, vco2, hr }`
- Time is 1 second per row (breath-by-breath approximation)
- Returns `{data: ParsedData[] | null, error: string | null}`

---

## Phase 3: Statistical Analysis & Visualization

### Component: `src/app/actions.ts` - `calculateAnalysis()` function

**Purpose**: Transform raw data into actionable insights using physiological formulas

This phase does NOT use AI—it uses deterministic mathematical calculations.

### Step 3.1: Data Averaging (Noise Reduction)

**Problem**: Breath-by-breath data is noisy due to respiratory variations

**Solution**: Group into 10-second intervals and calculate medians
```typescript
// Group data into 10-second intervals
const interval = Math.floor((d.time - 1) / 10);

// Calculate median for each interval (robust against outliers)
const getMedian = (arr: number[]): number => {
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 
    ? sorted[mid] 
    : (sorted[mid - 1] + sorted[mid]) / 2;
};

// Interval midpoint: (0*10)+5=5s, (1*10)+5=15s, etc.
const time = (index * 10) + 5;
```

**Why median over mean?**
- Robust against brief spikes or drops in the data
- Better represents "typical" values in the interval
- Standard approach in respiratory physiology

### Step 3.2: Substrate Utilization (Frayn Equations)

**Formula**: Based on established respiratory physiology (Frayn, 1983)

For each 10-second averaged data point:
```
Fat (g/min) = (1.695 × V̇O₂) - (1.701 × V̇CO₂)
CHO (g/min) = (4.585 × V̇CO₂) - (3.226 × V̇O₂)
```

**Code Implementation**:
```typescript
const fatUtilization = 1.695 * vo2 - 1.701 * vco2;
const choUtilization = 4.585 * vco2 - 3.226 * vo2;

const fat = Math.max(0, fatUtilization);  // Cannot be negative
const cho = Math.max(0, choUtilization);  // Cannot be negative
```

**Results Structure** (`UtilizationData`):
```typescript
{
  time: number;        // In seconds
  fat: number;         // g/min
  cho: number;         // g/min
  vo2: number;         // L/min (aggregated)
  vco2: number;        // L/min (aggregated)
  hr: number;          // bpm (aggregated)
}
```

### Step 3.3: Summary Statistics

Calculated metrics for the stats cards:

| Metric | Calculation | Use |
|--------|-------------|-----|
| **Peak V̇O₂** | `max(vo2Values)` | Maximum oxygen uptake |
| **Avg Fat Use** | `totalFat / dataPoints` | Average oxidation rate |
| **Avg CHO Use** | `totalCho / dataPoints` | Average oxidation rate |
| **Total Fat Oxidized** | `avgFat × duration(min)` | Total grams burned |
| **Total CHO Oxidized** | `avgCho × duration(min)` | Total grams burned |

### Step 3.4: Heart Rate Zone Analysis

**Purpose**: Understand metabolic preferences across different intensities

**Algorithm**:
1. Find min/max HR from aggregated data
2. Divide range into 5 zones (equal width)
3. For each zone, calculate average fat/CHO utilization
4. Result: `HrUtilizationData[]` for bar chart

**Structure**:
```typescript
type HrUtilizationData = {
  hrZone: string;  // "120-130", "130-140", etc.
  fat: number;     // g/min average
  cho: number;     // g/min average
}
```

### Step 3.5: Sequential Heart Rate Data

**Purpose**: Show substrate utilization as a function of instantaneous HR

**Conversion**: Fat/CHO values converted from g/min to g/hour for readability
```typescript
const fatGramsPerHour = parseFloat((fat * 60).toFixed(2));
const choGramsPerHour = parseFloat((cho * 60).toFixed(2));
```

**Structure**:
```typescript
type SequentialHrData = {
  hr: number;   // bpm
  fat: number;  // g/hour
  cho: number;  // g/hour
}
```

---

## Phase 4: Visualization

### Charts Used

All charts use **Recharts** library via custom components:

| Component | File | Data Type | Purpose |
|-----------|------|-----------|---------|
| **Utilization vs. Time** | `utilization-chart.tsx` | `UtilizationData[]` | Stacked bar chart showing fat/CHO over time |
| **Utilization vs. Heart Rate** | `hr-utilization-chart.tsx` | `HrUtilizationData[]` | Bar chart grouped by HR zones |
| **Sequential HR Chart** | `sequential-hr-chart.tsx` | `SequentialHrData[]` | Line/scatter showing substrate at each HR value |
| **Stats Cards** | `stats-cards.tsx` | `SummaryStats` | Key metrics display |
| **Data Table** | `data-table.tsx` | `UtilizationData[]` | Raw calculated values |

### UI Component: `vo2-analyzer-app.tsx`

**Features**:
- Tabs: "Dashboard" (charts) and "Raw Data" (table)
- Simulation playback: Play/pause/reset to see analysis unfold over time
- Progress indicator: Shows simulation progress
- Toast notifications: User feedback for each step

---

## Complete Data Structure Hierarchy

```
File (xlsx/xls/csv)
    ↓ (fileToBase64)
Base64 String
    ↓ (AI Parsing)
{
  vo2Values: number[],      // L/min (unit-converted)
  vco2Values: number[],     // L/min (unit-converted)
  hrValues: number[]        // bpm
}
    ↓ (Initial Structuring)
ParsedData[]
[
  { time: 1, vo2, vco2, hr },
  { time: 2, vo2, vco2, hr },
  ...
]
    ↓ (calculateAnalysis)
AnalysisResult = {
  chartData: UtilizationData[],
    [{ time, fat, cho, vo2, vco2, hr }, ...]
  summaryStats: SummaryStats,
    { peakVO2, avgFatUse, avgChoUse, totalFatOx, totalChoOx }
  hrChartData: HrUtilizationData[],
    [{ hrZone, fat, cho }, ...]
  sequentialHrData: SequentialHrData[]
    [{ hr, fat, cho }, ...]
}
    ↓ (Visualization)
React Components
├─ StatsCards (metrics)
├─ UtilizationChart (time series)
├─ HrUtilizationChart (zones)
├─ SequentialHrChart (individual points)
└─ DataTable (raw data)
```

---

## Error Handling Strategy

### AI Parsing Failures
- **Missing Columns**: Returns empty arrays → caught in `parseVO2Data()`
- **Inconsistent Lengths**: Arrays truncated to shortest length
- **Network/Model Errors**: Caught in server action, user-facing error message

### Analysis Failures
- **Empty Data**: Validation before calculations
- **Mathematical Errors**: Max() functions prevent negative values
- **Duration Calculation**: Prevents division by zero

### User Feedback
- Toast notifications for each phase
- Specific error messages with hints for troubleshooting
- Optional "Run AI Test" button to verify Genkit connectivity

---

## Key Design Decisions

### Why AI for Parsing?
- Human-created column names vary widely across labs and researchers
- Intelligent pattern matching adapts to different file formats
- More resilient than hardcoded column index assumptions

### Why 10-Second Intervals?
- Standard in respiratory physiology research
- Balances data smoothing with temporal resolution
- Supports typical treadmill/ergometer test protocols (usually 20-60 min)

### Why Frayn Equations?
- Widely accepted in exercise physiology research
- Based on stoichiometric principles of substrate oxidation
- Validated across diverse populations and exercise intensities

### Why Median Over Mean?
- Robust to respiratory artifacts and measurement spikes
- Standard in physiological data analysis
- Preserves true central tendency in noisy signals

---

## Performance Considerations

- **AI Model**: `gemini-2.5-flash-lite` chosen for speed/cost balance
- **Timeout**: 15 seconds for Excel parsing (prevents hanging)
- **Data Size**: Handles typical tests (hundreds to thousands of data points)
- **Simulation**: 100ms interval updates for smooth playback visualization

---

## Future Enhancements

- Support for additional file formats (JSON, CSV with metadata)
- Custom interval length selection (5s, 15s, 20s)
- Export results (PDF, CSV)
- Compare multiple test sessions
- Advanced filtering (exclude warm-up, cool-down)
- RER (Respiratory Exchange Ratio) calculation
