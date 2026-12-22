import { ArrowRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CITIES, formatFCFA } from '../data/catalog';
import { useApp } from '../store/useAppStore';
import { DonutChart } from './DonutChart';

interface EstimatorPageProps {
  onNavigate: (path: string) => void;
}

type ProjectType = 'villa' | 'duplex' | 'immeuble' | 'commercial';
type Standing = 'eco' | 'standard' | 'haut';

const BASE_RATE_SQM: Record<ProjectType, number> = {
  villa: 175000,
  duplex: 215000,
  immeuble: 245000,
  commercial: 195000,
};

const STANDING_FACTOR: Record<Standing, number> = {
  eco: 0.85,
  standard: 1.0,
  haut: 1.38,
};

const SLICE_COLORS = ['#0F4C81', '#3B82C4', '#C9A227', '#157347', '#9A5B00'];

const CITY_FACTOR: Record<string, number> = {
  Abidjan: 1.06,
  'San-Pédro': 1.03,
  Yamoussoukro: 1.0,
  Bouaké: 0.96,
  Korhogo: 0.95,
  Daloa: 0.96,
  Man: 0.97,
  Mankono: 0.94,
};

export function EstimatorPage({ onNavigate }: EstimatorPageProps) {
  const { t, setQuotePrefill } = useApp();
  const [projectType, setProjectType] = useState<ProjectType>('villa');
  const [standing, setStanding] = useState<Standing>('standard');
  const [surface, setSurface] = useState<number>(160);
  const [city, setCity] = useState<string>('Abidjan');
  const [includeFence, setIncludeFence] = useState<boolean>(true);

  const result = useMemo(() => {
    const safeSurface = Math.max(30, Math.min(2000, surface || 30));
    const unitCost =
      BASE_RATE_SQM[projectType] * STANDING_FACTOR[standing] * (CITY_FACTOR[city] ?? 1);
    const buildingTotal = unitCost * safeSurface;
    const fenceCost = includeFence ? 4200000 * (CITY_FACTOR[city] ?? 1) : 0;
    const total = buildingTotal + fenceCost;

    return {
      safeSurface,
      unitCost,
      total,
      fenceCost,
      grosOeuvre: buildingTotal * 0.44,
      secondOeuvre: buildingTotal * 0.22,
      finitions: buildingTotal * 0.19,
      labor: buildingTotal * 0.15,
      materials: {
        cementBags: Math.ceil(safeSurface * (projectType === 'immeuble' ? 6.2 : 5.4)),
        rebarRods: Math.ceil(safeSurface * (projectType === 'villa' ? 2.1 : 2.9)),
        blocks: Math.ceil(safeSurface * 42),
        sandTrucks: Math.max(2, Math.ceil(safeSurface / 38)),
        gravelTrucks: Math.max(2, Math.ceil(safeSurface / 42)),
      },
    };
  }, [projectType, standing, surface, city, includeFence]);

  const projectLabels: Record<ProjectType, string> = {
    villa: 'Villa basse',
    duplex: 'Duplex R+1',
    immeuble: 'Immeuble locatif R+2+',
    commercial: 'Local commercial / Bureau',
  };

  const standingLabels: Record<Standing, string> = {
    eco: 'Économique',
    standard: 'Moyen standing',
    haut: 'Haut standing',
  };

  const breakdownRows = [
    { label: t('estGros'), value: result.grosOeuvre, pct: (result.grosOeuvre / result.total) * 100 },
    { label: t('estSecond'), value: result.secondOeuvre, pct: (result.secondOeuvre / result.total) * 100 },
    { label: t('estFin'), value: result.finitions, pct: (result.finitions / result.total) * 100 },
    { label: t('estLabor'), value: result.labor, pct: (result.labor / result.total) * 100 },
    ...(includeFence
      ? [{ label: t('estFence'), value: result.fenceCost, pct: (result.fenceCost / result.total) * 100 }]
      : []),
  ];

  const handleTransferToQuote = () => {
    setQuotePrefill({
      category: t('u_con'),
      city,
      budget: formatFCFA(result.total),
      message: `Estimation simulateur : ${projectLabels[projectType]} (${standingLabels[standing]}), ${result.safeSurface} m² à ${city}${includeFence ? ', avec mur de clôture' : ''}. Budget estimatif : ${formatFCFA(result.total)}.`,
    });
    onNavigate('/devis');
  };

  return (
    <div>
      <section className="border-b border-[#E4EAF1] bg-[#F6F8FB] py-10">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <p className="text-xs font-semibold text-[#526273]">ImmoAfrica</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0F4C81]">
            {t('estTitle')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#526273] sm:text-base">{t('estSub')}</p>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:pb-20">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Controls */}
          <div className="space-y-6 rounded-2xl border border-[#E4EAF1] bg-white p-6 sm:p-8 lg:col-span-5">
            <div>
              <label className="mb-2 block text-xs font-semibold text-[#334155]">
                {t('estProjectType')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(projectLabels) as ProjectType[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setProjectType(key)}
                    className={`rounded-lg border px-3 py-2.5 text-start text-xs font-semibold transition-colors cursor-pointer ${
                      projectType === key
                        ? 'border-[#0F4C81] bg-[#EEF4FA] text-[#0F4C81]'
                        : 'border-[#DCE4EE] bg-white text-[#526273] hover:border-[#0F4C81]'
                    }`}
                  >
                    {projectLabels[key]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-[#334155]">
                {t('estStanding')}
              </label>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#F0F4F8] p-1">
                {(Object.keys(standingLabels) as Standing[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setStanding(key)}
                    className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      standing === key
                        ? 'bg-white text-[#0F4C81] shadow-xs'
                        : 'text-[#526273] hover:text-[#12202E]'
                    }`}
                  >
                    {standingLabels[key]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-[#334155]">{t('estSurface')}</label>
                <span className="font-mono text-sm font-bold text-[#0F4C81] tabular-nums">
                  {result.safeSurface} m²
                </span>
              </div>
              <input
                type="range"
                min={40}
                max={600}
                step={10}
                value={surface}
                onChange={(e) => setSurface(Number(e.target.value))}
                className="w-full accent-[#0F4C81] cursor-pointer"
              />
              <input
                type="number"
                min={30}
                max={2000}
                value={surface}
                onChange={(e) => setSurface(Number(e.target.value))}
                className="mt-2.5 w-full rounded-lg border border-[#DCE4EE] px-3.5 py-2 font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-[#334155]">
                {t('estCity')}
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

            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-[#E4EAF1] bg-[#F6F8FB] px-4 py-3 text-sm font-medium text-[#12202E]">
              <input
                type="checkbox"
                checked={includeFence}
                onChange={(e) => setIncludeFence(e.target.checked)}
                className="h-4 w-4 accent-[#0F4C81]"
              />
              <span>{t('estWall')}</span>
            </label>
          </div>

          {/* Results */}
          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-2xl bg-[#0F4C81] p-6 text-white sm:p-8">
              <p className="text-xs font-semibold text-white/75">{t('estTotalLabel')}</p>
              <div className="mt-2 font-mono text-[clamp(1.9rem,3.6vw,2.7rem)] font-bold tracking-tight tabular-nums">
                {formatFCFA(result.total)}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/85 tabular-nums">
                <span>
                  {t('estPerSqm')} : <strong>{formatFCFA(result.unitCost)}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>{city}</span>
                <span aria-hidden="true">·</span>
                <span>{projectLabels[projectType]}</span>
              </div>

              <button
                type="button"
                onClick={handleTransferToQuote}
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#C9A227] px-5 py-3 text-sm font-bold text-[#1A1400] transition-colors hover:bg-[#D9B132] cursor-pointer"
              >
                <span>{t('estUseQuote')}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </button>
            </div>

            <div className="rounded-2xl border border-[#E4EAF1] bg-white p-6 sm:p-8">
              <h2 className="font-display text-lg font-bold text-[#0F4C81] mb-5">
                {t('estBreakdown')}
              </h2>
              <div className="grid items-center gap-8 md:grid-cols-[220px_1fr]">
                <DonutChart
                  size={220}
                  data={breakdownRows.map((row, i) => ({
                    label: row.label,
                    value: row.value,
                    color: SLICE_COLORS[i % SLICE_COLORS.length],
                  }))}
                  centerValue={`${result.safeSurface} m²`}
                  centerLabel={t('estBreakdown')}
                  ariaLabel={`${t('estBreakdown')} : ${breakdownRows
                    .map((row) => `${row.label} ${row.pct.toFixed(0)} %`)
                    .join(', ')}`}
                />
                <ul className="space-y-3">
                  {breakdownRows.map((row, i) => (
                    <li key={row.label} className="flex items-start gap-3">
                      <span
                        className="mt-1 h-3 w-3 shrink-0 rounded-sm"
                        style={{ backgroundColor: SLICE_COLORS[i % SLICE_COLORS.length] }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                          <span className="text-[#334155]">{row.label}</span>
                          <span className="font-mono text-xs font-bold text-[#0F4C81] tabular-nums">
                            {row.pct.toFixed(0)} %
                          </span>
                        </div>
                        <div className="font-mono text-xs font-semibold text-[#12202E] tabular-nums">
                          {formatFCFA(row.value)}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E4EAF1] bg-white p-6 sm:p-8">
              <h2 className="font-display text-lg font-bold text-[#0F4C81] mb-5">
                {t('estMaterials')}
              </h2>
              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { label: t('estCement'), value: result.materials.cementBags },
                  { label: t('estRebar'), value: result.materials.rebarRods },
                  { label: t('estBlocks'), value: result.materials.blocks },
                  { label: t('estSand'), value: result.materials.sandTrucks },
                  { label: t('estGravel'), value: result.materials.gravelTrucks },
                ].map((mat) => (
                  <div key={mat.label} className="border-b border-[#EDF2F7] pb-3 sm:border-b-0 sm:pb-0">
                    <dd className="font-mono text-2xl font-bold text-[#0F4C81] tabular-nums">
                      {new Intl.NumberFormat('fr-FR').format(mat.value)}
                    </dd>
                    <dt className="mt-1 text-xs text-[#526273]">{mat.label}</dt>
                  </div>
                ))}
              </dl>
              <p className="mt-6 border-t border-[#EDF2F7] pt-4 text-xs leading-relaxed text-[#768696]">
                {t('estDisclaimer')}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
