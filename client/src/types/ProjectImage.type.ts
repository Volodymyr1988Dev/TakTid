export interface ProjectImage {
  id: string
  url: string

  projectId: string

  isLiked: boolean;
  isBookmarked: boolean;
  createdAt: string
  commentsCount: number
}