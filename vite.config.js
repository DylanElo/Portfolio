import { defineConfig } from 'vite'
import { resolve } from 'path'

export default defineConfig({
    base: process.env.RAILWAY_PUBLIC_DOMAIN ? '/' : '/Portfolio/',
    build: {
        rollupOptions: {
            input: {
                main: resolve(__dirname, 'index.html'),
                caseStudiesIndex: resolve(__dirname, 'case-studies/index.html'),
                caseOnboarding: resolve(__dirname, 'case-studies/hotel-connectivity-onboarding.html'),
                casePerPersonXml: resolve(__dirname, 'case-studies/per-person-xml-pricing.html'),
                caseTroubleshooting: resolve(__dirname, 'case-studies/connectivity-troubleshooting.html'),
                caseRollout: resolve(__dirname, 'case-studies/multi-property-rollout.html'),
                toolRemarksParser: resolve(__dirname, 'tools/remarks-parser.html'),
                toolBulkRunner: resolve(__dirname, 'tools/bulk-runner.html'),
            },
        },
    },
})
