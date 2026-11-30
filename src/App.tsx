import { lazy, Suspense, useCallback, useRef, useState } from 'react';
import { Mic, Settings as SettingsIcon } from 'lucide-react';
import { BottomNav } from './components/BottomNav';
import { DemoModeBanner } from './components/DemoModeBanner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MicFAB } from './components/MicFAB';
import { useAuth } from './hooks/useAuth';
import { useDraft } from './hooks/useDraft';
import { useRealtime } from './hooks/useRealtime';
import { useShopData } from './hooks/useShopData';
import { useTheme } from './hooks/useTheme';
import { useVoice } from './hooks/useVoice';
import { useWakeWord } from './hooks/useWakeWord';
import { dataLayer } from './lib/data';
import { extractIntentWithGemini } from './lib/gemini';
import { formatPaise } from './lib/hindi-numbers';
import { matchCustomer, matchProduct } from './lib/product-matcher';
import type { AppTab, MoreSubPage, MunimjiMessage } from './types';

const Onboarding = lazy(() => import('./pages/Onboarding'));
const Home = lazy(() => import('./pages/Home'));
const Munimji = lazy(() => import('./pages/Munimji'));
const Inventory = lazy(() => import('./pages/Inventory'));
const CustomerLedger = lazy(() => import('./pages/CustomerLedger'));
const SupplierLedger = lazy(() => import('./pages/SupplierLedger'));
const Orders = lazy(() => import('./pages/Orders'));
const Settings = lazy(() => import('./pages/Settings'));

function isVoiceConfirmCommand(text: string): boolean {
  const normalized = text
    .toLowerCase()
    .replace(/[.,!?।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const confirmPhrases = [
    'save',
    'save it',
    'save kar do',
    'save karo',
    'save karun',
    'confirm',
    'confirm kar do',
    'haan',
    'ha',
    'han',
    'yes',
    'theek hai',
    'thik hai',
    'ok',
    'okay',
    'kar do',
    'done',
    'banao',
    'bana do',
    'सेव करो',
    'सेव कर दो',
    'सेव',
    'हां',
    'हाँ',
    'ठीक है',
    'कर दो',
  ];
  return confirmPhrases.includes(normalized);
}
function PageLoader() {
  return (
    <div className="py-12 text-center text-slate-500 dark:text-slate-400 font-medium">
      Loading...
    </div>
  );
}

function BusinessOneApp() {
  const auth = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const shopData = useShopData(auth.shopId, auth.role, auth.isAuthenticated);
  const { activeDraft, buildDraftFromIntent, updateDraft, clearDraft } = useDraft();

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [morePage, setMorePage] = useState<MoreSubPage>('munimji');
  const [rushHourMode, setRushHourMode] = useState(false);
  const confirmDraftRef = useRef<((draftOverride?: import('./types').SaleDraft) => Promise<void>) | null>(null);
  const [messages, setMessages] = useState<MunimjiMessage[]>([
    {
      id: 'welcome-1',
      sender: 'munimji',
      text: 'Namaste! Main Munimji hoon. Mic dabakar ya neeche type karke bill, stock, ya hisaab poochein.',
      timestamp: new Date().toISOString(),
    },
  ]);

  useRealtime(auth.shopId, auth.isAuthenticated, () => {
    void shopData.refresh();
  });

  const appendMessage = useCallback((sender: 'user' | 'munimji', text: string) => {
    setMessages((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        sender,
        text,
        timestamp: new Date().toISOString(),
      },
    ]);
  }, []);

  const handleTranscript = useCallback(
    async (rawText: string) => {
      appendMessage('user', rawText);

      setActiveTab('more');
      setMorePage('munimji');

      // Voice confirmation: if a draft is active and user says "save it" / "haan" / "confirm"
      if (activeDraft && isVoiceConfirmCommand(rawText)) {
        await confirmDraftRef.current?.(activeDraft);
        return;
      }

      try {
        const geminiResult = await extractIntentWithGemini(
          rawText,
          shopData.products,
          shopData.customers,
          activeDraft,
          messages
        );
        if (geminiResult.error) {
          setVoiceError(`Gemini fallback: ${geminiResult.error}`);
        }
        const parsed = geminiResult.intent;

        if (parsed.intent === 'unclear') {
          const msg = parsed.clarification_needed ?? 'Mujhe samajh nahi aaya, dobara bolein?';
          appendMessage('munimji', msg);
          setVoiceState('clarifying');
          await speak(msg);
          return;
        }

        if (parsed.intent === 'price_check' || parsed.intent === 'stock_check') {
          const q = parsed.items[0]?.product_query ?? rawText;
          const match = matchProduct(q, shopData.products);
          if (!match) {
            const msg = 'Kaunsa item check karna hai?';
            appendMessage('munimji', msg);
            setVoiceState('clarifying');
            return;
          }
          const p = match.product;
          const costInfo =
            auth.role === 'owner' && p.cost_price_paise !== undefined
              ? ` (Cost: ${formatPaise(p.cost_price_paise)})`
              : '';
          const msg = `${p.name} ka rate ${formatPaise(p.selling_price_paise)} hai${costInfo} aur ${p.stock_qty} stock mein bache hain.`;
          appendMessage('munimji', msg);
          setVoiceState('idle');
          await speak(msg);
          return;
        }

        if (parsed.intent === 'summary') {
          const s = shopData.summary;
          const msg = `Aaj ki total bikri ${formatPaise(s.total_sales_paise)} (${s.sale_count} bills). Cash: ${formatPaise(s.cash_paise)}, UPI (unverified): ${formatPaise(s.upi_paise)}, Udhaar: ${formatPaise(s.credit_paise)}.`;
          appendMessage('munimji', msg);
          setVoiceState('idle');
          await speak(msg);
          return;
        }

        if (parsed.intent === 'reorder_suggestion') {
          const suggestions = shopData.reorderSuggestions;
          const msg =
            suggestions.length === 0
              ? 'Sabhi items ka stock sufficient hai!'
              : `Reorder karein:\n${suggestions
                  .map(
                    (s) =>
                      `• ${s.product.name} (${s.product.stock_qty} bache) → ${s.suggestedQty} mangayein`
                  )
                  .join('\n')}`;
          appendMessage('munimji', msg);
          setVoiceState('idle');
          return;
        }

        if (parsed.intent === 'missed_demand') {
          const itemRaw = parsed.items[0]?.product_query || rawText;
          await dataLayer.recordMissedDemand(auth.shopId, itemRaw);
          await shopData.refresh();
          const msg = `Noted: "${itemRaw}" missed demand mein save kar diya hai.`;
          appendMessage('munimji', msg);
          setVoiceState('saved');
          setTimeout(() => setVoiceState('idle'), 1500);
          return;
        }

        if (parsed.intent === 'payment') {
          const cust = parsed.customer
            ? matchCustomer(parsed.customer, shopData.customers)
            : null;
          const amountPaise = parsed.payment.cash_paise + parsed.payment.upi_paise;
          if (!cust || amountPaise <= 0) {
            const msg = 'Customer ka naam aur amount clear bolein?';
            appendMessage('munimji', msg);
            setVoiceState('clarifying');
            return;
          }
          if (cust.balance_due_paise >= 0 && amountPaise > cust.balance_due_paise) {
            const extra = amountPaise - cust.balance_due_paise;
            const msg = `Bakaya ${formatPaise(cust.balance_due_paise)} hai, ${formatPaise(extra)} extra hai. Kitna jama karun?`;
            appendMessage('munimji', msg);
            setVoiceState('clarifying');
            return;
          }
          const updated = await dataLayer.recordCustomerPayment(
            auth.shopId,
            cust.id,
            amountPaise,
            'Voice payment'
          );
          await shopData.refresh();
          const msg = `${cust.name} ke ${formatPaise(amountPaise)} jama ho gaye. Naya bakaya: ${formatPaise(updated.balance_due_paise)}.`;
          appendMessage('munimji', msg);
          setVoiceState('saved');
          setTimeout(() => setVoiceState('idle'), 1500);
          return;
        }

        if (parsed.intent === 'supplier_purchase' || parsed.intent === 'supplier_payment') {
          const supName = parsed.customer || 'Supplier';
          let sup = shopData.suppliers.find(
            (s) => s.name.toLowerCase().includes(supName.toLowerCase()) || supName.toLowerCase().includes(s.name.toLowerCase())
          );
          if (!sup) {
            sup = await dataLayer.addSupplier(auth.shopId, { name: supName, phone: '' });
          }

          const paidPaise = parsed.payment.cash_paise + parsed.payment.upi_paise;

          if (parsed.intent === 'supplier_payment') {
            if (paidPaise <= 0) {
              const msg = `${sup.name} ko kitna payment kiya?`;
              appendMessage('munimji', msg);
              setVoiceState('clarifying');
              return;
            }
            const updated = await dataLayer.recordSupplierTransaction(
              auth.shopId,
              sup.id,
              'payment',
              paidPaise,
              parsed.note ?? 'Voice supplier payment'
            );
            await shopData.refresh();
            const msg = `${sup.name} ko ${formatPaise(paidPaise)} payment save ho gaya. Baki payable: ${formatPaise(updated.balance_due_paise)}.`;
            appendMessage('munimji', msg);
            setVoiceState('saved');
            setTimeout(() => setVoiceState('idle'), 1500);
            return;
          }

          // supplier_purchase: update stock & supplier ledger
          let purchaseTotalPaise = 0;
          const itemNotes: string[] = [];
          for (const item of parsed.items) {
            const match = matchProduct(item.product_query, shopData.products);
            if (match) {
              const unitCost = match.product.cost_price_paise ?? match.product.selling_price_paise;
              purchaseTotalPaise += unitCost * item.qty;
              itemNotes.push(`${match.product.name} ×${item.qty}`);
              await dataLayer.updateProduct(match.product.id, {
                stock_qty: match.product.stock_qty + item.qty,
              });
            }
          }
          // If total bill amount was spoken in note/discount or only payment was given
          if (purchaseTotalPaise === 0) {
            purchaseTotalPaise = paidPaise;
          }

          if (purchaseTotalPaise > 0) {
            await dataLayer.recordSupplierTransaction(
              auth.shopId,
              sup.id,
              'purchase',
              purchaseTotalPaise,
              itemNotes.length > 0 ? `Purchase (${itemNotes.join(', ')})` : parsed.note ?? 'Stock purchase'
            );
          }
          let latestSup = sup;
          if (paidPaise > 0) {
            latestSup = await dataLayer.recordSupplierTransaction(
              auth.shopId,
              sup.id,
              'payment',
              paidPaise,
              'Paid on purchase'
            );
          }
          await shopData.refresh();
          const msg = `${sup.name} se purchase save ho gaya!${itemNotes.length > 0 ? ` Stock updated: ${itemNotes.join(', ')}.` : ''} Payable: ${formatPaise(latestSup.balance_due_paise)}.`;
          appendMessage('munimji', msg);
          setVoiceState('saved');
          setTimeout(() => setVoiceState('idle'), 1500);
          return;
        }

        const { draft, clarification } = buildDraftFromIntent(
          parsed,
          rawText,
          shopData.products,
          shopData.customers,
          parsed.intent === 'correction' ? activeDraft : null
        );

        if (clarification || !draft) {
          const msg = clarification ?? 'Kuch detail missing hai, dobara bolein?';
          appendMessage('munimji', msg);
          setVoiceState('clarifying');
          await speak(msg);
          return;
        }

        // Rush Hour Mode: auto-save immediately without asking for confirmation
        if (rushHourMode) {
          await confirmDraftRef.current?.(draft);
          return;
        }

        setVoiceState('confirming');
        let readback = '';
        if (draft.intent === 'reservation') {
          const item = draft.items[0];
          readback = `${draft.customer_name ?? 'Customer'} ke liye ${item?.qty ?? 1} ${item?.product_name ?? 'item'} reserve karun?`;
        } else {
          const parts: string[] = [`Total ${formatPaise(draft.total_paise)}.`];
          if (draft.cash_paise > 0) parts.push(`${formatPaise(draft.cash_paise)} cash.`);
          if (draft.upi_paise > 0) parts.push(`${formatPaise(draft.upi_paise)} UPI.`);
          if (draft.credit_paise > 0) parts.push(`${formatPaise(draft.credit_paise)} udhaar.`);
          if (draft.return_paise > 0) parts.push(`${formatPaise(draft.return_paise)} wapas.`);
          parts.push('Save karun?');
          readback = parts.join(' ');
        }

        appendMessage('munimji', readback);
        await speak(readback);
      } catch {
        const msg = 'Network ya API error aaya. Dobara try karein ya manual edit karein.';
        appendMessage('munimji', msg);
        setVoiceState('idle');
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [auth.shopId, auth.role, shopData.products, shopData.customers, shopData.summary, shopData.reorderSuggestions, activeDraft, messages, rushHourMode, buildDraftFromIntent, appendMessage]
  );

  const [wakeWordEnabled, setWakeWordEnabled] = useState(false);

  const {
    voiceState,
    setVoiceState,
    audioLevel,
    transcript,
    voiceError,
    setVoiceError,
    startListening,
    toggleMic,
    submitText,
    speak,
  } = useVoice(handleTranscript, wakeWordEnabled);

  const {
    wakeMode,
    modelTrained,
    isTraining,
    isCollecting,
    sampleCounts,
    isListeningForWake,
    lastHeard: wakeLastHeard,
    wakeError,
    trainStatus: wakeTrainStatus,
    recordSample,
    trainModel,
    resetModel,
  } = useWakeWord({
    enabled: auth.isAuthenticated && wakeWordEnabled,
    paused:
      voiceState === 'listening' ||
      voiceState === 'processing' ||
      voiceState === 'speaking',
    onWakeWordDetected: () => {
      setActiveTab('more');
      setMorePage('munimji');
      void startListening(true);
    },
  });

  const handleConfirmDraft = useCallback(
    async (draftOverride?: import('./types').SaleDraft) => {
      const targetDraft = draftOverride ?? activeDraft;
      if (!targetDraft) return;

      // Auto-create customer in Khata if a new customer name was spoken/typed
      let resolvedDraft = targetDraft;
    if (!resolvedDraft.customer_id && resolvedDraft.customer_name) {
      try {
        const created = await dataLayer.addCustomer(auth.shopId, {
          name: resolvedDraft.customer_name,
          phone: resolvedDraft.customer_phone ?? '',
        });
        resolvedDraft = {
          ...resolvedDraft,
          customer_id: created.id,
          customer_name: created.name,
        };
      } catch {
        // Proceed with customer_name even if customer creation fails
      }
    }

    if (resolvedDraft.intent === 'reservation') {
      const firstItem = resolvedDraft.items[0];
      if (!firstItem) return;
      await dataLayer.createReservation(auth.shopId, {
        customer_id: resolvedDraft.customer_id,
        customer_name: resolvedDraft.customer_name ?? undefined,
        product_id: firstItem.product_id,
        qty: firstItem.qty,
        pickup_time: resolvedDraft.pickup_time ?? new Date(Date.now() + 3600 * 1000).toISOString(),
      });
      await shopData.refresh();
      clearDraft();
      setVoiceState('saved');
      const msg = `Reservation save ho gayi: ${firstItem.product_name} × ${firstItem.qty}.`;
      appendMessage('munimji', msg);
      await speak(msg);
      setTimeout(() => setVoiceState('idle'), 1500);
      return;
    }

    const { offline } = await dataLayer.confirmSale(auth.shopId, resolvedDraft);
    await shopData.refresh();
    const custName = resolvedDraft.customer_name;
    const creditPaise = resolvedDraft.credit_paise;
    clearDraft();
    setVoiceState('saved');

    const msg = offline
      ? 'Offline save ho gaya! Internet aane par sync hoga.'
      : custName && creditPaise > 0
      ? `Sale save ho gayi! ${custName} ka bakaya ${formatPaise(creditPaise)}.`
      : custName
      ? `Sale save ho gayi! (${custName})`
      : 'Sale save ho gayi!';

    appendMessage('munimji', msg);
    await speak(msg);
    setTimeout(() => setVoiceState('idle'), 1500);
  }, [activeDraft, auth.shopId, shopData, clearDraft, setVoiceState, appendMessage, speak]);

  confirmDraftRef.current = handleConfirmDraft;

  const handleReverseSale = useCallback(
    async (saleId: string) => {
      await dataLayer.reverseSale(auth.shopId, saleId);
      await shopData.refresh();
    },
    [auth.shopId, shopData]
  );

  const handleMicPress = () => {
    setActiveTab('more');
    setMorePage('munimji');
    void toggleMic();
  };

  if (auth.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-slate-950 text-navy dark:text-amber-400 font-bold">
        Loading BusinessOne...
      </div>
    );
  }

  if (!auth.isAuthenticated) {
    return (
      <Suspense fallback={<PageLoader />}>
        <Onboarding
          language={auth.language}
          onSelectLanguage={auth.setLanguage}
          onEnterApp={auth.enterApp}
          onMicPermission={auth.setMicPermissionGranted}
        />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-28 transition-colors">
      <DemoModeBanner
        pendingOfflineCount={shopData.pendingOfflineCount}
        connectionError={shopData.connectionError}
        onClearOffline={() => {
          void dataLayer.clearStaleOfflineQueue().then(() => shopData.refresh());
        }}
      />

      <main className="max-w-lg mx-auto px-4 pt-4">
        <Suspense fallback={<PageLoader />}>
          {activeTab === 'home' && (
            <Home
              shop={shopData.shop}
              summary={shopData.summary}
              products={shopData.products}
              sales={shopData.sales}
              isDark={isDark}
              onToggleTheme={toggleTheme}
              onReverseSale={handleReverseSale}
              onOpenMunimji={() => {
                setActiveTab('more');
                setMorePage('munimji');
              }}
              onOpenInventory={() => setActiveTab('inventory')}
            />
          )}

          {activeTab === 'inventory' && (
            <Inventory
              shopId={auth.shopId}
              role={auth.role}
              products={shopData.products}
              onRefresh={shopData.refresh}
            />
          )}

          {activeTab === 'suppliers' && (
            <SupplierLedger
              shopId={auth.shopId}
              suppliers={shopData.suppliers}
              ledgerEntries={shopData.supplierLedger}
              onRefresh={shopData.refresh}
            />
          )}

          {activeTab === 'ledger' && (
            <CustomerLedger
              shopId={auth.shopId}
              shopName={shopData.shop?.name}
              customers={shopData.customers}
              sales={shopData.sales}
              ledgerEntries={shopData.customerLedger}
              onRefresh={shopData.refresh}
            />
          )}

          {activeTab === 'orders' && (
            <Orders
              shopId={auth.shopId}
              reservations={shopData.reservations}
              missedDemand={shopData.missedDemand}
              onRefresh={shopData.refresh}
            />
          )}

          {activeTab === 'more' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMorePage('munimji')}
                  className={`min-h-[48px] rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 border ${
                    morePage === 'munimji'
                      ? 'bg-navy dark:bg-amber-400 text-white dark:text-slate-950 border-navy dark:border-amber-400'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <Mic className="w-4 h-4" />
                  <span>Munimji</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMorePage('settings')}
                  className={`min-h-[48px] rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 border ${
                    morePage === 'settings'
                      ? 'bg-navy dark:bg-amber-400 text-white dark:text-slate-950 border-navy dark:border-amber-400'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <SettingsIcon className="w-4 h-4" />
                  <span>Settings</span>
                </button>
              </div>

              {morePage === 'munimji' && (
                <Munimji
                  messages={messages}
                  voiceState={voiceState}
                  audioLevel={audioLevel}
                  transcript={transcript}
                  voiceError={voiceError}
                  activeDraft={activeDraft}
                  shopName={shopData.shop?.name ?? 'BusinessOne'}
                  rushHourMode={rushHourMode}
                  onToggleRushHour={() => setRushHourMode((prev) => !prev)}
                  wakeWordEnabled={wakeWordEnabled}
                  wakeMode={wakeMode}
                  modelTrained={modelTrained}
                  isTraining={isTraining}
                  isCollecting={isCollecting}
                  sampleCounts={sampleCounts}
                  isListeningForWake={isListeningForWake}
                  wakeLastHeard={wakeLastHeard}
                  wakeError={wakeError}
                  wakeTrainStatus={wakeTrainStatus}
                  onToggleWakeWord={() => setWakeWordEnabled((prev) => !prev)}
                  onRecordWakeSample={recordSample}
                  onTrainWakeModel={trainModel}
                  onResetWakeModel={resetModel}
                  onSubmitCommand={submitText}
                  onToggleMic={toggleMic}
                  onUpdateDraft={updateDraft}
                  onConfirmDraft={handleConfirmDraft}
                  onCancelDraft={() => {
                    clearDraft();
                    setVoiceState('idle');
                  }}
                />
              )}

              {morePage === 'settings' && (
                <Settings
                  shop={shopData.shop}
                  language={auth.language}
                  role={auth.role}
                  isDark={isDark}
                  onToggleTheme={toggleTheme}
                  onChangeLanguage={auth.setLanguage}
                  onChangeRole={auth.setRole}
                  onRefreshData={shopData.refresh}
                  onLogout={auth.logout}
                />
              )}
            </div>
          )}
        </Suspense>
      </main>

      <MicFAB voiceState={voiceState} onPress={handleMicPress} />
      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BusinessOneApp />
    </ErrorBoundary>
  );
}
