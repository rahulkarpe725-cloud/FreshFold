import { Activity, ChevronDown, CircleAlert, Clock3, CreditCard, MapPin, Shirt, Sparkles } from 'lucide-react'
import { branches, weeklyOrders } from '../data/mockData'
import { useLanguage } from '../languageContext'
import { getAverageTurnaroundHours, getBranchPerformance } from '../lib/analytics'
import { formatCurrency } from '../lib/format'
import type { LaundryOrder } from '../types'
import type { ReactNode } from 'react'

export function AnalyticsPage({
  orders,
  selectedBranch,
}: {
  orders: LaundryOrder[]
  selectedBranch: string
}) {
  const { t, language } = useLanguage()
  const visibleBranches =
    selectedBranch === 'all'
      ? branches
      : branches.filter((branch) => branch.id === selectedBranch)
  const performance = getBranchPerformance(visibleBranches, orders)
  const averageHours = getAverageTurnaroundHours(orders)
  const overdue = orders.filter((order) => order.status === 'Overdue').length
  const completed = orders.filter((order) => order.completedAt).length
  const completedRevenue = orders
    .filter((order) => order.completedAt)
    .reduce((total, order) => total + order.total, 0)
  const maxOrders = Math.max(...weeklyOrders.map((item) => item.orders))

  return (
    <>
      <div className="analytics-kpis">
        <MetricCard label={t('Total sample orders')} value={orders.length.toString()} meta={t('Across selected branches')} icon={<Shirt size={18} />} />
        <MetricCard label={t('Avg. turnaround')} value={`${averageHours.toFixed(1)} ${t('hours short')}`} meta={t('Received to completed')} icon={<Clock3 size={18} />} />
        <MetricCard label={t('Overdue orders')} value={String(overdue)} meta={t('Need attention today')} icon={<CircleAlert size={18} />} alert={overdue > 0} />
        <MetricCard label={t('Completed value')} value={formatCurrency(completedRevenue, language)} meta={`${completed} ${t('completed orders')}`} icon={<CreditCard size={18} />} />
      </div>

      <div className="dashboard-grid analytics-grid">
        <section className="panel analytics-volume panel-tall">
          <div className="panel-header">
            <div><h2>{t('Weekly volume trend')}</h2><p>{t('Order intake by day, compared with last week.')}</p></div>
            <span className="network-tag">{selectedBranch === 'all' ? t('All branches') : t(branches.find((branch) => branch.id === selectedBranch)?.name ?? 'Branch')}</span>
          </div>
          <div className="trend-chart">
            {weeklyOrders.map((entry) => (
              <div className="trend-row" key={entry.day}>
                <span>{t(entry.day)}</span>
                <div className="trend-bars">
                  <div className="trend-bar-track"><i style={{ width: `${(entry.lastWeek / maxOrders) * 100}%` }} /></div>
                  <div className="trend-bar-track trend-bar-track-current"><i style={{ width: `${(entry.orders / maxOrders) * 100}%` }} /></div>
                </div>
                <strong>{entry.orders}</strong>
              </div>
            ))}
          </div>
          <div className="chart-legend trend-legend"><span><i className="legend-current" /> {t('This week')}</span><span><i className="legend-previous" /> {t('Last week')}</span></div>
        </section>
        <section className="panel analytics-flow panel-tall">
          <div className="panel-header"><div><h2>{t('Workflow health')}</h2><p>{t('Where orders are waiting right now.')}</p></div><Activity size={18} className="panel-header-icon" /></div>
          <div className="flow-status-list">
            {[
              { label: 'Received', color: 'blue' },
              { label: 'In progress', color: 'purple' },
              { label: 'Ready for pickup', color: 'green', status: 'Ready' },
              { label: 'Overdue', color: 'red' },
            ].map((stage) => {
              const status = stage.status ?? stage.label
              const count = orders.filter((order) => order.status === status).length
              return (
                <div className="flow-status-row" key={stage.label}>
                  <div className={`flow-status-icon flow-${stage.color}`}><span /></div>
                  <div className="flow-status-copy"><strong>{t(stage.label)}</strong><span>{count === 0 ? t('No orders waiting') : `${count} ${t(count === 1 ? 'order' : 'orders')} ${t('in this stage')}`}</span></div>
                  <b>{String(count).padStart(2, '0')}</b>
                </div>
              )
            })}
          </div>
          <div className="insight-callout"><Sparkles size={16} /><span><strong>{t('Good to know')}</strong> {t('Orders marked overdue are based on their due time and current status.')}</span></div>
        </section>
      </div>

      <section className="panel branch-performance-panel">
        <div className="panel-header">
          <div><h2>{t('Branch performance')}</h2><p>{t('Compare the sample workload across your locations.')}</p></div>
          <span className="text-button">{t('This week')} <ChevronDown size={14} /></span>
        </div>
        <div className="branch-performance-list">
          {performance.map((branch, index) => (
            <div className="branch-performance-row" key={branch.id}>
              <div className={`branch-symbol branch-symbol-${index}`}><MapPin size={16} /></div>
                <div className="branch-performance-name"><strong>{t(branch.name)}</strong><span>{t(branch.location)}</span></div>
              <div className="branch-performance-metric"><strong>{branch.orderCount}</strong><span>{t('sample orders')}</span></div>
              <div className="branch-performance-metric"><strong>{branch.turnaround.toFixed(1)} {t('hours short')}</strong><span>{t('avg. turnaround')}</span></div>
              <div className="branch-performance-metric"><strong className={branch.overdue ? 'text-danger' : ''}>{branch.overdue}</strong><span>{t('overdue')}</span></div>
              <div className="branch-progress"><span style={{ width: `${branch.completionRate}%` }} /><small>{branch.completionRate}% {t('complete')}</small></div>
            </div>
          ))}
        </div>
      </section>
      <p className="mock-note"><Sparkles size={13} /> {t('Analytics are calculated from the included sample orders; turnaround is received-to-completed time.')}</p>
    </>
  )
}

function MetricCard({
  label,
  value,
  meta,
  icon,
  alert = false,
}: {
  label: string
  value: string
  meta: string
  icon: ReactNode
  alert?: boolean
}) {
  return (
    <article className="metric-card">
      <div className="metric-card-header"><span>{label}</span><span className={alert ? 'metric-icon metric-icon-alert' : 'metric-icon'}>{icon}</span></div>
      <strong>{value}</strong><small>{meta}</small>
    </article>
  )
}
