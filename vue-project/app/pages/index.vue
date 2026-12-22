<script setup lang="ts">
import { ref, computed } from 'vue'
import ProductCard from '../components/ProductCard.vue'
import SearchForm from '../components/SearchForm.vue'
import FilterPanel from '../components/FilterPanel.vue'
import { createFilters } from '../composables/useFilters'
import { fetchProducts } from '../utils/graphql'
import type { CatalogProduct } from '../../shared/product'

/** Загружаем товары через GraphQL-запрос. */
const { data, pending, error } = await useAsyncData<CatalogProduct[]>('catalog-products', () =>
  fetchProducts(),
)

/** Массив товаров. */
const products = computed(() => data.value ?? [])

/** Флаг загрузки товаров. */
const loading = pending

/** Текст ошибки загрузки. */
const errorMessage = computed(() =>
  error.value ? getErrorMessage(error.value, 'Не удалось загрузить товары') : null,
)

/** Флаг отображения фильтров. */
const showFilters = ref(false)

/** Строка поиска по названию. */
const searchQuery = ref('')

/** Фильтры товаров. */
const filters = ref(createFilters())

/** Доступные категории, полученные из списка товаров. */
const categories = computed(() => [...new Set(products.value.map((p) => p.category))].sort())

/** Доступные бренды, полученные из списка товаров. */
const brands = computed(() => [...new Set(products.value.map((p) => p.brand))].sort())

/** Отфильтрованные карточки. */
const filteredProducts = computed(() => {
  return products.value.filter((p) => {
    const matchesSearch = p.title.toLowerCase().includes(searchQuery.value.toLowerCase().trim())

    const matchesMin = filters.value.minPrice == null || p.price >= filters.value.minPrice
    const matchesMax = filters.value.maxPrice == null || p.price <= filters.value.maxPrice
    const matchesCategory = !filters.value.category || p.category === filters.value.category
    const matchesBrand = !filters.value.brand || p.brand === filters.value.brand
    const matchesStock = !filters.value.inStock || p.inStock

    return (
      matchesSearch && matchesMin && matchesMax && matchesCategory && matchesBrand && matchesStock
    )
  })
})
</script>

<template>
  <main class="home">
    <div class="home__toolbar">
      <SearchForm v-model:search="searchQuery" class="home__search" />
      <button class="home__toggle" @click="showFilters = !showFilters">
        {{ showFilters ? 'Скрыть фильтры' : 'Показать фильтры' }}
      </button>
    </div>
    <div v-show="showFilters">
      <FilterPanel v-model:filters="filters" :categories="categories" :brands="brands" />
    </div>
    <div v-if="loading" class="home__status">Загрузка…</div>
    <div v-else-if="errorMessage" class="home__status home__status--error">{{ errorMessage }}</div>
    <div v-else-if="filteredProducts.length === 0" class="home__status">Ничего не найдено</div>
    <div v-else class="products">
      <ProductCard v-for="p in filteredProducts" :key="p.id" :product="p" />
    </div>
  </main>
</template>

<style scoped src="./HomePage.css"></style>
