import { useState, useRef, useCallback } from 'react';
import { analyzeResume } from '../services/ollama';
import { extractText } from '../services/parser';
import { getSystemPrompt, buildUserPrompt, parseAnalysisResponse, type ParseResult } from '../services/prompt';

type AnalysisState = 'idle' | 'extracting' | 'analyzing' | 'done' | 'error' | 'cancelled';

interface UseAnalysisReturn {
  state: AnalysisState;
  result: ParseResult | null;
  error: string | null;
  run: (model: string, jobTitle: string, jobDescription: string, file: File) => void;
  cancel: () => void;
  reset: () => void;
}

export function useAnalysis(): UseAnalysisReturn {
  const [state, setState] = useState<AnalysisState>('idle');
  const [result, setResult] = useState<ParseResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const cancel = useCallback(() => {
    controllerRef.current?.abort();
    setState('cancelled');
  }, []);

  const reset = useCallback(() => {
    setState('idle');
    setResult(null);
    setError(null);
  }, []);

  const run = useCallback(async (model: string, jobTitle: string, jobDescription: string, file: File) => {
    setState('extracting');
    setResult(null);
    setError(null);

    try {
      const resumeText = await extractText(file);
      if (!resumeText.trim()) {
        setError('No text could be extracted. Is this a scanned/image-only PDF?');
        setState('error');
        return;
      }

      setState('analyzing');
      const userPrompt = buildUserPrompt(jobTitle, jobDescription, resumeText);
      const { controller, resultPromise } = analyzeResume(model, getSystemPrompt(), userPrompt);
      controllerRef.current = controller;

      const raw = await resultPromise;
      const parsed = parseAnalysisResponse(raw);
      setResult(parsed);
      setState('done');
    } catch (err: any) {
      if (err.name === 'AbortError') {
        setState('cancelled');
        return;
      }
      if (err.name === 'TimeoutError') {
        setError('Analysis timed out. Your model may need more time. Try a smaller model.');
        setState('error');
        return;
      }
      setError(err.message || 'An unexpected error occurred.');
      setState('error');
    }
  }, []);

  return { state, result, error, run, cancel, reset };
}
