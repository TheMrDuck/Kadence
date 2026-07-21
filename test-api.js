const http = require('http')

// First, let's test without auth to see the error
const options = {
  hostname: 'localhost',
  port: 3456,
  path: '/api/weekly-plan',
  method: 'GET',
}

const req = http.request(options, (res) => {
  let data = ''
  res.on('data', (chunk) => data += chunk)
  res.on('end', () => {
    console.log('Status:', res.statusCode)
    console.log('Body:', data)
  })
})

req.on('error', (e) => console.error('Error:', e.message))
req.end()
