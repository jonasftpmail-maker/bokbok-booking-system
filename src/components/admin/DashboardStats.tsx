
import { memo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar, Users, DollarSign, ToggleLeft, ToggleRight } from 'lucide-react';

interface DashboardStatsProps {
  stats: {
    totalBookings: number;
    todayBookings: number;
    totalRevenue: number;
    todayRevenue: number;
  };
}

const DashboardStats = memo(({ stats }: DashboardStatsProps) => {
  const [showTodayRevenue, setShowTodayRevenue] = useState(true);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4 lg:gap-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 sm:pb-2">
          <CardTitle className="text-xs sm:text-sm font-medium">Total Bookings</CardTitle>
          <Calendar className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground shrink-0" />
        </CardHeader>
        <CardContent className="pt-1 sm:pt-2">
          <div className="text-lg sm:text-2xl font-bold">{stats.totalBookings}</div>
          <p className="text-xs text-muted-foreground hidden sm:block">All time bookings</p>
          <p className="text-xs text-muted-foreground sm:hidden">All time</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 sm:pb-2">
          <CardTitle className="text-xs sm:text-sm font-medium">Today's Bookings</CardTitle>
          <Users className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground shrink-0" />
        </CardHeader>
        <CardContent className="pt-1 sm:pt-2">
          <div className="text-lg sm:text-2xl font-bold">{stats.todayBookings}</div>
          <p className="text-xs text-muted-foreground hidden sm:block">Bookings for today</p>
          <p className="text-xs text-muted-foreground sm:hidden">Today</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1 sm:pb-2">
          <CardTitle className="text-xs sm:text-sm font-medium">
            {showTodayRevenue ? "Today's Revenue" : "Total Revenue"}
          </CardTitle>
          <div className="flex items-center gap-1 shrink-0">
            <DollarSign className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
            <button
              onClick={() => setShowTodayRevenue(!showTodayRevenue)}
              className="text-muted-foreground hover:text-foreground transition-colors"
              title={showTodayRevenue ? "Switch to Total Revenue" : "Switch to Today's Revenue"}
            >
              {showTodayRevenue ? (
                <ToggleRight className="h-3 w-3 sm:h-4 sm:w-4" />
              ) : (
                <ToggleLeft className="h-3 w-3 sm:h-4 sm:w-4" />
              )}
            </button>
          </div>
        </CardHeader>
        <CardContent className="pt-1 sm:pt-2">
          <div className="text-lg sm:text-2xl font-bold">
            ฿{((showTodayRevenue ? stats.todayRevenue : stats.totalRevenue) / 100).toFixed(2)}
          </div>
          <p className="text-xs text-muted-foreground hidden sm:block">
            {showTodayRevenue ? "Today's earnings" : "All time revenue"}
          </p>
          <p className="text-xs text-muted-foreground sm:hidden">
            {showTodayRevenue ? "Today" : "All time"}
          </p>
        </CardContent>
      </Card>

    </div>
  );
});

export default DashboardStats;
