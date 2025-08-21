import { describe, it, expect } from 'vitest';
import { validateCronExpression } from '../cronUtils';

describe('cronUtils - Simple Test', () => {
  it('should validate a basic cron expression', () => {
    const result = validateCronExpression('0 0 * * *');
    expect(result.isValid).toBe(true);
  });
});