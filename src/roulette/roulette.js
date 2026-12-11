(function () {
  'use strict';

  var GAKKA_COLLECTION = 'gakka';
  var TARGET_DEPT_IDS = { cad: true, cg: true, game: true, it: true, web: true };
  var SPIN_DURATION_MS = 4050;
  var REDUCED_SPIN_DURATION_MS = 150;

  // 学科マスタ（人数・定員は Firestore の gakka コレクションから取得）
  var DEFAULT_DEPARTMENTS = [
    { id: 'it', name: 'IT学科', building: '3F', color: '#522E90', capacity: 0, currentCount: 0 },
    { id: 'cad', name: 'CAD学科', building: '3F', color: '#4DB858', capacity: 0, currentCount: 0 },
    { id: 'web', name: 'WEBデザイン学科', building: '3F', color: '#2EB2B4', capacity: 0, currentCount: 0 },
    { id: 'game', name: 'ゲーム学科', building: '6F', color: '#4169B1', capacity: 0, currentCount: 0 },
    { id: 'cg', name: 'CG学科', building: '7F', color: '#F68333', capacity: 0, currentCount: 0 },
  ];

  var CONGESTION_LEVELS = {
    none: { label: '未取得', badgeClass: 'badge-none' },
    low: { label: '空き', badgeClass: 'badge-low' },
    moderate: { label: 'やや混雑', badgeClass: 'badge-moderate' },
    crowded: { label: '混雑', badgeClass: 'badge-crowded' },
  };

  var state = {
    departments: DEFAULT_DEPARTMENTS.map(function (d) {
      return Object.assign({}, d);
    }),
    rotation: 0,
    isSpinning: false,
    selectedDepartmentId: null,
  };

  var spinTimerId = null;

  // --- 混雑度計算 ---
  function getCapacity(dept) {
    return Math.max(0, Number(dept.capacity) || 0);
  }

  function getCongestionInfo(dept) {
    var capacity = getCapacity(dept);
    var current = Math.max(0, Number(dept.currentCount) || 0);

    var level = 'low';
    var percentage = 0;
    if (capacity <= 0 && current <= 0) {
      level = 'none';
    } else {
      percentage =
        capacity <= 0 || current >= capacity
          ? 100
          : Math.min(99, Math.max(0, Math.round((current / capacity) * 100)));
      if (percentage >= 90) level = 'crowded';
      else if (percentage >= 60) level = 'moderate';
    }

    var meta = CONGESTION_LEVELS[level];
    return {
      capacity: capacity,
      percentage: percentage,
      level: level,
      label: meta.label,
      badgeClass: meta.badgeClass,
    };
  }

  function prefersReducedMotion() {
    return (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  // --- レンダリング（HTML要素の表示切替と文字・色更新のみ） ---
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
    return (
      state.departments.find(function (d) {
        return d.id === state.selectedDepartmentId;
      }) || null
    );
  }

  function renderResultCard() {
    var card = document.getElementById('result-card');
    var placeholderEl = document.getElementById('result-placeholder');
    var spinningEl = document.getElementById('result-spinning');
    var resultMainEl = document.getElementById('result-main');
    var detailBtnEl = document.getElementById('result-detail-btn');
    if (!card || !placeholderEl || !spinningEl || !resultMainEl || !detailBtnEl) return;

    var selectedDept = findSelectedDepartment();
    var showResult = Boolean(selectedDept && !state.isSpinning);

    card.classList.toggle('is-result', showResult);
    placeholderEl.hidden = state.isSpinning || showResult;
    spinningEl.hidden = !state.isSpinning;
    resultMainEl.hidden = !showResult;
    detailBtnEl.hidden = !showResult;

    if (showResult) {
      var info = getCongestionInfo(selectedDept);
      document.getElementById('result-accent').style.backgroundColor = selectedDept.color;
      document.getElementById('result-building-text').textContent = selectedDept.building || '';
      document.getElementById('result-dept-name').textContent = selectedDept.name;

      var badgeEl = document.getElementById('result-badge');
      badgeEl.className = 'congestion-badge ' + info.badgeClass;
      badgeEl.textContent = info.label + ' ' + selectedDept.currentCount + '/' + info.capacity;
      return;
    }

    if (!state.isSpinning) {
      if (state.departments.length === 0) {
        placeholderEl.textContent = '現在選択できる学科がありません';
      } else if (
        state.departments.every(function (d) {
          return getCongestionInfo(d).level === 'none';
        })
      ) {
        placeholderEl.textContent = '混雑状況のデータを取得中です';
      } else {
        placeholderEl.textContent = '下のボタンでルーレットを開始';
      }
    }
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
    renderAll();

    if (spinTimerId !== null) {
      window.clearTimeout(spinTimerId);
    }

    var duration = prefersReducedMotion() ? REDUCED_SPIN_DURATION_MS : SPIN_DURATION_MS;
    spinTimerId = window.setTimeout(function () {
      state.isSpinning = false;
      state.selectedDepartmentId = pickedDept.id;
      spinTimerId = null;
      renderAll();
    }, duration);
  }

  // --- 外部連携用公開API ---
  var api = {
    spin: spin,
    onSelectDepartment: function (dept) {
      if (!dept || !dept.id) return;
      window.location.href = '../gakka/gakka.html?dept=' + encodeURIComponent(dept.id);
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
      renderAll();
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

    var detailBtn = document.getElementById('result-detail-btn');
    if (detailBtn) {
      detailBtn.addEventListener('click', function () {
        var selectedDept = findSelectedDepartment();
        if (selectedDept && typeof api.onSelectDepartment === 'function') {
          api.onSelectDepartment(selectedDept, getCongestionInfo(selectedDept));
        }
      });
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
