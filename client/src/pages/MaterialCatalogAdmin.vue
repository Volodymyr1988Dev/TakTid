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
const showCreateForm = ref(false);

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
  showCreateForm.value = false;
  resetForm();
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
  editForm.label = '';
  editForm.unitKey = 'units.piece';
  editForm.category = '';
  editForm.price = null;
  editForm.isActive = true;
  editForm.sortOrder = 0;
}

function toggleCreateForm() {
  if (editingId.value !== null || saving.value) return;

  if (showCreateForm.value) {
    cancelCreate();
    return;
  }

  resetForm();
  showCreateForm.value = true;
}

function cancelCreate() {
  resetForm();
  showCreateForm.value = false;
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
    showCreateForm.value = false;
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
    <!-- Заголовок сторінки та навігація -->
    <header class="catalog-header">
      <button
        type="button"
        class="back-button"
        @click="goBack"
      >
        <span class="back-arrow" aria-hidden="true">←</span>
        {{ t('common.back') }}
      </button>

      <div class="catalog-heading">
        <h2>{{ t('materialCatalog.title') }}</h2>
        <p>{{ t('materialCatalog.description') }}</p>
      </div>

      <button
        type="button"
        class="add-button"
        :disabled="saving || editingId !== null"
        :aria-expanded="showCreateForm"
        @click="toggleCreateForm"
      >
        <span aria-hidden="true">
          {{ showCreateForm ? '−' : '+' }}
        </span>
        {{
          showCreateForm
            ? t('common.cancel')
            : t('materialCatalog.addMaterial')
        }}
      </button>
    </header>

    <!-- Форма створення матеріалу -->
    <form
      v-if="showCreateForm"
      class="catalog-form"
      @submit.prevent="save"
    >
      <h3>{{ t('materialCatalog.addMaterial') }}</h3>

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

      <label class="active-control">
        <input
          v-model="form.isActive"
          type="checkbox"
        />
        {{ t('materialCatalog.active') }}
      </label>

      <div class="form-actions">
        <button
          type="submit"
          :disabled="saving"
        >
          {{
            saving
              ? t('materialCatalog.saving')
              : t('materialCatalog.saveMaterial')
          }}
        </button>

        <button
          type="button"
          class="secondary-button"
          :disabled="saving"
          @click="cancelCreate"
        >
          {{ t('common.cancel') }}
        </button>
      </div>
    </form>

    <!-- Завантаження каталогу -->
    <div v-if="catalogStore.isAdminLoading" class="catalog-loading">
      {{ t('materialCatalog.loading') }}
    </div>

    <!-- Список матеріалів -->
    <div
      v-else
      class="catalog-list"
    >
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

            <!-- Ключ залишається незмінним -->
            <small class="material-key">
              {{ item.materialKey }}
            </small>

            <div class="form-actions">
              <button
                type="button"
                :disabled="saving"
                @click="saveEdit(item)"
              >
                {{
                  saving
                    ? t('materialCatalog.saving')
                    : t('materialCatalog.saveMaterial')
                }}
              </button>

              <button
                type="button"
                class="secondary-button"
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
            <strong class="material-name">{{ item.label }}</strong>

            <small>
              {{ item.materialKey }} · {{ item.unitKey }}
            </small>

            <small>
              {{ item.category || t('materialCatalog.noCategory') }}
            </small>

            <strong class="material-price">
              {{
                item.price === null
                  ? t('materialCatalog.noPriceConfigured')
                  : `${Number(item.price).toFixed(2)} SEK`
              }}
            </strong>

            <span :class="item.isActive ? 'active' : 'inactive'">
              {{
                item.isActive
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
              class="secondary-button"
              :disabled="saving || editingId !== null"
              @click="toggleActive(item)"
            >
              {{
                item.isActive
                  ? t('materialCatalog.deactivate')
                  : t('materialCatalog.activate')
              }}
            </button>
          </div>
        </template>
      </div>

      <p
        v-if="!catalogStore.adminItems.length"
        class="catalog-empty"
      >
        {{ t('materialCatalog.empty') }}
      </p>
    </div>
  </section>
</template>

<style scoped>
.catalog-admin {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 16px;
  max-width: 1100px;
  width: 100%;
  margin: 0 auto;
}

/* Заголовок */
.catalog-header {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 18px;
}

.catalog-heading {
  min-width: 0;
}

.catalog-heading h2 {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
}

.catalog-heading p {
  margin: 6px 0 0;
  color: #78716c;
  font-size: 14px;
}

/* Кнопка назад */
.back-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 40px;
  padding: 8px 14px;
  color: #57534e;
  background: #f5f2ed;
  border: 1px solid #e7e1d8 !important;
  border-radius: 9px;
  font-weight: 500;
  white-space: nowrap;
}

.back-arrow {
  font-size: 20px;
  line-height: 1;
  transition: transform 0.2s ease;
}

.back-button:hover .back-arrow {
  transform: translateX(-3px);
}

/* Кнопка додавання */
.add-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 42px;
  padding: 9px 16px;
  color: #ffffff;
  background: #2563eb; /*#526b5b;*/
  border-radius: 9px;
  font-weight: 600;
  white-space: nowrap;
}

.add-button span {
  font-size: 20px;
  line-height: 1;
}

.add-button:hover:not(:disabled) {
  background: #1d4ed8;
}

/* Форма */
.catalog-form,
.catalog-edit-form {
  display: grid;
  gap: 14px;
  padding: 20px;
  background: #faf8f4;
  border: 1px solid #e8e1d7;
  border-radius: 12px;
}

.catalog-form h3,
.catalog-edit-form h3 {
  margin: 0 0 4px;
  color: #292524;
  font-size: 18px;
}

.catalog-form label,
.catalog-edit-form label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: #44403c;
  font-size: 13px;
  font-weight: 500;
}

.catalog-form input,
.catalog-form select,
.catalog-edit-form input,
.catalog-edit-form select {
  box-sizing: border-box;
  width: 100%;
  min-height: 40px;
  padding: 8px 10px;
  color: #292524;
  background: #ffffff;
  border: 1px solid #d6d3d1;
  border-radius: 7px;
  font: inherit;
}

.catalog-form input:focus,
.catalog-form select:focus,
.catalog-edit-form input:focus,
.catalog-edit-form select:focus {
  outline: none;
  border-color: #8a9b8d;
  box-shadow: 0 0 0 3px rgb(138 155 141 / 15%);
}

.catalog-form .active-control,
.catalog-edit-form .active-control {
  flex-direction: row;
  align-items: center;
  gap: 9px;
}

.active-control input {
  width: auto;
  min-height: auto;
  accent-color: #526b5b;
}

/* Картки */
.catalog-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.catalog-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  min-width: 0;
  padding: 16px;
  background: #f8f6f1;
  border: 1px solid #e9e3d9;
  border-radius: 11px;
  transition:
    background 0.2s ease,
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.catalog-item:hover {
  background: #f5f1e9;
  border-color: #dcd3c5;
}

.catalog-item.is-editing {
  grid-column: 1 / -1;
  align-items: stretch;
  background: #fbf9f5;
  border-color: #a7b5a8;
  box-shadow: 0 0 0 2px rgb(138 155 141 / 10%);
}

.catalog-item-info {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.material-name {
  color: #292524;
  font-size: 15px;
}

.catalog-item-info small,
.material-key {
  color: #78716c;
  font-size: 12px;
  overflow-wrap: anywhere;
}

.material-price {
  margin-top: 3px;
  color: #44403c;
}

.active {
  color: #3f7352;
  font-size: 13px;
  font-weight: 600;
}

.inactive {
  color: #b4534b;
  font-size: 13px;
  font-weight: 600;
}

/* Кнопки */
.form-actions,
.catalog-item-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.catalog-admin button {
  padding: 9px 13px;
  border: 1px solid transparent;
  border-radius: 8px;
  cursor: pointer;
  transition:
    background 0.2s ease,
    border-color 0.2s ease,
    opacity 0.2s ease;
}

.catalog-admin button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.form-actions button[type='submit'],
.catalog-item-actions button:first-child {
  color: #ffffff;
  background: #2563eb; /*#526b5b;*/
}

.form-actions button[type='submit']:hover:not(:disabled),
.catalog-item-actions button:first-child:hover:not(:disabled) {
  background: #1d4ed8;
}
.catalog-admin button:active:not(:disabled) {
  transform: translateY(1px);
}

.catalog-admin button:focus-visible {
  outline: 3px solid rgb(37 99 235 / 25%);
  outline-offset: 2px;
}
.secondary-button {
  color: #57534e;
  background: #eeeae3;
  border-color: #e2dbd0 !important;
}

.secondary-button:hover:not(:disabled) {
  background: #e5dfd5;
}

.catalog-empty,
.catalog-loading {
  padding: 20px;
  color: #78716c;
  text-align: center;
}

/* Мобільні пристрої */
@media (max-width: 700px) {
  .catalog-admin {
    padding: 12px;
    gap: 16px;
  }

  .catalog-header {
    grid-template-columns: 1fr auto;
    gap: 12px;
  }

  .catalog-heading {
    grid-column: 1 / -1;
    grid-row: 1;
  }

  .back-button {
    grid-column: 1;
    grid-row: 2;
    justify-self: start;
  }

  .add-button {
    grid-column: 2;
    grid-row: 2;
  }

  .catalog-heading h2 {
    font-size: 21px;
  }

  .catalog-list {
    grid-template-columns: 1fr;
  }

  .catalog-item {
    align-items: flex-start;
    flex-direction: column;
  }

  .catalog-item-actions {
    width: 100%;
  }

  .catalog-item-actions button {
    flex: 1;
  }

  .catalog-form,
  .catalog-edit-form {
    padding: 14px;
  }
}

@media (max-width: 380px) {
  .back-button,
  .add-button {
    padding: 8px 10px;
    font-size: 12px;
  }

  .catalog-item-actions {
    flex-direction: column;
  }

  .catalog-item-actions button {
    width: 100%;
  }
}
</style>