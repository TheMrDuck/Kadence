const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const BASE_URL = 'http://localhost:3000';

async function deepSecurityAndFeatureTest() {
  console.log('=== Starting Deep Security & Feature Test ===');
  
  // 1. Create two separate users for ownership testing
  const user1Email = `user1_${Date.now()}@example.com`;
  const user2Email = `user2_${Date.now()}@example.com`;
  const password = 'Password123!';

  // Helper to register via API
  async function registerUser(email, name) {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name })
    });
    const setCookie = res.headers.get('set-cookie') || '';
    const tokenMatch = setCookie.match(/auth_token=([^;]+)/);
    const token = tokenMatch ? tokenMatch[1] : '';
    const data = await res.json();
    return { token, user: data.user, cookieHeader: `auth_token=${token}` };
  }

  const u1 = await registerUser(user1Email, 'User One');
  const u2 = await registerUser(user2Email, 'User Two');
  console.log('Registered User 1:', u1.user?.id);
  console.log('Registered User 2:', u2.user?.id);

  const report = [];

  // 2. Test Page Creation & Isolation
  console.log('\n--- Testing Page Creation & Isolation ---');
  const createPageRes = await fetch(`${BASE_URL}/api/journal/pages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Cookie': u1.cookieHeader },
    body: JSON.stringify({ title: 'User 1 Private Page', type: 'freeform' })
  });
  const u1PageData = await createPageRes.json();
  const u1PageId = u1PageData.data?.id;
  console.log('User 1 Page created:', u1PageId);

  // User 2 tries to GET User 1's page
  const u2GetU1Page = await fetch(`${BASE_URL}/api/journal/pages/${u1PageId}`, {
    headers: { 'Cookie': u2.cookieHeader }
  });
  report.push({
    test: 'Cross-User Page Access (GET)',
    status: u2GetU1Page.status === 404 ? 'PASS' : 'FAIL',
    detail: `HTTP Status: ${u2GetU1Page.status}`
  });

  // User 2 tries to ADD element to User 1's page
  const u2AddEl = await fetch(`${BASE_URL}/api/journal/pages/${u1PageId}/elements`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Cookie': u2.cookieHeader },
    body: JSON.stringify({
      type: 'text',
      x: 0, y: 0, width: 100, height: 50,
      content: { type: 'text', text: 'hacked', fontSize: 16, fontWeight: 'normal', fontStyle: 'normal', color: '#000000' }
    })
  });
  report.push({
    test: 'Cross-User Element Injection (POST)',
    status: u2AddEl.status === 404 ? 'PASS' : 'FAIL',
    detail: `HTTP Status: ${u2AddEl.status}`
  });

  // User 1 adds element
  const u1AddEl = await fetch(`${BASE_URL}/api/journal/pages/${u1PageId}/elements`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Cookie': u1.cookieHeader },
    body: JSON.stringify({
      type: 'text',
      x: 10, y: 20, width: 200, height: 40,
      content: { type: 'text', text: 'Hello Safe Text', fontSize: 16, fontWeight: 'normal', fontStyle: 'normal', color: '#000000' }
    })
  });
  const u1ElData = await u1AddEl.json();
  const u1ElId = u1ElData.data?.id;

  // User 2 tries to DELETE User 1's element
  const u2DelEl = await fetch(`${BASE_URL}/api/journal/pages/${u1PageId}/elements/${u1ElId}`, {
    method: 'DELETE',
    headers: { 'Cookie': u2.cookieHeader }
  });
  report.push({
    test: 'Cross-User Element Delete (DELETE)',
    status: u2DelEl.status === 404 ? 'PASS' : 'FAIL',
    detail: `HTTP Status: ${u2DelEl.status}`
  });

  // 3. Test Image Upload & Security
  console.log('\n--- Testing Image Upload & Security ---');
  
  // Test SVG upload (MUST be rejected)
  const svgContent = '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>';
  const svgBlob = new Blob([svgContent], { type: 'image/svg+xml' });
  const svgFormData = new FormData();
  svgFormData.append('file', svgBlob, 'malicious.svg');

  const svgRes = await fetch(`${BASE_URL}/api/journal/images`, {
    method: 'POST',
    headers: { 'Cookie': u1.cookieHeader },
    body: svgFormData
  });
  report.push({
    test: 'Reject SVG Upload',
    status: svgRes.status === 400 ? 'PASS' : 'FAIL',
    detail: `HTTP Status: ${svgRes.status}`
  });

  // Test Spoofed MIME (JPG extension but SVG content)
  const spoofFormData = new FormData();
  spoofFormData.append('file', new Blob([svgContent], { type: 'image/jpeg' }), 'fake.jpg');
  const spoofRes = await fetch(`${BASE_URL}/api/journal/images`, {
    method: 'POST',
    headers: { 'Cookie': u1.cookieHeader },
    body: spoofFormData
  });
  report.push({
    test: 'Reject Spoofed MIME Image (Content Sniffing)',
    status: spoofRes.status === 400 ? 'PASS' : 'FAIL',
    detail: `HTTP Status: ${spoofRes.status}`
  });

  // Test Valid PNG Upload
  // Create a minimal 1x1 PNG buffer
  const png1x1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  const validFormData = new FormData();
  validFormData.append('file', new Blob([png1x1], { type: 'image/png' }), 'test.png');
  const validRes = await fetch(`${BASE_URL}/api/journal/images`, {
    method: 'POST',
    headers: { 'Cookie': u1.cookieHeader },
    body: validFormData
  });
  const validData = await validRes.json();
  console.log('Image upload response:', validRes.status, validData);
  report.push({
    test: 'Valid PNG Upload',
    status: validRes.status === 201 ? 'PASS' : 'FAIL',
    detail: `HTTP Status: ${validRes.status}, data: ${JSON.stringify(validData)}`
  });

  // Test Image Retrieval URL
  if (validData.data?.url) {
    const imageUrl = `${BASE_URL}${validData.data.url}`;
    const getImageU1 = await fetch(imageUrl, { headers: { 'Cookie': u1.cookieHeader } });
    report.push({
      test: 'Owner Image Retrieval',
      status: getImageU1.status === 200 ? 'PASS' : 'FAIL',
      detail: `URL: ${imageUrl}, HTTP Status: ${getImageU1.status}`
    });

    // Test Cross-User Image Retrieval (User 2 should NOT access User 1's image)
    const getImageU2 = await fetch(imageUrl, { headers: { 'Cookie': u2.cookieHeader } });
    report.push({
      test: 'Cross-User Image Isolation',
      status: getImageU2.status === 403 || getImageU2.status === 404 ? 'PASS' : 'FAIL',
      detail: `User 2 HTTP Status: ${getImageU2.status}`
    });
  }

  // 4. Test Locking Behavior
  console.log('\n--- Testing Locking API Behavior ---');
  // Lock User 1's element
  const lockRes = await fetch(`${BASE_URL}/api/journal/pages/${u1PageId}/elements/${u1ElId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'Cookie': u1.cookieHeader },
    body: JSON.stringify({ locked: true })
  });
  report.push({
    test: 'Lock Element (PATCH locked: true)',
    status: lockRes.status === 200 ? 'PASS' : 'FAIL',
    detail: `HTTP Status: ${lockRes.status}`
  });

  // Try to modify locked element coordinates
  const moveLockedRes = await fetch(`${BASE_URL}/api/journal/pages/${u1PageId}/elements/${u1ElId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'Cookie': u1.cookieHeader },
    body: JSON.stringify({ x: 500, y: 500 })
  });
  report.push({
    test: 'Reject Mutation of Locked Element',
    status: moveLockedRes.status === 403 ? 'PASS' : 'FAIL',
    detail: `HTTP Status: ${moveLockedRes.status}`
  });

  // Try to delete locked element
  const delLockedRes = await fetch(`${BASE_URL}/api/journal/pages/${u1PageId}/elements/${u1ElId}`, {
    method: 'DELETE',
    headers: { 'Cookie': u1.cookieHeader }
  });
  report.push({
    test: 'Reject Delete of Locked Element',
    status: delLockedRes.status === 403 ? 'PASS' : 'FAIL',
    detail: `HTTP Status: ${delLockedRes.status}`
  });

  // Unlock element
  const unlockRes = await fetch(`${BASE_URL}/api/journal/pages/${u1PageId}/elements/${u1ElId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'Cookie': u1.cookieHeader },
    body: JSON.stringify({ locked: false })
  });
  report.push({
    test: 'Unlock Element (PATCH locked: false)',
    status: unlockRes.status === 200 ? 'PASS' : 'FAIL',
    detail: `HTTP Status: ${unlockRes.status}`
  });

  console.log('\n=== Deep Security & Feature Test Report ===');
  console.table(report);
}

deepSecurityAndFeatureTest().catch(console.error);
