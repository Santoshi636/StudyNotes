// extension/popup.js

document.addEventListener("DOMContentLoaded", () => {
  const notesListContainer = document.getElementById("notes-list");
  const searchInput = document.getElementById("search-input");
  const refreshBtn = document.getElementById("refresh-notes");

  let allNotes = [];

  async function fetchNotes() {
    notesListContainer.innerHTML = `<p class="loading-text">Loading notes...</p>`;
    try {
      const response = await fetch("http://localhost:5000/api/notes");
      if (!response.ok) throw new Error("Failed to fetch notes");
      
      allNotes = await response.json();
      renderNotes(allNotes);
    } catch (err) {
      console.error(err);
      notesListContainer.innerHTML = `<p class="empty-text">❌ Could not connect to backend.</p>`;
    }
  }

  function renderNotes(notes) {
    if (notes.length === 0) {
      notesListContainer.innerHTML = `<p class="empty-text">No saved notes found.</p>`;
      return;
    }

    notesListContainer.innerHTML = "";
    notes.forEach((note) => {
      const card = document.createElement("div");
      card.className = "note-card";
      
      const formattedDate = new Date(note.updatedAt || note.createdAt).toLocaleDateString();

      card.innerHTML = `
        <div class="note-title">${note.title || "Untitled Note"}</div>
        <span class="note-subject">${note.subject || "General"}</span>
        <div class="note-date">Updated: ${formattedDate}</div>
      `;

      // Click card to open corresponding note on the React website
      card.addEventListener("click", () => {
        const websiteUrl = `http://localhost:3000/notes/${note._id}`;
        chrome.tabs.create({ url: websiteUrl });
      });

      notesListContainer.appendChild(card);
    });
  }

  searchInput.addEventListener("input", (e) => {
    const query = e.target.value.toLowerCase();
    const filtered = allNotes.filter((note) => 
      (note.title && note.title.toLowerCase().includes(query)) ||
      (note.subject && note.subject.toLowerCase().includes(query)) ||
      (note.content && note.content.toLowerCase().includes(query))
    );
    renderNotes(filtered);
  });

  refreshBtn.addEventListener("click", fetchNotes);

  // Initial load
  fetchNotes();
});