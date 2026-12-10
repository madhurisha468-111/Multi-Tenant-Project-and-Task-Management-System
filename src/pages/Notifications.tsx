import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  Bell,
  CheckCheck,
  MailOpen,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useWorkspaceData } from "../hooks/useWorkspaceData";
import { useAppDataStore } from "../stores/appDataStore";
import { formatRelativeTime } from "../lib/formatters";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { EmptyState } from "../components/common/EmptyState";

function Notifications() {
  const navigate = useNavigate();
  const {
    user,
    activeWorkspace,
    workspaceId,
    notifications,
    unreadNotificationsCount,
    activities,
  } = useWorkspaceData();

  const markNotificationRead = useAppDataStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useAppDataStore(
    (s) => s.markAllNotificationsRead
  );
  const deleteNotification = useAppDataStore((s) => s.deleteNotification);
  const pushNotification = useAppDataStore((s) => s.pushNotification);

  const [filter, setFilter] = useState<"ALL" | "UNREAD" | "READ">("ALL");

  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (filter === "UNREAD") return !n.read;
      if (filter === "READ") return n.read;
      return true;
    });
  }, [notifications, filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Notifications & Activity
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {unreadNotificationsCount} unread alerts in{" "}
            <strong className="text-foreground">{activeWorkspace?.name}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (!user) return;
              pushNotification({
                workspaceId,
                userId: user.id,
                title: "Simulated Sprint Reminder",
                message: `Daily check-in alert generated for ${activeWorkspace?.name}.`,
                type: "INFO",
                link: "/tasks",
              });
              toast.success("Simulated notification triggered.");
            }}
          >
            <Bell size={15} />
            Test Alert
          </Button>
          {unreadNotificationsCount > 0 && user && (
            <Button
              type="button"
              onClick={() => {
                markAllNotificationsRead(workspaceId, user.id);
                toast.success("All notifications marked as read.");
              }}
            >
              <CheckCheck size={15} />
              Mark All Read
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Notifications Column */}
        <div className="space-y-4 lg:col-span-2">
          <div className="flex items-center gap-2">
            {(["ALL", "UNREAD", "READ"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  filter === tab
                    ? "bg-blue-600 text-white"
                    : "border border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab === "ALL"
                  ? `All (${notifications.length})`
                  : tab === "UNREAD"
                  ? `Unread (${unreadNotificationsCount})`
                  : `Read (${notifications.length - unreadNotificationsCount})`}
              </button>
            ))}
          </div>

          {filteredNotifications.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="No notifications here"
              description="You're all caught up on tasks, mentions, and project updates."
            />
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
              {filteredNotifications.map((n) => (
                <div
                  key={n.id}
                  className={`flex items-start justify-between gap-4 p-4 transition ${
                    !n.read ? "bg-blue-50/40 dark:bg-blue-950/20" : ""
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      markNotificationRead(n.id);
                      navigate(n.link || "/");
                    }}
                    className="flex flex-1 items-start gap-3 text-left"
                  >
                    <span
                      className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                        n.read ? "bg-slate-300" : "bg-blue-600"
                      }`}
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-foreground">
                          {n.title}
                        </p>
                        <Badge
                          variant={
                            n.type === "WARNING"
                              ? "warning"
                              : n.type === "SUCCESS"
                              ? "success"
                              : "info"
                          }
                        >
                          {n.type}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {n.message}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatRelativeTime(n.createdAt)}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1">
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => {
                          markNotificationRead(n.id);
                          toast.success("Marked as read.");
                        }}
                        title="Mark as read"
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-blue-600"
                      >
                        <MailOpen size={15} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        deleteNotification(n.id);
                        toast.info("Notification dismissed.");
                      }}
                      title="Delete notification"
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Workspace Activity Timeline */}
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center gap-2">
            <Activity size={17} className="text-blue-600" />
            <h2 className="font-semibold text-foreground">
              Workspace Activity Timeline
            </h2>
          </div>

          {activities.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No activity recorded yet.
            </p>
          ) : (
            <div className="space-y-4">
              {activities.slice(0, 15).map((act) => (
                <div
                  key={act.id}
                  className="border-l-2 border-blue-200 pl-3 dark:border-blue-900"
                >
                  <p className="text-xs leading-relaxed text-foreground">
                    <strong>{act.actorName}</strong> {act.action}{" "}
                    <span className="font-medium text-blue-600">
                      {act.entityTitle}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {act.details} • {formatRelativeTime(act.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Notifications;

