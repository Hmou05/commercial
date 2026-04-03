import { getSession } from "@/lib/auth";
import { DashboardMetrics } from "./dashboard-metrics";
import { TrendingUp, MoreHorizontal, History, Zap } from "lucide-react";
import PageHeader from "@/app/(dashboard)/dashboard/components/dashboard-page-header"
import { getDashboardData } from "./actions";
import { formatDistanceToNow } from "date-fns";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default async function DashboardPage() {
  const session = await getSession();
  const data = await getDashboardData();

  if (!data) return <div>Failed to load dashboard data</div>;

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
          <Button className="h-14 px-8 rounded-2xl bg-primary text-primary-foreground font-black text-sm shadow-2xl shadow-primary/30 hover:scale-105 active:scale-95 transition-all flex items-center gap-3">
            Add New Document
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20 text-white">
              +
            </span>
          </Button>
        </div>
      </div>

      <div className="animate-in-slide-up stagger-2 fill-mode-forwards opacity-0">
        <DashboardMetrics metrics={data.metrics} />
      </div>

      <div className="grid gap-10 lg:grid-cols-3 animate-in-slide-up stagger-3 fill-mode-forwards opacity-0">
        <div className="lg:col-span-2 glass rounded-[2.5rem] p-12 h-[500px] flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-12 scale-150 opacity-5 group-hover:scale-[2] group-hover:opacity-10 transition-all duration-1000">
            <TrendingUp className="w-64 h-64 text-primary" />
          </div>
          <div className="w-full mt-4 space-y-4 overflow-y-auto max-h-[300px] pr-2 custom-scrollbar">
            {data.profitability.map((cat: any) => (
              <div key={cat.name} className="flex flex-col gap-2 p-4 glass rounded-2xl hover:scale-[1.02] transition-all">
                <div className="flex items-center justify-between">
                  <span className="font-black text-sm">{cat.name}</span>
                  <Badge className="bg-green-500/10 text-green-600 text-[10px] font-black border-none uppercase tracking-widest">
                    {cat.profitability.toFixed(1)}% Margin
                  </Badge>
                </div>
                <div className="flex items-center justify-between text-[10px] text-muted-foreground uppercase tracking-widest font-bold">
                  <span>Revenue: {cat.revenue.toLocaleString()}</span>
                  <span className="text-foreground">Net: {cat.margin.toLocaleString()} MAD</span>
                </div>
                <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-1000"
                    style={{ width: `${Math.min(cat.profitability, 100)}%` }}
                  />
                </div>
              </div>
            ))}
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

          <div className="space-y-6 overflow-y-auto max-h-[400px] pr-2 custom-scrollbar">
            {data.activities.map((activity: any) => (
              <div key={activity.id} className="flex items-center gap-4 group cursor-pointer p-2 rounded-2xl hover:bg-white/40 transition-all">
                <div className="h-12 w-12 rounded-2xl bg-secondary flex items-center justify-center text-primary font-black shadow-sm group-hover:shadow-md transition-all">
                  {activity.user.split(' ').map((n: string) => n[0]).join('')}
                </div>
                <div className="flex-1 flex flex-col min-w-0">
                  <span className="font-black text-sm text-foreground truncate">{activity.user}</span>
                  <span className="text-xs text-muted-foreground font-medium mt-0.5 opacity-70">
                    {activity.action === 'INSERT' ? 'Created' : activity.action === 'UPDATE' ? 'Updated' : 'Deleted'} {activity.target.replace(/_/g, ' ')}
                  </span>
                </div>
                <span className="text-[10px] font-bold text-muted-foreground/60 whitespace-nowrap">
                  {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                </span>
              </div>
            ))}
          </div>

          <Button className="mt-10 py-4 w-full rounded-2xl border border-primary/20 bg-primary/5 text-primary text-xs font-black uppercase tracking-widest hover:bg-primary hover:text-white transition-all" asChild>
            <Link href="/dashboard/settings/audit-logs">
              View All Activity
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
