import { ref, type Ref } from 'vue'
import type {
  CartAction,
  CartClientMessage,
  CartItem,
  CartServerMessage,
} from '../../shared/cart'

/** Задержка перед переподключением WebSocket, мс. */
const RECONNECT_DELAY = 1500
/** Максимальный размер очереди действий до подключения. */
const MAX_PENDING_ACTIONS = 100
/** Число неудачных подключений до проверки сессии. */
const PREOPEN_FAILURES_BEFORE_SESSION_CHECK = 2

/** Обработчики событий синхронизации корзины. */
export interface CartSocketOptions {
  /** Вызывается при ошибке действия корзины (требуется пересинхронизация). */
  onError?: () => void
  /** Вызывается, когда сервер отклонил сессию WebSocket. */
  onUnauthorized?: () => void
}

/** Состояние и методы WebSocket-синхронизации корзины. */
export interface CartSocketApi {
  /** Открыто ли WebSocket-соединение. */
  connected: Ref<boolean>
  /** Запланировано ли переподключение. */
  reconnecting: Ref<boolean>
  /** Подключает WebSocket и подписывается на состояние корзины. */
  connect: (onState: (items: CartItem[]) => void, options?: CartSocketOptions) => void
  /** Закрывает соединение и сбрасывает очередь действий. */
  disconnect: () => void
  /** Отправляет действие на сервер или ставит его в очередь до подключения. */
  sendAction: (action: CartAction) => void
}

const connected = ref(false)
const reconnecting = ref(false)
const pending = ref<CartAction[]>([])
let socket: WebSocket | null = null
let stateHandler: ((items: CartItem[]) => void) | null = null
let handlers: CartSocketOptions = {}
let reconnectTimer: ReturnType<typeof setTimeout> | null = null
let preOpenFailures = 0
let unauthorizedNotified = false
let active = false

/** Формирует адрес WebSocket корзины. */
function buildUrl(): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${proto}//${window.location.host}/api/cart/ws`
}

/** Отправляет действие в открытый сокет и сообщает об успехе. */
function sendMessage(action: CartAction): boolean {
  if (!socket || socket.readyState !== WebSocket.OPEN) return false
  try {
    const message: CartClientMessage = { type: 'cart:action', action }
    socket.send(JSON.stringify(message))
    return true
  } catch {
    return false
  }
}

/** Отправляет накопленные действия после установки соединения. */
function flushPending() {
  if (!socket || socket.readyState !== WebSocket.OPEN) return
  const actions = pending.value
  pending.value = []
  for (let i = 0; i < actions.length; i += 1) {
    const action = actions[i]
    if (!action || !sendMessage(action)) {
      pending.value = actions.slice(i)
      return
    }
  }
}

/** Планирует переподключение через фиксированную задержку. */
function scheduleReconnect() {
  if (!active || reconnectTimer) return
  reconnecting.value = true
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null
    openSocket()
  }, RECONNECT_DELAY)
}

/** Уведомляет приложение об отказе авторизации WebSocket. */
function notifyUnauthorized() {
  handlers.onUnauthorized?.()
}

/** Учитывает неудачную попытку подключения и при необходимости проверяет сессию. */
function handlePreOpenFailure() {
  preOpenFailures += 1
  if (preOpenFailures >= PREOPEN_FAILURES_BEFORE_SESSION_CHECK) {
    preOpenFailures = 0
    if (!unauthorizedNotified) {
      unauthorizedNotified = true
      notifyUnauthorized()
    }
  }
}

/** Открывает WebSocket-соединение. */
function openSocket() {
  if (!active || typeof window === 'undefined') return
  if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
    return
  }

  connected.value = false
  let ws: WebSocket
  try {
    ws = new WebSocket(buildUrl())
  } catch {
    handlePreOpenFailure()
    scheduleReconnect()
    return
  }
  socket = ws
  let opened = false

  ws.onopen = () => {
    if (socket !== ws) return
    opened = true
    preOpenFailures = 0
    unauthorizedNotified = false
    connected.value = true
    reconnecting.value = false
    flushPending()
  }

  ws.onmessage = (event) => {
    if (socket !== ws) return
    try {
      const message = JSON.parse(String(event.data)) as CartServerMessage
      if (message.type === 'cart:state') {
        stateHandler?.(message.items)
      } else if (message.type === 'cart:error') {
        handlers.onError?.()
      }
    } catch {
      // Игнорируем некорректные сообщения сервера.
    }
  }

  ws.onclose = (event) => {
    if (socket !== ws) return
    socket = null
    connected.value = false
    if (!active) {
      reconnecting.value = false
      return
    }
    if (event.code === 4001) {
      preOpenFailures = 0
      if (!handlers.onUnauthorized) {
        active = false
        pending.value = []
        reconnecting.value = false
        return
      }
      if (!unauthorizedNotified) {
        unauthorizedNotified = true
        notifyUnauthorized()
      }
    } else if (!opened) {
      handlePreOpenFailure()
    }
    scheduleReconnect()
  }

  ws.onerror = () => {
    ws.close()
  }
}

/** Подключает WebSocket корзины и подписывается на состояние. */
function connect(onState: (items: CartItem[]) => void, options: CartSocketOptions = {}) {
  stateHandler = onState
  handlers = { ...options }
  if (reconnectTimer) {
    clearTimeout(reconnectTimer)
    reconnectTimer = null
  }
  preOpenFailures = 0
  unauthorizedNotified = false
  active = true
  reconnecting.value = false
  openSocket()
}

/** Закрывает соединение и сбрасывает очередь действий. */
function disconnect() {
  active = false
  connected.value = false
  reconnecting.value = false
  pending.value = []
  preOpenFailures = 0
  unauthorizedNotified = false
  stateHandler = null
  handlers = {}
  if (reconnectTimer) {
    clearTimeout(reconnectTimer)
    reconnectTimer = null
  }
  if (socket) {
    const current = socket
    socket = null
    current.close()
  }
}

/** Отправляет действие над корзиной на сервер (или ставит в очередь до подключения). */
function sendAction(action: CartAction) {
  if (typeof window === 'undefined') return
  if (sendMessage(action)) return
  if (active) {
    if (pending.value.length < MAX_PENDING_ACTIONS) {
      pending.value.push(action)
    }
    openSocket()
  }
}

/** Предоставляет доступ к WebSocket-синхронизации корзины. */
export function useCartSocket(): CartSocketApi {
  return {
    connected,
    reconnecting,
    connect,
    disconnect,
    sendAction,
  }
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    disconnect()
  })
}
