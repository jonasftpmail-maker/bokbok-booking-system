import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { DollarSign, Clock } from 'lucide-react';
import { startOfWeek, endOfWeek, startOfMonth, endOfMonth, subDays, format, startOfDay, endOfDay, startOfYear, endOfYear } from 'date-fns';
import { useAnalyticsData } from '@/hooks/useAnalytics';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell } from 'recharts';

const Analytics = () => {
  const [dateRange, setDateRange] = useState({
    start: startOfWeek(new Date()),
    end: endOfWeek(new Date())
  });

  const { data: analyticsData, isLoading } = useAnalyticsData(dateRange);

  const revenueOverview = analyticsData?.revenueOverview;
  const bookingBreakdown = analyticsData?.bookingBreakdown;
  const revenueTypeSummary = analyticsData?.revenueTypeSummary;

  // Quick date range setters
  const setToday = () => setDateRange({ start: startOfDay(new Date()), end: endOfDay(new Date()) });
  const setYesterday = () => {
    const yesterday = subDays(new Date(), 1);
    setDateRange({ start: startOfDay(yesterday), end: endOfDay(yesterday) });
  };
  const setThisWeek = () => setDateRange({ start: startOfWeek(new Date()), end: endOfWeek(new Date()) });
  const setLastWeek = () => {
    const lastWeekStart = startOfWeek(subDays(new Date(), 7));
    const lastWeekEnd = endOfWeek(subDays(new Date(), 7));
    setDateRange({ start: lastWeekStart, end: lastWeekEnd });
  };
  const setThisMonth = () => setDateRange({ start: startOfMonth(new Date()), end: endOfMonth(new Date()) });
  const setLastMonth = () => {
    const lastMonth = subDays(startOfMonth(new Date()), 1);
    setDateRange({ start: startOfMonth(lastMonth), end: endOfMonth(lastMonth) });
  };
  const setLast7Days = () => setDateRange({ start: subDays(new Date(), 6), end: new Date() });
  const setLast30Days = () => setDateRange({ start: subDays(new Date(), 29), end: new Date() });
  const setLast90Days = () => setDateRange({ start: subDays(new Date(), 89), end: new Date() });
  const setThisYear = () => setDateRange({ start: startOfYear(new Date()), end: endOfYear(new Date()) });

  // Calculate peak vs off-peak hours revenue
  const peakHours = [17, 18, 19, 20]; // Define peak hours (5 PM - 8 PM)
  const peakHoursRevenue = revenueOverview?.revenueByTimeSlot?.reduce((sum, slot) => {
    const hour = parseInt(slot.timeSlot.split(':')[0]);
    return peakHours.includes(hour) ? sum + slot.revenue : sum;
  }, 0) || 0;

  const offPeakHoursRevenue = (revenueOverview?.totalRevenue || 0) - peakHoursRevenue;

  // Prepare revenue by booking type data
  const revenueByTypeData = revenueTypeSummary ? Object.entries(revenueTypeSummary).map(([type, data]) => ({
    type: type.replace('_', ' '),
    revenue: data.totalRevenue
  })) : [];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-muted-foreground">Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Enhanced Date Range Controls */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold">Analytics Dashboard</h2>
            <span className="text-sm text-muted-foreground">
              {format(dateRange.start, 'MMM dd')} - {format(dateRange.end, 'MMM dd, yyyy')}
            </span>
          </div>
        </div>

        {/* Quick Filter Buttons */}
        <div className="flex flex-wrap gap-2">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={setToday}>
              Today
            </Button>
            <Button variant="outline" size="sm" onClick={setYesterday}>
              Yesterday
            </Button>
            <Button variant="outline" size="sm" onClick={setLast7Days}>
              Last 7 Days
            </Button>
            <Button variant="outline" size="sm" onClick={setLast30Days}>
              Last 30 Days
            </Button>
            <Button variant="outline" size="sm" onClick={setLast90Days}>
              Last 90 Days
            </Button>
          </div>
          <div className="w-px h-6 bg-border hidden sm:block" />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={setThisWeek}>
              This Week
            </Button>
            <Button variant="outline" size="sm" onClick={setLastWeek}>
              Last Week
            </Button>
            <Button variant="outline" size="sm" onClick={setThisMonth}>
              This Month
            </Button>
            <Button variant="outline" size="sm" onClick={setLastMonth}>
              Last Month
            </Button>
            <Button variant="outline" size="sm" onClick={setThisYear}>
              This Year
            </Button>
          </div>
        </div>
      </div>

      {/* Essential Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue by Court */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-lg font-semibold">Revenue by Court</CardTitle>
            <DollarSign className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={bookingBreakdown?.bookingsByCourt || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="courtName" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={(value) => `฿${value}`} />
                <Tooltip formatter={(value) => [`฿${value}`, 'Revenue']} />
                <Bar dataKey="revenue" fill="hsl(var(--primary))" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Peak vs Off-Peak Hours */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-lg font-semibold">Peak vs Off-Peak Hours</CardTitle>
            <Clock className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={[
                    { name: 'Peak Hours', value: peakHoursRevenue },
                    { name: 'Off-Peak Hours', value: offPeakHoursRevenue }
                  ]}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  <Cell fill="hsl(var(--primary))" />
                  <Cell fill="hsl(var(--secondary))" />
                </Pie>
                <Tooltip formatter={(value) => [`฿${value}`, 'Revenue']} />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-4 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Peak Hours (5-8 PM):</span>
                <span className="font-medium">฿{peakHoursRevenue?.toLocaleString() || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Off-Peak Hours:</span>
                <span className="font-medium">฿{offPeakHoursRevenue?.toLocaleString() || 0}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Revenue by Booking Type */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-lg font-semibold">Revenue by Booking Type</CardTitle>
            <DollarSign className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={revenueByTypeData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="type" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={(value) => `฿${value}`} />
                <Tooltip formatter={(value) => [`฿${value}`, 'Revenue']} />
                <Bar dataKey="revenue" fill="hsl(var(--accent))" />
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-4 space-y-2">
              {revenueByTypeData?.map((item, index) => (
                <div key={index} className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground capitalize">{item.type}:</span>
                  <span className="font-medium">฿{item.revenue?.toLocaleString() || 0}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Analytics;