import { useCallback, useEffect, useState } from 'react';
import type { DashboardData } from '../types/dashboard';

export type DashboardLoadStatus = 'loading' | 'ready' | 'missing' | 'error';

export interface UseDashboardDataResult {
  status: DashboardLoadStatus;
  data: DashboardData | null;
  errorMessage: string | null;
  dataUrl: string;
  reload: () => void;
}

const REQUIRED_ROOT_KEYS: Array<keyof DashboardData> = [
  'metadata',
  'kpis_hero',
  'data_quality_audit',
  'age_sex_profile',
  'race_equity',
  'geo_region',
  'geo_uf',
  'care_cascade',
  'survival_km',
  'models_forest',
  'iptw_balance',
  'predictive_ml',
  'simulator_params',
  'sim_mortality_module',
];

function validateDashboardPayload(payload: unknown): payload is DashboardData {
  if (!payload || typeof payload !== 'object') {
    return false;
  }
  const record = payload as Record<string, unknown>;
  return REQUIRED_ROOT_KEYS.every((key) => key in record && record[key] !== undefined);
}

export function useDashboardData(
  dataUrl = './data/dashboard_data.json'
): UseDashboardDataResult {
  const [status, setStatus] = useState<DashboardLoadStatus>('loading');
  const [data, setData] = useState<DashboardData | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const reload = useCallback(() => {
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function fetchData() {
      setStatus('loading');
      setErrorMessage(null);

      try {
        const cacheBuster = reloadNonce > 0 ? `?t=${Date.now()}` : '';
        const response = await fetch(`${dataUrl}${cacheBuster}`, {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });

        if (!response.ok) {
          if (!active) return;
          if (response.status === 404) {
            setStatus('missing');
            setErrorMessage(
              `Arquivo "${dataUrl}" ainda não encontrado (HTTP 404). Aguardando exportação oficial do pipeline estatístico.`
            );
          } else {
            setStatus('error');
            setErrorMessage(`Falha HTTP ${response.status} ao carregar "${dataUrl}".`);
          }
          setData(null);
          return;
        }

        const contentType = response.headers.get('content-type') ?? '';
        const rawText = await response.text();

        // Vite dev server may return index.html for missing static files under public/
        if (
          rawText.trimStart().startsWith('<!doctype') ||
          rawText.trimStart().startsWith('<html') ||
          (contentType.includes('text/html') && !rawText.trimStart().startsWith('{'))
        ) {
          if (!active) return;
          setStatus('missing');
          setErrorMessage(
            `O arquivo "${dataUrl}" ainda não foi gerado em dashboard/public/data/dashboard_data.json.`
          );
          setData(null);
          return;
        }

        const parsed: unknown = JSON.parse(rawText);
        if (!validateDashboardPayload(parsed)) {
          if (!active) return;
          setStatus('error');
          setErrorMessage(
            'O JSON carregado não satisfaz todas as 14 seções obrigatórias do contrato docs/dashboard_schema.json.'
          );
          setData(null);
          return;
        }

        if (!active) return;
        setData(parsed);
        setStatus('ready');
      } catch (err) {
        if (!active) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setStatus('missing');
        setErrorMessage(
          err instanceof Error
            ? `Não foi possível ler "${dataUrl}": ${err.message}`
            : `Não foi possível ler "${dataUrl}".`
        );
        setData(null);
      }
    }

    fetchData();

    return () => {
      active = false;
      controller.abort();
    };
  }, [dataUrl, reloadNonce]);

  return { status, data, errorMessage, dataUrl, reload };
}
