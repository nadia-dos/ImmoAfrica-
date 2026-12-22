import { CheckCircle2 } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { CITIES } from '../data/catalog';
import { useApp } from '../store/useAppStore';
import { QuoteRequest } from '../types';

interface QuotePageProps {
  onNavigate: (path: string) => void;
}

export function QuotePage({ onNavigate }: QuotePageProps) {
  const { t, session, addQuote, quotePrefill, setQuotePrefill } = useApp();

  const [name, setName] = useState(session?.name || '');
  const [phone, setPhone] = useState(session?.phone || '');
  const [email, setEmail] = useState(session?.email || '');
  const [city, setCity] = useState(quotePrefill?.city || session?.city || 'Abidjan');
  const [category, setCategory] = useState(quotePrefill?.category || t('u_con'));
  const [deadline, setDeadline] = useState(t('dl2'));
  const [budget, setBudget] = useState(quotePrefill?.budget || '');
  const [message, setMessage] = useState(quotePrefill?.message || '');
  const [submittedQuote, setSubmittedQuote] = useState<QuoteRequest | null>(null);

  useEffect(() => {
    if (quotePrefill) {
      if (quotePrefill.city) setCity(quotePrefill.city);
      if (quotePrefill.category) setCategory(quotePrefill.category);
      if (quotePrefill.budget) setBudget(quotePrefill.budget);
      if (quotePrefill.message) setMessage(quotePrefill.message);
    }
  }, [quotePrefill]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const created = await addQuote({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      city,
      category,
      deadline,
      budget: budget.trim() || undefined,
      message: message.trim(),
      referenceListing: quotePrefill?.referenceListing,
    });
    if (!created) return;
    setQuotePrefill(null);
    setSubmittedQuote(created);
  };

  if (submittedQuote) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-[#E4EAF1] bg-white p-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-[#157347]" />
          <h1 className="mt-4 font-display text-2xl font-extrabold text-[#0F4C81]">
            {t('devisSuccessTitle')}
          </h1>
          <p className="mt-2 text-sm text-[#526273]">
            {t('devisSuccessSub')}{' '}
            <strong className="font-mono text-[#12202E]">{submittedQuote.id}</strong>.
          </p>

          <dl className="mt-6 divide-y divide-[#EDF2F7] rounded-xl bg-[#F6F8FB] p-4 text-start text-sm">
            <div className="flex justify-between gap-4 py-2">
              <dt className="text-[#526273]">{t('devisCat')}</dt>
              <dd className="font-semibold text-[#12202E]">{submittedQuote.category}</dd>
            </div>
            <div className="flex justify-between gap-4 py-2">
              <dt className="text-[#526273]">{t('city')}</dt>
              <dd className="font-semibold text-[#12202E]">{submittedQuote.city}</dd>
            </div>
            {submittedQuote.budget && (
              <div className="flex justify-between gap-4 py-2">
                <dt className="text-[#526273]">{t('devisBudget')}</dt>
                <dd className="font-mono font-semibold text-[#0F4C81] tabular-nums">
                  {submittedQuote.budget}
                </dd>
              </div>
            )}
          </dl>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate(session ? '/dashboard' : '/')}
              className="rounded-lg bg-[#0F4C81] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A375F] cursor-pointer"
            >
              {session ? t('mySpace') : t('back')}
            </button>
            <button
              type="button"
              onClick={() => {
                setSubmittedQuote(null);
                setMessage('');
              }}
              className="rounded-lg border border-[#DCE4EE] px-5 py-2.5 text-sm font-semibold text-[#334155] cursor-pointer"
            >
              Nouvelle demande
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <section className="border-b border-[#E4EAF1] bg-[#F6F8FB] py-10">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <p className="text-xs font-semibold text-[#526273]">ImmoAfrica</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0F4C81]">
            {t('devisTitle')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#526273] sm:text-base">{t('devisSub')}</p>
        </div>
      </section>

      <section className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:pb-20">
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-[#E4EAF1] bg-white p-6 sm:p-8"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                {t('fullName')}
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex : Awa Koné"
                className="w-full rounded-lg border border-[#DCE4EE] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                {t('phone')}
              </label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+225 07 00 00 00 00"
                className="w-full rounded-lg border border-[#DCE4EE] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                {t('email')}
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.ci"
                className="w-full rounded-lg border border-[#DCE4EE] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                {t('city')}
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-lg border border-[#DCE4EE] bg-white px-3.5 py-2.5 text-sm cursor-pointer"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                {t('devisCat')}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-[#DCE4EE] bg-white px-3.5 py-2.5 text-sm cursor-pointer"
              >
                {[t('u_con'), t('u_mat'), t('u_equ'), t('u_log'), t('u_imm')].map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
                {quotePrefill?.category &&
                  ![t('u_con'), t('u_mat'), t('u_equ'), t('u_log'), t('u_imm')].includes(
                    quotePrefill.category
                  ) && <option value={quotePrefill.category}>{quotePrefill.category}</option>}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                {t('devisDeadline')}
              </label>
              <select
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full rounded-lg border border-[#DCE4EE] bg-white px-3.5 py-2.5 text-sm cursor-pointer"
              >
                <option value={t('dl1')}>{t('dl1')}</option>
                <option value={t('dl2')}>{t('dl2')}</option>
                <option value={t('dl3')}>{t('dl3')}</option>
                <option value={t('dl4')}>{t('dl4')}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
              {t('devisBudget')}
            </label>
            <input
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="Ex : 25 000 000 FCFA"
              className="w-full rounded-lg border border-[#DCE4EE] px-3.5 py-2.5 font-mono text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
              {t('devisMsg')}
            </label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Surface, localisation exacte, matériaux souhaités ou calendrier..."
              className="w-full rounded-lg border border-[#DCE4EE] px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-[#0F4C81] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0A375F] cursor-pointer"
          >
            {t('devisSend')}
          </button>
        </form>
      </section>
    </div>
  );
}
