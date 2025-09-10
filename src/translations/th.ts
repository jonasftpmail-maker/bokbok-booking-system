export default {
  // Common
  common: {
    loading: "กำลังโหลด...",
    save: "บันทึก",
    cancel: "ยกเลิก",
    delete: "ลบ",
    edit: "แก้ไข",
    view: "ดู",
    confirm: "ยืนยัน",
    back: "กลับ",
    next: "ถัดไป",
    submit: "ส่ง",
    search: "ค้นหา",
    filter: "กรอง",
    yes: "ใช่",
    no: "ไม่",
    ok: "ตกลง",
    close: "ปิด",
    add: "เพิ่ม",
    remove: "ลบ",
    update: "อัปเดต",
    create: "สร้าง",
    welcome: "ยินดีต้อนรับ",
    email: "อีเมล",
    password: "รหัสผ่าน",
    name: "ชื่อ",
    phone: "โทรศัพท์",
    date: "วันที่",
    time: "เวลา",
    amount: "จำนวนเงิน",
    total: "รวม",
    status: "สถานะ"
  },

  // Header & Navigation
  header: {
    title: "BokBok Pickleball",
    admin: "ผู้ดูแล",
    contact: "ติดต่อ",
    login: "เข้าสู่ระบบ",
    logout: "ออกจากระบบ",
    signOut: "ออก",
    welcomeUser: "ยินดีต้อนรับ, {{email}}"
  },

  // Main Page
  main: {
    title: "จองสนามพิกเกิลบอล",
    subtitle: "เลือกวันที่และช่วงเวลาที่ต้องการ",
    selectDate: "เลือกวันที่:",
    slotsSelected: "เลือกช่วงเวลาแล้ว {{count}} ช่วง",
    bookSelectedSlots: "จองช่วงเวลาที่เลือก",
    noSlotsSelected: "ไม่ได้เลือกช่วงเวลา",
    noSlotsMessage: "กรุณาเลือกช่วงเวลาอย่างน้อย 1 ช่วงเพื่อทำการจอง",
    multipleCourts: "เลือกหลายสนาม",
    multipleCourtsMessage: "กรุณาจองครั้งละ 1 สนามเท่านั้น",
    signedOut: "ออกจากระบบแล้ว",
    signedOutMessage: "คุณได้ออกจากระบบเรียบร้อยแล้ว"
  },

  // Features Section
  features: {
    title: "ทำไมต้องเลือก BokBok Pickleball?",
    easyBooking: {
      title: "จองง่าย",
      description: "จองสนามได้ในไม่กี่วินาทีด้วยระบบที่ใช้งานง่าย"
    },
    instantConfirmation: {
      title: "ยืนยันรวดเร็ว",
      description: "อีเมลยืนยันจะถูกส่งหลังจากชำระเงินในไม่ช้า"
    }
  },

  // Booking Form
  booking: {
    title: "ดำเนินการจองให้เสร็จสิ้น",
    summary: "สรุปการจอง",
    contactInfo: "ข้อมูลติดต่อ",
    bookingDetails: "รายละเอียดการจอง",
    fullName: "ชื่อ-นามสกุล",
    numberOfPlayers: "จำนวนผู้เล่น",
    player: "คน",
    players: "คน",
    specialNotes: "หมายเหตุพิเศษ (ไม่บังคับ)",
    specialNotesPlaceholder: "ความต้องการพิเศษหรือหมายเหตุ...",
    discountCode: "รหัสส่วนลด",
    paymentSummary: "สรุปการชำระเงิน",
    originalAmount: "จำนวนเงินเดิม:",
    discount: "ส่วนลด ({{code}}):",
    totalAmount: "จำนวนเงินรวม:",
    paymentInfo: "ข้อมูลการชำระเงิน",
    paymentMessage: "📱 หลังจากจองแล้ว คุณจะได้รับ QR Code เพื่อแสดงที่สนามสำหรับการชำระเงิน",
    terms: "การจองสนามนี้ถือว่าคุณยอมรับข้อกำหนดและเงื่อนไขของเรา การยกเลิกต้องทำล่วงหน้าอย่างน้อย 2 ชั่วโมงเพื่อคืนเงินเต็มจำนวน",
    cancellationPolicy: "นโยบายการยกเลิกและคืนเงิน (ภาษาไทย)",
    cancellationTerms: {
      moreThan24Hours: "มากกว่า 24 ชั่วโมงก่อนการจอง:",
      moreThan24HoursDetails: "รับเงินคืนโดยหักค่าธรรมเนียมการดำเนินการ 20% หรือ รับบัตรกำนัลมูลค่าเต็มเพื่อใช้ในวันอื่น",
      lessThan24Hours: "น้อยกว่า 24 ชั่วโมงก่อนการจอง:",
      lessThan24HoursDetails: "ไม่คืนเงิน คุณสามารถให้การจองของคุณกับเพื่อนได้ฟรี—แค่แจ้งชื่อของพวกเขา",
      transferOption: "การให้การจองของคุณกับเพื่อน:",
      transferDetails: "คุณสามารถโอนการจองของคุณให้เพื่อนได้ฟรีเสมอ แค่บอกชื่อของพวกเขาล่วงหน้า",
      weatherInterruption: "นโยบายฝน:",
      weatherDetails: "หากฝนขัดจังหวะเกมของคุณ เราจะให้เครดิตสำหรับเวลาที่คุณเสียไป ตัวอย่าง: คุณจอง 3 ชั่วโมง คุณเล่น 1 ชั่วโมงแล้วฝนตก คุณจะได้เครดิต 2 ชั่วโมงเพื่อใช้ในวันอื่น วิธีการทำงาน:",
      weather0to50: "เล่นน้อยกว่า 30 นาที → ได้เครดิตเต็มจำนวน",
      weather51to74: "เล่น 30 นาทีขึ้นไป → ได้เครดิตสำหรับเวลาที่ยังไม่ได้ใช้",
      weather75plus: "เครดิตจะให้เป็นช่วง 30 นาที เครดิตมีอายุ 6 เดือน เจ้าหน้าที่จะตัดสินใจว่าสภาพอากาศอันตรายเกินไปที่จะเล่นต่อหรือไม่",
      timingNote: "เราติดตามเวลาเล่นตั้งแต่เซสชันของคุณเริ่มต้นจนกว่าฝนจะหยุดตก"
    },
    createBooking: "จองเลย - ฿{{amount}}",
    creatingBooking: "กำลังจอง...",
    backToSelection: "กลับไปเลือกสนาม",
    slotsSelectedCount: "เลือก {{count}} ช่วงเวลา",
    bookingCreated: "สร้างการจองแล้ว",
    bookingCreatedMessage: "กรุณาชำระเงินเพื่อยืนยันการจอง",
    bookingError: "เกิดข้อผิดพลาดในการจอง"
  },

  // Payment
  payment: {
    bankTransferTitle: "การชำระเงินผ่านธนาคาร",
    bankTransferSubtitle: "ทำตามขั้นตอนด้านล่างเพื่อชำระเงิน",
    criticalWarningTitle: "สำคัญมาก: ต้องอัพโหลดหลักฐานเพื่อยืนยันการจอง",
    criticalWarningMessage: "คุณจำเป็นต้องอัพโหลดสลิปการโอนเงินในขั้นตอนถัดไป หากไม่อัพโหลดสลิป การจองของคุณจะไม่ได้รับการยืนยัน และเวลาในสนามจะไม่ถูกจองไว้ให้",
    accountNumber: "เลขที่บัญชี",
    accountName: "ชื่อบัญชี",
    copyAccount: "คัดลอกเลขบัญชี",
    accountCopied: "คัดลอกเลขบัญชีแล้ว!",
    stepCheck: "ตรวจสอบยอดการจองของคุณ",
    stepTransfer: "โอนเงินจำนวนที่ถูกต้อง",
    stepSave: "บันทึกสลิปการโอน",
    stepUpload: "ไปที่ขั้นตอนการอัปโหลด",
    stepWait: "รอการยืนยัน",
    transferInstructions: "โอนเงินจำนวนที่ถูกต้องไปยังบัญชีด้านล่าง:",
    transferSlipInstructions: "หลังจากโอนเงินเสร็จแล้ว ให้บันทึกภาพสกรีนช็อตหรือถ่ายรูปสลิปการชำระเงิน",
    uploadInstructions: "คุณจะได้รับการแจ้งให้อัปโหลดในขั้นตอนถัดไป",
    waitInstructions: "ทีมงานของเราจะตรวจสอบการชำระเงินและส่งการยืนยันการจองในไม่ช้า",
    continueToUpload: "ไปที่ขั้นตอนการอัปโหลด",
    uploadTitle: "อัปโหลดสลิปการชำระเงิน",
    uploadSubtitle: "กรุณาอัปโหลดรูปภาพสลิปการชำระเงินที่ชัดเจน",
    uploadDetailedInstructions: "ถ่ายรูปสลิปการชำระเงินหรือใบเสร็จให้ชัดเจนแล้วอัปโหลดด้านล่าง ทีมงานของเราจะตรวจสอบการชำระเงินและยืนยันการจองของคุณ",
    dragDrop: "ลากและวางสลิปการชำระเงินที่นี่ หรือคลิกเพื่อเลือกไฟล์",
    fileTypes: "PNG, JPG, PDF ขนาดไม่เกิน 10MB",
    uploading: "กำลังอัปโหลด...",
    submitPayment: "ส่งสลิปการชำระเงิน",
    paymentSubmitted: "ส่งการชำระเงินแล้ว",
    paymentSubmittedMessage: "สลิปการชำระเงินของคุณอยู่ระหว่างการตรวจสอบ คุณจะได้รับการแจ้งเตือนเมื่อได้รับการยืนยัน",
    bookingConfirmed: "ยืนยันการจองแล้ว!",
    bookingConfirmedMessage: "การชำระเงินของคุณได้รับการตรวจสอบอัตโนมัติและการจองได้รับการยืนยันแล้ว",
    verifyingPayment: "กำลังตรวจสอบการชำระเงิน...",
    verificationFailed: "การตรวจสอบการชำระเงินล้มเหลว การจองของคุณจะได้รับการตรวจสอบด้วยตนเอง",
    
    // Additional payment flow messages
    uploadWarning: "⚠️ กรุณาอัปโหลดภาพสกรีนช็อตใบเสร็จการชำระเงินที่ชัดเจน",
    uploadWarningDesc: "ถ่ายภาพสกรีนช็อตสลิปการชำระเงินหรือใบเสร็จให้ชัดเจนแล้วอัปโหลดด้านล่าง ทีมงานของเราจะตรวจสอบการชำระเงินและยืนยันการจองของคุณ",
    confirmationWarning: "⚠️ การจองของคุณจะได้รับการยืนยันเมื่อเราตรวจสอบสลิปการชำระเงินของคุณแล้ว โดยปกติจะใช้เวลาไม่กี่นาทีในเวลาทำการ คุณไม่สามารถดำเนินการต่อได้โดยไม่อัปโหลดสลิปการชำระเงิน",
    timeLimit: "⏰ กรุณาชำระเงินภายใน 15 นาทีเพื่อยืนยันการจอง การจองของคุณจะได้รับการยืนยันเมื่อได้รับการชำระเงิน",
    supportContact: "มีปัญหา? ติดต่อทีมสนับสนุนของเราเพื่อขอความช่วยเหลือ",
    processing: "กำลังดำเนินการ...",
    invalidFileType: "ประเภทไฟล์ไม่ถูกต้อง",
    invalidFileTypeDesc: "กรุณาอัปโหลดไฟล์รูปภาพ (PNG, JPG ฯลฯ)",
    fileTooLarge: "ไฟล์ใหญ่เกินไป",
    fileTooLargeDesc: "กรุณาอัปโหลดรูปภาพที่มีขนาดเล็กกว่า 2MB",
    uploadFailed: "อัปโหลดล้มเหลว",
    fileSize: "ขนาด",
    fileSizeLimit: "PNG, JPG, PDF ขนาดไม่เกิน 2MB"
  },

  // Booking Confirmation
  confirmation: {
    title: "ยืนยันการจองแล้ว",
    submittedTitle: "ส่งการจองเรียบร้อยแล้ว!",
    confirmedTitle: "ยืนยันการจองแล้ว! 🎉",
    submittedMessage: "สลิปการชำระเงินของคุณได้รับแล้วและอยู่ระหว่างการตรวจสอบ",
    confirmedMessage: "การชำระเงินของคุณได้รับการตรวจสอบแล้วและสนามได้รับการจองแล้ว!",
    bookingDetails: "รายละเอียดการจอง",
    court: "สนาม:",
    date: "วันที่:",
    time: "เวลา:",
    totalAmount: "จำนวนเงินรวม:",
    home: "หน้าหลัก",
    
    // Status messages
    pendingConfirmation: "รอการยืนยัน",
    bookingConfirmedStatus: "ยืนยันการจองแล้ว ✓",
    paymentVerified: "ตรวจสอบการชำระเงินแล้ว!",
    paymentReceived: "ได้รับการชำระเงินแล้ว",
    readyToPlay: "พร้อมเล่น!",
    quickVerification: "การตรวจสอบอย่างรวดเร็ว",
    
    // Information messages
    whatHappensNext: "จะเกิดอะไรขึ้นต่อไป?",
    verificationSteps: {
      step1: "• ทีมงานของเราจะตรวจสอบสลิปการชำระเงินของคุณ",
      step2: "• คุณจะได้รับการยืนยันภายในเวลาทำการ",
      step3: "• ตรวจสอบอีเมลของคุณสำหรับการอัปเดต",
      step4: "• สนามของคุณจะได้รับการจองไว้ระหว่างการตรวจสอบ"
    },
    confirmedSteps: {
      step1: "• การชำระเงินของคุณได้รับการตรวจสอบเรียบร้อยแล้ว",
      step2: "• การจองสนามของคุณได้รับการยืนยันแล้ว",
      step3: "• คุณควรจะได้รับอีเมลยืนยันในไม่ช้า",
      step4: "• กรุณามาถึงก่อนเวลานัดหมาย 10 นาที"
    },
    expectedConfirmation: "คาดว่าจะได้รับการยืนยัน:",
    businessHours: "ในเวลาทำการ (9.00 - 20.00 น.)",
    bookingReady: "การจองของคุณพร้อมแล้ว!",
    importantInformation: "ข้อมูลสำคัญ",
    paymentVerifiedDesc: "การชำระเงินของคุณได้รับการตรวจสอบแล้วและการจองได้รับการยืนยันแล้ว",
    paymentReceivedDesc: "สลิปการชำระเงินของคุณได้รับการอัปโหลดเรียบร้อยแล้วและอยู่ระหว่างการดำเนินการ",
    readyToPlayDesc: "สนามของคุณได้รับการจองแล้วและพร้อมใช้งาน กรุณามาถึงก่อนเวลา 10 นาที",
    quickVerificationDesc: "โดยปกติเราจะยืนยันการจองภายใน 5-15 นาทีในเวลาทำการ",
    returnToHome: "กลับสู่หน้าหลัก",
    closePageMessage: "คุณสามารถปิดหน้านี้ได้ เราจะส่งอีเมลแจ้งเมื่อการจองของคุณได้รับการยืนยัน",
    copyright: "© 2025 BokBok Pickleball สงวนลิขสิทธิ์",
    
    // Toast messages
    bookingConfirmedToast: "🎉 ยืนยันการจองแล้ว!",
    paymentVerifiedToast: "การชำระเงินของคุณได้รับการตรวจสอบแล้วและการจองได้รับการยืนยันแล้ว!",
    
    // Additional confirmation page messages
    bookingPaymentFailed: "❌ การชำระเงินการจองล้มเหลว",
    paymentFailedMessage: "เกิดปัญหาในการตรวจสอบการชำระเงินของคุณ กรุณาติดต่อเราหรือลองจองใหม่พร้อมสลิปการชำระเงินที่ถูกต้อง",
    paymentFailed: "การชำระเงินล้มเหลว",
    paymentVerificationFailed: "❌ การตรวจสอบการชำระเงินล้มเหลว",
    paymentVerificationFailedDesc: "สลิปการชำระเงินของคุณไม่สามารถตรวจสอบได้",
    paymentFailedReasons: {
      reason1: "สลิปการชำระเงินของคุณไม่สามารถตรวจสอบได้",
      reason2: "จำนวนเงินที่ชำระอาจไม่ถูกต้อง",
      reason3: "สลิปการชำระเงินอาจไม่ชัดเจนหรือไม่ถูกต้อง",
      reason4: "กรุณาติดต่อเราหรือส่งการจองใหม่พร้อมการชำระเงินที่ถูกต้อง"
    },
    contactSupport: "ติดต่อเรา: Line @bokbok หรือโทรเพื่อขอความช่วยเหลือ",
    confirmationEmailSent: "ส่งอีเมลยืนยันแล้ว",
    confirmationEmailDesc: "อีเมลยืนยันได้ถูกส่งไปยังที่อยู่อีเมลที่ลงทะเบียนของคุณแล้ว กรุณาตรวจสอบในโฟลเดอร์ขยะหรือสแปมหากไม่พบในกล่องจดหมาย",
    workingToConfirm: "เรากำลังทำงานเพื่อยืนยันการจองของคุณอย่างรวดเร็วที่สุด",
    workingToConfirmDesc: "ทีมงานของเรากำลังตรวจสอบสลิปการชำระเงินของคุณและจะส่งอีเมลยืนยันหลังจากการจองได้รับการอนุมัติ ในขณะเดียวกัน คุณสามารถติดตามสถานะการจองได้ตลอดเวลาผ่านส่วน 'การจองของฉัน'",
    processingTime: "⏰ เวลาการดำเนินการ: โดยปกติภายใน 1-30 นาทีในเวลาทำการ",
    processingTimeNote: "*ในบางกรณีที่หายาก การดำเนินการอาจใช้เวลานานกว่านี้"
  },

  // Admin
  admin: {
    title: "แดชบอร์ดผู้ดูแล",
    subtitle: "จัดการระบบจองพิกเกิลบอลของคุณ",
    backToBooking: "กลับไปจองสนาม",
    logout: "ออกจากระบบ",
    loggedOut: "ออกจากระบบแล้ว",
    loggedOutMessage: "คุณได้ออกจากระบบเรียบร้อยแล้ว",
    error: "เกิดข้อผิดพลาด",
    logoutError: "ออกจากระบบไม่สำเร็จ",
    fetchError: "ไม่สามารถดึงข้อมูลผู้ดูแลได้",
    loadingDashboard: "กำลังโหลดแดชบอร์ดผู้ดูแล...",
    
    // Tabs
    tabs: {
      bookings: "การจอง",
      courts: "สนาม",
      discounts: "ส่วนลด",
      notifications: "แจ้งเตือน",
      availability: "ห้องว่าง",
      analytics: "การวิเคราะห์"
    },

    // Stats
    stats: {
      totalBookings: "การจองทั้งหมด",
      todayBookings: "การจองวันนี้",
      totalRevenue: "รายได้รวม",
      availableSlots: "ช่วงเวลาที่ว่าง"
    },

    // Analytics
    analytics: {
      title: "การวิเคราะห์และรายงาน",
      comingSoon: "ฟีเจอร์การวิเคราะห์จะเปิดให้บริการเร็วๆ นี้..."
    }
  },

  // Auth
  auth: {
    login: "เข้าสู่ระบบ",
    signUp: "สมัครสมาชิก",
    fullName: "ชื่อ-นามสกุล",
    fullNamePlaceholder: "กรอกชื่อ-นามสกุลของคุณ",
    phoneNumber: "หมายเลขโทรศัพท์",
    phonePlaceholder: "080-123-4567",
    emailPlaceholder: "your.email@example.com",
    passwordPlaceholder: "กรอกรหัสผ่านของคุณ",
    processing: "กำลังดำเนินการ...",
    accountCreated: "สร้างบัญชีแล้ว!",
    accountCreatedMessage: "กรุณาตรวจสอบอีเมลของคุณเพื่อยืนยันบัญชี",
    welcomeBack: "ยินดีต้อนรับกลับมา!",
    welcomeBackMessage: "คุณได้เข้าสู่ระบบเรียบร้อยแล้ว",
    noAccount: "ยังไม่มีบัญชี? สมัครสมาชิก",
    hasAccount: "มีบัญชีแล้ว? เข้าสู่ระบบ"
  },

  // Court Availability
  availability: {
    available: "ว่าง",
    booked: "จองแล้ว",
    reserved: "จองไว้",
    past: "ผ่านไปแล้ว",
    selectSlots: "คลิกที่ช่วงเวลาที่ว่างเพื่อเลือก",
    court: "สนาม {{number}}",
    selectDate: "เลือกวันที่เพื่อดูช่วงเวลาที่ว่าง"
  },

  // Discount Codes
  discounts: {
    enterCode: "กรอกรหัสส่วนลด",
    apply: "ใช้",
    applied: "ใช้แล้ว",
    remove: "ลบ",
    invalidCode: "รหัสส่วนลดไม่ถูกต้องหรือหมดอายุ",
    discountApplied: "ใช้ส่วนลดเรียบร้อยแล้ว!",
    discountRemoved: "ลบส่วนลดแล้ว"
  },

  // Footer
  footer: {
    copyright: "© 2024 BokBok Pickleball สงวนลิขสิทธิ์"
  },

  // Time formats
  time: {
    am: "น.",
    pm: "น."
  },

  // Days of week
  days: {
    monday: "จันทร์",
    tuesday: "อังคาร",
    wednesday: "พุธ",
    thursday: "พฤหัสบดี",
    friday: "ศุกร์",
    saturday: "เสาร์",
    sunday: "อาทิตย์"
  },

  // Months
  months: {
    january: "มกราคม",
    february: "กุมภาพันธ์",
    march: "มีนาคม",
    april: "เมษายน",
    may: "พฤษภาคม",
    june: "มิถุนายน",
    july: "กรกฎาคม",
    august: "สิงหาคม",
    september: "กันยายน",
    october: "ตุลาคม",
    november: "พฤศจิกายน",
    december: "ธันวาคม"
  },

  // Booking Warning Modal
  bookingWarning: {
    title: "สำคัญ: ต้องทำทุกอย่างให้เสร็จ",
    compactDescription: "หากต้องการจองสนาม คุณต้องทำทุกขั้นตอน ทั้งจ่ายเงินและส่งรูปหลักฐานการจ่ายเงินให้เรา",
    warningTitle: "⚠️ สำคัญมาก",
    warningMessage: "ถ้าคุณไม่ทำทุกขั้นตอนให้เสร็จ การจองจะไม่สำเร็จ",
    disclaimer: "BokBok Pickleball ไม่รับผิดชอบถ้าการจองไม่สำเร็จเพราะคุณทำไม่เสร็จ หากกดดำเนินการต่อ แสดงว่าคุณเข้าใจและยอมรับ",
    cancel: "ยกเลิกการจอง",
    continue: "ยอมรับและดำเนินการต่อ"
  }
};