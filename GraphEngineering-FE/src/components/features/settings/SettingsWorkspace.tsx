"use client";

import { AppShell } from "@/components/layout";
import { AccountSection } from "./AccountSection";
import { DangerZoneSection } from "./DangerZoneSection";
import { NotificationsCenterSection } from "./NotificationsCenterSection";
import { ProfileRoutineStressorsSection } from "./ProfileRoutineStressorsSection";

export function SettingsWorkspace() {
  return (
    <AppShell
      title="Profile & Settings"
      subtitle="Manage your account, wellness profile, daily routine, stressors, notifications, and privacy controls"
    >
      <div className="space-y-6">
        <AccountSection />
        <ProfileRoutineStressorsSection />
        <NotificationsCenterSection />
        <DangerZoneSection />
      </div>
    </AppShell>
  );
}
