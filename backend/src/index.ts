import app from './app';
import { env } from './config/env';
import { prisma } from './config/database';

const server = app.listen(env.PORT, () => {
  const aiMode =
    env.USE_MOCK_AI || !env.GEMINI_API_KEY
      ? `MOCK (USE_MOCK_AI=${env.USE_MOCK_AI}, GEMINI_API_KEY=${env.GEMINI_API_KEY ? 'set' : 'empty'})`
      : `GEMINI (${env.GEMINI_MODEL})`;
  console.log(`Server running on http://localhost:${env.PORT}`);
  console.log(`AI Triage Mode: ${aiMode}`);
});

async function shutdown(signal: string): Promise<void> {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

