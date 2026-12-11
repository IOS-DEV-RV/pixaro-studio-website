/* ═══════════════════════════════════════════════════════════════════
   COMPOSIO — Interactive Product Landing Page Logic (Vanilla JS)
   ═══════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── 1. SCROLL REVEAL ──────────────────────────────────────────────
  const revealEls = document.querySelectorAll('.reveal');
  if (reducedMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('visible'));
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );
    revealEls.forEach((el) => observer.observe(el));
  }

  // ── 2. SUBTLE 3D TILT FOR OVERVIEW CARDS (DESKTOP ONLY) ──────────
  if (!reducedMotion && window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.overview-card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `translateY(-4px) perspective(600px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  // ── 3. MOBILE NAVIGATION DRAWER ───────────────────────────────────
  const burgerBtn = document.getElementById('navBurger');
  const navDrawer = document.getElementById('navDrawer');
  if (burgerBtn && navDrawer) {
    burgerBtn.addEventListener('click', () => {
      const isOpen = navDrawer.classList.toggle('open');
      burgerBtn.setAttribute('aria-expanded', String(isOpen));
    });
    navDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navDrawer.classList.remove('open');
        burgerBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // ── 4. GENERIC TAB GROUPS (Product Analysis + Meal Composition) ───
  document.querySelectorAll('[data-tab-group]').forEach((group) => {
    const buttons = group.querySelectorAll('[data-tab-target]');
    const panels = group.querySelectorAll('[data-tab-panel]');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-tab-target');
        buttons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        panels.forEach((p) => {
          p.classList.toggle('active', p.getAttribute('data-tab-panel') === target);
        });
      });
    });
  });

  // ── 5. PERSONAL NUTRITION GOALS & DAILY CALORIE TRACKING ──────────
  const goalPresets = {
    lose: {
      target: 2050,
      consumed: 1250,
      protein: [98, 155],
      fat: [42, 65],
      carbs: [118, 210],
      label: 'Lose Weight'
    },
    maintain: {
      target: 2400,
      consumed: 1250,
      protein: [98, 165],
      fat: [42, 78],
      carbs: [118, 260],
      label: 'Maintain Weight'
    },
    gain: {
      target: 2850,
      consumed: 1520,
      protein: [122, 185],
      fat: [54, 92],
      carbs: [165, 320],
      label: 'Gain Weight'
    }
  };

  let currentGoalKey = 'maintain';
  const calRing = document.getElementById('calRingProgress');
  const ringCircumference = 2 * Math.PI * 68; // r = 68

  function renderGoal(key) {
    const g = goalPresets[key] || goalPresets.maintain;
    currentGoalKey = key;
    const remaining = Math.max(0, g.target - g.consumed);
    const pct = Math.min(1, g.consumed / g.target);

    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setText('calTargetVal', `${g.target.toLocaleString()} kcal`);
    setText('calConsumedVal', `${g.consumed.toLocaleString()} kcal`);
    setText('calRemainingVal', `${remaining.toLocaleString()} kcal`);
    setText('calRingMain', g.consumed.toLocaleString());
    setText('calRingSub', `of ${g.target.toLocaleString()} kcal`);

    if (calRing) {
      calRing.style.strokeDasharray = `${ringCircumference}`;
      calRing.style.strokeDashoffset = `${ringCircumference * (1 - pct)}`;
    }

    const updateMacro = (prefix, pair) => {
      const [cur, max] = pair;
      setText(`${prefix}Nums`, `${cur} / ${max} g`);
      const bar = document.getElementById(`${prefix}Bar`);
      if (bar) bar.style.width = `${Math.min(100, Math.round((cur / max) * 100))}%`;
    };
    updateMacro('macroProtein', g.protein);
    updateMacro('macroFat', g.fat);
    updateMacro('macroCarbs', g.carbs);

    document.querySelectorAll('[data-goal-key]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-goal-key') === key);
    });

    updateMealCalculator();
  }

  document.querySelectorAll('[data-goal-key]').forEach((btn) => {
    btn.addEventListener('click', () => renderGoal(btn.getAttribute('data-goal-key')));
  });

  // ── 6. INTERACTIVE FOOD SCANNER & MEAL CALCULATOR ─────────────────
  // Base 350g illustrative bowl ingredients
  const mealIngredients = [
    { id: 'chicken', name: 'Grilled Chicken Breast', baseGrams: 160, kcal: 248, p: 36.2, f: 5.4, c: 0.0, sugar: 0.0, fiber: 0.0, salt: 0.45 },
    { id: 'quinoa', name: 'Cooked Quinoa', baseGrams: 110, kcal: 132, p: 4.8, f: 2.1, c: 23.4, sugar: 1.0, fiber: 3.1, salt: 0.15 },
    { id: 'avocado', name: 'Sliced Avocado', baseGrams: 50, kcal: 80, p: 1.0, f: 7.4, c: 4.2, sugar: 0.3, fiber: 3.4, salt: 0.02 },
    { id: 'tomato', name: 'Cherry Tomatoes & Greens', baseGrams: 30, kcal: 12, p: 0.5, f: 0.2, c: 2.1, sugar: 1.4, fiber: 0.9, salt: 0.08 }
  ];

  let servingWeight = 350;
  const activeIngredientIds = new Set(mealIngredients.map((i) => i.id));

  function updateMealCalculator() {
    const included = mealIngredients.filter((i) => activeIngredientIds.has(i.id));
    const baseTotalGrams = included.reduce((s, i) => s + i.baseGrams, 0) || 1;
    const scale = servingWeight / baseTotalGrams;

    const sum = (field) => included.reduce((s, i) => s + i[field], 0) * scale;

    const kcal = Math.round(sum('kcal'));
    const kcal100 = Math.round((kcal / Math.max(1, servingWeight)) * 100);
    const kj = Math.round(kcal * 4.184);
    const protein = sum('p').toFixed(1);
    const fats = sum('f').toFixed(1);
    const carbs = sum('c').toFixed(1);
    const sugar = sum('sugar').toFixed(1);
    const fiber = sum('fiber').toFixed(1);
    const salt = sum('salt').toFixed(2);

    const goal = goalPresets[currentGoalKey] || goalPresets.maintain;
    const dailyAfterMeal = Math.max(0, goal.target - goal.consumed - kcal);

    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setText('mealWeightReadout', `${servingWeight} g`);
    setText('mealKcalServing', `${kcal} kcal`);
    setText('mealKcal100', `${kcal100} kcal / 100 g`);
    setText('mealEnergyKj', `${kj.toLocaleString()} kJ`);
    setText('mealProtein', `${protein} g`);
    setText('mealFat', `${fats} g`);
    setText('mealCarbs', `${carbs} g`);
    setText('mealSugar', `${sugar} g`);
    setText('mealFiber', `${fiber} g`);
    setText('mealSalt', `${salt} g`);
    setText('mealRemainingAfter', `${dailyAfterMeal.toLocaleString()} kcal`);
  }

  const weightMinus = document.getElementById('mealWeightMinus');
  const weightPlus = document.getElementById('mealWeightPlus');
  if (weightMinus) {
    weightMinus.addEventListener('click', () => {
      servingWeight = Math.max(100, servingWeight - 25);
      updateMealCalculator();
    });
  }
  if (weightPlus) {
    weightPlus.addEventListener('click', () => {
      servingWeight = Math.min(650, servingWeight + 25);
      updateMealCalculator();
    });
  }

  document.querySelectorAll('[data-meal-ing]').forEach((checkbox) => {
    checkbox.addEventListener('change', () => {
      const id = checkbox.getAttribute('data-meal-ing');
      const row = checkbox.closest('.meal-ing-toggle');
      if (checkbox.checked) {
        activeIngredientIds.add(id);
        if (row) row.classList.remove('excluded');
      } else {
        if (activeIngredientIds.size <= 1) {
          checkbox.checked = true;
          return;
        }
        activeIngredientIds.delete(id);
        if (row) row.classList.add('excluded');
      }
      updateMealCalculator();
    });
  });

  // ── 7. DAILY FOOD DIARY SELECTION ─────────────────────────────────
  const diaryButtons = document.querySelectorAll('[data-diary-detail]');
  const diaryDetailBox = document.getElementById('diaryDetailText');
  diaryButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      diaryButtons.forEach((b) => b.classList.toggle('active', b === btn));
      if (diaryDetailBox) {
        diaryDetailBox.textContent = btn.getAttribute('data-diary-detail');
      }
    });
  });

  // ── 8. WEIGHT TRACKING INTERACTIVE CHART ──────────────────────────
  const weightSeries = {
    '7d': [
      { label: 'Mon', kg: 86.6 },
      { label: 'Tue', kg: 86.5 },
      { label: 'Wed', kg: 86.3 },
      { label: 'Thu', kg: 86.4 },
      { label: 'Fri', kg: 86.2 },
      { label: 'Sat', kg: 86.1 },
      { label: 'Sun', kg: 86.0 }
    ],
    '30d': [
      { label: 'Wk 1', kg: 87.8 },
      { label: 'Wk 2', kg: 87.2 },
      { label: 'Wk 3', kg: 86.7 },
      { label: 'Wk 4', kg: 86.4 },
      { label: 'Now', kg: 86.0 }
    ],
    '90d': [
      { label: 'Sep', kg: 90.4 },
      { label: 'Oct', kg: 88.9 },
      { label: 'Nov', kg: 87.3 },
      { label: 'Dec', kg: 86.0 }
    ],
    all: [
      { label: 'Start', kg: 92.0 },
      { label: 'M2', kg: 90.2 },
      { label: 'M3', kg: 88.6 },
      { label: 'M4', kg: 87.1 },
      { label: 'Now', kg: 86.0 }
    ]
  };

  function renderWeightChart(rangeKey) {
    const svg = document.getElementById('weightChartSvg');
    const tip = document.getElementById('weightChartTip');
    if (!svg) return;
    const pts = weightSeries[rangeKey] || weightSeries['30d'];
    const minKg = Math.min(...pts.map((p) => p.kg)) - 0.5;
    const maxKg = Math.max(...pts.map((p) => p.kg)) + 0.5;
    const w = 420;
    const h = 150;
    const padX = 24;
    const padY = 18;

    const coords = pts.map((p, i) => {
      const x = padX + (i / Math.max(1, pts.length - 1)) * (w - padX * 2);
      const y = padY + ((maxKg - p.kg) / Math.max(0.1, maxKg - minKg)) * (h - padY * 2 - 18);
      return { ...p, x, y };
    });

    const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
    const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${h - 18} L ${coords[0].x.toFixed(1)} ${h - 18} Z`;

    svg.innerHTML = `
      <defs>
        <linearGradient id="weightArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#32A8FF" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="#32A8FF" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <path d="${areaPath}" fill="url(#weightArea)"/>
      <path d="${linePath}" fill="none" stroke="#75DFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      ${coords
        .map(
          (c) => `
        <g class="weight-pt" data-tip="${c.label}: ${c.kg.toFixed(1)} kg" style="cursor:pointer;">
          <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="10" fill="transparent"/>
          <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.5" fill="#050A12" stroke="#34D399" stroke-width="2.5"/>
          <text x="${c.x.toFixed(1)}" y="${h - 2}" text-anchor="middle" fill="#6C809B" font-size="11">${c.label}</text>
        </g>`
        )
        .join('')}
    `;

    if (tip) {
      const last = coords[coords.length - 1];
      tip.textContent = `${last.label}: ${last.kg.toFixed(1)} kg`;
      svg.querySelectorAll('.weight-pt').forEach((g) => {
        g.addEventListener('mouseenter', () => {
          tip.textContent = g.getAttribute('data-tip');
        });
        g.addEventListener('click', () => {
          tip.textContent = g.getAttribute('data-tip');
        });
      });
    }

    document.querySelectorAll('[data-weight-range]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-weight-range') === rangeKey);
    });
  }

  document.querySelectorAll('[data-weight-range]').forEach((btn) => {
    btn.addEventListener('click', () => renderWeightChart(btn.getAttribute('data-weight-range')));
  });

  // ── 9. NUTRITION STATISTICS DASHBOARD ─────────────────────────────
  const statsData = {
    '7d': {
      avgKcal: '2,180',
      daysLogged: '7 / 7',
      nearGoal: '6 days',
      weightDelta: '-0.6 kg',
      bars: [
        { l: 'Mon', v: 2150 },
        { l: 'Tue', v: 2320 },
        { l: 'Wed', v: 2040 },
        { l: 'Thu', v: 2290 },
        { l: 'Fri', v: 2410 },
        { l: 'Sat', v: 2090 },
        { l: 'Sun', v: 1960 }
      ],
      macros: { protein: 30, fat: 28, carbs: 42, pAvg: '158 g', fAvg: '68 g', cAvg: '229 g' },
      proteinSplit: { foodPct: 78, suppPct: 22, foodG: 123, suppG: 35 }
    },
    '30d': {
      avgKcal: '2,240',
      daysLogged: '27 / 30',
      nearGoal: '22 days',
      weightDelta: '-1.8 kg',
      bars: [
        { l: 'W1', v: 2350 },
        { l: 'W2', v: 2260 },
        { l: 'W3', v: 2190 },
        { l: 'W4', v: 2160 }
      ],
      macros: { protein: 29, fat: 29, carbs: 42, pAvg: '154 g', fAvg: '71 g', cAvg: '234 g' },
      proteinSplit: { foodPct: 75, suppPct: 25, foodG: 116, suppG: 38 }
    },
    '90d': {
      avgKcal: '2,290',
      daysLogged: '81 / 90',
      nearGoal: '65 days',
      weightDelta: '-4.4 kg',
      bars: [
        { l: 'Sep', v: 2410 },
        { l: 'Oct', v: 2290 },
        { l: 'Nov', v: 2210 },
        { l: 'Dec', v: 2180 }
      ],
      macros: { protein: 28, fat: 30, carbs: 42, pAvg: '149 g', fAvg: '74 g', cAvg: '238 g' },
      proteinSplit: { foodPct: 73, suppPct: 27, foodG: 109, suppG: 40 }
    },
    all: {
      avgKcal: '2,310',
      daysLogged: '142 days',
      nearGoal: '112 days',
      weightDelta: '-6.0 kg',
      bars: [
        { l: 'M1', v: 2520 },
        { l: 'M2', v: 2390 },
        { l: 'M3', v: 2290 },
        { l: 'M4', v: 2230 },
        { l: 'M5', v: 2180 }
      ],
      macros: { protein: 29, fat: 29, carbs: 42, pAvg: '152 g', fAvg: '72 g', cAvg: '236 g' },
      proteinSplit: { foodPct: 76, suppPct: 24, foodG: 115, suppG: 37 }
    }
  };

  function renderStats(rangeKey) {
    const d = statsData[rangeKey] || statsData['7d'];
    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setText('statAvgKcal', d.avgKcal);
    setText('statDaysLogged', d.daysLogged);
    setText('statNearGoal', d.nearGoal);
    setText('statWeightDelta', d.weightDelta);

    setText('macroDistProtein', `${d.macros.protein}% · ${d.macros.pAvg}`);
    setText('macroDistFat', `${d.macros.fat}% · ${d.macros.fAvg}`);
    setText('macroDistCarbs', `${d.macros.carbs}% · ${d.macros.cAvg}`);

    const foodBar = document.getElementById('proteinFoodBar');
    const suppBar = document.getElementById('proteinSuppBar');
    if (foodBar) foodBar.style.width = `${d.proteinSplit.foodPct}%`;
    if (suppBar) suppBar.style.width = `${d.proteinSplit.suppPct}%`;
    setText('proteinFoodMeta', `Food: ${d.proteinSplit.foodG} g (${d.proteinSplit.foodPct}%)`);
    setText('proteinSuppMeta', `Supplements: ${d.proteinSplit.suppG} g (${d.proteinSplit.suppPct}%)`);

    // Render bar chart SVG
    const svg = document.getElementById('statsBarSvg');
    const tip = document.getElementById('statsBarTip');
    if (svg) {
      const maxVal = 2800;
      const w = 440;
      const h = 160;
      const chartH = 122;
      const goalY = 18 + chartH * (1 - 2400 / maxVal);
      const count = d.bars.length;
      const gap = 16;
      const barW = Math.min(44, (w - 40 - gap * (count - 1)) / count);
      const totalW = barW * count + gap * (count - 1);
      const startX = (w - totalW) / 2;

      svg.innerHTML = `
        <line x1="12" y1="${goalY.toFixed(1)}" x2="${w - 12}" y2="${goalY.toFixed(1)}" stroke="rgba(117,223,255,0.45)" stroke-dasharray="4 4" stroke-width="1.2"/>
        <text x="${w - 14}" y="${(goalY - 5).toFixed(1)}" text-anchor="end" fill="#75DFFF" font-size="10">Goal 2,400</text>
        ${d.bars
          .map((b, i) => {
            const bh = (b.v / maxVal) * chartH;
            const x = startX + i * (barW + gap);
            const y = 18 + (chartH - bh);
            const near = Math.abs(b.v - 2400) <= 240;
            const fill = near ? '#32A8FF' : '#2563EB';
            return `
            <g class="stat-bar-item" data-tip="${b.l}: ${b.v.toLocaleString()} kcal" style="cursor:pointer;">
              <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="7" fill="${fill}" opacity="0.9"/>
              <text x="${(x + barW / 2).toFixed(1)}" y="${h - 2}" text-anchor="middle" fill="#6C809B" font-size="11">${b.l}</text>
            </g>`;
          })
          .join('')}
      `;

      if (tip) {
        const last = d.bars[d.bars.length - 1];
        tip.textContent = `${last.l}: ${last.v.toLocaleString()} kcal`;
        svg.querySelectorAll('.stat-bar-item').forEach((g) => {
          g.addEventListener('mouseenter', () => {
            tip.textContent = g.getAttribute('data-tip');
          });
          g.addEventListener('click', () => {
            tip.textContent = g.getAttribute('data-tip');
          });
        });
      }
    }

    document.querySelectorAll('[data-stats-range]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-stats-range') === rangeKey);
    });
  }

  document.querySelectorAll('[data-stats-range]').forEach((btn) => {
    btn.addEventListener('click', () => renderStats(btn.getAttribute('data-stats-range')));
  });

  // ── 10. INGREDIENT CATEGORY INSPECTOR ─────────────────────────────
  const categoryExamples = {
    harmful: {
      name: 'Sodium Nitrite (E250)',
      badge: 'Harmful Additive',
      badgeClass: 'status-tag--danger',
      desc: 'Commonly used as a preservative and color fixer in processed meats. High heat cooking or frequent consumption has been associated with nitrosamine formation.',
      context: 'Context: Highlighted so you can recognize it quickly and limit frequent intake.'
    },
    caution: {
      name: 'Aspartame (E951)',
      badge: 'Use With Caution',
      badgeClass: 'status-tag--warn',
      desc: 'Low-calorie artificial sweetener used in sugar-free beverages and snacks. Permitted within established acceptable daily intake limits, though flagged for moderation.',
      context: 'Context: Worth noting if you prefer minimizing artificial sweeteners or must avoid phenylalanine.'
    },
    beneficial: {
      name: 'Ascorbic Acid (E300 · Vitamin C)',
      badge: 'Beneficial Additive',
      badgeClass: 'status-tag--safe',
      desc: 'Water-soluble antioxidant used to preserve freshness and prevent oxidation. Contributes vitamin C and supports shelf stability without harsh synthetic preservatives.',
      context: 'Context: Generally beneficial and widely used in fruit products and whole-grain foods.'
    },
    neutral: {
      name: 'Sunflower Lecithin (E322)',
      badge: 'Neutral Additive',
      badgeClass: 'status-tag--neutral',
      desc: 'Plant-derived emulsifier that helps blend oils and water smoothly in chocolate, baked goods, and sauces. Widely used and generally regarded as safe.',
      context: 'Context: Standard food-grade ingredient with no typical safety concerns at normal levels.'
    }
  };

  function selectIngredientCategory(key) {
    const ex = categoryExamples[key] || categoryExamples.harmful;
    const nameEl = document.getElementById('inspectorName');
    const badgeEl = document.getElementById('inspectorBadge');
    const descEl = document.getElementById('inspectorDesc');
    const ctxEl = document.getElementById('inspectorContext');
    if (nameEl) nameEl.textContent = ex.name;
    if (badgeEl) {
      badgeEl.textContent = ex.badge;
      badgeEl.className = `status-tag ${ex.badgeClass}`;
    }
    if (descEl) descEl.textContent = ex.desc;
    if (ctxEl) ctxEl.textContent = ex.context;

    document.querySelectorAll('[data-cat-key]').forEach((card) => {
      card.classList.toggle('active', card.getAttribute('data-cat-key') === key);
    });
  }

  document.querySelectorAll('[data-cat-key]').forEach((card) => {
    card.addEventListener('click', () => selectIngredientCategory(card.getAttribute('data-cat-key')));
  });

  // ── 11. HISTORY CATEGORY FILTERS ──────────────────────────────────
  const historyFilters = document.querySelectorAll('[data-history-filter]');
  const historyCards = document.querySelectorAll('[data-history-cat]');
  historyFilters.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-history-filter');
      historyFilters.forEach((b) => b.classList.toggle('active', b === btn));
      historyCards.forEach((card) => {
        const match = cat === 'all' || card.getAttribute('data-history-cat') === cat;
        card.style.display = match ? 'flex' : 'none';
      });
    });
  });

  // ── 12. SUPPORT FORM (MAILTO) ─────────────────────────────────────
  const supportForm = document.getElementById('supportForm');
  if (supportForm) {
    supportForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('userEmail')?.value || '';
      const msg = document.getElementById('userMessage')?.value || '';
      window.location.href = `mailto:pixarostudio@outlook.com?subject=COMPOSIO Support&body=${encodeURIComponent(msg)}%0A%0AFrom: ${encodeURIComponent(email)}`;
      const success = document.getElementById('formSuccess');
      if (success) success.style.display = 'flex';
    });
  }

  // ── 13. SCREENSHOT LIGHTBOX MODAL ─────────────────────────────────
  const lightbox = document.getElementById('imageLightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxClose = document.getElementById('lightboxClose');
  let lastFocusedTrigger = null;

  function openLightbox(src, alt, caption, trigger) {
    if (!lightbox || !lightboxImg) return;
    lastFocusedTrigger = trigger || null;
    lightboxImg.src = src;
    lightboxImg.alt = alt || '';
    if (lightboxCaption) lightboxCaption.textContent = caption || '';
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (lightboxClose) lightboxClose.focus();
  }

  function closeLightbox() {
    if (!lightbox || !lightbox.classList.contains('open')) return;
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocusedTrigger) lastFocusedTrigger.focus();
  }

  document.querySelectorAll('[data-lightbox-src]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openLightbox(
        btn.getAttribute('data-lightbox-src'),
        btn.getAttribute('data-lightbox-alt'),
        btn.getAttribute('data-lightbox-caption'),
        btn
      );
    });
  });

  if (lightboxClose) {
    lightboxClose.addEventListener('click', closeLightbox);
  }
  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLightbox();
  });

  // ── INITIAL RENDER ────────────────────────────────────────────────
  renderGoal('maintain');
  renderWeightChart('30d');
  renderStats('7d');
  selectIngredientCategory('harmful');
})();
