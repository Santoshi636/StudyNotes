// extension/content.js

(function () {
  const API_BASE_URL = "https://studynote-backend.vercel.app";
  const APP_BASE_URL = "https://studynote-frontend-one.vercel.app";
  let panel = null;

  function createPanel() {
    if (document.getElementById("studynote-panel")) return;

    panel = document.createElement("div");
    panel.id = "studynote-panel";
    
    const defaultTitle = document.title || "Lecture Note";

    panel.innerHTML = `
      <div id="studynote-header">
        <div class="studynote-brand-group">
          <div class="studynote-brand-badge">
            <span class="brand-icon" aria-hidden="true">
              <svg viewBox="0 0 48 48" width="16" height="16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M9 10.5C15 8 20 9.5 24 13V38C20 34.5 15 33 9 35V10.5Z" fill="#1a1a1a"/>
                <path d="M39 10.5C33 8 28 9.5 24 13V38C28 34.5 33 33 39 35V10.5Z" fill="#1a1a1a"/>
                <path d="M24 13V38" stroke="#1a1a1a" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </span>
            <span>StudyNote</span>
          </div>
        </div>
        <div class="studynote-window-controls">
          <button id="studynote-theme-btn" title="Toggle Theme">🌙</button>
          <button id="studynote-min-btn" title="Minimize">▲</button>
          <button id="studynote-close-btn" title="Close">×</button>
        </div>
      </div>

      <!-- Word Processor Formatting Toolbar -->
      <div class="studynote-formatting-bar">
        <button type="button" data-command="formatBlock" data-value="P">Normal</button>
        <button type="button" data-command="formatBlock" data-value="H1">H1</button>
        <button type="button" data-command="formatBlock" data-value="H2">H2</button>
        <button type="button" data-command="bold"><b>B</b></button>
        <button type="button" data-command="italic"><i>I</i></button>
        <button type="button" data-command="underline"><u>U</u></button>
        <button type="button" data-command="insertUnorderedList" title="Bulleted list">• Bullet</button>
        <button type="button" data-command="insertOrderedList" title="Numbered list">1. Number</button>
        <button type="button" data-list-style="lower-alpha" title="Lettered list">a. Letter</button>
        <label title="Text Color">🎨 <input type="color" id="sn-text-color" value="#333333"></label>
        <label title="Highlight Color">🖍️ <input type="color" id="sn-highlight-color" value="#ffd84d"></label>
      </div>

      <div class="studynote-actions-bar">
        <button id="studynote-snap-btn" class="studynote-action-pill">📸 Snap</button>
        <button id="studynote-time-btn" class="studynote-action-pill">⏱️ Timestamp</button>
        <button id="studynote-dictate-btn" class="studynote-action-pill">🎙️ Dictate</button>
        <button id="studynote-save-btn" class="studynote-action-pill" style="background: #7b68ee; color: #fff; border-color: #7b68ee; font-weight: 600;">💾 Save</button>
      </div>

      <div id="studynote-body">
        <input type="text" id="studynote-title" class="studynote-title-input" value="${defaultTitle}" placeholder="Enter Title">
        
        <div id="studynote-editor" contenteditable="true" placeholder="Start taking notes here..."></div>

        <div class="studynote-footer-row">
          <a href="${APP_BASE_URL}/dashboard" target="_blank" rel="noopener noreferrer" class="studynote-view-notes-link">View Notes ↗</a>
          <div class="studynote-sync-indicator" id="studynote-sync-status">
            <span class="studynote-sync-dot" id="studynote-sync-dot"></span>
            <span id="studynote-sync-text">Draft Saved</span>
          </div>
          <div id="studynote-status"></div>
        </div>
      </div>
    `;

    document.body.appendChild(panel);

    // --- Dark / Light Mode ---
    const themeBtn = document.getElementById("studynote-theme-btn");
    let savedTheme = "light";
    try { savedTheme = localStorage.getItem("studynote_theme") || "light"; } catch (_) {}
    if (savedTheme === "dark") {
      panel.classList.add("dark-mode");
      themeBtn.textContent = "☀️";
    }

    themeBtn.addEventListener("click", () => {
      panel.classList.toggle("dark-mode");
      const isDark = panel.classList.contains("dark-mode");
      themeBtn.textContent = isDark ? "☀️" : "🌙";
      try { localStorage.setItem("studynote_theme", isDark ? "dark" : "light"); } catch (_) {}
    });

    // --- Draggable Panel ---
    const header = document.getElementById("studynote-header");
    let isDragging = false;
    let panelStartX, panelStartY, initialLeft, initialTop;

    header.addEventListener("mousedown", (e) => {
      if (e.target.tagName === "BUTTON" || e.target.closest("button")) return;
      isDragging = true;
      const rect = panel.getBoundingClientRect();
      panelStartX = e.clientX;
      panelStartY = e.clientY;
      initialLeft = rect.left;
      initialTop = rect.top;
      
      panel.style.right = "auto";
      panel.style.left = `${initialLeft}px`;
      panel.style.top = `${initialTop}px`;

      document.addEventListener("mousemove", onMouseMove);
      document.addEventListener("mouseup", onMouseUp);
      e.preventDefault();
    });

    function onMouseMove(e) {
      if (!isDragging) return;
      panel.style.left = `${initialLeft + (e.clientX - panelStartX)}px`;
      panel.style.top = `${initialTop + (e.clientY - panelStartY)}px`;
    }

    function onMouseUp() {
      isDragging = false;
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
    }

    // --- Window Controls ---
    const minBtn = document.getElementById("studynote-min-btn");
    const closeBtn = document.getElementById("studynote-close-btn");
    const bodyDiv = document.getElementById("studynote-body");
    const formattingBar = panel.querySelector(".studynote-formatting-bar");
    const actionsBar = panel.querySelector(".studynote-actions-bar");

    minBtn.addEventListener("click", () => {
      panel.classList.toggle("minimized");
      const isMin = panel.classList.contains("minimized");
      bodyDiv.style.display = isMin ? "none" : "flex";
      formattingBar.style.display = isMin ? "none" : "flex";
      actionsBar.style.display = isMin ? "none" : "flex";
      minBtn.textContent = isMin ? "▼" : "▲";
    });

    closeBtn.addEventListener("click", () => {
      panel.remove();
      panel = null;
    });

      // --- StudyNote Editor Elements ---
    const titleInput = document.getElementById("studynote-title");
    const editor = document.getElementById("studynote-editor");
    const statusDiv = document.getElementById("studynote-status");
    const syncDot = document.getElementById("studynote-sync-dot");
    const syncText = document.getElementById("studynote-sync-text");

    // --- Prevent YouTube Keyboard Shortcuts ---
    function stopYouTubeShortcuts(event) {
      event.stopImmediatePropagation();
    }

    ["keydown", "keypress", "keyup"].forEach((eventType) => {
      panel.addEventListener(
        eventType,
        stopYouTubeShortcuts,
        true
      );
    });

    // --- Word Processor Styling Actions ---
    // Keep the editor selection active when the toolbar is clicked.
    let savedSelection = null;
    function rememberEditorSelection() {
      const selection = window.getSelection();
      if (selection && selection.rangeCount && editor.contains(selection.anchorNode)) {
        savedSelection = selection.getRangeAt(0).cloneRange();
      }
    }
    function restoreEditorSelection() {
      editor.focus();
      if (!savedSelection) return;
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(savedSelection);
    }
    editor.addEventListener("keyup", rememberEditorSelection);
    editor.addEventListener("mouseup", rememberEditorSelection);
    editor.addEventListener("input", rememberEditorSelection);
    panel.querySelectorAll(".studynote-formatting-bar button[data-command]").forEach((btn) => {
      btn.addEventListener("mousedown", (event) => {
        rememberEditorSelection();
        event.preventDefault();
      });
      btn.addEventListener("click", () => {
        restoreEditorSelection();
        document.execCommand(btn.getAttribute("data-command"), false, btn.getAttribute("data-value") || null);
        rememberEditorSelection();
        saveDraft();
      });
    });

    panel.querySelectorAll(".studynote-formatting-bar button[data-list-style]").forEach((btn) => {
      btn.addEventListener("mousedown", (event) => {
        rememberEditorSelection();
        event.preventDefault();
      });
      btn.addEventListener("click", () => {
        restoreEditorSelection();
        const selection = window.getSelection();
        let list = selection && selection.anchorNode;
        if (list && list.nodeType === Node.TEXT_NODE) list = list.parentElement;
        list = list && list.closest ? list.closest("ol") : null;
        if (!list) {
          document.execCommand("insertOrderedList", false, null);
          const currentSelection = window.getSelection();
          let node = currentSelection && currentSelection.anchorNode;
          if (node && node.nodeType === Node.TEXT_NODE) node = node.parentElement;
          list = node && node.closest ? node.closest("ol") : null;
        }
        if (list) {
          list.style.listStyleType = btn.getAttribute("data-list-style");
          list.setAttribute("type", btn.getAttribute("data-list-style") === "upper-alpha" ? "A" : "a");
        }
        rememberEditorSelection();
        saveDraft();
      });
    });

    document.getElementById("sn-text-color").addEventListener("mousedown", rememberEditorSelection);
    document.getElementById("sn-highlight-color").addEventListener("mousedown", rememberEditorSelection);
    document.getElementById("sn-text-color").addEventListener("input", (e) => {
      restoreEditorSelection();
      document.execCommand("foreColor", false, e.target.value);
      rememberEditorSelection();
      saveDraft();
    });

    document.getElementById("sn-highlight-color").addEventListener("input", (e) => {
      restoreEditorSelection();
      document.execCommand("hiliteColor", false, e.target.value);
      rememberEditorSelection();
      saveDraft();
    });

    // --- Draft Recovery & Storage Quota Handling ---
    // Ignore video playback timestamps so each lecture has one stable draft key.
    const draftUrl = new URL(window.location.href);
    ["t", "start", "time_continue"].forEach((key) => draftUrl.searchParams.delete(key));
    const lectureUrl = draftUrl.href;
    const draftKey = `studynote_draft_${lectureUrl}`;
    const cloudIdKey = `studynote_cloud_id_${lectureUrl}`;

    let hasLocalDraft = false;
    try {
      const savedDraft = localStorage.getItem(draftKey);
      if (savedDraft) {
        const draftData = JSON.parse(savedDraft);
        titleInput.value = draftData.title || defaultTitle;
        editor.innerHTML = draftData.content || "";
        hasLocalDraft = true;
      }
    } catch (error) {
      console.warn("StudyNote could not recover its local draft:", error);
      syncText.textContent = "Draft Recovery Failed";
    }

    function saveDraft() {
      try {
        const tempDiv = document.createElement("div");
        tempDiv.innerHTML = editor.innerHTML;
        // Store text and formatting locally, not large embedded screenshots.
        tempDiv.querySelectorAll("img").forEach((img) => img.remove());
        const draftData = JSON.stringify({ title: titleInput.value, content: tempDiv.innerHTML });
        localStorage.setItem(draftKey, draftData);
        syncDot.classList.remove("synced");
        syncText.textContent = "Draft Saved";
        return true;
      } catch (error) {
        console.warn("StudyNote local draft could not be saved:", error);
        syncText.textContent = "Storage Full — Save to Cloud";
        statusDiv.textContent = "⚠️ Local draft storage is full. Your current editor content is still open; click Save to send it to MongoDB.";
        return false;
      }
    }

    titleInput.addEventListener("input", saveDraft);
    editor.addEventListener("input", saveDraft);

    // Restore the saved MongoDB note when this lecture's panel is reopened.
    // A local unsaved draft takes priority so it is not overwritten by the cloud copy.
    async function loadSavedCloudNote() {
      if (hasLocalDraft) return;

      let cloudId = null;
      try { cloudId = localStorage.getItem(cloudIdKey); } catch (_) {}
      if (!cloudId) return;

      const saveButton = document.getElementById("studynote-save-btn");
      titleInput.disabled = true;
      editor.contentEditable = "false";
      saveButton.disabled = true;
      syncText.textContent = "Loading saved note…";

      try {
        const response = await fetch(`${API_BASE_URL}/api/notes/${encodeURIComponent(cloudId)}`);
        if (response.status === 404) {
          try { localStorage.removeItem(cloudIdKey); } catch (_) {}
          syncText.textContent = "Saved note not found";
          statusDiv.textContent = "The saved note could not be found in the database. Your existing dashboard note has not been changed.";
          return;
        }
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const savedNote = await response.json();
        if (savedNote && typeof savedNote === "object") {
          titleInput.value = savedNote.title || defaultTitle;
          editor.innerHTML = savedNote.content || "";
          syncDot.classList.add("synced");
          syncText.textContent = "Cloud Synced";
          statusDiv.textContent = "Previous lecture notes restored.";
        }
      } catch (error) {
        console.error("StudyNote could not restore the cloud note:", error);
        syncText.textContent = "Cloud Load Failed";
        statusDiv.textContent = `Could not load the saved note (${error.message || "network error"}). Please make sure the backend is running.`;
      } finally {
        titleInput.disabled = false;
        editor.contentEditable = "true";
        saveButton.disabled = false;
      }
    }

    loadSavedCloudNote();

    // --- Voice-to-Text Audio Dictation ---
    const dictateBtn = document.getElementById("studynote-dictate-btn");
    let recognition = null;
    let isRecording = false;

    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        if (event.results[event.results.length - 1].isFinal) {
          editor.focus();
          document.execCommand("insertText", false, " " + transcript + " ");
          saveDraft();
        }
      };

      recognition.onerror = (event) => {
        statusDiv.textContent = `🎙️ Dictation error: ${event.error}. Check microphone permission and internet connection.`;
        if (event.error !== "no-speech") stopDictation();
      };

      recognition.onend = () => {
        if (isRecording) {
          try { recognition.start(); } catch (e) {}
        }
      };
    }

    function stopDictation() {
      isRecording = false;
      if (recognition) {
        try { recognition.stop(); } catch (e) {}
      }
      dictateBtn.classList.remove("recording");
      dictateBtn.textContent = "🎙️ Dictate";
    }

    dictateBtn.addEventListener("click", () => {
      if (!recognition) {
        alert("Speech recognition is not supported in this browser.");
        return;
      }
      if (isRecording) {
        stopDictation();
      } else {
        try {
          recognition.start();
          isRecording = true;
          dictateBtn.classList.add("recording");
          dictateBtn.textContent = "🔴 Listening...";
          statusDiv.textContent = "🎙️ Listening… speak clearly.";
        } catch (error) {
          statusDiv.textContent = "🎙️ Could not start dictation. Try again and allow microphone access.";
        }
      }
    });

    // --- Floating Image Toolbar & Interactive Crop Modal ---
    let activeImage = null;
    let imageToolbar = null;

    function removeImageToolbar() {
      if (imageToolbar) {
        imageToolbar.remove();
        imageToolbar = null;
      }
    }

    editor.addEventListener("click", (e) => {
      if (e.target.tagName === "IMG") {
        activeImage = e.target;
        editor.querySelectorAll("img").forEach(img => img.classList.remove("selected"));
        activeImage.classList.add("selected");
        showImageToolbar(activeImage);
      } else {
        removeImageToolbar();
        editor.querySelectorAll("img").forEach(img => img.classList.remove("selected"));
      }
    });

    function showImageToolbar(img) {
      removeImageToolbar();
      imageToolbar = document.createElement("div");
      imageToolbar.className = "sn-image-toolbar";
      imageToolbar.innerHTML = `
        <button id="sn-tb-write">Write</button>
        <button id="sn-tb-crop">Crop</button>
        <button id="sn-tb-save">Save</button>
        <button id="sn-tb-del">Delete</button>
      `;

      const rect = img.getBoundingClientRect();
      const panelRect = panel.getBoundingClientRect();
      imageToolbar.style.top = `${rect.top - panelRect.top - 32}px`;
      imageToolbar.style.left = `${rect.left - panelRect.left}px`;
      panel.appendChild(imageToolbar);

      document.getElementById("sn-tb-write").onclick = () => {
        img.insertAdjacentHTML('afterend', '<br><p>Add your note here...</p>');
        saveDraft();
        removeImageToolbar();
      };

      document.getElementById("sn-tb-crop").onclick = () => {
        openCropModal(img);
        removeImageToolbar();
      };

      document.getElementById("sn-tb-save").onclick = () => {
        statusDiv.textContent = "💾 Image saved!";
        setTimeout(() => { statusDiv.textContent = ""; }, 2000);
        removeImageToolbar();
      };

      document.getElementById("sn-tb-del").onclick = () => {
        img.remove();
        saveDraft();
        removeImageToolbar();
      };
    }

    function openCropModal(img) {
      const overlay = document.createElement("div");
      overlay.id = "sn-crop-overlay";
      overlay.innerHTML = `
        <div class="sn-crop-box" id="sn-crop-box">
          <img src="${img.src}" id="sn-crop-img" />
          <div class="sn-crop-selection" id="sn-crop-sel" style="top: 10px; left: 10px; width: 80%; height: 80%;">
            <div class="sn-crop-handle tl" data-handle="tl"></div>
            <div class="sn-crop-handle tr" data-handle="tr"></div>
            <div class="sn-crop-handle bl" data-handle="bl"></div>
            <div class="sn-crop-handle br" data-handle="br"></div>
          </div>
        </div>
        <div class="sn-crop-actions">
          <button id="sn-crop-confirm">Apply Crop</button>
          <button class="cancel" id="sn-crop-cancel">Cancel</button>
        </div>
      `;
      document.body.appendChild(overlay);

      const cropImg = document.getElementById("sn-crop-img");
      const cropSel = document.getElementById("sn-crop-sel");

      let activeHandle = null;
      let cropStartX, cropStartY, startLeft, startTop, startWidth, startHeight;

      cropSel.addEventListener("mousedown", (e) => {
        if (e.target.classList.contains("sn-crop-handle")) {
          activeHandle = e.target.getAttribute("data-handle");
          cropStartX = e.clientX;
          cropStartY = e.clientY;
          startLeft = cropSel.offsetLeft;
          startTop = cropSel.offsetTop;
          startWidth = cropSel.offsetWidth;
          startHeight = cropSel.offsetHeight;
          e.stopPropagation();
        }
      });

      const onCropMouseMove = (e) => {
        if (!activeHandle) return;
        const dx = e.clientX - cropStartX;
        const dy = e.clientY - cropStartY;

        let newW = startWidth, newH = startHeight, newL = startLeft, newT = startTop;
        if (activeHandle.includes("r")) newW = Math.max(30, startWidth + dx);
        if (activeHandle.includes("b")) newH = Math.max(30, startHeight + dy);
        if (activeHandle.includes("l")) {
          newL = Math.max(0, startLeft + dx);
          newW = Math.max(30, startWidth - dx);
        }
        if (activeHandle.includes("t")) {
          newT = Math.max(0, startTop + dy);
          newH = Math.max(30, startHeight - dy);
        }
        cropSel.style.left = `${newL}px`;
        cropSel.style.top = `${newT}px`;
        cropSel.style.width = `${newW}px`;
        cropSel.style.height = `${newH}px`;
      };

      const onCropMouseUp = () => { activeHandle = null; };

      document.addEventListener("mousemove", onCropMouseMove);
      document.addEventListener("mouseup", onCropMouseUp);

      document.getElementById("sn-crop-cancel").onclick = () => {
        document.removeEventListener("mousemove", onCropMouseMove);
        document.removeEventListener("mouseup", onCropMouseUp);
        overlay.remove();
      };

      document.getElementById("sn-crop-confirm").onclick = () => {
        document.removeEventListener("mousemove", onCropMouseMove);
        document.removeEventListener("mouseup", onCropMouseUp);

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        const imageObj = new Image();

        imageObj.onload = () => {
          const displayedWidth = cropImg.clientWidth;
          const displayedHeight = cropImg.clientHeight;
          const naturalWidth = imageObj.naturalWidth;
          const naturalHeight = imageObj.naturalHeight;

          const scaleX = naturalWidth / displayedWidth;
          const scaleY = naturalHeight / displayedHeight;

          const selRect = cropSel.getBoundingClientRect();
          const imgRect = cropImg.getBoundingClientRect();

          const cropX = Math.max(0, (selRect.left - imgRect.left) * scaleX);
          const cropY = Math.max(0, (selRect.top - imgRect.top) * scaleY);
          const cropW = Math.min(selRect.width * scaleX, naturalWidth - cropX);
          const cropH = Math.min(selRect.height * scaleY, naturalHeight - cropY);

          canvas.width = cropW;
          canvas.height = cropH;

          ctx.drawImage(imageObj, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
          img.src = canvas.toDataURL();
          saveDraft();
          overlay.remove();
          statusDiv.textContent = "✂️ Cropped successfully!";
          setTimeout(() => { statusDiv.textContent = ""; }, 2000);
        };
        imageObj.src = img.src;
      };
    }

    // --- Universal Video Timestamp Helper ---
    function getCurrentTimestamp() {
      const video = document.querySelector("video");
      const currentTime = video ? Math.floor(video.currentTime) : 0;
      const mins = Math.floor(currentTime / 60);
      const secs = currentTime % 60;
      const timeStr = `${mins}:${secs < 10 ? '0' : ''}${secs}`;
      
      const baseUrl = window.location.href.split('#')[0].split('&t=')[0];
      const timeLink = `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}t=${currentTime}`;

      return { timeStr, timeLink };
    }

    document.getElementById("studynote-time-btn").addEventListener("click", () => {
      const { timeStr, timeLink } = getCurrentTimestamp();
      const timeHtml = `<a href="${timeLink}" target="_blank" class="studynote-timestamp-tag">[⏱️ ${timeStr}]</a>&nbsp;`;
      editor.focus();
      document.execCommand("insertHTML", false, timeHtml);
      saveDraft();
      statusDiv.textContent = `⏱️ Added [${timeStr}]`;
      setTimeout(() => { statusDiv.textContent = ""; }, 2000);
    });

    // --- Universal Snapshot Capture with Timestamp ---
    document.getElementById("studynote-snap-btn").addEventListener("click", () => {
      const video = document.querySelector("video");
      if (!video) {
        statusDiv.textContent = "⚠️ No video found!";
        return;
      }

      const canvas = document.createElement("canvas");
      const sourceWidth = video.videoWidth || video.clientWidth || 1280;
      const sourceHeight = video.videoHeight || video.clientHeight || 720;
      const maxWidth = 960;
      const scale = Math.min(1, maxWidth / sourceWidth);
      canvas.width = Math.max(1, Math.round(sourceWidth * scale));
      canvas.height = Math.max(1, Math.round(sourceHeight * scale));
      const ctx = canvas.getContext("2d");
      
      try {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      } catch (e) {
        statusDiv.textContent = "⚠️ Video cross-origin restriction!";
        return;
      }

      let dataUrl;
      try {
        dataUrl = canvas.toDataURL("image/jpeg", 0.55);
      } catch (e) {
        statusDiv.textContent = "⚠️ This video prevents screenshot capture. Try another video or website.";
        return;
      }
      const { timeStr, timeLink } = getCurrentTimestamp();
      const imgId = `img_${Date.now()}`;

      const snapHtml = `<br><a href="${timeLink}" target="_blank" rel="noopener noreferrer" class="studynote-timestamp-tag">[⏱️ ${timeStr}]</a><br><img id="${imgId}" src="${dataUrl}" alt="YouTube lecture screenshot at ${timeStr}" data-studynote-screenshot="true" class="sn-editable-img" style="max-width:100%;height:auto;display:block" /><br>`;
      
      editor.focus();
      document.execCommand("insertHTML", false, snapHtml);
      saveDraft();
      statusDiv.textContent = `📸 Snap & [${timeStr}] captured!`;
      setTimeout(() => { statusDiv.textContent = ""; }, 2500);
    });

    // --- Backend Save & Live Sync Indicator Update ---
    document.getElementById("studynote-save-btn").addEventListener("click", async () => {
      const saveButton = document.getElementById("studynote-save-btn");
      saveButton.disabled = true;
      statusDiv.textContent = "Saving to MongoDB…";
      try {
        const noteData = {
          title: titleInput.value.trim() || defaultTitle || "Untitled Note",
          subject: "Universal Lectures",
          content: editor.innerHTML,
          youtubeUrl: lectureUrl,
          tags: ["UniversalVideo"],
          isFavorite: false
        };
        let cloudId = null;
        try { cloudId = localStorage.getItem(cloudIdKey); } catch (_) {}
        let response;
        if (cloudId) {
          response = await fetch(`${API_BASE_URL}/api/notes/${encodeURIComponent(cloudId)}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(noteData)
          });
          if (response.status === 404) cloudId = null;
        }
        if (!cloudId) {
          response = await fetch(`${API_BASE_URL}/api/notes`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(noteData)
          });
        }
        const responseText = await response.text();
        let result = {};
        try { result = responseText ? JSON.parse(responseText) : {}; }
        catch (_) { result = { message: responseText }; }
        if (!response.ok) {
          throw new Error(result.message || result.error || `HTTP ${response.status}`);
        }
        const savedNote = result.note || result;
        const savedId = savedNote._id || result._id;
        if (savedId) {
          try { localStorage.setItem(cloudIdKey, savedId); } catch (_) {}
        }
        try { localStorage.removeItem(draftKey); } catch (_) {}
        syncDot.classList.add("synced");
        syncText.textContent = "Cloud Synced";
        statusDiv.textContent = "✅ Saved to MongoDB successfully!";
      } catch (error) {
        console.error("StudyNote cloud save failed:", error);
        statusDiv.textContent = `❌ Save failed: ${error.message || "Unknown error"}. Please check your internet connection and try again.`;
      } finally {
        saveButton.disabled = false;
      }
    });
  }

  if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === "toggle-studynote") {
        const existing = document.getElementById("studynote-panel");
        if (existing) {
          existing.remove();
        } else {
          createPanel();
        }
      }
    });
  }
})();