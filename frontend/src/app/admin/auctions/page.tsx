import { AdminTable } from "@/components/admin/admin-table";
export default function AdminAuctionsPage(){return <AdminTable title="Auction monitoring" endpoint="/api/v1/admin/auctions" columns={["title","status","currentBidPkr","quantity"]}/>}
