import express from 'express'
import { graphqlHTTP } from 'express-graphql'
import { buildSchema } from 'graphql'
import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'
import { Server } from 'socket.io'
import {
  applyCartAction,
  type CartItem,
  type ClientToServerEvents,
  type ServerToClientEvents,
} from '../shared/cart'
import { products } from './products'

const schema = buildSchema(`
  type Product {
    id: ID!
    title: String!
    price: Int!
    image: String!
    category: String!
    brand: String!
    rating: Float!
    inStock: Boolean!
  }

  type Query {
    products: [Product!]!
  }
`)

export function startServer(port = 4000) {
  const app = express()
  const httpServer = createServer(app)
  const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer)

  /** Общее состояние корзины. */
  let cart: CartItem[] = []

  app.use(
    '/graphql',
    graphqlHTTP({
      schema,
      rootValue: { products: () => products },
      graphiql: process.env.NODE_ENV !== 'production',
    }),
  )

  io.on('connection', (socket) => {
    socket.emit('cart:state', cart)

    socket.on('cart:action', (action) => {
      cart = applyCartAction(cart, action)
      io.emit('cart:state', cart)
    })
  })

  httpServer.listen(port)
  console.log(`Server started. GraphQL: http://localhost:${port}/graphql`)
  return httpServer
}

const entry = process.argv[1]
if (entry && import.meta.url === pathToFileURL(entry).href) {
  startServer()
}
