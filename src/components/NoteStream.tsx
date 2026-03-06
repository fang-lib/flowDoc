import React from 'react';
import { format } from 'date-fns';
import { Item } from '../types';
import { Tag, Clock, FileText, MessageSquare } from 'lucide-react';
import { cn } from '../types';

interface NoteCardProps {
  note: Item;
  onClick: () => void;
}

export const NoteCard: React.FC<NoteCardProps> = ({ note, onClick }) => {
  const blocks = JSON.parse(note.content || '[]');
  const previewText = blocks.length > 0 ? blocks[0].content : '无内容';

  return (
    <div 
      onClick={onClick}
      className="bg-white border border-gray-200 rounded-xl p-4 hover:border-indigo-300 hover:shadow-md transition-all cursor-pointer group active:scale-[0.98]"
    >
      <div className="flex items-start justify-between mb-2">
        <h3 className="font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors truncate">
          {note.title || '未命名笔记'}
        </h3>
        <div className="flex items-center gap-1 text-[10px] text-gray-400 uppercase tracking-wider font-bold whitespace-nowrap ml-2">
          <Clock size={12} />
          {format(new Date(note.created_at), 'MM/dd HH:mm')}
        </div>
      </div>
      
      <p className="text-sm text-gray-600 line-clamp-3 mb-4 leading-relaxed h-[60px]">
        {previewText}
      </p>

      <div className="flex flex-wrap gap-2">
        {note.tags?.map(tag => (
          <span key={tag} className="px-2 py-0.5 bg-gray-100 text-gray-500 text-[10px] font-bold rounded-full uppercase tracking-tight">
            #{tag}
          </span>
        ))}
        {(!note.tags || note.tags.length === 0) && (
          <span className="text-[10px] text-gray-300 italic">无标签</span>
        )}
      </div>
    </div>
  );
};

interface NoteStreamProps {
  notes: Item[];
  onNoteClick: (id: string) => void;
}

export const NoteStream: React.FC<NoteStreamProps> = ({ notes, onNoteClick }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
      {notes.map(note => (
        <NoteCard key={note.id} note={note} onClick={() => onNoteClick(note.id)} />
      ))}
      {notes.length === 0 && (
        <div className="col-span-full flex flex-col items-center justify-center py-20 text-gray-400">
          <MessageSquare size={48} className="mb-4 opacity-20" />
          <p>暂无笔记。捕捉你的第一份灵感吧！</p>
        </div>
      )}
    </div>
  );
};
