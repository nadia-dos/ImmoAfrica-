import { LANGUAGES } from '../data/i18n';
import { useApp } from '../store/useAppStore';

interface FooterProps {
  onNavigate: (path: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { t, lang, setLang } = useApp();

  return (
    <footer className="border-t border-[#E4EAF1] bg-[#F6F8FB]">
      <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-[#0F4C81] cursor-pointer"
            >
              Immo<span className="text-[#B88E1E]">Africa</span>
            </button>
            <p className="max-w-xs text-sm leading-relaxed text-[#526273]">
              {t('footDesc')}
            </p>
            <p className="text-xs font-medium text-[#768696]">{t('footInit')}</p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#12202E] mb-4">{t('footUni')}</h3>
            <ul className="space-y-2.5 text-sm text-[#526273]">
              <li>
                <button type="button" onClick={() => onNavigate('/construction')} className="hover:text-[#0F4C81] cursor-pointer">
                  {t('u_con')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/materiaux')} className="hover:text-[#0F4C81] cursor-pointer">
                  {t('u_mat')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/equipements')} className="hover:text-[#0F4C81] cursor-pointer">
                  {t('u_equ')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/logistique')} className="hover:text-[#0F4C81] cursor-pointer">
                  {t('u_log')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/immobilier')} className="hover:text-[#0F4C81] cursor-pointer">
                  {t('u_imm')}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#12202E] mb-4">{t('footPlat')}</h3>
            <ul className="space-y-2.5 text-sm text-[#526273]">
              <li>
                <button type="button" onClick={() => onNavigate('/recherche')} className="hover:text-[#0F4C81] cursor-pointer">
                  {t('navDirectory')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/simulateur')} className="hover:text-[#0F4C81] cursor-pointer">
                  {t('navEstimator')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/devis')} className="hover:text-[#0F4C81] cursor-pointer">
                  {t('navQuote')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/inscription')} className="hover:text-[#0F4C81] cursor-pointer">
                  {t('proCta')}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#12202E] mb-4">{t('footLegal')}</h3>
            <ul className="space-y-2.5 text-sm text-[#526273]">
              <li>
                <button type="button" onClick={() => onNavigate('/apropos')} className="hover:text-[#0F4C81] cursor-pointer">
                  {t('navAbout')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/aide')} className="hover:text-[#0F4C81] cursor-pointer">
                  {t('navHelp')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('/cgu')} className="hover:text-[#0F4C81] cursor-pointer">
                  {t('footCgu')}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#E4EAF1] pt-6 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#768696]">
            <span>© 2026 ImmoAfrica · BSC Immobilier · Côte d’Ivoire</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLang(l.code)}
                className={`text-xs transition-colors cursor-pointer ${
                  l.code === lang
                    ? 'font-bold text-[#0F4C81] underline underline-offset-4'
                    : 'text-[#526273] hover:text-[#12202E]'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
