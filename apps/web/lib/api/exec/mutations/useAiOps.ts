import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "@/lib/api/client";

export type ServiceStatus = "healthy" | "degraded" | "down";

export interface RedisMonitorMetrics {
  dataAvailable: boolean;
  vectorCount: number | null;
  memoryUsedMb: number | null;
  memoryPeakMb: number | null;
  hitRate: number | null;
  evictedKeys: number | null;
}

export interface EmbeddedAiMetrics {
  dataAvailable: boolean;
  status: ServiceStatus;
  modelLoaded: boolean | null;
  redisOk: boolean | null;
  queueLength: number | null;
  uptime: string | null;
  avgEmbeddingLatency: string | null;
}

export interface MlServiceMetrics {
  dataAvailable: boolean;
  status: ServiceStatus;
  trainingEventCount: number | null;
  matchingJobsPerHour: number | null;
  avgMatchingLatency: string | null;
  failedJobs: number | null;
}

export interface UpliftMetrics {
  dataAvailable: boolean;
  status: ServiceStatus;
  modelTrained: boolean | null;
  lastTrainingAt: string | null;
  confidenceScore: number | null;
}

export interface LlmCostMetrics {
  dataAvailable: boolean;
  todayCost: number | null;
  monthCost: number | null;
  requestsToday: number | null;
}

export interface SystemMetrics {
  dataAvailable: boolean;
  cpu: { average: number; count: number } | null;
  memory: { totalGb: number; usedGb: number; percent: number } | null;
  disk: { totalGb: number; usedGb: number; percent: number } | null;
  app: {
    avgResponseTime: number;
    errorRate: number;
    isAvailable: boolean;
    sampleSize?: number;
  } | null;
  collectedAt: string | null;
}

export interface PerformanceIssue {
  type: string;
  value: number;
  threshold: number;
  severity: "warning" | "critical";
  impact: string;
  suggestion: string;
  revenueImpact: number;
  estimatedDailyLoss?: number;
  estimatedMonthlyLoss?: number;
  priority?: "low" | "medium" | "high" | "critical";
  detectedAt: string;
}

export interface AiQualityOverview {
  generatedAt: string;
  redis: RedisMonitorMetrics;
  embeddedAi: EmbeddedAiMetrics;
  mlService: MlServiceMetrics;
  uplift: UpliftMetrics;
  llmCost: LlmCostMetrics;
  system: SystemMetrics;
  performanceIssues: PerformanceIssue[];
}

export type ModelService = "feedback" | "uplift";

export interface ModelVersionEntry {
  version: string;
  status: string;
  createdAt?: string;
  promotedAt?: string;
  trainingSamples?: number;
  provenanceSamples?: number;
  conversionEvaluation?: number;
  feedbackEvaluation?: number | null;
  avgUplift?: number;
  validationUplift?: number;
  predictedValidationUplift?: number;
  evaluationDelta?: number;
  evaluationSamples?: number;
  modelType?: string;
}

export interface ModelRegistrySnapshot {
  active_version?: string | null;
  previous_version?: string | null;
  latest_candidate?: string | null;
  versions?: ModelVersionEntry[];
  drift?: {
    available: boolean;
    baselineMeanScore: number | null;
    recentMeanScore: number | null;
    absoluteDelta: number | null;
    threshold: number;
    detected: boolean;
  };
}

export interface AiOpsModels {
  canManage: boolean;
  feedback: { dataAvailable: boolean; registry?: ModelRegistrySnapshot };
  uplift: { dataAvailable: boolean; registry?: ModelRegistrySnapshot };
  matching: {
    dataAvailable: boolean;
    runtime?: {
      runtime_version?: string;
      model_version?: string | null;
      embedding_model_version?: string | null;
    };
  };
  driftAlerts?: Array<{
    service: string;
    metric: string;
    baselineMeanScore: number | null;
    recentMeanScore: number | null;
    absoluteDelta: number | null;
    threshold: number;
  }>;
}

export interface AiOpsFeedbackRecord {
  id: number;
  feature: string;
  outputId: string | null;
  modelVersion: string | null;
  feedbackType: string | null;
  source: string | null;
  score: number | null;
  createdAt: string;
}

const REFRESH_INTERVAL_MS = 30_000;

export function useAiOpsFeedback(limit = 50) {
  return useQuery<AiOpsFeedbackRecord[]>({
    queryKey: ["ai-ops", "feedback", limit],
    queryFn: () => apiClient.get(`/ai-ops/feedback?limit=${limit}`).then((r) => r.data),
    refetchInterval: REFRESH_INTERVAL_MS,
  });
}

export function useAiOpsModels() {
  return useQuery<AiOpsModels>({
    queryKey: ["ai-ops", "models"],
    queryFn: () => apiClient.get("/ai-ops/models").then((r) => r.data),
    refetchInterval: REFRESH_INTERVAL_MS,
  });
}

export function usePromoteAiModel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ service, version }: { service: ModelService; version: string }) =>
      apiClient.post(`/ai-ops/models/${service}/promote`, { version }).then((r) => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["ai-ops", "models"] }),
  });
}

export function useRollbackAiModel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (service: ModelService) =>
      apiClient.post(`/ai-ops/models/${service}/rollback`, {}).then((r) => r.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["ai-ops", "models"] }),
  });
}

export function useAiOpsOverview() {
  return useQuery<AiQualityOverview>({
    queryKey: ["ai-ops", "overview"],
    queryFn: () => apiClient.get("/ai-ops/overview").then((r) => r.data),
    refetchInterval: REFRESH_INTERVAL_MS,
  });
}
