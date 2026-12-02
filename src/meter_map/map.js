(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var GAKKA_COLLECTION = 'gakka';
  var TARGET_DEPT_IDS = { cad: true, cg: true, game: true, it: true, web: true };

  var SVG_WIDTH = 380;
  var SVG_HEIGHT = 420;

  // 3Dアイソメトリック投影設定
  var OVERVIEW_COS = 0.866;
  var OVERVIEW_SIN = 0.32;
  var OVERVIEW_X = 200;
  var OVERVIEW_W = 152;
  var OVERVIEW_D = 86;
  var OVERVIEW_SLAB_H = 8;

  // 3Fのみ幅・奥行きを均等に拡張し、5F〜7Fと中心軸を揃えたまま3学科スペースを確保
  var FLOOR3_W = 180;
  var FLOOR3_D = 114;
  var FLOOR3_BOX_H = 17;
  var FLOOR3_ROOM_V = 16;
  var FLOOR3_ROOM_DV = 92;

  var FLOOR_Y = {
    f7: 26,
    f6: 116,
    f5: 206,
    f3: 296,
  };

  // 全フロア共通のグレー配色（学科色・混雑色と競合させない）
  var FLOOR_SLAB_COLORS = {
    topFill: '#F8FAFC',
    leftFill: '#CBD5E1',
    rightFill: '#94A3B8',
    stroke: '#64748B',
  };

  var FLOOR_GUIDE_COLORS = {
    strokeColor: '#94A3B8',
    fillColor: '#FFFFFF',
    titleColor: '#334155',
    subColor: '#64748B',
  };

  // 学科マスタ（人数・定員は Firestore の gakka コレクションから取得）
  var DEFAULT_DEPARTMENTS = [
    {
      id: 'it',
      name: 'IT学科',
      shortName: 'IT',
      color: '#522E90',
      capacity: 0,
      currentCount: 0,
    },
    {
      id: 'cad',
      name: 'CAD学科',
      shortName: 'CAD',
      color: '#4DB858',
      capacity: 0,
      currentCount: 0,
    },
    {
      id: 'web',
      name: 'WEBデザイン学科',
      shortName: 'WEBデザイン',
      color: '#2EB2B4',
      capacity: 0,
      currentCount: 0,
    },
    {
      id: 'game',
      name: 'ゲーム学科',
      shortName: 'ゲーム',
      color: '#4169B1',
      capacity: 0,
      currentCount: 0,
    },
    {
      id: 'cg',
      name: 'CG学科',
      shortName: 'CG',
      color: '#F68333',
      capacity: 0,
      currentCount: 0,
    },
  ];

  var CAFE_INFO = {
    title: '5F キャンパスカフェ＆ラウンジ',
    hours: '営業時間 10:00 〜 16:00',
    description:
      '体験授業の合間にほっと一息つける開放的なラウンジスペースです。無料ドリンクを飲みながら、先輩学生やスタッフに学校生活や入試の質問も気軽に相談できます。',
    highlights: [
      'ドリンク無料サービス',
      '先輩学生とフリートーク',
      '充電・Wi-Fi完備の休憩席',
    ],
  };

  var state = {
    departments: DEFAULT_DEPARTMENTS.map(function (d) {
      return Object.assign({}, d);
    }),
    activeDepartmentId: null,
  };

  // --- 混雑度計算 ---
  function getCapacity(dept) {
    return Math.max(0, Number(dept.capacity) || 0);
  }

  function getCongestionInfo(dept) {
    var capacity = getCapacity(dept);
    var current = Math.max(0, Number(dept.currentCount) || 0);
    var percentage;
    if (capacity <= 0) {
      percentage = current > 0 ? 100 : 0;
    } else if (current >= capacity) {
      percentage = 100;
    } else {
      percentage = Math.min(99, Math.max(0, Math.round((current / capacity) * 100)));
    }

    if (percentage >= 90) {
      return {
        capacity: capacity,
        percentage: percentage,
        level: 'crowded',
        label: '混雑',
        stroke: '#EF4444',
        badgeBg: '#EF4444',
        textColor: '#B91C1C',
        isoTop: '#FEF2F2',
        isoTopHighlight: '#FFF7F7',
        isoLeft: '#FECACA',
        isoRight: '#F87171',
      };
    }

    if (percentage >= 60) {
      return {
        capacity: capacity,
        percentage: percentage,
        level: 'moderate',
        label: 'やや混雑',
        stroke: '#CA8A04',
        badgeBg: '#D99B06',
        textColor: '#A16207',
        isoTop: '#FEF9C3',
        isoTopHighlight: '#FEFCE8',
        isoLeft: '#FDE047',
        isoRight: '#EAB308',
      };
    }

    return {
      capacity: capacity,
      percentage: percentage,
      level: 'low',
      label: '空き',
      stroke: '#22C55E',
      badgeBg: '#22C55E',
      textColor: '#15803D',
      isoTop: '#ECFDF5',
      isoTopHighlight: '#F7FEF9',
      isoLeft: '#BBF7D0',
      isoRight: '#86EFAC',
    };
  }

  // --- アイソメトリック 3D 幾何計算 ---
  function makeCfg(originY) {
    return {
      originX: OVERVIEW_X,
      originY: originY,
      cos: OVERVIEW_COS,
      sin: OVERVIEW_SIN,
    };
  }

  function isoProject(cfg, u, v, z) {
    var height = z === undefined ? 0 : z;
    var x = cfg.originX + (u - v) * cfg.cos;
    var y = cfg.originY + (u + v) * cfg.sin - height;
    return [Number(x.toFixed(2)), Number(y.toFixed(2))];
  }

  function pts(points) {
    return points
      .map(function (p) {
        return p[0] + ',' + p[1];
      })
      .join(' ');
  }

  function polylinePath(points) {
    return points
      .map(function (p, i) {
        return (i === 0 ? 'M ' : 'L ') + p[0] + ' ' + p[1];
      })
      .join(' ');
  }

  function getIsoQuad(cfg, u, v, du, dv, z) {
    return pts([
      isoProject(cfg, u, v, z),
      isoProject(cfg, u + du, v, z),
      isoProject(cfg, u + du, v + dv, z),
      isoProject(cfg, u, v + dv, z),
    ]);
  }

  function getIsoBoxFaces(cfg, u, v, du, dv, z0, h) {
    var tBack = isoProject(cfg, u, v, z0 + h);
    var tRight = isoProject(cfg, u + du, v, z0 + h);
    var tFront = isoProject(cfg, u + du, v + dv, z0 + h);
    var tLeft = isoProject(cfg, u, v + dv, z0 + h);

    var bRight = isoProject(cfg, u + du, v, z0);
    var bFront = isoProject(cfg, u + du, v + dv, z0);
    var bLeft = isoProject(cfg, u, v + dv, z0);

    return {
      top: pts([tBack, tRight, tFront, tLeft]),
      left: pts([tLeft, tFront, bFront, bLeft]),
      right: pts([tFront, tRight, bRight, bFront]),
      frontRidge: polylinePath([tLeft, tFront, tRight]),
    };
  }

  // --- SVG DOM 生成ヘルパ ---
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

  function appendIsoBox(parent, faces, opt) {
    var g = svgEl('g');
    g.appendChild(
      svgEl('polygon', {
        points: faces.left,
        fill: opt.leftFill,
        stroke: opt.stroke,
        'stroke-width': opt.stroke ? opt.strokeWidth || 1 : undefined,
        'stroke-linejoin': 'round',
      }),
    );
    g.appendChild(
      svgEl('polygon', {
        points: faces.right,
        fill: opt.rightFill,
        stroke: opt.stroke,
        'stroke-width': opt.stroke ? opt.strokeWidth || 1 : undefined,
        'stroke-linejoin': 'round',
      }),
    );
    g.appendChild(
      svgEl('polygon', {
        points: faces.top,
        fill: opt.topFill,
        stroke: opt.stroke,
        'stroke-width': opt.stroke ? opt.strokeWidth || 1 : undefined,
        'stroke-linejoin': 'round',
      }),
    );
    parent.appendChild(g);
  }

  function appendSlab(parent, cfg, opt) {
    var width = opt.width === undefined ? OVERVIEW_W : opt.width;
    var depth = opt.depth === undefined ? OVERVIEW_D : opt.depth;
    var faces = getIsoBoxFaces(
      cfg,
      0,
      0,
      width,
      depth,
      -OVERVIEW_SLAB_H,
      OVERVIEW_SLAB_H,
    );
    appendIsoBox(parent, faces, {
      topFill: opt.topFill,
      leftFill: opt.leftFill,
      rightFill: opt.rightFill,
      stroke: opt.stroke,
      strokeWidth: 1.2,
    });
  }

  function appendCongestionBox(parent, cfg, u, v, du, dv, h, info, isAttending) {
    var faces = getIsoBoxFaces(cfg, u, v, du, dv, 0, h);
    var inset = 2.5;
    var innerTop = getIsoQuad(
      cfg,
      u + inset,
      v + inset,
      du - inset * 2,
      dv - inset * 2,
      h,
    );
    var strokeColor = isAttending ? '#059669' : info.stroke;
    var sw = isAttending ? 1.8 : 1.3;

    if (isAttending) {
      parent.appendChild(
        svgEl('polygon', {
          points: getIsoQuad(cfg, u - 2.5, v - 2.5, du + 5, dv + 5, 0.5),
          fill: 'none',
          stroke: '#10B981',
          'stroke-width': 2.5,
          class: 'iso-attending-pulse',
        }),
      );
    }

    parent.appendChild(
      svgEl('polygon', {
        points: faces.left,
        fill: info.isoLeft,
        stroke: strokeColor,
        'stroke-width': sw,
        'stroke-linejoin': 'round',
      }),
    );
    parent.appendChild(
      svgEl('polygon', {
        points: faces.right,
        fill: info.isoRight,
        stroke: strokeColor,
        'stroke-width': sw,
        'stroke-linejoin': 'round',
      }),
    );
    parent.appendChild(
      svgEl('polygon', {
        points: faces.top,
        fill: info.isoTop,
        stroke: strokeColor,
        'stroke-width': sw,
        'stroke-linejoin': 'round',
      }),
    );
    parent.appendChild(
      svgEl('polygon', {
        points: innerTop,
        fill: info.isoTopHighlight,
      }),
    );
    parent.appendChild(
      svgEl('path', {
        d: faces.frontRidge,
        fill: 'none',
        stroke: '#FFFFFF',
        'stroke-width': 1.1,
        'stroke-opacity': 0.8,
        'stroke-linecap': 'round',
      }),
    );
  }

  function makeInteractiveGroup(ariaLabel, onActivate) {
    var g = svgEl('g', {
      role: 'button',
      tabindex: 0,
      'aria-label': ariaLabel,
      class: 'iso-interactive',
    });
    g.addEventListener('click', onActivate);
    g.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onActivate();
      }
    });
    return g;
  }

  function appendLeftFloorLabel(parent, corner, opt) {
    var g = svgEl('g');
    g.appendChild(
      svgEl('line', {
        x1: 76,
        y1: corner[1],
        x2: corner[0] - 4,
        y2: corner[1],
        stroke: opt.strokeColor,
        'stroke-width': 1.6,
      }),
    );
    g.appendChild(
      svgEl('rect', {
        x: 8,
        y: corner[1] - 17,
        width: 68,
        height: 34,
        rx: 10,
        fill: opt.fillColor,
        stroke: opt.strokeColor,
        'stroke-width': 1.8,
      }),
    );
    g.appendChild(
      svgEl(
        'text',
        {
          x: 42,
          y: corner[1] - 0.5,
          'text-anchor': 'middle',
          'font-size': 14,
          'font-weight': 800,
          fill: opt.titleColor,
        },
        opt.floorText,
      ),
    );
    g.appendChild(
      svgEl(
        'text',
        {
          x: 42,
          y: corner[1] + 11.5,
          'text-anchor': 'middle',
          'font-size': opt.subFontSize || 8,
          'font-weight': 700,
          fill: opt.subColor,
        },
        opt.subText,
      ),
    );
    parent.appendChild(g);
  }

  function appendWideDeptLabelCard(parent, center, dept, info, opt) {
    var w = 122;
    var h = 38;
    var halfW = w / 2;
    var halfH = h / 2;
    parent.appendChild(
      svgEl('rect', {
        x: center[0] - halfW,
        y: center[1] - halfH + 2,
        width: w,
        height: h,
        rx: 11,
        fill: '#0F172A',
        'fill-opacity': 0.1,
      }),
    );
    parent.appendChild(
      svgEl('rect', {
        x: center[0] - halfW,
        y: center[1] - halfH,
        width: w,
        height: h,
        rx: 11,
        fill: '#FFFFFF',
        'fill-opacity': 0.94,
        stroke: dept.color,
        'stroke-width': 1.6,
      }),
    );
    parent.appendChild(
      svgEl(
        'text',
        {
          x: center[0],
          y: center[1] - 3.5,
          'text-anchor': 'middle',
          'font-size': opt.titleSize || 12,
          'font-weight': 800,
          fill: '#0F172A',
        },
        dept.name,
      ),
    );
    parent.appendChild(
      svgEl(
        'text',
        {
          x: center[0] - 26,
          y: center[1] + 10.5,
          'text-anchor': 'middle',
          'font-size': 9.5,
          'font-weight': 700,
          fill: info.textColor,
        },
        dept.currentCount + '/' + info.capacity + '名',
      ),
    );
    parent.appendChild(
      svgEl('rect', {
        x: center[0] + 4,
        y: center[1] + 1,
        width: 46,
        height: 13.5,
        rx: 6.75,
        fill: info.badgeBg,
      }),
    );
    parent.appendChild(
      svgEl(
        'text',
        {
          x: center[0] + 27,
          y: center[1] + 10.5,
          'text-anchor': 'middle',
          'font-size': 8,
          'font-weight': 700,
          fill: '#FFFFFF',
        },
        info.label,
      ),
    );
  }

  // --- 全体レンダリング ---
  function renderFloorMap() {
    var svg = document.getElementById('floor-map-svg');
    if (!svg) return;

    svg.setAttribute('viewBox', '0 0 ' + SVG_WIDTH + ' ' + SVG_HEIGHT);

    while (svg.firstChild) {
      svg.removeChild(svg.firstChild);
    }

    var deptMap = {};
    state.departments.forEach(function (d) {
      deptMap[d.id] = d;
    });

    var it = deptMap.it;
    var cad = deptMap.cad;
    var web = deptMap.web;
    var game = deptMap.game;
    var cg = deptMap.cg;

    var cfg3 = makeCfg(FLOOR_Y.f3);
    var cfg5 = makeCfg(FLOOR_Y.f5);
    var cfg6 = makeCfg(FLOOR_Y.f6);
    var cfg7 = makeCfg(FLOOR_Y.f7);

    // グラデーション定義
    var defs = svgEl('defs');
    var bgGrad = svgEl('linearGradient', {
      id: 'iso-bg-grad',
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 1,
    });
    bgGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#F8FAFC' }));
    bgGrad.appendChild(svgEl('stop', { offset: '45%', 'stop-color': '#F1F5F9' }));
    bgGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#E2E8F0' }));
    defs.appendChild(bgGrad);
    svg.appendChild(defs);

    // 背景
    svg.appendChild(
      svgEl('rect', {
        x: 0,
        y: 0,
        width: SVG_WIDTH,
        height: SVG_HEIGHT,
        fill: 'url(#iso-bg-grad)',
      }),
    );

    // 地上影
    svg.appendChild(
      svgEl('polygon', {
        points: getIsoQuad(makeCfg(FLOOR_Y.f3 + 12), -6, -5, FLOOR3_W + 12, FLOOR3_D + 10, 0),
        fill: '#94A3B8',
        'fill-opacity': 0.22,
      }),
    );

    // --- 3F: IT・CAD・WEBデザイン ---
    var floor3G = svgEl('g');
    appendSlab(
      floor3G,
      cfg3,
      Object.assign({ width: FLOOR3_W, depth: FLOOR3_D }, FLOOR_SLAB_COLORS),
    );
    floor3G.appendChild(
      svgEl('polygon', {
        points: getIsoQuad(cfg3, 4, 4, FLOOR3_W - 8, 8, 0.3),
        fill: '#E2E8F0',
        stroke: '#CBD5E1',
        'stroke-width': 0.8,
      }),
    );

    [
      { dept: it, u: 6, du: 52, shortLabel: 'IT' },
      { dept: cad, u: 64, du: 52, shortLabel: 'CAD' },
      { dept: web, u: 122, du: 52, shortLabel: 'WEB' },
    ].forEach(function (room) {
      if (!room.dept) return;
      var dept = room.dept;
      var info = getCongestionInfo(dept);
      var isAttending = state.activeDepartmentId === dept.id;
      var center = isoProject(
        cfg3,
        room.u + room.du / 2,
        FLOOR3_ROOM_V + FLOOR3_ROOM_DV / 2,
        FLOOR3_BOX_H,
      );

      var g = makeInteractiveGroup(
        '3F ' + dept.name + ' ' + info.label + ' ' + dept.currentCount + '/' + info.capacity + '名 詳細を見る',
        function () {
          handleDepartmentSelect(dept);
        },
      );

      appendCongestionBox(
        g,
        cfg3,
        room.u,
        FLOOR3_ROOM_V,
        room.du,
        FLOOR3_ROOM_DV,
        FLOOR3_BOX_H,
        info,
        isAttending,
      );

      var cardX = center[0];
      var cardY = center[1] - 4;
      g.appendChild(
        svgEl('rect', {
          x: cardX - 23,
          y: cardY - 13,
          width: 46,
          height: 29,
          rx: 8,
          fill: '#0F172A',
          'fill-opacity': 0.1,
        }),
      );
      g.appendChild(
        svgEl('rect', {
          x: cardX - 23,
          y: cardY - 14.5,
          width: 46,
          height: 29,
          rx: 8,
          fill: '#FFFFFF',
          'fill-opacity': 0.94,
          stroke: dept.color,
          'stroke-width': 1.5,
        }),
      );
      g.appendChild(
        svgEl(
          'text',
          {
            x: cardX,
            y: cardY - 2.5,
            'text-anchor': 'middle',
            'font-size': 10,
            'font-weight': 800,
            fill: '#0F172A',
          },
          room.shortLabel,
        ),
      );
      g.appendChild(
        svgEl(
          'text',
          {
            x: cardX,
            y: cardY + 9.5,
            'text-anchor': 'middle',
            'font-size': 8.5,
            'font-weight': 700,
            fill: info.textColor,
          },
          dept.currentCount + '/' + info.capacity,
        ),
      );
      floor3G.appendChild(g);
    });
    svg.appendChild(floor3G);

    // --- 5F: カフェ ---
    var cafeG = makeInteractiveGroup('5F カフェ＆ラウンジの詳細を見る', function () {
      openCafeModal();
    });
    appendSlab(cafeG, cfg5, FLOOR_SLAB_COLORS);
    cafeG.appendChild(
      svgEl('polygon', {
        points: getIsoQuad(cfg5, 8, 16, 136, 64, 0.5),
        fill: '#F1F5F9',
        stroke: '#CBD5E1',
        'stroke-width': 1,
      }),
    );
    appendIsoBox(cafeG, getIsoBoxFaces(cfg5, 14, 22, 42, 14, 0.5, 9), {
      topFill: '#94A3B8',
      leftFill: '#64748B',
      rightFill: '#475569',
      stroke: '#334155',
      strokeWidth: 0.9,
    });
    appendIsoBox(cafeG, getIsoBoxFaces(cfg5, 14, 36, 14, 23, 0.5, 9), {
      topFill: '#94A3B8',
      leftFill: '#64748B',
      rightFill: '#475569',
      stroke: '#334155',
      strokeWidth: 0.9,
    });
    var plantPos = isoProject(cfg5, 133, 25, 7);
    cafeG.appendChild(
      svgEl('circle', {
        cx: plantPos[0],
        cy: plantPos[1],
        r: 4.5,
        fill: '#94A3B8',
        stroke: '#64748B',
        'stroke-width': 1,
      }),
    );
    [
      isoProject(cfg5, 76, 41, 6),
      isoProject(cfg5, 111, 37, 6),
      isoProject(cfg5, 96, 63, 6),
    ].forEach(function (pos) {
      cafeG.appendChild(
        svgEl('ellipse', {
          cx: pos[0],
          cy: pos[1] + 2,
          rx: 7,
          ry: 3.8,
          fill: '#64748B',
          'fill-opacity': 0.35,
        }),
      );
      cafeG.appendChild(
        svgEl('ellipse', {
          cx: pos[0],
          cy: pos[1],
          rx: 7,
          ry: 3.8,
          fill: '#FFFFFF',
          stroke: '#64748B',
          'stroke-width': 1.1,
        }),
      );
    });
    var cafeBadge = isoProject(cfg5, 84, 51, 14);
    cafeG.appendChild(
      svgEl('rect', {
        x: cafeBadge[0] - 31,
        y: cafeBadge[1] - 9,
        width: 62,
        height: 19,
        rx: 9.5,
        fill: '#475569',
        stroke: '#E2E8F0',
        'stroke-width': 1.2,
      }),
    );
    cafeG.appendChild(
      svgEl(
        'text',
        {
          x: cafeBadge[0],
          y: cafeBadge[1] + 3.5,
          'text-anchor': 'middle',
          'font-size': 9.5,
          'font-weight': 800,
          fill: '#FFFFFF',
        },
        '☕ カフェ',
      ),
    );
    svg.appendChild(cafeG);

    // --- 6F: ゲーム学科 ---
    var floor6G = svgEl('g');
    appendSlab(floor6G, cfg6, FLOOR_SLAB_COLORS);
    if (game) {
      var gameInfo = getCongestionInfo(game);
      var gameCenter = isoProject(cfg6, 76, 48, 18);

      var gameBtnG = makeInteractiveGroup(
        '6F ' + game.name + ' ' + gameInfo.label + ' ' + game.currentCount + '/' + gameInfo.capacity + '名 詳細を見る',
        function () {
          handleDepartmentSelect(game);
        },
      );
      appendCongestionBox(
        gameBtnG,
        cfg6,
        10,
        16,
        132,
        64,
        18,
        gameInfo,
        state.activeDepartmentId === game.id,
      );
      appendWideDeptLabelCard(gameBtnG, gameCenter, game, gameInfo, {
        titleSize: 11.5,
      });
      floor6G.appendChild(gameBtnG);
    }
    svg.appendChild(floor6G);

    // --- 7F: CG学科 ---
    var floor7G = svgEl('g');
    appendSlab(floor7G, cfg7, FLOOR_SLAB_COLORS);
    if (cg) {
      var cgInfo = getCongestionInfo(cg);
      var cgCenter = isoProject(cfg7, 76, 48, 18);

      var cgBtnG = makeInteractiveGroup(
        '7F ' + cg.name + ' ' + cgInfo.label + ' ' + cg.currentCount + '/' + cgInfo.capacity + '名 詳細を見る',
        function () {
          handleDepartmentSelect(cg);
        },
      );
      appendCongestionBox(
        cgBtnG,
        cfg7,
        10,
        16,
        132,
        64,
        18,
        cgInfo,
        state.activeDepartmentId === cg.id,
      );
      appendWideDeptLabelCard(cgBtnG, cgCenter, cg, cgInfo, {
        titleSize: 12,
      });
      floor7G.appendChild(cgBtnG);
    }
    svg.appendChild(floor7G);

    // --- 左側フロアガイド ---
    var guideG = svgEl('g');
    var lc7 = isoProject(cfg7, 0, OVERVIEW_D, 0);
    var lc6 = isoProject(cfg6, 0, OVERVIEW_D, 0);
    var lc5 = isoProject(cfg5, 0, OVERVIEW_D, 0);
    var lc3 = isoProject(cfg3, 0, FLOOR3_D, 0);

    appendLeftFloorLabel(
      guideG,
      lc7,
      Object.assign({ floorText: '7F', subText: 'CG学科' }, FLOOR_GUIDE_COLORS),
    );
    appendLeftFloorLabel(
      guideG,
      lc6,
      Object.assign({ floorText: '6F', subText: 'ゲーム' }, FLOOR_GUIDE_COLORS),
    );
    appendLeftFloorLabel(
      guideG,
      lc5,
      Object.assign({ floorText: '5F', subText: 'カフェ' }, FLOOR_GUIDE_COLORS),
    );
    appendLeftFloorLabel(
      guideG,
      lc3,
      Object.assign(
        { floorText: '3F', subText: 'IT/CAD/WEB', subFontSize: 7.5 },
        FLOOR_GUIDE_COLORS,
      ),
    );

    svg.appendChild(guideG);
  }

  function renderHeaderAndBadges() {
    var totalCurrent = 0;
    var totalCapacity = 0;
    var activeDept = null;

    state.departments.forEach(function (d) {
      totalCurrent += Math.max(0, Number(d.currentCount) || 0);
      totalCapacity += getCapacity(d);
      if (d.id === state.activeDepartmentId) {
        activeDept = d;
      }
    });

    var totalEl = document.getElementById('total-count');
    if (totalEl) {
      totalEl.textContent = totalCurrent + '/' + totalCapacity + '名';
    }

    var attendingBadge = document.getElementById('attending-badge');
    if (attendingBadge) {
      attendingBadge.hidden = !activeDept;
    }

    var hintPill = document.getElementById('hint-attending-pill');
    if (hintPill) {
      if (activeDept) {
        hintPill.textContent = '● ' + activeDept.shortName + ' 受講中';
        hintPill.hidden = false;
      } else {
        hintPill.hidden = true;
      }
    }
  }

  function openCafeModal() {
    var modal = document.getElementById('cafe-modal');
    if (modal) modal.hidden = false;
  }

  function closeCafeModal() {
    var modal = document.getElementById('cafe-modal');
    if (modal) modal.hidden = true;
  }

  function initCafeContent() {
    var titleEl = document.getElementById('cafe-title');
    var hoursEl = document.getElementById('cafe-hours');
    var descEl = document.getElementById('cafe-desc');
    var chipsEl = document.getElementById('cafe-highlights');

    if (titleEl) titleEl.textContent = CAFE_INFO.title;
    if (hoursEl) hoursEl.textContent = CAFE_INFO.hours;
    if (descEl) descEl.textContent = CAFE_INFO.description;
    if (chipsEl) {
      while (chipsEl.firstChild) chipsEl.removeChild(chipsEl.firstChild);
      CAFE_INFO.highlights.forEach(function (item) {
        var chip = document.createElement('span');
        chip.className = 'cafe-chip';
        chip.textContent = '✦ ' + item;
        chipsEl.appendChild(chip);
      });
    }
  }

  function handleDepartmentSelect(dept) {
    var info = getCongestionInfo(dept);
    if (typeof api.onSelectDepartment === 'function') {
      api.onSelectDepartment(dept, info);
    }
  }

  function renderAll() {
    renderFloorMap();
    renderHeaderAndBadges();
  }

  // --- 外部連携用公開API ---
  var api = {
    setActiveDepartment: function (departmentId) {
      state.activeDepartmentId = departmentId || null;
      renderAll();
    },
    // 実環境ではここを学科詳細ページへの遷移処理に差し替え可能
    onSelectDepartment: function (dept) {
      alert(
        '「' +
        dept.name +
        '」の詳細画面への遷移は未実装です（map.js の CampusMap.onSelectDepartment で差し替え可能）',
      );
    },
  };

  window.CampusMap = api;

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
    initCafeContent();
    renderAll();
    subscribeFirestore();

    var cafeCloseBtn = document.getElementById('cafe-close-btn');
    if (cafeCloseBtn) {
      cafeCloseBtn.addEventListener('click', closeCafeModal);
    }

    var cafeBackdrop = document.getElementById('cafe-modal');
    if (cafeBackdrop) {
      cafeBackdrop.addEventListener('click', function (event) {
        if (event.target === cafeBackdrop) {
          closeCafeModal();
        }
      });
    }

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        closeCafeModal();
      }
    });

    window.addEventListener('beforeunload', function () {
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
