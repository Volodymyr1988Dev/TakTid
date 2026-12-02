import api from './axios'

export interface ProjectImageComment {
  id: string
  content: string
  imageId: string
  userId: string

  author: {
    id: string
    name: string
  }

  createdAt: string
  updatedAt: string
}

export interface ProjectImageCommentsResponse {
  data: ProjectImageComment[]
  total: number
  page: number
  lastPage: number
}

export function getImageComments(
  imageId: string,
  page = 1,
  limit = 20,
) {
  return api.get<ProjectImageCommentsResponse>(
    `/project-images/${imageId}/comments`,
    { params: { page, limit } },
  )
}

export function createImageComment(
  imageId: string,
  content: string,
) {
  return api.post<ProjectImageComment>(
    `/project-images/${imageId}/comments`,
    { content },
  )
}

export function updateImageComment(
  commentId: string,
  content: string,
) {
  return api.patch<ProjectImageComment>(
    `/project-images/comments/${commentId}`,
    { content },
  )
}

export function deleteImageComment(
  commentId: string,
) {
  return api.delete(
    `/project-images/comments/${commentId}`,
  )
}