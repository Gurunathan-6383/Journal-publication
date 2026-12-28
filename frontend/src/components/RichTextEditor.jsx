import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link, { isAllowedUri as defaultIsAllowedUri } from '@tiptap/extension-link';
import Underline from '@tiptap/extension-underline';
import TextStyle from '@tiptap/extension-text-style';
import TextAlign from '@tiptap/extension-text-align';
import { AlignLeft, AlignCenter, AlignRight, AlignJustify, Palette, RotateCcw, RotateCw, Eraser } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { sanitizeContentHtml } from './SafeHtml';

const SAFE_COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const COLOR_SWATCHES = [
  '#1B2638', '#4B5563', '#F97316', '#E11D48', '#DC2626',
  '#2563EB', '#0D9488', '#16A34A', '#7C3AED', '#000000',
];

// Text colour mark built on the installed TipTap TextStyle extension.
const TextColor = TextStyle.extend({
  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (element) => element.style.color || null,
        renderHTML: (attributes) => (
          attributes.color && SAFE_COLOR_RE.test(attributes.color)
            ? { style: `color: ${attributes.color}` }
            : {}
        ),
      },
    };
  },
  addCommands() {
    return {
      setTextColor: (color) => ({ commands }) => (
        SAFE_COLOR_RE.test(color)
          ? commands.setMark(this.name, { color })
          : commands.unsetMark(this.name)
      ),
      unsetTextColor: () => ({ commands }) => commands.unsetMark(this.name),
    };
  },
});

function Btn({ active, onClick, children, title }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`px-2 py-1.5 text-xs font-semibold rounded border ${
        active ? 'bg-brand-500 text-white border-brand-500' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
      }`}
    >
      {children}
    </button>
  );
}

export default function RichTextEditor({ value, onChange, minHeight = 180 }) {
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [colorOpen, setColorOpen] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextColor,
      Link.configure({
        openOnClick: false,
        // Never convert typed or pasted email addresses into mailto: links.
        autolink: false,
        linkOnPaste: false,
        isAllowedUri: (url, ctx) =>
          !/^\s*mailto:/i.test(String(url || '')) && !!defaultIsAllowedUri(url, ctx.protocols),
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
        alignments: ['left', 'center', 'right', 'justify'],
      }),
    ],
    content: sanitizeContentHtml(value || ''),
    onUpdate: ({ editor: ed }) => onChangeRef.current?.(sanitizeContentHtml(ed.getHTML())),
  }, []);

  useEffect(() => {
    if (!editor) return;
    const next = sanitizeContentHtml(value || '');
    const current = sanitizeContentHtml(editor.getHTML());
    if (next !== current) {
      editor.commands.setContent(next, false);
    }
  }, [value, editor]);

  if (!editor) return <div className="border border-gray-300 rounded-md p-3 text-sm text-gray-500">Loading editor...</div>;

  const setLink = () => {
    const url = window.prompt('Enter URL');
    if (!url) return;
    if (/^\s*mailto:/i.test(url)) return; // email addresses must stay plain text
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  const applyColor = (color) => {
    if (color) editor.chain().focus().setTextColor(color).run();
    else editor.chain().focus().unsetTextColor().run();
    setColorOpen(false);
  };

  return (
    <div className="border border-gray-300 rounded-md overflow-hidden bg-white tiptap-editor">
      <div className="flex flex-wrap items-center gap-1.5 p-2 border-b border-gray-200 bg-gray-50">
        <Btn active={editor.isActive('paragraph')} onClick={() => editor.chain().focus().setParagraph().run()} title="Paragraph">P</Btn>
        <Btn active={editor.isActive('heading', { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} title="Heading 1">H1</Btn>
        <Btn active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="Heading 2">H2</Btn>
        <Btn active={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} title="Heading 3">H3</Btn>
        <span className="w-px h-7 bg-gray-300 mx-0.5 self-center" aria-hidden="true" />
        <Btn active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} title="Bold">B</Btn>
        <Btn active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} title="Italic"><span className="italic">I</span></Btn>
        <Btn active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()} title="Underline"><span className="underline">U</span></Btn>
        <div className="relative">
          <Btn active={!!editor.getAttributes('textStyle').color} onClick={() => setColorOpen((v) => !v)} title="Text Colour">
            <span className="inline-flex items-center gap-1"><Palette size={14} /> <span className="text-[11px]">Colour</span></span>
          </Btn>
          {colorOpen && (
            <div className="absolute left-0 top-full z-30 mt-1 p-2 bg-white border border-gray-300 rounded-md shadow-lg flex flex-col gap-2 w-48">
              <div className="grid grid-cols-5 gap-1.5">
                {COLOR_SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    title={c}
                    aria-label={`Text colour ${c}`}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => applyColor(c)}
                    className="w-7 h-7 rounded border border-gray-300"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Custom text colour"
                  defaultValue={editor.getAttributes('textStyle').color || '#1B2638'}
                  onMouseDown={(e) => e.preventDefault()}
                  onChange={(e) => applyColor(e.target.value)}
                  className="h-7 w-10 p-0 border border-gray-300 rounded cursor-pointer"
                />
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => applyColor(null)} className="text-xs text-gray-600 hover:text-gray-900">
                  Default colour
                </button>
              </div>
            </div>
          )}
        </div>
        <span className="w-px h-7 bg-gray-300 mx-0.5 self-center" aria-hidden="true" />
        <Btn active={editor.isActive({ textAlign: 'left' })} onClick={() => editor.chain().focus().setTextAlign('left').run()} title="Align Left"><AlignLeft size={15} /></Btn>
        <Btn active={editor.isActive({ textAlign: 'center' })} onClick={() => editor.chain().focus().setTextAlign('center').run()} title="Align Center"><AlignCenter size={15} /></Btn>
        <Btn active={editor.isActive({ textAlign: 'right' })} onClick={() => editor.chain().focus().setTextAlign('right').run()} title="Align Right"><AlignRight size={15} /></Btn>
        <Btn active={editor.isActive({ textAlign: 'justify' })} onClick={() => editor.chain().focus().setTextAlign('justify').run()} title="Justify"><AlignJustify size={15} /></Btn>
        <span className="w-px h-7 bg-gray-300 mx-0.5 self-center" aria-hidden="true" />
        <Btn active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Bullet List">• List</Btn>
        <Btn active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Numbered List">1. List</Btn>
        <Btn active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()} title="Quote">Quote</Btn>
        <span className="w-px h-7 bg-gray-300 mx-0.5 self-center" aria-hidden="true" />
        <Btn active={editor.isActive('link')} onClick={setLink} title="Link">Link</Btn>
        <Btn active={false} onClick={() => editor.chain().focus().unsetLink().run()} title="Unlink">Unlink</Btn>
        <Btn active={false} onClick={() => editor.chain().focus().undo().run()} title="Undo"><RotateCcw size={15} /></Btn>
        <Btn active={false} onClick={() => editor.chain().focus().redo().run()} title="Redo"><RotateCw size={15} /></Btn>
        <Btn active={false} onClick={() => editor.chain().focus().unsetAllMarks().unsetTextAlign().clearNodes().run()} title="Remove Formatting"><Eraser size={15} /></Btn>
      </div>
      <div style={{ minHeight }} className="min-h-[180px]">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
