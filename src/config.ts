export type DirectorMode = "autonomous" | "advisory" | "manual";

import { readAccessConfig, type AccessConfig } from "./access.js";

export interface AppConfig {
  /** Access levels (docs/access-levels). */
  access?: AccessConfig | undefined;
  host: string;
  port: number;
  mode: DirectorMode;
  ollamaUrl: string;
  fastModel: string;
  reasoningModel: string;
  ollamaTimeoutMs: number;
  /** Ollama keep_alive (PIDIRECTOR_OLLAMA_KEEP_ALIVE, default 15m). */
  ollamaKeepAlive: string | number;
  mcpUrl: string;
  mcpToken?: string | undefined;
  pigatewayUrl: string;
  pirundownUrl: string;
  picamUrl: string;
  pitubeUrl: string;
  pigraphicsUrl: string;
  minShotDwellSec: number;
  maxShotDwellSec: number;
  cameraSettleTimeoutMs: number;
  wideFallbackCameraInput: number;
  wideFallbackPreset: string | number;
  cameraInputMap: Record<string, number>;
  inputCameraMap: Record<number, string>;
  autoConnectSse: boolean;
  decisionLogPath?: string | undefined;
  broadcastsDir: string;
  rollingDecisionWindow: number;
  rollingTranscriptWindow: number;
}

/** Ollama `keep_alive` default: keep a model loaded for 15 minutes after its last request. */
export const DEFAULT_OLLAMA_KEEP_ALIVE = "15m";

/**
 * Turn an env/config value into what Ollama accepts: a duration string ("15m") or a number of
 * seconds (-1 = forever, 0 = unload at once). Empty/undefined gives the 15 minute default.
 */
export function normalizeKeepAlive(value: string | number | undefined | null): string | number {
  if (value === undefined || value === null) return DEFAULT_OLLAMA_KEEP_ALIVE;
  if (typeof value === "number") return value;
  const v = value.trim();
  if (!v) return DEFAULT_OLLAMA_KEEP_ALIVE;
  return /^-?\d+$/.test(v) ? Number(v) : v;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const port = Number.parseInt(env["PIDIRECTOR_PORT"] ?? "3401", 10);
  const host = env["PIDIRECTOR_HOST"] ?? "0.0.0.0";
  const rawMode = env["PIDIRECTOR_MODE"]?.toLowerCase();
  const mode: DirectorMode =
    rawMode === "autonomous" || rawMode === "advisory" || rawMode === "manual"
      ? rawMode
      : "advisory";

  const ollamaUrl = (env["OLLAMA_URL"] ?? "http://127.0.0.1:11434").replace(/\/+$/, "");
  const fastModel = env["PIDIRECTOR_FAST_MODEL"] ?? "llama3.2:3b";
  const reasoningModel = env["PIDIRECTOR_REASONING_MODEL"] ?? "qwen2.5:7b-instruct";
  const ollamaTimeoutMs = Number.parseInt(env["PIDIRECTOR_OLLAMA_TIMEOUT_MS"] ?? "1000", 10);

  const ollamaKeepAlive = normalizeKeepAlive(env["PIDIRECTOR_OLLAMA_KEEP_ALIVE"] ?? env["OLLAMA_KEEP_ALIVE"]);

  const mcpUrl = env["PICONTROL_MCP_URL"] ?? "http://127.0.0.1:3600/mcp";
  const mcpToken = env["PIDIRECTOR_MCP_TOKEN"]?.trim() || undefined;

  const pigatewayUrl = (env["PIGATEWAY_URL"] ?? "http://127.0.0.1:3000").replace(/\/+$/, "");
  const pirundownUrl = (env["PIRUNDOWN_URL"] ?? "http://127.0.0.1:3400").replace(/\/+$/, "");
  const picamUrl = (env["PICAM_URL"] ?? "http://127.0.0.1:3102").replace(/\/+$/, "");
  const pitubeUrl = (env["PITUBE_URL"] ?? "http://127.0.0.1:3500").replace(/\/+$/, "");
  const pigraphicsUrl = (env["PIGRAPHICS_URL"] ?? "http://127.0.0.1:3201").replace(/\/+$/, "");

  const minShotDwellSec = Number.parseFloat(env["PIDIRECTOR_MIN_SHOT_DWELL_SEC"] ?? "4");
  const maxShotDwellSec = Number.parseFloat(env["PIDIRECTOR_MAX_SHOT_DWELL_SEC"] ?? "30");
  const cameraSettleTimeoutMs = Number.parseInt(env["PIDIRECTOR_SETTLE_TIMEOUT_MS"] ?? "3500", 10);

  const wideFallbackCameraInput = Number.parseInt(env["PIDIRECTOR_WIDE_CAMERA_INPUT"] ?? "1", 10);
  const wideFallbackPreset = env["PIDIRECTOR_WIDE_PRESET"] ?? "1";

  const cameraInputMap: Record<string, number> = {
    cam1: 1,
    cam2: 2,
    cam3: 3,
    "1": 1,
    "2": 2,
    "3": 3,
  };

  const inputCameraMap: Record<number, string> = {
    1: "cam1",
    2: "cam2",
    3: "cam3",
  };

  const autoConnectSse = env["PIDIRECTOR_AUTO_SSE"] === "true";
  const decisionLogPath = env["PIDIRECTOR_LOG_FILE"]?.trim() || undefined;
  const broadcastsDir = env["PIDIRECTOR_BROADCASTS_DIR"]?.trim() || "data/broadcasts";
  const rollingDecisionWindow = Number.parseInt(env["PIDIRECTOR_ROLLING_DECISIONS"] ?? "5", 10);
  const rollingTranscriptWindow = Number.parseInt(env["PIDIRECTOR_ROLLING_TRANSCRIPTS"] ?? "6", 10);

  return {
    access: readAccessConfig(env, "PIDIRECTOR"),
    host,
    port: Number.isNaN(port) ? 3401 : port,
    mode,
    ollamaUrl,
    fastModel,
    reasoningModel,
    ollamaTimeoutMs: Number.isNaN(ollamaTimeoutMs) ? 1000 : ollamaTimeoutMs,
    ollamaKeepAlive,
    mcpUrl,
    mcpToken,
    pigatewayUrl,
    pirundownUrl,
    picamUrl,
    pitubeUrl,
    pigraphicsUrl,
    minShotDwellSec: Number.isNaN(minShotDwellSec) ? 4 : minShotDwellSec,
    maxShotDwellSec: Number.isNaN(maxShotDwellSec) ? 30 : maxShotDwellSec,
    cameraSettleTimeoutMs: Number.isNaN(cameraSettleTimeoutMs) ? 3500 : cameraSettleTimeoutMs,
    wideFallbackCameraInput: Number.isNaN(wideFallbackCameraInput) ? 1 : wideFallbackCameraInput,
    wideFallbackPreset,
    cameraInputMap,
    inputCameraMap,
    autoConnectSse,
    decisionLogPath,
    broadcastsDir,
    rollingDecisionWindow: Number.isNaN(rollingDecisionWindow) ? 5 : rollingDecisionWindow,
    rollingTranscriptWindow: Number.isNaN(rollingTranscriptWindow) ? 6 : rollingTranscriptWindow,
  };
}
