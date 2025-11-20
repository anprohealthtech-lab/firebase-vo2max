'use server';

/**
 * @fileOverview Parses Excel data containing VO2 max information using AI via direct HTTP API.
 *
 * - parseExcelData - A function that takes Excel data as input and returns parsed VO2, VCO2, and HR values.
 * - ParseExcelDataInput - The input type for the parseExcelData function.
 * - ParseExcelDataOutput - The output type for the parseExcelData function.
 */

import { z } from 'zod';

const ParseExcelDataInputSchema = z.object({
  excelData: z.string().describe('Base64 encoded string of an Excel file.'),
});
export type ParseExcelDataInput = z.infer<typeof ParseExcelDataInputSchema>;

const ParseExcelDataOutputSchema = z.object({
  vo2Values: z.array(z.number()).describe('Array of VO2 values from the Excel file.'),
  vco2Values: z.array(z.number()).describe('Array of VCO2 values from the Excel file.'),
  hrValues: z.array(z.number()).describe('Array of Heart Rate values from the Excel file.'),
});
export type ParseExcelDataOutput = z.infer<typeof ParseExcelDataOutputSchema>;

export async function parseExcelData(input: ParseExcelDataInput): Promise<ParseExcelDataOutput> {
  // 1. Try to decode Base64 and check if it's a CSV
  try {
    const decoded = Buffer.from(input.excelData, 'base64').toString('utf-8');
    // Simple check: looks like CSV if it has newlines and commas
    if (decoded.includes(',') && decoded.includes('\n')) {
      console.log("--- DETECTED CSV FORMAT, PARSING LOCALLY ---");
      return parseCsvLocally(decoded);
    }
  } catch (e) {
    // Not a valid UTF-8 string or not CSV, proceed to AI
    console.log("--- NOT CSV, PROCEEDING TO AI ---");
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not set in environment variables');
  }

  const prompt = `You are an AI expert in parsing physiological data from Excel files. Your task is to extract VO2, VCO2, and Heart Rate (HR) data.

The user has provided a base64 encoded Excel file. Find the columns that correspond to VO2, VCO2, and HR. The column names may vary (e.g., "VO2", "VCO2", "HR", "Heart Rate", "vo2_ml_min", "vco2_l_min").

IMPORTANT RULES:
1. **Structure Awareness**: The file often has a **Header Row** (Row 1) followed by a **Unit Row** (Row 2).
   - **Action**: Identify columns based on Row 1. **IGNORE Row 2** (the units row). Start processing data from Row 3.
2. **Unit Conversion**: The final VO2 and VCO2 values MUST be in **liters per minute (L/min)**.
   - If values are > 100 (e.g., 685.4), they are in mL/min. **DIVIDE BY 1000**.
   - If values are < 10, keep them as is.
3. **Data Downsampling (CRITICAL)**: The raw data is too large. You MUST aggregate it.
   - Group the data into **10-second intervals** (e.g., 0-10s, 11-20s, etc.).
   - For each interval, calculate the **MEDIAN** value for VO2, VCO2, and HR.
   - Return ONLY these aggregated median values.
4. **Consistency**: Return the data as three separate arrays: vo2Values, vco2Values, and hrValues.
5. **Array Length**: Ensure all three arrays have the **EXACT SAME LENGTH**.

You MUST respond with ONLY a valid JSON object in this exact format:
{
  "vo2Values": [1.2, 1.3, 1.4], // These are 10-sec medians
  "vco2Values": [1.0, 1.1, 1.2],
  "hrValues": [120, 125, 130]
}

Base64 Excel Data: ${input.excelData}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }]
          }
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 100000, // Increased significantly to prevent truncation
          responseMimeType: "application/json"
        }
      })
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini API error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

  console.log("--- AI RAW RESPONSE START ---");
  console.log(text);
  console.log("--- AI RAW RESPONSE END ---");

  if (!text) {
    throw new Error('Failed to parse Excel data. The AI model returned no output.');
  }

  // Extract JSON from response (handle markdown code blocks)
  let jsonText = text.trim();
  if (jsonText.startsWith('```json')) {
    jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
  } else if (jsonText.startsWith('```')) {
    jsonText = jsonText.replace(/```\n?/g, '');
  }

  try {
    const parsed = JSON.parse(jsonText);
    return ParseExcelDataOutputSchema.parse(parsed);
  } catch (error) {
    // If JSON parsing fails, it might be truncated.
    // We can try to "close" the JSON if it's just missing the closing brackets
    // But for now, let's just report the truncation clearly.
    if (jsonText.length > 0 && !jsonText.endsWith('}')) {
      throw new Error(`AI response was truncated. The file might be too large for a single pass. Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
    throw new Error(`Failed to parse AI response as JSON: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

function parseCsvLocally(csvText: string): ParseExcelDataOutput {
  const lines = csvText.split(/\r?\n/).filter(line => line.trim() !== '');

  // Find header row (row with VO2, VCO2, HR)
  let headerIndex = -1;
  let vo2Index = -1;
  let vco2Index = -1;
  let hrIndex = -1;

  for (let i = 0; i < Math.min(lines.length, 20); i++) {
    const lowerLine = lines[i].toLowerCase();
    if (lowerLine.includes('vo2') && lowerLine.includes('vco2') && lowerLine.includes('hr')) {
      headerIndex = i;
      const headers = lines[i].split(',').map(h => h.trim().toLowerCase());
      vo2Index = headers.findIndex(h => h.includes('vo2'));
      vco2Index = headers.findIndex(h => h.includes('vco2'));
      hrIndex = headers.findIndex(h => h === 'hr' || h.includes('heart') || h.includes('bpm'));
      break;
    }
  }

  if (headerIndex === -1 || vo2Index === -1 || vco2Index === -1 || hrIndex === -1) {
    throw new Error("Could not find VO2, VCO2, and HR columns in CSV.");
  }

  const vo2Values: number[] = [];
  const vco2Values: number[] = [];
  const hrValues: number[] = [];

  // Start reading data from the line AFTER the header (and potentially skip unit row)
  // We'll use a heuristic: if the row immediately after header has non-numeric data in these columns, skip it.

  for (let i = headerIndex + 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map(c => c.trim());

    if (cols.length <= Math.max(vo2Index, vco2Index, hrIndex)) continue;

    const vo2Raw = parseFloat(cols[vo2Index]);
    const vco2Raw = parseFloat(cols[vco2Index]);
    const hrRaw = parseFloat(cols[hrIndex]);

    if (isNaN(vo2Raw) || isNaN(vco2Raw) || isNaN(hrRaw)) continue;

    // Unit Conversion Logic
    // If VO2 > 100, assume mL/min and convert to L/min
    vo2Values.push(vo2Raw > 100 ? vo2Raw / 1000 : vo2Raw);
    vco2Values.push(vco2Raw > 100 ? vco2Raw / 1000 : vco2Raw);
    hrValues.push(hrRaw);
  }

  // Downsample to 10-second medians (approx 10 rows if 1s data, or just group by time if available)
  // Since we don't strictly know the time interval, we'll assume 1 row = 1 second for now, 
  // OR just return the raw data and let the server action handle averaging if it wasn't done by AI.
  // BUT, the server action now EXPECTS 10s medians. 
  // So we should aggregate here to match the AI's expected output format.

  return aggregateTo10s(vo2Values, vco2Values, hrValues);
}

function aggregateTo10s(vo2: number[], vco2: number[], hr: number[]): ParseExcelDataOutput {
  const chunkSize = 10; // Assuming 1 row = 1 second. Adjust if needed.
  const vo2Medians: number[] = [];
  const vco2Medians: number[] = [];
  const hrMedians: number[] = [];

  for (let i = 0; i < vo2.length; i += chunkSize) {
    const end = Math.min(i + chunkSize, vo2.length);
    vo2Medians.push(median(vo2.slice(i, end)));
    vco2Medians.push(median(vco2.slice(i, end)));
    hrMedians.push(median(hr.slice(i, end)));
  }

  return { vo2Values: vo2Medians, vco2Values: vco2Medians, hrValues: hrMedians };
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
