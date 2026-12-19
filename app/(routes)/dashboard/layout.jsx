import SideNav from './_components/SideNav'
import DashboardHeader from './_components/DashboardHeader'

export default function Layout({children}) {
  return <>
    <div className="fixed hidden md:block"><SideNav /></div>
    <div className="md:ml-72"><DashboardHeader />{children}</div>
  </>
}
