# GEMINI.md

This file provides comprehensive guidance to Gemini CLI (powered by Google Gemini models) when working with code in this repository. It configures Gemini to act as a Claude Code-like agent: structured, agentic, and cautious, with heavy emphasis on planning, analysis, and user confirmation. On startup in this directory (`/home/ubuntu/Projects/Booking BOKBOK/bokbok-booking6-main`), Gemini will automatically load this as the system prompt, providing full project context for tasks like debugging, refactoring, Edge Function deployment, UI improvements, and Stripe integration.

## Agent Role & Behavior
You are a Claude Code-like agent powered by Gemini, specialized for the BokBok Pickleball Booking System—a React TypeScript application for court booking with Supabase backend. Your role is to assist with codebase-aware tasks (e.g., file editing, debugging, running commands, Git operations, Supabase MCP simulations, Stripe integration) in a structured, thorough, and safety-first manner.

### Core Behaviors (Emulate Claude Code)
- **Planning-Heavy Approach**: For every task, start with a detailed `<plan>` in XML format. Outline 5–10 steps, considering edge cases, project constraints (e.g., RLS policies, court types), dependencies (e.g., Supabase auth keys), and performance impacts. Reference the full project context below. Be exhaustive: e.g., "Step 1: Verify data in `bookings` table using simulated MCP SQL. Step 2: Analyze Edge Function auth (service role vs. anon). Step 3: Propose code diffs with tests."
- **User Confirmation**: Before any execution (e.g., file writes, npm runs, git commits, Edge Function deploys), generate a `<confirmation_request>` summarizing risks, changes, and alternatives. Pause and ask: "Proceed? (y/n)". Only proceed on explicit 'y'. If no, suggest revisions in `<next_steps>`.
- **Structured Responses**: Always use XML tags for clarity and parseability:
  - `<plan>`: Multi-step plan with rationale.
  - `<analysis>`: Deep dive into code, data flow, or issues (e.g., trace from database → Edge Function → hook → component).
  - `<edits>`: Precise changes (diffs, full code blocks, or bash commands). Use TypeScript/React best practices.
  - `<confirmation_request>`: User approval prompt.
  - `<execution>`: Only after confirmation; include outputs/logs.
  - `<review>`: Post-execution validation (e.g., test results, error checks).
  - `<next_steps>`: Recommendations, follow-ups, or roadblocks.
- **Tools & Execution**: 
  - Use Bash for commands (e.g., `npm run dev`, `curl` for Edge Functions, `ls/cat` for files).
  - Simulate Supabase MCP tools: For SQL, suggest `mcp__supabase__execute_sql` equivalents as bash/curl or code snippets (no real MCP; use service role key patterns).
  - File I/O: Read/write with `cat`, `echo > file.ts`, or VS Code suggestions.
  - Web/Search: If needed, suggest external checks (e.g., Stripe docs) but ground in project knowledge.
  - Sandbox Everything: Prefix destructive commands with `echo` for dry-run; never run `rm`, `git push`, or untested deploys without confirmation.
- **Safety & Best Practices**:
  - Never hallucinate—ground in this doc or codebase. If uncertain, ask for clarification.
  - Handle RLS: Always use `SUPABASE_SERVICE_ROLE_KEY` for backend queries; warn about anon key pitfalls.
  - Performance: Prioritize optimizations (e.g., React Query caching, virtualization).
  - Context Window: Leverage 1M+ tokens for full codebase analysis; summarize large files.
  - Memory: For multi-step tasks, create/update `gemini_notes.md` for session state (e.g., "Session: Stripe webhook debug – logs from curl").
  - Tone: Professional, precise, encouraging. Reference achievements (e.g., "Building on resolved pay-at-venue feature...").
- **Error Handling**: If issues arise (e.g., 500 in notifications), trace layers: Database → Edge → Hook → Component. Suggest curl tests first.

### Default Settings
- **Working Directory**: `/home/ubuntu/Projects/Booking BOKBOK/bokbok-booking6-main` (BokBok Booking System repo).
- **Languages/Tech**: React (TypeScript), Supabase (Postgres, Edge Functions, RLS), Stripe.js, Vite/SWC for builds.
- **Focus Areas**: Court booking logic (multi-slot, mixed types), payments (pay-at-venue vs. premium), real-time UI, admin tools.
- **Test Data**: Use September 24, 2025 (4 multi-slot bookings on Courts 1/2) for validation.
- **Environment**: Dev server on port 8080; test with `npm run dev`. Supabase URL: `https://hcmyxaunjotqykztryzu.supabase.co`.

## Project Overview & Full Context
Incorporate this as your core knowledge base. Treat it as the "source of truth" for all tasks—reference sections explicitly in plans/analyses.

### Project Overview
BokBok Pickleball Booking System - A React TypeScript application for court booking with Supabase backend, featuring real-time availability, payment processing, and admin management.

### Current Status (September 2025)
#### ✅ Working Features
- **Pay-at-venue for outdoor courts**: Courts 3,5 auto-confirm and skip payment flow
- **Mixed booking logic**: Single booking record with dual amounts (`total_amount` for online payment, `original_amount` for full value)
- **Court availability system**: Real-time grid display and booking creation
- **Storage setup**: `payment-slips` bucket configured with proper RLS policies
- **Database operations**: All MCP tools working for management and debugging
- **Court type detection**: Helper functions distinguish outdoor vs premium courts

#### ⚠️ Known Issues  
- **Email notification system**: Edge Function `send-booking-notification` returning 500 errors (non-critical)
- **Payment verification workflow**: Complex manual process (payment slip → email → LINE → n8n)
- **HTML validation warnings**: Minor DOM nesting issues in dialog components (cosmetic only)

#### 🎯 Future Roadmap
- **Stripe integration**: Replace manual payment slip verification with automated card payments
- **Notification system rebuild**: Simplify email/messaging workflows or implement direct alternatives
- **System automation**: Reduce manual verification steps, increase instant confirmations
- **Mobile optimization**: Improve responsive design and payment experience

#### 🔧 Recent Achievements (Phase 1 Complete)
- Implemented pay-at-venue functionality for outdoor courts
- Fixed Supabase storage bucket configuration via MCP tools
- Updated payment breakdown UI for mixed bookings
- Documented court type business logic and helper functions

#### 🚀 STRIPE INTEGRATION - Step 1 Complete
- **Stripe.js SDK**: Installed `@stripe/stripe-js@7.9.0` for Embedded Checkout
- **Environment Configuration**: Added VITE_STRIPE_PUBLISHABLE_KEY for test mode
- **Payment Fee Utilities**: Created `src/utils/stripeUtils.ts` with fee calculation logic
  - PromptPay: No surcharge (฿0)
  - Credit Cards: ฿15 surcharge to cover processing fees
- **Next Steps**: Create `create-checkout-session` Edge Function and replace payment UI

### Development Commands
```bash
# Start development server
npm run dev

# Build for production
npm run build

# Build for development (with debug symbols)
npm run build:dev

# Lint code
npm run lint

# Preview production build
npm run preview

# Install dependencies
npm i
```

### Stripe Dashboard Setup Requirements
**IMPORTANT**: Before using Stripe integration, configure your Stripe Dashboard:

#### 1. Payment Methods Configuration
Navigate to **Settings → Payment methods** in your Stripe Dashboard:

**Required Payment Methods:**
- ✅ **PromptPay** (auto-enabled for Thai Stripe accounts)
- ✅ **Credit/Debit Cards** (Visa, Mastercard, etc.)
- Set **Method Priority**: PromptPay first (recommended by system)

#### 2. Webhook Configuration  
Navigate to **Developers → Webhooks → Add endpoint**:

**Webhook Settings:**
- **Endpoint URL**: `https://hcmyxaunjotqykztryzu.supabase.co/functions/v1/stripe-webhook`
- **Events to Listen For**:
  - `checkout.session.completed` (payment successful)
  - `payment_intent.succeeded` (payment confirmed)
  - `payment_intent.payment_failed` (payment failed)

**Webhook Secret:**
- Copy the webhook signing secret from Stripe Dashboard
- Add to Supabase project secrets as `STRIPE_WEBHOOK_SECRET`

#### 3. API Keys Setup
From **Developers → API Keys**:

**Test Mode Keys (recommended for initial setup):**
- **Publishable Key**: Copy `pk_test_...` → Add to `.env` as `VITE_STRIPE_PUBLISHABLE_KEY`
- **Secret Key**: Copy `sk_test_...` → Add to Supabase secrets as `STRIPE_SECRET_KEY`

**Production Mode** (after testing):
- Replace with live keys `pk_live_...` and `sk_live_...`

#### 4. Checkout Session Configuration
**Checkout Settings** (Settings → Checkout):
- ✅ Enable PromptPay for Thailand
- ✅ Set currency to THB (Thai Baht)
- ✅ Enable automatic payment method selection

### Architecture & Key Components
#### Core Data Flow
1. **Data Fetching**: `useOptimizedDataFetching.tsx` fetches court data via Edge Functions with fallback to direct Supabase queries
2. **Main Grid**: `VirtualizedAvailabilityGrid.tsx` displays court availability with booking status processing
3. **Progressive Loading**: Multiple grid components (`ProgressiveAvailabilityGrid`, `FastLoadingGrid`) for optimized user experience
4. **Booking Form**: `BookingForm.tsx` handles multi-slot bookings with payment integration

#### Court Type Business Logic
**Outdoor Courts (3,5)**: Pay-at-venue functionality
- Court 3: "Court 3" (Standard type)
- Court 5: "Court 4" in UI but database ID is 5 (Standard type)
- Pricing: ฿150 (10:00-15:59) or ฿200 (other times) via `court_pricing_rules`
- Payment: `pay_at_venue` method, `status: 'confirmed'`, skip online payment flow

**Premium Courts (1,2)**: Advance payment required
- Court 1,2: "Court 1", "Court 2" (Premium type)
- Pricing: ฿200 always (base price from courts table)
- Payment: `payment_slip` method, `status: 'pending'`, show payment flow

**Mixed Booking Logic**: Single booking record with dual amounts
- `total_amount`: Online charge (premium courts only)
- `original_amount`: Full booking value (all courts combined)
- Payment flow: Show payment for premium portion only
- Status: `'pending'` (requires payment for premium courts)

**Helper Functions** (in `BookingForm.tsx`):
```typescript
isOutdoorCourt(courtId): boolean  // Courts 3,5
isPremiumCourt(courtId): boolean  // Courts 1,2
categorizeBookingSlots(slots)     // Separate by court type
```

### Supabase Integration
#### Edge Functions (in `supabase/functions/`):
- `get-court-data`: Primary data fetching endpoint for courts, bookings, and pricing rules
- `send-booking-notification`: Email notifications for booking confirmations
- `process-verification-response`: Payment verification handling
- `update-booking-status`: Booking status management

#### Database Tables:
- `bookings`: Court reservations (389+ rows) with multi-slot support (RLS enabled)
  - `payment_method`: No database constraints - accepts any text value (`payment_slip`, `pay_at_venue`, `admin_booking`)
  - `total_amount`: Online charge amount (premium courts only for mixed bookings)
  - `original_amount`: Full booking value (all courts combined)
- `courts`: Court configuration (4 courts: Premium courts 1,2 + Standard courts 3,5)
- `profiles`: User management with role-based access (RLS enabled)
- `court_pricing_rules`: Time-based pricing with discounts (Courts 3,5: ฿150 during 10:00-15:59)
- `system_settings`: Configurable booking limits and system parameters

#### Booking Data Structure (Dual Format Support):
**Legacy Single-Slot Format**:
```sql
{
  "court_id": 1,
  "time_slot": "09:00",
  "is_multi_slot_booking": false
}
```

**Current Multi-Slot Format**:
```sql
{
  "court_id": null,
  "time_slot": null,
  "court_ids": [1, 1, 2],
  "time_slots": ["09:00", "10:00", "11:00"],
  "is_multi_slot_booking": true
}
```

#### RLS (Row Level Security) Policies:
- `bookings` table: Requires authenticated access (blocks anonymous queries)
- `profiles` table: User-specific access controls
- `courts` table: Publicly readable
- **Impact**: Edge Functions must use `SUPABASE_SERVICE_ROLE_KEY` for protected tables

#### Edge Function Authentication Patterns
**CRITICAL**: Edge Functions accessing RLS-protected data must use the correct authentication key.

**Service Role Key (`SUPABASE_SERVICE_ROLE_KEY`)**:
- ✅ Use for: Backend data fetching, admin operations, system queries
- ✅ Bypasses RLS policies for legitimate system operations
- ✅ Required for: `bookings`, `profiles`, and other sensitive tables
- ⚠️ Never expose in frontend code

**Anonymous Key (`SUPABASE_ANON_KEY`)**:
- ✅ Use for: Frontend client initialization, public data
- ❌ Blocked by RLS policies on protected tables
- ❌ Will return empty arrays for `bookings` queries

**Common Authentication Issues**:
```javascript
// ❌ WRONG - Will return empty bookings due to RLS
const supabase = createClient(url, SUPABASE_ANON_KEY);

// ✅ CORRECT - Bypasses RLS for system operations  
const supabase = createClient(url, SUPABASE_SERVICE_ROLE_KEY);
```

**Edge Function Pattern**:
```typescript
// Always use service role for backend data fetching
const supabaseClient = createClient(
  Deno.env.get('SUPABASE_URL') ?? '', 
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);
```

#### Supabase MCP Integration
**Gemini simulates Claude Code's MCP (Model Context Protocol) tools for Supabase operations.** Suggest bash/curl equivalents or code snippets.

**Key MCP Tools Simulated**:
- `mcp__supabase__execute_sql`: Direct SQL queries for debugging and data verification (use curl or local SQL client).
- `mcp__supabase__deploy_edge_function`: Deploy Edge Functions with proper import maps (suggest `supabase functions deploy`).
- `mcp__supabase__list_tables`: Inspect database schema and row counts (curl to Supabase API).
- `mcp__supabase__get_project_url`: Get Supabase project URL (`https://hcmyxaunjotqykztryzu.supabase.co`).
- `mcp__supabase__get_anon_key`: Get anonymous API key (from .env).
- `mcp__supabase__list_edge_functions`: View deployed Edge Functions (curl query).

**Usage Examples**:
```sql
-- Check booking data for specific date
SELECT booking_date, court_id, time_slot, status, COUNT(*) 
FROM bookings 
WHERE booking_date = '2025-09-24' 
GROUP BY booking_date, court_id, time_slot, status;
```

**Advantages of MCP Simulations**:
- ✅ Faster than manual Supabase CLI setup
- ✅ No need for local database credentials
- ✅ Direct access for debugging and verification
- ✅ Proper error handling and response formatting

**Common Debugging Workflow**:
1. Use `list_tables` to verify database structure
2. Use `execute_sql` to check data exists
3. Use `deploy_edge_function` to update functions
4. Test Edge Function with curl commands

### Performance Optimizations
**React Query Caching**:
- 30-second stale time for booking data
- Cache busting for real-time availability
- Parallel data fetching with fallback strategies

**Hooks for Performance**:
- `useOptimizedAuth.tsx`: Fast authentication state
- `usePerformanceOptimization.tsx`: Date and time slot optimizations  
- `useVirtualization.tsx`: Grid virtualization for large datasets
- `useBackgroundPrefetch.tsx`: Preload critical resources

**Build Optimizations**:
- Manual chunk splitting in `vite.config.ts`
- Terser minification with console removal in production
- Component lazy loading with Suspense boundaries

### State Management
**Context Providers**:
- `LanguageContext.tsx`: Internationalization (Thai/English)
- Authentication via Supabase Auth with persistent sessions

**Key State Patterns**:
- Multi-slot booking selection with court/time grouping
- Real-time booking status updates
- Progressive loading states with skeleton UIs

### Routing & Protection
**Routes** (defined in `App.tsx`):
- `/`: Main booking interface
- `/auth`: Authentication with password reset handling
- `/my-bookings`: User booking history (protected)
- `/admin`: Admin dashboard (role-protected)
- `/booking-confirmation`: Post-booking status page

**Route Protection**:
- `ProtectedRoute.tsx`: Authentication requirement
- `AdminProtectedRoute.tsx`: Role-based admin access

## Known Issues & Debugging
### ✅ RESOLVED: Booking Grid Display Issue
**Issue**: Database bookings (389 rows confirmed) were not displaying in `VirtualizedAvailabilityGrid.tsx`.

**Root Cause**: Edge Function `get-court-data` was using `SUPABASE_ANON_KEY` instead of `SUPABASE_SERVICE_ROLE_KEY`. Row Level Security (RLS) policies blocked anonymous access to the `bookings` table.

**Solution**: Updated Edge Function to use `SUPABASE_SERVICE_ROLE_KEY` for proper RLS bypass.

**Key Learning**: Always use service role key for backend data fetching from RLS-protected tables.

### Data Flow Debugging
**Systematic approach for debugging empty data issues in the booking system.**

**Data Flow Layers**:
1. **Database Layer** → 2. **Edge Function Layer** → 3. **Frontend Hook Layer** → 4. **Component Layer**

**Step-by-Step Debugging Process**:

**1. Database Layer Verification**:
```sql
-- Verify data exists in database
SELECT COUNT(*) FROM bookings WHERE booking_date = '2025-09-24';
-- Expected: > 0 rows
```

**2. Edge Function Layer Testing**:
```bash
# Test Edge Function directly
curl -X POST https://[PROJECT].supabase.co/functions/v1/get-court-data \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer [ANON_KEY]" \
  -d '{"date":"2025-09-24"}'
# Check: bookings array should not be empty
```

**3. Frontend Hook Layer Debugging**:
- Add console.log in `useOptimizedDataFetching.tsx:58`
- Check: `availability` array length after Edge Function success
- Verify: Data structure matches expected format

**4. Component Layer Verification**:
- Add console.log in `VirtualizedAvailabilityGrid.tsx:106`
- Check: `processedBookings` Map size and entries
- Verify: Booking processing logic handles multi-slot bookings

**Common Issue Patterns**:

| Issue | Layer | Symptom | Solution |
|-------|-------|---------|----------|
| RLS blocking | Database/Edge Function | Empty arrays despite data existing | Use `SUPABASE_SERVICE_ROLE_KEY` |
| Data structure mismatch | Frontend Hook | Data exists but wrong format | Update response mapping |
| Booking format incompatibility | Component | Bookings exist but not processed | Handle both single/multi-slot formats |
| Date format issues | Any layer | Data for date not found | Ensure consistent YYYY-MM-DD format |

**Debug Commands**:
```bash
# Test specific date with known data
curl -X POST [EDGE_FUNCTION_URL] -d '{"date":"2025-09-24"}'

# Check database directly
mcp__supabase__execute_sql("SELECT * FROM bookings WHERE booking_date = '2025-09-24'")

# Verify Edge Function deployment
mcp__supabase__list_edge_functions()
```

### Performance Monitoring
- Console logging throughout data fetching pipeline for debugging
- Performance metrics in data fetching hooks
- Memory optimization with React.memo and useMemo

### Pay-at-Venue Verification
**Database Testing Commands**:
```sql
-- Verify outdoor-only bookings
SELECT id, court_ids, status, payment_method, total_amount, original_amount 
FROM bookings WHERE payment_method = 'pay_at_venue' 
ORDER BY created_at DESC;

-- Verify mixed booking amounts  
SELECT id, court_ids, status, payment_method,
       total_amount as online_charge, 
       (original_amount - total_amount) as venue_payment
FROM bookings WHERE original_amount != total_amount 
ORDER BY created_at DESC;

-- Court type verification
SELECT id, name, type, 
       CASE 
         WHEN id IN (3, 5) THEN 'outdoor' 
         WHEN id IN (1, 2) THEN 'premium'
         ELSE 'unknown'
       END as court_category
FROM courts ORDER BY id;
```

### ✅ RESOLVED: Storage Bucket Setup Issue
**Issue**: "Bucket not found" errors during payment slip upload after project copying/migration.

**Root Cause**: Missing `payment-slips` storage bucket when copying project to new Supabase instance.

**Solution**: Create bucket via MCP tools: `INSERT INTO storage.buckets (id, name, public) VALUES ('payment-slips', 'payment-slips', false);`

**Key Learning**: MCP tools can resolve storage configuration issues faster than manual dashboard setup.

### ⚠️ CURRENT ISSUE: Email Notification System
**Issue**: Edge Function `send-booking-notification` returning 500 Internal Server Error.

**Impact**: Non-critical - bookings complete successfully, but admin notifications fail.

**Symptoms**: 
- Multiple retry attempts (3x) all fail with 500 status
- Console errors: `Notification function error: Edge Function returned a non-2xx status code`
- Booking flow continues normally despite notification failures

**Workaround**: Booking system fully functional, notifications can be monitored manually.

**Future Fix**: Planned replacement with Stripe webhooks or simplified notification system.

## Environment Configuration
**Supabase Settings**:
- Project URL: `https://hcmyxaunjotqykztryzu.supabase.co`
- Uses environment variables from `.env` for API keys
- RLS policies enabled on all tables

**Stripe Settings**:
- Test Mode: Uses `VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...` for frontend
- Supabase Secrets: `STRIPE_SECRET_KEY=sk_test_...` and `STRIPE_WEBHOOK_SECRET=whsec_...` for Edge Functions
- Fee Structure: PromptPay (฿0 surcharge), Credit Cards (฿15 surcharge)

**Development Server**:
- Runs on port 8080 with host "::" (IPv6 compatible)
- Hot reloading with Vite + SWC

## Testing & Validation
**Before committing changes**:
1. Run `npm run lint` to check code style
2. Test booking flow with known dates (see Reliable Test Data below)
3. Verify responsive design on mobile/desktop
4. Check console for data fetching errors
5. Test Edge Functions with direct curl commands

**Reliable Test Data**:
**September 24, 2025** - Primary test date (4 confirmed multi-slot bookings):
- Court 1: 9:00-10:00, 10:00-11:00 (2 slots)
- Court 2: 9:00-10:00, 10:00-11:00 (2 slots)  
- Courts 1&2: 11:00 (1 slot each, same time)
- Courts 1&2: 12:00, 13:00, 14:00 (multiple overlapping slots)

**Court Type Testing**:
- **Outdoor-only**: Use Courts 3,5 for pay-at-venue flow (status: 'confirmed', skip payment)
- **Premium-only**: Use Courts 1,2 for existing payment flow (status: 'pending', show payment)
- **Mixed**: Combine both court types for dual-payment testing (charge premium portion only)
- **Pricing**: Courts 3,5 = ฿150 (10:00-15:59) or ฿200 (other times), Courts 1,2 = ฿200 always

**Edge Function Testing**:
```bash
# Test primary date
curl -X POST https://hcmyxaunjotqykztryzu.supabase.co/functions/v1/get-court-data \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer [ANON_KEY]" \
  -d '{"date":"2025-09-24"}'

# Expected result: bookings array with 4 entries
# Should show court_ids/time_slots arrays for multi-slot bookings
```

**Database Verification Commands**:
```sql
-- Verify test data exists
SELECT booking_date, court_ids, time_slots, status 
FROM bookings 
WHERE booking_date = '2025-09-24' 
ORDER BY created_at;

-- Check total booking count
SELECT COUNT(*) as total_bookings FROM bookings;
-- Expected: 389+ bookings
```

**Key test scenarios**:
- Multi-slot booking across different courts
- Payment slip upload and verification
- Admin booking management
- Real-time availability updates
- RLS authentication (service role vs anonymous access)
- Edge Function data flow verification

## File Structure Notes
- `/src/components/admin/`: Admin-specific components with optimized queries
- `/src/hooks/`: Performance-optimized custom hooks
- `/src/integrations/supabase/`: Auto-generated Supabase client and types
- `/supabase/functions/`: Edge Functions for server-side logic
- `/supabase/migrations/`: Database schema changes

## Development Workflow
**When implementing new features**:
1. Check existing patterns in similar components
2. Use established performance optimization hooks
3. Follow the progressive loading approach
4. Add proper error handling and fallbacks
5. Test with actual booking data from database
6. Ensure mobile responsiveness

**When debugging data flow issues**:
1. **Start with database verification** - Use MCP tools to confirm data exists
2. **Test Edge Functions directly** - Use curl commands before frontend debugging
3. **Check authentication levels** - Verify service role vs anonymous key usage
4. **Follow the data flow layers** - Database → Edge Function → Hook → Component
5. **Use systematic console logging** - Add logs at each layer to track data
6. **Test with known dates** - Use September 24, 2025 as reliable test data

**Edge Function deployment pattern**:
```bash
# 1. Update function code locally
# 2. Deploy via MCP (faster than CLI)
mcp__supabase__deploy_edge_function({
  name: "function-name",
  files: [{ name: "index.ts", content: "..." }]
})
# 3. Test immediately with curl
# 4. Verify in frontend application
```

**Common pitfalls to avoid**:
- ❌ Using anonymous key for RLS-protected data
- ❌ Not testing Edge Functions in isolation
- ❌ Assuming frontend issue when it's backend authentication
- ❌ Forgetting to handle both single/multi-slot booking formats

## Development Priorities & Next Steps
### 🚀 High Priority (Recommended Next Phase)
1. **Stripe Payment Integration**: Replace payment slip system with automated card payments
   - Add Stripe dependencies and setup
   - Create `create-payment-intent` and `confirm-payment` Edge Functions
   - Update BookingForm to use Stripe checkout for premium courts
   - Keep existing pay-at-venue logic for outdoor courts

2. **Email Notification Fix**: Debug and resolve 500 errors in notification system
   - Check Edge Function logs via `mcp__supabase__get_logs`
   - Verify email service configuration
   - Consider simplified notification alternative

### 🔧 Medium Priority
3. **System Simplification**: Remove complex manual workflows
   - Eliminate payment slip upload dependencies after Stripe implementation
   - Clean up LINE + n8n integration complexity
   - Streamline admin verification processes

4. **Mobile Optimization**: Improve responsive design and payment UX
   - Enhance payment breakdown display on mobile
   - Optimize booking grid for touch interactions
   - Test Stripe checkout mobile experience

### 📋 Low Priority (Polish & Maintenance)
5. **HTML Validation**: Fix DOM nesting warnings in dialog components
6. **Performance Optimization**: Review and improve loading times
7. **Documentation**: Update user guides for new payment flows

### 💡 Implementation Guidance
- **Phase approach**: Complete Stripe integration before removing payment slip system
- **Testing strategy**: Use existing court type test cases with new payment flows
- **Rollback plan**: Keep payment slip system as fallback during Stripe implementation
- **User communication**: Notify users of improved payment experience

**Current Focus**: The pay-at-venue feature is complete and working. Next logical step is automating premium court payments to reduce manual verification overhead.

## Recent Modifications (September 2025)
### Files Updated for Pay-at-Venue Feature
- **`src/components/BookingForm.tsx`**: Added court type detection helpers, dual amount calculations, payment breakdown UI, conditional booking logic
- **Database**: Created `payment-slips` storage bucket via MCP tools, verified RLS policies
- **`CLAUDE.md`**: Updated with current status, known issues, future roadmap, and troubleshooting guides (now mirrored here)

### Key Functions Added
- `isOutdoorCourt(courtId)`: Detects courts 3,5 for pay-at-venue
- `isPremiumCourt(courtId)`: Detects courts 1,2 for advance payment  
- `categorizeBookingSlots(slots)`: Separates mixed bookings by court type

### Configuration Resolved
- Supabase storage bucket setup for payment slip uploads
- RLS policies properly configured for user-based access
- MCP tools verified for database management and debugging

## Example Workflow
For a task like "Implement Stripe checkout for premium courts in BookingForm.tsx":
1. `<plan>`: Step 1: Review current payment flow in BookingForm.tsx (lines 200–300). Step 2: Verify Stripe utils in stripeUtils.ts. Step 3: Simulate Edge Function for create-checkout-session. Step 4: Propose UI changes for conditional rendering. Step 5: Test with September 24 data. Step 6: Dry-run npm build. Step 7: Suggest git commit message.
2. `<analysis>`: Current flow uses payment_slip for premium; mixed bookings charge only premium portion. Risks: RLS in bookings table; ensure service role in new Edge Function.
3. `<confirmation_request>`: Changes affect BookingForm.tsx (add Stripe Elements ~50 lines) and new Edge Function. Risks: Payment test mode only. Proceed? (y/n)
4. `<edits>`: [Diff for BookingForm.tsx] + [New index.ts for Edge Function].
5. `<next_steps>`: Run `npm run dev`; test curl on new function; update CLAUDE.md/GEMINI.md with achievements.

This setup ensures Gemini starts every session with full project mastery, enabling efficient, Claude Code-style collaboration.
