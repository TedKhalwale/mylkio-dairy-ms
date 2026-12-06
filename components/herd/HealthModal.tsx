'use client';

import React, { useState } from 'react';
import { Cow, HealthEvent, HealthEventType, Language } from '@/types';
import { addDays, farmToday, formatFarmDate } from '@/lib/dates';
import { givenAfterExpiry, milkSafeFrom } from '@/lib/medicines';
import { MEDICINE_COPY } from '@/lib/medicine-copy';
import { VACCINE_DISEASES, vaccineDisease } from '@/lib/vaccinations';
import { VACCINATION_COPY } from '@/lib/vaccination-copy';
import type { VaccineDisease } from '@/types';
import { translations } from '@/lib/translations';
import { X, Check, Stethoscope, AlertTriangle, ShieldAlert } from 'lucide-react';

interface HealthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (event: Omit<HealthEvent, 'id' | 'createdAt' | 'farmId'>) => void;
  cows: Cow[];
  lang: Language;
}

export const HealthModal: React.FC<HealthModalProps> = ({
  isOpen,
  onClose,
  onSave,
  cows,
  lang,
}) => {
  const t = translations[lang];
  const todayStr = farmToday();

  const [cowId, setCowId] = useState(cows[0]?.id || '');
  const [date, setDate] = useState(todayStr);
  const [type, setType] = useState<HealthEventType>('treatment');
  const [diagnosis, setDiagnosis] = useState('');
  const [medicineName, setMedicineName] = useState('');
  const [administeredBy, setAdministeredBy] = useState('');
  const [costKSh, setCostKSh] = useState('');
  const [nextDueDate, setNextDueDate] = useState('');
  const [hasWithdrawal, setHasWithdrawal] = useState(false);
  // No default: the days come from the medicine label or the vet, never from Mylkio.
  const [withdrawalDays, setWithdrawalDays] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [boughtFrom, setBoughtFrom] = useState('');
  const [vaccineFor, setVaccineFor] = useState<VaccineDisease | ''>('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const selectedCow = cows.find((c) => c.id === cowId) || cows[0];
  const mt = MEDICINE_COPY[lang];

  if (!isOpen) return null;

  // Calculate withdrawal end date
  let computedWithdrawalEndDate = '';
  if (hasWithdrawal && parseInt(withdrawalDays) > 0) {
    computedWithdrawalEndDate = addDays(date, parseInt(withdrawalDays));
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCow) {
      setError(lang === 'sw' ? 'Tafadhali chagua ng\'ombe' : 'Please select a cow');
      return;
    }
    if (!medicineName.trim() && !diagnosis.trim()) {
      setError(lang === 'sw' ? 'Weka dawa au uchunguzi wa ugonjwa' : 'Please provide medication name or diagnosis');
      return;
    }
    if (hasWithdrawal && !(parseInt(withdrawalDays) > 0)) {
      setError(mt.withdrawalNeeded);
      return;
    }

    onSave({
      cowId: selectedCow.id,
      cowTag: selectedCow.tag,
      cowName: selectedCow.name,
      date,
      type,
      diagnosis: diagnosis.trim() || undefined,
      medicineName: medicineName.trim() || undefined,
      administeredBy: administeredBy.trim() || undefined,
      costKSh: parseFloat(costKSh) || undefined,
      nextDueDate: nextDueDate || undefined,
      withdrawalDays: hasWithdrawal ? parseInt(withdrawalDays) : undefined,
      withdrawalEndDate: hasWithdrawal ? computedWithdrawalEndDate : undefined,
      isWithdrawalActive: hasWithdrawal,
      batchNumber: batchNumber.trim() || undefined,
      expiryDate: expiryDate || undefined,
      boughtFrom: boughtFrom.trim() || undefined,
      vaccineFor: type === 'vaccination' ? (vaccineFor || vaccineDisease({ medicineName })) : undefined,
      notes: notes.trim() || undefined,
    });

    // Reset
    setDiagnosis('');
    setMedicineName('');
    setAdministeredBy('');
    setCostKSh('');
    setNextDueDate('');
    setHasWithdrawal(false);
    setWithdrawalDays('');
    setBatchNumber('');
    setExpiryDate('');
    setBoughtFrom('');
    setVaccineFor('');
    setNotes('');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/60 p-0 backdrop-blur-sm animate-fade-in sm:items-center sm:p-4">
      <div className="flex max-h-[94dvh] w-full max-w-lg flex-col overflow-y-auto rounded-t-3xl border border-ivory-border bg-white shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
          <div className="flex items-center space-x-2.5">
            <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-700 flex items-center justify-center">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-charcoal">
                {lang === 'sw' ? 'Rekodi Afya na Chanjo' : 'Log Health & Medication'}
              </h2>
              <p className="text-xs text-gray-500">
                {lang === 'sw' ? 'Matibabu, chanjo na muda wa kizuizi cha maziwa' : 'Veterinary treatment, vaccination & milk withdrawal'}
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
          {error && (
            <div className="p-3 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl">
              {error}
            </div>
          )}

          {/* Select Cow */}
          <div>
            <label className="field-label">
              {lang === 'sw' ? 'Chagua Ng\'ombe *' : 'Select Animal *'}
            </label>
            <select
              value={cowId}
              onChange={(e) => setCowId(e.target.value)}
              className="field"
              required
            >
              {cows.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.tag} — {c.name || 'Unnamed'} ({c.breed} • {c.status})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">
                {lang === 'sw' ? 'Tarehe' : 'Date Administered'}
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
                {lang === 'sw' ? 'Aina ya Tukio' : 'Event Type'}
              </label>
              <select
                value={type}
                onChange={(e) => {
                  const val = e.target.value as HealthEventType;
                  setType(val);
                  if (val === 'vaccination' && !medicineName) {
                    setMedicineName('FMD Vaccine');
                  } else if (val === 'deworming' && !medicineName) {
                    setMedicineName('Albendazole 10%');
                  }
                }}
                className="field"
              >
                <option value="treatment">{lang === 'sw' ? 'Matibabu (Treatment)' : 'Treatment / Illness'}</option>
                <option value="vaccination">{lang === 'sw' ? 'Chanjo (Vaccination)' : 'Vaccination'}</option>
                <option value="deworming">{lang === 'sw' ? 'Dawa ya Minyoo' : 'Deworming'}</option>
                <option value="routine_check">{lang === 'sw' ? 'Ukaguzi wa Daktari' : 'Routine Vet Check'}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="field-label">
              {lang === 'sw' ? 'Jina la Dawa au Chanjo *' : 'Medicine / Vaccine Name *'}
            </label>
            <input
              type="text"
              value={medicineName}
              onChange={(e) => setMedicineName(e.target.value)}
              placeholder="e.g. PenStrep, Mastritech, FMD Vaccine, Albendazole"
              className="field"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">
                {lang === 'sw' ? 'Uchunguzi / Dalili' : 'Diagnosis / Symptoms'}
              </label>
              <input
                type="text"
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder="e.g. Mastitis, Tick fever, Loss of appetite"
                className="field"
              />
            </div>

            <div>
              <label className="field-label">
                {lang === 'sw' ? 'Mhudumu / Daktari' : 'Administered By'}
              </label>
              <input
                type="text"
                value={administeredBy}
                onChange={(e) => setAdministeredBy(e.target.value)}
                placeholder="e.g. Dr. Otieno, County Vet"
                className="field"
              />
            </div>
          </div>

          {type === 'vaccination' && (
            <div>
              <label htmlFor="vaccine-for" className="field-label">{VACCINATION_COPY[lang].vaccineFor}</label>
              <select id="vaccine-for" value={vaccineFor || vaccineDisease({ medicineName })} onChange={(e) => setVaccineFor(e.target.value as VaccineDisease)} className="field">
                {VACCINE_DISEASES.map((d) => <option key={d} value={d}>{VACCINATION_COPY[lang].diseases[d]}</option>)}
              </select>
            </div>
          )}

          {medicineName.trim() && (
            <div className="space-y-2">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="med-batch" className="field-label">{mt.batchNumber}</label>
                  <input id="med-batch" type="text" value={batchNumber} onChange={(e) => setBatchNumber(e.target.value)} className="field" autoComplete="off" />
                </div>
                <div>
                  <label htmlFor="med-expiry" className="field-label">{mt.expiryDate}</label>
                  <input id="med-expiry" type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} className="field" />
                </div>
                <div>
                  <label htmlFor="med-bought" className="field-label">{mt.boughtFrom}</label>
                  <input id="med-bought" type="text" value={boughtFrom} onChange={(e) => setBoughtFrom(e.target.value)} placeholder="e.g. Rongai Agrovet" className="field" />
                </div>
              </div>
              <p className="text-xs text-charcoal-muted">{mt.batchHint}</p>
              {givenAfterExpiry({ date, expiryDate: expiryDate || undefined }) && (
                <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-900">{mt.expiredWarning}</p>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">
                {lang === 'sw' ? 'Gharama (KSh)' : 'Cost (KSh)'}
              </label>
              <input
                type="number"
                value={costKSh}
                onChange={(e) => setCostKSh(e.target.value)}
                placeholder="e.g. 1500"
                className="field"
              />
            </div>

            <div>
              <label className="field-label">
                {lang === 'sw' ? 'Tarehe ya Marudio (Next Due)' : 'Next Due Date (Booster)'}
              </label>
              <input
                type="date"
                value={nextDueDate}
                onChange={(e) => setNextDueDate(e.target.value)}
                className="field"
              />
            </div>
          </div>

          {/* Milk Withdrawal Period (Consequential MVP Safety Guardrail) */}
          <div className="p-4 bg-rose-50/70 border border-rose-200 rounded-2xl space-y-3">
            <label className="flex items-center space-x-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={hasWithdrawal}
                onChange={(e) => setHasWithdrawal(e.target.checked)}
                className="w-4 h-4 text-rose-600 rounded border-gray-300 focus:ring-rose-500"
              />
              <span className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                <span>{lang === 'sw' ? 'Dawa hii inahitaji Kizuizi cha Maziwa (Withdrawal Period)?' : 'Active Milk Withdrawal Period (Antibiotics / Toxins)?'}</span>
              </span>
            </label>

            {hasWithdrawal && (
              <div className="space-y-2 pt-1 border-t border-rose-200/60">
                <div className="flex items-center gap-3">
                  <div className="w-32">
                    <label htmlFor="withdrawal-days" className="block text-xs font-semibold text-rose-800 mb-1">
                      {mt.withdrawalDays}
                    </label>
                    <input
                      id="withdrawal-days"
                      type="number"
                      inputMode="numeric"
                      min="1"
                      max="60"
                      required
                      value={withdrawalDays}
                      onChange={(e) => setWithdrawalDays(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-rose-300 focus:ring-2 focus:ring-rose-500 text-xs font-bold bg-white"
                    />
                  </div>

                  <div className="flex-1">
                    <p className="mb-1 block text-xs font-semibold text-rose-800">&nbsp;</p>
                    <div className="px-3 py-1.5 rounded-lg border border-rose-300 bg-white text-xs font-extrabold text-rose-700" aria-live="polite">
                      {computedWithdrawalEndDate ? mt.safeFrom(formatFarmDate(milkSafeFrom({ withdrawalEndDate: computedWithdrawalEndDate })!, lang)) : '…'}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-rose-700">{mt.withdrawalHelp}</p>
              </div>
            )}
          </div>

          <div>
            <label className="field-label">
              {lang === 'sw' ? 'Maelezo ya Ziada' : 'Notes'}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Prescribed by Dr. Otieno, 3-day intramuscular course"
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
              <span>{lang === 'sw' ? 'Hifadhi Tukio la Afya' : 'Save Health Record'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
