import { describe, expect, it } from 'vitest';
import {
  AI_FALLBACK_RESULT,
  analyzeWithMock,
  parseAndValidateAiResponse,
  stripMarkdownCodeFence,
} from '../backend/src/services/ai.service';

describe('AI Triage Parsing & Mock Analyzer', () => {
  it('parses a clean JSON AI response and validates schema enums', () => {
    const raw = JSON.stringify({
      category: 'Bug/Technical Issue',
      sentiment: 'Negative',
      urgency: 'Critical',
      summary: 'App crashes on checkout button click. Escalate to engineering immediately.',
    });

    const result = parseAndValidateAiResponse(raw);
    expect(result).toEqual({
      category: 'Bug/Technical Issue',
      sentiment: 'Negative',
      urgency: 'Critical',
      summary: 'App crashes on checkout button click. Escalate to engineering immediately.',
    });
  });

  it('strips markdown ```json code fences before parsing and validating', () => {
    const fenced = [
      '```json',
      '{',
      '  "category": "Billing",',
      '  "sentiment": "Negative",',
      '  "urgency": "High",',
      '  "summary": "Customer was charged twice. Verify payment ledger and initiate refund."',
      '}',
      '```',
    ].join('\n');

    expect(stripMarkdownCodeFence(fenced).startsWith('{')).toBe(true);

    const result = parseAndValidateAiResponse(fenced);
    expect(result.category).toBe('Billing');
    expect(result.urgency).toBe('High');
  });

  it('throws validation error when AI returns invalid enum values or malformed JSON', () => {
    const invalidEnum = JSON.stringify({
      category: 'UnknownCategory',
      sentiment: 'Angry',
      urgency: 'Extreme',
      summary: 'Invalid payload.',
    });

    expect(() => parseAndValidateAiResponse(invalidEnum)).toThrow();
    expect(() => parseAndValidateAiResponse('not valid json {')).toThrow();
  });

  it('classifies messages accurately using rule-based mock analyzer', () => {
    const crashResult = analyzeWithMock(
      'Aplikasi selalu force close saat saya klik tombol bayar!'
    );
    expect(crashResult.category).toBe('Bug/Technical Issue');
    expect(crashResult.sentiment).toBe('Negative');
    expect(crashResult.urgency).toBe('Critical');

    const featureResult = analyzeWithMock(
      'Halo, saya sarankan tambahkan fitur dark mode dan export PDF.'
    );
    expect(featureResult.category).toBe('Feature Request');
    expect(featureResult.urgency).toBe('Low');
  });

  it('defines safe fallback values matching ARCHITECTURE_SPEC.md', () => {
    expect(AI_FALLBACK_RESULT).toEqual({
      category: 'General Inquiry',
      sentiment: 'Neutral',
      urgency: 'Medium',
      summary: 'Automated AI analysis failed; requires manual review.',
    });
  });
});

