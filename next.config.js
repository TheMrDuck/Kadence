/** @type {import('next').NextConfig} */
const path = require('path')

const nextConfig = {
    reactStrictMode: true,
    poweredByHeader: false,
    productionBrowserSourceMaps: false,
    modularizeImports: {
        '@mui/icons-material': {
            transform: '@mui/icons-material/{{member}}',
        },
    },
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
