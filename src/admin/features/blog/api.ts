import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/admin/lib/api/client'
import type { Paginated } from '@/admin/types/api'
import type { BlogListParams, BlogPost, BlogPostInput, BlogStats, BlogStatus } from './types'

export const blogKeys = {
  all: ['blog'] as const,
  lists: () => [...blogKeys.all, 'list'] as const,
  list: (params: BlogListParams) => [...blogKeys.lists(), params] as const,
  stats: () => [...blogKeys.all, 'stats'] as const,
  categories: () => [...blogKeys.all, 'categories'] as const,
  detail: (id: string) => [...blogKeys.all, 'detail', id] as const,
}

type PostReply = { post: BlogPost }

export function useBlogPosts(params: BlogListParams) {
  return useQuery({
    queryKey: blogKeys.list(params),
    queryFn: ({ signal }) => api.get<Paginated<'posts', BlogPost>>('/blog-posts', { ...params }, signal),
    placeholderData: keepPreviousData,
  })
}

export function useBlogStats() {
  return useQuery({ queryKey: blogKeys.stats(), queryFn: () => api.get<BlogStats>('/blog-posts/stats') })
}

/** Categories already used, offered as suggestions. */
export function useBlogCategories() {
  return useQuery({
    queryKey: blogKeys.categories(),
    queryFn: () => api.get<{ categories: string[] }>('/blog-posts/categories').then((r) => r.categories),
    staleTime: 5 * 60_000,
  })
}

export function useBlogPost(id: string) {
  return useQuery({
    queryKey: blogKeys.detail(id),
    queryFn: ({ signal }) => api.get<PostReply>(`/blog-posts/${id}`, undefined, signal).then((r) => r.post),
    enabled: Boolean(id),
  })
}

/** After a change: store the fresh post, refresh lists, counts and categories. */
function useOnSaved() {
  const qc = useQueryClient()
  return (post?: BlogPost) => {
    if (post) qc.setQueryData(blogKeys.detail(post.id), post)
    qc.invalidateQueries({ queryKey: blogKeys.lists() })
    qc.invalidateQueries({ queryKey: blogKeys.stats() })
    qc.invalidateQueries({ queryKey: blogKeys.categories() })
  }
}

export function useCreateBlogPost() {
  const onSaved = useOnSaved()
  return useMutation({
    mutationFn: (input: BlogPostInput) => api.post<PostReply>('/blog-posts', input).then((r) => r.post),
    onSuccess: onSaved,
  })
}

export function useUpdateBlogPost(id: string) {
  const onSaved = useOnSaved()
  return useMutation({
    mutationFn: (input: BlogPostInput) => api.patch<PostReply>(`/blog-posts/${id}`, input).then((r) => r.post),
    onSuccess: onSaved,
  })
}

export function useSetBlogStatus() {
  const onSaved = useOnSaved()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: BlogStatus }) => api.patch<PostReply>(`/blog-posts/${id}/status`, { status }).then((r) => r.post),
    onSuccess: onSaved,
  })
}

export function useDeleteBlogPost() {
  const onSaved = useOnSaved()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/blog-posts/${id}`),
    onSuccess: (_r, id) => { qc.removeQueries({ queryKey: blogKeys.detail(id) }); onSaved() },
  })
}

/** Uploads one picture (cover or in-article) and returns its public address. */
export const uploadBlogImage = (file: File) =>
  api.upload<{ files: Array<{ url: string }> }>('/uploads/images?folder=content', 'files', [file]).then((r) => r.files[0].url)
