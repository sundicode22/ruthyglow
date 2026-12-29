import { MyBookings } from "@/features/bookings/components/my-bookings";
import { MyOrders } from "@/features/orders/components/my-orders";

export default function AccountPage() {
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <div><h2 className="mb-4 text-2xl tracking-tight">Latest orders</h2><MyOrders latest={3} /></div>
      <div><h2 className="mb-4 text-2xl tracking-tight">Latest bookings</h2><MyBookings latest={3} /></div>
    </div>
  );
}
