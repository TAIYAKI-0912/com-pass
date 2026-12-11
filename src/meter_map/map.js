(function () {
  'use strict';

  // 混雑度ごとの配色・ラベル定義
  var CONGESTION_STYLES = {
    none: {
      label: '',
      stroke: '#94A3B8',
      badgeBg: '#F8FAFC',
      badgeBorder: '#CBD5E1',
      badgeText: '#64748B',
      textColor: '#64748B',
      isoTop: '#F1F5F9',
      isoTopHighlight: '#F8FAFC',
      isoLeft: '#E2E8F0',
      isoRight: '#CBD5E1',
    },
    low: {
      label: '空き',
      stroke: '#22C55E',
      badgeBg: '#F0FDF4',
      badgeBorder: '#4ADE80',
      badgeText: '#15803D',
      textColor: '#15803D',
      isoTop: '#ECFDF5',
      isoTopHighlight: '#F7FEF9',
      isoLeft: '#BBF7D0',
      isoRight: '#86EFAC',
    },
    moderate: {
      label: 'やや混雑',
      stroke: '#CA8A04',
      badgeBg: '#FEFCE8',
      badgeBorder: '#EAB308',
      badgeText: '#A16207',
      textColor: '#A16207',
      isoTop: '#FEF9C3',
      isoTopHighlight: '#FEFCE8',
      isoLeft: '#FEF08A',
      isoRight: '#FACC15',
    },
    crowded: {
      label: '混雑',
      stroke: '#EF4444',
      badgeBg: '#FFF5F5',
      badgeBorder: '#F87171',
      badgeText: '#B91C1C',
      textColor: '#B91C1C',
      isoTop: '#FEF2F2',
      isoTopHighlight: '#FFF7F7',
      isoLeft: '#FECACA',
      isoRight: '#F87171',
    },
  };

  function getCongestionLevel(count, capa) {
    if (capa <= 0 && count <= 0) {
      return 'none';
    }
    var percentage =
      capa <= 0 || count >= capa
        ? 100
        : Math.min(99, Math.max(0, Math.round((count / capa) * 100)));
    if (percentage >= 80) {
      return 'crowded';
    }
    if (percentage >= 50) {
      return 'moderate';
    }
    return 'low';
  }

  function setColors(el, fill, stroke) {
    if (!el) {
      return;
    }
    el.setAttribute('fill', fill);
    if (stroke) {
      el.setAttribute('stroke', stroke);
    }
  }

  function updateDepartmentView(group, count, capa) {
    var style = CONGESTION_STYLES[getCongestionLevel(count, capa)];

    setColors(group.querySelector('[data-role="box-left"]'), style.isoLeft, style.stroke);
    setColors(group.querySelector('[data-role="box-right"]'), style.isoRight, style.stroke);
    setColors(group.querySelector('[data-role="box-top"]'), style.isoTop, style.stroke);
    setColors(group.querySelector('[data-role="box-highlight"]'), style.isoTopHighlight);

    var countEl = group.querySelector('[data-role="count-text"]');
    if (countEl) {
      var suffix = countEl.getAttribute('data-suffix') || '';
      countEl.setAttribute('fill', style.textColor);
      countEl.textContent = count + '/' + capa + suffix;
    }

    var badgeBg = group.querySelector('[data-role="badge-bg"]');
    if (badgeBg) {
      setColors(badgeBg, style.badgeBg, style.badgeBorder);
    }

    var badgeText = group.querySelector('[data-role="badge-text"]');
    if (badgeText) {
      badgeText.setAttribute('fill', style.badgeText);
      badgeText.textContent = style.label;
    }
  }

  function toNonNegativeNumber(value) {
    if (value === null || value === undefined || value === '') {
      return 0;
    }
    var num = Number(value);
    if (!Number.isFinite(num)) {
      return 0;
    }
    return Math.max(0, num);
  }

  function init() {
    var deptGroups = {};
    document.querySelectorAll('#floor-map-svg [data-dept]').forEach(function (group) {
      var deptId = group.getAttribute('data-dept');
      deptGroups[deptId] = group;
      group.addEventListener('click', function () {
        window.location.href = '../gakka/gakka.html?dept=' + encodeURIComponent(deptId);
      });
    });

    var cafeModal = document.getElementById('cafe-modal');
    var cafeBtn = document.getElementById('cafe-floor-btn');
    var cafeCloseBtn = document.getElementById('cafe-close-btn');
    if (cafeBtn && cafeModal) {
      cafeBtn.addEventListener('click', function () {
        cafeModal.hidden = false;
      });
    }
    if (cafeCloseBtn && cafeModal) {
      cafeCloseBtn.addEventListener('click', function () {
        cafeModal.hidden = true;
      });
    }
    if (cafeModal) {
      cafeModal.addEventListener('click', function (event) {
        if (event.target === cafeModal) {
          cafeModal.hidden = true;
        }
      });
    }

    var db = window.firebaseDb;
    if (!db || typeof db.collection !== 'function') {
      console.warn('Firestore が初期化されていないため 0/0 で表示します。');
      return;
    }

    var unsubscribe = db.collection('gakka').onSnapshot(
      function (snapshot) {
        snapshot.forEach(function (doc) {
          var group = deptGroups[doc.id];
          if (!group) {
            return;
          }
          var data = doc.data() || {};
          updateDepartmentView(
            group,
            toNonNegativeNumber(data.count),
            toNonNegativeNumber(data.capa),
          );
        });
      },
      function (error) {
        console.error('Firestore からのデータ取得に失敗しました:', error);
      },
    );

    window.addEventListener('beforeunload', function () {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
