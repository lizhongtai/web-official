export interface XmasApiEnvelope<T = unknown> {
  code: number
  message?: string
  data: T
}

export interface XmasUser {
  id?: number | string
  email: string
  name: string
}

export interface XmasAuthResult {
  token: string
  user: XmasUser
}

export interface XmasLookupResult {
  exists: boolean
  name: string | null
}

export interface XmasCreateCardPayload {
  recipientEmail: string
  treeIndex: number
  wishText: string
  isAnonymous: boolean
}

export interface XmasCreateCardResult {
  code: string
  shareUrl: string
  isAnonymous: boolean
}

export interface XmasCardDetail {
  code: string
  treeIndex: number
  wishText: string
  isAnonymous: boolean
  senderName: string | null
  senderEmail: string | null
  createdAt: string
}

const COOKIE_MAX_AGE = 60 * 60 * 24 * 30 // 30 days

export function useXmasApi() {
  const config = useRuntimeConfig()
  const apiBase = String(config.public.apiBase || 'https://api.grettway.com').replace(/\/+$/, '')

  const tokenCookie = useCookie<string | null>('xmas_token', {
    maxAge: COOKIE_MAX_AGE,
    sameSite: 'lax',
    path: '/'
  })

  const userCookie = useCookie<XmasUser | null>('xmas_user', {
    maxAge: COOKIE_MAX_AGE,
    sameSite: 'lax',
    path: '/',
    default: () => null
  })

  function unwrapEnvelope<T>(res: XmasApiEnvelope<T> | null | undefined): T {
    if (!res || typeof res !== 'object') {
      throw new Error('服务器返回格式异常，请稍后重试')
    }
    if (res.code !== 0 && res.code !== 200) {
      throw new Error(res.message || `请求失败（错误码 ${res.code}）`)
    }
    return res.data
  }

  async function request<T>(
    path: string,
    options: {
      method?: 'GET' | 'POST'
      body?: Record<string, unknown>
      query?: Record<string, string>
      auth?: boolean
    } = {}
  ): Promise<T> {
    const headers: Record<string, string> = {}
    if (options.auth && tokenCookie.value) {
      headers['X-Xmas-Token'] = tokenCookie.value
    }

    try {
      const res = await $fetch<XmasApiEnvelope<T>>(`${apiBase}${path}`, {
        method: options.method || 'GET',
        body: options.body,
        query: options.query,
        headers
      })
      return unwrapEnvelope(res)
    } catch (err: any) {
      if (err?.data && typeof err.data === 'object' && 'message' in err.data) {
        throw new Error(String(err.data.message || '请求失败，请稍后重试'))
      }
      if (err instanceof Error) {
        throw err
      }
      throw new Error('网络连接失败，请稍后重试')
    }
  }

  /**
   * 1. 发送邮箱验证码
   * POST /api/xmas/send-code
   */
  async function sendCode(email: string): Promise<{ sent?: boolean } | null> {
    return await request<{ sent?: boolean } | null>('/api/xmas/send-code', {
      method: 'POST',
      body: { email: email.trim() }
    })
  }

  /**
   * 2. 注册 / 登录一体化认证
   * POST /api/xmas/auth
   */
  async function authLogin(email: string, name: string, code: string): Promise<XmasAuthResult> {
    const data = await request<XmasAuthResult>('/api/xmas/auth', {
      method: 'POST',
      body: {
        email: email.trim(),
        name: name.trim(),
        code: code.trim()
      }
    })
    if (data?.token) {
      tokenCookie.value = data.token
    }
    if (data?.user) {
      userCookie.value = data.user
    }
    return data
  }

  /**
   * 3. 获取当前登录用户信息
   * GET /api/xmas/me
   */
  async function fetchMe(): Promise<XmasUser | null> {
    if (!tokenCookie.value) {
      userCookie.value = null
      return null
    }
    try {
      const user = await request<XmasUser>('/api/xmas/me', {
        method: 'GET',
        auth: true
      })
      userCookie.value = user
      return user
    } catch {
      tokenCookie.value = null
      userCookie.value = null
      return null
    }
  }

  /**
   * 4. 查询收件人邮箱是否已注册
   * GET /api/xmas/users/lookup?email=...
   */
  async function lookupUser(email: string): Promise<XmasLookupResult> {
    return await request<XmasLookupResult>('/api/xmas/users/lookup', {
      method: 'GET',
      query: { email: email.trim() }
    })
  }

  /**
   * 5. 创建并邮件发送 2026 圣诞贺卡
   * POST /api/xmas/cards
   */
  async function createCard(payload: XmasCreateCardPayload): Promise<XmasCreateCardResult> {
    return await request<XmasCreateCardResult>('/api/xmas/cards', {
      method: 'POST',
      auth: true,
      body: {
        recipientEmail: payload.recipientEmail.trim(),
        treeIndex: payload.treeIndex,
        wishText: payload.wishText.trim(),
        isAnonymous: Boolean(payload.isAnonymous)
      }
    })
  }

  /**
   * 6. 通过短码获取圣诞贺卡详情（支持 SSR）
   * GET /api/xmas/cards/:code
   */
  async function fetchCard(code: string): Promise<XmasCardDetail> {
    const safeCode = encodeURIComponent(String(code || '').trim())
    return await request<XmasCardDetail>(`/api/xmas/cards/${safeCode}`, {
      method: 'GET'
    })
  }

  function logout() {
    tokenCookie.value = null
    userCookie.value = null
  }

  return {
    token: tokenCookie,
    user: userCookie,
    sendCode,
    authLogin,
    fetchMe,
    lookupUser,
    createCard,
    fetchCard,
    logout
  }
}
