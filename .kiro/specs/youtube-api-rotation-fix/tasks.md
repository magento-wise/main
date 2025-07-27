# Implementation Plan

- [x] 1. Database Investigation and Analysis
  - Query the actual database to identify where YouTube API keys are stored
  - Analyze the Full Diagnostic tool's key validation logic
  - Document the current database schema and key storage patterns
  - _Requirements: 1.1, 2.1, 2.2_

- [ ] 2. Create UnifiedYouTubeKeyDetector Service
  - [x] 2.1 Create the base UnifiedYouTubeKeyDetector class
    - Write TypeScript class with methods for multi-source key detection
    - Implement getAllWorkingKeys() method to query multiple database sources
    - Add proper TypeScript interfaces for YouTubeKeySource
    - _Requirements: 1.1, 2.1_

  - [x] 2.2 Implement multi-source database querying
    - Add logic to query platform_api_keys table with multiple provider variants
    - Add logic to query customers table for youtube_api_key field
    - Implement proper error handling for database query failures
    - _Requirements: 2.1, 2.2, 4.2_

  - [x] 2.3 Add key validation and status mapping
    - Implement validateKey() method using same logic as Full Diagnostic
    - Create status mapping logic to normalize different status formats
    - Add getKeyStatus() method for individual key validation
    - _Requirements: 1.3, 2.3, 5.2_

- [ ] 3. Update AutomatedKeyRotationService
  - [x] 3.1 Replace getAllYouTubeKeys() method
    - Update method to use UnifiedYouTubeKeyDetector instead of direct database query
    - Maintain backward compatibility with existing ApiKeyStatus interface
    - Add comprehensive logging for debugging
    - _Requirements: 1.1, 4.1_

  - [x] 3.2 Enhance getRotationStatus() method
    - Update to use new key detection logic
    - Add detailed logging of key counts and sources
    - Implement false alert prevention logic
    - _Requirements: 1.4, 3.1, 4.1_

- [ ] 4. Implement Diagnostic Alignment
  - [x] 4.1 Create DiagnosticAlignment module
    - Analyze Full Diagnostic tool's validation logic
    - Create validateKeyUsingDiagnosticLogic() method
    - Implement compareRotationWithDiagnostic() for consistency checking
    - _Requirements: 5.1, 5.2, 5.3_

  - [x] 4.2 Add validation consistency checks
    - Ensure rotation system uses identical validation criteria as diagnostic tool
    - Add logging to compare results between both systems
    - Implement alerts when systems report different results
    - _Requirements: 5.1, 5.3, 5.4_

- [ ] 5. Enhance Error Handling and Logging
  - [x] 5.1 Add comprehensive logging throughout the system
    - Add detailed logs for database queries and results
    - Log key validation attempts and results
    - Add performance timing logs for debugging
    - _Requirements: 4.1, 4.3_

  - [x] 5.2 Implement robust error handling
    - Add try-catch blocks with specific error messages
    - Implement fallback mechanisms for database failures
    - Add retry logic for transient failures
    - _Requirements: 4.2, 4.4_

  - [x] 5.3 Update SystemHealthMonitor alert logic
    - Modify alert generation to use enhanced key detection
    - Add diagnostic information to alert messages
    - Implement alert cooldown to prevent spam
    - _Requirements: 1.4, 3.2, 4.4_

- [ ] 6. Testing and Validation
  - [x] 6.1 Create unit tests for UnifiedYouTubeKeyDetector
    - Write tests for multi-source key detection
    - Test status mapping with various input formats
    - Test error handling and edge cases
    - _Requirements: 1.1, 2.3_

  - [x] 6.2 Create integration tests
    - Test complete rotation cycle with real database data
    - Compare rotation system results with Full Diagnostic results
    - Test alert generation under various scenarios
    - _Requirements: 3.1, 5.3_

  - [x] 6.3 Perform end-to-end validation
    - Run system for 24 hours to verify no false alerts
    - Monitor key detection accuracy and performance
    - Validate consistency between rotation and diagnostic systems
    - _Requirements: 3.3, 5.4_

- [ ] 7. Deployment and Monitoring
  - [ ] 7.1 Deploy enhanced rotation system
    - Deploy updated AutomatedKeyRotationService with enhanced logging
    - Update SystemHealthMonitor with improved alert logic
    - Monitor system behavior in production environment
    - _Requirements: 3.2, 4.1_

  - [ ] 7.2 Implement monitoring and observability
    - Add metrics for key detection accuracy and performance
    - Create dashboards for monitoring rotation system health
    - Set up alerts for actual system failures vs false positives
    - _Requirements: 4.1, 4.4_

- [ ] 8. Documentation and Cleanup
  - [x] 8.1 Update system documentation
    - Document new UnifiedYouTubeKeyDetector usage
    - Update troubleshooting guides with new logging information
    - Create runbook for investigating rotation issues
    - _Requirements: 4.4_

  - [ ] 8.2 Clean up deprecated code
    - Remove old direct database query logic
    - Clean up unused imports and methods
    - Update TypeScript types and interfaces
    - _Requirements: 2.4_