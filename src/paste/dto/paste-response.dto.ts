import { PasteVisibility } from './create-paste.dto.js';

export interface CreatePasteResponse {
  id: string;
  deleteToken: string;
  title: string | null;
  visibility: PasteVisibility;
  createdAt: string;
  expiresAt: string | null;
}
