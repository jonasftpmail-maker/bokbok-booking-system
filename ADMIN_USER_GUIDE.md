# Admin User Guide - Badminton Court Booking System

## Table of Contents
1. [Getting Started](#getting-started)
2. [Dashboard Overview](#dashboard-overview)
3. [Bookings Management](#bookings-management)
4. [Payment Management](#payment-management)
5. [Court Management](#court-management)
6. [Discount Codes](#discount-codes)
7. [User Management](#user-management)
8. [Notification System](#notification-system)
9. [Availability Grid](#availability-grid)
10. [Analytics](#analytics)
11. [Daily Operations](#daily-operations)
12. [Best Practices](#best-practices)
13. [Troubleshooting](#troubleshooting)

---

## Getting Started

### System Access
- Navigate to the website and click "Sign In"
- Use your admin credentials to log in
- Once logged in, you'll have access to the Admin panel

### Admin Panel Navigation
- Access the Admin panel from the main navigation
- The admin interface is organized into several sections accessible via tabs
- Each section provides specific management capabilities

---

## Dashboard Overview

### Key Statistics Cards
The dashboard displays three main metrics:

1. **Total Bookings**: All-time booking count
2. **Today's Bookings**: Current day bookings
3. **Total Revenue**: All-time revenue in Thai Baht

### Features
- **Real-time Updates**: Statistics refresh automatically
- **Responsive Design**: Optimized for desktop and mobile
- **Quick Overview**: Get instant insights into business performance

---

## Bookings Management

### Viewing Bookings
- Access the "Bookings" tab in the admin panel
- View all bookings in a comprehensive table format
- Sort and filter bookings by various criteria

### Booking Information Displayed
- **Booking Reference**: Unique identifier for each booking
- **Customer Details**: Name and contact information
- **Court Information**: Court name and type
- **Date & Time**: Booking date and time slots
- **Duration**: Length of booking in hours
- **Amount**: Total cost and any discounts applied
- **Status**: Current booking status
- **Payment Method**: How the customer paid

### Booking Statuses
- **Pending**: Awaiting payment confirmation
- **Confirmed**: Payment verified and booking active
- **Cancelled**: Booking has been cancelled
- **Completed**: Booking has finished

### Managing Bookings
1. **Confirming Bookings**:
   - Click "Confirm" on pending bookings after payment verification
   - This activates the booking and reserves the court time

2. **Cancelling Bookings**:
   - Click "Cancel" to cancel a booking
   - Use this for refunds or customer-requested cancellations

3. **Viewing Details**:
   - Each booking row contains all relevant information
   - Special notes from customers are displayed when available

### Filtering and Search
- Use the search functionality to find specific bookings
- Filter by date range, status, or customer name
- Sort columns by clicking headers

---

## Payment Management

### Payment Slip Verification
- Access the "Payment Slips" tab
- Review uploaded payment proof from customers
- Verify payment amounts and details

### Payment Processing Workflow
1. **New Payment Slip Received**:
   - Customer uploads payment proof
   - Appears in the Payment Slips table

2. **Verification Process**:
   - Check payment slip details against booking amount
   - Verify bank transfer information
   - Confirm payment date and time

3. **Status Updates**:
   - Mark payments as "Confirmed" or "Rejected"
   - Update booking status accordingly
   - Customer receives automatic notification

### Payment Methods Supported
- **Bank Transfer**: Direct bank transfers with slip upload
- **QR Code Payments**: Mobile banking QR codes
- **Payment Slips**: Physical bank deposit slips

---

## Court Management

### Court Information
- View all courts in the "Courts" tab
- Manage court details and availability

### Court Details Include
- **Name**: Court identifier (e.g., "Court 1")
- **Type**: Court surface type (e.g., "Synthetic", "Wood")
- **Base Price**: Standard hourly rate
- **Features**: Special amenities or characteristics
- **Availability**: Current operational status

### Managing Courts
1. **Editing Court Details**:
   - Click the edit button on any court
   - Modify name, type, price, or features
   - Save changes to update the system

2. **Toggling Availability**:
   - Use the availability switch to enable/disable courts
   - Disabled courts won't appear in customer booking options
   - Useful for maintenance or renovations

3. **Pricing Updates**:
   - Update base hourly rates
   - Changes apply to new bookings immediately
   - Existing bookings maintain original pricing

### Advanced Pricing (Pricing Rules)
- Set different prices for specific time periods
- Configure weekend vs weekday rates
- Apply peak hour pricing
- Manage seasonal pricing adjustments

---

## Discount Codes

### Creating Discount Codes
1. Navigate to the "Discount Codes" tab
2. Click "Add New Code"
3. Fill in the required information:
   - **Code**: The code customers will enter
   - **Description**: Internal description of the promotion
   - **Discount Type**: Percentage or fixed amount
   - **Discount Value**: The discount amount
   - **Minimum Amount**: Minimum booking value required
   - **Maximum Uses**: Total number of times code can be used
   - **Expiration Date**: When the code expires
   - **Active Status**: Whether the code is currently usable

### Managing Existing Codes
- **View Usage**: Track how many times each code has been used
- **Edit Codes**: Modify discount amounts, expiration dates, or usage limits
- **Deactivate**: Temporarily or permanently disable codes
- **Delete**: Remove codes that are no longer needed

### Discount Types
- **Percentage**: Reduces booking total by a percentage (e.g., 10% off)
- **Fixed Amount**: Reduces booking total by a fixed amount (e.g., ฿100 off)

### Best Practices for Discount Codes
- Use clear, memorable codes (e.g., "WELCOME10", "WEEKEND20")
- Set appropriate expiration dates
- Monitor usage to prevent abuse
- Consider minimum booking amounts for percentage discounts

---

## User Management

### User Roles
The system supports two user roles:
- **User**: Standard customers who can make bookings
- **Admin**: Full system access with management capabilities

### Managing User Roles
1. Navigate to the "User Roles" tab
2. View all users and their current roles
3. Change user roles as needed:
   - Promote users to admin status
   - Demote admins to regular users

### User Information
- **Email**: User's email address
- **Full Name**: Customer's full name
- **Phone**: Contact phone number
- **Role**: Current system role
- **Created Date**: When the account was created

### Role Change Process
1. Locate the user in the User Roles table
2. Click the role dropdown
3. Select the new role
4. Changes take effect immediately

---

## Notification System

### Email Notifications
The system automatically sends emails for various events:
- Booking confirmations
- Payment confirmations
- Booking cancellations
- Booking reminders

### Managing Notification Recipients
1. Access the "Notification Emails" tab
2. Add admin email addresses to receive notifications
3. Configure which emails should be active

### Notification Email Management
- **Add New Emails**: Include additional staff members
- **Deactivate Emails**: Temporarily stop notifications to specific addresses
- **Delete Emails**: Remove email addresses permanently
- **Test Notifications**: Send test emails to verify delivery

### Types of Notifications Sent
- **Booking Created**: When a customer makes a new booking
- **Payment Received**: When payment verification is completed
- **Booking Cancelled**: When bookings are cancelled
- **System Alerts**: For important system events

---

## Availability Grid

### Visual Schedule Management
- The Availability Grid provides a visual representation of court bookings
- View all courts and time slots in a single interface
- Quickly identify available and booked time slots

### Using the Availability Grid
1. Select the date you want to view
2. View all courts horizontally and time slots vertically
3. Color-coded slots indicate:
   - **Green**: Available for booking
   - **Red**: Booked/unavailable
   - **Gray**: Past time slots or court maintenance

### Time Slot Management
- Time slots run from 6:00 AM to 10:00 PM
- Each slot represents a one-hour booking period
- Multiple courts can be viewed simultaneously

### Booking Status Indicators
- **Available**: Open for new bookings
- **Booked**: Reserved by customers
- **Maintenance**: Court temporarily unavailable
- **Past**: Time slots that have already passed

---

## Analytics

### Revenue Tracking
- Monitor total revenue over time
- Track daily, weekly, and monthly performance
- Identify peak booking periods

### Customer Insights
- View booking patterns and trends
- Identify frequent customers
- Track customer preferences and behavior

### Performance Metrics
- Court utilization rates
- Popular booking times
- Average booking values
- Discount code effectiveness

### Using Analytics Data
- Make informed pricing decisions
- Optimize court schedules
- Plan marketing campaigns
- Identify growth opportunities

---

## Daily Operations

### Morning Routine
1. **Check Dashboard**: Review overnight bookings and statistics
2. **Verify Payments**: Process any pending payment confirmations
3. **Update Court Status**: Ensure all courts are properly marked as available
4. **Review Today's Schedule**: Check the Availability Grid for today's bookings

### Throughout the Day
1. **Monitor New Bookings**: Respond to pending bookings promptly
2. **Payment Processing**: Verify and confirm payments as they arrive
3. **Customer Support**: Handle any booking-related inquiries
4. **Court Maintenance**: Update court availability if maintenance is needed

### End of Day
1. **Review Completed Bookings**: Ensure all bookings were properly fulfilled
2. **Process Final Payments**: Handle any remaining payment verifications
3. **Update Statistics**: Review daily performance metrics
4. **Prepare for Tomorrow**: Check tomorrow's schedule and prepare accordingly

---

## Best Practices

### Booking Management
- **Quick Response**: Confirm payments within 2-4 hours during business hours
- **Clear Communication**: Provide clear confirmation messages to customers
- **Documentation**: Keep records of any special arrangements or issues

### Payment Processing
- **Verification Standards**: Always verify payment amounts match booking totals
- **Fraud Prevention**: Check payment slip authenticity and timing
- **Record Keeping**: Maintain proper payment records for accounting

### Customer Service
- **Professional Communication**: Maintain professional tone in all interactions
- **Prompt Responses**: Respond to customer inquiries quickly
- **Problem Resolution**: Address booking issues proactively

### System Maintenance
- **Regular Updates**: Keep court information and pricing current
- **Data Backup**: Ensure regular system backups are performed
- **Security**: Monitor for unusual activity or security concerns

---

## Troubleshooting

### Common Issues and Solutions

#### Booking Not Confirming
**Problem**: Customer payment verified but booking still shows as pending
**Solution**: 
1. Check the Bookings tab for the specific booking
2. Manually click "Confirm" if auto-confirmation failed
3. Verify payment slip was properly processed

#### Payment Slip Not Uploading
**Problem**: Customer cannot upload payment proof
**Solution**:
1. Check file size limits (should be under 5MB)
2. Verify supported formats (JPG, PNG, PDF)
3. Ask customer to try different browser or device

#### Court Not Showing as Available
**Problem**: Court appears unavailable despite no bookings
**Solution**:
1. Check court availability toggle in Courts management
2. Verify no maintenance periods are active
3. Check for overlapping booking times

#### Email Notifications Not Sending
**Problem**: Admins not receiving booking notifications
**Solution**:
1. Check Notification Emails tab for active recipients
2. Verify email addresses are correct
3. Check spam/junk folders
4. Test notification system with test email

#### Discount Code Not Working
**Problem**: Customer reports discount code isn't working
**Solution**:
1. Check Discount Codes tab for code status
2. Verify expiration date and usage limits
3. Confirm minimum booking amount requirements
4. Check if code is marked as active

### Performance Issues
- **Slow Loading**: Check internet connection and refresh page
- **Data Not Updating**: Use refresh buttons or reload the page
- **Login Problems**: Verify admin credentials and role permissions

### When to Contact Technical Support
- System-wide outages or errors
- Data corruption or loss
- Security concerns or breaches
- Feature requests or system modifications

---

## System Security

### Admin Account Security
- Use strong, unique passwords
- Never share admin credentials
- Log out when finished with admin tasks
- Report suspicious activity immediately

### Data Protection
- Customer information is protected by privacy policies
- Payment data is securely processed
- Regular security updates are applied automatically
- Backup systems ensure data recovery capability

---

## Contact Information

### Technical Support
- For system issues or questions about functionality
- Available during business hours
- Response time: Within 24 hours for non-critical issues

### Training Resources
- This user guide serves as the primary reference
- Additional training available upon request
- Regular system updates and feature announcements provided

---

*This guide is regularly updated to reflect system changes and improvements. Last updated: January 2025*