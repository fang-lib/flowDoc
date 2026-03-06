import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface Block {
  id: string;
  type: 'text' | 'heading-1' | 'heading-2' | 'heading-3' | 'bullet-list' | 'todo' | 'code' | 'image' | 'divider';
  content: string;
  checked?: boolean;
  language?: string;
}

export interface Item {
  id: string;
  type: 'note' | 'document';
  title: string;
  content: string; // JSON string of Block[]
  folder_id: string | null;
  created_at: string;
  updated_at: string;
  tags?: string[];
  backlinks?: { id: string; title: string; type: string }[];
}

export interface Folder {
  id: string;
  name: string;
  parent_id: string | null;
  icon: string | null;
}

export interface Tag {
  id: string;
  name: string;
}
