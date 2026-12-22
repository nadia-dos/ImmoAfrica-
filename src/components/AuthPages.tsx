import { Check, Eye, EyeOff } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { CITIES } from '../data/catalog';
import { IMAGES } from '../data/images';
import { useApp } from '../store/useAppStore';
import { UserRole } from '../types';

interface AuthPageProps {
  mode: 'login' | 'register';
  onNavigate: (path: string) => void;
}

export function AuthPage({ mode, onNavigate }: AuthPageProps) {
  const { t, login, register } = useApp();
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');

  const [role, setRole] = useState<Exclude<UserRole, 'admin'>>('particulier');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState<string>('Abidjan');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'login') {
      const res = await login(email, pass);
      if (!res.ok) {
        setError(res.error || t('errLogin'));
        return;
      }
      onNavigate('/dashboard');
    } else {
      const res = await register({
        role,
        name: name.trim(),
        phone: phone.trim(),
        city,
        email: email.trim(),
        pass,
      });
      if (!res.ok) {
        setError(res.error || t('errEmail'));
        return;
      }
      onNavigate('/dashboard');
    }
  };

  return (
    <div className="grid min-h-[calc(100vh-72px)] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-[#0F4C81] lg:block">
        <img
          src={mode === 'login' ? IMAGES.hero : IMAGES.construction}
          alt="ImmoAfrica Côte d'Ivoire"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#072642]/90 via-[#0F4C81]/50 to-[#072642]/60" />
        <div className="absolute inset-0 flex flex-col justify-between p-12 text-white">
          <div className="font-display text-2xl font-extrabold tracking-tight">
            Immo<span className="text-[#E0B040]">Africa</span>
          </div>
          <div className="max-w-md">
            <h2 className="font-display text-3xl font-extrabold leading-tight">
              {mode === 'login' ? `${t('heroTitle1')} ${t('heroTitle2')}` : t('proTitle')}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-white/85">
              {mode === 'login' ? t('heroDesc') : t('proDesc')}
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-white/90">
              {[t('trustVerified'), t('trustQuotes'), t('trustCoverage')].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-[#E0B040]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center bg-white px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#0F4C81]">
            {mode === 'login' ? t('connTitle') : t('regTitle')}
          </h1>
          <p className="mt-2 text-sm text-[#526273]">
            {mode === 'login' ? t('connSub') : t('regSub')}
          </p>

          {error && (
            <div className="mt-5 rounded-lg border border-[#F3C9C9] bg-[#FDF2F2] px-4 py-3 text-sm font-medium text-[#B42318]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                    {t('roleLbl')}
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as Exclude<UserRole, 'admin'>)}
                    className="w-full rounded-lg border border-[#DCE4EE] bg-white px-3.5 py-2.5 text-sm cursor-pointer"
                  >
                    <option value="particulier">{t('rPart')}</option>
                    <option value="professionnel">{t('rPro')}</option>
                    <option value="entreprise">{t('rEnt')}</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                    {t('fullName')}
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex : Kouassi Yao"
                    className="w-full rounded-lg border border-[#DCE4EE] px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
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
              </>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                {t('email')}
              </label>
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.ci"
                className="w-full rounded-lg border border-[#DCE4EE] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#334155]">
                {t('pass')}
              </label>
              <div className="relative">
                <input
                  required
                  type={showPass ? 'text' : 'password'}
                  minLength={mode === 'register' ? 6 : undefined}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={pass}
                  onChange={(e) => setPass(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-[#DCE4EE] py-2.5 pe-11 ps-3.5 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Toggle password"
                  className="absolute end-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#768696] hover:text-[#0F4C81] cursor-pointer"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-[#0F4C81] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0A375F] cursor-pointer"
            >
              {mode === 'login' ? t('connTitle') : t('regTitle')}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#526273]">
            {mode === 'login' ? t('noAccount') : t('hasAccount')}{' '}
            <button
              type="button"
              onClick={() => onNavigate(mode === 'login' ? '/inscription' : '/connexion')}
              className="font-semibold text-[#0F4C81] hover:underline cursor-pointer"
            >
              {mode === 'login' ? t('register') : t('login')}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
