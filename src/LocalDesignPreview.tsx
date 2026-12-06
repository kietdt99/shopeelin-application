import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react'
import {
  BarChart3, Check, ChevronRight, CreditCard, House, LogOut, Menu, Package,
  QrCode, ReceiptText, Users, Wallet, X,
} from 'lucide-react'
import { BrandLogo } from './components/BrandLogo'
import './local-design-preview.css'

type PreviewRole = 'admin' | 'viewer'
type PreviewPage = 'overview' | 'orders' | 'installments' | 'reports' | 'accounts' | 'payments'

const people = {
  admin: { name: 'Bé Kịt Thần Kỳ', role: 'Admin', face: 'male' },
  tester: { name: 'Tester Quèn', role: 'Viewer', face: 'male' },
  viewer: { name: 'Bé Lin', role: 'Viewer', face: 'female' },
}

const navItems: Array<{ page: PreviewPage; label: string; viewerLabel?: string; icon: typeof House; adminOnly?: boolean }> = [
  { page: 'overview', label: 'Tổng Quan', icon: House },
  { page: 'orders', label: 'Quản Lý Đơn Hàng', viewerLabel: 'Đơn Hàng', icon: Package },
  { page: 'installments', label: 'Quản Lý Trả Góp', viewerLabel: 'Trả Góp', icon: CreditCard },
  { page: 'reports', label: 'Quản Lý Báo Cáo', icon: BarChart3, adminOnly: true },
  { page: 'accounts', label: 'Quản Lý Tài Khoản', icon: Users, adminOnly: true },
  { page: 'payments', label: 'Quản Lý Thanh Toán', icon: Wallet, adminOnly: true },
]

const plans = [
  { name: 'Tai nghe Bluetooth', kind: 'headphones', total: 3000000, paid: 2000000, months: 'Trả góp 3 tháng', count: '2/3' },
  { name: 'Đồng hồ thông minh', kind: 'watch', total: 4800000, paid: 4000000, months: 'Trả góp 6 tháng', count: '5/6' },
  { name: 'Máy tính bảng', kind: 'tablet', total: 6000000, paid: 1500000, months: 'Trả góp 8 tháng', count: '2/8' },
]

const unpaidOrders = [
  { date: '04/12/2026', cycle: '12.2026', description: 'Nước khoáng đóng chai · 24 chai', amount: 189000 },
  { date: '29/11/2026', cycle: '12.2026', description: 'Đồ dùng gia đình · bộ 3 món', amount: 421769 },
  { date: '21/11/2026', cycle: '12.2026', description: 'Máy xay sinh tố · màu trắng', amount: 1500000 },
  { date: '20/11/2026', cycle: '11.2026', description: 'Nồi chiên không dầu · 5L', amount: 810000 },
]
const settledOrders = [
  { date: '18/11/2026', cycle: '11.2026', description: 'Thực phẩm và đồ dùng gia đình', amount: 1248000 },
]
const shopeeDebt = unpaidOrders.reduce((sum, order) => sum + order.amount, 0)
const installmentTotals = plans.reduce((totals, plan) => ({
  total: totals.total + plan.total,
  paid: totals.paid + plan.paid,
  remaining: totals.remaining + plan.total - plan.paid,
}), { total: 0, paid: 0, remaining: 0 })
const unpaidCycles = [
  { cycle: '12.2026', dates: '21/11/2026 – 20/12/2026', amount: unpaidOrders.filter(order => order.cycle === '12.2026').reduce((sum, order) => sum + order.amount, 0) },
  { cycle: '11.2026', dates: '21/10/2026 – 20/11/2026', amount: unpaidOrders.filter(order => order.cycle === '11.2026').reduce((sum, order) => sum + order.amount, 0) },
]
const snapshotTime = '06/12/2026 · 18:15 (dữ liệu minh họa)'
const money = (value: number) => `${new Intl.NumberFormat('vi-VN').format(value)} ₫`

/** Isolated local-only preview of the approved Sen Vườn redesign. It has no data client or backend dependency. */
export function LocalDesignPreview() {
  const [role, setRole] = useState<PreviewRole>('admin')
  const [viewerPerson, setViewerPerson] = useState<'viewer' | 'tester'>('viewer')
  const [page, setPage] = useState<PreviewPage>('overview')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [demoNotice, setDemoNotice] = useState(true)
  const [emailModalOpen, setEmailModalOpen] = useState(false)
  const [emailPreviewMessage, setEmailPreviewMessage] = useState('')
  const toolbarRef = useRef<HTMLDivElement>(null)
  const appShellRef = useRef<HTMLDivElement>(null)
  const drawerRef = useRef<HTMLElement>(null)
  const drawerCloseRef = useRef<HTMLButtonElement>(null)
  const emailCloseRef = useRef<HTMLButtonElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const emailTriggerRef = useRef<HTMLButtonElement>(null)
  const currentPerson = role === 'admin' ? people.admin : people[viewerPerson]
  const visibleNav = navItems.filter(item => !item.adminOnly || role === 'admin')

  useLayoutEffect(() => {
    const shouldInert = drawerOpen || emailModalOpen
    for (const element of [toolbarRef.current, appShellRef.current]) {
      if (!element) continue
      if (shouldInert) element.setAttribute('inert', '')
      else element.removeAttribute('inert')
    }
  }, [drawerOpen, emailModalOpen])

  useEffect(() => {
    if (!drawerOpen) return
    drawerCloseRef.current?.focus()
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false)
        window.requestAnimationFrame(() => triggerRef.current?.focus())
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [drawerOpen])

  useEffect(() => {
    if (!emailModalOpen) return
    window.requestAnimationFrame(() => emailCloseRef.current?.focus())
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setEmailModalOpen(false)
      window.requestAnimationFrame(() => emailTriggerRef.current?.focus())
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [emailModalOpen])

  const trapDialogFocus = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Tab' || !event.currentTarget) return
    const focusable = event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')
    if (!focusable.length) { event.preventDefault(); event.currentTarget.focus(); return }
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    const active = document.activeElement
    if (active === event.currentTarget || !event.currentTarget.contains(active)) {
      event.preventDefault()
      ;(event.shiftKey ? last : first).focus()
    } else if (event.shiftKey && active === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && active === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const closeDrawer = () => {
    setDrawerOpen(false)
    window.requestAnimationFrame(() => triggerRef.current?.focus())
  }
  const navigate = (next: PreviewPage) => {
    setPage(next)
    setDrawerOpen(false)
    window.requestAnimationFrame(() => triggerRef.current?.focus())
  }

  return <div className="local-preview" data-preview-role={role}>
    <div ref={toolbarRef} className="local-preview__toolbar">
      <span className="local-preview__badge"><span /> LOCAL DESIGN PREVIEW · DỮ LIỆU MINH HỌA</span>
      <div className="local-preview__switch" role="group" aria-label="Xem giao diện theo vai trò">
        <button type="button" className={role === 'admin' ? 'is-active' : ''} onClick={() => { setRole('admin'); setPage('overview'); setDrawerOpen(false) }}>Admin</button>
        <button type="button" className={role === 'viewer' ? 'is-active' : ''} onClick={() => { setRole('viewer'); setPage('overview'); setDrawerOpen(false) }}>Viewer</button>
      </div>
      {role === 'viewer' && <label className="local-preview__test-viewer">Profile <select value={viewerPerson} onChange={event => setViewerPerson(event.target.value as 'viewer' | 'tester')}><option value="viewer">Bé Lin · nữ</option><option value="tester">Tester Quèn · nam</option></select></label>}
    </div>

    <div ref={appShellRef} className="preview-app-shell">
      <aside className="preview-sidebar" aria-label="Điều hướng ShopeeLin">
        <button type="button" className="preview-brand" aria-label="ShopeeLin - Tổng Quan" onClick={() => navigate('overview')}><BrandLogo size="regular" /></button>
        <PreviewNav items={visibleNav} page={page} onNavigate={navigate} role={role} />
        <ProfilePanel person={currentPerson} />
        <span className="preview-version">v0.2.1</span>
      </aside>

      <header className="preview-mobile-header">
        <button type="button" className="preview-brand" aria-label="ShopeeLin - Tổng Quan" onClick={() => navigate('overview')}><BrandLogo size="compact" /></button>
        <div className="preview-mobile-identity"><Avatar face={currentPerson.face} name={currentPerson.name} /><span><strong>{currentPerson.name}</strong><small>{currentPerson.role}</small></span></div>
        <button ref={triggerRef} type="button" className="preview-menu-trigger" aria-label="Mở menu điều hướng" aria-haspopup="dialog" aria-expanded={drawerOpen} onClick={() => setDrawerOpen(true)}><Menu size={24} /></button>
      </header>

      <main className="preview-content">
        {demoNotice && <div className="preview-safety-note" role="status"><span>Dữ liệu xem trước — không kết nối hoặc thay đổi cơ sở dữ liệu.</span><button type="button" aria-label="Đóng ghi chú" onClick={() => setDemoNotice(false)}><X size={16} /></button></div>}
        {page === 'overview' && <OverviewPage role={role} onNavigate={navigate} />}
        {page === 'orders' && <OrdersPage role={role} />}
        {page === 'installments' && <InstallmentsPage />}
        {page === 'reports' && <ReportsPage triggerRef={emailTriggerRef} onOpen={() => { setEmailPreviewMessage(''); setEmailModalOpen(true) }} />}
        {page === 'accounts' && <SimplePage title="Quản Lý Tài Khoản" subtitle="Tài khoản có quyền truy cập ShopeeLin." icon={<Users />} rows={['Bé Lin · Viewer', 'Tester Quèn · Viewer']} />}
        {page === 'payments' && <SimplePage title="Quản Lý Thanh Toán" subtitle="Thiết lập phương thức nhận thanh toán." icon={<QrCode />} rows={['QR thanh toán dư nợ Shopee', 'QR trả góp · S25 Ultra']} />}
        <footer className="preview-footer">ShopeeLin · Bản xem trước giao diện · Dữ liệu minh họa</footer>
      </main>
    </div>

    {drawerOpen && <div className="preview-drawer-layer">
      <div className="preview-drawer-backdrop" aria-hidden="true" onMouseDown={closeDrawer} />
      <aside ref={drawerRef} className="preview-drawer" role="dialog" aria-modal="true" aria-label="Menu ShopeeLin" tabIndex={-1} onKeyDown={trapDialogFocus}>
        <header><button type="button" className="preview-brand" onClick={() => navigate('overview')}><BrandLogo size="compact" /></button><button ref={drawerCloseRef} type="button" className="preview-drawer-close" aria-label="Đóng menu" onClick={closeDrawer}><X size={22} /></button></header>
        <PreviewNav items={visibleNav} page={page} onNavigate={navigate} role={role} />
        <div className="preview-drawer-bottom"><ProfilePanel person={currentPerson} compact /><button type="button" className="preview-logout" disabled><LogOut size={19} />Đăng Xuất <small>Chỉ minh họa</small></button><span className="preview-version">v0.2.1</span></div>
      </aside>
    </div>}
    {emailModalOpen && <IllustrativeEmailDialog closeRef={emailCloseRef} onClose={() => { setEmailModalOpen(false); window.requestAnimationFrame(() => emailTriggerRef.current?.focus()) }} onKeyDown={trapDialogFocus} onConfirm={() => { setEmailModalOpen(false); setEmailPreviewMessage('Đã xem mẫu xác nhận. Không có email nào được gửi.'); window.requestAnimationFrame(() => emailTriggerRef.current?.focus()) }} />}
    {emailPreviewMessage && <div className="preview-toast" role="status">{emailPreviewMessage}</div>}
  </div>
}

function PreviewNav({ items, page, onNavigate, role }: { items: typeof navItems; page: PreviewPage; onNavigate: (page: PreviewPage) => void; role: PreviewRole }) {
  return <nav className="preview-nav" aria-label="Điều hướng chính">{items.map(({ page: itemPage, label, viewerLabel, icon: Icon }) => <button type="button" key={itemPage} className={page === itemPage ? 'is-active' : ''} aria-current={page === itemPage ? 'page' : undefined} onClick={() => onNavigate(itemPage)}><Icon size={20} /><span>{role === 'viewer' && viewerLabel ? viewerLabel : label}</span>{itemPage !== 'overview' && <ChevronRight className="preview-nav-chevron" size={17} />}</button>)}</nav>
}

function ProfilePanel({ person, compact = false }: { person: typeof people.admin; compact?: boolean }) {
  return <div className={`preview-profile${compact ? ' preview-profile--compact' : ''}`}><Avatar face={person.face} name={person.name} /><span><strong>{person.name}</strong><small>{person.role}</small></span></div>
}

function Avatar({ face, name }: { face: string; name: string }) {
  return <span className={`preview-avatar preview-avatar--${face}`} role="img" aria-label={`Avatar ${name}`}>
    {face === 'female' ? <svg viewBox="0 0 64 64" aria-hidden="true">
      <defs><linearGradient id="lin-bg" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#fff5f8"/><stop offset="1" stopColor="#f6c8d8"/></linearGradient><linearGradient id="lin-hair" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#684a43"/><stop offset="1" stopColor="#352c2d"/></linearGradient><linearGradient id="lin-shirt" x1="0" x2="1"><stop stopColor="#f6b6cc"/><stop offset="1" stopColor="#df7e9f"/></linearGradient></defs>
      <circle cx="32" cy="32" r="31" fill="url(#lin-bg)"/><circle cx="32" cy="32" r="27" fill="#ffe8f0"/>
      <path d="M8 63c1-12 7-19 17-22h14c10 3 16 10 17 22" fill="url(#lin-shirt)"/><path d="m23 41 9 9 9-9 4 4-6 18H25l-6-18Z" fill="#fff2f6"/><path d="M14 31C9 10 20 4 32 5c15 1 23 13 17 31l-3 13H18Z" fill="url(#lin-hair)"/>
      <path d="M19 27c0-10 5-17 13-17s14 7 14 17v8c0 11-7 17-14 17s-13-6-13-17Z" fill="#f6c9ac"/><path d="M18 28c0-15 8-21 17-19 8 1 12 7 12 17-6-1-12-6-15-12-3 7-8 11-14 14Z" fill="url(#lin-hair)"/><path d="M18 28c-3 8-2 17 2 23l4-11-1-13Zm28 0c3 8 2 17-2 23l-4-11 1-13Z" fill="#4a3532"/>
      <path d="M24 33q2-2 4 0m8 0q2-2 4 0" fill="none" stroke="#543833" strokeWidth="1.6" strokeLinecap="round"/><path d="M27 40q5 5 10 0" fill="none" stroke="#b95d69" strokeWidth="1.6" strokeLinecap="round"/><ellipse cx="22" cy="38" rx="3" ry="2" fill="#ef8da8" opacity=".65"/><ellipse cx="42" cy="38" rx="3" ry="2" fill="#ef8da8" opacity=".65"/><path d="m46 17 2-4 2 4 4 2-4 2-2 4-2-4-4-2Z" fill="#fff" opacity=".9"/><circle cx="18" cy="18" r="1.5" fill="#fff"/>
    </svg> : <svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="male-bg" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#e8f7f4"/><stop offset="1" stopColor="#b8d9d5"/></linearGradient></defs><circle cx="32" cy="32" r="31" fill="url(#male-bg)"/><path d="M8 63c1-13 8-20 18-22h12c10 2 17 9 18 22" fill="#4c9878"/><path d="m23 41 9 8 9-8 4 5-6 17H25l-6-17Z" fill="#e6f3ee"/><ellipse cx="32" cy="29" rx="15" ry="18" fill="#f2c5a7"/><path d="M17 26C15 12 23 7 33 7c11 0 17 7 15 19-6-3-10-8-12-13-5 7-11 10-19 13Z" fill="#354b45"/><path d="m18 27-2 10 5-3m25-7 2 10-5-3" fill="#354b45"/><path d="M25 30h1m12 0h1" stroke="#493832" strokeWidth="2" strokeLinecap="round"/><path d="M28 38q4 3 8 0" fill="none" stroke="#a9585d" strokeWidth="1.6" strokeLinecap="round"/></svg>}
  </span>
}

function OverviewPage({ role, onNavigate }: { role: PreviewRole; onNavigate: (page: PreviewPage) => void }) {
  return <>
    <section className="preview-welcome"><div><span className="preview-eyebrow">THEO DÕI TÀI CHÍNH CỦA GIA ĐÌNH</span><h1>Tổng quan tài chính</h1><p>Theo dõi công nợ Shopee và các khoản trả góp của bạn.</p></div><LotusArt /></section>
    <section className="preview-debt-card" aria-labelledby="preview-debt-title"><div className="preview-debt-copy"><div className="preview-debt-title"><span className="preview-shopee-bag">S</span><span><h2 id="preview-debt-title">Công nợ Shopee</h2><p>Số tiền còn phải thanh toán</p></span></div><strong className="preview-debt-amount">{money(shopeeDebt)}</strong><span className="preview-due"><ReceiptText size={17} /> Đến hạn gần nhất: <b>25/01/2027</b></span></div><BagArt /></section>
    <section className="preview-section"><header className="preview-section-heading"><div><span className="preview-eyebrow">KẾ HOẠCH THANH TOÁN</span><h2>Tiến độ trả góp</h2></div><button type="button" className="preview-see-all" onClick={() => onNavigate('installments')}>Xem tất cả <ChevronRight size={18} /></button></header><div className="preview-plan-grid">{plans.filter(plan => plan.total > plan.paid).map(plan => <PlanCard key={plan.name} plan={plan} />)}</div></section>
    <section className="preview-cycle"><span className="preview-cycle-icon"><ReceiptText size={23} /></span><span><small>Kỳ hiện tại</small><strong>12.2026 (21/11/2026 – 20/12/2026)</strong><span>Giao dịch và lịch sử được tổng hợp theo kỳ.</span></span></section>
    {role === 'admin' && <div className="preview-overview-actions"><button type="button" onClick={() => onNavigate('orders')}><Package size={18} /> Quản Lý Đơn Hàng</button><button type="button" onClick={() => onNavigate('reports')}><BarChart3 size={18} /> Quản Lý Báo Cáo</button></div>}
  </>
}

function PlanCard({ plan }: { plan: typeof plans[number] }) {
  const percent = Math.round((plan.paid / plan.total) * 100)
  return <article className="preview-plan-card"><div className="preview-product-art"><ProductArt kind={plan.kind} /></div><div className="preview-plan-info"><span className="preview-plan-status">Đang trả góp</span><h3>{plan.name}</h3><p>{money(plan.total)} <span>·</span> {plan.months}</p><div className="preview-progress-line"><span role="progressbar" aria-label={`Tiến độ trả góp ${plan.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-valuetext={`Đã trả ${percent} phần trăm`}><i style={{ width: `${percent}%` }} /></span><b>{plan.count}</b></div><div className="preview-plan-totals"><span>Đã trả: {money(plan.paid)}</span><span>Còn lại: {money(plan.total - plan.paid)}</span></div></div></article>
}

function OrdersPage({ role }: { role: PreviewRole }) {
  return <PageScaffold title={role === 'admin' ? 'Quản Lý Đơn Hàng' : 'Đơn Hàng'} subtitle="Theo dõi các đơn hàng và khoản thanh toán Shopee." icon={<Package />}>
    <div className="preview-inert-note">Các bộ lọc và thao tác được làm mờ để thể hiện đây là bản minh họa.</div>
    <div className="preview-filter-row"><input aria-label="Tìm kiếm đơn hàng (minh họa)" placeholder="Tìm kiếm đơn hàng" disabled /><button type="button" disabled>Kỳ · 12.2026</button><button type="button" disabled>Trạng thái · Tất cả</button>{role === 'admin' && <button type="button" className="preview-primary" disabled>＋ Thêm Đơn Hàng <small>Minh họa</small></button>}</div>
    <div className="preview-stat-row"><Metric label="Đã Thanh Toán" value={money(settledOrders.reduce((sum, order) => sum + order.amount, 0))} /><Metric label="Chưa Thanh Toán" value={money(shopeeDebt)} /></div>
    <div className="preview-table"><div className="preview-table-head"><span>Ngày Giao</span><span>Mô Tả Đơn Hàng</span><span>Số Tiền</span><span>Trạng Thái</span></div>{[...unpaidOrders.map(order => ({ ...order, status: 'Chưa Thanh Toán' })), ...settledOrders.map(order => ({ ...order, status: 'Đã Thanh Toán' }))].map(order => <div className="preview-table-row" key={order.description}><span data-label="Ngày Giao">{order.date}</span><span data-label="Mô Tả Đơn Hàng">{order.description}</span><span data-label="Số Tiền">{money(order.amount)}</span><span className={order.status === 'Đã Thanh Toán' ? 'is-paid' : 'is-unpaid'} data-label="Trạng Thái">{order.status}</span></div>)}</div>
  </PageScaffold>
}

function InstallmentsPage() {
  return <PageScaffold title="Quản Lý Trả Góp" subtitle="Theo dõi tiến độ và số dư của từng kế hoạch trả góp." icon={<CreditCard />}><div className="preview-stat-row"><Metric label="Tổng Còn Trả" value={money(installmentTotals.remaining)} /><Metric label="Số Kế Hoạch Đang Trả" value={`${plans.length} khoản`} /></div><div className="preview-installment-list">{plans.map(plan => <PlanCard key={plan.name} plan={plan} />)}</div></PageScaffold>
}

function ReportsPage({ triggerRef, onOpen }: { triggerRef: RefObject<HTMLButtonElement>; onOpen: () => void }) {
  return <PageScaffold title="Quản Lý Báo Cáo" subtitle="Xem trước báo cáo dư nợ gửi qua email." icon={<BarChart3 />}>
    <div className="preview-report-card">
      <div className="preview-report-heading"><LotusArt /><span className="preview-eyebrow">EMAIL BÁO CÁO · SHOPEELIN</span><h2>ShopeeLin · Báo cáo dư nợ 06/12/2026</h2><p>Tổng dư nợ Shopee</p><strong>{money(shopeeDebt)}</strong></div>
      <h3>Các kỳ Shopee còn nợ</h3>
      {unpaidCycles.filter(cycle => cycle.amount > 0).map(cycle => <div className="preview-report-plan" key={cycle.cycle}><span><b>{cycle.cycle}</b><small>{cycle.dates}</small></span><b>{money(cycle.amount)}</b></div>)}
      <p className="preview-report-footnote">Tổng Shopee: {money(shopeeDebt)} · bằng tổng các đơn chưa thanh toán.</p>
      <h3>Trả góp còn dư</h3>
      <div className="preview-report-installment-summary"><span>Tổng các khoản trả góp</span><b>{money(installmentTotals.total)}</b><span>Đã góp</span><b>{money(installmentTotals.paid)}</b><span>Còn lại</span><b>{money(installmentTotals.remaining)}</b></div>
      {plans.map(plan => <ReportPlanRow key={plan.name} plan={plan} />)}
      <p className="preview-snapshot">Chốt số liệu: {snapshotTime}</p>
      <div className="preview-report-actions"><span className="preview-inert-note">Gửi từ Gmail Admin · chỉ gửi sau khi xác nhận</span><button ref={triggerRef} type="button" className="preview-primary" onClick={onOpen}>Xem xác nhận gửi email…</button></div>
    </div>
  </PageScaffold>
}

function ReportPlanRow({ plan }: { plan: typeof plans[number] }) {
  const remaining = plan.total - plan.paid
  const percent = Math.round((plan.paid / plan.total) * 100)
  return <article className="preview-report-plan-row">
    <header><strong>{plan.name}</strong><span>{plan.count} kỳ</span></header>
    <div className="preview-report-plan-values"><span>Tổng <b>{money(plan.total)}</b></span><span>Đã góp <b>{money(plan.paid)}</b></span><span>Còn lại <b>{money(remaining)}</b></span></div>
    <div className="preview-report-progress"><div className="preview-progress-line"><span role="progressbar" aria-label={`Tiến độ trả góp ${plan.name}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-valuetext={`Đã góp ${money(plan.paid)} trên tổng ${money(plan.total)}`}><i style={{ width: `${percent}%` }} /></span><b>{percent}%</b></div><small>Đã góp {money(plan.paid)} · Còn lại {money(remaining)}</small></div>
  </article>
}

function SimplePage({ title, subtitle, icon, rows }: { title: string; subtitle: string; icon: React.ReactNode; rows: string[] }) {
  return <PageScaffold title={title} subtitle={subtitle} icon={icon}><p className="preview-inert-note">Danh sách chỉ minh họa bố cục, không có thao tác chỉnh sửa.</p><div className="preview-simple-list">{rows.map(row => <div key={row}><span>{row}</span><small>Minh họa</small></div>)}</div></PageScaffold>
}

function IllustrativeEmailDialog({ closeRef, onClose, onKeyDown, onConfirm }: { closeRef: RefObject<HTMLButtonElement>; onClose: () => void; onKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void; onConfirm: () => void }) {
  const [sendAdmin, setSendAdmin] = useState(true)
  const [sendViewer, setSendViewer] = useState(true)
  const recipients = [sendAdmin && 'Admin', sendViewer && 'Viewer · Bé Lin'].filter(Boolean)
  return <div className="preview-email-layer">
    <button type="button" className="preview-email-backdrop" aria-label="Đóng xác nhận email" onClick={onClose} />
    <section className="preview-email-dialog" role="dialog" aria-modal="true" aria-labelledby="preview-email-title" tabIndex={-1} onKeyDown={onKeyDown}>
      <header className="preview-email-dialog-heading"><span className="preview-email-icon"><ReceiptText size={22} /></span><span><h2 id="preview-email-title">Xác nhận gửi email báo cáo</h2><p>Kiểm tra người nhận trước khi gửi.</p></span><button ref={closeRef} type="button" className="preview-email-dialog-close" aria-label="Đóng" onClick={onClose}><X size={20} /></button></header>
      <div className="preview-email-caveat"><b>Bản xem trước tương tác</b><span>Thay đổi lựa chọn bên dưới để xem mẫu. Không có email nào được gửi.</span></div>
      <fieldset className="preview-recipient-options"><legend>Gửi đến</legend>
        <label className={sendAdmin ? 'is-selected' : ''}><input type="checkbox" checked={sendAdmin} onChange={event => setSendAdmin(event.target.checked)} /><span className="preview-toggle" aria-hidden="true"><i /></span><span><b>Admin</b><small>Gửi tới email Admin</small></span><Check size={18} aria-hidden="true" /></label>
        <label className={sendViewer ? 'is-selected' : ''}><input type="checkbox" checked={sendViewer} onChange={event => setSendViewer(event.target.checked)} /><span className="preview-toggle" aria-hidden="true"><i /></span><span><b>Viewer · Bé Lin</b><small>Gửi tới email Viewer đã đăng ký</small></span><Check size={18} aria-hidden="true" /></label>
      </fieldset>
      <div className="preview-email-summary"><small>Người nhận đang chọn</small><strong>{recipients.length ? recipients.join(' và ') : 'Chưa chọn người nhận'}</strong><small>Tiêu đề · ShopeeLin · Báo cáo dư nợ 06/12/2026</small><small>Người gửi · Gmail Admin</small></div>
      <p className="preview-email-snapshot">Dữ liệu chốt lúc {snapshotTime}.</p>
      <div className="preview-email-actions"><button type="button" className="preview-email-cancel" onClick={onClose}>Quay lại</button><button type="button" className="preview-email-confirm" onClick={onConfirm}>Xác nhận mẫu</button></div>
    </section>
  </div>
}

function PageScaffold({ title, subtitle, icon, children }: { title: string; subtitle: string; icon: React.ReactNode; children: React.ReactNode }) {
  return <section className="preview-page"><header className="preview-page-heading"><span className="preview-page-icon">{icon}</span><span><h1>{title}</h1><p>{subtitle}</p></span></header>{children}</section>
}

function Metric({ label, value }: { label: string; value: string }) { return <div className="preview-metric"><small>{label}</small><strong>{value}</strong></div> }

function LotusArt() {
  return <svg className="preview-lotus-art" viewBox="0 0 360 150" aria-hidden="true">
    <defs>
      <linearGradient id="lotus-water" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#e7fbf1"/><stop offset=".52" stopColor="#a9e6cf"/><stop offset="1" stopColor="#69c6ab"/></linearGradient>
      <linearGradient id="lotus-petal" x1="0" x2=".8" y1="0" y2="1"><stop stopColor="#fffafd"/><stop offset=".48" stopColor="#ffc7d9"/><stop offset="1" stopColor="#e86e9b"/></linearGradient>
      <linearGradient id="lotus-leaf" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#b3e69a"/><stop offset=".5" stopColor="#62bc7b"/><stop offset="1" stopColor="#21835d"/></linearGradient>
    </defs>
    <path d="M0 116c48-21 91-26 139-5 57-42 116-47 221-13v52H0Z" fill="url(#lotus-water)"/>
    <path d="M0 104c41-14 75-13 110-1m84-17c42-17 84-16 132-1" fill="none" stroke="#72b985" strokeWidth="13" strokeLinecap="round" opacity=".2"/>
    <path d="M-10 130c43-13 86-10 130 3m34-10c46-17 100-15 149 1m7-14c20-6 40-5 62 2" fill="none" stroke="#f2fffa" strokeWidth="2" opacity=".78"/>
    <path d="M8 142c26-7 53-7 82 0m30-9c21-5 43-4 64 2m105 7c21-7 41-6 62 1" fill="none" stroke="#fff" strokeWidth="1.4" opacity=".72"/>
    <ellipse cx="273" cy="133" rx="42" ry="5" fill="#fff" opacity=".28"/><ellipse cx="183" cy="135" rx="39" ry="4" fill="#fff" opacity=".42"/>
    <path d="M48 124c35-28 70-28 103 0-35 26-69 26-103 0Zm115 2c34-31 70-32 108-5-34 29-69 31-108 5Z" fill="url(#lotus-leaf)"/>
    <path d="M128 124 72 116m78 10 64-14m-34 12 71-2" stroke="#d8f3c9" strokeWidth="1.8" opacity=".9"/>
    <path d="M217 125c-19-27-44-42-73-44 11 31 35 48 73 44Zm-1 1c29-31 62-43 98-34-19 32-51 45-98 34Z" fill="url(#lotus-leaf)"/>
    <path d="M220 124c-8-11-13-25-14-39m9 40 51-28m30 1 9 24" fill="none" stroke="#daf3d5" strokeWidth="1.5" opacity=".92"/>
    <path d="M243 91c-25-22-31-47-19-73 28 13 39 35 19 73Zm4-2c-9-36 2-62 28-80 18 29 10 54-28 80Zm2 3c14-37 39-53 72-50-5 34-27 51-72 50Zm-4-1c-34-14-47-38-38-68 31 8 46 29 38 68Z" fill="url(#lotus-petal)" stroke="#fff8fb" strokeWidth="1.4"/>
    <path d="M248 91c-9-20-7-39 1-59 11 19 12 39-1 59Z" fill="#f5a7c0"/><circle cx="247" cy="83" r="8" fill="#f6ba49"/><circle cx="244" cy="81" r="2" fill="#fff2b4"/><circle cx="251" cy="84" r="2" fill="#fff2b4"/>
    <path d="M250 103c-4 13-5 22-4 34" fill="none" stroke="#3c9b68" strokeWidth="4" strokeLinecap="round"/>
    <g transform="translate(143 105) scale(.43)"><path d="M0 0c-22-20-25-41-14-61 22 10 30 28 14 61Zm2-2c-6-28 2-49 22-63 13 23 8 43-22 63Zm2 3c12-29 31-42 57-39-4 27-22 41-57 39Zm-5 0c-28-11-38-30-30-54 25 6 37 23 30 54Z" fill="url(#lotus-petal)" stroke="#fff8fb" strokeWidth="2"/><circle cx="5" cy="-4" r="7" fill="#f6ba49"/><path d="M4 8v30" stroke="#3c9b68" strokeWidth="5" strokeLinecap="round"/></g>
    <path d="M18 134c12-4 28-4 42 0m101 5c13-4 28-4 41 0m95-10c11-3 22-3 34 0" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".82"/>
  </svg>
}

function BagArt() {
  return <svg className="preview-bag-art" viewBox="0 0 190 180" aria-hidden="true"><defs><linearGradient id="bag-front" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#ffb9cf"/><stop offset=".55" stopColor="#ed7fa4"/><stop offset="1" stopColor="#da5b88"/></linearGradient><linearGradient id="bag-handle" x1="0" x2="1"><stop stopColor="#fce1eb"/><stop offset="1" stopColor="#d94e80"/></linearGradient></defs><ellipse cx="98" cy="158" rx="59" ry="10" fill="#b74d77" opacity=".14"/><path d="M61 67c1-33 12-51 35-51s34 18 35 51" fill="none" stroke="url(#bag-handle)" strokeWidth="10" strokeLinecap="round"/><path d="M38 52h118l-8 104H47Z" fill="#f1a1ba"/><path d="m47 61 99-1-7 91-91 1Z" fill="url(#bag-front)"/><path d="M49 64 58 63l-7 86h-5Z" fill="#fff" opacity=".32"/><path d="M141 62h7l-7 89-7 1Z" fill="#bb4876" opacity=".2"/><text x="95" y="126" textAnchor="middle" fill="#fff" fontSize="68" fontFamily="Georgia,serif" fontWeight="700">S</text><path d="m24 39 12-10m-7 34-17-3m144-20 14-10m-9 39 16-2" stroke="#ec75a0" strokeWidth="4" strokeLinecap="round"/><path d="M28 91c7-7 9-16 8-25" fill="none" stroke="#fff" strokeWidth="3" opacity=".65" strokeLinecap="round"/></svg>
}

function ProductArt({ kind }: { kind: string }) {
  if (kind === 'headphones') return <svg viewBox="0 0 120 100" aria-hidden="true"><defs><linearGradient id="headphone-band" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#f5dce5"/><stop offset=".52" stopColor="#bc6f91"/><stop offset="1" stopColor="#efb0c4"/></linearGradient><linearGradient id="headphone-pad" x1="0" x2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#dfa0b7"/></linearGradient></defs><ellipse cx="60" cy="88" rx="39" ry="6" fill="#c77d98" opacity=".18"/><path d="M27 57v-11a33 33 0 0 1 66 0v11" fill="none" stroke="url(#headphone-band)" strokeWidth="13" strokeLinecap="round"/><path d="M31 53v-7a29 29 0 0 1 58 0v7" fill="none" stroke="#fff5f8" strokeWidth="3" strokeLinecap="round"/><rect x="16" y="48" width="26" height="40" rx="11" fill="#e79db7"/><rect x="78" y="48" width="26" height="40" rx="11" fill="#d987a5"/><rect x="20" y="53" width="17" height="29" rx="8" fill="url(#headphone-pad)"/><rect x="83" y="53" width="17" height="29" rx="8" fill="url(#headphone-pad)"/><path d="M43 24q17-16 34 0" fill="none" stroke="#fff" strokeWidth="2.5" opacity=".8" strokeLinecap="round"/></svg>
  if (kind === 'watch') return <svg viewBox="0 0 120 100" aria-hidden="true"><defs><linearGradient id="watch-strap" x1="0" x2="1"><stop stopColor="#f8d8e4"/><stop offset="1" stopColor="#d681a1"/></linearGradient></defs><ellipse cx="60" cy="89" rx="25" ry="5" fill="#c77d98" opacity=".18"/><path d="M48 6h24l8 24H40Zm-8 64h40l-8 24H48Z" fill="url(#watch-strap)"/><path d="M50 13h20m-25 66h30" stroke="#fff" strokeWidth="2" opacity=".7"/><rect x="31" y="25" width="58" height="49" rx="14" fill="#f9fffB" stroke="#8cbd9f" strokeWidth="3.5"/><rect x="38" y="32" width="44" height="35" rx="9" fill="#d8f0e2"/><path d="M60 37v12l9 7" fill="none" stroke="#26774f" strokeWidth="3" strokeLinecap="round"/><circle cx="60" cy="50" r="4" fill="#ee8eac"/><path d="M43 38c3-3 5-4 8-4" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"/></svg>
  return <svg viewBox="0 0 120 100" aria-hidden="true"><defs><linearGradient id="tablet-case" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#ffbfd2"/><stop offset="1" stopColor="#db7d9e"/></linearGradient></defs><ellipse cx="60" cy="87" rx="45" ry="5" fill="#58966f" opacity=".17"/><path d="M21 18c-3 0-5 2-5 5v52c0 3 2 5 5 5h77c3 0 5-2 5-5V23c0-3-2-5-5-5Z" fill="url(#tablet-case)"/><rect x="23" y="23" width="73" height="48" rx="4" fill="#e9f7ef"/><path d="M28 65c10-17 19-20 28-9 8-15 20-19 35-11v26H28Z" fill="#a2dbb5"/><path d="M50 66c7-15 15-23 25-25 4 13 1 24-9 31" fill="#f1a0bb"/><circle cx="61" cy="74" r="1.8" fill="#fff"/><path d="M12 82h96l-9 6H21Z" fill="#4d9b70"/></svg>
}
