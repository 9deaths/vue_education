import type { CatalogProduct } from '../../shared/product'

/** GraphQL-запрос списка товаров каталога. */
const PRODUCTS_QUERY = `
  query Products {
    products {
      id
      title
      price
      image
      category
      brand
      rating
      inStock
    }
  }
`

/** Ответ GraphQL-сервера на запрос списка товаров. */
interface ProductsResponse {
  data?: { products: CatalogProduct[] } | null
  errors?: { message: string }[]
}

/** Загружает список товаров через GraphQL-запрос. */
export async function fetchProducts(): Promise<CatalogProduct[]> {
  const res = await fetch('/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: PRODUCTS_QUERY }),
  })

  if (!res.ok) {
    throw new Error('Не удалось загрузить товары')
  }

  const json = (await res.json()) as ProductsResponse
  if (json.errors?.length) {
    throw new Error(json.errors[0]?.message ?? 'Ошибка GraphQL-запроса')
  }

  return (json.data?.products ?? []).map((p) => ({ ...p, id: Number(p.id) }))
}
