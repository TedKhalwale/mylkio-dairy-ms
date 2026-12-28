'use client';

import React, { useState, useEffect } from 'react';
import { Buyer, Delivery, Language, PaymentRecord } from '@/types';
import { translations } from '@/lib/translations';
import { farmToday } from '@/lib/dates';
import { acceptedLitres as accepted, deliveryCharge } from '@/lib/ledger';
import { X, Check, Truck, AlertCircle } from 'lucide-react';

interface RecordDeliveryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (delivery: Omit<Delivery, 'id' | 'createdAt' | 'farmId' | 'synced'>, paymentMethod: PaymentRecord['paymentMethod']) => void;
  buyers: Buyer[];
  lang: Language;
}

export const RecordDeliveryModal: React.FC<RecordDeliveryModalProps> = ({
  isOpen,
  onClose,
  onSave,
  buyers,
  lang,
}) => {
  const t = translations[lang];

  const [buyerId, setBuyerId] = useState(buyers[0]?.id || '');
  const [date, setDate] = useState(farmToday());
  const [paymentMethod, setPaymentMethod] = useState<PaymentRecord['paymentMethod']>('cash');
  const [kg, setKg] = useState(false);
  const [density, setDensity] = useState('1.03');
  const [kgPrice, setKgPrice] = useState('');
  const [litres, setLitres] = useState<string>('');
  const [ratePerLitre, setRatePerLitre] = useState<number>(48);
  const [rejectedLitres, setRejectedLitres] = useState<string>('0');
  const [adjustmentKSh, setAdjustmentKSh] = useState<string>('0');
  const [amountPaid, setAmountPaid] = useState<string>('0');
  const [notes, setNotes] = useState('');
  const [slipReference, setSlipReference] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [error, setError] = useState('');

  const selectedBuyer = buyers.find((b) => b.id === buyerId);

  useEffect(() => {
    if (selectedBuyer) {
      setRatePerLitre(selectedBuyer.ratePerLitre);
      setKgPrice('');
    }
  }, [selectedBuyer?.id, selectedBuyer?.ratePerLitre]);

  useEffect(() => {
    if (buyers.length > 0 && !buyerId) {
      setBuyerId(buyers[0].id);
    }
  }, [buyers, buyerId]);

  // A modal left open overnight must not keep yesterday's date.
  useEffect(() => {
    if (isOpen) setDate(farmToday());
  }, [isOpen]);

  if (!isOpen) return null;

  const delivered = Number(litres);
  const rejected = Number(rejectedLitres);
  const factor = kg && Number(density) > 0 ? Number(density) : 1;
  const numLitres = delivered / factor;
  const numRejected = rejected / factor;
  const numAdjustment = parseFloat(adjustmentKSh) || 0;
  const weight = kg ? { delivered, rejected, kgPerLitre: factor, ratePerKg: Number(kgPrice) } : undefined;
  const measurement = {
    litres: numLitres, rejectedLitres: numRejected, ratePerLitre: kg ? Number(kgPrice) * factor : ratePerLitre,
    ...(weight ? { weight } : {}),
  };
  const acceptedLitres = accepted(measurement);
  const expectedAmount = deliveryCharge({ ...measurement, adjustmentKSh: numAdjustment });
  const numPaid = Math.max(0, parseFloat(amountPaid) || 0);
  const netBalance = expectedAmount - numPaid;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBuyer) {
      setError(lang === 'sw' ? 'Tafadhali chagua mnunuzi' : 'Please select a buyer');
      return;
    }
    if (kg && (!(Number(density) > 0) || !(Number(kgPrice) > 0))) return setError(lang === 'sw' ? 'Weka bei na kilo kwa lita' : 'Enter KSh per kg and kg per litre.');
    if (numLitres <= 0) {
      setError(lang === 'sw' ? 'Weka kiasi kilichopelekwa' : 'Enter the quantity delivered');
      return;
    }
    if (numRejected < 0 || numRejected > numLitres) {
      setError(lang === 'sw' ? 'Kiasi kilichokataliwa kinazidi kilichopelekwa' : 'Rejected quantity cannot exceed the delivery');
      return;
    }
    if (!kg && ratePerLitre <= 0) {
      setError(lang === 'sw' ? 'Weka bei kwa lita' : 'Please enter the rate per litre');
      return;
    }

    onSave({
      buyerId: selectedBuyer.id,
      buyerName: selectedBuyer.name,
      buyerType: selectedBuyer.type,
      date,
      ...measurement,
      adjustmentKSh: numAdjustment,
      expectedAmount,
      amountPaid: numPaid,
      balance: netBalance,
      notes: [weight && `${delivered} kg − ${rejected} kg @ KSh ${kgPrice}/kg (${factor} kg/L)`, notes.trim()].filter(Boolean).join(' · ') || undefined,
      slipReference: slipReference.trim() || undefined,
      rejectionReason: numRejected > 0 ? rejectionReason.trim() || undefined : undefined,
    }, paymentMethod);

    // Reset
    setLitres('');
    setRejectedLitres('0');
    setAdjustmentKSh('0');
    setAmountPaid('0');
    setNotes('');
    setSlipReference('');
    setRejectionReason('');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/60 p-0 backdrop-blur-sm animate-fade-in sm:items-center sm:p-4">
      <div className="flex max-h-[94dvh] w-full max-w-lg flex-col overflow-y-auto rounded-t-3xl border border-ivory-border bg-white shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
          <div className="flex items-center space-x-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#A8BFA5]/20 text-[#345C4A] flex items-center justify-center">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-charcoal">
                {lang === 'sw' ? 'Rekodi Utoaji wa Maziwa' : 'Record Milk Delivery'}
              </h2>
              <p className="text-xs text-gray-500">
                {lang === 'sw' ? 'Chama cha Ushirika au Wateja wa Nyumbani' : 'Cooperative delivery or customer dispatch'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {buyers.length === 0 && (
            <div className="p-3 bg-[#FCF6DC] border border-[#EED98E] text-[#26332D] rounded-xl text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#8A6A10] shrink-0" />
              <span>{lang === 'sw' ? 'Hakuna mnunuzi aliyesajiliwa bado. Tafadhali ongeza mnunuzi kwanza.' : 'No buyers or cooperatives registered yet. Please add a buyer in the Sales tab first.'}</span>
            </div>
          )}

          {error && (
            <div className="p-3 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Select Buyer */}
          <div>
            <label className="field-label">
              {lang === 'sw' ? 'Mnunuzi / Ushirika *' : 'Buyer / Cooperative *'}
            </label>
            <select
              value={buyerId}
              onChange={(e) => setBuyerId(e.target.value)}
              className="field"
              required
            >
              {buyers.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.type === 'cooperative' ? 'Co-op' : 'Household'} • KSh {b.ratePerLitre}/L)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">
                {lang === 'sw' ? 'Tarehe' : 'Date'}
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="field"
                required
              />
            </div>

            <div>
              <label className="field-label">
                {kg ? 'KSh / kg' : lang === 'sw' ? 'Bei kwa Lita (KSh)' : 'Rate / Litre (KSh)'}
              </label>
              <input
                type="number"
                step="any"
                value={kg ? kgPrice : ratePerLitre}
                onChange={(e) => kg ? setKgPrice(e.target.value) : setRatePerLitre(parseFloat(e.target.value) || 0)}
                className="field"
                required
              />
            </div>
          </div>

          <div className="flex gap-3 items-end">
            <label className="flex-1 field-label">{lang === 'sw' ? 'Kipimo' : 'Delivery unit'}
              <select className="field" value={kg ? 'kg' : 'L'} onChange={e => {
                setKg(e.target.value === 'kg');
                setLitres('');
                setRejectedLitres('0');
                setError('');
              }}>
                <option value="L">{lang === 'sw' ? 'Lita' : 'Litres'} (L)</option>
                <option value="kg">{lang === 'sw' ? 'Kilo' : 'Kilograms'} (kg)</option>
              </select>
            </label>
            {kg && <label className="flex-1 field-label">kg/L
              <input className="field" type="number" min="0.001" step="any" required value={density} onChange={e => setDensity(e.target.value)} />
            </label>}
          </div>
          {kg && <p className="text-sm text-charcoal-muted">{lang === 'sw' ? 'Thibitisha kilo kwa lita na mnunuzi. Malipo hutumia kilo.' : 'Check kg per litre with your buyer. Reports use this estimate. Billing uses the actual weight.'}</p>}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
            <label className="block text-xs font-bold text-slate-700">
              {kg ? (lang === 'sw' ? 'Kilo zilizopelekwa *' : 'Delivered kg *') : lang === 'sw' ? 'Lita Zilizopelekwa *' : 'Litres Delivered *'}
            </label>
            <div className="relative">
              <input
                type="number"
                step={kg ? "0.001" : "0.1"}
                min={kg ? "0.001" : "0.1"}
                value={litres}
                onChange={(e) => setLitres(e.target.value)}
                placeholder="e.g. 45"
                className="field text-3xl font-extrabold text-slate-900 pl-4 pr-16 rounded-2xl"
                autoFocus
                required
              />
              <span className="absolute right-4 top-3.5 text-base font-bold text-gray-400">
                {kg ? 'kg' : 'L'}
              </span>
            </div>

            {/* Deductions / Rejection if cooperative */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  {kg ? (lang === 'sw' ? 'Kilo zilizokataliwa' : 'Rejected kg') : lang === 'sw' ? 'Lita Zilizokataliwa (L)' : 'Rejected Litres (L)'}
                </label>
                <input
                  type="number"
                  step={kg ? "0.001" : "0.1"}
                  min="0"
                  value={rejectedLitres}
                  onChange={(e) => setRejectedLitres(e.target.value)}
                  placeholder="0"
                  className="field"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  {lang === 'sw' ? 'Makato (KSh, weka kama hasi: -100)' : 'Deductions (KSh, enter as negative: -100)'}
                </label>
                <input
                  type="number"
                  step="any"
                  value={adjustmentKSh}
                  onChange={(e) => setAdjustmentKSh(e.target.value)}
                  placeholder="-100"
                  className="field"
                />
              </div>
            </div>
          </div>

          {(selectedBuyer?.type === 'cooperative' || numRejected > 0) && (
            <div className="grid grid-cols-2 gap-3">
              {selectedBuyer?.type === 'cooperative' && (
                <div>
                  <label htmlFor="delivery-slip" className="field-label">
                    {lang === 'sw' ? 'Nambari ya risiti ya kituo' : 'Delivery slip no.'}
                  </label>
                  <input id="delivery-slip" type="text" value={slipReference} onChange={(e) => setSlipReference(e.target.value)}
                    placeholder="e.g. RG-1108" className="field" />
                </div>
              )}
              {numRejected > 0 && (
                <div>
                  <label htmlFor="delivery-reject-reason" className="field-label">
                    {lang === 'sw' ? 'Sababu ya kukataliwa' : 'Rejection reason'}
                  </label>
                  <input id="delivery-reject-reason" type="text" value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder={lang === 'sw' ? 'mfano Kipimo cha alkoholi' : 'e.g. Failed alcohol test'} className="field" />
                </div>
              )}
            </div>
          )}

          {/* Real-time Calculation Summary */}
          <div className="p-3.5 bg-[#F8F8F3] border border-[#DDE2D6] rounded-2xl space-y-2 text-xs">
            <div className="flex items-center justify-between text-[#26332D] font-medium">
              <span>{lang === 'sw' ? 'Kiasi kilichokubaliwa' : 'Accepted quantity'}</span>
              <span className="font-bold">{kg && `${Number((delivered - rejected).toFixed(3))} kg ≈ `}{acceptedLitres.toFixed(1)} L</span>
            </div>
            <div className="flex items-center justify-between text-[#26332D] font-semibold text-sm pt-1 border-t border-[#DDE2D6]">
              <span>{lang === 'sw' ? 'Kiasi Kinachotarajiwa:' : 'Expected Amount:'}</span>
              <span className="font-black text-[#345C4A]">KSh {expectedAmount.toLocaleString()}</span>
            </div>
          </div>

          {/* Payment received on delivery */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">
                {lang === 'sw' ? 'Imelipwa Papo Hapo (KSh)' : 'Amount Paid Today (KSh)'}
              </label>
              <input
                type="number"
                min="0"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                placeholder="0"
                className="field"
              />
            </div>

            <div>
              <label className="field-label">
                {lang === 'sw' ? 'Njia ya malipo' : 'Paid by'}
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentRecord['paymentMethod'])}
                disabled={numPaid <= 0}
                className="field disabled:bg-gray-50 disabled:text-gray-400"
              >
                <option value="cash">{lang === 'sw' ? 'Pesa taslimu' : 'Cash'}</option>
                <option value="mpesa">M-Pesa</option>
                <option value="bank">{lang === 'sw' ? 'Benki' : 'Bank'}</option>
                <option value="other">{lang === 'sw' ? 'Nyingine' : 'Other'}</option>
              </select>
            </div>
          </div>
          <p className="text-sm text-gray-600 -mt-1">
            {numPaid > 0
              ? (lang === 'sw'
                  ? `KSh ${numPaid.toLocaleString()} itarekodiwa kama risiti moja. KSh ${netBalance.toLocaleString()} itaongezwa kwenye akaunti ya mnunuzi.`
                  : netBalance >= 0
                  ? `KSh ${numPaid.toLocaleString()} will be recorded once as a receipt. KSh ${netBalance.toLocaleString()} goes on the buyer's account.`
                  : `KSh ${numPaid.toLocaleString()} will be recorded once as a receipt. The extra KSh ${Math.abs(netBalance).toLocaleString()} is held as an advance.`)
              : (lang === 'sw'
                  ? `KSh ${expectedAmount.toLocaleString()} itaongezwa kwenye akaunti ya mnunuzi.`
                  : `KSh ${expectedAmount.toLocaleString()} goes on the buyer's account.`)}
          </p>

          <div>
            <label className="field-label">
              {lang === 'sw' ? 'Maelezo' : 'Notes (Cans, clerk name)'}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Rongai depot batch 1, aluminium cans"
              className="field"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary"
            >
              {t.herd.cancel}
            </button>
            <button
              type="submit"
              className="btn btn-primary"
            >
              <Check className="w-4 h-4" />
              <span>{lang === 'sw' ? 'Hifadhi Utoaji' : 'Save Delivery'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
