"use client";

import { useState, useTransition, useRef, useEffect } from 'react';
import { UploadCloud, File as FileIcon, BarChart, Loader2, PlayCircle, PauseCircle, RotateCcw, TableIcon, LayoutDashboard, BrainCircuit, TestTubeDiagonal, Code2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { parseVO2Data, calculateAnalysis, type AnalysisResult, type ParsedData, runAITest } from '@/app/actions';
import { UtilizationChart } from '@/components/utilization-chart';
import { StatsCards } from '@/components/stats-cards';
import { HrUtilizationChart } from '@/components/hr-utilization-chart';
import { SequentialHrChart } from '@/components/sequential-hr-chart';
import { DataTable } from '@/components/data-table';
import { TechStackInfo } from '@/components/tech-stack-info';
import { cn } from '@/lib/utils';
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { Download } from 'lucide-react';

type AnalysisStep = 'idle' | 'parsing' | 'parsed' | 'analyzing' | 'analyzed';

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

export function VO2AnalyzerApp() {
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedData[] | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [analysisStep, setAnalysisStep] = useState<AnalysisStep>('idle');
  const [isDragActive, setIsDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [isTestingAI, setIsTestingAI] = useState(false);

  const [simState, setSimState] = useState<'idle' | 'playing' | 'paused' | 'finished'>('idle');
  const [simData, setSimData] = useState<AnalysisResult | null>(null);
  const simIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [simProgress, setSimProgress] = useState(0);

  useEffect(() => {
    return () => {
      if (simIntervalRef.current) {
        clearInterval(simIntervalRef.current);
      }
    };
  }, []);

  const resetState = () => {
    setFile(null);
    setParsedData(null);
    setAnalysisResult(null);
    setAnalysisStep('idle');
    resetSimulation();
  }

  const handleFileSelect = (selectedFile: File | undefined) => {
    if (selectedFile) {
      if (selectedFile.type.includes('spreadsheet') || selectedFile.name.endsWith('.xlsx') || selectedFile.name.endsWith('.xls') || selectedFile.name.endsWith('.csv')) {
        resetState();
        setFile(selectedFile);
      } else {
        toast({
          variant: "destructive",
          title: "Invalid File Type",
          description: "Please upload a valid spreadsheet file (.xlsx, .xls, .csv).",
        });
      }
    }
  }

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFileSelect(e.target.files[0]);
    }
  };

  const onUploadAreaClick = () => {
    inputRef.current?.click();
  };

  const handleParse = () => {
    if (!file) return;
    setAnalysisStep('parsing');
    startTransition(async () => {
      try {
        const base64String = await fileToBase64(file);
        const result = await parseVO2Data(base64String);

        if (result.error) {
          toast({ variant: "destructive", title: "Parsing Failed", description: result.error, duration: 15000 });
          setAnalysisStep('idle');
        } else if (result.data) {
          setParsedData(result.data);
          setAnalysisStep('parsed');
          toast({ title: "Parsing Complete", description: "Raw data has been extracted. You can now generate the analysis." });
        }
      } catch (e) {
        toast({ variant: "destructive", title: "An Unexpected Error Occurred", description: e instanceof Error ? e.message : String(e), duration: 15000 });
        setAnalysisStep('idle');
      }
    });
  };

  const [isGenerating, startTransition] = useTransition();

  const handleAnalyze = () => {
    if (!parsedData) return;
    setAnalysisStep('analyzing');
    startTransition(async () => {
      try {
        const result = await calculateAnalysis(parsedData);
        if (result.error) {
          toast({ variant: "destructive", title: "Analysis Failed", description: result.error });
          setAnalysisStep('parsed');
        } else if (result.data) {
          setAnalysisResult(result.data);
          setAnalysisStep('analyzed');
          toast({ title: "Analysis Complete", description: "Your VO2 data has been successfully analyzed." });
        }
      } catch (e) {
        toast({ variant: "destructive", title: "An Unexpected Error Occurred", description: e instanceof Error ? e.message : String(e) });
        setAnalysisStep('parsed');
      }
    });
  };

  const handleAITest = async () => {
    setIsTestingAI(true);
    const result = await runAITest();
    if (result.error) {
      toast({
        variant: "destructive",
        title: "AI Test Failed",
        description: result.error,
        duration: 15000
      });
    } else {
      toast({
        title: "AI Test Successful!",
        description: `Model responded: "${result.data}"`,
      });
    }
    setIsTestingAI(false);
  };


  const startSimulation = () => {
    if (!analysisResult) return;
    setSimState('playing');
    let currentIndex = 0;
    const dataLength = analysisResult.chartData.length;

    simIntervalRef.current = setInterval(() => {
      currentIndex++;
      const currentProgress = (currentIndex / dataLength) * 100;
      setSimProgress(currentProgress);

      setSimData({
        ...analysisResult,
        chartData: analysisResult.chartData.slice(0, currentIndex),
        sequentialHrData: analysisResult.sequentialHrData.slice(0, currentIndex)
      });

      if (currentIndex >= dataLength) {
        if (simIntervalRef.current) clearInterval(simIntervalRef.current);
        setSimState('finished');
      }
    }, 100);
  };

  const pauseSimulation = () => {
    if (simIntervalRef.current) clearInterval(simIntervalRef.current);
    setSimState('paused');
  };

  const resumeSimulation = () => {
    startSimulation();
  };

  const resetSimulation = () => {
    if (simIntervalRef.current) clearInterval(simIntervalRef.current);
    setSimState('idle');
    setSimData(null);
    setSimProgress(0);
  };

  const renderSimControls = () => {
    if (analysisStep !== 'analyzed') return null;

    return (
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Analysis Simulation</CardTitle>
          <CardDescription>Playback the test to see how utilization changes over time.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            {simState === 'idle' && (
              <Button onClick={startSimulation}><PlayCircle /> Start Simulation</Button>
            )}
            {simState === 'playing' && (
              <Button onClick={pauseSimulation} variant="secondary"><PauseCircle /> Pause</Button>
            )}
            {simState === 'paused' && (
              <Button onClick={resumeSimulation}><PlayCircle /> Resume</Button>
            )}
            {(simState === 'playing' || simState === 'paused' || simState === 'finished') && (
              <Button onClick={resetSimulation} variant="outline"><RotateCcw /> Reset</Button>
            )}
          </div>
          {(simState === 'playing' || simState === 'paused' || simState === 'finished') && (
            <div>
              <Progress value={simProgress} className="w-full" />
              <p className="text-sm text-muted-foreground mt-2 text-center">{Math.round(simProgress)}% Complete</p>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };


  const renderContent = () => {
    const dataToRender = simState !== 'idle' ? simData : analysisResult;

    if (analysisStep === 'parsing' || analysisStep === 'analyzing') {
      return <Skeleton className="h-[400px] w-full" />;
    }

    if (analysisStep === 'parsed' && parsedData) {
      return (
        <div className="space-y-4 animate-in fade-in-50 duration-500">
          <DataTable data={parsedData} showCalculations={false} />
          <div className="flex justify-end">
            <Button onClick={handleAnalyze} size="lg" disabled={isGenerating}>
              {isGenerating ? <Loader2 className="mr-2 animate-spin" /> : <BrainCircuit className="mr-2" />}
              Generate Analysis
            </Button>
          </div>
        </div>
      );
    }

    if (analysisStep === 'analyzed' && analysisResult) {
      return (
        <Tabs defaultValue="dashboard" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="dashboard"><LayoutDashboard className="mr-2" /> Dashboard</TabsTrigger>
            <TabsTrigger value="raw-data"><TableIcon className="mr-2" /> Raw Data</TabsTrigger>
            <TabsTrigger value="info"><Code2 className="mr-2" /> App Info</TabsTrigger>
          </TabsList>
          <TabsContent value="dashboard">
            <div className="space-y-6 animate-in fade-in-50 duration-500 mt-6" id="dashboard-content">
              {dataToRender && (
                <>
                  <div className="flex justify-end">
                    <Button onClick={async () => {
                      const element = document.getElementById('dashboard-content');
                      if (element) {
                        const canvas = await html2canvas(element);
                        const imgData = canvas.toDataURL('image/png');
                        const pdf = new jsPDF('p', 'mm', 'a4');
                        const pdfWidth = pdf.internal.pageSize.getWidth();
                        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
                        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
                        pdf.save('vo2-analysis-report.pdf');
                      }
                    }} variant="outline" size="sm">
                      <Download className="mr-2 h-4 w-4" />
                      Download PDF Report
                    </Button>
                  </div>
                  <StatsCards summaryStats={dataToRender.summaryStats} />
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <UtilizationChart data={dataToRender.chartData} />
                    <SequentialHrChart data={dataToRender.sequentialHrData} />
                    <HrUtilizationChart data={dataToRender.hrChartData} />
                  </div>
                </>
              )}
            </div>
          </TabsContent>
          <TabsContent value="raw-data">
            <div className="mt-6">
              <DataTable data={analysisResult.chartData} showCalculations={true} />
            </div>
          </TabsContent>
          <TabsContent value="info">
            <div className="mt-6">
              <TechStackInfo />
            </div>
          </TabsContent>
        </Tabs>
      );
    }

    return (
      <Card className="flex flex-col items-center justify-center p-8 lg:p-16 border-dashed bg-card/50 min-h-[400px]">
        <div className="text-center">
          <BarChart className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-4 text-lg font-medium text-foreground font-headline">Awaiting Analysis</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Upload your Excel file and click "Analyze Data" to visualize your substrate utilization.
          </p>
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle className="font-headline">Start Your Analysis</CardTitle>
          <CardDescription>Upload your exercise data file to begin.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={onUploadAreaClick}
            className={cn(
              "group relative flex flex-col items-center justify-center p-10 border-2 border-dashed rounded-lg cursor-pointer transition-colors",
              isDragActive ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
            )}
          >
            <input ref={inputRef} type="file" className="hidden" onChange={handleInputChange} accept=".xlsx, .xls, .csv" />
            <UploadCloud className="w-12 h-12 text-muted-foreground transition-transform group-hover:scale-110" />
            <p className="mt-4 text-center text-muted-foreground">
              {isDragActive ? "Drop the file here..." : "Drag & drop file or click to upload"}
            </p>
            <p className="text-xs text-muted-foreground mt-1">Supported formats: .xlsx, .xls, .csv</p>
          </div>
          {file && (
            <Alert variant="default" className="bg-background">
              <FileIcon className="h-4 w-4" />
              <AlertTitle>File Ready for Analysis</AlertTitle>
              <AlertDescription>
                {file.name} ({(file.size / 1024).toFixed(2)} KB)
              </AlertDescription>
            </Alert>
          )}
          <div className="flex justify-between items-center">
            <Button onClick={handleAITest} variant="outline" disabled={isTestingAI}>
              {isTestingAI ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Testing...
                </>
              ) : (
                <>
                  <TestTubeDiagonal className="mr-2 h-4 w-4" />
                  Run AI Test
                </>
              )}
            </Button>
            <Button onClick={handleParse} disabled={!file || isGenerating || analysisStep === 'parsed' || analysisStep === 'analyzed'} size="lg">
              {analysisStep === 'parsing' ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Parsing Data...
                </>
              ) : (
                'Parse Data'
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {analysisStep === 'analyzed' && renderSimControls()}

      <div className={cn("space-y-4", analysisStep === 'idle' ? 'hidden' : 'block')}>
        <h2 className="text-2xl font-bold font-headline">Analysis Results</h2>
        {renderContent()}
      </div>
    </div>
  );
}
