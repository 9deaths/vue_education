import { io, type Socket } from 'socket.io-client'
import type {
  CartAction,
  CartItem,
  ClientToServerEvents,
  ServerToClientEvents,
} from '../../shared/cart'

type CartSocket = Socket<ServerToClientEvents, ClientToServerEvents>

let socket: CartSocket | null = null

/** Лениво создаёт соединение с сервером синхронизации корзины. */
function getSocket(): CartSocket {
  if (!socket) {
    socket = io({ path: '/socket.io' }) as CartSocket
    socket.on('connect_error', () => {
      console.warn('Нет связи с сервером синхронизации корзины')
    })
    socket.on('disconnect', (reason) => {
      if (reason !== 'io client disconnect') {
        console.warn('Соединение с сервером синхронизации корзины потеряно')
      }
    })
  }
  return socket
}

/** Отправляет действие над корзиной на сервер для синхронизации вкладок. */
export function sendCartAction(action: CartAction) {
  getSocket().emit('cart:action', action)
}

/** Подписывается на изменения корзины с других вкладок. */
export function onCartState(handler: (items: CartItem[]) => void) {
  const s = getSocket()
  s.on('cart:state', handler)
  return () => {
    s.off('cart:state', handler)
  }
}
