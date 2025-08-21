#!/bin/bash

# Test script for admin override functionality
# Usage: ./test-admin-override.sh <VIDEO_ID>

if [ $# -eq 0 ]; then
    echo "Usage: $0 <VIDEO_ID>"
    echo "Example: $0 Zi_XLOBDo_Y"
    exit 1
fi

VID="$1"
PROJECT="kwouztrxlpqynyzsxutq"
ORG="543ee13b-2aee-46c0-bfde-c3ec127f6af0"
ANON="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k"
EDGE_TOKEN="0c68449deca279f6d52577788fc1d19e269497beb02678b4620046c5b4c458a3"

echo "Testing admin override for video: $VID"
echo "Organization: $ORG"
echo ""

# Test 1: Create organization override (admin path)
echo "1) Creating organization override..."
curl -sS -X PUT "https://${PROJECT}.supabase.co/functions/v1/youtube-transcripts/override" \
  -H "Authorization: Bearer ${ANON}" \
  -H "x-edge-admin-token: ${EDGE_TOKEN}" \
  -H "Content-Type: application/json" \
  --data-binary "{\"organization_id\":\"${ORG}\",\"video_id\":\"${VID}\",\"language\":\"en\",\"transcript\":\"(ORG OVERRIDE) seeded from CLI - $(date)\",\"confidence\":0.99}" | jq .

echo ""
echo "2) Fetching transcript to verify override..."
curl -sS "https://${PROJECT}.supabase.co/functions/v1/youtube-transcripts?orgId=${ORG}&videoId=${VID}&lang=en" \
  -H "Authorization: Bearer ${ANON}" | jq .

echo ""
echo "Test completed!"
