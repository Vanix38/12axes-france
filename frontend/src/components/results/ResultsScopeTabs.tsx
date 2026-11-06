import { t } from '../../i18n';
import { Tabs } from './parts';

export type ResultsScope = 'world' | 'france';

interface ResultsScopeTabsProps {
  value: ResultsScope;
  onChange: (value: ResultsScope) => void;
}

/** Filtre global Monde / France pour tout le résultat (pays, partis, etc.). */
export function ResultsScopeTabs({ value, onChange }: ResultsScopeTabsProps) {
  return (
    <div className="e-scope">
      <Tabs
        label={t.resultsScopeAria}
        value={value}
        onChange={onChange}
        options={[
          { value: 'world', label: t.resultsScopeWorld },
          { value: 'france', label: t.resultsScopeFrance }
        ]}
      />
    </div>
  );
}
