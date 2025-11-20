# VO2 Analyzer - Setup & Development Guide

## Quick Start

### 1. Installation

```powershell
# Install dependencies
npm install

# Create environment file with your API key
cp .env.local.example .env.local
# Then edit .env.local and add your GEMINI_API_KEY
```

### 2. Environment Configuration

The application requires the Google Gemini API key to function. Get yours at: https://ai.google.dev/

**Create `.env.local`** (this file is in `.gitignore`):
```
GEMINI_API_KEY=your_api_key_here
```

### 3. Development Workflow

Open **two terminal windows**:

**Terminal 1** - Next.js Development Server:
```powershell
npm run dev
# Server runs on http://localhost:9002
```

**Terminal 2** - Genkit AI Flow Server (required for AI features):
```powershell
npm run genkit:watch
# Watches for changes in src/ai/flows/
```

### 4. Verify Setup

1. Open http://localhost:9002 in your browser
2. You should see the VO2 Analyzer application
3. Click "Run AI Test" button to verify Genkit connection
   - If successful: Shows "AI Test Successful! Model responded: I am here and working."
   - If failed: Check your GEMINI_API_KEY in `.env.local`

---

## Project Structure

```
src/
├── app/
│   ├── actions.ts              # All server actions (parsing, analysis)
│   ├── page.tsx                # Home page
│   ├── layout.tsx              # Root layout
│   └── globals.css             # Global styles
├── ai/
│   ├── genkit.ts               # Genkit singleton setup
│   ├── dev.ts                  # Development entry point
│   └── flows/
│       ├── parse-excel-data.ts # AI prompt for Excel parsing
│       └── test-model-flow.ts  # Simple test flow
├── components/
│   ├── vo2-analyzer-app.tsx    # Main orchestrator component
│   ├── utilization-chart.tsx   # Utilization vs. Time chart
│   ├── hr-utilization-chart.tsx
│   ├── sequential-hr-chart.tsx
│   ├── stats-cards.tsx         # Summary statistics display
│   ├── data-table.tsx          # Raw data table
│   └── ui/                     # Radix UI components (generated)
├── hooks/
│   ├── use-toast.ts            # Toast notifications hook
│   └── use-mobile.tsx          # Mobile detection hook
└── lib/
    └── utils.ts                # Utility functions (cn)
```

---

## Available Scripts

### Development
```powershell
npm run dev            # Start Next.js dev server (port 9002)
npm run genkit:watch   # Watch AI flows (run in separate terminal)
npm run typecheck      # TypeScript type checking
npm run lint           # ESLint linting
```

### Production Build
```powershell
npm run build          # Create production build
npm start              # Run production server
```

---

## Data Pipeline Overview

For detailed information about how data flows through the application, see **ARCHITECTURE.md**.

**Quick Summary**:
1. **Upload** → File converted to Base64
2. **AI Parse** → Genkit extracts VO2, VCO2, HR columns (auto-converts ml/min → L/min)
3. **Structure** → Raw data formatted into `ParsedData[]` objects
4. **Analyze** → Calculate 10-second averages, substrate utilization (Frayn equations)
5. **Visualize** → Display charts, stats cards, and data table

---

## Common Tasks

### Adding a New Chart Type

1. Create component `src/components/new-chart.tsx`:
```tsx
"use client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { SomeDataType } from "@/app/actions"

export function NewChart({ data }: { data: SomeDataType[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Chart Title</CardTitle>
      </CardHeader>
      <CardContent>
        {/* Your Recharts component here */}
      </CardContent>
    </Card>
  )
}
```

2. Add type to `src/app/actions.ts`:
```typescript
export type SomeDataType = {
  // Your fields
}
```

3. Add calculation logic in `calculateAnalysis()` function

4. Import and render in `vo2-analyzer-app.tsx` within the Dashboard tab

### Adding a New AI Flow

1. Create file `src/ai/flows/new-flow.ts`:
```typescript
'use server';
import { ai } from '@/ai/genkit';
import { z } from 'zod';

const InputSchema = z.object({
  field: z.string().describe('Field description')
});
const OutputSchema = z.object({
  result: z.string().describe('Result description')
});

const myPrompt = ai.definePrompt({
  name: 'myPrompt',
  input: { schema: InputSchema },
  output: { schema: OutputSchema },
  model: 'gemini-2.5-flash-lite',
  config: { requestConfig: { timeout: 15000 } },
  prompt: 'Your prompt template with {{field}}'
});

export async function myFlow(input: InputType): Promise<OutputType> {
  const { output } = await myPrompt(input);
  if (!output) throw new Error('No output');
  return output;
}
```

2. Import in `src/app/actions.ts` and call from server action

### Debugging

**Issue: "AI test failed" or parsing errors**
- Check `.env.local` has `GEMINI_API_KEY` set
- Verify Genkit server is running (`npm run genkit:watch`)
- Check browser DevTools console for error details

**Issue: Charts not rendering**
- Verify data arrays have matching lengths
- Check console for TypeScript/React errors
- Ensure `chartData` is not null/empty

**Issue: Type errors**
- Run `npm run typecheck` to see all TypeScript errors
- Verify types exported from `src/app/actions.ts` match component props

---

## Environment Variables

Only **one** environment variable is required:

| Variable | Required | Purpose |
|----------|----------|---------|
| `GEMINI_API_KEY` | ✅ Yes | Google Gemini API access for Excel parsing |
| `NODE_ENV` | ❌ No | Set to `production` for optimized builds |

**Getting GEMINI_API_KEY**:
1. Go to https://ai.google.dev/
2. Click "Get API Key"
3. Create a new API key in Google Cloud Console
4. Copy the key to `.env.local`

---

## Technology Stack

- **Framework**: Next.js 15 (React 18, TypeScript)
- **AI/LLM**: Google Genkit + Gemini 2.5 Flash Lite
- **UI Components**: Radix UI + Tailwind CSS
- **Charts**: Recharts
- **Data Validation**: Zod
- **Hosting**: Firebase App Hosting (configured in `apphosting.yaml`)

---

## Troubleshooting

### Port Already in Use
```powershell
# Next.js tries port 9002 by default
# To use a different port:
npm run dev -- -p 3000
```

### Genkit Server Won't Start
```powershell
# Make sure to have tsx installed globally
npm install -g tsx

# Then run genkit with explicit tsx path
npm run genkit:watch
```

### Import Errors
```powershell
# Clear .next cache and reinstall
rm -r .next node_modules
npm install
npm run typecheck
```

---

## Deployment

### Firebase App Hosting

1. Ensure `.env.local` is NOT in git (already in `.gitignore`)
2. Set environment variables in Firebase Console
3. Push to your repository
4. Firebase automatically builds and deploys

**Note**: `apphosting.yaml` has `maxInstances: 1` to control costs. Adjust as needed.

---

## Performance Tips

- The AI model is `gemini-2.5-flash-lite` (fast/cheap) by design
- Large Excel files (>5000 rows) work but take longer
- The Genkit timeout is set to 15 seconds
- Charts render in 100ms simulation intervals for smooth playback

---

## Documentation

- **ARCHITECTURE.md** - Complete technical pipeline overview
- **.github/copilot-instructions.md** - AI agent guidelines
- **package.json** - Dependencies and scripts

---

## Support

For issues or questions:
1. Check the Troubleshooting section above
2. Review ARCHITECTURE.md for pipeline details
3. Check Genkit logs in terminal window running `npm run genkit:watch`
4. Verify GEMINI_API_KEY is correctly set in `.env.local`
