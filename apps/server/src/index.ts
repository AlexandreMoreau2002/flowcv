import { serve } from '@hono/node-server'
import { createApp } from './http/app'
import { config } from './config'

serve({ fetch: createApp().fetch, hostname: config.host, port: config.port })
console.log(`flowcv server listening on http://localhost:${config.port}`)
