import { NavLink } from 'react-router-dom'
import { LayoutGrid, Activity, FlaskConical } from 'lucide-react'
import { getAllModules } from '../../modules'
import { ROUTES } from '../../routes'
import { BuildStamp } from '../../components/BuildStamp'

export default function Sidebar() {
  const modules = getAllModules()

  return (
    <aside className="w-16 md:w-64 shrink-0 bg-[#10171b] text-[#eeeae2] border-r border-[#344448]">
      <div className="flex flex-col h-full">
        {/* Brand */}
        <div className="h-16 flex items-center px-3 md:px-6 border-b border-[#344448] bg-[#10171b]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#344448] flex items-center justify-center">
              <span className="text-white text-sm font-bold">L1</span>
            </div>
            <h1 className="hidden md:block text-lg font-light tracking-wide text-[#eeeae2]">
              Lumina One
            </h1>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-2 md:p-4 space-y-6 overflow-y-auto">
          {/* System Section */}
          <div className="space-y-1">
            <NavLink
              to={ROUTES.app.overview}
              end
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#c9ded7] text-[#10171b]'
                    : 'text-[#d1d9d7] hover:bg-[#26373b]'
                }`
              }
            >
              <LayoutGrid className="w-5 h-5" />
              <span className="sr-only md:not-sr-only">Overview</span>
            </NavLink>

            <NavLink
              to={ROUTES.app.controlPlane}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#c9ded7] text-[#10171b]'
                    : 'text-[#d1d9d7] hover:bg-[#26373b]'
                }`
              }
            >
              <Activity className="w-5 h-5" />
              <span className="sr-only md:not-sr-only">Control Plane</span>
            </NavLink>
          </div>

          <NavLink to="/research/workbench" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#d1d9d7] hover:bg-[#26373b]">
            <Activity className="w-5 h-5" /><span className="sr-only md:not-sr-only">Decision Workbench</span>
          </NavLink>
          <NavLink to="/research" end className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#d1d9d7] hover:bg-[#26373b]">
            <FlaskConical className="w-5 h-5" /><span className="sr-only md:not-sr-only">Research Workspace</span>
          </NavLink>

          {/* Modules Section */}
          <div className="space-y-1">
            <div className="px-3 pb-2">
              <span className="hidden md:block text-xs font-medium text-[#a6c8c2] uppercase tracking-widest">
                Intelligence Modules
              </span>
            </div>
            {modules.map((module) => {
              const Icon = module.icon
              return (
                <NavLink
                  key={module.id}
                  to={`/app${module.baseRoute}`}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-[#c9ded7] text-[#10171b]'
                        : 'text-[#d1d9d7] hover:bg-[#26373b]'
                    }`
                  }
                >
                  <Icon className="w-5 h-5" />
                  <span className="sr-only md:not-sr-only">{module.label}</span>
                </NavLink>
              )
            })}
          </div>
        </nav>

        {/* Footer with Build Stamp */}
        <div className="hidden md:block p-4 border-t border-[#344448] bg-[#10171b]">
          <BuildStamp className="text-gray-500 dark:text-gray-400" />
        </div>
      </div>
    </aside>
  )
}
