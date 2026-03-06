import React, { useState, useEffect, useRef } from 'react';
import { 
  GripVertical, 
  Plus, 
  Trash2, 
  Type, 
  Heading1, 
  Heading2, 
  Heading3, 
  List, 
  CheckSquare, 
  Code, 
  Image as ImageIcon, 
  Minus,
  ChevronDown
} from 'lucide-react';
import { Block } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { cn } from '../types';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface BlockEditorProps {
  blocks: Block[];
  onChange: (blocks: Block[]) => void;
}

export const BlockEditor: React.FC<BlockEditorProps> = ({ blocks, onChange }) => {
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [showMenu, setShowMenu] = useState<string | null>(null);

  const updateBlock = (id: string, updates: Partial<Block>) => {
    const newBlocks = blocks.map(b => b.id === id ? { ...b, ...updates } : b);
    onChange(newBlocks);
  };

  const addBlock = (index: number, type: Block['type'] = 'text') => {
    const newBlock: Block = {
      id: uuidv4(),
      type,
      content: '',
    };
    const newBlocks = [...blocks];
    newBlocks.splice(index + 1, 0, newBlock);
    onChange(newBlocks);
    setActiveBlockId(newBlock.id);
  };

  const removeBlock = (id: string) => {
    if (blocks.length <= 1) return;
    onChange(blocks.filter(b => b.id !== id));
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number, block: Block) => {
    if (e.key === 'Enter' && !e.shiftKey && block.type !== 'code') {
      e.preventDefault();
      addBlock(index);
    } else if (e.key === 'Backspace' && block.content === '' && blocks.length > 1) {
      e.preventDefault();
      removeBlock(block.id);
      if (index > 0) setActiveBlockId(blocks[index - 1].id);
    } else if (block.content === '/' && e.key === ' ') {
      // Could trigger menu here
    }
  };

  return (
    <div className="space-y-1 pb-32">
      {blocks.map((block, index) => (
        <div 
          key={block.id} 
          className="group relative flex items-start gap-2 px-4 py-1 hover:bg-black/5 rounded-lg transition-colors"
          onMouseEnter={() => setActiveBlockId(block.id)}
        >
          <div className={cn(
            "absolute -left-8 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity",
            showMenu === block.id && "opacity-100"
          )}>
            <button 
              onClick={() => setShowMenu(showMenu === block.id ? null : block.id)}
              className="p-1 hover:bg-black/10 rounded cursor-pointer"
            >
              <Plus size={16} className="text-gray-400" />
            </button>
            <div className="p-1 hover:bg-black/10 rounded cursor-grab">
              <GripVertical size={16} className="text-gray-400" />
            </div>
          </div>

          {showMenu === block.id && (
            <div className="absolute left-0 top-10 z-50 w-48 bg-white border border-gray-200 rounded-lg shadow-xl p-2 animate-in fade-in zoom-in duration-200">
              <div className="text-[10px] font-bold text-gray-400 px-2 mb-1 uppercase tracking-wider">基础内容块</div>
              <button 
                onClick={() => { updateBlock(block.id, { type: 'text' }); setShowMenu(null); }}
                className="w-full flex items-center gap-2 px-2 py-1.5 hover:bg-gray-100 rounded text-sm text-gray-700 transition-colors"
              >
                <Type size={14} /> 文本
              </button>
              <button 
                onClick={() => { updateBlock(block.id, { type: 'heading-1' }); setShowMenu(null); }}
                className="w-full flex items-center gap-2 px-2 py-1.5 hover:bg-gray-100 rounded text-sm text-gray-700 transition-colors"
              >
                <Heading1 size={14} /> 一级标题
              </button>
              <button 
                onClick={() => { updateBlock(block.id, { type: 'heading-2' }); setShowMenu(null); }}
                className="w-full flex items-center gap-2 px-2 py-1.5 hover:bg-gray-100 rounded text-sm text-gray-700 transition-colors"
              >
                <Heading2 size={14} /> 二级标题
              </button>
              <button 
                onClick={() => { updateBlock(block.id, { type: 'bullet-list' }); setShowMenu(null); }}
                className="w-full flex items-center gap-2 px-2 py-1.5 hover:bg-gray-100 rounded text-sm text-gray-700 transition-colors"
              >
                <List size={14} /> 无序列表
              </button>
              <button 
                onClick={() => { updateBlock(block.id, { type: 'todo' }); setShowMenu(null); }}
                className="w-full flex items-center gap-2 px-2 py-1.5 hover:bg-gray-100 rounded text-sm text-gray-700 transition-colors"
              >
                <CheckSquare size={14} /> 待办事项
              </button>
              <div className="h-px bg-gray-100 my-1" />
              <button 
                onClick={() => { updateBlock(block.id, { type: 'code' }); setShowMenu(null); }}
                className="w-full flex items-center gap-2 px-2 py-1.5 hover:bg-gray-100 rounded text-sm text-gray-700 transition-colors"
              >
                <Code size={14} /> 代码块
              </button>
              <button 
                onClick={() => { removeBlock(block.id); setShowMenu(null); }}
                className="w-full flex items-center gap-2 px-2 py-1.5 hover:bg-red-50 text-red-600 rounded text-sm transition-colors"
              >
                <Trash2 size={14} /> 删除
              </button>
            </div>
          )}

          <div className="flex-1 min-w-0">
            {block.type === 'text' && (
              <textarea
                autoFocus={activeBlockId === block.id}
                className="w-full bg-transparent border-none focus:ring-0 p-0 resize-none overflow-hidden text-gray-800 leading-relaxed placeholder:text-gray-300"
                placeholder="输入 '/' 呼出菜单..."
                value={block.content}
                onChange={(e) => {
                  updateBlock(block.id, { content: e.target.value });
                  e.target.style.height = 'auto';
                  e.target.style.height = e.target.scrollHeight + 'px';
                }}
                onKeyDown={(e) => handleKeyDown(e, index, block)}
                rows={1}
              />
            )}
            {block.type.startsWith('heading-') && (
              <input
                autoFocus={activeBlockId === block.id}
                className={cn(
                  "w-full bg-transparent border-none focus:ring-0 p-0 font-bold text-gray-900 placeholder:text-gray-300",
                  block.type === 'heading-1' && "text-3xl",
                  block.type === 'heading-2' && "text-2xl",
                  block.type === 'heading-3' && "text-xl",
                )}
                placeholder={`标题 ${block.type.split('-')[1]}`}
                value={block.content}
                onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                onKeyDown={(e) => handleKeyDown(e, index, block)}
              />
            )}
            {block.type === 'bullet-list' && (
              <div className="flex items-start gap-2">
                <div className="mt-2.5 w-1.5 h-1.5 rounded-full bg-gray-400 flex-shrink-0" />
                <textarea
                  autoFocus={activeBlockId === block.id}
                  className="w-full bg-transparent border-none focus:ring-0 p-0 resize-none overflow-hidden text-gray-800 leading-relaxed"
                  value={block.content}
                  onChange={(e) => {
                    updateBlock(block.id, { content: e.target.value });
                    e.target.style.height = 'auto';
                    e.target.style.height = e.target.scrollHeight + 'px';
                  }}
                  onKeyDown={(e) => handleKeyDown(e, index, block)}
                  rows={1}
                />
              </div>
            )}
            {block.type === 'todo' && (
              <div className="flex items-start gap-2">
                <input 
                  type="checkbox" 
                  checked={block.checked} 
                  onChange={(e) => updateBlock(block.id, { checked: e.target.checked })}
                  className="mt-1.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                <textarea
                  autoFocus={activeBlockId === block.id}
                  className={cn(
                    "w-full bg-transparent border-none focus:ring-0 p-0 resize-none overflow-hidden text-gray-800 leading-relaxed",
                    block.checked && "text-gray-400 line-through"
                  )}
                  value={block.content}
                  onChange={(e) => {
                    updateBlock(block.id, { content: e.target.value });
                    e.target.style.height = 'auto';
                    e.target.style.height = e.target.scrollHeight + 'px';
                  }}
                  onKeyDown={(e) => handleKeyDown(e, index, block)}
                  rows={1}
                />
              </div>
            )}
            {block.type === 'code' && (
              <div className="bg-gray-900 rounded-lg p-4 font-mono text-sm text-gray-300">
                <textarea
                  autoFocus={activeBlockId === block.id}
                  className="w-full bg-transparent border-none focus:ring-0 p-0 resize-none overflow-hidden"
                  value={block.content}
                  onChange={(e) => {
                    updateBlock(block.id, { content: e.target.value });
                    e.target.style.height = 'auto';
                    e.target.style.height = e.target.scrollHeight + 'px';
                  }}
                  onKeyDown={(e) => handleKeyDown(e, index, block)}
                  rows={1}
                />
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
