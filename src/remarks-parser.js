// Clean-room synthetic dataset (100% fabricated routes & remarks)
const SAMPLE_ROWS = [
  {
    id: 'SYN-101',
    serviceCode: 'TYO-KYO-RL01',
    route: 'Tokyo Station -> Kyoto Station',
    remark: 'FIT rail voucher; preferred dep 08:30 Shinkansen Nozomi; seat pref non-smoking'
  },
  {
    id: 'SYN-102',
    serviceCode: 'OSA-HIJ-RL04',
    route: 'Shin-Osaka -> Hiroshima',
    remark: 'ETD 09:15-10:00 express rail; confirm platform 15 min prior'
  },
  {
    id: 'SYN-103',
    serviceCode: 'TYO-MTF-BS02',
    route: 'Shinjuku -> Kawaguchiko',
    remark: 'Highway bus morning departure around 8am depending on traffic'
  },
  {
    id: 'SYN-104',
    serviceCode: 'GRP-OPS-990',
    route: 'Tokyo -> Hakone (Charter)',
    remark: '[OPS INTERNAL] GROUP BLOCK 28 PAX - DO NOT PUBLISH TO FIT CATALOG'
  },
  {
    id: 'SYN-105',
    serviceCode: 'KYO-KIX-TR07',
    route: 'Kyoto Hotel -> Kansai Airport',
    remark: 'Private transfer pickup 13:45 sharp; flight JL717 check-in'
  },
  {
    id: 'SYN-106',
    serviceCode: 'SAP-OTR-BS09',
    route: 'Sapporo -> Otaru',
    remark: 'Afternoon bus service; exact departure time TBD per guest arrival'
  },
  {
    id: 'SYN-107',
    serviceCode: 'NRT-TYO-RL03',
    route: 'Narita Terminal 2 -> Tokyo',
    remark: 'Airport express train, afternoon window 14:00 to 16:30'
  },
  {
    id: 'SYN-108',
    serviceCode: 'OPS-CXL-004',
    route: 'Osaka -> Nara',
    remark: 'CANCELLED / LEGACY GROUP SERIES - SUPPLIER SUSPENDED'
  },
  {
    id: 'SYN-109',
    serviceCode: 'TAK-NAO-FR02',
    route: 'Takamatsu Port -> Naoshima',
    remark: 'High-speed ferry ETD 10:10; weather check required'
  },
  {
    id: 'SYN-110',
    serviceCode: 'KAN-SHI-BS05',
    route: 'Kanazawa -> Shirakawa-go',
    remark: 'Highway bus; check local timetable on arrival'
  }
];

const NOISE_PATTERNS = [
  /\[OPS\s*INTERNAL\]/i,
  /\bGROUP\s*BLOCK\b/i,
  /\bCHARTER\b/i,
  /\bCANCELLED\b/i,
  /\bDO\s*NOT\s*PUBLISH\b/i,
  /\bLEGACY\s*GROUP\b/i
];

function detectJourneyType(serviceCode, route, remark) {
  const haystack = `${serviceCode} ${route} ${remark}`.toLowerCase();
  if (/shinkansen|rail|train|express\s*rail|\-rl\d+/i.test(haystack)) return 'Rail / Express';
  if (/highway\s*bus|\bbus\b|\-bs\d+/i.test(haystack)) return 'Highway Bus';
  if (/ferry|port|boat|\-fr\d+/i.test(haystack)) return 'Ferry';
  if (/private\s*transfer|pickup|shuttle|\-tr\d+/i.test(haystack)) return 'Private Transfer';
  return 'Unclassified';
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function to24h(hourStr, ampm) {
  let h = parseInt(hourStr, 10);
  if (ampm) {
    const mod = ampm.toLowerCase();
    if (mod === 'pm' && h < 12) h += 12;
    if (mod === 'am' && h === 12) h = 0;
  }
  return `${pad2(h)}:00`;
}

function parseRow(row) {
  const { id, serviceCode, route, remark } = row;
  const noiseMatch = NOISE_PATTERNS.find((re) => re.test(remark) || re.test(route));
  const journeyType = detectJourneyType(serviceCode, route, remark);

  // 1. Explicit time range: e.g. 09:15-10:00 or 14:00 to 16:30
  const rangeMatch = remark.match(/\b(\d{1,2}:\d{2})\s*(?:-|to|–)\s*(\d{1,2}:\d{2})\b/i);
  // 2. Exact HH:MM with optional dep/ETD/pickup cue
  const exactMatch = remark.match(/\b(?:dep(?:arture)?|etd|pickup|at)?\s*(\d{1,2}:\d{2})\b/i);
  // 3. Approximate hour: e.g. "around 8am" or "10pm"
  const approxAmPm = remark.match(/\b(?:around|approx\.?|~)?\s*(\d{1,2})\s*(am|pm)\b/i);
  // 4. Broad daypart window
  const daypartMatch = remark.match(/\b(early\s*morning|morning|midday|afternoon|evening)\b/i);

  let departureWindow = 'Unspecified';
  let matchRule = 'No time token';
  let confidence = 0.25;

  if (rangeMatch) {
    departureWindow = `${rangeMatch[1]}–${rangeMatch[2]}`;
    matchRule = 'Explicit HH:MM range';
    confidence = 0.92;
  } else if (exactMatch) {
    const hasCue = /\b(?:dep|departure|etd|pickup)\b/i.test(remark);
    departureWindow = `${exactMatch[1]} (exact)`;
    matchRule = hasCue ? 'Cue + exact HH:MM' : 'Exact HH:MM token';
    confidence = hasCue ? 0.95 : 0.86;
  } else if (approxAmPm) {
    const norm = to24h(approxAmPm[1], approxAmPm[2]);
    departureWindow = `~${norm} window`;
    matchRule = 'Approximate am/pm';
    confidence = 0.72;
  } else if (daypartMatch) {
    const part = daypartMatch[1].toLowerCase();
    const map = {
      'early morning': '06:00–09:00 (Early AM)',
      morning: '06:00–11:59 (Morning)',
      midday: '11:00–14:00 (Midday)',
      afternoon: '12:00–17:59 (Afternoon)',
      evening: '18:00–22:00 (Evening)'
    };
    departureWindow = map[part] || part;
    matchRule = 'Daypart heuristic';
    confidence = 0.62;
  }

  if (journeyType === 'Unclassified') {
    confidence = Math.max(0.15, confidence - 0.2);
  }
  if (/\btbd\b|\bcheck\b|\bdepending\b/i.test(remark)) {
    confidence = Math.min(confidence, 0.55);
  }

  let tier = 'Needs Review';
  if (noiseMatch) {
    tier = 'Excluded Noise';
  } else if (confidence >= 0.85) {
    tier = 'High';
  } else if (confidence >= 0.60) {
    tier = 'Medium';
  }

  return {
    id,
    serviceCode,
    route,
    remark,
    journeyType,
    departureWindow,
    matchRule,
    confidence: Number(confidence.toFixed(2)),
    tier,
    isNoise: Boolean(noiseMatch)
  };
}

document.addEventListener('DOMContentLoaded', () => {
  const rows = SAMPLE_ROWS.map((r) => ({ ...r }));
  let activeFilter = 'ALL';
  let hideNoise = true;

  const tbody = document.getElementById('parser-tbody');
  const kpiTotal = document.getElementById('kpi-total');
  const kpiFit = document.getElementById('kpi-fit');
  const kpiHigh = document.getElementById('kpi-high');
  const kpiNoise = document.getElementById('kpi-noise');
  const hideNoiseCheckbox = document.getElementById('toggle-hide-noise');
  const filterButtons = document.querySelectorAll('[data-tier-filter]');
  const form = document.getElementById('add-remark-form');
  const outputJson = document.getElementById('export-preview');
  const btnCopyJson = document.getElementById('btn-copy-json');
  const btnDownloadCsv = document.getElementById('btn-download-csv');
  const btnReset = document.getElementById('btn-reset-rows');

  function escapeHtml(str) {
    return String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  }

  function pillClass(tier) {
    if (tier === 'High') return 'ok';
    if (tier === 'Medium') return 'warn';
    return 'danger';
  }

  function render() {
    const parsed = rows.map(parseRow);
    const fitRows = parsed.filter((r) => !r.isNoise);
    const highRows = fitRows.filter((r) => r.tier === 'High');
    const noiseRows = parsed.filter((r) => r.isNoise);

    kpiTotal.textContent = String(parsed.length);
    kpiFit.textContent = String(fitRows.length);
    kpiHigh.textContent = `${highRows.length} (${fitRows.length ? Math.round((highRows.length / fitRows.length) * 100) : 0}%)`;
    kpiNoise.textContent = String(noiseRows.length);

    const visible = parsed.filter((r) => {
      if (hideNoise && r.isNoise && activeFilter !== 'Excluded Noise') return false;
      if (activeFilter === 'ALL') return true;
      return r.tier === activeFilter;
    });

    if (visible.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:1.5rem;">No synthetic rows match the selected filter.</td></tr>';
    } else {
      tbody.innerHTML = visible
        .map(
          (r) => `
          <tr>
            <td><strong>${escapeHtml(r.serviceCode)}</strong><div style="font-size:.78rem;color:var(--muted);">${escapeHtml(r.route)}</div></td>
            <td>${escapeHtml(r.journeyType)}</td>
            <td><strong>${escapeHtml(r.departureWindow)}</strong><div style="font-size:.75rem;color:var(--muted);">${escapeHtml(r.matchRule)}</div></td>
            <td>${r.isNoise ? '—' : `${Math.round(r.confidence * 100)}%`}</td>
            <td><span class="status-pill ${pillClass(r.tier)}">${escapeHtml(r.tier)}</span></td>
            <td style="font-size:.82rem;color:var(--muted);max-width:290px;">${escapeHtml(r.remark)}</td>
          </tr>`
        )
        .join('');
    }

    const catalogExport = fitRows.map(({ serviceCode, route, journeyType, departureWindow, confidence, tier }) => ({
      serviceCode,
      route,
      journeyType,
      departureWindow,
      confidence,
      confidenceTier: tier
    }));
    outputJson.textContent = JSON.stringify(catalogExport, null, 2);
  }

  hideNoiseCheckbox.addEventListener('change', (e) => {
    hideNoise = e.target.checked;
    render();
  });

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.tierFilter;
      filterButtons.forEach((b) => b.classList.toggle('btn-primary', b === btn));
      filterButtons.forEach((b) => b.classList.toggle('btn-ghost', b !== btn));
      render();
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const codeEl = document.getElementById('input-code');
    const routeEl = document.getElementById('input-route');
    const remarkEl = document.getElementById('input-remark');
    if (!remarkEl.value.trim()) return;

    rows.unshift({
      id: `SYN-${111 + rows.length}`,
      serviceCode: (codeEl.value.trim() || 'SYN-NEW-RL01').toUpperCase(),
      route: routeEl.value.trim() || 'Tokyo -> Osaka',
      remark: remarkEl.value.trim()
    });
    remarkEl.value = '';
    render();
  });

  btnCopyJson.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(outputJson.textContent);
      btnCopyJson.textContent = 'Copied JSON ✓';
      setTimeout(() => {
        btnCopyJson.textContent = 'Copy clean catalog JSON';
      }, 1600);
    } catch {
      btnCopyJson.textContent = 'Copy unavailable';
    }
  });

  btnDownloadCsv.addEventListener('click', () => {
    const parsed = rows.map(parseRow).filter((r) => !r.isNoise);
    const header = ['serviceCode', 'route', 'journeyType', 'departureWindow', 'confidence', 'tier'];
    const lines = [
      header.join(','),
      ...parsed.map((r) =>
        [r.serviceCode, r.route, r.journeyType, r.departureWindow, r.confidence, r.tier]
          .map((v) => `"${String(v).replaceAll('"', '""')}"`)
          .join(',')
      )
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'synthetic_transport_catalog.csv';
    a.click();
    URL.revokeObjectURL(url);
  });

  btnReset.addEventListener('click', () => {
    rows.length = 0;
    SAMPLE_ROWS.forEach((r) => rows.push({ ...r }));
    activeFilter = 'ALL';
    hideNoise = true;
    hideNoiseCheckbox.checked = true;
    filterButtons.forEach((b) => {
      const isAll = b.dataset.tierFilter === 'ALL';
      b.classList.toggle('btn-primary', isAll);
      b.classList.toggle('btn-ghost', !isAll);
    });
    render();
  });

  render();
});
