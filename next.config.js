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
    turbopack: {
        root: path.resolve(__dirname),
    },
}

module.exports = nextConfig
