import { AdminTable } from "@/components/admin/admin-table";
export default function AdminOrdersPage(){return <AdminTable title="Order monitoring" endpoint="/api/v1/admin/orders" columns={["id","status","subtotalPkr","createdAt"]}/>}
