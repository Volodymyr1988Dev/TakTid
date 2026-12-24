import { defineStore } from 'pinia'
import { ref } from 'vue'

import {
  getProjectReceipts,
  getProjectReceiptsPaginated,
  uploadProjectReceipts,
  removeProjectReceipt,
  getProjectReceiptsCount,
} from '../api/projectReceipts'

import type { ProjectReceipt } from '../types/projectReceipts.type'

export const useProjectReceiptStore = defineStore(
  'projectReceipts',
  () => {
    const receipts = ref<ProjectReceipt[]>([])
    //const loading = ref(false)
    const count = ref(0)
    const loadingReceipts = ref(false)
    const loadingCount = ref(false)
    const loading = loadingReceipts
    let activeReceiptRequests = 0

    let countRequestId = 0

    async function loadCount(projectId:string): Promise<void>{

        //const {data} = await getProjectReceiptsCount(projectId)

        //count.value=data.count
        if (!projectId) return

      const requestId = ++countRequestId

      loadingCount.value = true

      try {
        const { data } =
          await getProjectReceiptsCount(projectId)

        // Старий запит не повинен перезаписувати новіший.
        if (requestId !== countRequestId) return

        count.value = data.count
      } catch (error) {
        console.error(
          'Failed to load project receipts count:',
          error,
        )
      } finally {
        if (requestId === countRequestId) {
          loadingCount.value = false
        }
      }
    }

    function beginReceiptRequest() {
      activeReceiptRequests++
      loadingReceipts.value = true
    }

    function endReceiptRequest() {
      activeReceiptRequests = Math.max(
        0,
        activeReceiptRequests - 1,
      )

      loadingReceipts.value =
        activeReceiptRequests > 0
    }

    async function load(projectId: string): Promise<void>  {
      //loading.value = true
      beginReceiptRequest()

      try {
        const { data } =
          await getProjectReceipts(projectId)

        receipts.value = data
      } finally {
        //loading.value = false
        endReceiptRequest()
      }
    }

    async function loadPaginated(
      projectId: string,
      page: number,
      limit: number,
    ) {
      //loading.value = true
      beginReceiptRequest()

      try {
        const { data } =
          await getProjectReceiptsPaginated(
            projectId,
            page,
            limit,
          )

        if (page === 1) {
          receipts.value = data.data
        } else {
          receipts.value.push(...data.data)
        }
        count.value = data.total
        return data
      } finally {
        //loading.value = false
        endReceiptRequest()
      }
    }

    async function upload(
      projectId: string,
      files: File[],
    ) {
      if (!projectId || files.length === 0) return

      const { data } =
        await uploadProjectReceipts(
          projectId,
          files,
        )

      receipts.value.unshift(...data)
    }

    /*
    async function getCount(projectId: string) {
      const { data } = await getProjectReceiptsCount(
        projectId,
      )
      return data.count
    }*/

    async function remove(
      receiptId: string,
    ) {
      await removeProjectReceipt(
        receiptId,
      )

      receipts.value =
        receipts.value.filter(
          r => r.id !== receiptId,
        )
    }

    return {
      loadCount,
      count,
      receipts,
      loading,
      load,
      loadingReceipts,
      loadingCount,
      loadPaginated,
      upload,
      remove,
      //getCount,
    }
  },
)