import { ChevronDown, CreditCard, MoreHorizontal, Search, Sparkles, UsersRound } from 'lucide-react'
import { useLanguage } from '../languageContext'
import { formatCurrency, formatDate } from '../lib/format'
import { avatarTone, initials } from '../lib/avatar'
import type { Customer, LaundryOrder } from '../types'

function WalletIcon() {
  return <CreditCard size={18} />
}

export function CustomersPage({
  customers,
  query,
  orders,
}: {
  customers: Customer[]
  query: string
  orders: LaundryOrder[]
}) {
  const { t, language } = useLanguage()
  const normalizedQuery = query.trim().toLowerCase()
  const filteredCustomers = customers.filter(
    (customer) =>
      customer.name.toLowerCase().includes(normalizedQuery) ||
      customer.phone.includes(normalizedQuery) ||
      customer.email.toLowerCase().includes(normalizedQuery),
  )

  return (
    <>
      <div className="customer-summary">
        <div className="customer-summary-card">
          <div className="summary-icon summary-icon-mint"><UsersRound size={18} /></div>
          <div><span>{t('Total customers')}</span><strong>{customers.length.toString().padStart(2, '0')}</strong></div>
        </div>
        <div className="customer-summary-card">
          <div className="summary-icon summary-icon-lavender"><Sparkles size={18} /></div>
          <div><span>{t('Repeat customers')}</span><strong>{customers.filter((customer) => customer.orders > 1).length.toString().padStart(2, '0')}</strong></div>
        </div>
        <div className="customer-summary-card">
          <div className="summary-icon summary-icon-peach"><WalletIcon /></div>
          <div><span>{t('Orders in this branch')}</span><strong>{orders.length.toString().padStart(2, '0')}</strong></div>
        </div>
      </div>
      <section className="panel orders-panel customers-panel">
        <div className="orders-toolbar">
          <div><h2>{t('Your customers')} <span className="count-pill">{filteredCustomers.length}</span></h2><p>{t('A little kindness goes a long way.')}</p></div>
          <button className="button button-secondary"><UsersRound size={15} /> {t('All customers')} <ChevronDown size={14} /></button>
        </div>
        <div className="table-scroll">
          <table className="orders-table customer-table">
            <thead><tr><th>{t('Customer')}</th><th>{t('Phone')}</th><th>{t('Total orders')}</th><th>{t('Lifetime value')}</th><th>{t('Last order')}</th><th><span className="sr-only">{t('Customer action')}</span></th></tr></thead>
            <tbody>
              {filteredCustomers.map((customer) => {
                const lastOrder = orders.find((order) => order.customerId === customer.id)
                return (
                  <tr key={customer.id}>
                    <td><div className="customer-cell"><div className={`avatar avatar-${avatarTone(customer.name)}`}>{initials(customer.name)}</div><div><strong>{customer.name}</strong><small>{customer.email || t('New customer')}</small></div></div></td>
                    <td>{customer.phone}</td>
                    <td><span className="customer-order-count">{customer.orders} {t('orders')}</span></td>
                    <td className="amount-cell">{formatCurrency(customer.lifetimeValue, language)}</td>
                    <td>{lastOrder ? formatDate(lastOrder.receivedAt, language) : '—'}</td>
                    <td><button className="icon-button row-more" aria-label={`${t('More about')} ${customer.name}`}><MoreHorizontal size={18} /></button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {filteredCustomers.length === 0 && <div className="empty-state"><Search size={21} /><strong>{t('No customers found')}</strong><span>{t('Try another name or phone number.')}</span></div>}
      </section>
    </>
  )
}
