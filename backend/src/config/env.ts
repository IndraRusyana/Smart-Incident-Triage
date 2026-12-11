import dotenv from 'dotenv';
import path from 'path';

// Load backend/.env first, then root .env for any variables not yet set
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export const env = {
  NODE_ENV: (process.env.NODE_ENV || 'development').trim(),
  PORT: parseInt(process.env.PORT || '3000', 10),
  DATABASE_URL: (process.env.DATABASE_URL || '').trim(),
  GEMINI_API_KEY: (process.env.GEMINI_API_KEY || '').trim(),
  GEMINI_MODEL: (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim(),
  USE_MOCK_AI: (process.env.USE_MOCK_AI || '').trim().toLowerCase() === 'true',
  SIMULATE_NOTION_ERROR: (process.env.SIMULATE_NOTION_ERROR || '').trim(),
  SIMULATE_WHATSAPP_ERROR: (process.env.SIMULATE_WHATSAPP_ERROR || '').trim(),
  RETRY_BASE_DELAY_MS: parseInt(process.env.RETRY_BASE_DELAY_MS || '500', 10),
};
