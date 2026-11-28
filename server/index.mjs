import 'dotenv/config'
import { createServer } from 'node:http'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fetchLinkedInCandidate } from './linkedin.mjs'

const port = Number(process.env.PORT || 3001)
const appOrigin = process.env.APP_ORIGIN || 'http://localhost:5173'
const appBasePath = (process.env.APP_BASE_PATH || '').replace(/\/$/, '')
const clientId = process.env.LINKEDIN_CLIENT_ID || ''
const clientSecret = process.env.LINKEDIN_CLIENT_SECRET || ''
const redirectUri = process.env.LINKEDIN_REDIRECT_URI || `${appOrigin}${appBasePath}/api/linkedin/callback`
const scope = process.env.LINKEDIN_SCOPE || 'r_dma_portability_self_serve'
const importStore = new Map()
const RATE_WINDOW_MS = 60_000
const RATE_LIMIT = 10
const rateLimits = new Map()

const sendJson = (response, status, body) => {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  response.end(JSON.stringify(body))
}

const redirect = (response, location) => {
  response.writeHead(302, { Location: location, 'Cache-Control': 'no-store' })
  response.end()
}

const getCookie = (request, name) => {
  const cookies = Object.fromEntries(
    (request.headers.cookie ?? '').split(';').map((cookie) => cookie.trim().split('=')),
  )
  return cookies[name] ?? ''
}

const sameValue = (left, right) => {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  return a.length === b.length && timingSafeEqual(a, b)
}

const isAllowedOrigin = (request) => {
  const origin = request.headers.origin
  return !origin || origin === appOrigin
}

const rateLimited = (request) => {
  const key = request.socket.remoteAddress ?? 'unknown'
  const now = Date.now()
  const existing = rateLimits.get(key)
  if (!existing || existing.expiresAt <= now) {
    rateLimits.set(key, { count: 1, expiresAt: now + RATE_WINDOW_MS })
    return false
  }
  existing.count += 1
  return existing.count > RATE_LIMIT
}

const configured = () => Boolean(clientId && clientSecret)

const serveStatic = (request, response) => {
  const root = fileURLToPath(new URL('../dist', import.meta.url))
  const requestPath = decodeURIComponent(new URL(request.url, appOrigin).pathname)
  const pathname = appBasePath && requestPath.startsWith(`${appBasePath}/`)
    ? requestPath.slice(appBasePath.length)
    : requestPath
  const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '')
  const candidate = normalize(join(root, relativePath))
  if (!candidate.startsWith(root)) {
    response.writeHead(403)
    response.end('Forbidden')
    return
  }

  const file = existsSync(candidate) && statSync(candidate).isFile() ? candidate : join(root, 'index.html')
  if (!existsSync(file)) {
    response.writeHead(404)
    response.end('Build the frontend with pnpm build first.')
    return
  }

  const types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
  }
  response.writeHead(200, {
    'Content-Type': types[extname(file)] ?? 'application/octet-stream',
    'Cache-Control': file.endsWith('index.html') ? 'no-store' : 'public, max-age=3600',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  })
  response.end(readFileSync(file))
}

const exchangeCode = async (code) => {
  const response = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
    }),
  })
  if (!response.ok) throw new Error(`LinkedIn token exchange failed with ${response.status}`)
  const body = await response.json()
  if (!body.access_token) throw new Error('LinkedIn returned no access token')
  return body.access_token
}

setInterval(() => {
  const now = Date.now()
  for (const [key, entry] of importStore) {
    if (entry.expiresAt <= now) importStore.delete(key)
  }
}, 60_000).unref()

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, appOrigin)
    const routePath = appBasePath && url.pathname.startsWith(`${appBasePath}/`)
      ? url.pathname.slice(appBasePath.length)
      : url.pathname

    if (routePath === '/api/linkedin/status' && request.method === 'GET') {
      if (!isAllowedOrigin(request)) return sendJson(response, 403, { error: 'Origin not allowed' })
      return sendJson(response, 200, {
        configured: configured(),
        regionRequirement: 'EEA or Switzerland',
        scope,
      })
    }

    if (routePath === '/api/linkedin/auth' && request.method === 'GET') {
      if (!configured()) return sendJson(response, 503, { error: 'LinkedIn import is not configured' })
      if (rateLimited(request)) return sendJson(response, 429, { error: 'Too many import attempts' })

      const state = randomBytes(24).toString('hex')
      const authorizationUrl = new URL('https://www.linkedin.com/oauth/v2/authorization')
      authorizationUrl.search = new URLSearchParams({
        response_type: 'code',
        client_id: clientId,
        redirect_uri: redirectUri,
        state,
        scope,
      }).toString()
      const secure = new URL(redirectUri).protocol === 'https:' ? '; Secure' : ''
      response.setHeader('Set-Cookie', `linkedin_oauth_state=${state}; HttpOnly; SameSite=Lax; Path=/; Max-Age=600${secure}`)
      return redirect(response, authorizationUrl.toString())
    }

    if (routePath === '/api/linkedin/callback' && request.method === 'GET') {
      const state = url.searchParams.get('state') ?? ''
      const expectedState = getCookie(request, 'linkedin_oauth_state')
      if (!expectedState || !state || !sameValue(state, expectedState)) {
        return redirect(response, `${appOrigin}${appBasePath}/?linkedinImportError=state`)
      }
      if (url.searchParams.get('error')) {
        return redirect(response, `${appOrigin}${appBasePath}/?linkedinImportError=${encodeURIComponent(url.searchParams.get('error') ?? 'oauth')}`)
      }

      const code = url.searchParams.get('code')
      if (!code) return redirect(response, `${appOrigin}${appBasePath}/?linkedinImportError=missing_code`)

      const token = await exchangeCode(code)
      const candidate = await fetchLinkedInCandidate(token)
      const importId = randomBytes(24).toString('hex')
      importStore.set(importId, { candidate, expiresAt: Date.now() + 5 * 60_000 })
      response.setHeader('Set-Cookie', 'linkedin_oauth_state=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0')
      return redirect(response, `${appOrigin}${appBasePath}/?linkedinImport=${importId}`)
    }

    if (routePath.startsWith('/api/linkedin/import/') && request.method === 'GET') {
      if (!isAllowedOrigin(request)) return sendJson(response, 403, { error: 'Origin not allowed' })
      const importId = routePath.split('/').pop() ?? ''
      const entry = importStore.get(importId)
      if (!entry || entry.expiresAt <= Date.now()) {
        importStore.delete(importId)
        return sendJson(response, 410, { error: 'Import preview expired' })
      }
      importStore.delete(importId)
      return sendJson(response, 200, { candidate: entry.candidate })
    }

    return serveStatic(request, response)
  } catch (error) {
    console.error('LinkedIn import server error', error instanceof Error ? error.message : 'Unknown error')
    if (request.url?.startsWith('/api/')) return sendJson(response, 500, { error: 'LinkedIn import failed' })
    response.writeHead(500)
    response.end('Internal server error')
  }
})

server.listen(port, '127.0.0.1', () => {
  console.log(`Free CV server listening on http://127.0.0.1:${port}`)
})
