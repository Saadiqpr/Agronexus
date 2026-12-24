import { AdminTable } from "@/components/admin/admin-table";
export default function AdminAuditLogsPage(){return <AdminTable title="Audit logs" endpoint="/api/v1/admin/audit-logs" columns={["action","entityType","entityId","createdAt"]}/>}
