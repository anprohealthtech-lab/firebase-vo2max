# VO2 Analyzer - Copilot Instructions

## Project Overview
**VO2 Analyzer** is a Next.js/React web application that analyzes physiological VO2 (oxygen consumption) data from Excel files. It uses AI (Google Genkit) to parse Excel files and performs statistical analysis to calculate fat/carbohydrate utilization rates across different heart rate zones.

### Architecture Pattern
- **Frontend**: React client components with drag-drop file upload (`src/components/vo2-analyzer-app.tsx`)
- **Server Actions**: Next.js server-side data processing (`src/app/actions.ts`)
- **AI Flows**: Genkit-based prompts for Excel parsing (`src/ai/flows/`)
- **UI Components**: Radix UI primitives + custom charts (`src/components/ui/`, chart components)

## Complete Data Pipeline

### Phase 1: File Input & Encoding (`vo2-analyzer-app.tsx`)
- User uploads .xlsx/.xls/.csv file via drag-drop interface
- File converted to Base64 string using `fileToBase64()`
- Base64 prepared for AI transmission

### Phase 2: AI Extraction (`src/ai/flows/parse-excel-data.ts`)
- **Genkit AI Flow** sends Base64 to `gemini-2.5-flash-lite` model
- AI identifies columns: VO2, VCO2, HR (flexible naming)
- **CRITICAL**: AI auto-converts ml/min → L/min (÷1000) for VO2/VCO2
- Validates all arrays have equal length
- Returns: `{ vo2Values[], vco2Values[], hrValues[] }`
- **Timeout**: 15 seconds (prevents hanging)

### Phase 3: Initial Structuring (`parseVO2Data` server action)
- Receives three arrays from AI
- Maps into `ParsedData[]` objects: `{ time, vo2, vco2, hr }`
- Time = 1 second per row (breath-by-breath approximation)
- Error handling: Validates array consistency, user-facing messages

### Phase 4: Statistical Analysis (`calculateAnalysis` server action)
Deterministic calculations (no AI):

1. **Data Averaging** (10-second intervals)
   - Group raw data by interval: `Math.floor((time - 1) / 10)`
   - Calculate **median** (not mean) for VO2, VCO2, HR per interval
   - Median is robust to respiratory artifacts
   - Interval midpoint: `(index * 10) + 5` seconds

2. **Substrate Utilization** (Frayn Equations - domain-specific)
   - Fat: `1.695 * VO2 - 1.701 * VCO2` (g/min)
   - CHO: `4.585 * VCO2 - 3.226 * VO2` (g/min)
   - Clamp to zero: `Math.max(0, result)`
   - Results in `UtilizationData[]`

3. **Summary Statistics**
   - Peak VO2, avg fat/CHO use, total fat/CHO oxidized
   - Used for stats cards display

4. **Heart Rate Zone Analysis**
   - Divide HR range into 5 zones (equal width)
   - Calculate avg fat/CHO per zone
   - Results in `HrUtilizationData[]` for zone chart

5. **Sequential HR Data**
   - Convert g/min → g/hour for readability (×60)
   - Results in `SequentialHrData[]` for individual HR chart

### Phase 5: Visualization (React Components)
- **Dashboard Tab**: Charts (UtilizationChart, HrUtilizationChart, SequentialHrChart) + StatsCards
- **Raw Data Tab**: DataTable with calculated values
- **Simulation**: Play/pause/reset to see analysis unfold
- All charts use **Recharts** with custom Radix UI components

## Critical Developer Workflows

### Development
```powershell
npm run dev                    # Next.js + Turbopack on port 9002
npm run genkit:watch          # Genkit AI flow watcher (separate terminal)
npm run typecheck             # TypeScript validation
npm run lint                  # ESLint check
```

### Build & Deploy
```powershell
NODE_ENV=production npm run build
npm start                     # Production server
```

### AI Testing
- Use `runAITest()` action to verify Gemini connection
- Test flows via `src/ai/flows/test-model-flow.ts` pattern

## Project-Specific Patterns

### Genkit AI Flows Pattern
All AI interactions follow this structure:
```typescript
// 1. Define Zod schemas (input/output)
const InputSchema = z.object({ field: z.string().describe('...') });
const OutputSchema = z.object({ result: z.string().describe('...') });

// 2. Create prompt definition
const myPrompt = ai.definePrompt({
  name: 'promptName',
  input: { schema: InputSchema },
  output: { schema: OutputSchema },
  model: 'gemini-2.5-flash-lite',    // Standardized model
  config: { requestConfig: { timeout: 15000 } },
  prompt: 'Template with {{field}} interpolation'
});

// 3. Export async function wrapping execution
export async function myFlow(input: InputType): Promise<OutputType> {
  const { output } = await myPrompt(input);
  if (!output) throw new Error('No output');
  return output;
}
```
- Always mark flows as `'use server'`
- Use descriptive JSDoc `@fileOverview` comments
- Gemini model: `'gemini-2.5-flash-lite'` (fast/cheap), timeout: 15 seconds

### Server Actions Pattern
All data processing in `src/app/actions.ts`:
- **Signature**: `async function(input): Promise<{ data: T | null, error: string | null }>`
- Error handling: Always catch, return `{data: null, error: message}`
- Console logs: Use `console.error()` with descriptive context

### Data Transformation Pipeline
When adding new analysis calculations:
1. **Group data** into intervals (see 10-sec median aggregation in `calculateAnalysis`)
2. **Map operations** on aggregated data (fat/CHO formulas apply to medians, not raw)
3. **Format output** with `parseFloat(...toFixed(2))` for precision

### UI Component Pattern
Components use **Radix UI + Tailwind**:
- Import `cn()` utility from `@/lib/utils` for class merging
- Client components: Add `"use client"` directive
- Use `useToast()` hook (from `@/hooks/use-toast`) for user feedback
- Charts use Recharts (imported implicitly via components)

### Type Safety
- Strict typing enforced: `tsconfig` configured, run `npm run typecheck` before commits
- Export all types from `src/app/actions.ts` for client component imports
- Zod schemas define AI input/output contracts

## File Organization Reference

| Path | Purpose |
|------|---------|
| `src/app/actions.ts` | All server actions (parsing, analysis) |
| `src/ai/genkit.ts` | Genkit singleton initialization |
| `src/ai/flows/` | Reusable AI prompt definitions |
| `src/components/vo2-analyzer-app.tsx` | Main orchestrator component |
| `src/components/ui/` | Radix UI primitives (generated, don't edit) |
| `src/lib/utils.ts` | `cn()` utility function |

## Integration Points

### Environment
- **GEMINI_API_KEY**: Required for Genkit flows (set in `.env.local`)
- **Firebase**: Configured in `apphosting.yaml` (max 1 instance)

### External Dependencies
- **@genkit-ai/google-genai**: Google AI model provider
- **@genkit-ai/next**: Next.js Genkit integration
- **@radix-ui/***: Headless UI component library
- **recharts**: Charting (via custom components)
- **zod**: Schema validation for AI contracts

## Common Tasks

### Adding New Chart Type
1. Create component in `src/components/new-chart.tsx` with Recharts `ResponsiveContainer`
2. Add type to `src/app/actions.ts` (e.g., `type NewChartData = {...}`)
3. Add calculation logic in `calculateAnalysis()` function
4. Import and render in `vo2-analyzer-app.tsx` tab

### Adding AI Flow
1. Create file `src/ai/flows/new-flow.ts` following pattern above
2. Export async function and types
3. Import in `src/app/actions.ts`, call from server action
4. Use error handling pattern: `{data: null, error: message}`

### Debugging
- **AI parsing fails**: Check Excel column names; prompt expects "VO2", "VCO2", "HR" (case-flexible)
- **Chart won't render**: Verify data arrays have matching lengths in `chartData`
- **Type errors**: Run `npm run typecheck` to identify mismatches

## Notes for AI Agents
- **Unit conversions**: Excel parser auto-converts ml/min → L/min (÷1000) for VO2/VCO2. This is **CRITICAL** for formula accuracy.
- **Why median?**: Used over mean to reduce noise from respiratory artifacts and brief measurement spikes
- **Why 10-second intervals?**: Standard in respiratory physiology; balances smoothing with temporal resolution
- **Timestamps**: Assumed as seconds (1 second per row). Converted to 10-sec interval midpoints (5s, 15s, 25s, etc.)
- **Formulas are domain-specific**: Frayn equations based on stoichiometric substrate oxidation—do NOT modify without domain expert input
- **Negative values**: Clamped to zero with `Math.max(0, result)` (metabolic rates cannot be negative)
- **Duration calculation**: Uses aggregated data length × 10-second interval ÷ 60 = minutes
- **Error messages**: Always propagate to UI via `{data: null, error: message}` pattern for user feedback
- **Simulation playback**: 100ms interval to smoothly animate chart data accumulation
- **Chart data consistency**: All arrays must match in length; validation prevents render errors
