/** @type {import('next').NextConfig} */
const path = require('path')

const nextConfig = {
    reactStrictMode: true,
    poweredByHeader: false,
    modularizeImports: {
        '@mui/icons-material': {
            transform: '@mui/icons-material/{{member}}',
        },
    },
    // Request size limits - prevent abuse from oversized payloads
    experimental: {
        serverActions: {
            bodySizeLimit: '5mb',
        },
    },
    turbopack: {
        root: path.resolve(__dirname),
    },
}

module.exports = nextConfig
