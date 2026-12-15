// Clean-room synthetic seasonal rate & inventory catalog (zero real partner/ERP identifiers)
const INITIAL_CATALOG = [
  { id: 'SL-01', hotel: 'Synthetic Ryokan Alpha', season: 'Peak Sakura', dateRange: '2026-03-25..2026-04-12', room: 'Deluxe Tatami HB', baseRate: 42000, discountPct: 0, stopSell: false, rev: 1 },
  { id: 'SL-02', hotel: 'Synthetic Ryokan Alpha', season: 'Golden Week', dateRange: '2026-04-29..2026-05-05', room: 'Deluxe Tatami HB', baseRate: 48000, discountPct: 0, stopSell: false, rev: 1 },
  { id: 'SL-03', hotel: 'Synthetic City Hotel Beta', season: 'Peak Sakura', dateRange: '2026-03-25..2026-04-12', room: 'Standard Twin RO', baseRate: 21000, discountPct: 0, stopSell: false, rev: 1 },
  { id: 'SL-04', hotel: 'Synthetic City Hotel Beta', season: 'Shoulder', dateRange: '2026-05-10..2026-06-30', room: 'Standard Twin RO', baseRate: 16500, discountPct: 5, stopSell: false, rev: 1 },
  { id: 'SL-05', hotel: 'Synthetic Resort Gamma', season: 'Shoulder', dateRange: '2026-05-10..2026-06-30', room: 'Ocean View Twin BB', baseRate: 29500, discountPct: 0, stopSell: false, rev: 1 },
  { id: 'SL-06', hotel: 'Synthetic Resort Gamma', season: 'Autumn Foliage', dateRange: '2026-11-01..2026-11-25', room: 'Ocean View Twin BB', baseRate: 36000, discountPct: 0, stopSell: false, rev: 1 },
  { id: 'SL-07', hotel: 'Synthetic Lodge Delta', season: 'Autumn Foliage', dateRange: '2026-11-01..2026-11-25', room: 'Cedar Suite HB', baseRate: 51000, discountPct: 0, stopSell: false, rev: 1 },
  { id: 'SL-08', hotel: 'Synthetic Lodge Delta', season: 'Golden Week', dateRange: '2026-04-29..2026-05-05', room: 'Cedar Suite HB', baseRate: 54000, discountPct: 0, stopSell: false, rev: 1 }
];

document.addEventListener('DOMContentLoaded', () => {
  let catalog = INITIAL_CATALOG.map((item) => ({ ...item }));
  let selectedIds = new Set(['SL-01', 'SL-03']);
  let pendingPlan = null; // Holds diff until executed or invalidated
  let historyLog = [];
  let lastVerifyStatus = {}; // id -> 'verified' | 'mismatch'

  const tbody = document.getElementById('bulk-tbody');
  const seasonSelect = document.getElementById('scope-season');
  const actionSelect = document.getElementById('action-type');
  const valueInput = document.getElementById('action-value');
  const valueGroup = document.getElementById('action-value-group');
  const valueLabel = document.getElementById('action-value-label');
  const simulateFaultCheckbox = document.getElementById('toggle-fault-sim');

  const btnPreview = document.getElementById('btn-preview-diff');
  const btnExecute = document.getElementById('btn-execute-batch');
  const btnResetAll = document.getElementById('btn-reset-catalog');

  const diffSummary = document.getElementById('diff-summary');
  const diffTableWrap = document.getElementById('diff-table-wrap');
  const diffTbody = document.getElementById('diff-tbody');
  const verifyBanner = document.getElementById('verify-banner');
  const historyList = document.getElementById('history-list');

  function formatYen(v) {
    return `¥${Number(v).toLocaleString('en-US')}`;
  }

  function effectiveRate(row) {
    return Math.round(row.baseRate * (1 - row.discountPct / 100));
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  }

  function invalidatePreview() {
    pendingPlan = null;
    btnExecute.disabled = true;
    diffTableWrap.style.display = 'none';
    diffSummary.textContent = 'Select target service lines and click "Preview Diff" before execution is unlocked.';
  }

  function renderCatalog() {
    tbody.innerHTML = catalog
      .map((row) => {
        const checked = selectedIds.has(row.id) ? 'checked' : '';
        const verifyState = lastVerifyStatus[row.id];
        let verifyHtml = '<span style="color:var(--muted);font-size:.78rem;">Idle</span>';
        if (verifyState === 'verified') {
          verifyHtml = '<span class="status-pill ok">Verified</span>';
        } else if (verifyState === 'mismatch') {
          verifyHtml = '<span class="status-pill danger">Verify mismatch</span>';
        }

        const stopPill = row.stopSell
          ? '<span class="status-pill danger">Stop Sell</span>'
          : '<span class="status-pill ok">Open</span>';

        return `
          <tr>
            <td><input type="checkbox" data-row-select="${row.id}" ${checked} aria-label="Select ${escapeHtml(row.id)}"></td>
            <td><strong>${escapeHtml(row.id)}</strong><div style="font-size:.75rem;color:var(--muted);">rev ${row.rev}</div></td>
            <td><strong>${escapeHtml(row.hotel)}</strong><div style="font-size:.78rem;color:var(--muted);">${escapeHtml(row.room)}</div></td>
            <td>${escapeHtml(row.season)}<div style="font-size:.75rem;color:var(--muted);">${escapeHtml(row.dateRange)}</div></td>
            <td>${formatYen(row.baseRate)}</td>
            <td>${row.discountPct}%</td>
            <td><strong>${formatYen(effectiveRate(row))}</strong></td>
            <td>${stopPill}</td>
            <td>${verifyHtml}</td>
          </tr>`;
      })
      .join('');

    tbody.querySelectorAll('[data-row-select]').forEach((cb) => {
      cb.addEventListener('change', (e) => {
        const id = e.target.dataset.rowSelect;
        if (e.target.checked) selectedIds.add(id);
        else selectedIds.delete(id);
        invalidatePreview();
      });
    });
  }

  function renderHistory() {
    if (historyLog.length === 0) {
      historyList.innerHTML = '<p style="color:var(--muted);font-size:.9rem;">No batches executed yet. Run Preview → Execute to generate an audited batch snapshot.</p>';
      return;
    }

    historyList.innerHTML = historyLog
      .map((entry, idx) => {
        const undoDisabled = entry.undone ? 'disabled' : '';
        const undoLabel = entry.undone ? 'Rolled back' : 'Guarded Undo';
        const statusPill = entry.hasMismatch
          ? '<span class="status-pill warn">Partial verification mismatch</span>'
          : '<span class="status-pill ok">Post-update verified</span>';

        return `
          <div style="background:var(--panel-raised);border:1px solid var(--outline);border-radius:var(--radius-md);padding:1rem;display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap;">
            <div>
              <div style="display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;margin-bottom:.25rem;">
                <strong>Batch #${escapeHtml(entry.batchId)}</strong>
                <span style="font-size:.78rem;color:var(--muted);">${escapeHtml(entry.timestamp)}</span>
                ${statusPill}
              </div>
              <div style="font-size:.88rem;color:var(--muted);">${escapeHtml(entry.summary)} (${entry.items.length} line(s))</div>
            </div>
            <button type="button" class="btn btn-secondary" data-undo-idx="${idx}" ${undoDisabled}>${undoLabel}</button>
          </div>`;
      })
      .join('');

    historyList.querySelectorAll('[data-undo-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.undoIdx);
        performGuardedUndo(idx);
      });
    });
  }

  function performGuardedUndo(idx) {
    const entry = historyLog[idx];
    if (!entry || entry.undone) return;

    // Guard check: verify no newer batch mutated any of these lines beyond expected revision
    const conflicts = [];
    entry.items.forEach((snap) => {
      const current = catalog.find((r) => r.id === snap.after.id);
      if (!current || current.rev !== snap.after.rev) {
        conflicts.push(snap.after.id);
      }
    });

    if (conflicts.length > 0) {
      verifyBanner.innerHTML = `<span class="status-pill danger">Undo blocked</span> Record(s) <strong>${escapeHtml(conflicts.join(', '))}</strong> were modified by a newer batch. Roll back newer batches first to prevent silent overwrites.`;
      verifyBanner.style.display = 'block';
      return;
    }

    entry.items.forEach((snap) => {
      const target = catalog.find((r) => r.id === snap.before.id);
      if (target) {
        target.baseRate = snap.before.baseRate;
        target.discountPct = snap.before.discountPct;
        target.stopSell = snap.before.stopSell;
        target.rev = snap.before.rev + 2; // monotonic revision after rollback
        lastVerifyStatus[target.id] = 'verified';
      }
    });

    entry.undone = true;
    verifyBanner.innerHTML = `<span class="status-pill ok">Rollback verified</span> Restored ${entry.items.length} service line(s) from Batch #${escapeHtml(entry.batchId)} to their exact pre-change snapshot.`;
    verifyBanner.style.display = 'block';
    invalidatePreview();
    renderCatalog();
    renderHistory();
  }

  seasonSelect.addEventListener('change', () => {
    const val = seasonSelect.value;
    if (val !== 'CUSTOM') {
      selectedIds = new Set(
        catalog.filter((r) => val === 'ALL' || r.season === val).map((r) => r.id)
      );
      renderCatalog();
    }
    invalidatePreview();
  });

  actionSelect.addEventListener('change', () => {
    const act = actionSelect.value;
    if (act === 'STOP_SELL_ON' || act === 'STOP_SELL_OFF') {
      valueGroup.style.display = 'none';
    } else if (act === 'FLAT_DISCOUNT') {
      valueGroup.style.display = 'block';
      valueLabel.textContent = 'Flat discount (%)';
      valueInput.value = '15';
    } else {
      valueGroup.style.display = 'block';
      valueLabel.textContent = 'Base rate delta (%)';
      valueInput.value = '10';
    }
    invalidatePreview();
  });

  valueInput.addEventListener('input', invalidatePreview);

  btnPreview.addEventListener('click', () => {
    const targets = catalog.filter((r) => selectedIds.has(r.id));
    if (targets.length === 0) {
      diffSummary.textContent = 'Select at least one service line to preview changes.';
      return;
    }

    const act = actionSelect.value;
    const numVal = Number(valueInput.value || 0);

    const changes = targets.map((row) => {
      const after = { ...row, rev: row.rev + 1 };
      if (act === 'FLAT_DISCOUNT') {
        after.discountPct = Math.min(60, Math.max(0, Math.round(numVal)));
      } else if (act === 'RATE_PCT') {
        after.baseRate = Math.max(5000, Math.round(row.baseRate * (1 + numVal / 100)));
      } else if (act === 'STOP_SELL_ON') {
        after.stopSell = true;
      } else if (act === 'STOP_SELL_OFF') {
        after.stopSell = false;
      }
      return { before: { ...row }, after };
    });

    pendingPlan = {
      action: act,
      changes,
      summary:
        act === 'FLAT_DISCOUNT'
          ? `Set ${Math.min(60, Math.max(0, Math.round(numVal)))}% flat discount`
          : act === 'RATE_PCT'
          ? `Adjust base rate by ${numVal >= 0 ? '+' : ''}${numVal}%`
          : act === 'STOP_SELL_ON'
          ? 'Enable bulk Stop Sell'
          : 'Re-open inventory (clear Stop Sell)'
    };

    diffTbody.innerHTML = changes
      .map(({ before, after }) => {
        const beforeSummary = `${formatYen(effectiveRate(before))} (${before.discountPct}% off, ${before.stopSell ? 'Stop Sell' : 'Open'})`;
        const afterSummary = `${formatYen(effectiveRate(after))} (${after.discountPct}% off, ${after.stopSell ? 'Stop Sell' : 'Open'})`;
        return `
          <tr>
            <td><strong>${escapeHtml(before.id)}</strong> · ${escapeHtml(before.hotel)}<div style="font-size:.76rem;color:var(--muted);">${escapeHtml(before.season)} (${escapeHtml(before.dateRange)})</div></td>
            <td style="color:var(--muted);">${escapeHtml(beforeSummary)}</td>
            <td><strong>${escapeHtml(afterSummary)}</strong></td>
          </tr>`;
      })
      .join('');

    const riskNote =
      act === 'STOP_SELL_ON' && changes.length >= 3
        ? ' ⚠️ High-impact inventory freeze across 3+ lines — confirm supplier notice before executing.'
        : '';

    diffSummary.textContent = `Preview ready: ${pendingPlan.summary} across ${changes.length} line(s).${riskNote}`;
    diffTableWrap.style.display = 'block';
    btnExecute.disabled = false;
  });

  btnExecute.addEventListener('click', () => {
    if (!pendingPlan) return;
    const simulateFault = simulateFaultCheckbox.checked;
    const batchId = String(1001 + historyLog.length);
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    let hasMismatch = false;

    const committedItems = pendingPlan.changes.map(({ before, after }, idx) => {
      const target = catalog.find((r) => r.id === before.id);
      const actualAfter = { ...after };

      // Optional simulated partial failure on the first row to demonstrate post-update verification!
      if (simulateFault && idx === 0) {
        // Leave stale value in catalog so post-update read-back detects the mismatch
        hasMismatch = true;
        lastVerifyStatus[before.id] = 'mismatch';
        return {
          before,
          after: { ...before } // stayed at old state
        };
      }

      if (target) {
        target.baseRate = actualAfter.baseRate;
        target.discountPct = actualAfter.discountPct;
        target.stopSell = actualAfter.stopSell;
        target.rev = actualAfter.rev;
      }

      // Post-update read-back verification check
      const verified =
        target &&
        target.baseRate === actualAfter.baseRate &&
        target.discountPct === actualAfter.discountPct &&
        target.stopSell === actualAfter.stopSell;

      lastVerifyStatus[before.id] = verified ? 'verified' : 'mismatch';
      if (!verified) hasMismatch = true;

      return { before, after: actualAfter };
    });

    historyLog.unshift({
      batchId,
      timestamp,
      summary: pendingPlan.summary,
      items: committedItems,
      hasMismatch,
      undone: false
    });

    verifyBanner.style.display = 'block';
    if (hasMismatch) {
      verifyBanner.innerHTML = `<span class="status-pill danger">Verification Alert</span> Batch #${batchId} detected a stale read-back mismatch on <strong>${escapeHtml(committedItems[0].before.id)}</strong> (simulated fault). Safe automation halts &amp; surfaces exact row deltas instead of silently reporting success.`;
    } else {
      verifyBanner.innerHTML = `<span class="status-pill ok">Post-Update Verified</span> Batch #${batchId} applied and read back 100% cleanly across ${committedItems.length} service line(s).`;
    }

    invalidatePreview();
    renderCatalog();
    renderHistory();
  });

  btnResetAll.addEventListener('click', () => {
    catalog = INITIAL_CATALOG.map((item) => ({ ...item }));
    selectedIds = new Set(['SL-01', 'SL-03']);
    seasonSelect.value = 'CUSTOM';
    historyLog = [];
    lastVerifyStatus = {};
    verifyBanner.style.display = 'none';
    invalidatePreview();
    renderCatalog();
    renderHistory();
  });

  renderCatalog();
  renderHistory();
});
