import { useState } from 'react'
import Plot from './Plot'
import data from './data/data.json'

interface Kpis {
  fiscalYear: string
  totalJournalEntries: number
  totalLines: number
  totalAccounts: number
  trialBalanceBalanced: boolean
  totalDebits: number
  totalCredits: number
  benfordFullPopulationMad: number
  benfordFullPopulationConformity: string
  benfordManualAdjustingMad: number
  benfordManualAdjustingConformity: string
  duplicatePrecision: number
  duplicateRecall: number
  roundDollarScopedPrecision: number
  roundDollarScopedRecall: number
  timingScopedPrecision: number
  timingScopedRecall: number
  revenue: number
  netIncome: number
  netMarginPct: number
  totalAssets: number
  balanceSheetBalances: boolean
  closeChecklistCompletionPct: number
}

interface CoaRow {
  account_code: string
  account_name: string
  account_type: string
  normal_balance: string
  statement: string
  is_current: boolean
  department: string | null
}

interface TrialBalanceAccountRow {
  account_code: string
  account_name: string
  account_type: string
  normal_balance: string
  debit: number
  credit: number
  ending_balance: number
}

interface TrialBalance {
  totalDebits: number
  totalCredits: number
  difference: number
  balanced: boolean
  entryCount: number
  lineCount: number
  byAccount: TrialBalanceAccountRow[]
}

interface BenfordPopulation {
  label: string
  n: number
  observedProportions: Record<string, number>
  expectedProportions: Record<string, number>
  chiSquare: number
  degreesOfFreedom: number
  pValue: number
  mad: number
  conformity: string
}

interface Benford {
  fullPopulation: BenfordPopulation
  subledgerOnlyPopulation: BenfordPopulation
  manualAdjustingSubset: BenfordPopulation
}

interface ConfusionMatrix {
  truePositives: number
  falsePositives: number
  falseNegatives: number
  trueNegatives: number
}

interface ScopedScore {
  confusionMatrix: ConfusionMatrix
  precision: number
  recall: number
  f1: number
  note: string
}

interface DuplicateFlaggedRow {
  entry_id: string
  line_id: string
  date: string
  account_code: string
  account_name: string
  amount: number
  preparer: string
  description: string
  is_injected_duplicate: boolean
}

interface DuplicateDetection {
  totalGroups: number
  injectedDuplicateGroups: number
  flaggedGroups: number
  confusionMatrix: ConfusionMatrix
  precision: number
  recall: number
  f1: number
  flaggedRowCount: number
  flaggedSample: DuplicateFlaggedRow[]
}

interface RoundDollarFlaggedRow {
  entry_id: string
  line_id: string
  date: string
  account_code: string
  account_name: string
  amount: number
  preparer: string
  entry_source: string
  description: string
  is_injected: boolean
}

interface RoundDollarDetection {
  manualAdjustingRoundDollarRate: number
  restOfPopulationRoundDollarRate: number
  lift: number
  manualAdjustingCount: number
  manualAdjustingRoundCount: number
  restOfPopulationCount: number
  restOfPopulationRoundCount: number
  wholePopulationNaive: ScopedScore
  scopedToManualAdjusting: ScopedScore
  flaggedSample: RoundDollarFlaggedRow[]
}

interface TimingFlaggedRow {
  entry_id: string
  line_id: string
  date: string
  entry_timestamp: string
  account_code: string
  account_name: string
  preparer: string
  description: string
  is_weekend: boolean
  is_outside_hours: boolean
  is_injected: boolean
}

interface TimingDetection {
  businessHoursWindow: string
  wholePopulationNaive: ScopedScore
  scopedToManualAdjusting: ScopedScore
  totalFlagged: number
  injectedFlaggedCount: number
  naturalFlaggedCount: number
  flaggedSample: TimingFlaggedRow[]
}

interface AccrualRow {
  month: string
  beginningBalance: number
  additions: number
  releases: number
  endingBalance: number
  glEndingBalance: number
  reconciles: boolean
}

interface AccrualSchedule {
  accountCode: string
  rows: AccrualRow[]
  allMonthsReconcile: boolean
}

interface AccrualSchedules {
  schedules: Record<string, AccrualSchedule>
  allSchedulesFullyReconciled: boolean
}

interface IncomeStatement {
  productRevenue: number
  serviceRevenue: number
  totalRevenue: number
  costOfGoodsSold: number
  grossProfit: number
  grossMarginPct: number
  opexLines: Record<string, number>
  totalOpex: number
  operatingIncome: number
  operatingMarginPct: number
  interestExpense: number
  incomeTaxExpense: number
  netIncome: number
  netMarginPct: number
  commonSize: Record<string, number>
}

interface BalanceSheet {
  assets: Record<string, number>
  liabilities: Record<string, number>
  equity: Record<string, number>
  totalLiabilitiesAndEquity: number
  balances: boolean
  commonSize: Record<string, number>
}

interface Ratios {
  currentRatio: number
  quickRatio: number
  grossMarginPct: number
  netMarginPct: number
  assetTurnover: number
  debtToEquity: number
}

interface CloseChecklistItem {
  task: string
  complete: boolean
}

interface CloseMetrics {
  totalEntries: number
  reversalEntries: number
  pctReversalEntries: number
  manualAdjustingEntries: number
  pctManualAdjustingEntries: number
  reversalOrManualEntries: number
  pctReversalOrManualEntries: number
  accountsWithAtLeastOneManualEntry: number
  totalAccounts: number
  pctAccountsTouchedByManualEntry: number
  closeChecklist: CloseChecklistItem[]
  closeChecklistCompletionPct: number
}

const kpis = data.kpis as Kpis
const chartOfAccounts = data.chartOfAccounts as CoaRow[]
const trialBalance = data.trialBalance as TrialBalance
const benford = data.benford as Benford
const duplicateDetection = data.duplicateDetection as DuplicateDetection
const roundDollarDetection = data.roundDollarDetection as RoundDollarDetection
const timingDetection = data.timingDetection as TimingDetection
const accrualSchedules = data.accrualSchedules as AccrualSchedules
const incomeStatement = data.incomeStatement as IncomeStatement
const balanceSheet = data.balanceSheet as BalanceSheet
const ratios = data.ratios as Ratios
const closeMetrics = data.closeMetrics as CloseMetrics

const GOLD = '#C6A15B'
const BRONZE = '#8B7355'
const MUTED = 'rgba(255,255,255,0.35)'
const RED = '#e08585'
const GREEN = '#8fd19e'

const LAYOUT_BASE = {
  paper_bgcolor: '#0A0A0A',
  plot_bgcolor: '#131313',
  font: { color: '#F2EFE9', family: 'Inter, sans-serif' },
  xaxis: { gridcolor: 'rgba(255,255,255,0.08)', zerolinecolor: 'rgba(255,255,255,0.14)' },
  yaxis: { gridcolor: 'rgba(255,255,255,0.08)', zerolinecolor: 'rgba(255,255,255,0.14)' },
  margin: { t: 50, b: 60, l: 70, r: 30 },
}

const fmtUsd = (v: number, d = 0) => `$${v.toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d })}`
const fmtUsdCompact = (v: number) => {
  const sign = v < 0 ? '-' : ''
  const abs = Math.abs(v)
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`
  return `${sign}$${abs.toFixed(0)}`
}
const fmtPct = (v: number, d = 1) => `${v.toFixed(d)}%`

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="border border-border bg-surface p-4 transition-colors hover:border-accent">
      <p className="text-xs uppercase tracking-wider text-text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-accent">{value}</p>
      {sub && <p className="mt-1 text-[11px] text-text-muted">{sub}</p>}
    </div>
  )
}

function ConfusionGrid({ cm }: { cm: ConfusionMatrix }) {
  return (
    <div className="grid max-w-md grid-cols-2 gap-3">
      <div className="border border-border bg-surface p-4 text-center">
        <p className="text-xs uppercase text-text-muted">True Positives</p>
        <p className="mt-1 text-2xl font-semibold text-accent">{cm.truePositives}</p>
      </div>
      <div className="border border-border bg-surface p-4 text-center">
        <p className="text-xs uppercase text-text-muted">False Positives</p>
        <p className="mt-1 text-2xl font-semibold text-text">{cm.falsePositives}</p>
      </div>
      <div className="border border-border bg-surface p-4 text-center">
        <p className="text-xs uppercase text-text-muted">False Negatives</p>
        <p className="mt-1 text-2xl font-semibold text-text">{cm.falseNegatives}</p>
      </div>
      <div className="border border-border bg-surface p-4 text-center">
        <p className="text-xs uppercase text-text-muted">True Negatives</p>
        <p className="mt-1 text-2xl font-semibold text-text">{cm.trueNegatives}</p>
      </div>
    </div>
  )
}

function OverviewTab() {
  return (
    <div>
      <p className="mb-4 text-sm text-text-muted">
        A synthetic general ledger for {kpis.fiscalYear}: {kpis.totalJournalEntries.toLocaleString()} journal entry
        headers, {kpis.totalLines.toLocaleString()} lines, across {kpis.totalAccounts} accounts. Three kinds of
        anomalies (duplicates, round-dollar bias, unusual timing) were injected programmatically with ground truth
        recorded at injection time, then detected using real, standard audit/forensic-accounting techniques and
        scored with actual precision/recall — not asserted.
      </p>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Kpi label="Journal entries" value={kpis.totalJournalEntries.toLocaleString()} sub={`${kpis.totalLines.toLocaleString()} lines`} />
        <Kpi label="Trial balance" value={kpis.trialBalanceBalanced ? 'Balanced' : 'NOT balanced'} sub={fmtUsd(kpis.totalDebits)} />
        <Kpi label="Revenue (FY2025)" value={fmtUsdCompact(kpis.revenue)} sub={`Net income ${fmtUsdCompact(kpis.netIncome)} (${fmtPct(kpis.netMarginPct)})`} />
        <Kpi label="Close checklist" value={fmtPct(kpis.closeChecklistCompletionPct, 0)} sub="complete" />
      </div>
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Kpi label="Benford MAD (full pop.)" value={kpis.benfordFullPopulationMad.toFixed(5)} sub={kpis.benfordFullPopulationConformity} />
        <Kpi label="Benford MAD (Manual-Adj.)" value={kpis.benfordManualAdjustingMad.toFixed(5)} sub={kpis.benfordManualAdjustingConformity} />
        <Kpi label="Duplicate detection" value={`${fmtPct(kpis.duplicatePrecision * 100, 0)} / ${fmtPct(kpis.duplicateRecall * 100, 0)}`} sub="precision / recall" />
        <Kpi label="Round-dollar / timing (scoped)" value={`${fmtPct(kpis.roundDollarScopedPrecision * 100, 0)} / ${fmtPct(kpis.timingScopedPrecision * 100, 0)}`} sub="precision, scoped to Manual-Adjusting" />
      </div>
      <p className="mt-6 mb-2 text-sm font-medium text-text">Chart of accounts ({chartOfAccounts.length} accounts)</p>
      <div className="overflow-x-auto border border-border">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border text-text-muted">
              <th className="whitespace-nowrap px-3 py-2 font-normal">Code</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Account</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Type</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Normal balance</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Statement</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Department</th>
            </tr>
          </thead>
          <tbody>
            {chartOfAccounts.map((r) => (
              <tr key={r.account_code} className="border-b border-border/50">
                <td className="whitespace-nowrap px-3 py-2">{r.account_code}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.account_name}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.account_type}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.normal_balance}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.statement}</td>
                <td className="whitespace-nowrap px-3 py-2 text-text-muted">{r.department ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function BenfordTab() {
  const digits = Array.from({ length: 9 }, (_, i) => String(i + 1))
  return (
    <div>
      <p className="mb-4 text-sm text-text-muted">
        Leading first-digit distribution of every nonzero journal-entry line amount vs. the theoretical Benford
        distribution P(d) = log₁₀(1 + 1/d) — a genuine, widely-used forensic-accounting technique. Chi-square (df=8)
        and Nigrini's MAD are computed on three populations to honestly show whether/how the injected anomalies shift
        the statistic.
      </p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Kpi label="Full population" value={benford.fullPopulation.mad.toFixed(5)} sub={`${benford.fullPopulation.conformity} · n=${benford.fullPopulation.n.toLocaleString()} · χ²=${benford.fullPopulation.chiSquare.toFixed(2)}`} />
        <Kpi label="Subledger-only (natural)" value={benford.subledgerOnlyPopulation.mad.toFixed(5)} sub={`${benford.subledgerOnlyPopulation.conformity} · n=${benford.subledgerOnlyPopulation.n.toLocaleString()}`} />
        <Kpi label="Manual-Adjusting (anomalies)" value={benford.manualAdjustingSubset.mad.toFixed(5)} sub={`${benford.manualAdjustingSubset.conformity} · n=${benford.manualAdjustingSubset.n}`} />
      </div>
      <div className="mt-6">
        <Plot
          data={[
            { x: digits, y: digits.map((d) => benford.fullPopulation.observedProportions[d] * 100), type: 'bar', name: 'Full population', marker: { color: BRONZE } },
            { x: digits, y: digits.map((d) => benford.manualAdjustingSubset.observedProportions[d] * 100), type: 'bar', name: 'Manual-Adjusting subset', marker: { color: RED } },
            { x: digits, y: digits.map((d) => benford.fullPopulation.expectedProportions[d] * 100), type: 'scatter', mode: 'lines+markers', name: 'Theoretical Benford', line: { color: GOLD, width: 2 } },
          ]}
          layout={{
            ...LAYOUT_BASE,
            title: { text: 'Leading-digit distribution vs. theoretical Benford' },
            xaxis: { ...LAYOUT_BASE.xaxis, title: { text: 'Leading digit' } },
            yaxis: { ...LAYOUT_BASE.yaxis, title: { text: '% of entries' } },
            barmode: 'group',
            legend: { orientation: 'h', y: -0.2 },
            height: 420,
          }}
          useResizeHandler
          style={{ width: '100%' }}
          config={{ displayModeBar: false }}
        />
      </div>
      <p className="mt-4 text-xs text-text-muted">
        The clean populations (full ledger and subledger-only) sit in Nigrini's "acceptable conformity" band; isolating
        the Manual-Adjusting entries — where this project's injected round-dollar anomalies were concentrated —
        pushes MAD to {benford.manualAdjustingSubset.mad.toFixed(5)}, roughly {(benford.manualAdjustingSubset.mad / benford.fullPopulation.mad).toFixed(1)}x
        higher, tipping it into nonconformity.
      </p>
    </div>
  )
}

function DuplicateTab() {
  return (
    <div>
      <p className="mb-4 text-sm text-text-muted">
        Flags any journal-entry line whose (account, amount, date) combination appears more than once anywhere in the
        year — a real, generic rule that never reads the ground truth — scored at the duplicate-<i>group</i> level
        against the actual injected duplicates recorded at generation time.
      </p>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Kpi label="Precision" value={fmtPct(duplicateDetection.precision * 100, 2)} />
        <Kpi label="Recall" value={fmtPct(duplicateDetection.recall * 100, 2)} />
        <Kpi label="F1" value={duplicateDetection.f1.toFixed(4)} />
        <Kpi label="Groups flagged" value={`${duplicateDetection.flaggedGroups} of ${duplicateDetection.totalGroups.toLocaleString()}`} sub={`${duplicateDetection.injectedDuplicateGroups} actually injected`} />
      </div>
      <div className="mt-6"><ConfusionGrid cm={duplicateDetection.confusionMatrix} /></div>
      <p className="mt-6 mb-2 text-sm font-medium text-text">Flagged sample ({duplicateDetection.flaggedSample.length} of {duplicateDetection.flaggedRowCount} rows)</p>
      <div className="overflow-x-auto border border-border">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border text-text-muted">
              <th className="whitespace-nowrap px-3 py-2 font-normal">Entry</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Date</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Account</th>
              <th className="whitespace-nowrap px-3 py-2 text-right font-normal">Amount</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Preparer</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Description</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Ground truth</th>
            </tr>
          </thead>
          <tbody>
            {duplicateDetection.flaggedSample.map((r) => (
              <tr key={r.line_id} className="border-b border-border/50">
                <td className="whitespace-nowrap px-3 py-2">{r.entry_id}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.date}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.account_name}</td>
                <td className="whitespace-nowrap px-3 py-2 text-right text-accent">{fmtUsd(r.amount, 2)}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.preparer}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.description}</td>
                <td className={`whitespace-nowrap px-3 py-2 ${r.is_injected_duplicate ? 'text-accent' : 'text-text-muted'}`}>
                  {r.is_injected_duplicate ? 'Injected duplicate' : 'Natural collision'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function ScopedComparisonBlock({ naive, scoped }: { naive: ScopedScore; scoped: ScopedScore }) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="border border-border bg-surface p-4">
        <p className="text-xs uppercase tracking-wider text-text-muted">Naive — whole ledger</p>
        <p className="mt-1 text-2xl font-semibold text-text">{fmtPct(naive.precision * 100, 2)} precision</p>
        <p className="mt-1 text-sm text-text-muted">{fmtPct(naive.recall * 100, 2)} recall · F1 {naive.f1.toFixed(4)}</p>
        <p className="mt-2 text-[11px] text-text-muted">{naive.note}</p>
      </div>
      <div className="border border-accent/50 bg-surface p-4">
        <p className="text-xs uppercase tracking-wider text-accent">Scoped to Manual-Adjusting (real audit practice)</p>
        <p className="mt-1 text-2xl font-semibold text-accent">{fmtPct(scoped.precision * 100, 2)} precision</p>
        <p className="mt-1 text-sm text-text-muted">{fmtPct(scoped.recall * 100, 2)} recall · F1 {scoped.f1.toFixed(4)}</p>
        <p className="mt-2 text-[11px] text-text-muted">{scoped.note}</p>
      </div>
    </div>
  )
}

function RoundDollarTab() {
  return (
    <div>
      <p className="mb-4 text-sm text-text-muted">
        Flags entries that are exact multiples of $1,000 — a real audit red flag for unsupported, quickly-estimated
        manual entries. The Manual-Adjusting population shows a {roundDollarDetection.lift}x higher round-dollar rate
        than the rest of the ledger.
      </p>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Kpi label="Manual-Adjusting round-dollar rate" value={fmtPct(roundDollarDetection.manualAdjustingRoundDollarRate * 100, 2)} sub={`${roundDollarDetection.manualAdjustingRoundCount} of ${roundDollarDetection.manualAdjustingCount}`} />
        <Kpi label="Rest-of-population rate" value={fmtPct(roundDollarDetection.restOfPopulationRoundDollarRate * 100, 2)} sub={`${roundDollarDetection.restOfPopulationRoundCount} of ${roundDollarDetection.restOfPopulationCount.toLocaleString()}`} />
        <Kpi label="Lift" value={`${roundDollarDetection.lift}x`} />
        <Kpi label="Scoped precision / recall" value={`${fmtPct(roundDollarDetection.scopedToManualAdjusting.precision * 100, 0)} / ${fmtPct(roundDollarDetection.scopedToManualAdjusting.recall * 100, 0)}`} />
      </div>
      <div className="mt-6">
        <ScopedComparisonBlock naive={roundDollarDetection.wholePopulationNaive} scoped={roundDollarDetection.scopedToManualAdjusting} />
      </div>
      <p className="mt-6 mb-2 text-sm font-medium text-text">Flagged sample ({roundDollarDetection.flaggedSample.length} shown)</p>
      <div className="overflow-x-auto border border-border">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border text-text-muted">
              <th className="whitespace-nowrap px-3 py-2 font-normal">Entry</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Date</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Account</th>
              <th className="whitespace-nowrap px-3 py-2 text-right font-normal">Amount</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Preparer</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Source</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Ground truth</th>
            </tr>
          </thead>
          <tbody>
            {roundDollarDetection.flaggedSample.slice(0, 40).map((r) => (
              <tr key={r.line_id} className="border-b border-border/50">
                <td className="whitespace-nowrap px-3 py-2">{r.entry_id}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.date}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.account_name}</td>
                <td className="whitespace-nowrap px-3 py-2 text-right text-accent">{fmtUsd(r.amount)}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.preparer}</td>
                <td className="whitespace-nowrap px-3 py-2 text-text-muted">{r.entry_source}</td>
                <td className={`whitespace-nowrap px-3 py-2 ${r.is_injected ? 'text-accent' : 'text-text-muted'}`}>
                  {r.is_injected ? 'Injected anomaly' : 'Legitimate round amount'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function TimingTab() {
  return (
    <div>
      <p className="mb-4 text-sm text-text-muted">
        Flags entries posted on a weekend or outside {timingDetection.businessHoursWindow} — {timingDetection.totalFlagged} total
        flagged ({timingDetection.injectedFlaggedCount} injected, {timingDetection.naturalFlaggedCount} natural early/late
        noise already present in routine postings).
      </p>
      <ScopedComparisonBlock naive={timingDetection.wholePopulationNaive} scoped={timingDetection.scopedToManualAdjusting} />
      <p className="mt-6 mb-2 text-sm font-medium text-text">Flagged sample ({Math.min(40, timingDetection.flaggedSample.length)} of {timingDetection.totalFlagged})</p>
      <div className="overflow-x-auto border border-border">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border text-text-muted">
              <th className="whitespace-nowrap px-3 py-2 font-normal">Entry</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Timestamp</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Account</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Preparer</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Description</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Reason</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Ground truth</th>
            </tr>
          </thead>
          <tbody>
            {timingDetection.flaggedSample.slice(0, 40).map((r) => (
              <tr key={r.line_id} className="border-b border-border/50">
                <td className="whitespace-nowrap px-3 py-2">{r.entry_id}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.entry_timestamp}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.account_name}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.preparer}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.description}</td>
                <td className="whitespace-nowrap px-3 py-2 text-text-muted">{r.is_weekend ? 'Weekend' : 'Outside hours'}</td>
                <td className={`whitespace-nowrap px-3 py-2 ${r.is_injected ? 'text-accent' : 'text-text-muted'}`}>
                  {r.is_injected ? 'Injected anomaly' : 'Natural noise'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function TrialBalanceTab() {
  return (
    <div>
      <p className="mb-4 text-sm text-text-muted">
        The basic integrity check every close process runs: total debits must equal total credits across the full
        year of activity.
      </p>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Kpi label="Total debits" value={fmtUsd(trialBalance.totalDebits, 2)} />
        <Kpi label="Total credits" value={fmtUsd(trialBalance.totalCredits, 2)} />
        <Kpi label="Difference" value={fmtUsd(trialBalance.difference, 2)} />
        <Kpi label="Balanced" value={trialBalance.balanced ? 'Yes' : 'No'} sub={`${trialBalance.entryCount.toLocaleString()} entries, ${trialBalance.lineCount.toLocaleString()} lines`} />
      </div>
      <p className="mt-6 mb-2 text-sm font-medium text-text">Trial balance by account</p>
      <div className="overflow-x-auto border border-border">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border text-text-muted">
              <th className="whitespace-nowrap px-3 py-2 font-normal">Account</th>
              <th className="whitespace-nowrap px-3 py-2 font-normal">Type</th>
              <th className="whitespace-nowrap px-3 py-2 text-right font-normal">Debit</th>
              <th className="whitespace-nowrap px-3 py-2 text-right font-normal">Credit</th>
              <th className="whitespace-nowrap px-3 py-2 text-right font-normal">Ending balance</th>
            </tr>
          </thead>
          <tbody>
            {trialBalance.byAccount.map((r) => (
              <tr key={r.account_code} className="border-b border-border/50">
                <td className="whitespace-nowrap px-3 py-2">{r.account_name}</td>
                <td className="whitespace-nowrap px-3 py-2 text-text-muted">{r.account_type}</td>
                <td className="whitespace-nowrap px-3 py-2 text-right">{fmtUsd(r.debit, 2)}</td>
                <td className="whitespace-nowrap px-3 py-2 text-right">{fmtUsd(r.credit, 2)}</td>
                <td className="whitespace-nowrap px-3 py-2 text-right text-accent">{fmtUsd(r.ending_balance, 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function AccrualTab() {
  const deferredRev = accrualSchedules.schedules['Deferred Revenue']
  return (
    <div>
      <p className="mb-4 text-sm text-text-muted">
        Real month-by-month roll-forwards (beginning balance + additions − releases = ending balance) built directly
        from the posted journal-entry lines, each month's ending balance verified against the account's actual GL
        balance. All schedules fully reconciled:{' '}
        <b className="text-accent">{accrualSchedules.allSchedulesFullyReconciled ? 'True' : 'False'}</b>.
      </p>
      <div className="mb-6">
        <Plot
          data={[
            { x: deferredRev.rows.map((r) => r.month), y: deferredRev.rows.map((r) => r.beginningBalance), type: 'bar', name: 'Beginning', marker: { color: MUTED } },
            { x: deferredRev.rows.map((r) => r.month), y: deferredRev.rows.map((r) => r.additions), type: 'bar', name: 'Additions', marker: { color: GREEN } },
            { x: deferredRev.rows.map((r) => r.month), y: deferredRev.rows.map((r) => -r.releases), type: 'bar', name: 'Releases (-)', marker: { color: RED } },
            { x: deferredRev.rows.map((r) => r.month), y: deferredRev.rows.map((r) => r.endingBalance), type: 'scatter', mode: 'lines+markers', name: 'Ending balance', line: { color: GOLD, width: 2 } },
          ]}
          layout={{
            ...LAYOUT_BASE,
            title: { text: 'Deferred Revenue roll-forward (FY2025)' },
            yaxis: { ...LAYOUT_BASE.yaxis, title: { text: '$' } },
            legend: { orientation: 'h', y: -0.2 },
            height: 400,
          }}
          useResizeHandler
          style={{ width: '100%' }}
          config={{ displayModeBar: false }}
        />
      </div>
      {Object.entries(accrualSchedules.schedules).map(([name, sched]) => (
        <div key={name} className="mb-8">
          <p className="mb-2 text-sm font-medium text-text">
            {name} ({sched.accountCode}) — all 12 months reconcile: <span className="text-accent">{sched.allMonthsReconcile ? 'True' : 'False'}</span>
          </p>
          <div className="overflow-x-auto border border-border">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-text-muted">
                  <th className="whitespace-nowrap px-3 py-2 font-normal">Month</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-normal">Beginning</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-normal">Additions</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-normal">Releases</th>
                  <th className="whitespace-nowrap px-3 py-2 text-right font-normal">Ending</th>
                  <th className="whitespace-nowrap px-3 py-2 font-normal">Reconciles</th>
                </tr>
              </thead>
              <tbody>
                {sched.rows.map((r) => (
                  <tr key={r.month} className="border-b border-border/50">
                    <td className="whitespace-nowrap px-3 py-2">{r.month}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right">{fmtUsd(r.beginningBalance, 2)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right text-accent">{fmtUsd(r.additions, 2)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right text-red-300">{fmtUsd(r.releases, 2)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right text-accent">{fmtUsd(r.endingBalance, 2)}</td>
                    <td className="whitespace-nowrap px-3 py-2">{r.reconciles ? 'Yes' : 'No'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  )
}

function FinancialStatementsTab() {
  return (
    <div>
      <p className="mb-4 text-sm text-text-muted">
        Built directly from T-account roll-ups of the journal entries (sum debits/credits per account, signed to
        normal balance) — not hand-entered numbers.
      </p>
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <p className="mb-2 text-sm font-medium text-text">Income Statement (FY2025)</p>
          <div className="overflow-x-auto border border-border">
            <table className="w-full text-left text-sm">
              <tbody>
                <tr className="border-b border-border/50"><td className="px-3 py-2">Product Revenue</td><td className="px-3 py-2 text-right">{fmtUsd(incomeStatement.productRevenue, 2)}</td></tr>
                <tr className="border-b border-border/50"><td className="px-3 py-2">Service Revenue</td><td className="px-3 py-2 text-right">{fmtUsd(incomeStatement.serviceRevenue, 2)}</td></tr>
                <tr className="border-b border-border/50"><td className="px-3 py-2 font-medium">Total Revenue</td><td className="px-3 py-2 text-right font-medium text-accent">{fmtUsd(incomeStatement.totalRevenue, 2)}</td></tr>
                <tr className="border-b border-border/50"><td className="px-3 py-2">Cost of Goods Sold</td><td className="px-3 py-2 text-right">({fmtUsd(incomeStatement.costOfGoodsSold, 2)})</td></tr>
                <tr className="border-b border-border/50"><td className="px-3 py-2 font-medium">Gross Profit ({fmtPct(incomeStatement.grossMarginPct)})</td><td className="px-3 py-2 text-right font-medium text-accent">{fmtUsd(incomeStatement.grossProfit, 2)}</td></tr>
                {Object.entries(incomeStatement.opexLines).map(([k, v]) => (
                  <tr key={k} className="border-b border-border/50"><td className="px-3 py-2 text-text-muted">{k}</td><td className="px-3 py-2 text-right text-text-muted">({fmtUsd(v, 2)})</td></tr>
                ))}
                <tr className="border-b border-border/50"><td className="px-3 py-2 font-medium">Operating Income ({fmtPct(incomeStatement.operatingMarginPct)})</td><td className="px-3 py-2 text-right font-medium text-accent">{fmtUsd(incomeStatement.operatingIncome, 2)}</td></tr>
                <tr className="border-b border-border/50"><td className="px-3 py-2">Interest Expense</td><td className="px-3 py-2 text-right">({fmtUsd(incomeStatement.interestExpense, 2)})</td></tr>
                <tr className="border-b border-border/50"><td className="px-3 py-2">Income Tax Expense</td><td className="px-3 py-2 text-right">({fmtUsd(incomeStatement.incomeTaxExpense, 2)})</td></tr>
                <tr><td className="px-3 py-2 font-semibold text-text">Net Income ({fmtPct(incomeStatement.netMarginPct)})</td><td className="px-3 py-2 text-right font-semibold text-accent">{fmtUsd(incomeStatement.netIncome, 2)}</td></tr>
              </tbody>
            </table>
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-medium text-text">
            Balance Sheet (2025-12-31) — Assets = Liabilities + Equity: <span className="text-accent">{balanceSheet.balances ? 'True' : 'False'}</span>
          </p>
          <div className="overflow-x-auto border border-border">
            <table className="w-full text-left text-sm">
              <tbody>
                <tr className="bg-surface"><td className="px-3 py-2 font-medium text-accent" colSpan={2}>ASSETS</td></tr>
                {Object.entries(balanceSheet.assets).map(([k, v]) => (
                  <tr key={k} className="border-b border-border/50"><td className="px-3 py-2 text-text-muted">{k}</td><td className="px-3 py-2 text-right">{fmtUsd(v, 2)}</td></tr>
                ))}
                <tr className="bg-surface"><td className="px-3 py-2 font-medium text-accent" colSpan={2}>LIABILITIES</td></tr>
                {Object.entries(balanceSheet.liabilities).map(([k, v]) => (
                  <tr key={k} className="border-b border-border/50"><td className="px-3 py-2 text-text-muted">{k}</td><td className="px-3 py-2 text-right">{fmtUsd(v, 2)}</td></tr>
                ))}
                <tr className="bg-surface"><td className="px-3 py-2 font-medium text-accent" colSpan={2}>EQUITY</td></tr>
                {Object.entries(balanceSheet.equity).map(([k, v]) => (
                  <tr key={k} className="border-b border-border/50"><td className="px-3 py-2 text-text-muted">{k}</td><td className="px-3 py-2 text-right">{fmtUsd(v, 2)}</td></tr>
                ))}
                <tr><td className="px-3 py-2 font-semibold text-text">Total Liabilities + Equity</td><td className="px-3 py-2 text-right font-semibold text-accent">{fmtUsd(balanceSheet.totalLiabilitiesAndEquity, 2)}</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

function RatiosCloseTab() {
  return (
    <div>
      <p className="mb-4 text-sm text-text-muted">
        A standard ratio-analysis suite computed directly from the financial statements above, plus real close-process
        operational metrics.
      </p>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        <Kpi label="Current ratio (liquidity)" value={ratios.currentRatio.toFixed(2)} />
        <Kpi label="Quick ratio (liquidity)" value={ratios.quickRatio.toFixed(2)} />
        <Kpi label="Gross margin (profitability)" value={fmtPct(ratios.grossMarginPct)} />
        <Kpi label="Net margin (profitability)" value={fmtPct(ratios.netMarginPct)} />
        <Kpi label="Asset turnover (efficiency)" value={`${ratios.assetTurnover.toFixed(2)}x`} />
        <Kpi label="Debt-to-equity (leverage)" value={ratios.debtToEquity.toFixed(2)} />
      </div>

      <p className="mt-8 mb-2 text-sm font-medium text-text">Close-process metrics</p>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Kpi label="Reversal entries" value={`${closeMetrics.reversalEntries}`} sub={`${fmtPct(closeMetrics.pctReversalEntries)} of ${closeMetrics.totalEntries.toLocaleString()}`} />
        <Kpi label="Manual-adjusting entries" value={`${closeMetrics.manualAdjustingEntries}`} sub={`${fmtPct(closeMetrics.pctManualAdjustingEntries)} of total`} />
        <Kpi label="Accounts touched by manual entry" value={`${closeMetrics.accountsWithAtLeastOneManualEntry} of ${closeMetrics.totalAccounts}`} sub={fmtPct(closeMetrics.pctAccountsTouchedByManualEntry)} />
        <Kpi label="Checklist completion" value={fmtPct(closeMetrics.closeChecklistCompletionPct, 0)} />
      </div>

      <p className="mt-6 mb-2 text-sm font-medium text-text">Close checklist</p>
      <div className="overflow-x-auto border border-border">
        <table className="w-full text-left text-sm">
          <tbody>
            {closeMetrics.closeChecklist.map((c) => (
              <tr key={c.task} className="border-b border-border/50">
                <td className="px-3 py-2">{c.task}</td>
                <td className={`whitespace-nowrap px-3 py-2 text-right ${c.complete ? 'text-accent' : 'text-red-300'}`}>{c.complete ? 'Complete' : 'Incomplete'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const TABS = [
  'Overview', "Benford's Law", 'Duplicate Detection', 'Round-Dollar Detection', 'Unusual-Timing Detection',
  'Trial Balance', 'Accrual Roll-Forwards', 'Financial Statements', 'Ratios & Close',
] as const
type Tab = (typeof TABS)[number]

function App() {
  const [tab, setTab] = useState<Tab>('Overview')

  return (
    <div className="min-h-screen bg-bg text-text">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-xs uppercase tracking-[0.2em] text-accent">Live Preview — Read-Only Snapshot</p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-text sm:text-4xl">
          General Ledger Close &amp; Journal Entry Analytics
        </h1>
        <p className="mt-3 max-w-3xl text-sm text-text-muted">
          A synthetic general ledger for {kpis.fiscalYear} — no real company's GL is involved, since no real
          company's general ledger is public. What's real is the methodology: Benford's Law, journal-entry testing
          for duplicates/round-dollar bias/unusual timing (scored against ground truth recorded at injection time,
          not asserted), trial balance reconciliation, accrual and deferred-revenue roll-forwards, and financial
          statements + ratios built directly from T-account roll-ups. This is a demonstration of applying real
          audit/accounting techniques to a self-directed project, not a claim of professional audit or
          controllership experience. Static Vercel deployment of pre-computed results.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          <Kpi label="Journal entries" value={kpis.totalJournalEntries.toLocaleString()} sub={`${kpis.totalLines.toLocaleString()} lines`} />
          <Kpi label="Trial balance" value={kpis.trialBalanceBalanced ? 'Balanced' : 'Not balanced'} />
          <Kpi label="Detection precision / recall" value={`${fmtPct(kpis.duplicatePrecision * 100, 0)} / ${fmtPct(kpis.duplicateRecall * 100, 0)}`} sub="duplicates vs. ground truth" />
          <Kpi label="Net margin (FY2025)" value={fmtPct(kpis.netMarginPct)} sub={fmtUsdCompact(kpis.netIncome)} />
        </div>

        <div className="mt-8 flex flex-wrap gap-6 border-b border-border">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`pb-3 text-sm transition-colors ${tab === t ? 'border-b-2 border-accent text-accent' : 'text-text-muted hover:text-text'}`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {tab === 'Overview' && <OverviewTab />}
          {tab === "Benford's Law" && <BenfordTab />}
          {tab === 'Duplicate Detection' && <DuplicateTab />}
          {tab === 'Round-Dollar Detection' && <RoundDollarTab />}
          {tab === 'Unusual-Timing Detection' && <TimingTab />}
          {tab === 'Trial Balance' && <TrialBalanceTab />}
          {tab === 'Accrual Roll-Forwards' && <AccrualTab />}
          {tab === 'Financial Statements' && <FinancialStatementsTab />}
          {tab === 'Ratios & Close' && <RatiosCloseTab />}
        </div>

        <footer className="mt-16 border-t border-border pt-6 text-xs text-text-muted">
          <p className="mb-2">
            Synthetic general ledger ({kpis.totalJournalEntries.toLocaleString()} journal entries,{' '}
            {kpis.totalLines.toLocaleString()} lines) for {kpis.fiscalYear}. No real company's general ledger is
            involved. Real audit/accounting techniques (Benford's Law, JE testing, trial balance, accrual
            roll-forwards, T-account-based statements) applied to synthetic data — not a claim of professional audit
            or controllership experience.
          </p>
          <a href="https://github.com/ujwal123ojaswi-star/gl-close-analytics" className="text-accent hover:underline">
            View source on GitHub
          </a>
        </footer>
      </div>
    </div>
  )
}

export default App
