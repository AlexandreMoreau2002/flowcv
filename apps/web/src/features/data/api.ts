import type { DataDocument, DataOperation } from '@flowcv/cv'

export type DataRevisionSummary = { id: string; number: number; author: 'user' | 'agent'; via: string; label: string; createdAt: string }
export type DataState = { data: { revision: DataRevisionSummary; document: DataDocument }; photo: { mime: string; size: number; updatedAt: string } | null; sourceCount: number }
export type SourceFile = { id: string; name: string; mime: string; size: number; readAt: string | null; createdAt: string }
export type DataHistoryItem = DataRevisionSummary & { restoredFromNumber: number | null; current: boolean }
export type { DataOperation }
