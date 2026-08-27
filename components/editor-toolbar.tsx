"use client";

import { useMemo } from "react";
import { type Editor, useEditorState } from "@tiptap/react";
import { modifierKey } from "@/components/ui";

/**
 * Buttons are grouped by what they do to the text: inline marks, then headings,
 * then lists. Active state comes from `useEditorState` because a Tiptap v3
 * editor does not re-render React on its own.
 *
 * The row scrolls sideways rather than wrapping, so the toolbar stays one line
 * tall on a phone and the editing surface below it never shifts down.
 */
export function EditorToolbar({ editor }: { editor: Editor }) {
  const modifier = useMemo(() => modifierKey(), []);

  const state = useEditorState({
    editor,
    selector: ({ editor: instance }) => ({
      bold: instance.isActive("bold"),
      italic: instance.isActive("italic"),
      underline: instance.isActive("underline"),
      h1: instance.isActive("heading", { level: 1 }),
      h2: instance.isActive("heading", { level: 2 }),
      bulletList: instance.isActive("bulletList"),
      orderedList: instance.isActive("orderedList"),
    }),
  });

  const groups = [
    [
      {
        label: "Bold",
        hint: `${modifier}+B`,
        active: state.bold,
        run: () => editor.chain().focus().toggleBold().run(),
        content: <span className="text-[0.95rem] font-bold">B</span>,
      },
      {
        label: "Italic",
        hint: `${modifier}+I`,
        active: state.italic,
        run: () => editor.chain().focus().toggleItalic().run(),
        content: <span className="font-serif text-[0.95rem] italic">I</span>,
      },
      {
        label: "Underline",
        hint: `${modifier}+U`,
        active: state.underline,
        run: () => editor.chain().focus().toggleUnderline().run(),
        content: <span className="text-[0.95rem] underline">U</span>,
      },
    ],
    [
      {
        label: "Heading 1",
        hint: `${modifier}+Alt+1`,
        active: state.h1,
        run: () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
        content: <span className="text-[0.8rem] font-semibold">H1</span>,
      },
      {
        label: "Heading 2",
        hint: `${modifier}+Alt+2`,
        active: state.h2,
        run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
        content: <span className="text-[0.8rem] font-semibold">H2</span>,
      },
    ],
    [
      {
        label: "Bulleted list",
        hint: `${modifier}+Shift+8`,
        active: state.bulletList,
        run: () => editor.chain().focus().toggleBulletList().run(),
        content: <ListGlyph ordered={false} />,
      },
      {
        label: "Numbered list",
        hint: `${modifier}+Shift+7`,
        active: state.orderedList,
        run: () => editor.chain().focus().toggleOrderedList().run(),
        content: <ListGlyph ordered />,
      },
    ],
  ];

  return (
    <div
      className="scroll-x -mx-1 flex items-center gap-1 px-1"
      role="toolbar"
      aria-label="Text formatting"
    >
      {groups.map((group, index) => (
        <div key={index} className="flex shrink-0 items-center gap-0.5">
          {index > 0 ? (
            <span className="mx-1.5 h-5 w-px shrink-0 bg-rule" aria-hidden="true" />
          ) : null}
          {group.map((button) => (
            <button
              key={button.label}
              type="button"
              title={`${button.label} (${button.hint})`}
              aria-label={`${button.label}, ${button.hint}`}
              aria-pressed={button.active}
              onClick={button.run}
              className={`tap-target flex h-9 w-9 shrink-0 items-center justify-center rounded-md transition-colors ${
                button.active
                  ? "bg-accent-soft text-accent"
                  : "text-muted hover:bg-desk hover:text-ink"
              }`}
            >
              {button.content}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

function ListGlyph({ ordered }: { ordered: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
      {[3, 8, 13].map((y, index) => (
        <g key={y}>
          {ordered ? (
            <text x="0" y={y + 2} fontSize="5.5" fill="currentColor">
              {index + 1}
            </text>
          ) : (
            <circle cx="2" cy={y} r="1.4" fill="currentColor" />
          )}
          <rect x="6" y={y - 1} width="10" height="2" rx="1" fill="currentColor" />
        </g>
      ))}
    </svg>
  );
}
