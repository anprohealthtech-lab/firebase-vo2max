'use server';

/**
 * @fileOverview A simple flow to test the connection to the AI model using direct HTTP API.
 */

import { z } from 'zod';

const TestModelInputSchema = z.object({
  message: z.string(),
});
export type TestModelInput = z.infer<typeof TestModelInputSchema>;

const TestModelOutputSchema = z.object({
  response: z.string(),
});
export type TestModelOutput = z.infer<typeof TestModelOutputSchema>;

export async function testModel(input: TestModelInput): Promise<TestModelOutput> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not set in environment variables');
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `You are a test assistant. The user sent this message: "${input.message}". Respond with "I am here and working."`
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 100,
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
  
  if (!text) {
    throw new Error('The AI model returned no output for the test.');
  }

  return { response: text };
}
