import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { formatDateForDatabase, getThailandNow } from './dateUtils';

interface BookingData {
  id: string;
  booking_ref: string;
  booking_date: string;
  time_slot?: string;
  time_slots?: string[];
  court_id?: number;
  court_ids?: number[];
  is_multi_slot_booking?: boolean;
  total_amount: number;
  original_amount?: number;
  discount_amount?: number;
  discount_code?: string;
  player_count?: number;
  special_notes?: string;
  status: string;
  booking_type: string;
  created_at: string;
  updated_at: string;
  profiles?: {
    full_name?: string;
    email: string;
    phone?: string;
  };
  courts?: {
    name: string;
  };
}

const formatTimeRange = (timeSlots: string[]) => {
  if (!timeSlots || timeSlots.length === 0) return 'N/A';
  
  const uniqueSlots = [...new Set(timeSlots)].sort();
  
  if (uniqueSlots.length === 1) {
    const startTime = uniqueSlots[0];
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const endTime = `${String(startHour + 1).padStart(2, '0')}:${String(startMinute).padStart(2, '0')}`;
    return `${startTime} – ${endTime}`;
  }
  
  const areConsecutive = uniqueSlots.every((slot, index) => {
    if (index === 0) return true;
    const prevHour = parseInt(uniqueSlots[index - 1].split(':')[0]);
    const currentHour = parseInt(slot.split(':')[0]);
    const prevMinute = parseInt(uniqueSlots[index - 1].split(':')[1]);
    const currentMinute = parseInt(slot.split(':')[1]);
    return currentHour === prevHour + 1 && prevMinute === currentMinute;
  });
  
  if (areConsecutive) {
    const startTime = uniqueSlots[0];
    const endSlot = uniqueSlots[uniqueSlots.length - 1];
    const [endHour, endMinute] = endSlot.split(':').map(Number);
    const endTime = `${String(endHour + 1).padStart(2, '0')}:${String(endMinute).padStart(2, '0')}`;
    return `${startTime} – ${endTime}`;
  } else {
    return uniqueSlots.map(slot => {
      const [hour, minute] = slot.split(':').map(Number);
      const endTime = `${String(hour + 1).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
      return `${slot} – ${endTime}`;
    }).join(', ');
  }
};

const formatCourtDisplay = (booking: BookingData) => {
  if (booking.is_multi_slot_booking && booking.court_ids) {
    const uniqueCourtIds = [...new Set(booking.court_ids)];
    const courtNameMap = {
      1: 'Court 1',
      2: 'Court 2', 
      3: 'Court 3',
      5: 'Court 4'
    };
    const courtNames = uniqueCourtIds.map(courtId => 
      courtNameMap[courtId as keyof typeof courtNameMap] || `Court ${courtId}`
    );
    return courtNames.join(' & ');
  }
  return booking.courts?.name || `Court ${booking.court_id}`;
};

const formatBookingTime = (booking: BookingData) => {
  if (booking.is_multi_slot_booking && booking.time_slots) {
    return formatTimeRange(booking.time_slots);
  }
  if (booking.time_slot) {
    const cleanTime = booking.time_slot.substring(0, 5);
    const [hour, minute] = cleanTime.split(':').map(Number);
    const endTime = `${String(hour + 1).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    return `${cleanTime} – ${endTime}`;
  }
  return 'N/A';
};

const getBookingTypeDisplay = (bookingType: string) => {
  switch (bookingType) {
    case 'pos': return 'POS';
    case 'customer': return 'WEB';
    case 'open_play': return 'OPEN PLAY';
    case 'admin': return 'ADMIN';
    case 'maintenance': return 'ADMIN';
    default: return bookingType;
  }
};

const getSourceDisplay = (bookingType: string) => {
  switch (bookingType) {
    case 'pos': return 'Point of Sale System';
    case 'customer': return 'Online Booking';
    case 'open_play': return 'Admin Created';
    case 'admin': return 'Admin Created';
    case 'maintenance': return 'System';
    default: return 'Unknown';
  }
};

export const exportBookingsToExcel = (bookings: BookingData[], filters?: {
  status?: string;
  startDate?: Date;
  endDate?: Date;
  bookingTypes?: string[];
}) => {
  // Filter bookings based on criteria
  let filteredBookings = bookings;
  
  if (filters?.status && filters.status !== 'all') {
    filteredBookings = filteredBookings.filter(booking => booking.status === filters.status);
  }
  
  if (filters?.startDate) {
    const startDateString = filters.startDate.toISOString().split('T')[0];
    filteredBookings = filteredBookings.filter(booking => 
      booking.booking_date >= startDateString
    );
  }
  
  if (filters?.endDate) {
    const endDateString = filters.endDate.toISOString().split('T')[0];
    filteredBookings = filteredBookings.filter(booking => 
      booking.booking_date <= endDateString
    );
  }

  if (filters?.bookingTypes && filters.bookingTypes.length > 0) {
    filteredBookings = filteredBookings.filter(booking => 
      filters.bookingTypes!.includes(booking.booking_type)
    );
  }

  // Prepare main sheet data with booking type information
  const mainSheetData = filteredBookings.map(booking => ({
    'Booking Reference': booking.booking_ref || '',
    'Booking Type': getBookingTypeDisplay(booking.booking_type),
    'Source': getSourceDisplay(booking.booking_type),
    'Customer Name': booking.profiles?.full_name || 'N/A',
    'Customer Email': booking.profiles?.email || '',
    'Phone': booking.profiles?.phone || '',
    'Booking Date': new Date(booking.booking_date).toLocaleDateString('en-GB'),
    'Time Slots': formatBookingTime(booking),
    'Court(s)': formatCourtDisplay(booking),
    'Player Count': booking.player_count || '',
    'Original Amount (฿)': booking.original_amount ? (booking.original_amount / 100).toFixed(2) : (booking.total_amount / 100).toFixed(2),
    'Discount Amount (฿)': booking.discount_amount ? (booking.discount_amount / 100).toFixed(2) : '0.00',
    'Final Amount (฿)': (booking.total_amount / 100).toFixed(2),
    'Discount Code': booking.discount_code || '',
    'Special Notes': booking.special_notes || '',
    'Status': booking.status.charAt(0).toUpperCase() + booking.status.slice(1),
    'Session Completed': booking.booking_type === 'open_play' && booking.status === 'completed' ? 'Yes' : 
                       booking.booking_type === 'open_play' ? 'No' : 'N/A',
    'Created Date': new Date(booking.created_at).toLocaleDateString('en-GB'),
    'Updated Date': new Date(booking.updated_at).toLocaleDateString('en-GB')
  }));

  // Calculate summary statistics
  const totalBookings = filteredBookings.length;
  const totalRevenue = filteredBookings.reduce((sum, booking) => sum + booking.total_amount, 0) / 100;
  const averageBookingValue = totalBookings > 0 ? totalRevenue / totalBookings : 0;
  
  const statusCounts = filteredBookings.reduce((acc, booking) => {
    acc[booking.status] = (acc[booking.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const bookingTypeCounts = filteredBookings.reduce((acc, booking) => {
    const typeDisplay = getBookingTypeDisplay(booking.booking_type);
    acc[typeDisplay] = (acc[typeDisplay] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const revenueByType = filteredBookings.reduce((acc, booking) => {
    const typeDisplay = getBookingTypeDisplay(booking.booking_type);
    acc[typeDisplay] = (acc[typeDisplay] || 0) + booking.total_amount;
    return acc;
  }, {} as Record<string, number>);

  const courtUsage = filteredBookings.reduce((acc, booking) => {
    const courtDisplay = formatCourtDisplay(booking);
    acc[courtDisplay] = (acc[courtDisplay] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Separate bookings by type for individual sheets
  const posBookings = filteredBookings.filter(b => b.booking_type === 'pos');
  const customerBookings = filteredBookings.filter(b => b.booking_type === 'customer');
  const openPlayBookings = filteredBookings.filter(b => b.booking_type === 'open_play');
  const adminMaintenanceBookings = filteredBookings.filter(b => ['admin', 'maintenance'].includes(b.booking_type));

  // Prepare summary sheet data
  const summarySheetData = [
    ['Export Summary', ''],
    ['Generated On', new Date().toLocaleDateString('en-GB') + ' ' + new Date().toLocaleTimeString('en-GB')],
    ['Filters Applied', ''],
    ['Status Filter', filters?.status || 'All'],
    ['Booking Types', filters?.bookingTypes ? filters.bookingTypes.map(getBookingTypeDisplay).join(', ') : 'All'],
    ['Date From', filters?.startDate ? filters.startDate.toLocaleDateString('en-GB') : 'N/A'],
    ['Date To', filters?.endDate ? filters.endDate.toLocaleDateString('en-GB') : 'N/A'],
    ['', ''],
    ['Overall Statistics', ''],
    ['Total Bookings', totalBookings],
    ['Total Revenue (฿)', totalRevenue.toFixed(2)],
    ['Average Booking Value (฿)', averageBookingValue.toFixed(2)],
    ['', ''],
    ['Revenue by Booking Type', ''],
    ...Object.entries(revenueByType).map(([type, revenue]) => [
      type,
      `฿${(revenue / 100).toFixed(2)}`
    ]),
    ['', ''],
    ['Booking Count by Type', ''],
    ...Object.entries(bookingTypeCounts).map(([type, count]) => [type, count]),
    ['', ''],
    ['Status Breakdown', ''],
    ...Object.entries(statusCounts).map(([status, count]) => [
      status.charAt(0).toUpperCase() + status.slice(1),
      count
    ]),
    ['', ''],
    ['Court Usage', ''],
    ...Object.entries(courtUsage).map(([court, count]) => [court, count])
  ];

  // Create workbook
  const wb = XLSX.utils.book_new();
  
  // Add summary sheet first
  const summarySheet = XLSX.utils.aoa_to_sheet(summarySheetData);
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');
  
  // Add main sheet with all bookings
  const mainSheet = XLSX.utils.json_to_sheet(mainSheetData);
  XLSX.utils.book_append_sheet(wb, mainSheet, 'All Bookings');

  // Add separate sheets for each booking type (if they have data)
  if (posBookings.length > 0) {
    const posSheetData = posBookings.map(booking => ({
      'Booking Reference': booking.booking_ref || '',
      'Customer Name': booking.profiles?.full_name || 'N/A',
      'Customer Email': booking.profiles?.email || '',
      'Phone': booking.profiles?.phone || '',
      'Booking Date': new Date(booking.booking_date).toLocaleDateString('en-GB'),
      'Time Slots': formatBookingTime(booking),
      'Court(s)': formatCourtDisplay(booking),
      'Player Count': booking.player_count || '',
      'Final Amount (฿)': (booking.total_amount / 100).toFixed(2),
      'Status': booking.status.charAt(0).toUpperCase() + booking.status.slice(1),
      'Created Date': new Date(booking.created_at).toLocaleDateString('en-GB')
    }));
    const posSheet = XLSX.utils.json_to_sheet(posSheetData);
    XLSX.utils.book_append_sheet(wb, posSheet, 'POS Bookings');
  }

  if (customerBookings.length > 0) {
    const customerSheetData = customerBookings.map(booking => ({
      'Booking Reference': booking.booking_ref || '',
      'Customer Name': booking.profiles?.full_name || 'N/A',
      'Customer Email': booking.profiles?.email || '',
      'Phone': booking.profiles?.phone || '',
      'Booking Date': new Date(booking.booking_date).toLocaleDateString('en-GB'),
      'Time Slots': formatBookingTime(booking),
      'Court(s)': formatCourtDisplay(booking),
      'Player Count': booking.player_count || '',
      'Original Amount (฿)': booking.original_amount ? (booking.original_amount / 100).toFixed(2) : (booking.total_amount / 100).toFixed(2),
      'Discount Amount (฿)': booking.discount_amount ? (booking.discount_amount / 100).toFixed(2) : '0.00',
      'Final Amount (฿)': (booking.total_amount / 100).toFixed(2),
      'Discount Code': booking.discount_code || '',
      'Special Notes': booking.special_notes || '',
      'Status': booking.status.charAt(0).toUpperCase() + booking.status.slice(1),
      'Created Date': new Date(booking.created_at).toLocaleDateString('en-GB')
    }));
    const customerSheet = XLSX.utils.json_to_sheet(customerSheetData);
    XLSX.utils.book_append_sheet(wb, customerSheet, 'Website Bookings');
  }

  if (openPlayBookings.length > 0) {
    const openPlaySheetData = openPlayBookings.map(booking => ({
      'Booking Reference': booking.booking_ref || '',
      'Session Name': booking.profiles?.full_name || 'Open Play Session',
      'Booking Date': new Date(booking.booking_date).toLocaleDateString('en-GB'),
      'Time Slots': formatBookingTime(booking),
      'Court(s)': formatCourtDisplay(booking),
      'Player Count': booking.player_count || '',
      'Session Rate (฿)': (booking.total_amount / 100).toFixed(2),
      'Session Completed': booking.status === 'completed' ? 'Yes' : 'No',
      'Status': booking.status.charAt(0).toUpperCase() + booking.status.slice(1),
      'Special Notes': booking.special_notes || '',
      'Created Date': new Date(booking.created_at).toLocaleDateString('en-GB'),
      'Updated Date': new Date(booking.updated_at).toLocaleDateString('en-GB')
    }));
    const openPlaySheet = XLSX.utils.json_to_sheet(openPlaySheetData);
    XLSX.utils.book_append_sheet(wb, openPlaySheet, 'Open Play Sessions');
  }

  if (adminMaintenanceBookings.length > 0) {
    const adminSheetData = adminMaintenanceBookings.map(booking => ({
      'Booking Reference': booking.booking_ref || '',
      'Type': getBookingTypeDisplay(booking.booking_type),
      'Description': booking.profiles?.full_name || booking.special_notes || 'Admin/Maintenance',
      'Booking Date': new Date(booking.booking_date).toLocaleDateString('en-GB'),
      'Time Slots': formatBookingTime(booking),
      'Court(s)': formatCourtDisplay(booking),
      'Amount (฿)': (booking.total_amount / 100).toFixed(2),
      'Status': booking.status.charAt(0).toUpperCase() + booking.status.slice(1),
      'Special Notes': booking.special_notes || '',
      'Created Date': new Date(booking.created_at).toLocaleDateString('en-GB')
    }));
    const adminSheet = XLSX.utils.json_to_sheet(adminSheetData);
    XLSX.utils.book_append_sheet(wb, adminSheet, 'Admin & Maintenance');
  }

  // Style the sheets (set column widths)
  const mainSheetCols = [
    { wch: 15 }, // Booking Reference
    { wch: 18 }, // Booking Type
    { wch: 18 }, // Source
    { wch: 20 }, // Customer Name
    { wch: 25 }, // Customer Email
    { wch: 15 }, // Phone
    { wch: 12 }, // Booking Date
    { wch: 20 }, // Time Slots
    { wch: 15 }, // Court(s)
    { wch: 10 }, // Player Count
    { wch: 15 }, // Original Amount
    { wch: 15 }, // Discount Amount
    { wch: 15 }, // Final Amount
    { wch: 15 }, // Discount Code
    { wch: 30 }, // Special Notes
    { wch: 12 }, // Status
    { wch: 15 }, // Session Completed
    { wch: 12 }, // Created Date
    { wch: 12 }  // Updated Date
  ];
  mainSheet['!cols'] = mainSheetCols;

  const summarySheetCols = [
    { wch: 25 },
    { wch: 20 }
  ];
  summarySheet['!cols'] = summarySheetCols;

  // Generate filename
  const now = getThailandNow();
  const dateString = formatDateForDatabase(now);
  const timeString = now.toTimeString().substring(0, 5).replace(':', '');
  const statusSuffix = filters?.status && filters.status !== 'all' ? `_${filters.status}` : '';
  const typeSuffix = filters?.bookingTypes && filters.bookingTypes.length > 0 && filters.bookingTypes.length < 5 
    ? `_${filters.bookingTypes.join('-')}` : '';
  const filename = `bookings_export${statusSuffix}${typeSuffix}_${dateString}_${timeString}.xlsx`;

  // Save file
  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbout], { type: 'application/octet-stream' });
  saveAs(blob, filename);

  return {
    totalBookings,
    totalRevenue,
    filename
  };
};