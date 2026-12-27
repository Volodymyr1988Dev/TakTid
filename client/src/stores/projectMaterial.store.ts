import { ref } from 'vue'
import { defineStore } from 'pinia'
import { getMaterialList, updateMaterialList, createMaterialList, deleteMaterialList } from '../api/projectMaterial.api'
import type {
    MaterialList,
    CreateMaterialListDto,
    UpdateMaterialListDto,
} from '../types/Material'

export const useProjectMaterialStore = defineStore('projectMaterial', () => {
  const materialList = ref<MaterialList | null>(null)

let loadRequestId = 0

async function load(
  projectId: string,
) : Promise<MaterialList | null> {
    const requestId = ++loadRequestId
     materialList.value = null

      if (!projectId) {
        return null
      }

      //materialList.value = await getMaterialList(projectId)
      //return materialList.value
      const result = await getMaterialList(projectId)
      if (requestId !== loadRequestId) {
        return null
      }

      materialList.value = result

      return result
}
function clear(): void {
      loadRequestId++
      materialList.value = null
    }
async function remove() {
      if (!materialList.value?.id) {
        return
      }

      await deleteMaterialList(
        materialList.value.id,
      )

      materialList.value = null
    }    
async function save(
  payload: CreateMaterialListDto,
) : Promise<MaterialList | null> {
  if (!payload.projectId) {
        throw new Error(
          'Project ID is required to save material list',
        )
      }
  if (materialList.value?.id) {

    const updatePayload: UpdateMaterialListDto = {
      other: payload.other,
      items: payload.items,
    }

    materialList.value =
      await updateMaterialList(
        materialList.value.id,
        updatePayload,
      )

  } else {

    materialList.value =
      await createMaterialList( payload )
  }
  return materialList.value
}
return {
  materialList,
  load,
  save,
  clear,
  remove,
}
})
