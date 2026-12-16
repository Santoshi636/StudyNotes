import React, { useEffect, useRef, useState } from "react";
import API_BASE_URL from "../config/api";
import {
  useEditor,
  EditorContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
} from "@tiptap/react";
import { useNavigate, useParams } from "react-router-dom";

import { Node } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Link from "@tiptap/extension-link";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";

import {
  TextStyle,
  Color,
  FontFamily,
  FontSize,
} from "@tiptap/extension-text-style";

import { Mathematics } from "@tiptap/extension-mathematics";
import { Table } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";

import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";

import "katex/dist/katex.min.css";
import "./NoteEditor.css";

const API_URL = `${API_BASE_URL}/api/notes`;

const BUILT_IN_SUBJECTS = [
  "Computer Science",
  "DBMS",
  "Python",
  "Web Development",
  "Software Engineering",
  "Computer Networks",
  "Data Structures",
  "Artificial Intelligence",
  "Machine Learning",
  "Deep Learning",
];

const CUSTOM_SUBJECT = "__custom__";

const defaultContent = `
<h1>Start writing your note...</h1>
<p>Write your study material here. You can paste images directly using <strong>Ctrl+V</strong>. Click any image to unlock MS Word-style picture format controls: 8-point corner handles, height & width sizing, cropping, border styles, and text wrapping.</p>
`;

/* =========================================================
   WORD-STYLE ADVANCED PICTURE FORMAT COMPONENT (NODE VIEW)
========================================================= */
const ResizableImageComponent = (props) => {
  const { node, updateAttributes, selected, deleteNode } = props;

  const [activeTab, setActiveTab] = useState("size"); // 'size', 'border', 'crop', 'wrap'
  const startPos = useRef({ x: 0, y: 0, width: 320, height: 220 });

  // Attributes with sensible defaults
  const width = parseInt(node.attrs.width, 10) || 320;
  const height = parseInt(node.attrs.height, 10) || 220;
  const align = node.attrs.align || "center";
  const borderColor = node.attrs.borderColor || "#6366f1";
  const borderWidth = node.attrs.borderWidth ?? 0;
  const borderStyle = node.attrs.borderStyle || "solid";

  // Crop offsets (%)
  const cropTop = node.attrs.cropTop || 0;
  const cropBottom = node.attrs.cropBottom || 0;
  const cropLeft = node.attrs.cropLeft || 0;
  const cropRight = node.attrs.cropRight || 0;

  /* Handle Drag Resizing for all 8 Anchors */
  const handleMouseDown = (e, handle) => {
    e.preventDefault();
    e.stopPropagation();

    startPos.current = {
      x: e.clientX,
      y: e.clientY,
      width,
      height,
    };

    const handleMouseMove = (moveEvent) => {
      const deltaX = moveEvent.clientX - startPos.current.x;
      const deltaY = moveEvent.clientY - startPos.current.y;

      let newWidth = startPos.current.width;
      let newHeight = startPos.current.height;

      // Horizontal Adjustment
      if (handle.includes("r")) newWidth += deltaX;
      if (handle.includes("l")) newWidth -= deltaX;

      // Vertical Adjustment
      if (handle.includes("b")) newHeight += deltaY;
      if (handle.includes("t")) newHeight -= deltaY;

      // Boundary limits
      newWidth = Math.max(60, Math.min(1000, newWidth));
      newHeight = Math.max(40, Math.min(1000, newHeight));

      updateAttributes({
        width: `${newWidth}px`,
        height: `${newHeight}px`,
      });
    };

    const handleMouseUp = () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
  };

  return (
    <NodeViewWrapper
      className={`word-image-wrapper align-${align} ${selected ? "is-selected" : ""}`}
      style={{
        display: align === "center" ? "flex" : "inline-block",
        justifyContent: align === "center" ? "center" : "initial",
      }}
    >
      <div
        className="image-frame"
        style={{
          width: `${width}px`,
          height: `${height}px`,
          border: borderWidth > 0 ? `${borderWidth}px ${borderStyle} ${borderColor}` : "none",
        }}
      >
        <div
          className="crop-container"
          style={{
            clipPath: `inset(${cropTop}% ${cropRight}% ${cropBottom}% ${cropLeft}%)`,
          }}
        >
          <img
            src={node.attrs.src}
            alt={node.attrs.alt || "Picture Asset"}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
        </div>

        {/* MS WORD STYLE PICTURE FORMAT TOOLBAR */}
        {selected && (
          <div className="word-picture-toolbar" contentEditable={false}>
            <div className="picture-toolbar-tabs">
              <button
                className={`tab-btn ${activeTab === "size" ? "active" : ""}`}
                onClick={() => setActiveTab("size")}
              >
                📐 Size
              </button>
              <button
                className={`tab-btn ${activeTab === "border" ? "active" : ""}`}
                onClick={() => setActiveTab("border")}
              >
                🎨 Border
              </button>
              <button
                className={`tab-btn ${activeTab === "crop" ? "active" : ""}`}
                onClick={() => setActiveTab("crop")}
              >
                ✂ Crop
              </button>
              <button
                className={`tab-btn ${activeTab === "wrap" ? "active" : ""}`}
                onClick={() => setActiveTab("wrap")}
              >
                📄 Wrap Text
              </button>
              <button className="tab-btn danger" onClick={deleteNode} title="Delete Image">
                🗑
              </button>
            </div>

            <div className="picture-toolbar-content">
              {/* TAB 1: SIZING OPTIONS */}
              {activeTab === "size" && (
                <div className="toolbar-panel-row">
                  <label>
                    Width (px):
                    <input
                      type="number"
                      min="50"
                      max="1000"
                      value={width}
                      onChange={(e) =>
                        updateAttributes({ width: `${Number(e.target.value)}px` })
                      }
                    />
                  </label>
                  <label>
                    Height (px):
                    <input
                      type="number"
                      min="50"
                      max="1000"
                      value={height}
                      onChange={(e) =>
                        updateAttributes({ height: `${Number(e.target.value)}px` })
                      }
                    />
                  </label>
                </div>
              )}

              {/* TAB 2: BORDER & LINE OPTIONS */}
              {activeTab === "border" && (
                <div className="toolbar-panel-row">
                  <label>
                    Color:
                    <input
                      type="color"
                      value={borderColor}
                      onChange={(e) => updateAttributes({ borderColor: e.target.value })}
                    />
                  </label>
                  <label>
                    Weight:
                    <select
                      value={borderWidth}
                      onChange={(e) =>
                        updateAttributes({ borderWidth: Number(e.target.value) })
                      }
                    >
                      <option value={0}>None (0px)</option>
                      <option value={1}>Thin (1px)</option>
                      <option value={2}>Medium (2px)</option>
                      <option value={4}>Thick (4px)</option>
                      <option value={6}>Heavy (6px)</option>
                    </select>
                  </label>
                  <label>
                    Style:
                    <select
                      value={borderStyle}
                      onChange={(e) => updateAttributes({ borderStyle: e.target.value })}
                    >
                      <option value="solid">Solid</option>
                      <option value="dashed">Dashed</option>
                      <option value="dotted">Dotted</option>
                      <option value="double">Double</option>
                    </select>
                  </label>
                </div>
              )}

              {/* TAB 3: CROPPING OPTIONS */}
              {activeTab === "crop" && (
                <div className="toolbar-panel-grid">
                  <label>
                    Top:
                    <input
                      type="range"
                      min="0"
                      max="40"
                      value={cropTop}
                      onChange={(e) =>
                        updateAttributes({ cropTop: Number(e.target.value) })
                      }
                    />
                  </label>
                  <label>
                    Bottom:
                    <input
                      type="range"
                      min="0"
                      max="40"
                      value={cropBottom}
                      onChange={(e) =>
                        updateAttributes({ cropBottom: Number(e.target.value) })
                      }
                    />
                  </label>
                  <label>
                    Left:
                    <input
                      type="range"
                      min="0"
                      max="40"
                      value={cropLeft}
                      onChange={(e) =>
                        updateAttributes({ cropLeft: Number(e.target.value) })
                      }
                    />
                  </label>
                  <label>
                    Right:
                    <input
                      type="range"
                      min="0"
                      max="40"
                      value={cropRight}
                      onChange={(e) =>
                        updateAttributes({ cropRight: Number(e.target.value) })
                      }
                    />
                  </label>
                  <button
                    className="reset-crop-btn"
                    onClick={() =>
                      updateAttributes({
                        cropTop: 0,
                        cropBottom: 0,
                        cropLeft: 0,
                        cropRight: 0,
                      })
                    }
                  >
                    Reset Crop
                  </button>
                </div>
              )}

              {/* TAB 4: WRAP TEXT POSITIONS */}
              {activeTab === "wrap" && (
                <div className="toolbar-panel-row">
                  <button
                    className={`wrap-btn ${align === "inline" ? "active" : ""}`}
                    onClick={() => updateAttributes({ align: "inline" })}
                  >
                    In Line with Text
                  </button>
                  <button
                    className={`wrap-btn ${align === "left" ? "active" : ""}`}
                    onClick={() => updateAttributes({ align: "left" })}
                  >
                    Square Left
                  </button>
                  <button
                    className={`wrap-btn ${align === "center" ? "active" : ""}`}
                    onClick={() => updateAttributes({ align: "center" })}
                  >
                    Top & Bottom Break
                  </button>
                  <button
                    className={`wrap-btn ${align === "right" ? "active" : ""}`}
                    onClick={() => updateAttributes({ align: "right" })}
                  >
                    Square Right
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 8-POINT CORNER & EDGE RESIZE HANDLES */}
        {selected && (
          <>
            <div className="handle handle-tl" onMouseDown={(e) => handleMouseDown(e, "tl")} />
            <div className="handle handle-tm" onMouseDown={(e) => handleMouseDown(e, "tm")} />
            <div className="handle handle-tr" onMouseDown={(e) => handleMouseDown(e, "tr")} />
            <div className="handle handle-mr" onMouseDown={(e) => handleMouseDown(e, "mr")} />
            <div className="handle handle-br" onMouseDown={(e) => handleMouseDown(e, "br")} />
            <div className="handle handle-bm" onMouseDown={(e) => handleMouseDown(e, "bm")} />
            <div className="handle handle-bl" onMouseDown={(e) => handleMouseDown(e, "bl")} />
            <div className="handle handle-ml" onMouseDown={(e) => handleMouseDown(e, "ml")} />
          </>
        )}
      </div>
    </NodeViewWrapper>
  );
};

/* Custom TipTap Image Node Extension */
const CustomResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: { default: "320px" },
      height: { default: "220px" },
      align: { default: "center" },
      borderColor: { default: "#6366f1" },
      borderWidth: { default: 0 },
      borderStyle: { default: "solid" },
      cropTop: { default: 0 },
      cropBottom: { default: 0 },
      cropLeft: { default: 0 },
      cropRight: { default: 0 },
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(ResizableImageComponent);
  },
});

/* =========================================================
   PAGE BREAK NODE
========================================================= */
const PageBreak = Node.create({
  name: "pageBreak",
  group: "block",
  atom: true,
  selectable: true,

  parseHTML() {
    return [{ tag: "div[data-page-break]" }];
  },

  renderHTML() {
    return ["div", { "data-page-break": "", class: "page-break" }];
  },

  addCommands() {
    return {
      insertPageBreak:
        () =>
        ({ chain }) => {
          return chain().insertContent([{ type: this.name }, { type: "paragraph" }]).focus().run();
        },
      insertBlankPage:
        () =>
        ({ chain }) => {
          return chain()
            .insertContent([
              { type: this.name },
              { type: "paragraph" },
              { type: this.name },
              { type: "paragraph" },
            ])
            .focus()
            .run();
        },
    };
  },

  addKeyboardShortcuts() {
    return {
      "Mod-Enter": () => this.editor.commands.insertPageBreak(),
    };
  },
});

/* =========================================================
   MAIN COMPONENT
========================================================= */
export default function NoteEditor() {
  const navigate = useNavigate();
  const { id } = useParams();

  const noteId = id || null;

  const [title, setTitle] = useState("Untitled Note");
  const [subject, setSubject] = useState("Computer Science");
  const [customSubject, setCustomSubject] = useState("");
  const [tags, setTags] = useState(["Plain Text", "Exam Prep"]);
  const [newTag, setNewTag] = useState("");
  const [saveStatus, setSaveStatus] = useState("Saved");
  const [isFavorite, setIsFavorite] = useState(false);
  const [currentNoteId, setCurrentNoteId] = useState(noteId);

  /* Modes & UI Toggles */
  const [focusMode, setFocusMode] = useState(false);
  const [darkPaper, setDarkPaper] = useState(false);
  const [showOutline, setShowOutline] = useState(true);
  const [outline, setOutline] = useState([]);

  /* Modals */
  const [tableModal, setTableModal] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableColumns, setTableColumns] = useState(3);

  const [mathModal, setMathModal] = useState(false);
  const [formula, setFormula] = useState("E = mc^2");

  const [imageModal, setImageModal] = useState(false);
  const [imageUrl, setImageUrl] = useState("");

  const [customSpacingModal, setCustomSpacingModal] = useState(false);
  const [customLineHeight, setCustomLineHeight] = useState("1.75");
  const [spacingBefore, setSpacingBefore] = useState("10");
  const [spacingAfter, setSpacingAfter] = useState("10");

  const [tableBorderColor, setTableBorderColor] = useState("#cbd5e1");
  const [zoom, setZoom] = useState(100);

  const saveTimer = useRef(null);
  const isLoadingNote = useRef(false);
  const imageInputRef = useRef(null);

  /* =========================================================
     TIPTAP EDITOR SETUP WITH CLIPBOARD IMAGE PASTING
  ========================================================= */
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3, 4],
        },
      }),
      Underline,
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
      }),
      Highlight.configure({
        multicolor: true,
      }),
      TextStyle,
      Color,
      FontFamily,
      FontSize,
      CustomResizableImage,
      Mathematics.configure({
        katexOptions: {
          throwOnError: false,
        },
      }),
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
      PageBreak,
    ],
    content: defaultContent,
    editorProps: {
      handlePaste(view, event) {
        const items = Array.from(event.clipboardData?.items || []);
        for (const item of items) {
          if (item.type.indexOf("image") === 0) {
            event.preventDefault();
            const file = item.getAsFile();
            if (file) {
              const reader = new FileReader();
              reader.onload = (readerEvent) => {
                const src = readerEvent.target.result;
                view.dispatch(
                  view.state.tr.replaceSelectionWith(
                    view.state.schema.nodes.image.create({ src })
                  )
                );
              };
              reader.readAsDataURL(file);
            }
            return true;
          }
        }
        return false;
      },
    },
    onUpdate: ({ editor }) => {
      updateOutline(editor);
      if (isLoadingNote.current) return;
      setSaveStatus("Unsaved");
      scheduleAutoSave();
    },
    onCreate: ({ editor }) => {
      updateOutline(editor);
    },
  });

  /* Extract headings for Table of Contents */
  const updateOutline = (ed) => {
    if (!ed) return;
    const headings = [];
    ed.state.doc.descendants((node, pos) => {
      if (node.type.name === "heading") {
        headings.push({
          level: node.attrs.level,
          text: node.textContent,
          pos,
        });
      }
    });
    setOutline(headings);
  };

  const scrollToHeading = (pos) => {
    if (!editor) return;
    editor.chain().focus().setTextSelection(pos).scrollIntoView().run();
  };

  /* =========================================================
     LOAD NOTE
  ========================================================= */
  useEffect(() => {
    if (!editor || !noteId) return;

    const loadNote = async () => {
      try {
        isLoadingNote.current = true;
        setSaveStatus("Loading...");

        const response = await fetch(`${API_URL}/${noteId}`);
        if (!response.ok) throw new Error("Failed to load note");

        const data = await response.json();
        const note = data.note || data;

        setTitle(note.title || "Untitled Note");

        const savedSubject = note.subject || "Computer Science";
        if (BUILT_IN_SUBJECTS.includes(savedSubject)) {
          setSubject(savedSubject);
          setCustomSubject("");
        } else {
          setSubject(CUSTOM_SUBJECT);
          setCustomSubject(savedSubject);
        }

        setTags(note.tags || []);
        setIsFavorite(note.isFavorite || false);
        editor.commands.setContent(note.content || defaultContent);
        setCurrentNoteId(note._id || noteId);

        updateOutline(editor);
        setSaveStatus("Saved");
      } catch (error) {
        console.error("Error loading note:", error);
        setSaveStatus("Error");
      } finally {
        setTimeout(() => {
          isLoadingNote.current = false;
        }, 300);
      }
    };

    loadNote();
  }, [editor, noteId]);

  const actualSubject =
    subject === CUSTOM_SUBJECT
      ? customSubject.trim() || "Other"
      : subject;

  /* =========================================================
     AUTO SAVE & HANDLERS
  ========================================================= */
  const saveNote = async () => {
    if (!editor) return;

    try {
      setSaveStatus("Saving...");

      const noteData = {
        title,
        subject: actualSubject,
        content: editor.getHTML(),
        tags,
        isFavorite,
      };

      let response;
      if (currentNoteId) {
        response = await fetch(`${API_URL}/${currentNoteId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(noteData),
        });
      } else {
        response = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(noteData),
        });
      }

      if (!response.ok) throw new Error("Failed to save note");

      const data = await response.json();
      const savedNote = data.note || data;

      if (!currentNoteId && savedNote._id) {
        setCurrentNoteId(savedNote._id);
        navigate(`/notes/${savedNote._id}`, { replace: true });
      }

      setSaveStatus("Saved");
    } catch (error) {
      console.error("Save error:", error);
      setSaveStatus("Error");
    }
  };

  const scheduleAutoSave = () => {
    if (!editor) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);

    saveTimer.current = setTimeout(() => {
      saveNote();
    }, 2000);
  };

  useEffect(() => {
    if (!editor || isLoadingNote.current) return;
    if (title === "Untitled Note" && !currentNoteId) return;

    scheduleAutoSave();

    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [title, subject, customSubject, tags, isFavorite]);

  /* =========================================================
     TAGS
  ========================================================= */
  const addTag = () => {
    const tag = newTag.trim();
    if (tag && !tags.includes(tag)) {
      setTags((prev) => [...prev, tag]);
    }
    setNewTag("");
  };

  const removeTag = (tagToRemove) => {
    setTags((prev) => prev.filter((tag) => tag !== tagToRemove));
  };

  /* =========================================================
     IMAGE MANAGEMENT
  ========================================================= */
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const src = event.target.result;
      editor.chain().focus().setImage({ src }).run();
      setImageModal(false);
      setImageUrl("");
    };
    reader.readAsDataURL(file);
  };

  const insertImageFromUrl = () => {
    if (!imageUrl.trim()) return;
    editor.chain().focus().setImage({ src: imageUrl.trim() }).run();
    setImageModal(false);
    setImageUrl("");
  };

  /* =========================================================
     FORMATTING CONTROLS
  ========================================================= */
  const changeFontFamily = (e) => {
    editor?.chain().focus().setFontFamily(e.target.value).run();
  };

  const changeFontSize = (e) => {
    editor?.chain().focus().setFontSize(e.target.value).run();
  };

  const changeTextStyle = (e) => {
    const value = e.target.value;
    if (!editor) return;

    if (value === "paragraph") {
      editor.chain().focus().setParagraph().run();
    } else {
      editor.chain().focus().setHeading({ level: Number(value) }).run();
    }
  };

  const setTextColor = (e) => {
    editor?.chain().focus().setColor(e.target.value).run();
  };

  const setHighlightColor = (e) => {
    editor?.chain().focus().setHighlight({ color: e.target.value }).run();
  };

  const removeHighlight = () => {
    editor?.chain().focus().unsetHighlight().run();
  };

  /* =========================================================
     SPACING CONTROLS
  ========================================================= */
  const setLineSpacing = (value) => {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .command(({ tr, state }) => {
        const { from, to } = state.selection;
        tr.doc.nodesBetween(from, to, (node, pos) => {
          if (node.type.name === "paragraph" || node.type.name === "heading") {
            tr.setNodeMarkup(pos, undefined, {
              ...node.attrs,
              lineHeight: value,
            });
          }
        });
        return true;
      })
      .run();
  };

  const applyParagraphSpacing = (type, value) => {
    if (!editor) return;
    const numericValue = Number(value);

    editor
      .chain()
      .focus()
      .command(({ tr, state }) => {
        const { from, to } = state.selection;
        tr.doc.nodesBetween(from, to, (node, pos) => {
          if (node.type.name === "paragraph" || node.type.name === "heading") {
            const existing = node.attrs || {};
            const currentStyle = existing.style || "";
            const property =
              type === "before"
                ? `margin-top:${numericValue}px;`
                : `margin-bottom:${numericValue}px;`;

            const cleaned = currentStyle
              .replace(/margin-top:\s*[^;]+;?/gi, "")
              .replace(/margin-bottom:\s*[^;]+;?/gi, "");

            tr.setNodeMarkup(pos, undefined, {
              ...existing,
              style: `${cleaned}${property}`,
            });
          }
        });
        return true;
      })
      .run();
  };

  const applyCustomSpacing = () => {
    setLineSpacing(customLineHeight);
    applyParagraphSpacing("before", spacingBefore);
    applyParagraphSpacing("after", spacingAfter);
    setCustomSpacingModal(false);
  };

  /* =========================================================
     TABLE & MATH COMMANDS
  ========================================================= */
  const createTable = () => {
    if (!editor) return;
    const rows = Math.max(1, Number(tableRows));
    const cols = Math.max(1, Number(tableColumns));

    editor
      .chain()
      .focus()
      .insertTable({ rows, cols, withHeaderRow: true })
      .run();

    setTableModal(false);
  };

  const tableCommand = (command) => {
    if (!editor) return;
    editor.chain().focus()[command]().run();
  };

  const clearCurrentCell = () => {
    if (!editor) return;
    const { state, view } = editor;
    const { $from } = state.selection;

    for (let depth = $from.depth; depth > 0; depth--) {
      const node = $from.node(depth);
      if (node.type.name === "tableCell" || node.type.name === "tableHeader") {
        const from = $from.start(depth);
        const to = $from.end(depth);
        const paragraph = state.schema.nodes.paragraph.create();
        const tr = state.tr.replaceWith(from, to, paragraph);
        view.dispatch(tr);
        return;
      }
    }
  };

  const changeTableBorderColor = (e) => {
    const color = e.target.value;
    setTableBorderColor(color);

    const tables = document.querySelectorAll(".ProseMirror table");
    tables.forEach((t) => {
      t.style.setProperty("--table-border-color", color);
    });
  };

  const insertFormula = () => {
    if (!editor || !formula.trim()) return;
    const latex = formula.trim();

    try {
      editor
        .chain()
        .focus()
        .insertContent({
          type: "blockMath",
          attrs: { latex },
        })
        .run();
    } catch {
      editor
        .chain()
        .focus()
        .insertContent(`<div class="math-block"><p>$$${latex}$$</p></div>`)
        .run();
    }

    setMathModal(false);
  };

  const insertPageBreak = () => {
    editor?.chain().focus().insertPageBreak().run();
  };

  const insertBlankPage = () => {
    editor?.chain().focus().insertBlankPage().run();
  };

  const insertCallout = () => {
    editor
      ?.chain()
      .focus()
      .insertContent(
        `<blockquote><strong>💡 Concept Note:</strong> Write important notes, exam tips, or key takeaways here.</blockquote>`
      )
      .run();
  };

  /* =========================================================
     ACTIONS
  ========================================================= */
  const toggleFavorite = async () => {
    const newValue = !isFavorite;
    setIsFavorite(newValue);

    if (!currentNoteId || !editor) return;

    try {
      const response = await fetch(`${API_URL}/${currentNoteId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          subject: actualSubject,
          content: editor.getHTML(),
          tags,
          isFavorite: newValue,
        }),
      });

      if (!response.ok) throw new Error("Failed to update favorite state");
      setSaveStatus("Saved");
    } catch (error) {
      console.error("Favorite error:", error);
      setSaveStatus("Error");
    }
  };

  const deleteNote = async () => {
    if (!window.confirm("Are you sure you want to delete this note?")) return;
    if (!currentNoteId) {
      navigate("/dashboard");
      return;
    }

    try {
      setSaveStatus("Deleting...");
      const response = await fetch(`${API_URL}/${currentNoteId}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Failed to delete");
      navigate("/dashboard");
    } catch (error) {
      console.error("Delete error:", error);
      alert("Could not delete note.");
      setSaveStatus("Error");
    }
  };

  const shareNote = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title,
          text: `StudyNotes: ${title}`,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        alert("Link copied to clipboard!");
      }
    } catch {
      console.log("Share cancelled.");
    }
  };

  /* =========================================================
     METRICS
  ========================================================= */
  const editorText = editor ? editor.getText().trim() : "";
  const wordCount = editorText ? editorText.split(/\s+/).filter(Boolean).length : 0;
  const characterCount = editor ? editor.getText().length : 0;
  const readingTime = Math.max(1, Math.ceil(wordCount / 200));

  let pageCount = 1;
  if (editor) {
    editor.state.doc.descendants((node) => {
      if (node.type.name === "pageBreak") pageCount++;
    });
  }

  if (!editor) {
    return (
      <div className="editor-loading">
        <div className="loading-spinner" />
        <span>Loading StudyNotes Editor...</span>
      </div>
    );
  }

  return (
    <div className={`note-editor-page ${focusMode ? "focus-mode-active" : ""}`}>
      {/* HEADER BAR */}
      {!focusMode && (
        <header className="editor-header">
          <div className="header-left">
            <button className="back-btn" onClick={() => navigate("/dashboard")}>
              ← Back
            </button>

            <div className="title-wrapper">
              <input
                className="note-title-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Untitled Note"
              />
              <span className="title-underline" />
            </div>

            <div className="subject-wrapper">
              <select
                className="subject-select"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              >
                {BUILT_IN_SUBJECTS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
                <option value={CUSTOM_SUBJECT}>+ Custom Subject</option>
              </select>

              {subject === CUSTOM_SUBJECT && (
                <input
                  className="custom-subject-input"
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  placeholder="Subject Name"
                />
              )}
            </div>

            <button className="explicit-save-btn" onClick={saveNote} title="Save Changes (Ctrl+S)">
              💾 Save Note
            </button>

            <span className={`save-status ${saveStatus !== "Saved" ? "saving" : ""}`}>
              {saveStatus === "Saved" ? "✓ Saved" : `● ${saveStatus}`}
            </span>
          </div>

          <div className="header-actions">
            <button
              className={`header-action-btn ${showOutline ? "active-toggle" : ""}`}
              onClick={() => setShowOutline(!showOutline)}
              title="Toggle Outline Sidebar"
            >
              📑 Outline
            </button>
            <button
              className={`header-action-btn ${darkPaper ? "active-toggle" : ""}`}
              onClick={() => setDarkPaper(!darkPaper)}
              title="Dark Mode Preview"
            >
              🌙 Dark Canvas
            </button>
            <button
              className="header-action-btn focus-btn"
              onClick={() => setFocusMode(true)}
              title="Full-Screen Focus Mode"
            >
              ⛶ Focus Mode
            </button>
            <button className="header-action-btn print-btn" onClick={() => window.print()}>
              🖨 Print
            </button>
            <button className="header-icon-btn" onClick={shareNote} title="Share">
              🔗
            </button>
            <button
              className={`header-icon-btn ${isFavorite ? "favorite-active" : ""}`}
              onClick={toggleFavorite}
              title="Favorite"
            >
              {isFavorite ? "★" : "☆"}
            </button>
            <button
              className="header-icon-btn delete-header-btn"
              onClick={deleteNote}
              title="Delete"
            >
              🗑
            </button>
          </div>
        </header>
      )}

      {/* TWO-ROW RIBBON TOOLBAR */}
      {!focusMode && (
        <div className="editor-ribbon">
          {/* ROW 1 */}
          <div className="ribbon-row ribbon-row-one">
            <div className="ribbon-section font-section">
              <span className="ribbon-section-label">TEXT</span>
              <select className="ribbon-select font-select" defaultValue="Arial" onChange={changeFontFamily}>
                <option value="Arial">Arial</option>
                <option value="Georgia">Georgia</option>
                <option value="Times New Roman">Times New Roman</option>
                <option value="Verdana">Verdana</option>
                <option value="Courier New">Courier New</option>
              </select>

              <select className="ribbon-select size-select" defaultValue="16px" onChange={changeFontSize}>
                <option value="12px">12</option>
                <option value="14px">14</option>
                <option value="16px">16</option>
                <option value="18px">18</option>
                <option value="20px">20</option>
                <option value="24px">24</option>
              </select>
            </div>

            <div className="ribbon-section style-section">
              <span className="ribbon-section-label">STYLE</span>
              <select className="ribbon-select style-select" defaultValue="paragraph" onChange={changeTextStyle}>
                <option value="paragraph">Normal</option>
                <option value="1">Heading 1</option>
                <option value="2">Heading 2</option>
                <option value="3">Heading 3</option>
                <option value="4">Heading 4</option>
              </select>
            </div>

            <div className="ribbon-section format-section">
              <span className="ribbon-section-label">FORMAT</span>
              <div className="ribbon-buttons">
                <button
                  className={`ribbon-btn ${editor.isActive("bold") ? "active" : ""}`}
                  onClick={() => editor.chain().focus().toggleBold().run()}
                >
                  <b>B</b>
                </button>
                <button
                  className={`ribbon-btn ${editor.isActive("italic") ? "active" : ""}`}
                  onClick={() => editor.chain().focus().toggleItalic().run()}
                >
                  <i>I</i>
                </button>
                <button
                  className={`ribbon-btn ${editor.isActive("underline") ? "active" : ""}`}
                  onClick={() => editor.chain().focus().toggleUnderline().run()}
                >
                  <u>U</u>
                </button>
                <button
                  className={`ribbon-btn ${editor.isActive("strike") ? "active" : ""}`}
                  onClick={() => editor.chain().focus().toggleStrike().run()}
                >
                  <s>S</s>
                </button>
              </div>
            </div>

            <div className="ribbon-section color-section">
              <span className="ribbon-section-label">COLORS</span>
              <div className="ribbon-buttons">
                <div className="color-control" title="Text Color">
                  <span className="color-icon text-color-icon">A</span>
                  <input type="color" onChange={setTextColor} />
                </div>
                <div className="color-control" title="Highlight Color">
                  <span className="color-icon highlight-icon">H</span>
                  <input type="color" onChange={setHighlightColor} />
                </div>
                <button className="ribbon-btn" title="Remove Highlight" onClick={removeHighlight}>
                  ✕
                </button>
              </div>
            </div>

            <div className="ribbon-section align-section">
              <span className="ribbon-section-label">ALIGN</span>
              <div className="ribbon-buttons">
                <button className="ribbon-btn" onClick={() => editor.chain().focus().setTextAlign("left").run()}>
                  Left
                </button>
                <button className="ribbon-btn" onClick={() => editor.chain().focus().setTextAlign("center").run()}>
                  Center
                </button>
                <button className="ribbon-btn" onClick={() => editor.chain().focus().setTextAlign("right").run()}>
                  Right
                </button>
              </div>
            </div>
          </div>

          {/* ROW 2 */}
          <div className="ribbon-row ribbon-row-two">
            <div className="ribbon-section list-section">
              <span className="ribbon-section-label">LISTS</span>
              <div className="ribbon-buttons">
                <button className="ribbon-btn list-btn" onClick={() => editor.chain().focus().toggleBulletList().run()}>
                  • Bullet
                </button>
                <button className="ribbon-btn list-btn" onClick={() => editor.chain().focus().toggleOrderedList().run()}>
                  1. Number
                </button>
                <button className="ribbon-btn list-btn" onClick={() => editor.chain().focus().toggleTaskList().run()}>
                  ☑ Task
                </button>
              </div>
            </div>

            <div className="ribbon-section spacing-section">
              <span className="ribbon-section-label">SPACING</span>
              <div className="ribbon-controls">
                <select className="ribbon-select spacing-select" defaultValue="1.75" onChange={(e) => setLineSpacing(e.target.value)}>
                  <option value="1.0">Single (1.0)</option>
                  <option value="1.15">Compact (1.15)</option>
                  <option value="1.5">1.5 Lines</option>
                  <option value="1.75">Normal (1.75)</option>
                  <option value="2.0">Double (2.0)</option>
                </select>

                <select
                  className="ribbon-select small-spacing-select"
                  defaultValue="10"
                  onChange={(e) => applyParagraphSpacing("before", e.target.value)}
                  title="Spacing Before Paragraph"
                >
                  <option value="0">Before: 0px</option>
                  <option value="5">Before: 5px</option>
                  <option value="10">Before: 10px</option>
                  <option value="15">Before: 15px</option>
                  <option value="20">Before: 20px</option>
                </select>

                <select
                  className="ribbon-select small-spacing-select"
                  defaultValue="10"
                  onChange={(e) => applyParagraphSpacing("after", e.target.value)}
                  title="Spacing After Paragraph"
                >
                  <option value="0">After: 0px</option>
                  <option value="5">After: 5px</option>
                  <option value="10">After: 10px</option>
                  <option value="15">After: 15px</option>
                  <option value="20">After: 20px</option>
                </select>

                <button
                  className="ribbon-btn"
                  title="Custom Spacing Options"
                  onClick={() => setCustomSpacingModal(true)}
                >
                  ⚙ Options
                </button>
              </div>
            </div>

            <div className="ribbon-section insert-section">
              <span className="ribbon-section-label">INSERT</span>
              <div className="ribbon-buttons">
                <button className="ribbon-feature-btn image-feature" onClick={() => setImageModal(true)}>
                  🖼 Image
                </button>
                <button className="ribbon-feature-btn table-feature" onClick={() => setTableModal(true)}>
                  ▦ Table
                </button>
                <button className="ribbon-feature-btn formula-feature" onClick={() => setMathModal(true)}>
                  ∑ Formula
                </button>
                <button className="ribbon-feature-btn page-feature" onClick={insertPageBreak}>
                  ⎘ Page Break
                </button>
                <button className="ribbon-feature-btn blank-feature" onClick={insertBlankPage}>
                  📄 Blank Page
                </button>
                <button className="ribbon-feature-btn callout-feature" onClick={insertCallout}>
                  💡 Callout
                </button>
              </div>
            </div>

            <div className="ribbon-section history-section">
              <span className="ribbon-section-label">HISTORY</span>
              <div className="ribbon-buttons">
                <button
                  className="ribbon-btn history-btn"
                  title="Undo"
                  onClick={() => editor.chain().focus().undo().run()}
                  disabled={!editor.can().undo()}
                >
                  ↶
                </button>
                <button
                  className="ribbon-btn history-btn"
                  title="Redo"
                  onClick={() => editor.chain().focus().redo().run()}
                  disabled={!editor.can().redo()}
                >
                  ↷
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DYNAMIC TABLE CONTEXT TOOLBAR */}
      {!focusMode && editor.isActive("table") && (
        <div className="table-tools-bar">
          <span className="table-tools-title">TABLE TOOLS:</span>
          <button onClick={() => tableCommand("addColumnBefore")}>+ Col Left</button>
          <button onClick={() => tableCommand("addColumnAfter")}>+ Col Right</button>
          <button onClick={() => tableCommand("deleteColumn")}>- Delete Col</button>
          <button onClick={() => tableCommand("addRowBefore")}>+ Row Above</button>
          <button onClick={() => tableCommand("addRowAfter")}>+ Row Below</button>
          <button onClick={() => tableCommand("deleteRow")}>- Delete Row</button>
          <button className="danger-table-btn" onClick={() => tableCommand("deleteTable")}>
            🗑 Delete Table
          </button>
          <button onClick={clearCurrentCell}>Clear Cell</button>

          <div className="table-border-picker">
            <span>Border:</span>
            <input
              type="color"
              value={tableBorderColor}
              onChange={changeTableBorderColor}
            />
          </div>
        </div>
      )}

      {/* TAGS BAR */}
      {!focusMode && (
        <div className="tags-section">
          <span className="tags-label">TAGS:</span>
          <div className="tags-list">
            {tags.map((tag) => (
              <span key={tag} className="tag">
                #{tag}
                <button className="remove-tag" onClick={() => removeTag(tag)}>
                  ×
                </button>
              </span>
            ))}
          </div>
          <input
            className="tag-input"
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addTag()}
            placeholder="+ Add tag..."
          />
        </div>
      )}

      {/* DOCUMENT WORKSPACE AREA */}
      <div className="document-area">
        {/* OUTLINE SIDEBAR */}
        {!focusMode && showOutline && (
          <aside className="outline-sidebar">
            <div className="outline-header">
              <span>DOCUMENT OUTLINE</span>
              <button className="outline-close-btn" onClick={() => setShowOutline(false)}>
                ×
              </button>
            </div>
            <div className="outline-list">
              {outline.length === 0 ? (
                <div className="outline-empty">No headings found</div>
              ) : (
                outline.map((item, idx) => (
                  <div
                    key={idx}
                    className={`outline-item level-${item.level}`}
                    onClick={() => scrollToHeading(item.pos)}
                  >
                    {item.text || "Untitled Heading"}
                  </div>
                ))
              )}
            </div>
          </aside>
        )}

        {/* A4 PAPER CANVAS */}
        <div
          className={`document-page ${darkPaper ? "dark-canvas" : ""}`}
          style={{ transform: `scale(${zoom / 100})`, transformOrigin: "top center" }}
        >
          <div className="document-content">
            <EditorContent editor={editor} />
          </div>
        </div>

        {/* FOCUS MODE EXIT BUTTON */}
        {focusMode && (
          <button
            className="exit-focus-btn"
            onClick={() => setFocusMode(false)}
            title="Exit Focus Mode (Esc)"
          >
            ✕ Exit Focus Mode
          </button>
        )}
      </div>

      {/* FOOTER BAR */}
      {!focusMode && (
        <footer className="editor-footer">
          <div className="footer-left">
            <span>Pages: {pageCount}</span>
            <span>Words: {wordCount}</span>
            <span>Characters: {characterCount}</span>
            <span>Reading time: ~{readingTime} min</span>
          </div>

          <div className="footer-right">
            <button className="zoom-btn" onClick={() => setZoom((prev) => Math.max(50, prev - 10))}>
              -
            </button>
            <span className="zoom-value">{zoom}%</span>
            <button className="zoom-btn" onClick={() => setZoom((prev) => Math.min(150, prev + 10))}>
              +
            </button>
          </div>
        </footer>
      )}

      {/* IMAGE UPLOAD MODAL */}
      {imageModal && (
        <div className="modal-overlay">
          <div className="modal-box">
            <div className="modal-header">
              <div>
                <h2>Insert Image</h2>
                <p>Upload a file, paste from clipboard (Ctrl+V), or enter URL.</p>
              </div>
              <button className="modal-close" onClick={() => setImageModal(false)}>
                ×
              </button>
            </div>

            <div className="modal-body-column">
              <label className="file-upload-dropzone">
                📁 Click to upload image file
                <input
                  type="file"
                  accept="image/*"
                  ref={imageInputRef}
                  onChange={handleFileUpload}
                  style={{ display: "none" }}
                />
              </label>

              <div className="modal-divider"><span>OR</span></div>

              <label className="formula-label">
                Image Web URL
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://example.com/image.png"
                />
              </label>
            </div>

            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setImageModal(false)}>
                Cancel
              </button>
              <button className="primary-modal-btn" onClick={insertImageFromUrl}>
                Insert URL
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TABLE MODAL */}
      {tableModal && (
        <div className="modal-overlay">
          <div className="modal-box">
            <div className="modal-header">
              <div>
                <h2>Insert Table</h2>
                <p>Select table grid dimensions.</p>
              </div>
              <button className="modal-close" onClick={() => setTableModal(false)}>
                ×
              </button>
            </div>

            <div className="modal-form">
              <label>
                Rows
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={tableRows}
                  onChange={(e) => setTableRows(e.target.value)}
                />
              </label>

              <label>
                Columns
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={tableColumns}
                  onChange={(e) => setTableColumns(e.target.value)}
                />
              </label>
            </div>

            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setTableModal(false)}>
                Cancel
              </button>
              <button className="primary-modal-btn" onClick={createTable}>
                Insert
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MATH FORMULA MODAL */}
      {mathModal && (
        <div className="modal-overlay">
          <div className="modal-box formula-modal">
            <div className="modal-header">
              <div>
                <h2>Insert Math Formula</h2>
                <p>Type a formula using valid LaTeX syntax.</p>
              </div>
              <button className="modal-close" onClick={() => setMathModal(false)}>
                ×
              </button>
            </div>

            <label className="formula-label">
              LaTeX Equation
              <textarea
                rows={3}
                value={formula}
                onChange={(e) => setFormula(e.target.value)}
                placeholder="e.g. E = mc^2"
              />
            </label>

            <div className="formula-examples">
              <button onClick={() => setFormula("f(x) = ax^2 + bx + c")}>Quadratic</button>
              <button onClick={() => setFormula("\\int_{a}^{b} x^2 dx")}>Integral</button>
              <button onClick={() => setFormula("\\sum_{i=1}^{n} i")}>Summation</button>
            </div>

            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setMathModal(false)}>
                Cancel
              </button>
              <button className="primary-modal-btn" onClick={insertFormula}>
                Insert
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM SPACING MODAL */}
      {customSpacingModal && (
        <div className="modal-overlay">
          <div className="modal-box spacing-modal">
            <div className="modal-header">
              <div>
                <h2>Custom Spacing</h2>
                <p>Adjust line height and paragraph margins.</p>
              </div>
              <button className="modal-close" onClick={() => setCustomSpacingModal(false)}>
                ×
              </button>
            </div>

            <div className="modal-form">
              <label>
                Line Height
                <input
                  type="text"
                  value={customLineHeight}
                  onChange={(e) => setCustomLineHeight(e.target.value)}
                  placeholder="e.g. 1.75"
                />
              </label>

              <label>
                Spacing Before (px)
                <input
                  type="number"
                  value={spacingBefore}
                  onChange={(e) => setSpacingBefore(e.target.value)}
                />
              </label>

              <label>
                Spacing After (px)
                <input
                  type="number"
                  value={spacingAfter}
                  onChange={(e) => setSpacingAfter(e.target.value)}
                />
              </label>
            </div>

            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setCustomSpacingModal(false)}>
                Cancel
              </button>
              <button className="primary-modal-btn" onClick={applyCustomSpacing}>
                Apply Spacing
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}