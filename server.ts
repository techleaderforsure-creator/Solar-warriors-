import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/solar-advice', async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured. Add your API key in Settings > Secrets to generate AI engineering briefs.',
      });
      return;
    }

    const { household, solarPotential, financials, backup, options, selectedOptionId } =
      req.body ?? {};

    if (!household || !solarPotential || !financials || !backup) {
      res.status(400).json({
        error: 'Missing required household evaluation metrics in request payload.',
      });
      return;
    }

    const promptPayload = JSON.stringify(
      {
        location: household.locationName,
        currency: household.currency,
        monthlyConsumptionKwh: household.monthlyKwh,
        monthlyBill: household.monthlyBill,
        roofAreaSqFt: household.roofAreaSqFt,
        shadingLevel: household.shadingLevel,
        roofOrientation: household.roofOrientation,
        outageHoursPerDay: backup.outageHoursPerDay,
        selectedAppliances: backup.selectedAppliancesSummary,
        calculatedSolar: {
          recommendedKw: solarPotential.recommendedKw,
          roofMaxKw: solarPotential.roofMaxKw,
          isRoofConstrained: solarPotential.isRoofConstrained,
          annualGenerationKwh: solarPotential.annualGenerationKwh,
          offsetPercent: solarPotential.offsetPercent,
        },
        calculatedFinancials: {
          netInstallCost: financials.netInstallCost,
          annualBillSavings: financials.annualBillSavings,
          paybackYears: financials.paybackYears,
          net25YearSavings: financials.net25YearSavings,
        },
        calculatedBackup: {
          runningLoadW: backup.runningLoadW,
          peakSurgeW: backup.peakSurgeW,
          recommendedBatteryKwh: backup.recommendedBatteryKwh,
          recommendedInverterKw: backup.recommendedInverterKw,
        },
        options,
        selectedOptionId,
      },
      null,
      2
    );

    const promptContent = [
      'Evaluate this household rooftop solar and power-cut backup profile and produce a concise, engineering-grounded advisory brief.',
      'Ground every numeric reference strictly in the supplied evaluation data. Do not invent unverified subsidies or unrealistic savings.',
      '',
      promptPayload,
    ].join('\n');

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        executiveSummary: {
          type: Type.STRING,
          description:
            '2-3 sentence engineering summary of the household solar and backup fit.',
        },
        recommendedPath: {
          type: Type.STRING,
          description:
            'Clear recommendation on which system tier best fits their bill, roof, and outage profile and why.',
        },
        keyRisksAndConstraints: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            '3 concise technical caveats or limitations (e.g., roof constraint, motor surge load, net-metering assumption, shading impact).',
        },
        optimizationActions: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            '3 actionable next steps for installer quotes, tariff/load shifting, or phased battery expansion.',
        },
      },
      required: [
        'executiveSummary',
        'recommendedPath',
        'keyRisksAndConstraints',
        'optimizationActions',
      ],
    };

    const callModel = async (model: string, withThinking: boolean) => {
      return ai.models.generateContent({
        model,
        contents: promptContent,
        config: {
          systemInstruction:
            'You are a senior residential solar PV and battery microgrid engineer. Provide practical, candid, transparent guidance tailored to the household metrics, highlighting real-world trade-offs, inverter/battery sizing considerations, shading or roof-space constraints, and phased upgrade paths.',
          ...(withThinking ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
          responseMimeType: 'application/json',
          responseSchema,
        },
      });
    };

    let response;
    try {
      response = await callModel('gemini-4-hydrogen', true);
    } catch {
      response = await callModel('gemini-3.5-flash-lite', false);
    }

    const rawText = response.text?.trim();
    if (!rawText) {
      res.status(502).json({
        error: 'The AI advisor returned an empty response. Please try again.',
      });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json({ advice: parsed });
  } catch (error) {
    const rawMsg = error instanceof Error ? error.message : 'Unexpected server error.';
    const friendlyMsg =
      rawMsg.includes('503') || rawMsg.includes('UNAVAILABLE')
        ? 'The AI advisory service is experiencing temporary high demand. Please retry in a few seconds.'
        : rawMsg;
    res.status(503).json({ error: friendlyMsg });
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Solar Sync server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
