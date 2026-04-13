import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { extractiveSummarize } from "@/lib/extractive-summarizer";
import { extractTextFromPDF } from "@/lib/pdf-parser";
import { puterAbstractiveSummarize } from "@/lib/puter-ai";
import {
  FileText, Upload, Sparkles, Search, Trash2, Loader2,
  Brain, Cpu, BookOpen, History, ChevronDown, AlertTriangle, Zap
} from "lucide-react";

interface HistoryEntry {
  id: string;
  inputPreview: string;
  extractive: string;
  abstractive: string;
  timestamp: Date;
}

const Index = () => {
  const [inputText, setInputText] = useState("");
  const [extractiveResult, setExtractiveResult] = useState("");
  const [abstractiveResult, setAbstractiveResult] = useState("");
  const [summaryRatio, setSummaryRatio] = useState([0.3]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingAbstractive, setLoadingAbstractive] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showWarning, setShowWarning] = useState(false);
  const [aiError, setAiError] = useState("");
  const [pdfFileName, setPdfFileName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf") return;

    setPdfFileName(file.name);
    try {
      const text = await extractTextFromPDF(file);
      setInputText(text);
    } catch (err) {
      console.error("PDF parsing error:", err);
    }
  };

  const handleGenerate = async () => {
    if (!inputText.trim()) {
      setShowWarning(true);
      setTimeout(() => setShowWarning(false), 3000);
      return;
    }

    setIsLoading(true);
    setExtractiveResult("");
    setAbstractiveResult("");
    setAiError("");

    // Extractive (instant, JS-based)
    await new Promise((r) => setTimeout(r, 600)); // slight delay for UX
    const extractive = extractiveSummarize(inputText, summaryRatio[0]);
    setExtractiveResult(extractive);

    // Abstractive — real AI via Puter.js
    setLoadingAbstractive(true);
    let abstractive = "";
    try {
      abstractive = await puterAbstractiveSummarize(inputText, summaryRatio[0]);
      setAbstractiveResult(abstractive);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      setAiError(errorMsg || "AI summarization failed — check the browser console (F12) for details.");
      console.error("Puter AI error (raw):", err);
    } finally {
      setLoadingAbstractive(false);
      setIsLoading(false);
    }

    // Save to history
    setHistory((prev) => [
      {
        id: crypto.randomUUID(),
        inputPreview: inputText.slice(0, 120) + (inputText.length > 120 ? "..." : ""),
        extractive,
        abstractive,
        timestamp: new Date(),
      },
      ...prev,
    ]);
  };

  const handleClear = () => {
    setInputText("");
    setExtractiveResult("");
    setAbstractiveResult("");
    setPdfFileName("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const ratioLabel = summaryRatio[0] <= 0.2 ? "Short" : summaryRatio[0] <= 0.4 ? "Medium" : "Long";

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <header className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
        <div className="relative max-w-5xl mx-auto px-4 py-12 md:py-20 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/10 mb-6">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">AI-Powered Text Summarization</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
              Summarize Smarter,
              <span className="text-primary"> Not Harder</span>
            </h1>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Dual-engine summarization using search-based extraction and transformer AI models.
              Paste text or upload a PDF to get started.
            </p>
          </motion.div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        {/* Input Section */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <FileText className="w-5 h-5 text-primary" />
                Input Text
              </CardTitle>
              <CardDescription>Paste your text below or upload a PDF document</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder="Paste your long text here to summarize..."
                className="min-h-[200px] bg-secondary/50 border-border resize-y font-sans text-sm leading-relaxed"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
              />
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                <input
                  type="file"
                  accept=".pdf"
                  ref={fileInputRef}
                  onChange={handlePdfUpload}
                  className="hidden"
                />
                <Button
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="gap-2"
                >
                  <Upload className="w-4 h-4" />
                  Upload PDF
                </Button>
                {pdfFileName && (
                  <Badge variant="secondary" className="gap-1">
                    <FileText className="w-3 h-3" />
                    {pdfFileName}
                  </Badge>
                )}
              </div>

              {/* Slider */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">Summary Length</label>
                  <Badge variant="outline">{ratioLabel} ({Math.round(summaryRatio[0] * 100)}%)</Badge>
                </div>
                <Slider
                  value={summaryRatio}
                  onValueChange={setSummaryRatio}
                  min={0.1}
                  max={0.6}
                  step={0.05}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Short</span>
                  <span>Long</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <Button onClick={handleGenerate} disabled={isLoading} className="gap-2">
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                  Generate Summary
                </Button>
                <Button variant="outline" onClick={handleClear} className="gap-2">
                  <Trash2 className="w-4 h-4" />
                  Clear Input
                </Button>
              </div>

              <AnimatePresence>
                {showWarning && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-center gap-2 text-destructive text-sm bg-destructive/10 rounded-lg px-4 py-2"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    Please enter some text or upload a PDF first.
                  </motion.div>
                )}
              </AnimatePresence>
            </CardContent>
          </Card>
        </motion.div>

        {/* Results */}
        <AnimatePresence>
          {(extractiveResult || loadingAbstractive) && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="grid md:grid-cols-2 gap-6"
            >
              {/* Extractive */}
              <Card className="border-border bg-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Search className="w-5 h-5 text-primary" />
                    Extractive Summary
                  </CardTitle>
                  <CardDescription>Search-based sentence scoring</CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="max-h-[300px]">
                    <p className="text-sm leading-relaxed text-card-foreground/90 whitespace-pre-wrap">
                      {extractiveResult}
                    </p>
                  </ScrollArea>
                </CardContent>
              </Card>

              {/* Abstractive */}
              <Card className="border-border bg-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Sparkles className="w-5 h-5 text-primary" />
                    AI Generated Summary
                  </CardTitle>
                  <CardDescription>Powered by Puter.js AI</CardDescription>
                </CardHeader>
                <CardContent>
                  {loadingAbstractive ? (
                    <div className="flex items-center justify-center py-8 gap-3 text-muted-foreground">
                      <Loader2 className="w-5 h-5 animate-spin text-primary" />
                      <span className="text-sm">Generating AI summary via Puter.js...</span>
                    </div>
                  ) : aiError ? (
                    <div className="flex items-center gap-2 text-destructive text-sm bg-destructive/10 rounded-lg px-4 py-3">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                      <span>{aiError}</span>
                    </div>
                  ) : (
                    <ScrollArea className="max-h-[300px]">
                      <p className="text-sm leading-relaxed text-card-foreground/90 whitespace-pre-wrap">
                        {abstractiveResult}
                      </p>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* History */}
        {history.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Card className="border-border bg-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <History className="w-5 h-5 text-primary" />
                  Session History
                </CardTitle>
                <CardDescription>{history.length} summaries generated this session</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {history.map((entry) => (
                  <HistoryItem key={entry.id} entry={entry} />
                ))}
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Info Section */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <BookOpen className="w-5 h-5 text-primary" />
                How It Works
              </CardTitle>
            </CardHeader>
            <CardContent className="grid md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center">
                    <Brain className="w-4 h-4 text-primary" />
                  </div>
                  <h3 className="font-semibold text-sm">Problem Statement</h3>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Information overload makes it hard to consume long documents.
                  Automatic summarization condenses text while preserving key meaning.
                </p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center">
                    <Search className="w-4 h-4 text-primary" />
                  </div>
                  <h3 className="font-semibold text-sm">Extractive (NLP + Search)</h3>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Uses word frequency analysis to score sentences. A greedy search algorithm
                  selects the most important sentences, preserving the original wording.
                </p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center">
                    <Cpu className="w-4 h-4 text-primary" />
                  </div>
                  <h3 className="font-semibold text-sm">Abstractive (Transformer AI)</h3>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Powered by Puter.js AI — uses cloud LLMs to generate new human-like text
                  that captures the meaning without copying sentences verbatim. No API keys needed.
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <footer className="text-center py-6 text-xs text-muted-foreground">
          Built with AI · Extractive & Puter.js Abstractive Summarization Engine
        </footer>
      </main>
    </div>
  );
};

function HistoryItem({ entry }: { entry: HistoryEntry }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="rounded-lg border border-border bg-secondary/30 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-secondary/50 transition-colors"
      >
        <div className="flex-1 min-w-0">
          <p className="text-sm truncate text-card-foreground">{entry.inputPreview}</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {entry.timestamp.toLocaleTimeString()}
          </p>
        </div>
        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-3">
              <Separator />
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">Extractive Summary</p>
                <p className="text-sm text-card-foreground/80">{entry.extractive}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">AI Generated Summary</p>
                <p className="text-sm text-card-foreground/80">{entry.abstractive}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// The abstractive summarization is now handled by Puter.js AI
// via the puterAbstractiveSummarize() function in src/lib/puter-ai.ts

export default Index;
