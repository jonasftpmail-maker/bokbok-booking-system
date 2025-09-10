# Phase 1: Database & Core Booking Logic Implementation

## Overview
This phase implements the foundational database changes and core booking logic to support pay-at-venue functionality for outdoor courts (Courts 3 & 5). This establishes the data structures and booking creation logic needed for subsequent phases.

## Context
- **Outdoor Courts**: Court IDs 3 and 5 (Standard type, ฿150/hour)
- **Premium Courts**: Court IDs 1 and 2 (Premium type, ฿200/hour)
- **Business Requirement**: Outdoor courts are pay-at-venue (auto-confirmed), premium courts require advance payment

## Tasks

### Task 1: Database Schema Update
**Objective**: Add `pay_at_venue` as a valid payment method

**Implementation**:
1. Use `mcp__supabase__execute_sql` to check current payment_method constraint:
   ```sql
   SELECT conname, pg_get_constraintdef(oid) 
   FROM pg_constraint 
   WHERE conrelid = 'bookings'::regclass 
   AND conname LIKE '%payment_method%';
   ```

2. Update the payment_method constraint to include `'pay_at_venue'`:
   ```sql
   ALTER TABLE bookings 
   DROP CONSTRAINT IF EXISTS bookings_payment_method_check;
   
   ALTER TABLE bookings 
   ADD CONSTRAINT bookings_payment_method_check 
   CHECK (payment_method = ANY (ARRAY['payment_slip'::text, 'payment_after'::text, 'cash'::text, 'card'::text, 'pay_at_venue'::text]));
   ```

3. Verify the constraint was added successfully

### Task 2: Add Court Type Detection Logic
**File**: `src/components/BookingForm.tsx`
**Location**: Add helper functions near the top of the component (after imports, before the main component)

**Add these helper functions**:
```typescript
// Helper functions for court type detection
const isOutdoorCourt = (courtId: number): boolean => {
  return courtId === 3 || courtId === 5;
};

const isPremiumCourt = (courtId: number): boolean => {
  return courtId === 1 || courtId === 2;
};

const categorizeBookingSlots = (bookingSlots: BookingSlot[]) => {
  const outdoorSlots: BookingSlot[] = [];
  const premiumSlots: BookingSlot[] = [];
  
  bookingSlots.forEach(slot => {
    if (isOutdoorCourt(slot.courtId)) {
      outdoorSlots.push(slot);
    } else if (isPremiumCourt(slot.courtId)) {
      premiumSlots.push(slot);
    }
  });
  
  return { outdoorSlots, premiumSlots };
};
```

### Task 3: Update Booking Creation Logic
**File**: `src/components/BookingForm.tsx`
**Location**: Replace the `handleSubmit` function (lines ~160-283)

**Implementation Requirements**:
1. **Detect booking type** using the new helper functions
2. **Create separate bookings** for outdoor and premium courts when mixed
3. **Set appropriate status and payment_method**:
   - Outdoor courts: `status: 'confirmed'`, `payment_method: 'pay_at_venue'`, `payment_confirmed: true`
   - Premium courts: `status: 'pending'`, `payment_method: 'payment_slip'`, `payment_confirmed: false`
4. **Link related bookings** using the same `booking_group_id`
5. **Handle pricing correctly** for each booking type

**Key Logic Flow**:
```typescript
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!user || courts.length === 0) return;

  // Categorize slots by court type
  const { outdoorSlots, premiumSlots } = categorizeBookingSlots(bookingSlots);
  
  // Validate same-date booking
  // ... existing validation logic ...
  
  setIsSubmitting(true);
  
  try {
    const bookingGroupId = crypto.randomUUID(); // Generate shared group ID
    const createdBookingIds: string[] = [];
    
    // Create outdoor bookings (auto-confirmed)
    if (outdoorSlots.length > 0) {
      // ... create outdoor booking with confirmed status
    }
    
    // Create premium bookings (pending payment)
    if (premiumSlots.length > 0) {
      // ... create premium booking with pending status
    }
    
    setBookingIds(createdBookingIds);
    
    // Determine next step based on booking types
    if (premiumSlots.length > 0) {
      // Has premium courts - show payment flow
      setShowPayment(true);
    } else {
      // Only outdoor courts - skip to success
      onSuccess();
    }
    
  } catch (error) {
    // ... error handling
  }
  
  setIsSubmitting(false);
};
```

### Task 4: Update Amount Calculations
**File**: `src/components/BookingForm.tsx`
**Location**: Update pricing calculations (lines ~121-136)

**Add new calculation logic**:
```typescript
// Calculate amounts separately for outdoor vs premium courts
const { outdoorSlots, premiumSlots } = categorizeBookingSlots(bookingSlots);

// Calculate outdoor amount (for display only)
const outdoorAmount = outdoorSlots.reduce((total, slot) => {
  return total + slot.timeSlots.reduce((slotTotal, timeSlot) => {
    const slotPrice = dynamicPricing[`${slot.courtId}-${timeSlot}`] || 0;
    return slotTotal + slotPrice;
  }, 0);
}, 0);

// Calculate premium amount (for actual payment)
const premiumAmount = premiumSlots.reduce((total, slot) => {
  return total + slot.timeSlots.reduce((slotTotal, timeSlot) => {
    const slotPrice = dynamicPricing[`${slot.courtId}-${timeSlot}`] || 0;
    return slotTotal + slotPrice;
  }, 0);
}, 0);

// Total for display
const originalAmount = outdoorAmount + premiumAmount;
// Amount to charge (only premium courts)
const chargeAmount = premiumAmount;
```

### Task 5: Testing Requirements

**Test Cases to Verify**:

1. **Outdoor-only booking** (Courts 3 or 5):
   - Should create confirmed booking
   - Should skip payment flow
   - Should call `onSuccess()` directly

2. **Premium-only booking** (Courts 1 or 2):
   - Should create pending booking
   - Should show payment flow (existing behavior)
   - Should maintain current functionality

3. **Mixed booking** (Both outdoor and premium courts):
   - Should create two separate bookings
   - Outdoor booking: confirmed status
   - Premium booking: pending status
   - Should show payment flow for premium portion only

**Database Verification**:
```sql
-- Verify bookings were created correctly
SELECT id, court_id, court_ids, status, payment_method, payment_confirmed, total_amount 
FROM bookings 
WHERE booking_group_id = '[test-group-id]'
ORDER BY created_at DESC;
```

## Success Criteria
- [ ] Database accepts `pay_at_venue` payment method
- [ ] Court type detection functions work correctly
- [ ] Outdoor-only bookings are auto-confirmed
- [ ] Premium-only bookings follow existing flow
- [ ] Mixed bookings create separate records with correct statuses
- [ ] No breaking changes to existing booking functionality
- [ ] All test cases pass

## Files Modified
- `src/components/BookingForm.tsx` (core logic)
- Database: `bookings` table constraint (payment_method)

## Next Phase Dependencies
This phase provides the foundation for:
- Phase 2: Payment flow modifications (charging only premium courts)
- Phase 3: UI components (pay-at-venue notifications)
- Phase 4: Admin dashboard indicators

## Notes for Implementation
- Use existing error handling patterns
- Maintain existing toast notifications
- Preserve all existing booking validation logic
- Test thoroughly with known test data (September 24, 2025)
- Use MCP tools for database operations when possible