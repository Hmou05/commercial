import { getSession } from "@/lib/auth";
import { DashboardMetrics } from "./dashboard-metrics";
import { TrendingUp, MoreHorizontal } from "lucide-react";
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"

export default async function DashboardPage() {
  const session = await getSession();

  return (
    <div className="space-y-12 animate-in-fade fill-mode-forwards pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8 px-2">
        <PageHeader
          title="Dashboard Overview"
          description={
            <>
              Welcome back, <span className="text-primary font-black underline underline-offset-8 decoration-primary/20">{session?.name?.split(' ')[0]}</span>. Your commercial ecosystem is performing at peak efficiency today.
            </>
          }
        />

        <div className="animate-in-slide-up stagger-2 flex items-center gap-4">
          <button className="h-14 px-8 rounded-2xl bg-primary text-primary-foreground font-black text-sm shadow-2xl shadow-primary/30 hover:scale-105 active:scale-95 transition-all flex items-center gap-3">
            Add New Document
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20 text-white">
              +
            </span>
          </button>
        </div>
      </div>

      <div className="animate-in-slide-up stagger-2 fill-mode-forwards opacity-0">
        <DashboardMetrics />
      </div>

      <div className="grid gap-10 lg:grid-cols-3 animate-in-slide-up stagger-3 fill-mode-forwards opacity-0">
        <div className="lg:col-span-2 glass rounded-[2.5rem] p-12 h-[500px] flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-12 scale-150 opacity-5 group-hover:scale-[2] group-hover:opacity-10 transition-all duration-1000">
            <TrendingUp className="w-64 h-64 text-primary" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-3xl font-black tracking-tight">Performance Analytics</h2>
              <div className="flex items-center gap-3 bg-white/50 p-1.5 rounded-xl border border-border/20 shadow-sm">
                <button className="px-4 py-2 rounded-lg text-xs font-bold bg-primary text-primary-foreground shadow-lg shadow-primary/20">Revenue</button>
                <button className="px-4 py-2 rounded-lg text-xs font-bold text-muted-foreground hover:bg-white transition-all">Leads</button>
              </div>
            </div>
            <div className="w-full h-64 bg-gradient-to-b from-primary/5 to-transparent rounded-3xl border border-primary/10 flex items-center justify-center text-muted-foreground font-medium italic">
              Interactive Chart Integrated Here
            </div>
          </div>
          <p className="text-muted-foreground font-medium max-w-md opacity-70">Real-time visualization of your growth trends and market positioning.</p>
        </div>

        <div className="glass rounded-[2.5rem] p-10 flex flex-col relative overflow-hidden">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-black">Important Feed</h2>
            <button className="h-10 w-10 rounded-xl hover:bg-white/50 flex items-center justify-center transition-all">
              <MoreHorizontal className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-4 group cursor-pointer p-2 rounded-2xl hover:bg-white/40 transition-all">
                <div className="h-12 w-12 rounded-2xl bg-secondary flex items-center justify-center text-primary font-black shadow-sm group-hover:shadow-md transition-all">
                  {i === 1 ? 'MJ' : i === 2 ? 'LW' : i === 3 ? 'MJ' : 'LW'}
                </div>
                <div className="flex-1 flex flex-col">
                  <span className="font-black text-sm text-foreground">Update from {i % 2 === 0 ? 'Lisa Wong' : 'Mr. Johnson'}</span>
                  <span className="text-xs text-muted-foreground font-medium mt-0.5 opacity-70">Document #{1024 + i} validated</span>
                </div>
                <span className="text-[10px] font-bold text-muted-foreground/60 whitespace-nowrap">12:30 PM</span>
              </div>
            ))}
          </div>

          <button className="mt-10 py-4 w-full rounded-2xl border border-primary/20 bg-primary/5 text-primary text-xs font-black uppercase tracking-widest hover:bg-primary hover:text-white transition-all">
            View All Activity
          </button>
        </div>
      </div>
    </div>
  );
}

