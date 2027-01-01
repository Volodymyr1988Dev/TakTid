<script setup lang="ts">
import { onMounted, reactive, ref, computed } from 'vue';

import { useMaterialCatalogStore } from '../stores/materialCatalog.store';

import type {
  AdminMaterialCatalogItem,
  CreateMaterialCatalogItemDto,
} from '../types/MaterialCatalog';

import { useI18n } from 'vue-i18n';
import { useToast } from '../components/composables/useToast';
import { useRouter } from 'vue-router';

const router = useRouter();
const { t } = useI18n();
const catalogStore = useMaterialCatalogStore();
const toast = useToast();

const editingId = ref<string | null>(null);
const saving = ref(false);

const unitOptions = computed(() => [
  { label: t('units.piece'), value: 'units.piece' },
  { label: t('units.meter'), value: 'units.meter' },
  { label: t('units.squareMeter'), value: 'units.squareMeter' },
  { label: t('units.pack'), value: 'units.pack' },
  { label: t('units.tube'), value: 'units.tube' },
  { label: t('units.bucket'), value: 'units.bucket' },
  { label: t('units.roll'), value: 'units.roll' },
  { label: t('units.kilogram'), value: 'units.kilogram' },
  { label: t('units.liter'), value: 'units.liter' },
  { label: t('units.hour'), value: 'units.hour' },
]);

// Форма додавання нового матеріалу
const form = reactive({
  label: '',
  unitKey: 'units.piece',
  category: '',
  price: null as number | null,
  isActive: true,
  sortOrder: 0,
});

// Окрема форма редагування матеріалу в списку
const editForm = reactive({
  label: '',
  unitKey: 'units.piece',
  category: '',
  price: null as number | null,
  isActive: true,
  sortOrder: 0,
});

function resetForm() {
  form.label = '';
  form.unitKey = 'units.piece';
  form.category = '';
  form.price = null;
  form.isActive = true;
  form.sortOrder = catalogStore.adminItems.length;
}

function startEdit(item: AdminMaterialCatalogItem) {
  editingId.value = item.id;

  editForm.label = item.label;
  editForm.unitKey = item.unitKey;
  editForm.category = item.category ?? '';
  editForm.price = item.price;
  editForm.isActive = item.isActive;
  editForm.sortOrder = item.sortOrder;
}

function cancelEdit() {
  editingId.value = null;
}

function goBack() {
  router.back();
}

function validatePrice(price: number | null): boolean {
  if (
    price !== null &&
    (!Number.isFinite(price) || price < 0)
  ) {
    toast.error(t('materialCatalog.invalidPrice'));
    return false;
  }

  return true;
}

async function save() {
  if (saving.value) return;

  const label = form.label.trim();

  if (!label) {
    toast.error(t('materialCatalog.nameRequired'));
    return;
  }

  if (!validatePrice(form.price)) return;

  const payload: CreateMaterialCatalogItemDto = {
    label,
    unitKey: form.unitKey,
    category: form.category.trim() || null,
    price: form.price,
    isActive: form.isActive,
    sortOrder: form.sortOrder,
  };

  saving.value = true;

  try {
    await catalogStore.create(payload);

    resetForm();
    toast.success(t('materialCatalog.saved'));
  } catch (error: any) {
    const message =
      error?.response?.data?.message ??
      t('materialCatalog.saveError');

    toast.error(
      Array.isArray(message) ? message.join('\n') : message,
    );
  } finally {
    saving.value = false;
  }
}

async function saveEdit(item: AdminMaterialCatalogItem) {
  if (saving.value) return;

  const label = editForm.label.trim();

  if (!label) {
    toast.error(t('materialCatalog.nameRequired'));
    return;
  }

  if (!validatePrice(editForm.price)) return;

  const payload: CreateMaterialCatalogItemDto = {
    label,
    unitKey: editForm.unitKey,
    category: editForm.category.trim() || null,
    price: editForm.price,
    isActive: editForm.isActive,

    // Порядок не змінюємо під час редагування.
    sortOrder: item.sortOrder,
  };

  saving.value = true;

  try {
    await catalogStore.update(item.id, payload);

    editingId.value = null;
    toast.success(t('materialCatalog.saved'));
  } catch (error: any) {
    const message =
      error?.response?.data?.message ??
      t('materialCatalog.saveError');

    toast.error(
      Array.isArray(message) ? message.join('\n') : message,
    );
  } finally {
    saving.value = false;
  }
}

async function toggleActive(item: AdminMaterialCatalogItem) {
  if (saving.value) return;

  try {
    await catalogStore.update(item.id, {
      isActive: !item.isActive,
    });

    toast.success(t('common.updated'));
  } catch {
    toast.error(t('materialCatalog.statusError'));
  }
}

onMounted(async () => {
  try {
    await catalogStore.loadForAdmin();
  } catch {
    toast.error(t('materialCatalog.loadError'));
  } finally {
    resetForm();
  }
});
</script>

<template>
  <section class="catalog-admin">
    <h2>{{ t('materialCatalog.title') }}</h2>
    <button type="button" @click="goBack">
      {{ t('common.back') }}
    </button>

    <form 
      ref="catalogFormRef"
      class="catalog-form" 
      @submit.prevent="save"
    >
      <h3>
        {{ editingId ? t('materialCatalog.editMaterial') : t('materialCatalog.addMaterial') }}
      </h3>

      <label>
        {{ t('materialCatalog.materialName') }}
        <input
          v-model="form.label"
          type="text"
          maxlength="200"
          required
        />
      </label>

      <label>
        {{ t('materialCatalog.unit') }}
        <select v-model="form.unitKey">
          <option
            v-for="unit in unitOptions"
            :key="unit.value"
            :value="unit.value"
          >
            {{ unit.label }}
          </option>
        </select>
      </label>

      <label>
        {{ t('materialCatalog.category') }}
        <input
          v-model="form.category"
          type="text"
          maxlength="100"
          :placeholder="t('materialCatalog.categoryPlaceholder')"
        />
      </label>

      <label>
        {{ t('materialCatalog.globalPrice') }}
        <input
          v-model.number="form.price"
          type="number"
          min="0"
          step="0.01"
          :placeholder="t('materialCatalog.noPriceConfigured')"
        />
      </label>
      <!--
      <label>
        {{ t('materialCatalog.sortOrder') }}
        <input
          v-model.number="form.sortOrder"
          type="number"
          min="0"
          step="1"
        />
      </label>-->

      <label class="active-control">
        <input
          v-model="form.isActive"
          type="checkbox"
        />
        {{ t('materialCatalog.active') }}
      </label>
      <!--
      <p v-if="errorMessage" class="error">
        {{ errorMessage }}
      </p>-->

      <div class="form-actions">
        <button type="submit" :disabled="saving">
          {{ saving ? t('materialCatalog.saving') : t('materialCatalog.saveMaterial') }}
        </button>

        <button
          v-if="editingId"
          type="button"
          @click="resetForm"
        >
          {{ t('common.cancel') }}
        </button>
      </div>
    </form>

    <div v-if="catalogStore.isAdminLoading">
      {{ t('materialCatalog.loading') }}
    </div>

    <div v-else class="catalog-list">
      <div
        v-for="item in catalogStore.adminItems"
        :key="item.id"
        class="catalog-item"
        :class="{ 'is-editing': editingId === item.id }"
      >
        <!-- Режим редагування вибраного матеріалу -->
        <template v-if="editingId === item.id">
          <div class="catalog-edit-form">
            <h3>{{ t('materialCatalog.editMaterial') }}</h3>

            <label>
              {{ t('materialCatalog.materialName') }}
              <input
                v-model="editForm.label"
                type="text"
                maxlength="200"
                required
              />
            </label>

            <label>
              {{ t('materialCatalog.unit') }}
              <select v-model="editForm.unitKey">
                <option
                  v-for="unit in unitOptions"
                  :key="unit.value"
                  :value="unit.value"
                >
                  {{ unit.label }}
                </option>
              </select>
            </label>

            <label>
              {{ t('materialCatalog.category') }}
              <input
                v-model="editForm.category"
                type="text"
                maxlength="100"
                :placeholder="t('materialCatalog.categoryPlaceholder')"
              />
            </label>

            <label>
              {{ t('materialCatalog.globalPrice') }}
              <input
                v-model.number="editForm.price"
                type="number"
                min="0"
                step="0.01"
                :placeholder="t('materialCatalog.noPriceConfigured')"
              />
            </label>

            <label class="active-control">
              <input
                v-model="editForm.isActive"
                type="checkbox"
              />
              {{ t('materialCatalog.active') }}
            </label>

            <small class="material-key">
              {{ item.materialKey }}
            </small>

            <div class="form-actions">
              <button
                type="button"
                :disabled="saving"
                @click="saveEdit(item)"
              >
                {{ saving
                  ? t('materialCatalog.saving')
                  : t('materialCatalog.saveMaterial')
                }}
              </button>

              <button
                type="button"
                :disabled="saving"
                @click="cancelEdit"
              >
                {{ t('common.cancel') }}
              </button>
            </div>
          </div>
        </template>

        <!-- Звичайний режим перегляду -->
        <template v-else>
          <div class="catalog-item-info">
            <strong>{{ item.label }}</strong>

            <small>
              {{ item.materialKey }} · {{ item.unitKey }}
            </small>

            <small>
              {{ item.category || t('materialCatalog.noCategory') }}
            </small>

            <strong>
              {{
                item.price === null
                  ? t('materialCatalog.noPriceConfigured')
                  : `${Number(item.price).toFixed(2)} SEK`
              }}
            </strong>

            <span :class="item.isActive ? 'active' : 'inactive'">
              {{ item.isActive
                ? t('materialCatalog.active')
                : t('materialCatalog.inactive')
              }}
            </span>
          </div>

          <div class="catalog-item-actions">
            <button
              type="button"
              :disabled="saving || editingId !== null"
              @click="startEdit(item)"
            >
              {{ t('materialCatalog.edit') }}
            </button>

            <button
              type="button"
              :disabled="saving || editingId !== null"
              @click="toggleActive(item)"
            >
              {{ item.isActive
                ? t('materialCatalog.deactivate')
                : t('materialCatalog.activate')
              }}
            </button>
          </div>
        </template>
      </div>
    </div>
  </section>
</template>

<style scoped>
.catalog-admin {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 12px;
}

.catalog-form {
  display: grid;
  gap: 12px;
  padding: 16px;
  border: 1px solid #d1d5db;
  border-radius: 10px;
  scroll-margin-top: 20px;
}

.catalog-form label {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 13px;
}

.catalog-form input,
.catalog-form select {
  width: 100%;
  min-height: 38px;
  padding: 7px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
}

.catalog-form .active-control {
  flex-direction: row;
  align-items: center;
}

.active-control input {
  width: auto;
  min-height: auto;
}

.form-actions,
.catalog-item-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.catalog-admin button {
  padding: 8px 12px;
  border: 0;
  border-radius: 6px;
  cursor: pointer;
}

.catalog-admin button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.catalog-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.catalog-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
}

.catalog-item-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.catalog-item-info small {
  color: #64748b;
  overflow-wrap: anywhere;
}

.active {
  color: #15803d;
}

.inactive,
.error {
  color: #dc2626;
}
.catalog-edit-form {
  display: grid;
  width: 100%;
  gap: 12px;
}

.catalog-edit-form h3 {
  margin: 0;
}

.catalog-edit-form label {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 13px;
}

.catalog-edit-form input,
.catalog-edit-form select {
  width: 100%;
  min-height: 38px;
  padding: 7px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
}

.catalog-edit-form .active-control {
  flex-direction: row;
  align-items: center;
}

.catalog-edit-form .active-control input {
  width: auto;
  min-height: auto;
}

.catalog-item.is-editing {
  align-items: stretch;
}

.material-key {
  color: #64748b;
  overflow-wrap: anywhere;
}

@media (max-width: 600px) {
  .catalog-item {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
