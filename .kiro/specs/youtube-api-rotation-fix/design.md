# YouTube API Rotation Fix - Design Document

## Overview

This design addresses the YouTube API rotation system bug by implementing a unified key detection mechanism that aligns with the Full Diagnostic tool's validation logic. The solution ensures accurate key counting and eliminates false alerts while maintaining backward compatibility.

## Architecture

### Current Architecture Issues
```
SystemHealthMonitor (every 30 minutes)
    ↓
AutomatedKeyRotationService.getRotationStatus()
    ↓
getAllYouTubeKeys() → queries platform_api_keys WHERE provider='youtube'
    ↓
Returns 0 keys (INCORRECT)
    ↓
Generates false "YouTube API Rotation Failed" alert
```

### Proposed Architecture
```
SystemHealthMonitor (every 30 minutes)
    ↓
Enhanced AutomatedKeyRotationService.getRotationStatus()
    ↓
UnifiedYouTubeKeyDetector.getAllWorkingKeys()
    ↓
Checks multiple sources:
- platform_api_keys (all youtube variants)
- customers.youtube_api_key
- Uses same validation as Full Diagnostic
    ↓
Returns accurate key count
    ↓
No false alerts when keys are working
```

## Components and Interfaces

### 1. UnifiedYouTubeKeyDetector (New Component)

```typescript
interface YouTubeKeySource {
  id: string;
  api_key: string;
  source: 'platform_api_keys' | 'customers';
  status: 'active' | 'disabled' | 'error' | 'quota_exceeded';
  daily_quota_used?: number;
  daily_quota_limit?: number;
  error_count?: number;
  last_used_at?: string;
  priority?: number;
}

class UnifiedYouTubeKeyDetector {
  static async getAllWorkingKeys(): Promise<YouTubeKeySource[]>
  static async validateKey(apiKey: string): Promise<boolean>
  static async getKeyStatus(apiKey: string): Promise<KeyStatus>
}
```

### 2. Enhanced AutomatedKeyRotationService

```typescript
class AutomatedKeyRotationService {
  // Updated to use UnifiedYouTubeKeyDetector
  private static async getAllYouTubeKeys(): Promise<ApiKeyStatus[]>
  
  // Enhanced with detailed logging
  static async getRotationStatus(): Promise<RotationStatus>
}
```

### 3. Diagnostic Alignment Module

```typescript
interface DiagnosticResult {
  keyId: string;
  isWorking: boolean;
  quotaUsed: number;
  quotaLimit: number;
  lastError?: string;
}

class DiagnosticAlignment {
  static async validateKeyUsingDiagnosticLogic(apiKey: string): Promise<DiagnosticResult>
  static async compareRotationWithDiagnostic(): Promise<ComparisonResult>
}
```

## Data Models

### YouTube Key Detection Strategy

1. **Platform API Keys Table**
   ```sql
   SELECT * FROM platform_api_keys 
   WHERE provider IN ('youtube', 'youtube_v3', 'youtube_data', 'youtube_api')
   AND status != 'disabled'
   ```

2. **Customers Table**
   ```sql
   SELECT id, youtube_api_key, user_id 
   FROM customers 
   WHERE youtube_api_key IS NOT NULL 
   AND youtube_api_key != ''
   ```

3. **Key Validation Process**
   - Test API key with minimal YouTube API call
   - Check quota status
   - Verify error count thresholds
   - Align with Full Diagnostic validation logic

### Status Mapping

```typescript
const STATUS_MAPPING = {
  // Platform API Keys statuses
  'active': 'active',
  'enabled': 'active',
  'working': 'active',
  'disabled': 'disabled',
  'error': 'error',
  'quota_exceeded': 'quota_exceeded',
  
  // Customers table (implicit status based on presence)
  'present': 'active',
  'null': 'disabled'
};
```

## Error Handling

### 1. Database Query Failures
```typescript
try {
  const keys = await this.queryAllSources();
} catch (error) {
  console.error('🔴 YouTube key detection failed:', error);
  // Fallback to last known good state
  return this.getLastKnownKeys();
}
```

### 2. API Validation Failures
```typescript
const validateWithRetry = async (key: string, maxRetries = 3) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await this.testYouTubeAPIKey(key);
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await this.delay(1000 * (i + 1)); // Exponential backoff
    }
  }
};
```

### 3. False Alert Prevention
```typescript
const shouldGenerateAlert = (keyCount: number, lastAlertTime: number) => {
  // Don't alert if we recently found working keys
  const timeSinceLastAlert = Date.now() - lastAlertTime;
  const ALERT_COOLDOWN = 10 * 60 * 1000; // 10 minutes
  
  return keyCount === 0 && timeSinceLastAlert > ALERT_COOLDOWN;
};
```

## Testing Strategy

### 1. Unit Tests
- Test UnifiedYouTubeKeyDetector with mock database responses
- Test status mapping logic with various input formats
- Test error handling and retry mechanisms

### 2. Integration Tests
- Compare rotation system results with Full Diagnostic results
- Test with actual database containing YouTube keys
- Verify alert generation logic with various scenarios

### 3. End-to-End Tests
- Run complete rotation cycle and verify no false alerts
- Test with keys in different database locations
- Verify system behavior during actual API failures

## Implementation Plan

### Phase 1: Investigation and Analysis
1. Query actual database to identify where YouTube keys are stored
2. Analyze Full Diagnostic tool logic for key validation
3. Document current vs expected behavior

### Phase 2: Core Implementation
1. Create UnifiedYouTubeKeyDetector class
2. Update AutomatedKeyRotationService to use new detector
3. Add comprehensive logging and error handling

### Phase 3: Validation and Testing
1. Test with actual database data
2. Compare results with Full Diagnostic tool
3. Monitor for false alerts over 24-hour period

### Phase 4: Deployment and Monitoring
1. Deploy to production with enhanced logging
2. Monitor alert frequency and accuracy
3. Fine-tune detection logic based on real-world behavior

## Monitoring and Observability

### Enhanced Logging
```typescript
console.log('🔍 YouTube Key Detection Results:', {
  platformKeys: platformKeysFound,
  customerKeys: customerKeysFound,
  totalActive: activeKeys.length,
  totalDisabled: disabledKeys.length,
  validationResults: validationSummary
});
```

### Health Check Metrics
- Number of active keys detected
- Time taken for key detection
- Validation success rate
- Alert generation frequency
- Comparison with diagnostic results

### Alert Improvements
```typescript
const enhancedAlert = {
  title: 'YouTube API Rotation Status',
  message: `Found ${activeKeys} active keys from ${totalSources} sources. Last diagnostic: ${lastDiagnosticResult}`,
  severity: activeKeys > 0 ? 'info' : 'critical',
  diagnosticData: {
    platformKeys: platformKeyCount,
    customerKeys: customerKeyCount,
    lastValidation: lastValidationTime
  }
};
```

This design ensures the rotation system accurately detects working YouTube API keys and eliminates false alerts while maintaining system reliability and providing detailed observability.