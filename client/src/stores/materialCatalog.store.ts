
import { ref } from 'vue';
import { defineStore } from 'pinia';

import {
  getMaterialCatalog,
  getAdminMaterialCatalog,
  createMaterialCatalogItem,
  updateMaterialCatalogItem,
} from '../api/materialCatalog.api';

import type {
  MaterialCatalogItem,
  AdminMaterialCatalogItem,
  CreateMaterialCatalogItemDto,
  UpdateMaterialCatalogItemDto,
} from '../types/MaterialCatalog';

export const useMaterialCatalogStore = defineStore(
  'materialCatalog',
  () => {
    const items = ref<MaterialCatalogItem[]>([]);
    const adminItems = ref<AdminMaterialCatalogItem[]>([]);

    const isLoading = ref(false);
    const isAdminLoading = ref(false);

    async function load() {
      isLoading.value = true;

      try {
        items.value = await getMaterialCatalog();
        return items.value;
      } finally {
        isLoading.value = false;
      }
    }

    async function loadForAdmin() {
      isAdminLoading.value = true;

      try {
        adminItems.value = await getAdminMaterialCatalog();
        return adminItems.value;
      } finally {
        isAdminLoading.value = false;
      }
    }

    async function create(
      payload: CreateMaterialCatalogItemDto,
    ) {
      const created = await createMaterialCatalogItem(payload);

      await loadForAdmin();
      await load();

      return created;
    }

    async function update(
      id: string,
      payload: UpdateMaterialCatalogItemDto,
    ) {
      const updated = await updateMaterialCatalogItem(id, payload);

      await loadForAdmin();
      await load();

      return updated;
    }

    function getByKey(
      materialKey: string,
    ) {
      return items.value.find(
        item => item.materialKey === materialKey,
      );
    }

    function clear() {
      items.value = [];
      adminItems.value = [];
    }

    return {
      items,
      adminItems,
      isLoading,
      isAdminLoading,
      load,
      loadForAdmin,
      create,
      update,
      getByKey,
      clear,
    };
  },
);
