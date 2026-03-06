import { Block, Item, Folder, Tag } from '../types';

export const api = {
  async getItems(type?: 'note' | 'document', folderId?: string): Promise<Item[]> {
    const params = new URLSearchParams();
    if (type) params.append('type', type);
    if (folderId) params.append('folder_id', folderId);
    const res = await fetch(`/api/items?${params.toString()}`);
    return res.json();
  },

  async getItem(id: string): Promise<Item> {
    const res = await fetch(`/api/items/${id}`);
    return res.json();
  },

  async createItem(data: Partial<Item>): Promise<{ id: string }> {
    const res = await fetch('/api/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async updateItem(id: string, data: Partial<Item> & { links?: string[] }): Promise<void> {
    await fetch(`/api/items/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  },

  async deleteItem(id: string): Promise<void> {
    await fetch(`/api/items/${id}`, { method: 'DELETE' });
  },

  async getFolders(): Promise<Folder[]> {
    const res = await fetch('/api/folders');
    return res.json();
  },

  async createFolder(data: Partial<Folder>): Promise<{ id: string }> {
    const res = await fetch('/api/folders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async updateFolder(id: string, data: Partial<Folder>): Promise<void> {
    await fetch(`/api/folders/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  },

  async deleteFolder(id: string): Promise<void> {
    await fetch(`/api/folders/${id}`, { method: 'DELETE' });
  },

  async getTags(): Promise<Tag[]> {
    const res = await fetch('/api/tags');
    return res.json();
  },
};
