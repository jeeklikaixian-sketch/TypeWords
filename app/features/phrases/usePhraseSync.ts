import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue'
import { createClient, type Session } from '@supabase/supabase-js'
import { get, update } from 'idb-keyval'
import { record, type Exercise, type Progress } from './progress'

interface Attempt {
  id: string
  user_id: string
  exercise_id: string
  target: Exercise['target']
  mode: Exercise['mode']
  correct: boolean
  clean_review: boolean
  happened_at: string
}

const key = (id: string) => 'typewords-studio:phrase-attempts:v1:' + id

export function usePhraseSync(url: string, publishableKey: string) {
  const enabled = Boolean(url && publishableKey)
  const client = enabled && import.meta.client ? createClient(url, publishableKey, {
    auth: { storageKey: 'typewords-studio:sync-auth' },
  }) : null
  const session = shallowRef<Session | null>(null)
  const rows = ref<Attempt[]>([])
  const status = ref('')
  if (client) {
    const params = new URLSearchParams(location.hash.slice(1))
    const code = params.get('error_code') || new URLSearchParams(location.search).get('error_code')
    if (code || params.has('error')) status.value = code === 'otp_expired'
      ? '登录链接已过期或已使用，请重新申请。' : '登录链接验证失败，请使用最新邮件中的链接。'
  }
  const syncing = ref(false)
  const signedIn = computed(() => !!session.value)
  const progress = computed(() => rows.value.reduce<Progress>((value, row) => record(
    value, { id: row.exercise_id, target: row.target, mode: row.mode }, row.correct, row.clean_review,
  ), {}))

  function sorted(values: Attempt[]) {
    return [...new Map(values.map(row => [row.id, row])).values()].sort(
      (a, b) => Date.parse(a.happened_at) - Date.parse(b.happened_at) || a.id.localeCompare(b.id),
    )
  }

  async function sync() {
    const userId = session.value?.user.id
    if (!client || !userId || syncing.value) return
    syncing.value = true
    try {
      const local = await get<Attempt[]>(key(userId)) ?? []
      if (session.value?.user.id !== userId) return
      const remote: Attempt[] = []
      for (let offset = 0; ; offset += 500) {
        const { data, error } = await client.from('phrase_attempts').select('*')
          .eq('user_id', userId).order('happened_at').order('id').range(offset, offset + 499)
        if (error) throw error
        remote.push(...data)
        if (data.length < 500) break
      }
      if (session.value?.user.id !== userId) return
      const known = new Set(remote.map(row => row.id))
      const pending = local.filter(row => !known.has(row.id))
      for (let offset = 0; offset < pending.length; offset += 500) {
        const { error } = await client.from('phrase_attempts').upsert(pending.slice(offset, offset + 500), {
          onConflict: 'user_id,id', ignoreDuplicates: true,
        })
        if (error) throw error
      }
      let merged: Attempt[] = []
      await update<Attempt[]>(key(userId), old => (merged = sorted([...(old ?? []), ...remote])))
      if (session.value?.user.id === userId) {
        rows.value = merged
        status.value = merged.some(row => !known.has(row.id) && !pending.some(item => item.id === row.id))
          ? '有新记录待同步' : '已同步'
      }
    } catch {
      if (session.value?.user.id === userId) status.value = '同步暂不可用，练习记录已保存在本机'
    } finally {
      syncing.value = false
    }
  }

  async function add(exercise: Exercise, correct: boolean, cleanReview: boolean) {
    const userId = session.value?.user.id
    if (!userId) throw new Error('Missing sync account')
    const row: Attempt = { id: crypto.randomUUID(), user_id: userId, exercise_id: exercise.id,
      target: exercise.target, mode: exercise.mode, correct, clean_review: cleanReview,
      happened_at: new Date().toISOString() }
    let saved: Attempt[] = []
    await update<Attempt[]>(key(userId), old => (saved = sorted([...(old ?? []), row])))
    if (session.value?.user.id === userId) rows.value = saved
    void sync()
  }

  const sending = ref(false)
  const remaining = ref(0)
  const cooldownKey = 'typewords:mail-until:' + url
  let until = 0
  function tick() {
    remaining.value = Math.max(0, Math.ceil((until - Date.now()) / 1000))
  }
  function pause(seconds: number) {
    until = Date.now() + seconds * 1000
    tick()
    try { localStorage.setItem(cooldownKey, String(until)) } catch { /* memory only */ }
  }

  async function login(email: string) {
    if (!client || sending.value || remaining.value || session.value) return
    sending.value = true
    status.value = '正在发送…'
    try {
      const redirect = new URL(location.pathname, location.origin).toString()
      const { error } = await client.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: redirect } })
      if (session.value) return
      if (!error) {
        pause(60)
        status.value = '请打开最新邮件，点「登入」，用本机 Safari 打开。'
      } else if (error.code === 'over_email_send_rate_limit' || /email rate limit/i.test(error.message)) {
        pause(3600)
        status.value = '邮件额度已用完。请先查看最新邮件，如无有效链接，请一小时后再试。'
      } else if (error.status === 429) {
        pause(60)
        status.value = '请求过于频繁，请先查看最新邮件，稍后再试。'
      } else if (error.code === 'email_address_invalid') {
        status.value = '邮件服务不接受此地址，请检查邮箱或联系管理员。'
      } else if (!error.status) {
        status.value = '无法连接登录服务，请检查网络后重试。'
      } else {
        status.value = '邮件未发出，请稍后重试（' + (error.code || error.status) + '）'
      }
    } catch {
      status.value = '无法确认发送结果，请先查看收件箱，再检查网络。'
    } finally {
      sending.value = false
    }
  }

  async function logout() {
    if (!client) return
    await sync()
    const { error } = await client.auth.signOut({ scope: 'local' })
    if (error) status.value = '退出失败，请稍后再试'
  }

  let cleanUp: (() => void) | undefined
  onMounted(() => {
    if (!client) return
    try { until = Number(localStorage.getItem(cooldownKey)) || 0 } catch { /* memory only */ }
    tick()
    const countdown = setInterval(tick, 1000)
    let timer: ReturnType<typeof setTimeout>
    const { data } = client.auth.onAuthStateChange((_event, next) => {
      if (session.value?.user.id !== next?.user.id) rows.value = []
      session.value = next
      clearTimeout(timer)
      if (!next) {
        if (_event === 'SIGNED_OUT') status.value = ''
        return
      }
      const id = next.user.id
      timer = setTimeout(async () => {
        const cached = await get<Attempt[]>(key(id)).catch(() => undefined)
        if (session.value?.user.id !== id) return
        rows.value = sorted([...(cached ?? []), ...rows.value])
        void sync()
      }, 0)
    })
    window.addEventListener('online', sync)
    window.addEventListener('focus', sync)
    const interval = setInterval(sync, 30000)
    cleanUp = () => {
      data.subscription.unsubscribe()
      clearTimeout(timer)
      clearInterval(interval)
      clearInterval(countdown)
      window.removeEventListener('online', sync)
      window.removeEventListener('focus', sync)
    }
  })
  onUnmounted(() => cleanUp?.())
  return { sending, remaining, enabled, signedIn, progress, syncing, status, add, sync, login, logout }
}
