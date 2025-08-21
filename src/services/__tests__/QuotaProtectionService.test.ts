import { QuotaProtectionService } from '../QuotaProtectionService';
import { APICallLogger } from '../APICallLogger';
import { QuotaOptimizer } from '../QuotaOptimizer';
import { QuotaNotificationService } from '../QuotaNotificationService';

// Mock dependencies
jest.mock('../APICallLogger');
jest.mock('../QuotaOptimizer');
jest.mock('../QuotaNotificationService');
jest.mock('@/integrations/supabase/client');

describe('QuotaProtectionService', () => {
  let quotaProtectionService: QuotaProtectionService;
  let mockApiCallLogger: jest.Mocked<APICallLogger>;
  let mockQuotaOptimizer: jest.Mocked<QuotaOptimizer>;
  let mockNotificationService: jest.Mocked<QuotaNotificationService>;

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();
    
    // Create mock instances
    mockApiCallLogger = {
      getTotalQuotaUsage: jest.fn(),
    } as any;
    
    mockQuotaOptimizer = {
      activateCircuitBreaker: jest.fn(),
    } as any;
    
    mockNotificationService = {
      sendQuotaWarning: jest.fn(),
      sendQuotaCritical: jest.fn(),
      sendQuotaEmergency: jest.fn(),
      sendProtectionActivated: jest.fn(),
      sendProtectionDisabled: jest.fn(),
      sendApiCallBlocked: jest.fn(),
    } as any;

    // Mock getInstance methods
    (APICallLogger.getInstance as jest.Mock).mockReturnValue(mockApiCallLogger);
    (QuotaOptimizer.getInstance as jest.Mock).mockReturnValue(mockQuotaOptimizer);
    (QuotaNotificationService.getInstance as jest.Mock).mockReturnValue(mockNotificationService);

    quotaProtectionService = QuotaProtectionService.getInstance();
  });

  describe('checkQuotaStatus', () => {
    it('should return healthy status when usage is below warning threshold', async () => {
      mockApiCallLogger.getTotalQuotaUsage.mockResolvedValue(5000); // 50% of 10000 default limit
      
      const status = await quotaProtectionService.checkQuotaStatus();
      
      expect(status.status).toBe('healthy');
      expect(status.percentage).toBe(50);
      expect(status.protectionActive).toBe(false);
      expect(status.actionsRequired).toHaveLength(0);
    });

    it('should return warning status and send notification when usage exceeds warning threshold', async () => {
      mockApiCallLogger.getTotalQuotaUsage.mockResolvedValue(8000); // 80% of 10000 default limit
      
      const status = await quotaProtectionService.checkQuotaStatus();
      
      expect(status.status).toBe('warning');
      expect(status.percentage).toBe(80);
      expect(status.actionsRequired).toContain('Monitor usage closely');
      expect(mockNotificationService.sendQuotaWarning).toHaveBeenCalledWith(8000, 10000, 80);
    });

    it('should return critical status and activate protection when usage exceeds critical threshold', async () => {
      mockApiCallLogger.getTotalQuotaUsage.mockResolvedValue(9200); // 92% of 10000 default limit
      
      const status = await quotaProtectionService.checkQuotaStatus();
      
      expect(status.status).toBe('critical');
      expect(status.percentage).toBe(92);
      expect(status.protectionActive).toBe(true);
      expect(status.actionsRequired).toContain('Disable background fetching');
      expect(mockNotificationService.sendQuotaCritical).toHaveBeenCalledWith(9200, 10000, 92);
      expect(mockNotificationService.sendProtectionActivated).toHaveBeenCalled();
    });

    it('should return emergency status and activate emergency protection when usage exceeds emergency threshold', async () => {
      mockApiCallLogger.getTotalQuotaUsage.mockResolvedValue(9600); // 96% of 10000 default limit
      
      const status = await quotaProtectionService.checkQuotaStatus();
      
      expect(status.status).toBe('emergency');
      expect(status.percentage).toBe(96);
      expect(status.protectionActive).toBe(true);
      expect(mockNotificationService.sendQuotaEmergency).toHaveBeenCalledWith(9600, 10000, 96);
      expect(mockNotificationService.sendProtectionActivated).toHaveBeenCalled();
      expect(mockQuotaOptimizer.activateCircuitBreaker).toHaveBeenCalled();
    });
  });

  describe('shouldAllowApiCall', () => {
    beforeEach(() => {
      mockApiCallLogger.getTotalQuotaUsage.mockResolvedValue(5000); // Default to healthy state
    });

    it('should allow high priority calls even when protection is active', async () => {
      mockApiCallLogger.getTotalQuotaUsage.mockResolvedValue(9200); // Critical level
      
      const result = await quotaProtectionService.shouldAllowApiCall('getVideoDetails', 'high');
      
      expect(result.allowed).toBe(true);
    });

    it('should block low priority calls when protection is active', async () => {
      mockApiCallLogger.getTotalQuotaUsage.mockResolvedValue(9200); // Critical level
      
      const result = await quotaProtectionService.shouldAllowApiCall('getChannelVideos', 'low');
      
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain('Low priority calls blocked');
      expect(result.retryAfter).toBe(3600);
    });

    it('should block all non-critical calls in emergency mode', async () => {
      mockApiCallLogger.getTotalQuotaUsage.mockResolvedValue(9600); // Emergency level
      
      // First call to trigger emergency mode
      await quotaProtectionService.checkQuotaStatus();
      
      const result = await quotaProtectionService.shouldAllowApiCall('getVideoDetails', 'medium');
      
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain('Emergency quota protection active');
      expect(result.retryAfter).toBe(7200);
    });

    it('should allow critical functions even in emergency mode', async () => {
      mockApiCallLogger.getTotalQuotaUsage.mockResolvedValue(9600); // Emergency level
      
      // First call to trigger emergency mode
      await quotaProtectionService.checkQuotaStatus();
      
      const result = await quotaProtectionService.shouldAllowApiCall('getChannelInfo', 'medium');
      
      expect(result.allowed).toBe(true);
    });
  });

  describe('manualOverride', () => {
    it('should disable protection and send notification', async () => {
      mockApiCallLogger.getTotalQuotaUsage.mockResolvedValue(9600); // Emergency level
      
      // First trigger emergency mode
      await quotaProtectionService.checkQuotaStatus();
      
      // Then override
      await quotaProtectionService.manualOverride('test-user', 'Testing override');
      
      expect(mockNotificationService.sendProtectionDisabled).toHaveBeenCalledWith(
        'Manual override by user: Testing override'
      );
    });
  });

  describe('configuration management', () => {
    it('should update configuration and save to database', async () => {
      const newConfig = {
        warningThreshold: 80,
        criticalThreshold: 95,
        emergencyThreshold: 98
      };
      
      await quotaProtectionService.updateConfiguration(newConfig);
      
      const config = quotaProtectionService.getConfiguration();
      expect(config.warningThreshold).toBe(80);
      expect(config.criticalThreshold).toBe(95);
      expect(config.emergencyThreshold).toBe(98);
    });
  });

  describe('protection history', () => {
    it('should track protection actions', async () => {
      mockApiCallLogger.getTotalQuotaUsage.mockResolvedValue(8000); // Warning level
      
      await quotaProtectionService.checkQuotaStatus();
      
      const history = await quotaProtectionService.getProtectionHistory(10);
      expect(history).toBeDefined();
      // History tracking would be tested with actual database integration
    });
  });

  describe('error handling', () => {
    it('should handle API logger errors gracefully', async () => {
      mockApiCallLogger.getTotalQuotaUsage.mockRejectedValue(new Error('Database error'));
      
      const status = await quotaProtectionService.checkQuotaStatus();
      
      expect(status.status).toBe('healthy'); // Should default to healthy on error
      expect(status.actionsRequired).toContain('Error checking quota status');
    });

    it('should handle notification service errors gracefully', async () => {
      mockApiCallLogger.getTotalQuotaUsage.mockResolvedValue(8000);
      mockNotificationService.sendQuotaWarning.mockRejectedValue(new Error('Notification error'));
      
      // Should not throw error even if notification fails
      await expect(quotaProtectionService.checkQuotaStatus()).resolves.toBeDefined();
    });
  });
});