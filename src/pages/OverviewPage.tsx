import type { ReactNode } from 'react'
import { ArrowRight, ArrowUpRight, Check, CheckCircle2, ChevronRight, Clock3, CreditCard, MoreHorizontal, PackageCheck, Shirt, Sparkles, WashingMachine } from 'lucide-react'
import { weeklyOrders } from '../data/mockData'
import { useLanguage } from '../languageContext'
import { formatCurrency, formatDate } from '../lib/format'
import { OrdersTable } from '../components/orders/OrdersTable'
import type { LaundryOrder } from '../types'

export function OverviewPage({
  orders,
  onOpenOrder,
  onOpenCustomer,
  onViewOrders,
  onViewAnalytics,
}: {
  orders: LaundryOrder[]
  onOpenOrder: (id: string) => void
  onOpenCustomer: (id: string) => void
  onViewOrders: () => void
  onViewAnalytics: () => void
}) {
  const { t, language } = useLanguage()
  const openCount = orders.filter((order) => order.status !== 'Completed').length
  const inProgressCount = orders.filter(
    (order) => order.status === 'In progress' || order.status === 'Received',
  ).length
  const readyCount = orders.filter((order) => order.status === 'Ready').length
  const outstanding = orders.reduce(
    (amount, order) => amount + Math.max(0, order.total - order.paid),
    0,
  )
  const overdueOrders = orders.filter((order) => order.status === 'Overdue')

  return (
    <>
      <div className="stat-grid">
        <StatCard
          label="Open orders"
          value={String(openCount).padStart(2, '0')}
          change="+12.8%"
          trend="up"
          detail="vs. last week"
          icon={<Shirt size={18} />}
          tone="mint"
        />
        <StatCard
          label="Being processed"
          value={String(inProgressCount).padStart(2, '0')}
          change="2 due soon"
          trend="neutral"
          detail="next 3 hours"
          icon={<WashingMachine size={18} />}
          tone="lavender"
        />
        <StatCard
          label="Ready to collect"
          value={String(readyCount).padStart(2, '0')}
          change="On track"
          trend="good"
          detail="pickup window"
          icon={<PackageCheck size={18} />}
          tone="peach"
        />
        <StatCard
          label="Outstanding balance"
          value={formatCurrency(outstanding, language)}
          change="Across open orders"
          trend="neutral"
          detail="unpaid balance"
          icon={<CreditCard size={18} />}
          tone="blue"
        />
      </div>

      <div className="dashboard-grid">
        <section className="panel volume-panel">
          <div className="panel-header">
            <div>
              <h2>{t('Order volume')}</h2>
              <p>{t('A little busier than last week. Keep it up!')}</p>
            </div>
            <button className="icon-button subtle-icon-button" aria-label={t('More order volume options')}>
              <MoreHorizontal size={20} />
            </button>
          </div>
          <div className="chart-legend">
            <span><i className="legend-current" /> {t('This week')}</span>
            <span><i className="legend-previous" /> {t('Last week')}</span>
            <span className="chart-total"><strong>424</strong><small>{t('orders this week')}</small></span>
          </div>
          <div className="bar-chart" role="img" aria-label={t('Weekly order volume compared to last week')}>
            <div className="chart-guides">
              <div><span>100</span><i /></div>
              <div><span>75</span><i /></div>
              <div><span>50</span><i /></div>
              <div><span>25</span><i /></div>
              <div><span>0</span><i /></div>
            </div>
            <div className="bar-groups">
              {weeklyOrders.map((entry) => (
                <div className="bar-group" key={entry.day}>
                  <div className="bar-pair">
                    <span className="bar bar-previous" style={{ height: `${entry.lastWeek}%` }} title={`${entry.lastWeek} ${t('orders')} ${t('Last week').toLowerCase()}`} />
                    <span className="bar bar-current" style={{ height: `${entry.orders}%` }} title={`${entry.orders} ${t('orders')} ${t('This week').toLowerCase()}`} />
                  </div>
                  <span className="bar-label">{t(entry.day)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="chart-footnote"><span><ArrowUpRight size={14} /> 8.4%</span> {t('more orders than last week')}</div>
        </section>

        <section className="panel workflow-panel">
          <div className="panel-header">
            <div>
              <h2>{t("Today's workflow")}</h2>
              <p>{t('Here’s where every order stands.')}</p>
            </div>
            <button className="text-button" onClick={onViewOrders}>{t('View orders')} <ArrowRight size={14} /></button>
          </div>
          <div className="workflow-total">
            <strong>{orders.length}</strong><span>{t('orders in this view')}</span>
            <div className="workflow-track">
              {['Received', 'In progress', 'Ready', 'Completed'].map((status, index) => {
                const count = orders.filter((order) => order.status === status).length
                return (
                  <div
                    className={`workflow-segment workflow-segment-${index}`}
                    key={status}
                    style={{ flexGrow: Math.max(count, 0.12) }}
                    title={`${t(status)}: ${count}`}
                  />
                )
              })}
            </div>
          </div>
          <div className="workflow-list">
            {[
              { status: 'Received', label: t('New orders'), icon: <span className="workflow-dot dot-blue" /> },
              { status: 'In progress', label: t('Being processed'), icon: <span className="workflow-dot dot-purple" /> },
              { status: 'Ready', label: t('Ready for pickup'), icon: <span className="workflow-dot dot-green" /> },
              { status: 'Overdue', label: t('Needs attention'), icon: <span className="workflow-dot dot-red" /> },
            ].map((item) => (
              <div className="workflow-row" key={item.status}>
                <span className="workflow-label">{item.icon}{item.label}</span>
                <strong>{orders.filter((order) => order.status === item.status).length}</strong>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="lower-grid">
        <section className="panel recent-panel">
          <div className="panel-header">
            <div>
              <h2>{t('Recent orders')}</h2>
              <p>{t('The latest drop-offs across your branches.')}</p>
            </div>
            <button className="text-button" onClick={onViewOrders}>{t('View all')} <ArrowRight size={14} /></button>
          </div>
          <OrdersTable orders={orders.slice(0, 5)} onOpenOrder={onOpenOrder} onOpenCustomer={onOpenCustomer} compact />
        </section>
        <section className="panel attention-panel">
          <div className="panel-header">
            <div>
              <h2>{t('Needs a little love')}</h2>
              <p>{t('Orders that could use a nudge.')}</p>
            </div>
            <div className="attention-count">{overdueOrders.length}</div>
          </div>
          {overdueOrders.length > 0 ? (
            <div className="attention-list">
              {overdueOrders.slice(0, 3).map((order) => (
                <button className="attention-order" key={order.id} onClick={() => onOpenOrder(order.id)}>
                  <div className="attention-icon"><Clock3 size={17} /></div>
                  <span className="attention-copy">
                    <strong>{order.customerName}</strong>
                    <small>{order.id} · {t('due')} {formatDate(order.dueAt, language)}</small>
                  </span>
                  <ChevronRight size={16} />
                </button>
              ))}
            </div>
          ) : (
            <div className="empty-inline"><CheckCircle2 size={20} /> {t('All caught up. Lovely work!')}</div>
          )}
          <button className="attention-link" onClick={onViewAnalytics}>
            {t('Review turnaround')} <ArrowRight size={14} />
          </button>
        </section>
      </div>
      <p className="mock-note"><Sparkles size={13} /> {t("You're viewing sample data. Your changes are temporary and reset when you refresh.")}</p>
    </>
  )
}

function StatCard({
  label,
  value,
  change,
  detail,
  trend,
  icon,
  tone,
}: {
  label: string
  value: string
  change: string
  detail: string
  trend: 'up' | 'good' | 'neutral'
  icon: ReactNode
  tone: string
}) {
  const { t } = useLanguage()
  return (
    <article className="stat-card">
      <div className="stat-card-top">
        <span>{t(label)}</span>
        <span className={`stat-icon ${tone}`}>{icon}</span>
      </div>
      <strong className="stat-value">{value}</strong>
      <div className="stat-foot">
        <span className={`stat-change stat-change-${trend}`}>
          {trend === 'up' && <ArrowUpRight size={13} />}
          {trend === 'good' && <Check size={13} />}
          {t(change)}
        </span>
        <span>{t(detail)}</span>
      </div>
    </article>
  )
}
