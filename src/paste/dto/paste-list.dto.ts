import { PasteVisibility } from './create-paste.dto.js';

export interface PasteListItem {
  id: string;
  title: string | null;
  language: string | null;
  visibility: PasteVisibility;
  createdAt: string;
  expiresAt: string | null;
  views: number;
}

export interface PasteListResponse {
  items: PasteListItem[];
  total: number;
  limit: number;
  offset: number;
}
