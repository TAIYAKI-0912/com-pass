class AppBottomNav extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });

    // タブ名と遷移先パスの対応表
    this.routes = {
      school: '../meter_map/map.html',
      book: '../gakka/gakka.html',
      other: '../roulette/roulette.html',
    };
  }

  connectedCallback() {
    // active属性の指定があればそれを使い、なければ現在のURLから自動判定
    const activeTab = this.getAttribute('active') || this.detectCurrentTab();
    this.render(activeTab);
    this.setupEvents();
  }

  // 現在のURLからどのタブがアクティブかを自動判定
  detectCurrentTab() {
    const path = window.location.pathname;
    if (path.endsWith('gakka.html')) return 'gakka';
    if (path.endsWith('roulette.html')) return 'other';
    return 'map';
  }

  render(activeTab) {
    // サブディレクトリからでも読み込めるようルート相対パス推奨
    const cssPath = this.getAttribute('css-path') || '../bottom_nav/navi_style.css';

    this.shadowRoot.innerHTML = `
      <link rel="stylesheet" href="${cssPath}">

      <nav class="nav-container" aria-label="ボトムナビゲーション">
        <button type="button" class="nav-item ${activeTab === 'map' ? 'active' : ''}" data-tab="map">
          <svg class="icon" viewBox="0 0 24 24">
            <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
            <path d="M6 12v5c3 3 9 3 12 0v-5"/>
          </svg>
          <span class="label">マップ</span>
        </button>

        <button type="button" class="nav-item ${activeTab === 'gakka' ? 'active' : ''}" data-tab="gakka">
          <svg class="icon" viewBox="0 0 24 24">
            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
            <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
          </svg>
          <span class="label">学科</span>
        </button>

        <button type="button" class="nav-item ${activeTab === 'other' ? 'active' : ''}" data-tab="other">
          <svg class="icon" viewBox="0 0 24 24">
            <line x1="4" y1="7" x2="20" y2="7"/>
            <line x1="4" y1="12" x2="20" y2="12"/>
            <line x1="4" y1="17" x2="20" y2="17"/>
          </svg>
          <span class="label">ルーレット</span>
        </button>
      </nav>
    `;
  }

  setupEvents() {
    const buttons = this.shadowRoot.querySelectorAll('.nav-item');
    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        const tabName = btn.getAttribute('data-tab');
        this.handleNavigation(tabName);
      });
    });
  }

  // ▼ ここにボタンを押した際の処理を記述
  handleNavigation(tabName) {
    const targetUrl = this.routes[tabName];

    // すでに開いているページと同じタブなら何もしない
    if (window.location.pathname.endsWith(targetUrl)) {
      return;
    }

    // ページ遷移を実行
    if (targetUrl) {
      window.location.href = targetUrl;
    }
  }
}

customElements.define('app-bottom-nav', AppBottomNav);