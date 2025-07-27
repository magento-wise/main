/**
 * Utility functions for testing YouTube API quota exceeded scenarios
 * This allows us to test quota handling without actually consuming quota
 */

export interface QuotaTestResult {
  keyId: string;
  apiKey: string;
  testType: 'real' | 'simulated' | 'mock';
  isValid: boolean;
  quotaUsed?: number;
  quotaLimit?: number;
  error?: string;
  responseTime?: number;
  testDetails: string;
}

export interface QuotaTestScenario {
  name: string;
  description: string;
  quotaUsed: number;
  quotaLimit: number;
  expectedError: string;
  shouldTriggerRotation: boolean;
}

export const QUOTA_TEST_SCENARIOS: QuotaTestScenario[] = [
  {
    name: 'Normal Usage',
    description: 'Key with normal quota usage (20%)',
    quotaUsed: 2000,
    quotaLimit: 10000,
    expectedError: '',
    shouldTriggerRotation: false
  },
  {
    name: 'High Usage',
    description: 'Key approaching quota limit (80%)',
    quotaUsed: 8000,
    quotaLimit: 10000,
    expectedError: '',
    shouldTriggerRotation: false
  },
  {
    name: 'Critical Usage',
    description: 'Key at critical quota level (95%)',
    quotaUsed: 9500,
    quotaLimit: 10000,
    expectedError: '',
    shouldTriggerRotation: true
  },
  {
    name: 'Quota Exceeded',
    description: 'Key that has exceeded daily quota',
    quotaUsed: 10000,
    quotaLimit: 10000,
    expectedError: 'Quota exceeded',
    shouldTriggerRotation: true
  },
  {
    name: 'Over Quota',
    description: 'Key that has gone over quota limit',
    quotaUsed: 10500,
    quotaLimit: 10000,
    expectedError: 'Quota exceeded',
    shouldTriggerRotation: true
  }
];

/**
 * Test a single API key with real YouTube API call
 */
export async function testRealQuota(apiKey: string, keyId: string): Promise<QuotaTestResult> {
  const startTime = Date.now();
  
  try {
    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/channels?part=id&id=UCBJycsmduvYEL83R_U4JriQ&key=${apiKey}`,
      {
        method: 'GET',
        headers: { 'Accept': 'application/json' }
      }
    );

    const data = await response.json();
    const responseTime = Date.now() - startTime;

    if (response.ok) {
      return {
        keyId,
        apiKey: apiKey.substring(0, 10) + '...',
        testType: 'real',
        isValid: true,
        responseTime,
        testDetails: 'Real API call successful'
      };
    } else {
      const errorMessage = data?.error?.message || 'Unknown error';
      return {
        keyId,
        apiKey: apiKey.substring(0, 10) + '...',
        testType: 'real',
        isValid: false,
        error: errorMessage,
        responseTime,
        testDetails: `Real API call failed: ${response.status}`
      };
    }
  } catch (error: any) {
    return {
      keyId,
      apiKey: apiKey.substring(0, 10) + '...',
      testType: 'real',
      isValid: false,
      error: error.message,
      responseTime: Date.now() - startTime,
      testDetails: 'Network error during real API call'
    };
  }
}

/**
 * Simulate quota exceeded scenarios without consuming real quota
 */
export async function simulateQuotaScenario(
  apiKey: string, 
  keyId: string, 
  scenario: QuotaTestScenario
): Promise<QuotaTestResult> {
  const startTime = Date.now();
  
  try {
    // First verify the key is actually valid with a real call
    const realTest = await testRealQuota(apiKey, keyId);
    
    if (!realTest.isValid) {
      return {
        ...realTest,
        testType: 'simulated',
        testDetails: `Cannot simulate quota for invalid key: ${realTest.error}`
      };
    }

    // Simulate the quota scenario
    const simulatedResult: QuotaTestResult = {
      keyId,
      apiKey: apiKey.substring(0, 10) + '...',
      testType: 'simulated',
      isValid: true,
      quotaUsed: scenario.quotaUsed,
      quotaLimit: scenario.quotaLimit,
      error: scenario.expectedError || undefined,
      responseTime: Date.now() - startTime,
      testDetails: `Simulated: ${scenario.description}`
    };

    return simulatedResult;
  } catch (error: any) {
    return {
      keyId,
      apiKey: apiKey.substring(0, 10) + '...',
      testType: 'simulated',
      isValid: false,
      error: error.message,
      responseTime: Date.now() - startTime,
      testDetails: 'Error during quota simulation'
    };
  }
}

/**
 * Create mock quota test results for testing UI components
 */
export function createMockQuotaTest(
  keyId: string, 
  apiKey: string, 
  scenario: QuotaTestScenario
): QuotaTestResult {
  return {
    keyId,
    apiKey: apiKey.substring(0, 10) + '...',
    testType: 'mock',
    isValid: true,
    quotaUsed: scenario.quotaUsed,
    quotaLimit: scenario.quotaLimit,
    error: scenario.expectedError || undefined,
    responseTime: Math.random() * 1000 + 100, // Random response time
    testDetails: `Mock: ${scenario.description}`
  };
}

/**
 * Test quota rotation logic with simulated scenarios
 */
export async function testQuotaRotation(
  apiKeys: Array<{ id: string; apiKey: string }>,
  scenarios: QuotaTestScenario[] = QUOTA_TEST_SCENARIOS
): Promise<{
  results: QuotaTestResult[];
  rotationTriggers: string[];
  summary: {
    totalKeys: number;
    validKeys: number;
    quotaExceeded: number;
    highUsage: number;
    normalUsage: number;
  };
}> {
  const results: QuotaTestResult[] = [];
  const rotationTriggers: string[] = [];

  for (const key of apiKeys) {
    // Test each key with a random scenario
    const randomScenario = scenarios[Math.floor(Math.random() * scenarios.length)];
    const result = await simulateQuotaScenario(key.apiKey, key.id, randomScenario);
    
    results.push(result);
    
    if (randomScenario.shouldTriggerRotation) {
      rotationTriggers.push(key.id);
    }
  }

  const summary = {
    totalKeys: results.length,
    validKeys: results.filter(r => r.isValid).length,
    quotaExceeded: results.filter(r => r.error === 'Quota exceeded').length,
    highUsage: results.filter(r => r.quotaUsed && r.quotaUsed > 8000).length,
    normalUsage: results.filter(r => r.quotaUsed && r.quotaUsed <= 8000).length
  };

  return { results, rotationTriggers, summary };
}

/**
 * Generate realistic quota usage patterns for testing
 */
export function generateRealisticQuotaPattern(
  baseQuota: number = 10000,
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night' = 'afternoon'
): { quotaUsed: number; quotaLimit: number; usagePercentage: number } {
  const timeMultipliers = {
    morning: 0.3,    // 30% usage
    afternoon: 0.7,  // 70% usage  
    evening: 0.9,    // 90% usage
    night: 0.1       // 10% usage
  };

  const multiplier = timeMultipliers[timeOfDay];
  const quotaUsed = Math.floor(baseQuota * multiplier);
  const usagePercentage = (quotaUsed / baseQuota) * 100;

  return {
    quotaUsed,
    quotaLimit: baseQuota,
    usagePercentage
  };
} 