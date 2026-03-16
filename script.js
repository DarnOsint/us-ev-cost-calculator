/**
 * US EV Cost Calculator 2025
 * Federal Tax Credit & Savings Estimator
 * MIT License — DarnOsint
 */

'use strict';

/* ============================================================
   DATA TABLES
   ============================================================ */

// 2025 EV models: msrp, rangeMiles, kwhPer100Miles, federalCredit, category
// category: 'sedan'|'suv'|'truck' (for MSRP cap check)
const EV_MODELS = {
  tesla_model3:    { name: 'Tesla Model 3 (Std Range)',   msrp: 40240, range: 272, kwhPer100: 25, fedCredit: 0,    category: 'sedan', note: 'Tesla no longer qualifies (assembly)' },
  tesla_model3_lr: { name: 'Tesla Model 3 (Long Range)',  msrp: 47240, range: 358, kwhPer100: 24, fedCredit: 0,    category: 'sedan', note: 'Tesla no longer qualifies (assembly)' },
  tesla_modely:    { name: 'Tesla Model Y (RWD)',          msrp: 44990, range: 330, kwhPer100: 26, fedCredit: 7500, category: 'suv',   note: 'Qualifies under IRA SUV cap $80k' },
  tesla_modely_lr: { name: 'Tesla Model Y (Long Range)',   msrp: 49990, range: 400, kwhPer100: 25, fedCredit: 7500, category: 'suv',   note: 'Qualifies under IRA SUV cap $80k' },
  tesla_modelx:    { name: 'Tesla Model X',                msrp: 79990, range: 348, kwhPer100: 30, fedCredit: 7500, category: 'suv',   note: 'Below $80k SUV cap — qualifies' },
  tesla_models:    { name: 'Tesla Model S',                msrp: 74990, range: 405, kwhPer100: 28, fedCredit: 0,    category: 'sedan', note: 'Exceeds $55k sedan cap — ineligible' },
  chevy_bolt:      { name: 'Chevy Bolt EV',                msrp: 26500, range: 259, kwhPer100: 28, fedCredit: 7500, category: 'sedan', note: 'Qualifies — assembled in USA' },
  chevy_equinox:   { name: 'Chevy Equinox EV',             msrp: 34995, range: 319, kwhPer100: 29, fedCredit: 7500, category: 'suv',   note: 'Qualifies — assembled in USA' },
  ford_mache:      { name: 'Ford Mustang Mach-E',          msrp: 42995, range: 312, kwhPer100: 32, fedCredit: 3750, category: 'suv',   note: 'Partial credit — battery sourcing' },
  ford_f150:       { name: 'Ford F-150 Lightning',         msrp: 59995, range: 240, kwhPer100: 44, fedCredit: 7500, category: 'truck', note: 'Qualifies — truck cap $80k' },
  rivian_r1t:      { name: 'Rivian R1T',                   msrp: 69900, range: 328, kwhPer100: 40, fedCredit: 3750, category: 'truck', note: 'Partial credit — battery sourcing' },
  rivian_r1s:      { name: 'Rivian R1S',                   msrp: 75900, range: 321, kwhPer100: 42, fedCredit: 3750, category: 'suv',   note: 'Partial credit — battery sourcing' },
  hyundai_ioniq6:  { name: 'Hyundai Ioniq 6',              msrp: 38615, range: 361, kwhPer100: 25, fedCredit: 7500, category: 'sedan', note: 'Qualifies under lease/purchase rules' },
  kia_ev6:         { name: 'Kia EV6',                      msrp: 42600, range: 310, kwhPer100: 27, fedCredit: 7500, category: 'sedan', note: 'Qualifies under lease/purchase rules' },
  vw_id4:          { name: 'VW ID.4',                      msrp: 38995, range: 275, kwhPer100: 30, fedCredit: 7500, category: 'suv',   note: 'Qualifies — assembled in Chattanooga, TN' },
  bmw_ix:          { name: 'BMW iX',                       msrp: 87100, range: 324, kwhPer100: 34, fedCredit: 0,    category: 'suv',   note: 'Exceeds $80k SUV cap — ineligible' },
};

// MSRP caps per IRA 2025
const MSRP_CAPS = { sedan: 55000, suv: 80000, truck: 80000 };

// Income limits per filing status (AGI)
const INCOME_LIMITS = { single: 150000, head: 225000, joint: 300000 };

// 2025 state electricity rates ($/kWh) — EIA data
const STATE_RATES = {
  AL:0.1329, AK:0.2337, AZ:0.1301, AR:0.1044, CA:0.2785, CO:0.1254, CT:0.2399,
  DE:0.1298, FL:0.1266, GA:0.1258, HI:0.3869, ID:0.1068, IL:0.1373, IN:0.1288,
  IA:0.1136, KS:0.1213, KY:0.1101, LA:0.1041, ME:0.2118, MD:0.1491, MA:0.2458,
  MI:0.1795, MN:0.1379, MS:0.1109, MO:0.1182, MT:0.1217, NE:0.1095, NV:0.1214,
  NH:0.2250, NJ:0.1741, NM:0.1342, NY:0.2163, NC:0.1237, ND:0.1075, OH:0.1371,
  OK:0.1115, OR:0.1308, PA:0.1487, RI:0.2298, SC:0.1378, SD:0.1190, TN:0.1183,
  TX:0.1278, UT:0.1072, VT:0.2019, VA:0.1345, WA:0.1078, WV:0.1221, WI:0.1567, WY:0.1163,
};

// State EV incentives (in addition to federal)
const STATE_INCENTIVES = {
  CA: { amount: 2000, name: 'California Clean Vehicle Rebate' },
  CO: { amount: 5000, name: 'Colorado EV Tax Credit' },
  IL: { amount: 4000, name: 'Illinois Electric Vehicle Rebate' },
  MA: { amount: 3500, name: 'Massachusetts MOR-EV Rebate' },
  MD: { amount: 3000, name: 'Maryland Excise Tax Credit' },
  MN: { amount: 2500, name: 'Minnesota EV Rebate' },
  NJ: { amount: 4000, name: 'New Jersey Charge Up NJ Rebate' },
  NY: { amount: 2000, name: 'New York Drive Clean Rebate' },
  OR: { amount: 2500, name: 'Oregon Clean Vehicle Rebate' },
  TX: { amount: 2500, name: 'Texas EV Rebate Program' },
  UT: { amount: 1500, name: 'Utah EV Non-Refundable Credit' },
  VA: { amount: 2500, name: 'Virginia Clean Vehicle Tax Credit' },
  VT: { amount: 4000, name: 'Vermont MileageSmart Incentive' },
  WA: { amount: 2500, name: 'Washington EV Sales Tax Exemption' },
};

// Used EV credit (IRA 2025) — up to $4,000 or 30% of sale price
const USED_EV_CREDIT_MAX = 4000;
const USED_EV_INCOME_LIMITS = { single: 75000, head: 112500, joint: 150000 };

// Maintenance cost assumptions (annual)
const MAINT_GAS_PER_YEAR  = 1800;  // oil changes, transmission, exhaust, etc.
const MAINT_EV_PER_YEAR   = 800;   // tires, brakes, cabin filter, etc.

// Insurance premium estimate (annual, rough)
const INSURANCE_GAS_PER_YEAR = 1600;
const INSURANCE_EV_PER_YEAR  = 1900; // EVs slightly higher due to repair costs

// "Comparable" gas vehicle price assumption (user's current car value)
const GAS_CAR_PRICE_DEFAULT = 28000;

// National average kWh price fallback
const NATIONAL_AVG_KWH = 0.1622;

/* ============================================================
   UTILITY FUNCTIONS
   ============================================================ */

function fmt(n) {
  return '$' + Math.round(n).toLocaleString('en-US');
}

function fmtDec(n, d = 1) {
  return n.toFixed(d);
}

function pct(val, max) {
  return Math.min(100, Math.round((val / max) * 100));
}

function el(id) {
  return document.getElementById(id);
}

/* ============================================================
   MODEL CHANGE — update spec bar instantly
   ============================================================ */

function onModelChange() {
  const modelKey = el('evModel').value;
  const m = EV_MODELS[modelKey];
  if (!m) return;

  el('specMsrp').textContent  = fmt(m.msrp);
  el('specRange').textContent = m.range + ' mi';
  el('specEff').textContent   = m.kwhPer100 + ' kWh/100mi';

  // MPGe: 33.7 kWh per gallon-equivalent
  const mpge = Math.round(3370 / m.kwhPer100);
  el('specMpge').textContent  = mpge + ' MPGe';

  const pill = el('creditPill');
  if (m.fedCredit > 0) {
    el('specCredit').textContent = fmt(m.fedCredit);
    pill.classList.remove('ineligible');
  } else {
    el('specCredit').textContent = '$0';
    pill.classList.add('ineligible');
  }

  calculate();
}

/* ============================================================
   FEDERAL CREDIT ELIGIBILITY
   ============================================================ */

function calcFederalCredit(model, filingStatus, agi, isUsed) {
  const m = EV_MODELS[model];
  const result = { credit: 0, eligible: false, reasons: [] };

  if (isUsed) {
    // Used EV Credit (IRA 2025)
    const incomeLimit = USED_EV_INCOME_LIMITS[filingStatus];
    if (agi > incomeLimit) {
      result.reasons.push({ type: 'cross', text: `Income $${agi.toLocaleString()} exceeds used EV limit ($${incomeLimit.toLocaleString()})` });
      return result;
    }
    result.credit   = USED_EV_CREDIT_MAX;
    result.eligible = true;
    result.reasons.push({ type: 'check', text: 'Used EV credit: up to $4,000 (30% of sale price)' });
    result.reasons.push({ type: 'check', text: `Income within used EV limit ($${incomeLimit.toLocaleString()})` });
    return result;
  }

  // New EV Credit
  if (m.fedCredit === 0) {
    result.reasons.push({ type: 'cross', text: m.note });
    return result;
  }

  // MSRP cap
  const cap = MSRP_CAPS[m.category];
  if (m.msrp > cap) {
    result.reasons.push({ type: 'cross', text: `MSRP $${m.msrp.toLocaleString()} exceeds ${m.category} cap ($${cap.toLocaleString()})` });
    return result;
  }
  result.reasons.push({ type: 'check', text: `MSRP below ${m.category} cap ($${cap.toLocaleString()})` });

  // Income limit
  const incomeLimit = INCOME_LIMITS[filingStatus];
  if (agi > incomeLimit) {
    result.reasons.push({ type: 'cross', text: `AGI $${agi.toLocaleString()} exceeds income limit ($${incomeLimit.toLocaleString()})` });
    return result;
  }
  result.reasons.push({ type: 'check', text: `AGI within income limit ($${incomeLimit.toLocaleString()})` });

  // All checks passed
  result.credit   = m.fedCredit;
  result.eligible = true;
  result.reasons.push({ type: 'check', text: m.note });

  if (m.fedCredit < 7500) {
    result.reasons.push({ type: 'warn', text: `Partial credit ($${m.fedCredit.toLocaleString()}) — battery material sourcing requirements` });
  }

  return result;
}

/* ============================================================
   MAIN CALCULATE
   ============================================================ */

function calculate() {
  const modelKey     = el('evModel').value;
  const state        = el('userState').value;
  const mpg          = parseFloat(el('currentMpg').value)    || 28;
  const gasPrice     = parseFloat(el('gasPrice').value)      || 3.50;
  const annualMiles  = parseFloat(el('annualMiles').value)   || 12000;
  const filingStatus = el('filingStatus').value;
  const agi          = parseFloat(el('agi').value)           || 0;
  const isUsed       = el('usedEv').checked;

  // Sync slider
  el('annualMilesSlider').value = annualMiles;

  const m       = EV_MODELS[modelKey];
  const kwhRate = STATE_RATES[state] || NATIONAL_AVG_KWH;

  /* --- Credits --- */
  const fedResult    = calcFederalCredit(modelKey, filingStatus, agi, isUsed);
  const fedCredit    = fedResult.credit;
  const stateData    = STATE_INCENTIVES[state];
  const stateCredit  = stateData ? stateData.amount : 0;
  const totalCredits = fedCredit + stateCredit;

  /* --- MPGe --- */
  const mpge = Math.round(3370 / m.kwhPer100);

  /* --- Annual Fuel Costs --- */
  // EV: kWh used per mile * miles * rate
  const kwhPerMile        = m.kwhPer100 / 100;
  const annualKwh         = kwhPerMile * annualMiles;
  const annualElecCost    = annualKwh * kwhRate;

  // Gas: miles / mpg * gas price
  const annualGasCost     = (annualMiles / mpg) * gasPrice;

  const annualFuelSavings = annualGasCost - annualElecCost;

  /* --- Annual Maintenance --- */
  const annualMaintSavings = MAINT_GAS_PER_YEAR - MAINT_EV_PER_YEAR; // ~$1,000

  /* --- Effective EV Price --- */
  const evMsrp        = m.msrp;
  const effectivePrice = evMsrp - totalCredits;

  /* --- 5-Year TCO --- */
  const YEARS = 5;

  // EV
  const tcoEvPurchase  = evMsrp;
  const tcoEvCredits   = totalCredits;
  const tcoEvElec      = annualElecCost  * YEARS;
  const tcoEvMaint     = MAINT_EV_PER_YEAR * YEARS;
  const tcoEvIns       = INSURANCE_EV_PER_YEAR * YEARS;
  const tcoEvTotal     = tcoEvPurchase - tcoEvCredits + tcoEvElec + tcoEvMaint + tcoEvIns;

  // Gas (comparable car at default price)
  const tcoGasPurchase = GAS_CAR_PRICE_DEFAULT;
  const tcoGasFuel     = annualGasCost * YEARS;
  const tcoGasMaint    = MAINT_GAS_PER_YEAR * YEARS;
  const tcoGasIns      = INSURANCE_GAS_PER_YEAR * YEARS;
  const tcoGasTotal    = tcoGasPurchase + tcoGasFuel + tcoGasMaint + tcoGasIns;

  const tcoSavings     = tcoGasTotal - tcoEvTotal;

  /* --- Break-Even --- */
  // When do cumulative EV savings (fuel + maint) offset the EV price premium?
  const pricePremium       = effectivePrice - GAS_CAR_PRICE_DEFAULT;
  const annualSavingsTotal = annualFuelSavings + annualMaintSavings;
  const breakEvenYears     = annualSavingsTotal > 0
    ? pricePremium / annualSavingsTotal
    : Infinity;

  /* ============================================================
     RENDER
     ============================================================ */

  // -- Credit Card --
  el('creditAmount').textContent = fmt(fedCredit);

  const badge = el('creditBadge');
  if (!fedResult.eligible) {
    badge.textContent = 'Ineligible';
    badge.className   = 'credit-badge ineligible';
  } else if (fedCredit < 7500 && !isUsed) {
    badge.textContent = 'Partial Credit';
    badge.className   = 'credit-badge partial';
  } else {
    badge.textContent = isUsed ? 'Used EV Eligible' : 'Eligible';
    badge.className   = 'credit-badge';
  }

  el('creditDetails').innerHTML = fedResult.reasons.map(r => {
    const icon = r.type === 'check' ? '✓' : r.type === 'cross' ? '✗' : '⚠';
    return `<div class="${r.type}">${icon} ${r.text}</div>`;
  }).join('');

  const stateRow = el('stateIncentiveRow');
  if (stateData) {
    stateRow.innerHTML = `<span class="check">✓ ${stateData.name}: <strong class="green">${fmt(stateData.amount)}</strong></span>`;
  } else {
    stateRow.innerHTML = `<span>No additional state incentive found for ${state}. <a href="https://www.energy.gov/eere/electricvehicles/electric-vehicles-tax-credits-and-other-incentives" target="_blank" rel="noopener" style="color:var(--accent)">Check DOE database</a></span>`;
  }

  // -- Mini Cards --
  el('effectivePrice').textContent    = fmt(effectivePrice);
  el('annualFuelSavings').textContent = annualFuelSavings >= 0
    ? '+' + fmt(annualFuelSavings)
    : '-' + fmt(Math.abs(annualFuelSavings));
  el('annualFuelSavings').className   = 'mini-value' + (annualFuelSavings >= 0 ? ' green' : ' red');
  el('annualMaintSavings').textContent = '+' + fmt(annualMaintSavings) + '/yr';
  el('mpgeVal').textContent           = mpge + ' MPGe';

  // -- TCO Table --
  el('tcoEvPurchase').textContent  = fmt(tcoEvPurchase);
  el('tcoEvCredits').textContent   = '-' + fmt(tcoEvCredits);
  el('tcoEvElec').textContent      = fmt(tcoEvElec);
  el('tcoEvMaint').textContent     = fmt(tcoEvMaint);
  el('tcoEvIns').textContent       = fmt(tcoEvIns);
  el('tcoEvTotal').textContent     = fmt(tcoEvTotal);
  el('tcoEvTotal').style.color     = 'var(--ev-color)';

  el('tcoGasPurchase').textContent = fmt(tcoGasPurchase);
  el('tcoGasFuel').textContent     = fmt(tcoGasFuel);
  el('tcoGasMaint').textContent    = fmt(tcoGasMaint);
  el('tcoGasIns').textContent      = fmt(tcoGasIns);
  el('tcoGasTotal').textContent    = fmt(tcoGasTotal);
  el('tcoGasTotal').style.color    = 'var(--gas-color)';

  const verdict = el('tcoVerdict');
  if (tcoSavings > 0) {
    verdict.innerHTML   = `⚡ The EV saves you <strong>${fmt(tcoSavings)}</strong> over 5 years compared to a $${GAS_CAR_PRICE_DEFAULT.toLocaleString()} gas vehicle.`;
    verdict.className   = 'tco-verdict ev-wins';
  } else {
    verdict.innerHTML   = `⛽ The gas vehicle costs <strong>${fmt(Math.abs(tcoSavings))}</strong> less over 5 years at your driving/pricing inputs. Consider higher mileage or lower gas prices in your area.`;
    verdict.className   = 'tco-verdict gas-wins';
  }

  // -- Break-Even --
  renderBreakEven(breakEvenYears, pricePremium, annualSavingsTotal, annualFuelSavings, annualMaintSavings);

  // -- Bar Chart --
  renderBarChart(annualElecCost, annualGasCost, MAINT_EV_PER_YEAR, MAINT_GAS_PER_YEAR, INSURANCE_EV_PER_YEAR, INSURANCE_GAS_PER_YEAR);
}

/* ============================================================
   BREAK-EVEN RENDERER
   ============================================================ */

function renderBreakEven(breakEvenYears, pricePremium, annualSavings, fuelSav, maintSav) {
  const tlEl   = el('breakevenTimeline');
  const detEl  = el('breakevenDetail');
  const maxYrs = 15;
  const bars   = 10;

  // Draw cumulative savings bars
  let html = '';
  let maxCumulative = annualSavings * bars;
  if (maxCumulative <= 0) maxCumulative = 1;

  for (let y = 1; y <= bars; y++) {
    const cumSavings   = annualSavings * y;
    const heightPct    = Math.max(4, pct(Math.max(0, cumSavings), Math.max(1, pricePremium * 1.5)));
    const isPastBreak  = breakEvenYears !== Infinity && y >= Math.ceil(breakEvenYears);
    const color        = isPastBreak ? 'var(--green)' : 'var(--border-light)';
    html += `<div class="be-year-bar" style="background:${color};height:${heightPct}%">
               <span class="be-year-label">Yr ${y}</span>
             </div>`;
  }
  tlEl.innerHTML = html;

  // Detail text
  if (breakEvenYears === Infinity || annualSavings <= 0) {
    detEl.innerHTML = `<strong>Break-even not reached</strong> within ${maxYrs} years at current inputs. Try increasing annual miles or gasoline price.`;
  } else if (breakEvenYears <= 0) {
    detEl.innerHTML = `<strong>Immediate savings!</strong> The EV is cheaper upfront after credits — you save from day one.`;
  } else {
    const yrs  = Math.floor(breakEvenYears);
    const mos  = Math.round((breakEvenYears - yrs) * 12);
    detEl.innerHTML = `
      <strong>Break-even: ~${yrs} yr${yrs !== 1 ? 's' : ''}${mos > 0 ? ' ' + mos + ' mo' : ''}</strong><br>
      Price premium (after credits) vs. $${GAS_CAR_PRICE_DEFAULT.toLocaleString()} gas car: <strong>${fmt(pricePremium)}</strong><br>
      Annual fuel savings: <strong class="green">${fmt(fuelSav)}</strong><br>
      Annual maintenance savings: <strong class="green">${fmt(maintSav)}</strong><br>
      Combined annual savings: <strong class="green">${fmt(annualSavings)}</strong>
    `;
  }
}

/* ============================================================
   BAR CHART RENDERER
   ============================================================ */

function renderBarChart(evElec, gasElec, evMaint, gasMaint, evIns, gasIns) {
  const maxVal = Math.max(evElec + evMaint + evIns, gasElec + gasMaint + gasIns, 1);

  const rows = [
    { label: 'Annual Fuel Cost',        evVal: evElec,  gasVal: gasElec  },
    { label: 'Annual Maintenance',      evVal: evMaint, gasVal: gasMaint },
    { label: 'Annual Insurance (Est.)', evVal: evIns,   gasVal: gasIns   },
  ];

  let html = '';
  for (const row of rows) {
    const evPct  = pct(row.evVal,  maxVal);
    const gasPct = pct(row.gasVal, maxVal);
    html += `
      <div class="chart-row">
        <div class="chart-label">
          <span>${row.label}</span>
          <span style="color:var(--text-muted)">${fmt(row.evVal)} EV / ${fmt(row.gasVal)} Gas</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:4px">
          <div style="display:flex;align-items:center;gap:8px">
            <span style="font-size:0.72rem;color:var(--ev-color);width:26px;flex-shrink:0">EV</span>
            <div class="chart-bar-wrap" style="flex:1">
              <div class="chart-bar ev-bar" style="width:${evPct}%"></div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <span style="font-size:0.72rem;color:var(--gas-color);width:26px;flex-shrink:0">Gas</span>
            <div class="chart-bar-wrap" style="flex:1">
              <div class="chart-bar gas-bar" style="width:${gasPct}%"></div>
            </div>
          </div>
        </div>
      </div>
    `;
  }
  el('barChart').innerHTML = html;
}

/* ============================================================
   INIT
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  onModelChange(); // renders spec bar and triggers calculate()
});
