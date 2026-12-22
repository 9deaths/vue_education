import { defineWebSocketHandler } from 'h3'
import type { CartClientMessage, CartServerMessage } from '../../../../shared/cart'
import type { CartPeer } from '../../../utils/store'
import {
  applyCartActionForUser,
  broadcastCart,
  getCart,
  getPeerEmail,
  registerPeer,
  unregisterPeer,
} from '../../../utils/store'
import { sanitizeCartAction } from '../../../utils/cartActions'

/** WebSocket-соединение с заголовками запроса и возможностью отправки сообщений. */
type SessionPeer = Parameters<typeof requireUserSession>[0] & CartPeer

/** Промисы регистрации peer по сессии (одна попытка на соединение). */
const peerRegistrations = new WeakMap<SessionPeer, Promise<string>>()
/** Закрытые peer, которых нельзя регистрировать после завершения авторизации. */
const closedPeers = new WeakSet<CartPeer>()

/** Регистрирует peer по сессии один раз и сохраняет порядок обработки сообщений. */
function ensurePeerRegistered(peer: SessionPeer): Promise<string> {
  const existing = peerRegistrations.get(peer)
  if (existing) return existing

  const registration = requireUserSession(peer)
    .then(({ user }) => {
      if (closedPeers.has(peer)) {
        throw new Error('WebSocket peer is already closed')
      }
      registerPeer(user.email, peer)
      return user.email
    })
    .catch((error: unknown) => {
      if (peerRegistrations.get(peer) === registration) {
        peerRegistrations.delete(peer)
      }
      throw error
    })

  peerRegistrations.set(peer, registration)
  return registration
}

/** Безопасно отправляет сообщение peer, игнорируя уже закрытое соединение. */
function sendToPeer(peer: CartPeer, message: CartServerMessage): void {
  try {
    peer.send(JSON.stringify(message))
  } catch {
    // Соединение уже закрыто.
  }
}

/** Закрывает соединение с кодом ошибки авторизации. */
function closeUnauthorized(peer: { close(code?: number, reason?: string): void }): void {
  try {
    peer.close(4001, 'Unauthorized')
  } catch {
    // Соединение уже закрыто.
  }
}

export default defineWebSocketHandler({
  /** Проверяет авторизацию до upgrade соединения. */
  async upgrade(request) {
    await requireUserSession(request)
  },

  /** Регистрирует peer и отправляет текущее состояние корзины. */
  async open(peer) {
    try {
      const email = await ensurePeerRegistered(peer)
      sendToPeer(peer, { type: 'cart:state', items: getCart(email) })
    } catch {
      closeUnauthorized(peer)
    }
  },

  /** Валидирует действие, применяет его к корзине и рассылает новое состояние. */
  async message(peer, message) {
    let email = getPeerEmail(peer)
    if (!email) {
      try {
        email = await ensurePeerRegistered(peer)
      } catch {
        closeUnauthorized(peer)
        return
      }
    }

    try {
      const data = message.json<CartClientMessage>()
      if (data?.type !== 'cart:action') return

      const action = sanitizeCartAction(data.action)
      if (!action) {
        sendToPeer(peer, { type: 'cart:error', message: 'Некорректное действие корзины' })
        return
      }

      const items = applyCartActionForUser(email, action)
      broadcastCart(email, items)
    } catch {
      sendToPeer(peer, { type: 'cart:error', message: 'Некорректное сообщение корзины' })
    }
  },

  /** Удаляет peer из рассылки при закрытии соединения. */
  close(peer) {
    closedPeers.add(peer)
    peerRegistrations.delete(peer)
    unregisterPeer(peer)
  },
})
