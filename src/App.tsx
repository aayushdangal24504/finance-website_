import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  Banknote,
  Boxes,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  CloudUpload,
  Copy,
  Download,
  FileText,
  Filter,
  Fuel,
  Grid2X2,
  House,
  ImagePlus,
  LayoutDashboard,
  LayoutGrid,
  List,
  ListFilter,
  LogOut,
  Menu,
  Megaphone,
  MoreHorizontal,
  MousePointer2,
  Package,
  Paperclip,
  Pencil,
  Percent,
  Plus,
  ReceiptText,
  RefreshCcw,
  Save,
  Search,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Trash2,
  TrendingDown,
  TrendingUp,
  Truck,
  Upload,
  UserRound,
  WalletCards,
  Wifi,
  X,
  Zap,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { LucideIcon } from 'lucide-react'
import { demoProducts, demoTransactions } from './data/demo'
import { dailyPerformance, dateRangeLabel, expenseBreakdown, filterTransactions, largestTransaction, presetDateRange, productProfitData, sumTransactions, type DateRange } from './lib/analytics'
import { formatCompactCurrency, formatCurrency, formatDate, formatTime, readStorage, roundPrice, uid } from './lib/utils'
import type { CalculatorState, Material, OtherCost, Product, Transaction, TransactionType, View, WorkspaceSettings } from './types'
import { supabase } from './lib/supabase'

const navItems: Array<{ label: View; icon: LucideIcon; badge?: string }> = [
  { label: 'Dashboard', icon: LayoutDashboard },
  { label: 'Income', icon: ArrowDownLeft },
  { label: 'Expenses', icon: ArrowUpRight },
  { label: 'Products', icon: Package },
  { label: 'Calculator', icon: SlidersHorizontal, badge: 'New' },
  { label: 'Reports', icon: BarChart3 },
  { label: 'Transactions', icon: ListFilter },
]

const categoryIcons: Record<string, LucideIcon> = {
  Materials: Boxes,
  Shipping: Truck,
  Fuel,
  Packaging: Package,
  Advertising: Megaphone,
  Electricity: Zap,
  Internet: Wifi,
  Rent: House,
  Equipment: Settings2,
  Other: MoreHorizontal,
}

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } },
}

// Demo data is strictly a local preview fallback. The moment Supabase is configured,
// the app starts empty and loads only the signed-in user's rows.
const demoMode = import.meta.env.DEV && !supabase
const defaultWorkspaceSettings: WorkspaceSettings = { hourlyRate: 500, defaultMargin: 57, rounding: '50', currency: 'NPR', notifications: true }

function App() {
  const [activeView, setActiveView] = useState<View>('Dashboard')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [transactions, setTransactions] = useState<Transaction[]>(() => demoMode ? readStorage('loom.transactions', demoTransactions) : [])
  const [products, setProducts] = useState<Product[]>(() => demoMode ? readStorage('loom.products', demoProducts) : [])
  const [dataLoading, setDataLoading] = useState(!demoMode)
  const [showTransactionModal, setShowTransactionModal] = useState<TransactionType | null>(null)
  const [showToast, setShowToast] = useState('')
  const [globalSearch, setGlobalSearch] = useState('')
  const [dateRange, setDateRange] = useState<DateRange>({ from: '', to: '' })
  const [settings, setSettings] = useState<WorkspaceSettings>(() => demoMode ? readStorage('loom.settings', defaultWorkspaceSettings) : defaultWorkspaceSettings)
  const [calculator, setCalculator] = useState<CalculatorState>(() => ({
    name: 'Sunset Bloom Bouquet',
    category: 'Bouquets',
    materials: [
      { id: 'm-a', name: 'Terracotta yarn', cost: 480, quantity: '3 balls' },
      { id: 'm-b', name: 'Dried florals', cost: 620, quantity: '1 set' },
      { id: 'm-c', name: 'Ribbon + wrap', cost: 240, quantity: '1 set' },
    ],
    laborHours: 2,
    laborMinutes: 15,
    hourlyRate: settings.hourlyRate,
    otherCosts: [
      { id: 'c-a', name: 'Packaging', cost: 120 },
      { id: 'c-b', name: 'Delivery buffer', cost: 80 },
    ],
    margin: settings.defaultMargin,
    units: 25,
    rounding: settings.rounding,
  }))

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        document.getElementById('global-search')?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    const client = supabase
    if (demoMode || !client) return
    let active = true
    const loadWorkspace = async () => {
      const [transactionResult, productResult, settingsResult] = await Promise.all([
        client.from('loom_transactions').select('*').order('transaction_date', { ascending: false }),
        client.from('loom_products').select('*, loom_product_materials(*)').order('created_at', { ascending: false }),
        client.from('loom_settings').select('*').maybeSingle(),
      ])
      if (!active) return
      if (transactionResult.error || productResult.error) {
        setShowToast('Could not load your workspace')
        setDataLoading(false)
        return
      }
      setTransactions((transactionResult.data ?? []).map((row) => ({
        id: row.id,
        type: row.type,
        amount: Number(row.amount ?? 0),
        category: row.category_name ?? 'Other',
        description: row.description ?? 'Untitled transaction',
        date: row.transaction_date,
        method: row.payment_method,
        notes: row.notes,
      })))
      if (!settingsResult.error && settingsResult.data) {
        setSettings({
          hourlyRate: Number(settingsResult.data.hourly_rate ?? defaultWorkspaceSettings.hourlyRate),
          defaultMargin: Number(settingsResult.data.default_margin ?? defaultWorkspaceSettings.defaultMargin),
          rounding: settingsResult.data.price_rounding ?? defaultWorkspaceSettings.rounding,
          currency: settingsResult.data.currency ?? defaultWorkspaceSettings.currency,
          notifications: Boolean(settingsResult.data.notifications_enabled ?? defaultWorkspaceSettings.notifications),
        })
      }
      setProducts((productResult.data ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        category: row.category_name ?? 'Products',
        description: row.description ?? '',
        image: row.image_path ?? 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=900&q=80',
        price: Number(row.selling_price ?? 0),
        cost: Number(row.total_cost ?? 0),
        profit: Number(row.selling_price ?? 0) - Number(row.total_cost ?? 0),
        margin: Number(row.profit_margin ?? 0),
        minutes: Math.round(Number(row.labor_hours ?? 0) * 60),
        materials: (row.product_materials ?? []).map((material: Record<string, unknown>) => ({
          id: String(material.id),
          name: String(material.name ?? ''),
          cost: Number(material.cost ?? 0),
          quantity: String(material.quantity ?? ''),
        })),
      })))
      setDataLoading(false)
    }
    void loadWorkspace()
    return () => { active = false }
  }, [])

  useEffect(() => {
    setCalculator((current) => ({ ...current, hourlyRate: settings.hourlyRate, margin: settings.defaultMargin, rounding: settings.rounding }))
  }, [settings.defaultMargin, settings.hourlyRate, settings.rounding])

  useEffect(() => {
    if (demoMode) window.localStorage.setItem('loom.transactions', JSON.stringify(transactions))
  }, [transactions])

  useEffect(() => {
    if (demoMode) window.localStorage.setItem('loom.products', JSON.stringify(products))
  }, [products])

  useEffect(() => {
    if (demoMode) window.localStorage.setItem('loom.settings', JSON.stringify(settings))
  }, [settings])

  useEffect(() => {
    if (!showToast) return
    const timer = window.setTimeout(() => setShowToast(''), 3000)
    return () => window.clearTimeout(timer)
  }, [showToast])

  const rangeTransactions = useMemo(() => filterTransactions(transactions, dateRange), [dateRange, transactions])
  const income = useMemo(() => sumTransactions(rangeTransactions, 'income'), [rangeTransactions])
  const expenses = useMemo(() => sumTransactions(rangeTransactions, 'expense'), [rangeTransactions])
  const profit = income - expenses

  const updateCalculator = (patch: Partial<CalculatorState>) => setCalculator((current) => ({ ...current, ...patch }))
  const goTo = (view: View) => {
    setActiveView(view)
    setMobileNavOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const showSaved = (message: string) => setShowToast(message)
  const updateSettings = (patch: Partial<WorkspaceSettings>) => setSettings((current) => ({ ...current, ...patch }))
  const saveSettings = async () => {
    if (!demoMode && supabase) {
      const { data: userResult } = await supabase.auth.getUser()
      if (!userResult.user) { showSaved('Please sign in again'); return }
      const { error } = await supabase.from('loom_settings').upsert({ user_id: userResult.user.id, hourly_rate: settings.hourlyRate, default_margin: settings.defaultMargin, price_rounding: settings.rounding, currency: settings.currency, notifications_enabled: settings.notifications }, { onConflict: 'user_id' })
      if (error) { console.error('Could not save settings', error); showSaved(error.message ? `Could not save settings: ${error.message}` : 'Could not save settings'); return }
    }
    showSaved('Settings saved')
  }

  const addTransaction = async (transaction: Omit<Transaction, 'id'>) => {
    if (!demoMode && supabase) {
      const { data: userResult } = await supabase.auth.getUser()
      if (!userResult.user) { showSaved('Please sign in again'); return }
      const { data, error } = await supabase.from('loom_transactions').insert({
        user_id: userResult.user.id,
        type: transaction.type,
        amount: transaction.amount,
        category_name: transaction.category,
        description: transaction.description,
        transaction_date: transaction.date,
        payment_method: transaction.method,
        notes: transaction.notes,
      }).select().single()
      if (error || !data) { console.error('Could not save transaction', error); showSaved(error?.message ? `Could not save transaction: ${error.message}` : 'Could not save transaction'); return }
      setTransactions((current) => [{ ...transaction, id: data.id }, ...current])
    } else {
      setTransactions((current) => [{ ...transaction, id: uid('txn') }, ...current])
    }
    setShowTransactionModal(null)
    showSaved(`${transaction.type === 'income' ? 'Income' : 'Expense'} added`)
  }
  const deleteTransaction = async (id: string) => {
    if (!demoMode && supabase) {
      const { error } = await supabase.from('loom_transactions').delete().eq('id', id)
      if (error) { console.error('Could not delete transaction', error); showSaved(error.message ? `Could not delete transaction: ${error.message}` : 'Could not delete transaction'); return }
    }
    setTransactions((current) => current.filter((item) => item.id !== id))
    showSaved('Transaction removed')
  }
  const duplicateTransaction = async (item: Transaction) => {
    const duplicate = { ...item, description: `${item.description} · copy` }
    if (!demoMode && supabase) {
      const { data: userResult } = await supabase.auth.getUser()
      if (!userResult.user) { showSaved('Please sign in again'); return }
      const { data, error } = await supabase.from('loom_transactions').insert({
        user_id: userResult.user.id,
        type: duplicate.type,
        amount: duplicate.amount,
        category_name: duplicate.category,
        description: duplicate.description,
        transaction_date: duplicate.date,
        payment_method: duplicate.method,
        notes: duplicate.notes,
      }).select().single()
      if (error || !data) { console.error('Could not duplicate transaction', error); showSaved(error?.message ? `Could not duplicate transaction: ${error.message}` : 'Could not duplicate transaction'); return }
      setTransactions((current) => [{ ...duplicate, id: data.id }, ...current])
    } else {
      setTransactions((current) => [{ ...duplicate, id: uid('txn') }, ...current])
    }
    showSaved('Transaction duplicated')
  }
  const deleteProduct = async (id: string) => {
    if (!demoMode && supabase) {
      const { error } = await supabase.from('loom_products').delete().eq('id', id)
      if (error) { console.error('Could not delete product', error); showSaved(error.message ? `Could not delete product: ${error.message}` : 'Could not delete product'); return }
    }
    setProducts((current) => current.filter((item) => item.id !== id))
    showSaved('Product removed')
  }
  const duplicateProduct = async (item: Product) => {
    const duplicate = { ...item, name: `${item.name} copy` }
    if (!demoMode && supabase) {
      const { data: userResult } = await supabase.auth.getUser()
      if (!userResult.user) { showSaved('Please sign in again'); return }
      const { data, error } = await supabase.from('loom_products').insert({
        user_id: userResult.user.id,
        name: duplicate.name,
        category_name: duplicate.category,
        description: duplicate.description,
        labor_hours: duplicate.minutes / 60,
        hourly_rate: 500,
        profit_margin: duplicate.margin,
        selling_price: duplicate.price,
        total_cost: duplicate.cost,
      }).select().single()
      if (error || !data) { console.error('Could not duplicate product', error); showSaved(error?.message ? `Could not duplicate product: ${error.message}` : 'Could not duplicate product'); return }
      if (duplicate.materials.length) await supabase.from('loom_product_materials').insert(duplicate.materials.map((material, index) => ({ user_id: userResult.user!.id, product_id: data.id, name: material.name, quantity: material.quantity, cost: material.cost, sort_order: index })))
      setProducts((current) => [{ ...duplicate, id: data.id }, ...current])
    } else {
      setProducts((current) => [{ ...duplicate, id: uid('prod') }, ...current])
    }
    showSaved('Product duplicated')
  }
  const updateProduct = (product: Product) => {
    setProducts((current) => current.map((item) => item.id === product.id ? product : item))
    showSaved('Product price updated')
  }
  const saveCalculator = async () => {
    const nextProduct: Product = {
      id: uid('prod'),
      name: calculator.name || 'Untitled product',
      category: calculator.category,
      description: 'Created from the price studio.',
      image: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=900&q=80',
      price: calculatorTotals.sellingPrice,
      cost: calculatorTotals.totalCost,
      profit: calculatorTotals.profit,
      margin: calculator.margin,
      minutes: calculator.laborHours * 60 + calculator.laborMinutes,
      materials: calculator.materials,
    }
    if (!demoMode && supabase) {
      const { data: userResult } = await supabase.auth.getUser()
      if (!userResult.user) { showSaved('Please sign in again'); return }
      const { data, error } = await supabase.from('loom_products').insert({
        user_id: userResult.user.id,
        name: nextProduct.name,
        category_name: nextProduct.category,
        description: nextProduct.description,
        labor_hours: calculator.laborHours + calculator.laborMinutes / 60,
        hourly_rate: calculator.hourlyRate,
        other_costs: otherTotal,
        profit_margin: calculator.margin,
        selling_price: calculatorTotals.sellingPrice,
        total_cost: calculatorTotals.totalCost,
      }).select().single()
      if (error || !data) { console.error('Could not save product', error); showSaved(error?.message ? `Could not save product: ${error.message}` : 'Could not save product'); return }
      const materialRows = calculator.materials.map((material, index) => ({ user_id: userResult.user!.id, product_id: data.id, name: material.name, quantity: material.quantity, cost: material.cost, sort_order: index }))
      if (materialRows.length) await supabase.from('loom_product_materials').insert(materialRows)
      setProducts((current) => [{ ...nextProduct, id: data.id }, ...current])
    } else {
      setProducts((current) => [nextProduct, ...current])
    }
    showSaved('Product saved to your library')
  }

  const materialTotal = calculator.materials.reduce((sum, item) => sum + item.cost, 0)
  const laborTotal = (calculator.laborHours + calculator.laborMinutes / 60) * calculator.hourlyRate
  const otherTotal = calculator.otherCosts.reduce((sum, item) => sum + item.cost, 0)
  const baseCost = materialTotal + laborTotal + otherTotal
  const calculatorTotals = useMemo(() => {
    const totalCost = materialTotal + laborTotal + otherTotal
    const minimumPrice = totalCost * 1.1
    const recommendedPrice = totalCost / Math.max(0.01, 1 - calculator.margin / 100)
    const sellingPrice = roundPrice(recommendedPrice, calculator.rounding)
    return {
      totalCost,
      minimumPrice,
      recommendedPrice,
      sellingPrice,
      profit: sellingPrice - totalCost,
      margin: sellingPrice ? ((sellingPrice - totalCost) / sellingPrice) * 100 : 0,
    }
  }, [calculator.margin, calculator.rounding, laborTotal, materialTotal, otherTotal])

  const addMaterial = () => updateCalculator({ materials: [...calculator.materials, { id: uid('mat'), name: 'New material', cost: 0, quantity: '1 unit' }] })
  const removeMaterial = (id: string) => updateCalculator({ materials: calculator.materials.filter((item) => item.id !== id) })
  const patchMaterial = (id: string, patch: Partial<Material>) => updateCalculator({ materials: calculator.materials.map((item) => item.id === id ? { ...item, ...patch } : item) })
  const addCost = () => updateCalculator({ otherCosts: [...calculator.otherCosts, { id: uid('cost'), name: 'Custom cost', cost: 0 }] })
  const removeCost = (id: string) => updateCalculator({ otherCosts: calculator.otherCosts.filter((item) => item.id !== id) })
  const patchCost = (id: string, patch: Partial<OtherCost>) => updateCalculator({ otherCosts: calculator.otherCosts.map((item) => item.id === id ? { ...item, ...patch } : item) })

  const calculatorContext = { calculator, updateCalculator, materialTotal, laborTotal, otherTotal, baseCost, calculatorTotals, addMaterial, removeMaterial, patchMaterial, addCost, removeCost, patchCost, saveCalculator, showSaved }

  return (
    <div className="app-shell">
      <AnimatePresence>{dataLoading && <DataLoading />}</AnimatePresence>
      <Sidebar activeView={activeView} goTo={goTo} />
      <div className="mobile-topbar">
        <button className="icon-button" onClick={() => setMobileNavOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
        <Logo compact />
        <button className="avatar avatar-small" onClick={() => goTo('Settings')}>SA</button>
      </div>
      <AnimatePresence>
        {mobileNavOpen && <MobileNav activeView={activeView} goTo={goTo} close={() => setMobileNavOpen(false)} />}
      </AnimatePresence>
      <main className="main-content">
        <TopBar activeView={activeView} search={globalSearch} setSearch={setGlobalSearch} goTo={goTo} transactions={transactions} products={products} />
        <AnimatePresence mode="wait">
          <motion.div key={activeView} initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.055 } } }}>
            {activeView === 'Dashboard' && <Dashboard income={income} expenses={expenses} profit={profit} goTo={goTo} transactions={transactions} products={products} dateRange={dateRange} setDateRange={setDateRange} />}
            {activeView === 'Income' && <TransactionsPage type="income" transactions={transactions} setType={setShowTransactionModal} onDelete={deleteTransaction} onDuplicate={duplicateTransaction} />}
            {activeView === 'Expenses' && <TransactionsPage type="expense" transactions={transactions} setType={setShowTransactionModal} onDelete={deleteTransaction} onDuplicate={duplicateTransaction} />}
            {activeView === 'Products' && <ProductsPage products={products} goTo={goTo} onDelete={deleteProduct} onDuplicate={duplicateProduct} />}
            {activeView === 'Calculator' && <CalculatorPage {...calculatorContext} />}
            {activeView === 'Reports' && <ReportsPage transactions={transactions} products={products} dateRange={dateRange} setDateRange={setDateRange} />}
            {activeView === 'Transactions' && <TimelinePage transactions={transactions} onDelete={deleteTransaction} />}
            {activeView === 'Settings' && <SettingsPage settings={settings} updateSettings={updateSettings} saveSettings={saveSettings} showSaved={showSaved} />}
          </motion.div>
        </AnimatePresence>
      </main>
      <BottomNav activeView={activeView} goTo={goTo} />
      <AnimatePresence>
        {showTransactionModal && <TransactionModal type={showTransactionModal} close={() => setShowTransactionModal(null)} save={addTransaction} />}
      </AnimatePresence>
      <AnimatePresence>
        {showToast && <Toast message={showToast} />}
      </AnimatePresence>
    </div>
  )
}

function Logo({ compact = false }: { compact?: boolean }) {
  return <div className={`brand ${compact ? 'brand-compact' : ''}`}><div className="brand-mark"><span /><span /><span /></div>{!compact && <span className="brand-name">loom</span>}</div>
}

function Sidebar({ activeView, goTo }: { activeView: View; goTo: (view: View) => void }) {
  return <aside className="sidebar">
    <Logo />
    <div className="workspace-switcher">
      <div className="workspace-avatar">SA</div>
      <div className="workspace-copy"><strong>studio amara</strong><span>Personal workspace</span></div>
      <ChevronDown size={15} className="muted" />
    </div>
    <nav className="side-nav" aria-label="Main navigation">
      <div className="nav-label">Workspace</div>
      {navItems.map(({ label, icon: Icon, badge }) => <button key={label} className={`nav-item ${activeView === label ? 'active' : ''}`} onClick={() => goTo(label)}><Icon size={18} strokeWidth={activeView === label ? 2.3 : 1.8} /><span>{label}</span>{badge && <span className="new-badge">{badge}</span>}</button>)}
    </nav>
    <div className="sidebar-spacer" />
    <div className="sidebar-tip"><div className="tip-icon"><Sparkles size={16} /></div><strong>One calm place</strong><p>Keep the numbers simple. Make more of what you love.</p><button onClick={() => goTo('Calculator')}>Open price studio <ArrowRight size={14} /></button></div>
    <nav className="side-nav bottom-links"><button className={`nav-item ${activeView === 'Settings' ? 'active' : ''}`} onClick={() => goTo('Settings')}><Settings2 size={18} /><span>Settings</span></button><button className="nav-item"><CircleHelp size={18} /><span>Help center</span></button></nav>
    <div className="profile-row"><div className="avatar">SA</div><div className="workspace-copy"><strong>Sienna Amara</strong><span>Owner</span></div><MoreHorizontal size={17} className="muted" /></div>
  </aside>
}

function MobileNav({ activeView, goTo, close }: { activeView: View; goTo: (view: View) => void; close: () => void }) {
  return <motion.div className="mobile-nav-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}><motion.aside className="mobile-nav-drawer" initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }} transition={{ type: 'spring', damping: 28 }} onClick={(e) => e.stopPropagation()}><div className="mobile-nav-head"><Logo compact /><button className="icon-button" onClick={close}><X size={19} /></button></div><div className="workspace-switcher"><div className="workspace-avatar">SA</div><div className="workspace-copy"><strong>studio amara</strong><span>Personal workspace</span></div></div><div className="side-nav">{navItems.map(({ label, icon: Icon, badge }) => <button key={label} className={`nav-item ${activeView === label ? 'active' : ''}`} onClick={() => goTo(label)}><Icon size={18} /><span>{label}</span>{badge && <span className="new-badge">{badge}</span>}</button>)}<button className={`nav-item ${activeView === 'Settings' ? 'active' : ''}`} onClick={() => goTo('Settings')}><Settings2 size={18} /><span>Settings</span></button></div></motion.aside></motion.div>
}

function TopBar({ activeView, search, setSearch, goTo, transactions, products }: { activeView: View; search: string; setSearch: (value: string) => void; goTo: (view: View) => void; transactions: Transaction[]; products: Product[] }) {
  const query = search.trim().toLowerCase()
  const productResults = query ? products.filter((item) => `${item.name} ${item.category}`.toLowerCase().includes(query)).slice(0, 3) : []
  const transactionResults = query ? transactions.filter((item) => `${item.description} ${item.category}`.toLowerCase().includes(query)).slice(0, 3) : []
  const hasResults = productResults.length + transactionResults.length > 0
  return <header className="topbar"><div className="topbar-context"><span className="eyebrow">Studio amara</span><span className="context-dot">/</span><span>{activeView}</span></div><div className="topbar-actions"><div className="global-search"><Search size={17} /><input id="global-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search anything..." /><kbd>⌘ K</kbd>{query && <div className="global-results">{hasResults ? <>{productResults.map((item) => <button key={item.id} onClick={() => { goTo('Products'); setSearch('') }}><span className="result-icon result-product"><Package size={13} /></span><span><strong>{item.name}</strong><small>Product · {formatCurrency(item.price)}</small></span><ArrowRight size={13} /></button>)}{transactionResults.map((item) => <button key={item.id} onClick={() => { goTo('Transactions'); setSearch('') }}><span className={`result-icon ${item.type === 'income' ? 'result-income' : 'result-expense'}`}>{item.type === 'income' ? <ArrowDownLeft size={13} /> : <ArrowUpRight size={13} />}</span><span><strong>{item.description}</strong><small>{item.category} · {formatCurrency(item.amount)}</small></span><ArrowRight size={13} /></button>)}</> : <div className="global-empty">No matches yet. Try a product, category or note.</div>}</div>}</div><button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><i /></button><button className="avatar" onClick={() => goTo('Settings')} aria-label="Open profile">SA</button></div></header>
}

function BottomNav({ activeView, goTo }: { activeView: View; goTo: (view: View) => void }) {
  const items: Array<{ label: View; icon: LucideIcon }> = [
    { label: 'Dashboard', icon: LayoutDashboard }, { label: 'Transactions', icon: ListFilter }, { label: 'Calculator', icon: SlidersHorizontal }, { label: 'Products', icon: Package }, { label: 'Settings', icon: Settings2 },
  ]
  return <nav className="bottom-nav">{items.map(({ label, icon: Icon }) => <button key={label} className={activeView === label ? 'active' : ''} onClick={() => goTo(label)}><Icon size={19} /><span>{label === 'Dashboard' ? 'Home' : label}</span></button>)}</nav>
}

function PageHeader({ eyebrow, title, description, action, children }: { eyebrow?: string; title: string; description?: string; action?: React.ReactNode; children?: React.ReactNode }) {
  return <motion.div variants={fadeUp} className="page-header"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{description && <p>{description}</p>}</div><div className="page-header-actions">{children}{action}</div></motion.div>
}

function Button({ children, onClick, variant = 'primary', icon: Icon, type = 'button', className = '', disabled = false }: { children: React.ReactNode; onClick?: () => void; variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; icon?: LucideIcon; type?: 'button' | 'submit'; className?: string; disabled?: boolean }) {
  return <button type={type} disabled={disabled} className={`button button-${variant} ${className}`} onClick={onClick}>{Icon && <Icon size={16} />}{children}</button>
}

function DateRangePicker({ value, onChange }: { value: DateRange; onChange: (range: DateRange) => void }) {
  const [open, setOpen] = useState(false)
  const [from, setFrom] = useState(value.from)
  const [to, setTo] = useState(value.to)
  useEffect(() => { setFrom(value.from); setTo(value.to) }, [value.from, value.to])
  const applyCustom = () => {
    if (!from && !to) { onChange({ from: '', to: '' }); setOpen(false); return }
    if (from && to && from > to) { onChange({ from: to, to: from }) } else onChange({ from, to })
    setOpen(false)
  }
  return <div className="date-picker-wrap"><button className="date-control" onClick={() => setOpen(!open)}><CalendarDays size={15} /> {dateRangeLabel(value)} <ChevronDown size={14} /></button>{open && <div className="date-popover"><div className="date-popover-title">Filter your numbers</div><div className="date-presets">{['All time', 'Today', 'This week', 'This month', 'This year'].map((preset) => <button key={preset} className={dateRangeLabel(value) === dateRangeLabel(presetDateRange(preset)) ? 'active' : ''} onClick={() => { onChange(presetDateRange(preset)); setOpen(false) }}>{preset}</button>)}</div><div className="date-custom-label">Custom range</div><div className="date-custom-fields"><label><span>From</span><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label><label><span>To</span><input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label></div><div className="date-popover-actions"><button onClick={() => { setFrom(''); setTo(''); onChange({ from: '', to: '' }); setOpen(false) }}>Clear</button><button className="apply-date" onClick={applyCustom}>Apply range <Check size={13} /></button></div></div>}</div>
}

function ChartEmpty({ message }: { message: string }) { return <div className="chart-empty"><CalendarDays size={17} /><span>{message}</span></div> }

function Dashboard({ income, expenses, profit, goTo, transactions, products, dateRange, setDateRange }: { income: number; expenses: number; profit: number; goTo: (view: View) => void; transactions: Transaction[]; products: Product[]; dateRange: DateRange; setDateRange: (range: DateRange) => void }) {
  const performanceData = dailyPerformance(transactions, dateRange)
  const scopedTransactions = filterTransactions(transactions, dateRange).sort((a, b) => b.date.localeCompare(a.date))
  const largestIncome = largestTransaction(scopedTransactions, 'income')
  const largestExpense = largestTransaction(scopedTransactions, 'expense')
  const topProduct = [...products].sort((a, b) => b.profit - a.profit)[0]
  const averageDailyProfit = performanceData.length ? Math.round(profit / performanceData.length) : 0
  return <div className="page dashboard-page">
    <PageHeader eyebrow="Your studio, live" title="Good morning, Sienna" description="A clear view of your studio, one small win at a time." action={<Button icon={Plus} onClick={() => goTo('Calculator')}>New product</Button>}>
      <DateRangePicker value={dateRange} onChange={setDateRange} />
    </PageHeader>
    <motion.div variants={fadeUp} className="insight-banner"><div className="insight-orb"><Sparkles size={18} /></div><div><strong>{performanceData.length ? 'Your numbers are up to date.' : 'Your studio is ready for its first movement.'}</strong><span>{performanceData.length ? `${performanceData.length} day${performanceData.length === 1 ? '' : 's'} of activity in ${dateRangeLabel(dateRange)}.` : 'Add income or expenses to see your real performance here.'}</span></div><button onClick={() => goTo('Reports')}>See report <ArrowRight size={15} /></button></motion.div>
    <div className="metric-grid">
      <MetricCard label="Net profit" value={profit} trend={performanceData.length ? 'Live' : '—'} trendUp={profit >= 0} icon={WalletCards} accent="green" large subtext={dateRangeLabel(dateRange)} />
      <MetricCard label="Revenue" value={income} trend={performanceData.length ? 'Live' : '—'} trendUp icon={TrendingUp} accent="blue" subtext={dateRangeLabel(dateRange)} />
      <MetricCard label="Expenses" value={expenses} trend={performanceData.length ? 'Live' : '—'} icon={TrendingDown} accent="red" subtext={dateRangeLabel(dateRange)} />
      <MetricCard label="Avg. daily profit" value={averageDailyProfit} trend={performanceData.length ? `${performanceData.length} days` : '—'} trendUp={averageDailyProfit >= 0} icon={BarChart3} accent="amber" subtext="based on activity" />
    </div>
    <div className="content-grid dashboard-content-grid">
      <motion.section variants={fadeUp} className="panel performance-panel"><div className="panel-head"><div><div className="panel-kicker">Performance</div><h2>Money in motion</h2><span className="panel-subtitle">Income, expenses and profit from your records</span></div><div className="segmented"><button className="selected">{dateRangeLabel(dateRange)}</button></div></div><div className="performance-legend"><span><i className="legend-dot legend-income" />Income</span><span><i className="legend-dot legend-expense" />Expenses</span><strong>{formatCurrency(profit)} <small>net</small></strong></div><div className="chart-wrap performance-chart">{performanceData.length ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={performanceData} margin={{ top: 16, right: 3, left: -18, bottom: 0 }}><defs><linearGradient id="profitFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#64d6b5" stopOpacity={0.32} /><stop offset="100%" stopColor="#64d6b5" stopOpacity={0} /></linearGradient><linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6da7ff" stopOpacity={0.18} /><stop offset="100%" stopColor="#6da7ff" stopOpacity={0} /></linearGradient></defs><CartesianGrid vertical={false} stroke="#27303b" strokeDasharray="3 5" /><XAxis dataKey="name" tick={{ fill: '#7f8a99', fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: '#7f8a99', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => v === 0 ? '0' : `${v / 1000}k`} /><Tooltip content={<ChartTooltip />} /><Area type="monotone" dataKey="income" name="Income" stroke="#6da7ff" strokeWidth={2} fill="url(#incomeFill)" animationDuration={1000} /><Area type="monotone" dataKey="profit" name="Profit" stroke="#64d6b5" strokeWidth={2.5} fill="url(#profitFill)" animationDuration={1200} /></AreaChart></ResponsiveContainer> : <ChartEmpty message="Add a transaction to see your performance chart." />}</div></motion.section>
      <motion.section variants={fadeUp} className="panel quick-panel"><div className="panel-head"><div><div className="panel-kicker">From your data</div><h2>Studio pulse</h2></div><Sparkles className="panel-sparkle" size={18} /></div><div className="pulse-list"><PulseItem label="Top product" value={topProduct?.name ?? 'No products yet'} detail={topProduct ? `${formatCurrency(topProduct.profit)} profit per item` : 'Create a product to see it here'} icon={ShoppingBag} tone="purple" /><PulseItem label="Largest income" value={largestIncome?.description ?? 'No income yet'} detail={largestIncome ? formatCurrency(largestIncome.amount) : 'Add income to see it here'} icon={ArrowDownLeft} tone="blue" /><PulseItem label="Largest expense" value={largestExpense?.category ?? 'No expenses yet'} detail={largestExpense ? formatCurrency(largestExpense.amount) : 'Add expenses to see it here'} icon={Boxes} tone="red" /></div><button className="text-button" onClick={() => goTo('Reports')}>View full breakdown <ArrowRight size={15} /></button></motion.section>
    </div>
    <div className="content-grid lower-dashboard-grid">
      <motion.section variants={fadeUp} className="panel activity-panel"><div className="panel-head"><div><div className="panel-kicker">Recent activity</div><h2>Latest movements</h2></div><button className="text-button" onClick={() => goTo('Transactions')}>View all <ArrowRight size={15} /></button></div><div className="activity-list">{scopedTransactions.slice(0, 5).map((transaction) => <ActivityRow key={transaction.id} transaction={transaction} />)}{!scopedTransactions.length && <ChartEmpty message="No transactions in this date range." />}</div></motion.section>
      <motion.section variants={fadeUp} className="panel pricing-prompt"><div className="pricing-prompt-glow" /><div className="panel-kicker">Price studio</div><h2>Turn a making moment into a confident price.</h2><p>Build your next product with materials, time and the margin you deserve.</p><Button variant="secondary" icon={SlidersHorizontal} onClick={() => goTo('Calculator')}>Open calculator</Button><div className="prompt-meta"><span><CheckCircle2 size={14} />Live calculations</span><span><CheckCircle2 size={14} />Smart rounding</span></div></motion.section>
    </div>
  </div>
}

function MetricCard({ label, value, trend, trendUp, icon: Icon, accent, subtext, large }: { label: string; value: number; trend: string; trendUp?: boolean; icon: LucideIcon; accent: string; subtext: string; large?: boolean }) {
  return <motion.div variants={fadeUp} whileHover={{ y: -3 }} className={`metric-card metric-${accent} ${large ? 'metric-large' : ''}`}><div className="metric-top"><span>{label}</span><div className="metric-icon"><Icon size={17} /></div></div><div className="metric-value">{formatCompactCurrency(value)}</div><div className="metric-bottom"><span className={`trend ${trendUp ? 'trend-up' : ''}`}><TrendingUp size={13} />{trend}</span><span>{subtext}</span></div></motion.div>
}

function PulseItem({ label, value, detail, icon: Icon, tone }: { label: string; value: string; detail: string; icon: LucideIcon; tone: string }) {
  return <div className="pulse-item"><div className={`pulse-icon pulse-${tone}`}><Icon size={16} /></div><div className="pulse-copy"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div><ChevronRight size={16} className="muted" /></div>
}

function ActivityRow({ transaction }: { transaction: Transaction }) {
  const isIncome = transaction.type === 'income'
  return <div className="activity-row"><div className={`activity-icon ${isIncome ? 'income-icon' : 'expense-icon'}`}>{isIncome ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}</div><div className="activity-copy"><strong>{transaction.description}</strong><span>{transaction.category} · {formatDate(transaction.date)}</span></div><span className={`activity-amount ${isIncome ? 'income-amount' : 'expense-amount'}`}>{isIncome ? '+' : '−'}{formatCurrency(transaction.amount)}</span></div>
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }) {
  if (!active || !payload?.length) return null
  return <div className="chart-tooltip"><span>{label}</span>{payload.map((entry) => <strong key={entry.name} style={{ color: entry.color }}>{entry.name} <b>{formatCurrency(entry.value)}</b></strong>)}</div>
}

function TransactionsPage({ type, transactions, setType, onDelete, onDuplicate }: { type: TransactionType; transactions: Transaction[]; setType: (type: TransactionType) => void; onDelete: (id: string) => void; onDuplicate: (item: Transaction) => void }) {
  const [query, setQuery] = useState('')
  const [range, setRange] = useState('All time')
  const selectedRange = presetDateRange(range)
  const visible = useMemo(() => filterTransactions(transactions, selectedRange).filter((item) => item.type === type && `${item.description} ${item.category} ${item.notes ?? ''}`.toLowerCase().includes(query.toLowerCase())), [query, selectedRange, transactions, type])
  const sparklineData = dailyPerformance(transactions, selectedRange).map((item) => ({ v: type === 'income' ? item.income : item.expense }))
  const total = visible.reduce((sum, item) => sum + item.amount, 0)
  const title = type === 'income' ? 'Income' : 'Expenses'
  return <div className="page"><PageHeader eyebrow="Your money, clearly" title={title} description={type === 'income' ? 'Every sale, order and good thing coming in.' : 'The cost of making your best work.'} action={<Button icon={Plus} onClick={() => setType(type)}>Add {type}</Button>} />
    <motion.div variants={fadeUp} className={`summary-strip ${type === 'income' ? 'summary-blue' : 'summary-red'}`}><div><span>{type === 'income' ? 'Total income' : 'Total expenses'} <span className="period-dot">·</span> {range}</span><strong>{formatCurrency(total)}</strong></div><div className="summary-stat"><span>{visible.length} entries</span><small>{type === 'income' ? 'up 12.8% this period' : 'down 4.6% this period'}</small></div><div className="summary-sparkline"><MiniSparkline data={sparklineData} tone={type} /></div></motion.div>
    <motion.div variants={fadeUp} className="table-toolbar"><div className="search-control"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${title.toLowerCase()}...`} /></div><div className="chip-row"><Filter size={15} className="muted" />{['This month', 'Last month', 'All time'].map((item) => <button key={item} onClick={() => setRange(item)} className={`filter-chip ${range === item ? 'selected' : ''}`}>{item}</button>)}<button className="filter-chip filter-button"><SlidersHorizontal size={14} /> Filters <span className="filter-count">2</span></button></div></motion.div>
    <motion.section variants={fadeUp} className="panel transactions-table-panel"><div className="table-header"><span>Description</span><span>Category</span><span>Date</span><span>Payment</span><span>Amount</span><span /></div>{visible.length === 0 ? <EmptyState label={`No ${title.toLowerCase()} found`} /> : visible.map((transaction) => <TransactionRow key={transaction.id} transaction={transaction} onDelete={onDelete} onDuplicate={onDuplicate} />)}</motion.section>
  </div>
}

function TransactionRow({ transaction, onDelete, onDuplicate }: { transaction: Transaction; onDelete: (id: string) => void; onDuplicate: (item: Transaction) => void }) {
  const [open, setOpen] = useState(false)
  const isIncome = transaction.type === 'income'
  const CategoryIcon = categoryIcons[transaction.category] || Tag
  return <motion.div layout className="table-row"><div className="table-description"><div className={`table-row-icon ${isIncome ? 'income-icon' : 'expense-icon'}`}><CategoryIcon size={15} /></div><div><strong>{transaction.description}</strong><small>{transaction.notes || (isIncome ? 'Income received' : 'Business expense')}</small></div></div><span className="category-cell"><span className="category-dot" />{transaction.category}</span><span className="date-cell">{formatDate(transaction.date)}</span><span className="method-cell">{transaction.method || '—'}</span><strong className={`amount-cell ${isIncome ? 'income-amount' : 'expense-amount'}`}>{isIncome ? '+' : '−'}{formatCurrency(transaction.amount)}</strong><div className="row-actions"><button className="icon-button small-icon" onClick={() => setOpen(!open)}><MoreHorizontal size={16} /></button>{open && <div className="row-menu"><button onClick={() => onDuplicate(transaction)}><Copy size={14} /> Duplicate</button><button onClick={() => onDelete(transaction.id)} className="danger-text"><Trash2 size={14} /> Delete</button></div>}</div></motion.div>
}

function MiniSparkline({ data, tone }: { data: Array<{ v: number }>; tone: TransactionType }) {
  if (!data.length) return <div className="mini-empty">No data</div>
  return <ResponsiveContainer width="100%" height="100%"><LineChart data={data}><Line type="monotone" dataKey="v" stroke={tone === 'income' ? '#71adff' : '#f17b8a'} strokeWidth={2.5} dot={false} /></LineChart></ResponsiveContainer>
}

function TransactionModal({ type, close, save }: { type: TransactionType; close: () => void; save: (transaction: Omit<Transaction, 'id'>) => void }) {
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState(type === 'income' ? 'Order' : 'Materials')
  const [method, setMethod] = useState<Transaction['method']>('eSewa')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [notes, setNotes] = useState('')
  const [receiptName, setReceiptName] = useState('')
  const categories = type === 'income' ? ['Order', 'Service', 'Refund', 'Other'] : ['Materials', 'Shipping', 'Fuel', 'Packaging', 'Advertising', 'Electricity', 'Internet', 'Equipment', 'Rent', 'Other']
  const submit = () => {
    if (!amount || !description) return
    save({ type, amount: Number(amount), description, category, method, date, notes })
  }
  return <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}><motion.div className="modal-card transaction-modal" initial={{ opacity: 0, y: 20, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 15 }} onClick={(e) => e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">Quick capture</span><h2>Add {type}</h2></div><button className="icon-button" onClick={close}><X size={18} /></button></div><div className="amount-input-wrap"><span>Rs.</span><input autoFocus inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="0" /><small>{type === 'income' ? 'received' : 'spent'}</small></div><div className="form-grid"><Field label="Description"><input className="field-input" value={description} onChange={(e) => setDescription(e.target.value)} placeholder={type === 'income' ? 'Who was this order for?' : 'What did you spend on?'} /></Field><Field label="Category"><select className="field-input" value={category} onChange={(e) => setCategory(e.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Date"><input className="field-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field><Field label="Payment method"><div className="method-options">{(['eSewa', 'Cash', 'Bank transfer', 'Card'] as const).map((item) => <button type="button" key={item} className={`method-option ${method === item ? 'selected' : ''}`} onClick={() => setMethod(item)}>{item}</button>)}</div></Field></div><Field label="Notes (optional)"><input className="field-input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add a little context..." /></Field>{type === 'expense' && <label className="receipt-drop"><input type="file" accept="image/*,.pdf" onChange={(e) => setReceiptName(e.target.files?.[0]?.name || '')} /><span className="receipt-drop-icon"><Paperclip size={15} /></span><span><strong>{receiptName || 'Attach a receipt'}</strong><small>{receiptName ? 'Ready to store securely' : 'Image or PDF · up to 10 MB'}</small></span><Upload size={15} className="receipt-upload-icon" /></label>}<div className="modal-actions"><Button variant="ghost" onClick={close}>Cancel</Button><Button onClick={submit} disabled={!amount || !description} icon={Check}>Save {type}</Button></div></motion.div></motion.div>
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="field"><span>{label}</span>{children}</label> }

function ProductsPage({ products, goTo, onDelete, onDuplicate }: { products: Product[]; goTo: (view: View) => void; onDelete: (id: string) => void; onDuplicate: (product: Product) => void }) {
  const [query, setQuery] = useState('')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const visible = products.filter((product) => `${product.name} ${product.category}`.toLowerCase().includes(query.toLowerCase()))
  const bestProduct = [...products].sort((a, b) => b.profit - a.profit)[0]
  return <div className="page"><PageHeader eyebrow="Your little catalogue" title="Product library" description="Your products, their story, and the numbers behind them." action={<Button icon={Plus} onClick={() => goTo('Calculator')}>Create product</Button>} /><motion.div variants={fadeUp} className="library-stat-row"><div><span>Active products</span><strong>{products.length}</strong></div><div><span>Avg. margin</span><strong>{products.length ? Math.round(products.reduce((sum, p) => sum + p.margin, 0) / products.length) : 0}%</strong></div><div><span>Best performer</span><strong>{bestProduct?.name ?? '—'}</strong></div><div className="library-search"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a product..." /></div><div className="view-toggle"><button className={view === 'grid' ? 'active' : ''} onClick={() => setView('grid')}><Grid2X2 size={16} /></button><button className={view === 'list' ? 'active' : ''} onClick={() => setView('list')}><List size={17} /></button></div></motion.div>{visible.length === 0 ? <EmptyState label="No products found" /> : <motion.div variants={fadeUp} className={`product-grid ${view === 'list' ? 'product-list-view' : ''}`}>{visible.map((product) => <ProductCard key={product.id} product={product} onDelete={onDelete} onDuplicate={onDuplicate} goTo={goTo} />)}</motion.div>}</div>
}

function ProductCard({ product, onDelete, onDuplicate, goTo }: { product: Product; onDelete: (id: string) => void; onDuplicate: (product: Product) => void; goTo: (view: View) => void }) {
  const [menuOpen, setMenuOpen] = useState(false)
  return <motion.article layout whileHover={{ y: -5 }} className="product-card"><div className="product-image-wrap"><img src={product.image} alt="" onError={(event) => { event.currentTarget.style.display = 'none' }} /><span className="product-category">{product.category}</span><button className="product-menu-button" onClick={(event) => { event.stopPropagation(); setMenuOpen(!menuOpen) }}><MoreHorizontal size={17} /></button>{menuOpen && <div className="row-menu product-menu" onClick={(event) => event.stopPropagation()}><button onClick={() => { setMenuOpen(false); goTo('Calculator') }}><Pencil size={14} /> Edit in studio</button><button onClick={() => { setMenuOpen(false); void onDuplicate(product) }}><Copy size={14} /> Duplicate</button><button onClick={() => { setMenuOpen(false); void onDelete(product.id) }} className="danger-text"><Trash2 size={14} /> Delete</button></div>}</div><div className="product-card-body"><div className="product-name-row"><h3>{product.name}</h3><span className="margin-pill">{product.margin}%</span></div><p>{product.description}</p><div className="product-numbers"><div><span>Price</span><strong>{formatCurrency(product.price)}</strong></div><div><span>Cost</span><strong>{formatCurrency(product.cost)}</strong></div><div><span>Profit</span><strong className="green-text">{formatCurrency(product.profit)}</strong></div></div><div className="product-card-footer"><span><Clock3 size={14} /> {Math.floor(product.minutes / 60)}h {product.minutes % 60}m</span><button className="text-button" onClick={() => goTo('Calculator')}>Open <ArrowRight size={14} /></button></div></div></motion.article>
}

function CalculatorPage({ calculator, updateCalculator, materialTotal, laborTotal, otherTotal, baseCost, calculatorTotals, addMaterial, removeMaterial, patchMaterial, addCost, removeCost, patchCost, saveCalculator, showSaved }: { calculator: CalculatorState; updateCalculator: (patch: Partial<CalculatorState>) => void; materialTotal: number; laborTotal: number; otherTotal: number; baseCost: number; calculatorTotals: { totalCost: number; minimumPrice: number; recommendedPrice: number; sellingPrice: number; profit: number; margin: number }; addMaterial: () => void; removeMaterial: (id: string) => void; patchMaterial: (id: string, patch: Partial<Material>) => void; addCost: () => void; removeCost: (id: string) => void; patchCost: (id: string, patch: Partial<OtherCost>) => void; saveCalculator: () => void; showSaved: (message: string) => void }) {
  const [simulatorUnits, setSimulatorUnits] = useState(calculator.units)
  const sliderGradient = `linear-gradient(90deg, #64d6b5 0%, #64d6b5 ${calculator.margin}%, #29333d ${calculator.margin}%, #29333d 100%)`
  const yearly = calculatorTotals.profit * simulatorUnits * 12
  return <div className="page calculator-page"><PageHeader eyebrow="The price studio" title="Price with confidence" description="Make the numbers feel as thoughtful as the product." action={<><Button variant="secondary" icon={Save} onClick={saveCalculator}>Save product</Button><Button icon={Plus} onClick={addMaterial}>Add material</Button></>} /><div className="calculator-layout"><div className="calculator-main"><motion.section variants={fadeUp} className="panel calculator-section product-basics"><div className="section-heading"><div className="section-number">01</div><div><h2>Start with the product</h2><p>Give this one a little shape.</p></div></div><div className="form-grid calculator-basics-grid"><Field label="Product name"><input className="field-input" value={calculator.name} onChange={(e) => updateCalculator({ name: e.target.value })} /></Field><Field label="Collection"><div className="select-wrap"><select className="field-input" value={calculator.category} onChange={(e) => updateCalculator({ category: e.target.value })}><option>Bouquets</option><option>Gift sets</option><option>Small gifts</option><option>Home decor</option></select><ChevronDown size={15} /></div></Field></div></motion.section>
    <motion.section variants={fadeUp} className="panel calculator-section"><div className="section-heading"><div className="section-number">02</div><div><h2>Materials</h2><p>Add everything that becomes part of the making.</p></div><div className="section-total"><span>Materials total</span><strong>{formatCurrency(materialTotal)}</strong></div></div><div className="materials-list">{calculator.materials.map((material, index) => <div className="material-row" key={material.id}><div className="material-index">{String(index + 1).padStart(2, '0')}</div><input className="inline-input material-name" value={material.name} onChange={(e) => patchMaterial(material.id, { name: e.target.value })} placeholder="Material name" /><input className="inline-input material-quantity" value={material.quantity} onChange={(e) => patchMaterial(material.id, { quantity: e.target.value })} placeholder="Quantity" /><div className="cost-input"><span>Rs.</span><input value={material.cost || ''} inputMode="decimal" onChange={(e) => patchMaterial(material.id, { cost: Number(e.target.value.replace(/[^0-9.]/g, '')) || 0 })} placeholder="0" /></div><button className="icon-button small-icon remove-button" onClick={() => removeMaterial(material.id)} aria-label="Remove material"><X size={14} /></button></div>)}</div><button className="add-line" onClick={addMaterial}><Plus size={15} /> Add another material</button></motion.section>
    <motion.section variants={fadeUp} className="panel calculator-section"><div className="section-heading"><div className="section-number">03</div><div><h2>Your time is a cost</h2><p>Set a rate that respects your craft.</p></div><div className="section-total"><span>Labor total</span><strong>{formatCurrency(laborTotal)}</strong></div></div><div className="labor-controls"><div className="time-control"><span>Hours</span><div className="stepper"><button onClick={() => updateCalculator({ laborHours: Math.max(0, calculator.laborHours - 1) })}>−</button><strong>{calculator.laborHours}</strong><button onClick={() => updateCalculator({ laborHours: calculator.laborHours + 1 })}>+</button></div></div><div className="time-control"><span>Minutes</span><div className="stepper"><button onClick={() => updateCalculator({ laborMinutes: Math.max(0, calculator.laborMinutes - 15) })}>−</button><strong>{calculator.laborMinutes}</strong><button onClick={() => updateCalculator({ laborMinutes: calculator.laborMinutes >= 45 ? 0 : calculator.laborMinutes + 15 })}>+</button></div></div><div className="rate-control"><span>Hourly rate</span><div className="cost-input rate-input"><span>Rs.</span><input value={calculator.hourlyRate} onChange={(e) => updateCalculator({ hourlyRate: Number(e.target.value.replace(/[^0-9]/g, '')) || 0 })} /><span className="rate-suffix">/ hr</span></div></div></div><div className="labor-insight"><Sparkles size={15} /><span>At {formatCurrency(calculator.hourlyRate)}/hour, this product values your making time at {formatCurrency(laborTotal)}.</span></div></motion.section>
    <motion.section variants={fadeUp} className="panel calculator-section"><div className="section-heading"><div className="section-number">04</div><div><h2>Other costs</h2><p>Leave room for the bits that are easy to forget.</p></div><div className="section-total"><span>Other total</span><strong>{formatCurrency(otherTotal)}</strong></div></div><div className="cost-list">{calculator.otherCosts.map((cost) => <div className="cost-row" key={cost.id}><input className="inline-input" value={cost.name} onChange={(e) => patchCost(cost.id, { name: e.target.value })} /><div className="cost-input"><span>Rs.</span><input value={cost.cost || ''} onChange={(e) => patchCost(cost.id, { cost: Number(e.target.value.replace(/[^0-9.]/g, '')) || 0 })} placeholder="0" /></div><button className="icon-button small-icon" onClick={() => removeCost(cost.id)}><X size={14} /></button></div>)}</div><button className="add-line" onClick={addCost}><Plus size={15} /> Add another cost</button></motion.section>
    <motion.section variants={fadeUp} className="panel calculator-section margin-section"><div className="section-heading"><div className="section-number">05</div><div><h2>Choose your margin</h2><p>Drag until the price feels right.</p></div><div className="margin-current"><strong>{calculator.margin}%</strong><span>profit margin</span></div></div><div className="premium-slider-wrap"><div className="slider-labels"><span>0%</span><span className="slider-hint"><MousePointer2 size={13} /> Drag to adjust</span><span>100%</span></div><input className="premium-slider" type="range" min="0" max="100" value={calculator.margin} style={{ background: sliderGradient }} onChange={(e) => updateCalculator({ margin: Number(e.target.value) })} /><div className="slider-marks"><span>Break even</span><span>Healthy</span><span>Premium</span></div></div><div className="margin-microcopy"><CheckCircle2 size={15} /> {calculator.margin >= 50 ? 'A healthy margin for handmade work.' : 'Consider a little more room for your time.'}</div></motion.section>
    </div><aside className="calculator-sidebar"><motion.div variants={fadeUp} className="panel price-summary"><div className="summary-top"><div><div className="panel-kicker">Suggested selling price</div><h2>{formatCurrency(calculatorTotals.sellingPrice)}</h2><span>for one {calculator.category.toLowerCase().replace(/s$/, '')}</span></div><div className="price-orbit"><div className="orbit-inner"><Percent size={18} /><strong>{Math.round(calculatorTotals.margin)}%</strong></div></div></div><div className="price-breakdown"><div><span>Total cost</span><strong>{formatCurrency(calculatorTotals.totalCost)}</strong></div><div><span>Profit per item</span><strong className="green-text">{formatCurrency(calculatorTotals.profit)}</strong></div><div><span>Price rounding</span><strong>{calculator.rounding === 'exact' ? 'Exact' : `Nearest Rs. ${calculator.rounding}`}</strong></div></div><Button className="full-button" onClick={saveCalculator} icon={Check}>Use this price</Button><div className="price-save-note"><CloudUpload size={14} /> Saved locally · Supabase ready</div></motion.div>
      <motion.div variants={fadeUp} className="panel price-ladder"><div className="panel-kicker">Price ladder</div><h3>Three ways to meet the market.</h3><PriceLadderRow label="Minimum" detail="Covers your cost + 10%" value={calculatorTotals.minimumPrice} tone="muted" /><PriceLadderRow label="Recommended" detail="Your chosen {calculator.margin}% margin" value={calculatorTotals.sellingPrice} tone="green" active /><PriceLadderRow label="Premium" detail="For rush or custom orders" value={calculatorTotals.sellingPrice * 1.2} tone="purple" /></motion.div>
      <motion.div variants={fadeUp} className="panel simulator-panel"><div className="panel-head"><div><div className="panel-kicker">Profit simulator</div><h3>What if you sell...</h3></div><RefreshCcw size={16} className="muted" /></div><div className="simulator-units"><strong>{simulatorUnits}</strong><span>units / month</span></div><input className="premium-slider units-slider" type="range" min="1" max="1000" step="1" value={simulatorUnits} onChange={(e) => setSimulatorUnits(Number(e.target.value))} style={{ background: `linear-gradient(90deg, #9b8afb ${(simulatorUnits / 1000) * 100}%, #29333d ${(simulatorUnits / 1000) * 100}%, #29333d 100%)` }} /><div className="simulator-presets">{[1, 5, 10, 25, 50, 100, 250, 500, 1000].map((units) => <button key={units} className={simulatorUnits === units ? 'selected' : ''} onClick={() => setSimulatorUnits(units)}>{units}</button>)}</div><div className="simulator-results"><div><span>Monthly profit</span><strong>{formatCompactCurrency(calculatorTotals.profit * simulatorUnits)}</strong></div><div><span>Yearly profit</span><strong>{formatCompactCurrency(yearly)}</strong></div></div></motion.div>
      <motion.div variants={fadeUp} className="panel rounding-panel"><div className="panel-kicker">Price rounding</div><div className="rounding-head"><h3>Make it easy to say yes.</h3><span><CircleHelp size={15} /></span></div><div className="rounding-options">{(['exact', '10', '50', '100', '500', '1000'] as const).map((option) => <button key={option} className={calculator.rounding === option ? 'selected' : ''} onClick={() => updateCalculator({ rounding: option })}>{option === 'exact' ? 'Exact' : `Rs. ${option}`}</button>)}</div></motion.div>
    </aside></div></div>
}

function PriceLadderRow({ label, detail, value, tone, active }: { label: string; detail: string; value: number; tone: string; active?: boolean }) { return <div className={`price-ladder-row ${active ? 'active' : ''}`}><div className={`ladder-dot ladder-${tone}`} /><div><strong>{label}</strong><span>{detail}</span></div><b>{formatCurrency(value)}</b></div> }

function ReportsPage({ transactions, products, dateRange, setDateRange }: { transactions: Transaction[]; products: Product[]; dateRange: DateRange; setDateRange: (range: DateRange) => void }) {
  const [period, setPeriod] = useState('All time')
  const scopedTransactions = filterTransactions(transactions, dateRange)
  const reportData = dailyPerformance(transactions, dateRange)
  const breakdown = expenseBreakdown(transactions, dateRange)
  const productData = productProfitData(products)
  const reportIncome = sumTransactions(scopedTransactions, 'income')
  const reportExpenses = sumTransactions(scopedTransactions, 'expense')
  const reportProfit = reportIncome - reportExpenses
  const margin = reportIncome ? Math.round((reportProfit / reportIncome) * 100) : 0
  const periodMap: Record<string, string> = { Daily: 'Today', Weekly: 'This week', Monthly: 'This month', Yearly: 'This year', 'All time': 'All time' }
  return <div className="page"><PageHeader eyebrow="Patterns, not paperwork" title="Reports" description="See what is working, and where to make your next move." action={<Button variant="secondary" icon={Download}>Export report</Button>} /><motion.div variants={fadeUp} className="report-controls"><div className="segmented report-periods">{['Daily', 'Weekly', 'Monthly', 'Yearly', 'All time'].map((item) => <button key={item} className={period === item ? 'selected' : ''} onClick={() => { setPeriod(item); setDateRange(presetDateRange(periodMap[item])) }}>{item}</button>)}</div><DateRangePicker value={dateRange} onChange={(range) => { setDateRange(range); setPeriod('Custom') }} /></motion.div><div className="report-metric-grid"><ReportMetric label="Revenue" value={reportIncome} trend={dateRangeLabel(dateRange)} tone="blue" /><ReportMetric label="Expenses" value={reportExpenses} trend={dateRangeLabel(dateRange)} tone="red" /><ReportMetric label="Net profit" value={reportProfit} trend={dateRangeLabel(dateRange)} tone="green" /><ReportMetric label="Profit margin" value={margin} trend={reportIncome ? 'Based on revenue' : 'No revenue yet'} tone="purple" suffix="%" /></div><div className="content-grid reports-grid"><motion.section variants={fadeUp} className="panel report-chart-panel"><div className="panel-head"><div><div className="panel-kicker">Revenue & expense</div><h2>Healthy separation</h2><span className="panel-subtitle">{period} · {dateRangeLabel(dateRange)}</span></div><div className="performance-legend"><span><i className="legend-dot legend-income" />Revenue</span><span><i className="legend-dot legend-expense" />Expenses</span></div></div><div className="chart-wrap report-chart">{reportData.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={reportData} barGap={6} margin={{ top: 10, right: 5, left: -14, bottom: 0 }}><CartesianGrid vertical={false} stroke="#27303b" strokeDasharray="3 5" /><XAxis dataKey="name" tick={{ fill: '#7f8a99', fontSize: 11 }} axisLine={false} tickLine={false} /><YAxis tick={{ fill: '#7f8a99', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v / 1000}k`} /><Tooltip content={<ChartTooltip />} /><Bar dataKey="income" name="Revenue" fill="#6da7ff" radius={[5, 5, 0, 0]} animationDuration={900} /><Bar dataKey="expense" name="Expenses" fill="#ee6b7a" radius={[5, 5, 0, 0]} animationDuration={1000} /></BarChart></ResponsiveContainer> : <ChartEmpty message="Add income or expenses to see your report." />}</div></motion.section><motion.section variants={fadeUp} className="panel breakdown-panel"><div className="panel-kicker">Where it goes</div><h2>Expense mix</h2>{breakdown.length ? <><div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={breakdown} dataKey="value" nameKey="name" innerRadius={62} outerRadius={86} paddingAngle={3} stroke="none" animationDuration={900}>{breakdown.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Pie></PieChart></ResponsiveContainer><div className="donut-center"><strong>{formatCurrency(reportExpenses)}</strong><span>{dateRangeLabel(dateRange)}</span></div></div><div className="breakdown-list">{breakdown.map((item) => <div key={item.name}><span><i style={{ background: item.color }} />{item.name}</span><strong>{item.value}%</strong></div>)}</div></> : <ChartEmpty message="No expenses in this date range." />}</motion.section><motion.section variants={fadeUp} className="panel product-profit-panel"><div className="panel-kicker">Product performance</div><h2>Profit by product</h2>{productData.length ? <div className="chart-wrap product-profit-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={productData} layout="vertical" margin={{ top: 5, right: 18, left: 8, bottom: 5 }}><CartesianGrid horizontal={false} stroke="#27303b" strokeDasharray="3 5" /><XAxis type="number" tick={{ fill: '#7f8a99', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v / 1000}k`} /><YAxis type="category" dataKey="name" width={105} tick={{ fill: '#8b97a1', fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip content={<ChartTooltip />} /><Bar dataKey="profit" name="Profit" fill="#64d6b5" radius={[0, 5, 5, 0]} animationDuration={900} /></BarChart></ResponsiveContainer></div> : <ChartEmpty message="Create a product to see profit by product." />}</motion.section></div><motion.section variants={fadeUp} className="panel report-insight"><div className="insight-icon"><Sparkles size={18} /></div><div><div className="panel-kicker">A small observation</div><h2>{breakdown[0] ? `${breakdown[0].name} is your biggest expense.` : 'Your next insight will appear here.'}</h2><p>{breakdown[0] ? `${breakdown[0].name} accounts for ${breakdown[0].value}% of expenses in ${dateRangeLabel(dateRange)}. ${productData[0] ? `${productData[0].name} currently leads product profit at ${formatCurrency(productData[0].profit)} per item.` : 'Add products to compare their profitability.'}` : 'Add transactions and products to turn this space into a useful business note.'}</p></div><button className="text-button">Explore products <ArrowRight size={15} /></button></motion.section></div>
}

function ReportMetric({ label, value, trend, tone, suffix = '' }: { label: string; value: number; trend: string; tone: string; suffix?: string }) { return <motion.div variants={fadeUp} className={`report-metric report-${tone}`}><span>{label}</span><strong>{suffix === '%' ? `${value}%` : formatCompactCurrency(value)}</strong><small><TrendingUp size={13} /> {trend} <em>vs last period</em></small></motion.div> }

function TimelinePage({ transactions, onDelete }: { transactions: Transaction[]; onDelete: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const visible = transactions.filter((item) => `${item.description} ${item.category}`.toLowerCase().includes(query.toLowerCase()))
  const today = new Date().toISOString().slice(0, 10)
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
  const grouped = visible.reduce<Record<string, Transaction[]>>((groups, item) => { const date = item.date === today ? 'Today' : item.date === yesterday ? 'Yesterday' : formatDate(item.date); (groups[date] ||= []).push(item); return groups }, {})
  return <div className="page"><PageHeader eyebrow="The full picture" title="Transactions" description="A living timeline of everything moving through your studio." action={<Button variant="secondary" icon={Download}>Export CSV</Button>} /><motion.div variants={fadeUp} className="timeline-toolbar"><div className="search-control"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your timeline..." /></div><div className="chip-row"><button className="filter-chip selected">All</button><button className="filter-chip"><ArrowDownLeft size={13} /> Income</button><button className="filter-chip"><ArrowUpRight size={13} /> Expenses</button></div></motion.div><motion.div variants={fadeUp} className="timeline">{Object.entries(grouped).map(([group, items]) => <div className="timeline-group" key={group}><div className="timeline-date"><span>{group}</span><i /></div>{items.map((item) => <div className="timeline-item" key={item.id}><div className={`timeline-icon ${item.type === 'income' ? 'income-icon' : 'expense-icon'}`}>{item.type === 'income' ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}</div><div className="timeline-card"><div><strong>{item.description}</strong><span>{item.category} · {item.method || 'No method'} · {formatTime(`${item.date}T10:30:00`)}</span></div><strong className={item.type === 'income' ? 'income-amount' : 'expense-amount'}>{item.type === 'income' ? '+' : '−'}{formatCurrency(item.amount)}</strong><button className="icon-button small-icon" onClick={() => onDelete(item.id)}><Trash2 size={14} /></button></div></div>)}</div>)}<div className="timeline-end"><CheckCircle2 size={16} /> You’re all caught up</div></motion.div></div>
}

function SettingsPage({ settings, updateSettings, saveSettings, showSaved }: { settings: WorkspaceSettings; updateSettings: (patch: Partial<WorkspaceSettings>) => void; saveSettings: () => Promise<void>; showSaved: (message: string) => void }) {
  return <div className="page settings-page"><PageHeader eyebrow="Your workspace" title="Settings" description="Make loom fit the way you work." action={<Button icon={Save} onClick={() => { void saveSettings() }}>Save changes</Button>} /><div className="settings-layout"><aside className="settings-nav"><button className="active"><Settings2 size={16} /> General</button><button><UserRound size={16} /> Profile</button><button><ShieldCheck size={16} /> Security</button><button><CloudUpload size={16} /> Data & exports</button></aside><div className="settings-content"><SettingSection icon={SlidersHorizontal} title="Pricing defaults" description="These are used whenever you start a new product."><SettingRow label="Hourly rate" description="The value of one hour of your craft"><div className="setting-input"><span>Rs.</span><input value={settings.hourlyRate} onChange={(e) => updateSettings({ hourlyRate: Number(e.target.value.replace(/\D/g, '')) || 0 })} /><span>/ hour</span></div></SettingRow><SettingRow label="Default profit margin" description="You can always change this per product"><div className="setting-range"><strong>{settings.defaultMargin}%</strong><input type="range" min="0" max="100" value={settings.defaultMargin} onChange={(e) => updateSettings({ defaultMargin: Number(e.target.value) })} /></div></SettingRow><SettingRow label="Currency" description="More currencies coming soon"><div className="setting-select">Nepalese Rupee <ChevronDown size={15} /></div></SettingRow><SettingRow label="Price rounding" description="Keep your prices easy to remember"><select className="setting-select setting-select-native" value={settings.rounding} onChange={(e) => updateSettings({ rounding: e.target.value as CalculatorState['rounding'] })}><option value="exact">Exact</option><option value="10">Nearest Rs. 10</option><option value="50">Nearest Rs. 50</option><option value="100">Nearest Rs. 100</option><option value="500">Nearest Rs. 500</option><option value="1000">Nearest Rs. 1000</option></select></SettingRow></SettingSection><SettingSection icon={Bell} title="Notifications" description="A little signal, never noise."><SettingRow label="Weekly studio note" description="A gentle summary every Monday"><Toggle checked={settings.notifications} onChange={(checked) => updateSettings({ notifications: checked })} /></SettingRow><SettingRow label="Product milestones" description="Celebrate when a product reaches its goal"><Toggle checked={true} onChange={() => undefined} /></SettingRow></SettingSection><SettingSection icon={Download} title="Your data" description="It belongs to you, always."><SettingRow label="Backup your workspace" description="Download a copy of all your data"><Button variant="secondary" icon={Download} onClick={() => showSaved('Backup prepared')}>Backup data</Button></SettingRow><SettingRow label="Export reports" description="CSV, Excel and PDF exports"><Button variant="secondary" icon={FileText} onClick={() => showSaved('Export prepared')}>View exports</Button></SettingRow></SettingSection><SettingSection icon={LogOut} title="Session" description="Keep your workspace secure."><SettingRow label="Sign out" description="End your current session on this device"><Button variant="secondary" icon={LogOut} onClick={() => { void supabase?.auth.signOut(); showSaved('Signed out securely') }}>Sign out</Button></SettingRow></SettingSection><div className="danger-zone"><div><h3>Delete workspace</h3><p>Permanently remove all studio data. This cannot be undone.</p></div><Button variant="danger" onClick={() => showSaved('For safety, deletion requires confirmation')}>Delete workspace</Button></div></div></div></div>
}

function SettingSection({ icon: Icon, title, description, children }: { icon: LucideIcon; title: string; description: string; children: React.ReactNode }) { return <motion.section variants={fadeUp} className="panel setting-section"><div className="setting-section-head"><div className="setting-icon"><Icon size={17} /></div><div><h2>{title}</h2><p>{description}</p></div></div><div className="setting-rows">{children}</div></motion.section> }
function SettingRow({ label, description, children }: { label: string; description: string; children: React.ReactNode }) { return <div className="setting-row"><div><strong>{label}</strong><span>{description}</span></div>{children}</div> }
function Toggle({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) { return <button className={`toggle ${checked ? 'checked' : ''}`} onClick={() => onChange(!checked)} aria-label="Toggle setting"><span /></button> }

function EmptyState({ label }: { label: string }) { return <div className="empty-state"><div className="empty-icon"><Search size={20} /></div><h3>{label}</h3><p>Try another search or add something new.</p></div> }
function DataLoading() { return <motion.div className="data-loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><div className="loading-orbit" /><span>Loading your workspace...</span></motion.div> }
function Toast({ message }: { message: string }) { return <motion.div className="toast" initial={{ opacity: 0, y: 14, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10 }}><div className="toast-icon"><Check size={15} /></div>{message}</motion.div> }

export default App
