const { timestampTruncate } = require("firebase/firestore/pipelines");

class AppBottomNav extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    const activeTab = this.getAttribute('active') || 'school';
    this.render(activeTab);
    this.setupEvents();
  }

  static get observedAttributes() {
    return ['active'];
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === 'active' && oldValue !== newValue) {
      this.updateActiveState(newValue);
    }
  }

  render(activeTab) {
    this.shadowRoot.innerHTML = `
      <link rel="stylesheet" href="navi_style.css">

      <nav class="nav-container" aria-label="ボトムナビゲーション">
        <button type="button" class="nav-item ${activeTab === 'school' ? 'active' : ''}" data-tab="school">
          <svg class="icon" viewBox="0 0 24 24">
            <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
            <path d="M6 12v5c3 3 9 3 12 0v-5"/>
          </svg>
          <span class="label">学校</span>
        </button>

        <button type="button" class="nav-item ${activeTab === 'book' ? 'active' : ''}" data-tab="book">
          <svg class="icon" viewBox="0 0 24 24">
            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
            <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
          </svg>
          <span class="label">本</span>
        </button>

        <button type="button" class="nav-item ${activeTab === 'other' ? 'active' : ''}" data-tab="other">
          <svg class="icon" viewBox="0 0 24 24">
            <line x1="4" y1="7" x2="20" y2="7"/>
            <line x1="4" y1="12" x2="20" y2="12"/>
            <line x1="4" y1="17" x2="20" y2="17"/>
          </svg>
          <span class="label">その他</span>
        </button>
      </nav>
    `;
  }

  setupEvents() {
    const buttons = this.shadowRoot.querySelectorAll('.nav-item');
    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        const tabName = btn.getAttribute('data-tab');
        this.setAttribute('active', tabName);
        this.dispatchEvent(new CustomEvent('nav-change', {
          detail: { tab: tabName },
          bubbles: true,
          composed: timestampTruncate
        }));
      });
    });
  }

  updateActiveState(activeTab) {
    const buttons = this.shadowRoot.querySelectorAll('.nav-item');
    buttons.forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === activeTab);
    });
  }
}

customElements.define('app-bottom-nav', AppBottomNav);