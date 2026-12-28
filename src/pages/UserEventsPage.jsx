import { useMemo, useRef } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Calendar } from "lucide-react";
import { useUserProfile } from "../hooks/useUsers";
import {
  useUserCreatedEvents,
  useUserParticipatedEvents,
} from "../hooks/useEvents";
import { useAuthStore } from "../store/authStore";
import { EventCard } from "../components/event/EventCard";
import { EmptyState } from "../components/ui/EmptyState";
import { Spinner } from "../components/ui/Spinner";
import { Avatar } from "../components/ui/Avatar";

// One derived status per participated event, computed by the backend as
// `my_status`, so the counts add up to the Participated total.
const MY_STATUS_FILTERS = [
  {
    value: "all",
    label: "All",
    dotClass: "bg-[#5c6e63]",
    activeClass: "border-[#1f7a49] bg-[#e6f5ec] text-[#16653b]",
    emptyTitle: "No participated events yet",
    emptyDescription: "Events you join will appear here.",
  },
  {
    value: "paid",
    label: "Paid",
    dotClass: "bg-green-600",
    activeClass: "border-green-600 bg-green-100 text-green-800",
    emptyTitle: "No paid events",
    emptyDescription: "Events you have paid for will appear here.",
  },
  {
    value: "unpaid",
    label: "Unpaid",
    dotClass: "bg-gray-400",
    activeClass: "border-gray-400 bg-gray-100 text-gray-800",
    emptyTitle: "Nothing unpaid",
    emptyDescription: "You're all paid up. Events awaiting your payment will appear here.",
  },
  {
    value: "claimed",
    label: "Claimed",
    dotClass: "bg-amber-500",
    activeClass: "border-amber-500 bg-amber-100 text-amber-800",
    emptyTitle: "Nothing claimed",
    emptyDescription: "Payments you have claimed and are awaiting confirmation will appear here.",
  },
  {
    value: "confirmed",
    label: "Confirmed",
    dotClass: "bg-purple-600",
    activeClass: "border-purple-500 bg-purple-100 text-purple-800",
    emptyTitle: "No confirmed events",
    emptyDescription: "Confirmed events whose payment has not opened will appear here.",
  },
  {
    value: "cancelled",
    label: "Cancelled",
    dotClass: "bg-red-600",
    activeClass: "border-red-500 bg-red-100 text-red-800",
    emptyTitle: "No cancelled events",
    emptyDescription: "Cancelled events you joined will appear here.",
  },
];

export const UserEventsPage = () => {
  const { userId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentUserId = useAuthStore((state) => state.user?.id);
  const isOwnProfile = currentUserId === userId;
  const chipRefs = useRef([]);

  const activeTab =
    searchParams.get("tab") === "participated" ? "participated" : "created";
  // "pending" was the merged unpaid+claimed bucket before the split.
  const rawParam = searchParams.get("status") || "all";
  const rawStatus = rawParam === "pending" ? "unpaid" : rawParam;
  const activeStatus = MY_STATUS_FILTERS.some((f) => f.value === rawStatus)
    ? rawStatus
    : "all";

  const setTab = (tab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === "participated") {
      next.set("tab", "participated");
    } else {
      next.delete("tab");
      next.delete("status");
    }
    setSearchParams(next, { replace: true });
  };

  const setStatus = (status) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", "participated");
    if (status === "all") {
      next.delete("status");
    } else {
      next.set("status", status);
    }
    setSearchParams(next, { replace: true });
  };

  const { data: profile, isLoading: isLoadingProfile } = useUserProfile(userId);
  const { data: createdEvents = [], isLoading: isLoadingCreated } =
    useUserCreatedEvents(userId);
  const { data: participatedEvents = [], isLoading: isLoadingParticipated } =
    useUserParticipatedEvents(userId);

  const isLoading = isLoadingProfile || isLoadingCreated || isLoadingParticipated;

  // The backend only sends my_status on your own profile. Without it
  // (someone else's profile, or an older backend) there is no filter.
  const hasMyStatus = participatedEvents.some((event) => event.my_status);
  const showStatusFilter =
    activeTab === "participated" && isOwnProfile && hasMyStatus;

  const statusCounts = useMemo(() => {
    const counts = { all: participatedEvents.length };
    for (const event of participatedEvents) {
      const status = event.my_status === "pending" ? "unpaid" : event.my_status;
      if (status) {
        counts[status] = (counts[status] || 0) + 1;
      }
    }
    return counts;
  }, [participatedEvents]);

  const visibleEvents =
    activeTab === "created"
      ? createdEvents
      : showStatusFilter && activeStatus !== "all"
        ? participatedEvents.filter(
          (event) =>
            (event.my_status === "pending" ? "unpaid" : event.my_status) ===
            activeStatus,
        )
        : participatedEvents;

  const activeFilter = MY_STATUS_FILTERS.find((f) => f.value === activeStatus);

  const onChipKeyDown = (event, index) => {
    let nextIndex = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (index + 1) % MY_STATUS_FILTERS.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex =
        (index - 1 + MY_STATUS_FILTERS.length) % MY_STATUS_FILTERS.length;
    }
    if (nextIndex !== null) {
      event.preventDefault();
      setStatus(MY_STATUS_FILTERS[nextIndex].value);
      chipRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div className="space-y-4">
      <Link
        to="/"
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to home
      </Link>

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        {profile && (
          <div className="flex items-center gap-3 mb-4">
            <Avatar src={profile.avatar_url} name={profile.name} size="lg" />
            <div>
              <h1 className="text-xl font-semibold text-gray-900">
                {isOwnProfile ? "My Events" : profile.name || "User Events"}
              </h1>
              <p className="text-sm text-gray-500">User event history</p>
            </div>
          </div>
        )}

        {!profile && (
          <>
            <h1 className="text-xl font-semibold text-gray-900">
              {isOwnProfile ? "My Events" : "User Events"}
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              {isOwnProfile
                ? "Track events you created and joined."
                : "View events this user created and joined."}
            </p>
          </>
        )}

        <div className="mt-4 inline-flex rounded-lg border border-gray-200 p-1 bg-gray-50">
          <button
            onClick={() => setTab("created")}
            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
              activeTab === "created"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-800"
            }`}
          >
            Created ({createdEvents.length})
          </button>
          <button
            onClick={() => setTab("participated")}
            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
              activeTab === "participated"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-800"
            }`}
          >
            Participated ({participatedEvents.length})
          </button>
        </div>

        {showStatusFilter && (
          <div
            role="radiogroup"
            aria-label="Filter by my status"
            className="mt-3.5 flex flex-wrap gap-1.5 sm:gap-2"
          >
            {MY_STATUS_FILTERS.map((filter, index) => {
              const isActive = filter.value === activeStatus;
              return (
                <button
                  key={filter.value}
                  ref={(el) => {
                    chipRefs.current[index] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => setStatus(filter.value)}
                  onKeyDown={(event) => onChipKeyDown(event, index)}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1.5 sm:px-3.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f7a49] focus-visible:ring-offset-1 ${
                    isActive
                      ? filter.activeClass
                      : "border-[#d8e5dc] bg-white text-gray-700 hover:border-[#b9d2c2] hover:bg-[#f5f7f5]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 shrink-0 rounded-full ${filter.dotClass}`}
                  />
                  {filter.label}
                  <span
                    className={`rounded-full px-1.5 py-px text-xs tabular-nums ${
                      isActive ? "bg-white/60" : "bg-gray-100 text-[#5c6e63]"
                    }`}
                  >
                    {statusCounts[filter.value] || 0}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="py-12">
          <Spinner />
        </div>
      ) : visibleEvents.length > 0 ? (
        <div className="space-y-3">
          {visibleEvents.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              hideCreatorInfo={isOwnProfile && activeTab === "created"}
              showMyStatus={showStatusFilter}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Calendar}
          title={
            activeTab === "created"
              ? "No events found"
              : showStatusFilter
                ? activeFilter.emptyTitle
                : "No events found"
          }
          description={
            activeTab === "created"
              ? "No created events yet."
              : showStatusFilter
                ? activeFilter.emptyDescription
                : "No participated events yet."
          }
          className="bg-white rounded-xl border border-gray-200 py-12"
        />
      )}
    </div>
  );
};

export default UserEventsPage;
