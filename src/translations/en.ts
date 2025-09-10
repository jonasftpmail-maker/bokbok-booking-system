export default {
  // Common
  common: {
    loading: "Loading...",
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    edit: "Edit",
    view: "View",
    confirm: "Confirm",
    back: "Back",
    next: "Next",
    submit: "Submit",
    search: "Search",
    filter: "Filter",
    yes: "Yes",
    no: "No",
    ok: "OK",
    close: "Close",
    add: "Add",
    remove: "Remove",
    update: "Update",
    create: "Create",
    welcome: "Welcome",
    email: "Email",
    password: "Password",
    name: "Name",
    phone: "Phone",
    date: "Date",
    time: "Time",
    amount: "Amount",
    total: "Total",
    status: "Status"
  },

  // Header & Navigation
  header: {
    title: "BokBok Pickleball",
    admin: "Admin",
    contact: "Contact",
    login: "Login",
    logout: "Sign Out",
    signOut: "Out",
    welcomeUser: "Welcome, {{email}}"
  },

  // Main Page
  main: {
    title: "Book Your Pickleball Court",
    subtitle: "Select your preferred date and time slots",
    selectDate: "Select Date:",
    slotsSelected: "{{count}} Time Slot{{plural}} Selected",
    bookSelectedSlots: "Book Selected Slots",
    noSlotsSelected: "No slots selected",
    noSlotsMessage: "Please select at least one time slot to book.",
    multipleCourts: "Multiple courts selected",
    multipleCourtsMessage: "Please book one court at a time for now.",
    signedOut: "Signed out",
    signedOutMessage: "You have been successfully signed out."
  },

  // Features Section
  features: {
    title: "Why Choose BokBok Pickleball?",
    easyBooking: {
      title: "Easy Booking",
      description: "Book your court in seconds with our intuitive interface"
    },
    instantConfirmation: {
      title: "Quick Confirmation", 
      description: "Confirmation email sent shortly after payment."
    }
  },

  // Booking Form
  booking: {
    title: "Complete Your Booking",
    summary: "Booking Summary",
    contactInfo: "Contact Information",
    bookingDetails: "Booking Details",
    fullName: "Full Name",
    numberOfPlayers: "Number of Players",
    player: "Player",
    players: "Players",
    specialNotes: "Special Notes (Optional)",
    specialNotesPlaceholder: "Any special requests or notes...",
    discountCode: "Discount Code",
    paymentSummary: "Payment Summary",
    originalAmount: "Original Amount:",
    discount: "Discount ({{code}}):",
    totalAmount: "Total Amount:",
    paymentInfo: "Payment Information",
    paymentMessage: "📱 After booking, you'll receive a QR code to show at the facility for payment.",
    terms: "By booking this court, you agree to our terms and conditions. Cancellations must be made at least 2 hours in advance for a full refund.",
    cancellationPolicy: "Cancellation & Refund Policy",
    cancellationTerms: {
      moreThan24Hours: "More than 24 hours before your booking:",
      moreThan24HoursDetails: "Get your money back with a 20% admin fee or Get a full-value voucher to use another day",
      lessThan24Hours: "Less than 24 hours before your booking:",
      lessThan24HoursDetails: "No refund. You can give your booking to a friend for free—just let us know their name",
      transferOption: "Giving Your Booking to a Friend:",
      transferDetails: "You can always transfer your booking to a friend for free. Just tell us their name in advance.",
      weatherInterruption: "Rain Policy:",
      weatherDetails: "If rain interrupts your game, we'll give you credit for the time you lost. Example: You book 3 hours, you play 1 hour then it rains, you get 2 hours of credit to use another day. How it works:",
      weather0to50: "Play less than 30 minutes → get full credit",
      weather51to74: "Play 30 minutes or more → get credit for the unused time", 
      weather75plus: "Credits are given in 30-minute blocks. Credits are valid for 6 months. Staff will decide if weather conditions are too dangerous to continue.",
      timingNote: "We track play time from when your session begins until rain stops play."
    },
    createBooking: "Create Booking - ฿{{amount}}",
    creatingBooking: "Creating Booking...",
    backToSelection: "Back to Court Selection",
    slotsSelectedCount: "{{count}} slot{{plural}} selected",
    bookingCreated: "Booking Created",
    bookingCreatedMessage: "Please complete payment to confirm your booking.",
    bookingError: "Booking Error"
  },

  // Payment
  payment: {
    bankTransferTitle: "Bank Transfer Payment",
    bankTransferSubtitle: "Follow the steps below to complete your payment",
    criticalWarningTitle: "CRITICAL: Upload Required for Booking Confirmation",
    criticalWarningMessage: "You MUST upload your bank transfer slip in the next step. Without the uploaded slip, your booking will NOT be confirmed and your court time will not be reserved.",
    accountNumber: "Account Number",
    accountName: "Account Name", 
    copyAccount: "Copy Account Number",
    accountCopied: "Account number copied!",
    stepCheck: "Check Your Booking Total",
    stepTransfer: "Transfer the Correct Amount",
    stepSave: "Save the Transfer Slip",
    stepUpload: "Continue to Upload Step",
    stepWait: "Wait for Confirmation",
    transferInstructions: "Make a bank transfer for the exact amount to the account below:",
    transferSlipInstructions: "After completing the transfer, save a screenshot or photo of the payment slip.",
    uploadInstructions: "You will be prompted to upload this in the next step.",
    waitInstructions: "Our team will verify your payment and send a booking confirmation shortly.",
    continueToUpload: "Continue to Upload Step",
    uploadTitle: "Upload Payment Slip",
    uploadSubtitle: "Please upload a clear photo of your payment receipt",
    uploadDetailedInstructions: "Take a clear photo of your payment slip or receipt and upload it below. Our team will verify the payment and confirm your booking.",
    dragDrop: "Drag and drop your payment slip here, or click to select",
    fileTypes: "PNG, JPG, PDF up to 10MB",
    uploading: "Uploading...",
    submitPayment: "Submit Payment Slip",
    paymentSubmitted: "Payment Submitted",
    paymentSubmittedMessage: "Your payment slip is being reviewed. You'll be notified once confirmed.",
    bookingConfirmed: "Booking Confirmed!",
    bookingConfirmedMessage: "Your payment was verified automatically and booking is confirmed.",
    verifyingPayment: "Verifying payment...",
    verificationFailed: "Payment verification failed. Your booking will be reviewed manually.",
    
    // Additional payment flow messages
    uploadWarning: "⚠️ Please upload a clear screenshot of your payment receipt",
    uploadWarningDesc: "Take a clear screenshot of your payment slip or receipt and upload it below. Our team will verify the payment and confirm your booking.",
    confirmationWarning: "⚠️ Your booking will be confirmed once we verify your payment slip. This usually takes a few minutes during business hours. You cannot proceed without uploading a payment slip.",
    timeLimit: "⏰ Please complete payment within 15 minutes to secure your booking. Your booking will be confirmed once payment is received.",
    supportContact: "Need help? Contact our support team for assistance.",
    processing: "Processing...",
    invalidFileType: "Invalid file type",
    invalidFileTypeDesc: "Please upload an image file (PNG, JPG, etc.)",
    fileTooLarge: "File too large",
    fileTooLargeDesc: "Please upload an image smaller than 2MB",
    uploadFailed: "Upload failed",
    fileSize: "Size",
    fileSizeLimit: "PNG, JPG, PDF up to 2MB"
  },

  // Booking Confirmation
  confirmation: {
    title: "Booking Confirmed",
    submittedTitle: "Booking Submitted Successfully!",
    confirmedTitle: "Booking Confirmed! 🎉",
    submittedMessage: "Your payment slip has been received and is being reviewed.",
    confirmedMessage: "Your payment has been verified and your court is reserved!",
    bookingDetails: "Your Booking Details",
    court: "Court:",
    date: "Date:",
    time: "Time:",
    totalAmount: "Total Amount:",
    home: "Home",
    
    // Status messages
    pendingConfirmation: "Pending Confirmation",
    bookingConfirmedStatus: "Booking Confirmed ✓",
    paymentVerified: "Payment Verified!",
    paymentReceived: "Payment Received",
    readyToPlay: "Ready to Play!",
    quickVerification: "Quick Verification",
    
    // Information messages
    whatHappensNext: "What happens next?",
    verificationSteps: {
      step1: "• Our team will verify your payment slip",
      step2: "• You'll receive confirmation within business hours",
      step3: "• Check your email for updates",
      step4: "• Your court will be reserved during review"
    },
    confirmedSteps: {
      step1: "• Your payment has been successfully verified",
      step2: "• Your court reservation is now confirmed",
      step3: "• You should receive a confirmation email shortly",
      step4: "• Please arrive 10 minutes before your scheduled time"
    },
    expectedConfirmation: "Expected confirmation:",
    businessHours: "During business hours (9 AM - 8 PM)",
    bookingReady: "Your Booking is Ready!",
    importantInformation: "Important Information",
    paymentVerifiedDesc: "Your payment has been verified and your booking is confirmed.",
    paymentReceivedDesc: "Your payment slip has been successfully uploaded and is being processed.",
    readyToPlayDesc: "Your court is reserved and ready. Please arrive 10 minutes early.",
    quickVerificationDesc: "We typically confirm bookings within 5-15 minutes during business hours.",
    returnToHome: "Return to Home",
    closePageMessage: "You can close this page. We'll email you when your booking is confirmed.",
    copyright: "© 2025 BokBok Pickleball. All rights reserved.",
    
    // Toast messages
    bookingConfirmedToast: "🎉 Booking Confirmed!",
    paymentVerifiedToast: "Your payment has been verified and your booking is now confirmed!",
    
    // Additional confirmation page messages
    bookingPaymentFailed: "❌ Booking Payment Failed",
    paymentFailedMessage: "There was an issue verifying your payment. Please contact us or try booking again with a correct payment slip.",
    paymentFailed: "Payment Failed",
    paymentVerificationFailed: "❌ Payment Verification Failed",
    paymentVerificationFailedDesc: "Your payment slip could not be verified",
    paymentFailedReasons: {
      reason1: "Your payment slip could not be verified",
      reason2: "The payment amount may be incorrect",
      reason3: "The payment slip may be unclear or invalid",
      reason4: "Please contact us or submit a new booking with correct payment"
    },
    contactSupport: "Contact us: Line @bokbok or call for assistance",
    confirmationEmailSent: "Confirmation Email Sent",
    confirmationEmailDesc: "A confirmation email has been sent to your registered email address. Please check your spam or junk folder if you don't see it in your inbox.",
    workingToConfirm: "We're working to confirm your booking as quickly as possible",
    workingToConfirmDesc: "Our team is reviewing your payment slip and will send you an email confirmation once your booking is approved. In the meantime, you can track the status of your booking anytime via the 'My Bookings' section.",
    processingTime: "⏰ Processing Time: Usually within 1–30 minutes during business hours",
    processingTimeNote: "In rare cases, processing may take longer"
  },

  // Admin
  admin: {
    title: "Admin Dashboard",
    subtitle: "Manage your pickleball booking system",
    backToBooking: "Back to Booking",
    logout: "Logout",
    loggedOut: "Logged out",
    loggedOutMessage: "You have been successfully logged out.",
    error: "Error",
    logoutError: "Failed to log out",
    fetchError: "Failed to fetch admin data",
    loadingDashboard: "Loading admin dashboard...",
    
    // Tabs
    tabs: {
      bookings: "Bookings",
      courts: "Courts",
      discounts: "Discounts", 
      notifications: "Notifications",
      availability: "Availability",
      analytics: "Analytics"
    },

    // Stats
    stats: {
      totalBookings: "Total Bookings",
      todayBookings: "Today's Bookings", 
      totalRevenue: "Total Revenue",
      availableSlots: "Available Slots"
    },

    // Analytics
    analytics: {
      title: "Analytics & Reports",
      comingSoon: "Analytics features coming soon..."
    }
  },

  // Auth
  auth: {
    login: "Login",
    signUp: "Sign Up", 
    fullName: "Full Name",
    fullNamePlaceholder: "Enter your full name",
    phoneNumber: "Phone Number",
    phonePlaceholder: "(555) 123-4567",
    emailPlaceholder: "your.email@example.com",
    passwordPlaceholder: "Enter your password",
    processing: "Processing...",
    accountCreated: "Account created!",
    accountCreatedMessage: "Please check your email to confirm your account.",
    welcomeBack: "Welcome back!",
    welcomeBackMessage: "You have successfully logged in.",
    noAccount: "Don't have an account? Sign up",
    hasAccount: "Already have an account? Login"
  },

  // Court Availability
  availability: {
    available: "Available",
    booked: "Booked", 
    reserved: "Reserved",
    past: "Past",
    selectSlots: "Click on available time slots to select them",
    court: "Court {{number}}",
    selectDate: "Select a date to view availability"
  },

  // Discount Codes
  discounts: {
    enterCode: "Enter discount code",
    apply: "Apply",
    applied: "Applied",
    remove: "Remove",
    invalidCode: "Invalid or expired discount code",
    discountApplied: "Discount applied successfully!",
    discountRemoved: "Discount removed"
  },

  // Footer
  footer: {
    copyright: "© 2024 BokBok Pickleball. All rights reserved."
  },

  // Time formats
  time: {
    am: "AM",
    pm: "PM"
  },

  // Days of week
  days: {
    monday: "Monday",
    tuesday: "Tuesday", 
    wednesday: "Wednesday",
    thursday: "Thursday",
    friday: "Friday",
    saturday: "Saturday",
    sunday: "Sunday"
  },

  // Months
  months: {
    january: "January",
    february: "February",
    march: "March", 
    april: "April",
    may: "May",
    june: "June",
    july: "July",
    august: "August",
    september: "September",
    october: "October",
    november: "November",
    december: "December"
  },

  // Booking Warning Modal
  bookingWarning: {
    title: "Important: You Must Do Everything",
    compactDescription: "To book your court, you must do ALL steps. This includes paying money AND sending us a picture of your payment.",
    warningTitle: "⚠️ Very Important",
    warningMessage: "If you don't do everything, your booking will NOT work and someone else might take your time.",
    disclaimer: "BokBok Pickleball is not responsible if your booking doesn't work because you didn't finish all steps. If you click continue, you agree to this.",
    cancel: "Cancel Booking",
    continue: "I Agree & Continue"
  }
};