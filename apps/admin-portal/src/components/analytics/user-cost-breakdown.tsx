"use client";

import { useState, useEffect } from "react";
import { useTRPC } from "@/trpc/client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@imaginecalendar/ui/card";
import { Button } from "@imaginecalendar/ui/button";
import { Input } from "@imaginecalendar/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@imaginecalendar/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@imaginecalendar/ui/table";
import { Badge } from "@imaginecalendar/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@imaginecalendar/ui/dialog";
import {
  Search,
  Eye,
  RefreshCw,
  Users,
  MessageSquare,
  DollarSign,
  Calendar,
  ArrowUpDown,
} from "lucide-react";
import { useToast } from "@imaginecalendar/ui/use-toast";
import { format } from "date-fns";

interface UserCostBreakdownProps {
  dateRange?: { from: string; to: string };
}

export function UserCostBreakdown({ dateRange }: UserCostBreakdownProps) {
  const { toast } = useToast();
  const trpc = useTRPC();

  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"totalCost" | "messageCount" | "lastMessage">("totalCost");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  // Reset to page 1 when date range or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [dateRange, searchTerm]);

  // Fetch user costs
  const { data, isLoading, error, refetch } = useQuery(
    trpc.whatsappAnalytics.getUserCosts.queryOptions({
      page: currentPage,
      limit: 25,
      search: searchTerm || undefined,
      sortBy,
      sortOrder,
      from: dateRange?.from,
      to: dateRange?.to,
    })
  );

  // Fetch user details when modal is opened
  const { data: userDetails, isLoading: detailsLoading } = useQuery({
    ...trpc.whatsappAnalytics.getUserCostDetails.queryOptions({
      userId: selectedUserId || "",
    }),
    enabled: !!selectedUserId && detailsModalOpen,
  });

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleSort = (field: "totalCost" | "messageCount" | "lastMessage") => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
    setCurrentPage(1);
  };

  const openUserDetails = (userId: string) => {
    setSelectedUserId(userId);
    setDetailsModalOpen(true);
  };

  const formatCurrency = (cents: number) => {
    const zarAmount = (cents / 100) * 18.5; // Using approximate rate
    return `R${zarAmount.toFixed(2)}`;
  };

  const formatUsdCurrency = (cents: number) => {
    return `$${(cents / 100).toFixed(4)}`;
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex justify-center">
              <RefreshCw className="h-6 w-6 animate-spin" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="p-6">
            <p className="text-destructive">Failed to load user cost data</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Users className="h-5 w-5 text-primary" />
            <span>User WhatsApp Cost Breakdown</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Filters and Search */}
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search users by name, email, or phone..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-10 h-10"
              />
            </div>

            <div className="flex gap-2">
              <Select value={sortBy} onValueChange={(value) => handleSort(value as any)}>
                <SelectTrigger className="w-[180px] h-10">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="totalCost">Total Cost</SelectItem>
                  <SelectItem value="messageCount">Message Count</SelectItem>
                  <SelectItem value="lastMessage">Last Message</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                className="h-10 gap-2"
              >
                <ArrowUpDown className="h-4 w-4" />
                {sortOrder === "asc" ? "Asc" : "Desc"}
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                className="h-10"
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Users Table */}
          <div className="rounded-lg border overflow-hidden shadow-sm">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="font-semibold">User</TableHead>
                  <TableHead className="font-semibold">Phone Number</TableHead>
                  <TableHead
                    className="cursor-pointer hover:bg-muted/70 font-semibold"
                    onClick={() => handleSort("messageCount")}
                  >
                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-4 w-4" />
                      <span>Messages</span>
                      {sortBy === "messageCount" && (
                        <ArrowUpDown className="h-3.5 w-3.5" />
                      )}
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer hover:bg-muted/70 font-semibold"
                    onClick={() => handleSort("totalCost")}
                  >
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4" />
                      <span>Total Cost</span>
                      {sortBy === "totalCost" && (
                        <ArrowUpDown className="h-3.5 w-3.5" />
                      )}
                    </div>
                  </TableHead>
                  <TableHead className="font-semibold">This Month</TableHead>
                  <TableHead
                    className="cursor-pointer hover:bg-muted/70 font-semibold"
                    onClick={() => handleSort("lastMessage")}
                  >
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      <span>Last Message</span>
                      {sortBy === "lastMessage" && (
                        <ArrowUpDown className="h-3.5 w-3.5" />
                      )}
                    </div>
                  </TableHead>
                  <TableHead className="font-semibold">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.users.map((user) => (
                  <TableRow key={user.userId}>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="font-medium">{user.userName || "Unknown"}</div>
                        <div className="text-sm text-muted-foreground">{user.userEmail}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {user.phoneNumber}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <span className="font-medium">{user.outgoingMessageCount.toLocaleString()}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="font-medium">{formatCurrency(user.totalCostCents)}</div>
                        <div className="text-xs text-muted-foreground">
                          {formatUsdCurrency(user.totalCostCents)}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="font-medium">{formatCurrency(user.currentMonthCostCents)}</div>
                        <div className="text-xs text-muted-foreground">
                          {formatUsdCurrency(user.currentMonthCostCents)}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {user.lastOutgoingMessageAt ? (
                        <div className="text-sm">
                          {format(new Date(user.lastOutgoingMessageAt), "MMM dd, yyyy")}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openUserDetails(user.userId)}
                      >
                        <Eye className="h-4 w-4" />
                        Details
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {data?.pagination && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t">
              <div className="text-sm text-muted-foreground">
                Showing <span className="font-semibold text-foreground">{((data.pagination.page - 1) * data.pagination.limit) + 1}</span> to{" "}
                <span className="font-semibold text-foreground">{Math.min(data.pagination.page * data.pagination.limit, data.pagination.totalCount)}</span> of{" "}
                <span className="font-semibold text-foreground">{data.pagination.totalCount}</span> users
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(currentPage - 1)}
                  disabled={!data.pagination.hasPreviousPage}
                  className="h-9"
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(currentPage + 1)}
                  disabled={!data.pagination.hasNextPage}
                  className="h-9"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* User Details Modal */}
      <Dialog open={detailsModalOpen} onOpenChange={setDetailsModalOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Users className="h-5 w-5 text-primary" />
              <span>User Cost Details</span>
            </DialogTitle>
            <DialogDescription className="mt-1">
              Detailed WhatsApp messaging costs and history
            </DialogDescription>
          </DialogHeader>

          {detailsLoading ? (
            <div className="flex justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin" />
            </div>
          ) : userDetails ? (
            <div className="space-y-6">
              {/* User Info */}
              <Card className="border shadow-sm">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg">User Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-muted-foreground">Name</label>
                      <p className="font-semibold text-lg">{userDetails.user.name || "Unknown"}</p>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-muted-foreground">Email</label>
                      <p className="font-semibold text-lg">{userDetails.user.email}</p>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-muted-foreground">Phone</label>
                      <p className="font-semibold text-lg">{userDetails.phoneNumber}</p>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-muted-foreground">Cost Tracking Since</label>
                      <p className="font-semibold text-lg">
                        {format(new Date(userDetails.totalStats.costTrackingStartAt), "MMM dd, yyyy")}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Cost Summary */}
              <div className="grid gap-6 md:grid-cols-3">
                <Card className="border shadow-sm">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <MessageSquare className="h-5 w-5 text-blue-600" />
                      Total Messages
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-4xl font-bold text-blue-600">{userDetails.totalStats.outgoingMessageCount.toLocaleString()}</div>
                  </CardContent>
                </Card>

                <Card className="border shadow-sm">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <DollarSign className="h-5 w-5 text-green-600" />
                      Total Cost
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-4xl font-bold text-green-600 mb-2">{formatCurrency(userDetails.totalStats.totalCostCents)}</div>
                    <p className="text-sm text-muted-foreground">
                      {formatUsdCurrency(userDetails.totalStats.totalCostCents)} USD
                    </p>
                  </CardContent>
                </Card>

                <Card className="border shadow-sm">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Calendar className="h-5 w-5 text-purple-600" />
                      This Month
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-4xl font-bold text-purple-600 mb-2">{formatCurrency(userDetails.totalStats.currentMonthCostCents)}</div>
                    <p className="text-sm text-muted-foreground">
                      {formatUsdCurrency(userDetails.totalStats.currentMonthCostCents)} USD
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Monthly Breakdown */}
              {userDetails.monthlyBreakdown.length > 0 && (
                <Card className="border shadow-sm">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg">Monthly Breakdown</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {userDetails.monthlyBreakdown.reverse().map((month) => (
                        <div key={month.month} className="flex items-center justify-between p-4 rounded-lg bg-muted/50 border hover:bg-muted/70 transition-colors">
                          <div className="space-y-1">
                            <span className="font-semibold text-base">
                              {format(new Date(month.month + "-01"), "MMMM yyyy")}
                            </span>
                            <div className="text-sm text-muted-foreground">
                              {month.messageCount.toLocaleString()} messages
                            </div>
                          </div>
                          <div className="text-right space-y-1">
                            <div className="text-xl font-bold">{formatCurrency(month.costCents)}</div>
                            <div className="text-xs text-muted-foreground">
                              {formatUsdCurrency(month.costCents)} USD
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground">User details not found</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}