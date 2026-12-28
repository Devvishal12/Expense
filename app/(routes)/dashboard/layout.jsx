import DesktopSessionMonitor from './DesktopSessionMonitor'
import Paisa from './_components/Paisa'
import CloudLive from './CloudLive'
import './dashboard.css'
import '@astryxdesign/core/astryx.css'
import '@astryxdesign/theme-neutral/theme.css'
import './finance.css'
import SideNav from './_components/SideNav'
import DashboardHeader from './_components/DashboardHeader'

export default function Layout({children}) {
  return <Paisa><div className="workspace financeWorkspace min-h-dvh tabular-nums md:flex" data-astryx-theme="neutral">
    <SideNav/>
    <div className="min-w-0 flex-1">
      <DashboardHeader/>
      <CloudLive/>
      <DesktopSessionMonitor/>
      {children}
    </div>
  </div></Paisa>
}

export const maxDuration = 30
