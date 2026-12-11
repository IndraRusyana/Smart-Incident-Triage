import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '3000', 10),
  DATABASE_URL: process.env.DATABASE_URL || '',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  USE_MOCK_AI: process.env.USE_MOCK_AI === 'true',
  SIMULATE_NOTION_ERROR: process.env.SIMULATE_NOTION_ERROR || '',
  SIMULATE_WHATSAPP_ERROR: process.env.SIMULATE_WHATSAPP_ERROR || '',
  RETRY_BASE_DELAY_MS: parseInt(process.env.RETRY_BASE_DELAY_MS || '500', 10),
};
