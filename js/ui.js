export class UIManager {
  constructor(game) {
    this.game = game;

    // Cache DOM elements
    this.els = {
      menu: document.getElementById('menu-overlay'),
      pause: document.getElementById('pause-overlay'),
      note: document.getElementById('note-overlay'),
      ending: document.getElementById('ending-overlay'),
      continueScreen: document.getElementById('continue-overlay'),
      prompt: document.getElementById('interaction-prompt'),
      promptText: document.getElementById('prompt-text'),
      notesFound: document.getElementById('notes-found'),
      roomName: document.getElementById('room-name'),
      hud: document.getElementById('hud'),
      crosshair: document.getElementById('crosshair'),
      noteTitle: document.getElementById('note-title'),
      noteText: document.getElementById('note-text'),
      noteClose: document.getElementById('note-close'),
      endingTitle: document.getElementById('ending-title'),
      endingText: document.getElementById('ending-text'),
      flashlight: document.getElementById('flashlight-indicator'),
      batteryFill: document.getElementById('battery-fill'),
      batteryText: document.getElementById('battery-text')
    };

    this._bindEvents();
  }

  _bindEvents() {
    // Play button
    document.getElementById('btn-play').addEventListener('click', () => {
      this.game.startCinematic();
    });

    // Resume button
    document.getElementById('btn-resume').addEventListener('click', () => {
      this.game.controls.lock();
    });

    // Close note
    this.els.noteClose.addEventListener('click', () => {
      this.closeNote();
    });

    // Restart
    document.getElementById('btn-restart').addEventListener('click', () => {
      location.reload();
    });

    // Continue screen click
    document.getElementById('continue-overlay').addEventListener('click', () => {
      if (this.game.state === 'continue') {
        this.game.startGame();
      }
    });

    // ESC while reading a note
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && this.game.state === 'reading') {
        e.preventDefault();
        this.closeNote();
      }
    });
  }

  // ── Menu ───────────────────────────────────────────────

  hideMenu() {
    this.els.menu.classList.add('hidden');
  }

  showPause() {
    this.els.pause.classList.remove('hidden');
    this.els.crosshair.classList.add('hidden');
  }

  hidePause() {
    this.els.pause.classList.add('hidden');
    this.els.crosshair.classList.remove('hidden');
  }

  showHUD() {
    this.els.hud.classList.remove('hidden');
    this.els.crosshair.classList.remove('hidden');
    this.updateRoomName(this.game.world.getRoomName(this.game.currentRoom));
    this.updateBattery(this.game.battery);
  }

  // ── Continue screen ────────────────────────────────────

  showContinueScreen() {
    this.els.continueScreen.classList.remove('hidden');
  }

  hideContinue() {
    this.els.continueScreen.classList.add('hidden');
  }

  // ── Notes ──────────────────────────────────────────────

  showNote(note) {
    this.els.noteTitle.textContent = note.title;
    this.els.noteText.innerHTML = note.content;
    this.els.note.classList.remove('hidden');
    this.els.crosshair.classList.add('hidden');
    this.els.prompt.classList.add('hidden');
  }

  closeNote() {
    this.els.note.classList.add('hidden');
    this.els.crosshair.classList.remove('hidden');
    this.game.state = 'playing';
    this.game.controls.lock();
  }

  updateNotesCounter(found) {
    this.els.notesFound.textContent = found;
  }

  // ── Battery ────────────────────────────────────────────

  updateBattery(value) {
    if (this.els.batteryFill) {
      this.els.batteryFill.style.width = value + '%';
      if (value < 15) {
        this.els.batteryFill.style.background = '#cc3333';
      } else if (value < 40) {
        this.els.batteryFill.style.background = '#ccaa33';
      } else {
        this.els.batteryFill.style.background = '#55aa55';
      }
    }
    if (this.els.batteryText) {
      this.els.batteryText.textContent = Math.ceil(value) + '%';
    }
  }

  // ── Interaction Prompt ─────────────────────────────────

  showPrompt(text) {
    this.els.promptText.textContent = text;
    this.els.prompt.classList.remove('hidden');
  }

  hidePrompt() {
    this.els.prompt.classList.add('hidden');
  }

  // ── Room Name ──────────────────────────────────────────

  updateRoomName(name) {
    this.els.roomName.textContent = name;
  }

  // ── Endings ────────────────────────────────────────────

  showEnding(type) {
    const endings = {
      escape: {
        title: 'Evasion',
        text: "Tu as reussi a t'echapper de la cabane... mais les murmures de la foret te suivent encore. Quand tu fermes les yeux, tu vois les racines. Tu ne seras plus jamais le meme."
      },
      absorbed: {
        title: 'Absorption',
        text: "La foret t'a pris. Tes os nourriront ses racines. Ta voix rejoindra les murmures. La cabane attend deja le prochain visiteur."
      },
      truth: {
        title: 'La Verite',
        text: "Tu comprends maintenant. La foret n'est pas malveillante — elle est desesperee. Les ames piegees cherchaient un temoin, quelqu'un pour raconter leur histoire. Tu portes desormais leurs memoires, et pour la premiere fois depuis des millenaires, la foret te laisse partir."
      }
    };

    const ending = endings[type];
    this.els.endingTitle.textContent = ending.title;
    this.els.endingText.textContent = ending.text;
    this.els.ending.classList.remove('hidden');
    this.els.hud.classList.add('hidden');
    this.els.crosshair.classList.add('hidden');
    this.els.prompt.classList.add('hidden');
  }

  // ── Screen Effects ─────────────────────────────────────

  screenFlash() {
    const flash = document.createElement('div');
    flash.className = 'screen-flash';
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 400);
  }

  showHint(text) {
    // Remove existing hint if any
    const old = document.getElementById('hint-message');
    if (old) old.remove();

    const el = document.createElement('div');
    el.id = 'hint-message';
    el.textContent = text;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 4500);
  }
}
