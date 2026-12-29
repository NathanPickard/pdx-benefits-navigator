import { RoseStamp } from '@/components/brand/RoseStamp';
import { countText } from '@/lib/chromeText';
import { formatUsd } from '@/lib/estimate';
import type { Chrome } from '@/lib/i18n';
import type { IntakeData } from '@/types/program';

const HOUSING_KEY: Record<IntakeData['housing_status'], keyof Chrome> = {
  rent: 'housingRent',
  own: 'housingOwn',
  staying_with_others: 'housingWithOthers',
  unhoused: 'housingUnhoused',
};

const EMPLOYMENT_KEY: Record<IntakeData['employment_status'], keyof Chrome> = {
  employed_ft: 'employmentFullTime',
  employed_pt: 'employmentPartTime',
  self_employed: 'employmentSelfEmployed',
  unemployed: 'employmentUnemployed',
  retired: 'employmentRetired',
  disabled: 'employmentDisabled',
};

/** Each language in its own name, so these are not translated. */
const LANG_LABEL: Record<IntakeData['primary_language'], string> = {
  en: 'English',
  es: 'Español',
  vi: 'Tiếng Việt',
  ru: 'Русский',
  zh: '中文',
  so: 'Soomaali',
  ar: 'العربية',
};

export function HouseholdSummary({ intake, chrome }: { intake: IntakeData; chrome: Chrome }) {
  return (
    <aside className="rc-card" style={{ padding: 24 }}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <div
            className="font-display"
            style={{
              fontSize: '1.55rem',
              lineHeight: 1.1,
              fontWeight: 500,
              letterSpacing: '-0.015em',
            }}
          >
            {chrome.householdTitle}
          </div>
          <div className="tag mt-1">{intake.zip_code || '—'}</div>
        </div>
        <RoseStamp size={48} />
      </div>
      <div className="divider mb-3" />
      <div
        className="grid"
        style={{
          gridTemplateColumns: '1fr 1fr',
          gap: 12,
          fontSize: '0.86rem',
        }}
      >
        <KV
          k={chrome.householdSize}
          v={countText(
            intake.household_size,
            chrome.countPeopleSingular,
            chrome.countPeopleTemplate
          )}
        />
        <KV k={chrome.householdChildren} v={String(intake.num_children)} />
        <KV k={chrome.householdIncome} v={formatUsd(intake.annual_income || 0)} />
        <KV k={chrome.householdHousing} v={chrome[HOUSING_KEY[intake.housing_status]]} />
        <KV k={chrome.householdLanguage} v={LANG_LABEL[intake.primary_language]} />
        <KV
          k={chrome.householdEmployment}
          v={chrome[EMPLOYMENT_KEY[intake.employment_status]]}
        />
      </div>
    </aside>
  );
}

function KV({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <div className="tag" style={{ fontWeight: 500 }}>
        {k}
      </div>
      <div style={{ fontWeight: 600, marginTop: 2 }}>{v}</div>
    </div>
  );
}
