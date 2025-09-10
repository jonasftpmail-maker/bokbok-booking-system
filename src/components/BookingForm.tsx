import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, User, QrCode } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import QRPayment from './QRPayment';
import PaymentSlipUpload from './PaymentSlipUpload';
import DiscountCodeInput from './DiscountCodeInput';
import BookingWarningModal from './BookingWarningModal';
import { StripePaymentFlow } from './StripePaymentFlow';
import { useStripeSettings } from '@/hooks/useSystemSettings';
import { formatDateForDatabase } from '@/utils/dateUtils';

interface BookingSlot {
  courtId: number;
  timeSlots: string[];
  date: Date;
}

interface BookingFormProps {
  bookingSlots: BookingSlot[];
  onCancel: () => void;
  onSuccess: () => void;
}

const BookingForm = ({ bookingSlots, onCancel, onSuccess }: BookingFormProps) => {
  const [formData, setFormData] = useState({
    players: 2,
    notes: ''
  });
  const [courts, setCourts] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [showPaymentSlipUpload, setShowPaymentSlipUpload] = useState(false);
  const [showStripePayment, setShowStripePayment] = useState(false);
  const [stripeBookingData, setStripeBookingData] = useState<{
    bookingId: string;
    amount: number;
    customerEmail: string;
    courtNames: string;
    timeSlots: string;
    bookingDate: string;
    originalAmount: number;
  } | null>(null);
  const [bookingIds, setBookingIds] = useState<string[]>([]);
  const [dynamicPricing, setDynamicPricing] = useState<{[key: string]: number}>({});
  const [appliedDiscount, setAppliedDiscount] = useState<{
    code: string;
    amount: number;
    finalAmount: number;
  } | null>(null);
  const [showWarningModal, setShowWarningModal] = useState(true);
  const [hasSeenWarning, setHasSeenWarning] = useState(false);
  const { toast } = useToast();
  const { t } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { enabled: stripeEnabled } = useStripeSettings();

  // Court type detection helpers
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

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;

      // Fetch court details for all courts
      const courtIds = bookingSlots.map(slot => slot.courtId);
      
      const { data: courtsData } = await supabase
        .from('courts')
        .select('*')
        .in('id', courtIds);
      setCourts(courtsData || []);

      // Fetch user profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      setProfile(profileData);

      // Fetch dynamic pricing for each time slot
      if (courtsData) {
        const pricingMap: {[key: string]: number} = {};

        for (const bookingSlot of bookingSlots) {
          const targetDay = bookingSlot.date.getDay() === 0 ? 7 : bookingSlot.date.getDay();
          
          for (const timeSlot of bookingSlot.timeSlots) {
            try {
              const { data: priceData, error: priceError } = await supabase
                .rpc('get_court_price', {
                  _court_id: bookingSlot.courtId,
                  _time: timeSlot,
                  _day_of_week: targetDay
                });
              
              if (priceError) {
                console.error('Error fetching price for time slot', timeSlot, priceError);
                const court = courtsData.find(c => c.id === bookingSlot.courtId);
                pricingMap[`${bookingSlot.courtId}-${timeSlot}`] = court?.price_per_hour || 0;
              } else {
                pricingMap[`${bookingSlot.courtId}-${timeSlot}`] = priceData || 0;
              }
            } catch (error) {
              console.error('Error fetching price for slot:', error);
            }
          }
        }

        setDynamicPricing(pricingMap);
      }
    };

    fetchData();
  }, [bookingSlots, user]);


  const formatTime = (time: string) => {
    const startTime = time;
    const endTime = String(parseInt(time) + 1).padStart(2, '0') + ':00';
    return `${startTime}–${endTime}`;
  };

  // Calculate total slots count
  const totalSlots = bookingSlots.reduce((total, slot) => total + slot.timeSlots.length, 0);

  // Calculate amounts by court type
  const { outdoorSlots, premiumSlots } = categorizeBookingSlots(bookingSlots);

  // Calculate outdoor amount (pay at venue)
  const outdoorAmount = Object.keys(dynamicPricing).length > 0
    ? outdoorSlots.reduce((total, slot) => {
        return total + slot.timeSlots.reduce((slotTotal, timeSlot) => {
          const slotPrice = dynamicPricing[`${slot.courtId}-${timeSlot}`] || 0;
          return slotTotal + slotPrice;
        }, 0);
      }, 0)
    : outdoorSlots.reduce((total, slot) => {
        const court = courts.find(c => c.id === slot.courtId);
        const fallbackPrice = (court?.price_per_hour || 0) * slot.timeSlots.length;
        return total + fallbackPrice;
      }, 0);

  // Calculate premium amount (pay online)
  const premiumAmount = Object.keys(dynamicPricing).length > 0
    ? premiumSlots.reduce((total, slot) => {
        return total + slot.timeSlots.reduce((slotTotal, timeSlot) => {
          const slotPrice = dynamicPricing[`${slot.courtId}-${timeSlot}`] || 0;
          return slotTotal + slotPrice;
        }, 0);
      }, 0)
    : premiumSlots.reduce((total, slot) => {
        const court = courts.find(c => c.id === slot.courtId);
        const fallbackPrice = (court?.price_per_hour || 0) * slot.timeSlots.length;
        return total + fallbackPrice;
      }, 0);

  // Total for display
  const originalAmount = outdoorAmount + premiumAmount;

  // Amount to charge online (only premium courts)
  const onlineChargeAmount = premiumAmount;
  const finalAmount = appliedDiscount 
    ? Math.max(0, onlineChargeAmount - appliedDiscount.amount)
    : onlineChargeAmount;
  const discountAmount = appliedDiscount ? appliedDiscount.amount : 0;

  const handleDiscountApplied = (discountCode: string, discountAmount: number, finalAmount: number) => {
    setAppliedDiscount({
      code: discountCode,
      amount: discountAmount,
      finalAmount
    });
  };

  const handleDiscountRemoved = () => {
    setAppliedDiscount(null);
  };

  const handleWarningContinue = () => {
    setShowWarningModal(false);
    setHasSeenWarning(true);
  };

  const handleWarningCancel = () => {
    setShowWarningModal(false);
    onCancel();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // 1.1 Entry Point Logging
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] 🎬 BOOKING FORM SUBMISSION STARTED`, {
      userId: user?.id || 'NO_USER',
      userEmail: user?.email || 'NO_EMAIL',
      bookingSlots: bookingSlots,
      bookingSlotsLength: bookingSlots.length,
      premiumAmount,
      outdoorAmount,
      stripeEnabled: stripeEnabled,
      formData,
      isMultiSlotPotential: bookingSlots.length > 1 || bookingSlots.some(slot => slot.timeSlots.length > 1)
    });
    
    if (!user || courts.length === 0) {
      console.log(`[${new Date().toISOString()}] ❌ EARLY RETURN: No user or courts`);
      return;
    }

    // Validate that all slots are from the same date
    const uniqueDates = new Set(bookingSlots.map(slot => formatDateForDatabase(slot.date)));
    if (uniqueDates.size > 1) {
      toast({
        title: 'Invalid Selection',
        description: 'Please select slots from the same date only.',
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const { outdoorSlots, premiumSlots } = categorizeBookingSlots(bookingSlots);
      
      // 1.2 Flow Decision Logging - Slot Categorization
      const timestamp2 = new Date().toISOString();
      console.log(`[${timestamp2}] 🔀 FLOW DECISION: Slot Categorization`, {
        premiumSlots: premiumSlots.map(s => ({ courtId: s.courtId, timeSlotsLength: s.timeSlots.length })),
        outdoorSlots: outdoorSlots.map(s => ({ courtId: s.courtId, timeSlotsLength: s.timeSlots.length })),
        stripeEnabled
      });
      
      // Determine booking status and payment method
      let bookingStatus: string;
      let paymentMethod: string;
      let paymentConfirmed: boolean;
      let chargeAmount: number;

      if (premiumSlots.length === 0) {
        // Outdoor-only booking
        bookingStatus = 'confirmed';
        paymentMethod = 'pay_at_venue'; 
        paymentConfirmed = true;
        chargeAmount = 0; // No online charge
      } else {
        // Has premium courts - check if Stripe is enabled
        if (stripeEnabled) {
          bookingStatus = 'pending';
          paymentMethod = 'stripe_payment';
          paymentConfirmed = false;
          chargeAmount = finalAmount;
        } else {
          bookingStatus = 'pending';
          paymentMethod = 'payment_slip';
          paymentConfirmed = false;
          chargeAmount = finalAmount;
        }
      }

      // 1.2 Flow Decision Logging - Payment Setup
      const timestamp3 = new Date().toISOString();
      console.log(`[${timestamp3}] 🔀 FLOW DECISION: Payment Setup`, {
        premiumSlotsLength: premiumSlots.length,
        bookingStatus,
        paymentMethod,
        paymentConfirmed,
        chargeAmount,
        finalAmount,
        willCreateBooking: premiumSlots.length > 0 || outdoorSlots.length > 0
      });

      // Create single booking record (existing logic structure)
      const isMultiSlotBooking = bookingSlots.length > 1 || bookingSlots.some(slot => slot.timeSlots.length > 1);
      
      // Declare booking variable to share between branches and payment flow
      let createdBooking: any = null;
      let createdBookingId: string | null = null;
      
      if (isMultiSlotBooking) {
        // Multi-slot booking logic (existing structure)
        const slotsByDate = new Map<string, {courtIds: number[], timeSlots: string[]}>();
        
        bookingSlots.forEach(slot => {
          const dateKey = formatDateForDatabase(slot.date);
          if (!slotsByDate.has(dateKey)) {
            slotsByDate.set(dateKey, { courtIds: [], timeSlots: [] });
          }
          
          const dateGroup = slotsByDate.get(dateKey)!;
          slot.timeSlots.forEach(timeSlot => {
            dateGroup.courtIds.push(slot.courtId);
            dateGroup.timeSlots.push(timeSlot);
          });
        });

        const dateEntry = Array.from(slotsByDate.entries())[0];
        const [bookingDate, { courtIds: allCourtIds, timeSlots: allTimeSlots }] = dateEntry;

        // 1.3 Pre-Insert Validation & Logging - Multi-slot
        const timestamp4 = new Date().toISOString();
        const validatedDate = formatDateForDatabase(bookingSlots[0].date);
        console.log(`[${timestamp4}] Date Utils (Multi): Input ${bookingSlots[0].date.toISOString()}, Output ${validatedDate}`);

        if (!validatedDate || validatedDate === 'Invalid Date' || isNaN(Date.parse(validatedDate))) {
          console.log(`[${timestamp4}] ❌ INVALID DATE (Multi): Skipping insert`);
          throw new Error(`Invalid booking date: ${validatedDate} from ${bookingSlots[0].date}`);
        }

        if (!allCourtIds.length || !allTimeSlots.length) {
          console.log(`[${timestamp4}] ❌ EMPTY DATA (Multi): Skipping insert`);
          throw new Error(`Empty data in multi-slot: courts ${allCourtIds}, slots ${allTimeSlots}`);
        }

        if (!user.id || typeof user.id !== 'string' || user.id.length < 30) {
          console.log(`[${timestamp4}] ❌ INVALID USER ID (Multi): ${user.id}`);
          throw new Error(`Invalid user ID: ${user.id}`);
        }

        console.log(`[${timestamp4}] 📝 About to create MULTI-SLOT booking with EXACT payload:`, {
          user_id: user.id,
          booking_date: validatedDate,
          total_amount: chargeAmount,
          original_amount: originalAmount,
          court_ids: allCourtIds,
          time_slots: allTimeSlots,
          payment_method: paymentMethod,
          status: bookingStatus,
          is_multi_slot_booking: true,
          discount_code: appliedDiscount?.code || null,
          discount_amount: appliedDiscount ? appliedDiscount.amount : 0,
          player_count: formData.players,
          special_notes: formData.notes,
          payment_confirmed: paymentConfirmed
        });

        const { data: booking, error } = await supabase
          .from('bookings')
          .insert({
            user_id: user.id,
            booking_date: validatedDate,
            total_amount: chargeAmount, // Only charge for premium courts
            original_amount: originalAmount, // Full booking value for records
            discount_code: appliedDiscount?.code || null,
            discount_amount: appliedDiscount ? appliedDiscount.amount : 0,
            player_count: formData.players,
            special_notes: formData.notes,
            status: bookingStatus,
            payment_method: paymentMethod,
            payment_confirmed: paymentConfirmed,
            is_multi_slot_booking: true,
            court_ids: allCourtIds,
            time_slots: allTimeSlots,
            court_id: null,
            time_slot: null
          })
          .select()
          .single();

        // 1.4 Enhanced Supabase Error Handling - Multi-slot
        if (error) {
          const timestamp6 = new Date().toISOString();
          console.log(`[${timestamp6}] ❌ SUPABASE INSERT ERROR (Multi):`, {
            message: error.message,
            code: error.code,
            details: error.details,
            hint: error.hint,
            fullError: error
          });
          throw error;
        }

        // Handle null data case even when error is null
        if (!booking || !booking.id) {
          const timestamp6b = new Date().toISOString();
          console.log(`[${timestamp6b}] ❌ INSERT "SUCCEEDED" BUT NO DATA/ID (Multi):`, {
            hasData: !!booking,
            dataKeys: booking ? Object.keys(booking) : 'null',
            bookingId: booking?.id || 'MISSING'
          });
          throw new Error('No booking ID returned from multi-slot insert');
        }
        
        // 1.5 Success Confirmation Logging - Multi-slot
        const timestamp6c = new Date().toISOString();
        console.log(`[${timestamp6c}] ✅ MULTI-SLOT booking created successfully:`, {
          bookingId: booking.id,
          fullBooking: booking
        });
        
        // Store booking data for payment flow
        createdBooking = booking;
        createdBookingId = booking.id;
        
        setBookingIds([booking.id]);
        console.log(`[${new Date().toISOString()}] ✅ MULTI-SLOT setBookingIds called with:`, [booking.id]);
        
      } else {
        // Single slot booking (existing structure)
        const bookingSlot = bookingSlots[0];
        const timeSlot = bookingSlot.timeSlots[0];

        // 1.3 Pre-Insert Validation & Logging - Single-slot
        const timestamp5 = new Date().toISOString();
        const validatedDate = formatDateForDatabase(bookingSlot.date);
        console.log(`[${timestamp5}] Date Utils (Single): Input ${bookingSlot.date.toISOString()}, Output ${validatedDate}`);

        if (!validatedDate || validatedDate === 'Invalid Date' || isNaN(Date.parse(validatedDate))) {
          console.log(`[${timestamp5}] ❌ INVALID DATE (Single): Skipping insert`);
          throw new Error(`Invalid booking date: ${validatedDate} from ${bookingSlot.date}`);
        }

        if (!bookingSlot.courtId || !timeSlot) {
          console.log(`[${timestamp5}] ❌ EMPTY DATA (Single): Skipping insert`);
          throw new Error(`Empty data in single-slot: court ${bookingSlot.courtId}, slot ${timeSlot}`);
        }

        if (!user.id || typeof user.id !== 'string' || user.id.length < 30) {
          console.log(`[${timestamp5}] ❌ INVALID USER ID (Single): ${user.id}`);
          throw new Error(`Invalid user ID: ${user.id}`);
        }

        console.log(`[${timestamp5}] 📝 About to create SINGLE-SLOT booking with EXACT payload:`, {
          user_id: user.id,
          court_id: bookingSlot.courtId,
          booking_date: validatedDate,
          time_slot: timeSlot,
          total_amount: chargeAmount,
          original_amount: originalAmount,
          payment_method: paymentMethod,
          status: bookingStatus,
          is_multi_slot_booking: false,
          discount_code: appliedDiscount?.code || null,
          discount_amount: appliedDiscount ? appliedDiscount.amount : 0,
          player_count: formData.players,
          special_notes: formData.notes,
          payment_confirmed: paymentConfirmed,
          court_ids: [bookingSlot.courtId],
          time_slots: [timeSlot]
        });

        const { data: booking, error } = await supabase
          .from('bookings')
          .insert({
            user_id: user.id,
            court_id: bookingSlot.courtId,
            booking_date: validatedDate,
            time_slot: timeSlot,
            total_amount: chargeAmount, // Only charge for premium courts
            original_amount: originalAmount, // Full booking value for records
            discount_code: appliedDiscount?.code || null,
            discount_amount: appliedDiscount ? appliedDiscount.amount : 0,
            player_count: formData.players,
            special_notes: formData.notes,
            status: bookingStatus,
            payment_method: paymentMethod,
            payment_confirmed: paymentConfirmed,
            is_multi_slot_booking: false,
            court_ids: [bookingSlot.courtId],
            time_slots: [timeSlot]
          })
          .select()
          .single();

        // 1.4 Enhanced Supabase Error Handling - Single-slot
        if (error) {
          const timestamp7 = new Date().toISOString();
          console.log(`[${timestamp7}] ❌ SUPABASE INSERT ERROR (Single):`, {
            message: error.message,
            code: error.code,
            details: error.details,
            hint: error.hint,
            fullError: error
          });
          throw error;
        }

        // Handle null data case even when error is null
        if (!booking || !booking.id) {
          const timestamp7b = new Date().toISOString();
          console.log(`[${timestamp7b}] ❌ INSERT "SUCCEEDED" BUT NO DATA/ID (Single):`, {
            hasData: !!booking,
            dataKeys: booking ? Object.keys(booking) : 'null',
            bookingId: booking?.id || 'MISSING'
          });
          throw new Error('No booking ID returned from single-slot insert');
        }

        // 1.5 Success Confirmation Logging - Single-slot
        const timestamp7c = new Date().toISOString();
        console.log(`[${timestamp7c}] ✅ SINGLE-SLOT booking created successfully:`, {
          bookingId: booking.id,
          fullBooking: booking
        });

        // Store booking data for payment flow
        createdBooking = booking;
        createdBookingId = booking.id;

        setBookingIds([booking.id]);
        console.log(`[${new Date().toISOString()}] ✅ SINGLE-SLOT setBookingIds called with:`, [booking.id]);
      }

      toast({
        title: t('booking.bookingCreated'),
        description: t('booking.bookingCreatedMessage'),
      });

      // 1.6 Post-Creation Flow Logging
      const timestamp8 = new Date().toISOString();
      console.log(`[${timestamp8}] 🔍 POST-CREATION STATE CHECK:`, {
        bookingIds,
        bookingIdsLength: bookingIds.length,
        firstBookingId: bookingIds[0],
        createdBookingId: createdBookingId,
        bookingStatus,
        paymentMethod,
        chargeAmount
      });

      // Booking ID validation guard
      if (!createdBookingId) {
        const timestampError = new Date().toISOString();
        console.log(`[${timestampError}] ❌ CRITICAL: No booking ID created, cannot proceed to payment`);
        toast({
          title: 'Booking Creation Failed',
          description: 'Unable to create booking record. Please try again.',
          variant: "destructive",
        });
        setIsSubmitting(false);
        return;
      }

      // Conditional flow based on booking type
      if (bookingStatus === 'confirmed') {
        // Outdoor-only: Skip payment, navigate to confirmation page
        const params = new URLSearchParams({
          bookingId: createdBookingId,
          court: bookingSlots.map(slot => 
            courts.find(c => c.id === slot.courtId)?.name || `Court ${slot.courtId}`
          ).join(', '),
          timeSlots: bookingSlots.flatMap(slot => slot.timeSlots).join(', '),
          date: formatDateForDatabase(bookingSlots[0].date),
          amount: '0',
          paymentMethod: 'pay_at_venue'
        });
        navigate(`/booking-confirmation?${params.toString()}`);
      } else if (paymentMethod === 'stripe_payment') {
        // Premium courts with Stripe: Populate data and show flow
        const computedCourtNames = bookingSlots.map(slot => 
          courts.find(c => c.id === slot.courtId)?.name || `Court ${slot.courtId}`
        ).join(', ');
        const computedTimeSlots = bookingSlots.flatMap(slot => 
          slot.timeSlots.map(time => `${time}:00`)
        ).join(', ');
        
        // Enhanced Stripe setup logging
        const timestamp9 = new Date().toISOString();
        console.log(`[${timestamp9}] 🚀 SETTING UP STRIPE PAYMENT:`, {
          bookingIds: bookingIds,
          bookingIdsLength: bookingIds.length,
          firstBookingId: bookingIds[0],
          createdBookingId: createdBookingId,
          chargeAmount,
          userEmail: user.email || 'NO_EMAIL',
          computedCourtNames,
          computedTimeSlots
        });

        setStripeBookingData({
          bookingId: createdBookingId,
          amount: chargeAmount,
          customerEmail: user.email || '',
          courtNames: computedCourtNames,
          timeSlots: computedTimeSlots,
          bookingDate: formatDateForDatabase(bookingSlots[0].date),
          originalAmount: originalAmount,
        });
        setShowStripePayment(true);
      } else {
        // Premium courts with manual payment: Show existing payment flow
        setShowPayment(true);
      }

    } catch (error: any) {
      toast({
        title: t('booking.bookingError'),
        description: error.message,
        variant: "destructive",
      });
    }
    
    setIsSubmitting(false);
  };

  const handlePaymentComplete = () => {
    
    setShowPayment(false);
    setShowPaymentSlipUpload(true);
  };

  const handlePaymentSlipComplete = async (wasConfirmed: boolean) => {
    if (wasConfirmed) {
      toast({
        title: t('payment.bookingConfirmed'),
        description: t('payment.bookingConfirmedMessage'),
      });
    } else {
      toast({
        title: t('payment.paymentSubmitted'),
        description: t('payment.paymentSubmittedMessage'),
      });
    }

    onSuccess();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  if (courts.length === 0 || !profile) {
    return <div className="text-center">{t('common.loading')}</div>;
  }

  // Show warning modal if user hasn't seen it yet
  if (showWarningModal) {
    return (
      <BookingWarningModal
        isOpen={true}
        onContinue={handleWarningContinue}
        onCancel={handleWarningCancel}
      />
    );
  }

  // Prepare data for payment components
  const allTimeSlots = bookingSlots.flatMap(slot => slot.timeSlots);
  const firstDate = bookingSlots[0].date;
  const courtNames = bookingSlots.map(slot => {
    const court = courts.find(c => c.id === slot.courtId);
    return court?.name || `Court ${slot.courtId}`;
  }).join(', ');

  if (showPaymentSlipUpload) {
    return (
      <PaymentSlipUpload
        courtName={courtNames}
        timeSlots={allTimeSlots}
        date={firstDate}
        totalAmount={finalAmount}
        bookingIds={bookingIds}
        onBack={() => {
          setShowPaymentSlipUpload(false);
          setShowPayment(true);
        }}
        onComplete={handlePaymentSlipComplete}
      />
    );
  }

  if (showPayment) {
    return (
      <QRPayment
        courtName={courtNames}
        timeSlots={allTimeSlots}
        date={firstDate}
        totalAmount={finalAmount}
        onBack={() => setShowPayment(false)}
        onPaymentComplete={handlePaymentComplete}
      />
    );
  }

  if (showStripePayment && stripeBookingData) {
    return (
      <StripePaymentFlow
        bookingId={stripeBookingData.bookingId}
        amount={stripeBookingData.amount}
        customerEmail={stripeBookingData.customerEmail}
        courtNames={stripeBookingData.courtNames}
        timeSlots={stripeBookingData.timeSlots}
        bookingDate={stripeBookingData.bookingDate}
        originalAmount={stripeBookingData.originalAmount}
        onBack={() => {
          setShowStripePayment(false);
          setStripeBookingData(null);
          setBookingIds([]);
        }}
        onSuccess={onSuccess}
      />
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <Button 
          variant="ghost" 
          onClick={onCancel}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          {t('booking.backToSelection')}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{t('booking.title')}</CardTitle>
          <div className="bg-green-50 p-4 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">{t('booking.summary')}</h3>
                <div className="text-sm text-gray-600 space-y-1">
                  {bookingSlots.map((slot, index) => {
                    const court = courts.find(c => c.id === slot.courtId);
                    return (
                      <p key={index}>
                        {court?.name} • {[...slot.timeSlots].sort().map(time => formatTime(time)).join(', ')} • {slot.date.toLocaleDateString()}
                      </p>
                    );
                  })}
                </div>
                <p className="text-sm font-medium text-green-700 mt-1">
                  {t('booking.slotsSelectedCount', { 
                    count: totalSlots, 
                    plural: totalSlots > 1 ? 's' : '' 
                  })}
                </p>
              </div>
              <Badge className="bg-green-600">฿{(finalAmount / 100).toFixed(2)}</Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Contact Information */}
            <div className="space-y-4">
              <h4 className="font-semibold flex items-center">
                <User className="w-4 h-4 mr-2" />
                {t('booking.contactInfo')}
              </h4>
              
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>{t('booking.fullName')}</Label>
                  <Input value={profile.full_name || ''} disabled className="bg-gray-50" />
                </div>
                
                <div>
                  <Label>{t('common.email')}</Label>
                  <Input value={profile.email || ''} disabled className="bg-gray-50" />
                </div>
              </div>

              {profile.phone && (
                <div>
                  <Label>{t('common.phone')}</Label>
                  <Input value={profile.phone} disabled className="bg-gray-50" />
                </div>
              )}
            </div>


            {/* Discount Code Section */}
            <div className="space-y-4">
              <h4 className="font-semibold flex items-center">
                <QrCode className="w-4 h-4 mr-2" />
                {t('booking.discountCode')}
              </h4>
              
              <DiscountCodeInput
                originalAmount={originalAmount}
                onDiscountApplied={handleDiscountApplied}
                onDiscountRemoved={handleDiscountRemoved}
                appliedDiscount={appliedDiscount ? {
                  code: appliedDiscount.code,
                  amount: appliedDiscount.amount
                } : null}
              />
            </div>

            {/* Payment Summary */}
            {appliedDiscount && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h4 className="font-semibold text-green-800 mb-2">{t('booking.paymentSummary')}</h4>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>{t('booking.originalAmount')}</span>
                    <span>฿{(originalAmount / 100).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-green-600">
                    <span>{t('booking.discount', { code: appliedDiscount.code })}</span>
                    <span>-฿{(discountAmount / 100).toFixed(2)}</span>
                  </div>
                  <div className="border-t border-green-200 pt-1 flex justify-between font-semibold">
                    <span>{t('booking.totalAmount')}</span>
                    <span>฿{(finalAmount / 100).toFixed(2)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Cancellation & Refund Policy */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-semibold text-blue-800 mb-3">{t('booking.cancellationPolicy')}</h4>
              <div className="space-y-3 text-sm text-blue-700">
                <div>
                  <strong>{t('booking.cancellationTerms.moreThan24Hours')}</strong>
                  <p className="mt-1">{t('booking.cancellationTerms.moreThan24HoursDetails')}</p>
                </div>
                
                <div>
                  <strong>{t('booking.cancellationTerms.lessThan24Hours')}</strong>
                  <p className="mt-1">{t('booking.cancellationTerms.lessThan24HoursDetails')}</p>
                </div>
                
                <div>
                  <strong>{t('booking.cancellationTerms.transferOption')}</strong>
                  <p className="mt-1">{t('booking.cancellationTerms.transferDetails')}</p>
                </div>
                
                <div>
                  <strong>{t('booking.cancellationTerms.weatherInterruption')}</strong>
                  <p className="mt-1">{t('booking.cancellationTerms.weatherDetails')}</p>
                  <ul className="mt-1 ml-4 list-disc space-y-1">
                    <li>{t('booking.cancellationTerms.weather0to50')}</li>
                    <li>{t('booking.cancellationTerms.weather51to74')}</li>
                    <li>{t('booking.cancellationTerms.weather75plus')}</li>
                  </ul>
                </div>
                
                <p className="text-xs italic">{t('booking.cancellationTerms.timingNote')}</p>
              </div>
            </div>

            {/* Payment Breakdown */}
            {outdoorAmount > 0 && premiumAmount > 0 && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-2">
                <h3 className="font-medium text-blue-900">Payment Breakdown</h3>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Premium Courts (Pay Now):</span>
                    <span>฿{(premiumAmount / 100).toFixed(0)}</span>
                  </div>
                  <div className="flex justify-between text-green-700">
                    <span>Outdoor Courts (Pay at Venue):</span>
                    <span>฿{(outdoorAmount / 100).toFixed(0)}</span>
                  </div>
                  <div className="border-t border-blue-200 pt-1 flex justify-between font-medium">
                    <span>Total Booking Value:</span>
                    <span>฿{((outdoorAmount + premiumAmount) / 100).toFixed(0)}</span>
                  </div>
                </div>
              </div>
            )}

            {outdoorAmount > 0 && premiumAmount === 0 && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center space-x-2">
                  <div className="text-green-600">✓</div>
                  <div>
                    <p className="font-medium text-green-900">Pay at Venue</p>
                    <p className="text-sm text-green-700">
                      All selected courts are outdoor courts. Pay ฿{(outdoorAmount / 100).toFixed(0)} when you arrive.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <Button 
              type="submit" 
              className="w-full bg-green-600 hover:bg-green-700 h-12 text-lg"
              disabled={isSubmitting}
            >
              {isSubmitting ? t('booking.creatingBooking') : t('booking.createBooking', { amount: (finalAmount / 100).toFixed(2) })}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default BookingForm;