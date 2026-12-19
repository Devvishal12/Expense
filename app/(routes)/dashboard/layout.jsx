import '@fontsource-variable/inter'
import SideNav from './_components/SideNav'
import DashboardHeader from './_components/DashboardHeader'

export default function Layout({children}) {
  return (
    <div style={{fontFamily:'"Inter Variable", sans-serif'}} className="min-h-dvh bg-stone-50 text-zinc-900 tabular-nums md:flex">
      <SideNav/>
      <div className="min-w-0 flex-1">
        <DashboardHeader/>
        {children}
      </div>
    </div>
  )
}
