import { ClipboardCheck } from 'lucide-react'
import { Link, NavLink } from 'react-router'
import { useFetchAllProjectsQuery } from '@/features/projects/state/projects.api'
import { selectAllProjects } from '@/features/projects/state/projects.selectors'
import { QueryFeedback } from '@/shared/components/QueryFeedback'
import { useAppSelector } from '@/shared/hooks/redux'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from '@/shared/components/ui/sidebar'

const workspaceLinks = [
  { to: '/', label: 'Overview' },
  { to: '/projects', label: 'Projects' },
  { to: '/users', label: 'Users' },
]

const infoLinks = [
  { to: '/about', label: 'About' },
  { to: '/settings', label: 'Settings' },
]

const activeLinkClass = 'aria-[current=page]:rounded-none aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-sidebar-accent-foreground aria-[current=page]:font-medium light:aria-[current=page]:bg-selected light:aria-[current=page]:text-primary-hover'

function SidebarLinkGroup({ title, links, onNavigate }: {
  title: string
  links: { to: string; label: string }[]
  onNavigate: () => void
}) {
  return (
    <SidebarGroup className="p-0">
      <SidebarGroupLabel render={<h2 />} className="uppercase tracking-wider">{title}</SidebarGroupLabel>
      <SidebarMenu>
        {links.map(({ to, label }) => (
          <SidebarMenuItem key={to}>
            <SidebarMenuButton render={<NavLink to={to} end />} className={activeLinkClass} onClick={onNavigate}>
              {label}
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  )
}

export function AppSidebar() {
  const { setOpenMobile } = useSidebar()
  const projectsQuery = useFetchAllProjectsQuery()
  const projects = useAppSelector(selectAllProjects)
  const closeMobile = () => setOpenMobile(false)

  return (
    <Sidebar>
      <SidebarHeader>
        <Link
          to="/"
          aria-label="TODO home"
          onClick={closeMobile}
          className="flex items-center gap-2 rounded-md p-2 text-sm font-bold tracking-wide focus-visible:outline focus-visible:outline-ring"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
            <ClipboardCheck className="size-5" aria-hidden="true" />
          </span>
          TODO
        </Link>
      </SidebarHeader>
      <SidebarSeparator />
      <SidebarContent>
        <nav aria-label="Main navigation">
          <SidebarLinkGroup title="Workspace" links={workspaceLinks} onNavigate={closeMobile} />
          <SidebarGroup className="p-0">
            <SidebarGroupLabel render={<h2 />} className="uppercase tracking-wider">Projects</SidebarGroupLabel>
            {(projectsQuery.isLoading || projectsQuery.isError) && (
              <div className="px-2">
                <QueryFeedback resource="projects" {...projectsQuery} />
              </div>
            )}
            {projectsQuery.data && projects.length === 0 && (
              <p className="px-2 text-sm text-muted-foreground">No projects yet.</p>
            )}
            <SidebarMenu>
              {projects.map(({ id, name }) => (
                <SidebarMenuItem key={id}>
                  <SidebarMenuButton
                    render={<NavLink to={`/projects/${encodeURIComponent(id)}`} end />}
                    className={activeLinkClass}
                    onClick={closeMobile}
                    title={name}
                  >
                    <span className="truncate">{name}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        </nav>
      </SidebarContent>
      <SidebarSeparator />
      <SidebarFooter className="shrink-0 p-0">
        <nav aria-label="Information navigation">
          <SidebarLinkGroup title="Info" links={infoLinks} onNavigate={closeMobile} />
        </nav>
      </SidebarFooter>
    </Sidebar>
  )
}
