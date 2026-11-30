import { useEffect } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Link from '@tiptap/extension-link';
import { Bold, Heading2, Italic, List, ListOrdered, Quote } from 'lucide-react';
import { cn } from '../../lib/utils/cn';

interface TiptapRichEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

export function TiptapRichEditor({
  value,
  onChange,
  placeholder = 'Tuliskan narasi Anda di sini...',
}: TiptapRichEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: false }),
      Placeholder.configure({ placeholder }),
      Link.configure({ openOnClick: false }),
    ],
    content: value,
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value || '', { emitUpdate: false });
    }
  }, [value, editor]);

  if (!editor) {
    return <div className="min-h-[140px] border border-[var(--border-hairline)] rounded-sm p-3 text-xs text-[var(--text-muted)]">Memuat editor...</div>;
  }

  const tools = [
    {
      label: 'Tebal',
      icon: Bold,
      active: editor.isActive('bold'),
      onClick: () => editor.chain().focus().toggleBold().run(),
    },
    {
      label: 'Miring',
      icon: Italic,
      active: editor.isActive('italic'),
      onClick: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      label: 'Subjudul',
      icon: Heading2,
      active: editor.isActive('heading', { level: 2 }),
      onClick: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: 'Daftar Poin',
      icon: List,
      active: editor.isActive('bulletList'),
      onClick: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      label: 'Daftar Angka',
      icon: ListOrdered,
      active: editor.isActive('orderedList'),
      onClick: () => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      label: 'Kutipan',
      icon: Quote,
      active: editor.isActive('blockquote'),
      onClick: () => editor.chain().focus().toggleBlockquote().run(),
    },
  ];

  return (
    <div className="border border-[var(--border-hairline)] rounded-sm bg-[var(--bg-canvas)] overflow-hidden">
      <div className="flex flex-wrap items-center gap-1 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/50 px-2 py-1.5">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.label}
              type="button"
              aria-label={tool.label}
              title={tool.label}
              onClick={tool.onClick}
              className={cn(
                'min-h-[40px] min-w-[40px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded-sm transition-colors cursor-pointer',
                tool.active
                  ? 'bg-[#B99B69] text-[#171916]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
              )}
            >
              <Icon className="h-3.5 w-3.5" />
            </button>
          );
        })}
      </div>
      <div className="tiptap-editor-content p-3.5 text-sm text-[var(--text-primary)]">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
