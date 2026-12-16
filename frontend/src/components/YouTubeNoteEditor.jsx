import React, { useEffect, useRef, useState } from "react";
import API_BASE_URL from "../config/api";
import {
  useEditor,
  EditorContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
} from "@tiptap/react";
import { useNavigate, useParams } from "react-router-dom";

import { Node, mergeAttributes } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Link from "@tiptap/extension-link";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import OrderedList from "@tiptap/extension-ordered-list";
import Paragraph from "@tiptap/extension-paragraph";
import Heading from "@tiptap/extension-heading";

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
import "./YouTubeNoteEditor.css";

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

// Convert common YouTube share links into an embeddable player URL.
function toYouTubeEmbedUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";

  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    let videoId = "";

    if (host === "youtu.be") {
      videoId = parsed.pathname.split("/").filter(Boolean)[0] || "";
    } else if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      if (parsed.pathname.startsWith("/embed/")) {
        videoId = parsed.pathname.split("/").filter(Boolean)[1] || "";
      } else {
        videoId = parsed.searchParams.get("v") ||
          parsed.pathname.match(/^\/(?:shorts|live|v)\/([^/?]+)/)?.[1] || "";
      }
    }

    if (!videoId) return raw;

    const embedUrl = new URL(`https://www.youtube.com/embed/${videoId}`);
    const start = parsed.searchParams.get("start") || parsed.searchParams.get("t");
    if (start) {
      const seconds = /^\d+$/.test(start)
        ? Number(start)
        : (start.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/) || [])
            .slice(1)
            .reduce((total, part, index) => total + (Number(part || 0) * [3600, 60, 1][index]), 0);
      if (seconds > 0) embedUrl.searchParams.set("start", String(seconds));
    }
    return embedUrl.toString();
  } catch {
    return raw;
  }
}

const defaultContent = `
<h1>Start writing your note...</h1>
<p>Write your study material here. Paste images using <strong>Ctrl+V</strong>, click them to edit sizing, borders, crop, or text wrapping. Use the YouTube sidebar to watch along with your lectures!</p>
`;

/* =========================================================
   WORD-STYLE ADVANCED PICTURE FORMAT COMPONENT (NODE VIEW)
========================================================= */
const ResizableImageComponent = (props) => {
  const { node, updateAttributes, selected, deleteNode } = props;

  const [activeTab, setActiveTab] = useState("size");
  const startPos = useRef({ x: 0, y: 0, width: 320, height: 220 });

  const width = parseInt(node.attrs.width, 10) || 320;
  const height = parseInt(node.attrs.height, 10) || 220;
  const align = node.attrs.align || "center";
  const borderColor = node.attrs.borderColor || "#6366f1";
  const borderWidth = node.attrs.borderWidth ?? 0;
  const borderStyle = node.attrs.borderStyle || "solid";

  const cropTop = node.attrs.cropTop || 0;
  const cropBottom = node.attrs.cropBottom || 0;
  const cropLeft = node.attrs.cropLeft || 0;
  const cropRight = node.attrs.cropRight || 0;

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

      if (handle.includes("r")) newWidth += deltaX;
      if (handle.includes("l")) newWidth -= deltaX;
      if (handle.includes("b")) newHeight += deltaY;
      if (handle.includes("t")) newHeight -= deltaY;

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
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </div>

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
              {activeTab === "size" && (
                <div className="toolbar-panel-row">
                  <label>
                    Width (px):
                    <input
                      type="number"
                      min="50"
                      max="1000"
                      value={width}
                      onChange={(e) => updateAttributes({ width: `${Number(e.target.value)}px` })}
                    />
                  </label>
                  <label>
                    Height (px):
                    <input
                      type="number"
                      min="50"
                      max="1000"
                      value={height}
                      onChange={(e) => updateAttributes({ height: `${Number(e.target.value)}px` })}
                    />
                  </label>
                </div>
              )}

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
                      onChange={(e) => updateAttributes({ borderWidth: Number(e.target.value) })}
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

              {activeTab === "crop" && (
                <div className="toolbar-panel-grid">
                  <label>
                    Top:
                    <input
                      type="range"
                      min="0"
                      max="40"
                      value={cropTop}
                      onChange={(e) => updateAttributes({ cropTop: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    Bottom:
                    <input
                      type="range"
                      min="0"
                      max="40"
                      value={cropBottom}
                      onChange={(e) => updateAttributes({ cropBottom: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    Left:
                    <input
                      type="range"
                      min="0"
                      max="40"
                      value={cropLeft}
                      onChange={(e) => updateAttributes({ cropLeft: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    Right:
                    <input
                      type="range"
                      min="0"
                      max="40"
                      value={cropRight}
                      onChange={(e) => updateAttributes({ cropRight: Number(e.target.value) })}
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

              {activeTab === "wrap" && (
                <div className="toolbar-panel-row">
                  <button
                    className={`wrap-btn ${align === "inline" ? "active" : ""}`}
                    onClick={() => updateAttributes({ align: "inline" })}
                  >
                    Inline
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
                    Center Break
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

// Register paragraph spacing attributes so line-height and margins persist in saved HTML.
const spacingAttributes = {
  style: {
    default: null,
    parseHTML: (element) => element.getAttribute("style") || null,
    renderHTML: () => ({}),
  },
  lineHeight: {
    default: null,
    parseHTML: (element) => element.style.lineHeight || null,
    renderHTML: () => ({}),
  },
};

const CustomParagraph = Paragraph.extend({
  addAttributes() {
    return { ...this.parent?.(), ...spacingAttributes };
  },
  renderHTML({ HTMLAttributes }) {
    const { style, lineHeight, ...otherAttributes } = HTMLAttributes;
    const combinedStyle = [style, lineHeight ? `line-height: ${lineHeight}` : null]
      .filter(Boolean)
      .join("; ");
    return ["p", mergeAttributes(otherAttributes, combinedStyle ? { style: combinedStyle } : {}), 0];
  },
});

const CustomHeading = Heading.extend({
  addAttributes() {
    return { ...this.parent?.(), ...spacingAttributes };
  },
  renderHTML({ node, HTMLAttributes }) {
    const { style, lineHeight, ...otherAttributes } = HTMLAttributes;
    const combinedStyle = [style, lineHeight ? `line-height: ${lineHeight}` : null]
      .filter(Boolean)
      .join("; ");
    return [
      `h${node.attrs.level}`,
      mergeAttributes(otherAttributes, combinedStyle ? { style: combinedStyle } : {}),
      0,
    ];
  },
});

const CustomOrderedList = OrderedList.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      listStyleType: {
        default: "decimal",
        parseHTML: (element) => {
          const style = element.style.listStyleType;
          if (style) return style;
          const type = element.getAttribute("type");
          if (type === "a") return "lower-alpha";
          if (type === "A") return "upper-alpha";
          if (type === "i") return "lower-roman";
          if (type === "I") return "upper-roman";
          return "decimal";
        },
        renderHTML: (attributes) => ({
          style: attributes.listStyleType && attributes.listStyleType !== "decimal"
            ? `list-style-type: ${attributes.listStyleType}`
            : null,
        }),
      },
    };
  },
  renderHTML({ HTMLAttributes }) {
    return ["ol", mergeAttributes(this.options.HTMLAttributes, HTMLAttributes), 0];
  },
});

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
  const [showYouTube, setShowYouTube] = useState(true); // YouTube Sidebar Toggle
  const [youtubeUrl, setYoutubeUrl] = useState("");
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
  const [isInsideTable, setIsInsideTable] = useState(false);
  const [zoom, setZoom] = useState(100);

  const saveTimer = useRef(null);
  const isLoadingNote = useRef(false);
  const imageInputRef = useRef(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: false, paragraph: false, orderedList: false }),
      CustomParagraph,
      CustomHeading.configure({ levels: [1, 2, 3, 4] }),
      CustomOrderedList,
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Link.configure({ openOnClick: false, autolink: true }),
      Highlight.configure({ multicolor: true }),
      TextStyle,
      Color,
      FontFamily,
      FontSize,
      CustomResizableImage.configure({ allowBase64: true }),
      Mathematics.configure({ katexOptions: { throwOnError: false } }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Table.configure({ resizable: true }),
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
    onSelectionUpdate: ({ editor }) => {
      // Keep the table toolbar in sync whenever the cursor/selection moves.
      setIsInsideTable(editor.isActive("table"));
    },
    onCreate: ({ editor }) => {
      updateOutline(editor);
      setIsInsideTable(editor.isActive("table"));
    },
  });

  const updateOutline = (ed) => {
    if (!ed) return;
    const headings = [];
    ed.state.doc.descendants((node, pos) => {
      if (node.type.name === "heading") {
        headings.push({ level: node.attrs.level, text: node.textContent, pos });
      }
    });
    setOutline(headings);
  };

  const scrollToHeading = (pos) => {
    if (!editor) return;
    editor.chain().focus().setTextSelection(pos).scrollIntoView().run();
  };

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
        setYoutubeUrl(toYouTubeEmbedUrl(note.youtubeUrl || ""));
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

  const actualSubject = subject === CUSTOM_SUBJECT ? customSubject.trim() || "Other" : subject;

  const saveNote = async (overrides = {}) => {
    if (!editor) return;

    try {
      setSaveStatus("Saving...");

      const noteData = {
        title,
        subject: actualSubject,
        content: editor.getHTML(),
        youtubeUrl: Object.prototype.hasOwnProperty.call(overrides, "youtubeUrl")
          ? overrides.youtubeUrl
          : youtubeUrl,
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

  const addTag = () => {
    const tag = newTag.trim();
    if (tag && !tags.includes(tag)) setTags((prev) => [...prev, tag]);
    setNewTag("");
  };

  const removeTag = (tagToRemove) => {
    setTags((prev) => prev.filter((tag) => tag !== tagToRemove));
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const src = event.target?.result;
      if (typeof src === "string") {
        editor.chain().focus().setImage({ src, alt: file.name }).run();
        setImageModal(false);
        setImageUrl("");
      }
      e.target.value = "";
    };
    reader.onerror = () => alert("Could not read this image file. Please try another image.");
    reader.readAsDataURL(file);
  };

  const insertImageFromUrl = () => {
    const src = imageUrl.trim();
    if (!src) {
      alert("Please enter an image URL.");
      return;
    }
    if (!/^https?:\/\//i.test(src) && !/^data:image\//i.test(src)) {
      alert("Please enter a valid http(s) image URL.");
      return;
    }
    editor.chain().focus().setImage({ src }).run();
    setImageModal(false);
    setImageUrl("");
  };

  const changeFontFamily = (e) => editor?.chain().focus().setFontFamily(e.target.value).run();
  const changeFontSize = (e) => editor?.chain().focus().setFontSize(e.target.value).run();
  const changeTextStyle = (e) => {
    const val = e.target.value;
    if (val === "paragraph") editor?.chain().focus().setParagraph().run();
    else editor?.chain().focus().setHeading({ level: Number(val) }).run();
  };

  const setTextColor = (e) => editor?.chain().focus().setColor(e.target.value).run();
  const setHighlightColor = (e) => editor?.chain().focus().setHighlight({ color: e.target.value }).run();
  const removeHighlight = () => editor?.chain().focus().unsetHighlight().run();

  const updateSelectedTextBlocks = (updates) => {
    if (!editor) return;
    const { from, to, empty } = editor.state.selection;
    const tr = editor.state.tr;
    const positions = [];

    if (empty) {
      const { $from } = editor.state.selection;
      for (let depth = $from.depth; depth > 0; depth--) {
        const node = $from.node(depth);
        if (node.type.name === "paragraph" || node.type.name === "heading") {
          positions.push({ node, pos: $from.before(depth) });
          break;
        }
      }
    } else {
      tr.doc.nodesBetween(from, to, (node, pos) => {
        if (node.type.name === "paragraph" || node.type.name === "heading") {
          positions.push({ node, pos });
        }
      });
    }

    if (!positions.length) {
      const { $from } = editor.state.selection;
      for (let depth = $from.depth; depth > 0; depth--) {
        const node = $from.node(depth);
        if (node.type.name === "paragraph" || node.type.name === "heading") {
          positions.push({ node, pos: $from.before(depth) });
          break;
        }
      }
    }

    positions.forEach(({ node, pos }) => {
      tr.setNodeMarkup(pos, undefined, { ...node.attrs, ...updates(node.attrs) });
    });

    if (positions.length) editor.view.dispatch(tr);
  };

  const setLineSpacing = (value) => {
    updateSelectedTextBlocks(() => ({ lineHeight: String(value) }));
  };

  const applyParagraphSpacing = (type, value) => {
    const numericValue = Math.max(0, Number(value) || 0);
    updateSelectedTextBlocks((attrs) => {
      const declarations = String(attrs.style || "")
        .split(";")
        .map((item) => item.trim())
        .filter(Boolean)
        .filter((item) => !/^margin-(top|bottom)\s*:/i.test(item));
      declarations.push(`${type === "before" ? "margin-top" : "margin-bottom"}: ${numericValue}px`);
      return { style: declarations.join("; ") };
    });
  };

  const applyCustomSpacing = () => {
    setLineSpacing(customLineHeight);
    applyParagraphSpacing("before", spacingBefore);
    applyParagraphSpacing("after", spacingAfter);
    setCustomSpacingModal(false);
  };

  const createTable = () => {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .insertTable({
        rows: Math.max(1, Number(tableRows)),
        cols: Math.max(1, Number(tableColumns)),
        withHeaderRow: true,
      })
      .run();
    setTableModal(false);
  };

  const tableCommand = (command) => {
    if (!editor || typeof editor.chain().focus()[command] !== "function") return;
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
    document.querySelectorAll(".ProseMirror table").forEach((t) => {
      t.style.setProperty("--table-border-color", color);
    });
  };

  const insertFormula = () => {
    if (!editor || !formula.trim()) return;
    const latex = formula.trim();

    // Mathematics extension provides blockMath; use its node when available.
    if (editor.schema.nodes.blockMath) {
      const inserted = editor
        .chain()
        .focus()
        .insertContent({ type: "blockMath", attrs: { latex } })
        .run();

      if (inserted) {
        setMathModal(false);
        return;
      }
    }

    // Fallback: insert readable LaTeX text instead of silently doing nothing.
    editor.chain().focus().insertContent(`\n$$${latex}$$\n`).run();
    setMathModal(false);
  };

  const toggleFavorite = async () => {
    const newValue = !isFavorite;
    setIsFavorite(newValue);
    if (!currentNoteId || !editor) return;

    try {
      await fetch(`${API_URL}/${currentNoteId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          subject: actualSubject,
          content: editor.getHTML(),
          youtubeUrl,
          tags,
          isFavorite: newValue,
        }),
      });
      setSaveStatus("Saved");
    } catch (error) {
      console.error("Favorite error:", error);
    }
  };

  const deleteNote = async () => {
    if (!window.confirm("Are you sure you want to delete this note?")) return;
    if (!currentNoteId) return navigate("/dashboard");

    try {
      setSaveStatus("Deleting...");
      await fetch(`${API_URL}/${currentNoteId}`, { method: "DELETE" });
      navigate("/dashboard");
    } catch (error) {
      console.error("Delete error:", error);
      alert("Could not delete note.");
      setSaveStatus("Error");
    }
  };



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
        <span>Loading Note Editor...</span>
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

          </div>

          <div className="header-actions">
            <button
              className={`header-action-btn ${showOutline ? "active-toggle" : ""}`}
              onClick={() => setShowOutline(!showOutline)}
            >
              📑 Outline
            </button>
            <button
              className={`header-action-btn ${showYouTube ? "active-toggle" : ""}`}
              onClick={() => setShowYouTube(!showYouTube)}
            >
              ▶ YouTube
            </button>
            <button
              className={`header-action-btn ${darkPaper ? "active-toggle" : ""}`}
              onClick={() => setDarkPaper(!darkPaper)}
            >
              🌙 Dark Canvas
            </button>
            <button className="header-action-btn focus-btn" onClick={() => setFocusMode(true)}>
              ⛶ Focus Mode
            </button>
            <button className="header-action-btn print-btn" onClick={() => window.print()}>
              🖨 Print
            </button>
            <button
              className={`header-icon-btn ${isFavorite ? "favorite-active" : ""}`}
              onClick={toggleFavorite}
            >
              {isFavorite ? "★" : "☆"}
            </button>
            <button className="header-icon-btn delete-header-btn" onClick={deleteNote}>
              🗑
            </button>
            <div className="header-right-note-controls">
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
          </div>
        </header>
      )}

      {/* TWO-ROW RIBBON TOOLBAR */}
      {!focusMode && (
        <div className="editor-ribbon">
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
                <button className="ribbon-btn" onClick={removeHighlight}>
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

            <div className="ribbon-section list-section">
              <span className="ribbon-section-label">LISTS</span>
              <div className="ribbon-buttons">
                <button className="ribbon-btn list-btn" onClick={() => editor.chain().focus().toggleBulletList().run()}>
                  • Bullet
                </button>
                <button className="ribbon-btn list-btn" onClick={() => {
                  editor.chain().focus().toggleOrderedList().run();
                  editor.chain().focus().updateAttributes("orderedList", { listStyleType: "decimal" }).run();
                }}>
                  1. Number
                </button>
                <button className="ribbon-btn list-btn" onClick={() => {
                  editor.chain().focus().toggleOrderedList().run();
                  editor.chain().focus().updateAttributes("orderedList", { listStyleType: "lower-alpha" }).run();
                }}>
                  a. Letter
                </button>
                <button className="ribbon-btn list-btn" onClick={() => editor.chain().focus().toggleTaskList().run()}>
                  ☑ Task
                </button>
              </div>
            </div>
          </div>

          <div className="ribbon-row ribbon-row-two">
            <div className="ribbon-section tags-ribbon-section">
              <span className="ribbon-section-label">TAGS</span>
              <div className="tags-section tags-ribbon-content">
                <div className="tags-list">
                  {tags.map((tag) => (
                    <span key={tag} className="tag">
                      #{tag}
                      <button className="remove-tag" onClick={() => removeTag(tag)}>×</button>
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
                <button className="ribbon-btn" onClick={() => setCustomSpacingModal(true)}>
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
                <button className="ribbon-feature-btn page-feature" onClick={() => editor.chain().focus().insertPageBreak().run()}>
                  ⎘ Page Break
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DYNAMIC TABLE TOOLBAR */}
      {!focusMode && isInsideTable && (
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
            <input type="color" value={tableBorderColor} onChange={changeTableBorderColor} />
          </div>
        </div>
      )}

      {/* DOCUMENT CANVAS & SIDEBARS */}
      <div className="document-area">
        {!focusMode && showOutline && (
          <aside className="outline-sidebar">
            <div className="outline-header">
              <span>OUTLINE</span>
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

        <div
          className={`document-page ${darkPaper ? "dark-canvas" : ""}`}
          style={{ transform: `scale(${zoom / 100})`, transformOrigin: "top center" }}
        >
          <div className="document-content">
            <EditorContent editor={editor} />
          </div>
        </div>

        {!focusMode && showYouTube && (
          <aside className="youtube-sidebar">
            <div className="youtube-header">
              <span>LECTURE VIDEO</span>
              <button className="outline-close-btn" onClick={() => setShowYouTube(false)}>
                ×
              </button>
            </div>
            <div className="youtube-embed-wrapper">
              {youtubeUrl ? (
                <iframe
                  width="100%"
                  height="180"
                  src={youtubeUrl}
                  title="YouTube lecture video player"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className="youtube-empty-state">No lecture video is attached to this note yet.</div>
              )}
            </div>
          </aside>
        )}

        {focusMode && (
          <button className="exit-focus-btn" onClick={() => setFocusMode(false)}>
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

      {/* MODALS */}
      {mathModal && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Insert formula">
          <div className="modal-box">
            <div className="modal-header">
              <h2>Insert Formula</h2>
              <button className="modal-close" onClick={() => setMathModal(false)} aria-label="Close">×</button>
            </div>
            <div className="modal-body-column">
              <label className="formula-label">
                Mathematical expression (LaTeX)
                <textarea
                  rows={3}
                  value={formula}
                  onChange={(e) => setFormula(e.target.value)}
                  placeholder="Example: \frac{-b \pm \sqrt{b^2-4ac}}{2a}"
                />
              </label>
              <p>Examples: <code>E = mc^2</code>, <code>{"\\frac{a}{b}"}</code>, <code>{"\\sqrt{x}"}</code></p>
            </div>
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setMathModal(false)}>Cancel</button>
              <button className="primary-modal-btn" onClick={insertFormula} disabled={!formula.trim()}>Insert Formula</button>
            </div>
          </div>
        </div>
      )}

      {tableModal && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Insert table">
          <div className="modal-box">
            <div className="modal-header">
              <h2>Insert Table</h2>
              <button className="modal-close" onClick={() => setTableModal(false)} aria-label="Close">×</button>
            </div>
            <div className="modal-body-column">
              <label className="formula-label">
                Rows
                <input type="number" min="1" max="30" value={tableRows}
                  onChange={(e) => setTableRows(Math.max(1, Math.min(30, Number(e.target.value) || 1)))} />
              </label>
              <label className="formula-label">
                Columns
                <input type="number" min="1" max="15" value={tableColumns}
                  onChange={(e) => setTableColumns(Math.max(1, Math.min(15, Number(e.target.value) || 1)))} />
              </label>
            </div>
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setTableModal(false)}>Cancel</button>
              <button className="primary-modal-btn" onClick={createTable}>Insert Table</button>
            </div>
          </div>
        </div>
      )}

      {customSpacingModal && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Paragraph spacing options">
          <div className="modal-box">
            <div className="modal-header">
              <h2>Spacing Options</h2>
              <button className="modal-close" onClick={() => setCustomSpacingModal(false)} aria-label="Close">×</button>
            </div>
            <div className="modal-body-column">
              <label className="formula-label">
                Line spacing
                <select value={customLineHeight} onChange={(e) => setCustomLineHeight(e.target.value)}>
                  <option value="1">Single (1.0)</option>
                  <option value="1.15">Compact (1.15)</option>
                  <option value="1.5">1.5 lines</option>
                  <option value="1.75">Normal (1.75)</option>
                  <option value="2">Double (2.0)</option>
                </select>
              </label>
              <label className="formula-label">Space before (px)
                <input type="number" min="0" max="100" value={spacingBefore}
                  onChange={(e) => setSpacingBefore(e.target.value)} />
              </label>
              <label className="formula-label">Space after (px)
                <input type="number" min="0" max="100" value={spacingAfter}
                  onChange={(e) => setSpacingAfter(e.target.value)} />
              </label>
              <p>Select a paragraph or heading first to apply spacing to selected text blocks.</p>
            </div>
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setCustomSpacingModal(false)}>Cancel</button>
              <button className="primary-modal-btn" onClick={applyCustomSpacing}>Apply Spacing</button>
            </div>
          </div>
        </div>
      )}

      {imageModal && (
        <div className="modal-overlay">
          <div className="modal-box">
            <div className="modal-header">
              <h2>Insert Image</h2>
              <button className="modal-close" onClick={() => setImageModal(false)}>
                ×
              </button>
            </div>
            <div className="modal-body-column">
              <label className="file-upload-dropzone">
                📁 Select image file from device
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
    </div>
  );
}