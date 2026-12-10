import { Form, Mail, Settings } from "lucide-react"
import Link from "next/link"

const adminFunctions = [
  {
    name: "Contact Submissions",
    route: "/admin/contact-submissions",
    icon: <Form className="h-5 w-5 text-red-800" />,
    subtitle: "View and manage contact form submissions",
  },
  {
    name: "Email Settings",
    route: "/admin/email-settings",
    icon: <Mail className="h-5 w-5 text-red-800" />,
    subtitle: "Update the admin notification address",
  },
  {
    name: "Enrollment Settings",
    route: "/admin/enrollment-settings",
    icon: <Settings className="h-5 w-5 text-red-800" />,
    subtitle: "Manage tuition plans, rates, payments and class schedules",
  }
]

export default function AdminPage() {
  return (
    <>
      <div className="mt-8">
        <h1 className="font-heading text-2xl font-bold text-blue-950">Administration</h1>
        <p className="text-slate-600">Manage and oversee the different activities and submissions across the platform</p>
      </div>
      <section className="mt-6 flex flex-wrap gap-4 bg-white">
        {adminFunctions.map((func, id) => (
          <Link href={func.route} key={id}>
            <div className="rounded-lg border p-4 shadow-sm hover:bg-slate-50 lg:w-fit">
              <div className="flex items-center gap-3">{func.icon}
                <div className="leading-3.5">
                  <h2 className="font-bold text-blue-950">{func.name}</h2>
                  <p className="text-[10px] text-slate-500">{func.subtitle}</p>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </section>
    </>
  )
}