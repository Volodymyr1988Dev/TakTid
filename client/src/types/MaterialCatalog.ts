
export interface MaterialCatalogItem {
  id: string;
  materialKey: string;
  label: string;
  unitKey: string;
  category: string | null;
  isActive: boolean;
  sortOrder: number;
}

export interface AdminMaterialCatalogItem
  extends MaterialCatalogItem {
  price: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMaterialCatalogItemDto {
  label: string;
  unitKey: string;
  category?: string | null;
  price?: number | null;
  isActive?: boolean;
  sortOrder?: number;
}

export type UpdateMaterialCatalogItemDto =
  Partial<CreateMaterialCatalogItemDto>;
