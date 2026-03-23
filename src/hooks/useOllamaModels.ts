import { useState, useEffect, useCallback } from 'react';
import { checkOllamaHealth, getModels } from '../services/ollama';

interface OllamaState {
  isConnected: boolean;
  models: string[];
  selectedModel: string;
  setSelectedModel: (model: string) => void;
  isLoading: boolean;
  retry: () => void;
}

export function useOllamaModels(): OllamaState {
  const [isConnected, setIsConnected] = useState(false);
  const [models, setModels] = useState<string[]>([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchModels = useCallback(async () => {
    setIsLoading(true);
    const healthy = await checkOllamaHealth();
    setIsConnected(healthy);
    if (healthy) {
      const modelList = await getModels();
      setModels(modelList);
      if (modelList.length > 0) {
        setSelectedModel((prev) => prev || modelList[0]);
      }
    }
    setIsLoading(false);
  }, []);

  useEffect(() => { fetchModels(); }, [fetchModels]);

  return { isConnected, models, selectedModel, setSelectedModel, isLoading, retry: fetchModels };
}
