import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  dailyTotals,
  formatCurrency,
  monthBounds,
  monthLabel,
  monthTotalsForYear,
  shortMonthLabel,
  summarizeByCategory,
  summarizeByPaymentMethod,
  type CategoryEntry,
  type ExpenseEntry,
} from "@/lib/expense-domain";
import { cn } from "@/lib/utils";
import { CategoryIconBadge, getCategoryColor } from "./category-meta";

type InsightsViewProps = {
  expenses: readonly ExpenseEntry[];
  categories: readonly CategoryEntry[];
  monthKey: string;
  currency: string;
};

const dailyChartConfig: ChartConfig = {
  amount: {
    label: "Daily Spend",
    color: "var(--chart-1)",
  },
};

const yearlyChartConfig: ChartConfig = {
  amount: {
    label: "Monthly Spend",
    color: "var(--chart-2)",
  },
};

export function InsightsView({ expenses, categories, monthKey, currency }: InsightsViewProps) {
  const [selectedYear, setSelectedYear] = useState(() => Number(monthKey.slice(0, 4)));

  const { start, end } = monthBounds(monthKey);
  const dailyData = dailyTotals(expenses, start, end).map((item) => ({
    day: String(Number(item.date.slice(8, 10))),
    fullDate: item.date,
    amount: item.amountMinor / 100,
    amountMinor: item.amountMinor,
  }));

  const yearlyRaw = monthTotalsForYear(expenses, selectedYear);
  const yearlyData = yearlyRaw.map((item) => ({
    monthKey: item.month,
    label: shortMonthLabel(item.month),
    amount: item.amountMinor / 100,
    amountMinor: item.amountMinor,
  }));

  const yearTotalMinor = yearlyRaw.reduce((sum, item) => sum + item.amountMinor, 0);
  const activeMonths = yearlyRaw.filter((item) => item.amountMinor > 0);
  const monthlyAvgMinor =
    activeMonths.length > 0 ? Math.round(yearTotalMinor / activeMonths.length) : 0;
  const peakMonth = yearlyRaw.reduce(
    (best, item) => (item.amountMinor > best.amountMinor ? item : best),
    yearlyRaw[0]!,
  );

  const categoryBreakdown = summarizeByCategory(expenses, categories, monthKey);
  const paymentBreakdown = summarizeByPaymentMethod(expenses, monthKey);

  const pieConfig: ChartConfig = Object.fromEntries(
    categoryBreakdown.map((item) => [
      item.name,
      { label: item.name, color: getCategoryColor(item.colorKey).chartHex },
    ]),
  );

  return (
    <div className="space-y-4">
      {/* Daily trend for selected month */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Daily Spending · {monthLabel(monthKey)}</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer config={dailyChartConfig} className="h-56 w-full">
            <BarChart data={dailyData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={11} interval={2} />
              <YAxis tickLine={false} axisLine={false} fontSize={11} width={48} />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(_, payload) => {
                      const row = payload?.[0]?.payload as { fullDate?: string } | undefined;
                      return row?.fullDate ?? "";
                    }}
                    formatter={(value, _, item) => {
                      const row = item.payload as { amountMinor?: number };
                      return (
                        <span className="font-semibold tabular-nums">
                          {formatCurrency(
                            row.amountMinor ?? Math.round(Number(value) * 100),
                            currency,
                          )}
                        </span>
                      );
                    }}
                  />
                }
              />
              <Bar dataKey="amount" fill="var(--color-amount)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>

      {/* Yearly comparison */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-base">Monthly & Yearly Comparison</CardTitle>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-7 w-7"
              onClick={() => setSelectedYear((y) => y - 1)}
              aria-label="Previous year"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="min-w-12 text-center text-sm font-semibold tabular-nums">
              {selectedYear}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-7 w-7"
              onClick={() => setSelectedYear((y) => y + 1)}
              aria-label="Next year"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border bg-muted/30 p-3">
              <p className="text-[11px] text-muted-foreground">{selectedYear} Total</p>
              <p className="mt-0.5 text-sm font-bold tabular-nums sm:text-base">
                {formatCurrency(yearTotalMinor, currency)}
              </p>
            </div>
            <div className="rounded-xl border bg-muted/30 p-3">
              <p className="text-[11px] text-muted-foreground">Active Month Avg</p>
              <p className="mt-0.5 text-sm font-bold tabular-nums sm:text-base">
                {formatCurrency(monthlyAvgMinor, currency)}
              </p>
            </div>
            <div className="rounded-xl border bg-muted/30 p-3">
              <p className="text-[11px] text-muted-foreground">Peak Month</p>
              <p className="mt-0.5 text-sm font-bold tabular-nums sm:text-base">
                {peakMonth.amountMinor > 0 ? shortMonthLabel(peakMonth.month) : "—"}
              </p>
            </div>
          </div>

          <ChartContainer config={yearlyChartConfig} className="h-56 w-full">
            <BarChart data={yearlyData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} />
              <YAxis tickLine={false} axisLine={false} fontSize={11} width={48} />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value, _, item) => {
                      const row = item.payload as { amountMinor?: number };
                      return (
                        <span className="font-semibold tabular-nums">
                          {formatCurrency(
                            row.amountMinor ?? Math.round(Number(value) * 100),
                            currency,
                          )}
                        </span>
                      );
                    }}
                  />
                }
              />
              <Bar dataKey="amount" radius={[5, 5, 0, 0]}>
                {yearlyData.map((entry) => (
                  <Cell
                    key={entry.monthKey}
                    fill={entry.monthKey === monthKey ? "var(--chart-1)" : "var(--color-amount)"}
                    fillOpacity={entry.monthKey === monthKey ? 1 : 0.72}
                  />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>

      {/* Category & Payment breakdowns */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Category Share · {monthLabel(monthKey)}</CardTitle>
          </CardHeader>
          <CardContent>
            {categoryBreakdown.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No expenses recorded in {monthLabel(monthKey)}.
              </p>
            ) : (
              <div className="space-y-4">
                <ChartContainer config={pieConfig} className="mx-auto h-48 w-full max-w-[260px]">
                  <PieChart>
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          formatter={(value, _, item) => {
                            const row = item.payload as { amountMinor?: number; name?: string };
                            return (
                              <span className="font-semibold tabular-nums">
                                {row.name}:{" "}
                                {formatCurrency(
                                  row.amountMinor ?? Math.round(Number(value) * 100),
                                  currency,
                                )}
                              </span>
                            );
                          }}
                        />
                      }
                    />
                    <Pie
                      data={categoryBreakdown.map((item) => ({
                        name: item.name,
                        value: item.amountMinor / 100,
                        amountMinor: item.amountMinor,
                        colorHex: getCategoryColor(item.colorKey).chartHex,
                      }))}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={2}
                    >
                      {categoryBreakdown.map((item) => (
                        <Cell
                          key={item.categoryId ?? "uncategorized"}
                          fill={getCategoryColor(item.colorKey).chartHex}
                        />
                      ))}
                    </Pie>
                  </PieChart>
                </ChartContainer>

                <div className="space-y-2.5">
                  {categoryBreakdown.map((item) => (
                    <div
                      key={item.categoryId ?? "uncategorized"}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <CategoryIconBadge
                          iconKey={item.iconKey}
                          colorKey={item.colorKey}
                          size="sm"
                        />
                        <span className="truncate font-medium">{item.name}</span>
                      </div>
                      <span className="shrink-0 text-xs font-semibold tabular-nums">
                        {formatCurrency(item.amountMinor, currency)} ({Math.round(item.percentage)}
                        %)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Payment Methods · {monthLabel(monthKey)}</CardTitle>
          </CardHeader>
          <CardContent>
            {paymentBreakdown.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No payment data for {monthLabel(monthKey)}.
              </p>
            ) : (
              <div className="space-y-3.5">
                {paymentBreakdown.map((item) => (
                  <div key={item.method} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <div>
                        <span className="font-medium">{item.method}</span>
                        <span className="ml-2 text-xs text-muted-foreground">
                          {item.count} {item.count === 1 ? "tx" : "txs"}
                        </span>
                      </div>
                      <span className="font-semibold tabular-nums">
                        {formatCurrency(item.amountMinor, currency)} ({Math.round(item.percentage)}
                        %)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn("h-full rounded-full bg-primary")}
                        style={{ width: `${Math.min(item.percentage, 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
