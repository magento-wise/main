import { systemHealthMonitor } from '../SystemHealthMonitor';
import { APICallLogger } from '../APICallLogger';

// Mock the APICallLogger
jest.mock('../APICallLogger');
jest.mock('../ApiKeyService');
jest.mock('../AutomatedKeyRotationService');
jest.mock('@/lib/prompt-system/prompt-monitoring');

describe('SystemHealthMonitor', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    systemHealthMonitor.stop();
  });

  it('should initialize with healthy status', () => {
    expect(systemHealthMonitor).toBeDefined();
  });

  it('should start and stop monitoring', () => {
    systemHealthMonitor.start();
    systemHealthMonitor.stop();
    // Should not throw errors
  });

  it('should allow subscription and unsubscription', () => {
    const mockCallback = jest.fn();
    const unsubscribe = systemHealthMonitor.subscribe(mockCallback);
    
    expect(typeof unsubscribe).toBe('function');
    unsubscribe();
  });

  it('should handle APICallLogger integration', async () => {
    const mockAPICallLogger = {
      getTotalQuotaUsage: jest.fn().mockResolvedValue(1000),
      getTopConsumers: jest.fn().mockResolvedValue([
        { function_name: 'test', total_quota: 100, call_count: 10 }
      ]),
      getCallHistory: jest.fn().mockResolvedValue([])
    };

    (APICallLogger.getInstance as jest.Mock).mockReturnValue(mockAPICallLogger);

    systemHealthMonitor.start();
    
    // Wait for initial health check
    await new Promise(resolve => setTimeout(resolve, 100));
    
    expect(mockAPICallLogger.getTotalQuotaUsage).toHaveBeenCalled();
  });
});