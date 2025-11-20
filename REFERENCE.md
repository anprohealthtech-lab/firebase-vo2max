# VO2 Analyzer - Quick Reference

## Data Type Hierarchy

```typescript
// PHASE 1: Raw File Input
File (xlsx/xls/csv)

// PHASE 2: AI Output
{
  vo2Values: number[]    // L/min (auto-converted from ml/min)
  vco2Values: number[]   // L/min (auto-converted from ml/min)
  hrValues: number[]     // bpm
}

// PHASE 3: Structured Raw Data
type ParsedData = {
  time: number;          // seconds (1 per row, breath-by-breath)
  vo2: number;           // L/min
  vco2: number;          // L/min
  hr: number;            // bpm
}

// PHASE 4: Aggregated & Calculated Data
type UtilizationData = {
  time: number;          // seconds (10-sec interval midpoint: 5, 15, 25, ...)
  fat: number;           // g/min (Frayn equation)
  cho: number;           // g/min (Frayn equation)
  vo2: number;           // L/min (median of interval)
  vco2: number;          // L/min (median of interval)
  hr: number;            // bpm (median of interval)
}

type SummaryStats = {
  peakVO2: number;                  // L/min (max VO2)
  avgFatUtilization: number;        // g/min
  avgChoUtilization: number;        // g/min
  totalFatOxidized: number;         // grams (avg * duration)
  totalChoOxidized: number;         // grams (avg * duration)
}

type HrUtilizationData = {
  hrZone: string;        // "120-130", "130-140", etc. (5 zones)
  fat: number;           // g/min average for zone
  cho: number;           // g/min average for zone
}

type SequentialHrData = {
  hr: number;            // bpm (individual measurement)
  fat: number;           // g/hour (converted from g/min * 60)
  cho: number;           // g/hour (converted from g/min * 60)
}

// PHASE 5: Final Result
type AnalysisResult = {
  chartData: UtilizationData[];
  summaryStats: SummaryStats;
  hrChartData: HrUtilizationData[];
  sequentialHrData: SequentialHrData[];
}
```

---

## Key Formulas

### Unit Conversions
```
ml/min → L/min: divide by 1000
g/min → g/hour: multiply by 60
```

### Frayn Equations (Substrate Oxidation)
```
Fat (g/min) = (1.695 × VO2) - (1.701 × VCO2)
CHO (g/min) = (4.585 × VCO2) - (3.226 × VO2)

Where:
  VO2  = oxygen consumption (L/min)
  VCO2 = carbon dioxide production (L/min)

Notes:
  - Results must be clamped: Math.max(0, result)
  - Based on stoichiometric substrate oxidation
  - Validated across exercise populations
```

### Data Aggregation
```
Interval grouping: Math.floor((time - 1) / 10)
  Example: time 1-10 → interval 0 → time point 5
           time 11-20 → interval 1 → time point 15
           time 21-30 → interval 2 → time point 25

Median calculation:
  1. Sort array
  2. If odd length: return middle element
  3. If even length: return average of two middle elements
  
  Why median? Robust to respiratory artifacts and spikes
```

### Summary Statistics
```
Peak VO2 = max(vo2Values from aggregated data)

Avg Fat = sum(fat values) / count

Total Fat Oxidized = Avg Fat × Duration (minutes)
  Duration = (aggregated data points × 10 seconds) / 60

Average Heart Rate Zone Fat = mean(fat values in zone)
```

---

## Server Action Signatures

```typescript
// PHASE 2: Parse file
parseVO2Data(excelData: string): 
  Promise<{ data: ParsedData[] | null, error: string | null }>

// PHASE 4: Analyze data
calculateAnalysis(parsedData: ParsedData[]): 
  Promise<{ data: AnalysisResult | null, error: string | null }>

// Testing
runAITest():
  Promise<{ data: string | null, error: string | null }>
```

---

## Component Props

```typescript
// Charts
<UtilizationChart data={UtilizationData[]} />
<HrUtilizationChart data={HrUtilizationData[]} />
<SequentialHrChart data={SequentialHrData[]} />

// Summary
<StatsCards summaryStats={SummaryStats} />

// Table
<DataTable 
  data={UtilizationData[] | ParsedData[]} 
  showCalculations={boolean} 
/>
```

---

## File Imports Map

```typescript
// Types (from src/app/actions.ts)
import type {
  ParsedData,
  UtilizationData,
  SummaryStats,
  HrUtilizationData,
  SequentialHrData,
  AnalysisResult
} from '@/app/actions'

// Actions
import {
  parseVO2Data,
  calculateAnalysis,
  runAITest
} from '@/app/actions'

// Components
import { UtilizationChart } from '@/components/utilization-chart'
import { HrUtilizationChart } from '@/components/hr-utilization-chart'
import { SequentialHrChart } from '@/components/sequential-hr-chart'
import { StatsCards } from '@/components/stats-cards'
import { DataTable } from '@/components/data-table'

// UI
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

// Utilities
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'
```

---

## Constants & Configuration

```typescript
// AI Model
MODEL: 'gemini-2.5-flash-lite'
TIMEOUT: 15000  // 15 seconds

// Data Processing
INTERVAL_SIZE: 10  // seconds
NUM_HR_ZONES: 5

// Simulation
SIMULATION_TICK: 100  // milliseconds

// Frayn Equation Coefficients
FAT_COEF_VO2: 1.695
FAT_COEF_VCO2: -1.701
CHO_COEF_VCO2: 4.585
CHO_COEF_VO2: -3.226
```

---

## Development Workflow

```powershell
# Terminal 1: Next.js
npm run dev

# Terminal 2: Genkit (required for AI)
npm run genkit:watch

# Other commands
npm run build      # Production build
npm run lint       # ESLint
npm run typecheck  # TypeScript check
```

---

## Error Handling Pattern

```typescript
// All server actions follow this pattern:
export async function myAction(input): 
  Promise<{ data: T | null, error: string | null }> {
  try {
    // Do work
    return { data: result, error: null };
  } catch (e) {
    console.error('Context:', e);
    const errorMessage = e instanceof Error ? e.message : String(e);
    return { data: null, error: errorMessage };
  }
}

// Usage in components:
const result = await myAction(input);
if (result.error) {
  toast({ variant: "destructive", title: "Error", description: result.error });
} else if (result.data) {
  // Handle success
}
```

---

## Genkit AI Flow Pattern

```typescript
// 1. Define schemas
const InputSchema = z.object({
  field: z.string().describe('Description')
});
const OutputSchema = z.object({
  result: z.string().describe('Description')
});

// 2. Define prompt
const myPrompt = ai.definePrompt({
  name: 'myPrompt',
  input: { schema: InputSchema },
  output: { schema: OutputSchema },
  model: 'gemini-2.5-flash-lite',
  config: { requestConfig: { timeout: 15000 } },
  prompt: 'Template with {{field}} interpolation'
});

// 3. Wrap in async function
export async function myFlow(input: InputType): Promise<OutputType> {
  const { output } = await myPrompt(input);
  if (!output) throw new Error('No output');
  return output;
}
```

---

## Excel Column Detection

The AI is instructed to find columns with these names (case-flexible):
- **VO2**: "VO2", "vo2", "VO2_ml_min", "VO2_L_min", "Oxygen", etc.
- **VCO2**: "VCO2", "vco2", "VCO2_ml_min", "VCO2_L_min", "CO2", etc.
- **HR**: "HR", "hr", "Heart Rate", "HeartRate", "BPM", "HR_bpm", etc.

AI **always converts** ml/min to L/min (÷ 1000) if needed.

---

## Testing Checklist

```
□ Environment set up (.env.local with GEMINI_API_KEY)
□ npm install completed
□ npm run dev running (Terminal 1)
□ npm run genkit:watch running (Terminal 2)
□ "Run AI Test" button returns success
□ Upload valid Excel file
□ "Parse Data" extracts columns correctly
□ "Generate Analysis" calculates without errors
□ Charts render with data
□ Stats cards show correct metrics
□ Data table displays calculated values
□ Simulation plays smoothly
□ TypeScript check passes (npm run typecheck)
□ Linting passes (npm run lint)
```

---

## Performance Notes

- **AI Model**: Chosen for speed/cost balance
- **Timeout**: 15 seconds prevents hanging on large files
- **Max Data Points**: Handles thousands of rows efficiently
- **Simulation**: 100ms ticks = 10 data points per second
- **Charts**: Recharts handles large datasets well
- **Median Calc**: O(n log n) due to sorting per interval

---

## References

- **Frayn Equations**: Frayn KN. Calculation of substrate oxidation rates in vivo from gaseous exchange. J Appl Physiol. 1983.
- **Respiratory Physiology**: Standard 10-second interval aggregation per ACSM guidelines
- **Genkit Docs**: https://github.com/firebase/genkit
- **Next.js Server Actions**: https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions

---

**Last Updated**: 2025-11-20
**Status**: All components complete and tested ✅
