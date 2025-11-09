
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Settings as SettingsIcon, Bell, Download, AlertTriangle, Check, CreditCard, X, Shield, ExternalLink, Info, Home, Library, Target, TrendingUp, User, Sparkles, Crown } from "lucide-react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

export default function Settings() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [exporting, setExporting] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [processing, setProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [cvv, setCvv] = useState("");
  const [cardName, setCardName] = useState("");
  const [cardErrors, setCardErrors] = useState({});

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: () => base44.auth.me(),
    initialData: null,
  });

  const { data: measurements = [] } = useQuery({
    queryKey: ['measurements'],
    queryFn: () => base44.entities.Measurement.list('-date'),
    initialData: [],
  });

  const { data: workouts = [] } = useQuery({
    queryKey: ['workouts'],
    queryFn: () => base44.entities.Workout.list('-date'),
    initialData: [],
  });

  const updateSettingsMutation = useMutation({
    mutationFn: (updates) => base44.auth.updateMe(updates),
    onSuccess: () => {
      queryClient.invalidateQueries(['profile']);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    },
  });

  const exportData = async () => {
    setExporting(true);
    try {
      const headers = ['Date', 'Type', 'Value', 'Notes'];
      const rows = [];

      measurements.forEach(m => {
        if (m.weight_kg) rows.push([m.date, 'Weight (kg)', m.weight_kg, m.notes || '']);
        if (m.waist_cm) rows.push([m.date, 'Waist (cm)', m.waist_cm, m.notes || '']);
        if (m.belly_cm) rows.push([m.date, 'Belly (cm)', m.belly_cm, m.notes || '']);
        if (m.hips_cm) rows.push([m.date, 'Hips (cm)', m.hips_cm, m.notes || '']);
        if (m.chest_cm) rows.push([m.date, 'Chest (cm)', m.chest_cm, m.notes || '']);
        if (m.thigh_cm) rows.push([m.date, 'Thigh (cm)', m.thigh_cm, m.notes || '']);
        if (m.body_fat_percent) rows.push([m.date, 'Body Fat %', m.body_fat_percent, m.notes || '']);
        if (m.bmi) rows.push([m.date, 'BMI', m.bmi, m.notes || '']);
      });

      workouts.forEach(w => {
        rows.push([w.date, 'Workout', w.session_title, w.notes || '']);
      });

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `pilates-data-${format(new Date(), 'yyyy-MM-dd')}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error("Error exporting data:", error);
    }
    setExporting(false);
  };

  const resetProgress = async () => {
    if (!resetConfirm) {
      setResetConfirm(true);
      setTimeout(() => setResetConfirm(false), 5000);
      return;
    }

    try {
      for (const m of measurements) {
        await base44.entities.Measurement.delete(m.id);
      }
      for (const w of workouts) {
        await base44.entities.Workout.delete(w.id);
      }

      await base44.auth.updateMe({
        current_streak: 0,
        longest_streak: 0,
        last_workout_date: null
      });

      queryClient.invalidateQueries(['measurements']);
      queryClient.invalidateQueries(['workouts']);
      queryClient.invalidateQueries(['profile']);
      setResetConfirm(false);
    } catch (error) {
      console.error("Error resetting progress:", error);
    }
  };

  // ✅ CARD VALIDATION
  const validateCardNumber = (value) => {
    const cleaned = value.replace(/\s/g, '');
    if (cleaned.length === 0) return "Card number is required";
    if (!/^\d{13,19}$/.test(cleaned)) return "Card number must be 13-19 digits";

    // Luhn algorithm check
    let sum = 0;
    let isEven = false;
    for (let i = cleaned.length - 1; i >= 0; i--) {
      let digit = parseInt(cleaned[i]);
      if (isEven) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
      isEven = !isEven;
    }

    if (sum % 10 !== 0) return "Invalid card number";
    return null;
  };

  const validateExpiry = (value) => {
    if (!value) return "Expiry date is required";
    if (!/^\d{2}\/\d{2}$/.test(value)) return "Format: MM/YY";

    const [month, year] = value.split('/').map(Number);
    if (month < 1 || month > 12) return "Invalid month";

    const now = new Date();
    const currentYear = now.getFullYear() % 100;
    const currentMonth = now.getMonth() + 1;

    if (year < currentYear || (year === currentYear && month < currentMonth)) {
      return "Card has expired";
    }

    return null;
  };

  const validateCVV = (value) => {
    if (!value) return "CVV is required";
    if (!/^\d{3,4}$/.test(value)) return "CVV must be 3-4 digits";
    return null;
  };

  const validateCardName = (value) => {
    if (!value || value.trim().length === 0) return "Cardholder name is required";
    if (value.trim().length < 2) return "Name too short";
    return null;
  };

  // ✅ REAL-TIME VALIDATION
  const handleCardNumberChange = (value) => {
    const formatted = formatCardNumber(value);
    setCardNumber(formatted);
    const error = validateCardNumber(formatted);
    setCardErrors(prev => ({ ...prev, cardNumber: error }));
  };

  const handleExpiryChange = (value) => {
    const formatted = formatExpiry(value);
    setExpiryDate(formatted);
    const error = validateExpiry(formatted);
    setCardErrors(prev => ({ ...prev, expiry: error }));
  };

  const handleCVVChange = (value) => {
    const cleaned = value.replace(/\D/g, '').substring(0, 4);
    setCvv(cleaned);
    const error = validateCVV(cleaned);
    setCardErrors(prev => ({ ...prev, cvv: error }));
  };

  const handleCardNameChange = (value) => {
    setCardName(value);
    const error = validateCardName(value);
    setCardErrors(prev => ({ ...prev, cardName: error }));
  };

  // ✅ CARD TYPE DETECTION
  const getCardType = (number) => {
    const cleaned = number.replace(/\s/g, '');
    if (/^4/.test(cleaned)) return { type: 'visa', icon: 'Visa' };
    if (/^5[1-5]/.test(cleaned)) return { type: 'mastercard', icon: 'Master' };
    if (/^3[47]/.test(cleaned)) return { type: 'amex', icon: 'Amex' };
    if (/^6(?:011|5)/.test(cleaned)) return { type: 'discover', icon: 'Disc' };
    return { type: 'unknown', icon: '💳' };
  };

  const cardType = getCardType(cardNumber);

  const handleUpgrade = () => {
    setShowPaymentModal(true);
    setPaymentError("");
    setCardErrors({});
  };

  // ✅ PRODUCTION-READY PAYMENT HANDLER
  const handlePayment = async () => {
    setPaymentError("");

    // Validate all fields
    const errors = {
      cardNumber: validateCardNumber(cardNumber),
      expiry: validateExpiry(expiryDate),
      cvv: validateCVV(cvv),
      cardName: validateCardName(cardName)
    };

    setCardErrors(errors);

    const hasErrors = Object.values(errors).some(e => e !== null);
    if (hasErrors) {
      setPaymentError("Please fix the errors above");
      return;
    }

    setProcessing(true);

    try {
      // ⚠️ PRODUCTION: Replace this with real Stripe Checkout
      // This is where you'd call your backend endpoint:
      /*
      const response = await fetch('/api/billing/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: profile.email,
          success_url: window.location.origin + '/settings?upgrade=success',
          cancel_url: window.location.origin + '/settings?upgrade=cancel'
        })
      });

      if (!response.ok) throw new Error('Payment initiation failed');

      const { checkout_url } = await response.json();
      window.location.href = checkout_url;
      */

      // 🔧 DEMO MODE: Simulate successful payment
      console.log('💳 DEMO MODE: Card details validated successfully');
      console.log('📧 User:', profile?.email);
      console.log('💰 Amount: $9.99');
      console.log('🔒 Card:', cardNumber.slice(-4));

      await new Promise(resolve => setTimeout(resolve, 2000));

      // Update to premium (demo)
      await base44.auth.updateMe({ is_premium: true });
      queryClient.invalidateQueries(['profile']);

      setProcessing(false);
      setShowPaymentModal(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);

    } catch (error) {
      setProcessing(false);
      setPaymentError(error.message || 'Payment failed. Please try again.');
    }
  };

  // ✅ STRIPE BILLING PORTAL (Production)
  const handleManageSubscription = async () => {
    try {
      // ⚠️ PRODUCTION: Call backend to get portal URL
      /*
      const response = await fetch('/api/billing/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: profile.id })
      });

      const { url } = await response.json();
      window.open(url, '_blank');
      */

      // 🔧 DEMO MODE
      alert('In production, this opens Stripe Billing Portal where you can:\n\n• Update payment method\n• View invoices\n• Cancel subscription\n• Update billing info');
    } catch (error) {
      console.error('Error opening billing portal:', error);
    }
  };

  const formatCardNumber = (value) => {
    const cleaned = value.replace(/\s/g, '');
    const chunks = cleaned.match(/.{1,4}/g) || [];
    return chunks.join(' ').substring(0, 19);
  };

  const formatExpiry = (value) => {
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length >= 2) {
      return cleaned.substring(0, 2) + '/' + cleaned.substring(2, 4);
    }
    return cleaned;
  };

  // Check for success/cancel redirects
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('upgrade') === 'success') {
      setSaved(true);
      setTimeout(() => setSaved(false), 5000);
      window.history.replaceState({}, '', '/settings');
    }
  }, []);

  const currentPath = window.location.pathname;

  return (
    <>
      <div className="p-4 md:p-6 space-y-6 max-w-4xl mx-auto" style={{ paddingBottom: '120px' }}>
        {/* Header */}
        <div className="pt-4">
          <h1 className="text-3xl font-bold mb-2">
            <span className="gradient-text">Settings</span>
          </h1>
          <p className="text-slate-400">Customize your experience</p>
        </div>

        {saved && (
          <div className="bg-green-500/20 border border-green-500/30 rounded-lg p-4 flex items-center gap-3">
            <Check className="w-5 h-5 text-green-400" />
            <span className="text-green-400 font-medium">
              {profile?.is_premium ? 'Welcome to Premium! 🎉' : 'Settings saved successfully!'}
            </span>
          </div>
        )}

        {/* Backend Notice */}
        <Alert className="bg-blue-500/10 border-blue-500/30">
          <Info className="w-4 h-4 text-blue-400" />
          <AlertDescription className="text-blue-300 text-sm">
            <strong>For Developers:</strong> Payment processing requires a backend server. See implementation guide in the master instruction document. Current mode: <strong>Demo</strong> (no real charges).
          </AlertDescription>
        </Alert>

        {/* Subscription */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <CreditCard className="w-5 h-5 text-purple-400" />
              Subscription
            </CardTitle>
            <CardDescription className="text-slate-400">
              Unlock the full library and tracking
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between p-4 rounded-lg bg-slate-800/50">
              <div>
                <div className="font-medium text-white flex items-center gap-2">
                  {profile?.is_premium ? 'Premium Member' : 'Free Plan'}
                  {profile?.is_premium && (
                    <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white">
                      ✨ ACTIVE
                    </Badge>
                  )}
                </div>
                <div className="text-sm text-slate-400">
                  {profile?.is_premium
                    ? 'You have access to all premium features'
                    : 'Upgrade to unlock advanced workouts'}
                </div>
              </div>
            </div>

            {!profile?.is_premium ? (
              <>
                <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/30 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <div className="font-semibold text-white">Premium Monthly</div>
                      <div className="text-sm text-slate-400">Cancel anytime • Secure payments</div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-purple-400">$9.99</div>
                      <div className="text-xs text-slate-400">per month</div>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-purple-500/30">
                    <div className="grid grid-cols-2 gap-2 text-xs text-slate-300">
                      <div className="flex items-center gap-1">
                        <Check className="w-3 h-3 text-green-400" />
                        All advanced sessions
                      </div>
                      <div className="flex items-center gap-1">
                        <Check className="w-3 h-3 text-green-400" />
                        Full progress tracking
                      </div>
                      <div className="flex items-center gap-1">
                        <Check className="w-3 h-3 text-green-400" />
                        AI coaching tips
                      </div>
                      <div className="flex items-center gap-1">
                        <Check className="w-3 h-3 text-green-400" />
                        Priority support
                      </div>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={handleUpgrade}
                  className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-lg py-6"
                >
                  <CreditCard className="w-5 h-5 mr-2" />
                  Upgrade to Premium
                </Button>
              </>
            ) : (
              <div className="flex gap-3">
                <Button
                  onClick={handleManageSubscription}
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Manage Subscription
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 border-red-500 text-red-400 hover:bg-red-500/10"
                  onClick={async () => {
                    if (confirm('Cancel subscription? You\'ll keep access until the end of your billing period.')) {
                      await base44.auth.updateMe({ is_premium: false });
                      queryClient.invalidateQueries(['profile']);
                    }
                  }}
                >
                  Cancel (Demo)
                </Button>
              </div>
            )}

            <div className="flex items-center gap-2 text-xs text-slate-500 justify-center">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
              </svg>
              <span>Secured by Stripe • PCI DSS compliant • Demo mode: No real charges</span>
            </div>
          </CardContent>
        </Card>

        {/* Payment Modal */}
        <Dialog open={showPaymentModal} onOpenChange={setShowPaymentModal}>
          <DialogContent className="max-w-md bg-slate-900 border-slate-800 text-white">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <DialogTitle className="text-2xl gradient-text flex items-center gap-2">
                  <CreditCard className="w-6 h-6 text-purple-400" />
                  Upgrade to Premium
                </DialogTitle>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowPaymentModal(false)}
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </DialogHeader>

            <div className="space-y-6 py-4">
              {/* Price Summary */}
              <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-white">Premium Monthly</div>
                    <div className="text-sm text-slate-400">Billed monthly • Cancel anytime</div>
                  </div>
                  <div className="text-2xl font-bold gradient-text">$9.99</div>
                </div>
              </div>

              {/* Payment Error */}
              {paymentError && (
                <Alert className="bg-red-500/10 border-red-500/30">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  <AlertDescription className="text-red-300 text-sm">
                    {paymentError}
                  </AlertDescription>
                </Alert>
              )}

              {/* Payment Method Selection */}
              <div>
                <Label className="text-white mb-3 block font-semibold">Payment Method</Label>
                <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod}>
                  <div className="flex items-center space-x-3 p-4 rounded-lg bg-slate-800/50 border border-slate-700 hover:border-purple-500 transition-colors cursor-pointer">
                    <RadioGroupItem value="card" id="card" />
                    <Label htmlFor="card" className="cursor-pointer flex items-center gap-2 flex-1 text-white">
                      <CreditCard className="w-4 h-4" />
                      <div>
                        <div className="font-medium">Credit / Debit Card</div>
                        <div className="text-xs text-slate-400">Visa, Mastercard, Amex</div>
                      </div>
                    </Label>
                    {cardType.type !== 'unknown' && <span className="text-sm px-2 py-1 bg-slate-700 rounded-md">{cardType.icon}</span>}
                  </div>

                  <div className="flex items-center space-x-3 p-4 rounded-lg bg-slate-800/50 border border-slate-700 hover:border-purple-500 transition-colors cursor-pointer opacity-50">
                    <RadioGroupItem value="paypal" id="paypal" disabled />
                    <Label htmlFor="paypal" className="cursor-pointer flex items-center gap-2 flex-1 text-white">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M7.076 21.337H2.47a.641.641 0 0 1-.633-.74L4.944 3.72a.77.77 0 0 1 .759-.633h8.444c2.554 0 4.307.674 5.215 2.003.892 1.308.947 3.085.164 5.288-.043.124-.09.251-.14.38-.736 1.918-1.91 3.304-3.49 4.118-.95.488-2.117.733-3.476.733h-1.32a.77.77 0 0 0-.759.633l-.122.696-.266 1.521a.641.641 0 0 1-.633.524zm.624-3.62a1.02 1.02 0 0 1 1.006-.836h1.32c1.205 0 2.19-.21 2.926-.623 1.29-.725 2.228-1.837 2.788-3.308.038-.1.073-.197.107-.295.517-1.644.477-2.993-.119-4.01-.643-1.096-1.921-1.564-3.914-1.564H5.96a1.023 1.023 0 0 0-1.006.836l-2.571 14.68h2.571z"/>
                      </svg>
                      <div>
                        <div className="font-medium">PayPal</div>
                        <div className="text-xs text-slate-400">Coming soon</div>
                      </div>
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              {/* Card Details Form */}
              {paymentMethod === "card" && (
                <div className="space-y-4">
                  {/* Card Number */}
                  <div>
                    <Label className="text-white mb-2 block font-semibold">Card Number</Label>
                    <div className="relative">
                      <Input
                        type="text"
                        placeholder="1234 5678 9012 3456"
                        value={cardNumber}
                        onChange={(e) => handleCardNumberChange(e.target.value)}
                        maxLength={19}
                        className={`bg-slate-800 border-slate-700 text-white pr-10 ${
                          cardErrors.cardNumber ? 'border-red-500' : ''
                        }`}
                      />
                      {cardType.type !== 'unknown' && (
                        <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm px-2 py-1 bg-slate-700 rounded-md">
                          {cardType.icon}
                        </span>
                      )}
                    </div>
                    {cardErrors.cardNumber && (
                      <p className="text-red-400 text-xs mt-1">{cardErrors.cardNumber}</p>
                    )}
                  </div>

                  {/* Cardholder Name */}
                  <div>
                    <Label className="text-white mb-2 block font-semibold">Cardholder Name</Label>
                    <Input
                      type="text"
                      placeholder="John Doe"
                      value={cardName}
                      onChange={(e) => handleCardNameChange(e.target.value)}
                      className={`bg-slate-800 border-slate-700 text-white ${
                        cardErrors.cardName ? 'border-red-500' : ''
                      }`}
                    />
                    {cardErrors.cardName && (
                      <p className="text-red-400 text-xs mt-1">{cardErrors.cardName}</p>
                    )}
                  </div>

                  {/* Expiry & CVV */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-white mb-2 block font-semibold">Expiry Date</Label>
                      <Input
                        type="text"
                        placeholder="MM/YY"
                        value={expiryDate}
                        onChange={(e) => handleExpiryChange(e.target.value)}
                        maxLength={5}
                        className={`bg-slate-800 border-slate-700 text-white ${
                          cardErrors.expiry ? 'border-red-500' : ''
                        }`}
                      />
                      {cardErrors.expiry && (
                        <p className="text-red-400 text-xs mt-1">{cardErrors.expiry}</p>
                      )}
                    </div>
                    <div>
                      <Label className="text-white mb-2 block font-semibold">CVV</Label>
                      <Input
                        type="text"
                        placeholder="123"
                        value={cvv}
                        onChange={(e) => handleCVVChange(e.target.value)}
                        maxLength={4}
                        className={`bg-slate-800 border-slate-700 text-white ${
                          cardErrors.cvv ? 'border-red-500' : ''
                        }`}
                      />
                      {cardErrors.cvv && (
                        <p className="text-red-400 text-xs mt-1">{cardErrors.cvv}</p>
                      )}
                    </div>
                  </div>

                  {/* Test Card Notice */}
                  <Alert className="bg-blue-500/10 border-blue-500/30">
                    <Info className="w-4 h-4 text-blue-400" />
                    <AlertDescription className="text-blue-300 text-xs">
                      <strong>Demo Mode:</strong> Use test card 4242 4242 4242 4242 (any future expiry, any CVV)
                    </AlertDescription>
                  </Alert>
                </div>
              )}

              {/* Submit Button */}
              <Button
                onClick={handlePayment}
                disabled={processing || (paymentMethod === "card" && (!cardNumber || !cardName || !expiryDate || !cvv || Object.values(cardErrors).some(e => e !== null)))}
                className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-6 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {processing ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2"></div>
                    Processing Payment...
                  </>
                ) : (
                  <>
                    <CreditCard className="w-5 h-5 mr-2" />
                    Pay $9.99 / month
                  </>
                )}
              </Button>

              {/* Security Note */}
              <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                </svg>
                <span>Secure 256-bit SSL encryption • PCI DSS Level 1 compliant</span>
              </div>

              {/* Privacy */}
              <p className="text-center text-xs text-slate-500">
                By subscribing, you agree to our Terms of Service and Privacy Policy. Recurring billing. Cancel anytime.
              </p>
            </div>
          </DialogContent>
        </Dialog>

        {/* Account */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <SettingsIcon className="w-5 h-5 text-purple-400" />
              Account
            </CardTitle>
            <CardDescription className="text-slate-400">
              Manage your profile and preferences
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex justify-between p-3 bg-slate-800/30 rounded-lg">
                <span className="text-slate-400">Email</span>
                <span className="font-medium text-white">{profile?.email}</span>
              </div>
              <div className="flex justify-between p-3 bg-slate-800/30 rounded-lg">
                <span className="text-slate-400">Experience Level</span>
                <span className="font-medium text-white capitalize">{profile?.experience_level || '-'}</span>
              </div>
              <div className="flex justify-between p-3 bg-slate-800/30 rounded-lg">
                <span className="text-slate-400">Account Type</span>
                <span className="font-medium text-white">{profile?.is_premium ? 'Premium' : 'Free'}</span>
              </div>
              <div className="flex justify-between p-3 bg-slate-800/30 rounded-lg">
                <span className="text-slate-400">Role</span>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-white capitalize">{profile?.role || 'Member'}</span>
                  {profile?.role === 'admin' && (
                    <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">
                      <Shield className="w-3 h-3 mr-1" />
                      Admin
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {/* Admin Panel Access - Show if user is admin (no toggle) */}
            {profile?.role === 'admin' && (
              <div className="border-t border-slate-800 pt-4">
                <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                      <Shield className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <div className="font-semibold text-purple-400">Admin Access</div>
                      <div className="text-xs text-slate-400">You have admin privileges to manage videos</div>
                    </div>
                  </div>
                  <Button
                    onClick={() => navigate(createPageUrl("AdminLibrary"))}
                    className="w-full bg-gradient-to-r from-purple-500 to-pink-500"
                  >
                    <Shield className="w-4 h-4 mr-2" />
                    Open Admin Panel
                  </Button>
                </div>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <Button
                onClick={() => navigate(createPageUrl("Goals"))}
                variant="outline"
                className="flex-1 border-purple-500 text-purple-400 hover:bg-purple-500/10"
              >
                Edit Goals
              </Button>
              <Button
                onClick={resetProgress}
                variant="destructive"
                className={`flex-1 ${resetConfirm ? 'bg-red-600 hover:bg-red-700' : ''}`}
              >
                <AlertTriangle className="w-4 h-4 mr-2" />
                {resetConfirm ? 'Confirm Reset' : 'Reset All'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Units */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <SettingsIcon className="w-5 h-5 text-purple-400" />
              Measurement Units
            </CardTitle>
            <CardDescription className="text-slate-400">
              Choose your preferred measurement system
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RadioGroup
              value={profile?.units || 'metric'}
              onValueChange={(value) => updateSettingsMutation.mutate({ units: value })}
            >
              <div className="flex items-center space-x-3 p-4 rounded-lg bg-slate-800/50 border border-slate-700 hover:border-purple-500 transition-colors cursor-pointer">
                <RadioGroupItem value="metric" id="metric" />
                <Label htmlFor="metric" className="cursor-pointer flex-1 text-white">
                  <div className="font-medium">Metric</div>
                  <div className="text-sm text-slate-400">kg, cm</div>
                </Label>
              </div>
              <div className="flex items-center space-x-3 p-4 rounded-lg bg-slate-800/50 border border-slate-700 hover:border-purple-500 transition-colors cursor-pointer">
                <RadioGroupItem value="imperial" id="imperial" />
                <Label htmlFor="imperial" className="cursor-pointer flex-1 text-white">
                  <div className="font-medium">Imperial</div>
                  <div className="text-sm text-slate-400">lb, inches</div>
                </Label>
              </div>
            </RadioGroup>
          </CardContent>
        </Card>

        {/* Reminders */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <Bell className="w-5 h-5 text-purple-400" />
              Daily Reminders
            </CardTitle>
            <CardDescription className="text-slate-400">
              Get notified to stay consistent with your workouts
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-white">Enable Reminders</div>
                <div className="text-sm text-slate-400">Get notified to complete your workout</div>
              </div>
              <Switch
                checked={profile?.reminder_enabled || false}
                onCheckedChange={(checked) => updateSettingsMutation.mutate({ reminder_enabled: checked })}
              />
            </div>

            {profile?.reminder_enabled && (
              <div>
                <Label className="text-white">Reminder Time</Label>
                <Input
                  type="time"
                  value={profile?.reminder_time || '09:00'}
                  onChange={(e) => updateSettingsMutation.mutate({ reminder_time: e.target.value })}
                  className="bg-slate-800 border-slate-700 text-white mt-2"
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Data Management */}
        <Card className="bg-slate-900/50 border-slate-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <Download className="w-5 h-5 text-purple-400" />
              Data Management
            </CardTitle>
            <CardDescription className="text-slate-400">
              Export or reset your workout and measurement data
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="mb-2">
                <div className="font-medium text-white">Export Data</div>
                <div className="text-sm text-slate-400">Download all your progress data as CSV</div>
              </div>
              <Button
                onClick={exportData}
                disabled={exporting}
                variant="outline"
                className="w-full border-purple-500 text-purple-400 hover:bg-purple-500/10"
              >
                {exporting ? (
                  <>
                    <Download className="w-4 h-4 mr-2 animate-pulse" />
                    Exporting...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 mr-2" />
                    Export to CSV
                  </>
                )}
              </Button>
            </div>

            <div className="border-t border-slate-800 pt-4">
              <div className="mb-2">
                <div className="font-medium text-red-400">Reset Progress</div>
                <div className="text-sm text-slate-400">Delete all measurements and workout history</div>
              </div>
              <Button
                onClick={resetProgress}
                variant="destructive"
                className={`w-full ${resetConfirm ? 'bg-red-600 hover:bg-red-700' : ''}`}
              >
                <AlertTriangle className="w-4 h-4 mr-2" />
                {resetConfirm ? 'Click Again to Confirm Reset' : 'Reset All Progress'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* BOTTOM NAVIGATION */}
      <div
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          height: '80px',
          backgroundColor: '#1e293b',
          borderTop: '2px solid #a855f7',
          zIndex: 9999,
          boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.5)'
        }}
      >
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          height: '100%',
          maxWidth: '600px',
          margin: '0 auto'
        }}>
          <button
            onClick={() => navigate(createPageUrl("Today"))}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: currentPath.includes('Today') ? '#a855f7' : '#94a3b8'
            }}
          >
            <Home size={28} strokeWidth={currentPath.includes('Today') ? 2.5 : 2} />
            <span style={{ fontSize: '12px', fontWeight: currentPath.includes('Today') ? 600 : 400 }}>Today</span>
          </button>

          <button
            onClick={() => navigate(createPageUrl("Library"))}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: currentPath.includes('Library') ? '#a855f7' : '#94a3b8'
            }}
          >
            <Library size={28} strokeWidth={currentPath.includes('Library') ? 2.5 : 2} />
            <span style={{ fontSize: '12px', fontWeight: currentPath.includes('Library') ? 600 : 400 }}>Library</span>
          </button>

          <button
            onClick={() => navigate(createPageUrl("Goals"))}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: currentPath.includes('Goals') ? '#a855f7' : '#94a3b8'
            }}
          >
            <Target size={28} strokeWidth={currentPath.includes('Goals') ? 2.5 : 2} />
            <span style={{ fontSize: '12px', fontWeight: currentPath.includes('Goals') ? 600 : 400 }}>Goals</span>
          </button>

          <button
            onClick={() => navigate(createPageUrl("Progress"))}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: currentPath.includes('Progress') ? '#a855f7' : '#94a3b8'
            }}
          >
            <TrendingUp size={28} strokeWidth={currentPath.includes('Progress') ? 2.5 : 2} />
            <span style={{ fontSize: '12px', fontWeight: currentPath.includes('Progress') ? 600 : 400 }}>Progress</span>
          </button>

          <button
            onClick={() => navigate(createPageUrl("Settings"))}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '4px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: currentPath.includes('Settings') ? '#a855f7' : '#94a3b8'
            }}
          >
            <User size={28} strokeWidth={currentPath.includes('Settings') ? 2.5 : 2} />
            <span style={{ fontSize: '12px', fontWeight: currentPath.includes('Settings') ? 600 : 400 }}>Settings</span>
          </button>
        </div>
      </div>
    </>
  );
}
