import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { t } from '../../i18n';
import type { Axis, AxisResult } from '../../types/quiz';
import {
  cleanName,
  encodeResultCode,
  MAX_NAME_LENGTH,
  MAX_PEOPLE,
  parseResultLink,
  peopleCompareUrl,
  RESULT_URL_KEYS,
  type PersonResult,
  type ResultLinkProblem
} from '../../utils/peopleCompare';
import type { Religion } from '../../utils/religion';
import { ArrowIcon } from '../editorial/primitives';

interface ComparePersonSectionProps {
  axes: Axis[];
  results: Map<string, AxisResult>;
  religion?: Religion | null;
}

interface OtherDraft {
  name: string;
  link: string;
}

function PasteIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="8" y="3" width="8" height="4" rx="1" />
      <path d="M16 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6" />
    </svg>
  );
}

function LinkIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" />
      <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3A4.5 4.5 0 0 0 11 19.4l1-1" />
    </svg>
  );
}

const emptyOther = (): OtherDraft => ({ name: '', link: '' });

/** Comparer avec 1 à 3 autres personnes (lien ou code) ; ouvre /compare/people. */
export function ComparePersonSection({ axes, results, religion }: ComparePersonSectionProps) {
  const [others, setOthers] = useState<OtherDraft[]>([emptyOther()]);
  const [error, setError] = useState<string | null>(null);
  const [blockedUrl, setBlockedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [focusKey, setFocusKey] = useState<{ index: number; field: 'name' | 'link' } | null>(null);
  const nameRefs = useRef<Array<HTMLInputElement | null>>([]);
  const linkRefs = useRef<Array<HTMLInputElement | null>>([]);

  const yourValues = useMemo(() => axes.map((axis) => results.get(axis.id)?.leftPercent ?? 50), [axes, results]);
  const yourCode = useMemo(() => encodeResultCode(yourValues), [yourValues]);
  const maxOthers = MAX_PEOPLE - 1;
  const canAdd = others.length < maxOthers;

  const axisNames = (keys: string[]): string =>
    keys.map((key) => t.homeAxes[axes[RESULT_URL_KEYS.indexOf(key as (typeof RESULT_URL_KEYS)[number])]?.id]?.label ?? key).join(', ');
  const messageFor = (problem: ResultLinkProblem): string | null => {
    if (problem.kind === 'missing') return t.peopleLinkMissing(axisNames(problem.keys));
    if (problem.kind === 'invalid') return t.peopleLinkInvalid(axisNames(problem.keys));
    return null;
  };

  const updateOther = (index: number, patch: Partial<OtherDraft>) => {
    setOthers((current) => current.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)));
    setError(null);
  };

  const addOther = () => {
    if (!canAdd) return;
    setOthers((current) => [...current, emptyOther()]);
    setFocusKey({ index: others.length, field: 'name' });
  };

  const removeOther = (index: number) => {
    if (others.length <= 1) return;
    setOthers((current) => current.filter((_, i) => i !== index));
    setError(null);
  };

  const openCompare = (drafts: OtherDraft[], quiet = false): boolean => {
    const people: PersonResult[] = [{ values: yourValues, religion: religion ?? null }];
    const names = [t.peopleYou];

    for (let i = 0; i < drafts.length; i += 1) {
      const draft = drafts[i];
      const parsed = parseResultLink(draft.link);
      if (!parsed.ok) {
        if (!(quiet && parsed.problem.kind === 'empty')) {
          setError(messageFor(parsed.problem));
          setFocusKey({ index: i, field: 'link' });
          linkRefs.current[i]?.focus();
        } else {
          setError(null);
        }
        return false;
      }
      if (!draft.name.trim()) {
        if (!quiet) {
          setError(t.peopleNameRequired);
          setFocusKey({ index: i, field: 'name' });
          nameRefs.current[i]?.focus();
        }
        return false;
      }
      names.push(cleanName(draft.name, t.peopleOther));
      people.push({ values: parsed.values, religion: parsed.religion });
    }

    setError(null);
    const url = peopleCompareUrl({ names, people });
    const tab = window.open(url, '_blank');
    if (tab) {
      tab.opener = null;
      setBlockedUrl(null);
    } else {
      setBlockedUrl(url);
    }
    return true;
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    openCompare(others);
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(yourCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const field = document.getElementById('e-ppl-your-code') as HTMLInputElement | null;
      field?.select();
    }
  };

  const pasteInto = async (index: number) => {
    const touch = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    let text: string;
    try {
      text = await Promise.race([
        navigator.clipboard.readText(),
        new Promise<string>((_, reject) => window.setTimeout(() => reject(new Error('timeout')), 5000))
      ]);
    } catch {
      setError(touch ? t.peoplePasteBlockedTouch : t.peoplePasteBlocked);
      linkRefs.current[index]?.focus();
      return;
    }
    if (!text.trim()) {
      setError(t.peoplePasteEmpty);
      linkRefs.current[index]?.focus();
      return;
    }
    const next = others.map((entry, i) => (i === index ? { ...entry, link: text.trim() } : entry));
    setOthers(next);
    openCompare(next, true);
  };

  const canPaste = typeof navigator !== 'undefined' && typeof navigator.clipboard?.readText === 'function';

  useEffect(() => {
    if (!focusKey) return;
    const ref = focusKey.field === 'name' ? nameRefs.current[focusKey.index] : linkRefs.current[focusKey.index];
    ref?.focus();
  }, [focusKey]);

  return (
    <section className="e-panel e-ppl" id="comparar-pessoa" data-reveal>
      <div className="e-ppl-intro">
        <span className="e-ppl-duo" aria-hidden="true">
          <i />
          <i />
        </span>
        <h2>{t.peopleTitle}</h2>
        <p className="e-lead e-cmp-lead">{t.peopleLead}</p>
      </div>

      <div className="e-ppl-side">
        <div className="e-ppl-field">
          <span className="e-ppl-cap" id="e-ppl-your-code-label">
            {t.peopleYourCodeCaption}
          </span>
          <span className="e-ppl-control e-ppl-code">
            <input
              id="e-ppl-your-code"
              type="text"
              readOnly
              aria-labelledby="e-ppl-your-code-label"
              aria-label={t.peopleYourCodeAria}
              value={yourCode}
              onFocus={(event) => event.currentTarget.select()}
            />
            <button className="e-ppl-paste" type="button" onClick={copyCode}>
              {copied ? t.peopleCodeCopied : t.peopleCopyCode}
            </button>
          </span>
        </div>

        <form className="e-ppl-form" onSubmit={submit} noValidate>
          {others.map((other, index) => (
            <fieldset className="e-ppl-person" key={index}>
              <legend className="e-ppl-cap">
                {t.peopleOtherLabel(index + 1)}
                {others.length > 1 && (
                  <button className="e-ppl-remove" type="button" onClick={() => removeOther(index)} aria-label={t.peopleRemoveOther(index + 1)}>
                    {t.peopleRemove}
                  </button>
                )}
              </legend>

              <label className="e-ppl-field">
                <span className="e-ppl-cap">{t.peopleNameCaption}</span>
                <span className="e-ppl-control">
                  <UserIcon />
                  <input
                    ref={(node) => {
                      nameRefs.current[index] = node;
                    }}
                    type="text"
                    aria-label={t.peopleNameLabel}
                    placeholder={t.peopleNamePlaceholder}
                    maxLength={MAX_NAME_LENGTH}
                    autoComplete="off"
                    value={other.name}
                    onChange={(event) => updateOther(index, { name: event.target.value })}
                  />
                </span>
              </label>

              <label className="e-ppl-field">
                <span className="e-ppl-cap">{t.peopleUrlCaption}</span>
                <span className="e-ppl-control" data-invalid={error && focusKey?.index === index ? '' : undefined}>
                  <LinkIcon />
                  <input
                    ref={(node) => {
                      linkRefs.current[index] = node;
                    }}
                    type="text"
                    inputMode="text"
                    aria-label={t.peopleUrlLabel}
                    aria-invalid={error && focusKey?.index === index ? true : undefined}
                    placeholder={t.peopleUrlPlaceholder}
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    value={other.link}
                    onChange={(event) => updateOther(index, { link: event.target.value })}
                  />
                  {canPaste && (
                    <button className="e-ppl-paste" type="button" onClick={() => pasteInto(index)}>
                      <PasteIcon /> {t.peoplePaste}
                    </button>
                  )}
                </span>
              </label>
            </fieldset>
          ))}

          {canAdd && (
            <button className="e-btn e-btn-ghost e-ppl-add" type="button" onClick={addOther}>
              {t.peopleAddOther}
            </button>
          )}

          <button className="e-btn e-btn-primary e-ppl-submit" type="submit">
            {t.peopleCompare} <ArrowIcon />
          </button>
        </form>
        {blockedUrl && (
          <p className="e-cmp-empty e-ppl-note" role="status">
            {t.peopleBlocked}{' '}
            <a href={blockedUrl} target="_blank" rel="noopener">
              {t.peopleOpenLink}
            </a>
          </p>
        )}
        {error && (
          <p className="inline-error e-ppl-note" role="alert">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
