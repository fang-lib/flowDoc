import React, { useState, useEffect } from 'react';
import { 
  LayoutGrid, 
  FileText, 
  Folder, 
  Hash, 
  Search, 
  Plus, 
  Settings, 
  ChevronRight, 
  ChevronDown,
  Zap,
  BookOpen,
  Inbox,
  MoreVertical,
  X,
  Trash2
} from 'lucide-react';
import { api } from './services/api';
import { Item, Folder as FolderType, Tag as TagType, Block } from './types';
import { NoteStream } from './components/NoteStream';
import { BlockEditor } from './components/BlockEditor';
import { cn } from './types';
import { motion, AnimatePresence } from 'motion/react';
import { v4 as uuidv4 } from 'uuid';

export default function App() {
  const [view, setView] = useState<'notes' | 'documents' | 'tags'>('notes');
  const [items, setItems] = useState<Item[]>([]);
  const [folders, setFolders] = useState<FolderType[]>([]);
  const [tags, setTags] = useState<TagType[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [isQuickCaptureOpen, setIsQuickCaptureOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.code === 'Space') {
        e.preventDefault();
        setIsQuickCaptureOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (selectedItemId) {
      api.getItem(selectedItemId).then(setSelectedItem);
    } else {
      setSelectedItem(null);
    }
  }, [selectedItemId]);

  const loadData = async () => {
    const [itemsData, foldersData, tagsData] = await Promise.all([
      api.getItems(),
      api.getFolders(),
      api.getTags()
    ]);
    setItems(itemsData);
    setFolders(foldersData);
    setTags(tagsData);
  };

  const createNewNote = async (title: string = '未命名笔记', content: string = '[]') => {
    const { id } = await api.createItem({ type: 'note', title, content });
    await loadData();
    setSelectedItemId(id);
    setView('notes');
  };

  const createNewDocument = async (folderId?: string) => {
    const { id } = await api.createItem({ 
      type: 'document', 
      title: '未命名文档', 
      content: JSON.stringify([{ id: uuidv4(), type: 'heading-1', content: '未命名文档' }]),
      folder_id: folderId || selectedFolderId
    });
    await loadData();
    setSelectedItemId(id);
    setView('documents');
  };

  const handleUpdateItem = async (updates: Partial<Item>) => {
    if (!selectedItemId) return;
    await api.updateItem(selectedItemId, updates);
    // Optimistic update or reload
    setSelectedItem(prev => prev ? { ...prev, ...updates } : null);
    setItems(prev => prev.map(item => item.id === selectedItemId ? { ...item, ...updates } : item));
  };

  const handleExport = () => {
    if (!selectedItem) return;
    const blocks = JSON.parse(selectedItem.content || '[]');
    const md = blocks.map((b: Block) => {
      switch(b.type) {
        case 'heading-1': return `# ${b.content}`;
        case 'heading-2': return `## ${b.content}`;
        case 'heading-3': return `### ${b.content}`;
        case 'bullet-list': return `* ${b.content}`;
        case 'todo': return `- [${b.checked ? 'x' : ' '}] ${b.content}`;
        case 'code': return `\`\`\`\n${b.content}\n\`\`\``;
        default: return b.content;
      }
    }).join('\n\n');
    
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedItem.title || 'note'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredItems = items.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.content && item.content.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesTag = !selectedTag || (item.tags && item.tags.includes(selectedTag));
    const matchesFolder = !selectedFolderId || item.folder_id === selectedFolderId;
    
    return matchesSearch && matchesTag && matchesFolder;
  });

  return (
    <div className="flex h-screen bg-[#F9F9F8] text-gray-900 font-sans overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 border-right border-gray-200 flex flex-col bg-white">
        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-lg tracking-tight">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
              <Zap size={18} fill="currentColor" />
            </div>
            <span>FlowDoc</span>
          </div>
          <button 
            onClick={() => alert('设置功能开发中...')}
            className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 transition-colors active:bg-gray-200"
          >
            <Settings size={18} />
          </button>
        </div>

        <div className="px-3 mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
            <input 
              type="text" 
              placeholder="搜索..." 
              className="w-full bg-gray-100 border-none rounded-lg py-2 pl-9 pr-4 text-sm focus:ring-2 focus:ring-indigo-500/20 transition-all"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 space-y-1 no-scrollbar">
          <div className="text-[10px] font-bold text-gray-400 px-3 mb-1 uppercase tracking-wider">工作区</div>
          <button 
            onClick={() => { setView('notes'); setSelectedItemId(null); setSelectedTag(null); setSelectedFolderId(null); }}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all active:scale-[0.98]",
              view === 'notes' && !selectedTag && !selectedFolderId ? "bg-indigo-50 text-indigo-700 shadow-sm" : "text-gray-600 hover:bg-gray-100"
            )}
          >
            <Inbox size={18} /> 收件箱 (笔记流)
          </button>
          <button 
            onClick={() => { setView('documents'); setSelectedItemId(null); setSelectedTag(null); setSelectedFolderId(null); }}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all active:scale-[0.98]",
              view === 'documents' && !selectedTag && !selectedFolderId ? "bg-indigo-50 text-indigo-700 shadow-sm" : "text-gray-600 hover:bg-gray-100"
            )}
          >
            <BookOpen size={18} /> 知识库 (文档)
          </button>

          <div className="pt-4">
            <div className="flex items-center justify-between px-3 mb-1">
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">文件夹</div>
              <button onClick={() => api.createFolder({ name: '新文件夹' }).then(loadData)} className="p-1 hover:bg-gray-100 rounded text-gray-400 transition-colors">
                <Plus size={14} />
              </button>
            </div>
            {folders.map(folder => (
              <div key={folder.id} className="group relative">
                <button 
                  onClick={() => { setView('documents'); setSelectedFolderId(folder.id); setSelectedTag(null); setSelectedItemId(null); }}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-1.5 rounded-lg text-sm transition-all active:scale-[0.98]",
                    selectedFolderId === folder.id ? "bg-indigo-50 text-indigo-700" : "text-gray-600 hover:bg-gray-100"
                  )}
                >
                  <Folder size={16} className={selectedFolderId === folder.id ? "text-indigo-500" : "text-gray-400"} />
                  {editingFolderId === folder.id ? (
                    <input 
                      autoFocus
                      className="flex-1 bg-white border border-indigo-300 rounded px-1 py-0.5 text-xs focus:ring-0"
                      defaultValue={folder.name}
                      onBlur={async (e) => {
                        const newName = e.target.value.trim();
                        if (newName && newName !== folder.name) {
                          await api.updateFolder(folder.id, { name: newName });
                          loadData();
                        }
                        setEditingFolderId(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                      }}
                    />
                  ) : (
                    <span className="flex-1 text-left truncate">{folder.name}</span>
                  )}
                </button>
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={(e) => { e.stopPropagation(); setEditingFolderId(folder.id); }}
                    className="p-1 hover:bg-gray-200 rounded text-gray-400"
                    title="重命名"
                  >
                    <Settings size={12} />
                  </button>
                  <button 
                    onClick={async (e) => { 
                      e.stopPropagation(); 
                      if (confirm('确定要删除文件夹吗？文件夹内的内容不会被删除。')) {
                        await api.deleteFolder(folder.id);
                        loadData();
                      }
                    }}
                    className="p-1 hover:bg-red-100 rounded text-red-400"
                    title="删除"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 pb-8">
            <div className="text-[10px] font-bold text-gray-400 px-3 mb-1 uppercase tracking-wider">标签</div>
            <div className="flex flex-wrap gap-1 px-2">
              {tags.map(tag => (
                <button 
                  key={tag.id}
                  onClick={() => { setSelectedTag(selectedTag === tag.name ? null : tag.name); setSelectedItemId(null); }}
                  className={cn(
                    "px-2 py-1 rounded-md text-xs font-medium transition-all active:scale-95",
                    selectedTag === tag.name ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  )}
                >
                  #{tag.name}
                </button>
              ))}
            </div>
          </div>
        </nav>

        <div className="p-4 border-t border-gray-100">
          <button 
            onClick={() => setIsQuickCaptureOpen(true)}
            className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-95"
          >
            <Plus size={18} /> 快速记录
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 bg-white">
        {selectedItem ? (
          <div className="flex-1 flex flex-col overflow-hidden">
            <header className="h-14 border-b border-gray-100 flex items-center justify-between px-6">
              <div className="flex items-center gap-4 min-w-0">
                <button onClick={() => setSelectedItemId(null)} className="p-1 hover:bg-gray-100 rounded text-gray-400">
                  <ChevronRight className="rotate-180" size={20} />
                </button>
                <input 
                  type="text"
                  value={selectedItem.title}
                  onChange={(e) => handleUpdateItem({ title: e.target.value })}
                  className="text-lg font-bold bg-transparent border-none focus:ring-0 p-0 truncate"
                />
              </div>
              <div className="flex items-center gap-2">
                {selectedItem.type === 'note' && (
                  <button 
                    onClick={async () => {
                      await handleUpdateItem({ type: 'document' });
                      setView('documents');
                    }}
                    className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-indigo-600 hover:bg-indigo-50 rounded-lg uppercase tracking-wider transition-colors"
                  >
                    <Zap size={14} /> 转化为文档
                  </button>
                )}
                <button 
                  onClick={handleExport}
                  className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:bg-gray-100 rounded-lg uppercase tracking-wider transition-colors"
                >
                  导出
                </button>
                <button 
                  onClick={async () => {
                    if (confirm('确定要删除吗？')) {
                      await api.deleteItem(selectedItem.id);
                      setSelectedItemId(null);
                      loadData();
                    }
                  }}
                  className="p-2 hover:bg-red-50 rounded-lg text-red-400 transition-colors"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </header>
            <div className="flex-1 overflow-y-auto no-scrollbar">
              <div className="max-w-3xl mx-auto py-12 px-8">
                <div className="flex flex-wrap gap-2 mb-8">
                  {selectedItem.tags?.map(tag => (
                    <span key={tag} className="flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-600 text-xs font-medium rounded-md">
                      #{tag}
                      <button 
                        onClick={() => {
                          const newTags = selectedItem.tags?.filter(t => t !== tag);
                          handleUpdateItem({ tags: newTags });
                        }}
                        className="hover:text-red-500 transition-colors"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                  <input 
                    type="text"
                    placeholder="+ 添加标签..."
                    className="bg-transparent border-none focus:ring-0 text-xs text-gray-400 w-24 p-0"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const val = (e.target as HTMLInputElement).value.trim();
                        if (val) {
                          const newTags = [...(selectedItem.tags || []), val];
                          handleUpdateItem({ tags: newTags });
                          (e.target as HTMLInputElement).value = '';
                        }
                      }
                    }}
                  />
                </div>

                <BlockEditor 
                  blocks={JSON.parse(selectedItem.content || '[]')} 
                  onChange={(blocks) => handleUpdateItem({ content: JSON.stringify(blocks) })}
                />
                
                {selectedItem.backlinks && selectedItem.backlinks.length > 0 && (
                  <div className="mt-20 pt-8 border-t border-gray-100">
                    <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">反向链接</h4>
                    <div className="grid grid-cols-1 gap-2">
                      {selectedItem.backlinks.map(link => (
                        <button 
                          key={link.id}
                          onClick={() => setSelectedItemId(link.id)}
                          className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:border-indigo-200 hover:bg-indigo-50/30 transition-all text-left"
                        >
                          <FileText size={16} className="text-indigo-400" />
                          <span className="text-sm font-medium text-gray-700">{link.title}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden">
            <header className="h-14 border-b border-gray-100 flex items-center justify-between px-6">
              <h2 className="text-lg font-bold tracking-tight">
                {selectedTag ? `标签: #${selectedTag}` : selectedFolderId ? `文件夹: ${folders.find(f => f.id === selectedFolderId)?.name}` : view === 'notes' ? '收件箱 (笔记流)' : '知识库 (文档)'}
              </h2>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => view === 'notes' ? createNewNote() : createNewDocument()}
                  className="flex items-center gap-2 bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-gray-800 transition-all active:scale-95 shadow-md"
                >
                  <Plus size={16} /> 新建{view === 'notes' ? '笔记' : '文档'}
                </button>
              </div>
            </header>
            <div className="flex-1 overflow-y-auto no-scrollbar">
              {view === 'notes' ? (
                <NoteStream 
                  notes={filteredItems.filter(i => i.type === 'note')} 
                  onNoteClick={setSelectedItemId} 
                />
              ) : (
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredItems.filter(i => i.type === 'document').map(doc => (
                      <div 
                        key={doc.id}
                        onClick={() => setSelectedItemId(doc.id)}
                        className="bg-white border border-gray-200 rounded-xl p-5 hover:border-indigo-300 hover:shadow-md transition-all cursor-pointer group active:scale-[0.98]"
                      >
                        <div className="w-10 h-10 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-600 mb-4 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                          <FileText size={20} />
                        </div>
                        <h3 className="font-bold text-gray-900 mb-1 truncate">{doc.title}</h3>
                        <p className="text-xs text-gray-400">更新于 {new Date(doc.updated_at).toLocaleDateString()}</p>
                      </div>
                    ))}
                    {filteredItems.filter(i => i.type === 'document').length === 0 && (
                      <div className="col-span-full py-20 text-center text-gray-400">
                        <FileText size={48} className="mx-auto mb-4 opacity-10" />
                        <p>暂无文档</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Quick Capture Modal */}
      <AnimatePresence>
        {isQuickCaptureOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsQuickCaptureOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-2 text-indigo-600 font-bold">
                  <Zap size={18} fill="currentColor" />
                  <span>快速记录</span>
                </div>
                <button onClick={() => setIsQuickCaptureOpen(false)} className="p-1 hover:bg-gray-100 rounded-full text-gray-400 transition-colors">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6">
                <textarea 
                  autoFocus
                  placeholder="在想什么？(Ctrl+Enter 保存)"
                  className="w-full h-32 bg-transparent border-none focus:ring-0 p-0 text-lg resize-none placeholder:text-gray-300"
                  onKeyDown={(e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                      const content = (e.target as HTMLTextAreaElement).value;
                      if (content.trim()) {
                        createNewNote('快速笔记', JSON.stringify([{ id: uuidv4(), type: 'text', content }]));
                        setIsQuickCaptureOpen(false);
                      }
                    }
                  }}
                />
              </div>
              <div className="px-6 py-4 bg-gray-50 flex items-center justify-between text-[10px] text-gray-400 uppercase tracking-widest font-bold">
                <div className="flex gap-4">
                  <span>#标签</span>
                  <span>[[链接]]</span>
                </div>
                <span>按 Ctrl+Enter 保存</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
