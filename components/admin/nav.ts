import { Analytics01Icon, Calendar03Icon, DashboardSquare01Icon, File01Icon, Image01Icon, Mail01Icon, PackageIcon, ScissorIcon, Settings01Icon, ShoppingBag02Icon, StarIcon, Store01Icon, Tag01Icon, Time02Icon, UserGroupIcon } from "@hugeicons/core-free-icons";

export const adminNav = [
  { label: "Sales", items: [
    { title: "Overview", url: "/admin", icon: DashboardSquare01Icon },
    { title: "Orders", url: "/admin/orders", icon: ShoppingBag02Icon },
    { title: "Pre-orders", url: "/admin/pre-orders", icon: Time02Icon },
    { title: "Bookings", url: "/admin/bookings", icon: Calendar03Icon },
    { title: "Customers", url: "/admin/customers", icon: UserGroupIcon },
  ] },
  { label: "Site content", items: [
    { title: "Pages and text", url: "/admin/content", icon: File01Icon },
    { title: "Products", url: "/admin/products", icon: PackageIcon },
    { title: "Collections", url: "/admin/categories", icon: Tag01Icon },
    { title: "Services", url: "/admin/services", icon: ScissorIcon },
    { title: "Gallery", url: "/admin/gallery", icon: Image01Icon },
    { title: "Reviews", url: "/admin/reviews", icon: StarIcon },
  ] },
  { label: "Studio", items: [
    { title: "Page visits", url: "/admin/visits", icon: Analytics01Icon },
    { title: "Messages", url: "/admin/messages", icon: Mail01Icon },
    { title: "Settings", url: "/admin/settings", icon: Settings01Icon },
  ] },
];
export const viewSite = { title: "View site", url: "/", icon: Store01Icon };
