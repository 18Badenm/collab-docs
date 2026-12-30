// La Suite: doc-management/api/
import { fetchApi } from '@/frontend/api/fetchApi'
import type { Access, DocumentDetail, Role, User } from './types'

export const login = (who: { userId: string } | { credential: string }) =>
  fetchApi<void>('auth/login', 'POST', who)
export const logout = () => fetchApi<void>('auth/logout', 'POST')
export const createDoc = () => fetchApi<{ id: string }>('documents', 'POST')

export const getDoc = (id: string) => fetchApi<DocumentDetail>(`documents/${id}`, 'GET')
export const deleteDoc = (id: string) => fetchApi<void>(`documents/${id}`, 'DELETE')

type Saved = { title: string; version: number }
export const renameDoc = (id: string, title: string) =>
  fetchApi<Saved>(`documents/${id}`, 'PATCH', { title })
export const saveDocContent = (id: string, content: unknown, version: number) =>
  fetchApi<Saved>(`documents/${id}`, 'PATCH', { content, version })

type Link = Pick<DocumentDetail, 'linkReach' | 'linkRole'>
export const updateDocLink = (id: string, link: Link) =>
  fetchApi<Link>(`documents/${id}/link-configuration`, 'PUT', link)
export const getUsers = () => fetchApi<User[]>('users', 'GET')
export const getDocAccesses = (id: string) => fetchApi<Access[]>(`documents/${id}/accesses`, 'GET')
export const createDocAccess = (id: string, email: string, role: Role) =>
  fetchApi<Access[]>(`documents/${id}/accesses`, 'POST', { email, role })
export const updateDocAccess = (id: string, accessId: string, role: Role) =>
  fetchApi<Access[]>(`documents/${id}/accesses/${accessId}`, 'PATCH', { role })
export const deleteDocAccess = (id: string, accessId: string) =>
  fetchApi<Access[]>(`documents/${id}/accesses/${accessId}`, 'DELETE')

export function importDoc(file: File) {
  const form = new FormData()
  form.append('file', file)
  return fetchApi<{ id: string }>('documents', 'POST', form)
}
