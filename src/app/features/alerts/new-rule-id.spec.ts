import { describe, expect, it } from 'vitest';

import { newRuleId } from './new-rule-id';

describe('newRuleId', () => {
  it('starts with the creation time and ends with 16 random hex characters', () => {
    expect(newRuleId(36)).toMatch(/^rule-10-[0-9a-f]{16}$/);
  });

  it('gives a different id on every call, even in the same millisecond', () => {
    const ids = new Set(Array.from({ length: 100 }, () => newRuleId(0)));

    expect(ids.size).toBe(100);
  });
});
