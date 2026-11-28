import { BriefcaseBusiness, MoreHorizontal } from 'lucide-react'
import { branches } from '../data/mockData'
import { useLanguage } from '../languageContext'
import { avatarTone, initials } from '../lib/avatar'

export function TeamPage({ selectedBranch }: { selectedBranch: string }) {
  const { t } = useLanguage()
  const team = [
    { name: 'Neha Kulkarni', role: 'Owner · Admin', branchId: 'shivajinagar', shift: '8:00 AM – 4:00 PM', status: 'On shift' },
    { name: 'Amol Jadhav', role: 'Branch manager', branchId: 'shivajinagar', shift: '8:00 AM – 4:00 PM', status: 'On shift' },
    { name: 'Prachi Pawar', role: 'Laundry specialist', branchId: 'kothrud', shift: '9:00 AM – 5:00 PM', status: 'On shift' },
    { name: 'Ritesh Shinde', role: 'Laundry specialist', branchId: 'baner', shift: '10:00 AM – 6:00 PM', status: 'On break' },
  ]
  const filteredTeam = team.filter(
    (member) => selectedBranch === 'all' || member.branchId === selectedBranch,
  )

  return (
    <>
      <div className="team-intro"><div className="team-intro-icon"><BriefcaseBusiness size={19} /></div><div><strong>{t('A good team makes a great service.')}</strong><span>{t('Roles and assignments shown here are sample data. Access control is not enabled.')}</span></div></div>
      <section className="panel orders-panel team-panel">
        <div className="orders-toolbar"><div><h2>{t('Team members')} <span className="count-pill">{filteredTeam.length}</span></h2><p>{t('People keeping things fresh at your locations.')}</p></div></div>
        <div className="table-scroll">
          <table className="orders-table team-table">
            <thead><tr><th>{t('Team member')}</th><th>{t('Role')}</th><th>{t('Branch')}</th><th>{t('Shift')}</th><th>{t('Status')}</th><th><span className="sr-only">{t('More actions')}</span></th></tr></thead>
            <tbody>{filteredTeam.map((member) => {
              const branch = branches.find((item) => item.id === member.branchId)
              return <tr key={member.name}><td><div className="customer-cell"><div className={`avatar avatar-${avatarTone(member.name)}`}>{initials(member.name)}</div><div><strong>{member.name}</strong><small>team@freshfold.demo</small></div></div></td><td>{t(member.role)}</td><td>{branch ? t(branch.name) : '—'}</td><td>{t(member.shift)}</td><td><span className={`team-status ${member.status === 'On shift' ? '' : 'team-status-break'}`}><i />{t(member.status)}</span></td><td><button className="icon-button row-more" aria-label={`${t('More about')} ${member.name}`}><MoreHorizontal size={18} /></button></td></tr>
            })}</tbody>
          </table>
        </div>
      </section>
    </>
  )
}
