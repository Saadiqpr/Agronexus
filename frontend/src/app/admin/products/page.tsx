import { AdminTable } from "@/components/admin/admin-table";
export default function AdminProductsPage(){return <AdminTable title="Product moderation" endpoint="/api/v1/admin/products" columns={["name","pricePkr","stock","active"]} mutateActive/>}
