(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var GAKKA_COLLECTION = 'gakka';
  var TARGET_DEPT_IDS = { cad: true, cg: true, game: true, it: true, web: true };

  var SPIN_DURATION_MS = 4050;
  var REDUCED_SPIN_DURATION_MS = 150;

  // 学科マスタ（人数・定員は Firestore の gakka コレクションから取得）
  var DEFAULT_DEPARTMENTS = [
    {
      id: 'it',
      name: 'IT学科',
      building: '3F',
      color: '#522E90',
      capacity: 0,
      currentCount: 0,
    },
    {
      id: 'cad',
      name: 'CAD学科',
      building: '3F',
      color: '#4DB858',
      capacity: 0,
      currentCount: 0,
    },
    {
      id: 'web',
      name: 'WEBデザイン学科',
      building: '3F',
      color: '#2EB2B4',
      capacity: 0,
      currentCount: 0,
    },
    {
      id: 'game',
      name: 'ゲーム学科',
      building: '6F',
      color: '#4169B1',
      capacity: 0,
      currentCount: 0,
    },
    {
      id: 'cg',
      name: 'CG学科',
      building: '7F',
      color: '#F68333',
      capacity: 0,
      currentCount: 0,
    },
  ];

  var state = {
    departments: DEFAULT_DEPARTMENTS.map(function (d) {
      return Object.assign({}, d);
    }),
    rotation: 0,
    isSpinning: false,
    selectedDepartmentId: null,
  };

  var spinTimerId = null;

  // --- 混雑度計算（meter_map と共通） ---
  function getCapacity(dept) {
    return Math.max(0, Number(dept.capacity) || 0);
  }

  function getCongestionInfo(dept) {
    var capacity = getCapacity(dept);
    var current = Math.max(0, Number(dept.currentCount) || 0);

    if (capacity <= 0 && current <= 0) {
      return {
        capacity: 0,
        percentage: 0,
        level: 'none',
        label: '未取得',
        badgeClass: 'badge-none',
      };
    }

    var percentage =
      capacity <= 0 || current >= capacity
        ? 100
        : Math.min(99, Math.max(0, Math.round((current / capacity) * 100)));

    if (percentage >= 90) {
      return {
        capacity: capacity,
        percentage: percentage,
        level: 'crowded',
        label: '混雑',
        badgeClass: 'badge-crowded',
      };
    }

    if (percentage >= 60) {
      return {
        capacity: capacity,
        percentage: percentage,
        level: 'moderate',
        label: 'やや混雑',
        badgeClass: 'badge-moderate',
      };
    }

    return {
      capacity: capacity,
      percentage: percentage,
      level: 'low',
      label: '空き',
      badgeClass: 'badge-low',
    };
  }

  // --- SVG・DOM ヘルパ ---
  function svgEl(tag, attrs, text) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        if (attrs[key] !== undefined && attrs[key] !== null) {
          el.setAttribute(key, String(attrs[key]));
        }
      });
    }
    if (text !== undefined) {
      el.textContent = String(text);
    }
    return el;
  }

  function createIconSvg(paths, viewBox) {
    var svg = svgEl('svg', {
      viewBox: viewBox || '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 2.2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
    });
    paths.forEach(function (item) {
      svg.appendChild(svgEl(item.tag, item.attrs));
    });
    return svg;
  }

  function createSparklesIcon() {
    return createIconSvg([
      {
        tag: 'path',
        attrs: {
          d: 'M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z',
        },
      },
      { tag: 'path', attrs: { d: 'M20 3v4' } },
      { tag: 'path', attrs: { d: 'M22 5h-4' } },
      { tag: 'path', attrs: { d: 'M4 17v2' } },
      { tag: 'path', attrs: { d: 'M5 18H3' } },
    ]);
  }

  function createMapPinIcon() {
    return createIconSvg([
      {
        tag: 'path',
        attrs: {
          d: 'M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0',
        },
      },
      { tag: 'circle', attrs: { cx: 12, cy: 10, r: 3 } },
    ]);
  }

  function createArrowRightIcon() {
    return createIconSvg([
      { tag: 'path', attrs: { d: 'M5 12h14' } },
      { tag: 'path', attrs: { d: 'm12 5 7 7-7 7' } },
    ]);
  }

  function prefersReducedMotion() {
    return (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  // --- レンダリング ---
  function renderHeader() {
    var totalCurrent = 0;
    var totalCapacity = 0;

    state.departments.forEach(function (d) {
      totalCurrent += Math.max(0, Number(d.currentCount) || 0);
      totalCapacity += getCapacity(d);
    });

    var totalEl = document.getElementById('total-count');
    if (totalEl) {
      totalEl.textContent = totalCurrent + '/' + totalCapacity + '名';
    }
  }

  function applyWheelTransform(useTransition) {
    var svg = document.getElementById('roulette-wheel-svg');
    if (!svg) return;

    svg.style.transition =
      useTransition && !prefersReducedMotion()
        ? 'transform 4s cubic-bezier(0.15, 0.85, 0.2, 1)'
        : 'none';
    svg.style.transform = 'rotate(' + state.rotation + 'deg)';
  }

  function findSelectedDepartment() {
    if (!state.selectedDepartmentId) return null;
    for (var i = 0; i < state.departments.length; i++) {
      if (state.departments[i].id === state.selectedDepartmentId) {
        return state.departments[i];
      }
    }
    return null;
  }

  function renderResultCard() {
    var card = document.getElementById('result-card');
    if (!card) return;

    while (card.firstChild) {
      card.removeChild(card.firstChild);
    }

    var selectedDept = findSelectedDepartment();

    if (selectedDept && !state.isSpinning) {
      var info = getCongestionInfo(selectedDept);
      card.classList.add('is-result');

      var main = document.createElement('div');
      main.className = 'result-main';

      var accent = document.createElement('span');
      accent.className = 'result-accent';
      accent.style.backgroundColor = selectedDept.color;
      main.appendChild(accent);

      var infoWrap = document.createElement('div');
      infoWrap.className = 'result-info';

      var meta = document.createElement('div');
      meta.className = 'result-meta';

      var building = document.createElement('span');
      building.className = 'result-building';
      building.appendChild(createMapPinIcon());
      building.appendChild(document.createTextNode(selectedDept.building || ''));
      meta.appendChild(building);

      infoWrap.appendChild(meta);

      var deptRow = document.createElement('div');
      deptRow.className = 'result-dept-row';

      var deptName = document.createElement('h3');
      deptName.className = 'result-dept-name';
      deptName.textContent = selectedDept.name;
      deptRow.appendChild(deptName);

      var badge = document.createElement('span');
      badge.className = 'congestion-badge ' + info.badgeClass;
      badge.textContent = info.label + ' ' + selectedDept.currentCount + '/' + info.capacity;
      deptRow.appendChild(badge);

      infoWrap.appendChild(deptRow);
      main.appendChild(infoWrap);
      card.appendChild(main);

      var detailBtn = document.createElement('button');
      detailBtn.type = 'button';
      detailBtn.className = 'detail-btn';
      detailBtn.appendChild(document.createTextNode('詳細へ'));
      detailBtn.appendChild(createArrowRightIcon());
      detailBtn.addEventListener('click', function () {
        if (typeof api.onSelectDepartment === 'function') {
          api.onSelectDepartment(selectedDept, info);
        }
      });
      card.appendChild(detailBtn);
      return;
    }

    card.classList.remove('is-result');

    if (state.isSpinning) {
      var spinningText = document.createElement('p');
      spinningText.className = 'result-spinning';
      spinningText.appendChild(createSparklesIcon());
      spinningText.appendChild(
        document.createTextNode('抽選中... どの学科が出るかお楽しみに！'),
      );
      card.appendChild(spinningText);
      return;
    }

    var placeholder = document.createElement('p');
    placeholder.className = 'result-placeholder';
    if (state.departments.length === 0) {
      placeholder.textContent = '現在選択できる学科がありません';
    } else if (
      state.departments.every(function (d) {
        return getCongestionInfo(d).level === 'none';
      })
    ) {
      placeholder.textContent = '混雑状況のデータを取得中です';
    } else {
      placeholder.textContent = '下のボタンでルーレットを開始';
    }
    card.appendChild(placeholder);
  }

  function renderSpinButton() {
    var btn = document.getElementById('spin-btn');
    var label = document.getElementById('spin-btn-label');
    if (!btn || !label) return;

    btn.disabled = state.isSpinning || getEligibleIndices().length === 0;
    btn.classList.toggle('is-spinning', state.isSpinning);
    label.textContent = state.isSpinning ? '抽選中...' : 'ルーレットを回す';
  }

  function renderAll() {
    renderHeader();
    renderResultCard();
    renderSpinButton();
  }

  // --- 抽選処理 ---
  function getEligibleIndices() {
    var lowIndices = [];
    var moderateIndices = [];
    var crowdedItems = [];

    state.departments.forEach(function (dept, idx) {
      var info = getCongestionInfo(dept);
      if (info.level === 'low') {
        lowIndices.push(idx);
      } else if (info.level === 'moderate') {
        moderateIndices.push(idx);
      } else if (info.level === 'crowded') {
        var current = Math.max(0, Number(dept.currentCount) || 0);
        crowdedItems.push({ idx: idx, remaining: info.capacity - current });
      }
    });

    if (lowIndices.length > 0) return lowIndices;
    if (moderateIndices.length > 0) return moderateIndices;
    if (crowdedItems.length === 0) return [];

    var maxRemaining = crowdedItems.reduce(function (max, item) {
      return item.remaining > max ? item.remaining : max;
    }, -Infinity);

    return crowdedItems
      .filter(function (item) {
        return item.remaining === maxRemaining;
      })
      .map(function (item) {
        return item.idx;
      });
  }

  function spin() {
    var candidates = getEligibleIndices();
    if (state.isSpinning || candidates.length === 0) return;

    var pickedIndex = candidates[Math.floor(Math.random() * candidates.length)];
    var pickedDept = state.departments[pickedIndex];
    var step = 360 / state.departments.length;
    var targetMidAngle = (pickedIndex + 0.5) * step;
    var jitter = (Math.random() - 0.5) * step * 0.5;
    var desiredMod = (((360 - targetMidAngle + jitter) % 360) + 360) % 360;
    var currentMod = ((state.rotation % 360) + 360) % 360;
    var delta = (desiredMod - currentMod + 360) % 360;
    var nextRotation = state.rotation + 5 * 360 + delta;

    state.isSpinning = true;
    state.selectedDepartmentId = null;
    state.rotation = nextRotation;

    applyWheelTransform(true);
    renderResultCard();
    renderSpinButton();

    if (spinTimerId !== null) {
      window.clearTimeout(spinTimerId);
    }

    var duration = prefersReducedMotion() ? REDUCED_SPIN_DURATION_MS : SPIN_DURATION_MS;
    spinTimerId = window.setTimeout(function () {
      state.isSpinning = false;
      state.selectedDepartmentId = pickedDept.id;
      spinTimerId = null;

      renderResultCard();
      renderSpinButton();
    }, duration);
  }

  // --- 外部連携用公開API ---
  var api = {
    spin: spin,
    // 実環境ではここを学科詳細ページへの遷移処理に差し替え可能
    onSelectDepartment: function (dept) {
      alert(
        '「' +
        dept.name +
        '」の詳細画面への遷移は未実装です（roulette.js の CampusRoulette.onSelectDepartment で差し替え可能）',
      );
    },
  };

  window.CampusRoulette = api;

  var unsubscribeFirestore = null;

  function toNonNegativeNumber(value) {
    if (value === null || value === undefined || value === '') return null;
    var num = Number(value);
    if (!Number.isFinite(num)) return null;
    return Math.max(0, num);
  }

  function applyFirestoreCounts(countsById) {
    var hasChanges = false;
    state.departments = state.departments.map(function (dept) {
      var entry = countsById[dept.id];
      if (!entry) return dept;
      var updated = Object.assign({}, dept);
      if (entry.count !== null && updated.currentCount !== entry.count) {
        updated.currentCount = entry.count;
        hasChanges = true;
      }
      if (entry.capa !== null && updated.capacity !== entry.capa) {
        updated.capacity = entry.capa;
        hasChanges = true;
      }
      return updated;
    });
    if (hasChanges) {
      renderHeader();
      renderResultCard();
      renderSpinButton();
    }
  }

  function subscribeFirestore() {
    var db = window.firebaseDb;
    if (!db || typeof db.collection !== 'function') {
      console.warn('Firestore が初期化されていないため 0/0 で表示します。');
      return;
    }

    unsubscribeFirestore = db.collection(GAKKA_COLLECTION).onSnapshot(
      function (snapshot) {
        var countsById = {};
        snapshot.forEach(function (doc) {
          if (!TARGET_DEPT_IDS[doc.id]) return;
          var data = doc.data();
          if (!data) return;
          countsById[doc.id] = {
            count: toNonNegativeNumber(data.count),
            capa: toNonNegativeNumber(data.capa),
          };
        });
        applyFirestoreCounts(countsById);
      },
      function (error) {
        console.error('Firestore からのデータ取得に失敗しました:', error);
      },
    );
  }

  function init() {
    renderAll();
    subscribeFirestore();

    var spinBtn = document.getElementById('spin-btn');
    if (spinBtn) {
      spinBtn.addEventListener('click', spin);
    }

    window.addEventListener('beforeunload', function () {
      if (spinTimerId !== null) {
        window.clearTimeout(spinTimerId);
        spinTimerId = null;
      }
      if (typeof unsubscribeFirestore === 'function') {
        unsubscribeFirestore();
        unsubscribeFirestore = null;
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
