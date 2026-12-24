import { AdminTable } from "@/components/admin/admin-table";
export default function AdminMarketPricesPage(){return <AdminTable title="Market price management" endpoint="/api/v1/admin/market-prices" columns={["commodity","city","pricePkrPerKg","source","observedAt"]}/>}
