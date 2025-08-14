#!/usr/bin/env bash
set -euo pipefail
: "${PROJECT:?}" "${ORG:?}" "${VID:?}" "${ANON:?}" "${EDGE_TOKEN:?}"

base="https://${PROJECT}.supabase.co/functions/v1"
echo "Project: $PROJECT  Org: $ORG  Vid: $VID"

echo "1) upsert-master (admin)…"
curl -sS -X POST "$base/youtube-upsert-master" \
  -H "Authorization: Bearer $ANON" \
  -H "x-edge-admin-token: $EDGE_TOKEN" \
  -H "Content-Type: application/json" \
  --data-binary "{\"video_id\":\"$VID\",\"channel_id\":\"org:$ORG\",\"title\":\"health check via script\"}" | jq .

echo "2) transcripts (GET w/ admin -> expect override if exists)…"
curl -sS "$base/youtube-transcripts?orgId=$ORG&videoId=$VID&lang=en" \
  -H "Authorization: Bearer $ANON" \
  -H "x-edge-admin-token: $EDGE_TOKEN" | jq .

echo "3) transcripts (GET no admin -> expect master/404)…"
curl -sS "$base/youtube-transcripts?orgId=$ORG&videoId=$VID&lang=en" \
  -H "Authorization: Bearer $ANON" | jq .

echo "4) org-videos (GET)…"
curl -sS "$base/youtube-org-videos?orgId=$ORG&limit=3" \
  -H "Authorization: Bearer $ANON" | jq .

echo "5) transcripts (DELETE override)…"
curl -sS -X DELETE "$base/youtube-transcripts/override" \
  -H "Authorization: Bearer $ANON" \
  -H "x-edge-admin-token: $EDGE_TOKEN" \
  -H "Content-Type: application/json" \
  --data-binary "{\"organization_id\":\"$ORG\",\"video_id\":\"$VID\",\"language\":\"en\"}" | jq .
