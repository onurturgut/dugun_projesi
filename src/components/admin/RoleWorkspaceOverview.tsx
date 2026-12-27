import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, Building2, CircleDollarSign, Store, Workflow } from "lucide-react";
import type { Account } from "@/lib/api";
import { workspaceForAccount } from "@/lib/role-workspace";

const icons = [Workflow, CircleDollarSign, Store, Building2];

type RoleWorkspaceOverviewProps = {
  account: Account;
  controls?: ReactNode;
  creationOpen?: boolean;
  onCreateOrganization?: () => void;
};

export function RoleWorkspaceOverview({ account, controls, creationOpen = false, onCreateOrganization }: RoleWorkspaceOverviewProps) {
  const workspace = workspaceForAccount(account);
  const usesOrganizationCreation = account.role === "platform" &&
    (!account.staff_role || account.staff_role === "platform_admin") && onCreateOrganization;
  return (
    <section className="role-workspace" aria-labelledby="role-workspace-title">
      <div className={`role-workspace-hero${controls ? " has-planning-controls" : ""}`}>
        <div className="role-workspace-copy">
          <p>{workspace.eyebrow}</p>
          <h2 id="role-workspace-title">{workspace.title}</h2>
          <span>{workspace.description}</span>
        </div>
        {usesOrganizationCreation ? (
          <button type="button" className="role-workspace-primary" aria-expanded={creationOpen} onClick={onCreateOrganization}>
            {creationOpen ? "Formu kapat" : "Yeni organizasyon"}<ArrowUpRight size={17} aria-hidden="true" />
          </button>
        ) : (
          <Link className="role-workspace-primary" href={workspace.primaryAction.href}>
            {workspace.primaryAction.label}<ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        )}
        {controls ? <div className="role-workspace-planning-controls">{controls}</div> : null}
      </div>
      <div className="role-workspace-grid">
        {workspace.modules.map((module, index) => {
          const Icon = icons[index % icons.length];
          return (
            <Link href={module.href} key={`${module.href}-${module.title}`} className="role-workspace-card">
              <span className="role-workspace-icon"><Icon size={19} aria-hidden="true" /></span>
              <small>{module.metricLabel}</small>
              <strong>{module.title}</strong>
              <p>{module.description}</p>
              <span className="role-workspace-link">Çalışma alanını aç <ArrowUpRight size={15} aria-hidden="true" /></span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
