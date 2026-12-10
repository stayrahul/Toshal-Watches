import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, MapPin, MessageCircle, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SHOWROOM_TIME_SLOTS, STORE_INFO } from '../data/seedData';
import { createAppointmentInFirestore } from '../lib/storeService';
import { submitAppointmentToApi } from '../lib/storeApi';
import { formatNpr, getEffectivePrice, isValidShowroomTime } from '../utils/commerce';
import type { AppointmentRecord } from '../types/store';

function getTodayDateString(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function ViewingModal() {
  const { viewingModalOpen, viewingModalProduct, closeViewingModal, products } = useStore();
  const [selectedProductId, setSelectedProductId] = useState<string>('showroom-general');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [preferredDate, setPreferredDate] = useState(getTodayDateString());
  const [preferredTime, setPreferredTime] = useState('11:30 AM');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<AppointmentRecord | null>(null);

  useEffect(() => {
    if (viewingModalOpen) {
      setSelectedProductId(viewingModalProduct?.id ?? 'showroom-general');
      setError(null);
      setConfirmed(null);
    }
  }, [viewingModalOpen, viewingModalProduct]);

  useEffect(() => {
    if (!viewingModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeViewingModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewingModalOpen, closeViewingModal]);

  if (!viewingModalOpen) return null;

  const chosenProduct = products.find((p) => p.id === selectedProductId) ?? null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (customerName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (customerPhone.trim().replace(/\D/g, '').length < 7) {
      setError('Please enter a valid Nepal phone or WhatsApp number.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate)) {
      setError('Please select a valid viewing date.');
      return;
    }
    if (!isValidShowroomTime(preferredTime)) {
      setError('Showroom viewings are available between 6:00 AM and 9:00 PM.');
      return;
    }

    setSubmitting(true);
    try {
      const apptPayload = {
        productId: chosenProduct?.id ?? 'showroom-general',
        productTitle: chosenProduct?.title ?? 'General Private Showroom Consultation',
        productSku: chosenProduct?.sku ?? 'SHOWROOM',
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        preferredDate,
        preferredTime,
        notes: notes.trim(),
      };
      const record = await submitAppointmentToApi(apptPayload);
      void createAppointmentInFirestore(apptPayload).catch(() => undefined);
      setConfirmed(record);
    } catch {
      setError('Could not save your appointment right now. Please try again or call 9822271236.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappBookingHref = confirmed
    ? `${STORE_INFO.whatsappBaseUrl}?text=${encodeURIComponent(
        `Namaste TOSHAL WATCHES, I just booked a private showroom viewing at Baneshwor:\n• Name: ${confirmed.customerName}\n• Phone: ${confirmed.customerPhone}\n• Timepiece: ${confirmed.productTitle} (${confirmed.productSku})\n• Date & Time: ${confirmed.preferredDate} at ${confirmed.preferredTime}`,
      )}`
    : STORE_INFO.whatsappBaseUrl;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="viewing-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={closeViewingModal}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg bg-[#121215] border border-white/[0.1] rounded-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="px-6 py-5 border-b border-white/[0.08] flex items-start justify-between gap-4">
          <div>
            <h2 id="viewing-modal-title" className="font-display text-2xl font-semibold text-[#FAFAFA]">
              Book In-Store Viewing at Baneshwor
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-1 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>
                {STORE_INFO.location} · Open {STORE_INFO.openingHours}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={closeViewingModal}
            aria-label="Close showroom viewing modal"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-white/[0.1] text-[#A1A1AA] hover:text-[#FAFAFA]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {confirmed ? (
            <div className="space-y-5 text-center py-4">
              <CheckCircle2 className="w-12 h-12 text-[#D4AF37] mx-auto" strokeWidth={1.5} />
              <div className="space-y-1.5">
                <h3 className="font-display text-2xl font-semibold text-[#FAFAFA]">
                  Showroom Appointment Requested
                </h3>
                <p className="text-sm text-[#A1A1AA]">
                  Toshal Khatiwada&apos;s team will prepare your piece at our Baneshwor showroom.
                </p>
              </div>

              <div className="text-left bg-[#09090B] border border-white/[0.08] rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-[#A1A1AA]">Timepiece</span>
                  <span className="text-[#FAFAFA] font-medium text-right">
                    {confirmed.productTitle}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#A1A1AA]">Schedule</span>
                  <span className="text-[#FAFAFA] tabular-nums">
                    {confirmed.preferredDate} · {confirmed.preferredTime}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#A1A1AA]">Guest</span>
                  <span className="text-[#FAFAFA]">
                    {confirmed.customerName} ({confirmed.customerPhone})
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <a
                  href={whatsappBookingHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold bg-[#D4AF37] text-[#09090B] rounded-lg hover:bg-[#E2C258] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Confirm on WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={closeViewingModal}
                  className="px-4 py-3 text-sm font-medium border border-white/[0.12] text-[#FAFAFA] rounded-lg hover:border-white/25 transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="viewing-watch" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                  Timepiece to Inspect
                </label>
                <select
                  id="viewing-watch"
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA] focus:border-[#D4AF37]"
                >
                  <option value="showroom-general">
                    General Private Showroom Consultation (Baneshwor)
                  </option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.sku}) — {formatNpr(getEffectivePrice(p))}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="viewing-name" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="viewing-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Siddhartha Rana"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA] placeholder:text-[#52525B]"
                  />
                </div>
                <div>
                  <label htmlFor="viewing-phone" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                    Phone / WhatsApp Number
                  </label>
                  <input
                    id="viewing-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="98XXXXXXXX"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA] placeholder:text-[#52525B] tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="viewing-date" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#D4AF37]" />
                      Preferred Date
                    </span>
                  </label>
                  <input
                    id="viewing-date"
                    type="date"
                    required
                    min={getTodayDateString()}
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA] tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="viewing-time" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
                      Time (6:00 AM – 9:00 PM)
                    </span>
                  </label>
                  <select
                    id="viewing-time"
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA] tabular-nums"
                  >
                    {SHOWROOM_TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="viewing-notes" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                  Special Requests (Optional)
                </label>
                <textarea
                  id="viewing-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Bracelet sizing, comparison pieces, or gift box requests..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA] placeholder:text-[#52525B]"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3.5 py-2.5">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-5 text-sm font-semibold bg-[#D4AF37] text-[#09090B] rounded-lg hover:bg-[#E2C258] disabled:opacity-60 transition-colors"
              >
                {submitting ? 'Confirming Request...' : 'Request Private Showroom Viewing'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
