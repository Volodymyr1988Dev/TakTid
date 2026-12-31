
import api from './axios';

import type {
  MaterialCatalogItem,
  AdminMaterialCatalogItem,
  CreateMaterialCatalogItemDto,
  UpdateMaterialCatalogItemDto,
} from '../types/MaterialCatalog';

export async function getMaterialCatalog(): Promise<MaterialCatalogItem[]> {
  const { data } = await api.get<MaterialCatalogItem[]>(
    '/material-catalog',
  );

  return data;
}

export async function getAdminMaterialCatalog(): Promise<AdminMaterialCatalogItem[]> {
  const { data } = await api.get<AdminMaterialCatalogItem[]>(
    '/material-catalog/admin',
  );

  return data;
}

export async function createMaterialCatalogItem(
  payload: CreateMaterialCatalogItemDto,
): Promise<AdminMaterialCatalogItem> {
  const { data } = await api.post<AdminMaterialCatalogItem>(
    '/material-catalog',
    payload,
  );

  return data;
}

export async function updateMaterialCatalogItem(
  id: string,
  payload: UpdateMaterialCatalogItemDto,
): Promise<AdminMaterialCatalogItem> {
  const { data } = await api.patch<AdminMaterialCatalogItem>(
    `/material-catalog/${id}`,
    payload,
  );

  return data;
}
