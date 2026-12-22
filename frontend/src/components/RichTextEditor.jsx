import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Underline from '@tiptap/extension-underline';
import { useEffect } from 'react';

function Btn({ active, onClick, children }) {
  return (
    <button type="button" onClick={onClick} className={`px-2.5 py-1.5 text-xs font-semibold rounded border ${active ? 'bg-brand-500 text-white border-brand-500' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'}`}>
      {children}
    </button>
  );
}

export default function RichTextEditor({ value, onChange, minHeight = 180 }) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Link.configure({ openOnClick: false }),
    ],
    content: value || '',
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  useEffect(() => {
    if (!editor) return;
    const current = editor.getHTML();
    if ((value || '') !== current) {
      editor.commands.setContent(value || '', false);
    }
  }, [value, editor]);

  if (!editor) return <div className="border border-gray-300 rounded-md p-3 text-sm text-gray-500">Loading editor...</div>;

  const setLink = () => {
    const url = window.prompt('Enter URL');
    if (!url) return;
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  return (
    <div className="border border-gray-300 rounded-md overflow-hidden bg-white tiptap-editor">
      <div className="flex flex-wrap gap-1.5 p-2 border-b border-gray-200 bg-gray-50">
        <Btn active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}>Bold</Btn>
        <Btn active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>Italic</Btn>
        <Btn active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}>Underline</Btn>
        <Btn active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>H2</Btn>
        <Btn active={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>H3</Btn>
        <Btn active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>Bullet List</Btn>
        <Btn active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}>Numbered List</Btn>
        <Btn active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}>Quote</Btn>
        <Btn active={editor.isActive('link')} onClick={setLink}>Link</Btn>
        <Btn active={false} onClick={() => editor.chain().focus().unsetLink().run()}>Unlink</Btn>
        <Btn active={false} onClick={() => editor.chain().focus().undo().run()}>Undo</Btn>
        <Btn active={false} onClick={() => editor.chain().focus().redo().run()}>Redo</Btn>
      </div>
      <div style={{ minHeight }} className="min-h-[180px]">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
