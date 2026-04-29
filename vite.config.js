import { defineConfig } from 'vite'
import fs from 'fs'

const certFile = './certs/localhost.pem'
const keyFile  = './certs/localhost-key.pem'
const hasCerts = fs.existsSync(certFile) && fs.existsSync(keyFile)

export default defineConfig({
  server: {
    host: '0.0.0.0',
    port: 5173,
    ...(hasCerts && {
      https: {
        cert: fs.readFileSync(certFile),
        key:  fs.readFileSync(keyFile),
      },
    }),
  },
})
