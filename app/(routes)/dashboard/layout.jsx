import DesktopSessionMonitor from './DesktopSessionMonitor'
import Paisa from './_components/Paisa'
import CloudLive from './CloudLive'
import '@fontsource-variable/inter'
import './dashboard.css'
import SideNav from './_components/SideNav'
import DashboardHeader from './_components/DashboardHeader'

export default function Layout({children}) {
  return <Paisa><div className="workspace min-h-dvh tabular-nums md:flex">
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
