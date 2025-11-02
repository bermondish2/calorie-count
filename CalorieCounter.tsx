\
import React, { useCallback, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { X, Upload, Image as ImageIcon, ScanText, Calculator, Download } from "lucide-react";

// --- Minimal in-browser food database (calories per 100g) ---
const FOOD_DB: Record<string, number> = {
  "apple": 52,
  "banana": 96,
  "bread (white)": 265,
  "bread (wholemeal)": 247,
  "butter": 717,
  "chicken breast (cooked)": 165,
  "chips/fries": 312,
  "egg (boiled)": 155,
  "grilled salmon": 208,
  "oats": 389,
  "peanut butter": 588,
  "pasta (cooked)": 131,
  "pizza (cheese)": 266,
  "rice (cooked)": 130,
  "steak (sirloin, cooked)": 271,
  "tofu": 76,
  "tomato": 18,
  "yoghurt (plain)": 59,
  "avocado": 160,
  "broccoli": 35,
};

// --- Types ---
interface OCRResult {
  text: string;
  calories?: number; // kcal per serving
  serving?: string;  // e.g., "per 100g", "per portion (50g)"
  macros?: { fat?: number; carbs?: number; protein?: number; } // grams per serving
}

function parseLabelOCR(text: string): OCRResult {
  const normalized = text.replace(/\\n+/g, "\\n").replace(/\\s{2,}/g, " ").toLowerCase();
  const result: OCRResult = { text };

  // Calories / Energy parsing
  // Try to find kcal first
  const kcalMatch = normalized.match(/(calories|energy)\\s*[:\\-]?\\s*(\\d{2,4})\\s*k?\\s*k?cal/);
  if (kcalMatch) {
    result.calories = Number(kcalMatch[2]);
  } else {
    // Sometimes only kJ is printed; convert to kcal
    const kjMatch = normalized.match(/(energy)\\s*[:\\-]?\\s*(\\d{3,5})\\s*k?j/);
    if (kjMatch) {
      const kj = Number(kjMatch[2]);
      result.calories = Math.round(kj / 4.184);
    }
  }

  // Serving context
  const per100 = /(per\\s*100\\s*g|per\\s*100g)/.test(normalized);
  const perServing = normalized.match(/per\\s*(serving|portion|\\d+\\s*g)/);
  result.serving = perServing?.[0] || (per100 ? "per 100g" : undefined);

  // Macros (grams)
  const fatMatch = normalized.match(/fat\\s*[:\\-]?\\s*(\\d{1,3}(?:\\.\\d)?)\\s*g/);
  const carbsMatch = normalized.match(/carb(?:ohydrate|s)?\\s*[:\\-]?\\s*(\\d{1,3}(?:\\.\\d)?)\\s*g/);
  const proteinMatch = normalized.match(/protein\\s*[:\\-]?\\s*(\\d{1,3}(?:\\.\\d)?)\\s*g/);
  result.macros = {
    fat: fatMatch ? Number(fatMatch[1]) : undefined,
    carbs: carbsMatch ? Number(carbsMatch[1]) : undefined,
    protein: proteinMatch ? Number(proteinMatch[1]) : undefined,
  };

  return result;
}

function gramsFromServing(serving?: string): number | undefined {
  if (!serving) return undefined;
  const m = serving.toLowerCase().match(/(\\d{1,4})\\s*g/);
  if (m) return Number(m[1]);
  if (/per\\s*100\\s*g/.test(serving.toLowerCase())) return 100;
  return undefined;
}

function formatNumber(n?: number, digits = 0) {
  if (n === undefined || Number.isNaN(n)) return "—";
  return n.toLocaleString(undefined, { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

export default function App() {
  const [mode, setMode] = useState<"label" | "meal">("label");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [rawText, setRawText] = useState<string>("");
  const [ocr, setOcr] = useState<OCRResult | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [foodQuery, setFoodQuery] = useState("");
  const [weight, setWeight] = useState<number>(300);
  const [estimateKcal, setEstimateKcal] = useState<number | null>(null);
  const [notes, setNotes] = useState<string>("");

  const foodOptions = useMemo(() => Object.keys(FOOD_DB), []);

  const onPickFile = useCallback(() => fileRef.current?.click(), []);

  const onFile = useCallback((file?: File) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setImageUrl(url);
    setRawText("");
    setOcr(null);
    setEstimateKcal(null);
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onFile(e.dataTransfer.files[0]);
    }
  }, [onFile]);

  const doOCR = useCallback(async () => {
    if (!imageUrl) return;
    setIsScanning(true);
    setScanProgress(3);
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker({ logger: (m: any) => {
        if (m.status === 'recognizing text' && m.progress) {
          setScanProgress(Math.round(m.progress * 100));
        }
      }});
      await worker.loadLanguage('eng');
      await worker.initialize('eng');
      const { data } = await worker.recognize(imageUrl);
      await worker.terminate();
      setRawText(data.text || "");
      const parsed = parseLabelOCR(data.text || "");
      setOcr(parsed);
    } catch (err: any) {
      setRawText(`OCR failed: ${err?.message || err}`);
    } finally {
      setIsScanning(false);
      setScanProgress(100);
      setTimeout(() => setScanProgress(0), 800);
    }
  }, [imageUrl]);

  const onMealEstimate = useCallback(() => {
    if (!foodQuery) {
      setEstimateKcal(null);
      return;
    }
    const base = FOOD_DB[foodQuery.toLowerCase()];
    if (base) {
      const kcal = Math.round((base / 100) * (weight || 0));
      setEstimateKcal(kcal);
    } else {
      setEstimateKcal(null);
    }
  }, [foodQuery, weight]);

  const downloadJSON = useCallback(() => {
    const payload = {
      mode,
      timestamp: new Date().toISOString(),
      image: !!imageUrl,
      label: ocr,
      meal: estimateKcal ? { food: foodQuery, weight_g: weight, calories: estimateKcal, notes } : undefined,
      rawText,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `calorie-counter-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [mode, imageUrl, ocr, estimateKcal, foodQuery, weight, notes, rawText]);

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white via-slate-50 to-slate-100 p-4 md:p-8">
      <style>{`
  :root{
    --apple-blue:#007AFF;
    --apple-green:#34C759;
    --apple-red:#FF3B30;
    --apple-orange:#FF9500;
    --apple-yellow:#FFCC00;
    --apple-purple:#AF52DE;
    --apple-indigo:#5856D6;
    --apple-teal:#5AC8FA;
    --apple-gray:#8E8E93;

    --apple-blue-dark:#0A84FF;
    --apple-green-dark:#30D158;
    --apple-red-dark:#FF453A;
    --apple-orange-dark:#FF9F0A;
    --apple-yellow-dark:#FFD60A;
    --apple-purple-dark:#BF5AF2;
    --apple-indigo-dark:#5E5CE6;
    --apple-teal-dark:#64D2FF;
  }
  @media (prefers-color-scheme: dark){
    :root{
      --apple-blue:#0A84FF;
      --apple-green:#30D158;
      --apple-red:#FF453A;
      --apple-orange:#FF9F0A;
      --apple-yellow:#FFD60A;
      --apple-purple:#BF5AF2;
      --apple-indigo:#5E5CE6;
      --apple-teal:#64D2FF;
      --apple-gray:#8E8E93;
    }
  }
`}</style>
<div className="mx-auto max-w-5xl">
        <header className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Calorie Counter</h1>
          <div className="flex items-center gap-2">
            <Tabs value={mode} onValueChange={(v) => setMode(v as any)}>
              <TabsList className="rounded-full bg-white/60 backdrop-blur supports-[backdrop-filter]:bg-white/40">
                <TabsTrigger value="label" className="rounded-full data-[state=active]:bg-[var(--apple-blue)] data-[state=active]:text-white">Label</TabsTrigger>
                <TabsTrigger value="meal" className="rounded-full data-[state=active]:bg-[var(--apple-blue)] data-[state=active]:text-white">Meal</TabsTrigger>
              </TabsList>
            </Tabs>
            <Button className="rounded-full" variant="secondary" onClick={downloadJSON}><Download className="h-4 w-4 mr-2"/>Export</Button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Image uploader */}
          <Card className="border-dashed border-white/60 bg-white/70 backdrop-blur-md supports-[backdrop-filter]:bg-white/60 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Upload className="h-5 w-5"/> Upload / Drop an Image</CardTitle>
            </CardHeader>
            <CardContent>
              <div
                onDrop={onDrop}
                onDragOver={(e) => e.preventDefault()}
                className="relative flex flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-white/60 bg-white/40 backdrop-blur p-8 text-center hover:bg-white/50"
              >
                {imageUrl ? (
                  <div className="relative w-full">
                    <img src={imageUrl} alt="uploaded" className="w-full rounded-3xl shadow-xl" />
                    <Button variant="ghost" size="icon" className="absolute right-2 top-2 bg-white/70 rounded-full" onClick={() => setImageUrl(null)}>
                      <X className="h-5 w-5"/>
                    </Button>
                  </div>
                ) : (
                  <>
                    <ImageIcon className="h-12 w-12 text-slate-400"/>
                    <p className="text-slate-600">Drag & drop a meal or nutrition label image here</p>
                    <Button className="rounded-full" onClick={onPickFile}>Choose file</Button>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      ref={fileRef}
                      onChange={(e) => onFile(e.target.files?.[0] || undefined)}
                    />
                  </>
                )}
              </div>

              {mode === "label" && (
                <div className="mt-4 space-y-3">
                  <Button className="rounded-full bg-[var(--apple-blue)] hover:bg-[var(--apple-blue-dark)] text-white" disabled={!imageUrl || isScanning} onClick={doOCR}>
                    <ScanText className="h-4 w-4 mr-2"/>
                    {isScanning ? "Scanning…" : "Scan Nutrition Label"}
                  </Button>
                  {scanProgress > 0 && (
                    <div className="space-y-2">
                      <Progress value={scanProgress} />
                      <div className="text-xs text-slate-500">OCR progress: {scanProgress}%</div>
                    </div>
                  )}
                  {rawText && (
                    <div className="rounded-2xl bg-white/60 backdrop-blur p-3 text-sm font-mono whitespace-pre-wrap max-h-48 overflow-auto border border-white/60">
                      {rawText}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Right: Results / Estimator */}
          <div className="space-y-6">
            {mode === "label" && (
              <Card className="border border-white/60 bg-white/70 backdrop-blur-md supports-[backdrop-filter]:bg-white/60 shadow-lg"> 
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Calculator className="h-5 w-5"/> Parsed Nutrition (per serving)</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {!ocr && (
                    <p className="text-slate-600">Upload a clear nutrition label and press <span className="font-medium">Scan Nutrition Label</span>. I'll extract calories and macros automatically.</p>
                  )}
                  {ocr && (
                    <div className="grid grid-cols-2 gap-4">
                      <div className="rounded-2xl bg-white p-4 shadow-sm border">
                        <div className="text-slate-500 text-sm">Calories</div>
                        <div className="text-3xl font-bold">{formatNumber(ocr.calories)}</div>
                      </div>
                      <div className="rounded-2xl bg-white p-4 shadow-sm border">
                        <div className="text-slate-500 text-sm">Serving</div>
                        <div className="text-xl font-medium">{ocr.serving || "—"}</div>
                      </div>
                      <div className="rounded-2xl bg-white p-4 shadow-sm border">
                        <div className="text-slate-500 text-sm">Fat (g)</div>
                        <div className="text-2xl font-semibold">{formatNumber(ocr.macros?.fat, 1)}</div>
                      </div>
                      <div className="rounded-2xl bg-white p-4 shadow-sm border">
                        <div className="text-slate-500 text-sm">Carbs (g)</div>
                        <div className="text-2xl font-semibold">{formatNumber(ocr.macros?.carbs, 1)}</div>
                      </div>
                      <div className="rounded-2xl bg-white p-4 shadow-sm border">
                        <div className="text-slate-500 text-sm">Protein (g)</div>
                        <div className="text-2xl font-semibold">{formatNumber(ocr.macros?.protein, 1)}</div>
                      </div>
                    </div>
                  )}

                  {ocr && (
                    <div className="mt-3 text-sm text-slate-600">
                      {(() => {
                        const grams = gramsFromServing(ocr.serving);
                        if (grams && ocr.calories) {
                          const kcalPer100 = Math.round(ocr.calories * (100 / grams));
                          return <div className="rounded-xl bg-slate-50 p-3">≈ {kcalPer100} kcal per 100g (derived)</div>;
                        }
                        return null;
                      })()}
                    </div>
                  )}

                  <Alert className="mt-2">
                    <AlertTitle>Tips for best OCR results</AlertTitle>
                    <AlertDescription>
                      Use a well-lit, straight-on photo. Crop to the nutrition table if possible. If only kJ is detected, I convert to kcal automatically.
                    </AlertDescription>
                  </Alert>
                </CardContent>
              </Card>
            )}

            {mode === "meal" && (
              <Card className="border border-white/60 bg-white/70 backdrop-blur-md supports-[backdrop-filter]:bg-white/60 shadow-lg"> 
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Calculator className="h-5 w-5"/> Meal Estimator</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="food">Food</Label>
                      <Input
                        id="food"
                        placeholder="e.g., chicken breast"
                        list="food-list"
                        value={foodQuery}
                        onChange={(e) => setFoodQuery(e.target.value)}
                      />
                      <datalist id="food-list">
                        {foodOptions.map((k) => (
                          <option key={k} value={k} />
                        ))}
                      </datalist>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="weight">Weight (g)</Label>
                      <Input id="weight" type="number" min={1} step={1} value={weight} onChange={(e) => setWeight(Number(e.target.value))}/>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="notes">Notes (optional)</Label>
                    <Textarea id="notes" placeholder="Add sides, sauces, or adjustments" value={notes} onChange={(e) => setNotes(e.target.value)} />
                  </div>
                  <div className="flex gap-2">
                    <Button className="rounded-full bg-[var(--apple-blue)] hover:bg-[var(--apple-blue-dark)] text-white" onClick={onMealEstimate}>Estimate calories</Button>
                    <Button className="rounded-full" variant="secondary" onClick={() => { setFoodQuery(""); setWeight(300); setEstimateKcal(null); setNotes(""); }}>Reset</Button>
                  </div>

                  <div className="mt-3">
                    {estimateKcal !== null ? (
                      <div className="rounded-2xl border bg-white p-4 shadow-sm">
                        <div className="text-slate-500 text-sm">Estimated calories</div>
                        <div className="text-3xl font-bold">{formatNumber(estimateKcal)} kcal</div>
                        {FOOD_DB[foodQuery.toLowerCase()] && (
                          <div className="text-sm text-slate-600 mt-1">Based on {FOOD_DB[foodQuery.toLowerCase()]} kcal per 100g</div>
                        )}
                        {!FOOD_DB[foodQuery.toLowerCase()] && (
                          <div className="text-sm text-amber-700 mt-1">Food not in local DB. Add calories manually in notes, or use a label photo for higher accuracy.</div>
                        )}
                      </div>
                    ) : (
                      <p className="text-slate-600">Type a food and weight, then click <span className="font-medium">Estimate calories</span>.</p>
                    )}
                  </div>

                  <Alert>
                    <AlertTitle>Improve accuracy</AlertTitle>
                    <AlertDescription>
                      Portion size drives most of the error. If you have a label, switch to the <span className="font-medium">Scan Nutrition Label</span> mode and use OCR.
                    </AlertDescription>
                  </Alert>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        <footer className="mt-8 text-xs text-slate-500">
          Built for on-device use. No data leaves your browser. OCR by Tesseract.js. This is an estimator and may be inaccurate.
        </footer>
      </div>
    </div>
  );
}
