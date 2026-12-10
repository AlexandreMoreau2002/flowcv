import { ApiError } from './api'

export const isUnauthorized = (error: unknown) => error instanceof ApiError && error.status === 401
export const isNotFound = (error: unknown) => error instanceof ApiError && error.status === 404
