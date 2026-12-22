import type { CatalogProduct } from '../../shared/product'
import type { CartAction, CartItem } from '../../shared/cart'
import type { UserRole } from '../../shared/auth'
import { applyCartAction } from '../../shared/cart'

/** Сохранённый пользователь (в оперативной памяти). */
export interface StoredUser {
  email: string
  name: string
  passwordHash: string
  role: UserRole
}

/** Минимальный интерфейс WebSocket-соединения для рассылки состояния корзины. */
export interface CartPeer {
  send(data: string): unknown
}

interface ShopState {
  users: Map<string, StoredUser>
  carts: Map<string, CartItem[]>
  products: CatalogProduct[]
  peers: Map<string, Set<CartPeer>>
  peerEmails: WeakMap<object, string>
  adminSeeded: boolean
}

/** Возвращает начальный каталог товаров. */
const initialState = (): CatalogProduct[] => [
  {
    id: 1,
    title: 'Смартфон Galaxy X',
    price: 49990,
    image: '/img/Galaxy.jpg',
    category: 'Смартфоны',
    brand: 'Samsung',
    rating: 4.5,
    inStock: true,
  },
  {
    id: 2,
    title: 'Смартфон iPhone 15',
    price: 89990,
    image: '/img/Iphone.jpg',
    category: 'Смартфоны',
    brand: 'Apple',
    rating: 4.8,
    inStock: true,
  },
  {
    id: 3,
    title: 'Наушники AirPods Pro',
    price: 24990,
    image: '/img/AplleAirPods.jpg',
    category: 'Наушники',
    brand: 'Apple',
    rating: 4.7,
    inStock: true,
  },
  {
    id: 4,
    title: 'Наушники Sony WH-1000',
    price: 32990,
    image: '/img/SonyWh100.jpg',
    category: 'Наушники',
    brand: 'Sony',
    rating: 4.6,
    inStock: false,
  },
  {
    id: 5,
    title: 'Ноутбук MacBook Air',
    price: 119990,
    image: '/img/MacBook.png',
    category: 'Ноутбуки',
    brand: 'Apple',
    rating: 4.9,
    inStock: true,
  },
  {
    id: 6,
    title: 'Ноутбук Lenovo IdeaPad',
    price: 54990,
    image: '/img/LenovoIdeaPad.jpg',
    category: 'Ноутбуки',
    brand: 'Lenovo',
    rating: 4.2,
    inStock: true,
  },
  {
    id: 7,
    title: 'Умные часы Apple Watch',
    price: 34990,
    image: '/img/AppleWatch.jpg',
    category: 'Часы',
    brand: 'Apple',
    rating: 4.7,
    inStock: true,
  },
  {
    id: 8,
    title: 'Планшет iPad Pro',
    price: 99990,
    image: '/img/AplleIpad.jpg',
    category: 'Планшеты',
    brand: 'Apple',
    rating: 4.8,
    inStock: false,
  },
]

/** Создаёт пустое состояние хранилища в оперативной памяти. */
function createState(): ShopState {
  return {
    users: new Map(),
    carts: new Map(),
    products: initialState(),
    peers: new Map(),
    peerEmails: new WeakMap(),
    adminSeeded: false,
  }
}

const globalKey = '__nuxt_shop_state__'
const globalStore = globalThis as typeof globalThis & { [globalKey]?: ShopState }
const state = (globalStore[globalKey] ??= createState())

/** Нормализует email к нижнему регистру. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

/** Возвращает роль пользователя по email. */
export function roleForEmail(email: string): UserRole {
  const config = useRuntimeConfig()
  return normalizeEmail(email) === normalizeEmail(config.adminEmail) ? 'admin' : 'user'
}

/** Возвращает список товаров каталога (мутируемый массив в памяти сервера). */
export function getProducts(): CatalogProduct[] {
  return state.products
}

/** Возвращает товар по идентификатору. */
export function findProduct(id: number): CatalogProduct | undefined {
  return state.products.find((p) => p.id === id)
}

/** Обновляет поля товара в памяти сервера. */
export function updateProduct(
  id: number,
  patch: Partial<Omit<CatalogProduct, 'id' | 'image'>>,
): CatalogProduct | undefined {
  const product = findProduct(id)
  if (!product) return undefined
  Object.assign(product, patch)
  return product
}

/** Находит пользователя по email. */
export function findUserByEmail(email: string): StoredUser | undefined {
  return state.users.get(normalizeEmail(email))
}

/** Создаёт пользователя в памяти сервера. */
export function createUser(input: { email: string; name: string; passwordHash: string }): StoredUser {
  const email = normalizeEmail(input.email)
  const user: StoredUser = {
    email,
    name: input.name,
    passwordHash: input.passwordHash,
    role: roleForEmail(email),
  }
  state.users.set(email, user)
  return user
}

/** Создаёт встроенную учётную запись администратора, если её ещё нет. */
export async function ensureAdminSeeded(): Promise<void> {
  if (state.adminSeeded) return
  const config = useRuntimeConfig()
  const email = normalizeEmail(config.adminEmail)
  if (!state.users.has(email)) {
    const passwordHash = await hashPassword(config.adminPassword)
    state.users.set(email, {
      email,
      name: config.adminName,
      passwordHash,
      role: 'admin',
    })
  }
  state.adminSeeded = true
}

/** Возвращает корзину пользователя. */
export function getCart(email: string): CartItem[] {
  return state.carts.get(normalizeEmail(email)) ?? []
}

/** Сохраняет корзину пользователя. */
export function setCart(email: string, items: CartItem[]): void {
  state.carts.set(normalizeEmail(email), items)
}

/** Применяет действие к корзине пользователя и сохраняет результат. */
export function applyCartActionForUser(email: string, action: CartAction): CartItem[] {
  const next = applyCartAction(getCart(email), action)
  setCart(email, next)
  return next
}

/** Регистрирует WebSocket-соединение пользователя для рассылки корзины. */
export function registerPeer(email: string, peer: CartPeer): void {
  const key = normalizeEmail(email)
  let set = state.peers.get(key)
  if (!set) {
    set = new Set()
    state.peers.set(key, set)
  }
  set.add(peer)
  state.peerEmails.set(peer, key)
}

/** Удаляет WebSocket-соединение из рассылки. */
export function unregisterPeer(peer: CartPeer): void {
  const key = state.peerEmails.get(peer)
  if (!key) return
  state.peerEmails.delete(peer)
  const set = state.peers.get(key)
  if (!set) return
  set.delete(peer)
  if (set.size === 0) state.peers.delete(key)
}

/** Возвращает email пользователя, которому принадлежит соединение. */
export function getPeerEmail(peer: CartPeer): string | undefined {
  return state.peerEmails.get(peer)
}

/** Отправляет состояние корзины всем открытым вкладкам пользователя. */
export function broadcastCart(email: string, items: CartItem[]): void {
  const key = normalizeEmail(email)
  const peers = state.peers.get(key)
  if (!peers) return
  const payload = JSON.stringify({ type: 'cart:state', items })
  for (const peer of peers) {
    try {
      peer.send(payload)
    } catch {
      peers.delete(peer)
    }
  }
}
