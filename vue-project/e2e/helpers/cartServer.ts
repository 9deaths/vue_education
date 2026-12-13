import { io, type Socket } from 'socket.io-client'
import type { ClientToServerEvents, ServerToClientEvents } from '../../shared/cart'

/** Адрес сервера синхронизации. */
const SERVER_URL = process.env.CART_SERVER_URL ?? 'http://localhost:4000'

/** Очищает общую корзину на сервере. */
export async function clearServerCart() {
  const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(SERVER_URL)

  const emptyState = new Promise<void>((resolve) => {
    socket.on('cart:state', (state) => {
      if (state.length === 0) resolve()
    })
  })

  await new Promise<void>((resolve) => socket.once('connect', () => resolve()))
  socket.emit('cart:action', { actionType: 'clear' })
  await emptyState
  socket.close()
}
