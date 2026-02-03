"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@imaginecalendar/ui/card";
import { Badge } from "@imaginecalendar/ui/badge";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  Area,
  AreaChart,
} from "recharts";
import { format, parseISO } from "date-fns";
import { TrendingUp, TrendingDown, BarChart3, Activity } from "lucide-react";

interface CostTrendsProps {
  data: Array<{
    date: string;
    messageCount: number;
    costCents: number;
  }>;
  loading?: boolean;
}

export function CostTrends({ data, loading }: CostTrendsProps) {
  if (loading) {
    return (
      <div className="space-y-6">
        <Card className="border shadow-sm">
          <CardContent className="p-12">
            <div className="flex flex-col justify-center items-center h-64 gap-4">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
              <p className="text-sm font-medium text-muted-foreground">Loading trend data...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="space-y-6">
        <Card className="border shadow-sm">
          <CardContent className="p-12">
            <div className="flex flex-col items-center justify-center h-64 space-y-4">
              <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center">
                <BarChart3 className="h-8 w-8 text-muted-foreground" />
              </div>
              <div className="text-center space-y-1">
                <p className="font-semibold text-foreground">No cost trend data available</p>
                <p className="text-sm text-muted-foreground">Try adjusting your date range or filters</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Prepare data for charts with formatted dates and ZAR conversion
  const chartData = data.map(item => ({
    ...item,
    formattedDate: format(parseISO(item.date), "MMM dd"),
    fullDate: format(parseISO(item.date), "MMMM dd, yyyy"),
    costZar: (item.costCents / 100) * 18.5, // Convert to ZAR (using approximate rate)
    costUsd: item.costCents / 100, // Convert to USD
  }));

  // Calculate trend statistics
  const totalMessages = data.reduce((sum, item) => sum + item.messageCount, 0);
  const totalCostCents = data.reduce((sum, item) => sum + item.costCents, 0);
  const avgDailyMessages = totalMessages / data.length;
  const avgDailyCost = totalCostCents / data.length;

  // Calculate trend direction (compare first half vs second half)
  const midPoint = Math.floor(data.length / 2);
  const firstHalfAvg = data.slice(0, midPoint).reduce((sum, item) => sum + item.costCents, 0) / midPoint;
  const secondHalfAvg = data.slice(midPoint).reduce((sum, item) => sum + item.costCents, 0) / (data.length - midPoint);
  const trendDirection = secondHalfAvg > firstHalfAvg ? 'up' : 'down';
  const trendPercentage = firstHalfAvg > 0 ? ((secondHalfAvg - firstHalfAvg) / firstHalfAvg) * 100 : 0;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-background border rounded-lg p-4 shadow-lg">
          <p className="font-semibold mb-3">{data.fullDate}</p>
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-blue-600"></div>
              <span className="font-medium">Messages:</span>
              <span className="font-bold">{data.messageCount.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-green-600"></div>
              <span className="font-medium">Cost:</span>
              <span className="font-bold">R{data.costZar.toFixed(2)}</span>
              <span className="text-muted-foreground">(${data.costUsd.toFixed(4)})</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8">
      {/* Trend Summary Cards */}
      <div className="grid gap-6 md:grid-cols-4">
        <Card className="border shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-semibold">Period Total</CardTitle>
            <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <Activity className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold mb-2">{totalMessages.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">messages sent</p>
          </CardContent>
        </Card>

        <Card className="border shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-semibold">Period Cost</CardTitle>
            <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              <Activity className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold mb-2">R{((totalCostCents / 100) * 18.5).toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">${(totalCostCents / 100).toFixed(4)} USD</p>
          </CardContent>
        </Card>

        <Card className="border shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-semibold">Daily Average</CardTitle>
            <div className="h-10 w-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
              <Activity className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold mb-2">{avgDailyMessages.toFixed(1)}</div>
            <p className="text-xs text-muted-foreground">messages per day</p>
          </CardContent>
        </Card>

        <Card className="border shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-semibold">Trend</CardTitle>
            {trendDirection === 'up' ? (
              <div className="h-10 w-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
            ) : (
              <div className="h-10 w-10 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                <TrendingDown className="h-5 w-5 text-red-600 dark:text-red-400" />
              </div>
            )}
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant={trendDirection === 'up' ? "default" : "destructive"} className="px-2.5 py-0.5">
                {trendDirection === 'up' ? '+' : ''}{trendPercentage.toFixed(1)}%
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">vs previous period</p>
          </CardContent>
        </Card>
      </div>

      {/* Message Count Trend Chart */}
      <Card className="border shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <BarChart3 className="h-5 w-5 text-primary" />
            <span>Daily Message Volume</span>
          </CardTitle>
          <CardDescription className="mt-1">
            Number of outgoing WhatsApp messages sent per day
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis
                  dataKey="formattedDate"
                  className="text-xs"
                  tick={{ fontSize: 12 }}
                />
                <YAxis
                  className="text-xs"
                  tick={{ fontSize: 12 }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="messageCount" fill="#3b82f6" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Cost Trend Chart */}
      <Card className="border shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <TrendingUp className="h-5 w-5 text-primary" />
            <span>Daily Cost Trend</span>
          </CardTitle>
          <CardDescription className="mt-1">
            WhatsApp messaging costs in ZAR over time
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis
                  dataKey="formattedDate"
                  className="text-xs"
                  tick={{ fontSize: 12 }}
                />
                <YAxis
                  className="text-xs"
                  tick={{ fontSize: 12 }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="costZar"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.1}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Combined Messages & Cost Chart */}
      <Card className="border shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Activity className="h-5 w-5 text-primary" />
            <span>Messages vs Cost Correlation</span>
          </CardTitle>
          <CardDescription className="mt-1">
            Daily message volume and corresponding costs
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis
                  dataKey="formattedDate"
                  className="text-xs"
                  tick={{ fontSize: 12 }}
                />
                <YAxis
                  yAxisId="messages"
                  orientation="left"
                  className="text-xs"
                  tick={{ fontSize: 12 }}
                />
                <YAxis
                  yAxisId="cost"
                  orientation="right"
                  className="text-xs"
                  tick={{ fontSize: 12 }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Line
                  yAxisId="messages"
                  type="monotone"
                  dataKey="messageCount"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  name="Messages"
                />
                <Line
                  yAxisId="cost"
                  type="monotone"
                  dataKey="costZar"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  name="Cost (ZAR)"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}