import type { Permission } from '@/admin/types/permissions'

/** A role as Roles & permissions shows it (GET /roles). */
export interface RoleRecord {
  id: string
  name: string
  displayName: string
  description: string
  /** the built-in Super Admin: every permission, cannot be edited or deleted */
  isSystem: boolean
  permissions: Permission[]
  /** staff members with this role */
  userCount: number
  createdAt: string
  updatedAt: string
}

export interface RoleInput {
  displayName: string
  description: string
  permissions: Permission[]
}

/** GET /roles/permissions: one group per admin page, with labels and what each permission gives. */
export interface PermissionGroup {
  key: string
  /** heading the group sits under, e.g. "Marketing" */
  section: string
  label: string
  /** the page it is about */
  description: string
  permissions: Array<{ key: Permission; label: string; description: string }>
}
