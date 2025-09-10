# Phase 4: Admin Dashboard Updates - Pay-at-Venue Visual Indicators

## Overview
This phase adds visual indicators and workflow management for pay-at-venue bookings (outdoor courts 3 & 5) in the admin dashboard. Staff need to easily identify which bookings require payment collection at the venue and mark them as paid when collected.

## Context
- **Outdoor Courts**: Court IDs 3 and 5 use `payment_method: 'pay_at_venue'`
- **Current Issue**: No visual distinction for these bookings in admin interface
- **Business Need**: Staff must easily identify and manage on-site payments
- **User Preference**: "Pay at Cafe" messaging, unique standout color

## Research Findings

**Admin Interface Structure:**
- **Main Admin Page**: `src/pages/Admin.tsx` - Contains tabbed interface with bookings as primary tab
- **Bookings Table**: `src/components/admin/BookingsTable.tsx` - Primary location for booking display
- **Badge Components**: Currently using `Badge` from UI components with predefined status colors
- **Current Color Scheme**: Uses standard Tailwind colors - yellow (pending), orange (payment_submitted), green (confirmed), red (cancelled), blue (completed)

**Current Implementation Gaps:**
- No visual distinction for `payment_method: 'pay_at_venue'` bookings
- Admin staff cannot easily identify which bookings need venue payment collection
- No workflow for marking venue payments as collected

## Tasks

### Task 1: Research and Select Unique Color Scheme
**Objective**: Choose a standout color not currently used in the booking status system

**Current Color Analysis**:
- Yellow: `bg-yellow-100 text-yellow-800` (pending status)
- Orange: `bg-orange-100 text-orange-800` (payment_submitted status)
- Green: `bg-green-100 text-green-800` (confirmed status)
- Red: `bg-red-100 text-red-800` (cancelled status)
- Blue: `bg-blue-100 text-blue-800` (completed status)

**Recommended New Colors** (choose one):
1. **Amber**: `bg-amber-100 text-amber-800` (distinct from orange)
2. **Purple**: `bg-purple-100 text-purple-800` (completely unused)
3. **Teal**: `bg-teal-100 text-teal-800` (fresh standout option)

**Implementation**: Document your choice and reasoning for the AI agent to use consistently.

### Task 2: Update Badge Logic for Pay-at-Venue Detection
**File**: `src/components/admin/BookingsTable.tsx`
**Location**: `getStatusBadge` function (around line 110-130)

**Add Pay-at-Venue Detection Logic**:
```typescript
// Add this logic to the getStatusBadge function
const getStatusBadge = (booking: any, originalStatus?: string) => {
  // ... existing logic ...

  // Check for pay-at-venue bookings first
  if (booking.payment_method === 'pay_at_venue') {
    const isLoading = loadingBookings.has(booking.id);
    const hasSuccessAnimation = successAnimations.has(booking.id);
    
    // If venue payment has been collected (new field)
    if (booking.venue_payment_collected) {
      return (
        <Badge className="bg-green-100 text-green-800 flex items-center">
          <CheckCircle className="w-3 h-3 mr-1" />
          Paid at Cafe ✓
        </Badge>
      );
    } else {
      // Use your selected unique color here
      return (
        <Badge className="bg-[SELECTED_COLOR] flex items-center animate-pulse">
          💰 PAY AT CAFE
        </Badge>
      );
    }
  }

  // ... rest of existing status logic ...
};
```

### Task 3: Add Visual Row Highlighting
**File**: `src/components/admin/BookingsTable.tsx`
**Location**: Table row rendering section

**Add Row Highlighting Function**:
```typescript
// Add this helper function near other helper functions
const getRowClassName = (booking: any) => {
  let baseClasses = "hover:bg-gray-50";
  
  // Highlight unpaid venue bookings
  if (booking.payment_method === 'pay_at_venue' && !booking.venue_payment_collected) {
    baseClasses += " bg-amber-50 border-l-4 border-amber-400"; // Adjust color based on Task 1 choice
  }
  
  return baseClasses;
};

// Apply to TableRow components
<TableRow className={getRowClassName(booking)}>
  {/* existing row content */}
</TableRow>
```

### Task 4: Add "Mark as Paid" Action Button
**File**: `src/components/admin/BookingsTable.tsx`
**Location**: Actions column in the table

**Add Mark as Paid Functionality**:
```typescript
// Add this function for handling venue payment collection
const markVenuePaymentCollected = async (bookingId: string) => {
  if (!bookingId) return;
  
  try {
    setLoadingBookings(prev => new Set(prev).add(bookingId));
    
    const { error } = await supabase
      .from('bookings')
      .update({ 
        venue_payment_collected: true,
        venue_payment_timestamp: new Date().toISOString()
      })
      .eq('id', bookingId);

    if (error) throw error;

    // Show success animation
    setSuccessAnimations(prev => new Set(prev).add(bookingId));
    setTimeout(() => {
      setSuccessAnimations(prev => {
        const newSet = new Set(prev);
        newSet.delete(bookingId);
        return newSet;
      });
    }, 2000);

    toast({
      title: "Payment Marked as Collected",
      description: "Venue payment has been successfully recorded.",
    });

    onUpdate(); // Refresh booking data

  } catch (error: any) {
    toast({
      title: "Error",
      description: error.message,
      variant: "destructive",
    });
  } finally {
    setLoadingBookings(prev => {
      const newSet = new Set(prev);
      newSet.delete(bookingId);
      return newSet;
    });
  }
};

// Add button in the actions section
{booking.payment_method === 'pay_at_venue' && !booking.venue_payment_collected && (
  <Button 
    size="sm" 
    onClick={() => markVenuePaymentCollected(booking.id)}
    className="bg-amber-600 hover:bg-amber-700 text-xs px-2"
    title="Mark venue payment as collected"
    disabled={loadingBookings.has(booking.id)}
  >
    {loadingBookings.has(booking.id) ? (
      <Loader2 className="w-3 h-3 animate-spin" />
    ) : (
      <>💰 Mark Paid</>
    )}
  </Button>
)}
```

### Task 5: Database Schema Update (if needed)
**Objective**: Add fields to track venue payment collection

**Check Current Schema**:
```sql
-- Check if venue payment tracking fields exist
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'bookings' 
  AND column_name IN ('venue_payment_collected', 'venue_payment_timestamp');
```

**Add Fields if Missing**:
```sql
-- Add venue payment tracking fields
ALTER TABLE bookings 
ADD COLUMN IF NOT EXISTS venue_payment_collected BOOLEAN DEFAULT FALSE;

ALTER TABLE bookings 
ADD COLUMN IF NOT EXISTS venue_payment_timestamp TIMESTAMPTZ;
```

### Task 6: Visual Design Implementation Options
**Choose and implement ONE of these visual approaches:**

**Option A: Badge-Only Approach**
- Prominent amber badge with "PAY AT CAFE" text
- Pulsing animation for attention
- Money emoji or icon
- Least intrusive, focuses on status badge

**Option B: Row Highlighting Approach**
- Subtle amber background tint for entire booking row
- Left border accent color
- Badge remains but row stands out
- More prominent visual cue

**Option C: Combined Approach** (Recommended)
- Both prominent badge AND row highlighting
- Multiple visual cues for maximum visibility
- Most effective for busy admin interfaces

### Task 7: Add Admin Filter Option (Optional Enhancement)
**File**: `src/components/admin/BookingsTable.tsx`
**Location**: Filter controls section

**Add Venue Payment Filter**:
```typescript
// Add to filter state
const [venuePaymentFilter, setVenuePaymentFilter] = useState('all');

// Add filter option in the UI
<Select value={venuePaymentFilter} onValueChange={setVenuePaymentFilter}>
  <SelectTrigger className="w-[200px]">
    <SelectValue placeholder="Venue Payment" />
  </SelectTrigger>
  <SelectContent>
    <SelectItem value="all">All Bookings</SelectItem>
    <SelectItem value="needs_collection">Needs Payment Collection</SelectItem>
    <SelectItem value="collected">Payment Collected</SelectItem>
  </SelectContent>
</Select>

// Update filtering logic in useMemo
const filteredBookings = useMemo(() => {
  return bookings.filter(booking => {
    // ... existing filters ...
    
    // Venue payment filter
    if (venuePaymentFilter !== 'all') {
      if (venuePaymentFilter === 'needs_collection') {
        return booking.payment_method === 'pay_at_venue' && !booking.venue_payment_collected;
      } else if (venuePaymentFilter === 'collected') {
        return booking.payment_method === 'pay_at_venue' && booking.venue_payment_collected;
      }
    }
    
    return true;
  });
}, [bookings, /* other filter dependencies */, venuePaymentFilter]);
```

## Testing Requirements

### Visual Testing
- [ ] Pay-at-venue bookings stand out clearly from other bookings
- [ ] Selected color has good contrast and readability
- [ ] Mobile responsive design maintained
- [ ] Animation effects work smoothly without being distracting

### Functional Testing  
- [ ] "Mark as Paid" button appears only for appropriate bookings
- [ ] Clicking "Mark as Paid" updates database correctly
- [ ] Success feedback appears after marking as paid
- [ ] Loading states work correctly
- [ ] Error handling works for failed updates

### Database Testing
```sql
-- Test venue payment tracking
SELECT id, payment_method, venue_payment_collected, venue_payment_timestamp 
FROM bookings 
WHERE payment_method = 'pay_at_venue' 
ORDER BY created_at DESC 
LIMIT 10;
```

### Integration Testing
- [ ] Booking updates trigger real-time refresh in admin interface
- [ ] Filter options work correctly with new fields
- [ ] Export functionality includes new venue payment fields

## Success Criteria
- [ ] Pay-at-venue bookings are visually distinct with unique color scheme
- [ ] Staff can easily identify unpaid venue bookings at a glance
- [ ] "Mark as Paid" workflow functions reliably
- [ ] Visual changes don't break existing booking display functionality
- [ ] Mobile admin interface remains fully functional
- [ ] Color scheme remains accessible (WCAG compliance)
- [ ] Performance impact is minimal

## Files to Modify
- **Primary**: `src/components/admin/BookingsTable.tsx` (main implementation)
- **Database**: Add venue payment tracking fields if needed
- **Optional**: Add filter enhancements
- **Optional**: Update export functionality to include venue payment status

## Notes for Implementation
- Test thoroughly with existing pay-at-venue bookings from Courts 3 & 5
- Ensure changes are backwards compatible with existing booking records
- Use the database query tools (MCP functions) to verify data structure
- Follow existing code patterns for state management and error handling
- Maintain the existing real-time subscription functionality

## Expected Outcome
Admin staff will have a clear, efficient workflow for managing venue payments:
1. **Identification**: Easily spot unpaid venue bookings with prominent visual indicators
2. **Action**: One-click "Mark as Paid" button when collecting payment
3. **Confirmation**: Clear visual feedback when payment is recorded
4. **Filtering**: Optional ability to focus on venue payment tasks

This completes the pay-at-venue system by giving staff the visual and workflow tools they need to efficiently manage on-site payments.