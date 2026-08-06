(function () {
  let token = sessionStorage.getItem('notebook_token');
  let notes = [];
  let currentNoteId = null;
  let saveTimeout = null;

  const journalLink = document.getElementById('journal-link');
  const passwordModal = document.getElementById('password-modal');
  const passwordInput = document.getElementById('password-input');
  const passwordSubmit = document.getElementById('password-submit');
  const passwordCancel = document.getElementById('password-cancel');
  const passwordError = document.getElementById('password-error');
  const notebook = document.getElementById('notebook');
  const siteWrapper = document.getElementById('site-wrapper');
  const notesContainer = document.getElementById('notes-container');
  const newNoteBtn = document.getElementById('new-note-btn');
  const logoutBtn = document.getElementById('logout-btn');
  const editorArea = document.getElementById('editor-area');
  const editorEmpty = document.getElementById('editor-empty');
  const noteTitle = document.getElementById('note-title');
  const noteContent = document.getElementById('note-content');
  const deleteNoteBtn = document.getElementById('delete-note-btn');
  const noteSaved = document.getElementById('note-saved');

  let clickTimer = null;

  journalLink.addEventListener('click', function (e) {
    e.preventDefault();
    if (clickTimer) {
      clearTimeout(clickTimer);
      clickTimer = null;
      openPasswordModal();
    } else {
      clickTimer = setTimeout(function () {
        clickTimer = null;
      }, 300);
    }
  });

  function openPasswordModal() {
    passwordModal.classList.remove('hidden');
    passwordInput.value = '';
    passwordError.classList.add('hidden');
    passwordInput.focus();
  }

  function closePasswordModal() {
    passwordModal.classList.add('hidden');
  }

  passwordCancel.addEventListener('click', closePasswordModal);
  passwordModal.addEventListener('click', function (e) {
    if (e.target === passwordModal || e.target.classList.contains('modal-backdrop')) {
      closePasswordModal();
    }
  });

  passwordInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      passwordSubmit.click();
    }
  });

  passwordSubmit.addEventListener('click', async function () {
    const password = passwordInput.value;
    if (!password) return;

    passwordSubmit.disabled = true;
    passwordSubmit.textContent = 'Unlocking...';

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });

      if (!res.ok) {
        passwordError.classList.remove('hidden');
        passwordInput.value = '';
        passwordInput.focus();
        return;
      }

      const data = await res.json();
      token = data.token;
      sessionStorage.setItem('notebook_token', token);
      closePasswordModal();
      openNotebook();
    } catch (err) {
      passwordError.textContent = 'Connection error. Try again.';
      passwordError.classList.remove('hidden');
    } finally {
      passwordSubmit.disabled = false;
      passwordSubmit.textContent = 'Unlock';
    }
  });

  function openNotebook() {
    notebook.classList.remove('hidden');
    siteWrapper.classList.add('hidden');
    loadNotes();
  }

  function closeNotebook() {
    notebook.classList.add('hidden');
    siteWrapper.classList.remove('hidden');
    notes = [];
    currentNoteId = null;
  }

  logoutBtn.addEventListener('click', function () {
    token = null;
    sessionStorage.removeItem('notebook_token');
    closeNotebook();
  });

  newNoteBtn.addEventListener('click', function () {
    createNote();
  });

  async function loadNotes() {
    try {
      const res = await fetch('/api/notes', {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      if (res.status === 401) {
        token = null;
        sessionStorage.removeItem('notebook_token');
        closeNotebook();
        return;
      }
      notes = await res.json();
      renderNoteList();
      if (notes.length > 0) {
        selectNote(notes[0].id);
      } else {
        showEmptyEditor();
      }
    } catch (err) {
      console.error('Failed to load notes', err);
    }
  }

  function renderNoteList() {
    if (notes.length === 0) {
      notesContainer.innerHTML = '<p class="empty-state">No notes yet. Create your first one.</p>';
      return;
    }

    notesContainer.innerHTML = '';
    notes.forEach(function (note) {
      const item = document.createElement('div');
      item.className = 'note-item' + (note.id === currentNoteId ? ' active' : '');
      item.dataset.id = note.id;

      const title = document.createElement('div');
      title.className = 'note-item-title';
      title.textContent = note.title || 'Untitled';
      item.appendChild(title);

      const preview = document.createElement('div');
      preview.className = 'note-item-preview';
      preview.textContent = (note.content || '').replace(/\n/g, ' ').substring(0, 60) || 'Empty note';
      item.appendChild(preview);

      const date = document.createElement('div');
      date.className = 'note-item-date';
      date.textContent = formatDate(note.updated_at);
      item.appendChild(date);

      item.addEventListener('click', function () {
        selectNote(note.id);
      });

      notesContainer.appendChild(item);
    });
  }

  function selectNote(id) {
    currentNoteId = id;
    const note = notes.find(function (n) { return n.id === id; });
    if (!note) return;

    editorEmpty.classList.add('hidden');
    editorArea.classList.remove('hidden');
    noteTitle.value = note.title || '';
    noteContent.value = note.content || '';
    noteSaved.classList.add('hidden');

    document.querySelectorAll('.note-item').forEach(function (el) {
      el.classList.toggle('active', el.dataset.id === id);
    });
  }

  function showEmptyEditor() {
    currentNoteId = null;
    editorEmpty.classList.remove('hidden');
    editorArea.classList.add('hidden');
    noteTitle.value = '';
    noteContent.value = '';
  }

  async function createNote() {
    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({ title: '', content: '' })
      });
      const note = await res.json();
      notes.unshift(note);
      renderNoteList();
      selectNote(note.id);
      noteTitle.focus();
    } catch (err) {
      console.error('Failed to create note', err);
    }
  }

  let isSaving = false;

  noteTitle.addEventListener('input', function () {
    scheduleSave();
  });

  noteContent.addEventListener('input', function () {
    scheduleSave();
  });

  function scheduleSave() {
    if (!currentNoteId) return;
    if (saveTimeout) clearTimeout(saveTimeout);
    saveTimeout = setTimeout(saveCurrentNote, 600);
  }

  async function saveCurrentNote() {
    if (!currentNoteId || isSaving) return;
    isSaving = true;

    try {
      const res = await fetch('/api/notes/' + currentNoteId, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({
          title: noteTitle.value,
          content: noteContent.value
        })
      });

      if (res.ok) {
        const updated = await res.json();
        const idx = notes.findIndex(function (n) { return n.id === currentNoteId; });
        if (idx !== -1) {
          notes[idx] = updated;
        }
        renderNoteList();
        noteSaved.classList.remove('hidden');
        setTimeout(function () { noteSaved.classList.add('hidden'); }, 2000);
      }
    } catch (err) {
      console.error('Failed to save note', err);
    } finally {
      isSaving = false;
    }
  }

  deleteNoteBtn.addEventListener('click', async function () {
    if (!currentNoteId) return;
    if (!confirm('Delete this note?')) return;

    try {
      const res = await fetch('/api/notes/' + currentNoteId, {
        method: 'DELETE',
        headers: { 'Authorization': 'Bearer ' + token }
      });

      if (res.ok) {
        notes = notes.filter(function (n) { return n.id !== currentNoteId; });
        currentNoteId = null;
        renderNoteList();
        if (notes.length > 0) {
          selectNote(notes[0].id);
        } else {
          showEmptyEditor();
        }
      }
    } catch (err) {
      console.error('Failed to delete note', err);
    }
  });

  function formatDate(isoString) {
    if (!isoString) return '';
    const d = new Date(isoString);
    const now = new Date();
    const diff = now - d;
    if (diff < 86400000) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }

  if (token) {
    openNotebook();
  } else {
    const urlKey = new URLSearchParams(window.location.search).get('key');
    if (urlKey) {
      fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: urlKey })
      })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (!data.token) return;
          token = data.token;
          sessionStorage.setItem('notebook_token', token);
          history.replaceState({}, '', window.location.pathname);
          openNotebook();
        })
        .catch(function () {});
    }
  }
})();
