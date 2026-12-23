import { useEffect, useLayoutEffect, useRef, useState, type ReactElement } from 'react';
import { App as NativeApp } from '@capacitor/app';
import { SystemBars, SystemBarsStyle } from '@capacitor/core';
import { askOnce, rescheduleAlerts } from './native/alerts';
import { isNative } from './native/platform';
import { checkApkUpdate, type RemoteVersion } from './native/update';
import { todayISO } from './domain/dates';
import type { ExpenseRec, LoanRec, MemberKey, SubscriptionRec } from './domain/types';
import { parseInvite } from './data/invite';
import { useStore, type Store } from './data/store';
import { Budget } from './screens/Budget';
import { Calculator } from './screens/Calculator';
import { Commun } from './screens/Commun';
import { Envies } from './screens/Envies';
import { ExpenseForm, type ExpenseKind } from './screens/ExpenseForm';
import { Invite } from './screens/Invite';
import { LoanForm } from './screens/LoanForm';
import { Loans } from './screens/Loans';
import { Settings } from './screens/Settings';
import { Setup } from './screens/Setup';
import { SimForm } from './screens/SimForm';
import { SubscriptionForm } from './screens/SubscriptionForm';
import { Subscriptions } from './screens/Subscriptions';
import { IconBulb, IconCal, IconChart, IconCoins, IconPeople, IconPlus } from './ui/icons';
import { Sheet, toast } from './ui/kit';

type Tab = 'budget' | 'commun' | 'abos' | 'envies' | 'prets';
type Sub =
  | { name: 'expense'; existing?: ExpenseRec; amount?: string; kind?: ExpenseKind; envie?: boolean }
  | { name: 'loan'; existing?: LoanRec; person?: string }
  | { name: 'calc' }
  | { name: 'subscription'; existing?: SubscriptionRec; kind?: ExpenseKind }
  | { name: 'sim'; existing?: SubscriptionRec }
  | { name: 'settings' }
  | { name: 'invite'; fresh?: boolean };

const TABS: Array<[Tab, string, () => ReactElement]> = [
  ['budget', 'Budget', IconChart],
  ['commun', 'Commun', IconPeople],
  ['abos', 'Abos', IconCal],
  ['envies', 'Envies', IconBulb],
  ['prets', 'Prêts', IconCoins]
];

const SYNC_EVERY_MS = 3 * 60 * 1000;

function useSystemDark(): boolean {
  const q = () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  const [dark, setDark] = useState(q);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const on = () => setDark(mq.matches);
    mq?.addEventListener?.('change', on);
    return () => mq?.removeEventListener?.('change', on);
  }, []);
  return dark;
}

/** Applique le mode clair/sombre choisi, et colore la barre d'état du téléphone. */
function useTheme(store: Store, systemDark: boolean) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (store.mode === 'auto') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', store.mode);
    const css = getComputedStyle(root);
    const bg = css.getPropertyValue('--bg').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg || '#E9DFFF');
    if (isNative()) {
      // Icônes de la barre d'état claires sur fond sombre, et inversement.
      const dark = css.getPropertyValue('--is-dark').trim() === '1';
      void SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => undefined);
    }
  }, [store.mode, systemDark]);
}

/** Dans l'APK : demande la permission une fois, puis reprogramme les alertes à chaque changement des données. */
function useNativeAlerts(store: Store, today: string) {
  const version = store.getVersion();
  const configured = !!store.config;
  useEffect(() => {
    if (isNative() && configured) void askOnce().then(() => rescheduleAlerts(store.snapshot(), store.config!.me, today));
  }, [configured]);
  useEffect(() => {
    if (!isNative() || !store.config) return;
    const t = setTimeout(() => {
      if (store.config) void rescheduleAlerts(store.snapshot(), store.config.me, today);
    }, 1500);
    return () => clearTimeout(t);
  }, [version, today]);
}

/** Dans l'APK : une nouvelle version publiée ? */
function useApkUpdate(): RemoteVersion | null {
  const [v, setV] = useState<RemoteVersion | null>(null);
  useEffect(() => {
    void checkApkUpdate().then(setV);
  }, []);
  return v;
}

/** Synchronise à l'ouverture, au retour sur l'appli, toutes les 3 minutes tant qu'elle est à l'écran, et au retour du réseau. */
function useAutoSync(store: Store, enabled: boolean, onDayChange: () => void) {
  useEffect(() => {
    if (!enabled) return;
    void store.syncNow();
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        onDayChange();
        void store.syncNow();
      }
    };
    const onOnline = () => void store.syncNow();
    const timer = setInterval(() => document.visibilityState === 'visible' && void store.syncNow(), SYNC_EVERY_MS);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onOnline);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onOnline);
    };
  }, [store, enabled, onDayChange]);
}

function readInviteFromUrl(): string {
  const h = window.location.hash;
  if (!h.includes('rejoindre=')) return '';
  const link = window.location.href;
  history.replaceState(null, '', window.location.pathname + window.location.search);
  return parseInvite(link) ? link : '';
}
const initialInvite = readInviteFromUrl();

export function App() {
  const store = useStore();
  const systemDark = useSystemDark();
  useTheme(store, systemDark);
  const [today, setToday] = useState(todayISO());
  const [tab, setTab] = useState<Tab>('budget');
  const [sub, setSub] = useState<Sub | null>(null);
  const [adding, setAdding] = useState(false);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [viewing, setViewing] = useState<MemberKey | null>(null);
  const configured = !!store.config;
  const [refreshDay] = useState(() => () => setToday(todayISO()));
  useAutoSync(store, configured, refreshDay);
  useNativeAlerts(store, today);
  const apkUpdate = useApkUpdate();

  // Bouton retour d'Android : ferme l'écran ouvert, puis revient au Budget, puis quitte l'appli.
  const nav = useRef({ sub, tab, adding });
  nav.current = { sub, tab, adding };
  useEffect(() => {
    if (!isNative()) return;
    const handle = NativeApp.addListener('backButton', () => {
      const { sub: open, tab: current, adding: menu } = nav.current;
      if (menu) setAdding(false);
      else if (open) setSub(null);
      else if (current !== 'budget') setTab('budget');
      else void NativeApp.exitApp();
    });
    return () => {
      void handle.then((h) => h.remove());
    };
  }, []);

  useEffect(() => {
    if (initialInvite && store.config) toast('Ce téléphone est déjà relié à vos données.');
  }, [store]);
  // Accolades obligatoires : dans les Chrome récents, scrollTo renvoie une promesse, que React prendrait pour une fonction de nettoyage.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, sub]);

  if (!store.config) {
    return (
      <div className="app">
        <Setup initialInvite={initialInvite} onDone={(fresh) => { setViewing(null); setTab('budget'); setSub(fresh ? { name: 'invite', fresh: true } : null); }} />
      </div>
    );
  }

  const me = store.config.me;
  const who = viewing ?? me;

  if (sub) {
    return (
      <div className="app">
        {sub.name === 'expense' && (
          <ExpenseForm
            existing={sub.existing}
            initialAmount={sub.amount}
            initialKind={sub.kind}
            envie={sub.envie}
            today={today}
            onDone={(saved) => {
              const isNew = !sub.existing;
              setSub(null);
              if (!saved) return;
              setViewing(me);
              if (saved.envie) return setTab('envies');
              // Une nouvelle dépense s'affiche là où elle vient d'être rangée.
              if (isNew) setTab(saved.kind === 'commun' && tab !== 'budget' ? 'commun' : 'budget');
              if (saved.month <= today.slice(0, 7) && tab !== 'envies') setMonth(saved.month);
            }}
          />
        )}
        {sub.name === 'subscription' && (
          <SubscriptionForm existing={sub.existing} initialKind={sub.kind} today={today} onDone={(saved) => { setSub(null); if (saved && !sub.existing) setTab('abos'); }} />
        )}
        {sub.name === 'sim' && (
          <SimForm existing={sub.existing} today={today} onDone={(saved) => { setSub(null); if (saved) { setViewing(me); setTab(saved === 'abo' ? 'abos' : 'envies'); } }} />
        )}
        {sub.name === 'loan' && (
          <LoanForm existing={sub.existing} person={sub.person} today={today} onDone={(saved) => { setSub(null); if (saved) { setViewing(me); setTab('prets'); } }} />
        )}
        {sub.name === 'calc' && <Calculator onBack={() => setSub(null)} onAddExpense={(amount) => setSub({ name: 'expense', amount })} />}
        {sub.name === 'settings' && (
          <Settings systemDark={systemDark} today={today} apkUpdate={apkUpdate} onBack={() => setSub(null)} onInvite={() => setSub({ name: 'invite' })} />
        )}
        {sub.name === 'invite' && <Invite fresh={sub.fresh} onBack={() => setSub(null)} />}
      </div>
    );
  }

  // Le même « + » partout. Il disparaît quand on regarde les données de l'autre, en lecture seule.
  const canAdd = who === me || tab === 'commun' || tab === 'abos';
  const add = (next: Sub) => { setAdding(false); setSub(next); };

  return (
    <div className="app">
      {tab === 'budget' && (
        <Budget
          month={month}
          setMonth={setMonth}
          viewing={who}
          setViewing={setViewing}
          today={today}
          onEdit={(e) => setSub({ name: 'expense', existing: e })}
          onEnvies={() => setTab('envies')}
          onCalc={() => setSub({ name: 'calc' })}
          onSettings={() => setSub({ name: 'settings' })}
          apkUpdate={apkUpdate}
        />
      )}
      {tab === 'commun' && (
        <Commun
          month={month}
          setMonth={setMonth}
          today={today}
          onEdit={(e) => setSub({ name: 'expense', existing: e })}
          onOpenSub={(x) => setSub({ name: 'subscription', existing: x })}
        />
      )}
      {tab === 'abos' && (
        <Subscriptions
          today={today}
          onOpen={(x) => setSub({ name: 'subscription', existing: x })}
        />
      )}
      {tab === 'envies' && (
        <Envies
          viewing={who}
          setViewing={setViewing}
          today={today}
          onEdit={(e) => setSub({ name: 'expense', existing: e })}
          onSim={(x) => setSub({ name: 'sim', existing: x })}
        />
      )}
      {tab === 'prets' && (
        <Loans
          viewing={who}
          setViewing={setViewing}
          today={today}
          onLend={(person) => setSub({ name: 'loan', person })}
          onEdit={(l) => setSub({ name: 'loan', existing: l })}
        />
      )}
      {canAdd && (
        <button className="fab" type="button" aria-label="Ajouter" onClick={() => setAdding(true)}><IconPlus /></button>
      )}
      {adding && (
        <Sheet title="Ajouter" onClose={() => setAdding(false)} actions={null}>
          <div className="add-menu">
            <button type="button" className="add-item is-main" onClick={() => add({ name: 'expense', kind: tab === 'commun' ? 'commun' : 'perso' })}>
              <IconPlus /><span className="switch-text"><b>Dépense</b><span className="sm">{tab === 'commun' ? 'Commune, avec ta part' : 'Perso ou commune'}</span></span>
            </button>
            <button type="button" className="add-item" onClick={() => add({ name: 'subscription', kind: tab === 'commun' ? 'commun' : 'perso' })}>
              <IconCal /><span className="switch-text"><b>Abonnement</b><span className="muted sm">Prélevé régulièrement</span></span>
            </button>
            <button type="button" className="add-item" onClick={() => add({ name: 'loan' })}>
              <IconCoins /><span className="switch-text"><b>Prêt</b><span className="muted sm">De l'argent qu'on te rendra</span></span>
            </button>
            <button type="button" className="add-item is-envie" onClick={() => add({ name: 'expense', envie: true })}>
              <IconBulb /><span className="switch-text"><b>Envie d'achat</b><span className="muted sm">Pas encore acheté</span></span>
            </button>
            <button type="button" className="add-item is-envie" onClick={() => add({ name: 'sim' })}>
              <IconBulb /><span className="switch-text"><b>Envie d'abonnement</b><span className="muted sm">Voir ce qu'il changerait</span></span>
            </button>
          </div>
        </Sheet>
      )}
      <nav className="tabbar" aria-label="Navigation principale">
        {TABS.map(([id, label, Icon]) => (
          <button key={id} className="tab" type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <span className="tab-ic"><Icon /></span>{label}
          </button>
        ))}
      </nav>
    </div>
  );
}
