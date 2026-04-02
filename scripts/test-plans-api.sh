#!/bin/bash

# Test script for external plans API
# Usage: bash scripts/test-plans-api.sh

API_URL="http://localhost:3000"

echo "🧪 Testing External Plans API..."
echo "================================"

# Test 1: Get plans (should be empty or have existing plans)
echo ""
echo "Test 1: GET /api/external-plans"
echo "--------------------------------"
curl -X GET "$API_URL/api/external-plans" \
  -H "Cookie: auth_token=test_token" \
  -H "Content-Type: application/json" \
  -v

# Test 2: Import the 8-week curriculum
echo ""
echo ""
echo "Test 2: POST /api/external-plans (import 8-week curriculum)"
echo "-----------------------------------------------------------"

# Read the plan from file
PLAN_DATA=$(cat plans/8-week-curriculum.json)

curl -X POST "$API_URL/api/external-plans" \
  -H "Cookie: auth_token=test_token" \
  -H "Content-Type: application/json" \
  -d "{\"planData\": $PLAN_DATA, \"sourceFile\": \"plans/8-week-curriculum.json\"}" \
  -v

echo ""
echo ""
echo "✅ API tests complete!"
echo "Note: These tests require the app to be running (npm run dev)"
