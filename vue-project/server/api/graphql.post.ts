import { buildSchema, graphql } from 'graphql'
import { getProducts } from '../utils/store'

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

const rootValue = {
  products: () => getProducts(),
}

/** Выполняет GraphQL-запрос каталога товаров. */
export default defineEventHandler(async (event) => {
  const body = await readBody<{
    query?: string
    variables?: Record<string, unknown> | null
    operationName?: string | null
  }>(event)

  if (!body?.query || typeof body.query !== 'string') {
    throw createError({ status: 400, message: 'Отсутствует GraphQL-запрос' })
  }

  return graphql({
    schema,
    source: body.query,
    rootValue,
    variableValues: body.variables ?? undefined,
    operationName: body.operationName ?? undefined,
  })
})
