/**
 * LAN 公開時の簡易ゲート。
 * KURASHI_USER / KURASHI_PASS が設定されているときだけ、localhost 以外からの
 * アクセスに Basic 認証を要求する（同じ Wi-Fi の他人に家計データを見せないため）。
 */
import { getHeader, getRequestURL, setResponseHeader } from 'h3'

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|::1)$/

export default defineEventHandler((event) => {
  const user = process.env.KURASHI_USER
  const pass = process.env.KURASHI_PASS
  if (!user || !pass) return

  const host = (getHeader(event, 'host') || '').split(':')[0] ?? ''
  if (LOCAL.test(host)) return

  const path = getRequestURL(event).pathname
  if (path.startsWith('/_nuxt') || path.startsWith('/__nuxt')) return

  const auth = getHeader(event, 'authorization') || ''
  if (auth.startsWith('Basic ')) {
    const [u, p] = Buffer.from(auth.slice(6), 'base64').toString('utf8').split(':')
    if (u === user && p === pass) return
  }

  setResponseHeader(event, 'WWW-Authenticate', 'Basic realm="Kurashi", charset="UTF-8"')
  throw createError({ statusCode: 401, statusMessage: 'Unauthorized' })
})
