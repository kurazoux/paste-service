import { PasteVisibility } from './create-paste.dto.js';

export interface PasteDetailResponse {
  id: string;
  title: string | null;
  content: string;
  language: string | null;
  visibility: PasteVisibility;
  createdAt: string;
  expiresAt: string | null;
  views: number;
}
