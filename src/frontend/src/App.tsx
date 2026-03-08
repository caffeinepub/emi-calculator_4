import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Toaster } from "@/components/ui/sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Calculator,
  ChevronDown,
  ChevronUp,
  History,
  Save,
  TrendingUp,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { Calculation } from "./backend.d.ts";
import { useGetCalculations, useSaveCalculation } from "./hooks/useQueries";

// ─── EMI Calculation ─────────────────────────────────────────────────────────

function calculateEMI(
  principal: number,
  annualRate: number,
  tenureMonths: number,
) {
  if (principal <= 0 || annualRate <= 0 || tenureMonths <= 0) return null;
  const r = annualRate / 12 / 100;
  const n = tenureMonths;
  const emi = (principal * r * (1 + r) ** n) / ((1 + r) ** n - 1);
  const totalPayment = emi * n;
  const totalInterest = totalPayment - principal;
  return { emi, totalPayment, totalInterest };
}

interface AmortizationRow {
  month: number;
  emi: number;
  principal: number;
  interest: number;
  balance: number;
}

function buildAmortization(
  principal: number,
  annualRate: number,
  tenureMonths: number,
  emi: number,
): AmortizationRow[] {
  const r = annualRate / 12 / 100;
  const rows: AmortizationRow[] = [];
  let balance = principal;
  for (let m = 1; m <= tenureMonths; m++) {
    const interest = balance * r;
    const principalPart = emi - interest;
    balance = Math.max(0, balance - principalPart);
    rows.push({
      month: m,
      emi,
      principal: principalPart,
      interest,
      balance,
    });
  }
  return rows;
}

// ─── Formatters ──────────────────────────────────────────────────────────────

function formatCurrency(value: number): string {
  if (value >= 1_00_00_000) return `₹${(value / 1_00_00_000).toFixed(2)}Cr`;
  if (value >= 1_00_000) return `₹${(value / 1_00_000).toFixed(2)}L`;
  return `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

function formatCurrencyFull(value: number): string {
  return `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

// ─── Tenure Toggle ────────────────────────────────────────────────────────────

type TenureUnit = "months" | "years";

// ─── History Item ─────────────────────────────────────────────────────────────

function HistoryCard({
  calc,
  index,
}: {
  calc: Calculation;
  index: number;
}) {
  const ocid = `emi.history.item.${index + 1}`;
  return (
    <motion.div
      data-ocid={ocid}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 hover:bg-secondary/50 transition-colors"
    >
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-medium text-foreground">
          {formatCurrency(calc.loanAmount)} @ {calc.annualInterestRate}%
        </span>
        <span className="text-xs text-muted-foreground">
          {Number(calc.tenureMonths)} months
        </span>
      </div>
      <div className="text-right">
        <div className="font-display text-base font-semibold text-primary">
          {formatCurrency(calc.emi)}
          <span className="text-xs font-body text-muted-foreground">/mo</span>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function App() {
  // Input state
  const [loanAmount, setLoanAmount] = useState<string>("500000");
  const [interestRate, setInterestRate] = useState<string>("8.5");
  const [tenure, setTenure] = useState<string>("60");
  const [tenureUnit, setTenureUnit] = useState<TenureUnit>("months");

  // UI state
  const [showAmortization, setShowAmortization] = useState(false);
  const [showAllRows, setShowAllRows] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  // Backend
  const { data: history = [] } = useGetCalculations();
  const saveCalc = useSaveCalculation();

  // Derived values
  const tenureMonths = useMemo(() => {
    const t = Number.parseFloat(tenure);
    if (Number.isNaN(t) || t <= 0) return 0;
    return tenureUnit === "years" ? Math.round(t * 12) : Math.round(t);
  }, [tenure, tenureUnit]);

  const principal = useMemo(() => {
    const v = Number.parseFloat(loanAmount);
    return Number.isNaN(v) || v <= 0 ? 0 : v;
  }, [loanAmount]);

  const rate = useMemo(() => {
    const v = Number.parseFloat(interestRate);
    return Number.isNaN(v) || v <= 0 ? 0 : v;
  }, [interestRate]);

  const result = useMemo(
    () => calculateEMI(principal, rate, tenureMonths),
    [principal, rate, tenureMonths],
  );

  const amortization = useMemo(() => {
    if (!result || tenureMonths <= 0) return [];
    return buildAmortization(principal, rate, tenureMonths, result.emi);
  }, [principal, rate, tenureMonths, result]);

  const principalPct = result ? (principal / result.totalPayment) * 100 : 0;

  const visibleRows = showAllRows ? amortization : amortization.slice(0, 12);

  // Save handler
  const handleSave = async () => {
    if (!result) return;
    try {
      await saveCalc.mutateAsync({
        loanAmount: principal,
        annualInterestRate: rate,
        tenureMonths: BigInt(tenureMonths),
        emi: result.emi,
        totalInterest: result.totalInterest,
        totalPayment: result.totalPayment,
      });
      toast.success("Calculation saved!");
    } catch {
      toast.error("Failed to save. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-background font-body">
      <Toaster position="top-center" />

      {/* Header */}
      <header className="border-b border-border/60 bg-card/70 backdrop-blur-sm sticky top-0 z-10">
        <div className="mx-auto max-w-2xl px-4 py-4 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
            <Calculator className="h-4 w-4 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-display text-lg font-semibold leading-none text-foreground">
              EMI Calculator
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Plan your loan with clarity
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-8 space-y-5">
        {/* Calculator Card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden"
        >
          {/* Inputs */}
          <div className="p-6 space-y-5">
            <div className="space-y-1.5">
              <Label
                htmlFor="loan-amount"
                className="text-sm font-medium text-foreground"
              >
                Loan Amount
              </Label>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-muted-foreground text-sm font-medium select-none">
                  ₹
                </span>
                <Input
                  id="loan-amount"
                  data-ocid="emi.loan_amount.input"
                  type="number"
                  value={loanAmount}
                  onChange={(e) => setLoanAmount(e.target.value)}
                  placeholder="500000"
                  className="pl-7 h-11 text-foreground bg-background border-border focus-visible:ring-ring"
                  min={0}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="interest-rate"
                className="text-sm font-medium text-foreground"
              >
                Annual Interest Rate
              </Label>
              <div className="relative flex items-center">
                <Input
                  id="interest-rate"
                  data-ocid="emi.interest_rate.input"
                  type="number"
                  value={interestRate}
                  onChange={(e) => setInterestRate(e.target.value)}
                  placeholder="8.5"
                  className="pr-8 h-11 text-foreground bg-background border-border focus-visible:ring-ring"
                  min={0}
                  step={0.1}
                />
                <span className="absolute right-3 text-muted-foreground text-sm font-medium select-none">
                  %
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="tenure"
                className="text-sm font-medium text-foreground"
              >
                Loan Tenure
              </Label>
              <div className="flex gap-2">
                <Input
                  id="tenure"
                  data-ocid="emi.tenure.input"
                  type="number"
                  value={tenure}
                  onChange={(e) => setTenure(e.target.value)}
                  placeholder={tenureUnit === "months" ? "60" : "5"}
                  className="h-11 flex-1 text-foreground bg-background border-border focus-visible:ring-ring"
                  min={1}
                />
                {/* Tenure toggle */}
                <div
                  data-ocid="emi.tenure.toggle"
                  className="flex rounded-lg border border-border overflow-hidden h-11 shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => setTenureUnit("months")}
                    className={`px-3 text-sm font-medium transition-colors ${
                      tenureUnit === "months"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    }`}
                  >
                    Mo
                  </button>
                  <button
                    type="button"
                    onClick={() => setTenureUnit("years")}
                    className={`px-3 text-sm font-medium transition-colors ${
                      tenureUnit === "years"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    }`}
                  >
                    Yr
                  </button>
                </div>
              </div>
              {tenureMonths > 0 && (
                <p className="text-xs text-muted-foreground">
                  {tenureUnit === "years"
                    ? `${tenureMonths} months total`
                    : `${Math.floor(tenureMonths / 12)}y ${tenureMonths % 12}m`}
                </p>
              )}
            </div>

            <Button
              data-ocid="emi.calculate.button"
              className="w-full h-11 font-medium text-sm bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              Calculate EMI
            </Button>
          </div>

          {/* Result Panel */}
          <AnimatePresence mode="wait">
            {result && (
              <motion.div
                data-ocid="emi.result.panel"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <Separator className="bg-border" />
                <div className="bg-accent/30 px-6 py-6 space-y-5">
                  {/* EMI large display */}
                  <div className="text-center">
                    <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-1">
                      Monthly EMI
                    </p>
                    <motion.div
                      key={result.emi}
                      initial={{ scale: 0.95, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.25, ease: "easeOut" }}
                      className="font-display text-5xl font-bold text-primary tabular-nums"
                    >
                      {formatCurrencyFull(result.emi)}
                    </motion.div>
                    <p className="text-xs text-muted-foreground mt-1">
                      per month
                    </p>
                  </div>

                  {/* Stats row */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-card border border-border p-4">
                      <p className="text-xs text-muted-foreground mb-1">
                        Total Interest
                      </p>
                      <p className="font-display text-xl font-semibold text-foreground tabular-nums">
                        {formatCurrency(result.totalInterest)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-card border border-border p-4">
                      <p className="text-xs text-muted-foreground mb-1">
                        Total Payment
                      </p>
                      <p className="font-display text-xl font-semibold text-foreground tabular-nums">
                        {formatCurrency(result.totalPayment)}
                      </p>
                    </div>
                  </div>

                  {/* Breakdown bar */}
                  <div className="space-y-2">
                    <div className="flex text-xs text-muted-foreground justify-between">
                      <span>Principal ({principalPct.toFixed(1)}%)</span>
                      <span>Interest ({(100 - principalPct).toFixed(1)}%)</span>
                    </div>
                    <div className="h-2.5 rounded-full overflow-hidden bg-secondary flex">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${principalPct}%` }}
                        transition={{ duration: 0.5, ease: "easeOut" }}
                        className="h-full emi-gradient-bar-principal rounded-l-full"
                      />
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${100 - principalPct}%` }}
                        transition={{
                          duration: 0.5,
                          ease: "easeOut",
                          delay: 0.05,
                        }}
                        className="h-full emi-gradient-bar-interest rounded-r-full"
                      />
                    </div>
                    <div className="flex gap-4 text-xs">
                      <span className="flex items-center gap-1.5">
                        <span className="inline-block h-2 w-2 rounded-full emi-gradient-bar-principal" />
                        <span className="text-muted-foreground">
                          Principal · {formatCurrency(principal)}
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="inline-block h-2 w-2 rounded-full emi-gradient-bar-interest" />
                        <span className="text-muted-foreground">
                          Interest · {formatCurrency(result.totalInterest)}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Save button */}
                  <Button
                    data-ocid="emi.save.button"
                    variant="outline"
                    onClick={handleSave}
                    disabled={saveCalc.isPending}
                    className="w-full h-10 text-sm border-border text-foreground hover:bg-secondary"
                  >
                    <Save className="h-3.5 w-3.5 mr-1.5" />
                    {saveCalc.isPending ? "Saving…" : "Save Calculation"}
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Amortization Schedule */}
        {result && amortization.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.1 }}
            className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden"
          >
            <button
              data-ocid="emi.amortization.toggle"
              type="button"
              onClick={() => setShowAmortization((v) => !v)}
              className="w-full flex items-center justify-between px-6 py-4 hover:bg-secondary/50 transition-colors text-left"
            >
              <div className="flex items-center gap-2.5">
                <TrendingUp className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium text-foreground">
                  Amortization Schedule
                </span>
                <span className="text-xs text-muted-foreground">
                  ({tenureMonths} months)
                </span>
              </div>
              {showAmortization ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              )}
            </button>

            <AnimatePresence>
              {showAmortization && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <Separator className="bg-border" />
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-border hover:bg-transparent">
                          <TableHead className="text-xs text-muted-foreground font-medium pl-6">
                            Month
                          </TableHead>
                          <TableHead className="text-xs text-muted-foreground font-medium text-right">
                            EMI
                          </TableHead>
                          <TableHead className="text-xs text-muted-foreground font-medium text-right">
                            Principal
                          </TableHead>
                          <TableHead className="text-xs text-muted-foreground font-medium text-right">
                            Interest
                          </TableHead>
                          <TableHead className="text-xs text-muted-foreground font-medium text-right pr-6">
                            Balance
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {visibleRows.map((row) => (
                          <TableRow
                            key={row.month}
                            className="border-border hover:bg-secondary/40 transition-colors"
                          >
                            <TableCell className="text-sm pl-6 font-medium tabular-nums">
                              {row.month}
                            </TableCell>
                            <TableCell className="text-sm text-right tabular-nums">
                              ₹{row.emi.toFixed(0)}
                            </TableCell>
                            <TableCell className="text-sm text-right tabular-nums text-primary">
                              ₹{row.principal.toFixed(0)}
                            </TableCell>
                            <TableCell className="text-sm text-right tabular-nums text-destructive">
                              ₹{row.interest.toFixed(0)}
                            </TableCell>
                            <TableCell className="text-sm text-right tabular-nums pr-6 text-muted-foreground">
                              ₹{row.balance.toFixed(0)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {amortization.length > 12 && (
                    <div className="px-6 py-3 border-t border-border">
                      <button
                        type="button"
                        onClick={() => setShowAllRows((v) => !v)}
                        className="text-xs font-medium text-primary hover:text-primary/80 transition-colors"
                      >
                        {showAllRows
                          ? "Show less"
                          : `Show all ${amortization.length} months`}
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* History */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.15 }}
          className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden"
        >
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className="w-full flex items-center justify-between px-6 py-4 hover:bg-secondary/50 transition-colors text-left"
          >
            <div className="flex items-center gap-2.5">
              <History className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium text-foreground">
                Saved Calculations
              </span>
              {history.length > 0 && (
                <span className="inline-flex items-center justify-center h-4 min-w-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                  {history.length}
                </span>
              )}
            </div>
            {showHistory ? (
              <ChevronUp className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            )}
          </button>

          <AnimatePresence>
            {showHistory && (
              <motion.div
                data-ocid="emi.history.panel"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <Separator className="bg-border" />
                <div className="p-4 space-y-2">
                  {history.length === 0 ? (
                    <div
                      data-ocid="emi.history.empty_state"
                      className="text-center py-6 text-sm text-muted-foreground"
                    >
                      No saved calculations yet. Save your first one above.
                    </div>
                  ) : (
                    history
                      .slice(0, 5)
                      .map((calc, i) => (
                        <HistoryCard
                          key={`${calc.loanAmount}-${calc.annualInterestRate}-${i}`}
                          calc={calc}
                          index={i}
                        />
                      ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Footer */}
        <footer className="text-center text-xs text-muted-foreground py-4">
          <p>
            © {new Date().getFullYear()}. Built with love using{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              caffeine.ai
            </a>
          </p>
        </footer>
      </main>
    </div>
  );
}
