<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import type { CatalogProduct } from '../../../shared/product'

definePageMeta({ middleware: 'admin' })

/** Список редактируемых товаров. */
const rows = ref<CatalogProduct[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const savingId = ref<number | null>(null)

/** Загружает товары для админки через REST API. */
async function loadProducts() {
  loading.value = true
  error.value = null
  try {
    rows.value = await $fetch<CatalogProduct[]>('/api/admin/products')
  } catch (e: unknown) {
    error.value = getErrorMessage(e, 'Не удалось загрузить товары')
  } finally {
    loading.value = false
  }
}

/** Обработчик кнопки сохранения строки таблицы. */
function saveRow(row: unknown) {
  return save(row as CatalogProduct)
}

/** Сохраняет изменения товара через REST API. */
async function save(row: CatalogProduct) {
  savingId.value = row.id
  try {
    const updated = await $fetch<CatalogProduct>(`/api/admin/products/${row.id}`, {
      method: 'PATCH',
      body: {
        title: row.title,
        price: row.price,
        category: row.category,
        brand: row.brand,
        rating: row.rating,
        inStock: row.inStock,
      },
    })
    Object.assign(row, updated)
    ElMessage.success(`Товар «${row.title}» сохранён`)
    await refreshNuxtData('catalog-products')
  } catch (e: unknown) {
    ElMessage.error(getErrorMessage(e, 'Не удалось сохранить товар'))
  } finally {
    savingId.value = null
  }
}

onMounted(loadProducts)
</script>

<template>
  <main class="admin">
    <div class="admin__header">
      <h1 class="admin__title">Админка — товары</h1>
      <el-button :loading="loading" @click="loadProducts">Обновить</el-button>
    </div>

    <el-alert
      v-if="error"
      class="admin__alert"
      :title="error"
      type="error"
      :closable="false"
      show-icon
    />

    <el-card shadow="never">
      <el-table v-loading="loading" :data="rows" row-key="id" stripe>
        <el-table-column prop="id" label="ID" width="70" />

        <el-table-column label="Название" min-width="240">
          <template #default="{ row }">
            <el-input v-model="row.title" placeholder="Название товара" />
          </template>
        </el-table-column>

        <el-table-column label="Цена, ₽" width="180">
          <template #default="{ row }">
            <el-input-number v-model="row.price" :min="1" :step="100" controls-position="right" />
          </template>
        </el-table-column>

        <el-table-column label="Категория" width="160">
          <template #default="{ row }">
            <el-input v-model="row.category" placeholder="Категория" />
          </template>
        </el-table-column>

        <el-table-column label="Бренд" width="140">
          <template #default="{ row }">
            <el-input v-model="row.brand" placeholder="Бренд" />
          </template>
        </el-table-column>

        <el-table-column label="Рейтинг" width="150">
          <template #default="{ row }">
            <el-input-number
              v-model="row.rating"
              :min="0"
              :max="5"
              :step="0.1"
              :precision="1"
              controls-position="right"
            />
          </template>
        </el-table-column>

        <el-table-column label="В наличии" width="110">
          <template #default="{ row }">
            <el-switch v-model="row.inStock" />
          </template>
        </el-table-column>

        <el-table-column label="Действия" width="140" fixed="right">
          <template #default="{ row }">
            <el-button
              type="primary"
              :loading="savingId === row.id"
              @click="saveRow(row)"
            >
              Сохранить
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </main>
</template>

<style scoped src="./admin.css"></style>
