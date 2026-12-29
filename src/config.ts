import 'dotenv/config';
import { z } from 'zod';

const booleanFromEnv = z
  .enum(['true', 'false', '1', '0', ''])
  .optional()
  .transform((val) => val === 'true' || val === '1');

// Hosting panels may require a value before the real one exists. A known
// placeholder must never count as a working key or as a signing secret.
const secret = z
  .string()
  .optional()
  .default('')
  .transform((val) => (/^(pendente|pending|changeme)$/i.test(val.trim()) ? '' : val));

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  WHATSAPP_PROVIDER: z.enum(['meta', 'evolution', 'twilio']).default('meta'),

  GEMINI_API_KEY: secret,
  GEMINI_MODEL: z.string().default('gemini-3.5-flash-lite'),
  GEMINI_TIMEOUT_MS: z.coerce.number().int().min(2000).max(60000).default(15000),

  META_VERIFY_TOKEN: z.string().default('troque-por-um-token-secreto'),
  META_ACCESS_TOKEN: secret,
  META_PHONE_NUMBER_ID: secret,
  META_APP_SECRET: secret,
  META_GRAPH_API_VERSION: z.string().default('v22.0'),

  EVOLUTION_API_URL: z.string().default('http://localhost:8080'),
  EVOLUTION_API_KEY: secret,
  EVOLUTION_INSTANCE: z.string().default('bot-golpe'),
  EVOLUTION_WEBHOOK_SECRET: secret,

  TWILIO_ACCOUNT_SID: secret,
  TWILIO_AUTH_TOKEN: secret,
  TWILIO_WHATSAPP_FROM: z.string().optional().default(''),
  TWILIO_VALIDATE_SIGNATURE: booleanFromEnv,
  TWILIO_WEBHOOK_URL: z.string().optional().default(''),

  MAX_IMAGE_SIZE_MB: z.coerce.number().min(1).max(20).default(5),
  EMAIL_WEBHOOK_SECRET: secret,
  EMAIL_BOT_ADDRESS: secret,
  ADMIN_API_TOKEN: secret,
  ALERT_SUBSCRIBERS_FILE: z.string().optional().default(''),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
});

export type AppConfig = z.infer<typeof envSchema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  return envSchema.parse(env);
}

export const config: AppConfig = loadConfig();
