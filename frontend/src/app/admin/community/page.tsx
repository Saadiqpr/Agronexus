import { AdminTable } from "@/components/admin/admin-table";
export default function AdminCommunityPage(){return <AdminTable title="Community moderation" endpoint="/api/v1/admin/community" columns={["title","category","reported","hidden","createdAt"]}/>}
