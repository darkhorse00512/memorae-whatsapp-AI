"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@imaginecalendar/ui/card";
import { Progress } from "@imaginecalendar/ui/progress";
import { Badge } from "@imaginecalendar/ui/badge";
import {
  MessageSquare,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Calendar,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { format } from "date-fns";

interface CostOverviewProps {
  data: {
    totalOutgoingMessages: number;
    totalCostCents: number;
    currentMonthMessages: number;
    currentMonthCostCents: number;
    lastMonthMessages: number;
    lastMonthCostCents: number;
    todayMessages: number;
    todayCostCents: number;
    costPerMessageCents: number;
    usdToZarRate: number;
  };
}

export function CostOverview({ data }: CostOverviewProps) {
  const formatCurrency = (cents: number) => {
    const zarAmount = (cents / 100) * data.usdToZarRate;
    return `R${zarAmount.toFixed(2)}`;
  };

  const formatUsdCurrency = (cents: number) => {
    return `$${(cents / 100).toFixed(4)}`;
  };

  // Calculate growth percentages
  const messageGrowth = data.lastMonthMessages > 0
    ? ((data.currentMonthMessages - data.lastMonthMessages) / data.lastMonthMessages) * 100
    : 0;

  const costGrowth = data.lastMonthCostCents > 0
    ? ((data.currentMonthCostCents - data.lastMonthCostCents) / data.lastMonthCostCents) * 100
    : 0;

  // Calculate daily average for current month
  const currentDate = new Date();
  const daysInMonth = currentDate.getDate();
  const avgDailyMessages = data.currentMonthMessages / daysInMonth;
  const avgDailyCost = data.currentMonthCostCents / daysInMonth;

  // Calculate progress towards monthly projections
  const projectedMonthlyMessages = avgDailyMessages * new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const projectedMonthlyCost = avgDailyCost * new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();

  const messageProgress = data.lastMonthMessages > 0 ? (data.currentMonthMessages / data.lastMonthMessages) * 100 : 100;
  const costProgress = data.lastMonthCostCents > 0 ? (data.currentMonthCostCents / data.lastMonthCostCents) * 100 : 100;

  return (
    <div className="space-y-8">
      {/* Summary Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-semibold">Total Messages Sent</CardTitle>
            <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <MessageSquare className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold mb-2">{data.totalOutgoingMessages.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Since cost tracking began
            </p>
          </CardContent>
        </Card>

        <Card className="border shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-semibold">Total Cost</CardTitle>
            <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              <DollarSign className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold mb-2">{formatCurrency(data.totalCostCents)}</div>
            <p className="text-xs text-muted-foreground">
              {formatUsdCurrency(data.totalCostCents)} USD
            </p>
          </CardContent>
        </Card>

        <Card className="border shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-semibold">Today</CardTitle>
            <div className="h-10 w-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
              <Clock className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold mb-2">{data.todayMessages}</div>
            <p className="text-xs text-muted-foreground">
              {formatCurrency(data.todayCostCents)} cost
            </p>
          </CardContent>
        </Card>

        <Card className="border shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-semibold">Cost Per Message</CardTitle>
            <div className="h-10 w-10 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
              <TrendingUp className="h-5 w-5 text-orange-600 dark:text-orange-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold mb-2">{formatUsdCurrency(data.costPerMessageCents)}</div>
            <p className="text-xs text-muted-foreground">
              {formatCurrency(data.costPerMessageCents)} ZAR
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Monthly Comparison */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Calendar className="h-5 w-5 text-primary" />
              <span>This Month vs Last Month</span>
            </CardTitle>
            <CardDescription className="mt-1">
              Messages sent and costs comparison
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm font-semibold">Messages</span>
                <div className="flex items-center gap-2">
                  {messageGrowth >= 0 ? (
                    <ArrowUpRight className="h-4 w-4 text-green-600 dark:text-green-500" />
                  ) : (
                    <ArrowDownRight className="h-4 w-4 text-red-600 dark:text-red-500" />
                  )}
                  <Badge variant={messageGrowth >= 0 ? "default" : "destructive"} className="px-2.5 py-0.5">
                    {messageGrowth >= 0 ? '+' : ''}{messageGrowth.toFixed(1)}%
                  </Badge>
                </div>
              </div>
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>This month: <span className="font-semibold text-foreground">{data.currentMonthMessages.toLocaleString()}</span></span>
                <span>Last month: <span className="font-semibold text-foreground">{data.lastMonthMessages.toLocaleString()}</span></span>
              </div>
              <Progress value={Math.min(messageProgress, 100)} className="h-2.5" />
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm font-semibold">Cost</span>
                <div className="flex items-center gap-2">
                  {costGrowth >= 0 ? (
                    <ArrowUpRight className="h-4 w-4 text-green-600 dark:text-green-500" />
                  ) : (
                    <ArrowDownRight className="h-4 w-4 text-red-600 dark:text-red-500" />
                  )}
                  <Badge variant={costGrowth >= 0 ? "default" : "destructive"} className="px-2.5 py-0.5">
                    {costGrowth >= 0 ? '+' : ''}{costGrowth.toFixed(1)}%
                  </Badge>
                </div>
              </div>
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>This month: <span className="font-semibold text-foreground">{formatCurrency(data.currentMonthCostCents)}</span></span>
                <span>Last month: <span className="font-semibold text-foreground">{formatCurrency(data.lastMonthCostCents)}</span></span>
              </div>
              <Progress value={Math.min(costProgress, 100)} className="h-2.5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <TrendingUp className="h-5 w-5 text-primary" />
              <span>Monthly Projections</span>
            </CardTitle>
            <CardDescription className="mt-1">
              Based on current daily averages (Day {daysInMonth} of month)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm font-semibold">Projected Messages</span>
                <span className="text-lg font-bold">
                  {Math.round(projectedMonthlyMessages).toLocaleString()}
                </span>
              </div>
              <div className="text-xs text-muted-foreground bg-muted/50 p-2 rounded-md">
                Daily average: <span className="font-medium">{avgDailyMessages.toFixed(1)}</span> messages
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm font-semibold">Projected Cost</span>
                <span className="text-lg font-bold">
                  {formatCurrency(Math.round(projectedMonthlyCost))}
                </span>
              </div>
              <div className="text-xs text-muted-foreground bg-muted/50 p-2 rounded-md">
                Daily average: <span className="font-medium">{formatCurrency(avgDailyCost)}</span> ({formatUsdCurrency(avgDailyCost)})
              </div>
            </div>

            <div className="pt-4 border-t">
              <div className="flex justify-between items-center bg-muted/30 p-3 rounded-md">
                <span className="text-sm font-medium text-muted-foreground">Exchange Rate</span>
                <span className="text-sm font-semibold">
                  1 USD = {data.usdToZarRate.toFixed(2)} ZAR
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Key Metrics Summary */}
      <Card className="border shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg">Key Performance Indicators</CardTitle>
          <CardDescription className="mt-1">
            WhatsApp messaging cost efficiency metrics
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-3">
            <div className="text-center p-6 bg-gradient-to-br from-blue-50 to-blue-100/50 dark:from-blue-900/20 dark:to-blue-900/10 rounded-lg border border-blue-200/50 dark:border-blue-800/50">
              <div className="text-3xl font-bold text-blue-600 dark:text-blue-400 mb-2">
                {data.totalOutgoingMessages > 0 ? ((data.totalCostCents / data.totalOutgoingMessages) * data.usdToZarRate / 100).toFixed(4) : '0.0000'}
              </div>
              <div className="text-sm font-medium text-muted-foreground">ZAR per Message</div>
            </div>

            <div className="text-center p-6 bg-gradient-to-br from-green-50 to-green-100/50 dark:from-green-900/20 dark:to-green-900/10 rounded-lg border border-green-200/50 dark:border-green-800/50">
              <div className="text-3xl font-bold text-green-600 dark:text-green-400 mb-2">
                {avgDailyMessages.toFixed(1)}
              </div>
              <div className="text-sm font-medium text-muted-foreground">Avg Messages/Day</div>
            </div>

            <div className="text-center p-6 bg-gradient-to-br from-purple-50 to-purple-100/50 dark:from-purple-900/20 dark:to-purple-900/10 rounded-lg border border-purple-200/50 dark:border-purple-800/50">
              <div className="text-3xl font-bold text-purple-600 dark:text-purple-400 mb-2">
                {formatCurrency(avgDailyCost)}
              </div>
              <div className="text-sm font-medium text-muted-foreground">Avg Cost/Day</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}