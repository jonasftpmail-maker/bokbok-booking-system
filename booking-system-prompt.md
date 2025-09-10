# Court/Resource Booking System Implementation Prompt

## System Overview
Create a comprehensive court/resource booking system with payment verification, admin management, and real-time availability tracking. The system should handle the complete booking lifecycle from slot selection to confirmation with payment proof upload.

## Core Database Schema Requirements

### Tables Needed:
```sql
-- Courts/Resources table
courts (id, name, type, price_per_hour, features[], available, created_at)

-- Bookings table
bookings (
  id, user_id, court_id, booking_date, time_slot, duration_hours,
  total_amount, booking_ref, booking_type, payment_method, status,
  payment_slip_url, discount_code, discount_amount, special_notes,
  payment_confirmed, verification_response, is_multi_slot_booking,
  time_slots[], court_ids[], player_count, created_at, updated_at
)

-- User profiles
profiles (id, email, full_name, phone, created_at, updated_at)

-- User roles
user_roles (id, user_id, role, created_at, updated_at)

-- Pricing rules
court_pricing_rules (
  id, court_id, start_time, end_time, price_per_hour,
  days_of_week[], active, created_at, updated_at
)

-- Discount codes
discount_codes (
  id, code, discount_type, discount_value, min_amount,
  max_uses, current_uses, active, valid_from, valid_until,
  description, created_at, updated_at
)

-- System settings
system_settings (id, setting_key, setting_value, setting_type, description)

-- Notification emails
notification_emails (id, email, name, active, created_at, updated_at)
```

### Status Management:
- **Booking Statuses**: 'pending', 'confirmed', 'cancelled', 'completed'
- **Payment Methods**: 'payment_slip', 'stripe', 'cash'
- **User Roles**: 'user', 'admin'
- **Discount Types**: 'percentage', 'fixed_amount'

## Complete Booking Flow Implementation

### 1. Slot Selection & Availability
- **Real-time availability grid** showing available/booked slots
- **Multi-court support** with different pricing per court
- **Time-based pricing rules** (peak/off-peak hours)
- **Date restrictions** (booking advance limits, blackout dates)
- **Multi-slot booking** capability for consecutive time slots

### 2. Booking Creation Process
```javascript
// Booking flow steps:
1. Select court(s) and time slot(s)
2. Calculate pricing (base + rules + discounts)
3. Create pending booking record
4. Generate unique booking reference
5. Show payment instructions
6. Require payment proof upload
7. Admin verification process
8. Final confirmation
```

### 3. Payment & Verification System
- **QR code payment display** with banking details
- **Payment slip upload** with image optimization
- **Admin verification interface** for payment confirmation
- **Automatic booking expiry** (15-minute timeout for incomplete bookings)
- **Double-booking prevention** through slot locking

### 4. Status Management & Notifications
- **3-tier status system**: Reserved → Under Review → Confirmed
- **Real-time admin notifications** (LINE webhook integration)
- **Email notifications** for booking confirmations
- **Automated cleanup** of expired pending bookings

## Critical UX Requirements

### User Experience Priorities:
1. **Mobile-first responsive design** - primary booking interface
2. **Clear status communication** - no confusion about booking completion
3. **Sequential flow enforcement** - prevent skipping payment proof upload
4. **Visual feedback** - loading states, progress indicators, success/error messages
5. **Recovery mechanisms** - ability to complete abandoned bookings

### Key UI Components Needed:
```javascript
- BookingCalendar (date selection with availability)
- AvailabilityGrid (time slot selection)
- CourtSelector (multi-court selection)
- BookingForm (customer details, player count)
- QRPayment (payment instructions display)
- PaymentSlipUpload (image upload with validation)
- BookingConfirmation (status display with actions)
- DiscountCodeInput (code validation and application)
```

## Admin Management Features

### Admin Dashboard Requirements:
- **Bookings management** with filtering, search, bulk operations
- **Payment verification interface** with image viewer
- **Court management** (pricing, availability, features)
- **User role management** and customer profiles
- **Analytics and reporting** (revenue, usage patterns)
- **System settings** (booking rules, limits, notifications)
- **Discount code management** with usage tracking

### Admin Workflows:
1. **Booking verification** - approve/reject payments
2. **Conflict resolution** - handle double-booking issues  
3. **Customer support** - modify/cancel bookings
4. **Financial tracking** - revenue reports, discount usage
5. **System monitoring** - user activity, system health

## Backend Integration Requirements

### Edge Functions Needed:
```javascript
// Core booking functions
- cleanup-expired-bookings (automated cleanup)
- send-booking-notification (admin alerts)
- verify-payment-slip (payment processing)
- get-court-data (availability + pricing)
- update-booking-status (status management)

// Communication functions  
- send-confirmation-email (customer notifications)
- line-webhook (admin chat integration)
- trigger-notification (manual notification testing)
```

### Database Functions:
```sql
-- Utility functions
generate_booking_ref() -- unique reference generation
get_court_price(court_id, time, day_of_week) -- dynamic pricing
update_booking_status_to_completed() -- automated status updates
cleanup_on_booking_insert() -- trigger-based cleanup
```

### Storage Integration:
- **Payment slip storage** with public bucket access
- **Image optimization** for uploaded payment proofs
- **Secure file handling** with proper access controls

## Business Logic & Constraints

### Booking Rules:
- **Advance booking limits** (configurable days ahead)
- **Minimum booking duration** (typically 1 hour)
- **Maximum booking duration** (prevent excessive bookings)
- **Same-day booking restrictions** (cutoff times)
- **User booking limits** (prevent spam/hoarding)

### Pricing Logic:
```javascript
// Pricing calculation priority:
1. Check for time-based pricing rules (court + time + day)
2. Apply base court price if no rules match
3. Calculate total for multiple slots/courts
4. Apply discount codes (percentage or fixed amount)
5. Validate minimum amounts for discounts
```

### Operational Features:
- **Automatic booking completion** when time slot ends
- **Refund management** with reason tracking
- **Booking modifications** (reschedule, extend, cancel)
- **Waitlist functionality** for popular slots
- **Recurring booking support** for regular customers

## Security & Performance

### Security Requirements:
- **Row Level Security (RLS)** on all tables
- **User isolation** - users see only their data
- **Admin role protection** with proper authentication
- **Payment data security** with audit trails
- **API rate limiting** to prevent abuse

### Performance Optimization:
- **Lazy loading** for availability grids
- **Caching strategies** for court data and pricing
- **Optimized queries** with proper indexing
- **Image compression** for payment slips
- **Real-time updates** without page refreshes

### Scalability Considerations:
- **Database connection pooling**
- **Edge function optimization**
- **CDN integration** for static assets  
- **Monitoring and alerting** for system health
- **Backup and recovery** procedures

## Implementation Success Criteria

### User Flow Validation:
✅ Users can complete bookings without confusion about status
✅ Payment proof upload is mandatory and clearly communicated
✅ Mobile experience is smooth and intuitive
✅ Error states are handled gracefully with recovery options
✅ Booking confirmation is unambiguous and actionable

### Admin Efficiency:
✅ Admins receive immediate notifications for new bookings
✅ Payment verification is streamlined with bulk operations
✅ System prevents double-bookings through proper slot locking
✅ Reporting provides actionable business insights
✅ Customer support tools enable quick issue resolution

### System Reliability:
✅ Automated cleanup prevents abandoned booking accumulation
✅ Real-time availability prevents booking conflicts
✅ Payment tracking provides complete audit trail
✅ Error handling maintains system stability
✅ Performance scales with user growth

### Mobile Experience:
✅ Touch-friendly interface optimized for phones
✅ Fast loading times on mobile networks
✅ Offline capability for viewing existing bookings
✅ Camera integration for payment slip upload
✅ Push notifications for booking status updates

### Data Accuracy:
✅ Financial reports match actual transactions
✅ Availability data reflects real booking status  
✅ User data is properly isolated and secured
✅ Audit trails enable transaction tracking
✅ Integration points maintain data consistency

---

## Technical Stack Recommendations
- **Frontend**: React + TypeScript + Tailwind CSS
- **Backend**: Supabase (Database + Auth + Storage + Edge Functions)
- **Payments**: QR code + manual verification (or Stripe integration)
- **Notifications**: Email (Resend) + Chat (LINE/Slack webhooks)
- **File Storage**: Supabase Storage with image optimization
- **Real-time**: Supabase real-time subscriptions
- **Mobile**: Progressive Web App (PWA) capabilities